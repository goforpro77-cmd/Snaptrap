#!/usr/bin/env node
/* Film-lens clip by continuous stepping (r18 clamp): the director's lens, the clock frozen, the UI hidden; window.__st.stepTo every dt (scene
   seconds) from t0 - pre (warming the flesh and the sims: a seek resets them) to t1, one PNG a frame from t0, then ffmpeg -> mp4 at 1/dt fps
   (scene time at real speed). usage: node tools/clamp_clip.js --html X --out clip.mp4 [--t0 28 --t1 36 --dt 0.016667 --pre 2 --w 640 --h 360] [--ls k=v,..] [--still t:png] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', out: 'clip.mp4', t0: '28', t1: '36', dt: String(1 / 60), pre: '2', w: '640', h: '360', ls: '', still: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +o.w, height: +o.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } }, o.ls);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip')), dt = +o.dt, t0 = +o.t0, t1 = +o.t1, n = Math.round((t1 - t0) / dt), stills = {};
  for (const e of o.still ? o.still.split(',') : []) { const [t, f] = e.split(':'); stills[Math.round((+t - t0) / dt)] = f; }
  const nPre = Math.round(+o.pre / dt); for (let k = nPre; k > 0; k--) await p.evaluate((t) => window.__st.stepTo(t), t0 - k * dt);
  const cv = p.locator('canvas').first();
  for (let k = 0; k <= n; k++) { await p.evaluate((t) => { window.__freeze(1e6 + t * 1000); window.__st.stepTo(t); }, t0 + k * dt);
    const f = path.join(dir, `f${String(k).padStart(5, '0')}.png`); await cv.screenshot({ path: f }); if (stills[k]) fs.copyFileSync(f, stills[k]); }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(Math.round(1 / dt)), '-i', path.join(dir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', o.out]);
  fs.rmSync(dir, { recursive: true }); console.log('wrote ' + o.out + ' (' + (n + 1) + ' frames)');
})().catch((e) => { console.error(e); process.exit(3); });
