#!/usr/bin/env python3
"""build.py [-o out.html] [--test test/x.js] [--only 10,20]: join page head, three, the src files in order and (for tests) one test script."""
import sys, pathlib, argparse
R = pathlib.Path(__file__).resolve().parent.parent
a = argparse.ArgumentParser(); a.add_argument('-o', default=str(R / 'snapbite.html')); a.add_argument('--test'); a.add_argument('--only'); a = a.parse_args()
fs = sorted((R / 'src').glob('*.js'))
if a.only: fs = [f for f in fs if f.name.split('_')[0] in a.only.split(',')]
if a.test: fs = [f for f in fs if not f.name.startswith('9')]
head = (R / 'src/00_page.html').read_text() if not a.test else '<!DOCTYPE html><meta charset=utf-8><style>body{margin:0;background:#000}canvas{width:100vw;height:100vh;display:block}</style><canvas id=cv></canvas>\n'
three = (R.parent / 'tools/vendor/three-r128.min.js').read_text()
body = '\n'.join(f'/* ---------- {f.name} ---------- */\n' + f.read_text() for f in fs) + ('\n' + pathlib.Path(a.test).read_text() if a.test else '')
pathlib.Path(a.o).write_text(head + '<script>' + three.replace('</script', '<\\/script') + '</script>\n<script>\n"use strict";\n' + body + '\n</script>\n' + ('' if a.test else '</body></html>\n')); print(a.o, len(body) // 1024, 'KB of script')
