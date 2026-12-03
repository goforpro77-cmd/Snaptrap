#!/usr/bin/env node
/* Hood check (round 8): the gullet's mouth at the cardia as she drops out of it (T_FALL .. T_SPLASH). Plays scene time at 60 Hz (each frame
   one window.__st.stepTo) and, per frame, for the gullet's last --rows fine rows:
     sim    how far the simulated wall (gulWall.WS) of each row hangs below its own rest ring (m: the largest drop of any of its vertices
            in world y, rest base minus now), the worst row and its drop
     drawn  the same for the DRAWN mesh (gullet.geometry positions: after the despike, the sleeve, the throat / cardia welds), and the
            largest gap between drawn and simulated on those rows (a driver after gulPass moves them)
     dome   how far below the stomach's top (STO_TOP.y) the lowest point of those rows is (m; > 0: hanging into the chamber)
     her    her hips' / head's / feet's height relative to STO_TOP.y
   usage: node tools/hood_check.js --html snaptrap.html [--models ps1] [--wave deep] [--t0 T_FALL-0.3] [--t1 T_SPLASH+0.3] [--rows 14] [--every 1] */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, rows: '14', every: '1', t0: null, t1: null, wave: null };
for (let i = 0; i < a.length; i++) opt[a[i].replace(/^--/, '')] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(500);
  const T = await p.evaluate(() => { const s = window.__st; s.start('play'); s.play(false); return s.dbg.T; });
  const t0 = opt.t0 !== null ? +opt.t0 : T.T_FALL - 0.3, t1 = opt.t1 !== null ? +opt.t1 : T.T_SPLASH + 0.3;
  const res = await p.evaluate(([t0, t1, NR, every]) => {
    const D = window.__st.dbg, W = D.gut.gulWall, rows = W.rowsF, cols = W.colsF, base = W.base, WS = W.WS, top = D.STO_TOP.y, R = D.R, V = D.THREE.Vector3, v = new V();
    const out = [], dt = 1 / 60; for (let t = t0 - 1; t < t0 - 1e-6; t += dt) window.__st.stepTo(t);
    for (let k = 0, t = t0; t <= t1 + 1e-6; k++, t += dt) {
      window.__st.stepTo(t); if (k % every) continue;
      const P = D.gullet.geometry.attributes.position.array; let sw = 0, sr = -1, dw = 0, dr = -1, gap = 0, gr = -1, low = 1e9;
      for (let i = rows - NR; i < rows; i++) for (let j = 0; j < cols; j++) { const o = (i * cols + j) * 3, ds = base[o + 1] - WS[o + 1], dd = base[o + 1] - P[o + 1];
        if (ds > sw) { sw = ds; sr = i; } if (dd > dw) { dw = dd; dr = i; } const g = Math.hypot(P[o] - WS[o], P[o + 1] - WS[o + 1], P[o + 2] - WS[o + 2]); if (g > gap) { gap = g; gr = i; } if (P[o + 1] < low) low = P[o + 1]; }
      R.pelvis.getWorldPosition(v); const hy = v.y - top; R.head.getWorldPosition(v); const hd = v.y - top; let fy = 1e9; for (const L of [R.legL, R.legR]) { L.ft.getWorldPosition(v); fy = Math.min(fy, v.y - top); }
      out.push([t.toFixed(3), sw.toFixed(3), rows - 1 - sr, dw.toFixed(3), rows - 1 - dr, gap.toFixed(3), rows - 1 - gr, (top - low).toFixed(3), hy.toFixed(2), hd.toFixed(2), fy.toFixed(2)].join('\t'));
    }
    return out;
  }, [t0, t1, +opt.rows, +opt.every]);
  console.log('t\tsimDrop\trow(from end)\tdrawnDrop\trow\tdrawn-sim\trow\tbelowTop\thips\thead\tfeet');
  for (const l of res) console.log(l);
  if (errs.length) console.log('page errors:\n  ' + errs.slice(0, 5).join('\n  '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
