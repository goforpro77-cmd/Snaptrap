#!/usr/bin/env python3
"""Build docs/flesh_lab.html (round 18, the flesh surface pass): tools/flesh_lab/page.html with the vendor three r128, the shared chunk
library (tools/flesh_lab/flesh_chunks.js) and the lab (tools/flesh_lab/src.js) inlined. Self-contained: no network, no storage."""
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(R, 'tools', 'flesh_lab')
page = open(os.path.join(S, 'page.html')).read()
parts = {'THREE': open(os.path.join(R, 'tools', 'vendor', 'three-r128.min.js')).read(),
         'CHUNKS': open(os.path.join(S, 'flesh_chunks.js')).read(), 'SRC': open(os.path.join(S, 'src.js')).read()}
# the film's own flesh paintings and Phong settings, dumped from snaptrap.html (tools/flesh_lab/dump_film_tex.js): the "Now" swatches
parts['SRC'] = parts['SRC'].replace('/*FILMTEX*/{}', open(os.path.join(S, 'film_tex.json')).read().strip())
for k, x in parts.items():
    assert '</script' not in x.lower(), k
    page = page.replace('<script>/*%s*/</script>' % k, '<script>' + x + '</script>')
out = os.path.join(R, 'docs', 'flesh_lab.html')
open(out, 'w').write(page)
print('built', out, '(%d KB)' % (len(page) // 1024))
