/* ---------- the stomach's seal: the chamber vacuum-sealed round her in each crushing hold of the clench ----------
   Through the clench the tentacles hold her up in the middle of the chamber, curled tight in each hold (10b `stoCurl`), so the chamber's
   centre (STO, where every spoke of its wall starts) lies inside her: every spoke of the wall meets her, and the radial wall can come in
   onto ALL of her (a star-shaped bundle), not just the side of her away from the centre.
   `stoSealPrep(t)` (once per stoPass) bins her DRAWN surface (12a1's skinned samples, read-only: `slvSkin`, `SLV_SM`) and the tentacles'
   drawn rings on her (`STO_CR`, 12a) by the stomach's own spoke grid (`stoParam`): per fine vertex, the farthest of her on its spoke (+ a
   neighbourhood), closed (dents narrower than ~2 spokes bridged), draped (min-plus: where nothing of her is, the wall rises away from her
   outline at STO_SL_RISE per spoke, so it never steps) and rounded ([1 2 1] blurs that never come in past her) -> STO_SE (radius from STO).
   stoPass then brings each vertex to STO_SE + the gap (`stoSealGap`: tonic STO_SL_GT between holds, STO_SL_GH at a hold) by the seal's
   weight (`stoSealAt`: on from the clench, off over 0.7 s as the acid rises, T_RISE; nothing below the acid, so the pool and the floor stay as they were; not
   the neck), and its clamp holds the wall at STO_SE + STO_SL_MIN instead of her padded proxy + STO_MG where the seal is on.
   The lens keeps its pocket and the line to her face its window (stoPass, as before). Pure function of the pose and the tentacles
   as drawn (seek-safe). */
const STO_SL_TN = 5, STO_SL_LQ = 0.3, STO_SL_EM = 0.12, STO_SL_ES = 0.05, STO_SL_FAR = 0.75, STO_SL_GT = MAW_LO ? 0.034 : 0.026, STO_SL_GH = MAW_LO ? 0.016 : 0.008, STO_SL_MIN = MAW_LO ? 0.008 : 0.004, STO_SL_RISE = 0.05, STO_SL_D = 7;
const STO_SL_FALL = 0.04, STO_SL_WB = 0.12, STO_SL_WR = 0.16, STO_SL_WX = 1.35, STO_SL_W0 = 0.75, STO_SL_WS = 1.1;   // the window: how far short of her face its centre is, its half-height there (m), wider across, the rim's start and width (x its size)
const STO_ST = new Float32Array(stoWall.nF), STO_SE = new Float32Array(stoWall.nF), STO_SQ = new Float32Array(stoWall.nF), STO_SX = new Float32Array(stoWall.nF), STO_SW = new Float32Array(stoWall.nF);
/* STO_SEAL_ON: R&D, not yet clean (see docs: the tunnel to the lens and the tentacles' sheaths still fold into shards, and the tentacles
   are squeezed flat between the seal and her proxy); false leaves the stomach's wall as it was (the curl staging, 10b, stays) */
const STO_SEAL_ON = false;
const STO_SL = { on: false, t: null, a: 0, SE: STO_SE, SW: STO_SW, SX: STO_SX };
const _ssP = new V();
/* the seal's weight in time (0..1): comes on over the first hold of the clench, off as she goes still */
const stoSealAt = (t) => sst((t - tsto(T_CLENCH, 0.15)) / 1.1) * (1 - sst((t - T_RISE) / 0.7));   // (it lets go of her as the acid floods in)
/* the gap it brings the wall to off her drawn surface at a row of latitude lat: tonic between the holds, sealed at a hold */
const stoSealGap = (t, lat) => lerp(STO_SL_GT, STO_SL_GH, stoPulse(t, lat) * stoCrushEnv(t));
function stoSealPrep(t) {
  const a = stoSealAt(t); STO_SL.a = a; STO_SL.on = a > 0 && gutS.body; STO_SL.t = t; if (!STO_SL.on) return false;
  const W = stoWall, rows = W.rowsF, cols = W.colsF, per = cols - 1, E = STO_SX, Q = STO_SQ, S = STO_SE, INF = 1e9, sX = STO.x, sY = STO.y, sZ = STO.z;
  E.fill(0);
  const put = (i, j, r) => { if (i < 0 || i >= rows) return; j = ((j % per) + per) % per; const v = i * cols + j; if (r > E[v]) E[v] = r; };
  // her drawn surface: each sample onto its spoke and the spokes round it (a 3 x 3 patch: no gap between spokes for an edge of her to slip through)
  slvSkin(); const P = SLV_SM.P, K = SLV_SM.K, n = SLV_SM.n;
  for (let q = 0; q < n; q++) { if (K[q] < 0) continue; const dx = P[q * 3] - sX, dy = P[q * 3 + 1] - sY, dz = P[q * 3 + 2] - sZ, r = hyp3(dx, dy, dz); if (r < 1e-4) continue;
    stoParam(dx, dy, dz, _ssP); const i0 = Math.round(_ssP.y), j0 = Math.round(_ssP.x); for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) put(i0 + di, j0 + dj, r); }
  // the tentacles that hold her (every ring of them, as drawn last frame): the seal goes over them, never through; along a span out to
  // its root the wall stands off it as a sheath (the root rides the wall, 12c, so a span never crosses it)
  if (typeof tents !== "undefined" && tnGroup.visible) for (const T of tents) { if (!T.on || !T.mesh.visible) continue;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG) continue; let held = false; for (let j = 0; j < RG.n; j++) if (RG.w[j] > 0.5) { held = true; break; } if (!held && RG === T.rings) break;
      for (let j = 0; j < RG.n; j++) { const cx = RG.c[j * 3] - sX, cy = RG.c[j * 3 + 1] - sY, cz = RG.c[j * 3 + 2] - sZ, rr = RG.r[j] + 0.02, d = hyp3(cx, cy, cz); if (d < 1e-3 || (RG === T.rings && j < STO_SL_TN * TN_SUB)) continue;   // (not its root: the root rides the wall, and a wall pushed out by the rings at its own root ran away)
        stoParam(cx, cy, cz, _ssP); const ang = Math.asin(Math.min(1, rr / Math.max(d, rr))), di = Math.ceil(ang / (Math.PI / (rows - 1))) + 1, dj = Math.ceil(ang / (2 * Math.PI / per) / Math.max(0.2, Math.sin(Math.PI * _ssP.y / (rows - 1)))) + 1;
        const i0 = Math.round(_ssP.y), j0 = Math.round(_ssP.x); for (let a1 = -di; a1 <= di; a1++) for (let b1 = -Math.min(dj, per >> 1); b1 <= Math.min(dj, per >> 1); b1++) put(i0 + a1, j0 + b1, d + rr); } } }
  for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) S[b + j] = E[b + j] > 0 ? E[b + j] : INF; }
  // closing over +-2 spokes each way (max, then min): narrow dents of her bridged; only where she is
  const mx = (src, dst, f) => { for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { let m = src[b + j]; for (let d = 1; d <= 2; d++) { m = f(m, src[b + (j + d) % per], src[b + (j - d + per) % per]); } dst[b + j] = m; } }
    for (let j = 0; j < per; j++) for (let i = 0; i < rows; i++) { let m = dst[i * cols + j]; for (let d = 1; d <= 2; d++) { if (i + d < rows) m = f(m, dst[(i + d) * cols + j]); if (i - d >= 0) m = f(m, dst[(i - d) * cols + j]); } Q[i * cols + j] = m; } };
  const fmax = (a, b, c = 0) => { const x = a >= INF ? 0 : a, y = b >= INF ? 0 : b, z = c >= INF ? 0 : c; const m = Math.max(x, y, z); return m > 0 ? m : INF; };
  mx(S, STO_SW, fmax); for (let v = 0; v < rows * cols; v++) STO_SW[v] = Q[v];
  mx(STO_SW, S, (a, b, c = INF) => Math.min(a, b, c));
  for (let v = 0; v < rows * cols; v++) { const e = E[v] > 0 ? E[v] : 0; S[v] = Q[v] >= INF ? (e > 0 ? e : INF) : Math.max(Q[v], e); }
  // the drape: where nothing of her is on a spoke, the wall rises away from her outline (min-plus), never a step
  for (let it = 0; it < 2; it++) {
    for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { let m = S[b + j]; for (let d = 1; d <= STO_SL_D; d++) { const q = Math.min(S[b + (j + d) % per], S[b + (j - d + per) % per]) + STO_SL_RISE * d * 0.8; if (q < m) m = q; } Q[b + j] = m; } }
    for (let j = 0; j < per; j++) for (let i = 0; i < rows; i++) { let m = Q[i * cols + j]; for (let d = 1; d <= STO_SL_D; d++) { if (i + d < rows) m = Math.min(m, Q[(i + d) * cols + j] + STO_SL_RISE * d); if (i - d >= 0) m = Math.min(m, Q[(i - d) * cols + j] + STO_SL_RISE * d); } S[i * cols + j] = m; } }
  // tented: whatever of her (or a coil) stands out past its neighbours is draped with a bounded fall-off (a max-minus dilation of E at
  // STO_SL_FALL a spoke), so a limb or a coil is a smooth tent in the wall, never a spike with sheer sides (those folded into shards)
  const ET = STO_ST; ET.set(E);
  for (let it = 0; it < 2; it++) {
    for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { let m = S[b + j] >= INF ? 0 : S[b + j]; for (let d = 1; d <= STO_SL_D; d++) { const q = Math.max(ET[b + (j + d) % per], ET[b + (j - d + per) % per]) - STO_SL_FALL * d; if (q > m) m = q; } Q[b + j] = S[b + j] >= INF && m <= 0 ? INF : m; } }
    for (let j = 0; j < per; j++) for (let i = 0; i < rows; i++) { const v = i * cols + j; let m = Q[v] >= INF ? 0 : Q[v]; for (let d = 1; d <= STO_SL_D; d++) { if (i + d < rows && Q[v + d * cols] < INF) m = Math.max(m, Q[v + d * cols] - STO_SL_FALL * d); if (i - d >= 0 && Q[v - d * cols] < INF) m = Math.max(m, Q[v - d * cols] - STO_SL_FALL * d); } S[v] = Q[v] >= INF && m <= 0 ? INF : m; }
    for (let v = 0; v < rows * cols; v++) if (S[v] < INF) ET[v] = Math.max(ET[v], S[v]); }   // (the second pass tents the tents: the fall-off holds across rows and columns both)
  for (let it = 0; it < 1; it++) {                                          // and rounded harder
    for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { const l = S[b + (j + per - 1) % per], c = S[b + j], r = S[b + (j + 1) % per]; Q[b + j] = l < INF && c < INF && r < INF ? 0.25 * l + 0.5 * c + 0.25 * r : c; } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) { const v = i * cols + j, u = i > 0 ? Q[v - cols] : Q[v], c = Q[v], d = i < rows - 1 ? Q[v + cols] : Q[v]; S[v] = u < INF && c < INF && d < INF ? 0.25 * u + 0.5 * c + 0.25 * d : c; }
  }
  // rounded: [1 2 1] each way, never in past her (E)
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { const l = S[b + (j + per - 1) % per], c = S[b + j], r = S[b + (j + 1) % per]; Q[b + j] = l < INF && c < INF && r < INF ? Math.max(0.25 * l + 0.5 * c + 0.25 * r, ET[b + j]) : c; } }
    for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) { const v = i * cols + j, u = i > 0 ? Q[v - cols] : Q[v], c = Q[v], d = i < rows - 1 ? Q[v + cols] : Q[v]; S[v] = u < INF && c < INF && d < INF ? Math.max(0.25 * u + 0.5 * c + 0.25 * d, ET[v]) : c; }
  }
  for (let i = 0; i < rows; i++) { S[i * cols + per] = S[i * cols]; E[i * cols + per] = E[i * cols]; }
  // per vertex weight: the seal in time, not below the acid (the floor and the pool stay), not the neck
  const py = poolYAt(t), sc = stomach.scale, base = W.base, NW = stoF.NW;
  // the window: one smooth elliptical opening in front of her face, on the spokes round the one through a point just short of her face on
  // the line from the lens; inside it the seal lets go (the wall is the chamber's there, with its own soft sight line), over a wide soft
  // rim, so the wall turns from her to the opening without a fold (the narrow window and pocket it had folded into radial shards)
  let wx = 0, wy = 0, wz = 0, ux = 0, uy = 1, uz = 0, vx = 1, vy = 0, vz = 0, wA = 0, wOn = gutS.lensIn && stoEye.len > 0.05;
  if (wOn) { const E = stoEye, back = Math.min(STO_SL_WB, 0.5 * E.len); wx = E.h.x - E.d.x * back - sX; wy = E.h.y - E.d.y * back - sY; wz = E.h.z - E.d.z * back - sZ; const wl = hyp3(wx, wy, wz) || 1; wx /= wl; wy /= wl; wz /= wl;
    ux = -wx * wy; uy = 1 - wy * wy; uz = -wz * wy; const ul = hyp3(ux, uy, uz); if (ul < 1e-3) { ux = 1; uy = 0; uz = 0; } else { ux /= ul; uy /= ul; uz /= ul; }   // (its 'up' on the sphere of spokes, and across)
    vx = wy * uz - wz * uy; vy = wz * ux - wx * uz; vz = wx * uy - wy * ux; wA = Math.atan(STO_SL_WR / Math.max(0.15, wl)); }
  for (let v = 0; v < W.nF; v++) { const bx = base[v * 3] * sc.x, by = base[v * 3 + 1] * sc.y, bz = base[v * 3 + 2] * sc.z, el = by / (hyp3(bx, by, bz) || 1), lat = 1 - ((v / cols) | 0) / (rows - 1);
    // below her the spokes down to the floor stay (the acid's floor and its rim), in a funnel from her to it; the neck stays sewn to the gullet
    const fl = sm(py + 0.03, py + 0.13, sY + el * (S[v] < INF ? S[v] : 0) - STO_SL_GT);   // (its sealed place on that spoke over the acid: so her legs and back seal too, and only her underside next to the acid skirts down to it)
    let win = 1; if (wOn) { const rl = hyp3(bx, by, bz) || 1, dx = bx / rl, dy = by / rl, dz = bz / rl, cw = dx * wx + dy * wy + dz * wz;
      if (cw > 0) { const pu = dx * ux + dy * uy + dz * uz, pv = dx * vx + dy * vy + dz * vz, e = Math.hypot(Math.atan2(pu, cw) / wA, Math.atan2(pv, cw) / (wA * STO_SL_WX)); win = sst((e - STO_SL_W0) / STO_SL_WS); } }
    STO_SW[v] = S[v] < INF && !(NW[v] > 0) ? a * fl * win * (1 - sm(0.9, 0.97, lat)) * (1 - sm(STO_SL_FAR - 0.15, STO_SL_FAR, S[v])) : 0; }   // (nor where the nearest of her is far out: there the wall is the chamber's)
  return true;
}
