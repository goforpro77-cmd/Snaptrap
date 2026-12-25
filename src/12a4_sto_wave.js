/* ---------- round 13 (session "sto13w"): the rolling stomach: the wave timeline and the squeeze it puts on her ----------
   The shared interface between the wall (12a stoPass, 12d acid, 03/17 audio; session "wall") and her (10b pose, 12c tentacles, 14
   camera; session "her"). All of it is a pure function of scene time: seek-safe.
   * STOWAVE: localStorage `snaptrap-stowave` = "waves" (default) | "classic" (exactly v34.4's stomach). Page button "Stomach: waves/classic".
   * The chamber's long axis: a straight line through the chamber from its cardia end (STO_AX.A, s = 0: the +away pole, the fundus beside
     the second mouth; the neck itself, top centre, sits at s ~ 0.48) to its far, pyloric end (STO_AX.B, s = 1: the -away pole, where her
     head lies from the clench on). Rings are planes across it, so a ring at s rolls from +away to -away: over her feet, legs, hips, chest
     and head in that order when she lies feet toward +away. stoAxisS(p) maps a world point to s (unclamped: < 0 / > 1 past the poles);
     stoAxisPt(s, out) the point on the axis at s; STO_AX.d the unit direction A -> B, STO_AX.L its length (m).
   * stoWave(t): what the wall is doing at scene time t (one shared object, memoised on t; do not keep it across calls or write to it):
       rings      [{ s, width, depth }]: each travelling ring's middle along the axis, its half-width (in s), its squeeze 0..1; only
                  the live ones (depth > 0), at most STOW_MAXR, ordered from the oldest
       exitShut   0..1 how clamped the far (pyloric) end is
       crush      0..1 how hard she is being compressed against the closed exit
       retro      0..1 the spit-back pulse (she is blasted back toward the cardia)
       churn      0..1 the rolling between the waves; churnAngle (rad) the roll so far (its exact integral: pure in t)
       clamp      0..1 the whole-chamber finale clamp
     In classic (STOWAVE false) everything is 0 and rings is empty.
   * stoSqueezeAt(t, p): the squeeze at a world point, 0 (rest) .. 1 (the wall closed onto her). The wall closes by it, and her pose pins a
     body part at p by it. Rings (by s), the crush (toward the far end), the clamp (everywhere); the churn adds a little.
   Times: every beat is keyed with tsto(T_X, d) (d in classic seconds), so both paces keep the same order; slow pace stretches it. */
/* r19 (sto19): localStorage `snaptrap-sto19` = on (default) | off (exactly v40.74's stomach wall). On: the display despike covers the whole
   chamber below the neck every frame (it ran only on a band of rows round her clamp and the lens, re-picked each frame: a row dropping in
   or out of it moved its vertex up to 0.45 m in one frame, 77.2-77.3, 84); no strain tremor on the wall at the peak of the clench (a
   13 Hz shiver: trembling is banned); the flesh lets go slowly (a muscle relaxing, STO19_WOUT) though it still closes at STO_FW; its
   slow swells roll along the chamber as bands of contraction (STO19_BK bands a length, STO19_BW rad/s, STO19_BA deep) in place of the
   whole chamber breathing in and out. */
const STO19 = (() => { try { return localStorage.getItem("snaptrap-sto19") !== "off"; } catch (e) { return true; } })();
const STO19_BANDS = (() => { try { return localStorage.getItem("snaptrap-sto19-bands") !== "off"; } catch (e) { return true; } })();   // (localStorage snaptrap-sto19-bands = on (default) | off: the rolling bands alone, under sto19)
const STO19_WOUT = 13, STO19_EYEK = 2.5, STO19_BK = 1.3, STO19_BW = 1.25, STO19_BA = 0.05;
const STOWAVE = (() => { try { return localStorage.getItem("snaptrap-stowave") !== "classic"; } catch (e) { return true; } })();
const STO_AX = (() => { const ky = STO_R.y / 1.05, A = STO.clone().addScaledVector(away, 1.2 * STO_KH).add(new V(0, 0.1 * ky, 0)), B = STO.clone().addScaledVector(away, -1.3 * STO_KH).add(new V(0, -0.18 * ky, 0));   // (scaled with the chamber: 01 STO_BIG)
  const d = B.clone().sub(A), L = d.length(); d.multiplyScalar(1 / L); return { A, B, d, L }; })();
const stoAxisS = (p) => ((p.x - STO_AX.A.x) * STO_AX.d.x + (p.y - STO_AX.A.y) * STO_AX.d.y + (p.z - STO_AX.A.z) * STO_AX.d.z) / STO_AX.L;
const stoAxisPt = (s, out) => out.copy(STO_AX.A).addScaledVector(STO_AX.d, s * STO_AX.L);
/* the rings: [anchor, d0 (classic s), anchor, d1, depth, half-width (s), stall]: it forms at the cardia end (s STOW_S0) as it starts, rolls
   on to STOW_S1 by its end and dissolves there; `stall` (0..1, or 0 for none) holds it at that s while she is crushed against the exit */
const STOW_S0 = -0.1, STOW_S1 = 1.08, STOW_MAXR = 4;
const STOW_RINGS = [
  [T_SPLASH, 0.15, T_POUND, 0.6, 0.5, 0.13, 0],       // 1: a first slow ring rolls over her: a warning
  [T_POUND, 0.3, T_POUND, 1.35, 0.7, 0.12, 0],         // 2, 3: tighter; the pounding rides on them
  [T_POUND, 0.95, T_STAB, 0.3, 0.85, 0.11, 0],
  [T_CLENCH, -0.1, T_CLENCH, 1.25, 1.0, 0.12, 0.62],    // 4: the big one: drives her into the shut exit, stalls there (the crush), she is spat back through it
  [T_FLOOD, -0.1, T_FLOOD, 0.62, 0.95, 0.12, 0],       // 5: the next one, already coming
];
/* the crush and the spit-back on ring 4: [crush on, full, off] and the retro pulse [start, peak, end], classic s after T_CLENCH */
const STOW_CR = [0.4, 0.58, 0.86], STOW_RE = [0.84, 0.92, 1.12];
const _sw = { t: null, rings: Array.from({ length: STOW_MAXR }, () => ({ s: 0, width: 0.1, depth: 0 })), live: [], exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const STOW_OUT = { rings: _sw.live, exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const stowT = (T, d) => evK(tsto(T, d));   // (round 19: the wave runs on evW, its beats with the added beats taken out: ring 4 straddles it)
const _swT = STOW_RINGS.map((r) => [stowT(r[0], r[1]), stowT(r[2], r[3])]);
const stowRise = (t, a, b) => sst((t - a) / Math.max(1e-4, b - a));
/* the churn's envelope and its rate (rad/s), and the exact integral of the rate (sst ramps: their integral in closed form) */
const STOW_CH = [stowT(T_STAB, 0.45), stowT(T_STAB, 0.95), stowT(T_CLENCH, -0.55), stowT(T_CLENCH, -0.1)], STOW_CHW = 1.05;
const sstInt = (u) => { u = clamp(u, 0, 1); return u * u * u * u * (u * (u - 3) + 2.5); };   // the integral of sst from 0 to u (u^6 - 3u^5 + 2.5u^4)
function stowChurnAngle(t) { const [a, b, c, d] = STOW_CH; if (t <= a) return 0;
  let I = (b - a) * sstInt((t - a) / (b - a));                                 // ramp up
  if (t > b) I += Math.min(t, c) - b;                                           // full
  if (t > c) I += (d - c) * ((Math.min(t, d) - c) / (d - c) - sstInt((t - c) / (d - c)));   // ramp down
  return STOW_CHW * I; }
function stoWave(t) {
  if (_sw.t === t) return STOW_OUT; _sw.t = t; t = evW(t);
  const O = STOW_OUT, L = _sw.live; L.length = 0;
  O.exitShut = O.crush = O.retro = O.churn = O.churnAngle = O.clamp = 0;
  if (!STOWAVE) return O;
  const c0 = T_CLENCH, cr = stowRise(t, stowT(c0, STOW_CR[0]), stowT(c0, STOW_CR[1])) * (1 - stowRise(t, stowT(c0, STOW_CR[2] - 0.04), stowT(c0, STOW_CR[2] + 0.04)));
  const re = stowRise(t, stowT(c0, STOW_RE[0]), stowT(c0, STOW_RE[1])) * (1 - stowRise(t, stowT(c0, STOW_RE[1]), stowT(c0, STOW_RE[2])));
  O.crush = cr; O.retro = re;
  for (let k = 0; k < STOW_RINGS.length && L.length < STOW_MAXR; k++) { const R = STOW_RINGS[k], [a, b] = _swT[k]; if (t <= a || t >= b) continue;
    const u = (t - a) / (b - a); let depth = R[4] * sst(u / 0.16) * (1 - sst((u - 0.86) / 0.14)), s;
    if (R[6] > 0) {                                                             // the drive: rolls to the stall by the crush, holds, then on past once she is spat back
      const tS = stowT(c0, STOW_CR[1]), tG = stowT(c0, STOW_RE[1]), sA = clamp((t - a) / (tS - a), 0, 1), sB = clamp((t - tG) / (b - tG), 0, 1);
      s = t < tS ? lerp(STOW_S0, R[6], 0.35 * sA + 0.65 * sst(sA)) : t < tG ? R[6] : lerp(R[6], STOW_S1, sst(sB));
      depth *= 1 - 0.55 * re;                                                   // (it gives as the pressure blasts her back through it)
    } else s = lerp(STOW_S0, STOW_S1, 0.6 * u + 0.4 * u * u * (3 - 2 * u));
    if (depth <= 1e-4) continue;
    const g = _sw.rings[L.length]; g.s = s; g.width = R[5]; g.depth = depth; L.push(g); }
  O.exitShut = stowRise(t, stowT(c0, -0.35), stowT(c0, 0.25)) * (1 - 0.4 * stowRise(t, stowT(T_FLOOD, 0.1), stowT(T_FLOOD, 0.4)));
  O.churn = stowRise(t, STOW_CH[0], STOW_CH[1]) * (1 - stowRise(t, STOW_CH[2], STOW_CH[3]));
  O.churnAngle = stowChurnAngle(t);
  O.clamp = stowRise(t, stowT(T_FLOOD, 0.35), stowT(T_RISE, 0.3)) * (1 - 0.35 * stowRise(t, stowT(T_STILL, 0.3), stowT(T_BLACK, -0.1)));
  O.exitShut = Math.max(O.exitShut, O.clamp);
  return O;
}
/* one ring's squeeze at axis place s: a flat top a third of its half-width, a smootherstep shoulder over the rest */
const stowRingProf = (s, g) => { const a = Math.abs(s - g.s) / g.width; return a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67); };
function stoSqueezeAt(t, p) {
  if (!STOWAVE) return 0;
  const W = stoWave(t), s = stoAxisS(p); let q = 0;
  for (const g of W.rings) { const v = g.depth * stowRingProf(s, g); if (v > q) q = v; }
  q = Math.max(q, W.crush * sst((s - 0.35) / 0.4), W.clamp, 0.18 * W.churn);
  return q > 1 ? 1 : q;
}
/* ---------- the wall (12a stoPass calls stoWaveApply in place of 12a3's rings when STOWAVE) ----------
   One continuous wall: stoPass's wrap (a separate drape round her trunk and thighs, which read as a second shell in the X-ray section) is
   off; the squeeze comes only from here, on the wall as stoPass left it, before the flesh's spring. Each wall point moves only within its
   own slice across the axis (its s is kept), in toward the slice's centre along its own bearing: per slice the wall stays a closed curve
   round the centre (a radial graph), and slices never cross, so however deep a ring closes, the wall cannot fold through itself.
   Where she is in a slice its centre is on her (her proxy's middle there) and the target is her outline as seen from it (bodyRayExit, +
   STW_GAP), tented across bearings and along the axis so a limb is a tent, never a spike: the ring closes onto her all round, whatever
   part of her it is over. Elsewhere a ring closes to STW_RMIN round the axis: a waist. The exit (the far pole) puckers shut by exitShut.
   Not below the acid (the floor and the pool's rim stay), not the neck's rows, never across the lens. */
const STW_DS = 0.025, STW_SA = -0.2, STW_NS = Math.round(1.45 / STW_DS) + 1, STW_NA = 48, STW_GAP = MAW_LO ? 0.06 : 0.05, STW_RMIN = 0.2, STW_FALL = 0.055, STW_SLOPE = 0.045, STW_ROLL = 2.4;
const STW_RH = new Float32Array(STW_NS * STW_NA), STW_TMP = new Float32Array(STW_NS * STW_NA), STW_C = new Float32Array(STW_NS * 3), STW_CW = new Float32Array(STW_NS * 4), STW_Q = new Float32Array(STW_NS), STW_PR = new Float32Array(STW_NS);
const STW_E1 = new V(0, 1, 0).addScaledVector(STO_AX.d, -STO_AX.d.y).normalize(), STW_E2 = new V().crossVectors(STO_AX.d, STW_E1).normalize();
const STW = { t: null, her: false, n: 0 };
const _stwA = new V(), _stwP = new V();
/* the squeeze along the axis alone (no point): the rings, the crush toward the exit, the clamp, a little of the churn (as stoSqueezeAt) */
function stwSqueezeS(W, s) { let q = 0; for (const g of W.rings) { const v = g.depth * stowRingProf(s, g); if (v > q) q = v; }
  return Math.min(1, Math.max(q, W.crush * sst((s - 0.35) / 0.4), W.clamp, 0.18 * W.churn)); }
/* the cage's own share (12a stoGoals, k is the radius factor of a node of rest bearing b): the churn grinds lobes round the axis; the
   clamp shrinks the whole chamber a little (the fine pass brings it the rest of the way onto her) */
function stoWaveCage(t, bx, by, bz, lat) { const W = stoWave(t); if (W.churn <= 0) return 0;
  const u = bx * STW_E1.x + by * STW_E1.y + bz * STW_E1.z, v = bx * STW_E2.x + by * STW_E2.y + bz * STW_E2.z, ph = Math.atan2(v, u), a = bx * STO_AX.d.x + bz * STO_AX.d.z;
  return 0.075 * W.churn * Math.pow(0.5 + 0.5 * Math.sin(2 * ph + 1.3 * W.churnAngle + 2.5 * a), 2) ; }   // (the clamp is the fine pass's alone: a cage shrink knew nothing of the tentacles and drove the wall through them)
/* her per slice: the middle of her proxy there (sampled along every capsule) and her outline round it, for the slices any squeeze is on */
function stwPrep(t, W) {
  const NS = STW_NS, NA = STW_NA, C = STW_C, CW = STW_CW, PR = STW_PR, RH = STW_RH, Q = STW_Q;
  CW.fill(0); RH.fill(0); STW.her = gutS.body && BP.t !== null; STW.t = t;
  for (let i = 0; i < NS; i++) { const si = STW_SA + i * STW_DS; Q[i] = Math.max(stwSqueezeS(W, si), W.exitShut * sst((si - 0.88) / 0.1)); }   // (the exit's pucker too: her hand at the exit holds it off)
  if (!STW.her) { PR.fill(0); return; }
  const A = BP.a, B = BP.b;
  for (let i = 0, o = 0; i < BP.n; i++, o += 3) { const ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az, L = hyp3(bx, by, bz), m = Math.max(1, Math.ceil(L / 0.03)), w = BP.r[i] * BP.r[i];
    for (let k = 0; k <= m; k++) { const f = k / m; _stwP.set(ax + bx * f, ay + by * f, az + bz * f); const fi = (stoAxisS(_stwP) - STW_SA) / STW_DS, j = Math.round(fi); if (j < 0 || j >= NS) continue;
      CW[j * 4] += _stwP.x * w; CW[j * 4 + 1] += _stwP.y * w; CW[j * 4 + 2] += _stwP.z * w; CW[j * 4 + 3] += w; } }
  // presence and the middle, smoothed along the axis ([1 2 1] three times), so the centre glides from slice to slice
  for (let it = 0; it < 3; it++) { STW_TMP.set(CW.subarray(0, NS * 4)); for (let j = 0; j < NS; j++) for (let c = 0; c < 4; c++) { const l = j > 0 ? STW_TMP[(j - 1) * 4 + c] : 0, r = j < NS - 1 ? STW_TMP[(j + 1) * 4 + c] : 0; CW[j * 4 + c] = 0.25 * l + 0.5 * STW_TMP[j * 4 + c] + 0.25 * r; } }
  let wmax = 0; for (let j = 0; j < NS; j++) wmax = Math.max(wmax, CW[j * 4 + 3]);
  for (let j = 0; j < NS; j++) { const w = CW[j * 4 + 3], p = wmax > 0 ? sst(w / (0.15 * wmax)) : 0; PR[j] = p; stoAxisPt(STW_SA + j * STW_DS, _stwA);
    if (w > 1e-9) { _stwP.set(CW[j * 4] / w, CW[j * 4 + 1] / w, CW[j * 4 + 2] / w); _stwP.addScaledVector(STO_AX.d, -(_stwP.clone().sub(_stwA).dot(STO_AX.d))); _stwA.lerp(_stwP, p); }
    C[j * 3] = _stwA.x; C[j * 3 + 1] = _stwA.y; C[j * 3 + 2] = _stwA.z; }
  // her outline round each centre where a squeeze is on and she is there
  for (let j = 0; j < NS; j++) { if (Q[j] <= 0.002) continue; const cx = C[j * 3], cy = C[j * 3 + 1], cz = C[j * 3 + 2];   // (wherever a squeeze is on: a hand alone in a slice still holds the wall off)
    for (let a = 0; a < NA; a++) { const th = 2 * Math.PI * a / NA, c = Math.cos(th), s = Math.sin(th), dx = STW_E1.x * c + STW_E2.x * s, dy = STW_E1.y * c + STW_E2.y * s, dz = STW_E1.z * c + STW_E2.z * s;
      RH[j * NA + a] = bodyRayExit(cx, cy, cz, dx, dy, dz, STW_GAP, 3, 0, STO_PAD, STO_TPAD); } }
  // the tentacles (every drawn ring, as last drawn, roots too: the squeeze only ever brings the wall in, so a root's tent holds it where it is and cannot run away): the
  // ring closes over them as a sheath, never through, in every slice a squeeze is on
  if (typeof tents !== "undefined" && tnGroup.visible) for (const T of tents) { if (!T.on || !T.mesh.visible) continue;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG) continue;
      for (let q = 0; q < RG.n; q++) { _stwP.set(RG.c[q * 3], RG.c[q * 3 + 1], RG.c[q * 3 + 2]); const rr = RG.r[q] + STW_GAP * 1.2, sq = stoAxisS(_stwP), jc = (sq - STW_SA) / STW_DS, dj = Math.ceil(rr / (STW_DS * STO_AX.L));
        for (let j = Math.max(0, Math.floor(jc) - dj); j <= Math.min(NS - 1, Math.ceil(jc) + dj); j++) { if (Q[j] <= 0.002) continue;
          const vx = _stwP.x - C[j * 3], vy = _stwP.y - C[j * 3 + 1], vz = _stwP.z - C[j * 3 + 2], al = vx * STO_AX.d.x + vy * STO_AX.d.y + vz * STO_AX.d.z, ra = Math.sqrt(Math.max(0, rr * rr - al * al)); if (ra <= 0) continue;
          const px = vx - STO_AX.d.x * al, py = vy - STO_AX.d.y * al, pz = vz - STO_AX.d.z * al, d = hyp3(px, py, pz), u = px * STW_E1.x + py * STW_E1.y + pz * STW_E1.z, w = px * STW_E2.x + py * STW_E2.y + pz * STW_E2.z;
          const th = Math.atan2(w, u), hw = d > ra ? Math.asin(ra / d) : Math.PI, n = Math.min(NA >> 1, Math.ceil(hw / (2 * Math.PI / NA)) + 1), a0 = Math.round(th / (2 * Math.PI) * NA);
          for (let k = -n; k <= n; k++) { const a = ((a0 + k) % NA + NA) % NA; if (d + ra > RH[j * NA + a]) RH[j * NA + a] = d + ra; } } } } }
  // tented across the bearings (max-minus: a limb stands out as a tent) and along the axis (her ends as a shoulder, never a step)
  for (let j = 0; j < NS; j++) { const b = j * NA; for (let a = 0; a < NA; a++) { let m = RH[b + a]; for (let d = 1; d <= 8; d++) m = Math.max(m, RH[b + (a + d) % NA] - STW_FALL * d, RH[b + (a - d + NA) % NA] - STW_FALL * d); STW_TMP[b + a] = m; } }
  for (let j = 0; j < NS; j++) for (let a = 0; a < NA; a++) { let m = STW_TMP[j * NA + a]; for (let d = 1; d <= 5; d++) { if (j + d < NS) m = Math.max(m, STW_TMP[(j + d) * NA + a] - STW_SLOPE * d); if (j - d >= 0) m = Math.max(m, STW_TMP[(j - d) * NA + a] - STW_SLOPE * d); } RH[j * NA + a] = m; }
}
function stoWaveApply(t, near) {
  const Wv = stoWave(t), Wl = stoWall, WS = Wl.WS, NW = stoF.NW, n = Wl.nF, NS = STW_NS, NA = STW_NA, C = STW_C, RH = STW_RH;
  STO_RGW.fill(0); STO_RGS.fill(0); STO_RGM.fill(0);
  if (!(Wv.rings.length || Wv.crush > 0 || Wv.clamp > 0 || Wv.churn > 0 || Wv.exitShut > 0)) { STW.n = 0; return; }
  stwPrep(t, Wv);
  const py = poolYAt(t), cp = GUT_REST.lens || cam.position, lens = gutS.lensIn || !!GUT_REST.lens, dX = STO_AX.d.x, dY = STO_AX.d.y, dZ = STO_AX.d.z, aX = STO_AX.A.x, aY = STO_AX.A.y, aZ = STO_AX.A.z, L = STO_AX.L;
  let moved = 0;
  for (let vi = 0; vi < n; vi++) { if (NW[vi] > 0) continue;
    const o = vi * 3, x = WS[o], y = WS[o + 1], z = WS[o + 2], s = ((x - aX) * dX + (y - aY) * dY + (z - aZ) * dZ) / L;
    let rq = 0; for (const g of Wv.rings) { const v = g.depth * stowRingProf(s, g); if (v > rq) rq = v; }
    let q = Math.min(1, Math.max(rq, Wv.crush * sst((s - 0.35) / 0.4), Wv.clamp, 0.18 * Wv.churn));
    const qx = Wv.exitShut * sst((s - 0.88) / 0.1);                            // the exit: the far pole puckers shut round the axis
    if (q <= 0 && qx <= 0) continue;
    const wet = sm(py - 0.01, py + 0.1, y); q *= wet;                         // (not below the acid: the floor and the pool's rim stay; in over the first 10 cm above it)
    if (lens) { const dl = hyp3(x - cp.x, y - cp.y, z - cp.z); if (dl < 0.8) q *= sst((dl - 0.32) / 0.48); }   // (never closing over the lens)
    STO_RGS[vi] = Math.min(1, rq * wet * 1.1);                                 // (a ring's muscle shows dark: 12a's shading)
    const fi = clamp((s - STW_SA) / STW_DS, 0, NS - 1.001), j0 = Math.floor(fi), f = fi - j0, j1 = j0 + 1;
    const cx = C[j0 * 3] + (C[j1 * 3] - C[j0 * 3]) * f, cy = C[j0 * 3 + 1] + (C[j1 * 3 + 1] - C[j0 * 3 + 1]) * f, cz = C[j0 * 3 + 2] + (C[j1 * 3 + 2] - C[j0 * 3 + 2]) * f;
    let vx = x - cx, vy = y - cy, vz = z - cz; const al = vx * dX + vy * dY + vz * dZ; vx -= dX * al; vy -= dY * al; vz -= dZ * al;   // (in its own slice)
    const r = hyp3(vx, vy, vz); if (r < 1e-4) continue;
    let tg = STW_RMIN, hh = 0;
    if (STW.her) { const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w2 = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, fa = ((Math.atan2(w2, u) / (2 * Math.PI) + 1) % 1) * NA, a0 = Math.floor(fa) % NA, a1 = (a0 + 1) % NA, g = fa - Math.floor(fa);
      const h = (RH[j0 * NA + a0] * (1 - g) + RH[j0 * NA + a1] * g) * (1 - f) + (RH[j1 * NA + a0] * (1 - g) + RH[j1 * NA + a1] * g) * f; hh = h; if (h > tg) tg = h; }
    let rn = r - q * Math.max(0, r - tg);
    if (qx > 0) rn = Math.min(rn, r - qx * Math.max(0, r - Math.max(0.03, hh)));   // (shut, but never through her)
    if (rn >= r - 1e-5) continue;
    const k = rn / r, nx = cx + dX * al + vx * k, ny = cy + dY * al + vy * k, nz = cz + dZ * al + vz * k;
    if (lens) { const d1 = hyp3(nx - cp.x, ny - cp.y, nz - cp.z); if (d1 < 0.45 && d1 < hyp3(x - cp.x, y - cp.y, z - cp.z)) continue; }   // (never in toward the lens: it closed to 4 cm of it in the finale)
    WS[o] = nx; WS[o + 1] = ny; WS[o + 2] = nz; moved++;
    if (STW.her) { _stwP.set(WS[o], WS[o + 1], WS[o + 2]); if (bodySD(_stwP.x, _stwP.y, _stwP.z) < STW_GAP * 0.9) { bodyPushOut(_stwP, STW_GAP * 0.9); WS[o] = _stwP.x; WS[o + 1] = _stwP.y; WS[o + 2] = _stwP.z; } }   // (a corner of her the bearings missed)
  }
  STW.n = moved;
}
/* (v35) a point (arr at o) that moves after the wall was fitted this frame (the tentacles, 12c: their wall test looks for triangles by
   bearing from STO, and the rings move the wall's vertices along their slices, so the nearest triangle can sit in a cell it never looks at):
   in its slice, no further from the slice's centre than the fitted outline there (RH: her proxy + STW_GAP, and the tentacles' own tents)
   less m, as far as a squeeze is on there. Returns true if it moved */
function stwClampIn(arr, o, m) {
  if (!STOWAVE || !STW.her || STW.n === 0) return false;
  _stwP.set(arr[o], arr[o + 1], arr[o + 2]); const s = stoAxisS(_stwP), fi = (s - STW_SA) / STW_DS; if (fi < 0 || fi > STW_NS - 1.001) return false;
  const j0 = Math.floor(fi), f = fi - j0, j1 = j0 + 1, q = STW_Q[j0] * (1 - f) + STW_Q[j1] * f; if (q <= 0.05) return false;
  const C = STW_C, NA = STW_NA, RH = STW_RH, dX = STO_AX.d.x, dY = STO_AX.d.y, dZ = STO_AX.d.z;
  const cx = C[j0 * 3] + (C[j1 * 3] - C[j0 * 3]) * f, cy = C[j0 * 3 + 1] + (C[j1 * 3 + 1] - C[j0 * 3 + 1]) * f, cz = C[j0 * 3 + 2] + (C[j1 * 3 + 2] - C[j0 * 3 + 2]) * f;
  let vx = arr[o] - cx, vy = arr[o + 1] - cy, vz = arr[o + 2] - cz; const al = vx * dX + vy * dY + vz * dZ; vx -= dX * al; vy -= dY * al; vz -= dZ * al;
  const r = hyp3(vx, vy, vz); if (r < 1e-4) return false;
  const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w2 = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, fa = ((Math.atan2(w2, u) / (2 * Math.PI) + 1) % 1) * NA, a0 = Math.floor(fa) % NA, a1 = (a0 + 1) % NA, g = fa - Math.floor(fa);
  const h = (RH[j0 * NA + a0] * (1 - g) + RH[j0 * NA + a1] * g) * (1 - f) + (RH[j1 * NA + a0] * (1 - g) + RH[j1 * NA + a1] * g) * f, lim = Math.max(0.03, Math.max(h, STW_RMIN) - m);
  if (r <= lim) return false; const k = 1 - Math.min(1, q * 1.5) * (1 - lim / r);
  arr[o] = cx + dX * al + vx * k; arr[o + 1] = cy + dY * al + vy * k; arr[o + 2] = cz + dZ * al + vz * k; return true;
}
/* the stomach's churn bed (03 update, 17_game): how hard it works her now: the rings at her middle, the crush, the clamp, the churn */
const _swH = new V();
function stowAudio(t) { if (!STOWAVE || !gutS.body) return 0; const W = stoWave(t); R.pelvis.getWorldPosition(_swH); return Math.min(1, Math.max(stoSqueezeAt(t, _swH) * 0.85, W.crush, 0.6 * W.churn, 0.7 * W.clamp, W.retro)); }
