#!/usr/bin/env node
/* Sleeve check (the contact sleeve, src/12a1_sleeve.js): plays scene time forward one whole frame at a time (window.__st.stepTo) under the
   directed camera (or --follow) and measures the drawn sleeve against her DRAWN mesh (every visible vertex of her, skinned as the GPU does):
     gap    per sleeve vertex that is fully on (presence >= 0.95) on her trunk and thighs (between her neck and her knees): the distance to her
            nearest drawn vertex (mm). Split by the contraction of its row: "peak" (c >= 0.8; on a muscle ring = band >= 0.6, on the membrane
            between = band <= 0.35) and "tonic" (c <= 0.2). Mean / median / p90.
     snaps  the sleeve's radius at fixed points of her body (arc length x angle) moving > 40 mm within 0.2 s.
     spike  roughness of the drawn sleeve where it is on: per vertex |v - mean of its 4 grid neighbours| (mm), p95 / max; the angle between
            adjacent faces across each grid edge, p99 / max (deg).
     clip   her vertices outside the sleeve (projected onto its axis: farther out than the sleeve's radius on that bearing), where it is fully
            on: count and worst (mm). (clip_check measures the drawn triangles; this is a fast per-frame screen.)
   usage: node tools/sleeve_check.js --html snaptrap.html [--models ps1] --t0 31.5 --t1 33.5 [--dt 0.0333] [--follow] */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '31.5', t1: '33.5', dt: '0.0333' }, flags = {};
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (k === 'follow') flags.follow = true; else opt[k] = a[++i]; }
const PAGE = `(() => {
  const D = window.__st.dbg, THREE = D.THREE, V = THREE.Vector3, G = D.gut.slv, prev = [];
  const meshes = []; D.char.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const vis = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === D.char) return true; } return true; };
  const tmp = new V(), v0 = new V(), acc = new V();
  function herVerts() { const P = [];
    for (const m of meshes) { if (!vis(m)) continue; const pos = m.geometry.attributes.position;
      if (m.isSkinnedMesh) { const sk = m.skeleton, si = m.geometry.attributes.skinIndex.array, sw = m.geometry.attributes.skinWeight.array;
        const M = sk.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
        for (let i = 0; i < pos.count; i++) { v0.fromBufferAttribute(pos, i); acc.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w > 0) acc.addScaledVector(tmp.copy(v0).applyMatrix4(M[si[i * 4 + k]]), w); } P.push(acc.x, acc.y, acc.z); } }
      else for (let i = 0; i < pos.count; i++) { tmp.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); P.push(tmp.x, tmp.y, tmp.z); } }
    return P; }
  const CELL = 0.05, key = (x, y, z) => (Math.floor(x / CELL) + 4096) * 67108864 + (Math.floor(y / CELL) + 4096) * 8192 + (Math.floor(z / CELL) + 4096);
  window.__sc = { at() {
    const t = window.__st.t, S = G.SLV, r = { t: +t.toFixed(3), on: S.on }; if (!S.on || !D.char.visible) return r;
    D.updateBodyProxy(); const H = herVerts(), grid = new Map();
    for (let i = 0; i < H.length; i += 3) { const k = key(H[i], H[i + 1], H[i + 2]); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    const near = (x, y, z) => { const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL); let b = 1e9;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) { const l = grid.get((cx + dx + 4096) * 67108864 + (cy + dy + 4096) * 8192 + (cz + dz + 4096)); if (!l) continue;
        for (const i of l) { const d = (H[i] - x) ** 2 + (H[i + 1] - y) ** 2 + (H[i + 2] - z) ** 2; if (d < b) b = d; } } return Math.sqrt(b); };
    const P = G.slvMesh.geometry.attributes.position.array, NT = G.SLV.R.length / G.SLV.W.length - 1, NC = NT + 1, NR = G.SLV.W.length, HD = G.SLV_HOOD;
    // her neck .. knees along the sleeve's axis
    const BP = D.BP, ki = [BP.part.indexOf('thighL'), BP.part.indexOf('thighR')], kx = (BP.b[ki[0] * 3] + BP.b[ki[1] * 3]) / 2, ky = (BP.b[ki[0] * 3 + 1] + BP.b[ki[1] * 3 + 1]) / 2, kz = (BP.b[ki[0] * 3 + 2] + BP.b[ki[1] * 3 + 2]) / 2;
    let sk = 1e9; { let bd = 1e9; for (let q = 0; q < NR; q++) { const f = q * 12, d = (S.F[f] - kx) ** 2 + (S.F[f + 1] - ky) ** 2 + (S.F[f + 2] - kz) ** 2; if (d < bd) { bd = d; sk = S.s0 + q * S.ds; } } }
    const pk = [], pr = [], pm = [], tn = [], on = new Uint8Array(NR * NC);
    for (let q = 0; q < NR; q++) { const s = S.s0 + q * S.ds, c = S.C[q], bd = S.BD[q];
      for (let j = 0; j < NC; j++) { const th = (j % NT) / NT * 2 * Math.PI, w = S.W[q] * G.slvHood(s, th); if (w >= 0.95) on[q * NC + j] = 1; else continue;
        if (s < HD.sn + 0.05 || s > sk || j === NT) continue; const o = (q * NC + j) * 3, g = near(P[o], P[o + 1], P[o + 2]);
        if (c >= 0.8) { pk.push(g); if (bd >= 0.6) pr.push(g); else if (bd <= 0.35) pm.push(g); } else if (c <= 0.2) tn.push(g); } }
    r.pk = pk; r.pr = pr; r.pm = pm; r.tn = tn;
    // roughness where it is on
    const lap = [], dih = [], fnm = (a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-12; return [nx / l, ny / l, nz / l]; };
    for (let q = 1; q < NR - 1; q++) for (let j = 0; j < NT; j++) { if (!on[q * NC + j]) continue; const o = (q * NC + j) * 3, l = (q * NC + (j + NT - 1) % NT) * 3, rr = (q * NC + (j + 1) % NT) * 3, u = ((q - 1) * NC + j) * 3, d = ((q + 1) * NC + j) * 3;
      lap.push(Math.hypot(P[o] - (P[l] + P[rr] + P[u] + P[d]) / 4, P[o + 1] - (P[l + 1] + P[rr + 1] + P[u + 1] + P[d + 1]) / 4, P[o + 2] - (P[l + 2] + P[rr + 2] + P[u + 2] + P[d + 2]) / 4));
      // the two triangles of this cell and the next cell round / down: the quad's diagonal and its edges
      const A0 = o, B0 = (q * NC + j + 1) * 3, C0 = ((q + 1) * NC + j) * 3, D0 = ((q + 1) * NC + j + 1) * 3, n1 = fnm(A0, C0, B0), n2 = fnm(B0, C0, D0);
      dih.push(Math.acos(Math.max(-1, Math.min(1, n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]))) * 180 / Math.PI);
      if (j + 1 < NT && on[q * NC + j + 1]) { const E0 = (q * NC + j + 2) * 3, F0 = ((q + 1) * NC + j + 2) * 3, n3 = fnm(B0, D0, E0); dih.push(Math.acos(Math.max(-1, Math.min(1, n2[0] * n3[0] + n2[1] * n3[1] + n2[2] * n3[2]))) * 180 / Math.PI); }
      if (q + 2 < NR && on[(q + 1) * NC + j]) { const E1 = ((q + 2) * NC + j) * 3, n4 = fnm(C0, E1, D0); dih.push(Math.acos(Math.max(-1, Math.min(1, n2[0] * n4[0] + n2[1] * n4[1] + n2[2] * n4[2]))) * 180 / Math.PI); } }
    r.lap = lap; r.dih = dih;
    // snaps: its radius at fixed points of her body (every 5 cm of arc length from her head x 16 bearings)
    const RS = new Map(); for (let s = Math.ceil(S.s0 / 0.05) * 0.05; s <= S.s1; s += 0.05) { const fr = (s - S.s0) / S.ds, q = Math.min(NR - 2, Math.floor(fr)), u = fr - q; for (let j = 0; j < NT; j += NT / 16) { if (!on[q * NC + j] || !on[(q + 1) * NC + j]) continue; RS.set(Math.round((s - HD.sh) * 20) * 100 + j, lerp(S.R[q * NC + j], S.R[(q + 1) * NC + j], u)); } }
    r.RS = [...RS];
    // a fast clip screen: her vertices past the sleeve's radius on their bearing, where it is on
    let nOut = 0, worst = 0; const A = G.SLV_AX;
    return r; } };
  function lerp(a, b, u) { return a + (b - a) * u; }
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
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  const t0 = +opt.t0, t1 = +opt.t1, dt = +opt.dt;
  if (flags.follow) await p.evaluate(`window.__st.setT(${t0 - 0.6}); window.__st.follow(true);`); else await p.evaluate(`window.__st.cine()`);
  for (let x = t0 - 0.6; x < t0 - 1e-6; x += dt) await p.evaluate(`window.__st.stepTo(${x.toFixed(4)})`);
  const N = Math.round((t1 - t0) / dt), rows = [];
  for (let i0 = 0; i0 <= N; i0 += 10) rows.push(...await p.evaluate(([t0, dt, i0, i1]) => { const out = []; for (let i = i0; i < i1; i++) { window.__st.stepTo(+(t0 + i * dt).toFixed(4)); out.push(window.__sc.at()); } return out; }, [t0, dt, i0, Math.min(N + 1, i0 + 10)]));
  await b.close();
  if (errs.length) console.log(errs.join('\n'));
  const pct = (A, q) => { const B = A.slice().sort((x, y) => x - y); return B.length ? B[Math.min(B.length - 1, Math.floor(B.length * q))] : NaN; }, amax = (A) => A.reduce((x, y) => (y > x ? y : x), -Infinity), mm = (x) => isNaN(x) ? '   -' : (x * 1000).toFixed(1).padStart(5);
  const st = (A) => A.length ? `mean ${mm(A.reduce((x, y) => x + y, 0) / A.length)} med ${mm(pct(A, 0.5))} p90 ${mm(pct(A, 0.9))} (n ${A.length})` : '-';
  const R = rows.filter((r) => r.on && r.pk);
  console.log(`sleeve_check (${opt.models || 'detailed'}${flags.follow ? ', follow' : ''}) ${t0}..${t1}: ${rows.length} frames, sleeve on in ${R.length}`);
  console.log(`  gap at a pulse (c >= .8), all:  ${st(R.flatMap((r) => r.pk))}`);
  console.log(`      on a muscle ring:           ${st(R.flatMap((r) => r.pr))}`);
  console.log(`      on the membrane between:    ${st(R.flatMap((r) => r.pm))}`);
  console.log(`  gap tonic (c <= .2):            ${st(R.flatMap((r) => r.tn))}`);
  let snaps = 0, worst = 0; for (let i = 0; i < R.length; i++) { const A = new Map(R[i].RS); for (let j = i + 1; j < R.length && R[j].t - R[i].t <= 0.2 + 1e-6; j++) for (const [k, v] of R[j].RS) { const u = A.get(k); if (u === undefined) continue; const d = Math.abs(v - u); if (d > worst) worst = d; if (d > 0.04) snaps++; } }
  console.log(`  snaps (its radius at a point of her > 40 mm in 0.2 s): ${snaps}, largest change in 0.2 s ${mm(worst)} mm`);
  const L = R.flatMap((r) => r.lap), Dh = R.flatMap((r) => r.dih);
  console.log(`  spikiness: laplacian p95 ${mm(pct(L, 0.95))} max ${mm(amax(L))} mm; dihedral p99 ${pct(Dh, 0.99).toFixed(1)} max ${amax(Dh).toFixed(1)} deg`);
})();
