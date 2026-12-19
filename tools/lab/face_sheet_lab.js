#!/usr/bin/env node
/* Shoot the face lab headless: every (models, ear, face) combination asked for, each expression, at each yaw; then a labelled sheet.
   usage: node tools/lab/face_sheet_lab.js [--html tools/lab/face_lab.html] [--out DIR] [--models detailed,ps1] [--ears A,B,C,D] [--faces 1,2,3,4]
          [--exprs neutral] [--yaws 0,0.7,1.57] [--shots expr@yaw,...] [--hat 0] [--zoom 1] [--size 420x420] [--sheet PATH] [--cols N] [--teeth 0..3] [--hair 0..3] [--grid ears|faces|teeth|hair|all]
   Each combination is one page load (the head is built at load). Shots are cropped to the 3D view. Needs python3 + PIL for the sheet.
   --grid ears: the face is fixed (first of --faces), rows = ears; faces: rows = faces with the first ear; all: every pair (default). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), o = { html: path.join(__dirname, 'face_lab.html'), out: 'shots/lab', models: 'detailed,ps1', ears: 'A,B,C,D', faces: '1,2,3,4', teeth: '0', hair: '0', exprs: 'neutral', yaws: '0,0.7,1.57', hat: '0', zoom: '1', size: '420x420', sheet: null, grid: 'all', title: '', pose: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
const L = (s) => String(s).split(',').filter(Boolean);
(async () => {
  fs.mkdirSync(o.out, { recursive: true });
  const [W, H] = o.size.split('x').map(Number), side = 290;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W + side, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, '../vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 1500))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errs.push('console: ' + m.text()); });
  const combos = [];
  for (const m of L(o.models)) {
    if (o.grid === 'ears') for (const e of L(o.ears)) combos.push([m, e, L(o.faces)[0]]);
    else if (o.grid === 'faces') for (const f of L(o.faces)) combos.push([m, L(o.ears)[0], f]);
    else if (o.grid === 'pose') for (const v of o.pose.split(';')) combos.push([m, L(o.ears)[0], L(o.faces)[0], L(o.teeth)[0], L(o.hair)[0], v]);
    else if (o.grid === 'teeth' || o.grid === 'hair') for (const v of L(o[o.grid])) combos.push([m, L(o.ears)[0], L(o.faces)[0], o.grid === 'teeth' ? v : L(o.teeth)[0], o.grid === 'hair' ? v : L(o.hair)[0]]);
    else for (const e of L(o.ears)) for (const f of L(o.faces)) combos.push([m, e, f]);
  }
  const rows = [];
  for (const [m, e, f, tt = L(o.teeth)[0], hh = L(o.hair)[0], pz = o.grid === 'pose' ? '' : o.pose] of combos) {
    const url = 'file://' + path.resolve(o.html) + `?models=${m}&ear=${e}&face=${f}&teeth=${tt}&hair=${hh}&hat=${o.hat}&spin=0&pose=${pz}`;
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 300000 });
    await p.waitForFunction(() => window.__lab && window.__lab.ready, null, { timeout: 300000 });
    await p.evaluate(() => { window.__labHold = true; });
    await p.evaluate((z) => window.__lab.zoom(z), +o.zoom);
    const row = []; let n = 0;
    const shots = o.shots ? L(o.shots).map((q) => q.split('@')) : L(o.exprs).flatMap((x) => L(o.yaws).map((y) => [x, y]));
    for (const [x, y] of shots) {
      await p.evaluate(([x, y]) => { window.__lab.setYaw(y); window.__lab.setExpr(x); window.__lab.draw(); }, [x, +y]);
      await p.waitForTimeout(120);
      const file = path.join(o.out, `${m}_${e}${f}t${tt}h${hh}_${String(n++).padStart(2, '0')}_${x}_${y}.png`);
      await p.screenshot({ path: file, clip: { x: side, y: 0, width: W, height: H } }); row.push(file);
    }
    rows.push([`${m === 'ps1' ? 'PS1' : 'detailed'}  ` + (o.grid === 'pose' ? `pose ${pz || 'default'}` : o.grid === 'teeth' ? `teeth T${tt}` : o.grid === 'hair' ? `hair H${hh}` : `ear ${e}  face ${f}`) + `  ${o.grid === 'teeth' || o.grid === 'hair' ? 'ear ' + e + ' face ' + f : ''}`, row]);
    console.log('shot', m, e, f);
  }
  await b.close();
  if (o.sheet) {
    const cols = +(o.cols || rows[0][1].length), spec = JSON.stringify({ rows, cols, title: o.title, labels: o.shots ? L(o.shots).map((q) => q.replace('@', ' · yaw ')) : L(o.exprs).flatMap((x) => L(o.yaws).map((y) => `${x} · yaw ${y}`)) });
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), o.sheet], { input: spec });
    console.log('sheet: ' + o.sheet);
  }
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 20).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
