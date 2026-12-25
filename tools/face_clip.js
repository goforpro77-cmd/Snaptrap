#!/usr/bin/env node
/* Her face at real speed, through the film's own lens (round 20, face20). Plays the film continuously (window.__st.tick at a fixed step: the
   sims run, nothing is reset by seeks) from --t0 to --t1 and writes, per frame, the film frame (JPEG) and a line of data: scene time, shot
   name, the subtitle, FACE (rounded), and where her head is on screen (centre px, radius px, how far it faces the lens: 1 = straight at it).
   tools/face_clip_sheet.py turns that into a side-by-side clip (film | face crop | FACE read-outs) and per-shot contact sheets.
   usage: node tools/face_clip.js --html snaptrap.html --out DIR [--models ps1|detailed] [--t0 0 --t1 end] [--fps 15] [--size 960x540]
                                  [--ls k=v,k=v] [--pre 1.0] [--nojpg] [--data]
   --pre S: play S seconds of film before t0 first, so the sims and springs have settled. --nojpg: no frames written. --data: nothing is drawn at all (the rows only; the same frames as a drawn run: the steps are fixed). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'face_clip', models: 'ps1', t0: '0', t1: null, fps: '15', size: '960x540', ls: null, pre: '1.0', q: '0.8' };
for (let i = 0; i < a.length; i++) { if (a[i] === '--nojpg') opt.nojpg = 1; else if (a[i] === '--data') opt.nojpg = opt.data = 1; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const [W, H] = opt.size.split('x').map(Number); fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, kv]) => { try { localStorage.setItem('snaptrap-models', m); if (kv) for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } } catch (e) {} }, [opt.models, opt.ls]);
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 300000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#ui,#hud,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  const end = await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hud = false; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); return +document.getElementById('tread').textContent.split('/')[1]; });
  const t0 = +opt.t0, t1 = opt.t1 === null ? end : +opt.t1, step = 1000 / +opt.fps, pre = Math.min(+opt.pre, t0);
  await p.evaluate(([t, pre, step, norender]) => { const s = window.__st; if (norender) s.dbg.renderer.render = () => {}; s.setT(t - pre); s.manual(true); s.play(true); for (let x = 0; x < pre * 1000 - 1e-6; x += step) s.tick(step); }, [t0, pre, step, !!opt.data]);
  const rows = []; let n = 0, lastT = -1, stall = 0; const T0 = Date.now();
  for (;;) {
    const r = await p.evaluate(([step, jpg, q]) => { const s = window.__st, d = s.dbg, T = d.THREE; s.tick(step); const t = s.t, P = d.pose(t);
      let shot = ''; try { const sh = d.stagedShots(t, P); shot = (sh[d.shotIndex(t, P)] || [''])[0]; } catch (e) {}
      d.char.updateMatrixWorld(true); d.cam.updateMatrixWorld(true); const h = d.R.head, m = h.matrixWorld, c = new T.Vector3(0, 0.1, 0.03).applyMatrix4(m), u = new T.Vector3(0, 0.2, 0.03).applyMatrix4(m), q4 = new T.Quaternion().setFromRotationMatrix(m);
      const f = new T.Vector3(0, 0, 1).applyQuaternion(q4), cam = d.cam, toC = cam.position.clone().sub(c), dist = toC.length(); toC.normalize();
      const cv = d.renderer.domElement, pc = c.clone().project(cam), pu = u.clone().project(cam), W = cv.clientWidth, H = cv.clientHeight;
      const F = window.__face.FACE, o = {}; for (const k in F) o[k] = typeof F[k] === 'number' ? +F[k].toFixed(3) : F[k];
      const bark = document.getElementById('bark'), row = { t: +t.toFixed(3), shot, bark: bark && !bark.hidden ? bark.textContent : '', x: +((pc.x * 0.5 + 0.5) * W).toFixed(1), y: +((0.5 - pc.y * 0.5) * H).toFixed(1),
        r: +(Math.hypot((pu.x - pc.x) * W * 0.5, (pu.y - pc.y) * H * 0.5)).toFixed(1), face: +f.dot(toC).toFixed(3), z: +pc.z.toFixed(4), dist: +dist.toFixed(3), F: o, tiles: (() => { try { return window.__face.tiles(); } catch (e) { return null; } })(),
        fwd: f.toArray().map((v) => +v.toFixed(3)), head: c.toArray().map((v) => +v.toFixed(3)) };
      try { const w = (b) => new T.Vector3().setFromMatrixPosition(b.matrixWorld).toArray().map((v) => +v.toFixed(4)); row.br = (d.R.braids || []).map((ch) => ch.map(w)); row.sp = [w(d.R.spine), w(d.R.chest || d.R.spine), w(d.R.hips || d.R.spine)]; } catch (e) {}   // (the braids' bones and her trunk, for the hair audit)
      return [row, jpg ? cv.toDataURL('image/jpeg', q) : null]; }, [step, !opt.nojpg, +opt.q]);
    const row = r[0]; if (row.t > t1 + 1e-6) break; if (row.t <= lastT) { if (++stall > 40) break; } else stall = 0; lastT = row.t; row.i = n;   // (a slow-motion beat can hold a rounded t for a few frames; the film's end holds it for good)
    if (r[1]) fs.writeFileSync(path.join(opt.out, 'f' + String(n).padStart(5, '0') + '.jpg'), Buffer.from(r[1].split(',')[1], 'base64'));
    rows.push(row); n++;
    if (n % 150 === 0) console.log(`  ${opt.models} t=${row.t.toFixed(2)} (${n} frames, ${((Date.now() - T0) / n).toFixed(0)} ms/frame) ${row.shot}`);
    if (row.t >= end - step / 1000) break;
  }
  fs.writeFileSync(path.join(opt.out, 'rows.json'), JSON.stringify({ models: opt.models, fps: +opt.fps, size: [W, H], t0, t1, rows }));
  await b.close(); console.log(`${rows.length} frames -> ${opt.out}`);
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
