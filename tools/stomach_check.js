#!/usr/bin/env node
/* Stomach and sphincter check: plays the gut forward one whole frame at a time (window.__st.stepTo, fixed scene dt, so every soft body
   steps exactly as in play) under the directed camera, or "Follow her" with --follow, and measures:
     kin      the stomach wall's motion: per frame the vertices' speed and acceleration (finite differences of the drawn mesh, world space),
              over the vertices clear of her (bodySD > 0.15) and of the lens (> 0.7 m); frames either side of a cut are skipped.
              Reports p99 / max acceleration per frame, and the "spike" count (frames whose p99 accel is > 2.5x the median of its 1 s window).
     contact  her proxy against the drawn stomach wall (window.__tent.wallGap: the distance to the mesh's triangles): sample points on
              her trunk capsules' surfaces (not inside another part of her), per frame the nearest wall, the mean of the nearest quarter,
              and the share of trunk samples within 8 cm of the wall ("wrap"). Per crushing wave: the gap at the squeeze and the hold.
     occ      what the wall hides: rays from the lens to five points on her head and two on her chest (stomach, gullet, tentacles),
              and the share of a 20 x 12 grid of rays across the frame that hit wall nearer than her head less 0.2 m ("fill").
     seam     both sphincters: the gap between each tube's end ring and the mesh it joins (funnel -> gullet at the throat, gullet ->
              stomach at the cardia; distance from each boundary vertex to the other mesh's triangles), and between the sphincter's lobes
              and the wall round them (radial slit between the lobes' outer edge and the wall at the ring's plane; lobes out through it).
     coil     every tentacle's coil (drawn rings wound on her, w > 0.5): gap from the tube's skin to her proxy (bodySD(centre) - r), and
              the free span's acceleration (wobble); tentacles not holding her that hover within 15 cm of her ("hover").
   usage: node tools/stomach_check.js --html build.html [--models ps1] [--t0 T_FALL] [--t1 T_BLACK] [--dt 0.0333] [--follow]
                                      [--what kin,contact,occ,seam,coil] [--rows] [--json out.json]
   Seams default to their own windows (throat T_GULP-0.5..T_SQUEEZE+1.1, cardia T_CARDIA..T_FALL+1) when --what seam is asked alone. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: null, t1: null, dt: '0.0333', what: 'kin,contact,occ,coil', json: null };
const flags = {}; for (let i = 0; i < a.length; i++) { if (['--rows', '--follow'].includes(a[i])) flags[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
const PAGE = `(() => {
  const s = window.__st, D = s.dbg, G = D.gut, THREE = D.THREE, V = THREE.Vector3, BP = D.BP, T = D.T, sd = D.bodySD;
  const TRUNK = new Set(['hipsL', 'hipsR', 'chestL', 'chestR', 'pouch']);
  const st = { prev: null, prev2: null, cam: null, cam2: null };
  const rc = new THREE.Raycaster(), q = new THREE.Quaternion(), tmp = new V(), tmp2 = new V();
  const meshWorld = (m, out) => { m.updateMatrixWorld(true); const A = m.geometry.attributes.position.array, e = m.matrixWorld.elements, n = A.length / 3;
    if (!out || out.length !== A.length) out = new Float32Array(A.length);
    for (let i = 0; i < n; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2]; out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    return out; };
  // closest point on a triangle (Ericson 5.1.5): distance only
  function triDist(px, py, pz, W, a, b, c) {
    const ax = W[a], ay = W[a + 1], az = W[a + 2], abx = W[b] - ax, aby = W[b + 1] - ay, abz = W[b + 2] - az, acx = W[c] - ax, acy = W[c + 1] - ay, acz = W[c + 2] - az;
    const apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let qx, qy, qz;
    const bpx = px - W[b], bpy = py - W[b + 1], bpz = pz - W[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    const cpx = px - W[c], cpy = py - W[c + 1], cpz = pz - W[c + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; }
    else if (d3 >= 0 && d4 <= d3) { qx = W[b]; qy = W[b + 1]; qz = W[b + 2]; }
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; }
    else if (d6 >= 0 && d5 <= d6) { qx = W[c]; qy = W[c + 1]; qz = W[c + 2]; }
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; }
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); qx = W[b] + (W[c] - W[b]) * w; qy = W[b + 1] + (W[c + 1] - W[b + 1]) * w; qz = W[b + 2] + (W[c + 2] - W[b + 2]) * w; }
    else { const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w; }
    return Math.hypot(px - qx, py - qy, pz - qz);
  }
  // distance from a point to the triangles of mesh (world copy W) whose vertices are all in the set 'keep' (a Uint8Array per vertex)
  function meshDist(px, py, pz, W, idx, keep) { let best = 1e9; for (let f = 0; f < idx.length; f += 3) { const i = idx[f], j = idx[f + 1], k = idx[f + 2]; if (!keep[i] || !keep[j] || !keep[k]) continue;
    const cx = W[i * 3] - px, cy = W[i * 3 + 1] - py, cz = W[i * 3 + 2] - pz; if (cx * cx + cy * cy + cz * cz > Math.max(best, 0.05) ** 2 + 0.25) continue; const d = triDist(px, py, pz, W, i * 3, j * 3, k * 3); if (d < best) best = d; } return best; }
  let WS = null, WG = null, WF = null;
  function kin(r, dt) {
    const m = D.stomach; if (!m.visible || window.__st.t < T.T_FALL - 0.3) { st.prev = st.prev2 = null; return; }
    const P = meshWorld(m, null), c = D.cam.position, cut = st.cam && st.cam.distanceTo(c) > 0.12;
    if (cut) { st.prev2 = null; st.prev = P; st.cam = c.clone(); r.cut = 1; return; }
    if (st.prev && st.prev2) {
      const n = P.length / 3, A = [], Vv = []; let am = -1, ai = -1;
      for (let i = 0; i < n; i++) { const o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2];
        if (Math.hypot(x - c.x, y - c.y, z - c.z) < 0.7 || sd(x, y, z) < 0.15) continue;
        const ax = (x - 2 * st.prev[o] + st.prev2[o]) / (dt * dt), ay = (y - 2 * st.prev[o + 1] + st.prev2[o + 1]) / (dt * dt), az = (z - 2 * st.prev[o + 2] + st.prev2[o + 2]) / (dt * dt);
        const aa = Math.hypot(ax, ay, az); if (aa > am) { am = aa; ai = i; } A.push(aa); Vv.push(Math.hypot(x - st.prev[o], y - st.prev[o + 1], z - st.prev[o + 2]) / dt); }
      if (ai >= 0) { const o = ai * 3, cols = Math.round(Math.sqrt(n * 1.5)); r.aw = [+sd(P[o], P[o + 1], P[o + 2]).toFixed(2), +Math.hypot(P[o] - c.x, P[o + 1] - c.y, P[o + 2] - c.z).toFixed(2), +(P[o + 1] - D.STO.y).toFixed(2)]; }
      A.sort((p, q) => p - q); Vv.sort((p, q) => p - q);
      if (A.length) { r.a99 = A[Math.floor(A.length * 0.99)]; r.amax = A[A.length - 1]; r.a50 = A[Math.floor(A.length * 0.5)]; r.v99 = Vv[Math.floor(Vv.length * 0.99)]; r.vmax = Vv[Vv.length - 1]; }
    }
    st.prev2 = st.prev; st.prev = P; st.cam = c.clone();
  }
  const samp = []; // sample points on the trunk capsules
  function contact(r) {
    if (!D.stomach.visible || !window.__tent || !D.char.visible || window.__st.t < T.T_FALL + 0.45) return;
    D.updateBodyProxy(); const gaps = [], cs = new Map(), split = [];
    for (let i = 0; i < BP.n; i++) { if (!TRUNK.has(BP.part[i])) continue; const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], bx = BP.b[o], by = BP.b[o + 1], bz = BP.b[o + 2], rr = BP.r[i];
      const d = tmp.set(bx - ax, by - ay, bz - az), L = d.length() || 1e-6; d.multiplyScalar(1 / L); const e1 = tmp2.set(d.y, -d.x, 0); if (e1.lengthSq() < 1e-6) e1.set(0, d.z, -d.y); e1.normalize(); const e2 = new V().crossVectors(d, e1);
      for (let h = 0; h <= 4; h++) for (let k = 0; k < 10; k++) { const th = k / 10 * Math.PI * 2, ct = Math.cos(th), sn = Math.sin(th);
        const px = ax + d.x * L * h / 4 + (e1.x * ct + e2.x * sn) * rr, py = ay + d.y * L * h / 4 + (e1.y * ct + e2.y * sn) * rr, pz = az + d.z * L * h / 4 + (e1.z * ct + e2.z * sn) * rr;
        if (sd(px, py, pz) < -0.01) continue;                                  // inside another part of her: not her outside
        if (py < window.__st.dbg.poolYAt(window.__st.t) - 0.02) continue;     // under the acid: the wall there is not seen
        const g = window.__tent.wallGap(px, py, pz), key = i * 100 + h * 10 + k, pr = st.cs && st.cs.get(key);
        gaps.push(g); cs.set(key, [px, py, pz, g]); if (pr) split.push([g, window.__tent.wallGap(pr[0], pr[1], pr[2]) - pr[3], g - pr[3]]); } }
    st.cs = cs;
    // the gap's change split (per sample seen last frame too): the wall's share (her last position against this frame's wall, less last
    // frame's gap) and hers (the rest); averaged over the nearest quarter of the samples (where she and the wall are in contact)
    if (split.length) { split.sort((p, q) => p[0] - q[0]); const nq = split.slice(0, Math.max(1, split.length >> 2)); r.dw = nq.reduce((s2, x) => s2 + x[1], 0) / nq.length; r.dh = nq.reduce((s2, x) => s2 + x[2] - x[1], 0) / nq.length; }
    if (!gaps.length) return; gaps.sort((p, q) => p - q);
    r.gmin = gaps[0]; r.gq = gaps.slice(0, Math.max(1, gaps.length >> 2)).reduce((s, x) => s + x, 0) / Math.max(1, gaps.length >> 2); r.wrap = gaps.filter((x) => x < 0.08).length / gaps.length; r.ns = gaps.length;
  }
  function occ(r) {
    const c = D.cam.position, t = window.__st.t; if (!D.char.visible || !D.inGut(t)) return; D.cam.updateMatrixWorld();
    const hq = D.R.head.getWorldQuaternion(q), hc = D.wp(D.R.head).add(tmp.set(0, 0.1, 0.02).applyQuaternion(hq)), hd = c.distanceTo(hc);
    const tg = [[0, 0.1, 0.02], [0.04, 0.1, 0.08], [-0.04, 0.1, 0.08], [0, 0.03, 0.1], [0, 0.18, 0.0]].map((p) => D.wp(D.R.head).add(new V(...p).applyQuaternion(hq)));
    D.updateBodyProxy(); const ci = BP.part.indexOf('chestL'), cj = BP.part.indexOf('chestR'); for (const i of [ci, cj]) tg.push(new V((BP.a[i * 3] + BP.b[i * 3]) / 2, (BP.a[i * 3 + 1] + BP.b[i * 3 + 1]) / 2, (BP.a[i * 3 + 2] + BP.b[i * 3 + 2]) / 2));
    const objs = [D.stomach, D.gullet].filter((m) => m.visible); if (window.__tent) for (const T2 of window.__tent.tents) if (T2.mesh.visible && T2.mesh.parent.visible) { T2.mesh.geometry.computeBoundingSphere(); objs.push(T2.mesh); }
    const hit = (to, lim) => { const dir = tmp2.copy(to).sub(c), L = dir.length(); rc.set(c, dir.multiplyScalar(1 / L)); rc.far = (lim || L) - 0.03; rc.near = 0.01; const h = rc.intersectObjects(objs, false); return h.length ? h[0] : null; };
    const isWall = (h) => h && (h.object === D.stomach || h.object === D.gullet);
    let hf = 0, hcn = 0, ht = 0; for (let k = 0; k < 5; k++) { const h = hit(tg[k]); if (isWall(h)) hf++; else if (h) ht++; } for (let k = 5; k < tg.length; k++) if (isWall(hit(tg[k]))) hcn++;
    r.face = hf / 5; r.faceT = ht / 5; r.chest = hcn / 2; r.hd = hd;
    let n = 0, f = 0; const ndc = new V();
    for (let iy = 0; iy < 12; iy++) for (let ix = 0; ix < 20; ix++) { ndc.set((ix + 0.5) / 20 * 2 - 1, (iy + 0.5) / 12 * 2 - 1, 0.5).unproject(D.cam); rc.set(c, ndc.sub(c).normalize()); rc.near = 0.01; rc.far = Math.max(0.05, hd - 0.2); n++; if (rc.intersectObjects(objs.slice(0, 2), false).length) f++; }
    r.fill = f / n;
  }
  // sphincter seams
  const keepRows = (m, test) => { const W = meshWorld(m, null), n = W.length / 3, k = new Uint8Array(n); for (let i = 0; i < n; i++) k[i] = test(W[i * 3], W[i * 3 + 1], W[i * 3 + 2], i) ? 1 : 0; return [W, k]; };
  function seam(r) {
    const t = window.__st.t, cg = D.gullet, NC = G.GUL_R ? null : null, gc = cg.userData.centers, NR = gc.length - 1, cols = cg.geometry.attributes.position.count / (NR + 1);
    if (!cg.visible) return;
    const W = meshWorld(cg, null), gi = cg.geometry.index.array;
    const res = {};
    { // throat: the gullet's first ring onto the funnel, and the funnel's bottom ring onto the gullet
      const fn = D.world.pitGroup.userData.funnel; if (fn.visible !== false) {
        const [FW, fk] = keepRows(fn, (x, y, z) => y < -3.2), fi = fn.geometry.index.array, gk = new Uint8Array(W.length / 3); for (let i = 0; i < 4 * cols; i++) gk[i] = 1;
        let mx = 0, sm = 0, n = 0; for (let j = 0; j < cols - 1; j++) { const d = meshDist(W[j * 3], W[j * 3 + 1], W[j * 3 + 2], FW, fi, fk); mx = Math.max(mx, d); sm += d; n++; }
        let mx2 = 0, n2 = 0, sm2 = 0, ymin = 1e9; for (let i = 0; i < FW.length / 3; i++) if (fk[i]) ymin = Math.min(ymin, FW[i * 3 + 1]);
        for (let i = 0; i < FW.length / 3; i++) { if (!fk[i] || FW[i * 3 + 1] > ymin + 0.005) continue; const d = meshDist(FW[i * 3], FW[i * 3 + 1], FW[i * 3 + 2], W, gi, gk); mx2 = Math.max(mx2, d); sm2 += d; n2++; }
        res.thrTube = [sm / n, mx, sm2 / Math.max(1, n2), mx2]; } }
    { // cardia: the gullet's last ring onto the stomach, the stomach's neck top onto the gullet
      const sto = D.stomach; if (sto.visible) {
        const [SW, sk] = keepRows(sto, (x, y, z) => y > D.STO.y + 0.55), si = sto.geometry.index.array, gk = new Uint8Array(W.length / 3); for (let i = (NR - 4) * cols; i < (NR + 1) * cols; i++) gk[i] = 1;
        let mx = 0, sm = 0, n = 0; for (let j = 0; j < cols - 1; j++) { const o = (NR * cols + j) * 3, d = meshDist(W[o], W[o + 1], W[o + 2], SW, si, sk); mx = Math.max(mx, d); sm += d; n++; }
        let ytop = -1e9; for (let i = 0; i < SW.length / 3; i++) if (sk[i]) ytop = Math.max(ytop, SW[i * 3 + 1]);
        let mx2 = 0, sm2 = 0, n2 = 0; const sc = sto.geometry.attributes.position.count, sw = Math.round(Math.sqrt(sc)); // (top row: the first row of the sphere grid)
        const scols = window.__sph && window.__sph.stoCols ? window.__sph.stoCols : null;   // (the sphere's first row: the neck's top, on the ring)
        for (let i = 0; i < SW.length / 3; i++) { if (!sk[i]) continue; if (scols ? i >= scols : SW[i * 3 + 1] < ytop - 0.01) continue; const d = meshDist(SW[i * 3], SW[i * 3 + 1], SW[i * 3 + 2], W, gi, gk); mx2 = Math.max(mx2, d); sm2 += d; n2++; }
        res.carTube = [sm / n, mx, sm2 / Math.max(1, n2), mx2]; } }
    // lobes against the wall round them, in the ring's plane (its own frame): radial slit between the lobes' outer edge and the wall, how far a lobe
    // stands out past the wall, the widest gap between neighbouring lobes; and (where the page draws a collar instead) the collar's edges to the wall
    for (const [nm, ring, wallMeshes] of [['thr', G.throatRing, [D.world.pitGroup.userData.funnel, cg]], ['car', G.cardiaRing, [cg, D.stomach]]]) {
      if (!ring.visible) continue; ring.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(ring.matrixWorld).invert(), L = new V();
      const ws = wallMeshes.filter((m) => m.visible).map((m) => meshWorld(m, null));
      let slit = 0, out = 0, gapL = 0;
      const R = ring.children.map((m) => { const a = m.userData.a, ux = Math.cos(a), uz = Math.sin(a); return { a, ux, uz, c: Math.hypot(m.position.x, m.position.z), ex: m.scale.x * 1.12, ez: m.scale.z * 1.12 }; });
      for (const Lb of R) {
        let wr = 1e9; for (const A of ws) for (let i = 0; i < A.length; i += 3) { L.set(A[i], A[i + 1], A[i + 2]).applyMatrix4(inv); if (Math.abs(L.y) > 0.06) continue; const rr = Math.hypot(L.x, L.z); if (rr < 0.05) continue; if ((L.x * Lb.ux + L.z * Lb.uz) / rr < 0.97) continue; wr = Math.min(wr, rr); }
        if (wr > 5) continue; slit = Math.max(slit, wr - (Lb.c + Lb.ex)); out = Math.max(out, (Lb.c - Lb.ex * 0.2) - wr); }
      for (let i = 0; i < R.length; i++) { const A = R[i], B = R[(i + 1) % R.length], ch = Math.hypot(A.c * A.ux - B.c * B.ux, A.c * A.uz - B.c * B.uz); gapL = Math.max(gapL, ch - A.ez - B.ez); }
      res[nm + 'Lobe'] = [slit, out, gapL];
      const S = window.__sph && window.__sph[nm], C = S && S.collar;
      if (C && C.mesh.visible) {                                              // the collar: its two edge rows against the walls, and the nearest it comes to her
        const CW = meshWorld(C.mesh, null), NP = CW.length / 3 / (C.NA + 1); let em = 0, es = 0, en = 0, inHer = 1e9;
        const walls = wallMeshes.filter((m) => m.visible).map((m) => { const W2 = meshWorld(m, null), k = new Uint8Array(W2.length / 3); for (let i = 0; i < k.length; i++) { const dx = W2[i * 3] - CW[0], dy = W2[i * 3 + 1] - CW[1], dz = W2[i * 3 + 2] - CW[2]; k[i] = dx * dx + dy * dy + dz * dz < 1.5 ? 1 : 0; } return [W2, m.geometry.index.array, k]; });
        for (let a = 0; a < C.NA; a++) for (const p of [0, NP - 1]) { const o = (a * NP + p) * 3; let d = 1e9; for (const [W2, I2, k] of walls) d = Math.min(d, meshDist(CW[o], CW[o + 1], CW[o + 2], W2, I2, k)); em = Math.max(em, d); es += d; en++; }
        if (D.char.visible) for (let i = 0; i < CW.length; i += 3) inHer = Math.min(inHer, sd(CW[i], CW[i + 1], CW[i + 2]));
        res[nm + 'Col'] = [es / en, em, inHer < 1e8 ? -Math.min(0, inHer) : 0];
      }
    }
    r.seam = res;
  }
  const tst = new Map();
  function coil(r, dt) {
    if (!window.__tent || !D.char.visible) return; D.updateBodyProxy(); const out = [];
    for (const T2 of window.__tent.tents) { if (!T2.on || !T2.mesh.visible || !T2.D) continue; const RG = T2.rings; const g = []; let hov = 9;
      for (let j = 0; j < RG.n; j++) { const o = j * 3, d = sd(RG.c[o], RG.c[o + 1], RG.c[o + 2]) - RG.r[j]; if (RG.w[j] > 0.5) g.push(d); else hov = Math.min(hov, d); }
      // the free span's acceleration (drawn ring centres)
      const P = Float32Array.from(RG.c.subarray(0, RG.n * 3)), pr = tst.get(T2.key); let acc = 0;
      if (pr && pr.n === RG.n && pr.p2) { const A = []; for (let j = 2; j < RG.n; j++) { if (RG.w[j] > 0.5) continue; const o = j * 3; A.push(Math.hypot(P[o] - 2 * pr.p[o] + pr.p2[o], P[o + 1] - 2 * pr.p[o + 1] + pr.p2[o + 1], P[o + 2] - 2 * pr.p[o + 2] + pr.p2[o + 2]) / (dt * dt)); }
        A.sort((p, q) => p - q); acc = A.length ? A[Math.floor(A.length * 0.9)] : 0; }
      tst.set(T2.key, { n: RG.n, p: P, p2: pr && pr.n === RG.n ? pr.p : null });
      out.push({ k: T2.key, limb: T2.D.limb, W: +(T2.D.W || 0).toFixed(2), cinch: +(T2.D.cinch || 0).toFixed(2), g: g.length ? [Math.min(...g), g.reduce((s, x) => s + x, 0) / g.length, Math.max(...g)] : null, hov: +hov.toFixed(3), acc: +acc.toFixed(2) }); }
    r.coil = out;
  }
  window.__sc = { at(what, dt) { const r = { t: +window.__st.t.toFixed(3), shot: window.__st.S.cam === 'cine' ? D.shotIndex(window.__st.t, D.pose(window.__st.t)) : -1 };
    if (what.includes('kin')) kin(r, dt); if (what.includes('contact')) contact(r); if (what.includes('occ')) occ(r); if (what.includes('seam')) seam(r); if (what.includes('coil')) coil(r, dt); return r; },
    names() { return [...document.querySelectorAll('#shots button')].map((b) => b.textContent.replace(/^\\s*\\d+\\s*/, '').replace(/\\s*[\\d.]+s\\s*$/, '')); } };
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
  await p.evaluate(PAGE);
  const T = await p.evaluate(() => window.__st.dbg.T), what = opt.what.split(','), seamOnly = what.length === 1 && what[0] === 'seam';
  const wins = opt.t0 !== null ? [[+opt.t0, opt.t1 !== null ? +opt.t1 : T.T_BLACK]] : seamOnly ? [[T.T_GULP - 0.5, T.T_SQUEEZE + 1.1], [T.T_CARDIA, T.T_FALL + 1]] : [[T.T_FALL, T.T_BLACK]];
  const dt = +opt.dt, rows = [];
  for (const [t0, t1] of wins) {
    if (flags.follow) { await p.evaluate(`window.__st.setT(${t0 - 0.6}); window.__st.follow(true);`); }
    else await p.evaluate(`window.__st.cine()`);
    await p.evaluate(`window.__st.stepTo(${t0 - 0.6})`);
    for (let x = t0 - 0.6 + dt; x < t0 - 1e-6; x += dt) await p.evaluate(`window.__st.stepTo(${x.toFixed(4)})`);   // run up to it in play's own steps
    const N = Math.round((t1 - t0) / dt);
    for (let i0 = 0; i0 <= N; i0 += 30) rows.push(...await p.evaluate(([t0, dt, i0, i1, what]) => { const out = []; for (let i = i0; i < i1; i++) { window.__st.stepTo(+(t0 + i * dt).toFixed(4)); out.push(window.__sc.at(what, dt)); } return out; }, [t0, dt, i0, Math.min(N + 1, i0 + 30), what]));
  }
  const names = await p.evaluate(`window.__sc.names()`);
  await b.close();
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(rows));
  const mm = (x) => x === undefined || x === null ? '   -' : (x * 1000).toFixed(0).padStart(4), f1 = (x, n = 1) => x === undefined ? '-' : x.toFixed(n);
  const pct = (A, q) => { const B = A.slice().sort((x, y) => x - y); return B.length ? B[Math.min(B.length - 1, Math.floor(B.length * q))] : NaN; };
  if (flags.rows) for (const r of rows) console.log(`t=${r.t.toFixed(3)} #${r.shot}` + (r.a99 !== undefined ? `  a99 ${f1(r.a99)} amax ${f1(r.amax)} v99 ${f1(r.v99, 2)}` + (r.aw ? ` @sd${r.aw[0]} cam${r.aw[1]} y${r.aw[2]}` : '') : r.cut ? '  cut' : '') +
    (r.gmin !== undefined ? `  gap ${mm(r.gmin)} q ${mm(r.gq)} wrap ${(r.wrap * 100).toFixed(0)}%` : '') + (r.face !== undefined ? `  face ${f1(r.face, 2)}/${f1(r.faceT, 2)} chest ${f1(r.chest, 2)} fill ${f1(r.fill, 2)}` : '') +
    (r.seam ? '  ' + Object.entries(r.seam).map(([k, v]) => k + ' ' + v.map((x) => mm(x).trim()).join('/')).join('  ') : '') +
    (r.coil ? '  ' + r.coil.map((c) => `${c.k}${c.limb ? ':' + c.limb + '(' + c.W + ',' + c.cinch + ')' + (c.g ? ' ' + c.g.map((x) => mm(x).trim()).join('/') : '') : ''} acc ${c.acc}` + (c.hov < 0.15 && !c.limb ? ' HOV' + mm(c.hov).trim() : '')).join(' | ') : ''));
  console.log(`stomach_check (${opt.models || 'detailed'}${flags.follow ? ', follow' : ''}), ${rows.length} frames, dt ${dt}`);
  if (what.includes('kin')) {
    const K = rows.filter((r) => r.a99 !== undefined);
    if (K.length) { let spikes = 0; const sp = [];
      for (let i = 0; i < K.length; i++) { const win = K.filter((r) => Math.abs(r.t - K[i].t) < 0.5).map((r) => r.a99), med = pct(win, 0.5); if (K[i].a99 > 2.5 * med && K[i].a99 > 4) { spikes++; sp.push(K[i].t.toFixed(2)); } }
      console.log(`  wall kin: accel p99 per frame: median ${f1(pct(K.map((r) => r.a99), 0.5))}  p95 ${f1(pct(K.map((r) => r.a99), 0.95))}  max ${f1(Math.max(...K.map((r) => r.a99)))} m/s2; vertex max ${f1(Math.max(...K.map((r) => r.amax)))} m/s2; speed p99 max ${f1(Math.max(...K.map((r) => r.v99)), 2)} m/s; spikes ${spikes}` + (sp.length ? ' at ' + sp.slice(0, 12).join(', ') : ''));
      const seg = [[T.T_FALL, T.T_POUND], [T.T_POUND, T.T_STAB], [T.T_STAB, T.T_CLENCH], [T.T_CLENCH, T.T_FLOOD], [T.T_FLOOD, T.T_STILL], [T.T_STILL, T.T_BLACK]];
      console.log('    by stretch (p99 accel median / max, m/s2): ' + seg.map(([x, y]) => { const S = K.filter((r) => r.t >= x && r.t < y).map((r) => r.a99); return S.length ? `${x.toFixed(1)}-${y.toFixed(1)} ${f1(pct(S, 0.5))}/${f1(Math.max(...S))}` : ''; }).join('  ')); }
  }
  if (what.includes('contact')) {
    const C = rows.filter((r) => r.gmin !== undefined);
    if (C.length) {
      const sq = (t) => { const tau = t - (T.T_CLENCH + 0.35); if (tau < 0 || t > T.T_STILL) return -1; return (tau % 1.15) / 1.15; };
      const lst = (A) => A.length ? `gap mean ${mm(A.reduce((s, r) => s + r.gmin, 0) / A.length)} max ${mm(Math.max(...A.map((r) => r.gmin)))} mm, near-quarter ${mm(A.reduce((s, r) => s + r.gq, 0) / A.length)} mm, wrap ${(A.reduce((s, r) => s + r.wrap, 0) / A.length * 100).toFixed(0)}% (n ${A.length})` : '-';
      console.log(`  contact (trunk vs drawn wall)  all: ${lst(C)}`);
      console.log(`    before the clench (${T.T_FALL + 0.45}..${T.T_CLENCH}): ${lst(C.filter((r) => r.t < T.T_CLENCH))}`);
      console.log(`    clench, squeezes (phase .1-.5): ${lst(C.filter((r) => sq(r.t) >= 0.1 && sq(r.t) < 0.5))}`);
      console.log(`    clench, between (phase .6-1):   ${lst(C.filter((r) => sq(r.t) >= 0.6))}`);
      let run = 0, worst = 0, wt = 0; for (const r of C) { if (r.t < T.T_CLENCH + 0.5 || r.t > T.T_STILL) { run = 0; continue; } run = r.gmin > 0.12 ? run + dt : 0; if (run > worst) { worst = run; wt = r.t; } }
      console.log(`    longest stretch of air (gap > 120 mm) from the clench to the stillness: ${worst.toFixed(2)} s` + (worst ? ` (ending ${wt.toFixed(2)})` : ''));
      // smoothness of the contact itself (QA "no snapping between hugging her and standing off"): from the clench to T_BLACK, the rate of change
      // of the trunk gap (near-quarter mean, mm/s) and of the wrap share (%/s), and "snaps": frames where the gap moves > 40 mm within 0.2 s
      const H = C.filter((r) => r.t >= T.T_CLENCH && r.t <= T.T_BLACK && !r.cut), rg = [], rw = []; let snaps = 0; const st = [];
      for (let i = 1; i < H.length; i++) { const d = H[i].t - H[i - 1].t; if (d <= 0 || d > 2.5 * dt) continue; rg.push(Math.abs(H[i].gq - H[i - 1].gq) / d * 1000); rw.push(Math.abs(H[i].wrap - H[i - 1].wrap) / d * 100); }
      for (let i = 0; i < H.length; i++) { let m = 0; for (let j = i + 1; j < H.length && H[j].t - H[i].t <= 0.2 + 1e-6; j++) m = Math.max(m, Math.abs(H[j].gq - H[i].gq)); if (m > 0.04) { snaps++; if (st.length < 12) st.push(H[i].t.toFixed(2)); } }
      { const cum = (k) => { let acc = 0; return H.map((r) => (acc += (r[k] || 0), [r.t, acc])); }, sn = (A) => { let n = 0; for (let i = 0; i < A.length; i++) { let m = 0; for (let j = i + 1; j < A.length && A[j][0] - A[i][0] <= 0.2 + 1e-6; j++) m = Math.max(m, Math.abs(A[j][1] - A[i][1])); if (m > 0.04) n++; } return n; };
        const rr = (k) => H.filter((r) => r[k] !== undefined).map((r) => Math.abs(r[k]) / dt * 1000), W2 = rr('dw'), H2 = rr('dh');
        if (W2.length) console.log(`    contact split (clench..dark): wall's share p95 ${pct(W2, 0.95).toFixed(0)} max ${Math.max(...W2).toFixed(0)} mm/s, snaps ${sn(cum('dw'))};  her share p95 ${pct(H2, 0.95).toFixed(0)} max ${Math.max(...H2).toFixed(0)} mm/s, snaps ${sn(cum('dh'))}`); }
      if (rg.length) console.log(`    contact rate (clench..dark): gap p95 ${pct(rg, 0.95).toFixed(0)} max ${Math.max(...rg).toFixed(0)} mm/s; wrap p95 ${pct(rw, 0.95).toFixed(0)} max ${Math.max(...rw).toFixed(0)} %/s; snaps (> 40 mm in 0.2 s) ${snaps}` + (st.length ? ' at ' + st.join(', ') : ''));
    }
  }
  if (what.includes('occ')) {
    const O = rows.filter((r) => r.face !== undefined), per = new Map();
    for (const r of O) { const k = r.shot < 0 ? 'FOLLOW' : (names[r.shot] || '#' + r.shot); if (!per.has(k)) per.set(k, []); per.get(k).push(r); }
    console.log('  occlusion (by the walls; tent: frames a tentacle hides >= 60% of her face)'.padEnd(42) + '  n  face>0  face>=.6  chest  fill mean/max  tent');
    for (const [k, v] of per) console.log('    ' + k.slice(0, 37).padEnd(38) + String(v.length).padStart(4) + String(v.filter((r) => r.face > 0).length).padStart(7) + String(v.filter((r) => r.face >= 0.6).length).padStart(9) + (v.reduce((s, r) => s + r.chest, 0) / v.length).toFixed(2).padStart(7) + '  ' + (v.reduce((s, r) => s + r.fill, 0) / v.length).toFixed(2) + '/' + Math.max(...v.map((r) => r.fill)).toFixed(2) + String(v.filter((r) => r.faceT >= 0.6).length).padStart(6));
    console.log(`    all: face hidden (>=60% of its points) in ${O.filter((r) => r.face >= 0.6).length} / ${O.length} frames; fill > 0.5 in ${O.filter((r) => r.fill > 0.5).length}`);
  }
  if (what.includes('seam')) {
    const S = rows.filter((r) => r.seam), agg = {};
    for (const r of S) for (const [k, v] of Object.entries(r.seam)) { if (!agg[k]) agg[k] = v.map(() => []); v.forEach((x, i) => agg[k][i].push(x)); }
    const lab = { thrTube: 'throat: gullet ring 0 -> funnel (mean/max), funnel bottom -> gullet (mean/max)', carTube: 'cardia: gullet end ring -> stomach (mean/max), stomach top -> gullet (mean/max)', thrLobe: 'throat lobes: slit to the wall, out past the wall, gap between lobes (max over time)', carLobe: 'cardia lobes: slit to the wall, out past the wall, gap between lobes (max over time)', thrCol: 'throat collar: edge to the wall (mean, max), into her (max)', carCol: 'cardia collar: edge to the wall (mean, max), into her (max)' };
    for (const [k, v] of Object.entries(agg)) console.log(`  ${lab[k] || k}:  ` + v.map((A, i) => ((k.endsWith('Tube') && i % 2 === 0) || (k.endsWith('Col') && i === 0) ? `${mm(A.reduce((s, x) => s + x, 0) / A.length).trim()}` : `${mm(Math.max(...A)).trim()}`) + ' mm').join(' / '));
  }
  if (what.includes('coil')) {
    const by = new Map(), acc = new Map(), hov = new Map();
    for (const r of rows) if (r.coil) for (const c of r.coil) { if (!acc.has(c.k)) acc.set(c.k, []); if (!c.limb || c.W < 0.95) acc.get(c.k).push(c.acc);
      if (c.limb && c.g && c.W > 0.95) { const k = c.k + ':' + c.limb; if (!by.has(k)) by.set(k, []); by.get(k).push([r.t, c.cinch, ...c.g]); }
      if (!c.limb && c.hov < 0.15) hov.set(c.k, (hov.get(c.k) || 0) + 1); }
    console.log('  coils (held, W > .95): skin to her proxy, min / mean / max of the per-frame mean gap, and of the worst ring');
    for (const [k, v] of by) { const cin = v.filter((x) => x[1] > 0.9), M = cin.length ? cin : v; console.log(`    ${k.padEnd(12)} ${String(v.length).padStart(4)} frames (${cin.length} cinched): mean gap ${mm(Math.min(...M.map((x) => x[3])))} /${mm(M.reduce((s, x) => s + x[3], 0) / M.length)} /${mm(Math.max(...M.map((x) => x[3])))} mm; worst ring ${mm(M.reduce((s, x) => s + x[4], 0) / M.length)} mean, ${mm(Math.max(...M.map((x) => x[4])))} max; nearest ${mm(Math.min(...M.map((x) => x[2])))}`); }
    console.log('  free spans: acceleration p90 per frame, median / p95 (m/s2); frames hovering (< 15 cm off her, not holding)');
    for (const [k, v] of acc) console.log(`    ${k.padEnd(3)} ${f1(pct(v, 0.5))} / ${f1(pct(v, 0.95))}   hover ${hov.get(k) || 0}`);
  }
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; }
})();
