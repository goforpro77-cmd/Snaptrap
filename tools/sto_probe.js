#!/usr/bin/env node
/* r19 sto19: per frame (film cadence) the stomach wall at chosen drawn vertices through its stages: A the target (stoPass before the
   flesh), B after the flesh, D the drawn mesh (after the neck, despike, tremor); each as the distance from STO (mm), and bodySD (mm).
   usage: node tools/sto_probe.js --html X --t0 77.15 --t1 77.32 --v 1664,1630 [--warm 1.2] [--ls k=v] */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', t0: '77.15', t1: '77.32', v: '1664', warm: '1.2', ls: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); s.dbg.renderer.render = () => {}; window.__stoCap = {}; });
  const out = await p.evaluate(([t0, t1, vs, warm]) => {
    const st = window.__st, D = st.dbg, S0 = D.STO, M = D.stomach, C = window.__stoCap, sp = st.S.speed || 0.75, L = [];
    let t = t0 - warm; while (t < t0) { st.stepTo(t); t += sp / 60 * D.slowAt(t); }
    while (t <= t1) { st.stepTo(t); const P = M.geometry.attributes.position.array, e = M.matrixWorld.elements; M.updateMatrixWorld(true);
      const row = [t.toFixed(3) + ' ds' + C.r0 + '-' + C.r1];
      for (const q of vs) { const r = Math.floor(q / C.rs), c = (q - r * C.rs) / C.cs, f = (r * C.rsF * C.sub + c * C.csF * C.sub) * 3, x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2];
        const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        const d = (X, Y, Z) => Math.round(Math.hypot(X - S0.x, Y - S0.y, Z - S0.z) * 1000);
        row.push(`${q}(r${r}c${c}) A${d(C.A[f], C.A[f + 1], C.A[f + 2])} B${d(C.B[f], C.B[f + 1], C.B[f + 2])} D${d(wx, wy, wz)} sd${Math.round(D.bodySD(wx, wy, wz) * 1000)}`); }
      L.push(row.join('  ')); t += sp / 60 * D.slowAt(t); }
    return L; }, [+o.t0, +o.t1, o.v.split(',').map(Number), +o.warm]);
  console.log(out.join('\n')); await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
