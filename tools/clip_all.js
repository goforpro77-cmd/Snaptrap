#!/usr/bin/env node
/* Clip check for the whole film (tools/clip_check.js covers the gut walls and tentacles of Act IV; this one covers everything else).
   Steps whole frames (window.__st.stepTo: pose, creature, vines, props exactly as drawn) through 0..T_END and the two escape branches
   (escapeNow(13) "escaped", escapeNow(16.6) "clawed"), and measures, per step, how deep anything passes into anything:
     ground    her vertices (and the lost hat / pack, the props, the vines) under the clearing floor / the lip / the funnel's rest profile
     log       the same against the log (a cylinder, the inscribed radius of the drawn one)
     self      forearms + hands into her torso / thighs / head / the other forearm, shin + foot into the other leg, tail into her legs,
               upper arms into her chest away from the shoulder, hair into her head, ears through the hat's brim and crown
     gear      clothes: her skin through a garment (garment vertex under the skin surface); the pack into her back
     vine      vine tubes (and the cut stubs) into her surface and her vertices inside a vine tube; vine tubes under the ground / in the log
     prop      lantern, machete, fang: into her (the hand holding it excused), under the ground, in the log
     maw       teeth, petals, lip, gums, funnel wall vertices inside her (Act II-III)
   Surfaces are her drawn triangles (skinned on the CPU), signed by their normals; deep insides (> the search margin) are caught by her
   body proxy. Depth is reported in mm, + = through.
   usage: node tools/clip_all.js --html build.html [--models ps1] [--t0 0] [--t1 T_END] [--dt 0.05] [--esc 13,16.6] [--tol 0.005]
                                 [--only ground,self] [--json out.json] [--top 25] [--at t1,t2 (dump the worst hits at these times)]
   exit code 1 when anything is through by more than --tol (default 5 mm), or the page throws. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, t0: '0', t1: null, dt: '0.05', esc: '13,16.6', tol: '0.005', json: null, top: '25', only: null, at: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];

const PAGE = String.raw`
window.__ca = (() => {
  const d = window.__st.dbg, W = d.world, THREE = d.THREE, V = THREE.Vector3, R = d.R, char = d.char, ps1 = (() => { try { return localStorage.getItem('snaptrap-models') === 'ps1'; } catch (e) { return false; } })();
  const under = (o, root) => { for (let q = o; q; q = q.parent) if (q === root) return true; return false; };
  const tailIdx = (o) => { for (let q = o; q; q = q.parent) { const i = R.tail.indexOf(q); if (i >= 0) return i; } return -1; };
  function groupOf(o) {
    if (R.hat && under(o, R.hat)) return 'hat';
    if (R.pack && under(o, R.pack)) return 'pack';
    for (const h of R.hair) if (under(o, h)) return 'hair';
    for (const e of R.ears) if (under(o, e)) return e.userData.s < 0 ? 'earL' : 'earR';
    if (under(o, R.head)) return 'head';
    for (const [A, s] of [[R.armL, 'L'], [R.armR, 'R']]) { if (under(o, A.el)) return 'fore' + s; if (under(o, A.sh)) return 'upper' + s; }
    for (const [L, s] of [[R.legL, 'L'], [R.legR, 'R']]) { if (under(o, L.kn)) return 'shin' + s; if (under(o, L.hp)) return 'thigh' + s; }
    const ti = tailIdx(o); if (ti >= 0) return 'tail' + ti;
    return 'torso';
  }
  const GN = ['torso', 'head', 'hair', 'earL', 'earR', 'upperL', 'upperR', 'foreL', 'foreR', 'thighL', 'thighR', 'shinL', 'shinR', 'hat', 'pack'];
  for (let i = 0; i < 12; i++) GN.push('tail' + i);
  const GI = Object.fromEntries(GN.map((n, i) => [n, i]));
  /* her meshes, with the static bits that hang on her (the hat and pack wherever they are) */
  const meshes = []; const seen = new Set();
  const addMesh = (m) => { if (seen.has(m) || !m.isMesh) return; seen.add(m); meshes.push(m); };
  char.traverse(addMesh); if (R.hat) R.hat.traverse(addMesh); if (R.pack) R.pack.traverse(addMesh);
  const info = meshes.map((m) => {
    const g = m.geometry, n = g.attributes.position.count, grp = new Uint8Array(n), wear = new Uint8Array(n);
    const wa = g.attributes.wearA;
    if (m.isSkinnedMesh) { const sk = m.skeleton, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bg = sk.bones.map((b) => GI[groupOf(b)]);
      for (let i = 0; i < n; i++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.array[i * 4 + k]; if (w > bw) { bw = w; best = si.array[i * 4 + k]; } } grp[i] = bg[best]; } }
    else grp.fill(GI[groupOf(m)]);
    if (wa) for (let i = 0; i < n; i++) wear[i] = Math.round(wa.getX(i)); else wear.fill(255);
    const ds = m.material.side === THREE.DoubleSide, interior = m.material.type === 'MeshBasicMaterial';
    return { m, n, grp, wear, ds, interior, index: g.index ? g.index.array : null };
  });
  const visibleChain = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q.parent === null && q !== d.scene) return false; } return true; };
  /* per step: world positions, normals, triangles of her */
  let NV = 0; for (const I of info) NV += I.n;
  const P = new Float32Array(NV * 3), N = new Float32Array(NV * 3), G = new Uint8Array(NV), WR = new Uint8Array(NV), VIS = new Uint8Array(NV), DS = new Uint8Array(NV);
  const tris = []; { let o = 0; for (const I of info) { I.o = o; if (I.index) for (let k = 0; k < I.index.length; k++) tris.push(o + I.index[k]); else for (let k = 0; k < I.n; k++) tris.push(o + k); o += I.n; } }
  const T = Uint32Array.from(tris), NT = T.length / 3, FN = new Float32Array(NT * 3);
  const mats = [], _v = new V(), _n = new V(), _acc = new V(), _an = new V(), _m3 = new THREE.Matrix3();
  function skin() {
    char.updateMatrixWorld(true); if (R.hat) R.hat.updateMatrixWorld(true); if (R.pack) R.pack.updateMatrixWorld(true);
    for (const I of info) {
      const m = I.m, g = m.geometry, pos = g.attributes.position.array, nor = g.attributes.normal.array, o = I.o, vis = visibleChain(m) ? 1 : 0;
      if (m.isSkinnedMesh) {
        const sk = m.skeleton, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array;
        while (mats.length < sk.bones.length) mats.push(new THREE.Matrix4());
        sk.bones.forEach((bn, i) => mats[i].multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
        for (let i = 0; i < I.n; i++) {
          let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2], qx = nor[i * 3], qy = nor[i * 3 + 1], qz = nor[i * 3 + 2];
          for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w <= 0) continue; const e = mats[si[i * 4 + k]].elements;
            x += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]); y += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]); z += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]);
            nx += w * (e[0] * qx + e[4] * qy + e[8] * qz); ny += w * (e[1] * qx + e[5] * qy + e[9] * qz); nz += w * (e[2] * qx + e[6] * qy + e[10] * qz); }
          const l = Math.hypot(nx, ny, nz) || 1, j = (o + i) * 3; P[j] = x; P[j + 1] = y; P[j + 2] = z; N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l;
        }
      } else {
        const e = m.matrixWorld.elements; _m3.getNormalMatrix(m.matrixWorld); const f = _m3.elements;
        for (let i = 0; i < I.n; i++) { const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2], qx = nor[i * 3], qy = nor[i * 3 + 1], qz = nor[i * 3 + 2], j = (o + i) * 3;
          P[j] = e[0] * px + e[4] * py + e[8] * pz + e[12]; P[j + 1] = e[1] * px + e[5] * py + e[9] * pz + e[13]; P[j + 2] = e[2] * px + e[6] * py + e[10] * pz + e[14];
          const nx = f[0] * qx + f[3] * qy + f[6] * qz, ny = f[1] * qx + f[4] * qy + f[7] * qz, nz = f[2] * qx + f[5] * qy + f[8] * qz, l = Math.hypot(nx, ny, nz) || 1; N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l; }
      }
      for (let i = 0; i < I.n; i++) { G[o + i] = I.grp[i]; WR[o + i] = I.wear[i]; VIS[o + i] = vis; DS[o + i] = I.ds || I.interior ? 1 : 0; }
    }
    for (let f = 0; f < NT; f++) { const a = T[f * 3] * 3, b = T[f * 3 + 1] * 3, c = T[f * 3 + 2] * 3;
      const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
      let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const l = Math.hypot(nx, ny, nz);
      if (l < 1e-12) { FN[f * 3] = FN[f * 3 + 1] = FN[f * 3 + 2] = 0; continue; }
      nx /= l; ny /= l; nz /= l; if (nx * (N[a] + N[b] + N[c]) + ny * (N[a + 1] + N[b + 1] + N[c + 1]) + nz * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      FN[f * 3] = nx; FN[f * 3 + 1] = ny; FN[f * 3 + 2] = nz; }
  }
  /* triangle grids per surface set: a triangle goes into every cell its box (+ MARGIN) touches, so any point within MARGIN finds it in its own cell */
  const CELL = 0.05, MARGIN = 0.035, key = (i, j, k) => ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024);
  function buildGrid(pred) {
    const grid = new Map();
    for (let f = 0; f < NT; f++) { const a = T[f * 3], b = T[f * 3 + 1], c = T[f * 3 + 2];
      if (!VIS[a] || DS[a] || (FN[f * 3] === 0 && FN[f * 3 + 1] === 0 && FN[f * 3 + 2] === 0) || !pred(a, b, c)) continue;
      const lo = [0, 1, 2].map((q) => Math.floor((Math.min(P[a * 3 + q], P[b * 3 + q], P[c * 3 + q]) - MARGIN) / CELL)), hi = [0, 1, 2].map((q) => Math.floor((Math.max(P[a * 3 + q], P[b * 3 + q], P[c * 3 + q]) + MARGIN) / CELL));
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const kk = key(i, j, k); let l = grid.get(kk); if (!l) grid.set(kk, (l = [])); l.push(f); } }
    return grid;
  }
  const _q = [0, 0, 0];
  function closestOnTri(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { _q[0] = ax; _q[1] = ay; _q[2] = az; return; }
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { _q[0] = bx; _q[1] = by; _q[2] = bz; return; }
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); _q[0] = ax + abx * v; _q[1] = ay + aby * v; _q[2] = az + abz * v; return; }
    const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { _q[0] = cx; _q[1] = cy; _q[2] = cz; return; }
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); _q[0] = ax + acx * w; _q[1] = ay + acy * w; _q[2] = az + acz * w; return; }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); _q[0] = bx + (cx - bx) * w; _q[1] = by + (cy - by) * w; _q[2] = bz + (cz - bz) * w; return; }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; _q[0] = ax + abx * v + acx * w; _q[1] = ay + aby * v + acy * w; _q[2] = az + abz * v + acz * w;
  }
  /* signed distance from p to a surface grid: + outside. 1e9 when nothing within MARGIN. The sign is the mean normal of every triangle
     the closest point is (nearly) shared by (a pseudo-normal at edges and corners) */
  const _cand = [];
  function sdGrid(grid, x, y, z) {
    const l = grid.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))); if (!l) return 1e9;
    let bd = 1e9; _cand.length = 0;
    for (const f of l) { const a = T[f * 3] * 3, b = T[f * 3 + 1] * 3, c = T[f * 3 + 2] * 3;
      closestOnTri(x, y, z, P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]);
      const dd = Math.hypot(x - _q[0], y - _q[1], z - _q[2]); if (dd < bd - 1e-6) { bd = dd; _cand.length = 0; _cand.push(f, _q[0], _q[1], _q[2]); } else if (dd < bd + 1e-6) _cand.push(f, _q[0], _q[1], _q[2]); }
    if (bd > MARGIN) return 1e9;
    let sx = 0, sy = 0, sz = 0; for (let i = 0; i < _cand.length; i += 4) { const f = _cand[i]; sx += FN[f * 3]; sy += FN[f * 3 + 1]; sz += FN[f * 3 + 2]; }
    sdGrid.n = [sx, sy, sz];
    const qx = _cand[1], qy = _cand[2], qz = _cand[3];
    return (x - qx) * sx + (y - qy) * sy + (z - qz) * sz >= 0 ? bd : -bd;
  }
  /* deep inside (past the grids' reach): her body proxy, capsules of the given parts, shrunk to a core so it only says "deep" when it is */
  const BP = d.BP;
  function proxyDeep(parts, x, y, z) {
    let m = 1e9; for (let i = 0; i < BP.n; i++) { if (!parts.test(BP.part[i])) continue;
      const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az;
      const px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
      const dd = Math.hypot(px - bx * h, py - by * h, pz - bz * h) - BP.r[i] * 0.6; if (dd < m) m = dd; }
    return m;
  }
  function sdSet(grid, parts, x, y, z) { const s = sdGrid(grid, x, y, z); if (s < 1e8) return s; if (parts) { const p = proxyDeep(parts, x, y, z); if (p < 0) return p - MARGIN; } return 1e9; }
  /* world vertices of any object (skinned, instanced or plain), visible ones only */
  function objVerts(root, fn, filter) {
    root.updateMatrixWorld(true);
    root.traverse((m) => { if (!m.isMesh || !visibleChain(m) || (filter && !filter(m))) return; const g = m.geometry, pos = g.attributes.position.array, n = g.attributes.position.count;
      if (m.isSkinnedMesh) { const sk = m.skeleton, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, M = sk.bones.map((bn, i) => new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(bn.matrixWorld).multiply(sk.boneInverses[i]).multiply(m.bindMatrix));
        for (let i = 0; i < n; i++) { _acc.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; if (w <= 0) continue; _acc.addScaledVector(_v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M[si[i * 4 + k]]), w); } fn(_acc.x, _acc.y, _acc.z, m); } }
      else if (m.isInstancedMesh) { const im = new THREE.Matrix4(), w = new THREE.Matrix4(); for (let k = 0; k < m.count; k++) { m.getMatrixAt(k, im); if (Math.abs(im.elements[0]) + Math.abs(im.elements[5]) + Math.abs(im.elements[10]) < 1e-6) continue; w.multiplyMatrices(m.matrixWorld, im);
          for (let i = 0; i < n; i++) { _v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(w); fn(_v.x, _v.y, _v.z, m, k); } } }
      else { const M = m.matrixAutoUpdate ? m.matrixWorld : m.matrixWorld; for (let i = 0; i < n; i++) { _v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(M); fn(_v.x, _v.y, _v.z, m); } } });
  }
  /* the clearing: floor, lip, the funnel's rest profile (groundH without the log's smoothed bump), and the log as the drawn cylinder */
  const PIT = W.PIT, RIM = W.RIM, LOG = W.LOG, away = d.away, side = d.side;
  const logRin = (LOG_SIDES => 0.19 * Math.cos(Math.PI / LOG_SIDES))(W.logMesh.geometry.parameters.radialSegments);
  function groundDepth(x, y, z) {                                          // + under the ground; the pit's cavity (inside the funnel's rest radius) is not ground
    const r = Math.hypot(x - PIT.x, z - PIT.z); if (r > 12) return -1;
    if (y < -0.3) return -1;                                               // down in the pit: the funnel wall's business (clip_check.js --t0 13.4)
    if (y < 0.02 && r < d.funnelR(Math.max(y, -3.6)) - 0.02) return -1;   // the pit's cavity (it bulges out under the lip)
    const lt = W.logTop(x, z); let h;
    if (lt > 0) h = 0; else h = d.groundH(x, z);
    if (r < RIM - 0.02) return -1;
    return h - y;
  }
  function logDepth(x, y, z) {
    const dx = x - LOG.x, dz = z - LOG.z, l = dx * side.x + dz * side.z, s = dx * away.x + dz * away.z; if (Math.abs(l) > 1.3) return -1;
    const rr = logRin + (0.22 - 0.19) * 0 ; return rr - Math.hypot(s, y - 0.2);
  }
  /* the hat's brim and crown in its own frame (both sets build the same shape): ears / hair crossing them */
  const crownR = (y) => [0.108 + (0.09 - 0.108) * y / 0.09, 0.1 + (0.083 - 0.1) * y / 0.09], R1 = ps1 ? [0.21, 0.2] : [0.205, 0.195];
  function brimY(a, f) { return -0.004 * f - (ps1 ? 0.018 : 0.016) * f * f * Math.pow(Math.abs(Math.sin(a)), 2) + (ps1 ? 0.014 : 0.012) * f * f * Math.pow(Math.cos(a), 2); }
  const HAT_HAS = R.hat && R.hatAnchor;
  const res = {};
  /* penetration at rest (t = 0.5, standing): the model's own overlaps (fur under a boot, an arm against the chest) are the baseline,
     only what the animation adds on top of them is reported */
  const BASE = {}; let baseMode = false;
  const excess = (ck, i, s) => { const pen = s < 0 ? -s : 0; let B = BASE[ck]; if (baseMode) { if (!B) B = BASE[ck] = new Float32Array(NV); B[i] = Math.max(B[i], pen); return 0; } return pen - (B ? B[i] : 0); };
  const hit = (cat, part, dep, extra) => { if (!(dep > 0)) return; const k = cat + ':' + part, q = res[k]; if (!q || dep > q.d) res[k] = { cat, part, d: dep, ...(extra || {}) }; };
  let grids = null;
  const SELF = [
    ['foreL', ['torso', 'thighL', 'thighR', 'head', 'foreR'], /chest|hips|thigh|head|muzzle|foreArmR|handR/],
    ['foreR', ['torso', 'thighL', 'thighR', 'head', 'foreL'], /chest|hips|thigh|head|muzzle|foreArmL|handL/],
    ['shinL', ['shinR', 'thighR'], /shinR|thighR|footR/], ['shinR', ['shinL', 'thighL'], /shinL|thighL|footL/],
    ['tail', ['thighL', 'thighR', 'shinL', 'shinR'], /thigh|shin|foot/],
    ['hair', ['head'], null],
  ];
  function step(tt, only) {
    for (const k in res) delete res[k];
    window.__st.stepTo(tt);
    const out = { t: tt, vis: char.visible, br: window.__st.branch, hits: res };
    if (!char.visible) return out;
    d.updateBodyProxy(); skin();
    const has = (c) => !only || only.includes(c);
    const inPit = tt >= 13.4 && tt < 19.4 && window.__st.branch === 'taken';
    const swallowed = (tt >= W.T_ALL.T_IN && window.__st.branch === 'taken') || tt > W.T_ALL.T_BLACK + 0.5;
    // ---- ground and log (her vertices, every part); the lost hat / pack are in here as parts 'hat' / 'pack'
    if (!swallowed && (has('ground') || has('log'))) for (let i = 0; i < NV; i++) { if (!VIS[i]) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (has('ground')) { const g = groundDepth(x, y, z); const rp = Math.hypot(x - PIT.x, z - PIT.z); hit((y < 0 && rp < RIM + 0.35) || Math.abs(rp - RIM - 0.05) < 0.14 ? 'pitEdge' : 'ground', GN[G[i]].replace(/\d+$/, ''), g, { p: [x, y, z] }); }
      if (has('log')) hit('log', GN[G[i]].replace(/\d+$/, ''), logDepth(x, y, z), { p: [x, y, z] }); }
    if (swallowed) return out;
    const wantSurf = has('self') || has('gear') || has('vine') || has('prop') || has('maw');
    if (!wantSurf) return out;
    grids = {};
    const gridOf = (names) => { const k = names.join(','); if (grids[k]) return grids[k]; const S = new Set(names.map((n) => GI[n]));
      return (grids[k] = buildGrid((a, b, c) => S.has(G[a]) && S.has(G[b]) && S.has(G[c]))); };
    const tailG = GN.filter((n) => /^tail/.test(n)).map((n) => GI[n]);
    // ---- self
    if (has('self')) {
      for (const [q, surf, parts] of SELF) {
        const grid = gridOf(surf), Q = q === 'tail' ? new Set(tailG.slice(2)) : new Set([GI[q]]), rx = parts ? new RegExp(parts) : null;
        for (let i = 0; i < NV; i++) { if (!VIS[i] || !Q.has(G[i])) continue; const s = sdSet(grid, rx, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (s < 0) hit('self', q + '>' + surf.join('/'), excess('s' + q, i, s), { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); }
      }
      // upper arm vs chest away from the shoulder, and the chest's shirt into the upper arm
      for (const [A, s] of [[R.armL, 'L'], [R.armR, 'R']]) { const sh = A.sh.getWorldPosition(new V()), gu = gridOf(['upper' + s]), gt = gridOf(['torso']);
        for (let i = 0; i < NV; i++) { if (!VIS[i]) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.hypot(x - sh.x, y - sh.y, z - sh.z) < 0.11) continue;
          if (G[i] === GI['upper' + s]) { const v = sdGrid(gt, x, y, z); if (v < 0) hit('self', 'upper' + s + '>torso', excess('ut' + s, i, v), { p: [x, y, z] }); }
          else if (G[i] === GI.torso) { const v = sdGrid(gu, x, y, z); if (v < 0) hit('self', 'torso>upper' + s, excess('tu' + s, i, v), { p: [x, y, z] }); } } }
      // ears / hair through the hat (while it is on)
      if (HAT_HAS && R.hat.parent === R.hatAnchor && R.hat.visible) {
        const inv = new THREE.Matrix4().copy(R.hat.matrixWorld).invert(), lp = new V();
        const side0 = new Int8Array(NV);
        for (let i = 0; i < NV; i++) { const g = GN[G[i]]; if (!VIS[i] || !(g === 'earL' || g === 'earR' || g === 'hair' || g === 'head')) continue;
          lp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(inv); const a = Math.atan2(lp.z, lp.x), r = Math.hypot(lp.x, lp.z);
          const c0 = Math.hypot(Math.cos(a) * crownR(0)[0], Math.sin(a) * crownR(0)[1]), c1 = Math.hypot(Math.cos(a) * R1[0], Math.sin(a) * R1[1]);
          if (r > c0 && r < c1) { const f = (r - c0) / (c1 - c0), dy = lp.y - brimY(a, f); side0[i] = dy > 0 ? 1 : -1; if (g !== 'head') hit('hat', g + '>brim', Math.min(Math.abs(dy), 0.05), { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], dy: +dy.toFixed(4), side: side0[i] }); }
        }
        // a part crosses the brim when it has vertices on both sides of it inside the annulus: keep the shallower side's depth as the measure
        for (const g of ['earL', 'earR', 'hair']) { const k = 'hat:' + g + '>brim'; if (!res[k]) continue; let up = 0, dn = 0, dU = 0, dD = 0;
          for (let i = 0; i < NV; i++) { if (GN[G[i]] !== g || !side0[i]) continue; lp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(inv); const a = Math.atan2(lp.z, lp.x), r = Math.hypot(lp.x, lp.z);
            const c0 = Math.hypot(Math.cos(a) * crownR(0)[0], Math.sin(a) * crownR(0)[1]), c1 = Math.hypot(Math.cos(a) * R1[0], Math.sin(a) * R1[1]), dy = lp.y - brimY(a, (r - c0) / (c1 - c0));
            if (dy > 0) { up++; dU = Math.max(dU, dy); } else { dn++; dD = Math.max(dD, -dy); } }
          if (up && dn) res[k] = { cat: 'hat', part: g + '>brim', d: Math.min(dU, dD), up, dn }; else delete res[k]; }
      }
    }
    // ---- gear: skin through garments; the pack into her back
    if (has('gear')) {
      const skinG = buildGrid((a, b, c) => WR[a] === 0 && WR[b] === 0 && WR[c] === 0 && G[a] !== GI.head && G[a] !== GI.hair && GN[G[a]].indexOf('ear') < 0);
      for (let i = 0; i < NV; i++) { if (!VIS[i] || WR[i] === 0 || WR[i] === 255) continue; const s = sdGrid(skinG, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (s < 0 && N[i * 3] * sdGrid.n[0] + N[i * 3 + 1] * sdGrid.n[1] + N[i * 3 + 2] * sdGrid.n[2] > 0.3 * Math.hypot(...sdGrid.n)) hit('gear', 'skin>' + ['', 'shirt', 'sleeves', 'shorts', 'socks', 'boots', 'gloves', 'bandana', 'gear', 'top'][WR[i]] + '@' + GN[G[i]], excess('g', i, s), { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); }
      const back = gridOf(['torso']); const onBack = R.pack && R.pack.parent === R.packAnchor;
      for (let i = 0; i < NV; i++) { if (!VIS[i] || G[i] !== GI.pack || !onBack) continue; const s = sdSet(back, /chest|hips/, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (s < 0) hit('gear', 'pack>back', excess('p', i, s), { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); }
      for (let i = 0; i < NV; i++) { if (!VIS[i] || G[i] !== GI.torso || WR[i] !== 255) continue; const s = sdGrid(skinG, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (s < 0) hit('gear', 'static@torso', excess('st', i, s), { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); }
    }
    // ---- foreign things against her whole surface
    const all = has('vine') || has('prop') || has('maw') ? buildGrid(() => true) : null, box = d.BP.box, inBox = (x, y, z) => x > box[0] - 0.04 && x < box[3] + 0.04 && y > box[1] - 0.04 && y < box[4] + 0.04 && z > box[2] - 0.04 && z < box[5] + 0.04;
    const ALLP = /./;
    if (has('vine')) {
      const tubes = []; W.vines.forEach((v, i) => { tubes.push([v.mesh, 'vine' + i + ':' + v.tgt]); tubes.push([v.stub, 'stub' + i + ':' + v.tgt]); }); tubes.push([W.whipVine, 'whip']);
      for (const [m, nm] of tubes) { if (!m.visible) continue; const pos = m.geometry.attributes.position.array, rings = m.userData.rings, RR = 9, c = m.userData.c;
        for (let i = 0; i < pos.length / 3; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
          if (inBox(x, y, z)) { const s = sdSet(all, ALLP, x, y, z); if (s < 0) hit('vine', nm + '>her', -s, { p: [x, y, z] }); }
          const g = groundDepth(x, y, z); if (Math.hypot(x - PIT.x, z - PIT.z) > RIM + 0.3) hit('vine', nm + '>ground', g, { p: [x, y, z] }); hit('vine', nm + '>log', logDepth(x, y, z), { p: [x, y, z] }); }
        if (c) for (let j = 0; j < rings; j++) { const cx = c[j].x, cy = c[j].y, cz = c[j].z, o = j * RR * 3, rad = Math.hypot(pos[o] - cx, pos[o + 1] - cy, pos[o + 2] - cz); if (!inBox(cx, cy, cz)) continue;
          for (let i = 0; i < NV; i++) { if (!VIS[i]) continue; const ex = P[i * 3] - cx, ey = P[i * 3 + 1] - cy, ez = P[i * 3 + 2] - cz; if (Math.abs(ex) > rad || Math.abs(ey) > rad || Math.abs(ez) > rad) continue; const dd = rad - Math.hypot(ex, ey, ez); if (dd > 0) hit('vine', 'her>' + nm + '@' + GN[G[i]], dd, { p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); } } }
    }
    if (has('prop')) {
      const held = { lantern: tt < W.T_ALL.T_TRIP + 0.05, machete: tt < W.T_ALL.T_ANCHOR || (window.__st.branch !== 'taken' && tt < 30), tooth: tt >= W.T_ALL.T_TOOTH && tt < W.T_ALL.T_LUNGE - 0.05 };
      const noHands = buildGrid((a) => G[a] !== GI.foreL && G[a] !== GI.foreR);
      for (const [o, nm] of [[W.lantern, 'lantern'], [W.machete, 'machete'], [W.grabTooth, 'tooth']]) { if (!o.visible) continue;
        objVerts(o, (x, y, z) => { if (inBox(x, y, z)) { const s = sdSet(held[nm] ? noHands : all, held[nm] ? /chest|hips|thigh|shin|head|upper/ : ALLP, x, y, z); if (s < 0) hit('prop', nm + '>her', -s, { p: [x, y, z] }); }
          if (nm === 'tooth' && !(tt >= W.T_ALL.T_TOOTH)) return;
          if (nm === 'machete' && tt >= W.T_ALL.T_ANCHOR && tt < W.T_ALL.T_POP + 0.1 && window.__st.branch === 'taken') return;   // driven into the lip: buried on purpose
          const rp = Math.hypot(x - PIT.x, z - PIT.z); hit((y < 0 && rp < RIM + 0.35) || Math.abs(rp - RIM - 0.05) < 0.14 ? 'pitEdge' : 'prop', nm + '>ground', groundDepth(x, y, z), { p: [x, y, z] }); hit('prop', nm + '>log', logDepth(x, y, z), { p: [x, y, z] }); }); }
    }
    if (has('maw') && (inPit || (tt > 12.9 && tt < 22))) {
      const pg = W.pitGroup, pname = (m) => (W.petals.some((h) => under(m, h)) ? 'petal' : W.teethRings.some((r) => under(m, r)) ? 'teeth' : m === pg.userData.funnel ? 'funnel' : m === pg.userData.lip ? 'lip' : m === pg.userData.gum ? 'gum' : under(m, pg.userData.nodules) ? 'nodule' : 'pit:' + (m.name || m.type));
      objVerts(pg, (x, y, z, m) => { if (!inBox(x, y, z)) return; const s = sdSet(all, ALLP, x, y, z); if (s < 0) hit('maw', pname(m) + '>her', -s, { p: [x, y, z] }); });
    }
    return out;
  }
  function baseline(tt) { baseMode = true; try { step(tt, ['self', 'gear']); } finally { baseMode = false; } for (const k in res) delete res[k]; }
  return { step, baseline, info: () => ({ NV, NT, ps1, meshes: info.length }) };
})();`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 96, height: 64 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  if (opt.vines) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-vines', m); } catch (e) {} }, opt.vines);   // (--vines bold|classic: round 17, 13a_vines_bold)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); })()`);
  await p.evaluate(PAGE);
  const inf = await p.evaluate(() => window.__ca.info()); console.log(`her: ${inf.meshes} meshes, ${inf.NV} vertices, ${inf.NT} triangles (${inf.ps1 ? 'PS1' : 'detailed'})`);
  const only = opt.only ? opt.only.split(',') : null, tol = +opt.tol, dt = +opt.dt, rows = [];
  const run = async (label, ts, pre) => {
    if (pre) await p.evaluate(pre);
    for (let i = 0; i < ts.length; i += 10) rows.push(...(await p.evaluate(([ts, only]) => ts.map((x) => { const r = window.__ca.step(x, only); return { ...r, hits: JSON.parse(JSON.stringify(r.hits)) }; }), [ts.slice(i, i + 10), only])).map((r) => ({ ...r, run: label })));
  };
  const span = (a0, a1) => { const o = []; for (let x = a0; x <= a1 + 1e-9; x += dt) o.push(+x.toFixed(3)); return o; };
  if (opt.at) {
    await p.evaluate(() => { window.__st.stepTo(0.2); window.__st.stepTo(0.35); window.__ca.baseline(0.5); });
    for (const x of opt.at.split(',').map(Number)) { await run('main', span(Math.max(0, x - 0.3), x)); const r = rows[rows.length - 1];
      console.log(`t=${x}`); Object.values(r.hits).sort((u, v) => v.d - u.d).slice(0, +opt.top).forEach((h) => console.log(`  ${h.cat.padEnd(10)} ${h.part.padEnd(34)} ${(h.d * 1000).toFixed(1).padStart(6)} mm  ${h.p ? h.p.map((v) => v.toFixed(3)).join(',') : ''}`)); rows.length = 0; }
    await b.close(); if (errs.length) console.log(errs.join('\n')); return;
  }
  await p.evaluate(() => { window.__st.stepTo(0.2); window.__st.stepTo(0.35); window.__ca.baseline(0.5); });
  await run('main', span(+opt.t0, opt.t1 !== null ? +opt.t1 : await p.evaluate(() => window.__st.dbg.world.T_ALL.T_END)));   // t1 defaults to the page's T_END
  for (const e of (opt.esc || '').split(',').filter(Boolean).map(Number)) await run('esc' + e, span(e, e + 9), `window.__st.setT(${e - 0.4}); window.__st.stepTo(${e - 0.2}); window.__st.escapeNow(${e})`);
  await p.evaluate(`window.__st.setT(0)`);
  await b.close();
  // aggregate: per category / part, worst depth and when, how many steps through by more than tol; time windows of the worst
  const agg = {};
  for (const r of rows) for (const h of Object.values(r.hits)) { const k = h.cat + '|' + h.part; const q = agg[k] || (agg[k] = { cat: h.cat, part: h.part, d: 0, t: null, run: null, steps: 0, ts: [], p: null });
    if (h.d > tol) { q.steps++; q.ts.push(r.run === 'main' ? r.t : r.run + '+' + (r.t - +r.run.slice(3)).toFixed(2)); }
    if (h.d > q.d) Object.assign(q, { d: h.d, t: r.t, run: r.run, p: h.p }); }
  const wins = (ts) => { const o = []; let s = null, l = null; for (const x of ts) { if (typeof x !== 'number') { o.push(x); continue; } if (s !== null && x - l <= dt * 1.5 + 1e-6) l = x; else { if (s !== null) o.push(s === l ? `${s}` : `${s}-${l}`); s = l = x; } } if (s !== null) o.push(s === l ? `${s}` : `${s}-${l}`); return o; };
  const cats = {}; for (const q of Object.values(agg)) (cats[q.cat] = cats[q.cat] || []).push(q);
  let bad = 0;
  console.log(`\nsteps ${rows.length} (dt ${dt}), tolerance ${tol * 1000} mm`);
  for (const [c, L] of Object.entries(cats)) {
    L.sort((u, v) => v.d - u.d); const nb = L.reduce((s, q) => s + q.steps, 0), w = L[0];
    if (c !== 'pitEdge') bad += nb;                                         // on the lip ring / under it: the maw check's (lip>her) and the funnel's (clip_check.js --t0 13.4)
    console.log(`\n${c}: worst ${(w.d * 1000).toFixed(1)} mm (${w.part} at ${w.run === 'main' ? '' : w.run + ' '}t=${w.t}), part-steps through > tol: ${nb}`);
    for (const q of L.slice(0, +opt.top)) if (q.d > tol) console.log(`  ${q.part.padEnd(36)} ${(q.d * 1000).toFixed(1).padStart(6)} mm  at ${q.run === 'main' ? '' : q.run + ' '}t=${q.t}  steps ${String(q.steps).padStart(4)}  ${wins(q.ts).slice(0, 6).join(' ')}${wins(q.ts).length > 6 ? ' …' : ''}`);
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ rows, agg }));
  if (errs.length) console.log('ERRORS:\n' + errs.slice(0, 10).join('\n'));
  process.exitCode = bad || errs.length ? 1 : 0;
})();
