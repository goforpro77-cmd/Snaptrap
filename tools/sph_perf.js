#!/usr/bin/env node
/* Round 8: what the creature pass costs at chosen times: per time, the frame is stepped to (60 Hz from 0.3 s before), then gutAnim(t)
   is run again --n times and the median / p90 ms printed (the soft bodies do not step again at the same t; the sphincters' layout,
   strands' draw and the clamps do). usage: node tools/sph_perf.js --html a.html[,b.html] [--models ps1] [--n 25] t1 t2 ... */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, n: '25' }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const html of opt.html.split(',')) {
    const p = await b.newPage({ viewport: { width: 160, height: 100 } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
    await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 });
    await p.evaluate(() => window.__st.start('director'));
    const out = [];
    for (const t of ts) {
      for (let s = t - 0.3; s < t; s += 1 / 60) await p.evaluate((s) => window.__st.stepTo(s), s);
      out.push(await p.evaluate(([t, n]) => { window.__st.stepTo(t); const D = window.__st.dbg, ms = [];
        for (let i = 0; i < n; i++) { const t0 = performance.now(); D.gutAnim(t, 0); ms.push(performance.now() - t0); }
        ms.sort((x, y) => x - y); return `${t}: ${ms[n >> 1].toFixed(2)} / ${ms[Math.floor(n * 0.9)].toFixed(2)} ms`; }, [t, +opt.n]));
    }
    console.log(path.basename(html) + (opt.models ? ' ' + opt.models : '') + '  gutAnim median / p90:  ' + out.join('   '));
    await p.close();
  }
  await b.close();
})();
