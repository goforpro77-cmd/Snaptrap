#!/usr/bin/env python3
"""Concatenate src/ into one self-contained page.

src/00_page.html   markup + CSS, ends with the opening <script> tag
src/NN_*.js        the scene, in order; all chunks share one closure
src/99_tail.html   closes the closure and the document

usage: python3 tools/build.py [--out PATH]   (default: snaptrap.html)
"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
out = root / "snaptrap.html"
if "--out" in sys.argv:
    out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]).resolve()
js = sorted(p for p in src.glob("[0-9][0-9]*.js"))
parts = [(src / "00_page.html").read_text(), "(() => {\n"]
for p in js:
    parts.append(f"/* ===== {p.name} ===== */\n")
    parts.append(p.read_text())
parts.append((src / "99_tail.html").read_text())
out.write_text("".join(parts))
print(f"built {out} ({out.stat().st_size // 1024} KB, {len(js)} chunks)")
