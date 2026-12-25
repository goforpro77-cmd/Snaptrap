#!/usr/bin/env python3
"""Sheets, clips and numbers from tools/face_clip.js output (round 20, face20).
  face_clip_sheet.py stats DIR [--min-r 12]                    per shot: how readable her face is, and what it does (ranges, blinks, darts, pops)
  face_clip_sheet.py sheet DIR OUT.png T0 T1 [--n 12] [--cols 6] [--crop-only]   n frames across T0..T1: film frame over face crop
  face_clip_sheet.py clip DIR OUT.mp4 T0 T1                    film | face crop | read-outs, at the speed it was played
  face_clip_sheet.py ab DIRA DIRB OUT.(png|mp4) T0 T1 [--n 10] before over after (face crops beside film frames), sheet or clip
A face crop is the square round her head (3.2 head radii), enlarged nearest-neighbour, so it shows the pixels the film shows."""
import json, os, sys, subprocess, tempfile, shutil
from PIL import Image, ImageDraw

def load(d):
    j = json.load(open(os.path.join(d, 'rows.json'))); j['dir'] = d; return j
def frame(j, r):
    return Image.open(os.path.join(j['dir'], 'f%05d.jpg' % r['i'])).convert('RGB')
def crop(j, r, im, size=270):
    k = min(400.0, max(10.0, 3.2 * r['r'])); x, y = max(-2000, min(4000, r['x'])), max(-2000, min(4000, r['y']))
    c = im.crop((int(x - k), int(y - k), int(x + k), int(y + k)))
    return c.resize((size, size), Image.NEAREST if k * 2 < size else Image.BILINEAR)
def readable(r, W, H, minr):
    return r['r'] >= minr and r['face'] > 0.1 and 0 < r['x'] < W and 0 < r['y'] < H and r['z'] < 1
BARS = ['browL', 'browSad', 'browKnit', 'lidL', 'squint', 'blink', 'eyeX', 'eyeY', 'pupil', 'jaw', 'mouthWide', 'mouthSmile', 'snarl', 'teeth', 'nose', 'cheek', 'earsBack', 'earsUp', 'earL', 'earR', 'speak']
def panel(r, w=250, h=270):
    p = Image.new('RGB', (w, h), (12, 12, 14)); d = ImageDraw.Draw(p)
    d.text((4, 2), 't %.2f  r %d  f %.2f' % (r['t'], r['r'], r['face']), fill=(255, 255, 0))
    y = 16
    for k in BARS:
        v = r['F'].get(k, 0); d.text((4, y), k, fill=(170, 170, 170)); x0 = 84; d.rectangle((x0, y + 2, x0 + 160, y + 9), outline=(50, 50, 50))
        if k in ('eyeX', 'eyeY', 'mouthSmile', 'earL', 'earR'):
            m = x0 + 80; d.rectangle((min(m, m + 80 * v), y + 2, max(m, m + 80 * v), y + 9), fill=(90, 200, 255))
        else: d.rectangle((x0, y + 2, x0 + 160 * max(0, min(1, v)), y + 9), fill=(255, 170, 60))
        y += 12
    return p
def compose(j, r, fw=480):
    im = frame(j, r); W, H = im.size; fh = fw * H // W; c = crop(j, r, im, fh)
    out = Image.new('RGB', (fw + fh + 250, fh + 22), (0, 0, 0)); out.paste(im.resize((fw, fh)), (0, 0)); out.paste(c, (fw, 0)); out.paste(panel(r, 250, fh), (fw + fh, 0))
    d = ImageDraw.Draw(out); d.text((4, fh + 5), ('%s   %s' % (r['shot'], r['bark']))[:150], fill=(255, 255, 255)); return out
def between(j, t0, t1): return [r for r in j['rows'] if t0 - 1e-6 <= r['t'] <= t1 + 1e-6]
def pick(rows, n):
    if len(rows) <= n: return rows
    return [rows[round(i * (len(rows) - 1) / (n - 1))] for i in range(n)]
def ffmpeg(tmp, fps, out):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', os.path.join(tmp, '%05d.png'), '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-crf', '29', out], check=True)

def stats(j, minr):
    W, H = j['size']; shots = []
    for r in j['rows']:
        if not shots or shots[-1]['name'] != r['shot']: shots.append({'name': r['shot'], 'rows': []})
        shots[-1]['rows'].append(r)
    fps = j['fps']; out = []
    for s in shots:
        rs = s['rows']; rd = [r for r in rs if readable(r, W, H, minr)]; n = len(rs)
        o = {'shot': s['name'], 't0': rs[0]['t'], 't1': rs[-1]['t'], 'frames': n, 'readable': len(rd) / n, 'r': sorted(r['r'] for r in rs)[n // 2], 'facing': sorted(r['face'] for r in rs)[n // 2]}
        if len(rd) >= 4:
            F = lambda k: [r['F'][k] for r in rd]
            closed = [1 - (1 - r['F']['lidL']) * (1 - r['F']['blink']) > 0.8 for r in rd]
            o['blinks'] = sum(1 for i in range(1, len(closed)) if closed[i] and not closed[i - 1]); o['shut'] = sum(closed) / len(closed)
            ex, ey = F('eyeX'), F('eyeY'); o['darts'] = sum(1 for i in range(1, len(rd)) if abs(ex[i] - ex[i - 1]) + abs(ey[i] - ey[i - 1]) > 0.25)
            o['gaze'] = (round(sum(ex) / len(ex), 2), round(sum(ey) / len(ey), 2))
            for k in ('jaw', 'browL', 'lidL', 'squint', 'earsBack', 'earsUp', 'nose', 'snarl', 'mouthSmile', 'pupil'): v = F(k); o[k] = (round(min(v), 2), round(max(v), 2))
            pk = ('browL', 'browSad', 'browKnit', 'lidL', 'squint', 'jaw', 'mouthWide', 'snarl', 'earsBack', 'earsUp')
            pops = [(max(abs(rd[i]['F'][k] - rd[i - 1]['F'][k]) for k in pk), rd[i]['t']) for i in range(1, len(rd)) if rd[i]['i'] == rd[i - 1]['i'] + 1]
            o['pop'] = max(pops) if pops else (0, 0)
            o['ear_move'] = round(sum(abs(rd[i]['F']['earL'] - rd[i - 1]['F']['earL']) + abs(rd[i]['F']['earsBack'] - rd[i - 1]['F']['earsBack']) for i in range(1, len(rd))) / (len(rd) / fps), 2)
        out.append(o)
    return out

def main():
    a = sys.argv[1:]; opt = {'n': 12, 'cols': 6, 'min-r': 12}; pos = []
    i = 0
    while i < len(a):
        if a[i] == '--crop-only': opt['crop-only'] = 1
        elif a[i].startswith('--'): opt[a[i][2:]] = float(a[i + 1]); i += 1
        else: pos.append(a[i])
        i += 1
    cmd = pos[0]
    if cmd == 'stats':
        j = load(pos[1])
        for o in stats(j, opt['min-r']):
            print('%6.2f-%6.2f %-42s read %3d%% r %3d face %5.2f' % (o['t0'], o['t1'], o['shot'][:42], 100 * o['readable'], o['r'], o['facing']), end='')
            if 'blinks' in o: print('  blinks %d shut %2d%% darts %2d gaze %s jaw %s lid %s sq %s earsB %s earMv %s nose %s pop %.2f@%.2f' % (o['blinks'], 100 * o['shut'], o['darts'], o['gaze'], o['jaw'], o['lidL'], o['squint'], o['earsBack'], o['ear_move'], o['nose'], o['pop'][0], o['pop'][1]), end='')
            print()
    elif cmd == 'sheet':
        j = load(pos[1]); rows = pick(between(j, float(pos[3]), float(pos[4])), int(opt['n'])); cols = int(opt['cols']); cw = 320
        ims = []
        for r in rows:
            im = frame(j, r); W, H = im.size; fh = cw * H // W; c = crop(j, r, im, cw)
            cell = Image.new('RGB', (cw, (0 if 'crop-only' in opt else fh) + cw), (0, 0, 0))
            if 'crop-only' not in opt: cell.paste(im.resize((cw, fh)), (0, 0))
            cell.paste(c, (0, cell.size[1] - cw)); d = ImageDraw.Draw(cell); d.text((4, 3), '%.2f %s' % (r['t'], r['shot'][:34]), fill=(255, 255, 0)); d.text((4, cell.size[1] - 12), r['bark'][:52], fill=(255, 255, 255)); ims.append(cell)
        rws = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (cols * cw, rws * ims[0].size[1]))
        for k, m in enumerate(ims): S.paste(m, ((k % cols) * cw, (k // cols) * m.size[1]))
        S.save(pos[2]); print(pos[2])
    elif cmd == 'clip':
        j = load(pos[1]); rows = between(j, float(pos[3]), float(pos[4])); tmp = tempfile.mkdtemp()
        for k, r in enumerate(rows): compose(j, r).save(os.path.join(tmp, '%05d.png' % k))
        ffmpeg(tmp, j['fps'], pos[2]); shutil.rmtree(tmp); print(pos[2])
    elif cmd == 'ab':
        A, B = load(pos[1]), load(pos[2]); out = pos[3]; t0, t1 = float(pos[4]), float(pos[5]); ra, rb = between(A, t0, t1), between(B, t0, t1); n = min(len(ra), len(rb)); ra, rb = ra[:n], rb[:n]
        def cell(j, r, lab, fw=400):
            im = frame(j, r); W, H = im.size; fh = fw * H // W; c = crop(j, r, im, fh); o = Image.new('RGB', (fw + fh, fh), (0, 0, 0)); o.paste(im.resize((fw, fh)), (0, 0)); o.paste(c, (fw, 0))
            d = ImageDraw.Draw(o); d.text((4, 3), '%s %.2f %s' % (lab, r['t'], r['shot'][:40]), fill=(255, 255, 0)); d.text((4, fh - 12), r['bark'][:70], fill=(255, 255, 255)); return o
        if out.endswith('.mp4'):
            tmp = tempfile.mkdtemp()
            for k in range(n):
                a_, b_ = cell(A, ra[k], 'before'), cell(B, rb[k], 'after'); o = Image.new('RGB', (a_.size[0], a_.size[1] * 2)); o.paste(a_, (0, 0)); o.paste(b_, (0, a_.size[1])); o.save(os.path.join(tmp, '%05d.png' % k))
            ffmpeg(tmp, A['fps'], out); shutil.rmtree(tmp)
        else:
            idx = [round(i * (n - 1) / (int(opt['n']) - 1)) for i in range(int(opt['n']))] if n > opt['n'] else list(range(n)); cols = int(opt['cols']); cw = 300
            def cc(j, r, lab):
                c = crop(j, r, frame(j, r), cw); d = ImageDraw.Draw(c); d.text((4, 3), '%s %.2f' % (lab, r['t']), fill=(255, 255, 0)); return c
            rws = (len(idx) + cols - 1) // cols; S = Image.new('RGB', (cols * cw, rws * cw * 2))
            for k, i2 in enumerate(idx): S.paste(cc(A, ra[i2], 'before'), ((k % cols) * cw, (k // cols) * cw * 2)); S.paste(cc(B, rb[i2], 'after'), ((k % cols) * cw, (k // cols) * cw * 2 + cw))
            S.save(out)
        print(out)
main()
