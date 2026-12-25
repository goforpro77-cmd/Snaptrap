/* ---------- the stomach's muscle rings: peristalsis that sweeps the whole chamber and, where a ring passes over her, closes onto her ----------
   The rings are planes across the chamber's long axis (`away`: she lies along it from the clench on, head toward -away, feet toward +away)
   that travel from the -away end to the +away end, STO_RG_LAM apart at STO_RG_V (one ring per crushing wave: a ring's middle passes her
   chest, STO_RG_U0, at the middle of each hold of 10b stoPulse), so the squeeze runs down her from her head to her feet, and from outside
   the chamber is a series of travelling waists. Pure functions of scene time (10b reads the same clock for her pose: stoRingOn).
   Each ring (`stoRingProf`: a flat top STO_RG_W0 either side of its middle, a smootherstep shoulder STO_RG_W1 wide) does two things to the
   drawn wall, as a post pass at the end of 12a stoPass (after her clamp and its bulge, before the flesh's spring: `stoRingApply`):
   * everywhere it pulls the wall in toward the ring's own middle (`c`, below) by STO_RG_D of its distance (deeper in each hold): a waist;
   * where she lies across its plane it closes onto HER: the contact gets its own parametrisation round her, in each slice of the chamber
     across the axis (STO_RG_DU apart) the convex hull of her drawn surface in that slice (12a1's skinned samples, `slvSkin`, padded by
     STO_RG_PAD; samples within STO_RG_SLAB of the slice), of the tentacles that hold her (not their roots), and of the lens and the line
     from it to her face (so the ring never closes across the lens or her face: the window), as a polar radius round the slice's centre (her
     samples' centroid, smoothed along the axis) at STO_RG_NA bearings, limited in its fall along the axis (STO_RG_SLOPE: a limb's end is a
     shoulder, never a step). Each wall vertex keeps its bearing round that centre and comes in to the hull + the gap (`stoRingGap`: 15 mm
     between the holds, 5 mm in a hold), never in past the hull + STO_RG_GMIN, never out from where stoPass left it. The hull bridges the
     concave places between her limbs (a drawstring, not a lobe per limb), so the ring is a smooth sleeve round her and the wall from the
     chamber reaches it along the ring's shoulder.
   Not on the neck's rows, nor below the acid (STO_RG_POOL: the floor and the pool's rim stay where they were). STO_RGW per fine vertex is how
   much a ring holds it (12a stoFlesh then takes that much of it exactly, not through the flesh's spring). */
const STO_RG_LAM = 0.95 * STO_KH, STO_RG_V = STO_RG_LAM / STO_CP, STO_RG_U0 = -0.5, STO_RG_W0 = 0.07, STO_RG_W1 = 0.3, STO_RG_D = 0.18;
const STO_RG_DU = 0.035, STO_RG_UMIN = -1.5 * STO_KH, STO_RG_NS = Math.ceil(3.0 * STO_KH / STO_RG_DU) + 1, STO_RG_NA = 72, STO_RG_SLAB = 0.045, STO_RG_SLOPE = 1.1;
const STO_RG_PAD = MAW_LO ? 0.008 : 0.004, STO_RG_GT = MAW_LO ? 0.02 : 0.015, STO_RG_GH = MAW_LO ? 0.01 : 0.005, STO_RG_GMIN = MAW_LO ? 0.006 : 0.003;
const STO_RG_TOP = [0.5, 0.68];   // (the rings fade out over the dome: the webs hang from it, 12b)
const STO_RG_HULL = 0.3, STO_RG_FALL = 0.05, STO_RG_LENS = 0.34, STO_RG_LENSU = 0.55, STO_RG_EYE = 0.11, STO_RG_POOL = [-0.02, 0.2], STO_RG_POOLF = [0.14, 0.45];
const STO_RG_THOLD = STO_C0 + 0.125 + STO_BUILD + STO_HOLD / 2 - STO_BUILD;   // the middle of a hold (stoPulse at lat 0.5)
/* STO_RING_HUG_ON: the rings closing onto her (R&D, off: on the chamber's own grid the wall cannot go from ~1 m out to her within a ring's
   shoulder without folding wherever the hold is partial; see docs). Off, the rings still run over the whole chamber (waists, dark bands,
   fading out where she lies so they never push the wall into her) and still press her flat (10b reads stoRingOn). */
const STO_RING_HUG_ON = false;
const _rgHP = new V();
const STO_RGK = { hug: 1, free: 1, pose: 1, off: 0, prep: STO_RING_HUG_ON ? 1 : 0 };   // (R&D switches: how much of the hug / the free waist is applied)
const STO_RG_HSL = 1.0, STO_RG_SMI = 6, _rgT = new Float32Array(stoWall.nF * 3), STO_RGD = new Float32Array(stoWall.nF * 3), STO_RGM = new Float32Array(stoWall.nF), STO_RGL = new Float32Array(stoWall.nF);   // the hug's displacement may grow no faster than STO_RG_HSL a metre over the wall
const STO_RGW = new Float32Array(stoWall.nF), STO_RGS = new Float32Array(stoWall.nF), STO_RGP = new Float32Array(stoWall.nF * 3);
const STO_RG = { on: false, t: null, hug: 0, n: 0,
  cs: new Float32Array(STO_RG_NS), cy: new Float32Array(STO_RG_NS), h: new Float32Array(STO_RG_NS), cnt: new Float32Array(STO_RG_NS),
  rho: new Float32Array(STO_RG_NS * STO_RG_NA), pts: Array.from({ length: STO_RG_NS }, () => []), disc: Array.from({ length: STO_RG_NS }, () => []) };
/* where along the chamber's axis (m from STO along away) the rings' middles are at time t: the offset of u from the nearest one (-LAM/2 .. LAM/2) */
const stoRingOff = (t, u) => { const d = u - STO_RG_U0 - STO_RG_V * (t - STO_RG_THOLD); return d - STO_RG_LAM * Math.round(d / STO_RG_LAM); };
const stoRingProf = (d) => { const a = Math.abs(d); return a <= STO_RG_W0 ? 1 : 1 - sst((a - STO_RG_W0) / STO_RG_W1); };
/* how strongly the rings run (0..1): a slow, shallow ripple from the splash, full with the clench, gone as she goes still */
const stoRingEnv = (t) => (0.3 * sm(tsto(T_SPLASH, 0.3), tsto(T_SPLASH, 2), t) + 0.7 * sm(evK(tsto(T_CLENCH, -0.4)), evK(tsto(T_CLENCH, 0.5)), evW(t))) * (1 - sm(tsto(T_STILL, -0.5), tsto(T_STILL, 0.4), t));
/* how much a ring over her closes onto her (0..1): from the clench until she has gone still */
const stoRingHug = (t) => sst((t - tsto(T_CLENCH, 0.1)) / 0.9) * (1 - sst((t - tsto(T_STILL, 0.2)) / 0.8));
const stoRingGap = (t) => lerp(STO_RG_GT, STO_RG_GH, stoHoldAt(t));
/* how hard a ring is on a point of her at u along the axis (10b her pose: pressed flat, limbs in, breath out) */
const stoRingOn = (t, u) => stoRingProf(stoRingOff(t, u)) * stoRingHug(t) * STO_RGK.pose;
function stoRingPts(i, s, y, r, her) {                                      // a point of her, or a disc (the lens, the sight line, a tentacle) into slice i
  if (i < 0 || i >= STO_RG_NS) return;
  if (her) { STO_RG.pts[i].push(s, y); STO_RG.cs[i] += s; STO_RG.cy[i] += y; STO_RG.cnt[i]++; } else STO_RG.disc[i].push(s, y, r);
}
function stoRingAdd(x, y, z, r, her) {                                      // a world point (with a radius) into every slice whose slab it reaches
  const dx = x - STO.x, dy = y - STO.y, dz = z - STO.z, u = dx * away.x + dz * away.z, s = dx * side.x + dz * side.z, f = (u - STO_RG_UMIN) / STO_RG_DU, rr = STO_RG_SLAB + r;
  const i0 = Math.ceil(f - rr / STO_RG_DU), i1 = Math.floor(f + rr / STO_RG_DU);
  for (let i = i0; i <= i1; i++) { const du = Math.abs(STO_RG_UMIN + i * STO_RG_DU - u); const rs = r > 0 ? Math.sqrt(Math.max(0, r * r - Math.max(0, du - STO_RG_SLAB) ** 2)) : 0; stoRingPts(i, s, dy, rs, her); }
}
const _rgS = new Int32Array(4096), _rgB = new Float32Array(STO_RG_NA), _rgC = new Float32Array(STO_RG_NA), _rgF = new Float32Array(STO_RG_NA);
/* slice i's outline as the polar radius round its centre (cs, cy) at each of STO_RG_NA bearings: her own (the outermost of her on each
   bearing, closed over a bearing either way, STO_RG_HULL of the way out to her convex hull: a drawstring between her limbs, not a lobe at
   each), rounded and never in past her (+ STO_RG_PAD); then the lens, the sight line and the tentacles as tents over it (each disc's far
   side on its bearings, falling away STO_RG_FALL a bearing either side, so a window or a sheath rises out of the ring smoothly) */
function stoRingOutline(i) {
  const L = STO_RG.pts[i], n = L.length >> 1, A = STO_RG_NA, R = STO_RG.rho, o = i * A, cs = STO_RG.cs[i], cy = STO_RG.cy[i], SB = _rgB, H = _rgC, F = _rgF;
  R.fill(0, o, o + A); if (n < 3) return;
  SB.fill(0); for (let k = 0; k < n; k++) { const ex = L[k * 2] - cs, ey = L[k * 2 + 1] - cy, r = Math.hypot(ex, ey), b = Math.floor(((Math.atan2(ey, ex) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * A) % A; if (r > SB[b]) SB[b] = r; }
  // the convex hull (monotone chain) as a polar radius
  const idx = Array.from({ length: n }, (_, k) => k).sort((a, b) => L[a * 2] - L[b * 2] || L[a * 2 + 1] - L[b * 2 + 1]);
  const cr = (a, b, c) => (L[b * 2] - L[a * 2]) * (L[c * 2 + 1] - L[a * 2 + 1]) - (L[b * 2 + 1] - L[a * 2 + 1]) * (L[c * 2] - L[a * 2]);
  let m = 0; const S = _rgS;
  for (let k = 0; k < n && m < 4000; k++) { const p = idx[k]; while (m >= 2 && cr(S[m - 2], S[m - 1], p) <= 0) m--; S[m++] = p; }
  for (let k = n - 2, lo = m + 1; k >= 0 && m < 4000; k--) { const p = idx[k]; while (m >= lo && cr(S[m - 2], S[m - 1], p) <= 0) m--; S[m++] = p; }
  m--; if (m < 3) return;
  for (let a = 0; a < A; a++) { const th = (a + 0.5) * 2 * Math.PI / A, ux = Math.cos(th), uy = Math.sin(th); let best = 0;
    for (let k = 0; k < m; k++) { const p = S[k], q = S[(k + 1) % m], ax = L[p * 2] - cs, ay = L[p * 2 + 1] - cy, ex = L[q * 2] - L[p * 2], ey = L[q * 2 + 1] - L[p * 2 + 1];
      const den = ux * ey - uy * ex; if (Math.abs(den) < 1e-9) continue; const tr = (ax * ey - ay * ex) / den, sg = (ax * uy - ay * ux) / den;
      if (tr > 0 && sg >= -1e-6 && sg <= 1 + 1e-6 && tr > best) best = tr; }
    H[a] = best; }
  // her outline: closed over +-1 bearing (max, then min), STO_RG_HULL of the way to the hull, rounded, never in past her
  for (let a = 0; a < A; a++) F[a] = Math.max(SB[a], SB[(a + 1) % A], SB[(a + A - 1) % A]);
  for (let a = 0; a < A; a++) { const c = Math.min(F[a], F[(a + 1) % A], F[(a + A - 1) % A]), b = Math.max(SB[a], c); R[o + a] = b + STO_RG_HULL * Math.max(0, H[a] - b); }
  for (let it = 0; it < 2; it++) { for (let a = 0; a < A; a++) F[a] = 0.25 * R[o + (a + A - 1) % A] + 0.5 * R[o + a] + 0.25 * R[o + (a + 1) % A]; for (let a = 0; a < A; a++) R[o + a] = Math.max(F[a], SB[a]); }
  for (let a = 0; a < A; a++) R[o + a] += STO_RG_PAD;
  // the tents: the lens, the sight line, the tentacles; and her own limbs: nothing on the outline falls away faster than STO_RG_FALL a
  // bearing (a limb is a tent in the ring, not a fin)
  const DL = STO_RG.disc[i];
  for (let a = 0; a < A; a++) F[a] = R[o + a];
  for (let k = 0; k < DL.length; k += 3) { const ex = DL[k] - cs, ey = DL[k + 1] - cy, r = DL[k + 2], d = Math.hypot(ex, ey), far = d + r; if (r <= 0) continue;
    if (d <= r) { for (let a = 0; a < A; a++) if (far > F[a]) F[a] = far; continue; }
    const ph = Math.atan2(ey, ex), al = Math.asin(r / d), b0 = Math.floor((ph - al) / (2 * Math.PI) * A - 0.5), b1 = Math.ceil((ph + al) / (2 * Math.PI) * A - 0.5);
    for (let b = b0; b <= b1; b++) { const a = ((b % A) + A) % A; if (far > F[a]) F[a] = far; } }
  for (let a = 0; a < A; a++) { if (!(F[a] > 0)) continue; for (let k = -36; k <= 36; k++) { const q = ((a + k) % A + A) % A, v = F[a] - STO_RG_FALL * Math.abs(k); if (v > R[o + q]) R[o + q] = v; } }
}
/* once per stoPass (from the clench): her slices, their hulls, smoothed and slope-limited along the axis */
function stoRingPrep(t) {
  const G = STO_RG, hug = stoRingHug(t) * stoRingEnv(t); G.hug = hug; G.t = t; G.on = hug > 0 && gutS.body && STO_RGK.prep > 0; if (!G.on) return false;
  for (let i = 0; i < STO_RG_NS; i++) { G.pts[i].length = 0; G.disc[i].length = 0; G.cs[i] = 0; G.cy[i] = 0; G.cnt[i] = 0; }
  slvSkin(); const P = SLV_SM.P, K = SLV_SM.K, n = SLV_SM.n;
  for (let q = 0; q < n; q++) if (K[q] >= 0) stoRingAdd(P[q * 3], P[q * 3 + 1], P[q * 3 + 2], 0, true);
  for (let i = 0; i < STO_RG_NS; i++) { const c = G.cnt[i]; if (c > 0) { G.cs[i] /= c; G.cy[i] /= c; } }
  // the centre of each slice: her samples' centroid, carried on past her ends and smoothed along the axis (weighted by how much of her is there)
  { const W = new Float32Array(STO_RG_NS), S = new Float32Array(STO_RG_NS), Y = new Float32Array(STO_RG_NS); let first = -1, last = -1;
    for (let i = 0; i < STO_RG_NS; i++) { W[i] = Math.min(1, G.cnt[i] / 12); if (G.cnt[i] > 0) { if (first < 0) first = i; last = i; } }
    if (first < 0) { G.on = false; return false; }
    for (let i = 0; i < STO_RG_NS; i++) { const j = G.cnt[i] > 0 ? i : i < first ? first : i > last ? last : i; S[i] = G.cs[j]; Y[i] = G.cy[j]; }
    for (let i = first; i <= last; i++) if (!(G.cnt[i] > 0)) { let a = i - 1, b = i + 1; while (!(G.cnt[b] > 0)) b++; const f = (i - a) / (b - a); S[i] = lerp(S[a], S[b], f); Y[i] = lerp(Y[a], Y[b], f); }
    for (let it = 0; it < 4; it++) { for (let i = 0; i < STO_RG_NS; i++) { const a = Math.max(0, i - 1), b = Math.min(STO_RG_NS - 1, i + 1), wa = 0.25 * (W[a] + 0.05), wc = 0.5 * (W[i] + 0.05), wb = 0.25 * (W[b] + 0.05), ws = wa + wc + wb;
        G.cs[i] = (S[a] * wa + S[i] * wc + S[b] * wb) / ws; G.cy[i] = (Y[a] * wa + Y[i] * wc + Y[b] * wb) / ws; } S.set(G.cs); Y.set(G.cy); }
    // how much of her is in each slice, smoothed: the ring closes onto her only where she is
    for (let it = 0; it < 3; it++) { const H = W.slice(); for (let i = 0; i < STO_RG_NS; i++) W[i] = 0.25 * H[Math.max(0, i - 1)] + 0.5 * H[i] + 0.25 * H[Math.min(STO_RG_NS - 1, i + 1)]; }
    for (let i = 0; i < STO_RG_NS; i++) G.h[i] = sst(W[i] * 1.6); }
  // the tentacles that hold her (all of them but their roots, as drawn last frame): the ring goes over them, never through
  if (typeof tents !== "undefined" && tnGroup.visible) for (const T of tents) { if (!T.on || !T.mesh.visible) continue;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG) continue; let held = false; for (let j = 0; j < RG.n; j++) if (RG.w[j] > 0.5) { held = true; break; } if (!held) continue;
      for (let j = RG === T.rings ? STO_SL_TN * TN_SUB : 0; j < RG.n; j += 2) stoRingAdd(RG.c[j * 3], RG.c[j * 3 + 1], RG.c[j * 3 + 2], RG.r[j] + 0.01, false); } }
  // the lens and the line from it to her face: a window the ring stays out of (each point eased toward the slice's centre as the slice
  // leaves the lens, so the hull grows and shrinks with it smoothly)
  if (gutS.lensIn) { const cp = cam.position, lu = (cp.x - STO.x) * away.x + (cp.z - STO.z) * away.z, ls = (cp.x - STO.x) * side.x + (cp.z - STO.z) * side.z, ly = cp.y - STO.y;
    for (let i = 0; i < STO_RG_NS; i++) { const u = STO_RG_UMIN + i * STO_RG_DU, w = 1 - sst(Math.abs(u - lu) / STO_RG_LENSU); if (w <= 0 || !(G.cnt[i] > 0 || G.h[i] > 0)) continue;
      stoRingPts(i, lerp(G.cs[i], ls, w), lerp(G.cy[i], ly, w), STO_RG_LENS * w, false); }
    if (stoEye.on) { const E = stoEye, N = Math.ceil(E.len / 0.03);
      for (let k = 0; k <= N; k++) { const f = k / N; stoRingAdd(E.c.x + E.d.x * E.len * f, E.c.y + E.d.y * E.len * f, E.c.z + E.d.z * E.len * f, STO_RG_EYE, false); } } }
  for (let i = 0; i < STO_RG_NS; i++) stoRingOutline(i);
  // along the axis: the hull may not fall away faster than STO_RG_SLOPE (forward and back passes), so a limb's end is a shoulder
  const R = G.rho, A = STO_RG_NA, dr = STO_RG_SLOPE * STO_RG_DU;
  for (let a = 0; a < A; a++) { for (let i = 1; i < STO_RG_NS; i++) { const v = R[(i - 1) * A + a] - dr; if (v > R[i * A + a] && G.h[i] > 0) R[i * A + a] = v; }
    for (let i = STO_RG_NS - 2; i >= 0; i--) { const v = R[(i + 1) * A + a] - dr; if (v > R[i * A + a] && G.h[i] > 0) R[i * A + a] = v; } }
  return true;
}
/* the post pass: every fine vertex of the stomach (WS, as stoPass left it) taken in by the rings */
function stoRingLook(i0, f, th) {                                           // the hull's radius at slice i0 + f, bearing th (round that slice's centre)
  const A = STO_RG_NA, R = STO_RG.rho, fa = ((th < 0 ? th + 2 * Math.PI : th) / (2 * Math.PI)) * A - 0.5 + A, a0 = Math.floor(fa) % A, a1 = (a0 + 1) % A, g = fa - Math.floor(fa);
  return lerp(lerp(R[i0 * A + a0], R[i0 * A + a1], g), lerp(R[(i0 + 1) * A + a0], R[(i0 + 1) * A + a1], g), f);
}
function stoRingApply(t) {
  const W = stoWall, WS = W.WS, rows = W.rowsF, cols = W.colsF, NW = stoF.NW, G = STO_RG, env = stoRingEnv(t);
  STO_RGW.fill(0); STO_RGS.fill(0); STO_RGM.fill(0); if (env <= 0 || STO_RGK.off) return;
  const hold = stoHoldAt(t), D = STO_RG_D * env * (0.7 + 0.3 * hold), gap = stoRingGap(t), on = G.on && G.t === t, py = poolYAt(t), sX = STO.x, sY = STO.y, sZ = STO.z;
  const cp = GUT_REST.lens || cam.position, lens = gutS.lensIn || !!GUT_REST.lens;
  const base = W.base, sc = stomach.scale;
  const her = gutS.body && BP.t !== null, hp = her ? R.pelvis.getWorldPosition(_rgHP) : null;
  for (let r = 0; r < rows; r++) { const lat = 1 - r / (rows - 1), top = 1 - sm(STO_RG_TOP[0], STO_RG_TOP[1], lat);
    for (let c = 0; c < cols; c++) { const vi = r * cols + c; if (NW[vi] > 0 || top <= 0) continue;
      // the ring is laid on the wall's REST place (the chamber's ellipsoid: convex, so round any point inside it the bearings of its
      // vertices keep their order, and a ring laid by them never folds); what it does is applied to the wall as stoPass left it
      const o = vi * 3, bx = base[o] * sc.x, by = base[o + 1] * sc.y, bz = base[o + 2] * sc.z, ur = bx * away.x + bz * away.z, sr = bx * side.x + bz * side.z;
      let pr = stoRingProf(stoRingOff(t, ur)) * top; if (pr <= 0) continue;
      STO_RGS[vi] = pr * env * (0.75 + 0.25 * hold);                     // (the ring's muscle shows dark: 12a's shading)
      const x = WS[o], y = WS[o + 1], z = WS[o + 2], dx = x - sX, dz = z - sZ, u = dx * away.x + dz * away.z, s = dx * side.x + dz * side.z, yy = y - sY;
      const lx = x - cp.x, ly = y - cp.y, lz = z - cp.z, dl = lens ? Math.sqrt(lx * lx + ly * ly + lz * lz) : 9; if (dl < 0.75) pr *= sst((dl - 0.3) / 0.45);   // (never closing over the lens)
      const wet = sm(py + STO_RG_POOL[0], py + STO_RG_POOL[1], y), wetF = sm(py + STO_RG_POOLF[0], py + STO_RG_POOLF[1], y);   // (the hug not below the acid; the waist fading out down to the floor: the floor and the remains on it stay)
      let h = 0, fi = 0, i0 = 0, f = 0, gs = 0, gy = 0;
      if (on) { fi = clamp((ur - STO_RG_UMIN) / STO_RG_DU, 0, STO_RG_NS - 1.001); i0 = Math.floor(fi); f = fi - i0; h = lerp(G.h[i0], G.h[i0 + 1], f); gs = lerp(G.cs[i0], G.cs[i0 + 1], f); gy = lerp(G.cy[i0], G.cy[i0 + 1], f); }
      // the waist: in toward the ring's middle, the chamber's axis  (not where she is: there the ring closes onto her instead)
      let k0 = 1 - D * pr * wetF * (1 - h) * STO_RGK.free;
      if (her && k0 < 1 && (x - hp.x) ** 2 + (y - hp.y) ** 2 + (z - hp.z) ** 2 < 2.6) {   // (near her: in by no more than 0.6 of (its distance to her less 8 cm): the ring passes round her, never into her)
        const rr = Math.hypot(s, yy), dmax = Math.max(0, 0.6 * (bodySD(x, y, z) - 0.08)); if ((1 - k0) * rr > dmax) k0 = 1 - dmax / Math.max(rr, 1e-4); }
      const es = 0, ey = 0; let nu = u, ns = es + (s - es) * k0, ny = ey + (yy - ey) * k0;
      const fu = nu, fs = ns, fy = ny;
      if (h > 0) {                                                         // and onto her: her outline + the gap, round her own centre, by the rest bearing
        const th = Math.atan2(by - gy, sr - gs), rh = stoRingLook(i0, f, th);
        if (rh > 0) { const hw = pr * G.hug * h * wet * STO_RGK.hug, R = rh + gap; ns = lerp(ns, gs + Math.cos(th) * R, hw); ny = lerp(ny, gy + Math.sin(th) * R, hw); STO_RGW[vi] = hw;
          const px = ns - gs, pz = ny - gy, q = Math.hypot(px, pz), m = stoRingLook(i0, f, Math.atan2(pz, px)) + STO_RG_GMIN;   // (never in past her outline)
          if (q < m && q > 1e-5) { const e = sm(0, 0.5, hw); ns = lerp(ns, gs + px * m / q, e); ny = lerp(ny, gy + pz * m / q, e); } } }   // (only as far as the ring holds it: elsewhere it is stoPass's wall, already off her)
      WS[o] = sX + fu * away.x + fs * side.x; WS[o + 1] = sY + fy; WS[o + 2] = sZ + fu * away.z + fs * side.z;   // the waist now; the hug below, limited
      const du = nu - fu, ds = ns - fs, dy2 = ny - fy; STO_RGD[o] = du * away.x + ds * side.x; STO_RGD[o + 1] = dy2; STO_RGD[o + 2] = du * away.z + ds * side.z; STO_RGM[vi] = Math.hypot(STO_RGD[o], dy2, STO_RGD[o + 2]); } }
  // the hug, limited over the wall: a vertex may come in no further than its neighbours + STO_RG_HSL x the distance to them (a min-plus
  // dilation of how far each is moved, sweeps both ways along rows and columns), so where the ring's hold rises or the acid cuts it off,
  // the wall comes onto her as a slope it can carry, never a fold
  const M = STO_RGM, L = STO_RGL, per = cols - 1, DD = STO_RGD, T = _rgT;
  for (let it = 0; it < STO_RG_SMI; it++) {                                  // the displacement smoothed over the wall first (a [1 2 1] blur each way): neighbours move alike
    T.set(DD); for (let r = 1; r < rows - 1; r++) for (let c = 0; c < per; c++) { const v = r * cols + c, l = r * cols + (c + per - 1) % per, rr = r * cols + (c + 1) % per, u = v - cols, d = v + cols;
      if (!(M[v] > 0 || M[l] > 0 || M[rr] > 0 || M[u] > 0 || M[d] > 0)) continue;
      for (let k = 0; k < 3; k++) DD[v * 3 + k] = 0.5 * T[v * 3 + k] + 0.125 * (T[l * 3 + k] + T[rr * 3 + k] + T[u * 3 + k] + T[d * 3 + k]); }
    for (let v = 0; v < W.nF; v++) { const nw = NW[v]; if (nw > 0) { DD[v * 3] = DD[v * 3 + 1] = DD[v * 3 + 2] = 0; } } }
  for (let v = 0; v < W.nF; v++) { const o = v * 3, m = Math.hypot(DD[o], DD[o + 1], DD[o + 2]); STO_RGW[v] = M[v] > 1e-6 ? STO_RGW[v] * Math.min(1, m / M[v]) : 0; M[v] = m; }
  L.set(M);
  const ed = (a, b) => Math.hypot(WS[a * 3] - WS[b * 3], WS[a * 3 + 1] - WS[b * 3 + 1], WS[a * 3 + 2] - WS[b * 3 + 2]) * STO_RG_HSL;
  for (let it = 0; it < 2; it++) {
    for (let r = 0; r < rows; r++) { const b = r * cols; for (let c = 1; c < per; c++) { const v = b + c, q = L[v - 1] + ed(v, v - 1); if (q < L[v]) L[v] = q; } for (let c = per - 2; c >= 0; c--) { const v = b + c, q = L[v + 1] + ed(v, v + 1); if (q < L[v]) L[v] = q; }
      { const v = b, w = b + per - 1, q = L[w] + ed(v, w); if (q < L[v]) L[v] = q; const q2 = L[v] + ed(v, w); if (q2 < L[w]) L[w] = q2; } }
    for (let c = 0; c < per; c++) { for (let r = 1; r < rows; r++) { const v = r * cols + c, q = L[v - cols] + ed(v, v - cols); if (q < L[v]) L[v] = q; } for (let r = rows - 2; r >= 0; r--) { const v = r * cols + c, q = L[v + cols] + ed(v, v + cols); if (q < L[v]) L[v] = q; } } }
  for (let vi = 0; vi < W.nF; vi++) { const m = M[vi]; if (!(m > 1e-6)) continue; const k = Math.min(1, L[vi] / m), o = vi * 3; STO_RGW[vi] *= k;
    WS[o] += STO_RGD[o] * k; WS[o + 1] += STO_RGD[o + 1] * k; WS[o + 2] += STO_RGD[o + 2] * k; STO_RGP[o] = WS[o]; STO_RGP[o + 1] = WS[o + 1]; STO_RGP[o + 2] = WS[o + 2]; }
  for (let r = 0; r < rows; r++) { const a = r * cols, b = a + per; STO_RGW[b] = STO_RGW[a]; WS[b * 3] = WS[a * 3]; WS[b * 3 + 1] = WS[a * 3 + 1]; WS[b * 3 + 2] = WS[a * 3 + 2]; }   // (the seam's twin)
}
window.__stoRing = { K: STO_RGK, G: STO_RG, W: STO_RGW, P: STO_RGP, off: stoRingOff, prof: stoRingProf, hug: stoRingHug, env: stoRingEnv, on: stoRingOn, SM: SLV_SM, skin: slvSkin, wall: stoWall, away, side, STO };   // (R&D measuring scripts)
