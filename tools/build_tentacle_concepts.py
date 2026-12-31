#!/usr/bin/env python3
"""Build docs/tentacle_concepts.html: the spewer concepts' core (everything in tools/spewer_concepts/src.js above its Spewer class, so the
flesh stays the same) + tools/tentacle_concepts/src.js, with three r128 and the notes inlined. Self-contained: no network."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda *p: open(os.path.join(R, 'tools', *p)).read()
core, mark, _ = rd('spewer_concepts', 'src.js').partition('/* ================= a spewer: stalk + head')
assert mark, 'the Spewer marker moved in spewer_concepts/src.js'
# the bump, capped: at this closeness its steepest slopes turned into white specks
a = 'return normalize(abs(det) * sn - sign(det) * (dH.x * r1 + dH.y * r2)); }'
assert a in core, 'perturbN moved'
core = core.replace(a, 'vec3 g = sign(det) * (dH.x * r1 + dH.y * r2) / max(abs(det), 1e-12); g /= 1.0 + 1.6 * length(g); return normalize(sn - g); }')
src = core + rd('tentacle_concepts', 'src.js').replace('/*GIRLSRC*/', rd('tentacle_concepts', 'girl.js')).replace('/*BODYSRC*/', rd('tentacle_concepts', 'body.js')).replace('/*HEADSRC*/', rd('tentacle_concepts', 'heads.js')).replace('/*FALLSRC*/', rd('tentacle_concepts', 'takedown.js')).replace('/*EXTRASRC*/', rd('tentacle_concepts', 'extras.js')).replace('/*GUTSRC*/', rd('tentacle_concepts', 'gut.js')).replace('/*SCENESRC*/', rd('tentacle_concepts', 'scenes.js')).replace('/*PACKSRC*/', rd('tentacle_concepts', 'pack.js')).replace('/*GIRL*/null', rd('tentacle_concepts', 'girl.json')).replace('/*NOTES*/{}', json.dumps(json.loads(rd('tentacle_concepts', 'notes.json'))))
three = rd('vendor', 'three-r128.min.js')
for x in (three, src): assert '</script' not in x.lower()
page = rd('tentacle_concepts', 'page.html').replace('<script>/*THREE*/</script>', '<script>' + three + '</script>').replace('<script>/*SRC*/</script>', '<script>' + src + '</script>')
out = os.path.join(R, 'docs', 'tentacle_concepts.html'); open(out, 'w').write(page); print('built', out, len(page) // 1024, 'KB')
