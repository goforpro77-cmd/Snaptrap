#!/usr/bin/env node
/* Real time at any frame rate (lab18, round 18 perf): plays the film from scene time T for R seconds of real time, the display driven by hand
   at a fixed frame rate (__st.tick(1000 / fps), speed 1), and reports the scene time reached (drift = scene time gained - R; 0 is real time)
   and how far the last frame is from a 60 fps run's stopped at the same scene time (its last tick cut short to land on it): her joints (max mm) and the picture (% of pixels off by more than 16/255: the post effects' grain moves with the frame count, so small steps are noise).
   usage: node tools/fps_drift.js --html snaptrap.html [--models ps1] [--quality high|low|auto] [--from 22,44,64,73] [--real 3] [--fps 60,30,20,15,10,5] [--out dir] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: null, quality: 'high', from: '22,44,64,73', real: '3', fps: '60,30,20,15,10,5', out: null, w: '480', h: '300' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +o.w, height: +o.h } }); p.on('pageerror', (e) => console.log('pageerror ' + String(e).slice(0, 300)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (o.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, o.models);
  if (o.quality) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-quality', m); } catch (e) {} }, o.quality);   // (pinned: on auto a slow run would drop to low and differ from the 60 fps one for that)
  await p.addInitScript(() => { const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); s.manual(true); s.S.speed = 1; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  const joints = () => p.evaluate(() => { const s = window.__st, R = s.dbg.R, v = new s.dbg.THREE.Vector3(), out = []; for (const k of Object.keys(R)) { const j = R[k]; if (j && j.isObject3D) { j.getWorldPosition(v); out.push(v.x, v.y, v.z); } } const c = s.dbg.cam; out.cam = [c.position.x, c.position.y, c.position.z]; return { J: out, cam: out.cam, shot: s.dbg.shotIndex(s.t, s.dbg.pose(s.t)) }; });
  const shot = () => p.locator('canvas').first().screenshot();
  const diff = (A, B) => p.evaluate(async ([A, B]) => { const load = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u; });
    const ia = await load(A), ib = await load(B), w = ia.width, h = ia.height, c = document.createElement('canvas'); c.width = w * 2; c.height = h; const g = c.getContext('2d'); g.drawImage(ia, 0, 0); g.drawImage(ib, w, 0);
    const da = g.getImageData(0, 0, w, h).data, db = g.getImageData(w, 0, w, h).data; let n = 0; for (let j = 0; j < da.length; j += 4) { let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(da[j + k] - db[j + k])); if (d > 16) n++; } return n / (w * h); }, [A.toString('base64'), B.toString('base64')]);
  const R = +o.real, rows = []; if (o.out) fs.mkdirSync(o.out, { recursive: true });
  // play from T at F fps for R s of real time (or, with to: at 60 fps up to scene time `to` exactly, the last tick cut short to land on it)
  const play = (T, F, n, to) => p.evaluate(([T, F, n, to]) => { const s = window.__st; window.__freeze(window.__c0 = (window.__c0 || 0) + 1e6); s.start('play'); s.S.hand = 0; s.S.speed = 1; s.manual(true); s.stepTo(T); s.stepTo(T); s.play(true); let js = 0, k = 0;
    if (to === null) for (let i = 0; i < n; i++) { const c = Date.now(); s.tick(1000 / F); js += Date.now() - c; k++; }
    else { while (s.t + s.dbg.slowAt(s.t) / 60 < to - 1e-9) { s.tick(1000 / 60); k++; } if (to - s.t > 1e-9) s.tick(1000 * (to - s.t) / s.dbg.slowAt(s.t)); }
    s.play(false); return { t: s.t, ms: k ? js / k : 0 }; }, [T, F, n, to]);
  for (const T of o.from.split(',').map(Number)) {
    for (const F of o.fps.split(',').map(Number)) {
      const r = await play(T, F, Math.round(R * F), null), jr = await joints(), J = jr.J, img = await shot();
      const q = await play(T, 60, 0, r.t), jq = await joints(), J0 = jq.J, I0 = await shot(), dc = 1000 * Math.hypot(jr.cam[0] - jq.cam[0], jr.cam[1] - jq.cam[1], jr.cam[2] - jq.cam[2]);   // the 60 fps reference at the scene time this run reached
      let dj = 0; for (let i = 0; i < J.length; i += 3) dj = Math.max(dj, Math.hypot(J[i] - J0[i], J[i + 1] - J0[i + 1], J[i + 2] - J0[i + 2])); dj *= 1000;
      const px = 100 * await diff(I0, img);
      const row = { from: T, fps: F, t: +r.t.toFixed(4), refT: +q.t.toFixed(4), drift: +((r.t - T) - R).toFixed(3), speed: +((r.t - T) / R).toFixed(3), jointMm: +dj.toFixed(1), camMm: +dc.toFixed(1), shot: jr.shot, refShot: jq.shot, px: +px.toFixed(2), msFrame: +r.ms.toFixed(1) };
      rows.push(row); if (o.out) { fs.writeFileSync(path.join(o.out, `f${T}_${F}.png`), img); fs.writeFileSync(path.join(o.out, `f${T}_${F}_ref60.png`), I0); }
      console.log(`from ${T}  ${String(F).padStart(2)} fps  scene +${(r.t - T).toFixed(3)} s in ${R} s real (${(100 * row.speed).toFixed(1)}% speed, drift ${row.drift} s)  vs 60 fps at the same scene time: joints ${dj.toFixed(1)} mm, camera ${dc.toFixed(1)} mm${jr.shot !== jq.shot ? ' (shot ' + jr.shot + ' vs ' + jq.shot + ')' : ''}, pixels > 16/255: ${px.toFixed(2)}%  (${row.msFrame} ms/frame)`);
    }
  }
  if (o.out) fs.writeFileSync(path.join(o.out, 'drift.json'), JSON.stringify(rows, null, 1));
  await b.close();
})();
