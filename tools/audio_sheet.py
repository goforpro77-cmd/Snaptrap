#!/usr/bin/env python3
"""Round 15 (pol15a): a picture of tools/audio_render.js's WAVs: per option, the level (peak and RMS per 50 ms, dBFS) and a spectrogram
(20 Hz - 8 kHz, log), on scene time (the report's real->scene map), with the gut's anchors marked.
usage: python3 tools/audio_sheet.py <dir with report.json> [--tag ""] [--from 19 --to 70] [--out sheet.png] [--modes full,classic]"""
import sys, json, wave, numpy as np, os
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
a = sys.argv[1:]; d = a[0]; opt = {'tag': '', 'from': None, 'to': None, 'out': None, 'modes': None}
for i in range(1, len(a), 2): opt[a[i][2:]] = a[i + 1]
rep = json.load(open(os.path.join(d, opt['tag'] + 'report.json')))
mp = np.array(rep['map']); r2s = lambda r: np.interp(r, mp[:, 0], mp[:, 1])
modes = opt['modes'].split(',') if opt['modes'] else list(rep['modes'].keys())
ANCH = {'GULP': 20.15, 'SPLASH': None}
fig, axs = plt.subplots(len(modes) * 2, 1, figsize=(22, 4.2 * len(modes)), gridspec_kw={'height_ratios': [1, 1.6] * len(modes)})
for k, m in enumerate(modes):
    w = wave.open(rep['modes'][m]['file']); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, w.getnchannels()).astype(np.float32) / 32767
    mono = x.mean(axis=1); H = int(0.05 * sr); n = len(mono) // H
    blk = np.abs(x[:n * H]).max(axis=1).reshape(n, H); pk = 20 * np.log10(np.maximum(1e-6, blk.max(axis=1))); rms = 20 * np.log10(np.maximum(1e-6, np.sqrt((mono[:n * H].reshape(n, H) ** 2).mean(axis=1))))
    ts = r2s(np.arange(n) * 0.05); ax = axs[2 * k]
    ax.plot(ts, pk, lw=0.6, color='#c33', label='peak'); ax.plot(ts, rms, lw=0.8, color='#236', label='rms'); ax.axhline(-1, color='k', lw=0.5, ls='--'); ax.set_ylim(-60, 1)
    ax.set_title(f"{m}: peak {rep['modes'][m]['peak_dBFS']} dBFS, rms {rep['modes'][m]['rms_dBFS']} dBFS"); ax.grid(alpha=0.3); ax.legend(loc='lower left', fontsize=7)
    N = 4096; hop = 1024; win = np.hanning(N); fr = np.fft.rfftfreq(N, 1 / sr); sel = (fr >= 20) & (fr <= 8000)
    frames = [np.abs(np.fft.rfft(mono[i:i + N] * win))[sel] for i in range(0, len(mono) - N, hop)]
    S = 20 * np.log10(np.maximum(1e-7, np.array(frames).T)); tt = r2s(np.arange(len(frames)) * hop / sr + N / 2 / sr)
    ax2 = axs[2 * k + 1]; ax2.pcolormesh(tt, fr[sel], S, shading='auto', vmin=-60, vmax=40, cmap='magma'); ax2.set_yscale('log'); ax2.set_ylim(20, 8000)
    for axx in (ax, ax2):
        if opt['from']: axx.set_xlim(float(opt['from']), float(opt['to']))
        for t0, nm in rep.get('anchors', []): axx.axvline(t0, color='c', lw=0.6); 
    lo, hi = (float(opt['from']), float(opt['to'])) if opt['from'] else (-1e9, 1e9)
    for t0, nm in rep.get('anchors', []):
        if lo <= t0 <= hi: ax.text(t0, 0, nm, fontsize=6, rotation=90, va='top')
plt.tight_layout(); out = opt['out'] or os.path.join(d, opt['tag'] + 'sheet.png'); plt.savefig(out, dpi=70); print(out)
