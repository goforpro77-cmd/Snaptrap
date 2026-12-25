#!/usr/bin/env python3
"""Frames of tools/open_clip.js (f00000.png .. + ts.txt) -> stamped frames / contact sheets labelled with the true scene time (r20 open20).
   --stamp DIR [--label txt]                      stamp every frame in place with t
   --sheet DIR --out PREFIX [--every 6 --cols 6 --rows 4 --w 426]   contact sheets PREFIX_NN.png
   --ab DIRA DIRB --out PREFIX [...]              the same, A over B per cell"""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]; o = {'every': '6', 'cols': '6', 'rows': '4', 'w': '426', 'label': '', 't0': '-1e9', 't1': '1e9'}; pos = []
i = 0
while i < len(a):
    if a[i] in ('--stamp', '--sheet'): o['mode'] = a[i][2:]; pos.append(a[i + 1]); i += 2
    elif a[i] == '--ab': o['mode'] = 'ab'; pos += a[i + 1:i + 3]; i += 3
    elif a[i].startswith('--'): o[a[i][2:]] = a[i + 1]; i += 2
    else: i += 1
def font(n):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, n)
    return ImageFont.load_default()
def load(d):
    fs = sorted(glob.glob(os.path.join(d, 'f*.png'))); ts = [float(x) for x in open(os.path.join(d, 'ts.txt')).read().split()]
    return fs, ts
def stamp(im, txt, n=14):
    g = ImageDraw.Draw(im); f = font(n); w = g.textlength(txt, font=f); g.rectangle([4, 4, 10 + w, 8 + n], fill=(0, 0, 0)); g.text((7, 5), txt, fill=(255, 255, 255), font=f)
if o['mode'] == 'stamp':
    fs, ts = load(pos[0])
    for f, t in zip(fs, ts):
        im = Image.open(f).convert('RGB'); stamp(im, (o['label'] + '  ' if o['label'] else '') + '%.2f' % t); im.save(f)
else:
    ev, cols, rows, w = int(o['every']), int(o['cols']), int(o['rows']), int(o['w']); sets = [load(d) for d in pos]
    fs, ts = sets[0]; idx = [k for k in range(0, len(fs), ev) if float(o['t0']) <= ts[k] <= float(o['t1'])]; n = 0
    for s in range(0, len(idx), cols * rows):
        cells = idx[s:s + cols * rows]; im0 = Image.open(fs[0]); h = round(w * im0.height / im0.width) * len(sets)
        sh = Image.new('RGB', (cols * w, ((len(cells) + cols - 1) // cols) * h))
        for j, k in enumerate(cells):
            for m, (f2, t2) in enumerate(sets):
                if k < len(f2): sh.paste(Image.open(f2[k]).convert('RGB').resize((w, h // len(sets))), ((j % cols) * w, (j // cols) * h + m * (h // len(sets))))
        n += 1; sh.save('%s_%02d.png' % (o['out'], n)); print('%s_%02d.png  t %.2f..%.2f' % (o['out'], n, ts[cells[0]], ts[cells[-1]]))
