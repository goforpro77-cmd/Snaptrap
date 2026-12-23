#!/usr/bin/env python3
"""Profiling build (lab18, perf batch): copies a built snaptrap.html and wraps the film's per-frame functions in timers.
The film runs inside one IIFE; its function declarations are local bindings, so they are re-bound to timed wrappers just
before the IIFE closes (the same way 12c hooks gutAnim). Exposes window.__prof = { acc, n, reset(), on }.
Times are inclusive; a nested call of the same name is counted once. The film itself is never changed.
usage: python3 tools/prof_build.py snaptrap.html out.html"""
import re, sys, glob, os
src_html, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(here, '..', 'src')
code = {}
for f in sorted(glob.glob(os.path.join(SRC, '*.js'))): code[os.path.basename(f)] = open(f).read()
alls = '\n'.join(code.values())
decl = set(re.findall(r'^function ([A-Za-z_$][\w$]*)\s*\(', alls, re.M))
def body(name):
    m = re.search(r'^function ' + re.escape(name) + r'\s*\([^)]*\)\s*\{', alls, re.M)
    if not m: return ''
    i = m.end(); d = 1
    while d and i < len(alls):
        c = alls[i]; d += (c == '{') - (c == '}'); i += 1
    return alls[m.end():i]
SMALL = set('sm lerp clamp hash V up wp mix mixA kick pulse lerp3 hyp3 tsto smoothstep inGut herS bodySD poolYAt headW chestAt'.split())
roots = ['frameBody']; seen = set(); order = []
for depth in range(3):
    nxt = []
    for r in roots:
        for n in re.findall(r'(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(', body(r)):
            if n in decl and n not in seen and n not in SMALL and n != 'frameBody': seen.add(n); order.append(n); nxt.append(n)
    roots = nxt
h = open(src_html).read(); k = h.rindex('})();\n</script>')
inj = ['/* ===== prof_build.py: timers ===== */', 'const __P = window.__prof = { acc: Object.create(null), cnt: Object.create(null), on: true, reset() { for (const k in this.acc) { this.acc[k] = 0; this.cnt[k] = 0; } } };',
       'const __W = (n, f) => { let d = 0; __P.acc[n] = 0; __P.cnt[n] = 0; return function () { if (d || !__P.on) return f.apply(this, arguments); d++; const a = performance.now(); try { return f.apply(this, arguments); } finally { __P.acc[n] += performance.now() - a; __P.cnt[n]++; d--; } }; };']
for n in order: inj.append('try { %s = __W("%s", %s); } catch (e) {}' % (n, n, n))
inj.append('{ const r0 = renderer.render.bind(renderer); __P.acc.render = 0; __P.draws = 0; __P.tris = 0; renderer.render = function (s, c) { const a = performance.now(); r0(s, c); __P.acc.render += performance.now() - a; __P.draws += renderer.info.render.calls; __P.tris += renderer.info.render.triangles; }; }')
open(out, 'w').write(h[:k] + '\n'.join(inj) + '\n' + h[k:])
print('wrapped', len(order))
