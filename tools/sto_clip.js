#!/usr/bin/env node
/* Stomach clip at real speed (r19 sto19): plays as the film does (t += S.speed / fps * slowAt(t), one whole window.__st.stepTo a frame,
   warmed from t0 - pre so the flesh and the sims are live), the clock frozen, the UI hidden, one PNG a frame, ffmpeg -> mp4 at --fps.
   --cam director (the film's lens) | orbit:AZ:EL:DIST (raw render, no post, of the film's frame as shaped for the film lens; degrees round her chest (aimed 0.15 m above it), smoothed over ~0.5 s, from the chamber's long axis;
   the lens is held inside the chamber, 0.35 m short of the wall at rest) | fix:x,y,z:lx,ly,lz | follow:DTHETA:DPHI[:R] (the game's "Follow her" lens, nudged as a drag would; the walls clear it as in play).  Each frame is labelled with t.
   usage: node tools/sto_clip.js --html X --out clip.mp4 [--t0 61.2 --t1 66 --fps 30 --pre 1.5 --w 640 --h 360] [--cam ...] [--ls k=v,..] [--label txt] [--eval JS: run after each step, then a raw render (debugging: hide a mesh)] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', out: 'clip.mp4', t0: '61.2', t1: '66', fps: '30', pre: '1.5', w: '640', h: '360', ls: '', cam: 'director', label: '', models: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +o.w, height: +o.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  if (o.models) await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, o.models);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  await p.evaluate((cam) => { window.__sc = { cam, h: null };
    window.__scStep = (t) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3, c = window.__sc; window.__freeze(1e6 + t * 1000);
      if (c.cam.startsWith('fix:')) { const [, P, L] = c.cam.split(':'); st.camAt(new V(...P.split(',').map(Number)), new V(...L.split(',').map(Number))); }
      st.stepTo(t);
      if (c.cam.startsWith('follow') && !c.fol) { c.fol = true; st.follow(true); const [, dt, dp, r] = c.cam.split(':').map(Number); const o = D.orbit; if (dt) o.theta += dt; if (dp) o.phi += dp; if (r) o.r = r; st.stepTo(t); }
      if (c.cam.startsWith('orbit:')) { const [, az, el, dist] = c.cam.split(':').map(Number), hp = (D.R.chest || D.R.spine).getWorldPosition(new V()).add(new V(0, 0.15, 0));
        c.h = c.h ? c.h.lerp(hp, 0.06) : hp.clone(); const ax = D.away.clone().setY(0).normalize(), up = new V(0, 1, 0), sd = new V().crossVectors(up, ax).normalize(), A = az * Math.PI / 180, E = el * Math.PI / 180;
        const dir = ax.clone().multiplyScalar(Math.cos(A) * Math.cos(E)).addScaledVector(sd, Math.sin(A) * Math.cos(E)).addScaledVector(up, Math.sin(E)), P = c.h.clone().addScaledVector(dir, dist);
        const S0 = D.STO, R0 = D.STO_R, q = new V((P.x - S0.x) / (R0.x - 0.35), (P.y - S0.y) / (R0.y - 0.35), (P.z - S0.z) / (R0.z - 0.35)), l = q.length(); if (l > 1) P.copy(S0).add(new V((P.x - S0.x) / l, (P.y - S0.y) / l, (P.z - S0.z) / l));
        const cam = D.cam, p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov; cam.position.copy(P); cam.lookAt(c.h); cam.fov = 78; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        D.renderer.render(D.scene, cam); cam.position.copy(p0); cam.quaternion.copy(q0); cam.fov = f0; cam.updateProjectionMatrix(); } };   // (rendered raw, no post: the walls keep the film lens's shape; st.camAt's fixed lens trips the spewers, 12dz profile)
  }, o.cam);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sclip')), fps = +o.fps, t0 = +o.t0, t1 = +o.t1;
  const sp = await p.evaluate(() => window.__st.S.speed || 0.75), slow = async (t) => p.evaluate((t) => window.__st.dbg.slowAt(t), t);
  let t = t0 - +o.pre; while (t < t0) { await p.evaluate((t) => window.__scStep(t), t); t += sp / fps * (await slow(t)); }
  t = t0; let k = 0; const cv = p.locator('canvas').first(), ts = [];
  while (t <= t1) { await p.evaluate((t) => window.__scStep(t), t); if (o.eval) { const ev = await p.evaluate(o.eval); if (ev !== undefined && ev !== 0) console.log(t.toFixed(2), JSON.stringify(ev)); await p.evaluate(() => { const D = window.__st.dbg; D.renderer.render(D.scene, D.cam); }); } await cv.screenshot({ path: path.join(dir, `f${String(k).padStart(5, '0')}.png`) }); ts.push(t); k++; t += sp / fps * (await slow(t)); }
  await b.close();
  fs.writeFileSync(path.join(dir, 'ts.txt'), ts.map((x) => x.toFixed(2)).join('\n'));
  // label each frame with t (drawtext needs a font: use the default via fontfile if present)
  const font = ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'].find((f) => fs.existsSync(f));
  const vf = font ? `drawtext=fontfile=${font}:text='${o.label ? o.label.replace(/[:']/g, ' ') + '  ' : ''}%{eif\\:${t0}*100+n*${(sp / fps * 100).toFixed(4)}\\:d}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.5` : 'null';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'), '-vf', vf, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', o.out]);
  fs.rmSync(dir, { recursive: true }); console.log('wrote ' + o.out + ' (' + k + ' frames)' + (errs.length ? ' page errors: ' + errs.slice(0, 2).join(' | ') : ''));
})().catch((e) => { console.error(e); process.exit(3); });
