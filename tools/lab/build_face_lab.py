#!/usr/bin/env python3
"""Build the face lab: tools/lab/face_lab.html, one self-contained page.

It is the film's own build (src/, as tools/build.py concatenates it) with the lab chunk (tools/lab/face_lab_chunk.js) added at the end
of the closure, so her head, ears, face rig and expressions are the real builders, not copies. Before the scene script runs, a small
script reads the page's URL (?models=detailed|ps1&ear=A|B|C|D&face=1|2|3|4&teeth=0..3&hair=0..3&hat=0|1) into window.__LAB; FOPT (08_character) and LOOK
(01_core, here only) read it. The film itself never sets window.__LAB, so it is unaffected.
three.js r128 comes from cdnjs, falling back to ../vendor/three-r128.min.js offline.

usage: python3 tools/lab/build_face_lab.py [--out PATH]
"""
import pathlib, sys
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
src = root / "src"
out = here / "face_lab.html"
if "--out" in sys.argv:
    out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]).resolve()

page = (src / "00_page.html").read_text()
CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
assert CDN in page, "three.js tag not found in 00_page.html"
pre = """<script>
window.__LAB = (() => { const q = new URLSearchParams(location.search), g = (k, d, ok) => { const v = q.get(k); return v && ok.test(v) ? v : d; };
  return { models: g("models", "detailed", /^(detailed|ps1)$/), ear: g("ear", "C", /^[ABCD]$/), face: g("face", "2", /^[1-4]$/), teeth: g("teeth", "2", /^[0-3]$/), hair: g("hair", "0", /^[0-3]$/), hat: g("hat", "0", /^[01]$/),
    expr: g("expr", "neutral", /^[a-z]+$/), yaw: +(q.get("yaw") || 0.5), spin: g("spin", "1", /^[01]$/), pose: g("pose", "", /^[0-9.,-]+$/) }; })();
document.title = "Snaptrap face lab";
</script>
"""
fallback = '\n<script>if (!window.THREE) document.write(\'<script src="../vendor/three-r128.min.js"><\\/script>\');</script>'
page = page.replace(CDN, pre + CDN + fallback)
page = page.replace("<title>", "<title>Face lab · ", 1) if "<title>" in page else page

js = sorted(p for p in src.glob("[0-9][0-9]*.js"))
parts = [page, "(() => {\n"]
for p in js:
    t = p.read_text()
    if p.name == "01_core.js":
        k = 'localStorage.getItem("snaptrap-models")'
        assert k in t, "LOOK's localStorage read not found in 01_core.js"
        t = t.replace(k, '(window.__LAB && window.__LAB.models) || ' + k, 1)
    parts.append(f"/* ===== {p.name} ===== */\n")
    parts.append(t)
parts.append("/* ===== face_lab_chunk.js ===== */\n")
parts.append((here / "face_lab_chunk.js").read_text())
parts.append((src / "99_tail.html").read_text())
out.write_text("".join(parts))
print(f"built {out} ({out.stat().st_size // 1024} KB, {len(js)} chunks + lab)")
