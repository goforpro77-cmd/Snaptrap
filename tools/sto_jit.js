#!/usr/bin/env node
/* Stomach wall jitter (r19 sto19): plays as the film does (t += speed / fps * slowAt(t), one whole window.__st.stepTo a frame, the
   director's lens) and measures, per drawn stomach vertex within --near m of her pelvis (and not within 0.5 m of the lens), the
   reversal of acceleration between consecutive frames, sqrt(max(0, -a1.a2)) (mm/frame; wrack_check's measure), and the plain
   acceleration |a| (mm/frame^2). p95 / p99 over the window, the same with the frames round a cut left out, and per 1 s bin p99, so
   the bad stretches can be found. --tent also measures the tentacles' drawn rings (12c) the same way.
   usage: node tools/sto_jit.js --html snaptrap.html [--t0 61.2] [--t1 88.6] [--fps 60] [--near 1.6] [--ls k=v,..] [--models ps1] [--json out] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', t0: '61.2', t1: '88.6', fps: '60', near: '1.6', ls: '', models: null, json: null, top: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } }, o.ls);
  if (o.models) await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, o.models);
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); s.dbg.renderer.render = () => {}; });
  const res = await p.evaluate(([t0, t1, fps, near]) => {
    const st = window.__st, D = st.dbg, V = D.THREE.Vector3, M = D.stomach, speed = st.S.speed || 0.75, hp = new V();
    const J = [], JC = [], A2 = [], bins = {}, ev = []; let W = [], S = [], frames = 0, t = t0;
    for (let w = 0; w < 40; w++) st.stepTo(t0 - (40 - w) / fps * speed);
    while (t <= t1) {
      st.stepTo(t); frames++;
      let si = -1; try { si = D.shotIndex(t, { hip: new V() }); } catch (e) {} S.push(si); if (S.length > 4) S.shift();
      M.updateMatrixWorld(true); const P = M.geometry.attributes.position.array, e = M.matrixWorld.elements, n = P.length / 3, cur = new Float64Array(P.length);
      for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; cur[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; cur[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; cur[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      W.push(cur); if (W.length > 4) W.shift();
      if (W.length === 4 && M.visible) { const [p0, p1, p2, p3] = W; D.R.pelvis.getWorldPosition(hp); const cp = D.cam.position, nc = new Set(S).size === 1, bk = Math.floor(t);
        for (let v = 0; v < cur.length; v += 3) { const dx = p3[v] - hp.x, dy = p3[v + 1] - hp.y, dz = p3[v + 2] - hp.z; if (dx * dx + dy * dy + dz * dz > near * near) continue;
          const lx = p3[v] - cp.x, ly = p3[v + 1] - cp.y, lz = p3[v + 2] - cp.z; if (lx * lx + ly * ly + lz * lz < 0.25) continue;
          let d = 0, aa = 0; for (let k = 0; k < 3; k++) { const a1 = p2[v + k] - 2 * p1[v + k] + p0[v + k], a2 = p3[v + k] - 2 * p2[v + k] + p1[v + k]; d += a1 * a2; aa += a2 * a2; }
          const j = Math.sqrt(Math.max(0, -d)) * 1000; J.push(j); if (j > 15 && nc) ev.push([+t.toFixed(3), v / 3, +j.toFixed(1), +D.bodySD(p2[v], p2[v + 1], p2[v + 2]).toFixed(3), +Math.sqrt(lx * lx + ly * ly + lz * lz).toFixed(2)]); A2.push(Math.sqrt(aa) * 1000); if (nc) { JC.push(j); (bins[bk] = bins[bk] || []).push(j); } } }
      t += speed / fps * (D.slowAt ? D.slowAt(t) : 1);
    }
    const q = (A, f) => { if (!A.length) return NaN; const s = Float64Array.from(A).sort(); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
    const bo = {}; for (const k of Object.keys(bins).sort((x, y) => x - y)) bo[k] = [+q(bins[k], 0.95).toFixed(2), +q(bins[k], 0.99).toFixed(2), +q(bins[k], 0.999).toFixed(2)];
    return { frames, n: J.length, j: [q(J, 0.95), q(J, 0.99)], jc: [q(JC, 0.95), q(JC, 0.99)], acc: [q(A2, 0.95), q(A2, 0.99)], bins: bo, ev };
  }, [+o.t0, +o.t1, +o.fps, +o.near]);
  const f = (x) => (isFinite(x) ? x.toFixed(2) : '-');
  console.log(`sto_jit ${o.html} ${o.ls || ''} ${o.t0}-${o.t1}: ${res.frames} frames, ${res.n} samples`);
  console.log(`  wall jitter p95 / p99 (mm/frame): ${f(res.j[0])} / ${f(res.j[1])}; within shots ${f(res.jc[0])} / ${f(res.jc[1])}; accel p95 / p99 ${f(res.acc[0])} / ${f(res.acc[1])}`);
  console.log('  per second (within shots) p95 / p99 / p99.9: ' + Object.entries(res.bins).map(([k, v]) => `${k}:${v.join('/')}`).join('  '));
  if (errs.length) console.log('page errors: ' + errs.slice(0, 3).join(' | '));
  if (o.top) { const E = res.ev; const byT = {}; for (const e of E) { const k = e[0]; (byT[k] = byT[k] || []).push(e); }
    console.log('  pops (> 15 mm, within shots) by frame: t n maxJ [vertex sd lensD]'); for (const [k, L] of Object.entries(byT).sort((x, y) => x[0] - y[0])) { L.sort((x, y) => y[2] - x[2]); console.log(`   ${k} ${L.length} ${L[0][2]} [${L.slice(0, 3).map((e) => e[1] + ' ' + e[3] + ' ' + e[4]).join(' | ')}]`); } }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(res));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
