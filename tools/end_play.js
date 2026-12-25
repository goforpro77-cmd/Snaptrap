#!/usr/bin/env node
/* The last act as the player gets it (r20 end20): the page PLAYS (mode "play", hands off, sound on, window.__st.tick at a fixed real step),
   not seeks: every frame is a real frame of the loop, at --fps real frames a second (8 = a slow phone), from --from to the end of the film
   and --tail real seconds past it. Writes a clip (--out, optional), and a JSON log: per frame t, the shot, her bones, the lens, play state,
   the UI (card, stats, bark), and the sound cues fired with their real and scene times (AU.rec).
   usage: node tools/end_play.js --html X --log play.json [--out clip.mp4] [--from 110] [--fps 30] [--tail 12] [--models ps1] [--ls k=v,..] [--w 640 --h 360] [--quality low] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', log: 'play.json', out: '', from: '110', fps: '30', tail: '12', ls: '', models: null, w: '640', h: '360', quality: '', to: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: +o.w, height: +o.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  if (o.models) await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, o.models);
  if (o.quality) await p.addInitScript((m) => { localStorage.setItem('snaptrap-quality', m); }, o.quality);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 600000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 600000 }); await p.waitForTimeout(800);
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#slate,#chapter,#tq,#title,#intro,.panel,header,footer{display:none!important}' });
  await p.evaluate(() => { document.body.classList.add('clean'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
  const info = await p.evaluate((from) => { const s = window.__st; window.__rafOff = true; s.start('play'); s.S.hand = 0; s.S.sound = true; s.setT(from); s.manual(true); s.audio.AU.rec = []; s.play(true);
    return { cues: s.audio.cues(), T: s.dbg.T }; }, +o.from);
  const dir = o.out ? fs.mkdtempSync(path.join(os.tmpdir(), 'eplay')) : null, fps = +o.fps, rows = []; let k = 0, tailN = Math.round(+o.tail * fps), ended = false;
  for (;;) {
    const r = await p.evaluate((ms) => { const s = window.__st, D = s.dbg, V = D.THREE.Vector3, R = D.R; s.tick(ms);
      const B = { head: R.head, chest: R.chest || R.spine, hl: R.armL.hand, hr: R.armR.hand, fl: R.legL.foot || R.legL.kn, fr: R.legR.foot || R.legR.kn, tail: R.tail[R.tail.length - 1] }, b = {};
      for (const k in B) if (B[k]) b[k] = B[k].getWorldPosition(new V()).toArray().map((x) => +x.toFixed(4));
      const el = (id) => { const e = document.getElementById(id); if (!e) return null; const c = getComputedStyle(e); return [e.hidden ? 0 : 1, +(+c.opacity).toFixed(2), e.classList.contains('show') ? 1 : 0, (e.textContent || '').replace(/\s+/g, ' ').slice(0, 60)]; };
      const u = D.renderer && s.dbg.cam; let post = null; try { post = null; } catch (e) {}
      return { t: +s.t.toFixed(4), b, vis: D.char.visible ? 1 : 0, cam: [...D.cam.position.toArray(), D.cam.fov].map((x) => +x.toFixed(4)), rec: s.audio.AU.rec.length, q: document.documentElement.dataset.q || '',
        ui: { card: el('card'), stats: el('stats'), bark: el('bark'), chapter: el('chapter'), slate: el('slate'), play: el('play') } }; }, 1000 / fps);
    rows.push(r); if (dir) await p.locator('canvas').first().screenshot({ path: path.join(dir, `f${String(k).padStart(5, '0')}.png`) }); k++;
    if (o.to && r.t >= +o.to) break;
    if (k > 2 && rows[k - 2].t === r.t && r.ui.play && /Replay/.test(r.ui.play[3])) ended = true;
    if (ended && --tailN <= 0) break; if (k > 20000) break;
  }
  const rec = await p.evaluate(() => { const R = window.__st.audio.AU.rec || [], rd = (v) => typeof v === 'number' ? +v.toFixed(3) : v, c = [], u = [];
    for (const e of R) { if (e.k === 'c') c.push([rd(e.rt), rd(e.ct), e.name, rd(e.arg === undefined ? null : e.arg), e.where === undefined ? null : rd(e.where)]); else { const q = { rt: rd(e.rt), dt: rd(e.dt) }; for (const k in e.p) q[k] = rd(e.p[k]); u.push(q); } }
    return { c, u }; });
  await b.close(); fs.writeFileSync(o.log, JSON.stringify({ info, rows, rec, errs }));
  if (dir) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', o.out]); fs.rmSync(dir, { recursive: true }); }
  console.log('wrote ' + o.log + ' (' + k + ' frames, last t ' + rows[k - 1].t + ')' + (errs.length ? ' page errors: ' + errs.slice(0, 3).join(' | ') : ''));
})().catch((e) => { console.error(e); process.exit(3); });
