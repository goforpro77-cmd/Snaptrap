#!/usr/bin/env node
/* Round 7: her progress through a ring's first slide, as the pose clock has it (pump.herM, pure in t), and the ring's bite: per 60 Hz frame
   speed (m/s) and acceleration (m/s^2) of herM, the peak of each, and the lurches (speed maxima) with the catches between them.
   usage: node tools/herm_check.js --html snaptrap.html [--win "20.1,21.3"] [--win ...] [--rows] */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), wins = [], opt = { html: 'snaptrap.html' }, fl = {};
for (let i = 0; i < a.length; i++) { if (a[i] === '--win') wins.push(a[++i].split(',').map(Number)); else if (a[i] === '--rows') fl.rows = 1; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
if (!wins.length) wins.push([20.1, 21.3], [46.2, 47.4]);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
  for (const [t0, t1] of wins) {
    const R = await p.evaluate(([t0, t1]) => { const P = window.__st.dbg.pump, k = t0 > 40 ? 'car' : 'thr', out = []; for (let t = t0; t <= t1 + 1e-9; t += 1 / 60) out.push([t, P.herM(t), k === 'thr' ? P.throatChew(t) : P.sphChew(t)]); return out; }, [t0, t1]);
    const dt = 1 / 60, v = R.map((r, i) => i ? (r[1] - R[i - 1][1]) / dt : 0), ac = v.map((x, i) => i > 1 ? (x - v[i - 1]) / dt : 0);
    const lur = v.map((x, i) => i > 0 && i < v.length - 1 && x > 0.15 && x >= v[i - 1] && x >= v[i + 1] ? `${R[i][0].toFixed(2)}:${x.toFixed(2)}` : null).filter(Boolean);
    console.log(`${t0}..${t1}: herM ${R[0][1].toFixed(3)} -> ${R[R.length - 1][1].toFixed(3)} m; peak speed ${Math.max(...v).toFixed(2)} m/s; peak |accel| ${Math.max(...ac.map(Math.abs)).toFixed(1)} m/s^2; p90 |accel| ${[...ac.map(Math.abs)].sort((x, y) => x - y)[Math.floor(0.9 * ac.length)].toFixed(1)}; lurches ${lur.join(' ')}`);
    if (fl.rows) R.forEach((r, i) => console.log(`  ${r[0].toFixed(3)} m ${r[1].toFixed(3)} v ${v[i].toFixed(2)} a ${ac[i].toFixed(1)} bite ${r[2].toFixed(2)}`));
  }
  await b.close();
})();
