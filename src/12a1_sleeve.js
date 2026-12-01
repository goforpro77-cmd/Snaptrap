/* ---------- the contact sleeve: the gullet's flesh vacuum-sealed round her in contracting muscle rings ----------
   The gullet's wall is a grid of spokes out from the tube's centre line: it cannot reach the side of her that faces it, and folded onto her
   it broke into shards. So round her there is a separate, finer wall, parametrised in HER body's own coordinates: a tube along a smooth axis
   through her (head, neck, chest, hips, knees, ankles: both legs in one bundle; legs folded back carry the axis on straight past the knees,
   eased), u along her body, theta round it, SLV_NR x SLV_NT. Its shape every frame:
     1. her drawn mesh, sampled (slvInit: one vertex per SLV_CELL cell of each mesh's rest shape, the outermost of the cell; ~10k, skinned
        on the CPU each frame as the GPU does) and binned by (u, theta): the largest radius per cell is her outline round the axis;
     2. each ring of cells: empty spokes bridged, a closing over +-2 spokes, [1 2 1] blurs that never come in past it, what a blur took off
        a peak given back as a smooth swell (slvProfile); then the same along u (slvOutline). Never a spike, never in past a sample;
     3. the gap: from the tonic grip (SLV_GT) to the sealed grip of a pulse (SLV_GR on a muscle ring, SLV_GM on the stretched membrane between,
        which sags out by SLV_SAG); the rings are bands fixed to the tube (SLV_LAM apart), so she slides through them; their contraction is the
        shared clock (10_pose PUMP API: a beat-locked wave down her on every pump, ringAt's grip and push, gulSq, the choke);
     4. her head: the hood (slvHood) opens it over her head and down to her chin in front of her face; the lens (slvLens) keeps it off
        itself and off its line to her face. Past her feet it flares back onto the gullet's own simulated wall (SLV_FL), and only inside
        the stretch SLV_GA .. SLV_GB (clear of both sphincters): anywhere its presence is < 1 it is blended onto that wall's point at the
        same place and bearing. The gullet's own wall near her becomes the sleeve's outer skin (sleeve + SLV_THK, slvGulSkin), so from
        outside you see her form ringed by muscle and the two never cross.
   Everything is a pure function of the frame's pose and the gullet's simulated state (seek-safe). Shading: ring bands darker, the stretched
   membrane paler (vertex colours), on the gullet's own material. (A stomach version, the same tube round her through the clench, was
   tried and left out: her limbs flung wide by the tentacles blew it into lobes and fins and hid her from every lens.)
     slvGul(t)      gulPass's write pass, before the gullet is shown: lays the sleeve round her and the gullet's skin onto it
     slvHide()      nothing of her to wrap ---------- */
const SLV_NT = MAW_LO ? 36 : 48, SLV_NC = SLV_NT + 1, SLV_NR = MAW_LO ? 60 : 84, SLV_N = SLV_NR * SLV_NC, SLV_NH = MAW_LO ? 4 : 5;
const SLV_GT = 0.022, SLV_GM = 0.008, SLV_GR = MAW_LO ? 0.004 : 0.001, SLV_SAG = 0.006;   // gaps off her drawn surface: tonic; at a pulse on the membrane / on a ring
const SLV_FL = 0.26, SLV_THK = 0.028, SLV_LAM = 0.15, SLV_FACE = 0.055, SLV_CELL = MAW_LO ? 0.03 : 0.025;
const slvMesh = (() => {
  const g = new THREE.BufferGeometry(), I = [];
  for (let i = 0; i < SLV_NR - 1; i++) for (let j = 0; j < SLV_NT; j++) { const a = i * SLV_NC + j, b = a + 1, c = a + SLV_NC, d = c + 1; I.push(a, c, b, b, c, d); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(SLV_N * 2), 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(SLV_N * 3).fill(1), 3)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new V(), 2);
  const m = new THREE.Mesh(g, gutMat); m.visible = false; m.receiveShadow = true; scene.add(m); return m;
})();
/* -- her drawn surface as samples: per mesh, one vertex per SLV_CELL cell of its rest shape (the one farthest from its bone), skinned each frame -- */
const SLV_SM = { list: null, n: 0, P: null, S: null, TH: null, RR: null, K: null };
function slvInit() {
  const L = [], c = SLV_CELL; let n = 0; char.updateMatrixWorld(true);
  char.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position, nv = pos.count, sk = m.isSkinnedMesh, best = new Map();
    let ref = null;
    if (sk) { const B = m.skeleton.boneInverses.map((bi) => new V().applyMatrix4(new THREE.Matrix4().copy(bi).invert()).applyMatrix4(m.bindMatrixInverse)); ref = B; }
    else { m.geometry.computeBoundingBox(); ref = m.geometry.boundingBox.getCenter(new V()); }
    const si = sk ? m.geometry.attributes.skinIndex.array : null, sw = sk ? m.geometry.attributes.skinWeight.array : null;
    for (let i = 0; i < nv; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), key = Math.floor(x / c) + "," + Math.floor(y / c) + "," + Math.floor(z / c);
      let r; if (sk) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > bw) { bw = sw[i * 4 + k]; bi = si[i * 4 + k]; } r = ref[bi].distanceToSquared(new V(x, y, z)); } else r = ref.distanceToSquared(new V(x, y, z));
      const q = best.get(key); if (!q || r > q[1]) best.set(key, [i, r]);
    }
    const idx = Int32Array.from([...best.values()].map((q) => q[0])), k = idx.length, v = new Float32Array(k * 3), bI = new Uint16Array(k * 4), bW = new Float32Array(k * 4);
    for (let q = 0; q < k; q++) { const i = idx[q]; v[q * 3] = pos.getX(i); v[q * 3 + 1] = pos.getY(i); v[q * 3 + 2] = pos.getZ(i); if (sk) for (let e = 0; e < 4; e++) { bI[q * 4 + e] = si[i * 4 + e]; bW[q * 4 + e] = sw[i * 4 + e]; } }
    const used = sk ? [...new Set(Array.from(bI).filter((_, e) => bW[e] > 0))] : [];
    L.push({ m, sk, k, v, bI, bW, used, M: sk ? m.skeleton.bones.map(() => new THREE.Matrix4()) : null, o: n }); n += k;
  });
  SLV_SM.list = L; SLV_SM.n = n; SLV_SM.P = new Float32Array(n * 3); SLV_SM.S = new Float32Array(n); SLV_SM.TH = new Float32Array(n); SLV_SM.RR = new Float32Array(n); SLV_SM.K = new Int16Array(n);
}
const _slvM = new THREE.Matrix4();
/* skin the samples of every mesh of her that is drawn into SLV_SM.P; returns how many (the rest are flagged K = -1) */
function slvSkin() {
  if (!SLV_SM.list) slvInit();
  const P = SLV_SM.P, K = SLV_SM.K; let cnt = 0;
  for (const E of SLV_SM.list) {
    let vis = true; for (let q = E.m; q; q = q.parent) { if (!q.visible) { vis = false; break; } if (q === char) break; }
    if (!vis) { K.fill(-1, E.o, E.o + E.k); continue; }
    const v = E.v, o = E.o;
    if (!E.sk) { const e = E.m.matrixWorld.elements; for (let q = 0; q < E.k; q++) { const x = v[q * 3], y = v[q * 3 + 1], z = v[q * 3 + 2], p = (o + q) * 3;
      P[p] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[p + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[p + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; K[o + q] = 0; } cnt += E.k; continue; }
    const m = E.m, sk = m.skeleton; for (const b of E.used) E.M[b].multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(sk.bones[b].matrixWorld).multiply(sk.boneInverses[b]).multiply(m.bindMatrix);
    for (let q = 0; q < E.k; q++) { const x = v[q * 3], y = v[q * 3 + 1], z = v[q * 3 + 2], p = (o + q) * 3; let ax = 0, ay = 0, az = 0;
      for (let e = 0; e < 4; e++) { const w = E.bW[q * 4 + e]; if (w <= 0) continue; const me = E.M[E.bI[q * 4 + e]].elements;
        ax += w * (me[0] * x + me[4] * y + me[8] * z + me[12]); ay += w * (me[1] * x + me[5] * y + me[9] * z + me[13]); az += w * (me[2] * x + me[6] * y + me[10] * z + me[14]); }
      P[p] = ax; P[p + 1] = ay; P[p + 2] = az; K[o + q] = 0; }
    cnt += E.k;
  }
  return cnt;
}
/* -- her axis: a smooth spine through her (SLV_K points by arc length), with a parallel-transported frame (N: her front at the head) -- */
const SLV_K = 40, SLV_AX = { p: new Float32Array(SLV_K * 3), t: new Float32Array(SLV_K * 3), n: new Float32Array(SLV_K * 3), b: new Float32Array(SLV_K * 3), s: new Float32Array(SLV_K), len: 0, ok: false };
const _slvPts = Array.from({ length: 9 }, () => new V()), _slvC = new THREE.CatmullRomCurve3([], false, "centripetal"), _slvV = [new V(), new V(), new V(), new V()];
let SLV_BI = null;
function slvAxis(legsOn) {
  if (!SLV_BI) { SLV_BI = {}; for (const nm of ["head", "muzzle", "neck", "chestL", "chestR", "hipsL", "hipsR", "thighL", "thighR", "shinL", "shinR"]) SLV_BI[nm] = BP.part.indexOf(nm); }
  const A = BP.a, B = BP.b, mid = (nm, out) => { const i = SLV_BI[nm] * 3; return out.set((A[i] + B[i]) / 2, (A[i + 1] + B[i + 1]) / 2, (A[i + 2] + B[i + 2]) / 2); }, end = (nm, out) => { const i = SLV_BI[nm] * 3; return out.set(B[i], B[i + 1], B[i + 2]); };
  const [h, nk, ch, hp, kn, an, e0, e1] = _slvPts, v = _slvV[0];
  mid("head", h); mid("neck", nk); mid("chestL", ch).add(mid("chestR", v)).multiplyScalar(0.5); mid("hipsL", hp).add(mid("hipsR", v)).multiplyScalar(0.5);
  end("thighL", kn).add(end("thighR", v)).multiplyScalar(0.5); end("shinL", an).add(end("shinR", v)).multiplyScalar(0.5);
  // legs folded back (kneeling, sitting): the axis carries on straight past her knees instead of doubling back (eased, never a switch)
  const d1 = _slvV[1].subVectors(kn, hp).normalize(), d2 = _slvV[2].subVectors(an, kn), l2 = d2.length(); d2.multiplyScalar(1 / (l2 || 1));
  const fold = legsOn ? 1 - sm(-0.1, 0.5, d1.dot(d2)) : 1; an.lerp(_slvV[3].copy(kn).addScaledVector(d1, Math.max(0.1, l2)), fold);
  const pts = [h, nk, ch, hp, kn, an];
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  e0.subVectors(h, nk).normalize().multiplyScalar(0.7).add(h); e1.subVectors(last, prev).normalize().multiplyScalar(0.7).add(last);
  _slvC.points = [e0, ...pts, e1]; _slvC.updateArcLengths();
  const X = SLV_AX, L = _slvC.getLength(); X.len = L;
  for (let k = 0; k < SLV_K; k++) { _slvC.getPointAt(k / (SLV_K - 1), v); X.p[k * 3] = v.x; X.p[k * 3 + 1] = v.y; X.p[k * 3 + 2] = v.z; }
  for (let it = 0; it < 4; it++) for (let k = 1; k < SLV_K - 1; k++) for (let c = 0; c < 3; c++) X.p[k * 3 + c] = 0.5 * X.p[k * 3 + c] + 0.25 * (X.p[(k - 1) * 3 + c] + X.p[(k + 1) * 3 + c]);   // (smooth: no kink at her hips)
  X.s[0] = 0; for (let k = 1; k < SLV_K; k++) X.s[k] = X.s[k - 1] + hyp3(X.p[k * 3] - X.p[k * 3 - 3], X.p[k * 3 + 1] - X.p[k * 3 - 2], X.p[k * 3 + 2] - X.p[k * 3 - 1]);
  for (let k = 0; k < SLV_K; k++) { const a = Math.max(0, k - 1), b = Math.min(SLV_K - 1, k + 1); let tx = X.p[b * 3] - X.p[a * 3], ty = X.p[b * 3 + 1] - X.p[a * 3 + 1], tz = X.p[b * 3 + 2] - X.p[a * 3 + 2]; const l = hyp3(tx, ty, tz) || 1; X.t[k * 3] = tx / l; X.t[k * 3 + 1] = ty / l; X.t[k * 3 + 2] = tz / l; }
  // the frame: N starts as her face's direction (muzzle from head) square to the axis, carried down it without twist
  const mi = SLV_BI.muzzle * 3, hi = SLV_BI.head * 3; let nx = (A[mi] + B[mi]) / 2 - (A[hi] + B[hi]) / 2, ny = (A[mi + 1] + B[mi + 1]) / 2 - (A[hi + 1] + B[hi + 1]) / 2, nz = (A[mi + 2] + B[mi + 2]) / 2 - (A[hi + 2] + B[hi + 2]) / 2;
  for (let k = 0; k < SLV_K; k++) { const o = k * 3, tx = X.t[o], ty = X.t[o + 1], tz = X.t[o + 2], d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let l = hyp3(nx, ny, nz);
    if (l < 1e-4) { nx = Math.abs(tx) < 0.9 ? 1 : 0; ny = Math.abs(tx) < 0.9 ? 0 : 1; nz = 0; const d2 = nx * tx + ny * ty; nx -= d2 * tx; ny -= d2 * ty; nz -= d2 * tz; l = hyp3(nx, ny, nz); }
    nx /= l; ny /= l; nz /= l; X.n[o] = nx; X.n[o + 1] = ny; X.n[o + 2] = nz; X.b[o] = ty * nz - tz * ny; X.b[o + 1] = tz * nx - tx * nz; X.b[o + 2] = tx * ny - ty * nx; }
  X.ok = true;
}
/* the axis at arc length s (clamped to the spine): point and frame into out[0..11] */
function slvAxisAt(s, out) {
  const X = SLV_AX; let k = 0; if (s <= 0) k = 0; else if (s >= X.s[SLV_K - 1]) k = SLV_K - 2; else { let lo = 0, hi = SLV_K - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X.s[m] <= s) lo = m; else hi = m; } k = lo; }
  const f = clamp((s - X.s[k]) / Math.max(1e-6, X.s[k + 1] - X.s[k]), 0, 1), ex = s < 0 ? s : s > X.s[SLV_K - 1] ? s - X.s[SLV_K - 1] : 0;
  for (let c = 0; c < 3; c++) { out[3 + c] = lerp(X.t[k * 3 + c], X.t[k * 3 + 3 + c], f); out[c] = lerp(X.p[k * 3 + c], X.p[k * 3 + 3 + c], f) + out[3 + c] * ex; out[6 + c] = lerp(X.n[k * 3 + c], X.n[k * 3 + 3 + c], f); out[9 + c] = lerp(X.b[k * 3 + c], X.b[k * 3 + 3 + c], f); }
  // re-orthonormalise (lerped frames shrink a little)
  let l = hyp3(out[3], out[4], out[5]) || 1; out[3] /= l; out[4] /= l; out[5] /= l;
  const d = out[6] * out[3] + out[7] * out[4] + out[8] * out[5]; out[6] -= d * out[3]; out[7] -= d * out[4]; out[8] -= d * out[5]; l = hyp3(out[6], out[7], out[8]) || 1; out[6] /= l; out[7] /= l; out[8] /= l;
  out[9] = out[4] * out[8] - out[5] * out[7]; out[10] = out[5] * out[6] - out[3] * out[8]; out[11] = out[3] * out[7] - out[4] * out[6];
  return out;
}
/* project the samples onto the spine: arc length S, angle TH (from N toward B), radius RR */
function slvProject() {
  const X = SLV_AX, P = SLV_SM.P, K = SLV_SM.K, n = SLV_SM.n, S = SLV_SM.S, TH = SLV_SM.TH, RR = SLV_SM.RR; let k = 0, smin = 1e9, smax = -1e9;
  const seg = (k, x, y, z) => { const o = k * 3, ax = X.p[o], ay = X.p[o + 1], az = X.p[o + 2], bx = X.p[o + 3] - ax, by = X.p[o + 4] - ay, bz = X.p[o + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
    const f = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2, 0, 1), dx = x - ax - bx * f, dy = y - ay - by * f, dz = z - az - bz * f; return dx * dx + dy * dy + dz * dz; };
  for (let i = 0; i < n; i++) {
    if (K[i] < 0) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    // from the last sample's segment (samples of one mesh lie together), downhill; then a coarse check that no far segment is nearer
    let d = seg(k, x, y, z); for (;;) { if (k > 0) { const e = seg(k - 1, x, y, z); if (e < d) { d = e; k--; continue; } } if (k < SLV_K - 2) { const e = seg(k + 1, x, y, z); if (e < d) { d = e; k++; continue; } } break; }
    for (let q = 0; q < SLV_K - 1; q += 5) if (Math.abs(q - k) > 3) { const e = seg(q, x, y, z); if (e < d - 1e-6) { d = e; k = q; for (;;) { if (k > 0) { const e2 = seg(k - 1, x, y, z); if (e2 < d) { d = e2; k--; continue; } } if (k < SLV_K - 2) { const e2 = seg(k + 1, x, y, z); if (e2 < d) { d = e2; k++; continue; } } break; } } }
    const o = k * 3, ax = X.p[o], ay = X.p[o + 1], az = X.p[o + 2], bx = X.p[o + 3] - ax, by = X.p[o + 4] - ay, bz = X.p[o + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
    const f = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2, 0, 1), dx = x - ax - bx * f, dy = y - ay - by * f, dz = z - az - bz * f;
    const Nx = lerp(X.n[o], X.n[o + 3], f), Ny = lerp(X.n[o + 1], X.n[o + 4], f), Nz = lerp(X.n[o + 2], X.n[o + 5], f), Bx = lerp(X.b[o], X.b[o + 3], f), By = lerp(X.b[o + 1], X.b[o + 4], f), Bz = lerp(X.b[o + 2], X.b[o + 5], f);
    const u = dx * Nx + dy * Ny + dz * Nz, w = dx * Bx + dy * By + dz * Bz, s = X.s[k] + f * (X.s[k + 1] - X.s[k]);
    S[i] = s; TH[i] = Math.atan2(w, u); RR[i] = Math.sqrt(dx * dx + dy * dy + dz * dz); if (s < smin) smin = s; if (s > smax) smax = s;
  }
  SLV_SM.smin = smin; SLV_SM.smax = smax;
}
/* one ring's smooth upper envelope (after ringLowPass, R&D A): EX (n spokes, 0 = nothing of her there) -> out, low-passed to nh harmonics and lifted
   until it clears every spoke; what still sticks out is spread round the ring as a smooth swell, not left as a spike */
const _slp = { n: 0, cs: null, sn: null, a: null, b: null }, _slT = new Float32Array(64), _slE = new Float32Array(64);
function slvLowPass(x, y, n, nh) {
  const L = _slp; if (L.n !== n) { L.n = n; L.cs = new Float32Array(n * (nh + 1)); L.sn = new Float32Array(n * (nh + 1)); L.a = new Float32Array(nh + 1); L.b = new Float32Array(nh + 1);
    for (let h = 0; h <= nh; h++) for (let j = 0; j < n; j++) { L.cs[h * n + j] = Math.cos(2 * Math.PI * h * j / n); L.sn[h * n + j] = Math.sin(2 * Math.PI * h * j / n); } }
  for (let h = 0; h <= nh; h++) { let a = 0, b = 0; const o = h * n; for (let j = 0; j < n; j++) { a += x[j] * L.cs[o + j]; b += x[j] * L.sn[o + j]; } L.a[h] = a * (h ? 2 : 1) / n; L.b[h] = b * 2 / n; }
  for (let j = 0; j < n; j++) { let v = L.a[0]; for (let h = 1; h <= nh; h++) { const w = h === nh ? 0.5 : 1; v += w * (L.a[h] * L.cs[h * n + j] + L.b[h] * L.sn[h * n + j]); } y[j] = v; }
}
function slvProfile(EX, out, n, nh) {
  const T = _slT, E = _slE; let first = -1; for (let j = 0; j < n; j++) if (EX[j] > 0) { first = j; break; }
  if (first < 0) return false;
  // spokes with no sample: straight across from the nearest spokes that have one (the drawstring bridges a gap)
  for (let k = 0; k < n; k++) { const j = (first + k) % n; if (EX[j] > 0) { T[j] = EX[j]; continue; } let a = 1; while (!(EX[(j - a + n) % n] > 0)) a++; let b = 1; while (!(EX[(j + b) % n] > 0)) b++; T[j] = lerp(EX[(j - a + n) % n], EX[(j + b) % n], a / (a + b)); }
  // a closing (max, then min, over +-2 spokes): dents narrower than that are bridged, the rest of her outline is followed
  for (let j = 0; j < n; j++) { let m = T[j]; for (let d = 1; d <= 2; d++) m = Math.max(m, T[(j + d) % n], T[(j - d + n) % n]); E[j] = m; }
  for (let j = 0; j < n; j++) { let m = E[j]; for (let d = 1; d <= 2; d++) m = Math.min(m, E[(j + d) % n], E[(j - d + n) % n]); T[j] = Math.max(m, EX[j]); out[j] = T[j]; }
  // rounded: [1 2 1] blurs that never come in past it
  for (let it = 0; it < 3; it++) { for (let j = 0; j < n; j++) E[j] = 0.25 * out[(j + n - 1) % n] + 0.5 * out[j] + 0.25 * out[(j + 1) % n]; for (let j = 0; j < n; j++) out[j] = Math.max(E[j], T[j]); }
  for (let j = 0; j < n; j++) E[j] = 0.25 * out[(j + n - 1) % n] + 0.5 * out[j] + 0.25 * out[(j + 1) % n];
  for (let j = 0; j < n; j++) { const e = T[j] - E[j]; T[j] = e > 0 ? e : 0; }   // what the last blur took off a peak: given back as a smooth swell, not a corner
  for (let j = 0; j < n; j++) { let m = 0; for (let d = -3; d <= 3; d++) { const e = T[(j + d + n) % n]; if (e > 0) { const w = Math.cos(d * Math.PI / 8); const q = e * w * w; if (q > m) m = q; } } out[j] = E[j] + m; }
  return true;
}
/* -- the sleeve's state this frame -- */
const SLV = { on: false, rows: SLV_NR, s0: 0, s1: 0, ds: 0, R: new Float32Array(SLV_N), W: new Float32Array(SLV_NR), C: new Float32Array(SLV_NR), BD: new Float32Array(SLV_NR), UM: new Float32Array(SLV_NR),
  F: new Float32Array(SLV_NR * 12), EX: new Float32Array(SLV_NR * SLV_NT), H: new Float32Array(SLV_NR * SLV_NT), H2: new Float32Array(SLV_NR * SLV_NT), has: new Uint8Array(SLV_NR), where: "" };
const _slF = new Float32Array(12);
/* her outline round the axis over the rows [s0, s1]: SLV.H2 (row x spoke), smooth both ways; false if nothing of her is there */
function slvOutline() {
  const n = SLV_SM.n, K = SLV_SM.K, S = SLV_SM.S, TH = SLV_SM.TH, RR = SLV_SM.RR, EX = SLV.EX, H = SLV.H, H2 = SLV.H2, NT = SLV_NT, NR = SLV_NR, s0 = SLV.s0, ds = SLV.ds, k2 = NT / (2 * Math.PI);
  EX.fill(0);
  for (let i = 0; i < n; i++) { if (K[i] < 0) continue; const r = Math.round((S[i] - s0) / ds); if (r < 0 || r >= NR) continue; let j = Math.round(TH[i] * k2) % NT; if (j < 0) j += NT; const q = r * NT + j; if (RR[i] > EX[q]) EX[q] = RR[i]; }
  let any = false;
  for (let r = 0; r < NR; r++) { const o = r * NT; SLV.has[r] = slvProfile(EX.subarray(o, o + NT), H.subarray(o, o + NT), NT, SLV_NH) ? 1 : 0; if (SLV.has[r]) any = true; }
  if (!any) return false;
  // rows with nothing of her (past her ends): her nearest outline held, so the flare starts from it
  let first = -1, last = -1; for (let r = 0; r < NR; r++) if (SLV.has[r]) { if (first < 0) first = r; last = r; }
  for (let r = 0; r < first; r++) H.copyWithin(r * NT, first * NT, first * NT + NT);
  for (let r = last + 1; r < NR; r++) H.copyWithin(r * NT, last * NT, last * NT + NT);
  for (let r = first; r <= last; r++) if (!SLV.has[r]) { let a = r - 1; while (!SLV.has[a]) a--; let b = r + 1; while (!SLV.has[b]) b++; const f = (r - a) / (b - a); for (let j = 0; j < NT; j++) H[r * NT + j] = Math.max(H[a * NT + j], H[b * NT + j]) * 0.5 + lerp(H[a * NT + j], H[b * NT + j], f) * 0.5; }
  // along her: a closing over +-2 rows, then [1 2 1] blurs that never come in past it
  for (let r = 0; r < NR; r++) for (let j = 0; j < NT; j++) { let m = H[r * NT + j]; for (let d = 1; d <= 2; d++) { if (r + d < NR) m = Math.max(m, H[(r + d) * NT + j]); if (r - d >= 0) m = Math.max(m, H[(r - d) * NT + j]); } EX[r * NT + j] = m; }
  for (let r = 0; r < NR; r++) for (let j = 0; j < NT; j++) { let m = EX[r * NT + j]; for (let d = 1; d <= 2; d++) { if (r + d < NR) m = Math.min(m, EX[(r + d) * NT + j]); if (r - d >= 0) m = Math.min(m, EX[(r - d) * NT + j]); } H2[r * NT + j] = Math.max(m, H[r * NT + j]); }
  H.set(H2);
  for (let it = 0; it < 3; it++) { for (let r = 0; r < NR; r++) for (let j = 0; j < NT; j++) { const a = H2[Math.max(0, r - 1) * NT + j], b = H2[r * NT + j], c = H2[Math.min(NR - 1, r + 1) * NT + j]; EX[r * NT + j] = 0.25 * a + 0.5 * b + 0.25 * c; }
    for (let q = 0; q < NR * NT; q++) H2[q] = Math.max(EX[q], H[q]); }
  return true;
}
function slvHide() { slvMesh.visible = false; SLV.on = false; }
/* the rows: [s0, s1] over her samples' extent plus the flares, the frame and her outline; presence W per row (1 on her .. 0 where the flare meets the wall) */
function slvRows(tubeW) {
  const smin = SLV_SM.smin, smax = SLV_SM.smax; slvHoodSet(); slvLensSet();
  // from past her head and raised hands to past her feet: both ends flare back onto the wall, gradually; trimmed to where the gut lets it be (tubeW)
  const pres = (s) => (1 - sm(smax + 0.02, smax + SLV_FL, s)) * tubeW(s), s0 = Math.max(smin - 0.05, SLV_HOOD.sh - 0.06), s1 = smax + SLV_FL;   // (from her head down: the hood opens over it, slvHood)
  let a = s0, b = s1; const st = (s1 - s0) / 120; while (a < s1 && pres(a + st) <= 1e-3) a += st; while (b > a && pres(b - st) <= 1e-3) b -= st;
  if (b - a < 0.2) return false;
  SLV.s0 = a; SLV.s1 = b; SLV.ds = (b - a) / (SLV_NR - 1);
  for (let r = 0; r < SLV_NR; r++) { const s = a + r * SLV.ds; slvAxisAt(s, _slF); SLV.F.set(_slF, r * 12); SLV.W[r] = sst(pres(s)); }
  return slvOutline();
}
/* the hood: over her head the sleeve is open; it closes round the back of her head and neck, and only below her chin in front of her face
   (where it closes it stands off her face further, SLV_FACE): her face stays to the lens up the tube and to the shots in front of her */
const SLV_HOOD = { sh: 0, sn: 0, thf: 0 };
function slvSOf(x, y, z) {
  const X = SLV_AX; let bd = 1e9, bs = 0;
  for (let k = 0; k < SLV_K - 1; k++) { const o = k * 3, ax = X.p[o], ay = X.p[o + 1], az = X.p[o + 2], bx = X.p[o + 3] - ax, by = X.p[o + 4] - ay, bz = X.p[o + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
    const f = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2, 0, 1), d = (x - ax - bx * f) ** 2 + (y - ay - by * f) ** 2 + (z - az - bz * f) ** 2; if (d < bd) { bd = d; bs = X.s[k] + f * (X.s[k + 1] - X.s[k]); } }
  return bs;
}
function slvHoodSet() {
  const A = BP.a, B = BP.b, hi = SLV_BI.head * 3, ni = SLV_BI.neck * 3, mi = SLV_BI.muzzle * 3, H = SLV_HOOD;
  const hx = (A[hi] + B[hi]) / 2, hy = (A[hi + 1] + B[hi + 1]) / 2, hz = (A[hi + 2] + B[hi + 2]) / 2;
  H.sh = slvSOf(hx, hy, hz); H.sn = Math.max(H.sh + 0.06, slvSOf((A[ni] + B[ni]) / 2, (A[ni + 1] + B[ni + 1]) / 2, (A[ni + 2] + B[ni + 2]) / 2));
  slvAxisAt(H.sh, _slF); const fx = (A[mi] + B[mi]) / 2 - hx, fy = (A[mi + 1] + B[mi + 1]) / 2 - hy, fz = (A[mi + 2] + B[mi + 2]) / 2 - hz;
  H.thf = Math.atan2(fx * _slF[9] + fy * _slF[10] + fz * _slF[11], fx * _slF[6] + fy * _slF[7] + fz * _slF[8]);
}
/* the lens: the sleeve opens round it (as the gullet's own rings do) and off the line from it to her face, back onto the wall */
const SLV_LENS = { on: false, c: new V(), h: new V(), d: new V(), len: 1 };
function slvLensSet() {
  const L = SLV_LENS, A = BP.a, B = BP.b, hi = SLV_BI.head * 3; L.c.copy(cam.position); L.h.set((A[hi] + B[hi]) / 2, (A[hi + 1] + B[hi + 1]) / 2, (A[hi + 2] + B[hi + 2]) / 2);
  L.d.copy(L.h).sub(L.c); L.len = L.d.length(); L.on = L.len < 2.2; if (L.len > 1e-6) L.d.multiplyScalar(1 / L.len);
}
function slvLens(x, y, z) {
  const L = SLV_LENS; if (!L.on) return 1; const ex = x - L.c.x, ey = y - L.c.y, ez = z - L.c.z, d2 = ex * ex + ey * ey + ez * ez, a = sm(0.16, 0.3, Math.sqrt(d2));
  const s = clamp(ex * L.d.x + ey * L.d.y + ez * L.d.z, 0, L.len - 0.08), q = Math.sqrt(Math.max(0, d2 - 2 * s * (ex * L.d.x + ey * L.d.y + ez * L.d.z) + s * s));
  return Math.min(a, sm(0.05, 0.12, q));
}
function slvHood(s, th) {
  const H = SLV_HOOD, c = Math.cos(th - H.thf), lobe = c > 0 ? Math.pow(c, 1.5) : 0, a = lerp(H.sh - 0.03, H.sn - 0.01, lobe), b = lerp(H.sn + 0.03, H.sn + 0.16, lobe);
  return sst((s - a) / (b - a));
}
/* lay the sleeve vertices: radius = outline + gap; blended (W) onto the wall it belongs to (own(r, j, dir, out) -> that wall's point) */
const _slO = new V(), _slD = new V();
function slvLay(gap, own, matCol) {
  const geo = slvMesh.geometry, P = geo.attributes.position.array, UV = geo.attributes.uv.array, CO = geo.attributes.color.array, R = SLV.R, H2 = SLV.H2, NT = SLV_NT, F = SLV.F;
  let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  for (let r = 0; r < SLV_NR; r++) { const f = r * 12, wr = SLV.W[r], sr = SLV.s0 + r * SLV.ds;
    for (let j = 0; j <= NT; j++) { const jj = j % NT, th = jj / NT * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), w = wr * slvHood(sr, th), dx = c * F[f + 6] + s * F[f + 9], dy = c * F[f + 7] + s * F[f + 10], dz = c * F[f + 8] + s * F[f + 11];
      const rad = H2[r * NT + jj] + gap(r, jj, th), v = r * SLV_NC + j, o = v * 3; R[v] = rad;
      let x = F[f] + dx * rad, y = F[f + 1] + dy * rad, z = F[f + 2] + dz * rad;
      const wl = w * slvLens(x, y, z);
      if (wl < 1) { _slD.set(dx, dy, dz); own(r, jj, _slD, _slO); x = _slO.x + (x - _slO.x) * wl; y = _slO.y + (y - _slO.y) * wl; z = _slO.z + (z - _slO.z) * wl;
        // (a chord between the wall and the sleeve can pass in through her: never nearer her axis than her outline on its own bearing)
        let vx = x - F[f], vy = y - F[f + 1], vz = z - F[f + 2]; const al = vx * F[f + 3] + vy * F[f + 4] + vz * F[f + 5]; vx -= al * F[f + 3]; vy -= al * F[f + 4]; vz -= al * F[f + 5];
        const ri = hyp3(vx, vy, vz), tb = Math.atan2(vx * F[f + 9] + vy * F[f + 10] + vz * F[f + 11], vx * F[f + 6] + vy * F[f + 7] + vz * F[f + 8]), xb = (((tb / (2 * Math.PI)) % 1) + 1) % 1 * NT, j0 = Math.floor(xb) % NT;
        const need = Math.max(H2[r * NT + j0], H2[r * NT + (j0 + 1) % NT]) + SLV_GR + 0.002;
        if (ri < need && ri > 1e-5) { const k = need / ri - 1; x += vx * k; y += vy * k; z += vz * k; } }
      P[o] = x; P[o + 1] = y; P[o + 2] = z; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
      UV[v * 2] = SLV.UM[r]; UV[v * 2 + 1] = j / NT;
      const k = matCol(r, jj); CO[o] = k[0]; CO[o + 1] = k[1]; CO[o + 2] = k[2]; } }
  sbGridNormals(P, geo.attributes.normal.array, SLV_NR, SLV_NC, SLV_NC, 1, -1);
  geo.boundingSphere.center.set((bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2); geo.boundingSphere.radius = hyp3(bx1 - bx0, by1 - by0, bz1 - bz0) / 2 + 0.05;
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.uv.needsUpdate = geo.attributes.color.needsUpdate = true;
  slvMesh.visible = true; SLV.on = true;
}
/* the sleeve's radius at (arc length s, angle th) by its rows (for the gullet's skin): outline + gap, blended presence */
function slvSampleR(s, th) {
  const fr = clamp((s - SLV.s0) / SLV.ds, 0, SLV_NR - 1), r0 = Math.min(SLV_NR - 2, Math.floor(fr)), u = fr - r0, x = (((th / (2 * Math.PI)) % 1) + 1) % 1 * SLV_NT, j0 = Math.floor(x) % SLV_NT, j1 = (j0 + 1) % SLV_NT, v = x - Math.floor(x), R = SLV.R;
  return lerp(lerp(R[r0 * SLV_NC + j0], R[r0 * SLV_NC + j1], v), lerp(R[(r0 + 1) * SLV_NC + j0], R[(r0 + 1) * SLV_NC + j1], v), u);
}
/* ---- in the gullet ---- */
const SLV_GA = 0.55, SLV_GB = GUL_LEN - 0.42;                                // the stretch of the tube the sleeve may lie in (clear of both sphincters)
const SLV_UMK = new Float32Array(SLV_K), _slG = { m: 0 };
/* the tube's metre nearest a world point (gulF.C, its fine rows' centres), from a starting row */
function slvTubeM(x, y, z, i0) {
  const GC = gulF.C, NRw = gulWall.rowsF; let i = clamp(i0, 0, NRw - 1), d = (GC[i * 3] - x) ** 2 + (GC[i * 3 + 1] - y) ** 2 + (GC[i * 3 + 2] - z) ** 2;
  for (;;) { let moved = false; for (const q of [i - 1, i + 1]) { if (q < 0 || q >= NRw) continue; const e = (GC[q * 3] - x) ** 2 + (GC[q * 3 + 1] - y) ** 2 + (GC[q * 3 + 2] - z) ** 2; if (e < d) { d = e; i = q; moved = true; } } if (!moved) break; }
  const GT = gulF.T, h = GUL_LEN / (NRw - 1), al = (x - GC[i * 3]) * GT[i * 3] + (y - GC[i * 3 + 1]) * GT[i * 3 + 1] + (z - GC[i * 3 + 2]) * GT[i * 3 + 2];   // (and along the tube from that row)
  _slG.i = i; return clamp(i * h + clamp(al, -h, h), 0, GUL_LEN);
}
/* the gullet's own wall (its fine grid as simulated) at tube metre um, in world direction d from the tube's axis -> out */
function slvGulOwn(um, d, out) {
  const W = gulWall, WS = W.WS, cols = W.colsF, rows = W.rowsF, fr = clamp(um / GUL_LEN * (rows - 1), 0, rows - 1), i0 = Math.min(rows - 2, Math.floor(fr)), u = fr - i0, per = cols - 1, base = W.base, GC = gulF.C;
  // the column: the spoke's angle in that ring's own frame (column 0 and a quarter round)
  const c = i0 * 3, o0 = (i0 * cols) * 3, oq = (i0 * cols + per / 4) * 3, nx = base[o0] - GC[c], ny = base[o0 + 1] - GC[c + 1], nz = base[o0 + 2] - GC[c + 2], qx = base[oq] - GC[c], qy = base[oq + 1] - GC[c + 1], qz = base[oq + 2] - GC[c + 2];
  let a = Math.atan2(d.x * qx + d.y * qy + d.z * qz, d.x * nx + d.y * ny + d.z * nz) / (2 * Math.PI) * per; a = ((a % per) + per) % per;
  const j0 = Math.floor(a) % per, j1 = (j0 + 1) % per, v = a - Math.floor(a), p = (q, j) => (q * cols + j) * 3;
  for (let k = 0; k < 3; k++) out.setComponent(k, lerp(lerp(WS[p(i0, j0) + k], WS[p(i0, j1) + k], v), lerp(WS[p(i0 + 1, j0) + k], WS[p(i0 + 1, j1) + k], v), u));
  return out;
}
/* the gullet's contraction at tube metre um (0 tonic .. 1 a pulse sealed home): the beat-locked wave running down her on every pump, the
   pump's grip and push rings (ringAt), the valve's and the cardia's rings and the choke */
const _slX = { bq: 0, mc: 0, m: 0, A: 0, gs: 0, ch: 0, on: 0 };
function slvGulPrep(t) {
  const X = _slX; X.m = herM(t); X.mc = X.m - gulClampOff(t); X.bq = pumpX(t); X.gs = gulSq(t); X.ch = chokeSt(t);
  X.A = 0.6 + 0.4 * Math.max(sm(T_SQUEEZE - 0.4, T_SQUEEZE, t), sm(T_VALVE - 0.4, T_VALVE, t));
}
const slvEnv = (f, bu, ho, re) => { f -= Math.floor(f); return f < bu ? sst(f / bu) : f < bu + ho ? 1 : f < bu + ho + re ? 1 - sst((f - bu - ho) / re) : 0; };
function slvGulC(t, um) {
  const X = _slX, f = X.bq + (X.mc - um) / 0.8;                               // a crest reaches the clamp on each pump's mark and runs on down her
  let c = X.A * slvEnv(f + 0.25, 0.25, 0.2, 0.4);
  c = Math.max(c, ringAt(t, um), X.gs * Math.exp(-(((um - X.mc) / 0.3) ** 2)), X.ch * Math.exp(-(((um - X.m) / 0.9) ** 2)));
  return c > 1 ? 1 : c;
}
const slvBand = (um) => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * um / SLV_LAM), 2.5);   // the muscle rings: bands fixed to the tube, SLV_LAM apart
const _slCol = [1, 1, 1];
/* SLV_ON: the sleeve is R&D, not yet clip-clean (see docs): false leaves the gullet as it was */
const SLV_ON = false;
const slvGulOn = (t) => !SLV_ON ? 0 : sm(T_GULP + 0.5, T_GULP + 1.1, t) * (1 - sm(T_FALL - 0.4, T_FALL - 0.1, t));
function slvGul(t) {
  const on = slvGulOn(t);
  if (!(on > 0) || !gutS.body) { slvHide(); return; }
  slvSkin(); slvAxis(true); slvProject();
  // the tube's metre along the spine (the window it may lie in)
  const X = SLV_AX; let i0 = Math.round(herS(t) * (gulWall.rowsF - 1)); for (let k = 0; k < SLV_K; k++) { SLV_UMK[k] = slvTubeM(X.p[k * 3], X.p[k * 3 + 1], X.p[k * 3 + 2], i0); i0 = _slG.i; }
  const umAt = (s) => { let k = 0; while (k < SLV_K - 2 && X.s[k + 1] < s) k++; const f = clamp((s - X.s[k]) / Math.max(1e-6, X.s[k + 1] - X.s[k]), 0, 1); return lerp(SLV_UMK[k], SLV_UMK[k + 1], f); };
  const tubeW = (s) => { const um = umAt(s); return on * sm(SLV_GA, SLV_GA + 0.3, um) * (1 - sm(SLV_GB - 0.3, SLV_GB, um)); };
  if (!slvRows(tubeW)) { slvHide(); return; }
  slvGulPrep(t);
  for (let r = 0; r < SLV_NR; r++) { const um = umAt(SLV.s0 + r * SLV.ds); SLV.UM[r] = um / GUL_LEN * GUL_XL; SLV.C[r] = on * slvGulC(t, um); SLV.BD[r] = slvBand(um); }
  // her face: a window in front of it
  const hi = SLV_BI.head * 3, mi = SLV_BI.muzzle * 3, A = BP.a, B = BP.b;
  const hx = (A[hi] + B[hi]) / 2, hy = (A[hi + 1] + B[hi + 1]) / 2, hz = (A[hi + 2] + B[hi + 2]) / 2; let fx = (A[mi] + B[mi]) / 2 - hx, fy = (A[mi + 1] + B[mi + 1]) / 2 - hy, fz = (A[mi + 2] + B[mi + 2]) / 2 - hz;
  { const l = hyp3(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; }
  let sh = 0; { let bd = 1e9; for (let r = 0; r < SLV_NR; r++) { const f = r * 12, d = (SLV.F[f] - hx) ** 2 + (SLV.F[f + 1] - hy) ** 2 + (SLV.F[f + 2] - hz) ** 2; if (d < bd) { bd = d; sh = r; } } }
  const gap = (r, j, th) => { const c = SLV.C[r], bd = SLV.BD[r], f = r * 12, ct = Math.cos(th), st = Math.sin(th);
    let g = lerp(SLV_GT, lerp(SLV_GM + SLV_SAG * (1 - bd), SLV_GR, bd), c);
    const dr = (r - sh) * SLV.ds; if (dr * dr < 0.09) { const q = (ct * SLV.F[f + 6] + st * SLV.F[f + 9]) * fx + (ct * SLV.F[f + 7] + st * SLV.F[f + 10]) * fy + (ct * SLV.F[f + 8] + st * SLV.F[f + 11]) * fz; if (q > 0) g += SLV_FACE * q * q * Math.exp(-dr * dr / 0.012); }
    return g; };
  const own = (r, j, d, out) => slvGulOwn(SLV.UM[r] / GUL_XL * GUL_LEN, d, out);
  const col = (r, j) => { const c = SLV.C[r], bd = SLV.BD[r], sh0 = (0.78 + 0.22 * (1 - c)) * (1 - 0.42 * c * bd) + 0.16 * c * (1 - bd); _slCol[0] = sh0; _slCol[1] = sh0 * (0.93 + 0.05 * (1 - bd)); _slCol[2] = sh0 * 0.97; return _slCol; };
  slvMesh.material = gutMat; SLV.where = "gul";
  slvLay(gap, own, col);
  slvGulSkin();
}
/* the gullet's own wall where the sleeve lies in it: its outer skin, the sleeve's radius + SLV_THK on the same bearing round her axis, blended by the presence */
const _slQ = new Float32Array(12), _slP = new V();
function slvGulSkin() {
  const W = gulWall, WS = W.WS, rows = W.rowsF, cols = W.colsF, base = W.base, GC = gulF.C, per = cols - 1, X = SLV_AX;
  const um0 = Math.min(SLV.UM[0], SLV.UM[SLV_NR - 1]) / GUL_XL * GUL_LEN, um1 = Math.max(SLV.UM[0], SLV.UM[SLV_NR - 1]) / GUL_XL * GUL_LEN;
  const ia = Math.max(0, Math.floor(um0 / GUL_LEN * (rows - 1)) - 1), ib = Math.min(rows - 1, Math.ceil(um1 / GUL_LEN * (rows - 1)) + 1);
  for (let i = ia; i <= ib; i++) {
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], um = i / (rows - 1) * GUL_LEN * GUL_XL / GUL_LEN;
    // the sleeve row at this tube station (its rows' UM are monotone along her or nearly)
    let best = -1, bd = 1e9; for (let r = 0; r < SLV_NR; r++) { const d = Math.abs(SLV.UM[r] - um); if (d < bd) { bd = d; best = r; } }
    if (best < 0 || bd > 2 * Math.abs(SLV.UM[1] - SLV.UM[0]) + 0.01) continue;
    const r1 = best > 0 && (SLV.UM[best - 1] - um) * (SLV.UM[best] - um) <= 0 ? best - 1 : best < SLV_NR - 1 ? best + 1 : best - 1, du = SLV.UM[r1] - SLV.UM[best], f = Math.abs(du) > 1e-6 ? clamp((um - SLV.UM[best]) / du, 0, 1) : 0;
    const s = SLV.s0 + lerp(best, r1, f) * SLV.ds, w = lerp(SLV.W[best], SLV.W[r1], f); if (!(w > 0)) continue;
    slvAxisAt(s, _slQ);
    for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3, dx = base[o] - cx, dy = base[o + 1] - cy, dz = base[o + 2] - cz;
      const th = Math.atan2(dx * _slQ[9] + dy * _slQ[10] + dz * _slQ[11], dx * _slQ[6] + dy * _slQ[7] + dz * _slQ[8]), ct = Math.cos(th), st = Math.sin(th), rad = slvSampleR(s, th) + SLV_THK;
      const ox = _slQ[0] + (ct * _slQ[6] + st * _slQ[9]) * rad, oy = _slQ[1] + (ct * _slQ[7] + st * _slQ[10]) * rad, oz = _slQ[2] + (ct * _slQ[8] + st * _slQ[11]) * rad;
      const ww = w * slvHood(s, th) * slvLens(ox, oy, oz); WS[o] += (ox - WS[o]) * ww; WS[o + 1] += (oy - WS[o + 1]) * ww; WS[o + 2] += (oz - WS[o + 2]) * ww;
      if (ww > 0 && ww < 0.999 && bodySD(WS[o], WS[o + 1], WS[o + 2]) < GUL_MG) { _slP.set(WS[o], WS[o + 1], WS[o + 2]); bodyPushOut(_slP, GUL_MG); WS[o] = _slP.x; WS[o + 1] = _slP.y; WS[o + 2] = _slP.z; } }   // (part way between: never through her)
    const o0 = i * cols * 3, oe = (i * cols + per) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2];
  }
}

