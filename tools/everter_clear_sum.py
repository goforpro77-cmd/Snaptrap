import json, sys, math
for f in sys.argv[1:]:
    d = json.load(open(f))['out']; J = []
    for a, b in zip(d, d[1:]):
        for i in range(4):
            for key in ('hp', 'mw'):
                p, q = a[key][i], b[key][i]
                if p and q: J.append((math.dist(p, q), b['t'], i, key))
    J.sort(reverse=True); print(f, 'top head/mouth moves per 0.05 s:', [(round(x[0], 3), x[1], 'S%d' % (x[2] + 1), x[3]) for x in J[:12]])
    mn = {}
    for x in d:
        for k, v in x['gap'].items():
            if k not in mn or v[0] < mn[k][0]: mn[k] = (v[0], x['t'], v[3] if len(v) > 3 else '')
    print('  min gaps', mn)
