#!/usr/bin/env node
/* The in-gut world cull (15c, round 11) changes nothing on screen: every frame of a window, played as play steps it (one stepTo per frame),
   the frame's own state is drawn twice more into a test target, once with the cull as the frame used it and once with the whole world drawn
   (shadow maps refreshed both times), and the two pictures are compared pixel for pixel.
   usage: node tools/cull_check.js --html snaptrap.html [--models ps1] [--t0 19.4] [--t1 T_END] [--fps 30] [--speed 0.75] [--views cine,follow]
   prints per view: frames, frames sealed (world hidden), frames whose pictures differ (and the worst: pixels differing, max channel step) */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '19.4', t1: null, fps: '30', speed: '0.75', views: 'cine,follow', w: '320', h: '200' };
for (let i = 0; i < a.length; i++) opt[a[i].replace(/^--/, '')] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const view of opt.views.split(',')) {
    const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
    const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
    await p.evaluate((view) => { const s = window.__st; s.start('director'); s.play(false); if (view === 'follow') s.follow(true); window.__rafOff = true;
      const D = s.dbg, T = D.THREE, w = 320, h = 200; window.__cc = { rt: new T.WebGLRenderTarget(w, h), A: new Uint8Array(w * h * 4), B: new Uint8Array(w * h * 4) }; }, view);
    const T1 = opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.world.T_ALL.T_END);
    let t = +opt.t0; const res = { n: 0, sealed: 0, diff: 0, worst: [0, 0, 0] };
    while (t <= T1) {
      const r = await p.evaluate(([t, t1, fps, sp]) => { const s = window.__st, D = s.dbg, C = D.cull, R = D.renderer, cc = window.__cc, out = [];
        for (let i = 0; i < 20 && t <= t1; i++) { s.stepTo(t);
          const draw = (cull, buf) => { const k = cull ? C.worldCullBegin(t) : 0; R.shadowMap.needsUpdate = true; R.setRenderTarget(cc.rt); R.setClearColor(0x102030, 1); R.render(D.scene, D.cam); C.worldCullEnd(); R.readRenderTargetPixels(cc.rt, 0, 0, 320, 200, buf); R.setRenderTarget(null); return k; };
          const k = draw(true, cc.A); draw(false, cc.B); let n = 0, m = 0; for (let j = 0; j < cc.A.length; j++) { const d = Math.abs(cc.A[j] - cc.B[j]); if (d) { n++; if (d > m) m = d; } }
          out.push([t, k, n, m]); t += (1 / fps) * sp * D.slowAt(t); } return { out, t }; }, [t, T1, +opt.fps, +opt.speed]);
      for (const [tt, k, n, m] of r.out) { res.n++; if (k) res.sealed++; if (n) { res.diff++; if (n > res.worst[1]) res.worst = [tt, n, m]; if (k && res.diff <= 12) console.log(`  ${view} t=${tt.toFixed(3)} sealed, ${n} channel values differ (max step ${m})`); } }
      t = r.t;
    }
    // (a frame that is not sealed draws the same thing twice: any difference there is the renderer's own noise, not the cull)
    console.log(`${view}: ${res.n} frames ${opt.t0}-${T1.toFixed(2)}, sealed ${res.sealed}, differing ${res.diff}${res.diff ? ` (worst t=${res.worst[0].toFixed(3)}: ${res.worst[1]} values, max step ${res.worst[2]})` : ''}${errs.length ? '  page errors: ' + errs.join(' | ') : ''}`);
    bad += res.diff; await p.close();
  }
  await b.close(); console.log(bad ? 'CULL CHECK: DIFFERENCES' : 'CULL CHECK: identical');
})();
