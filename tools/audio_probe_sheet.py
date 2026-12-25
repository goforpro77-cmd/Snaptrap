#!/usr/bin/env python3
"""Round 20 (snd20): the picture of tools/audio_probe.js's render (numpy + PIL only). Per page of --page scene-real seconds: the level curve
(peak red, RMS blue, limiter-input peak grey, dBFS) over a log-frequency spectrogram (30 Hz .. sr/2), scene-time ticks and the film's anchors.
Adds to <tag>probe.json and appends to <tag>timeline.txt: per-second band levels (sub <60, low 60-250, mid 250-2k, high 2-6k, air >6k Hz, dB)
and narrow-tone flags: a spectral line in 1.5-9 kHz standing > 18 dB over its neighbourhood for >= 0.25 s (a piercing tone).
usage: python3 tools/audio_probe_sheet.py <dir> [--tag on_] [--page 60]"""
import sys, json, wave, os, numpy as np
from PIL import Image, ImageDraw
a = sys.argv[1:]; d = a[0]; opt = {'tag': '', 'page': '60'}
for i in range(1, len(a), 2): opt[a[i][2:]] = a[i + 1]
P = lambda f: os.path.join(d, opt['tag'] + f)
rep = json.load(open(P('probe.json'))); mp = np.array(rep['map']); r2s = lambda r: np.interp(r, mp[:, 0], mp[:, 1])
w = wave.open(P('film.wav')); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32767; mono = x.mean(axis=1)
N, hop = 2048, 512; win = np.hanning(N).astype(np.float32); nf = max(1, (len(mono) - N) // hop)
idx = np.arange(N)[None, :] + hop * np.arange(nf)[:, None]; S = np.abs(np.fft.rfft(mono[idx] * win, axis=1)).astype(np.float32) / (N / 4); fr = np.fft.rfftfreq(N, 1 / sr); ft = (np.arange(nf) * hop + N / 2) / sr
db = lambda v: 20 * np.log10(np.maximum(1e-7, v))
# bands per real second
bands = [('sub', 0, 60), ('low', 60, 250), ('mid', 250, 2000), ('high', 2000, 6000), ('air', 6000, sr / 2)]; rows = rep['rows']
for r in rows:
    m = (ft >= r['r']) & (ft < r['r'] + 1)
    for nm, f0, f1 in bands: r[nm] = round(float(db(np.sqrt((S[m][:, (fr >= f0) & (fr < f1)] ** 2).sum(axis=1).mean()))) if m.any() else -140, 1)
# narrow tones: per frame, bins in 1.5-9 kHz that stand 18 dB over the median of +-12 bins (excluding +-2) and are louder than -62 dB; runs >= 0.25 s
sel = np.where((fr >= 1500) & (fr <= min(9000, sr / 2 - 500)))[0]; Sd = db(S); tones = []
pad = 12; nb = np.stack([Sd[:, sel + k] for k in range(-pad, pad + 1) if abs(k) > 2], axis=2); med = np.median(nb, axis=2); hot = (Sd[:, sel] - med > 18) & (Sd[:, sel] > -62)
need = int(0.25 * sr / hop)
for j in range(hot.shape[1]):
    c = hot[:, j]; i = 0
    while i < len(c):
        if c[i]:
            k = i
            while k < len(c) and c[k]: k += 1
            if k - i >= need: tones.append([round(float(ft[i]), 2), round(float(r2s(ft[i])), 2), round(float(ft[k - 1] - ft[i]), 2), int(fr[sel[j]]), round(float(Sd[i:k, sel[j]].max()), 1)])
            i = k
        else: i += 1
tones.sort(); merged = []
for t in tones:
    if merged and abs(t[0] - merged[-1][0]) < 0.3 and abs(t[3] - merged[-1][3]) < 80: merged[-1][2] = max(merged[-1][2], t[2]); merged[-1][4] = max(merged[-1][4], t[4])
    else: merged.append(t)
rep['tones'] = merged; json.dump(rep, open(P('probe.json'), 'w'))
with open(P('timeline.txt'), 'a') as f:
    f.write('\n# narrow tones 1.5-9 kHz (real s, scene s, length s, Hz, dB): %d\n' % len(merged)); [f.write('  %7.2f %7.2f %5.2f %5d %6.1f\n' % tuple(t)) for t in merged]
    f.write('\n# bands (dB) per real second\nreal  scene     sub    low    mid   high    air\n'); [f.write('%4d %7.2f %6.1f %6.1f %6.1f %6.1f %6.1f\n' % (r['r'], r['t'], r['sub'], r['low'], r['mid'], r['high'], r['air'])) for r in rows]
# pages
PG = float(opt['page']); dur = len(mono) / sr; pxs = 20; H1, H2, M = 150, 330, 46   # px per second; level panel, spectrogram panel, left margin
fy = np.geomspace(30, sr / 2 - 1, H2); bi = np.searchsorted(fr, fy).clip(1, len(fr) - 1)
lut = np.array([[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]], dtype=np.float32)
def cmap(v): u = np.clip(v, 0, 1) * (len(lut) - 1); i = np.minimum(u.astype(int), len(lut) - 2); f = (u - i)[..., None]; return (lut[i] * (1 - f) + lut[i + 1] * f).astype(np.uint8)
H = int(0.05 * sr); nb_ = len(mono) // H; pk = db(np.abs(x[:nb_ * H]).max(axis=1).reshape(nb_, H).max(axis=1)); rms = db(np.sqrt((mono[:nb_ * H].reshape(nb_, H) ** 2).mean(axis=1)))
for pg in range(int(np.ceil(dur / PG))):
    r0, r1 = pg * PG, min(dur, (pg + 1) * PG); W = int((r1 - r0) * pxs) + M + 8; im = Image.new('RGB', (W, H1 + H2 + 40), (12, 12, 16)); dr = ImageDraw.Draw(im)
    cols = np.clip(((np.arange(W - M - 8) / pxs + r0) * sr - N / 2) / hop, 0, nf - 1).astype(int); sp = Sd[cols][:, bi].T[::-1]; im.paste(Image.fromarray(cmap((sp + 90) / 80)), (M, H1 + 20))
    ydb = lambda v: 14 + (0 - max(-60, min(0, v))) / 60 * (H1 - 8)
    for g in (0, -6, -12, -24, -36, -48, -60): dr.line([(M, ydb(g)), (W - 8, ydb(g))], fill=(45, 45, 55)); dr.text((4, ydb(g) - 5), '%d' % g, fill=(150, 150, 160))
    for f_ in (50, 100, 200, 500, 1000, 2000, 5000, 10000):
        if f_ < sr / 2: yy = H1 + 20 + H2 - 1 - int(np.searchsorted(fy, f_)); dr.line([(M - 4, yy), (M, yy)], fill=(200, 200, 200)); dr.text((2, yy - 5), ('%dk' % (f_ // 1000)) if f_ >= 1000 else str(f_), fill=(150, 150, 160))
    X = lambda r: M + (r - r0) * pxs
    k0, k1 = int(r0 / 0.05), min(nb_, int(r1 / 0.05)); pre = [(X(r['r'] + 0.5), ydb(r['pre'])) for r in rows if r0 <= r['r'] < r1]
    if len(pre) > 1: dr.line(pre, fill=(120, 120, 120))
    dr.line([(X(k * 0.05), ydb(pk[k])) for k in range(k0, k1)], fill=(220, 70, 60)); dr.line([(X(k * 0.05), ydb(rms[k])) for k in range(k0, k1)], fill=(90, 150, 255))
    for r in range(int(r0), int(r1) + 1, 5): dr.line([(X(r), H1 + 20 + H2), (X(r), H1 + 26 + H2)], fill=(200, 200, 200)); dr.text((X(r) + 2, H1 + 24 + H2), '%.1f' % r2s(r), fill=(200, 200, 200))
    for t0, nm in rep['info']['anchors']:
        rr = float(np.interp(t0, mp[:, 1], mp[:, 0]))
        if r0 <= rr < r1 and mp[0, 1] <= t0 <= mp[-1, 1]: dr.line([(X(rr), 12), (X(rr), H1 + 20 + H2)], fill=(0, 190, 200)); dr.text((X(rr) + 2, 1), nm, fill=(0, 220, 230))
    for t in merged:
        if r0 <= t[0] < r1: yy = H1 + 20 + H2 - 1 - int(np.searchsorted(fy, t[3])); dr.rectangle([X(t[0]), yy - 3, X(t[0] + t[2]), yy + 3], outline=(0, 255, 120))
    im.save(P('sheet%d.png' % pg))
print('sheet: %d page(s), %d narrow tones -> %s' % (int(np.ceil(dur / PG)), len(merged), P('sheet*.png')))
