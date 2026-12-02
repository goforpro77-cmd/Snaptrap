#!/usr/bin/env node
/* Ring check (the gut's muscle rings, 12a0): plays scene time forward one whole frame at a time (window.__st.stepTo, play's own steps) under
   the directed camera (or --follow) and measures, per frame, the drawn wall that is near her (gullet while she is in the tube, else the stomach):
     hug    sample points on her trunk and thigh capsules (not inside another part of her, not under the acid) against the drawn wall's
            triangles: the gap per sample (mm). Reported as mean / median / p90 over all samples, split by the crushing phase:
            "pulse" (the wall's contraction at its peak) and "tonic" (between pulses). The phase is the page's own clock (gullet: gulBeat;
            stomach: stoWave), and where the rings are on (window.__rings.GR / SR) also per sample by its nearest ring's contraction
            (c > 0.75 peak, c < 0.2 tonic).
     snaps  the near-quarter mean gap moving > 40 mm within 0.2 s (as stomach_check), and the wall's share of it.
     spike  roughness of the drawn wall within 0.35 m of her: per vertex |v - mean(its mesh neighbours)| (a discrete Laplacian), p95 / max (mm),
            and the angle between adjacent faces' normals across each shared edge, p99 / max (deg).
   usage: node tools/ring_check.js --html snaptrap.html [--models ps1] --t0 53.35 --t1 57 [--dt 0.0333] [--follow] [--json out.json]
          [--rings 0]   (window.__rings.gul = .sto = false: the old wrap, for an A/B on the same build) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '53.35', t1: '57', dt: '0.0333', json: null, rings: null }, flags = {};
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (k === 'follow') flags.follow = true; else opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, BP = D.BP, V = D.THREE.Vector3, T = D.T, TR = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch', 'thighL', 'thighR']);
  const sd = (x, y, z) => D.bodySD(x, y, z), st = { prev: null };
  const cpt = (px, py, pz, A, B, C) => {   // squared distance from p to triangle ABC (Ericson 5.1.5)
    const abx = B[0] - A[0], aby = B[1] - A[1], abz = B[2] - A[2], acx = C[0] - A[0], acy = C[1] - A[1], acz = C[2] - A[2], apx = px - A[0], apy = py - A[1], apz = pz - A[2];
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
    if (d1 <= 0 && d2 <= 0) { qx = A[0]; qy = A[1]; qz = A[2]; } else {
      const bpx = px - B[0], bpy = py - B[1], bpz = pz - B[2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { qx = B[0]; qy = B[1]; qz = B[2]; } else { const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = A[0] + abx * v; qy = A[1] + aby * v; qz = A[2] + abz * v; } else {
          const cpx = px - C[0], cpy = py - C[1], cpz = pz - C[2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) { qx = C[0]; qy = C[1]; qz = C[2]; } else { const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = A[0] + acx * w; qy = A[1] + acy * w; qz = A[2] + acz * w; } else { const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = B[0] + (C[0] - B[0]) * w; qy = B[1] + (C[1] - B[1]) * w; qz = B[2] + (C[2] - B[2]) * w; } else {
                const dn = 1 / (va + vb + vc), v = vb * dn, w = vc * dn; qx = A[0] + abx * v + acx * w; qy = A[1] + aby * v + acy * w; qz = A[2] + abz * v + acz * w; } } } } } }
    return (px - qx) ** 2 + (py - qy) ** 2 + (pz - qz) ** 2; };
  const nb = new Map();
  function topo(mesh) { if (nb.has(mesh)) return nb.get(mesh); const I = mesh.geometry.index.array, n = mesh.geometry.attributes.position.count, N = Array.from({ length: n }, () => new Set()), E = new Map();
    for (let f = 0; f < I.length; f += 3) for (let e = 0; e < 3; e++) { const p = I[f + e], q = I[f + (e + 1) % 3]; N[p].add(q); N[q].add(p); const k = p < q ? p * 1e6 + q : q * 1e6 + p; if (!E.has(k)) E.set(k, []); E.get(k).push(f / 3); }
    const r = { N: N.map((s) => [...s]), E: [...E.values()].filter((v) => v.length === 2) }; nb.set(mesh, r); return r; }
  function world(mesh) { mesh.updateMatrixWorld(true); const P = mesh.geometry.attributes.position.array, M = mesh.matrixWorld.elements, W = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; W[i] = M[0] * x + M[4] * y + M[8] * z + M[12]; W[i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; W[i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; } return W; }
  function ringC(px, py, pz, inTube) {   // the nearest ring's contraction (rings on only), else -1
    const R = window.__rings; if (!R || !R.GR) return -1;
    if (inTube) { const G = R.GR; if (!(G.k1 >= 0)) return -1; const GC = D.gut.gulF.C, rs = G.RS; let bd = 1e9, bk = -1; for (let k = Math.max(0, G.k0 - 1); k <= Math.min(G.K - 1, G.k1 + 1); k++) { const i = Math.min(k * rs, GC.length / 3 - 1), d = (GC[i * 3] - px) ** 2 + (GC[i * 3 + 1] - py) ** 2 + (GC[i * 3 + 2] - pz) ** 2; if (d < bd) { bd = d; bk = k; } } return bk >= 0 && G.on[bk] ? G.C[bk] : -1; }
    const S = R.SR; if (!S || !S.ok) return -1; return S.cAt(px, py, pz); }
  window.__rc = { at(dt) {
    const t = window.__st.t, r = { t: +t.toFixed(3) }; if (!D.char.visible) return r;
    const inTube = D.gullet.visible && t < T.T_FALL && t > T.T_GULP, mesh = inTube ? D.gullet : D.stomach; if (!mesh.visible) return r;
    D.updateBodyProxy(); const W = world(mesh), I = mesh.geometry.index.array, b = BP.box, pad = 0.45;
    const tri = []; for (let f = 0; f < I.length; f += 3) { const p = I[f] * 3; if (W[p] < b[0] - pad || W[p] > b[3] + pad || W[p + 1] < b[1] - pad || W[p + 1] > b[4] + pad || W[p + 2] < b[2] - pad || W[p + 2] > b[5] + pad) continue; tri.push(f); }
    const pool = inTube ? -1e9 : D.poolYAt(t) - 0.02, gaps = [], cs = [], split = [], cur = new Map();
    const tmpA = [0, 0, 0], tmpB = [0, 0, 0], tmpC = [0, 0, 0];
    const gapAt = (px, py, pz) => { let best = 1e9; for (const f of tri) { const i0 = I[f] * 3, i1 = I[f + 1] * 3, i2 = I[f + 2] * 3;
      tmpA[0] = W[i0]; tmpA[1] = W[i0 + 1]; tmpA[2] = W[i0 + 2]; tmpB[0] = W[i1]; tmpB[1] = W[i1 + 1]; tmpB[2] = W[i1 + 2]; tmpC[0] = W[i2]; tmpC[1] = W[i2 + 1]; tmpC[2] = W[i2 + 2];
      const q = cpt(px, py, pz, tmpA, tmpB, tmpC); if (q < best) best = q; } return Math.sqrt(best); };
    for (let i = 0; i < BP.n; i++) { if (!TR.has(BP.part[i])) continue; const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], L = Math.hypot(BP.b[o] - ax, BP.b[o + 1] - ay, BP.b[o + 2] - az) || 1e-6, dx = (BP.b[o] - ax) / L, dy = (BP.b[o + 1] - ay) / L, dz = (BP.b[o + 2] - az) / L, rr = BP.r[i];
      const e1 = new V(dy, -dx, 0); if (e1.lengthSq() < 1e-6) e1.set(0, dz, -dy); e1.normalize(); const e2 = new V().crossVectors(new V(dx, dy, dz), e1);
      for (let h = 0; h <= 4; h++) for (let k = 0; k < 10; k++) { const th = k / 10 * Math.PI * 2, ct = Math.cos(th), sn = Math.sin(th);
        const px = ax + dx * L * h / 4 + (e1.x * ct + e2.x * sn) * rr, py = ay + dy * L * h / 4 + (e1.y * ct + e2.y * sn) * rr, pz = az + dz * L * h / 4 + (e1.z * ct + e2.z * sn) * rr;
        if (sd(px, py, pz) < -0.01 || py < pool) continue;
        const g = gapAt(px, py, pz), key = i * 100 + h * 10 + k; gaps.push(g); cs.push(ringC(px, py, pz, inTube)); (r.pp || (r.pp = [])).push(BP.part[i]); cur.set(key, [px, py, pz, g]);
        const pr = st.prev && st.prev.get(key); if (pr) split.push([g, gapAt(pr[0], pr[1], pr[2]) - pr[3]]); } }
    st.prev = cur;
    if (gaps.length) { const s = gaps.slice().sort((x, y) => x - y), nq = s.slice(0, Math.max(1, s.length >> 2)); r.g = gaps; r.c = cs; r.gq = nq.reduce((x, y) => x + y, 0) / nq.length;
      if (split.length) { split.sort((x, y) => x[0] - y[0]); const q = split.slice(0, Math.max(1, split.length >> 2)); r.dw = q.reduce((x, y) => x + y[1], 0) / q.length; } }
    // roughness near her
    const tp = topo(mesh), N = tp.N, lap = [], near = new Uint8Array(W.length / 3);
    for (let v = 0; v < N.length; v++) { const o = v * 3; if (W[o] < b[0] - 0.4 || W[o] > b[3] + 0.4 || W[o + 1] < b[1] - 0.4 || W[o + 1] > b[4] + 0.4 || W[o + 2] < b[2] - 0.4 || W[o + 2] > b[5] + 0.4) continue; if (sd(W[o], W[o + 1], W[o + 2]) > 0.35) continue; near[v] = 1;
      const nn = N[v]; if (nn.length < 3) continue; let mx = 0, my = 0, mz = 0; for (const q of nn) { mx += W[q * 3]; my += W[q * 3 + 1]; mz += W[q * 3 + 2]; } mx /= nn.length; my /= nn.length; mz /= nn.length; lap.push(Math.hypot(W[o] - mx, W[o + 1] - my, W[o + 2] - mz)); }
    const fn = (f) => { const i0 = I[f * 3] * 3, i1 = I[f * 3 + 1] * 3, i2 = I[f * 3 + 2] * 3, ux = W[i1] - W[i0], uy = W[i1 + 1] - W[i0 + 1], uz = W[i1 + 2] - W[i0 + 2], vx = W[i2] - W[i0], vy = W[i2 + 1] - W[i0 + 1], vz = W[i2 + 2] - W[i0 + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-9; return [nx / l, ny / l, nz / l]; };
    const dih = []; for (const [f1, f2] of tp.E) { if (!near[I[f1 * 3]] && !near[I[f2 * 3]]) continue; const n1 = fn(f1), n2 = fn(f2); dih.push(Math.acos(Math.max(-1, Math.min(1, n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]))) * 180 / Math.PI); }
    r.lap = lap; r.dih = dih;
    // the page's own pulse clock
    if (inTube) { r.ph = window.__st.dbg.gulBeatQ ? window.__st.dbg.gulBeatQ(t) : null; } else { const tau = t - (T.T_CLENCH + 0.35); r.ph = tau < 0 || t > T.T_STILL ? null : (tau % 1.15) / 1.15; }
    r.tube = inTube; return r; } };
})();`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.style('ps1'); s.S.hand = 0; s.play(false); })()`);
  if (opt.rings !== null) await p.evaluate(`if (window.__rings) { window.__rings.gul = window.__rings.sto = ${opt.rings !== '0'}; }`);
  await p.evaluate(PAGE);
  const t0 = +opt.t0, t1 = +opt.t1, dt = +opt.dt;
  if (flags.follow) await p.evaluate(`window.__st.setT(${t0 - 0.6}); window.__st.follow(true);`); else await p.evaluate(`window.__st.cine()`);
  await p.evaluate(`window.__st.stepTo(${t0 - 0.6})`);
  for (let x = t0 - 0.6 + dt; x < t0 - 1e-6; x += dt) await p.evaluate(`window.__st.stepTo(${x.toFixed(4)})`);
  const N = Math.round((t1 - t0) / dt), rows = [];
  for (let i0 = 0; i0 <= N; i0 += 20) rows.push(...await p.evaluate(([t0, dt, i0, i1]) => { const out = []; for (let i = i0; i < i1; i++) { window.__st.stepTo(+(t0 + i * dt).toFixed(4)); out.push(window.__rc.at(dt)); } return out; }, [t0, dt, i0, Math.min(N + 1, i0 + 20)]));
  await b.close();
  if (errs.length) console.log(errs.join('\n'));
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows.map((r) => ({ t: r.t, gq: r.gq, dw: r.dw, ph: r.ph }))));
  const amax = (A) => A.reduce((x, y) => (y > x ? y : x), -Infinity), pct = (A, q) => { const B = A.slice().sort((x, y) => x - y); return B.length ? B[Math.min(B.length - 1, Math.floor(B.length * q))] : NaN; }, mm = (x) => isNaN(x) ? '   -' : (x * 1000).toFixed(0).padStart(4);
  const R = rows.filter((r) => r.g), all = [].concat(...R.map((r) => r.g));
  const st = (A) => A.length ? `mean ${mm(A.reduce((x, y) => x + y, 0) / A.length)} med ${mm(pct(A, 0.5))} p90 ${mm(pct(A, 0.9))} max ${mm(amax(A))} mm (n ${A.length})` : '-';
  console.log(`ring_check (${opt.models || 'detailed'}${flags.follow ? ', follow' : ''}${opt.rings !== null ? ', rings ' + opt.rings : ''}) ${t0}..${t1}, ${rows.length} frames`);
  console.log(`  hug, all samples:            ${st(all)}`);
  const tube = R.length && R[0].tube, pk = (r) => tube ? false : r.ph !== null && r.ph >= 0.37 && r.ph < 0.63, tn = (r) => tube ? false : r.ph !== null && (r.ph >= 0.85 || r.ph < 0.1);
  if (!tube) { console.log(`  hug, stomach hold (clock):    ${st(R.filter(pk).flatMap((r) => r.g))}`); console.log(`  hug, stomach between (clock): ${st(R.filter(tn).flatMap((r) => r.g))}`); }
  const byC = (f) => R.flatMap((r) => r.g.filter((g, i) => r.c[i] >= 0 && f(r.c[i])));
  const P = byC((c) => c > 0.75), Tn = byC((c) => c < 0.2); if (P.length || Tn.length) { console.log(`  hug, ring at peak (c>.75):    ${st(P)}`); console.log(`  hug, ring tonic (c<.2):       ${st(Tn)}`); }
  { const by = new Map(); for (const r of R) r.g.forEach((g, i) => { if (!(r.c[i] > 0.75)) return; const k = r.pp[i].replace(/[LR]$/, ''); if (!by.has(k)) by.set(k, []); by.get(k).push(g); });
    if (by.size) console.log('  at ring peak by part: ' + [...by].map(([k, A]) => `${k} ${mm(pct(A, 0.5)).trim()}/${mm(pct(A, 0.1)).trim()}`).join('  ') + '  (median/p10 mm)'); }
  let snaps = 0, sw = 0; const H = R.filter((r) => r.gq !== undefined);
  for (let i = 0; i < H.length; i++) { let m = 0; for (let j = i + 1; j < H.length && H[j].t - H[i].t <= 0.2 + 1e-6; j++) m = Math.max(m, Math.abs(H[j].gq - H[i].gq)); if (m > 0.04) snaps++; }
  { let acc = 0; const C = H.map((r) => (acc += (r.dw || 0), [r.t, acc])); for (let i = 0; i < C.length; i++) { let m = 0; for (let j = i + 1; j < C.length && C[j][0] - C[i][0] <= 0.2 + 1e-6; j++) m = Math.max(m, Math.abs(C[j][1] - C[i][1])); if (m > 0.04) sw++; } }
  console.log(`  snaps (near-quarter gap > 40 mm in 0.2 s): ${snaps}, of them the wall's: ${sw}`);
  const L = rows.filter((r) => r.lap).flatMap((r) => r.lap), Dh = rows.filter((r) => r.dih).flatMap((r) => r.dih);
  console.log(`  spikiness near her: laplacian p95 ${mm(pct(L, 0.95))} max ${mm(amax(L))} mm; dihedral p99 ${pct(Dh, 0.99).toFixed(1)} max ${amax(Dh).toFixed(1)} deg`);
})();
