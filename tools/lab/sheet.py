#!/usr/bin/env python3
"""Lay out face-lab shots as a labelled sheet. stdin: {"rows": [[label, [png, ...]], ...], "cols": N, "title": str, "labels": [col labels]}"""
import sys, json
from PIL import Image, ImageDraw, ImageFont
spec = json.load(sys.stdin)
rows, cols = spec["rows"], spec["cols"]
ims = [[Image.open(f).convert("RGB") for f in r[1]] for r in rows]
w, h = ims[0][0].size
lab, top = 190, 44 if spec.get("title") else 22
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15); big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
except Exception:
    font = big = ImageFont.load_default()
lines = []
for (label, _), r in zip(rows, ims):
    for i in range(0, len(r), cols):
        lines.append((label if i == 0 else "", r[i:i + cols]))
S = Image.new("RGB", (lab + w * cols, top + h * len(lines)), (24, 25, 29))
d = ImageDraw.Draw(S)
if spec.get("title"):
    d.text((8, 6), spec["title"], fill=(240, 236, 228), font=big)
for j, t in enumerate(spec.get("labels", [])[:cols]):
    d.text((lab + j * w + 6, top - 19), t, fill=(200, 196, 186), font=font)
for i, (label, r) in enumerate(lines):
    for j, im in enumerate(r):
        S.paste(im, (lab + j * w, top + i * h))
    for k, part in enumerate(label.split("  ")):
        d.text((8, top + i * h + 10 + k * 20), part, fill=(255, 205, 120) if k == 0 else (235, 232, 225), font=font)
S.save(sys.argv[1])
