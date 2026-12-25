#!/usr/bin/env node
/* The film as a phone plays it (mob20, round 20): a phone profile (touch, small screen, device pixel ratio 3; portrait 412x915 or
   landscape 915x412) with the main thread throttled (CDP Emulation.setCPUThrottlingRate, --cpu 4), the whole film played in real time by
   hand: each frame is one __st.tick(dt) where dt is what the frame before it took (never less than the display's 1/60 s, or 1/30 s when
   the quality is on Low, which caps there), so a slow frame makes the next step longer exactly as on the device, and the film's own
   automatic quality / phone mode reacts as it would.
   Reports per second of film: frames drawn, mean and worst ms per frame, the part of it spent inside renderer.render, frames over 50 and
   100 ms, the real time that second of film took (the film has its own slow motion and hit-stops, so this is not always 1 s), and the real
   time LOST: the part of any frame beyond the 0.2 s the film's clock can step at once (SCENE_DT_MAX, 17_game), i.e. unintended slow motion. Also: load time (navigation to the
   first frame ready), the JS heap (start, peak, end), draw calls, the quality level the film chose.
   The browser is headless swiftshader: the rasteriser runs in the GPU process, which is NOT throttled, so the numbers are the JS (the
   simulations, three.js's CPU side, the GL command stream), which is what binds on a phone (docs/r19_perf.md).
   usage: node tools/phone_perf.js --html snaptrap.html [--models ps1,detailed] [--cpu 4] [--orient landscape|portrait] [--from 0] [--to end]
          [--ls k=v,..] [--phone auto|on|off] [--quality auto|low|high] [--json out.json] [--label name] [--prof K]
   --prof K: the same run under the sampling profiler (CDP, 200 us): JS self time per frame by source file and the K hottest functions
   (use it with --from / --to on a stretch of the film; the sampler slows the page, so read it for proportions). */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'ps1,detailed', cpu: '4', orient: 'landscape', from: '0', to: 'end', ls: '', phone: null, quality: null, json: null, label: '', noload: false, prof: '0' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); if (k === 'noload') o.noload = true; else o[k] = a[++i]; }
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const out = { label: o.label, html: path.basename(o.html), cpu: +o.cpu, orient: o.orient, runs: [] };
  for (const model of o.models.split(',')) {
    const vp = o.orient === 'portrait' ? { width: 412, height: 915 } : { width: 915, height: 412 };
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript(([m, kv, ph, q]) => { try { localStorage.setItem('snaptrap-models', m); if (ph) localStorage.setItem('snaptrap-phone', ph); if (q) localStorage.setItem('snaptrap-quality', q);
      if (kv) for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, [model, o.ls, o.phone, o.quality]);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +o.cpu });
    const t0 = Date.now();
    await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 900000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 900000, polling: 100 });
    const loadMs = Date.now() - t0;
    const info = await p.evaluate(() => { const s = window.__st, R = s.dbg.renderer, c = R.domElement, pt = performance.getEntriesByType('paint').map((e) => [e.name, Math.round(e.startTime)]);
      return { canvas: [c.width, c.height], css: [innerWidth, innerHeight], dpr: devicePixelRatio, glPR: R.getPixelRatio(), paint: pt, heap: performance.memory.usedJSHeapSize, phone: window.__st.phone ? window.__st.phone() : null, ver: (document.title || '') }; });
    console.log(`\n== ${model}  cpu x${o.cpu}  ${o.orient} ${vp.width}x${vp.height}  load ${(loadMs / 1000).toFixed(1)} s  canvas ${info.canvas.join('x')}  heap ${(info.heap / 1048576).toFixed(0)} MB  phone ${JSON.stringify(info.phone)}`);
    await p.evaluate(() => { const s = window.__st, R = s.dbg.renderer; s.start('play'); s.manual(true); s.S.speed = 1; R.info.autoReset = false;
      const rr = R.render.bind(R); window.__pp = { rms: 0 }; R.render = function (sc, cm) { const a = performance.now(); rr(sc, cm); window.__pp.rms += performance.now() - a; }; });
    const end = await p.evaluate(() => { const s = window.__st; s.setT(1e9); const e = s.t; s.setT(0); return e; });
    const T0 = +o.from, T1 = o.to === 'end' ? end : Math.min(end, +o.to);
    await p.evaluate((T0) => { const s = window.__st; s.setT(T0); s.tick(16.7); s.tick(16.7); s.play(true); window.__pp.dt = 16.7; }, T0);
    if (+o.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
    const secs = []; let peak = info.heap, realTot = 0, done = false;
    for (let T = Math.floor(T0); T < T1 && !done; T++) {
      const r = await p.evaluate(([Tn, END]) => { const s = window.__st, R = s.dbg.renderer, pp = window.__pp, q = () => (document.getElementById('o-quality') || {}).textContent || '';
        let n = 0, tot = 0, mx = 0, l50 = 0, l100 = 0, real = 0, lost = 0, calls = 0, tris = 0; pp.rms = 0; const ta = s.t;
        while (s.t < Tn - 1e-6 && s.t < END - 1e-4 && n < 400) { const low = /low/i.test(q()), dt = Math.max(low ? 33.4 : 16.7, pp.dt); R.info.reset(); const a = performance.now(); s.tick(dt); const ms = performance.now() - a; pp.dt = ms;
          n++; tot += ms; real += dt; lost += Math.max(0, dt - 200); if (ms > mx) mx = ms; if (ms > 50) l50++; if (ms > 100) l100++; calls += R.info.render.calls; tris += R.info.render.triangles; if (s.t <= ta && n > 3) break; }
        return { n, ms: tot / Math.max(1, n), mx, l50, l100, real: real / 1000, lost: lost / 1000, film: s.t - ta, rms: pp.rms / Math.max(1, n), calls: Math.round(calls / Math.max(1, n)), tris: Math.round(tris / Math.max(1, n)), heap: performance.memory.usedJSHeapSize, q: q(), t: s.t, stuck: s.t <= ta }; }, [T + 1, end]);
      if (r.stuck || r.film <= 0 || r.t >= end - 1e-4) done = true;
      peak = Math.max(peak, r.heap); realTot += r.real;
      const row = { t: T, n: r.n, ms: +r.ms.toFixed(1), max: +r.mx.toFixed(0), render: +r.rms.toFixed(1), over50: r.l50, over100: r.l100, lost: +r.lost.toFixed(2), realS: +r.real.toFixed(2), draws: r.calls, tris: r.tris, heapMB: +(r.heap / 1048576).toFixed(0), q: r.q };
      secs.push(row);
      console.log(`t ${String(T).padStart(3)}  ${String(r.n).padStart(3)} fr  ${row.ms.toFixed(1).padStart(6)} ms (max ${String(row.max).padStart(4)}, render ${row.render.toFixed(1).padStart(5)})  >50: ${String(r.l50).padStart(2)}  >100: ${String(r.l100).padStart(2)}  real ${row.realS.toFixed(2)} s, lost ${row.lost.toFixed(2)} s  draws ${String(row.draws).padStart(3)}  heap ${row.heapMB} MB  ${row.q}`);
    }
    if (+o.prof) { const { profile } = await cdp.send('Profiler.stop'), fr = secs.reduce((s, r) => s + r.n, 0) || 1;
      const src = fs.readFileSync(o.html, 'utf8').split('\n'), marks = []; src.forEach((l, i) => { const m = l.match(/^\/\* ===== (\S+) ===== \*\//); if (m) marks.push([i, m[1]]); });
      const at = (ln) => { let f = ['page', 0]; for (const m of marks) if (m[0] <= ln) f = [m[1], m[0]]; else break; return f; };
      const tn = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])); profile.samples.forEach((id, i) => tn.set(id, (tn.get(id) || 0) + profile.timeDeltas[i] / 1000));
      const files = new Map(), fns = new Map();
      for (const [id, ms] of tn) { const cf = byId.get(id).callFrame, own = cf.url.startsWith('file:'), [f, l0] = own ? at(cf.lineNumber) : [cf.url ? 'three.js' : cf.functionName, 0];
        files.set(f, (files.get(f) || 0) + ms); const k = f + ' ' + (cf.functionName || '(anon)') + (own ? ':' + (cf.lineNumber - l0) : ''); fns.set(k, (fns.get(k) || 0) + ms); }
      console.log(`-- profile, ms per frame over ${fr} frames (cpu x${o.cpu}), by file:`);
      console.log([...files].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([f, ms]) => (ms / fr).toFixed(2).padStart(8) + '  ' + f).join('\n'));
      { const inc = new Map(), kids = new Map(profile.nodes.map((n) => [n.id, n.children || []])), name = (n) => { const cf = n.callFrame, own = cf.url.startsWith('file:'); const [f, l0] = own ? at(cf.lineNumber) : [cf.url ? 'three.js' : '', 0]; return f + ' ' + (cf.functionName || '(anon)') + (own ? ':' + (cf.lineNumber - l0) : ''); };
        const walk = (id, seen) => { const n = byId.get(id), k = name(n); let tot = tn.get(id) || 0; const fresh = !seen.has(k); if (fresh) seen.add(k); for (const c of kids.get(id)) tot += walk(c, seen); if (fresh) { seen.delete(k); inc.set(k, (inc.get(k) || 0) + tot); } return tot; };
        walk(profile.nodes[0].id, new Set());
        console.log('-- inclusive (a function and all it calls), ms per frame:'); console.log([...inc].filter(([k]) => !/^ \(/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, +o.prof).map(([f, ms]) => (ms / fr).toFixed(2).padStart(8) + '  ' + f).join('\n')); }
      console.log('-- by function:'); console.log([...fns].sort((a, b) => b[1] - a[1]).slice(0, +o.prof).map(([f, ms]) => (ms / fr).toFixed(2).padStart(8) + '  ' + f).join('\n')); }
    const all = secs.filter((s) => s.n), fr = all.reduce((s, r) => s + r.n, 0), mean = all.reduce((s, r) => s + r.ms * r.n, 0) / Math.max(1, fr), film = all.length;
    const sum = { model, loadS: +(loadMs / 1000).toFixed(1), frames: fr, meanMs: +mean.toFixed(1), fps: +(fr / Math.max(1e-6, realTot)).toFixed(1), worstSecMs: Math.max(...all.map((r) => r.ms)), maxMs: Math.max(...all.map((r) => r.max)), over50: all.reduce((s, r) => s + r.over50, 0), over100: all.reduce((s, r) => s + r.over100, 0),
      lostS: +all.reduce((s, r) => s + r.lost, 0).toFixed(2), realS: +realTot.toFixed(1), filmS: film, heapStartMB: +(info.heap / 1048576).toFixed(0), heapPeakMB: +(peak / 1048576).toFixed(0), canvas: info.canvas, phone: info.phone, quality: all.length ? all[all.length - 1].q : '' };
    console.log(`== ${model}: ${fr} frames, mean ${sum.meanMs} ms (${sum.fps} fps), worst second ${sum.worstSecMs} ms, worst frame ${sum.maxMs} ms, >50 ms: ${sum.over50}, >100 ms: ${sum.over100}, real time lost to slow motion: ${sum.lostS} s, real ${sum.realS} s for ${film} s of film, heap ${sum.heapStartMB} -> peak ${sum.heapPeakMB} MB, load ${sum.loadS} s`);
    out.runs.push({ sum, secs }); await ctx.close();
  }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(out, null, 1));
  await b.close();
})();
