#!/usr/bin/env python3
"""
Mobile-first + Desktop Playwright QA & pixel-rendered WCAG 2.1 contrast audit
for the Aura Studio Atmospheric Glass demo.
"""

import io
import os
import re
import socket
import subprocess
import time
import urllib.parse
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

SITE_DIR = "/home/ubuntu/b2b-sites/glass-demo"
OUT_DIR = "/home/ubuntu/.gemini/antigravity-cli/brain/8712bf29-5823-42db-b8c2-081ffd781d55/scratch/glass-qa"
os.makedirs(OUT_DIR, exist_ok=True)


def parse_rgb(css_color: str):
    m = re.match(r"rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)", css_color or "")
    if not m:
        return (218, 226, 253)
    return (int(m.group(1)), int(m.group(2)), int(m.group(3)))


def rel_luma_arr(rgb_arr):
    c = rgb_arr.astype(np.float32) / 255.0
    lin = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def rel_luma_rgb(rgb):
    return float(rel_luma_arr(np.array(rgb, dtype=np.float32)))


def contrast_ratio(l1, l2):
    hi = np.maximum(l1, l2)
    lo = np.minimum(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def audit_screenshot(img_bytes, boxes, label_prefix, scale=1):
    im = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    failures = []
    summaries = []

    for b in boxes:
        x0 = max(0, int(b["x0"] * scale))
        y0 = max(0, int(b["y0"] * scale))
        x1 = min(w, int(b["x1"] * scale))
        y1 = min(h, int(b["y1"] * scale))
        if x1 - x0 < 8 or y1 - y0 < 8:
            continue
        crop = arr[y0:y1, x0:x1]
        fg_rgb = parse_rgb(b["color"])
        l_fg = rel_luma_rgb(fg_rgb)

        if b.get("isOpaqueSolid"):
            ch, cw, _ = crop.shape
            strip = min(max(2, ch // 5), int(6 * scale))
            inset_x = min(max(1, cw // 8), int(8 * scale))
            top_strip = crop[:strip, inset_x:max(inset_x + 1, cw - inset_x)].reshape(-1, 3)
            bot_strip = crop[max(0, ch - strip):, inset_x:max(inset_x + 1, cw - inset_x)].reshape(-1, 3)
            samples = np.concatenate([top_strip, bot_strip], axis=0)
            bg_lumas = rel_luma_arr(samples)
        else:
            # For text sitting on frosted glass cards, sample pixels inside the element box
            # furthest from fg luminance (background behind glyphs) using 75th percentile distance
            l_all = rel_luma_arr(crop).flatten()
            # Filter out glyph core pixels by taking the half of pixels farthest from l_fg
            dists = np.abs(l_all - l_fg)
            bg_lumas = l_all[dists >= np.percentile(dists, 50)]

        bg_med = float(np.median(bg_lumas))
        ratio = float(contrast_ratio(bg_med, l_fg))
        is_large = b["fontSize"] >= 24.0 or (b["fontSize"] >= 18.66 and b["fontWeight"] >= 700)
        threshold = 3.0 if is_large else 4.5
        status = "OK" if ratio >= threshold else "FAIL"
        if status == "FAIL":
            failures.append(f"{label_prefix} | '{b['label']}' ratio={ratio:.2f}:1 < {threshold}:1")
        summaries.append(f"{b['label'][:22]}={ratio:.1f}:1")

    return failures, summaries


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def main():
    port = free_port()
    proc = subprocess.Popen(
        ["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", SITE_DIR],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.5)
    errors = []
    failures = []

    try:
        base = f"http://127.0.0.1:{port}/"
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Mobile 390x844 (2x DPR)
            mctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
            )
            mp = mctx.new_page()
            mp.on("console", lambda m: errors.append(f"mobile CONSOLE: {m.text}") if m.type == "error" else None)
            mp.on("pageerror", lambda e: errors.append(f"mobile PAGEERR: {e}"))
            mp.goto(base, wait_until="networkidle", timeout=25000)
            mp.evaluate("() => document.fonts.ready")
            mp.wait_for_timeout(150)

            ovf = mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            if ovf > 0:
                failures.append(f"mobile overflow={ovf}")

            raw = mp.screenshot(path=os.path.join(OUT_DIR, "mobile_top.png"), full_page=False)
            boxes = mp.evaluate("() => window.__collectGlassQaBoxes()")
            f, s = audit_screenshot(raw, boxes, "mobile_top", scale=2)
            failures.extend(f)
            print(f"[mobile_top] ovf={ovf} | " + " ; ".join(s[:7]))

            mp.evaluate("() => window.scrollTo(0, document.getElementById('servicos').offsetTop - 98)")
            mp.wait_for_timeout(150)
            raw = mp.screenshot(path=os.path.join(OUT_DIR, "mobile_services.png"), full_page=False)
            boxes = mp.evaluate("() => window.__collectGlassQaBoxes()")
            f, s = audit_screenshot(raw, boxes, "mobile_services", scale=2)
            failures.extend(f)
            print(f"[mobile_services] " + " ; ".join(s[:6]))

            mp.evaluate("() => window.scrollTo(0, document.getElementById('agendar').offsetTop - 98)")
            mp.wait_for_timeout(150)
            mp.locator('.chip[data-group="service"]', has_text="Drenagem").click()
            mp.fill("#wa-name", "Camila")
            mp.wait_for_timeout(100)
            raw = mp.screenshot(path=os.path.join(OUT_DIR, "mobile_builder.png"), full_page=False)
            boxes = mp.evaluate("() => window.__collectGlassQaBoxes()")
            f, s = audit_screenshot(raw, boxes, "mobile_builder", scale=2)
            failures.extend(f)
            href = urllib.parse.unquote(mp.locator("#wa-builder-cta").get_attribute("href") or "")
            wa_ok = "wa.me/5521999990000" in href and "Drenagem" in href and "Camila" in href
            print(f"[mobile_builder] wa_ok={wa_ok} | " + " ; ".join(s[:6]))
            if not wa_ok:
                failures.append("mobile WhatsApp builder failed")

            # FAQ toggle test
            mp.locator("#duvidas").scroll_into_view_if_needed()
            second_faq = mp.locator(".faq-item").nth(1)
            second_faq.locator("summary").click()
            mp.wait_for_timeout(120)
            faq_ok = second_faq.evaluate("el => el.open")
            print(f"[mobile_faq] toggle_ok={faq_ok}")
            if not faq_ok:
                failures.append("FAQ toggle failed")

            # Dialog open + backdrop close test
            mp.evaluate("() => window.scrollTo(0, 0)")
            mp.wait_for_timeout(150)
            mp.click("#btn-open-plans")
            mp.wait_for_timeout(320)
            dlg_open = mp.evaluate("() => document.getElementById('dialog-plans').open")
            mp.screenshot(path=os.path.join(OUT_DIR, "mobile_dialog.png"), full_page=False)
            # Click backdrop near top-left edge outside dialog
            mp.mouse.click(10, 10)
            mp.wait_for_timeout(350)
            dlg_closed = mp.evaluate("() => !document.getElementById('dialog-plans').open")
            print(f"[mobile_dialog] open={dlg_open} backdrop_closed={dlg_closed}")
            if not (dlg_open and dlg_closed):
                failures.append(f"mobile dialog check failed open={dlg_open} closed={dlg_closed}")

            mp.screenshot(path=os.path.join(OUT_DIR, "mobile_full.png"), full_page=True)
            mctx.close()

            # 2. Desktop 1440x900
            dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            dp = dctx.new_page()
            dp.on("console", lambda m: errors.append(f"desktop CONSOLE: {m.text}") if m.type == "error" else None)
            dp.on("pageerror", lambda e: errors.append(f"desktop PAGEERR: {e}"))
            dp.goto(base, wait_until="networkidle", timeout=25000)
            dp.evaluate("() => document.fonts.ready")
            dp.wait_for_timeout(150)

            ovf_d = dp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            if ovf_d > 0:
                failures.append(f"desktop overflow={ovf_d}")

            raw = dp.screenshot(path=os.path.join(OUT_DIR, "desktop_top.png"), full_page=False)
            boxes = dp.evaluate("() => window.__collectGlassQaBoxes()")
            f, s = audit_screenshot(raw, boxes, "desktop_top", scale=1)
            failures.extend(f)
            print(f"[desktop_top] ovf={ovf_d} | " + " ; ".join(s[:7]))

            dp.evaluate("() => window.scrollTo(0, document.getElementById('agendar').offsetTop - 98)")
            dp.wait_for_timeout(150)
            raw = dp.screenshot(path=os.path.join(OUT_DIR, "desktop_builder.png"), full_page=False)
            boxes = dp.evaluate("() => window.__collectGlassQaBoxes()")
            f, s = audit_screenshot(raw, boxes, "desktop_builder", scale=1)
            failures.extend(f)
            print(f"[desktop_builder] " + " ; ".join(s[:6]))

            dp.evaluate("() => window.scrollTo(0, 0)")
            dp.wait_for_timeout(100)
            dp.click("#btn-open-plans")
            dp.wait_for_timeout(320)
            dp.screenshot(path=os.path.join(OUT_DIR, "desktop_dialog.png"), full_page=False)
            dp.keyboard.press("Escape")
            dp.wait_for_timeout(300)

            dp.screenshot(path=os.path.join(OUT_DIR, "desktop_full.png"), full_page=True)
            dctx.close()
            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=5)

    print("\n=== GLASS QA SUMMARY ===")
    print(f"Console/Page errors: {len(errors)}")
    for e in errors:
        print(" ", e)
    print(f"Contrast/Layout failures: {len(failures)}")
    for f in failures:
        print("  FAIL:", f)
    if errors or failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
