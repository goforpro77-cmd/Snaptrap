#!/usr/bin/env node
/* Where the frame's CPU time goes, per stretch of the film: plays like frame_profile (one window.__st.stepTo per display frame, t += 1/fps x
   speed x slowAt(t), the page's own loop stopped) under the V8 sampling profiler (CDP Profiler), one profile per --cuts window, and prints
   the top functions by INCLUSIVE time (a function counted once per sample however deep it recurses) and by SELF time, as ms per frame.
   (round 11, session "perf11")
   usage: node tools/cpu_profile.js --html snaptrap.html [--models ps1] [--quality high|low] [--style color] [--fps 60] [--speed 0.75]
          [--cuts 0,20.15,35,50.95,T_END] [--top 25] [--interval 200 (us)] [--self 1]
          [--three path/to/three.js (an unminified r128 build: three's own function names; npm install three@0.128.0)]
   Headless GL is SwiftShader: GPU work done in the GPU process is not in these samples, only what the page's own thread spends. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, quality: null, style: 'color', fps: '60', speed: '0.75', cuts: null, top: '25', interval: '200', w: '320', h: '200', self: '1' };
for (let i = 0; i < a.length; i++) opt[a[i].replace(/^--/, '')] = a[++i];
// html line -> "chunk:line" (build.py marks each chunk with a /* ===== NN_name.js ===== */ line)
const marks = []; fs.readFileSync(opt.html, 'utf8').split('\n').forEach((l, i) => { const m = /^\/\* ===== (\S+) ===== \*\/$/.exec(l); if (m) marks.push([i + 1, m[1]]); });
const where = (ln) => { let k = -1; for (let i = 0; i < marks.length && marks[i][0] < ln; i++) k = i; return k < 0 ? 'html:' + ln : marks[k][1].replace(/\.js$/, '') + ':' + (ln - marks[k][0]); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: opt.three || path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  for (const [k, ls] of [['models', 'snaptrap-models'], ['quality', 'snaptrap-quality']]) if (opt[k]) await p.addInitScript(([m, l]) => { try { localStorage.setItem(l, m); } catch (e) {} }, [opt[k], ls]);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate((style) => { const s = window.__st; s.start('director'); s.play(false); s.style(style); window.__rafOff = true; }, opt.style);
  await p.waitForTimeout(2500);   // (the strands' prewarm runs on timers after load)
  const TA = await p.evaluate(() => window.__st.dbg.world.T_ALL);
  const cuts = (opt.cuts || '0,20.15,35,50.95,T_END').split(',').map((c) => (isNaN(+c) ? TA[c] : +c));
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: +opt.interval });
  const fps = +opt.fps, sp = +opt.speed; let t = cuts[0];
  console.log(`cpu_profile  models ${opt.models || 'detailed'}  quality ${opt.quality || 'auto'}  style ${opt.style}`);
  for (let w = 0; w < cuts.length - 1; w++) {
    const t1 = cuts[w + 1]; let n = 0, wall = 0;
    await cdp.send('Profiler.start');
    while (t < t1) { const r = await p.evaluate(([t, t1, fps, sp]) => { const s = window.__st, D = s.dbg; let n = 0, ms = 0; for (let i = 0; i < 30 && t < t1; i++) { const a = performance.now(); s.stepTo(t); ms += performance.now() - a; n++; t += (1 / fps) * sp * D.slowAt(t); } return { t, n, ms }; }, [t, t1, fps, sp]);
      t = r.t; n += r.n; wall += r.ms; }
    const { profile } = await cdp.send('Profiler.stop');
    const byId = new Map(); for (const nd of profile.nodes) byId.set(nd.id, nd); const parent = new Map(); for (const nd of profile.nodes) for (const c of nd.children || []) parent.set(c, nd.id);
    const key = (nd) => { const f = nd.callFrame; return (f.functionName || '(anon)') + (f.url ? ' ' + (/three/.test(f.url) ? 'three:' + (f.lineNumber + 1) : where(f.lineNumber + 1)) : ''); };
    const incl = new Map(), self = new Map(); let tot = 0;
    const dts = profile.timeDeltas; for (let i = 0; i < profile.samples.length; i++) { const dt = (dts[i + 1] !== undefined ? dts[i + 1] : dts[i]) / 1000; tot += dt;
      let id = profile.samples[i]; const nd = byId.get(id), k0 = key(nd); self.set(k0, (self.get(k0) || 0) + dt); const seen = new Set();
      while (id !== undefined) { const k = key(byId.get(id)); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + dt); } id = parent.get(id); } }
    const busy = tot - (self.get('(idle)') || 0) - (self.get('(program)') || 0);
    console.log(`\n== ${cuts[w].toFixed(2)} - ${t1.toFixed(2)} s: ${n} frames, stepTo ${(wall / n).toFixed(2)} ms/frame (sampled busy ${(busy / n).toFixed(2)} ms/frame, gc ${((self.get('(garbage collector)') || 0) / n).toFixed(2)})`);
    const row = (m, lbl) => { console.log('  ' + lbl); [...m].filter(([k]) => !/^\((idle|program|root)\)/.test(k)).sort((x, y) => y[1] - x[1]).slice(0, +opt.top).forEach(([k, v]) => console.log(`    ${(v / n).toFixed(3).padStart(7)} ms  ${k}`)); };
    row(incl, 'inclusive (ms / frame)'); if (opt.self !== '0') row(self, 'self (ms / frame)');
  }
  if (errs.length) console.log('page errors: ' + errs.slice(0, 5).join(' | '));
  await b.close();
})();
