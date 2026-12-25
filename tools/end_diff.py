#!/usr/bin/env python3
"""Compare two tools/end_probe.js runs (beats on vs off): row i of each is the same film moment, shift apart. Prints, per quantity, the time
ranges where they differ by more than a tolerance. usage: end_diff.py on.json off.json [shift=36.5]"""
import json, sys
A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2])); sh = float(sys.argv[3]) if len(sys.argv) > 3 else 36.5
n = min(len(A), len(B)); diffs = {}
def add(k, t, d, tol):
    if d > tol: diffs.setdefault(k, []).append((t, d))
for i in range(n):
    a, b = A[i], B[i]; t = a['t']
    assert abs(a['t'] - b['t'] - sh) < 1e-3, (a['t'], b['t'])
    if a.get('shot') != b.get('shot'): diffs.setdefault('shot', []).append((t, '%s | %s' % (a.get('shot'), b.get('shot'))))
    add('shotT', t, abs(a.get('shotT', 0) - b.get('shotT', 0) - sh), 1e-3)
    add('cam.pos', t, max(abs(x - y) for x, y in zip(a['cam'][:3], b['cam'][:3])), 0.005)
    add('cam.fov', t, abs(a['cam'][3] - b['cam'][3]), 0.05)
    add('cam.rot', t, max(min(abs(x - y) for x, y in zip(a['cam'][4:], b['cam'][4:])), 0), 0.005) if False else add('cam.rot', t, 1 - abs(sum(x * y for x, y in zip(a['cam'][4:], b['cam'][4:]))), 2e-5)
    for k in a['b']: add('bone.' + k, t, max(abs(x - y) for x, y in zip(a['b'][k], b['b'][k])), 0.01)
    add('char', t, max(abs(x - y) for x, y in zip(a['char'], b['char'])), 0.002)
    for k in ('pool', 'slow', 'vis', 'sto'): add(k, t, abs(a[k] - b[k]), 1e-3)
    for k in set(a['P']) | set(b['P']):
        if k not in a['P'] or k not in b['P']: diffs.setdefault('P.' + k + ' (missing)', []).append((t, 1)); continue
        add('P.' + k, t, abs(a['P'][k] - b['P'][k]), 36.6 if abs(abs(a['P'][k] - b['P'][k]) - sh) < 1e-2 else 2e-3)
    for k in a['ui']:
        if a['ui'][k] != b['ui'][k]: diffs.setdefault('ui.' + k, []).append((t, '%s | %s' % (a['ui'][k], b['ui'][k])))
print('rows', n, 't', A[0]['t'], '..', A[n - 1]['t'])
for k in sorted(diffs):
    L = diffs[k]; runs = []; s = L[0][0]; p = s
    for t, d in L[1:]:
        if t - p > 0.06: runs.append((s, p)); s = t
        p = t
    runs.append((s, p))
    mx = max(L, key=lambda x: x[1] if not isinstance(x[1], str) else 0)
    print('%-28s n=%4d  max %s at %.2f  runs: %s' % (k, len(L), ('%.4f' % mx[1]) if not isinstance(mx[1], str) else mx[1], mx[0], ' '.join('%.2f-%.2f' % r for r in runs[:8]) + (' ...' if len(runs) > 8 else '')))
