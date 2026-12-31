#!/usr/bin/env python3
"""Compare two screenshot sets pixel by pixel.

Usage: python3 tests/compare_shots.py <label-a> <label-b> [--threshold 8] [--max-diff 0.1]
Exit code 1 when any image differs by more than --max-diff percent of pixels.
"""
import argparse
import os
import sys
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "tests", ".shots")

parser = argparse.ArgumentParser()
parser.add_argument("a")
parser.add_argument("b")
parser.add_argument("--threshold", type=int, default=8)
parser.add_argument("--max-diff", type=float, default=0.1)
parser.add_argument("--write-diff", action="store_true")
args = parser.parse_args()

dir_a = os.path.join(SHOTS, args.a)
dir_b = os.path.join(SHOTS, args.b)
names = sorted(f for f in os.listdir(dir_a) if f.endswith(".png"))
failed = False
for name in names:
    path_b = os.path.join(dir_b, name)
    if not os.path.exists(path_b):
        print(f"MISSING {name}")
        failed = True
        continue
    img_a = Image.open(os.path.join(dir_a, name)).convert("RGB")
    img_b = Image.open(path_b).convert("RGB")
    if img_a.size != img_b.size:
        print(f"SIZE    {name}: {img_a.size} vs {img_b.size}")
        failed = True
        continue
    diff = ImageChops.difference(img_a, img_b)
    gray = diff.convert("L").point(lambda v: 255 if v > args.threshold else 0)
    changed = sum(1 for v in gray.getdata() if v)
    pct = 100.0 * changed / (img_a.size[0] * img_a.size[1])
    status = "OK     " if pct <= args.max_diff else "DIFF   "
    if pct > args.max_diff:
        failed = True
        if args.write_diff:
            out_dir = os.path.join(SHOTS, "diffs")
            os.makedirs(out_dir, exist_ok=True)
            bbox = diff.getbbox()
            diff.point(lambda v: min(255, v * 6)).save(os.path.join(out_dir, f"{args.b}-{name}"))
    print(f"{status} {name}: {pct:.4f}% changed")
if failed:
    sys.exit(1)
