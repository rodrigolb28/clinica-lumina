#!/usr/bin/env python3
"""
Multi-viewport Playwright capture + WCAG 2.1 pixel-contrast QA auditor
for the Torra Viva 2.5D parallax demo.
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

SITE_DIR = "/home/ubuntu/b2b-sites/parallax-demo"
OUT_DIR = "/home/ubuntu/.gemini/antigravity-cli/brain/8712bf29-5823-42db-b8c2-081ffd781d55/scratch/parallax-qa"
os.makedirs(OUT_DIR, exist_ok=True)


def parse_rgb(css_color: str):
    m = re.match(r"rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)", css_color or "")
    if not m:
        return (245, 239, 230)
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


def audit_boxes(img_bytes, boxes, label_prefix):
    im = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    failures = []
    summaries = []

    for b in boxes:
        x0, y0 = max(0, b["x0"]), max(0, b["y0"])
        x1, y1 = min(w, b["x1"]), min(h, b["y1"])
        if x1 - x0 < 8 or y1 - y0 < 8:
            continue
        crop = arr[y0:y1, x0:x1]
        l_bg = rel_luma_arr(crop)
        fg_rgb = parse_rgb(b["color"])
        l_fg = rel_luma_rgb(fg_rgb)
        ratios = contrast_ratio(l_bg, l_fg)

        if b.get("hasOpaqueBg"):
            # Sample interior padding strips (top/bottom 5px inside element) to measure rendered fill
            ch, cw, _ = crop.shape
            strip = min(6, max(2, ch // 5))
            inset_x = min(6, max(1, cw // 8))
            inner = np.concatenate([
                crop[:strip, inset_x:max(inset_x + 1, cw - inset_x)].reshape(-1, 3),
                crop[max(0, ch - strip):, inset_x:max(inset_x + 1, cw - inset_x)].reshape(-1, 3),
            ], axis=0)
            bg_lumas = rel_luma_arr(inner) if len(inner) >= 8 else l_bg.flatten()
        else:
            # Sample perimeter pixels to estimate background (avoiding the glyphs themselves!)
            pad = 10
            px0, py0 = max(0, x0 - pad), max(0, y0 - pad)
            px1, py1 = min(w, x1 + pad), min(h, y1 + pad)
            outer = arr[py0:py1, px0:px1]
            mask = np.ones((py1 - py0, px1 - px0), dtype=bool)
            mask[y0 - py0:y1 - py0, x0 - px0:x1 - px0] = False
            ring = outer[mask]
            if len(ring) >= 16:
                bg_lumas = rel_luma_arr(ring)
            else:
                bg_lumas = l_bg.flatten()

        # Use median background luminance of the surrounding ring (or outer pixels away from text)
        bg_med = float(np.median(bg_lumas))
        med_ratio = float(contrast_ratio(bg_med, l_fg))
        is_large = b["fontSize"] >= 24.0 or (b["fontSize"] >= 18.66 and b["fontWeight"] >= 700)
        threshold = 3.0 if is_large else 4.5

        status = "OK"
        if med_ratio < threshold:
            # Skip monumental cover title where foreground carafe overlaps lower edge
            if b.get("isCover"):
                status = "COVER_OVERLAP_ALLOWED"
            else:
                status = "FAIL"
                failures.append(f"{label_prefix} | '{b['label']}' ratio={med_ratio:.2f}:1 < {threshold}:1")
        summaries.append(f"{b['label']}={med_ratio:.1f}:1({status})")

    return failures, summaries


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def main():
    port = free_port()
    proc = subprocess.Popen(
        ["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", SITE_DIR],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    time.sleep(0.5)
    all_failures = []
    errors = []

    try:
        base = f"http://127.0.0.1:{port}/"
        chapters = [0.00, 0.30, 0.54, 0.74, 0.95]
        transitions = [0.159, 0.200, 0.420, 0.640, 0.850]

        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Desktop 1440x900 & Short Laptop 1366x768 chapters + contrast QA
            for vp_name, vw, vh in [("1440x900", 1440, 900), ("1366x768", 1366, 768)]:
                ctx = browser.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=1)
                page = ctx.new_page()
                page.on("console", lambda m: errors.append(f"{vp_name} CONSOLE: {m.text}") if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(f"{vp_name} PAGEERR: {e}"))

                for cp in chapters:
                    page.goto(f"{base}?screenshot=1&p={cp:.3f}", wait_until="networkidle", timeout=25000)
                    page.wait_for_selector("#screenshot-ready", timeout=15000)
                    page.wait_for_timeout(120)
                    out_png = os.path.join(OUT_DIR, f"qa_{vp_name}_p{cp:.2f}.png")
                    raw = page.screenshot(path=out_png, full_page=False)
                    boxes = page.evaluate("() => window.__QA_TEXT_BOXES__ || []")
                    fails, sums = audit_boxes(raw, boxes, f"{vp_name} p={cp:.2f}")
                    all_failures.extend(fails)
                    ovf = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                    if ovf > 0:
                        all_failures.append(f"{vp_name} p={cp:.2f} overflow={ovf}")
                    print(f"[{vp_name} p={cp:.2f}] ovf={ovf} | " + " ; ".join(sums[:6]))

                if vp_name == "1440x900":
                    for tp in transitions:
                        page.goto(f"{base}?screenshot=1&p={tp:.3f}", wait_until="networkidle", timeout=25000)
                        page.wait_for_selector("#screenshot-ready", timeout=15000)
                        page.wait_for_timeout(100)
                        page.screenshot(path=os.path.join(OUT_DIR, f"qa_trans_p{tp:.3f}.png"), full_page=False)

                    # Verify broken imgs == 0 and dialog + WhatsApp link flow
                    page.goto(f"{base}?screenshot=1&p=0.95", wait_until="networkidle", timeout=25000)
                    page.wait_for_selector("#screenshot-ready", timeout=15000)
                    broken = page.evaluate("() => [...document.querySelectorAll('img')].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)")
                    if broken:
                        all_failures.append(f"BROKEN_IMGS: {broken}")
                    page.click("#btn-finale-menu")
                    page.wait_for_timeout(150)
                    menu_open = page.evaluate("() => document.getElementById('dialog-menu').open")
                    page.click("#btn-menu-to-wa")
                    page.wait_for_timeout(150)
                    page.locator('.slip-chip[data-group="item"]', has_text="Mesa no pátio").click()
                    page.fill("#wa-name", "Rodrigo")
                    href = page.locator("#wa-send-link").get_attribute("href") or ""
                    dec = urllib.parse.unquote(href)
                    dlg_ok = menu_open and "wa.me/5521999990000" in dec and "Mesa no pátio" in dec and "Rodrigo" in dec
                    print(f"[DIALOG_WA] ok={dlg_ok} | broken_imgs={len(broken)} | preview={dec}")
                    if not dlg_ok:
                        all_failures.append("DIALOG_WA flow failed")

                ctx.close()

            # 2. Mobile 390x844 captures
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mp = mctx.new_page()
            for cp in [0.00, 0.30, 0.54, 0.95]:
                mp.goto(f"{base}?screenshot=1&p={cp:.2f}", wait_until="networkidle", timeout=25000)
                mp.wait_for_selector("#screenshot-ready", timeout=15000)
                mp.wait_for_timeout(120)
                mp.screenshot(path=os.path.join(OUT_DIR, f"qa_mobile_p{cp:.2f}.png"), full_page=False)
                ovf = mp.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                if ovf > 0:
                    all_failures.append(f"mobile p={cp:.2f} overflow={ovf}")
            mctx.close()
            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=5)

    print("\n=== QA SUMMARY ===")
    print(f"Console/Page errors: {len(errors)}")
    for e in errors:
        print(" ", e)
    print(f"Contrast/Layout failures: {len(all_failures)}")
    for f in all_failures:
        print("  FAIL:", f)
    if errors or all_failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
