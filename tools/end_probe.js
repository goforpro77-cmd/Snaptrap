#!/usr/bin/env node
/* Last-act probe (r20 end20): steps whole frames at the film's pace from --t0 to --t1 and records, per frame, what the insert clock must
   leave alone: the shot, the lens, her bones, her pose's numbers, the pool. Two runs (beats on / off) are then compared by tools/end_diff.py.
   usage: node tools/end_probe.js --html X --out a.json --t0 112 --t1 140.25 [--models ps1] [--ls k=v,k=v] [--dt 0.025] [--pre 1] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', out: 'probe.json', t0: '112', t1: '140.25', dt: '0.025', pre: '1', ls: '', models: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  if (o.models) await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, o.models);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); });
  const rows = await p.evaluate(([t0, t1, dt, pre]) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3, R = D.R, out = [];
    const flat = (P, pre, o, d) => { if (d > 3) return; for (const k in P) { const v = P[k]; if (typeof v === 'number') o[pre + k] = +v.toFixed(4); else if (v && typeof v === 'object') { if (v.isVector3 || v.isEuler) { o[pre + k + '.x'] = +v.x.toFixed(4); o[pre + k + '.y'] = +v.y.toFixed(4); o[pre + k + '.z'] = +v.z.toFixed(4); } else if (Array.isArray(v) ? v.length < 16 : !v.isObject3D && !v.isQuaternion) flat(v, pre + k + '.', o, d + 1); } } };
    const B = { head: R.head, chest: R.chest || R.spine, hl: R.armL.hand, hr: R.armR.hand, fl: R.legL.foot || R.legL.kn, fr: R.legR.foot || R.legR.kn, tail: R.tail[R.tail.length - 1] };
    const el = (id) => { const e = document.getElementById(id); if (!e) return null; const c = getComputedStyle(e); return [e.hidden ? 0 : 1, +c.opacity, c.display === 'none' ? 0 : 1, (e.textContent || '').slice(0, 40)]; };
    for (let t = t0 - pre; t <= t1 + 1e-6; t += dt) { window.__freeze(1e6 + t * 1000); st.stepTo(t); if (t < t0 - 1e-6) continue;
      const r = { t: +t.toFixed(3), st: +st.t.toFixed(3) }; let P = null; try { P = D.pose(t); } catch (e) { r.poseErr = String(e); }
      try { const L = D.stagedShots(t, P), i = D.shotIndex(t, P); r.shot = L[i][0]; r.shotT = +L[i][1].toFixed(3); } catch (e) { r.shotErr = String(e); }
      r.cam = [...D.cam.position.toArray(), D.cam.fov, ...D.cam.quaternion.toArray()].map((x) => +x.toFixed(4));
      r.b = {}; for (const k in B) if (B[k]) r.b[k] = B[k].getWorldPosition(new V()).toArray().map((x) => +x.toFixed(4));
      r.char = D.char.position.toArray().map((x) => +x.toFixed(4)); r.vis = D.char.visible ? 1 : 0;
      r.pool = +D.poolYAt(t).toFixed(4); r.slow = +D.slowAt(t).toFixed(4); r.sto = D.stomach.visible ? 1 : 0;
      r.P = {}; if (P) flat(P, '', r.P, 0);
      r.ui = { card: el('card'), stats: el('stats'), bark: el('bark'), chapter: el('chapter'), fade: el('fade'), slate: el('slate') };
      out.push(r); }
    return out; }, [+o.t0, +o.t1, +o.dt, +o.pre]);
  await b.close(); fs.writeFileSync(o.out, JSON.stringify(rows)); console.log('wrote ' + o.out + ' ' + rows.length + ' rows' + (errs.length ? ' page errors: ' + errs.slice(0, 3).join(' | ') : ''));
})().catch((e) => { console.error(e); process.exit(3); });
