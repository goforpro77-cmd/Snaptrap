#!/usr/bin/env node
/* Frame-time profile: plays the whole cinematic one display frame at a time as play would (t += (1/fps) x speed x slowAt(t), each frame one
   window.__st.stepTo, the page's own loop stopped) and times every frame's CPU cost (real clock): the whole frame, and of it the strands
   (12b RPS.ms / simMs) and the tentacles (12c stats.ms). Reports p50 / p95 / max per --win s of scene time, and the --top worst frames with
   what they spent it on (a frame much dearer than its neighbours is a hitch: a first-use build, a cache fill, a shader compile, GC).
   usage: node tools/frame_profile.js --html snaptrap.html [--models ps1] [--style color] [--quality low|high] [--fps 60] [--speed 0.75] [--win 5] [--top 15]
          [--t0 0] [--t1 T_END] [--json out.json]
   The headless GPU is SwiftShader (the draw is CPU too), so absolute numbers are high; compare builds on the same machine and load. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, style: 'color', fps: '60', speed: '0.75', win: '5', top: '15', t0: '0', t1: null, json: null, w: '320', h: '200' };
for (let i = 0; i < a.length; i++) opt[a[i].replace(/^--/, '')] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (opt.gutlook) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutlook', m); } catch (e) {} }, opt.gutlook);   // (--gutlook wet|classic|lamp|biolum|gel: round 15, 12d1)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.quality) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-quality', m); } catch (e) {} }, opt.quality);   // (--quality low|high|auto, 17_game)
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.gulsquash) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, opt.gulsquash);   // (--gulsquash on|off: round 14b, her squash under the gullet's rings, 12a6)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.walls) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, opt.walls);   // (--walls gpu|cpu: round 10, 12e)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate((style) => { const s = window.__st; s.start('director'); s.play(false); s.style(style); window.__rafOff = true; }, opt.style);
  await p.waitForTimeout(300);
  const T1 = opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.world.T_ALL.T_END);
  const fps = +opt.fps, sp = +opt.speed, rows = []; let t = +opt.t0;
  while (t <= T1) {
    const r = await p.evaluate(([t, t1, n, fps, sp]) => { const out = [], s = window.__st, D = s.dbg, RPS = window.__strands && window.__strands.RPS, TN = window.__tent && window.__tent.stats;
      for (let i = 0; i < n && t <= t1; i++) { if (RPS) RPS.ms = RPS.simMs = 0; if (TN) TN.ms = 0; const a = performance.now(); s.stepTo(t); const ms = performance.now() - a;
        out.push([t, ms, RPS ? RPS.ms : 0, RPS ? RPS.simMs : 0, TN ? TN.ms : 0]); t += (1 / fps) * sp * D.slowAt(t); } return { out, t }; }, [t, T1, 30, fps, sp]);
    rows.push(...r.out); t = r.t;
  }
  await b.close();
  const q = (v, f) => { const s = v.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))] || 0; };
  const W = +opt.win;
  console.log(`frame_profile  models ${opt.models || 'detailed'}  style ${opt.style}  ${rows.length} frames at ${fps} fps x ${sp}`);
  console.log('  window (scene s)   frames   p50 ms   p95 ms   max ms (at t)     strands p95/max   tentacles p95/max');
  for (let w0 = 0; w0 < T1; w0 += W) { const R = rows.filter((r) => r[0] >= w0 && r[0] < w0 + W); if (!R.length) continue; const ms = R.map((r) => r[1]), mx = R.reduce((m, r) => (r[1] > m[1] ? r : m));
    console.log(`  ${String(w0).padStart(5)}-${String(w0 + W).padEnd(8)}  ${String(R.length).padStart(6)}  ${q(ms, 0.5).toFixed(1).padStart(7)}  ${q(ms, 0.95).toFixed(1).padStart(7)}  ${mx[1].toFixed(1).padStart(7)} (${mx[0].toFixed(2)})   ${q(R.map((r) => r[2]), 0.95).toFixed(1).padStart(6)} / ${Math.max(...R.map((r) => r[2])).toFixed(1).padEnd(6)}  ${q(R.map((r) => r[4]), 0.95).toFixed(1).padStart(6)} / ${Math.max(...R.map((r) => r[4])).toFixed(1)}`); }
  // hitches: a frame over 2.5x the median of the 30 frames round it
  const hit = []; for (let i = 0; i < rows.length; i++) { const nb = rows.slice(Math.max(0, i - 15), i + 16).map((r) => r[1]), m = q(nb, 0.5); if (rows[i][1] > 2.5 * m && rows[i][1] - m > 8) hit.push([...rows[i], m]); }
  hit.sort((x, y) => (y[1] - y[5]) - (x[1] - x[5]));
  console.log(`  hitches (frame > 2.5x its neighbours' median and > +8 ms): ${hit.length}`);
  for (const h of hit.slice(0, +opt.top)) console.log(`    t=${h[0].toFixed(3)}  ${h[1].toFixed(1)} ms (neighbours ${h[5].toFixed(1)})  strands ${h[2].toFixed(1)} (sim ${h[3].toFixed(1)})  tentacles ${h[4].toFixed(1)}`);
  const all = rows.map((r) => r[1]); console.log(`  whole film: p50 ${q(all, 0.5).toFixed(1)}  p95 ${q(all, 0.95).toFixed(1)}  p99 ${q(all, 0.99).toFixed(1)}  max ${Math.max(...all).toFixed(1)} ms`);
  if (errs.length) console.log('  page errors: ' + errs.slice(0, 5).join(' | '));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ opt, rows }));
})();
