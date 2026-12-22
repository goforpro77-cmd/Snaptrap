#!/usr/bin/env python3
"""Build docs/spewer_concepts.html (round 18 spewer head concepts): tools/spewer_concepts/page.html with the vendor three r128 and
tools/spewer_concepts/src.js inlined, and the design notes (tools/spewer_concepts/notes.json) put in. Self-contained: no network."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(R, 'tools', 'spewer_concepts')
page = open(os.path.join(S, 'page.html')).read()
three = open(os.path.join(R, 'tools', 'vendor', 'three-r128.min.js')).read()
src = open(os.path.join(S, 'src.js')).read()
np = os.path.join(S, 'notes.json')
notes = json.load(open(np)) if os.path.exists(np) else {}
src = src.replace('/*NOTES*/{}', json.dumps(notes))
for x in (three, src): assert '</script' not in x.lower()
page = page.replace('<script>/*THREE*/</script>', '<script>' + three + '</script>').replace('<script>/*SRC*/</script>', '<script>' + src + '</script>')
out = os.path.join(R, 'docs', 'spewer_concepts.html')
open(out, 'w').write(page)
print('built', out, '(%d KB)' % (len(page) // 1024))
