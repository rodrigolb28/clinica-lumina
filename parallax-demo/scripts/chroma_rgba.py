#!/usr/bin/env python3
"""
Zero-dependency (Pillow + NumPy) image pipeline for 2.5D parallax layers.

Commands:
  export-base  --src <img_in> --out <webp_out> [--size 1920x1080] [--quality 84]
  chroma-rgba  --src <img_in> --out <webp_out> --key <green|magenta>
               [--size 1920x1080] [--bleed 8] [--flip-x]
               [--split-left <out_l>] [--split-right <out_r>] [--quality 84]
  inspect      --src <img_in>
"""

import argparse
import os
import sys
import numpy as np
from PIL import Image


def parse_size(raw: str):
    w, h = raw.lower().split("x")
    return int(w), int(h)


def cover_resize(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    src_w, src_h = img.size
    scale = max(target_w / src_w, target_h / src_h)
    nw, nh = round(src_w * scale), round(src_h * scale)
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = (nh - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def dilate_rgb_into_transparent(rgba: np.ndarray, iterations: int = 8) -> np.ndarray:
    """Bleed foreground RGB colors into adjacent transparent pixels to avoid dark fringes."""
    out = rgba.copy()
    rgb = out[:, :, :3].astype(np.float32)
    mask = out[:, :, 3] > 24

    for _ in range(iterations):
        if mask.all():
            break
        acc = np.zeros_like(rgb)
        cnt = np.zeros(mask.shape, dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            s_mask = np.roll(np.roll(mask, dy, axis=0), dx, axis=1)
            s_rgb = np.roll(np.roll(rgb, dy, axis=0), dx, axis=1)
            # Zero rolled borders
            if dy == -1:
                s_mask[-1, :] = False
            elif dy == 1:
                s_mask[0, :] = False
            if dx == -1:
                s_mask[:, -1] = False
            elif dx == 1:
                s_mask[:, 0] = False
            w = s_mask.astype(np.float32)
            acc += s_rgb * w[:, :, None]
            cnt += w

        fill = (~mask) & (cnt > 0)
        if not fill.any():
            break
        rgb[fill] = acc[fill] / cnt[fill, None]
        mask[fill] = True

    out[:, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    return out


def extract_chroma(img: Image.Image, key: str, low_thresh: float, high_thresh: float, bleed: int) -> Image.Image:
    arr = np.array(img.convert("RGB"), dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    if key == "green":
        # Measure how strongly green dominates over max(R, B)
        diff = g - np.maximum(r, b)
        # Also detect very bright neon-ish green backgrounds
        chroma_score = diff
        t = np.clip((chroma_score - low_thresh) / max(1.0, (high_thresh - low_thresh)), 0.0, 1.0)
        alpha = (1.0 - t) * 255.0

        # Despill: clamp green to max(R, B) + small cushion near keyed edges
        limit = np.maximum(r, b) * 1.03 + 2.0
        spill_mask = g > limit
        despill_strength = np.clip((chroma_score - 4.0) / 36.0, 0.0, 1.0)
        g_clean = np.where(spill_mask, g * (1.0 - despill_strength) + limit * despill_strength, g)
        arr[:, :, 1] = g_clean

    elif key == "magenta":
        # Magenta has high R and B and very low G
        diff = np.minimum(r, b) - g
        t = np.clip((diff - low_thresh) / max(1.0, (high_thresh - low_thresh)), 0.0, 1.0)
        alpha = (1.0 - t) * 255.0

        # Despill: pull excess R/B down toward G on fringes
        limit = g * 1.15 + 14.0
        despill_strength = np.clip((diff - 6.0) / 36.0, 0.0, 1.0)
        r_clean = np.where(r > limit, r * (1.0 - despill_strength) + limit * despill_strength, r)
        b_clean = np.where(b > limit, b * (1.0 - despill_strength) + limit * despill_strength, b)
        arr[:, :, 0] = r_clean
        arr[:, :, 2] = b_clean
    else:
        raise ValueError(f"Unsupported key: {key}")

    # Clean tiny noisy specks in alpha
    alpha = np.where(alpha < 10.0, 0.0, np.where(alpha > 246.0, 255.0, alpha))

    rgba = np.dstack([np.clip(arr, 0, 255), alpha]).astype(np.uint8)
    if bleed > 0:
        rgba = dilate_rgb_into_transparent(rgba, iterations=bleed)
    return Image.fromarray(rgba, mode="RGBA")


def print_alpha_stats(img: Image.Image, label: str):
    a = np.array(img.convert("RGBA"))[:, :, 3]
    opaque = a > 128
    h, w = a.shape
    cov = opaque.mean() * 100.0
    if opaque.any():
        ys, xs = np.where(opaque)
        bbox = (
            round(xs.min() / w * 100, 1),
            round(ys.min() / h * 100, 1),
            round(xs.max() / w * 100, 1),
            round(ys.max() / h * 100, 1),
        )
    else:
        bbox = (0, 0, 0, 0)
    print(f"ALPHA {label}: size={w}x{h} | opaque={cov:.1f}% | bbox%=(x0={bbox[0]}, y0={bbox[1]}, x1={bbox[2]}, y1={bbox[3]})")


def main():
    parser = argparse.ArgumentParser(description="Chroma-key RGBA pipeline for 2.5D parallax layers.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_exp = sub.add_parser("export-base")
    p_exp.add_argument("--src", required=True)
    p_exp.add_argument("--out", required=True)
    p_exp.add_argument("--size", default="1920x1080")
    p_exp.add_argument("--quality", type=int, default=84)

    p_chr = sub.add_parser("chroma-rgba")
    p_chr.add_argument("--src", required=True)
    p_chr.add_argument("--out", required=False)
    p_chr.add_argument("--key", choices=["green", "magenta"], required=True)
    p_chr.add_argument("--low", type=float, default=26.0)
    p_chr.add_argument("--high", type=float, default=66.0)
    p_chr.add_argument("--bleed", type=int, default=10)
    p_chr.add_argument("--size", default="1920x1080")
    p_chr.add_argument("--flip-x", action="store_true")
    p_chr.add_argument("--split-left", required=False)
    p_chr.add_argument("--split-right", required=False)
    p_chr.add_argument("--quality", type=int, default=84)

    p_ins = sub.add_parser("inspect")
    p_ins.add_argument("--src", required=True)

    args = parser.parse_args()

    if args.cmd == "export-base":
        w, h = parse_size(args.size)
        im = cover_resize(Image.open(args.src).convert("RGB"), w, h)
        os.makedirs(os.path.dirname(args.out), exist_ok=True)
        im.save(args.out, "WEBP", quality=args.quality, method=6)
        print(f"EXPORTED {args.out}: {w}x{h} ({os.path.getsize(args.out)//1024} KB)")

    elif args.cmd == "chroma-rgba":
        w, h = parse_size(args.size)
        im = cover_resize(Image.open(args.src).convert("RGB"), w, h)
        if args.flip_x:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        rgba = extract_chroma(im, args.key, args.low, args.high, args.bleed)

        if args.split_left and args.split_right:
            mid = w // 2
            left_canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            right_canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            left_canvas.paste(rgba.crop((0, 0, mid, h)), (0, 0))
            right_canvas.paste(rgba.crop((mid, 0, w, h)), (mid, 0))
            for out_path, canvas in ((args.split_left, left_canvas), (args.split_right, right_canvas)):
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                canvas.save(out_path, "WEBP", quality=args.quality, method=6)
                print_alpha_stats(canvas, out_path)
                print(f"  saved {os.path.getsize(out_path)//1024} KB")
        elif args.out:
            os.makedirs(os.path.dirname(args.out), exist_ok=True)
            rgba.save(args.out, "WEBP", quality=args.quality, method=6)
            print_alpha_stats(rgba, args.out)
            print(f"  saved {os.path.getsize(args.out)//1024} KB")
        else:
            print("Provide --out or both --split-left and --split-right", file=sys.stderr)
            sys.exit(1)

    elif args.cmd == "inspect":
        im = Image.open(args.src)
        print_alpha_stats(im, args.src)


if __name__ == "__main__":
    main()
