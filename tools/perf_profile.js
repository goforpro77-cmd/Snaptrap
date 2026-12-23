#!/usr/bin/env node
/* Per-frame cost by subsystem (lab18, perf batch). Loads the built page (three.js from the vendored copy), and at each scene time steps
   1 s of frames to warm the simulations, then N frames (1/30 s apart, window.__st.stepTo: one whole frame each) under the sampling CPU
   profiler (CDP, 100 us). Reports per time: ms per frame (wall), draw calls / triangles of all render passes, programs, and the self time
   of the frame split by source file (src/*.js, from the build's "===== file =====" markers) and the top functions.
   NB: headless swiftshader draws on the CPU, so "render" here is not the GPU's cost; the JS rows are real.
   --noprof 1 --reps R: timing only (no sampler; it slows the page), each time measured R times, the fastest kept.
   --lines K also lists the K hottest source lines (src file:line, from the sampler's line ticks).
   usage: node tools/perf_profile.js --html snaptrap.html [--models ps1] [--ls k=v,..] [--times 3,10,..] [--n 20] [--lines 15] [--json out.json] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: null, ls: '', times: '3,10,16,21,26,34,45,55,58,63,67,72,76,80', n: '20', json: null, lines: '0', reps: '1', noprof: '0' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const html = path.resolve(o.html), src = fs.readFileSync(html, 'utf8').split('\n'), marks = [];
  src.forEach((l, i) => { const m = /^\/\* ===== (\S+) ===== \*\//.exec(l); if (m) marks.push([i, m[1]]); });   // 0-based line of each file's start
  const fileAt = (ln) => { let f = '(page)'; for (const [i, n] of marks) { if (i <= ln) f = n; else break; } return f; };
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => console.log('pageerror ' + e));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, kv]) => { try { if (m) localStorage.setItem('snaptrap-models', m); if (kv) for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, [o.models, o.ls]);
  await p.goto('file://' + html, { timeout: 300000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 300000 });
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.cine(); s.manual(true); const R = s.dbg.renderer; R.info.autoReset = false; });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  const N = +o.n, rows = [];
  for (const T of o.times.split(',').map(Number)) {
    await p.evaluate((T) => { const s = window.__st; for (let t = T - 1; t < T - 1e-6; t += 1 / 30) s.stepTo(+t.toFixed(4)); }, T);
    if (!+o.noprof) await cdp.send('Profiler.start');
    let r = null; for (let rep = 0; rep < +o.reps; rep++) { if (rep) await p.evaluate((T) => { const s = window.__st; for (let t = T - 0.5; t < T - 1e-6; t += 1 / 30) s.stepTo(+t.toFixed(4)); }, T);
    const r1 = await p.evaluate(([T, N]) => { const s = window.__st, R = s.dbg.renderer; let tot = 0, calls = 0, tris = 0;
      for (let i = 0; i < N; i++) { R.info.reset(); const a = performance.now(); s.stepTo(+(T + i / 30).toFixed(4)); tot += performance.now() - a; calls += R.info.render.calls; tris += R.info.render.triangles; }
      return { frame: tot / N, draws: Math.round(calls / N), tris: Math.round(tris / N), programs: R.info.programs.length }; }, [T, N]);
    if (!r || r1.frame < r.frame) r = r1; }
    if (+o.noprof) { const row = { t: T, frame: +r.frame.toFixed(2), draws: r.draws, tris: r.tris, programs: r.programs }; rows.push(row); console.log(`t=${T} frame ${row.frame} ms  draws ${row.draws}  tris ${row.tris}  programs ${row.programs}`); continue; }
    const { profile } = await cdp.send('Profiler.stop');
    const dt = profile.timeDeltas, byNode = new Map(); let total = 0;
    profile.samples.forEach((id, i) => { const d = (dt[i + 1] || 0) / 1000; byNode.set(id, (byNode.get(id) || 0) + d); total += d; });
    const files = {}, funcs = {}, lines = {}, per = {};
    for (const n of profile.nodes) { const ms = byNode.get(n.id) || 0; if (!ms || !n.positionTicks) continue; const tt = n.positionTicks.reduce((x, q) => x + q.ticks, 0) || 1;
      if (!(n.callFrame.url || '').endsWith(path.basename(html))) continue;
      for (const q of n.positionTicks) { const ln = q.line - 1, f = fileAt(ln), mk = marks.filter((m) => m[1] === f)[0]; const k = f + ':' + (mk ? ln - mk[0] : ln); lines[k] = (lines[k] || 0) + ms * q.ticks / tt / N; } }
    for (const n of profile.nodes) { const ms = byNode.get(n.id) || 0; if (!ms) continue; const cf = n.callFrame, own = cf.url && cf.url.endsWith(path.basename(html));
      const f = own ? fileAt(cf.lineNumber) : cf.url ? (cf.url.includes('three') ? 'three.js' : 'other') : (cf.functionName || '(native)');
      files[f] = (files[f] || 0) + ms / N; const k = (cf.functionName || '(anon)') + ' ' + f; funcs[k] = (funcs[k] || 0) + ms / N; }
    const top = (m, k) => Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, k).map(([n, v]) => [n, +v.toFixed(2)]);
    const row = { t: T, frame: +r.frame.toFixed(2), draws: r.draws, tris: r.tris, programs: r.programs, files: top(files, 14), funcs: top(funcs, 14) };
    if (+o.lines) row.lines = top(lines, +o.lines);
    rows.push(row);
    console.log(`t=${T} frame ${row.frame} ms  draws ${row.draws}  tris ${row.tris}  programs ${row.programs}`);
    console.log('   files: ' + row.files.map(([n, v]) => `${n} ${v}`).join(' | '));
    console.log('   funcs: ' + row.funcs.slice(0, 10).map(([n, v]) => `${n} ${v}`).join(' | '));
    if (row.lines) console.log('   lines: ' + row.lines.map(([n, v]) => `${n} ${v}`).join(' | '));
  }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(rows, null, 1));
  await b.close();
})();
