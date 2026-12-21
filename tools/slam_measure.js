#!/usr/bin/env node
/* round 18 (sph18): measure the sphincters' clench, stepped at 60 Hz (window.__st.stepTo) over the throat (20.0-25.4) and the cardia (46.0-51.0):
   - closure: the grip each ring closes with (07d psGrip at its near side), its peak closing speed (1/s), release fraction (1 - the lowest it
     lets up to between two clenches / its peak), the quiver (its frequency from the zero crossings of the closure's wobble)
   - the rim as drawn: mean lip radius (m), its peak closing speed (m/s) and how far it backs off between clenches as a share of how far it slams in
   - her travel per clench (herM over each clench, m) and her peak speed through the ring (m/s)
   - jitter (the rim redrawn with the lens away, so the camera's iris is not counted): per-vertex reversal of acceleration of the rim between consecutive frames, sqrt(max(0, -a1.a2)) in mm/frame, p95 / p99
   usage: node tools/slam_measure.js --html snaptrap.html [--models ps1] [--grip slam|new|classic] [--json out.json] [--only thr|car] [--set sq=0,qa=0] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, grip: null, json: null, only: null, set: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.grip) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sph17', m); } catch (e) {} }, opt.grip);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play && s.play(false); });
  if (opt.set) await p.evaluate((kv) => { const S = window.__sph.slamApi.SPS; for (const e of kv.split(',')) { const [k, v] = e.split('='); S[k] = +v; } }, opt.set);   // (--set sq=0,qa=0: diagnostics on the slam's knobs)
  const out = {};
  for (const [k, t0, t1] of [['thr', 20.0, 25.4], ['car', 46.0, 51.0]].filter((w) => !opt.only || w[0] === opt.only)) {
    out[k] = await p.evaluate(({ k, t0, t1 }) => {
      const st = window.__st, S = window.__sph[k], P = st.dbg.pump, api = window.__sph.slamApi, rows = [];
      const H = []; const jit = [];
      for (let f = 0; t0 + f / 60 <= t1 + 1e-9; f++) { const t = t0 + f / 60; st.stepTo(t);
        const ps = S.collar && S.collar.ps; let lip = NaN, X = null;
        if (ps && ps.last && ps.mesh.visible && window.__sph.psRedo) { ps.last[1] = false; window.__sph.psRedo(k, 1); }   // (the rim as it would be with the lens away: the camera's iris opening round the lens is not the grip)
        if (ps && ps.mesh.visible) { let m = 0; for (let i = 0; i < ps.lip.length - 1; i++) m += ps.lip[i]; lip = m / (ps.lip.length - 1);
          const A = ps.mesh.geometry.attributes.position.array, E = ps.mesh.matrixWorld.elements; X = new Float32Array(A.length);
          for (let i = 0; i < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; X[i] = E[0] * x + E[4] * y + E[8] * z + E[12]; X[i + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; X[i + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; } }
        H.push(X); if (H.length > 4) H.shift();
        if (H.length === 4 && H.every((h) => h && h.length === X.length)) { const [X0, X1, X2, X3] = H;
          const fr = []; for (let i = 0; i < X.length; i += 9) { let d = 0; for (let c = 0; c < 3; c++) d -= (X2[i + c] - 2 * X1[i + c] + X0[i + c]) * (X3[i + c] - 2 * X2[i + c] + X1[i + c]); const v = d > 0 ? Math.sqrt(d) * 1000 : 0; jit.push(v); fr.push(v); }
          fr.sort((x, y) => x - y); H.fp = +fr[Math.floor(fr.length * 0.95)].toFixed(2); } else H.fp = null;
        const grip = api ? (window.__sph.slam ? Math.max(api.spsL0(k, t) * P.chewEnv(k, t), 0) : P.chewEnv(k, t) ? P[k === 'thr' ? 'throatChew' : 'sphChew'](t) : 0) : (P[k === 'thr' ? 'throatChew' : 'sphChew'](t));
        rows.push([+t.toFixed(4), +P.herM(t).toFixed(4), isNaN(lip) ? null : +lip.toFixed(4), +grip.toFixed(4), api ? +api.spsSq(k, t).toFixed(4) : 0, H.fp]); }
      jit.sort((x, y) => x - y); const pc = (q) => jit.length ? +jit[Math.min(jit.length - 1, Math.floor(q * jit.length))].toFixed(3) : null;
      const M = (k === 'thr' ? P.THR_MK : P.CHEW_MK), n = api && window.__sph.slam ? api.spsN(k) : (k === 'thr' ? P.THR_MK.length - 3 : P.CHEW_MK.length - 1);
      return { rows, jitter: { p50: pc(0.5), p95: pc(0.95), p99: pc(0.99), n: jit.length }, marks: M.slice(0, n + 1) };
    }, { k, t0, t1 });
  }
  // the summaries
  const summ = {};
  for (const k of Object.keys(out)) { const { rows, marks, jitter } = out[k], dt = 1 / 60, cl = [];
    let vG = 0, vL = 0, vM = 0;
    for (let i = 1; i < rows.length; i++) { vG = Math.max(vG, (rows[i][3] - rows[i - 1][3]) / dt); if (rows[i][2] != null && rows[i - 1][2] != null) vL = Math.max(vL, -(rows[i][2] - rows[i - 1][2]) / dt); vM = Math.max(vM, Math.abs(rows[i][1] - rows[i - 1][1]) / dt); }
    for (let c = 0; c + 1 < marks.length; c++) { const a0 = marks[c], a1 = marks[c + 1], seg = rows.filter((r) => r[0] >= a0 - 0.06 && r[0] < a1 - 0.06);
      if (!seg.length) continue; const g = seg.map((r) => r[3]), l = seg.map((r) => r[2]).filter((v) => v != null), pk = Math.max(...g), lo = Math.min(...g.slice(Math.floor(g.length / 3)));
      const lmin = l.length ? Math.min(...l) : NaN, lmax = l.length ? Math.max(...l.slice(Math.floor(l.length / 3))) : NaN, rs = rows.find((r) => r[0] >= a0 - 0.12), rlip0 = rs ? rs[2] : NaN;
      cl.push({ mark: +a0.toFixed(2), peak: +pk.toFixed(3), release: +(1 - lo / pk).toFixed(3), travel: +(seg[seg.length - 1][1] - seg[0][1]).toFixed(3), lipMin: +lmin.toFixed(3), lipBack: +(lmax - lmin).toFixed(3), lipSlam: +(rlip0 - lmin).toFixed(3) }); }
    summ[k] = { peakCloseRate: +vG.toFixed(1), lipPeakCloseSpeed: +vL.toFixed(3), herPeakSpeed: +vM.toFixed(3), jitter, clenches: cl };
  }
  console.log(JSON.stringify({ grip: opt.grip || 'default', models: opt.models || 'detailed', errors: errs, summ }, null, 1));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ out, summ }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
