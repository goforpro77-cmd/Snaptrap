/* ---------- the contact sleeve: the gullet's flesh vacuum-sealed round her in contracting muscle rings ----------
   The gullet's wall is a grid of spokes out from the tube's centre line: it cannot reach the side of her that faces it, and folded onto her
   it broke into shards. So round her there is a separate, finer wall, parametrised in HER body's own coordinates: a tube along a smooth axis
   through her (head, neck, chest, hips, knees, ankles: both legs in one bundle; legs folded back carry the axis on straight past the knees,
   eased), u along her body, theta round it (theta 0 at her right side, from her chest), SLV_NR x SLV_NT. Its shape every frame:
     1. her drawn mesh, sampled (slvInit: per SLV_CELL cell of each mesh's rest shape and octant round its bone, the outermost; ~9k, skinned
        on the CPU each frame as the GPU does) and projected onto the axis (each sample starts from its last segment). Each sample is
        written into the four grid vertices round it (the largest radius wins), so the sleeve between its vertices never dips in past one:
        never inside her, ears, tail, hair, pouch and boots included;
     2. each ring of cells: empty spokes bridged, a closing over +-1 spoke, [1 2 1] blurs that never come in past it, what a blur took off
        a peak given back as a smooth swell (slvProfile); then the same along u (slvOutline, +-1 row). Never a spike, never in past a sample.
        Over time, in her body's coordinates (arc length from her head x theta): the outline goes out at once (a limb shoving it) and
        comes back in over SLV_TAU (flesh closing back, not snapping); history reset on a seek or a jump;
     3. the gap: rings of muscle fixed to the tube every SLV_LAM; on each pump (the shared PUMP clock, 10_pose) a crest runs down her and every
        SLV_LW, so several rings grip her at once at different points (shoulders, chest, hips, thighs) and the squeeze travels down her.
        A gripping ring seals onto her (SLV_GR), slightly twisted; the membrane next to it is pulled taut onto her (SLV_GM); the flesh
        beyond swells out with the displaced volume (SLV_BUL); between pumps the tonic grip (SLV_GT). The stage clamps (ringAt's grip and
        push, gulSq, the choke) grip on the same rings;
     4. her head: the hood (slvHood) opens it over her head and down to her chin in front of her face; the lens (slvLens) keeps it off
        itself and off its line to her face. Past her feet it flares back onto the gullet's own simulated wall (SLV_FL), and only inside
        the stretch SLV_GA .. SLV_GB (clear of both sphincters): anywhere its presence is < 1 it is blended onto that wall's point at the
        same place and bearing, and never nearer her axis than her outline there. The gullet's own wall near her becomes the sleeve's
        outer skin (slvGulSkin: sleeve + a thickness that is thin on a gripping ring and thick on the swollen flesh between), and is never
        inside the sleeve, so from outside you see her form ringed by muscle and the two never cross.
   The axis is curvature-limited (its rings never cross each other round a tight fold: no creases at the choke). Shading: gripping rings
   dark, the taut membrane paler (vertex colours), on the gullet's own material.
     slvGul(t)          gulPass's write pass, before the gullet is shown: lays the sleeve round her and the gullet's skin onto it
     slvHide()          nothing of her to wrap
     slvCover(x, y, z)  0..1: how far a point inside the gullet lies within the sleeve's span round her (strands, glands keep out of it)
     slvGrip(t, part)   0..1: how hard the gullet's rings grip her at a body part right now (her pose's reactions, the camera's tremor) ---------- */
const SLV_NT = MAW_LO ? 36 : 48, SLV_NC = SLV_NT + 1, SLV_NR = MAW_LO ? 60 : 84, SLV_N = SLV_NR * SLV_NC;
const SLV_GT = 0.018, SLV_GM = 0.010, SLV_GR = MAW_LO ? 0.007 : 0.006, SLV_BUL = 0.035, SLV_TKM = 0.03, SLV_TKR = 0.012;   // gaps off her drawn surface: tonic; at a grip on the taut membrane / on the ring; the outer skin: its swell beside a grip, its thickness on the membrane / on a ring
const SLV_HZ = 30, SLV_HULL = 0.85, SLV_SMI = 6, SLV_FL = 0.26, SLV_LAM = (MAW_LO ? 3 : 4) * GUL_LEN / GUL_SEGF, SLV_RH = 0.5 * SLV_LAM, SLV_RT = 0.5, SLV_LW = 0.45, SLV_FACE = 0.055, SLV_CELL = MAW_LO ? 0.04 : 0.035, SLV_TAU = 0.14, SLV_RLIM = 0.42, SLV_SLOPE = 1.0, SLV_FEET = 0.02, SLV_KNEE_C = 0.5;
const SLV_CS = new Float32Array(SLV_NT), SLV_SN = new Float32Array(SLV_NT);
for (let j = 0; j < SLV_NT; j++) { SLV_CS[j] = Math.cos(j / SLV_NT * 2 * Math.PI); SLV_SN[j] = Math.sin(j / SLV_NT * 2 * Math.PI); }
const slvMesh = (() => {
  const g = new THREE.BufferGeometry(), I = [];
  for (let i = 0; i < SLV_NR - 1; i++) for (let j = 0; j < SLV_NT; j++) { const a = i * SLV_NC + j, b = a + 1, c = a + SLV_NC, d = c + 1; I.push(a, c, b, b, c, d); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(SLV_N * 2), 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(SLV_N * 3).fill(1), 3)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new V(), 2);
  const m = new THREE.Mesh(g, gutMat); m.visible = false; m.receiveShadow = true; scene.add(m); return m;
})();
/* its outer side: the same grid laid out by the flesh's thickness (SLV.TK x presence: thin on a gripping ring, thick on the swollen flesh
   between, nothing where it goes over to the wall), sharing the sleeve's index, uv and colours. From outside the tube this is what lies
   over her: her form ringed by muscle at the sleeve's own resolution (the tube's 24 spokes could not follow her folded legs) */
const slvShell = (() => {
  const s = slvMesh.geometry, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(SLV_N * 3), 3));
  g.setAttribute("uv", s.attributes.uv); g.setAttribute("color", s.attributes.color); g.setIndex(s.index); g.boundingSphere = new THREE.Sphere(new V(), 2);
  const m = new THREE.Mesh(g, gutMat); m.visible = false; m.receiveShadow = true; scene.add(m); return m;
})();
/* -- her drawn surface as samples: per mesh, one vertex per SLV_CELL cell of its rest shape (the one farthest from its bone), skinned each frame -- */
const SLV_SM = { list: null, n: 0, P: null, S: null, TH: null, RR: null, K: null, SG: null, reset: true };
function slvInit() {
  const L = [], c = SLV_CELL, kneeB = new Set([R.legL && R.legL.kn, R.legR && R.legR.kn, R.legL && R.legL.ft, R.legR && R.legR.ft].filter(Boolean)); let n = 0; char.updateMatrixWorld(true);
  char.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.position) return;
    const pos = m.geometry.attributes.position, nv = pos.count, sk = m.isSkinnedMesh, best = new Map();
    let ref = null;
    if (sk) { const B = m.skeleton.boneInverses.map((bi) => new V().applyMatrix4(new THREE.Matrix4().copy(bi).invert()).applyMatrix4(m.bindMatrixInverse)); ref = B; }
    else { m.geometry.computeBoundingBox(); ref = m.geometry.boundingBox.getCenter(new V()); }
    const si = sk ? m.geometry.attributes.skinIndex.array : null, sw = sk ? m.geometry.attributes.skinWeight.array : null, q = new V();
    for (let i = 0; i < nv; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); q.set(x, y, z);
      let r, o, bi = 0; if (sk) { let bw = -1; for (let k = 0; k < 4; k++) if (sw[i * 4 + k] > bw) { bw = sw[i * 4 + k]; bi = si[i * 4 + k]; } o = ref[bi]; } else o = ref; r = o.distanceToSquared(q);
      // (per cell, bone and octant round that bone, one sample: a thin part - tail, ears, fingers - inside one cell is still sampled on every
      // side, and a part on its own bone - the pouch, a boot - is never outbid by a vertex of another bone that lies farther from ITS bone)
      const cc = sk && kneeB.has(m.skeleton.bones[bi]) ? c * SLV_KNEE_C : c;   // (her shins and feet: finer cells - the kneecap, near the bone's own origin, was outbid in its cell and the gripping ring ran through it)
      const key = Math.floor(x / cc) + "," + Math.floor(y / cc) + "," + Math.floor(z / cc) + "," + ((x > o.x ? 1 : 0) + (y > o.y ? 2 : 0) + (z > o.z ? 4 : 0)) + "," + bi;
      const e = best.get(key); if (!e || r > e[1]) best.set(key, [i, r]);
    }
    const idx = Int32Array.from([...best.values()].map((e) => e[0])), k = idx.length, v = new Float32Array(k * 3), bI = new Uint16Array(k * 4), bW = new Float32Array(k * 4);
    for (let e = 0; e < k; e++) { const i = idx[e]; v[e * 3] = pos.getX(i); v[e * 3 + 1] = pos.getY(i); v[e * 3 + 2] = pos.getZ(i); if (sk) for (let f = 0; f < 4; f++) { bI[e * 4 + f] = si[i * 4 + f]; bW[e * 4 + f] = sw[i * 4 + f]; } }
    const used = sk ? [...new Set(Array.from(bI).filter((_, f) => bW[f] > 0))] : [];
    const pad = new Float32Array(k); if (sk) for (let e = 0; e < k; e++) { let bb = 0, bw = -1; for (let f = 0; f < 4; f++) if (bW[e * 4 + f] > bw) { bw = bW[e * 4 + f]; bb = bI[e * 4 + f]; } pad[e] = slvBonePad(m.skeleton.bones[bb]); }
    L.push({ m, sk, k, v, bI, bW, used, pad, M: sk ? m.skeleton.bones.map(() => new THREE.Matrix4()) : null, o: n }); n += k;
  });
  SLV_SM.list = L; SLV_SM.n = n; SLV_SM.PAD = new Float32Array(n); for (const E of L) SLV_SM.PAD.set(E.pad, E.o); SLV_SM.P = new Float32Array(n * 3); SLV_SM.S = new Float32Array(n); SLV_SM.TH = new Float32Array(n); SLV_SM.RR = new Float32Array(n); SLV_SM.K = new Int16Array(n); SLV_SM.SG = new Int16Array(n);
}
/* how far a sample stands for more than itself: thin or fast parts between samples (her tail, the pouch on its own bone, her feet) and the
   coarser cells of the PS1 model */
function slvBonePad(b) {
  const base = MAW_LO ? 0.008 : 0.006; if (!b) return base;   // (round 6: + 4 mm - the chords between the sleeve's vertices cut 1-6 mm into her ears, spine, elbows)
  if (R.tail && R.tail.includes(b)) return base + 0.016;
  if (b === R.pouch) return base + 0.008;
  if (R.ears && R.ears.includes(b)) return base + 0.004;   // (thin: 1 mm through at 28.55 s)
  for (const L of [R.legL, R.legR]) { if (L && (b === L.ft || b === L.ankle)) return base + 0.008; if (L && b === L.kn) return base + 0.004; }   // (the kneecap: 2 mm through at 22-23 s)
  return base;
}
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
/* -- her axis: a smooth spine through her (SLV_K points by arc length), curvature-limited, with a parallel-transported frame
      (N: her right side at her chest, carried up and down it without twist) -- */
const SLV_K = 40, SLV_AX = { p: new Float32Array(SLV_K * 3), t: new Float32Array(SLV_K * 3), n: new Float32Array(SLV_K * 3), b: new Float32Array(SLV_K * 3), s: new Float32Array(SLV_K), len: 0, ok: false };
const _slvPts = Array.from({ length: 10 }, () => new V()), _slvV = [new V(), new V(), new V(), new V()], SLV_CRN = 8, _slvPL = new Float32Array((9 * SLV_CRN + 1) * 3), _slvPS = new Float32Array(9 * SLV_CRN + 1);
let SLV_BI = null;
/* centripetal Catmull-Rom (Barry-Goldman) through pts[1 .. n-2] (pts[0], pts[n-1] the end tangents' guides) into a polyline */
function slvCR(pts, out) {
  let q = 0; const n = pts.length;
  for (let i = 0; i + 3 < n; i++) { const P0 = pts[i], P1 = pts[i + 1], P2 = pts[i + 2], P3 = pts[i + 3];
    const t1 = Math.sqrt(Math.max(1e-6, P0.distanceTo(P1))), t2 = t1 + Math.sqrt(Math.max(1e-6, P1.distanceTo(P2))), t3 = t2 + Math.sqrt(Math.max(1e-6, P2.distanceTo(P3)));
    for (let k = (i === 0 ? 0 : 1); k <= SLV_CRN; k++) { const u = t1 + (t2 - t1) * k / SLV_CRN;
      for (let c = 0; c < 3; c++) { const p0 = P0.getComponent(c), p1 = P1.getComponent(c), p2 = P2.getComponent(c), p3 = P3.getComponent(c);
        const A1 = ((t1 - u) * p0 + u * p1) / t1, A2 = ((t2 - u) * p1 + (u - t1) * p2) / (t2 - t1), A3 = ((t3 - u) * p2 + (u - t2) * p3) / (t3 - t2);
        const B1 = ((t2 - u) * A1 + u * A2) / t2, B2 = ((t3 - u) * A2 + (u - t1) * A3) / (t3 - t1); out[q * 3 + c] = ((t2 - u) * B1 + (u - t1) * B2) / (t2 - t1); }
      q++; } }
  return q;
}
function slvAxis(legsOn, ext) {
  if (!SLV_BI) { SLV_BI = {}; for (const nm of ["head", "muzzle", "neck", "chestL", "chestR", "hipsL", "hipsR", "thighL", "thighR", "shinL", "shinR"]) SLV_BI[nm] = BP.part.indexOf(nm); }
  const A = BP.a, B = BP.b, mid = (nm, out) => { const i = SLV_BI[nm] * 3; return out.set((A[i] + B[i]) / 2, (A[i + 1] + B[i + 1]) / 2, (A[i + 2] + B[i + 2]) / 2); }, end = (nm, out) => { const i = SLV_BI[nm] * 3; return out.set(B[i], B[i + 1], B[i + 2]); };
  const [g0, e0, h, nk, ch, hp, kn, an, e1, g1] = _slvPts, v = _slvV[0];
  mid("head", h); mid("neck", nk); mid("chestL", ch).add(mid("chestR", v)).multiplyScalar(0.5); mid("hipsL", hp).add(mid("hipsR", v)).multiplyScalar(0.5);
  end("thighL", kn).add(end("thighR", v)).multiplyScalar(0.5); end("shinL", an).add(end("shinR", v)).multiplyScalar(0.5);
  // below her hips the axis runs straight, between her trunk's line and her thighs' (both legs one bundle; folded or kicking legs are lobes of
  // the outline round it, never a bend of the axis: the sleeve's rings stay parallel there and cannot cross each other)
  const lt = hyp3(kn.x - hp.x, kn.y - hp.y, kn.z - hp.z), ls = hyp3(an.x - kn.x, an.y - kn.y, an.z - kn.z), d1 = _slvV[1].subVectors(hp, ch).normalize(), d2 = _slvV[2].subVectors(kn, hp).normalize();
  if (legsOn) d1.addScaledVector(d2, 0.6).normalize();
  kn.copy(hp).addScaledVector(d1, Math.max(0.15, lt)); an.copy(hp).addScaledVector(d1, Math.max(0.15, lt) + Math.max(0.1, ls));
  e0.subVectors(h, nk).normalize().multiplyScalar(0.7).add(h); e1.subVectors(an, kn).normalize().multiplyScalar(0.7).add(an);
  g0.subVectors(e0, h).multiplyScalar(0.5).add(e0); g1.subVectors(e1, an).multiplyScalar(0.5).add(e1);
  if (ext) ext(h, an, e0, g0, e1, g1);                                     // (past her ends: where the wall she lies in goes, so the flares meet it square)
  const np = slvCR(_slvPts, _slvPL), PL = _slvPL, PS = _slvPS; PS[0] = 0;
  for (let q = 1; q < np; q++) PS[q] = PS[q - 1] + hyp3(PL[q * 3] - PL[q * 3 - 3], PL[q * 3 + 1] - PL[q * 3 - 2], PL[q * 3 + 2] - PL[q * 3 - 1]);
  const X = SLV_AX, L = PS[np - 1]; X.len = L;
  for (let k = 0, q = 0; k < SLV_K; k++) { const s = L * k / (SLV_K - 1); while (q < np - 2 && PS[q + 1] < s) q++; const f = clamp((s - PS[q]) / Math.max(1e-9, PS[q + 1] - PS[q]), 0, 1);
    for (let c = 0; c < 3; c++) X.p[k * 3 + c] = lerp(PL[q * 3 + c], PL[q * 3 + 3 + c], f); }
  for (let it = 0; it < 4; it++) for (let k = 1; k < SLV_K - 1; k++) for (let c = 0; c < 3; c++) X.p[k * 3 + c] = 0.5 * X.p[k * 3 + c] + 0.25 * (X.p[(k - 1) * 3 + c] + X.p[(k + 1) * 3 + c]);   // (smooth: no kink at her hips)
  // curvature-limited: where it bends tighter than SLV_RLIM (her rings would cross each other on the inside of the bend: a crease), relaxed more
  const hs = L / (SLV_K - 1), kmax = hs / SLV_RLIM;
  for (let it = 0; it < 80; it++) { let bad = false;
    for (let k = 1; k < SLV_K - 1; k++) { const o = k * 3, ax = X.p[o] - X.p[o - 3], ay = X.p[o + 1] - X.p[o - 2], az = X.p[o + 2] - X.p[o - 1], bx = X.p[o + 3] - X.p[o], by = X.p[o + 4] - X.p[o + 1], bz = X.p[o + 5] - X.p[o + 2];
      const cs = (ax * bx + ay * by + az * bz) / ((hyp3(ax, ay, az) * hyp3(bx, by, bz)) || 1e-9), an2 = Math.acos(clamp(cs, -1, 1));
      if (an2 > kmax) { bad = true; const f = Math.min(0.6, 0.5 * (an2 / kmax - 1) + 0.25); for (let c = 0; c < 3; c++) X.p[o + c] = (1 - f) * X.p[o + c] + 0.5 * f * (X.p[o - 3 + c] + X.p[o + 3 + c]); } }
    if (!bad) break; }
  X.s[0] = 0; for (let k = 1; k < SLV_K; k++) X.s[k] = X.s[k - 1] + hyp3(X.p[k * 3] - X.p[k * 3 - 3], X.p[k * 3 + 1] - X.p[k * 3 - 2], X.p[k * 3 + 2] - X.p[k * 3 - 1]);
  for (let k = 0; k < SLV_K; k++) { const a = Math.max(0, k - 1), b = Math.min(SLV_K - 1, k + 1); let tx = X.p[b * 3] - X.p[a * 3], ty = X.p[b * 3 + 1] - X.p[a * 3 + 1], tz = X.p[b * 3 + 2] - X.p[a * 3 + 2]; const l = hyp3(tx, ty, tz) || 1; X.t[k * 3] = tx / l; X.t[k * 3 + 1] = ty / l; X.t[k * 3 + 2] = tz / l; }
  // the frame: N starts as her right side at her chest (it turns with her body, not her head), carried up and down the axis without twist
  let kc = 0, bd = 1e9; for (let k = 0; k < SLV_K; k++) { const d = (X.p[k * 3] - ch.x) ** 2 + (X.p[k * 3 + 1] - ch.y) ** 2 + (X.p[k * 3 + 2] - ch.z) ** 2; if (d < bd) { bd = d; kc = k; } }
  const cl = SLV_BI.chestL * 3, cr = SLV_BI.chestR * 3; let n0x = (A[cr] + B[cr] - A[cl] - B[cl]) / 2, n0y = (A[cr + 1] + B[cr + 1] - A[cl + 1] - B[cl + 1]) / 2, n0z = (A[cr + 2] + B[cr + 2] - A[cl + 2] - B[cl + 2]) / 2;
  const put = (k, nx, ny, nz) => { const o = k * 3, tx = X.t[o], ty = X.t[o + 1], tz = X.t[o + 2], d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let l = hyp3(nx, ny, nz);
    if (l < 1e-4) { nx = Math.abs(tx) < 0.9 ? 1 : 0; ny = Math.abs(tx) < 0.9 ? 0 : 1; nz = 0; const d2 = nx * tx + ny * ty; nx -= d2 * tx; ny -= d2 * ty; nz -= d2 * tz; l = hyp3(nx, ny, nz); }
    nx /= l; ny /= l; nz /= l; X.n[o] = nx; X.n[o + 1] = ny; X.n[o + 2] = nz; X.b[o] = ty * nz - tz * ny; X.b[o + 1] = tz * nx - tx * nz; X.b[o + 2] = tx * ny - ty * nx; };
  put(kc, n0x, n0y, n0z);
  for (let k = kc + 1; k < SLV_K; k++) put(k, X.n[k * 3 - 3], X.n[k * 3 - 2], X.n[k * 3 - 1]);
  for (let k = kc - 1; k >= 0; k--) put(k, X.n[k * 3 + 3], X.n[k * 3 + 4], X.n[k * 3 + 5]);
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
/* project the samples onto the spine: arc length S, angle TH (from N toward B), radius RR. Each sample starts from its own last segment
   (they barely move between frames), walks downhill, and a coarse check every 6 segments catches a nearer stretch of the spine */
function slvSeg(k, x, y, z) { const X = SLV_AX, o = k * 3, ax = X.p[o], ay = X.p[o + 1], az = X.p[o + 2], bx = X.p[o + 3] - ax, by = X.p[o + 4] - ay, bz = X.p[o + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
  let f = ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2; f = f < 0 ? 0 : f > 1 ? 1 : f; const dx = x - ax - bx * f, dy = y - ay - by * f, dz = z - az - bz * f; return dx * dx + dy * dy + dz * dz; }
function slvProject() {
  const X = SLV_AX, P = SLV_SM.P, K = SLV_SM.K, SG = SLV_SM.SG, n = SLV_SM.n, S = SLV_SM.S, TH = SLV_SM.TH, RR = SLV_SM.RR, KM = SLV_K - 2; let smin = 1e9, smax = -1e9;
  for (let i = 0; i < n; i++) {
    if (K[i] < 0) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let k = SLV_SM.reset ? 0 : SG[i]; if (k < 0 || k > KM) k = 0;
    let d = slvSeg(k, x, y, z);
    if (SLV_SM.reset || d > 0.04) for (let q = 2; q <= KM; q += 6) if (Math.abs(q - k) > 2) { const e = slvSeg(q, x, y, z); if (e < d) { d = e; k = q; } }
    for (;;) { if (k > 0) { const e = slvSeg(k - 1, x, y, z); if (e < d) { d = e; k--; continue; } } if (k < KM) { const e = slvSeg(k + 1, x, y, z); if (e < d) { d = e; k++; continue; } } break; }
    SG[i] = k;
    const o = k * 3, ax = X.p[o], ay = X.p[o + 1], az = X.p[o + 2], bx = X.p[o + 3] - ax, by = X.p[o + 4] - ay, bz = X.p[o + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
    const f = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2, 0, 1), dx = x - ax - bx * f, dy = y - ay - by * f, dz = z - az - bz * f;
    const Nx = lerp(X.n[o], X.n[o + 3], f), Ny = lerp(X.n[o + 1], X.n[o + 4], f), Nz = lerp(X.n[o + 2], X.n[o + 5], f), Bx = lerp(X.b[o], X.b[o + 3], f), By = lerp(X.b[o + 1], X.b[o + 4], f), Bz = lerp(X.b[o + 2], X.b[o + 5], f);
    const u = dx * Nx + dy * Ny + dz * Nz, w = dx * Bx + dy * By + dz * Bz, s = X.s[k] + f * (X.s[k + 1] - X.s[k]);
    S[i] = s; TH[i] = Math.atan2(w, u); RR[i] = Math.sqrt(dx * dx + dy * dy + dz * dz) + SLV_SM.PAD[i]; if (s < smin) smin = s; if (s > smax) smax = s;
  }
  SLV_SM.smin = smin; SLV_SM.smax = smax; SLV_SM.reset = false;
}
/* one ring's smooth upper envelope: EX (n spokes, 0 = nothing of her there) -> out: bridged, closed, rounded, never in past a sample */
const _slT = new Float32Array(64), _slE = new Float32Array(64), SLV_JM = new Int16Array(SLV_NT * 7);   // SLV_JM[j * 7 + d + 3]: spoke j + d round the ring
for (let j = 0; j < SLV_NT; j++) for (let d = -3; d <= 3; d++) SLV_JM[j * 7 + d + 3] = (j + d + SLV_NT) % SLV_NT;
const SLV_SW = Float32Array.from([-3, -2, -1, 0, 1, 2, 3].map((d) => Math.cos(d * Math.PI / 8) ** 2));
function slvProfile(EX, o, out, n, outR) {
  const T = _slT, E = _slE, JM = SLV_JM; let first = -1; for (let j = 0; j < n; j++) if (EX[o + j] > 0) { first = j; break; }
  if (first < 0) return false;
  // spokes with no sample: straight across from the nearest spokes that have one (the drawstring bridges a gap)
  for (let k = 0; k < n; k++) { const j = (first + k) % n; if (EX[o + j] > 0) { T[j] = EX[o + j]; continue; } let a = 1; while (!(EX[o + (j - a + n) % n] > 0)) a++; let b = 1; while (!(EX[o + (j + b) % n] > 0)) b++; T[j] = lerp(EX[o + (j - a + n) % n], EX[o + (j + b) % n], a / (a + b)); }
  // a closing (max, then min, over +-1 spoke): dents narrower than that are bridged, the rest of her outline is followed
  for (let j = 0; j < n; j++) { const q = j * 7 + 3; let m = T[j]; const b = T[JM[q - 1]], c = T[JM[q + 1]]; if (b > m) m = b; if (c > m) m = c; E[j] = m; }
  for (let j = 0; j < n; j++) { const q = j * 7 + 3; let m = E[j]; const b = E[JM[q - 1]], c = E[JM[q + 1]]; if (b < m) m = b; if (c < m) m = c; const x = EX[o + j]; T[j] = m > x ? m : x; out[o + j] = T[j]; }
  // rounded: [1 2 1] blurs that never come in past it
  for (let it = 0; it < 3; it++) { if (it === 2) for (let j = 0; j < n; j++) outR[o + j] = out[o + j];   // (the tight outline a gripping ring follows: rounded less)
    for (let j = 0; j < n; j++) { const q = j * 7 + 3; E[j] = 0.25 * out[o + JM[q - 1]] + 0.5 * out[o + j] + 0.25 * out[o + JM[q + 1]]; } for (let j = 0; j < n; j++) out[o + j] = E[j] > T[j] ? E[j] : T[j]; }
  for (let j = 0; j < n; j++) { const q = j * 7 + 3; E[j] = 0.25 * out[o + JM[q - 1]] + 0.5 * out[o + j] + 0.25 * out[o + JM[q + 1]]; }
  for (let j = 0; j < n; j++) { const e = T[j] - E[j]; T[j] = e > 0 ? e : 0; }   // what the last blur took off a peak: given back as a smooth swell, not a corner
  for (let j = 0; j < n; j++) { let m = 0; const q = j * 7 + 3; for (let d = -3; d <= 3; d++) { const e = T[JM[q + d]]; if (e > 0) { const v = e * SLV_SW[d + 3]; if (v > m) m = v; } } out[o + j] = E[j] + m; }
  return true;
}
/* -- the sleeve's state this frame -- */
const SLV = { on: false, rows: SLV_NR, s0: 0, s1: 0, ds: 0, sh: 0, R: new Float32Array(SLV_N), BD: new Float32Array(SLV_N), RA: new Float32Array(SLV_N), TK: new Float32Array(SLV_N), RG: new Float32Array(SLV_N), TT: new Float32Array(SLV_N), PW: new Float32Array(SLV_N), W: new Float32Array(SLV_NR), C: new Float32Array(SLV_NR),
  fit: { k: -1, t: -1, sh: 0 }, UM: new Float32Array(SLV_NR), RW: new Float32Array(SLV_NR * 5), A0: new Float32Array(SLV_NR), A1: new Float32Array(SLV_NR), K0: new Int32Array(SLV_NR), BW: new Float32Array(SLV_NR),
  F: new Float32Array(SLV_NR * 12), EX: new Float32Array(SLV_NR * SLV_NT), H: new Float32Array(SLV_NR * SLV_NT), H2: new Float32Array(SLV_NR * SLV_NT), HR: new Float32Array(SLV_NR * SLV_NT), has: new Uint8Array(SLV_NR), where: "",
  HP: new Float32Array(SLV_NR * SLV_NT), HPR: new Float32Array(SLV_NR * SLV_NT), hp: { t: null, s0: 0, ds: 1, sh: 0 } };
const _slF = new Float32Array(12);
/* one ring's taut membrane: the convex hull of its outline (star-shaped round the axis: a three-coins scan from its farthest spoke), as a
   radius per spoke into out (o .. o + n) */
const _slHI = new Int16Array(SLV_NT + 2), _slHX = new Float32Array(SLV_NT), _slHY = new Float32Array(SLV_NT);
function slvHull(A, o, out, n) {
  let j0 = 0; for (let j = 1; j < n; j++) if (A[o + j] > A[o + j0]) j0 = j;
  for (let j = 0; j < n; j++) { _slHX[j] = A[o + j] * SLV_CS[j]; _slHY[j] = A[o + j] * SLV_SN[j]; }
  const I = _slHI; let m = 0;
  for (let k = 0; k <= n; k++) { const j = (j0 + k) % n;
    while (m >= 2) { const a = I[m - 2], b = I[m - 1], cr = (_slHX[b] - _slHX[a]) * (_slHY[j] - _slHY[b]) - (_slHY[b] - _slHY[a]) * (_slHX[j] - _slHX[b]); if (cr > 0) break; m--; }
    I[m++] = j; }
  // between two hull spokes a .. b, each spoke's radius on the chord
  for (let q = 0; q + 1 < m; q++) { const a = I[q], b = I[q + 1], ex = _slHX[b] - _slHX[a], ey = _slHY[b] - _slHY[a], ca = ex * _slHY[a] - ey * _slHX[a];
    out[o + a] = A[o + a]; for (let j = (a + 1) % n; j !== b; j = (j + 1) % n) { const cd = ex * SLV_SN[j] - ey * SLV_CS[j]; const r = Math.abs(cd) > 1e-9 ? ca / cd : A[o + j]; out[o + j] = r > A[o + j] && r < 4 * A[o + a] + 4 * A[o + b] ? r : A[o + j]; } }
}
/* her outline round the axis over the rows [s0, s1], twice: SLV.H2 the membrane between the rings (smooth: closed, part way to each ring's
   convex hull, rounded round it and along her) and SLV.HR the tight outline a gripping ring follows (closed over +-1 spoke, rounded
   little); both never in past a sample, both out at once and back in over SLV_TAU (in her body's coordinates); false if nothing of her */
function slvOutline(t) {
  const n = SLV_SM.n, K = SLV_SM.K, S = SLV_SM.S, TH = SLV_SM.TH, RR = SLV_SM.RR, EX = SLV.EX, H = SLV.H, H2 = SLV.H2, HR = SLV.HR, NT = SLV_NT, NR = SLV_NR, s0 = SLV.s0, ids = 1 / SLV.ds, k2 = NT / (2 * Math.PI);
  EX.fill(0);
  // each sample into the four grid vertices round it (the largest wins): the sleeve's bilinear surface never dips in past a sample
  for (let i = 0; i < n; i++) { if (K[i] < 0) continue; const fr = (S[i] - s0) * ids; if (fr < -1 || fr > NR) continue; let fj = TH[i] * k2; if (fj < 0) fj += NT; const r0 = Math.floor(fr), j0 = Math.floor(fj) % NT, j1 = (j0 + 1) % NT, v = RR[i];
    if (r0 >= 0 && r0 < NR) { const q = r0 * NT; if (v > EX[q + j0]) EX[q + j0] = v; if (v > EX[q + j1]) EX[q + j1] = v; }
    if (r0 + 1 >= 0 && r0 + 1 < NR) { const q = (r0 + 1) * NT; if (v > EX[q + j0]) EX[q + j0] = v; if (v > EX[q + j1]) EX[q + j1] = v; } }
  let any = false;
  for (let r = 0; r < NR; r++) { SLV.has[r] = slvProfile(EX, r * NT, H, NT, HR) ? 1 : 0; if (SLV.has[r]) any = true; }
  if (!any) return false;
  // rows with nothing of her (past her ends): her nearest outline held, so the flare starts from it
  let first = -1, last = -1; for (let r = 0; r < NR; r++) if (SLV.has[r]) { if (first < 0) first = r; last = r; }
  const fill = (A) => { for (let r = 0; r < first; r++) A.copyWithin(r * NT, first * NT, first * NT + NT); for (let r = last + 1; r < NR; r++) A.copyWithin(r * NT, last * NT, last * NT + NT);
    for (let r = first; r <= last; r++) if (!SLV.has[r]) { let a = r - 1; while (!SLV.has[a]) a--; let b = r + 1; while (!SLV.has[b]) b++; const f = (r - a) / (b - a); for (let j = 0; j < NT; j++) A[r * NT + j] = Math.max(A[a * NT + j], A[b * NT + j]) * 0.5 + lerp(A[a * NT + j], A[b * NT + j], f) * 0.5; } };
  fill(H); fill(HR);
  // the membrane: part way to each ring's taut hull (the drawstring between her limbs: no lobe at every arm, leg and tail)
  for (let r = 0; r < NR; r++) { const o = r * NT; slvHull(H, o, EX, NT); for (let j = 0; j < NT; j++) { const h = H[o + j]; EX[o + j] = h + (Math.max(h, EX[o + j]) - h) * SLV_HULL; } }
  H.set(EX.subarray(0, NR * NT));
  // along her: a closing over +-2 rows (the floor: never in past it), then [1 2 1] blurs along and round that never come in past it
  for (let r = 0; r < NR; r++) { const ra = Math.max(0, r - 2), rb = Math.min(NR - 1, r + 2); for (let j = 0; j < NT; j++) { let m = 0; for (let q = ra; q <= rb; q++) { const v = H[q * NT + j]; if (v > m) m = v; } EX[r * NT + j] = m; } }
  for (let r = 0; r < NR; r++) { const ra = Math.max(0, r - 2), rb = Math.min(NR - 1, r + 2); for (let j = 0; j < NT; j++) { let m = 1e9; for (let q = ra; q <= rb; q++) { const v = EX[q * NT + j]; if (v < m) m = v; } const h = H[r * NT + j]; H2[r * NT + j] = m > h ? m : h; } }
  H.set(H2);
  for (let it = 0; it < SLV_SMI; it++) { for (let r = 0; r < NR; r++) { const oa = Math.max(0, r - 1) * NT, ob = r * NT, oc = Math.min(NR - 1, r + 1) * NT; for (let j = 0; j < NT; j++) EX[ob + j] = 0.25 * H2[oa + j] + 0.5 * H2[ob + j] + 0.25 * H2[oc + j]; }
    for (let r = 0; r < NR; r++) { const o = r * NT; for (let j = 0; j < NT; j++) { const q = j * 7 + 3, v = 0.25 * EX[o + SLV_JM[q - 1]] + 0.5 * EX[o + j] + 0.25 * EX[o + SLV_JM[q + 1]], h = H[o + j]; H2[o + j] = v > h ? v : h; } } }
  // the tight outline: one [1 2 1] blur along her, never in past it, and never out past the membrane
  for (let r = 0; r < NR; r++) { const oa = Math.max(0, r - 1) * NT, ob = r * NT, oc = Math.min(NR - 1, r + 1) * NT; for (let j = 0; j < NT; j++) { const v = 0.25 * HR[oa + j] + 0.5 * HR[ob + j] + 0.25 * HR[oc + j], h = HR[ob + j]; EX[ob + j] = Math.min(H2[ob + j], v > h ? v : h); } }
  HR.set(EX.subarray(0, NR * NT));
  // over time, in her body's coordinates (arc length from her head, theta from her chest): out at once, back in over SLV_TAU
  const hp = SLV.hp, dt = hp.t === null ? -1 : t - hp.t;
  if (dt > 1e-5 && dt < 0.1) { const k = Math.exp(-dt / SLV_TAU), sh = SLV.sh;
    for (const [A, HP] of [[H2, SLV.HP], [HR, SLV.HPR]]) for (let r = 0; r < NR; r++) { const fr = (s0 + r * SLV.ds - sh + hp.sh - hp.s0) / hp.ds; if (fr < 0 || fr > NR - 1) continue; const a = Math.min(NR - 2, Math.floor(fr)), u = fr - a, oa = a * NT, ob = oa + NT, o = r * NT;
      for (let j = 0; j < NT; j++) { const p = HP[oa + j] + (HP[ob + j] - HP[oa + j]) * u, h = A[o + j]; if (p > h) A[o + j] = h + (p - h) * k; } } }
  else if (dt > -1e-5 && dt <= 1e-5 && hp.t !== null) { H2.set(SLV.HP); HR.set(SLV.HPR); }               // (the same frame again: the same outline)
  if (!(dt > -1e-5 && dt <= 1e-5)) { SLV.HP.set(H2); SLV.HPR.set(HR); hp.t = t; hp.s0 = s0; hp.ds = SLV.ds; hp.sh = SLV.sh; }
  return true;
}
function slvHide() { GK.ok.fill(0); GK.full.fill(0); slvSkipOut(); slvGulHide(0, -1); slvMesh.visible = false; slvShell.visible = false; SLV.on = false; SLV.fit.k = -1; SLV.hp.t = null; SLV_SM.reset = true; slvGshReset(); }
/* the rows: [s0, s1] over her samples' extent plus the flares, the frame and her outline; presence W per row (1 on her .. 0 where the flare meets the wall) */
function slvRows(tubeW, t) {
  const smin = SLV_SM.smin, smax = SLV_SM.smax; slvHoodSet(); slvLensSet();
  // from past the top of her head (ears, raised hands) to past her feet: the hood opens it over her head; past her feet it flares back onto the wall,
  // gradually; trimmed to where the gut lets it be (tubeW)
  const pres = (s) => (1 - sm(smax + 0.02, smax + SLV_FL, s)) * tubeW(s), s0 = smin - 0.08, s1 = smax + SLV_FL;
  let a = s0, b = s1; const st = (s1 - s0) / 120; while (a < s1 && pres(a + st) <= 1e-3 && pres(a) <= 1e-3) a += st; while (b > a && pres(b - st) <= 1e-3) b -= st;
  if (b - a < 0.2) return false;
  SLV.s0 = a; SLV.s1 = b; SLV.ds = (b - a) / (SLV_NR - 1); SLV.sh = SLV_HOOD.sh;
  for (let r = 0; r < SLV_NR; r++) { const s = a + r * SLV.ds; slvAxisAt(s, _slF); SLV.F.set(_slF, r * 12); SLV.W[r] = sst(pres(s)); }
  return slvOutline(t);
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
  const L = SLV_LENS; if (!L.on) return 1; const ex = x - L.c.x, ey = y - L.c.y, ez = z - L.c.z, d2 = ex * ex + ey * ey + ez * ez; if (d2 > 0.09 && (ex * L.d.x + ey * L.d.y + ez * L.d.z) < 0) return 1;
  const a = sm(0.16, 0.3, Math.sqrt(d2)), s = clamp(ex * L.d.x + ey * L.d.y + ez * L.d.z, 0, L.len - 0.08), q = Math.sqrt(Math.max(0, d2 - 2 * s * (ex * L.d.x + ey * L.d.y + ez * L.d.z) + s * s));
  return Math.min(a, sm(0.05, 0.12, q));
}
function slvHood(s, th) {
  const H = SLV_HOOD, c = Math.cos(th - H.thf), lobe = c > 0 ? c * Math.sqrt(c) : 0, a = lerp(H.sh - 0.03, H.sn - 0.01, lobe), b = lerp(H.sn + 0.03, H.sn + 0.16, lobe);
  if (s >= b) return 1; if (s <= a) return 0; return sst((s - a) / (b - a));
}
/* lay the sleeve vertices: radius = outline + gap; blended (presence) onto the wall it belongs to (own(r, j, dir, out) -> that wall's point),
   never nearer her axis than her outline on its bearing (+ the ring's seal); RA: the radius as laid, for the gullet's skin */
const _slO = new V(), _slD = new V(), _slG3 = new Float32Array(4);
function slvLay(gap, own, matCol) {
  const geo = slvMesh.geometry, P = geo.attributes.position.array, UV = geo.attributes.uv.array, CO = geo.attributes.color.array, R = SLV.R, RA = SLV.RA, H2 = SLV.H2, NT = SLV_NT, NC = SLV_NC, F = SLV.F, CS = SLV_CS, SN = SLV_SN;
  for (let r = 0; r < SLV_NR; r++) { const f = r * 12, wr = SLV.W[r], sr = SLV.s0 + r * SLV.ds, rn = Math.min(SLV_NR - 1, r + 1), rp = Math.max(0, r - 1);
    for (let jj = 0; jj < NT; jj++) { const c = CS[jj], s = SN[jj], w = wr > 0 ? wr * slvHood(sr, jj / NT * 2 * Math.PI) : 0, dx = c * F[f + 6] + s * F[f + 9], dy = c * F[f + 7] + s * F[f + 10], dz = c * F[f + 8] + s * F[f + 11];
      const v = r * NC + jj, g = gap(r, jj, _slG3), hq = r * NT + jj, rad = lerp(H2[hq], SLV.HR[hq], _slG3[2]) + g; R[v] = rad; SLV.TK[v] = _slG3[1]; SLV.RG[v] = _slG3[0]; SLV.TT[v] = _slG3[3]; SLV.BD[v] = _slG3[2];
      let ra = rad; const wl = w > 0 ? w * slvLens(F[f] + dx * rad, F[f + 1] + dy * rad, F[f + 2] + dz * rad) : 0;
      if (wl < 1) { _slD.set(dx, dy, dz); own(r, jj, _slD, _slO);
        // only its radius on its own row and bearing goes over to the wall's there (just inside it): rows and spokes never cross, no creases.
        // Never nearer her axis than her outline on its bearing (rows either side included), + the ring's seal
        const rw = (_slO.x - F[f]) * dx + (_slO.y - F[f + 1]) * dy + (_slO.z - F[f + 2]) * dz - 0.004, j1 = (jj + 1) % NT, j9 = (jj + NT - 1) % NT;
        const need = Math.max(H2[r * NT + jj], H2[r * NT + j1], H2[r * NT + j9], H2[rp * NT + jj], H2[rn * NT + jj]) + SLV_GR + 0.002;
        ra = Math.max(need, lerp(Math.max(rw, need), rad, wl)); }
      RA[v] = ra; SLV.PW[v] = wl; matCol(r, jj, _slG3, CO, v * 3); } }
  // no sharp edge anywhere: the radius may not fall away faster than SLV_SLOPE (round the ring and along her) - it is only ever raised,
  // so it never comes in toward her
  const kt = SLV_SLOPE * 2 * Math.PI / NT, ku = SLV_SLOPE * 1.2 * SLV.ds;
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < SLV_NR; r++) { const o = r * NC;
      for (let it = 0; it < 2; it++) { for (let j = 1; j < NT + 1; j++) { const a = RA[o + (j - 1) % NT], q = o + j % NT, m = a * (1 - kt); if (RA[q] < m) RA[q] = m; }
        for (let j = NT - 2; j >= -1; j--) { const a = RA[o + (j + 1 + NT) % NT], q = o + (j + NT) % NT, m = a * (1 - kt); if (RA[q] < m) RA[q] = m; } } }
    for (let r = 1; r < SLV_NR; r++) for (let j = 0; j < NT; j++) { const m = RA[(r - 1) * NC + j] - ku, q = r * NC + j; if (RA[q] < m) RA[q] = m; }
    for (let r = SLV_NR - 2; r >= 0; r--) for (let j = 0; j < NT; j++) { const m = RA[(r + 1) * NC + j] - ku, q = r * NC + j; if (RA[q] < m) RA[q] = m; }
  }
  for (let r = 0; r < SLV_NR; r++) { const o0 = r * NC;
    RA[o0 + NT] = RA[o0]; R[o0 + NT] = R[o0]; SLV.TK[o0 + NT] = SLV.TK[o0]; SLV.RG[o0 + NT] = SLV.RG[o0]; SLV.TT[o0 + NT] = SLV.TT[o0]; SLV.BD[o0 + NT] = SLV.BD[o0]; SLV.PW[o0 + NT] = SLV.PW[o0]; CO[(o0 + NT) * 3] = CO[o0 * 3]; CO[(o0 + NT) * 3 + 1] = CO[o0 * 3 + 1]; CO[(o0 + NT) * 3 + 2] = CO[o0 * 3 + 2];
    for (let j = 0; j <= NT; j++) UV[(o0 + j) * 2] = SLV.UM[r], UV[(o0 + j) * 2 + 1] = j / NT; }
  slvShow(); slvPlace(); geo.attributes.uv.needsUpdate = geo.attributes.color.needsUpdate = true;
}
/* the sleeve is not drawn where it lies on the wall (every corner of a quad with its presence under SLV_SHOW): the wall is drawn there
   (slvGulHide hides the tube's quads from SLV_HIDE up, so the two overlap by a sliver at the rim). Where it goes over onto the wall round
   the hood and the lens its rows fold over each other; drawn, those were 170-180 deg creases. SLV_SQ: 1 per quad not drawn (tools) */
const SLV_SHOW = 0,   // (OFF: 0.02 hid the folds but opened holes to the outside round the follow lens - laid at the wall's radius on ITS bearing the sleeve is not on the drawn wall there)
  SLV_SQ = new Uint8Array((SLV_NR - 1) * SLV_NT); let SLV_SI0 = null;
function slvShow() {
  const idx = slvMesh.geometry.index, I = idx.array, PW = SLV.PW, NC = SLV_NC; if (!SLV_SI0) SLV_SI0 = I.slice();
  for (let r = 0; r < SLV_NR - 1; r++) for (let j = 0; j < SLV_NT; j++) { const q = r * SLV_NT + j, o = q * 6, v = r * NC + j, h = Math.max(PW[v], PW[v + 1], PW[v + NC], PW[v + NC + 1]) < SLV_SHOW ? 1 : 0;
    if (h === SLV_SQ[q]) continue; SLV_SQ[q] = h; if (h) { const z = SLV_SI0[o]; for (let e = 0; e < 6; e++) I[o + e] = z; } else for (let e = 0; e < 6; e++) I[o + e] = SLV_SI0[o + e]; }
  idx.needsUpdate = true;
}
/* the sleeve's vertices from its radii as laid (SLV.RA) round the rows' frames (SLV.F), its normals and bounds */
function slvPlace() {
  const geo = slvMesh.geometry, P = geo.attributes.position.array, RA = SLV.RA, NT = SLV_NT, NC = SLV_NC, F = SLV.F, CS = SLV_CS, SN = SLV_SN, gs = slvShell.geometry, PS = gs.attributes.position.array, TK = SLV.TK, PW = SLV.PW;
  let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  for (let r = 0; r < SLV_NR; r++) { const f = r * 12, o0 = r * NC;
    for (let j = 0; j <= NT; j++) { const jj = j % NT, c = CS[jj], s = SN[jj], v = o0 + j, o = v * 3, ra = RA[v];
      const x = F[f] + (c * F[f + 6] + s * F[f + 9]) * ra, y = F[f + 1] + (c * F[f + 7] + s * F[f + 10]) * ra, z = F[f + 2] + (c * F[f + 8] + s * F[f + 11]) * ra;
      const e = PW[v] * TK[v]; PS[o] = x + (c * F[f + 6] + s * F[f + 9]) * e; PS[o + 1] = y + (c * F[f + 7] + s * F[f + 10]) * e; PS[o + 2] = z + (c * F[f + 8] + s * F[f + 11]) * e;
      P[o] = x; P[o + 1] = y; P[o + 2] = z; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z; } }
  sbGridNormals(P, geo.attributes.normal.array, SLV_NR, SLV_NC, SLV_NC, 1, -1);
  geo.boundingSphere.center.set((bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2); geo.boundingSphere.radius = hyp3(bx1 - bx0, by1 - by0, bz1 - bz0) / 2 + 0.05;
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
  sbGridNormals(PS, gs.attributes.normal.array, SLV_NR, SLV_NC, SLV_NC, 1, -1); gs.boundingSphere.copy(geo.boundingSphere); gs.boundingSphere.radius += 0.07;
  gs.attributes.position.needsUpdate = gs.attributes.normal.needsUpdate = true;
  slvMesh.visible = true; slvShell.visible = SLV.where === "gul"; SLV.on = true;
}
/* a per-vertex field of the sleeve (A: R, RA or TK) at (arc length s, angle th), bilinear over its rows */
function slvSampleA(A, s, th) {
  const fr = clamp((s - SLV.s0) / SLV.ds, 0, SLV_NR - 1), r0 = Math.min(SLV_NR - 2, Math.floor(fr)), u = fr - r0, x = (((th / (2 * Math.PI)) % 1) + 1) % 1 * SLV_NT, j0 = Math.floor(x) % SLV_NT, j1 = (j0 + 1) % SLV_NT, v = x - Math.floor(x);
  return lerp(lerp(A[r0 * SLV_NC + j0], A[r0 * SLV_NC + j1], v), lerp(A[(r0 + 1) * SLV_NC + j0], A[(r0 + 1) * SLV_NC + j1], v), u);
}
const slvSampleR = (s, th) => slvSampleA(SLV.R, s, th);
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
/* the gullet's muscle rings: band k sits at tube metre k * SLV_LAM. How hard band k grips at t (0 tonic .. 1 sealed onto her):
   the pump's crest running down her every SLV_LW (each pump's mark: a crest at the clamp, builds, holds, lets go slowly), and the stage
   clamps (ringAt's grip and push, gulSq, the choke) on the bands they cover */
const _slX = { bq: 0, mc: 0, m: 0, A: 0, gs: 0, ch: 0, on: 0, t: -1, bc: new Map() };
function slvGulPrep(t) {
  const X = _slX; X.t = t; X.bc.clear(); X.m = herM(t); X.mc = X.m - gulClampOff(t); X.bq = pumpX(t); X.gs = gulSqW(t); X.ch = gulChokeW(t);   // (round 16, b16g: the squeeze and the choke eased under BOLD_GUL, 12a)
  X.A = sm(T_THROAT + 0.6, T_THROAT + 1.2, t) * (1 - sm(T_FALL - 0.3, T_FALL, t));
}
const slvEnv = (f, bu, ho, re) => { f -= Math.floor(f); return f < bu ? sst(f / bu) : f < bu + ho ? 1 : f < bu + ho + re ? 1 - sst((f - bu - ho) / re) : 0; };
function slvBandA(k) {
  const X = _slX, hit = X.bc.get(k); if (hit !== undefined) return hit;
  const um = k * SLV_LAM, f = X.bq + (X.mc - um) / SLV_LW;      // a crest reaches the clamp on each pump's mark and runs on down her
  let c = X.A * slvEnv(f + 0.16, 0.16, 0.22, 0.42);
  const st = Math.max(ringAt(X.t, um), X.gs * Math.exp(-(((um - X.mc) / 0.3) ** 2)), X.ch * Math.exp(-(((um - X.m) / 0.9) ** 2)));
  c = Math.max(c, st); if (c > 1) c = 1;
  X.bc.set(k, c); return c;
}
/* the grip of the rings at tube metre um (her pose and the camera read it): the nearest band's grip, as a smooth bump in um */
function slvGripAt(um) { const k = Math.round(um / SLV_LAM), d = um - k * SLV_LAM; return slvBandA(k) * Math.exp(-((d / 0.05) ** 2)); }
/* the two bands either side of each row: their grips (A0, A1) and the swell of the flesh beside a gripping band (BW) */
function slvGulBands() {
  for (let r = 0; r < SLV_NR; r++) { const um = SLV.UM[r] / GUL_XL * GUL_LEN, k = Math.floor(um / SLV_LAM); SLV.K0[r] = k; SLV.A0[r] = slvBandA(k); SLV.A1[r] = slvBandA(k + 1);
    let bw = 0; for (let q = k - 1; q <= k + 2; q++) { const d = (um - q * SLV_LAM) / 0.12, a = (q === k ? SLV.A0[r] : q === k + 1 ? SLV.A1[r] : slvBandA(q)) * Math.exp(-d * d); if (a > bw) bw = a; } SLV.BW[r] = bw; SLV.C[r] = Math.max(SLV.A0[r], SLV.A1[r]); }
}
/* SLV_ON: the contact sleeve in the gullet (false leaves the gullet as it was before it). Off by default while it is being judged; the page's
   "Sleeve" button turns it on (localStorage snaptrap-sleeve, then a reload, like the model set) */
const SLV_ON = (() => { try { return localStorage.getItem("snaptrap-sleeve") === "on" && localStorage.getItem("snaptrap-gulwave") === "classic"; } catch (e) { return false; } })();   // (round 14: under "Gullet: waves" the sleeve is folded into the wall, 12a5: one wall, no second tube)
const slvGulOn = (t) => !SLV_ON ? 0 : sm(T_THROAT + 0.5, T_THROAT + 1.1, t) * (1 - sm(T_FALL - 0.4, T_FALL - 0.1, t));
/* a gullet ring at tube metre um lies wholly within the sleeve (its skin is laid by slvGulSkin, so gulPass skips its own clamp there): from
   her chest to her shins, clear of the stretch's ends; pure */
const slvGulFull = (t, um) => { const m = herM(t), i = Math.round(um / GUL_LEN * (gulWall.rowsF - 1)); return SLV.on && GK.full[i] === 1 && i >= GK.a && i <= GK.b && um > m - 0.25 && um < m + 0.5 && um > SLV_GA + 0.35 && um < SLV_GB - 0.35; };
/* a ring's profile down the tube (d: metres from its band): a smooth cos^2 hoop, zero half a band out (between two rings the flesh is all
   membrane); the shade of the sleeve and the tube's skin: the bands dark muscle, the taut membrane between paler */
const slvRingB = (d) => { const x = d / SLV_RH; if (x <= -1 || x >= 1) return 0; const c = Math.cos(x * Math.PI / 2); return c * c; };
const slvShade = (band, ring, taut) => (1 - 0.42 * band - 0.18 * ring) * (1 + 0.16 * taut);
/* the gullet's centre line at tube metre um -> out */
function slvTubeAt(um, out) { const GC = gulF.C, n = gulWall.rowsF, fr = clamp(um / GUL_LEN * (n - 1), 0, n - 1), i = Math.min(n - 2, Math.floor(fr)), u = fr - i;
  return out.set(lerp(GC[i * 3], GC[i * 3 + 3], u), lerp(GC[i * 3 + 1], GC[i * 3 + 4], u), lerp(GC[i * 3 + 2], GC[i * 3 + 5], u)); }
function slvGulExt(h, an, e0, g0, e1, g1) {   // past her head and her feet the axis runs on to the tube's centre line, then along it
  const i0 = Math.round(herS(_slX.t) * (gulWall.rowsF - 1)), uh = slvTubeM(h.x, h.y, h.z, i0), ua = slvTubeM(an.x, an.y, an.z, i0), sg = ua >= uh ? 1 : -1;
  slvTubeAt(uh - sg * 0.6, e0); slvTubeAt(uh - sg * 1.1, g0); slvTubeAt(ua + sg * 0.6, e1); slvTubeAt(ua + sg * 1.1, g1);
}
function slvGul(t) {
  const on = slvGulOn(t);
  if (!(on > 0) || !gutS.body) { slvHide(); return; }
  // the fit (her samples, the outline, the rings, the skin) on a SLV_HZ clock of scene time, and at once on a seek or a jump; between
  // fits the radii as laid ride her axis as it is now (her rows at the same arc length from her head)
  const tick = Math.floor(t * SLV_HZ), fl = SLV.fit;
  if (SLV.on && SLV.where === "gul" && tick === fl.k && t >= fl.t && t - fl.t < 0.1) { if (_slX.t !== t) slvGulPrep(t); slvAxis(true, slvGulExt); slvHoodSet(); const sh = SLV_HOOD.sh - fl.sh;
    for (let r = 0; r < SLV_NR; r++) { slvAxisAt(SLV.s0 + sh + r * SLV.ds, _slF); SLV.F.set(_slF, r * 12); }
    slvPlace(); slvGulSkinHold(); return; }
  fl.k = tick; fl.t = t;
  _slX.t = t; slvSkin(); slvAxis(true, slvGulExt); slvProject();
  // the tube's metre along the spine (the window it may lie in)
  const X = SLV_AX; let i0 = Math.round(herS(t) * (gulWall.rowsF - 1)); for (let k = 0; k < SLV_K; k++) { SLV_UMK[k] = slvTubeM(X.p[k * 3], X.p[k * 3 + 1], X.p[k * 3 + 2], i0); i0 = _slG.i; }
  const umAt = (s) => { let k = 0; while (k < SLV_K - 2 && X.s[k + 1] < s) k++; const f = clamp((s - X.s[k]) / Math.max(1e-6, X.s[k + 1] - X.s[k]), 0, 1); return lerp(SLV_UMK[k], SLV_UMK[k + 1], f); };
  const tubeW = (s) => { const um = umAt(s); return on * sm(SLV_GA, SLV_GA + 0.3, um) * (1 - sm(SLV_GB - 0.3, SLV_GB, um)); };
  if (!slvRows(tubeW, t)) { slvHide(); return; }
  slvGulPrep(t);
  for (let r = 0; r < SLV_NR; r++) SLV.UM[r] = umAt(SLV.s0 + r * SLV.ds) / GUL_LEN * GUL_XL;
  slvGulBands();
  // her face: a window in front of it
  const hi = SLV_BI.head * 3, mi = SLV_BI.muzzle * 3, A = BP.a, B = BP.b;
  const hx = (A[hi] + B[hi]) / 2, hy = (A[hi + 1] + B[hi + 1]) / 2, hz = (A[hi + 2] + B[hi + 2]) / 2; let fx = (A[mi] + B[mi]) / 2 - hx, fy = (A[mi + 1] + B[mi + 1]) / 2 - hy, fz = (A[mi + 2] + B[mi + 2]) / 2 - hz;
  { const l = hyp3(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l; }
  let sh = 0; { let bd = 1e9; for (let r = 0; r < SLV_NR; r++) { const f = r * 12, d = (SLV.F[f] - hx) ** 2 + (SLV.F[f + 1] - hy) ** 2 + (SLV.F[f + 2] - hz) ** 2; if (d < bd) { bd = d; sh = r; } } }
  // the gap at (row, spoke): out[0] ring grip, out[1] the outer skin's thickness, out[2] the taut membrane; returns the gap
  // per row (the same all round her: the rings are plain hoops, no twist): out[0] how hard a ring grips here (its grip x its profile),
  // out[1] the outer skin's thickness, out[2] how far the outline is the tight one (a ring's profile, part way even at rest: the bands
  // always show), out[3] the membrane's tension; returns the gap
  const RW = SLV.RW;
  for (let r = 0; r < SLV_NR; r++) { const a0 = SLV.A0[r] * on, a1 = SLV.A1[r] * on, um = SLV.UM[r] / GUL_XL * GUL_LEN, k = SLV.K0[r], b0 = slvRingB(um - k * SLV_LAM), b1 = slvRingB(um - (k + 1) * SLV_LAM);
    const ring = Math.max(a0 * b0, a1 * b1), shape = Math.max(b0 * lerp(SLV_RT, 1, a0), b1 * lerp(SLV_RT, 1, a1)), taut = Math.max(a0, a1), bul = taut * (1 - Math.max(b0, b1)), o = r * 5;
    RW[o] = lerp(lerp(SLV_GT, SLV_GM, taut), SLV_GR, ring) + SLV_FEET * sm(SLV_SM.smax - 0.32, SLV_SM.smax - 0.06, SLV.s0 + r * SLV.ds);   // (round her boots it stands off a little more: the soles and toes meet it end on)
    RW[o + 1] = ring; RW[o + 2] = lerp(SLV_TKM + SLV_BUL * bul, SLV_TKR, shape); RW[o + 3] = shape; RW[o + 4] = taut * (1 - shape); }
  const gap = (r, j, out) => { const o = r * 5; let g = RW[o];
    const dr = (r - sh) * SLV.ds; if (dr * dr < 0.09) { const f = r * 12, ct = SLV_CS[j], st = SLV_SN[j], q = (ct * SLV.F[f + 6] + st * SLV.F[f + 9]) * fx + (ct * SLV.F[f + 7] + st * SLV.F[f + 10]) * fy + (ct * SLV.F[f + 8] + st * SLV.F[f + 11]) * fz; if (q > 0) g += SLV_FACE * q * q * q * Math.exp(-dr * dr / 0.012); }
    out[0] = RW[o + 1]; out[1] = RW[o + 2]; out[2] = RW[o + 3]; out[3] = RW[o + 4]; return g; };
  const own = (r, j, d, o) => slvGulOwn(SLV.UM[r] / GUL_XL * GUL_LEN, d, o);
  const col = (r, j, g, CO, o) => { const ring = g[0], band = g[2], taut = g[3], sh0 = slvShade(band, ring, taut); CO[o] = sh0 * (1 - 0.04 * band); CO[o + 1] = sh0 * (0.93 + 0.05 * taut - 0.14 * band); CO[o + 2] = sh0 * (0.97 - 0.12 * band); };
  slvMesh.material = gutMat; SLV.where = "gul";
  slvLay(gap, own, col); SLV.fit.sh = SLV_HOOD.sh;
  slvGulSkin();
}
/* the gullet's own wall where the sleeve lies in it: its outer skin, the sleeve's radius (as laid) + its thickness on the same bearing round
   her axis, blended by the presence; and never inside the sleeve (nor, part way, inside her) */
const _slQ = new Float32Array(12), _slP = new V();
/* the shade the sleeve's bands lay on the tube's skin (per fine vertex of the gullet, 1 = none; gulPass's colours multiply by it) */
const SLV_GSH = new Float32Array(gulWall.nF).fill(1), _slGR = { a: 0, b: -1 };
const _skSV = new Float32Array(gulWall.nF), _skTH = new Float32Array(gulWall.nF), _skTP = new Float32Array(GUL_RADF + 1), _skRI = new Float32Array(gulWall.nF), _skAL = new Float32Array(gulWall.nF), _skWN = new Float32Array(gulWall.nF), _skOK = new Uint8Array(gulWall.nF), _skN = new Int16Array(gulWall.rowsF), _skU = new Float32Array(gulWall.rowsF), _skU2 = new Float32Array(gulWall.rowsF), _skC0 = new Float32Array(gulWall.rowsF);
function slvGshReset() { const cols = gulWall.colsF; if (_slGR.b >= _slGR.a) SLV_GSH.fill(1, _slGR.a * cols, (_slGR.b + 1) * cols); _slGR.a = 0; _slGR.b = -1; }
function slvGulSkin() {
  const W = gulWall, WS = W.WS, rows = W.rowsF, cols = W.colsF, per = cols - 1, RA = SLV.RA, TK = SLV.TK, X = SLV_AX, KM = SLV_K - 2;
  const um0 = Math.min(SLV.UM[0], SLV.UM[SLV_NR - 1]) / GUL_XL * GUL_LEN, um1 = Math.max(SLV.UM[0], SLV.UM[SLV_NR - 1]) / GUL_XL * GUL_LEN;
  const ia = Math.max(0, Math.floor(um0 / GUL_LEN * (rows - 1)) - 1), ib = Math.min(rows - 1, Math.ceil(um1 / GUL_LEN * (rows - 1)) + 1), hs = Math.min(0.04, 0.5 * GUL_LEN / (rows - 1));
  slvGshReset(); _slGR.a = ia; _slGR.b = ib; GK.ok.fill(0); GK.full.fill(0); GK.a = ia; GK.b = ib; GK.sh = SLV_HOOD.sh;
  const s0 = SLV.s0, ids = 1 / SLV.ds, sn = SLV_HOOD.sn;
  GK.pw.fill(0);
  const SV = _skSV, TH = _skTH, RI = _skRI, AL = _skAL, WN = _skWN, OK = _skOK, TP = _skTP, NK = _skN, U = _skU, U2 = _skU2, C0 = _skC0, TW = Math.PI * 2;
  for (let i = ia; i <= ib; i++) {
    // each vertex of the ring onto HER axis (its nearest point: the axis is curvature-limited, so the map is one-to-one this near her) - its
    // arc length s, bearing and radius in her frame - not the ring onto a row by the tube's metre (where she lies folded across the tube that
    // matched a ring to a row of her elsewhere and the skin folded through her). Its radius goes over to the skin's.
    let k = -1, full = 1, nok = 0;
    for (let j = 0; j < per; j++) { const v = i * cols + j, o = v * 3, x = WS[o], y = WS[o + 1], z = WS[o + 2]; OK[v] = 0; GK.sv[v] = -1e9; SLV_GPW[v] = 0;
      let d; if (k < 0) { d = 1e9; for (let q = 0; q <= KM; q++) { const e = slvSeg(q, x, y, z); if (e < d) { d = e; k = q; } } } else d = slvSeg(k, x, y, z);
      for (;;) { if (k > 0) { const e = slvSeg(k - 1, x, y, z); if (e < d) { d = e; k--; continue; } } if (k < KM) { const e = slvSeg(k + 1, x, y, z); if (e < d) { d = e; k++; continue; } } break; }
      const q3 = k * 3, ax = X.p[q3], ay = X.p[q3 + 1], az = X.p[q3 + 2], bx = X.p[q3 + 3] - ax, by = X.p[q3 + 4] - ay, bz = X.p[q3 + 5] - az, l2 = bx * bx + by * by + bz * bz || 1e-9;
      const f = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2, 0, 1), sv = X.s[k] + f * (X.s[k + 1] - X.s[k]), fr = (sv - s0) * ids;
      if (fr < 0 || fr > SLV_NR - 1) { full = 0; continue; }
      const r0 = Math.min(SLV_NR - 2, Math.floor(fr)), w = lerp(SLV.W[r0], SLV.W[r0 + 1], fr - r0), wn = w * sm(sn - 0.05, sn + 0.2, sv);
      slvAxisAt(sv, _slQ); let vx = x - _slQ[0], vy = y - _slQ[1], vz = z - _slQ[2]; const al = vx * _slQ[3] + vy * _slQ[4] + vz * _slQ[5]; vx -= al * _slQ[3]; vy -= al * _slQ[4]; vz -= al * _slQ[5];
      const th = Math.atan2(vx * _slQ[9] + vy * _slQ[10] + vz * _slQ[11], vx * _slQ[6] + vy * _slQ[7] + vz * _slQ[8]); SLV_GPW[v] = slvSampleA(SLV.PW, sv, th);   // (how far the sleeve lies off the wall here: the skin is not drawn where it does)
      if (!(wn > 0)) { full = 0; continue; }
      if (wn < 0.999) full = 0;
      SV[v] = sv; RI[v] = hyp3(vx, vy, vz); TH[v] = th; AL[v] = al; WN[v] = wn; OK[v] = 1; nok++; }
    NK[i] = nok; GK.full[i] = full;
    // the bearings: the tube's spokes seen from her axis (which is off the tube's centre) bunch up on one side and leave wide gaps on the
    // other, and a chord across a gap cut through a lobe of her (tail, knee: -0.1 m). Where the ring goes all the way round her axis (its
    // bearings in order), they go over to evenly spaced ones (by the presence and U), turned to the ring's own mean
    let wrap = nok === per;
    if (wrap) { let sum = 0; for (let j = 0; j < per; j++) { let d = TH[i * cols + (j + 1) % per] - TH[i * cols + j]; d -= TW * Math.round(d / TW); if (!(d > 0)) { wrap = false; break; } sum += d; } if (Math.abs(sum - TW) > 0.01) wrap = false; }
    U[i] = wrap ? 1 : 0;
    if (wrap) { let cx = 0, cy = 0; for (let j = 0; j < per; j++) { const a = TH[i * cols + j] - TW * j / per; cx += Math.cos(a); cy += Math.sin(a); } C0[i] = Math.atan2(cy, cx); }
  }
  // U eased over the rings (eroded over +-2, then two [1 2 1] blurs): no ring's bearings jump against its neighbour's (a twist, 180 deg folds)
  for (let i = ia; i <= ib; i++) { let m = 1; for (let d = -2; d <= 2; d++) { const q = i + d; m = Math.min(m, q < ia || q > ib ? 0 : U[q]); } U2[i] = m; }
  for (let it = 0; it < 2; it++) { for (let i = ia; i <= ib; i++) U[i] = 0.25 * (i > ia ? U2[i - 1] : 0) + 0.5 * U2[i] + 0.25 * (i < ib ? U2[i + 1] : 0); U2.set(U.subarray(ia, ib + 1), ia); }
  for (let i = ia; i <= ib; i++) {
    if (!NK[i]) continue; const ui = U2[i];
    for (let j = 0; j < per; j++) { const v = i * cols + j; if (!OK[v]) continue; if (ui > 0) { let d = C0[i] + TW * j / per - TH[v]; d -= TW * Math.round(d / TW); TP[j] = TH[v] + d * WN[v] * ui; } else TP[j] = TH[v]; }
    let laid = 0;
    for (let j = 0; j < per; j++) { const v = i * cols + j, o = v * 3; if (!OK[v]) continue; const sv = SV[v], wn = WN[v], th = TP[j], ct = Math.cos(th), st = Math.sin(th);
      // the skin's radius over the span to its neighbours round the ring (half way each side) and along it (a skin row): no chord of it cuts the sleeve
      let ga = 0.26, gb = 0.26; const jl = (j + per - 1) % per, jr = (j + 1) % per; if (OK[i * cols + jl]) { let d = th - TP[jl]; d -= TW * Math.round(d / TW); ga = Math.min(1.2, Math.abs(d)); } if (OK[i * cols + jr]) { let d = TP[jr] - th; d -= TW * Math.round(d / TW); gb = Math.min(1.2, Math.abs(d)); }
      let mr = 0; for (const fs of [-hs, 0, hs]) for (const fa of [-0.5 * ga, -0.25 * ga, 0, 0.25 * gb, 0.5 * gb]) { const q = slvSampleA(RA, sv + fs, th + fa); if (q > mr) mr = q; }
      const rt = mr / Math.cos(0.5 * Math.max(ga, gb)) + slvSampleA(TK, sv, th);
      slvAxisAt(sv, _slQ);
      SLV_GSH[v] = lerp(1, slvShade(slvSampleA(SLV.BD, sv, th), slvSampleA(SLV.RG, sv, th), slvSampleA(SLV.TT, sv, th)), wn);
      const rr = Math.max(lerp(RI[v], rt, wn), slvSampleA(RA, sv, th) + 0.004), a2 = AL[v] * (1 - wn);
      WS[o] = _slQ[0] + _slQ[3] * a2 + (ct * _slQ[6] + st * _slQ[9]) * rr; WS[o + 1] = _slQ[1] + _slQ[4] * a2 + (ct * _slQ[7] + st * _slQ[10]) * rr; WS[o + 2] = _slQ[2] + _slQ[5] * a2 + (ct * _slQ[8] + st * _slQ[11]) * rr;
      if (bodySD(WS[o], WS[o + 1], WS[o + 2]) < GUL_MG) { _slP.set(WS[o], WS[o + 1], WS[o + 2]); bodyPushOut(_slP, GUL_MG); WS[o] = _slP.x; WS[o + 1] = _slP.y; WS[o + 2] = _slP.z; }   // (never through her)
      GK.sv[v] = sv; GK.ct[v] = ct; GK.st[v] = st; GK.rr[v] = rr; GK.a2[v] = a2; GK.pw[v] = 1; laid++; }
    if (!laid) { GK.full[i] = 0; continue; } GK.ok[i] = 1;
    const o0 = i * cols * 3, oe = (i * cols + per) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; SLV_GSH[i * cols + per] = SLV_GSH[i * cols];
  }
  for (let i = ia; i <= ib; i++) SLV_GPW[i * cols + per] = SLV_GPW[i * cols];
  slvSkipOut(); slvGulHide(ia, ib);
}
/* the tube's skin is not drawn where the sleeve lies off its wall (any corner of a quad of its fine grid with the sleeve's presence over
   SLV_HIDE): there the sleeve is the surface over her, inside, and its shell (slvShell) outside; the tube is drawn up to the sleeve's rim,
   where the sleeve has gone over onto the tube's own wall. Its quads are made degenerate in the index (the original kept in SLV_GH.I0);
   SLV_GH.q: 1 per hidden quad (tools read it) */
const SLV_HIDE = 0.04, SLV_GPW = new Float32Array(gulWall.nF), SLV_GH = { q: new Uint8Array((gulWall.rowsF - 1) * (gulWall.colsF - 1)), I0: null, a: 0, b: -1 };
function slvGulHide(ia, ib) {
  const idx = gullet.geometry.index, I = idx.array, cols = gulWall.colsF, per = cols - 1, Q = SLV_GH.q, PW = SLV_GPW; if (!SLV_GH.I0) SLV_GH.I0 = I.slice();
  const I0 = SLV_GH.I0; let lo = 1e9, hi = -1;
  for (let i = SLV_GH.a; i <= SLV_GH.b; i++) for (let j = 0; j < per; j++) { const q = i * per + j; if (!Q[q]) continue; Q[q] = 0; const o = q * 6; for (let e = 0; e < 6; e++) I[o + e] = I0[o + e]; if (q < lo) lo = q; if (q > hi) hi = q; }
  const a = Math.max(0, ia), b = Math.min(gulWall.rowsF - 2, ib - 1);
  for (let i = a; i <= b; i++) for (let j = 0; j < per; j++) { const v = i * cols + j; if (!(Math.max(PW[v], PW[v + 1], PW[v + cols], PW[v + cols + 1]) > SLV_HIDE)) continue;
    const q = i * per + j, o = q * 6, z = I0[o]; Q[q] = 1; for (let e = 0; e < 6; e++) I[o + e] = z; if (q < lo) lo = q; if (q > hi) hi = q; }
  SLV_GH.a = a; SLV_GH.b = b;
  if (hi >= lo) { const U = idx.updateRange; let s0 = lo * 6, s1 = (hi + 1) * 6; if (U.count !== -1) { s0 = Math.min(s0, U.offset); s1 = Math.max(s1, U.offset + U.count); }   // (several fits before one upload: the union)
    U.offset = s0; U.count = s1 - s0; idx.needsUpdate = true; }
}
/* between fits: the skin as laid at the last fit (per vertex: its arc length along her, bearing, radius, slide), round her axis as it is now
   (kept at the same arc length from her head) */
const SLV_SKIP = new Uint8Array(gulWall.rowsF);                            // the rings gulPass left to the sleeve this frame (its own clamp skipped)
const GK = { sv: new Float32Array(gulWall.nF), full: new Uint8Array(gulWall.rowsF), ok: new Uint8Array(gulWall.rowsF), ct: new Float32Array(gulWall.nF), st: new Float32Array(gulWall.nF), rr: new Float32Array(gulWall.nF), a2: new Float32Array(gulWall.nF), pw: new Uint8Array(gulWall.nF), a: 0, b: -1, sh: 0 };
function slvGulSkinHold() {
  const WS = gulWall.WS, cols = gulWall.colsF, per = cols - 1, sh = SLV_HOOD.sh - GK.sh;
  for (let i = GK.a; i <= GK.b; i++) { if (!GK.ok[i]) continue;
    for (let j = 0; j < per; j++) { const v = i * cols + j, o = v * 3; if (!GK.pw[v]) continue; slvAxisAt(GK.sv[v] + sh, _slQ); const ct = GK.ct[v], st = GK.st[v], rr = GK.rr[v], a2 = GK.a2[v];
      WS[o] = _slQ[0] + _slQ[3] * a2 + (ct * _slQ[6] + st * _slQ[9]) * rr; WS[o + 1] = _slQ[1] + _slQ[4] * a2 + (ct * _slQ[7] + st * _slQ[10]) * rr; WS[o + 2] = _slQ[2] + _slQ[5] * a2 + (ct * _slQ[8] + st * _slQ[11]) * rr;
      if (bodySD(WS[o], WS[o + 1], WS[o + 2]) < GUL_MG) { _slP.set(WS[o], WS[o + 1], WS[o + 2]); bodyPushOut(_slP, GUL_MG); WS[o] = _slP.x; WS[o + 1] = _slP.y; WS[o + 2] = _slP.z; } }
    const o0 = i * cols * 3, oe = (i * cols + per) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; }
  slvSkipOut();
}
/* a ring gulPass left to the sleeve that the sleeve did not lay this frame: off her as gulPass's clamp would have held it */
function slvSkipOut() {
  const WS = gulWall.WS, cols = gulWall.colsF, per = cols - 1;
  for (let i = 0; i < gulWall.rowsF; i++) { if (!SLV_SKIP[i]) continue; const lay = GK.ok[i] && i >= GK.a && i <= GK.b;
    for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3; if (lay && GK.pw[i * cols + j]) continue; if (bodySD(WS[o], WS[o + 1], WS[o + 2]) < GUL_MG) { _slP.set(WS[o], WS[o + 1], WS[o + 2]); bodyPushOut(_slP, GUL_MG); WS[o] = _slP.x; WS[o + 1] = _slP.y; WS[o + 2] = _slP.z; } }
    const o0 = i * cols * 3, oe = (i * cols + per) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; }
}
/* 0..1: how far a world point inside the gullet lies within the sleeve's span round her (by its tube metre, faded over 0.15 m past its ends) */
function slvCover(x, y, z) {
  if (!SLV.on || SLV.where !== "gul") return 0;
  const um = slvTubeM(x, y, z, Math.round(clamp(herS(_slX.t), 0, 1) * (gulWall.rowsF - 1))) / GUL_LEN * GUL_XL, a = Math.min(SLV.UM[0], SLV.UM[SLV_NR - 1]), b = Math.max(SLV.UM[0], SLV.UM[SLV_NR - 1]), e = 0.15 / GUL_LEN * GUL_XL;
  return sm(a - e, a, um) * (1 - sm(b, b + e, um));
}
/* 0..1: how hard the rings grip her at a body part ("sh" shoulders, "ch" chest, "hp" hips, "th" thighs) at t: pure (from her pose's tube
   metre for that part: her hips at herM(t), her head 0.55 m up the tube from them) */
const SLV_PART = { sh: -0.38, ch: -0.22, hp: 0, th: 0.25 };
function slvGrip(t, part) {
  if (t < T_THROAT + 0.6 || t > T_FALL || slvGulOn(t) <= 0) return 0;
  if (_slX.t !== t) slvGulPrep(t);
  return slvGulOn(t) * slvGripAt(herM(t) + SLV_PART[part]);
}
/* 0..1: the slam of a ring closing on her (a kick on each pump's mark, by how hard the rings grip her then); pure */
function slvSlam(t) {
  if (t < T_THROAT + 0.6 || t > T_FALL || slvGulOn(t) <= 0) return 0;
  const g = Math.max(slvGrip(t, "sh"), slvGrip(t, "ch"), slvGrip(t, "hp"), slvGrip(t, "th")); return g * gulJolt(t);
}
/* 0..1: a ring letting go of her (the grip falling away over the last 0.3 s), for her gasp; pure */
function slvRelief(t) {
  if (t < T_THROAT + 0.9 || t > T_FALL) return 0;
  let a = 0, b = 0; for (const p of ["sh", "ch", "hp"]) { a = Math.max(a, slvGrip(t - 0.3, p)); b = Math.max(b, slvGrip(t, p)); }
  if (_slX.t !== t) slvGulPrep(t); return clamp((a - b) * 1.6, 0, 1);
}
/* the lens's tremor on each slam (a few millimetres, fast): offsets pos and look in place; pure in t */
function slvShake(t, pos, look) {
  const sl = slvSlam(t); if (!(sl > 1e-3)) return;
  const a = 0.005 * sl, ax = afbm(t * 39, 211), ay = afbm(t * 43, 212), az = afbm(t * 37, 213);
  pos.x += ax * a; pos.y += ay * a; pos.z += az * a; look.x += ay * a * 3; look.y += az * a * 3; look.z += ax * a * 3;
}
