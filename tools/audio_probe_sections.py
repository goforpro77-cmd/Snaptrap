#!/usr/bin/env python3
"""Round 20 (snd20): two audio_probe runs side by side, by section of the film (scene s): RMS, limiter-input peak, soft-clip samples / s,
voices started / s, and B's band levels. usage: python3 tools/audio_probe_sections.py <A probe.json> <B probe.json>"""
import json, math, sys
A, B = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); T = dict((n, t) for t, n in B['info']['anchors']); g = lambda n, d: T.get(n, d)
secs = [('opening', 0, T['BURST'] - 1), ('hunt', T['BURST'], T['SNAP']), ('gullet', T['GULP'], T['FALL']), ('stomach', T['SPLASH'], g('EVB0', T['CLENCH'] - 1.8) - 0.1), ('evbeat', g('EVB0', 1e9), g('EVS0', 1e9)), ('evseq', g('EVS0', 1e9), T['CLENCH'] - 1.8),
        ('finale', T['CLENCH'], T['STILL']), ('later', T['BONES'] + 0.6, T['AFTER']), ('card', T['CARD'], T['END'])]
def agg(P, a, b, k):
    v = [r[k] for r in P['rows'][:-4] if a <= r['t'] < b and k in r]
    if not v: return float('nan')
    if k in ('rms', 'sub', 'low', 'mid', 'high', 'air'): return 10 * math.log10(sum(10 ** (x / 10) for x in v) / len(v))
    return max(v) if k in ('pk', 'pre') else sum(v) / len(v)
for nm, P in (('A', A), ('B', B)): print(nm, sys.argv[1 if nm == 'A' else 2], P['total'], 'tones', len(P.get('tones', [])), 'doubles', len(P['doubles']))
print('%-8s  rms A > B      pre-peak A > B   >0.7/s A > B   vox/s A > B  | B: sub   low    mid   high  | A: low    mid' % 'section')
for n, a, b in secs:
    if a > 1e8: continue
    print('%-8s %6.1f >%6.1f  %6.1f >%6.1f   %5.0f >%5.0f   %5.0f >%5.0f  | %6.1f %6.1f %6.1f %6.1f  | %6.1f %6.1f' % (n, agg(A, a, b, 'rms'), agg(B, a, b, 'rms'), agg(A, a, b, 'pre'), agg(B, a, b, 'pre'), agg(A, a, b, 'o7'), agg(B, a, b, 'o7'), agg(A, a, b, 'vox'), agg(B, a, b, 'vox'), agg(B, a, b, 'sub'), agg(B, a, b, 'low'), agg(B, a, b, 'mid'), agg(B, a, b, 'high'), agg(A, a, b, 'low'), agg(A, a, b, 'mid')))
