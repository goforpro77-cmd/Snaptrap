import json, sys, re
src = open(sys.argv[1]).read(); mk = next((m for m in ('spew_clip_sweep.page.js', 'clipsweep.js') if m in src), None)   # (the page script's name, as page_eval prints it)
j = src[src.index('[', src.index(mk)):]
ev = json.loads(j[:j.rindex(']') + 1])
import os
if os.environ.get('NOWALL'): ev=[e for e in ev if e[0]!='stalk-wall']
ev.sort(key=lambda e: (e[0], e[1], e[2], e[3]))
eps = []
for e in ev:
    k = (e[0], e[1], e[2])
    if eps and eps[-1]['k'] == k and e[3] - eps[-1]['t1'] <= 0.11:
        E = eps[-1]; E['t1'] = e[3]; E['n'] += 1
        if e[5] > E['px']: E.update(px=e[5], mm=e[4], tp=e[3], xy=(e[6], e[7]), d=e[8])
    else:
        eps.append(dict(k=k, t0=e[3], t1=e[3], n=1, px=e[5], mm=e[4], tp=e[3], xy=(e[6], e[7]), d=e[8]))
eps.sort(key=lambda E: -E['px'] * min(1, E['n'] / 3))
print(len(ev), 'events,', len(eps), 'episodes')
for E in eps[:int(sys.argv[2]) if len(sys.argv) > 2 else 40]:
    print('%-15s %-4s %-6s %6.2f-%6.2f peak %6.2f  %6.1f mm  %6.1f px  at (%5.2f,%5.2f)  %4.2f m  n=%d' % (*E['k'], E['t0'], E['t1'], E['tp'], E['mm'], E['px'], *E['xy'], E['d'], E['n']))
