#!/usr/bin/env node
/* qa19: jumps in continuous playback. Steps the film a frame at a time as play does (window.__st.stepTo, t += 0.75 * slowAt(t) / fps; the draw is
   stubbed out, so it runs at CPU speed) and records, per frame, each everter's mouth (__spr.H[i].Mw; S1-S3, S4 = the sphincter head) and her
   head. Reports every move over a limit between two frames of the same shot. Tools that seek reset the springs and miss or invent these.
   usage: node tools/qa19_jumps.js --html snaptrap.html [--models detailed|ps1] [--from 69] [--to 123.5] [--warm 3] [--fps 30]
          [--ls key=value,..] [--mouth 0.15] [--big 0.5] [--head 0.2] [--json out.json]
   Identical runs differ slightly from "The everter (close)" on: run it two or three times and read the counts as a range. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: 'detailed', from: '69', to: '123.5', warm: '3', fps: '30', ls: '', mouth: '0.15', big: '0.5', head: '0.2', json: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, ls]) => { localStorage.setItem('snaptrap-models', m); for (const s of ls.split(',').filter(Boolean)) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } }, [o.models, o.ls]);
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'commit', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__spr, null, { timeout: 240000 }); await p.waitForTimeout(800);
  const R = await p.evaluate(([t0, t1, warm, fps]) => {
    const s = window.__st, D = s.dbg, H = window.__spr.H, v = new D.THREE.Vector3(), rows = [];
    s.start('play'); s.play(false); window.requestAnimationFrame = () => 0; D.renderer.render = () => {};
    for (let t = t0 - warm; t < t1; t += 0.75 * D.slowAt(t) / fps) {
      s.stepTo(t); if (t < t0) continue;
      D.char.updateMatrixWorld(true); D.R.head.getWorldPosition(v); const P = D.pose(t);
      rows.push({ t, shot: D.stagedShots(t, P)[D.shotIndex(t, P)][0], m: H.map((h) => h && h.g.visible ? h.Mw.toArray() : null), head: v.toArray() });
    }
    return rows;
  }, [+o.from, +o.to, +o.warm, +o.fps]);
  await b.close();
  const d = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]), M = [], h = [];
  for (let i = 1; i < R.length; i++) { const A = R[i - 1], B = R[i]; if (A.shot !== B.shot) continue;
    B.m.forEach((m, k) => { if (m && A.m[k]) { const q = d(m, A.m[k]); if (q > +o.mouth) M.push([B.t, 'S' + (k + 1), q, B.shot]); } });
    const q = d(A.head, B.head); if (q > +o.head) h.push([B.t, 'her head', q, B.shot]); }
  const show = (L) => L.slice().sort((x, y) => y[2] - x[2]).slice(0, 12).forEach((x) => console.log('   ' + x[0].toFixed(3) + '  ' + x[1] + '  ' + x[2].toFixed(2) + ' m  ' + x[3]));
  console.log(R.length + ' frames, ' + o.from + '-' + o.to + ' s, ' + o.models + (o.ls ? ', ' + o.ls : ''));
  console.log('mouth moves over ' + o.big + ' m: ' + M.filter((x) => x[2] > +o.big).length + '; over ' + o.mouth + ' m: ' + M.length); show(M);
  console.log('her head moves over ' + o.head + ' m: ' + h.length); show(h);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(R));
})().catch((e) => { console.error(e); process.exit(1); });
