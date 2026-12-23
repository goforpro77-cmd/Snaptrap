#!/usr/bin/env node
/* Interleaved frame-time A/B (lab18, perf batch): builds A and B open side by side in one browser, each with its own display loop stopped (__st.manual); at each scene time both are warmed (1 s of
   frames), then measured alternately A, B, A, B, ... (--rounds R, N frames each, 1/30 s apart), the fastest round of each kept, so drift in
   the machine's load falls on both alike. Prints ms per frame (whole frame, as window.__st.stepTo draws it) and draw calls.
   usage: node tools/perf_ab.js --a base.html --b new.html [--models ps1] [--ls k=v,..] [--times 3,10,..] [--n 20] [--rounds 3] [--json out.json] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { a: null, b: null, models: null, ls: '', times: '3,10,16,21,26,34,45,55,58,63,67,72,76,80', n: '20', rounds: '3', json: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (html) => { const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => console.log('pageerror ' + e));
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript(([m, kv]) => { try { if (m) localStorage.setItem('snaptrap-models', m); if (kv) for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, [o.models, o.ls]);
    await p.goto('file://' + path.resolve(html), { timeout: 300000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 300000 });
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.cine(); s.manual(true); s.dbg.renderer.info.autoReset = false; }); return p; };
  const P = [await open(o.a), await open(o.b)], N = +o.n, rows = [];
  const warm = (p, T, back) => p.evaluate(([T, back]) => { const s = window.__st; for (let t = T - back; t < T - 1e-6; t += 1 / 30) s.stepTo(+t.toFixed(4)); }, [T, back]);
  const run = (p, T) => p.evaluate(([T, N]) => { const s = window.__st, R = s.dbg.renderer; let tot = 0, calls = 0;
    for (let i = 0; i < N; i++) { R.info.reset(); const a = performance.now(); s.stepTo(+(T + i / 30).toFixed(4)); tot += performance.now() - a; calls += R.info.render.calls; }
    return { ms: tot / N, draws: Math.round(calls / N) }; }, [T, N]);
  for (const T of o.times.split(',').map(Number)) {
    const best = [null, null];
    for (let r = 0; r < +o.rounds; r++) for (const k of [0, 1]) { await P[k].bringToFront(); await warm(P[k], T, r ? 0.5 : 1); const m = await run(P[k], T); if (!best[k] || m.ms < best[k].ms) best[k] = m; }
    const row = { t: T, a: +best[0].ms.toFixed(2), b: +best[1].ms.toFixed(2), da: best[0].draws, db: best[1].draws }; rows.push(row);
    console.log(`t=${T}  A ${row.a} ms  B ${row.b} ms  (${((row.b / row.a - 1) * 100).toFixed(0)}%)  draws ${row.da} -> ${row.db}`);
  }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(rows, null, 1));
  await b.close();
})();
