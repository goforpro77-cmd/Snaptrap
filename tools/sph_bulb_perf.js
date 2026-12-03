#!/usr/bin/env node
/* Round 8: ms per call of 07d's sphBulbUpdate (the bulbs alone) and sphCollarUpdate (the collar it sits on, bulbs included) at chosen times.
   usage: node tools/sph_bulb_perf.js --html snaptrap.html [--models ps1] t1 t2 ... */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
  await p.evaluate(() => window.__st.start('director'));
  for (const t of ts) {
    for (let s = t - 0.2; s < t; s += 1 / 60) await p.evaluate((s) => window.__st.stepTo(s), s);
    console.log(await p.evaluate((t) => { window.__st.stepTo(t); const S = window.__sph, out = [];
      for (const k of ['thr', 'car']) { const C = S[k].collar, open = k === 'thr' ? 0.3 : 0.3, tm = (f) => { const ms = []; for (let i = 0; i < 15; i++) { const t0 = performance.now(); f(); ms.push(performance.now() - t0); } ms.sort((x, y) => x - y); return ms[7].toFixed(2); };
        out.push(`${k}: collar+bulbs ${tm(() => S.collarUpdate(S[k], open))} ms, bulbs (near her) ${S.bulbUpdate ? tm(() => S.bulbUpdate(S[k], C, true, false, open)) : '-'} ms, bulbs (not near) ${S.bulbUpdate ? tm(() => S.bulbUpdate(S[k], C, false, false, open)) : '-'} ms`); }
      return t + '  ' + out.join('   '); }, t));
  }
  await b.close();
})();
