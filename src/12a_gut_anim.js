/* ---------- the swallow: peristalsis down the gullet, the walls closing round her, the stomach breathing, folding, crushing and
   clenching, the pool rippling where she moves and where its bubbles burst, the two sphincters, the gut light.
   All of the flesh is the soft body of 07b_softbody.js: this file states what the creature is trying to do (the goals of each
   wall's cage) and skins / sculpts / clamps the fine grids; how the walls get there (lag, overshoot, wobble, the bulge round her,
   the squeeze back) is the simulation's. ---------- */
const GUL_FBOLD = (() => { try { return localStorage.getItem("snaptrap-bold-gul") !== "classic"; } catch (e) { return true; } })();   // (round 16, b16g: BOLD_GUL, read here: 12a5 loads after this)
const GUL_MG = MAW_LO ? (GUL_PERI ? 0.012 : 0.018) : (GUL_PERI ? 0.005 : 0.009),   // (round 18 r6 review, peri: the wall lies ON her, 5 mm off her proxy (ps1 12))
      STO_MG = STO_LO ? 0.06 : 0.05, STO_PAD = STO_LO ? 1 : 0, STO_TPAD = FIX18 ? 1 : 0;   /* (fix18, lab18: the detailed stomach pads her tail's fur as the gullet does: its chords cut her tail where it lies by her, 73.35) */   // (STO_PAD, round 11: the PS1 stomach's clamp spokes add 11b's WALL_PAD (ear tips): its coarse chords cut the ear at 60.75)    // how far the walls stand off her proxy: more where the mesh is coarse (chords between vertices sag in;
                                                                           // round her thin tail the chamber's ~12 cm rows sag ~4.5 cm)
const GUT_SCULPT = MAW_LO ? 0.5 : 1;
gulWall.despike = { mg: GUL_MG * 0.9 }; stoWall.despike = { mg: STO_MG * 0.9, r0: 2, hold: STO_RGW };   // (07b sbDespike: what is drawn never shows a crease sharper than its grid can; the neck's rows on the ring stay sewn)                                       // (the low-poly build leaves most of the rings and folds to the paint)
/* the gut is there all the time, not only while she is in it: whenever a wall is not being simulated it shows its rest shape (its goal with
   no her and no lens: the folds, rings, lumps and side chambers), written once each time the wall was left deformed (so a seek from mid-
   swallow back to before it never leaves a stale frame), plus a slow idle breath in its vertex shader (fleshify's uBreathe). Directed shots
   from above the ground pay nothing for it: gutInView() hides it whenever the lens cannot see under the throat. */
const GUT_REST = { gul: false, sto: false, stoC: -1, lens: null, far: new V(0, 1e5, 0) };
function gutInView() {                                                     // can the lens see anything below the shut throat? Not from above the ground,
  const c = cam.position; if (c.y > -0.05) return false;                   // nor from inside the funnel over it: the earth and the funnel's wall hide it all
  return !(c.y > -3.45 && Math.hypot(c.x - PIT.x, c.z - PIT.z) < funnelR(c.y) * 0.95);
}
const gutS = { body: false, s: 0, ra: 0, roll: 0, clench: 0, crush: 0, coneX: 0, coneY: 0, coneZ: 0, coneC: -1, thrSpr: sbSpring(15, 0.3), carSpr: sbSpring(13, 0.28) };
// static per-vertex shape terms of the fine grids, computed once
const GUL_BCS = 0.4;
const gulF = (() => {
  const W = gulWall, rows = W.rowsF, cols = W.colsF, n = W.nF, ring = new Float32Array(n), fold = new Float32Array(n), C = new Float32Array(rows * 3), T = new Float32Array(rows * 3);
  const pok = new Float32Array(n), rib = new Float32Array(rows), M = new Float32Array(rows), base = W.base;
  for (let i = 0; i < rows; i++) {
    const u = i / (rows - 1), uo = u * GUL_XL, m = u * GUL_LEN, c = gulletCurve.getPointAt(u), tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize();
    C.set([c.x, c.y, c.z], i * 3); T.set([tn.x, tn.y, tn.z], i * 3); M[i] = m;
    // the duct's ribs: past the valve the rings stand up taller and closer (a ridged, biomechanical duct), tallest through the folds
    rib[i] = sm(VALVE_M + 0.3, VALVE_M + 0.9, m) * (1 - sm(GUL_LEN - 1.6, GUL_LEN - 1.1, m)) * (0.55 + 0.45 * Math.exp(-Math.pow((m - (FOLDS_M[0] + FOLDS_M[1]) / 2) / 0.6, 2)));
    for (let j = 0; j < cols; j++) { const th = (j / (cols - 1)) * Math.PI * 2, vi = i * cols + j, o = vi * 3;
      ring[vi] = Math.max(gulRing(uo), rib[i] * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * m * 5.2), 3)) * GUT_SCULPT; fold[vi] = Math.pow(gulFold(th, uo), 0.55) * GUT_SCULPT;   // rounded crests, not knife-edges
      // the side chambers: the wall bulges out into a blind sac, its bearing taken in the tube's own frame (0 above her face, +pi/2 across)
      const dx = base[o] - c.x, dy = base[o + 1] - c.y, dz = base[o + 2] - c.z, ph = Math.atan2(dx * bn.x + dy * bn.y + dz * bn.z, dx * gu.x + dy * gu.y + dz * gu.z);
      let pk = 0; for (const [pm, pa, pw, pl, pd] of GUL_POCKETS) { const da = Math.atan2(Math.sin(ph - pa), Math.cos(ph - pa)), x = (m - pm) / pl, y = da / pw; if (Math.abs(x) < 1.6 && Math.abs(y) < 1.6) pk = Math.max(pk, pd * Math.exp(-(x * x + y * y) * 1.6) * (1 - 0.25 * Math.exp(-x * x * 5) * Math.exp(-y * y * 5))); }
      pok[vi] = pk; }
  }
  // band-limited to the grid: the rings' and ribs' crests were one fine row wide (a pow-5 ridge every 5 rows), drawn as creases (~100 deg
  // between faces at rest); a [1 2 1] blur down the tube, twice, then scaled so the deepest ridge is as deep as before
  { let m0 = 0; for (let v = 0; v < n; v++) m0 = Math.max(m0, ring[v]); const tmp = new Float32Array(n);
    for (let it = 0; it < 2; it++) { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = Math.max(0, i - 1), b = Math.min(rows - 1, i + 1); tmp[i * cols + j] = 0.25 * ring[a * cols + j] + 0.5 * ring[i * cols + j] + 0.25 * ring[b * cols + j]; } ring.set(tmp); }
    let m1 = 0; for (let v = 0; v < n; v++) m1 = Math.max(m1, ring[v]); if (m1 > 0) for (let v = 0; v < n; v++) ring[v] *= m0 / m1; }
  W.WS.set(W.base);
  const CR = W.cage.CR, cc = []; for (let r = 0; r < CR; r++) cc.push(gulletCurve.getPointAt(r / (CR - 1)));
  // the same diseased animal inside: irregular lumps in the lining (a stretch factor, eased off where the wall wraps her) and blotched colour
  const lump = new Float32Array(n), tint = new Float32Array(W.rows * W.cols * 3), o = [1, 1, 1];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const u = i / (rows - 1), a = j / (cols - 1);
    lump[i * cols + j] = 0.11 * (fbm(a, u, 3, Math.round(22 * GUL_XL), 3101, 3) - 0.5) + 0.05 * Math.pow(fbm(a, u, 8, Math.round(60 * GUL_XL), 3103, 2), 3) - 0.008; }
  for (let r = 0, q = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++, q += 3) { disease(c / (W.cols - 1), r / (W.rows - 1), 2, Math.round(14 * GUL_XL), 3105, o, 1.7); tint[q] = o[0]; tint[q + 1] = o[1]; tint[q + 2] = o[2]; }
  // round 8: how far out each spoke may reach before the rows fan in on the inside of a bend (the coil's ~1 m radius): rows 4 cm apart on the
  // axis converge where a spoke points toward the bend's centre, and a side chamber bulging to twice the tube's radius there folded its
  // rows over each other (a 138 deg crease once the 48 spokes resolved it). Per vertex: the radius where the row spacing would fall to
  // GUL_BCS of the axis's (from the rest spacing at GUL_R: s(rho) = h (1 - rho k cos phi)); 1e9 where the spoke points out of the bend
  const bcap = new Float32Array(n).fill(1e9);
  for (let i = 0; i < rows - 1; i++) { const h = Math.hypot(C[i * 3 + 3] - C[i * 3], C[i * 3 + 4] - C[i * 3 + 1], C[i * 3 + 5] - C[i * 3 + 2]) || 1e-6;
    for (let j = 0; j < cols; j++) { const o = (i * cols + j) * 3, q = o + cols * 3, s = Math.hypot(base[q] - base[o], base[q + 1] - base[o + 1], base[q + 2] - base[o + 2]), kc = (1 - s / h) / GUL_R;
      if (kc > 1e-3) bcap[i * cols + j] = Math.max(1.4 * GUL_R, (1 - GUL_BCS) / kc); } }   // (never below 1.4 x the rest radius: the throat end bends tighter, and its rest rows are fine)
  for (let j = 0; j < cols; j++) bcap[(rows - 1) * cols + j] = bcap[(rows - 2) * cols + j];
  { const tmp = new Float32Array(n), K = 8;   // (smoothed down the tube: the curve's curvature peaks at its control points, and a cap that dipped there was a ripple in the wall)
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { let m = 0, w = 0; for (let d = -K; d <= K; d++) { const q = clamp(i + d, 0, rows - 1), ww = 1 - Math.abs(d) / (K + 1); m += ww / bcap[q * cols + j]; w += ww; } tmp[i * cols + j] = w / m; }
    bcap.set(tmp); }
  return { ring, fold, C, T, cc, lump, tint, pok, rib, M, bcap };
})();
const STO_NECK_L0 = 0.86, STO_NECK_H0 = 0.4, STO_NECK_H1 = 0.35;
const stoF = (() => {
  const W = stoWall, n = W.nF, uv = stomach.userData.uv, base = W.base, PH = new Float32Array(n), EN = new Float32Array(n), RU = new Float32Array(n), NW = new Float32Array(n), NP = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const lon = uv[i * 2], lat = uv[i * 2 + 1]; PH[i] = 2 * Math.PI * lon * 13 + 1.7 * Math.sin(lat * 7.5 + 2 * Math.PI * lon * 3); EN[i] = sm(0.04, 0.2, lat) * (1 - sm(0.7, 0.85, lat)) * (MAW_LO ? 0.7 : 1); }   // (the rugae fade before the neck: they run along the meridians, and up the cardia's neck they converged on the ring as hard streaks)
  // lumps and blotches, as the gullet's (gulF): an irregular, diseased chamber
  const LU = new Float32Array(n), TI = new Float32Array(W.rows * W.cols * 3), suv = stomach.geometry.attributes.uv.array, o = [1, 1, 1];
  for (let i = 0; i < n; i++) { const lon = uv[i * 2], lat = uv[i * 2 + 1]; LU[i] = (0.1 * (fbm(lon, lat, 7, 4, 3201, 3) - 0.5) + 0.06 * Math.pow(fbm(lon, lat, 22, 12, 3203, 2), 3)) * sm(0.04, 0.15, lat) * (1 - sm(0.8, 0.9, lat)); }
  for (let q = 0; q < W.rows * W.cols; q++) { disease(suv[q * 2], suv[q * 2 + 1], 5, 3, 3205, o, 1.7); TI[q * 3] = o[0]; TI[q * 3 + 1] = o[1]; TI[q * 3 + 2] = o[2]; }
  // the cardia: the cap of the chamber above the second mouth is drawn up into a short neck that meets the gullet's open end, so
  // there is a way through (and she never has to pass through a closed dome). The gullet arrives nearly level, so the neck is an elbow:
  // each cap vertex blends toward the point of the gullet's end ring (as the gullet has it this frame: stoNeckLive) at the same angle,
  // the cap's far side (where the tube is heading) onto the tube's top, its near side onto the tube's underside, across onto across.
  // (It used to go by bearing round the chamber's axis: the upright end ring seen from above is a line, so half the cap folded in to
  // the axis right at the second mouth, a starburst of slivers there.) The top rows sit on the ring.
  const gb = gullet.userData.base, ring = [], GR = GUL_RADF, NJ = new Int16Array(n * 2), NF = new Float32Array(n), N0 = new Float32Array(n * 3);
  for (let j = 0; j < GR; j++) { const o = (GUL_SEGF * (GR + 1) + j) * 3; ring.push([gb[o] - STO.x, gb[o + 1] - STO.y, gb[o + 2] - STO.z]); }
  const tE = gulletCurve.getTangentAt(1), eUp = new V(0, 1, 0).addScaledVector(tE, -tE.y).normalize(), eAc = new V().crossVectors(tE, eUp).normalize(), hH = new V(tE.x, 0, tE.z).normalize(), aH = new V(eAc.x, 0, eAc.z).normalize();
  const cE = gulletCurve.getPointAt(1).sub(STO), az = ring.map((q) => Math.atan2((q[0] - cE.x) * eAc.x + (q[1] - cE.y) * eAc.y + (q[2] - cE.z) * eAc.z, (q[0] - cE.x) * eUp.x + (q[1] - cE.y) * eUp.y + (q[2] - cE.z) * eUp.z));
  // (and it no longer blends the cap's own upper rows toward the ring: those converge on the pole, inside the ring's footprint, so at the
  // elbow's two sides a column went in, then out again, and rows and columns both ran down the upright ring: one quad folded ~175 deg.
  // Now every neck row lies on one curve per column (stoNeckCurve): a cubic from the ring, leaving it along the tube's heading, to the
  // dome's first row below the neck, arriving along its meridian; rows spaced evenly along it.)
  const cols = W.colsF, iC = (() => { let r = 0; while (1 - r / (W.rowsF - 1) > STO_NECK_L0) r++; return r; })();
  const RJ = new Int16Array(cols * 2), RF = new Float32Array(cols), HF = new Float32Array(cols), RL = new Float32Array(cols * 3);
  for (let j = 0; j < cols; j++) {
    const lo = 2 * Math.PI * j / (cols - 1), ph0 = Math.atan2(Math.sin(lo) * STO_R.z, -Math.cos(lo) * STO_R.x), dx = Math.cos(ph0), dz = Math.sin(ph0), phi = Math.atan2(dx * aH.x + dz * aH.z, dx * hH.x + dz * hH.z);   // by longitude, so the pole row opens onto the ring too (not a fan across the passage)
    let best = 0, bd = 1e9; for (let q = 0; q < GR; q++) { const d = Math.abs(((phi - az[q] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d < bd) { bd = d; best = q; } }
    const j0 = best, d0 = ((phi - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, j1 = (j0 + (d0 * (((az[(j0 + 1) % GR] - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) > 0 ? 1 : GR - 1)) % GR;
    const span = Math.abs(((az[j1] - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) || 1, f = clamp(Math.abs(d0) / span, 0, 1);
    RJ[j * 2] = j0; RJ[j * 2 + 1] = j1; RF[j] = f; for (let k = 0; k < 3; k++) RL[j * 3 + k] = lerp(ring[j0][k], ring[j1][k], f);
    HF[j] = STO_NECK_H0 * (0.5 + 0.5 * Math.cos(phi));                       // the far side rounds out along the tube's heading (the elbow's outside); the near side, under the tube, turns tight
  }
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), j = i - r * cols; if (r >= iC) continue; NW[i] = 1;
    NJ[i * 2] = RJ[j * 2]; NJ[i * 2 + 1] = RJ[j * 2 + 1]; NF[i] = RF[j]; for (let k = 0; k < 3; k++) NP[i * 3 + k] = RL[j * 3 + k];
  }
  // the cage's nodes: unit bearings, and the neck rows sewn to the gullet
  const C = W.cage, nb = new Float32Array(C.n * 3);
  for (let r = 0; r < C.CR; r++) for (let c = 0; c < C.CC; c++) { const th = Math.PI * r / (C.CR - 1), ph = 2 * Math.PI * c / C.CC, o = (r * C.CC + c) * 3; nb[o] = -Math.cos(ph) * Math.sin(th); nb[o + 1] = Math.cos(th); nb[o + 2] = Math.sin(ph) * Math.sin(th); }
  C.pin.fill(1, 0, 2 * C.CC);
  let nN = 0; for (let i = 0; i < n; i++) if (NW[i] > 0) nN = i + 1;         // (the neck is the first rows: every vertex with NW > 0 is below nN)
  return { PH, EN, RU, NW, NP, nb, LU, TI, NJ, NF, N0, nN, iC, RJ, RF, HF, RL, tE: tE.clone() };
})();
/* the neck is sewn to the gullet's end ring as the gullet has it this frame (its fine grid's last row), so the two always meet */
function stoNeckLive() {
  const GW = gulWall.WS, base = GUL_SEGF * (GUL_RADF + 1), NW = stoF.NW, NP = stoF.NP, NJ = stoF.NJ, NF = stoF.NF, RJ = stoF.RJ, RF = stoF.RF, RL = stoF.RL;
  for (let j = 0; j < stoWall.colsF; j++) { const a = (base + RJ[j * 2]) * 3, b = (base + RJ[j * 2 + 1]) * 3, f = RF[j];
    RL[j * 3] = lerp(GW[a], GW[b], f) - STO.x; RL[j * 3 + 1] = lerp(GW[a + 1], GW[b + 1], f) - STO.y; RL[j * 3 + 2] = lerp(GW[a + 2], GW[b + 2], f) - STO.z; }
  for (let i = 0; i < stoF.nN; i++) { if (!(NW[i] > 0)) continue; const a = (base + NJ[i * 2]) * 3, b = (base + NJ[i * 2 + 1]) * 3, f = NF[i];
    NP[i * 3] = lerp(GW[a], GW[b], f) - STO.x; NP[i * 3 + 1] = lerp(GW[a + 1], GW[b + 1], f) - STO.y; NP[i * 3 + 2] = lerp(GW[a + 2], GW[b + 2], f) - STO.z; }
}
/* the neck's rows (all above STO_NECK_L0) on one curve per column: a cubic from the gullet's end ring as it is this frame (leaving it along
   the tube's heading, stoF.HF of the chord: the elbow's outside rounds out, its inside under the tube turns tight) to the dome's first row
   below the neck as the wall has it now (arriving along its meridian, STO_NECK_H1 of the chord), rows evenly along it. Rows and columns
   cross square at the ring and the dome's row, and no column turns back on itself. With `her`, whatever of the neck's inner rows is in her
   box is pushed out of her (the ring's own row is the gullet's: its clamp holds it off her); with `lens`, out of the lens's sphere. */
const STO_NECK_NS = 32, STO_NECK_AL = new Float32Array(STO_NECK_NS + 1), STO_NECK_CM = new Float32Array(stoWall.colsF * 6), STO_NECK_DP = new Float32Array(stoWall.colsF * 6), STO_NECK_D = new Float32Array(stoWall.colsF * 12 * 3), STO_NECK_E = new Float32Array(stoWall.colsF * 12 * 3);
function stoNeckCurve(her, lens) {
  const W = stoWall, WS = W.WS, cols = W.colsF, per = cols - 1, iC = stoF.iC, RL = stoF.RL, HF = stoF.HF, tE = stoF.tE, sX = STO.x, sY = STO.y, sZ = STO.z, box = BP.box, CM = STO_NECK_CM, DP = STO_NECK_DP;
  // the dome's row it lands on, and its meridian there, rounded across the columns (where she or the clamp dents that row, a raw copy of
  // its dents ran up the neck as creases)
  for (let j = 0; j < per; j++) { const c = (iC * cols + j) * 3, c2 = ((iC + 1) * cols + j) * 3; for (let k = 0; k < 3; k++) { CM[j * 6 + k] = WS[c + k]; CM[j * 6 + 3 + k] = WS[c + k] - WS[c2 + k]; } }
  for (let it = 0; it < 3; it++) { for (let j = 0; j < per; j++) { const a = ((j + per - 1) % per) * 6, b = j * 6, d = ((j + 1) % per) * 6; for (let k = 0; k < 6; k++) DP[b + k] = 0.25 * CM[a + k] + 0.5 * CM[b + k] + 0.25 * CM[d + k]; } CM.set(DP.subarray(0, per * 6)); }
  if (STO_NK.mouth) stoNeckMouth(); else
  for (let j = 0; j < cols; j++) {
    const jj = (j % per) * 6, Rx = sX + RL[j * 3], Ry = sY + RL[j * 3 + 1], Rz = sZ + RL[j * 3 + 2], Cx = CM[jj], Cy = CM[jj + 1], Cz = CM[jj + 2];
    let mx = CM[jj + 3], my = CM[jj + 4], mz = CM[jj + 5]; const ml = hyp3(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;   // (toward the pole along the dome's meridian)
    const L = hyp3(Cx - Rx, Cy - Ry, Cz - Rz), h0 = HF[j] * L, h1 = STO_NECK_H1 * L;
    const ax = Rx + tE.x * h0, ay = Ry + tE.y * h0, az = Rz + tE.z * h0, bx = Cx + mx * h1, by = Cy + my * h1, bz = Cz + mz * h1;
    const bz3 = (s, k) => { const u = 1 - s; return u * u * u * (k === 0 ? Rx : k === 1 ? Ry : Rz) + 3 * u * u * s * (k === 0 ? ax : k === 1 ? ay : az) + 3 * u * s * s * (k === 0 ? bx : k === 1 ? by : bz) + s * s * s * (k === 0 ? Cx : k === 1 ? Cy : Cz); };   // (r19 perf: no arrays a call)
    const AL = STO_NECK_AL; let px = Rx, py = Ry, pz = Rz; AL[0] = 0;   // (rows evenly by arc length along it: by its parameter they bunched at the ring)
    for (let q = 1; q <= STO_NECK_NS; q++) { const s = q / STO_NECK_NS, x = bz3(s, 0), y = bz3(s, 1), z = bz3(s, 2); AL[q] = AL[q - 1] + hyp3(x - px, y - py, z - pz); px = x; py = y; pz = z; }
    for (let i = 0, q = 0; i < iC; i++) { const tl = AL[STO_NECK_NS] * i / iC; while (q < STO_NECK_NS - 1 && AL[q + 1] < tl) q++; const s = (q + (tl - AL[q]) / Math.max(1e-9, AL[q + 1] - AL[q])) / STO_NECK_NS, o = (i * cols + j) * 3;
      WS[o] = bz3(s, 0); WS[o + 1] = bz3(s, 1); WS[o + 2] = bz3(s, 2); }
  }
  stoNeckShape();
  stoNeckWrap();
  if (!her && !lens) return;
  // out of her and the lens: each vertex's push is worked out, then spread over its neighbours (the largest round it, rounded) and applied
  // whole, so the neck bulges round her instead of creasing vertex by vertex; a last exact push after it
  const cp = lens, hb = her && box[4] > STO_TOP.y - 0.35, n = iC * cols, D = STO_NECK_D; D.fill(0, 0, n * 3); let any = false;
  const pushV = (vi, out) => { const o = vi * 3; let x = WS[o], y = WS[o + 1], z = WS[o + 2];
    if (hb && x > box[0] - 0.15 && y > box[1] - 0.15 && z > box[2] - 0.15 && x < box[3] + 0.15 && y < box[4] + 0.15 && z < box[5] + 0.15) { _cl.set(x, y, z); if (bodyPushOut(_cl, STO_MG) > 0) { x = _cl.x; y = _cl.y; z = _cl.z; } }
    if (cp) { const ex = x - cp.x, ey = y - cp.y, ez = z - cp.z, d2 = ex * ex + ey * ey + ez * ez; if (d2 < 0.0784) { const f = 0.28 / (Math.sqrt(d2) || 1e-3); x = cp.x + ex * f; y = cp.y + ey * f; z = cp.z + ez * f; } }
    if (out) { out[o] = x - WS[o]; out[o + 1] = y - WS[o + 1]; out[o + 2] = z - WS[o + 2]; return out[o] !== 0 || out[o + 1] !== 0 || out[o + 2] !== 0; }
    WS[o] = x; WS[o + 1] = y; WS[o + 2] = z; return false; };
  for (let vi = cols; vi < n; vi++) if (pushV(vi, D)) any = true;
  if (!any) return;
  const E = STO_NECK_E, mag = (A, v) => hyp3(A[v * 3], A[v * 3 + 1], A[v * 3 + 2]), nb = (r, j) => r * cols + ((j % per) + per) % per;
  for (let pass = 0; pass < 2; pass++) {                                    // the largest push within one vertex (by size), then [1 2 1] twice each way
    E.set(D.subarray(0, n * 3)); for (let r = 1; r < iC; r++) for (let j = 0; j < per; j++) { const v = r * cols + j; let bm = mag(E, v), bv = v;
      for (let dr = -1; dr <= 1; dr++) for (let dj = -1; dj <= 1; dj++) { const rr = r + dr; if (rr < 1 || rr >= iC) continue; const q = nb(rr, j + dj), mq = mag(E, q); if (mq > bm) { bm = mq; bv = q; } }
      if (pass === 0 && bv !== v) { const f = bm / (mag(E, v) || bm); D[v * 3] = E[v * 3] ? E[v * 3] * f : E[bv * 3]; D[v * 3 + 1] = E[v * 3 + 1] ? E[v * 3 + 1] * f : E[bv * 3 + 1]; D[v * 3 + 2] = E[v * 3 + 2] ? E[v * 3 + 2] * f : E[bv * 3 + 2]; } }
  }
  for (let it = 0; it < 2; it++) {
    E.set(D.subarray(0, n * 3)); for (let r = 1; r < iC; r++) for (let j = 0; j < per; j++) { const v = r * cols + j, a = nb(r, j - 1), b = nb(r, j + 1); for (let k = 0; k < 3; k++) D[v * 3 + k] = 0.25 * E[a * 3 + k] + 0.5 * E[v * 3 + k] + 0.25 * E[b * 3 + k]; }
    E.set(D.subarray(0, n * 3)); for (let r = 1; r < iC; r++) for (let j = 0; j < per; j++) { const v = r * cols + j, a = (r - 1) * cols + j, b = r + 1 < iC ? (r + 1) * cols + j : v, wa = r - 1 >= 1 ? 0.25 : 0; for (let k = 0; k < 3; k++) D[v * 3 + k] = wa * E[a * 3 + k] + (0.75 - wa) * E[v * 3 + k] + 0.25 * E[b * 3 + k]; }   // (row 0 is the ring's: it does not move)
  }
  for (let vi = cols; vi < n; vi++) { const o = vi * 3, j = vi % cols, q = vi - j + (j % per); WS[o] += D[q * 3]; WS[o + 1] += D[q * 3 + 1]; WS[o + 2] += D[q * 3 + 2]; pushV(vi, null); }
}
/* sph18c, every grip: the neck as an elbow and a mouth. From the upright ring each column leaves along the tube's heading and turns down
   (a cubic, rows 0 .. NM) to a level ring of radius STO_NK.rM hung STO_NK.drop under the dome's opening, right under the gullet's end (the
   ring's frame turned with the elbow: its top goes to the mouth's far side, no twist); there it rounds the lip and runs back up and out
   (a second cubic, rows NM .. iC) onto the dome's row along its meridian. From inside the chamber the cardia is a puckered mouth facing
   down at her, the upright ring inside it (it was an edge-on slit beside a level slab of neck). Rows evenly by arc length on each part. */
const _nkQ = new THREE.Quaternion(), _nkO = new V(), _nkH = new V(), _nkA = new V(), STO_NK_AL = new Float32Array(33);
function stoNeckMouth() {
  const W = stoWall, WS = W.WS, cols = W.colsF, per = cols - 1, iC = stoF.iC, RL = stoF.RL, tE = stoF.tE, CM = STO_NECK_CM, sX = STO.x, sY = STO.y, sZ = STO.z, NM = Math.max(1, Math.min(iC - 1, STO_NK.nm));
  let rx = 0, ry = 0, rz = 0, cy = 0; for (let j = 0; j < per; j++) { rx += RL[j * 3]; ry += RL[j * 3 + 1]; rz += RL[j * 3 + 2]; cy += CM[j * 6 + 1]; } rx /= per; ry /= per; rz /= per; cy /= per;
  let rr = 0; for (let j = 0; j < per; j++) rr += hyp3(RL[j * 3] - rx, RL[j * 3 + 1] - ry, RL[j * 3 + 2] - rz); rr /= per;
  _nkH.set(tE.x, 0, tE.z).normalize(); _nkQ.setFromUnitVectors(tE, _nkA.set(0, -1, 0));
  const Mx = sX + rx + _nkH.x * STO_NK.fwd, My = cy - STO_NK.drop, Mz = sZ + rz + _nkH.z * STO_NK.fwd, k = STO_NK.rM / (rr || 1);
  const bz = (a, b, c, d, s) => { const u = 1 - s; return u * u * u * a + 3 * u * u * s * b + 3 * u * s * s * c + s * s * s * d; };
  const run = (P, i0, i1, wr) => {   // rows i0 .. i1 (i1 excluded unless wr) on the cubic P[0..3] (each [x, y, z]), evenly by arc length
    const AL = STO_NK_AL, NS = 32; let px = P[0][0], py = P[0][1], pz = P[0][2]; AL[0] = 0;
    for (let q = 1; q <= NS; q++) { const s = q / NS, x = bz(P[0][0], P[1][0], P[2][0], P[3][0], s), y = bz(P[0][1], P[1][1], P[2][1], P[3][1], s), z = bz(P[0][2], P[1][2], P[2][2], P[3][2], s); AL[q] = AL[q - 1] + hyp3(x - px, y - py, z - pz); px = x; py = y; pz = z; }
    for (let i = i0, q = 0; i < i1 + (wr ? 1 : 0); i++) { const tl = AL[NS] * (i - i0) / (i1 - i0); while (q < NS - 1 && AL[q + 1] < tl) q++; const s = (q + (tl - AL[q]) / Math.max(1e-9, AL[q + 1] - AL[q])) / NS, o = (i * cols + P.j) * 3;
      WS[o] = bz(P[0][0], P[1][0], P[2][0], P[3][0], s); WS[o + 1] = bz(P[0][1], P[1][1], P[2][1], P[3][1], s); WS[o + 2] = bz(P[0][2], P[1][2], P[2][2], P[3][2], s); } };
  for (let j = 0; j < cols; j++) {
    const jj = (j % per) * 6, Rx = sX + RL[j * 3], Ry = sY + RL[j * 3 + 1], Rz = sZ + RL[j * 3 + 2], Cx = CM[jj], Cy = CM[jj + 1], Cz = CM[jj + 2];
    _nkO.set(RL[j * 3] - rx, RL[j * 3 + 1] - ry, RL[j * 3 + 2] - rz).applyQuaternion(_nkQ); const mx = Mx + _nkO.x * k, my = My + _nkO.y * k * 0.2, mz = Mz + _nkO.z * k;
    let ux = CM[jj + 3], uy = CM[jj + 4], uz = CM[jj + 5]; const ul = hyp3(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;   // (toward the pole along the dome's meridian)
    const LA = hyp3(mx - Rx, my - Ry, mz - Rz), LB = hyp3(Cx - mx, Cy - my, Cz - mz);
    const A = [[Rx, Ry, Rz], [Rx + tE.x * STO_NK.kA * LA, Ry + tE.y * STO_NK.kA * LA, Rz + tE.z * STO_NK.kA * LA], [mx, my + STO_NK.kB * LA, mz], [mx, my, mz]]; A.j = j;
    const B = [[mx, my, mz], [mx, my - STO_NK.kC, mz], [Cx + ux * STO_NK.kD * LB, Cy + uy * STO_NK.kD * LB, Cz + uz * STO_NK.kD * LB], [Cx, Cy, Cz]]; B.j = j;
    run(A, 0, NM, false); run(B, NM, iC, false);
  }
}
/* sph18c, every grip: the neck's shape under the ring. The gullet comes in sideways, so the ring stands near upright with its bottom level
   with the dome's row it is sewn to (49.6: 0.94 vs 0.95 m over STO): the neck's underside ran flat from the ring's lowest point to the dome,
   a level slab that the locked lens from below saw face on, the ring edge on beside it. Here (rows 1 .. iC-1, nothing at the ring's row or
   the dome's) the underside sags into a round lip (STO_NK.sag, the more the nearer the ring's bottom), and the whole neck takes STO_NK.n
   shallow pleats running into the ring (STO_NK.pl along its surface normal), so from inside the opening reads as a puckered mouth */
const STO_NK = { t: null, mouth: false, gn: 9, ga: 0.04, gs: 1.8, kd: 1, k0: 0.48, k1: 0.42, wr: 1, wf: 0.15, wt: 0.05, e0: 0.08, e1: 0.5, wk: 110, nm: 3, rM: 0.27, drop: 0.14, fwd: 0.06, kA: 0.45, kB: 0.4, kC: 0.12, kD: 0.35, sag: 0.15, sp: 1.4, pl: 0.025, n: 11, pw: 0.9 }, STO_NK_P = new Float32Array(stoWall.colsF * 3);
function stoNeckShape() {
  const W = stoWall, WS = W.WS, cols = W.colsF, per = cols - 1, iC = stoF.iC, RL = stoF.RL; if (!(STO_NK.sag > 0 || STO_NK.pl > 0)) return;
  const tt = STO_NK.t, gone = tt === null ? 0 : sm(T_FALL - 0.35, T_FALL - 0.05, tt), sag = STO_NK.sag * (1 - gone) * (SPH_SLAM && tt !== null ? 1 - (1 - PS_PO.sag) * sm(T_SPHINCTER - 0.8, T_SPHINCTER - 0.2, tt) : 1);   // (round 7, slam: the cardia pouts instead; the lip's sag under it ballooned at the lens, 49.8-50.6)   // (the lip lifts out of her way as she drops through it, and stays up: the tentacles work that neck later)
  let cy = 0, ry = 0; for (let j = 0; j < per; j++) cy += RL[j * 3 + 1]; cy /= per; for (let j = 0; j < per; j++) ry = Math.max(ry, Math.abs(RL[j * 3 + 1] - cy)); ry = ry || 1;
  for (let i = 1; i < iC; i++) { const e = Math.sin(Math.PI * i / iC);
    for (let j = 0; j < per; j++) { const b = clamp((cy - RL[j * 3 + 1]) / ry, 0, 1); WS[(i * cols + j) * 3 + 1] -= sag * Math.pow(e, 0.8) * Math.pow(b, STO_NK.sp); } }
  const gw = SPH_SLAM && tt !== null ? sm(T_SPHINCTER - 0.8, T_SPHINCTER - 0.2, tt) * (1 - sm(T_FALL - 0.35, T_FALL - 0.05, tt)) : 0;   // (round 7, slam: the rim GATHERED, below)
  if (STO_NK.pl > 0 && gone < 1) for (let i = 1; i < iC; i++) { const e = Math.pow(Math.sin(Math.PI * i / iC), STO_NK.pw), P = STO_NK_P;
    // (round 7, slam, while she is in the cardia: the neck's pleats run right up to the ring as STO_NK.gn deeper gathers, deepest in the row
    //  next to it: from below, the near wall's edge at the ring reads as a gathered, drawn-in rim, not a straight cut)
    const eg = Math.exp(-Math.pow((i - 1) / STO_NK.gs, 2)) * STO_NK.ga;
    for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3, a = (i * cols + (j + per - 1) % per) * 3, c = (i * cols + (j + 1) % per) * 3, u = ((i - 1) * cols + j) * 3, d = ((i + 1) * cols + j) * 3;
      const tx = WS[c] - WS[a], ty = WS[c + 1] - WS[a + 1], tz = WS[c + 2] - WS[a + 2], sx = WS[d] - WS[u], sy = WS[d + 1] - WS[u + 1], sz = WS[d + 2] - WS[u + 2];
      let nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx; const l = hyp3(nx, ny, nz) || 1, k = lerp(STO_NK.pl * (1 - gone) * e * Math.cos(STO_NK.n * 2 * Math.PI * j / per), eg * Math.cos(STO_NK.gn * 2 * Math.PI * j / per), gw) / l;
      P[j * 3] = nx * k; P[j * 3 + 1] = ny * k; P[j * 3 + 2] = nz * k; }
    for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3; WS[o] += P[j * 3]; WS[o + 1] += P[j * 3 + 1]; WS[o + 2] += P[j * 3 + 2]; } }
  for (let i = 1; i < iC; i++) { const o = (i * cols + per) * 3, q = (i * cols) * 3; WS[o] = WS[q]; WS[o + 1] = WS[q + 1]; WS[o + 2] = WS[q + 2]; }   // (the seam column)
}
/* r18 round 7 (slam, while she is in the cardia): the neck WRAPS the tube's end. The gullet comes in sideways and the chamber reaches back
   under it, so the neck's side toward the locked lens left the ring and ran back over the tube 0.2-0.3 m off it (a shelf with a pocket
   under it) before it turned down to the dome: from below, a smooth lobe ballooning at the lens that ended at the edge-on ring in a
   straight cut (docs/r18_cardia.md). Every neck vertex behind the ring's plane, over the tube, has its height off the tube's wall
   remapped e -> e sm(e0, e1, e) (STO_NK.wt of wall between): near the tube it lies on it, past e1 (the chamber's own wall turning away)
   it is left alone; so the neck is draped over the tube and rolls over at the ring, and swells round her only by her and the wall */
const STO_NK_G = { x: new Float32Array(160), r: new Float32Array(160), c: new Float32Array(480), t: new Float32Array(480), o: null };   // (o: each sampled ring's wall offsets from its centre)
function stoNeckWrap() {
  const tt = STO_NK.t; if (!SPH_SLAM || !(STO_NK.wr > 0) || tt === null) return;
  const w = STO_NK.wr * sm(T_SPHINCTER - 0.8, T_SPHINCTER - 0.2, tt) * (1 - sm(T_FALL + 0.3, T_FALL + 1.0, tt)); if (w <= 0) return;
  const W = stoWall, WS = W.WS, cols = W.colsF, per = cols - 1, iC = stoF.iC, RL = stoF.RL, tE = stoF.tE, G = gulWall, GS = G.WS, gr = G.rowsF, gc = G.colsF, GC = gulF.C, GT = gulF.T, K = Math.min(STO_NK.wk, gr - 1), A = STO_NK_G;
  let rx = 0, ry = 0, rz = 0; for (let j = 0; j < per; j++) { rx += RL[j * 3]; ry += RL[j * 3 + 1]; rz += RL[j * 3 + 2]; } rx = STO.x + rx / per; ry = STO.y + ry / per; rz = STO.z + rz / per;
  for (let k = 0; k <= K; k++) { const i = gr - 1 - k, o = i * 3; let cx = 0, cy = 0, cz = 0; for (let j = 0; j < gc - 1; j++) { const q = (i * gc + j) * 3; cx += GS[q]; cy += GS[q + 1]; cz += GS[q + 2]; } cx /= gc - 1; cy /= gc - 1; cz /= gc - 1;
    if (!A.o) A.o = new Float32Array(160 * (gc - 1) * 3);
    let r = 0; for (let j = 0; j < gc - 1; j++) { const q = (i * gc + j) * 3, u = (k * (gc - 1) + j) * 3; A.o[u] = GS[q] - cx; A.o[u + 1] = GS[q + 1] - cy; A.o[u + 2] = GS[q + 2] - cz; r += hyp3(A.o[u], A.o[u + 1], A.o[u + 2]); } A.r[k] = r / (gc - 1);
    A.c[k * 3] = cx; A.c[k * 3 + 1] = cy; A.c[k * 3 + 2] = cz; A.t[k * 3] = GT[o]; A.t[k * 3 + 1] = GT[o + 1]; A.t[k * 3 + 2] = GT[o + 2]; A.x[k] = (cx - rx) * tE.x + (cy - ry) * tE.y + (cz - rz) * tE.z; }
  const e0 = STO_NK.e0, e1 = STO_NK.e1;
  for (let i = 1; i < iC; i++) { const wi = w * (1 - sm(0.75, 1, i / iC));
    for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3, px = WS[o], py = WS[o + 1], pz = WS[o + 2], x = (px - rx) * tE.x + (py - ry) * tE.y + (pz - rz) * tE.z;
      if (x >= A.x[0] || x <= A.x[K]) continue; let k = 0; while (k < K - 1 && A.x[k + 1] > x) k++; const f = (A.x[k] - x) / ((A.x[k] - A.x[k + 1]) || 1e-6);
      const cx = lerp(A.c[k * 3], A.c[k * 3 + 3], f), cy = lerp(A.c[k * 3 + 1], A.c[k * 3 + 4], f), cz = lerp(A.c[k * 3 + 2], A.c[k * 3 + 5], f), r = lerp(A.r[k], A.r[k + 1], f) + STO_NK.wt;
      let tx = lerp(A.t[k * 3], A.t[k * 3 + 3], f), ty = lerp(A.t[k * 3 + 1], A.t[k * 3 + 4], f), tz = lerp(A.t[k * 3 + 2], A.t[k * 3 + 5], f); const tl = hyp3(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const vx = px - cx, vy = py - cy, vz = pz - cz, va = vx * tx + vy * ty + vz * tz, qx = vx - tx * va, qy = vy - ty * va, qz = vz - tz * va, d = hyp3(qx, qy, qz);
      // (the tube's own extent toward this vertex (its section's support along q), not its mean radius: she flares it unevenly, and
      //  draped at the mean the neck let the tube's flared side through it, a flap at 49.97 / 50.6)
      let rs = 0; if (d > 1e-6) { const ux = qx / d, uy = qy / d, uz = qz / d, n = gc - 1, b0 = k * n * 3, b1 = b0 + n * 3; let s0 = 0, s1 = 0;
        for (let jj = 0; jj < n; jj++) { const u = jj * 3, p0 = A.o[b0 + u] * ux + A.o[b0 + u + 1] * uy + A.o[b0 + u + 2] * uz, p1 = A.o[b1 + u] * ux + A.o[b1 + u + 1] * uy + A.o[b1 + u + 2] * uz; if (p0 > s0) s0 = p0; if (p1 > s1) s1 = p1; }
        rs = lerp(s0, s1, f); }
      const rr = Math.max(r, rs + STO_NK.wt), e = d - rr;
      if (d < 1e-6) continue; const e2 = e < 0 ? lerp(e, 0, wi) : lerp(e, e * sm(e0, e1, e), wi * sm(0, STO_NK.wf, A.x[0] - x) * sm(0, STO_NK.wf, x - A.x[K])), g = (rr + e2) / d;   // (inside the tube's flare: pushed out onto it)   // (faded in over wf from the tube's end and its far sample: a hard stop there folded the neck into a flap, 49.97 / 50.6)
      WS[o] = cx + tx * va + qx * g; WS[o + 1] = cy + ty * va + qy * g; WS[o + 2] = cz + tz * va + qz * g; }
    const o = (i * cols + per) * 3, q = (i * cols) * 3; WS[o] = WS[q]; WS[o + 1] = WS[q + 1]; WS[o + 2] = WS[q + 2]; }
}
/* while the stomach lies at rest and the gullet moves, the neck alone follows it (from where the rest pass left it, stoF.N0) */
function stoNeckPatch() {
  stoNeckLive(); stoNeckCurve(false, null);
  const W = stoWall, WS = W.WS, cols = W.colsF, sub = W.sub, sc = stomach.scale, P = stomach.geometry.attributes.position.array, sh = W.cols, iC = stoF.iC;
  let rmax = 0;
  for (let i = 0; i < iC * cols; i++) { const o = i * 3, r = (i / cols) | 0, c = i - r * cols; if (r % sub || c % sub) continue; const q = ((r / sub) * sh + c / sub) * 3; rmax = Math.max(rmax, r / sub);
    P[q] = (WS[o] - STO.x) / sc.x; P[q + 1] = (WS[o + 1] - STO.y) / sc.y; P[q + 2] = (WS[o + 2] - STO.z) / sc.z; }
  const rows = Math.min(W.rows, rmax + 3), n = rows * sh * 3, N = stomach.geometry.attributes.normal.array, tmp = stoNeckPatch.n || (stoNeckPatch.n = new Float32Array(W.rows * sh * 3));
  sbGridNormals(P.subarray(0, n), tmp, rows, sh, sh, 1, W.nsign); N.set(tmp.subarray(0, (rows - 1) * sh * 3));
  stomach.geometry.attributes.position.needsUpdate = true; stomach.geometry.attributes.normal.needsUpdate = true;
}

/* -- the gullet: goals, in metres down the tube (the coil made it 2.5x longer; every width here is the old one in metres). Waves travel
      down it; the ring behind her clamps hardest and shoves; ahead of her the tube is still tight, so she is forced into it and it bulges
      round her (her body holds the wall off, the volume pressure necks it in on either side); the big squeeze clamps the whole stretch
      she is in. The staged swallow (gulSq / gulDrive / gulBeat / gulClampOff, 10_pose.js): while a ring holds her, contraction waves run
      down the tube onto her one per beat and the stretch round her clamps on each; the clamp sits on her shoulders, then rides down onto
      her hips (the valve, the cardia); the ring behind her drives her on. The valve's collar is a standing ring of muscle; through the duct
      the walls clamp on every beat and open wide between (the ribs stand out); the choke shuts the whole stretch round her. Rings near
      the lens, and between the lens and her, stay open. -- */
const _exL = new V(), _exU = new V();
const GUL_NW = Math.max(3, Math.round(GUL_LEN / 1.42));                     // travelling waves, ~1.4 m apart, ~0.85 m/s (as before)
function gulGoals(tt, g) {
  const C = gulWall.cage, CR = C.CR, CC = C.CC, L = GUL_LEN, m = herM(tt), hug = sm(T_GULP, T_GULP + 0.5, gulpW(tt)) * (1 - sm(T_FALL + 0.15, T_FALL + 0.55, tt)) /* held on her till her trailing tail is out of the bottom */, sq = pulse(T_SQUEEZE, 1.0, tt);
  const gs = gulSqW(tt), drv = gulDrive(tt), gb = mawBeat(tt, 1.4), ahead = hug * (1 - sm(T_SPHINCTER - 0.5, T_SPHINCTER, tt)), cp = cam.position, cc = gulF.cc;
  const vSh = valveSh(tt), vHip = valveHip(tt), dSt = ductSt(tt), chS = gulChokeW(tt), ring = Math.max(vSh, vHip, cardRing(tt)), mc = m - gulClampOff(tt);
  const wvA = Math.max(sm(T_SQUEEZE - 0.4, T_SQUEEZE, tt) * (1 - sm(T_SHOVE - 0.2, T_SHOVE + 0.2, tt)), sm(T_CARDIA - 0.4, T_CARDIA, tt) * (1 - sm(T_SPHINCTER - 0.4, T_SPHINCTER, tt)),
    sm(T_VALVE - 0.4, T_VALVE, tt) * (1 - sm(T_DUCT - 0.3, T_DUCT, tt)), 0.8 * dSt, sm(T_CHOKE - 0.3, T_CHOKE, tt) * (1 - sm(T_UNCHOKE, T_UNCHOKE + (GUL_FBOLD ? 0.7 : 0.3), tt)));
  const wvP = gulBeatPh(tt) / pumpLen(tt), wvU = m - pumpPushOff(tt), wvK = 0.4 + 0.6 * pumpPush(tt);   // each pump's push ring comes down onto her (behind her head) and drives her on (PUMP API, 10_pose)
  // through the duct the walls round her open wide between the beats (a breath of space, the ribs standing out), and clamp on each
  const slack = reliefSlack(tt), bq = wvP < 0 ? 0 : wvP, open = dSt * (1 - chS) * sm(0.3, 0.55, bq) * (1 - sm(0.8, 0.98, bq));
  let mCam = -1, dCam = 0.6; for (let r = 0; r < CR; r++) { const d = cc[r].distanceTo(cp); if (d < dCam) { dCam = d; mCam = r / (CR - 1) * L; } }
  const mcW = 1 - sst((dCam - 0.42) / 0.18);
  const sl = gulSlamW(tt), mS = herM(T_SLAM), slR = tt >= T_SLAM && tt < T_SLAM + 0.9;
  const pz = pulseZone(tt), pzH = 1 - 0.75 * pz, pzQ = 1 - 0.7 * pz;   // (round 9, "Pulses: hit": the bands round her ease to tonic; the pulses' rings do the clamping)   // the slam (10_pose): the stretch round her and the ring behind her smash in; the shock runs out both ways
  for (let r = 0, i = 0; r < CR; r++) {
    const um = r / (CR - 1) * L;
    let k = 0.95 - 0.07 * Math.sin(um * 8.9 + tt * 1.5);
    for (let w = 0; w < GUL_NW; w++) { const ph = (tt * GUL_LV + w * L / GUL_NW) % L; k -= GUL_LOBES ? 0.14 * Math.exp(-Math.pow((um - ph + 0.1) / 0.3, 2)) : 0.3 * Math.exp(-Math.pow((um - ph) / 0.256, 2)); }   // (round 7: a soft base under the lobed rings, gulLobes)
    k -= 0.44 * hug * pzH * Math.exp(-Math.pow((um - (m - 0.43)) / 0.3, 2));
    k -= 0.14 * hug * pzH * Math.exp(-Math.pow((um - m) / 0.6, 2));
    k -= 0.17 * ahead * sm(m + 0.3, m + 0.85, um);
    const wq = lerp(0.68, 0.34, ring);                                        // the valve's / the cardia's ring is a ring: narrower and harder than the squeeze
    k -= (0.36 + 0.14 * ring) * Math.max(sq * (1 - 0.5 * pz), gs * pzQ) * Math.exp(-Math.pow((um - mc) / wq, 2));
    k -= 0.24 * drv * hug * (1 - 0.5 * pz) * Math.exp(-Math.pow((um - (m - 0.51)) / 0.3, 2));                          // the ring behind her drives her on
    if (wvA > 0) k -= 0.3 * wvA * wvK * (1 - pz) * Math.exp(-Math.pow((um - wvU) / 0.21, 2));                      // the pump's push ring running down onto her
    if (pz > 0) k -= 0.3 * pulseRing(tt, um);                                                         // round 9: the pulse's ring coming down at her, hitting, rolling down her
    k -= 0.035 * gb * Math.exp(-Math.pow((um - m) / 1.28, 2));
    k -= (0.38 + 0.06 * gb) * Math.exp(-Math.pow((um - VALVE_M) / VALVE_W, 2));                          // the valve's collar: a standing ring of muscle
    k -= 0.42 * chS * Math.exp(-Math.pow((um - m) / 0.9, 2)) + 0.12 * Math.exp(-Math.pow((um - CHOKE_M) / 0.35, 2));   // the choke: it shuts on all of her
    k += 0.16 * open * Math.exp(-Math.pow((um - m) / 1.1, 2));
    k += 0.2 * slack * Math.exp(-Math.pow((um - m) / 1.3, 2));                                        // the relief (10_pose reliefSlack): the walls round her go slack
    if (sl > 0) k -= sl * (0.5 * Math.exp(-Math.pow((um - (m - 0.15)) / 0.8, 2)) + 0.42 * Math.exp(-Math.pow((um - (m - 0.95)) / 0.2, 2)));   // the slam: all of her, and the ring behind her head
    if (slR) k -= 0.17 * slamRip(tt, um - mS);                                                         // its shock running out along the tube
    if (k < 0.32) k = 0.32;
    const dc = cc[r].distanceTo(cp); k = Math.max(k, gulLensK(dc - 0.05, 1 / GUL_R));                    // never close over the lens (easing off past it, no step)
    const kOpen = 0.8 - 0.22 * sl;                                                                   // (the slam's ring may close part way between the lens and her: you see it come down)
    if (mCam >= 0 && k < kOpen) k += (kOpen - k) * mcW * sst((um - Math.min(mCam, m)) / 0.3 + 0.5) * sst((Math.max(mCam, m) - um) / 0.3 + 0.5);   // nor between it and her (soft-edged, and faded in as the lens comes near the tube's middle)
    for (let c = 0; c < CC; c++, i++) g[i] = k + 0.02 * Math.sin(c * 2.4 + um * 2.1 + tt * 2.7);
  }
}
/* round 7, the peristalsis as discrete muscle: rings of GUL_LN plump lobes fixed to the tube every GUL_LAM (the sleeve's bands, SLV_LAM),
   each ring's lobes staggered against the next ring's. A ring fires when a wave reaches it (gulGoals' travelling waves: the front at
   ph, ~0.85 m/s) or the pump works her through it (ringAt: the grip at her and the push ring behind her, so her stick-slip stays in sync):
   gulLobeEnv(tau), tau s since the front reached the ring: the flesh ahead swells first (displaced volume), the lobes inflate (build),
   clamp and hold, then sag back with a little follow-through and overshoot (out past rest) before they settle. Each wave has its own
   strength (beat to beat). While a ring is in, its crest also rolls a little down the tube (an everting torus, not a standing pinch).
   Per ring: GUL_LA its contraction (-0.15..1); gulPass shapes each vertex from the rings either side of its row (overlapping windows). */
/* the "Wave" button (localStorage snaptrap-wave = "lobes" | "deep" | "classic", then a reload): classic is the round-6 wave (smooth
   travelling Gaussians in the goals, 0.3 deep, no lobed rings); lobes passes wave_check but the lobes are subtle; deep (0.13 + 0.17, pow-1.6
   lobe) reads as discrete swelling rings but creases more on the tube's 24 spokes. The slam is the same in all three */
const WAVE_MODE = (() => { try { const m = localStorage.getItem("snaptrap-wave"); return m === "classic" || m === "lobes" ? m : "deep"; } catch (e) { return "deep"; } })();   // (round 8: deep is the default: it passes wave_check on the 48-spoke wall)
const GUL_LOBES = WAVE_MODE !== "classic", WAVE_DEEP = WAVE_MODE === "deep";
const GUL_LAM = SLV_LAM, GUL_LN = 6, GUL_LD = WAVE_DEEP ? 0.13 : 0.06, GUL_LL = WAVE_DEEP ? 0.17 : 0.035, GUL_LV = 0.852;   // ring spacing, lobes per ring, ring-wide depth, the lobes' extra depth (x the radius), the waves' speed
const GUL_LK = Math.round(GUL_LEN / GUL_LAM) + 2, GUL_LA = new Float32Array(GUL_LK), GUL_LQ = new Float32Array(3), GUL_LP = new Float32Array(3), GUL_LS = new Float32Array(gulWall.nF);   // per RING (round 8; was per row): its contraction; per fine vertex: its lobe share (the paint)
function gulLobeEnv(tau) {
  if (tau < -0.4 || tau > 1.5) return 0;
  if (tau < 0) return -0.13 * Math.sin(Math.PI * (tau + 0.4) / 0.4) ** 2;                            // the swell ahead of it
  if (tau < 0.2) return sst(tau / 0.2) - 0.13 * (1 - sst(tau / 0.08));                                 // the lobes inflate (from the swell)
  if (tau < 0.36) return 1;                                                                            // clamped, held
  if (tau < 0.8) { const u = (tau - 0.36) / 0.44; return 1 - 1.14 * sst(u); }                          // they sag, through rest a little
  return -0.14 * (1 - sst((tau - 0.8) / 0.7));                                                         // and settle back
}
const gulWaveStr = (n) => 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(n * 12.9898 + 4.1) * Math.cos(n * 3.7));   // beat to beat
const gulLobeAt = (x) => WAVE_DEEP ? Math.pow(0.5 + 0.5 * Math.cos(x), 1.6) : 0.5 + 0.5 * Math.cos(x);   // a lobe round the ring (deep: plumper, creased between)
const gulLobeEnds = (um) => sm(0.35, 0.9, um) * (1 - sm(GUL_LEN - 0.75, GUL_LEN - 0.3, um));   // (round 8: not at the throat's weld nor the cardia's mouth)
function gulLobes(tt, mHer) {
  const L = GUL_LEN, on = sm(T_THROAT + 0.3, T_THROAT + 0.9, tt) * (1 - sm(T_FALL - 0.2, T_FALL + 0.4, tt));
  for (let kr = 0; kr < GUL_LK; kr++) {
    const uk = kr * GUL_LAM; let a = 0, neg = 0;
    if (on > 0) {
      for (let w = 0; w < GUL_NW; w++) { const x = tt * GUL_LV + w * L / GUL_NW, ph = x % L, n = Math.floor(x / L) * GUL_NW + w; let d = ph - uk; if (d < -0.5 * L) d += L;
        const e = gulLobeEnv(d / GUL_LV) * gulWaveStr(n); if (e > a) a = e; if (e < neg) neg = e; }
      const ra = ringAt(tt, uk); if (ra > a) a = ra;                                                   // (the pump's own rings: the grip at her and the push behind her)
      const sl = gulSlamW(tt); if (sl > 0) a = Math.max(a, sl * Math.exp(-Math.pow((uk - (mHer - 0.2)) / 0.9, 2)));
      a = (a > 0 ? a : neg) * on;
    }
    GUL_LA[kr] = a;
  }
}
/* the gullet's fine grid: skin, sculpt (rings bunch and folds deepen where it contracts), clamp out past her */
const GUL_MR = new Float32Array(gulWall.nF), GUL_RHO = new Float32Array(gulWall.nF);   // per fine vertex: how far out it must stay (where its spoke leaves her), its radius (the smoothing pass)
const GUL_RK = new Float32Array(gulWall.nF), GUL_PROT = new Float32Array(gulWall.nF), GUL_NLR = new Uint8Array(GUL_SEGF + 1), GUL_LW = new Float32Array(GUL_SEGF + 1), GUL_SLOPE = 0.9, GUL_SLOPE_C = 1.1;   // the radius before her clamp, the least the envelope may bring it in to (lens, side chambers), which rings cross her, their lumps' share; the steepest the wall may rise (down the tube, round it)
const GUL_EX = new Float32Array(GUL_RADF + 1), GUL_EY = new Float32Array(GUL_RADF + 1), GUL_EW = new Float32Array(GUL_RADF + 1), GUL_DROP = (MAW_LO ? 0.022 : 0.016) / GUL_SPF, GUL_DN = Math.round(6 * GUL_SPF);   // (per spoke: the same fall-off round the ring in metres per radian at any spoke count; how many spokes the dilation reaches)   // per spoke: her exit, and that dilated round the ring
/* how hard the gullet wraps onto her (0..1 of the way from its own goal in to her surface + GUL_MG): a snug grip all the way down, slammed
   fully home on each beat of the ring (gulBeat's fast attack), at the squeeze and when the ring behind her drives her on */
/* round 16 ("b16g", BOLD_GUL, the lead's contact measure: the wrap jumped 25-70 points in 0.05 s at the slam and the unchoke): the WALL's
   share of the slam and the choke, eased (her pose, the thud, the black cut and the hit-stop keep 10_pose's slamSt / chokeSt): the slam
   closes over GUL_SLAM_IN (accelerating, fastest on the impact, as before) and hands over to the choke over 0.9 s, the choke lets go over 0.7 s from T_UNCHOKE - 0.25 */
const GUL_SLAM_IN = 0.35;
const gulSlamW = (t) => { if (!GUL_FBOLD) return slamSt(t); if (t <= T_SLAM - GUL_SLAM_IN || t >= T_SLAM + SLAM_HOLD + 0.8) return 0; const u = clamp((t - T_SLAM + GUL_SLAM_IN) / GUL_SLAM_IN, 0, 1);
  return u * u * (1 - sm(T_SLAM + SLAM_HOLD - 0.1, T_SLAM + SLAM_HOLD + 0.8, t)); };
const gulDriveW = (t) => { if (!GUL_FBOLD) return gulDrive(t); let a = 0; for (let k = 0; k < 6; k++) a += gulDrive(t - k * 0.03); return a / 6; };   // (its pulses start as a step: averaged over 0.15 s, the wrap's share eases in)
const gulSqW = (t) => { if (!GUL_FBOLD) return gulSq(t); let a = 0; for (let k = -3; k <= 3; k++) a += gulSq(t + k * 0.06) * (4 - Math.abs(k)); return a / 16; };   // (the squeeze's grip on the wall: its 0.25 s let-go at the unchoke, eased over ~0.6 s)
const gulChokeW = (t) => GUL_FBOLD ? sm(T_CHOKE - 0.2, T_CHOKE + 0.15, t) * (1 - sm(T_UNCHOKE - 0.25, T_UNCHOKE + 0.45, t)) : chokeSt(t);
const gulWrap = (t) => sm(T_GULP + 0.02, T_GULP + 0.4, gulpW(t)) * (1 - sm(T_FALL + 0.1, T_FALL + 0.55, t)) * (1 - 0.5 * reliefSlack(t)) * ((MAW_LO ? 0.97 : 0.92) + (MAW_LO ? 0.03 : 0.08) * Math.max(gulBeat(t) * sm(0.05, 0.3, gulSqW(t)), pulse(T_SQUEEZE, 1.0, t), Math.min(1, gulDriveW(t)), valveSh(t), valveHip(t), gulChokeW(t), cardRing(t), gulSlamW(t)));
/* one vertex of flesh on its spring toward where the pass wants it (FP/FV at q, the target WS at o): critically damped at w, and never
   accelerated harder than FLESH_AMAX (a target that jumps half a metre in a frame, the neck let go by her body, is crossed in ~0.15 s) */
const FLESH_AMAX = 70;
function fleshStep(FP, FV, q, WS, o, steps, h, w) {
  let x = FP[q], y = FP[q + 1], z = FP[q + 2], vx = FV[q], vy = FV[q + 1], vz = FV[q + 2]; const gx = WS[o], gy = WS[o + 1], gz = WS[o + 2], w2 = w * w, d = 2 * w;
  for (let k = 0; k < steps; k++) { let ax = w2 * (gx - x) - d * vx, ay = w2 * (gy - y) - d * vy, az = w2 * (gz - z) - d * vz; const a = Math.sqrt(ax * ax + ay * ay + az * az);
    if (a > FLESH_AMAX) { const f = FLESH_AMAX / a; ax *= f; ay *= f; az *= f; } vx += ax * h; vy += ay * h; vz += az * h; x += vx * h; y += vy * h; z += vz * h; }
  FP[q] = x; FP[q + 1] = y; FP[q + 2] = z; FV[q] = vx; FV[q + 1] = vy; FV[q + 2] = vz;
}
/* a vertex the spring left inside her margin: only as far toward the target (which is clear of her) as it takes to be clear, and the
   spring keeps that motion as its velocity (a hard reset each frame made the flesh resting on her buzz) */
function fleshOut(FP, FV, q, WS, o, mg, dt, sdf = bodySD) {
  const x0 = FP[q], y0 = FP[q + 1], z0 = FP[q + 2], dx = WS[o] - x0, dy = WS[o + 1] - y0, dz = WS[o + 2] - z0; let lo = 0, hi = 1;
  for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (sdf(x0 + dx * m, y0 + dy * m, z0 + dz * m) >= mg) hi = m; else lo = m; }
  FP[q] = x0 + dx * hi; FP[q + 1] = y0 + dy * hi; FP[q + 2] = z0 + dz * hi;
  const k = hi / Math.max(dt, 1e-3); for (let c = 0; c < 3; c++) FV[q + c] = clamp(FV[q + c] + [dx, dy, dz][c] * k, -1.5, 1.5);
}
/* the gullet's run over the dome down to its mouth (the cardia's end) carries the stomach's inertia too (stoFlesh, STO_FW): as she
   dropped out of it the clamp that held it round her let go in one frame, and the mouth, the collar and the neck sewn to it jumped back */
/* round 16 ("b16g", BOLD_GUL; read here from localStorage, 12a5 loads after this): the flesh's inertia over the WHOLE gullet from the
   gulp on (it was the last 2.6 m from the second mouth on): no wall vertex is flung faster than FLESH_AMAX except where it is held off her
   (the clamp, exact) or opened round the lens, so the rings' pops (a ring riding her stick-slip travel) and the hug / let-go snaps ease */
const GUL_FR0 = GUL_FBOLD ? 2 : Math.round(GUL_SEGF * (1 - 2.6 / GUL_LEN)), GUL_FP = new Float32Array((GUL_SEGF + 1 - GUL_FR0) * gulWall.colsF * 3), GUL_FV = new Float32Array(GUL_FP.length), GUL_FT = { t: null };
const GUL_FX = new Uint8Array(GUL_FP.length / 3), GUL_FD0 = new Float32Array(GUL_FP.length), GUL_FD1 = new Float32Array(GUL_FP.length);   // (round 16: gulFleshSmooth's exact marks and lag buffers)
function gulFlesh(t) {
  const W = gulWall, WS = W.WS, o0 = GUL_FR0 * W.colsF * 3, n = GUL_FP.length, FP = GUL_FP, FV = GUL_FV, lt = GUL_FT.t;
  if (lt === null || t < lt - 1e-6 || t - lt > 0.25 || t < (GUL_FBOLD ? T_THROAT + 0.5 : T_SPHINCTER - 0.3)) { FP.set(WS.subarray(o0, o0 + n)); FV.fill(0); GUL_FT.t = t; return; }   // (from the second mouth on: the drop)
  const dt = t - lt; GUL_FT.t = t; if (dt < 1e-5) { WS.set(FP, o0); return; }
  const steps = Math.max(1, Math.ceil(dt / (1 / 60))), h = dt / steps, w = STO_FW, w2 = w * w, her = gutS.body && BP.t !== null, box = BP.box;
  const PM = W.PM, GC = gulF.C, cols = W.colsF, cp = cam.position, hm = GUL_FBOLD ? herM(t) : 0, rM = GUL_LEN / (W.rowsF - 1);
  if (GUL_FBOLD) GUL_FX.fill(0);
  for (let q = 0; q < n; q += 3) { const o = o0 + q, vi = o / 3, r = (vi / cols) | 0;
    const lensN = (WS[o] - cp.x) ** 2 + (WS[o + 1] - cp.y) ** 2 + (WS[o + 2] - cp.z) ** 2 < 0.36; if (lensN && GUL_FBOLD) GUL_FX[q / 3] = 1;
    const wv = GUL_FBOLD ? w * (1 + 2 * (GUL_WRACK ? Math.max(GULW_RQ[r], GULW_GE[r]) : GULW_RQ[r]) * (1 - sm(1.2, 1.8, Math.abs(r * rM - hm)))) : w, sv = wv > w ? Math.max(steps, Math.ceil(dt * wv / 0.4)) : steps;   // (bold: stiffer under a ring's peak on her (within 1.8 m of her along the tube: the coil brings rows far down it past her), which must close on her moving body: at STO_FW it trailed her by 2v/w, a third of the grip lost)
    if (PM[vi] > 0 || lensN) {   // (held off her by the clamp or its dome, or opened round the lens: exactly there, never inside it)
      const cx = GC[r * 3], cy = GC[r * 3 + 1], cz = GC[r * 3 + 2];
      if ((FP[q] - cx) ** 2 + (FP[q + 1] - cy) ** 2 + (FP[q + 2] - cz) ** 2 < (WS[o] - cx) ** 2 + (WS[o + 1] - cy) ** 2 + (WS[o + 2] - cz) ** 2) { for (let c = 0; c < 3; c++) { FV[q + c] = clamp((WS[o + c] - FP[q + c]) / dt * 0.5 + FV[q + c] * 0.5, -1.5, 1.5); FP[q + c] = WS[o + c]; } GUL_FX[q / 3] = 1; continue; } }
    fleshStep(FP, FV, q, WS, o, sv, dt / sv, wv);
    if (her) { const x = FP[q], y = FP[q + 1], z = FP[q + 2]; if (x > box[0] - 0.12 && y > box[1] - 0.12 && z > box[2] - 0.12 && x < box[3] + 0.12 && y < box[4] + 0.12 && z < box[5] + 0.12) {
      const pk = GUL_PERI ? PERI_KR[r] : 0, sdf = pk > 0 && pk < 0.97 && GSQ_FINE.t === t ? (a, b, c) => gsqFineSD(a, b, c, gulF.T[r * 3], gulF.T[r * 3 + 1], gulF.T[r * 3 + 2]) : bodySD;
      if (sdf(x, y, z) < GUL_MGE * 0.9) fleshOut(FP, FV, q, WS, o, GUL_MGE * 0.9, dt, sdf); } }   // (never into her margin)   (r6 review, peri: her drawn squashed body, 12a6 gsqRawSD: the squashed proxy's capsule ends stand fat)
  }
  if (GUL_FBOLD) { gulFleshSmooth(WS, o0, cols, hm, rM); return; }
  WS.set(FP, o0);
}
/* round 16 ("b16g", BOLD_GUL; the lead: creases at 26.38 and 33.3 since the flesh took the whole gullet): what is drawn is the target plus
   the flesh's lag (FP - target) smoothed over its neighbours (GUL_FSM passes of a 4-neighbour average, half weight to itself), except
   where it was snapped exact (held off her, the lens: GUL_FX), whose zero lag the neighbours ease toward. FP itself stays the flesh's state.
   A lagged vertex next to an exact one stood as a step: the crease */
const GUL_FSM = 2, GUL_FBEH = 0.8;
function gulFleshSmooth(WS, o0, cols, hm, rM) {
  const FP = GUL_FP, n = FP.length, FX = GUL_FX, per = cols - 1, nr = n / 3 / cols; let D = GUL_FD0, E = GUL_FD1;
  for (let q = 0; q < n; q++) D[q] = FP[q] - WS[o0 + q];
  for (let it = 0; it < GUL_FSM; it++) {
    for (let r = 0; r < nr; r++) for (let c = 0; c < cols; c++) { const v = r * cols + c, q = v * 3;
      if (FX[v]) { E[q] = 0; E[q + 1] = 0; E[q + 2] = 0; continue; }
      const cl = c === 0 ? per - 1 : c - 1, cr = c >= per - 1 ? (c + 1) % per : c + 1, a = (r * cols + cl) * 3, b = (r * cols + cr) * 3, u = (Math.max(0, r - 1) * cols + c) * 3, d = (Math.min(nr - 1, r + 1) * cols + c) * 3;
      for (let k = 0; k < 3; k++) E[q + k] = 0.5 * D[q + k] + 0.125 * (D[a + k] + D[b + k] + D[u + k] + D[d + k]); }
    for (let r = 0; r < nr; r++) { const q0 = r * cols * 3, q1 = q0 + per * 3; E[q1] = E[q0]; E[q1 + 1] = E[q0 + 1]; E[q1 + 2] = E[q0 + 2]; }   // (the seam column is the first)
    const T = D; D = E; E = T; }
  for (let r = 0; r < nr; r++) { const k = sm(-GUL_FBEH - 0.6, -GUL_FBEH, (GUL_FR0 + r) * rM - hm); if (k <= 0) continue; for (let q = r * cols * 3, q1 = q + cols * 3; q < q1; q++) WS[o0 + q] += k * D[q]; }   // (none of the lag shown on the rings more than GUL_FBEH behind her: the ring rolling off her fed a fold there, 26.38)
}
/* the rings round the lens stay open: fully within GUL_LENS_R of it (as before), then easing back onto the wall's own over GUL_LENS_F (a
   smootherstep in the distance). It was a plateau that dropped to nothing on the first ring past 0.45 m: a contraction wave reaching the
   lens stood as a cliff one ring wide (a 0.4 m ring next to a 0.12 m one), sharp edges and a jolt on every frame the lens moved a ring */
/* round 7, the slam's contact: where the walls smash onto her (gulTight > 0) each ring's spoke exits are taken off her DRAWN surface (the
   sleeve's CPU-skinned samples, 12a1 slvSkin: the outermost vertex per cell, octant and bone; half their pad) instead of the round capsules,
   which stand 3-8 cm off her flanks and back: the wall lands on her to a few mm. Per sample its two nearest rows and spokes take
   rho cos(dTheta) / cos(half a spoke) (the chord between two spokes still clears it), + GUL_TMG; round 8: the GUL_TJ nearest spokes each side
   (the finer wall's spokes are closer than her samples: a spoke none of them reached kept the capsules' exit, 3-8 cm out, a bump). GUL_TX per fine vertex (0: no sample) */
const GUL_TDROP = 0, GUL_TBLUR = 0, GUL_TJ = Math.round(GUL_SPF), GUL_TMG = MAW_LO ? 0.009 : 0.004, GUL_TX = new Float32Array(gulWall.nF), GUL_TF = { t: null, a: 0, b: -1, cls: null };
// which samples are her trunk and legs (skinned, their main bone the pelvis, spine, pouch, shirt panels, a thigh or shin): those take the
// wall in to half their pad; the rest of her (head, ears, hair, arms, hands, feet, gear) keeps its whole pad + 8 mm, the tail + 10 mm
function gulTightCls() { const SM = SLV_SM, c = new Uint8Array(SM.n), B = new Set([R.pelvis, R.spine, R.pouch, R.coatF, R.coatB]);
  for (const L of [R.legL, R.legR]) if (L) for (const k of ["hp", "kn"]) if (L[k]) B.add(L[k]);   // (her feet / boots: the whole pad, like her arms)
  for (const E of SM.list) { if (!E.sk) continue; const bones = E.m.skeleton.bones;
    for (let q = 0; q < E.k; q++) { let bb = 0, bw = -1; for (let f = 0; f < 4; f++) if (E.bW[q * 4 + f] > bw) { bw = E.bW[q * 4 + f]; bb = E.bI[q * 4 + f]; } if (B.has(bones[bb]) && bw > 0.6) c[E.o + q] = 1; else if (R.tail && R.tail.includes(bones[bb])) c[E.o + q] = 2; } }
  return c; }
const gulTight = (t) => gulSlamW(t);
/* sph18 batch 3 (slam): the throat's clamp. From the gulp until gul18's grip takes over (12a5 gulGripOn), every row round her lies on her
   (on her body's capsules, as the rest of the gullet: on her drawn surface, gulTightField, the chords between spokes cut 9 mm into her
   elbows): wrapped all the way, no tonic gap off her, and under a wave's ring each spoke goes onto
   her (not round at her widest exit: that stood the wall off her narrow side by up to 30 cm, the tube twice her width in the section) */
/* sph18 batch 4 (slam): the cardia's clamp. While the cardia has her (chewEnv "car"), the gullet's last GUL_CAR_L metres (its rows into the
   ring) lie on her the same way: the user's standing direction, the sphincters completely hug her whenever they are clenched */
const GUL_CAR_L = 1.5, gulCarClamp = (t) => SPH_SLAM ? sm(0.03, 0.3, chewEnv("car", t)) * (1 - sm(T_SPHINCTER + 2.2, T_SPHINCTER + 2.6, t)) : 0;
   // (eased off over the last 0.4 s of "Chewed through (section)", before the cut to the locked "From below: the bulbs": the ring's band
   //  already lies on her there and after, no daylight through it (tools/ring_gap.cjs), and laid on her head the gullet's cut band
   //  covered her face in the locked "She might get out (her face)", 53.9)
const gulThrClamp = (t) => SPH_SLAM ? sm(THR_CL0, THR_CL1, t) * (1 - gulGripOn(t)) * (1 - sm(T_SPHINCTER - 0.6, T_SPHINCTER - 0.15, t)) : 0;
/* r18 clamp (localStorage snaptrap-gulclamp, default on; "off" is v40.49): the throat's clamp carried down the whole gullet. From the squeeze
   (T_SQUEEZE, her entry into the gullet) until the cardia's clamp takes her (T_SPHINCTER - 0.15), every row round her lies on her body's
   capsules between the rings' passes as the throat's rows do (no tonic gap, no round bore at her widest: onto her own outline); the rings'
   squash (12a6) still crushes her under each pass. Eased in over the 0.3 s before the squeeze and out over the 0.3 s before the cardia's */
const GUL_CLAMP = (() => { try { return localStorage.getItem("snaptrap-gulclamp") !== "off"; } catch (e) { return true; } })();
/* (round 20, clamp18 batch 7: localStorage snaptrap-gul-release "late" (default) | "classic") the clamp (the wall's, and the pins on her
   limbs it drives in 10_pose and 11a) lets go of her after the cut to "Her face: the second mouth" (T_SPHINCTER - 0.1), not in the last
   0.3 s of "The last squeeze (her face)": as her pins came off there her body shifted and a fold of wall swung across the lens for two
   frames (52.12-52.13, both models). She stays squeezed 0.4 s longer */
const GUL_RELLATE = GUL_PERI && (() => { try { return localStorage.getItem("snaptrap-gul-release") !== "classic"; } catch (e) { return true; } })();
const gulGulClamp = (t) => GUL_CLAMP ? sm(T_SQUEEZE - 0.3, T_SQUEEZE, t) * (1 - (GUL_RELLATE ? sm(T_SPHINCTER - 0.05, T_SPHINCTER + 0.25, t) : sm(T_SPHINCTER - 0.45, T_SPHINCTER - 0.15, t))) : 0;
// (under it the wall stands GUL_CLMG off her proxy instead of GUL_MG: 9 mm stood the wall a finger's width off her all the way down)
const GUL_CLMG = MAW_LO ? 0.011 : 0.004; let GUL_MGE = GUL_MG;
/* (r18 clamp, peri batch 1: under the clamp the peristalsis gullet's wall takes the clamp's path (the wrack branch, laid on her outline between
   the waves; under a wave her squashed outline, and the wave's waist off her): peri's own drape (periHullF) stood the wall's jitter p99 at 18 mm.
   Her waves, squash and pins stay peri's. With the clamp off, peri is as before) */
const GUL_PERI_DR = GUL_PERI && !GUL_CLAMP;
// (its full grip only along her body: past her trunk (to her knees: batch 2, her shins and feet slid through the rows and shook it) and head it eases off over GUL_CLEND m, onto the rows only a foot, an ear or the tail
//  cross: laid that hard on a lone foot or ear tip the wall shook as the part slid through the rows, wrack_check's jitter 5 -> 17 mm)
/* (batch 2: the clamp's target held, not jittered: per row and spoke her ray exit EX may rise at once (never into her) but falls back no
   faster than GUL_CLFALL m/s: her limbs' tremor and a capsule's edge sliding across a spoke flicked the exits out and in frame to frame, and
   the wall on her relayed every flick, wrack_check's jitter p99 5 -> 10 mm. A seek (or a step over 0.1 s) takes the raw exits) */
const GUL_CLFALL = 0.08, GUL_EXF = new Float32Array((GUL_SEGF + 1) * (GUL_RADF + 1)), GUL_EXFT = { t: null };
/* (r18 clamp, peri batch 1) under peri + clamp the wall's target radius may OPEN no faster than GUL_RKUP (m/s, divided by the clamp's
   weight, so it hands back as the clamp lets go); closing is at once. At her ends a capsule's end crossing a row's plane switched the row
   off her and back a frame at a time: its radius sawtoothed 126 / 336 / 171 / 348 mm (row 70, 34.25-34.39). The lens floor (PR) still opens at once */
/* (round 19, clamp18 batch 3, qa19 #12: "dark gaps show under her body and round her legs (39.4-40.7), the wall is not hugging her there":
   the folds' side chambers (07a GUL_POCKETS at 7.35 and 8.05 m) lie right under her as the folds section plays, and a sac is never wrapped
   onto her, so they gaped beside her. Peri + clamp, localStorage snaptrap-gul-sacs "shut" (default) | "open": from the folds section's
   first frame (the duct's 5th beat) a sac she lies across is drawn shut, to 10% of its depth, by the clamp's own hold on her rows (gcR, smooth
   along her and fading off her ends), so the wall closes on her there too. The side chamber shot before it (38.44) keeps its sac open */
const GUL_PKFLAT = GUL_PERI && GUL_CLAMP && (() => { try { return localStorage.getItem("snaptrap-gul-sacs") !== "open"; } catch (e) { return true; } })(), GUL_PKS = new Float32Array(gulWall.rowsF).fill(1);
const PERI_TKN = 0.85, PERI_TKB = 0.8, GUL_CLFW = 20, GUL_CLFP = 2, GUL_DBG = new Float32Array((GUL_SEGF + 1) * 8), GUL_RKUP = 0.6, GUL_RKL = new Float32Array((GUL_SEGF + 1) * (GUL_RADF + 1)), GUL_RKLT = { t: null };
/* (round 19, clamp18 batch 4: "always squeezing her roughly"; peri + clamp, localStorage snaptrap-gul-legs "loose" (default, v40.83) | "held")
   held: the clamp's span reaches over her shins and feet too (left out, the rows over her lower legs had no hold and the wall stood 18-36 cm
   off them, 40.5, the folds; held: 11-17 cm, the rest between her legs). OFF by default for now: the wall then lies 4 mm off her feet and her
   tail, which shake on their own (tail.7 p99 39 mm/frame, her feet 6 mm, in v40.83 too: lab18), and copies them: wrack_check 28-36 wall p99
   7.73, 36-46 6.50 (limits 5.2). A partial hold that passes (0.3) closes nothing; a rise limit past her knees does not help. Her tail, hands,
   ears and hair never set the span */
const GUL_LEGHOLD = GUL_PERI && GUL_CLAMP && (() => { try { return localStorage.getItem("snaptrap-gul-legs") !== "loose"; } catch (e) { return true; } })();
/* (batch 6: ON by default) the jitter was not her legs: with lab18's held pose (lab19: her legs tucked, no IK re-aim in the gullet) they are
   rigid on her pelvis and the held wall still flicked, 8.44: the wrap onto her silhouette jumps as her legs' capsule edges cross its spokes.
   So past her knees (0.25-0.4 m below her hip, held rows only) the wall's radius follows its target with a GUL_LEGTAU time constant, both
   ways (her clamp, after, still holds it off her; reset on a seek like every latch here): wall p99 28-36 5.02, 36-46 4.28 */
const GUL_LEGTAU = 0.1, GUL_GCR = new Float32Array(gulWall.rowsF);
const GUL_CLEND = 0.25, GUL_CLX = GUL_LEGHOLD ? /^(ear|hand|thumb|finger|tail|braid|hair)/ : /^(shin|foot|ear|hand|thumb|finger|tail|braid|hair)/, _gcSpan = [0, 0];
function gulClSpan(hm, rows, GC, GT) { const rM = GUL_LEN / (rows - 1), ra = Math.max(0, Math.floor((hm - 1.6) / rM)), rb = Math.min(rows - 2, Math.ceil((hm + 1.6) / rM)); let a0 = 1e9, a1 = -1e9;
  for (let k = 0; k < BP.n; k++) { if (GUL_CLX.test(BP.part[k])) continue; for (const E of [BP.a, BP.b]) { const px = E[k * 3], py = E[k * 3 + 1], pz = E[k * 3 + 2]; let m = null, dP = 0;
    for (let r = ra; r <= rb + 1; r++) { const d = (px - GC[r * 3]) * GT[r * 3] + (py - GC[r * 3 + 1]) * GT[r * 3 + 1] + (pz - GC[r * 3 + 2]) * GT[r * 3 + 2]; if (d < 0) { m = r > ra ? (r - 1 + dP / Math.max(1e-6, dP - d)) * rM : r * rM; break; } dP = d; }
    if (m === null) m = (rb + 1) * rM; if (m < a0) a0 = m; if (m > a1) a1 = m; } }
  _gcSpan[0] = a0; _gcSpan[1] = a1; return _gcSpan; }
gulWall.TX = GUL_TX; gulWall.TF = GUL_TF;   // (tools: tools/slam_check.js)
window.__gulcl = { W: gulWall, FX: GUL_FX, MR: GUL_MR, RK: GUL_RK, FR0: GUL_FR0, on: GUL_CLAMP, k: (t) => gulGulClamp(t), rq: () => GULW_RQ, ge: () => GULW_GE, mge: () => GUL_MGE, dbg: () => GUL_DBG, pok: () => gulF.pok, T: [T_SQUEEZE, T_SPHINCTER] };   // (tools: tools/wrack_check.js, r18 clamp)
function gulTightField(t, a, b) {
  if (GUL_TF.t === t && GUL_TF.a === a && GUL_TF.b === b) return; GUL_TF.t = t; GUL_TF.a = a; GUL_TF.b = b;
  const W = gulWall, cols = W.colsF, per = cols - 1, base = W.base, GC = gulF.C, GT = gulF.T, iR = 1 / GUL_R, ch = 1 / Math.cos(Math.PI / per), TX = GUL_TX;
  TX.fill(0, a * cols, (b + 1) * cols); slvSkin(); const SM = SLV_SM, P = SM.P, K = SM.K, PAD = SM.PAD, n = SM.n;
  if (!GUL_TF.cls || GUL_TF.cls.length !== n) GUL_TF.cls = gulTightCls(); const CL = GUL_TF.cls;
  for (let q = 0; q < n; q++) { if (K[q] < 0) continue; const px = P[q * 3], py = P[q * 3 + 1], pz = P[q * 3 + 2];
    let i = -1, dPrev = 0; for (let r = a; r <= b; r++) { const d = (px - GC[r * 3]) * GT[r * 3] + (py - GC[r * 3 + 1]) * GT[r * 3 + 1] + (pz - GC[r * 3 + 2]) * GT[r * 3 + 2]; if (d < 0) { i = r - 1; break; } dPrev = d; }
    if (i < a) continue;
    for (let r = i; r <= Math.min(b, i + 1); r++) { const cx = GC[r * 3], cy = GC[r * 3 + 1], cz = GC[r * 3 + 2], tx = GT[r * 3], ty = GT[r * 3 + 1], tz = GT[r * 3 + 2];
      let vx = px - cx, vy = py - cy, vz = pz - cz; const dd = vx * tx + vy * ty + vz * tz; vx -= dd * tx; vy -= dd * ty; vz -= dd * tz; const rho = Math.hypot(vx, vy, vz); if (rho < 1e-4) continue;
      const o0 = r * cols * 3, ex = (base[o0] - cx) * iR, ey = (base[o0 + 1] - cy) * iR, ez = (base[o0 + 2] - cz) * iR, o1 = o0 + 3, fx = (base[o1] - cx) * iR, fy = (base[o1 + 1] - cy) * iR, fz = (base[o1 + 2] - cz) * iR;
      const bx = ty * ez - tz * ey, by = tz * ex - tx * ez, bz = tx * ey - ty * ex, sg = fx * bx + fy * by + fz * bz >= 0 ? 1 : -1;   // (which way round the spokes run)
      let th = Math.atan2(sg * (vx * bx + vy * by + vz * bz), vx * ex + vy * ey + vz * ez); if (th < 0) th += 2 * Math.PI;
      const fj = th / (2 * Math.PI) * per, j0 = Math.floor(fj), e = CL[q] === 1 ? 0.5 * PAD[q] + GUL_TMG : PAD[q] + GUL_TMG + (CL[q] === 2 ? 0.015 : 0.008);   // (her thin parts - ears, tail, fingers - keep their whole pad and more)
      for (let j = j0 + 1 - GUL_TJ; j <= j0 + GUL_TJ; j++) { const jj = ((j % per) + per) % per, da = (fj - j) * 2 * Math.PI / per, x = rho * Math.cos(da) * ch + e, v = r * cols + jj; if (x > TX[v]) TX[v] = x; } }
  }
  for (let r = a; r <= b; r++) TX[r * cols + per] = TX[r * cols];
}
const GUL_LENS_R = 0.45, GUL_LENS_F = 0.4;
/* round 18 r6 review (peri): the relaxed wall is a soft drape ON her. Per row the radial function of the convex hull of her ray exits round
   the tube's centre (a membrane stretched over her: exact on her convex outline, straight across a hollow, between her legs or an arm and her
   side), then sagged PERI_SAG of the way back into each hollow toward her own exit there. Spokes that miss her take a point at half her widest
   (the hull closes round her, never through the centre). (The dilation GUL_EY is a max over the neighbouring spokes less GUL_DROP a spoke: on
   a convex outline steeper than the drop it stood 3-8 cm off her all round) */
const PERI_HOLD = new Float32Array((GUL_SEGF + 1) * (GUL_RADF + 1)), PERI_KR = new Float32Array(GUL_SEGF + 1), PERI_RX = new Float32Array(GUL_RADF + 1), PERI_HY = new Float32Array(GUL_RADF + 1), _phX = new Float32Array(GUL_RADF + 1), _phY = new Float32Array(GUL_RADF + 1), _phK = new Int32Array(GUL_RADF + 2), PERI_SAG = 0.8;
/* r7 review (peri): the drape round her on a row, continuous in time (every term goes to its limit as a disc of her enters or leaves the
   row, so the wall never pops): her fine discs (12a6 gsqFineDiscs) in the row's plane; the radial function of the convex hull of them and a
   centre disc PERI_R0 (from the hull's support h(phi) = max(PERI_R0, v.u + r): rho(theta) = min h(phi) / cos(theta - phi)); sagged toward
   each spoke's own soft exit (a disc's exit weighted by how squarely the spoke crosses it: 0 at a graze) by PERI_SAG; and the row's presence,
   her widest disc there (PERI_HY then blends from the relaxed tube to the drape over its first PERI_PW m). Returns the presence weight */
const PERI_SMG = 0.004, PERI_HSW = 0.04, PERI_OWNF = 0.002, PERI_FPAD = 0.005, PERI_OW = new Float64Array(GUL_RADF + 1), PERI_R0 = 0.06, PERI_PA0 = 0.035, PERI_PW = 0.13,   // (r7 review: presence from how much of her is in the section (the root of her discs' summed r^2: her trunk, or both thighs, take it all; a hand on its own next to nothing): off her widest disc alone a hand sliding through the plane pulled the whole row in to a 6 cm loop round it and let it out again, frame to frame (row 16, 27.03))
      _phUx = new Float64Array(GUL_RADF + 1), _phUy = new Float64Array(GUL_RADF + 1), _phUz = new Float64Array(GUL_RADF + 1), _phH = new Float64Array(GUL_RADF + 1), _phW = new Float64Array(GUL_RADF + 1);
function periHullF(nF, cx, cy, cz, per, sag) {
  let P = 0; for (let k = 0; k < per; k++) _phH[k] = PERI_R0;
  for (let q = 0; q < nF; q++) { const d = q * 4, vx = GSQ_FD[d] - cx, vy = GSQ_FD[d + 1] - cy, vz = GSQ_FD[d + 2] - cz, r = GSQ_FD[d + 3]; P += r * r;
    const sw = sm(0, PERI_HSW, r); for (let k = 0; k < per; k++) { const h = (vx * _phUx[k] + vy * _phUy[k] + vz * _phUz[k] + r) * sw; if (h > _phH[k]) _phH[k] = h; } }   // (r7: a disc's support grows from the row's centre with its radius: a sliver of hand far off the axis appearing in the plane took the hull out to it in a frame, 12 to 29 cm (row 158, 37.59))
  for (let j = 0; j < per; j++) { let rho = 1e9; for (let k = 0; k < per; k++) { const c = _phUx[j] * _phUx[k] + _phUy[j] * _phUy[k] + _phUz[j] * _phUz[k]; if (c > 1e-3) { const v = _phH[k] / c; if (v < rho) rho = v; } }   // (r7: every half-plane in front of the spoke (h >= PERI_R0 > 0, so h / c grows without bound toward c = 0 and the cutoff never decides): a cutoff at c 0.3 dropped a half-plane that was the binding one, and the spoke's radius flipped 0.16 / 0.26 frame to frame (row 66, 30.6))
    let own = -1e9, ownB = -1e9, w = 0; for (let q = 0; q < nF; q++) { const d = q * 4, vx = GSQ_FD[d] - cx, vy = GSQ_FD[d + 1] - cy, vz = GSQ_FD[d + 2] - cz, r = GSQ_FD[d + 3], b = vx * _phUx[j] + vy * _phUy[j] + vz * _phUz[j], p2 = vx * vx + vy * vy + vz * vz - b * b;
      if (b + r <= 0) continue; const pp = Math.sqrt(Math.max(0, p2)), e = (pp < r ? b + Math.sqrt(r * r - p2) : b - (pp - r) * (pp - r) / PERI_OWNF) * sm(0, 0.02, r); if (e > own) own = e;
      { const rb = Math.max(0, r - GSQ_FDP[q] + PERI_FPAD), eb = (pp < rb ? b + Math.sqrt(rb * rb - p2) : b - (pp - rb) * (pp - rb) / PERI_OWNF) * sm(0, 0.02, rb); if (eb > ownB) ownB = eb; } if (pp < r) { const ww = sst(Math.min(1, (r - pp) / (0.5 * r))); if (ww > w) w = ww; } }   // (r7: own is the spoke's true far exit through her discs (never under it: a target inside a limb was thrown out past it by the safety pass, or not, frame to frame, 38.14), carried on past a grazed disc's tangent point and falling away, so it never jumps; how far the wall sags to it is w's)
    if (own < 0) own = 0; PERI_OW[j] = Math.max(0, ownB);
    own = Math.min(own, rho); PERI_HY[j] = rho - sag * w * (rho - own); }
  PERI_HY[per] = PERI_HY[0]; return sm(PERI_PA0, PERI_PW, Math.sqrt(P)); }
function periHull(EX, per, wMx, sag = PERI_SAG) {
  const r0 = 0.5 * wMx, rr = (j) => EX[j] > 0 ? EX[j] : r0; let n = 0;
  for (let j = 0; j < per; j++) { const th = j / per * 2 * Math.PI, r = rr(j); _phX[j] = r * Math.cos(th); _phY[j] = r * Math.sin(th); }
  // the hull of a star-shaped ring of points about the origin: drop every reflex vertex (the ring is short: 48), starting from the widest (on the hull)
  let jm = 0; for (let j = 1; j < per; j++) if (rr(j) > rr(jm)) jm = j;
  const crs = (a, b, c) => (_phX[b] - _phX[a]) * (_phY[c] - _phY[a]) - (_phY[b] - _phY[a]) * (_phX[c] - _phX[a]);
  for (let k = 0; k <= per; k++) { const j = (jm + k) % per; while (n >= 2 && crs(_phK[n - 2], _phK[n - 1], j) <= 0) n--; if (k < per) _phK[n++] = j; }
  _phK[n] = _phK[0];
  for (let h = 0; h < n; h++) { const a = _phK[h], c = _phK[h + 1], span = (c - a + per) % per || per, ex = _phX[c] - _phX[a], ey = _phY[c] - _phY[a];
    for (let s = 0; s <= span; s++) { const j = (a + s) % per, th = j / per * 2 * Math.PI, ux = Math.cos(th), uy = Math.sin(th), den = ux * ey - uy * ex;
      const R = Math.abs(den) > 1e-9 ? (_phX[a] * ey - _phY[a] * ex) / den : rr(j), own = EX[j] > 0 ? EX[j] : 0;
      PERI_HY[j] = own > 0 ? Math.max(own, R - sag * (R - own)) : R; } }
  PERI_HY[per] = PERI_HY[0]; }
const GUL_GQK = 1.7, WR_GAPW = 0.0, WR_TWMIN = 0.42, PERI_PAD = 0.002, PERI_DRAPE = 0.0, PERI_GB = 0.1, PERI_BPAD = 0.004, PERI_RMIN = 0.3 * GUL_R;   // (PERI_RMIN: where the tube's centre line runs close by her surface (her body off to one side, legs folded) the drape's radius there never under this: the radial wall folded on the centre line)   // (round 18, gul18, GUL_WRACK: under a ring or the grip the row is round, WR_GAPW past her widest point at least: r4, with her arms, legs and tail pinned in to her (10_pose gulGripPin) that is her pinned outline, never an outstretched limb)
   // (round 18, gul18, GUL_WRACK: under a ring the row is round, WR_GAPW past her widest point at least)   // (round 16, b16g, GUL_GQK: bold, how fast a ring's squeeze takes the wall all the way onto her outline: at its peak (> 0.6) fully, released as it eases)
const gulLensK = (dc, iR) => dc < GUL_LENS_R ? Math.min(1, (dc + 0.16) * iR) : 1 - sst((dc - GUL_LENS_R) / GUL_LENS_F);
/* (r20 clamp18, wrack_check: the wall's p99 jitter came from a wave ring closing: as its steep front swept down the rows the hard slope limit
   below (each row no more than GUL_SLOPE a cell past its neighbour) took over one row after another, a kink in each row's closing at each
   handover, nearly every frame: its radius closed in a sawtooth (steps -19 -28 -22 -23 -25 -17 -23 -15 mm at 44.0). GUL_SOFTSL: the limit
   eases in over GUL_SLK of radius (C1, never past the hard limit, no change while a row is more than GUL_SLK / 2 under it): -15 -31 -38
   -40 -38 -32 -25 -17. And the clamp's span along her (gulClSpan: her head to her feet' tips) eases its ends over GUL_SPANTAU: her feet's
   surges (lab18) moved its end in jumps and the wall's hold on her jumped 30-40 mm a frame where her feet lead. And batch 6's radius
   filter on her held legs' rows now steadies every clamped row: opening over GUL_LEGTAU, closing onto her over GUL_CLOSETAU (her legs' rows
   both ways over GUL_LEGTAU as before): the clamp's wrap copied her outline's jumps (a spoke's exit off a limb) onto the wall. Her ends
   (GUL_XW: from 0.15 m inside each of the span's ends to ~0.4 m past its foot end, her toes, and ~0.8 m past its head end, her ear tips
   and her raised hands: her left hand swept by the wall at 30.0 and it snapped back 50 mm a frame; under either clamp, exK) whatever the clamp's share there: the
   wall does not chase an ear tip frame by frame (opens over GUL_LEGTAU, closes over GUL_XTAU). And under the throat's clamp (exT) too:
   as it let go at T_SQUEEZE - 0.45 the wall on her thigh jumped +37 / -53 mm a frame. Under a wave ring's peak (GULW_RQ 0.3..0.7)
   the close is not eased at all: the ring shuts onto her as it rolls over her (the parent's rule: the gullet always squeezes her; with
   the close eased everywhere the hug under a ring's peak had fallen 71/88/88/96% -> 58/79/83/92%; a ring's own close is smooth since
   the soft slope limit). A cap on the eased close's lag (8 mm) won the hug back but the jitter with it. snaptrap-gul-steady "steady" | "classic" (v41.02) */
const GUL_SOFTSL = GUL_PERI && (() => { try { return localStorage.getItem("snaptrap-gul-steady") !== "classic"; } catch (e) { return true; } })(), GUL_SLK = 0.04;
const GUL_CLOSETAU = 0.035, GUL_XTAU = 0.07, GUL_XW = new Float32Array(gulWall.rowsF), GUL_SPANTAU = 0.08, GUL_SPL = { t: null, a: 0, b: 0 };
function gulClSpanS(t, hm, rows, GC, GT) { const S = gulClSpan(hm, rows, GC, GT); if (!GUL_SOFTSL) return S; const L = GUL_SPL;
  if (L.t !== t) { const fresh = L.t === null || t < L.t - 1e-6 || t - L.t > 0.1; if (fresh) { L.a = S[0]; L.b = S[1]; } else { const k = 1 - Math.exp(-(t - L.t) / GUL_SPANTAU); L.a += (S[0] - L.a) * k; L.b += (S[1] - L.b) * k; } L.t = t; }
  S[0] = L.a; S[1] = L.b; return S; }
const gulSoftLim = (r, lim) => { const d = r - lim + 0.5 * GUL_SLK; return d <= 0 ? r : d < GUL_SLK ? r - d * d / (2 * GUL_SLK) : lim; };
/* round 20 (clamp18, "peri-vis"): the waves made to READ. localStorage `snaptrap-peri-vis` = "on" (default) | "classic". User: "the gullet
   doesn't seem to have waves at all". Measured (v41.06, film lens): only 4 waves (PERI_TC, ~8 s apart), and on her the crest's wall (150-180 mm
   off the axis) was no tighter than the wall already lying on her (stretch min 137-160): no visible pinch, the "bulge" either side her own
   shape. This pass, on the wall alone (gulWave's rings stay as they are: the pose, the audio, the spray and the shot timing read them):
   * extra crests (PERI_VTC) between the four, every ~2.6-3.3 s, each travelling down the tube past her by the same law (periRel, periMs);
   * at every extra crest the wall is laid down onto her drawn, squashed body (the pinch: the four have their own crush);
   * round every crest, the four and the extra, the flesh shoved ahead of it and left behind it bulges out PV_A (7 cm) along her stretch.
   Smooth in t, pure in t (seek-safe); after the hold (never into her: the pinch stops PERI_SMG off her, the bulge only goes out). */
const PV_MODE = (() => { if (!GUL_PERI) return "classic"; try { const v = localStorage.getItem("snaptrap-peri-vis"); return v === "classic" || v === "off" ? "classic" : v === "on" ? "on" : "bold"; } catch (e) { return "bold"; } })();
const PERI_VIS = PV_MODE !== "classic", PV_BOLD = PV_MODE === "bold";
/* (r20 clamp18, "bold", the default; parent: "it must be UNMISSABLE at film size"): every crest, the four and the extra, runs the whole tube
   (PV_RUN m either side of her hips, faded at the tube's ends), shuts the empty tube to PV_SHUT off the axis and pinches her where she is; the
   flesh either side of it bulges PV_AB out (and the outer skin with it: the crests go into GULW_RQ / GULW_BG after the pass, which the
   shading and the section's thickness read: dark dense band at the neck, pale thick swell either side); between crests the wall settles
   PV_REL off her (on her, never 30 cm off as in the coil, never her limbs freed: the wall, not her). Bold crests keep her pace all the way
   (PERI_VR m/s past her, never periRel's speed-up away from her: through the empty tube they swept a vertex shut and open in 3 frames, 53.9). */
const PV_A = PV_BOLD ? 0.12 : 0.07, PV_DB = PV_BOLD ? 0.34 : 0.3, PV_SB = PV_BOLD ? 0.15 : 0.13, PV_SP = PV_BOLD ? 0.13 : 0.11, PV_PIN = 0.9, PV_HER = 1.0, PV_MG = 0.012, PV_TS = 0.12, PV_T = { t: null },
  PV_RUN = 7.5, PV_SHUT = 0.05, PV_REL = 0.04;
let PV_X = null, PV_V = null, PV_RQ = null, PV_BG = null, PV_H = null, _pvHR = new Float32Array(0), _pvHE = new Float32Array(0);
/* (parent, the user: "start on the coil shot wall"; localStorage snaptrap-peri-hold = on (default) | off) between crests, where no clamp holds
   the wall (the coil, ~42-45 s: it stood 30 cm off her), the wall on her own stretch is marched in to her drawn body like a crest's pinch
   and rests PV_REL off it: on her all the way down, the crests still the only thing that closes the last of it. Where a clamp already has
   the wall on her this changes nothing (it only ever moves the wall in, to PV_REL off her) */
const PV_HOLD = PV_BOLD && (() => { try { return localStorage.getItem("snaptrap-peri-hold") !== "off"; } catch (e) { return true; } })();
const PERI_VTC = (() => { if (!PERI_VIS) return []; const T = PERI_TC, o = []; for (let k = 0; k + 1 < T.length; k++) { const g = T[k + 1] - T[k], n = Math.max(0, Math.round(g / 2.75) - 1); for (let q = 1; q <= n; q++) o.push(T[k] + g * q / (n + 1)); }
  if (PV_BOLD) { o.unshift(T[0] - 2.75); o.push(T[T.length - 1] + 2.75); } return o; })();   // (bold: one more each end: coming down the tube before the first, running on after the last)
const _pvC = [];
const pvOn0 = (t) => periOn(t) * (1 - gulSlamW(t));
const pvOn = (t) => { if (!PV_BOLD) return pvOn0(t); let a = 0; for (let k = 0; k <= 8; k++) a += pvOn0(t - 0.1 * k); return a / 9; };   // (bold: eased in and out over 0.8 s: the choke's 0.25 s edge brought every crest, bulge and the ease-off in at once, 53.9)
let _pvOnV = 0;
function periVisCrests(t) { const L = _pvC; L.length = 0; const on = pvOn(t); _pvOnV = on; if (on <= 0) return L; let ms = NaN;
  const add = (tc, x) => { const u = t - tc; if (u < -16 || u > 16) return; const r = PV_BOLD ? PERI_VR * u : periRel(u), b0 = PV_BOLD ? PV_RUN : PERI_BORN, g0 = PV_BOLD ? PV_RUN : PERI_GONE; if (r <= -b0 || r >= g0) return;
    const d = on * sst((r + b0) / 0.4) * (1 - sst((r - g0 + 0.6) / 0.6)); if (d <= 1e-4) return; if (ms !== ms) ms = periMs(t); L.push(ms + r, d, PV_BOLD ? 1 : x); };
  for (const tc of PERI_TC) add(tc, 0); for (const tc of PERI_VTC) add(tc, 1); return L; }
function periVis(t, rows, cols, base, iR, WS, GC, GT) { const C = periVisCrests(t), dt = t - PV_T.t, fr = PV_T.t === null || !(dt >= 0 && dt <= 0.1); PV_T.t = t; if (!C.length) { if (PV_X) PV_X.fill(0); return; } const hm = herM(t);
  if (!PV_X || PV_X.length !== rows * cols) { PV_X = new Float32Array(rows * cols); PV_V = new Float32Array(rows * cols); PV_RQ = new Float32Array(rows); PV_BG = new Float32Array(rows); PV_H = new Float32Array(rows * cols); }
  for (let i = 1; i < rows - 1; i++) { const um = i / (rows - 1) * GUL_LEN, dh = Math.abs(um - hm - 0.1), wh = 1 - sm(PV_HER, PV_HER + 0.35, dh), we = PV_BOLD ? sm(0.15, 0.55, um) * (1 - sm(GUL_LEN - 0.7, GUL_LEN - 0.3, um)) : wh;   // (bold: the whole tube, not its welds)
    PV_RQ[i] = PV_BG[i] = 0; if (we <= 0) { PV_X.fill(0, i * cols, (i + 1) * cols); continue; }
    let bu = 0, pn = 0; for (let c = 0; c < C.length; c += 3) { const d = um - C[c], de = C[c + 1]; bu = Math.max(bu, de * (Math.exp(-(((d - PV_DB) / PV_SB) ** 2)) + Math.exp(-(((d + PV_DB) / PV_SB) ** 2)))); if (C[c + 2]) pn = Math.max(pn, de * Math.exp(-((d / PV_SP) ** 2))); }
    bu = Math.min(1, bu) * (1 - Math.min(1, pn * 1.5)); PV_RQ[i] = pn * we; PV_BG[i] = bu * we; const wb = PV_BOLD ? we : wh; bu *= wb; pn *= wb * PV_PIN;
    const rel = PV_BOLD ? _pvOnV * wh * (1 - Math.min(1, pn * 1.6)) : 0,   // (by the envelope: unscaled, the 4 cm came in in a frame as the crests came back after the choke, 53.9)
      psh = PV_BOLD ? pn * (1 - wh) : 0, hold = PV_HOLD ? _pvOnV * wh : 0; if (PV_BOLD) pn *= wh;   // (between crests, on her stretch: the wall eased PV_REL out; off her stretch the crest shuts the empty tube, faded in with her distance: no switch)
    if (bu < 1e-4 && pn < 1e-3 && rel <= 0 && psh < 1e-3 && hold < 1e-3) { PV_X.fill(0, i * cols, (i + 1) * cols); continue; }
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], tx = GT[i * 3], ty = GT[i * 3 + 1], tz = GT[i * 3 + 2], near = (pn >= 1e-3 || hold >= 1e-3) && gsqFineNear(cx, cy, cz, tx, ty, tz, 0.06);
    let HE = null; if (near && hold > 0) { const n = cols - 1; if (_pvHR.length < n) { _pvHR = new Float32Array(n); _pvHE = new Float32Array(n); } const mg = PERI_SMG + PV_MG;   // (parent: the rest's contact per spoke, then its envelope round the ring)
      for (let j = 0; j < n; j++) { const o = (i * cols + j) * 3, ux = (base[o] - cx) * iR, uy = (base[o + 1] - cy) * iR, uz = (base[o + 2] - cz) * iR, r0 = hyp3(WS[o] - cx, WS[o + 1] - cy, WS[o + 2] - cz), rmin = 0.6 * r0, sd = (m) => gsqFineSD(cx + ux * m, cy + uy * m, cz + uz * m, tx, ty, tz); let hi = r0;
        if (sd(r0) >= mg) { for (hi = r0; hi > rmin; ) { const m = Math.max(rmin, hi - 0.015); if (sd(m) < mg) break; hi = m; } } _pvHR[j] = hi; }
      for (let j = 0; j < n; j++) { let m = 0; for (let d = -4; d <= 4; d++) m = Math.max(m, _pvHR[(j + d + n) % n] - 0.004 * Math.abs(d)); _pvHE[j] = m; } HE = _pvHE; }
    for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3, ux = (base[o] - cx) * iR, uy = (base[o + 1] - cy) * iR, uz = (base[o + 2] - cz) * iR, r0 = hyp3(WS[o] - cx, WS[o + 1] - cy, WS[o + 2] - cz); let r = r0;
      if (near) { const mg = PERI_SMG + PV_MG, rmin = 0.6 * r0, sd = (m) => gsqFineSD(cx + ux * m, cy + uy * m, cz + uz * m, tx, ty, tz); let hi = r0;   // (marched in from the wall: the first
        if (sd(r0) >= mg) { let lo = r0; for (hi = r0; hi > rmin; ) { const m = Math.max(rmin, hi - 0.01); if (sd(m) < mg) { lo = m; break; } hi = m; }   //  contact stops it, her off the axis too (her feet:
          if (lo < hi) for (let it = 0; it < 6; it++) { const m = (lo + hi) / 2; if (sd(m) >= mg) hi = m; else lo = m; } }   //  closing a spoke that started clear of her went through them, 43.7))
        const vi = i * cols + j; if (fr || !(PV_X[vi] > 0)) { PV_X[vi] = hi; PV_V[vi] = 0; } else if (dt > 0) { const w = 2 / PV_TS, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = PV_X[vi] - hi, k = (PV_V[vi] + w * c) * dt; PV_V[vi] = (PV_V[vi] - w * k) * e; PV_X[vi] = hi + (c + k) * e; }
        if (PV_X[vi] > hi) hi = PV_X[vi];   // (its contact, critically damped ~PV_TS, and never in past this frame's: the first contact jumping from limb to limb shook it, 43-45 s)
        if (hold > 0) { const he = Math.min(r0, HE ? HE[j] : hi); let h = PV_H[vi]; if (fr || !(h > 0)) h = he; else if (dt > 0) h += (he - h) * (1 - Math.exp(-dt / (he > h ? 0.16 : 0.9))); PV_H[vi] = h;   /* (out in 0.12 s, in over 0.5 s: a peak-hold of the ring's envelope) */   /* (its rest, eased over 0.3 s: her raised arm moving the first contact from spoke to spoke shook the wall (p99 6.3); the 4 cm of slack takes it, and it is never nearer than this frame's contact) */
          r = lerp(r, Math.min(r0, Math.max(h + PV_REL, hi + PV_MG) - PV_REL * rel * (1 - 0.6 * hold)), hold); }   /* (less the ease-off added below: a row coming into reach of her used to lose that 4 cm in one frame) */ r = lerp(r, Math.min(r0, hi), pn); }
      else if (PV_X) { PV_X[i * cols + j] = 0; PV_H[i * cols + j] = 0; }
      if (psh > 0) r = lerp(r, Math.max(PV_SHUT, Math.min(r, PV_SHUT + 0 * r)), psh);   // (the empty tube: the crest shuts it)
      r += PV_A * bu + PV_REL * rel * (1 - 0.6 * hold);   // (hold: on her stretch the between-crest ease-off is 1.6 cm, not 4, near her or not: no step as a row comes into reach)
      const f = r / (r0 || 1e-6); WS[o] = cx + (WS[o] - cx) * f; WS[o + 1] = cy + (WS[o + 1] - cy) * f; WS[o + 2] = cz + (WS[o + 2] - cz) * f; }
    const o0 = i * cols * 3, oe = (i * cols + cols - 1) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; }
  if (PV_BOLD) for (let i = 0; i < rows; i++) { if (PV_RQ[i] > GULW_RQ[i]) GULW_RQ[i] = PV_RQ[i]; if (PV_BG[i] > GULW_BG[i]) GULW_BG[i] = PV_BG[i]; }   // (the shading and the outer skin's thickness, read after this pass)
  GSQ_FSN = -1; }
/* (parent, the user: "there is still that section of the second sphincter that distends really low! You have to fix that!!"; localStorage
   snaptrap-ring-hold = on (default) | off) the gullet's end ring is the cardia's ring (the stomach's neck is sewn to it, stoNeckLive). The
   tube comes in sideways and she hangs straight down out of it, so keeping the ring's bottom outside her pushed it DOWN along her body:
   30-40 cm below where it sits (64.5, 68.2-68.8 s), a flap of the ring hanging beside her to her hips. The tube's last 0.5 m reaches no
   further than RH_R (+ RH_K) off its own axis; what is left of the push goes back up the tube instead (and on until it is off her): the
   lip draws back from under her */
const RH_R = GUL_R + 0.03, RH_K = 0.04, RH_NK = 40, RH_DA = 0.015, RH_TP = new Float32Array(96), RH_TM = 0.2;
function gulEndHold(t, rows, cols, WS, GC, GT) { const on = gutS.body ? sm(GUL_LEN - 0.55, GUL_LEN - 0.25, herM(t)) : 1; if (on <= 0) return;   // (once her hips are at the ring: before that her tail leads her through it)
  // clear of her: her body's proxy, and her tail (not in the proxy; its bones as last posed, so a wide berth, and its tip runs on past its last bone)
  let nT = 0; const TB = TAIL_C ? TAIL_C.bones : null; if (TB) { for (const b of TB) { const e = b.matrixWorld.elements; RH_TP[nT++] = e[12]; RH_TP[nT++] = e[13]; RH_TP[nT++] = e[14]; if (nT >= RH_TP.length - 3) break; }
    if (nT >= 6) { for (let k = 0; k < 3; k++) RH_TP[nT + k] = RH_TP[nT - 3 + k] + 3 * (RH_TP[nT - 3 + k] - RH_TP[nT - 6 + k]); nT += 3; } }
  const clr = (x, y, z) => { if (bodySD(x, y, z) < GUL_MG) return false;
    for (let q = 0; q + 5 < nT; q += 3) { const ax = RH_TP[q], ay = RH_TP[q + 1], az = RH_TP[q + 2], ex = RH_TP[q + 3] - ax, ey = RH_TP[q + 4] - ay, ez = RH_TP[q + 5] - az, ee = ex * ex + ey * ey + ez * ez || 1e-9;
      let h = ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / ee; h = h < 0 ? 0 : h > 1 ? 1 : h; if (hyp3(x - ax - ex * h, y - ay - ey * h, z - az - ez * h) < RH_TM) return false; } return true; };
  for (let i = rows - 1; i >= 1; i--) { const um = i / (rows - 1) * GUL_LEN, w = on * sm(GUL_LEN - 0.5, GUL_LEN - 0.2, um); if (w <= 0) break;
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], tx = GT[i * 3], ty = GT[i * 3 + 1], tz = GT[i * 3 + 2];
    for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3, vx = WS[o] - cx, vy = WS[o + 1] - cy, vz = WS[o + 2] - cz, va = vx * tx + vy * ty + vz * tz, qx = vx - tx * va, qy = vy - ty * va, qz = vz - tz * va, d = hyp3(qx, qy, qz);
      if (d <= RH_R) continue; const x = d - RH_R, d2 = RH_R + RH_K * x / (RH_K + x), g = lerp(1, d2 / d, w), gm = 0.5 * (1 + g);   // (a soft cap: RH_K more at most)
      // back up the tube to the first station where the lip can close to its cap without crossing her: clear at the cap, at the radius it
      // had, and between
      for (let k = 0; k <= RH_NK; k++) { const a2 = va - RH_DA * k, bx = cx + tx * a2, by = cy + ty * a2, bz = cz + tz * a2;
        if (!clr(bx + qx * g, by + qy * g, bz + qz * g) || !clr(bx + qx * gm, by + qy * gm, bz + qz * gm) || (k > 0 && !clr(bx + qx, by + qy, bz + qz))) continue;
        WS[o] = bx + qx * g; WS[o + 1] = by + qy * g; WS[o + 2] = bz + qz * g; break; } }
    const o0 = i * cols * 3, oe = (i * cols + cols - 1) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; } }
/* her tail in the tube's last 0.6 m stays inside the lip as gulEndHold closes it (it lay out on the sagging lip, which is gone): no further
   off the tube's axis than RH_TR. 11a secStep, for each of the tail's points while she is in the gut */
const RH_TR = GUL_R - 0.07;
function ringTailIn(x) { if (!RING_HOLD) return; const i = gulWall.rowsF - 1, GC = gulF.C, GT = gulF.T, cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], tx = GT[i * 3], ty = GT[i * 3 + 1], tz = GT[i * 3 + 2];
  const vx = x.x - cx, vy = x.y - cy, vz = x.z - cz, a = vx * tx + vy * ty + vz * tz, k = sm(-0.75, -0.55, a) * (1 - sm(0.0, 0.08, a)); if (k <= 0) return;
  const qx = vx - tx * a, qy = vy - ty * a, qz = vz - tz * a, r = hyp3(qx, qy, qz); if (r <= RH_TR) return; const f = lerp(1, RH_TR / r, k) - 1; x.x += qx * f; x.y += qy * f; x.z += qz * f; }
function gulPass(t, write) {
  const W = gulWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, rows = W.rowsF, cols = W.colsF, CC = W.cage.CC, RG = gulF.ring, FD = gulF.fold, GC = gulF.C, GT = gulF.T, LU = gulF.lump, PK = gulF.pok;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, near = gutS.body && t >= T_IN - 0.3, cp = GUT_REST.lens || cam.position, iR = 1 / GUL_R, kq0 = 1 / (GUL_R * 0.93), EX = GUL_EX, EY = GUL_EY, thT = near ? gulThrClamp(t) : 0, thC = near ? Math.max(thT, gulGulClamp(t)) : 0, caC = near ? gulCarClamp(t) : 0, slvK = near ? 1 - slvGulOn(t) : 0, wrapB = near ? lerp(gulWrap(t), 1, pulseZone(t)) : 0, wrap0 = lerp(wrapB, 1, thC) * slvK;   // (where the contact sleeve lies round her, 12a1, the tube's own wrap is its outer skin instead)
  let r0 = 1e9, r1 = -1, w0 = 1e9, w1 = -1, l0 = 1e9, l1 = -1;
  const gcC = near ? gulGulClamp(t) : 0, exT = GUL_CLAMP ? thT : 0, exK = Math.max(gcC, exT),   // (exT, batch 3: the throat's clamp takes the held target too)
        MGE = GUL_MGE = lerp(GUL_MG, GUL_CLMG, gcC); const gSp = gcC > 0 || (GUL_SOFTSL && exK > 0) ? gulClSpanS(t, herM(t), rows, GC, GT) : null; if (!gSp) GUL_SPL.t = null;
  if (GUL_SOFTSL) { GUL_XW.fill(0); if (gSp) for (let i = 0; i < rows; i++) { const um = i / (rows - 1) * GUL_LEN, d0 = gSp[0] - um, d1 = um - gSp[1], e = (d, f) => sm(-0.15, 0.05, d) * (1 - sm(f, f + 0.15, d)); GUL_XW[i] = exK * Math.max(e(d0, 0.75), e(d1, 0.35)); } }   // (past her head 0.9 m: her raised hands)   // (her ends: her ear tips past the span's head end, her toes at its foot end) W.despike.mg = MGE * 0.9;   // (r18 clamp: the margin off her)
  const RK = GUL_RK, PR = GUL_PROT, NLR = GUL_NLR, LW = GUL_LW, BC = gulF.bcap;
  const sF = write && near && slvGulOn(t) >= 0.999;                     // (the write pass only: the sleeve lays the skin after it)
  // which rings cross her (their lumps fade out over a few rings round her, not on one ring: that was a step in the wall at her head and feet)
  for (let i = 0; i < rows; i++) { const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2]; NLR[i] = near && bodyNear(cx, cy, cz, GUL_MG) < GUL_R + 0.2 && capsAcrossPlane(cx, cy, cz, GT[i * 3], GT[i * 3 + 1], GT[i * 3 + 2], GUL_MG + 0.05) > 0 ? 1 : 0; }
  for (let i = 0; i < rows; i++) { let m = 0; for (let d = -5; d <= 5; d++) { const q = i + d; if (q >= 0 && q < rows && NLR[q]) m = Math.max(m, 1 - sst((Math.abs(d) - 1) / 4.5)); } LW[i] = 1 - m; }
  const tau = near && !sF ? gulTight(t) : 0;   // (the slam: onto her drawn surface, not her capsules)
  if (tau > 0) { const hm = herM(t), ra = Math.max(0, Math.floor((hm - 1.3) / GUL_LEN * (rows - 1))), rb = Math.min(rows - 1, Math.ceil((hm + 1.3) / GUL_LEN * (rows - 1)));   // (her own stretch: the coil's other run passes ~1.1 m away)
    let a = -1, b = -1; for (let i = ra; i <= rb; i++) if (NLR[i]) { if (a < 0) a = i; b = i; } if (a >= 0) gulTightField(t, Math.max(ra, a - 1), Math.min(rb, b + 1)); }
  if (near && GUL_LOBES) gulLobes(t, herM(t)); else GUL_LA.fill(0);
  // round 9 ("Pulses: hit"): between the pulses the wrap stops PULSE_TON short of her (tonic: off her, breathing); the pulse's ring closes it
  // where it is (and a share of it all over her while it holds), so the wall hits her, lingers, rolls on and lets go
  const pzW = near ? pulseZone(t) : 0, pR = pzW > 0 ? pulseAt(t) : null, pAll = pR ? 0.45 * pR.e * pR.s : 0;
  const gwF = GULWAVE && near ? sm(T_IN - 0.3, T_IN + 0.5, t) * (1 - sm(T_FALL + 0.2, T_FALL + 0.6, t)) : 0;
  const gwS = gwF > 0 && !GUL_PERI ? gulWave(t).slack * gwF : 0;   // (round 18 r6, peri: no air gap between waves: the wall lies on her)   // (the gasp of slack between rings: the wall eases off her, GULW_GAP)   // (round 14, 12a5: the rolling rings and the lining's folds)
  for (let i = 0; i < rows; i++) {
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], dc = hyp3(cx - cp.x, cy - cp.y, cz - cp.z), kLens = gulLensK(dc, iR); if (dc < 1) { if (i < l0) l0 = i; l1 = i; }
    // the lobed ring this row belongs to: its along-tube profile (cos^2, the crest rolled down the tube while it is in), its lobes' phase
    // (round 8: each row takes the two rings either side of it, each with its own contraction, roll and lobe phase, under overlapping
    // cos^2 windows: it used to take only the nearest ring's, and at every ring boundary the depth and the lobes' phase stepped: a one-row
    // ridge every 4 rows, the deep lobes' creases)
    const um = i / (rows - 1) * GUL_LEN, cR = caC > 0 ? caC * sm(GUL_LEN - GUL_CAR_L, GUL_LEN - GUL_CAR_L + 0.35, um) : 0, gcR = gSp ? gcC * sm(-GUL_CLEND, 0, um - gSp[0]) * sm(-GUL_CLEND, 0, gSp[1] - um) : 0, thR = Math.max(thT, cR, (GUL_GCR[i] = gcR)), kf = Math.floor(um / GUL_LAM), lens = sst((dc - GUL_LENS_R) / (GUL_LENS_F + 0.3));   // (not round the lens: it keeps the tube open there)
    let lOn = false;
    const gq = gwF > 0 ? gulSqueezeAt(t, um) * lens * sm(0.08, 0.4, um) * (1 - sm(GUL_LEN - 0.6, GUL_LEN - 0.25, um)) : 0; GULW_RQ[i] = gq;   // (not on the throat's weld nor the cardia's mouth)
    const gqE = GUL_WRACK && gwF > 0 ? Math.max(gq, gulGripAt(t, um) * lens * sm(0.08, 0.4, um) * (1 - sm(GUL_LEN - 0.6, GUL_LEN - 0.25, um))) : gq; GULW_GE[i] = gqE; const gqR = GUL_PERI ? gq : gqE;   // (round 18 r6, peri: only the wave goes round and shuts the tube; the grip is the drape, her outline)   // (gul18 r4: the grip under the ring: the wall never lets go of her; as stiff on her as a ring, gulFlesh)
    const gb = gq < 0.95 && gwF > 0 ? gulBulgeAt(t, um) * lens * sm(0.08, 0.4, um) * (1 - sm(GUL_LEN - 0.6, GUL_LEN - 0.25, um)) * (1 - gq) : 0; GULW_BG[i] = gb;   // (the flesh shoved ahead of a ring and left behind it)
    const wRip = GUL_WRACK && gwF > 0 ? gulRipAt(t, um) * lens * sm(0.08, 0.4, um) * (1 - sm(GUL_LEN - 0.6, GUL_LEN - 0.25, um)) : 0; let wMx = 0, pkR = 1, pRaw = false, pW = 0; if (GUL_PERI) PERI_KR[i] = 0;   // (round 18, gul18: the ripples of the slow spring-back behind a ring; her widest exit on this row)
    for (let q = 0; q < 3; q++) { const kr = clamp(kf - 1 + q, 0, GUL_LK - 1), la = GUL_LA[kr], roll = la > 0 ? 0.22 * GUL_LAM * la : 0, dk = (um - kr * GUL_LAM - roll) / (0.85 * GUL_LAM);   // (and the one behind: its crest rolls down toward this row while it is in)
      const lb = Math.abs(dk) < 1 ? Math.cos(dk * Math.PI / 2) ** 2 : 0; GUL_LQ[q] = la * lb * lens * gulLobeEnds(um); GUL_LP[q] = (kr & 1) * Math.PI / GUL_LN + 0.35 * Math.sin(kr * 1.7); if (GUL_LQ[q] !== 0) lOn = true; }
    const sk = sF && NLR[i] && slvGulFull(t, i / (rows - 1) * GUL_LEN); if (write) SLV_SKIP[i] = sk ? 1 : 0;
    const nL = NLR[i] && !sk ? capsAcrossPlane(cx, cy, cz, GT[i * 3], GT[i * 3 + 1], GT[i * 3 + 2], GUL_MG + 0.05) : 0;   // the capsules that cross this ring's plane (not on a ring the contact sleeve wholly covers: 12a1 lays the skin there)
    // the contact surface: where each spoke leaves her (+ GUL_MG), dilated round the ring (a spoke that misses her, between her legs or past
    // her side, falls away from its neighbours' at GUL_DROP a column), so the wall lies on her silhouette without its chords cutting into her.
    // Not where the lens is (that ring stays open round it), and faded off at the tube's two open ends
    const wr = nL ? lerp(wrapB, 1, thR) * slvK * sm(0, 4, i) * sm(0, 6 - 4 * cR, rows - 1 - i) * sst((dc - GUL_LENS_R) / (0.3 - 0.22 * cR)) : 0, wrE = gqE > 0 && nL ? Math.max(wr, (GUL_WRACK ? Math.min(1, GUL_GQK * gqE) : gqE) * sm(0, 4, i) * sm(0, 6 - 4 * cR, rows - 1 - i) * sst((dc - GUL_LENS_R) / (0.3 - 0.22 * cR))) : wr;   // (a ring wraps her whatever the drape is doing)
    const pRg = nL && pzW > 0 ? Math.min(1, 1.4 * pulseRing(t, um)) : 0, gapR = nL && pzW > 0 ? PULSE_TON * pzW * (1 - Math.max(pRg, pAll)) * (1 - thR) : 0;   // (pRg: under the ring it clamps most of the way from her drape onto her exits; all the way, her drawn head stood past its capsule there: 8 cm through at 35.3)   // (eased off toward the lens over 0.3 m: it used to switch off on the first ring within reach, a step in the wall)
    if (nL) {
      BP_SKUSE = BP_SKINON;   // (r20 clamp18: off her drawn surface, 11b BP_SKFIT)
      for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3; EX[j] = bodyRayExitList(nL, cx, cy, cz, (base[o] - cx) * iR, (base[o + 1] - cy) * iR, (base[o + 2] - cz) * iR, MGE, GUL_R + WALL_SLACK, 0); }
      BP_SKUSE = false;
      if (tau > 0) for (let j = 0; j < cols - 1; j++) { const x = GUL_TX[i * cols + j]; if (x > 0 && EX[j] > 0 && GUL_TF.a <= i && i <= GUL_TF.b) EX[j] = lerp(EX[j], Math.min(x, EX[j]), tau); }
      if (exK > 0) { const ft = GUL_EXFT.t, fresh = ft === null || t < ft - 1e-6 || t - ft > 0.1, fall = fresh ? 0 : GUL_CLFALL * (GUL_PERI ? GUL_CLFP + GUL_CLFW * gq : 1) * (t - ft), F = GUL_EXF, b0 = i * cols;   // (peri batch 1: under a wave the held exits fall with her squash, GUL_CLFW: held at 80 mm/s they stood the crush 30-130 mm off her squashed body, 39.8)
        for (let j = 0; j < cols - 1; j++) { const x = EX[j], y = fresh ? x : Math.max(x, F[b0 + j] - fall), yy = y > 0.25 * GUL_MG ? y : x; if (write) F[b0 + j] = yy; EX[j] = lerp(x, yy, Math.max(gcR, exT)); } }
      EX[cols - 1] = EX[0]; if (GUL_WRACK) for (let j = 0; j < cols - 1; j++) if (EX[j] > wMx) wMx = EX[j];
    }   // (r7 review, peri: her drape below is not under nL: nL (a capsule's margin crossing this plane) is a switch, and the whole row's drape went with it in a frame (row 16, 27.05); the drape fades with her fine discs, which shrink to nothing smoothly)
    if (GUL_PERI_DR && near && (nL || bodyNear(cx, cy, cz, GUL_MG) < GUL_R + 0.25)) { const per = cols - 1;   // (r6 review: her drape from her fine squashed body (12a6 gsqFine): the wall necks exactly as she does. r7: continuous in time, periHullF)
        const F = gsqFine(t); pW = 0;
        if (F.n > 0) { pkR = gsqRowK(t, um); const nF = gsqFineDiscs(F, cx, cy, cz, GT[i * 3], GT[i * 3 + 1], GT[i * 3 + 2], GUL_MG + PERI_BPAD * Math.min(1, 2 * Math.max(0, 1 - pkR)));   // (squashed: the map's curvature off the fine pieces, a little more room)
          if (nF > 0) { for (let j = 0; j < per; j++) { const o = (i * cols + j) * 3; _phUx[j] = (base[o] - cx) * iR; _phUy[j] = (base[o + 1] - cy) * iR; _phUz[j] = (base[o + 2] - cz) * iR; }
            pW = periHullF(nF, cx, cy, cz, per, PERI_SAG + (1 - PERI_SAG) * Math.min(1, GUL_GQK * gqR)); } 
          pRaw = pW > 0; if (pRaw) { PERI_KR[i] = Math.max(0.05, pkR); if (wMx <= 0) wMx = 1e-3; } }   // (only where she is squashed: elsewhere her proxy is exact, and its push-out stands)   // (under a wave: her own outline, no bridge across her hollows)
        else if (wMx > 0) { pkR = 1; pRaw = false; periHull(EX, per, wMx); } }
    if (nL && wrE > 0) { const per = cols - 1, EW = GUL_EW, dropT = GUL_DROP * (1 + GUL_TDROP * tau) * (GUL_FBOLD ? 1 - 0.65 * gq : 1) * (1 + 3 * Math.max(cR, gcR)), ewR = GUL_FBOLD ? 1 + 1.5 * gq : 1;   // (bold: under a ring's peak the wall stays on her between the spokes that meet her, and the wrap reaches further round: it closed on a third of her)   // (the slam: her exits off her drawn surface on every spoke near her, so the wall may fall away between them faster)
        for (let j = 0; j < per; j++) { let m = EX[j], dm = EX[j] > 0 ? 0 : 99; for (let d = 1; d <= GUL_DN; d++) { const ea = EX[(j + d) % per], eb = EX[(j - d + per) % per], q = Math.max(ea, eb) - dropT * d; if (q > m) m = q; if (dm > d && (ea > 0 || eb > 0)) dm = d; } EY[j] = m;
          EW[j] = 1 - sst((dm - 2.5 * GUL_SPF * ewR) / (3.5 * GUL_SPF * ewR)); }                              // (how much of the wrap a spoke takes: all of it within 2.5 spokes of one that meets her, none 6 out)
        // round off the creases where the dilation meets: two passes of a [1 2 1] blur round the ring (over the spokes it reaches: a spoke it
        // never reached took the neighbours' drape down to nothing), never in past where a spoke leaves her
        for (let it = 0, nIt = Math.round(2 * GUL_SPF * GUL_SPF * (1 - GUL_TBLUR * tau) * (1 - 0.5 * Math.max(cR, gcR))); it < nIt; it++) { let prev = EY[per - 1]; const first = EY[0]; for (let j = 0; j < per; j++) { const c = EY[j], nx = j + 1 < per ? EY[j + 1] : first; if (c > 0) { const b = 0.25 * (prev > 0 ? prev : c) + 0.5 * c + 0.25 * (nx > 0 ? nx : c); EY[j] = Math.max(b, EX[j]); } prev = c; } }
        EY[per] = EY[0]; EW[per] = EW[0]; }
    const wOut = GUL_PERI_DR && nL && gqR > 0 ? gsqOutline(t, um) : 0;   // (round 18 r6, peri: her squashed outline here, 12a6: the wave closes onto it)
    let mrCap = 1e9;
    /* (sph18 batch 4: under the cardia's clamp (cR; the throat's, batch 3, as merged) the drape falls away 4x as fast from a limb that stands out (her flung arms) and is blurred
       half as much, so it dips onto her trunk between them instead of tenting across; and the wrap reaches to 2 rows from the tube's end
       at the ring instead of fading over 6) */
    if (write) { const d = GUL_DBG, b = i * 8; d[b] = nL ? 1 : 0; d[b + 1] = gqE; d[b + 2] = thR; d[b + 3] = gcR; d[b + 4] = wrE; d[b + 5] = wr; d[b + 6] = dc; d[b + 7] = wMx; }   // (tools only: tools/wrack_check.js)
    const pkS = GUL_PKFLAT ? 1 - 0.9 * gcR * sm(ductBeatT(4) - 0.25, ductBeatT(4) + 0.35, t) : 1; GUL_PKS[i] = pkS;   // (r19 clamp batch 3, qa19 #12: the folds' side chambers gaped open under her: see GUL_PKFLAT)
    const lw = LW[i], fl = GUL_R * 0.9 * (dc < GUL_LENS_R ? 1 : 1 - sst((dc - GUL_LENS_R) / (0.25 - 0.19 * cR)));   // (sph18 batch 4: under a sphincter's clamp the lens keeps only its own 0.45 m clear, the rows past it close onto her)   // (the floor the lens keeps: nothing within it brought in past 0.9 of the tube's radius)
    for (let j = 0; j < cols; j++) {
      const vi = i * cols + j; let k = KF[vi]; if (k < kLens) k = kLens;
      const contr = k < 1.15 ? 1 - k : -0.15;
      const pk = PK[vi] * pkS;                                               // a side chamber's sac: out past the tube, never wrapped onto her (pkS: r19, folded flat under her in the folds)
      let kk = k * (1 - 0.075 * RG[vi] - (0.03 + 0.11 * contr) * FD[vi]) * (1 + lw * LU[vi]) * (1 + pk * (0.75 + 0.25 * k));   // (no lumps on the rings round her: contact as before)
      if (lOn) { const th = j / (cols - 1) * 2 * Math.PI; let dd = 0, ls = 0;   // a lobe: plump, creased between
        for (let q = 0; q < 3; q++) { const a = GUL_LQ[q]; if (a === 0) continue; const lo = gulLobeAt(GUL_LN * th + GUL_LP[q]); dd += a * (GUL_LD + GUL_LL * lo); if (a > 0) ls += a * (lo - 0.45); }
        kk *= 1 - dd * (1 - Math.min(1, 2.5 * pk)); GUL_LS[vi] = ls; } else GUL_LS[vi] = 0;
      if (gwF > 0) { const th = j / (cols - 1) * 2 * Math.PI, fd = gulwFold(th, um), pkF = 1 - Math.min(1, 2.5 * pk);   // round 14: the ring's waist (a little harder on one side), and the folds: bunched deep where it is contracted, flattened where stretched over her (nL) and under the slam; the waist only where she is not (over her the wrap closes onto her); a bulge either side (gb)
        if (GUL_WRACK) kk = kk * (1 - (nL ? 0 : WR_C) * gqR * pkF) * (1 + (GUL_PERI ? 0.34 : 0.24) * gb) + (nL ? 0 : wRip * iR * pkF);   // (round 18, gul18: the ring closes the tube round, no bias to one side)
        else kk *= (1 - (nL ? 0 : 0.62) * gq * gulwBias(th, um) * pkF) * (1 + 0.24 * gb); const fa = gwF * (0.025 + 0.075 * Math.max(gq, Math.min(1, Math.max(0, contr) * 2))) * pkF * (nL ? 0.2 : 1) * (1 - gulSlamW(t)); kk *= 1 - fa * fd; GULW_FD[vi] = fd * fa * 12; } else GULW_FD[vi] = 0;
      if (GUL_PERI_DR && pRaw) { const wrP = pW * Math.max(wrap0, Math.min(1, GUL_GQK * gqE)) * sm(0, 4, i) * sm(0, 6, rows - 1 - i) * sst((dc - GUL_LENS_R) / 0.3);   // (r7: the drape's strength from her presence in the row (periHullF), not from nL: a capsule's end crossing the plane switched the row in and out a frame at a time)   // (round 18 r6, peri: the row is round about the tube's axis. Relaxed (between waves) it rests on her widest point only (her proxy's
        // widest exit on this row: one side of her touches it, the rest of her lies free in the bore); under a wave it closes all round onto her crushed outline (12a6
        // gsqOutline + PERI_PAD), and her capsules may not hold it off her there (mrCap: one capsule has one radius, its fat end's)
        const gqW = Math.min(1, GUL_GQK * gqR), Rr = GUL_R * (1 - WR_C * gqR) + wRip, Tc = pRaw ? Math.max(PERI_HY[j] + PERI_PAD, Rr) : wOut > 0 ? Math.max(wOut + PERI_PAD, Rr) : Math.max(wMx, Rr),   /* (r6 review: the crushed ring lies on her squashed outline, not a round bore at her widest) */ Tl = (pRaw ? lerp(GUL_R * kk, PERI_HY[j] + PERI_DRAPE, pW) : wMx > 0 ? PERI_HY[j] + PERI_DRAPE : GUL_R * kk) + wRip, T = Math.max(PERI_RMIN, lerp(Tl, Tc, gqW) * (1 + PERI_GB * gb));   // (r6 review: relaxed, a soft drape laid on her own outline spoke by spoke, PERI_DRAPE off it: no air round her)
        if (pRaw && pkR < 0.97) mrCap = T; else if (pRaw) mrCap = 1e9; else if (wOut > 0) mrCap = Tc + 0.3 * (1 - gqW);   // (r6 review: the squashed proxy's fat capsule ends never hold the wall off her squashed body)
        kk -= wrP * (1 - Math.min(1, 2.5 * pk)) * (kk - T * iR); }
      else if (GUL_WRACK && !GUL_PERI_DR && nL && wrE > 0 && gqE > 0) {   // (round 18, gul18: under a ring the row goes ROUND: the ring's own radius, or just past her widest point if she is wider; she is fitted into it, 12a6)
        const gqW = Math.min(1, GUL_GQK * gqE), T0 = EY[j] > 0 ? (pRg > 0 && EX[j] > 0 ? lerp(EY[j], EX[j], 0.6 * pRg) : EY[j]) : GUL_R * kk, Rr = GUL_R * (1 - WR_C * gqE) + wRip, Tw0 = wMx > 0 ? Math.max(wMx + WR_GAPW, Math.min(Rr, WR_TWMIN * GUL_R)) : Rr, Tw = thR > 0 && EY[j] > 0 ? lerp(Tw0, EY[j], thR) : Tw0, TwP = Tw;   /* (r18 clamp, peri batch 1: under peri + the clamp the wave crushes onto her outline on every spoke she is on and the tube itself necks to the ring's own radius past her; round at her widest exit it stood 40-60 mm off her, 330 mm out where she lies off the tube's axis, 39.5-40.2) */   // (r4: round, and closed down onto her widest point where she is narrower than the bore: it grips her, never under WR_TWMIN of the tube)
        const T = lerp(T0, TwP, gqW) + (gapR + GULW_GAP * gwS * (1 - thR)) * (1 - gqE), ew = 1 - (1 - GUL_EW[j]) * (1 - gqW); kk -= wrE * ew * (1 - Math.min(1, 2.5 * pk)) * (kk - T * iR); }
      else if (!GUL_PERI_DR && nL && wrE > 0 && EY[j] > 0) { const T0 = pRg > 0 && EX[j] > 0 ? lerp(EY[j], EX[j], 0.6 * pRg) : EY[j], gapW = gapR * (1 - gq) + GULW_GAP * gwS * (1 - gq) * (1 - thR), gqW = GUL_FBOLD ? Math.min(1, GUL_GQK * gq) : gq, T = (gq > 0 && EX[j] > 0 ? lerp(T0, EX[j], gqW) : T0) + gapW, ew = gq > 0 ? 1 - (1 - GUL_EW[j]) * (1 - gqW) : GUL_EW[j]; if (T < GUL_R * kk) kk -= wrE * ew * (1 - Math.min(1, 2.5 * pk)) * (kk - T * iR);   // (a ring: every spoke onto her outline, her proxy + GUL_MG)   // in onto her: it wraps her (a ring: tight onto her own outline)
        else if (gapW > 0) kk += wrE * GUL_EW[j] * (1 - Math.min(1, 2.5 * pk)) * (T * iR - kk); }                                         // (round 9: or, held in on her, back off her to the tonic gap)
      GUL_MR[vi] = GUL_PERI_DR && pRaw ? PERI_OW[j % (cols - 1)] : GUL_PERI_DR && GSQ_FINE.n > 0 ? 0 : nL && EX[j] > 0 ? Math.min(EX[j], mrCap) : 0; RK[vi] = GUL_R * kk; PR[vi] = Math.max(Math.min(fl, GUL_R * kk), pk > 0 ? GUL_R * kk * Math.min(1, 3 * pk) : 0);   // (r7, peri: the floor under the slopes and the relax is her fine body's own exit along the spoke (periHullF, continuous): her capsules' ray exit stepped 0.23 / 0.39 as a ray crossed a capsule's edge (37.37), and the slopes drew rows into her limbs for the safety pass to throw out)
    }
    if (nL) { if (i < w0) w0 = i; w1 = i; } else if (write && exK > 0) GUL_EXF.fill(0, i * cols, (i + 1) * cols);
  }
  // no cliffs: the wall's radius may rise from any point of it no faster than GUL_SLOPE a metre, down the tube and round it (a min-plus
  // envelope from below, per spoke and per ring). It only ever brings flesh IN, toward a ring that is in: a wave's crest, her wrap's ends,
  // a ring the lens no longer holds open widen into rounded shoulders instead of standing as one-row steps. The rings round the lens and the
  // side chambers are not brought in past their floor (PR); her body's clamp, after, still holds it off her.
  { const per = cols - 1, sS = GUL_SLOPE * W.cellH;
    if (GUL_SOFTSL) for (let j = 0; j < per; j++) { for (let i = 1; i < rows; i++) { const v = i * cols + j; RK[v] = gulSoftLim(RK[v], RK[(i - 1) * cols + j] + sS); }   // (r20 clamp18: the soft limit, GUL_SOFTSL)
      for (let i = rows - 2; i >= 0; i--) { const v = i * cols + j; RK[v] = gulSoftLim(RK[v], RK[(i + 1) * cols + j] + sS); } }
    else for (let j = 0; j < per; j++) { for (let i = 1; i < rows; i++) { const q = RK[(i - 1) * cols + j] + sS, v = i * cols + j; if (q < RK[v]) RK[v] = q; }
      for (let i = rows - 2; i >= 0; i--) { const q = RK[(i + 1) * cols + j] + sS, v = i * cols + j; if (q < RK[v]) RK[v] = q; } }
    const sC = GUL_SLOPE_C * 2 * Math.PI / per;
    for (let i = 0; i < rows; i++) { const b = i * cols;
      for (let it = 0; it < 2; it++) { for (let j = 0; j < per; j++) { const a = RK[b + (j + per - 1) % per], q = a + sC * a; if (q < RK[b + j]) RK[b + j] = q; }
        for (let j = per - 1; j >= 0; j--) { const a = RK[b + (j + 1) % per], q = a + sC * a; if (q < RK[b + j]) RK[b + j] = q; } }
      RK[b + per] = RK[b]; }
    for (let v = 0; v < W.nF; v++) { if (RK[v] < PR[v]) RK[v] = PR[v]; if (GUL_PERI_DR && RK[v] < GUL_MR[v]) RK[v] = GUL_MR[v]; const cap = BC[v], a = 0.6 * cap; if (RK[v] > a) RK[v] = a + (cap - a) * Math.tanh((RK[v] - a) / (cap - a)); }
    if (GUL_PERI && exK > 0) { const ft = GUL_RKLT.t, fresh = ft === null || t < ft - 1e-6 || t - ft > 0.1, up = fresh ? 0 : GUL_RKUP * (t - ft) / exK, L = GUL_RKL;
      const lTc = GUL_LEGHOLD && !fresh ? 1 - Math.exp(-(t - ft) / GUL_CLOSETAU) : 1, lTx = GUL_LEGHOLD && !fresh ? 1 - Math.exp(-(t - ft) / GUL_XTAU) : 1, lT = GUL_LEGHOLD && !fresh ? 1 - Math.exp(-(t - ft) / GUL_LEGTAU) : 1, hmF = lT < 1 ? herM(t) : 0;   // (r19 batch 6, the hold on her legs: see GUL_LEGTAU)
      for (let v = 0; v < W.nF; v++) { if (!fresh && RK[v] > L[v] + up) RK[v] = Math.max(L[v] + up, PR[v]);
        if (lT < 1) { const ri = Math.floor(v / cols), wl = GUL_GCR[ri] > 0 ? sm(0.25, 0.4, ri / (rows - 1) * GUL_LEN - hmF) * GUL_GCR[ri] : 0;
          if (!GUL_SOFTSL) { if (wl > 0) RK[v] = Math.max(PR[v], L[v] + (RK[v] - L[v]) * lerp(1, lT, wl)); }
          else { const wb = Math.max(GUL_GCR[ri], GUL_XW[ri], exT), w = Math.max(wl, wb), lx = RK[v] > L[v] || wl >= wb ? lT : lerp(lerp(GUL_XW[ri] > GUL_GCR[ri] ? lTx : lTc, 1, sm(0.3, 0.7, GULW_RQ[ri])), lT, wl / Math.max(wb, 1e-6)); if (w > 0) { const tg = RK[v], f = L[v] + (tg - L[v]) * lerp(1, lx, w); RK[v] = Math.max(PR[v], f); } } }   // (r20 clamp18, steady: every clamped row, not only her legs': it opens over GUL_LEGTAU, closes onto her over GUL_CLOSETAU)
        if (write) L[v] = RK[v]; } if (write) GUL_RKLT.t = t; }
    else if (write) GUL_RKLT.t = null; } // (never so far out on the inside of a bend that the rows fold over: gulF.bcap)
  for (let i = 0; i < rows; i++) {
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], nr = W.nodeRow[i] * CC;
    for (let j = 0; j < cols; j++) {
      const vi = i * cols + j, o = vi * 3, rk = RK[vi], e = GUL_MR[vi]; let push = 0;
      if (e > 0) { const kq = e * kq0, nd = nr + W.nodeCol[j]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; if (e > rk) { push = e - rk; if (i < r0) r0 = i; r1 = i; } }   // the wall goes out past every part of her on its spoke from the centre line
      const f = rk * iR; PM[vi] = push; WS[o] = cx + (base[o] - cx) * f; WS[o + 1] = cy + (base[o + 1] - cy) * f; WS[o + 2] = cz + (base[o + 2] - cz) * f;
    }
  }
  sbNeedEnd(W, 0.6);
  if (r1 >= 0) {                                                             // the clamp spreads into the flesh round it: a bulge, not a tent
    sbSpread(W, r0, r1);
    for (let i = W.sr0; i <= W.sr1; i++) { const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2];
      if (GUL_PERI_DR && PERI_KR[i] > 0 && PERI_KR[i] < 0.97) continue;   // (r6 review, peri: the drape from her unsquashed capsules already clears her drawn body; the squashed proxy's fat capsule ends pushed it back off her)
      for (let j = 0; j < cols; j++) { const vi = i * cols + j, m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3;
        const dx = WS[o] - cx, dy = WS[o + 1] - cy, dz = WS[o + 2] - cz, f = m / (hyp3(dx, dy, dz) || 1);
        _cl.set(WS[o] + dx * f, WS[o + 1] + dy * f, WS[o + 2] + dz * f); if (tau < 0.5 || !NLR[i]) bodyPushOut(_cl, MGE); WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; } }
  }
  // the flesh round her is soft: where it lies on her, its radius is relaxed over each vertex's neighbours, so the drape between her
  // limbs is a rounded bulge, not a tent of creases; never in past where a spoke leaves her (+ GUL_MG), so it stays off her
  if (w1 >= 0) { const a = Math.max(1, w0 - 2), b = Math.min(rows - 2, w1 + 2), per = cols - 1, RH = GUL_RHO;   // (both sets: the low-poly wall shows its whole fine grid now)
    for (let it = 0; it < (MAW_LO ? 2 : 1); it++) {
      for (let i = a - 1; i <= b + 1; i++) { const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2]; for (let j = 0; j < cols; j++) { const o = (i * cols + j) * 3; RH[i * cols + j] = hyp3(WS[o] - cx, WS[o + 1] - cy, WS[o + 2] - cz); } }
      for (let i = a; i <= b; i++) { const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2];
        for (let j = 0; j < per; j++) { const vi = i * cols + j, jl = i * cols + (j + per - 1) % per, jr = i * cols + (j + 1) % per, up = vi - cols, dn = vi + cols;
          const avg = 0.4 * RH[vi] + 0.15 * (RH[jl] + RH[jr] + RH[up] + RH[dn]), r = Math.max(avg, GUL_MR[vi]), o = vi * 3, f = r / (RH[vi] || 1e-6);
          WS[o] = cx + (WS[o] - cx) * f; WS[o + 1] = cy + (WS[o + 1] - cy) * f; WS[o + 2] = cz + (WS[o + 2] - cz) * f; }
        const o0 = i * cols * 3, oe = (i * cols + per) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; } } }
  if (write) GUL_EXFT.t = exK > 0 ? t : null;
  if (RING_HOLD && !write) gulEndHold(t, rows, cols, WS, GC, GT);   // (the passes that only measure the wall see the same lip as the one drawn)
  if (!write) return;
  { const D = W.despike; D.r0 = Math.min(w0, r0, l0) - 8; D.r1 = Math.max(w1, r1, l1) + 8; }   // (the display despike only round her and the lens: elsewhere the envelope leaves nothing for it)
  gulFlesh(t);
  if (GUL_PERI) { PERI_HOLD.fill(0); gulWall.despike.hold = PERI_HOLD; }   // (the display despike (07b) may not draw a vertex this pass held off her back into her)
  if (GUL_PERI && gutS.body && gsqFine(t).n > 0) for (let i = 1; i < rows - 1; i++) {   // (every row with her near it, her ends' rows too: a ring closing past her feet sloped in through her knees)   // (r6 review, peri: last, on the rows she is squashed in: no wall vertex nearer her drawn body (12a6's fine pieces) than the margin; out along its spoke)
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], tx = GT[i * 3], ty = GT[i * 3 + 1], tz = GT[i * 3 + 2], mg = GUL_PERI ? PERI_SMG : 0.8 * GUL_MG; if (!gsqFineNear(cx, cy, cz, tx, ty, tz, 0.06)) continue;
    for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3, x = WS[o], y = WS[o + 1], z = WS[o + 2]; if (gsqFineSD(x, y, z, tx, ty, tz) >= mg) continue;
      const r0 = hyp3(x - cx, y - cy, z - cz), ux = (base[o] - cx) * iR, uy = (base[o + 1] - cy) * iR, uz = (base[o + 2] - cz) * iR; let lo = r0, hi = Math.max(r0 + 0.1, 0.66);   // (out along the spoke's own rest direction: a vertex the bend's cap drew onto the centre line has none of its own)
      if (gsqFineSD(cx + ux * hi, cy + uy * hi, cz + uz * hi, tx, ty, tz) < mg) continue;
      for (let it = 0; it < 9; it++) { const m = (lo + hi) / 2; if (gsqFineSD(cx + ux * m, cy + uy * m, cz + uz * m, tx, ty, tz) >= mg) hi = m; else lo = m; }
      WS[o] = cx + ux * hi; WS[o + 1] = cy + uy * hi; WS[o + 2] = cz + uz * hi; PERI_HOLD[i * cols + j] = 1; }
    const o0 = i * cols * 3, oe = (i * cols + cols - 1) * 3; WS[oe] = WS[o0]; WS[oe + 1] = WS[o0 + 1]; WS[oe + 2] = WS[o0 + 2]; }
  if (PERI_VIS && gutS.body && gsqFine(t).n > 0) periVis(t, rows, cols, base, iR, WS, GC, GT);
  if (GUL_PERI) GSQ_FSN = -1;
  slvGul(t);                                                                 // the contact sleeve round her, and the tube's skin onto it (12a1)
  if (RING_HOLD) gulEndHold(t, rows, cols, WS, GC, GT);
  sbShow(W, 0, 0, 0, 1, 1, 1);
  const ca = gullet.geometry.attributes.color.array, sub = W.sub;          // crests lit, creases dark, deeper as it squeezes
  for (let r = 0, q = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++, q += 3) {
    const vi = r * sub * cols + c * sub, k = KF[vi], contr = k < 1.15 ? 1 - k : -0.15, fd = FD[vi];
    const sh = Math.min(1.08, 0.38 + 0.3 * RG[vi] + (0.22 + 0.55 * contr) * fd) * (1 - 0.35 * contr * (1 - fd)) * (1 - 0.55 * Math.min(1, PK[vi] * GUL_PKS[r * sub] * 1.3)) * SLV_GSH[vi] * (1 + 0.45 * GUL_LS[vi]) * (1 - 0.42 * GULW_RQ[r * sub] + 0.18 * GULW_BG[r * sub]) * (1 + 0.3 * GULW_FD[vi]);   // (round 14: a ring's muscle darker, the folds' crests lit)   // (the sleeve's bands, 12a1; the lobes' crests lit, their creases dark)
    const tn = gulF.tint;
    if (BOLD_GUL) { const rq = GULW_RQ[r * sub], bk = (1 - 0.34 * rq * (0.8 + 0.2 * Math.cos(r * sub * 1.9 + 0.6 * Math.cos(c * 0.7)))) * (1 + 0.1 * GULW_BG[r * sub]);   // (round 16, b16g: a ring's muscle darker and denser than the wall between, its fibres striated round the tube; the stretched flesh either side a shade paler)
      ca[q] = sh * bk * (1 - 0.06 * rq) * tn[q]; ca[q + 1] = sh * bk * (1 - 0.3 * rq) * (0.92 + 0.08 * fd) * tn[q + 1]; ca[q + 2] = sh * bk * (1 - 0.12 * rq) * tn[q + 2]; continue; }   // (toward oxblood-purple, not red)
    ca[q] = sh * tn[q]; ca[q + 1] = sh * (0.92 + 0.08 * fd) * tn[q + 1]; ca[q + 2] = sh * tn[q + 2];
  }
  gullet.geometry.attributes.color.needsUpdate = true;
  if (GUL_PERI && GUL_CLAMP) { const TH = gullet.geometry.attributes.aTh, ta = TH.array;   // (r18 clamp, peri batch 2: the wave read from outside: the lining lies on her all the way (the clamp), so the flesh round it thins under a
    for (let r = 0, q = 0; r < W.rows; r++) { const rq = GULW_RQ[r * sub], bg = GULW_BG[r * sub], k = 1 - PERI_TKN * Math.min(1, 1.2 * rq) + PERI_TKB * bg;   //  wave's ring (the outer skin drawn in: the tube necks) and swells with the flesh shoved either side of it. The section cap, 15b xrCapMatW)
      for (let c = 0; c < W.cols; c++, q++) ta[q] = k; }
    TH.needsUpdate = true; }
}

/* -- the stomach: goals. It breathes, flinches where she pounds it, recoils and heaves when the blade goes in, then clenches: slow
      contraction bands roll down it and, on top of them, the crushing waves: peristalsis, heavy and even. Each wave builds slowly
      (0.42 s), holds firm (0.3 s), lets go slowly (0.43 s), every 1.15 s, rolling from the top down; every curve is a smootherstep
      (no corner in the wall's speed or its acceleration) and nothing in the goals steps in time. The wall leans in toward HER in every
      wave (not from a different side each time), and the fine pass wraps it onto her (stoWrap): firm in the hold, never quite off her
      between. The 17_game "crush" cues sit at the start of each hold. -- */
const bump = (t0, a, len, t) => (t <= t0 ? 0 : sm(t0, t0 + a, t) * (1 - sm(t0 + a, t0 + a + len, t)));   // a smooth rise and fall (pulse() steps up at t0)
// sst, STO_CP / STO_C0 / STO_BUILD / STO_HOLD, stoPulse and stoCrushEnv live in 10b_stomach_pose.js (her effort reads the same waves)
/* how hard the wall wraps onto her (0..1 of the way from where it is in to her surface + STO_MG): from the clench on, snug between the
   waves and fully home in each hold; after the stillness it stays clenched round her */
const STO_TON = 0.025;   // (round 9, "Pulses: hit": the wrap's tonic gap off her proxy between the crushing waves)
const stoWrapAt = (tt, lat) => sst((tt - tsto(T_CLENCH, 0.2)) / 1.2) * lerp(0.96 + 0.02 * sm(tsto(T_STILL, -0.3), tsto(T_STILL, 0.6), tt), 1, stoPulse(tt, lat) * (1 - sm(tsto(T_STILL, -0.3), tsto(T_STILL, 0.6), tt)));
/* the line from the lens to her face: the wall keeps out of it (stoGoals softly, stoPass for certain) */
const stoEye = { c: new V(), h: new V(), d: new V(), len: 1, on: false };
function stoEyeSet() { stoEye.c.copy(cam.position); R.head.getWorldPosition(stoEye.h); stoEye.h.y += 0.06; stoEye.d.copy(stoEye.h).sub(stoEye.c); stoEye.len = stoEye.d.length() || 1e-6; stoEye.d.multiplyScalar(1 / stoEye.len); stoEye.on = gutS.body && gutS.lensIn; }
function stoEyeDist(x, y, z) {                                               // distance from the sight line (Infinity past either end), and the share along it
  const ex = x - stoEye.c.x, ey = y - stoEye.c.y, ez = z - stoEye.c.z, s = ex * stoEye.d.x + ey * stoEye.d.y + ez * stoEye.d.z; if (s < 0.05 || s > stoEye.len - (STO_SL.on ? -0.02 : 0.1)) return 1e9;   // (sealed round her, the window reaches her face itself)
  return Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - s * s));
}
/* how far out along the unit ray from STO the tentacles on her reach (their coils, and any span of them within 0.3 m of her, as drawn last
   frame, + STO_MG): the wrap stays outside them as it stays outside her (pressed onto her waist it cut through the coil round it) */
const STO_CR = new Float32Array(4 * 1200), STO_CB = new Float32Array(4); let STO_CRN = 0, STO_CRT = -1;
function stoCoilList(t) {
  if (STO_CRT === t) return; STO_CRT = t; STO_CRN = 0; if (typeof tents === "undefined" || !tnGroup.visible) return;
  for (const T of tents) { if (!T.on || !T.mesh.visible) continue; const RG = T.rings;
    const bx = BP.box; for (let j = 0; j < RG.n && STO_CRN < 1200; j++) { const o = j * 3, x = RG.c[o], y = RG.c[o + 1], z = RG.c[o + 2];
      if (RG.w[j] < 0.5 && (x < bx[0] - 0.3 || x > bx[3] + 0.3 || y < bx[1] - 0.3 || y > bx[4] + 0.3 || z < bx[2] - 0.3 || z > bx[5] + 0.3 || bodySD(x, y, z) > 0.3)) continue;
      STO_CR[STO_CRN * 4] = RG.c[o] - STO.x; STO_CR[STO_CRN * 4 + 1] = RG.c[o + 1] - STO.y; STO_CR[STO_CRN * 4 + 2] = RG.c[o + 2] - STO.z; STO_CR[STO_CRN * 4 + 3] = RG.r[j] + STO_MG; STO_CRN++; } }
  if (!STO_CRN) return; let mx = 0, my = 0, mz = 0; for (let q = 0; q < STO_CRN; q++) { mx += STO_CR[q * 4]; my += STO_CR[q * 4 + 1]; mz += STO_CR[q * 4 + 2]; } mx /= STO_CRN; my /= STO_CRN; mz /= STO_CRN;
  let R = 0; for (let q = 0; q < STO_CRN; q++) R = Math.max(R, Math.hypot(STO_CR[q * 4] - mx, STO_CR[q * 4 + 1] - my, STO_CR[q * 4 + 2] - mz) + STO_CR[q * 4 + 3]); STO_CB[0] = mx; STO_CB[1] = my; STO_CB[2] = mz; STO_CB[3] = R;
}
function stoCoilExit(ux, uy, uz) {
  let best = 0; if (!STO_CRN) return 0;
  { const bx = STO_CB[0], by = STO_CB[1], bz = STO_CB[2], s = bx * ux + by * uy + bz * uz, d2 = bx * bx + by * by + bz * bz - s * s; if (s + STO_CB[3] < 0 || d2 > STO_CB[3] * STO_CB[3]) return 0; }   // (the ray misses them all)
  for (let q = 0; q < STO_CRN; q++) { const cx = STO_CR[q * 4], cy = STO_CR[q * 4 + 1], cz = STO_CR[q * 4 + 2], R = STO_CR[q * 4 + 3], s = cx * ux + cy * uy + cz * uz; if (s <= 0) continue;
    const d2 = cx * cx + cy * cy + cz * cz - s * s; if (d2 < R * R) { const e = s + Math.sqrt(R * R - d2); if (e > best) best = e; } }
  return best;
}
/* the wrap at the cage's nodes: per node, where her far side is on its bearing (+ STO_MG), and the drape round that over the node grid
   (min-plus, STO_RISE a metre), as STO_EY on the fine grid; not her head */
/* what of her the wrap comes onto: her trunk and thighs (they move slowly); her arms, shins, feet, tail and head it leaves be (a wall that
   chased her flailing limbs jumped with them; her face stays to the lens). Where a limb meets the wall, the wall still gives round it (the clamp) */
const STO_WRAPS = new Set(["hipsL", "hipsR", "chestL", "chestR", "pouch", "neck", "thighL", "thighR"]);
let STO_NODEWRAP = true; const STO_NA = new Float32Array(stoWall.cage.n), STO_NX = new Float32Array(stoWall.cage.n), STO_NY = new Float32Array(stoWall.cage.n);
function stoNodeWrap() {
  stoCoilList(STO_WALL.t);
  const C = stoWall.cage, CR = C.CR, CC = C.CC, nb = stoF.nb, sc = stomach.scale, X = STO_NX, Y = STO_NY, INF = 1e9;
  let n = 0, any = false; for (let i = 0; i < BP.n; i++) if (STO_WRAPS.has(BP.part[i])) BP_LIST[n++] = i;
  for (let i = 0; i < C.n; i++) { const r = (i / CC) | 0; if (r < 2) { X[i] = INF; continue; }
    const dx = nb[i * 3] * sc.x, dy = nb[i * 3 + 1] * sc.y, dz = nb[i * 3 + 2] * sc.z, rest = hyp3(dx, dy, dz), e = bodyRayExitList(n, STO.x, STO.y, STO.z, dx / rest, dy / rest, dz / rest, STO_MG, rest + WALL_SLACK, 0);
    X[i] = e > 0 ? e : INF; if (e > 0) any = true; STO_NA[i] = Math.max(bodyRayExit(STO.x, STO.y, STO.z, dx / rest, dy / rest, dz / rest, STO_MG, rest + WALL_SLACK, 0, STO_PAD, STO_TPAD), stoCoilExit(dx / rest, dy / rest, dz / rest)); }
  if (!any) return null;
  const dR = Math.PI * sc.y / (CR - 1);
  for (let r = 0; r < CR; r++) { const th = Math.PI * r / (CR - 1), dC = STO_RISE * 2 * Math.PI * Math.max(0.15, Math.sin(th)) * (sc.x + sc.z) / 2 / CC;
    for (let c = 0; c < CC; c++) { let m = X[r * CC + c]; for (let d = 1; d <= 3; d++) m = Math.min(m, X[r * CC + (c + d) % CC] + dC * d, X[r * CC + (c - d + CC) % CC] + dC * d); Y[r * CC + c] = m; } }
  for (let c = 0; c < CC; c++) for (let r = 0; r < CR; r++) { let m = Y[r * CC + c]; for (let d = 1; d <= 2; d++) { if (r + d < CR) m = Math.min(m, Y[(r + d) * CC + c] + STO_RISE * dR * d); if (r - d >= 2) m = Math.min(m, Y[(r - d) * CC + c] + STO_RISE * dR * d); } X[r * CC + c] = m < 1e8 ? Math.max(m, STO_NA[r * CC + c] + 0.02) : m; }   // (never in past any of her)
  return X;
}
function stoGoals(tt, g) {
  const tq = (CSHOT_X > 0 && (FIX18 ? tt >= T_EXIT + 0.15 : tt > T_EXIT + 0.15) ? evT(tt) - CSHOT_X : evT(tt)) - STO19_PX;   // (r18 sph18 7b: its swells on the clock they had before the cardia's added shot: see 10_pose tq; the beats stay on tt)
  const C = stoWall.cage, CR = C.CR, CC = C.CC, nb = stoF.nb, epi = tt >= T_EPI, slow = epi ? 0.4 : 1, clench = stoClenchAt(tt), breath = Math.sin(tq * 1.15 * slow);
  const hit = (tsto(T_POUND, 0.1) <= tt && tt < tsto(T_STAB, -0.5)) ? Math.pow(Math.max(0, Math.sin(tq * 13 - 1.2)), 2) * sm(tsto(T_POUND, 0.1), tsto(T_POUND, 0.25), tt) : 0, stabW = bump(T_STAB, 0.15, 1.6, tt), stabK = bump(T_STAB, 0.06, 0.3, tt);
  const cEnv = stoCrushEnv(tt), tight = 0.15 * sm(tsto(T_CLENCH, 0.5), tsto(T_FLOOD, 0.8), tt) * (1 - 0.5 * sm(T_STILL, T_BLACK, tt)), land = bump(T_SPLASH, 0.08, 0.5, tt), wx = -away.x, wz = -away.z, sc = stomach.scale, cp = cam.position;
  const hx = gutS.body ? gutS.coneX : 0, hy = gutS.body ? gutS.coneY : 0, hz = gutS.body ? gutS.coneZ : 0, eye = stoEye.on;   // toward her from the chamber's centre
  const NW = !STOWAVE && STO_NODEWRAP && gutS.body && tt > tsto(T_CLENCH, 0.2) ? stoNodeWrap() : null;
  const bw = STO19 && STO19_BANDS ? sm(T_FALL, T_SPLASH, tt) * (1 - sm(T_CLENCH - 1.6, T_CLENCH - 0.6, tt)) : 0;   // (sto19: the rolling bands while she is in the chamber, gone a second before the clench (the cage's springs carried them into it: a tentacle 2 mm through the wall at 78.2): not in the cardia's shots, where her feet hang through the neck)      // the cage's own share of the wrap (through its springs: heavy, never a snap), just short of her
  for (let r = 0, i = 0; r < CR; r++) {
    const lat = 1 - r / (CR - 1), wave = STOWAVE ? 0 : stoPulse(tt, lat) * cEnv, wrN = NW ? 0.6 * stoWrapAt(tt, lat) : 0;
    const band = 0.07 * clench * Math.pow(0.5 + 0.5 * Math.sin(lat * Math.PI * 2.2 + tq * 1.5), 2);   // slow contraction bands, rounded
    for (let c = 0; c < CC; c++, i++) {
      if (r < 2) { g[i] = 1; continue; }
      const bx = nb[i * 3], by = nb[i * 3 + 1], bz = nb[i * 3 + 2], facing = Math.max(0, bx * wx + bz * wz), f3 = facing * facing * facing, fh = Math.max(0, bx * hx + by * hy + bz * hz);
      let k = 1 + 0.02 * Math.sin(by * 3.5 + tq * 1.3 * slow) + 0.016 * Math.sin(bx * 3 - tq * 1.7 * slow + bz * 2) + 0.022 * breath * Math.sin(lat * 3.1 - tq * 0.6);   // slow, broad swells (no ripple finer than the cage)
      if (bw > 0) { const sa = ((bx * sc.x) * STO_AX.d.x + (by * sc.y) * STO_AX.d.y + (bz * sc.z) * STO_AX.d.z + (STO.x - STO_AX.A.x) * STO_AX.d.x + (STO.y - STO_AX.A.y) * STO_AX.d.y + (STO.z - STO_AX.A.z) * STO_AX.d.z) / STO_AX.L, u = 0.5 + 0.5 * Math.sin(2 * Math.PI * STO19_BK * sa - tq * STO19_BW * slow + 0.6 * by);
        k = lerp(k, 1 - STO19_BA * (u * u * u - 0.3125) + 0.006 * Math.sin(bx * 3 - tq * 1.7 * slow + bz * 2), bw); }   // (sto19: not the whole chamber swelling and sinking like a balloon: slow bands of contraction roll along it, cardia to exit, no net swell)
      k -= 0.07 * hit * f3 * f3;                                                                         // it flinches where she hits it
      k += 0.08 * stabK * f3 - (0.09 * f3 + 0.04) * stabW * (0.5 + 0.5 * Math.sin(tq * 6.5 + by * 2.2));   // the blade: it recoils, then heaves
      k -= 0.04 * clench * (0.5 + 0.5 * Math.sin(by * 3 + bx * 2 + tq * 0.9)) + band + tight * sm(0.92, 0.6, lat);   // and it goes on tightening: the chamber shrinks onto her
      k -= wave * (0.09 + 0.16 * fh * fh);                                                               // each crushing wave: all round, hardest on her side
      k += 0.04 * land * sm(0.35, 0.1, lat);                                                             // she lands: the floor gives
      if (STOWAVE) k -= stoWaveCage(tt, bx, by, bz, lat);                                                // (round 13: the churn's grinding folds and the finale's clamp, 12a4)
      if (wrN > 0 && NW[i] < 1e8) { const rl0 = hyp3(bx * sc.x, by * sc.y, bz * sc.z), ux = bx * sc.x / rl0, uy = by * sc.y / rl0, uz = bz * sc.z / rl0, lx = cp.x - STO.x, ly = cp.y - STO.y, lz = cp.z - STO.z, sl = lx * ux + ly * uy + lz * uz;
        let rT = NW[i] + 0.01; if (sl > 0 && gutS.lensIn) { const ql = Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - sl * sl)); if (ql < 0.7) rT = Math.max(rT, sl + 0.45 * (1 - ql / 0.7)); }   // onto her (a little past: her body holds it off, so it presses), never in front of the lens
        const kT = rT / rl0; if (kT < k) k -= wrN * (k - kT); }
      const px = STO.x + bx * k * sc.x, py = STO.y + by * k * sc.y, pz = STO.z + bz * k * sc.z, rl = hyp3(bx * sc.x, by * sc.y, bz * sc.z), d = hyp3(px - cp.x, py - cp.y, pz - cp.z);
      if (d < 0.62 && gutS.lensIn) k += (0.62 - d) * 0.9 / rl;                                                         // and it never closes over the lens
      if (eye) { const q = stoEyeDist(px, py, pz); if (q < 0.45) k += (0.45 - q) * 0.7 / rl; }         // nor across the line from the lens to her face
      g[i] = k < 0.5 ? 0.5 : k > 1.3 ? 1.3 : k;
    }
  }
}
const STO_GUL = [Math.round(GUL_SEGF * (1 - 2.34 / GUL_LEN)), Math.round(GUL_SEGF * (1 - 0.3 / GUL_LEN))];   // the gullet's fine rows that run over the stomach's dome (the last few join its neck)
const STO_GUL_UP = (() => { const a = new Float32Array((GUL_SEGF - STO_GUL[0] + 1) * 9); for (let q = STO_GUL[0]; q <= GUL_SEGF; q++) {   // per row: tangent, up, across
  const u = q / GUL_SEGF, tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize(); a.set([tn.x, tn.y, tn.z, gu.x, gu.y, gu.z, bn.x, bn.y, bn.z], (q - STO_GUL[0]) * 9); } return a; })();
/* the stomach's wrap (from the clench on): per fine vertex, where her surface is on its spoke from the chamber's centre (STO_EX: her
   far side + STO_MG; 0 where the spoke misses her), and the drape round that (STO_EY): the radius the wall may come in to, rising from
   her outline back to the wall at STO_RISE a metre (a min-plus dilation over the grid, then rounded), so the wall comes onto her as a
   smooth sheet that conforms to her body and falls away round it, never a tent on single vertices. Not onto her head (her face stays
   to the lens), nor the neck's rows; only her trunk and thighs (STO_WRAPS). */
const STO_EYE_M = 0.2, STO_EYE_S = 0.1, STO_OVER = 0.03, STO_TAU = 0.08, STO_VMAX = 1.6, STO_LENS_Q = 0.5, STO_OF = new Float32Array(stoWall.nF), STO_OFT = { t: null };   // the wall keeps this far off the line from the lens to her face (soft over STO_EYE_S either side)
const STO_EAM = STO_LO ? 0.03 : 0.01, STO_EAL = STO_LO ? 0.07 : 0.06, STO_ER = new Float32Array(stoWall.nF), STO_EA = new Float32Array(stoWall.nF), STO_EX = new Float32Array(stoWall.nF), STO_EY = new Float32Array(stoWall.nF), STO_EQ = new Float32Array(stoWall.nF), STO_RISE = 0.9, STO_DIL = 7;
/* round 10 (slow pace): at the peak of the clench the wrap closes over her head and shoulders too (STO_WRAPH: a second field, STO_EXH /
   STO_EYH, the wall's offset blended toward it by stoPeakAt, 10b); the sight line keeps a window at her face (narrowed, STO_EYE_PK) */
const STO_WRAPH = new Set([...STO_WRAPS, "head", "muzzle", "earL", "earR", "hair0", "hair1", "hair2", "hair3", "upperArmL", "upperArmR"]);
const STO_EXH = new Float32Array(stoWall.nF), STO_EYH = new Float32Array(stoWall.nF), STO_EYE_PK = 0.42, STO_PK_IN = 0.16, _pkHd = new V();
function stoWrapField(SET = STO_WRAPS, EX = STO_EX, EY = STO_EY) {
  const main = SET === STO_WRAPS; if (main) stoCoilList(STO_WALL.t);
  const W = stoWall, rows = W.rowsF, cols = W.colsF, per = cols - 1, base = W.base, sc = stomach.scale, Q = STO_EQ, NW = stoF.NW, INF = 1e9;
  const ax = gutS.coneX, ay = gutS.coneY, az = gutS.coneZ, cc = gutS.coneC, cw = W.cellW, ch = W.cellH * sc.y / STO_R.y;
  let n = 0; for (let i = 0; i < BP.n; i++) if (SET.has(BP.part[i])) BP_LIST[n++] = i;
  let any = false;
  for (let vi = 0; vi < W.nF; vi++) {
    const o = vi * 3, dx = base[o] * sc.x, dy = base[o + 1] * sc.y, dz = base[o + 2] * sc.z, rest = hyp3(dx, dy, dz); let e = 0;
    if (!main) { if (!(NW[vi] > 0) && rest > 1e-4 && dx * ax + dy * ay + dz * az >= cc * rest) e = bodyRayExitList(n, STO.x, STO.y, STO.z, dx / rest, dy / rest, dz / rest, STO_MG, rest + WALL_SLACK, 0);
      EX[vi] = e; EY[vi] = e > 0 ? e : INF; if (e > 0) any = true; continue; }
    let ea = 0; if (!(NW[vi] > 0) && rest > 1e-4 && dx * ax + dy * ay + dz * az >= cc * rest) { e = bodyRayExitList(n, STO.x, STO.y, STO.z, dx / rest, dy / rest, dz / rest, STO_MG, rest + WALL_SLACK, 0);
      ea = bodyRayExit(STO.x, STO.y, STO.z, dx / rest, dy / rest, dz / rest, STO_MG, rest + WALL_SLACK, 0, STO_PAD, STO_TPAD); }
    STO_ER[vi] = ea > 0 || e > 0 || (!(NW[vi] > 0) && rest > 1e-4 && dx * ax + dy * ay + dz * az >= cc * rest) ? ea : -1; if (e > 0 || ea > 0) ea = Math.max(ea, stoCoilExit(dx / rest, dy / rest, dz / rest));   // (and past the tentacles' coils on her: the wall pressed onto her waist cut through the coil round it)
    EX[vi] = e; STO_EA[vi] = ea; EY[vi] = e > 0 ? e : INF; if (e > 0) any = true;
  }
  if (!any) return false;
  // (only the rows round her: elsewhere EY stays open (INF) and the keep-out 0, as a pass over the whole grid left them; it cost 5 ms a frame)
  let ra = rows, rb = -1, aa = rows, ab = -1;
  for (let i = 0; i < rows; i++) { const b = i * cols; for (let j = 0; j < per; j++) { if (EX[b + j] > 0) { if (i < ra) ra = i; rb = i; } if (STO_EA[b + j] > 0) { if (i < aa) aa = i; ab = i; } } }
  const D = STO_DIL, e0 = Math.max(0, ra - D), e1 = Math.min(rows - 1, rb + D);
  Q.fill(INF, Math.max(0, e0 - D) * cols, (Math.min(rows - 1, e1 + D) + 1) * cols);
  for (let i = ra; i <= rb; i++) { const b = i * cols, sw = STO_RISE * cw[i] * sc.x / STO_R.x;          // round each row
    for (let j = 0; j < per; j++) { let m = EY[b + j]; for (let d = 1; d <= STO_DIL; d++) { const q = Math.min(EY[b + (j + d) % per], EY[b + (j - d + per) % per]) + sw * d; if (q < m) m = q; } Q[b + j] = m; } }
  for (let j = 0; j < per; j++) for (let i = e0; i <= e1; i++) {                                         // and down each column
    let m = Q[i * cols + j]; for (let d = 1; d <= STO_DIL; d++) { const s2 = STO_RISE * ch * d; if (i + d < rows) { const q = Q[(i + d) * cols + j] + s2; if (q < m) m = q; } if (i - d >= 0) { const q = Q[(i - d) * cols + j] + s2; if (q < m) m = q; } }
    EY[i * cols + j] = NW[i * cols + j] > 0 ? INF : m; }
  for (let it = 0; it < 2; it++) {                                                                         // rounded: a [1 2 1] blur each way, never in past her (EX)
    for (let i = e0; i <= e1; i++) { const b = i * cols; for (let j = 0; j < per; j++) { const l = EY[b + (j + per - 1) % per], c = EY[b + j], r = EY[b + (j + 1) % per]; Q[b + j] = l < INF && c < INF && r < INF ? Math.max(0.25 * l + 0.5 * c + 0.25 * r, EX[b + j]) : c; } }
    if (e0 > 0) Q.fill(INF, (e0 - 1) * cols, e0 * cols); if (e1 < rows - 1) Q.fill(INF, (e1 + 1) * cols, (e1 + 2) * cols);
    for (let i = e0; i <= e1; i++) for (let j = 0; j < per; j++) { const v = i * cols + j, u = i > 0 ? Q[v - cols] : INF, c = Q[v], d = i < rows - 1 ? Q[v + cols] : INF; EY[v] = u < INF && c < INF && d < INF ? Math.max(0.25 * u + 0.5 * c + 0.25 * d, EX[v]) : c; }
  }
  for (let i = e0; i <= e1; i++) EY[i * cols + per] = EY[i * cols];
  if (!main) return true;
  if (ab >= 0) { const A = STO_EA, Q2 = STO_EQ, f0 = Math.max(0, aa - 4), f1 = Math.min(rows - 1, ab + 4);   // and round her limbs a keep-out that falls away at 1.5 a metre (max-minus dilation):
    Q2.fill(0, f0 * cols, (f1 + 1) * cols);
    for (let i = aa; i <= ab; i++) { const b = i * cols, sw = 1.5 * cw[i] * sc.x / STO_R.x;   // the wall drapes round a flailing arm instead of being thrown off it by the clamp each frame
      for (let j = 0; j < per; j++) { let m = A[b + j]; for (let d = 1; d <= 4; d++) { const q = Math.max(A[b + (j + d) % per], A[b + (j - d + per) % per]) - sw * d; if (q > m) m = q; } Q2[b + j] = m; } }
    for (let j = 0; j < per; j++) for (let i = f0; i <= f1; i++) { let m = Q2[i * cols + j]; for (let d = 1; d <= 4; d++) { const s2 = 1.5 * ch * d; if (i + d <= f1) m = Math.max(m, Q2[(i + d) * cols + j] - s2); if (i - d >= f0) m = Math.max(m, Q2[(i - d) * cols + j] - s2); } A[i * cols + j] = m; }
    for (let i = f0; i <= f1; i++) A[i * cols + per] = A[i * cols]; }
  return true;
}
/* the flesh's own inertia (QA "heavy, not twitchy"): what stoPass works out each frame (the cage, the wrap, the clamp out past her and its
   domes) is the TARGET; the drawn wall follows it on a critically damped spring per vertex (STO_FW), so a limb flung against the wall,
   a wave or the neck's rows riding the gullet's mouth move it heavily instead of in one frame. Never in her: wherever the spring has the
   wall inside her proxy (+ 0.9 STO_MG), or the lens clamp moved it this frame, or the neck's rows sewn to the gullet's ring (which has
   the same inertia, gulFlesh), it is the target, exactly; what the gullet's lower run moves aside is eased too (it jumped onto the tube's underside) (and the spring's velocity is taken from there). Reset to the target on a seek. */
/* (sto19) her drawn surface's distance: her proxy plus each part's wall pad (11b BP.wp / BP.sp, the larger: the tail's fur, the ear tips, the boots, the claws) */
function stoSDw(x, y, z) { let m = 1e9; const A = BP.a, B = BP.b, RR = BP.r, WP = BP.wp, SP = BP.sp;
  for (let i = 0; i < BP.n; i++) { const o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az, px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz;
    let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h; const d = hyp3(px - bx * h, py - by * h, pz - bz * h) - RR[i] - Math.max(WP ? WP[i] : 0, SP ? SP[i] : 0); if (d < m) m = d; }
  return m; }
const STO_FW = 30, STO_FP = new Float32Array(stoWall.nF * 3), STO_FV = new Float32Array(stoWall.nF * 3), STO_SN = new Uint8Array(stoWall.nF), STO_FT = { t: null };
function stoFlesh(t, near, pushed) {
  const W = stoWall, WS = W.WS, FP = STO_FP, FV = STO_FV, NW = stoF.NW, lt = STO_FT.t, n = W.nF;
  if (lt === null || t < lt - 1e-6 || t - lt > 0.25) { FP.set(WS); FV.fill(0); STO_FT.t = t; return; }
  const dt = t - lt; STO_FT.t = t; if (dt < 1e-5) { WS.set(FP); return; }
  const steps = Math.max(1, Math.ceil(dt / (1 / 60))), h = dt / steps, w = STO_FW, w2 = w * w, box = BP.box, her = near && BP.t !== null, mg = STO_MG * 0.9;
  for (let vi = 0; vi < n; vi++) { const o = vi * 3, nw = NW[vi];
    if (STO_SN[vi] || nw >= 0.95 || (STO_SL.on && STO_SW[vi] > 0.5)) { for (let c = 0; c < 3; c++) { FV[o + c] = (WS[o + c] - FP[o + c]) / dt; FP[o + c] = WS[o + c]; } continue; }   // (sealed: its offset is already eased, STO_TAU)
    if (STO19) { const fx = FP[o] - STO.x, fy = FP[o + 1] - STO.y, fz = FP[o + 2] - STO.z, out = (WS[o] - FP[o]) * fx + (WS[o + 1] - FP[o + 1]) * fy + (WS[o + 2] - FP[o + 2]) * fz;   // (sto19: it lets go heavily, a muscle relaxing; it closes at STO_FW)
      let wo = w; if (out > 0) { wo = STO19_WOUT; const x = FP[o], y = FP[o + 1], z = FP[o + 2];   // (not where it is near her: there it follows her push as before, her tail's fur stood through it, 77.25)
        if (her && x > box[0] - 0.4 && y > box[1] - 0.4 && z > box[2] - 0.4 && x < box[3] + 0.4 && y < box[4] + 0.4 && z < box[5] + 0.4) wo = lerp(w, STO19_WOUT, sm(0.1, 0.35, bodySD(x, y, z))); if (STO19_CL && sto19Hold(t) > 0) wo = lerp(w, wo, sm(0.8, 1.4, hyp3(x - cam.position.x, y - cam.position.y, z - cam.position.z))); }   // (sto19 clench: near the lens it lets go at once: a cut must not find the wall still in front of it)
      fleshStep(FP, FV, o, WS, o, steps, h, wo); } else
    fleshStep(FP, FV, o, WS, o, steps, h, w);
    let snap = false;
    if (pushed && W.PM[vi] > 0) { const fx = FP[o] - STO.x, fy = FP[o + 1] - STO.y, fz = FP[o + 2] - STO.z, tx = WS[o] - STO.x, ty = WS[o + 1] - STO.y, tz = WS[o + 2] - STO.z;   // (where the clamp holds it off her, or its dome round her: never inside that)
      if (STO19 && fx * fx + fy * fy + fz * fz < tx * tx + ty * ty + tz * tz) { if (stoSDw(FP[o], FP[o + 1], FP[o + 2]) < mg) fleshOut(FP, FV, o, WS, o, mg, dt, stoSDw); continue; }   // (sto19: only as far out as it takes to clear her drawn surface: a limb crossing a spoke threw the target 0.3 m out for a frame, and the wall with it, 84.5-85)
      if (fx * fx + fy * fy + fz * fz < tx * tx + ty * ty + tz * tz) { for (let c = 0; c < 3; c++) { FV[o + c] = clamp((WS[o + c] - FP[o + c]) / dt * 0.5 + FV[o + c] * 0.5, -1.5, 1.5); FP[o + c] = WS[o + c]; } continue; } }
    if (STO_SL.on && STO_SW[vi] > 0.02) { const fx = FP[o] - STO.x, fy = FP[o + 1] - STO.y, fz = FP[o + 2] - STO.z, fr = hyp3(fx, fy, fz), m = STO_SE[vi] + STO_SL_MIN;   // sealed: never in past her drawn surface
      if (fr < m && fr > 1e-4) { const f = m / fr; FP[o] = STO.x + fx * f; FP[o + 1] = STO.y + fy * f; FP[o + 2] = STO.z + fz * f; for (let c = 0; c < 3; c++) FV[o + c] *= 0.5; } continue; }
    if (her) { const x = FP[o], y = FP[o + 1], z = FP[o + 2]; if (x > box[0] - mg - 0.1 && y > box[1] - mg - 0.1 && z > box[2] - mg - 0.1 && x < box[3] + mg + 0.1 && y < box[4] + mg + 0.1 && z < box[5] + mg + 0.1 && bodySD(x, y, z) < mg) snap = true; }
    if (snap) fleshOut(FP, FV, o, WS, o, mg, dt);
    else if (nw > 0) { const e = sm(0.88, 0.95, nw); for (let c = 0; c < 3; c++) FP[o + c] += (WS[o + c] - FP[o + c]) * e; }
    if (STO_RGW[vi] > 0) { const e = sm(0, 0.3, STO_RGW[vi]); for (let c = 0; c < 3; c++) FP[o + c] += (WS[o + c] - FP[o + c]) * e; }   // (a ring closed onto her holds it where it puts it, 12a3)
  }
  WS.set(FP);
}
/* the wrap's field is worked out on a 20 Hz clock of scene time (it is eased onto anyway, STO_TAU): between, the last one stands and the
   clamp casts its own spokes (STO_ER is this frame's only when fresh). A seek, or the dry run before a pre-roll, always works it out. */
const STO_WC = { q: null, t: null, ok: false, okH: false, fresh: false };
function stoWrapCached(t, write) {
  const q = Math.floor(t / 0.05), W = STO_WC;
  if (!write || W.q !== q || W.t === null || t < W.t - 1e-6 || t - W.t > 0.25) { W.ok = stoWrapField(); W.okH = W.ok && stoPeakAt(t) > 0 && stoWrapField(STO_WRAPH, STO_EXH, STO_EYH); W.q = q; W.fresh = true; } else W.fresh = false;
  W.t = t; return W.ok;
}
/* round 18 (sph18): seen from the stomach's floor as she comes through the cardia (48.6-50.3, the locked "From below" shot), the neck's
   columns on the side under the tube folded back on themselves where they land on the dome (up to ~150 deg at its first rows, 15-21 of
   65): a flat slab of wall with a hard straight edge across the second mouth. Each such bend is eased out toward its neighbours' midpoint
   (along the column, a little across it), a few passes, and whatever that brings into her goes back out of her. Only the neck and the
   dome's first rows below it, only while she is at the cardia; pure in t (the drawn wall, after its flesh) */
const STO_UNF = { a0: 40, a1: 120, k: 0.6, it: 6, rx: 5 };
function stoNeckUnfold(her) {
  const W = stoWall, WS = W.WS, cols = W.colsF, per = cols - 1, r1 = Math.min(W.rowsF - 2, stoF.iC + STO_UNF.rx), box = BP.box;
  const ang = (o0, o1, o2) => { const ux = WS[o1] - WS[o0], uy = WS[o1 + 1] - WS[o0 + 1], uz = WS[o1 + 2] - WS[o0 + 2], vx = WS[o2] - WS[o1], vy = WS[o2 + 1] - WS[o1 + 1], vz = WS[o2 + 2] - WS[o1 + 2], lu = hyp3(ux, uy, uz), lv = hyp3(vx, vy, vz);
    return lu < 1e-6 || lv < 1e-6 ? 0 : Math.acos(clamp((ux * vx + uy * vy + uz * vz) / (lu * lv), -1, 1)) * 57.29578; };
  let moved = false;
  for (let it = 0; it < STO_UNF.it; it++) { let any = false;
    for (let r = 1; r <= r1; r++) for (let j = 0; j < per; j++) { const o = (r * cols + j) * 3, oa = o - cols * 3, ob = o + cols * 3, a = ang(oa, o, ob); if (a <= STO_UNF.a0) continue;
      const jl = (r * cols + (j + per - 1) % per) * 3, jr = (r * cols + (j + 1) % per) * 3, k = STO_UNF.k * sm(STO_UNF.a0, STO_UNF.a1, a);
      for (let c = 0; c < 3; c++) { const mid = 0.8 * 0.5 * (WS[oa + c] + WS[ob + c]) + 0.2 * 0.5 * (WS[jl + c] + WS[jr + c]); WS[o + c] += (mid - WS[o + c]) * k; }
      any = moved = true; }
    for (let r = 1; r <= r1; r++) { const o = r * cols * 3, e = (r * cols + per) * 3; WS[e] = WS[o]; WS[e + 1] = WS[o + 1]; WS[e + 2] = WS[o + 2]; }   // (the seam column is the first's)
    if (!any) break; }
  if (!moved || !her) return;
  for (let r = 1; r <= r1; r++) for (let j = 0; j < cols; j++) { const o = (r * cols + j) * 3; if (!(WS[o] > box[0] - 0.1 && WS[o + 1] > box[1] - 0.1 && WS[o + 2] > box[2] - 0.1 && WS[o] < box[3] + 0.1 && WS[o + 1] < box[4] + 0.1 && WS[o + 2] < box[5] + 0.1)) continue;
    _cl.set(WS[o], WS[o + 1], WS[o + 2]); if (bodyPushOut(_cl, STO_MG) > 0) { WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; } }
}
/* the stomach's fine grid: skin, sculpt (the rugae roll and buckle deeper where the wall is squeezed), the neck, the lens, clamp out past her */
function stoPass(t, write) { STO_NK.t = t;
  const W = stoWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, rows = W.rowsF, cols = W.colsF, CC = W.cage.CC, PH = stoF.PH, EN = stoF.EN, RU = stoF.RU, NW = stoF.NW, NP = stoF.NP;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, sc = stomach.scale, cp = GUT_REST.lens || cam.position, ra = gutS.ra, near = gutS.body && t > T_SPHINCTER - 0.3, box = BP.box;
  const ax = gutS.coneX, ay = gutS.coneY, az = gutS.coneZ, cc = gutS.coneC, sX = STO.x, sY = STO.y, sZ = STO.z;
  // the neck goes round the parts of her that have reached it, not those still lying in the gullet's lower run: on its level spokes
  // from the chamber's axis those would drag it out along her body, a sheet across the tube
  let nN = 0; if (near) { const GC = gulF.C, a0 = STO_GUL[0], a1 = STO_GUL[1], inTube = (x, y, z) => { let bd = 1e9, bi = 0; for (let q = a0; q <= GUL_SEGF; q++) { const d = (GC[q * 3] - x) ** 2 + (GC[q * 3 + 1] - y) ** 2 + (GC[q * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = q; } } return bi < a1 && bd < GUL_R * GUL_R; };
    for (let q = 0, o = 0; q < BP.n; q++, o += 3) if (!(inTube(BP.a[o], BP.a[o + 1], BP.a[o + 2]) && inTube(BP.b[o], BP.b[o + 1], BP.b[o + 2]))) BP_LIST[nN++] = q; }
  const seal = STO_SEAL_ON && near && t > T_CLENCH && stoSealPrep(t), SW = STO_SW, SE = STO_SE;   // (12a2: the seal round her curled body in the clench)
  const wrapOn = !STOWAVE && near && t > tsto(T_CLENCH, 0.2) && stoWrapCached(t, write), pkH = wrapOn && STO_WC.okH ? stoPeakAt(t) : 0, _pkh = pkH > 0 && R.head.getWorldPosition(_pkHd), eyeOn = near && stoEye.on && !GUT_REST.lens, EY = STO_EY, OF = STO_OF;
  // the wrap and the sight line move the wall along its spokes by an offset that eases toward what they ask (STO_TAU): the flesh follows
  // her kicks and the turn of her head heavily, never snapping onto each pose (her body's own clamp, below, is still exact)
  let ofA = 1, ofV = 1e9; if (write) { const lt = STO_OFT.t; ofA = lt === null || t < lt - 1e-6 || t - lt > 0.25 ? 1 : 1 - Math.exp(-(t - lt) / STO_TAU); if (ofA < 1) ofV = STO_VMAX * (t - lt); STO_OFT.t = near ? t : null; }   // (eased on and off alike: when the wrap or the sight line let go, the wall used to jump back in one frame)
  const lx = cp.x - sX, ly = cp.y - sY, lz = cp.z - sZ;                    // (the lens, from the chamber's centre: the wrap never brings the wall in past it)
  let r0 = 1e9, r1 = -1, l0 = 1e9, l1 = -1;
  const stwRoll = STOWAVE ? STW_ROLL * stoWave(t).churnAngle : 0;   // (round 13: the churn grinds the folds round, 12a4)
  for (let i = 0; i < rows; i++) {
    const lat = 1 - i / (rows - 1), roll = gutS.roll * Math.sin((sto19T(t) - EXIT_X) * 1.1 - lat * 5) + gutS.roll * 0.5 * Math.sin((sto19T(t) - EXIT_X) * 0.37) + stwRoll, nr = W.nodeRow[i] * CC, wr = wrapOn ? stoWrapAt(t, lat) : 0;
    const stoTon = PULSE_HIT && wr > 0 ? (STO_OVER + STO_TON) * (1 - stoPulse(t, lat)) * stoCrushEnv(t) : 0;
    for (let j = 0; j < cols; j++) {
      const vi = i * cols + j, o = vi * 3, x = base[o], y = base[o + 1], z = base[o + 2], kf = KF[vi], c = 0.5 + 0.5 * Math.cos(PH[vi] + roll), ru = c * c * Math.sqrt(c) * EN[vi];
      RU[vi] = ru;
      let k = (kf - (ra + (kf < 1 ? 0.22 * (1 - kf) : 0)) * ru) * (1 + stoF.LU[vi]);
      let off = 0; const rest = hyp3(x * sc.x, y * sc.y, z * sc.z), nw = NW[vi];
      const wOff = (ey, ex) => { let rT = ey - STO_OVER + stoTon; const ux = x * sc.x / rest, uy = y * sc.y / rest, uz = z * sc.z / rest, sl = lx * ux + ly * uy + lz * uz;   // it comes in onto her (a little past: her body holds it off)
        if (sl > 0 && (gutS.lensIn || GUT_REST.lens)) { const ql = Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - sl * sl)); if (ql < STO_LENS_Q) rT = Math.max(rT, sl + 0.34 * (1 - ql / STO_LENS_Q)); }   // but never in front of the lens
        if (STO_EA[vi] > rT) rT = STO_EA[vi] + (STO_EA[vi] > ex + 0.02 ? STO_EAL : STO_EAM);   // (a wider berth where it is a limb that holds it off, not her trunk: the clamp threw it off each flailing arm)                       // and never in past any of her (her flailing limbs: the clamp would throw it back out each frame)
        return rT < k * rest ? -(k * rest - rT) : 0; };
      if (wr > 0 && EY[vi] < 1e8) off = wr * wOff(EY[vi], STO_EX[vi]);
      if (wr > 0 && pkH > 0 && STO_EYH[vi] < 1e8) { const dl = hyp3(x * sc.x * k - lx, y * sc.y * k - ly, z * sc.z * k - lz);   // (not near the lens: the lens pocket and the wrap fought there, shards)
        const dh = hyp3(sX + x * sc.x * k - _pkHd.x, sY + y * sc.y * k - _pkHd.y, sZ + z * sc.z * k - _pkHd.z);   // and only round her head (the head field's drape ends
        const pw = pkH * sm(0.55, 1.0, dl) * sm(0.85, 0.45, dh);                 // short of the wall far from her: a crest there), at most STO_PK_IN further in than the wrap on her trunk
        if (pw > 0) off = lerp(off, Math.max(wr * wOff(STO_EYH[vi], Math.max(STO_EX[vi], STO_EXH[vi])), off - STO_PK_IN), pw); }   // (round 10: the peak closes over her head and shoulders)
      if (wrapOn && STO_EA[vi] > 0) { const ea = STO_EA[vi] + (STO_EA[vi] > STO_EX[vi] + 0.02 ? STO_EAL : STO_EAM); if (k * rest + off < ea) off = ea - k * rest; }   // (and where the crushing wave itself would bring it in past her or a coil on her, it eases back out)
      const ws = seal ? SW[vi] : 0;
      if (ws > 0) { let rT = SE[vi] + stoSealGap(t, lat); const ux = x * sc.x / rest, uy = y * sc.y / rest, uz = z * sc.z / rest, sl = lx * ux + ly * uy + lz * uz;   // the seal: onto her drawn surface + the gap
        if (sl > 0 && gutS.lensIn) { const ql = Math.sqrt(Math.max(0, lx * lx + ly * ly + lz * lz - sl * sl)); if (ql < STO_SL_LQ) rT = Math.max(rT, sl + 0.3 * sst(1 - ql / STO_SL_LQ)); }   // (the lens keeps a narrower pocket: the window to her face is the sight line's, below)
        off = lerp(off, rT < k * rest ? rT - k * rest : 0, ws); }
      if (eyeOn && !(nw > 0)) { const f0 = (k * rest + off) / rest, px = sX + x * f0 * sc.x, py = sY + y * f0 * sc.y, pz = sZ + z * f0 * sc.z, q = stoEyeDist(px, py, pz);
        const EM = lerp(STO_EYE_M, STO_SL_EM, ws) * (1 - STO_EYE_PK * pkH), ES = lerp(STO_EYE_S, STO_SL_ES, ws) * (1 - 0.3 * pkH);   // (sealed, or the peak of the clench: a narrower window, onto her face)
        if (q < EM + ES) {                                                   // out of the line from the lens to her face, along its spoke (a soft limit: no crease round her)
          const qd = q < EM - ES ? EM : EM + (q - EM + ES) ** 2 / (4 * ES), rho = f0 * rest;
          const D = stoEye.d, ux = x * sc.x / rest, uy = y * sc.y / rest, uz = z * sc.z / rest, du = ux * D.x + uy * D.y + uz * D.z, bx0 = sX - stoEye.c.x, by0 = sY - stoEye.c.y, bz0 = sZ - stoEye.c.z, db = bx0 * D.x + by0 * D.y + bz0 * D.z;
          const axx = ux - D.x * du, ayy = uy - D.y * du, azz = uz - D.z * du, bxx = bx0 - D.x * db, byy = by0 - D.y * db, bzz = bz0 - D.z * db, A2 = axx * axx + ayy * ayy + azz * azz, B2 = axx * bxx + ayy * byy + azz * bzz, C2 = bxx * bxx + byy * byy + bzz * bzz - qd * qd, disc = B2 * B2 - A2 * C2;
          if (A2 > 1e-6 && disc > 0) { const r2 = (-B2 + Math.sqrt(disc)) / A2; if (r2 > rho) off += Math.min(r2 - rho, 0.6, STO19 ? STO19_EYEK * Math.max(0, qd - q) : 1e9); } } }   // (sto19 STO19_EYEK: no further along its spoke than a few times how deep it is in the window: a spoke grazing its side ran out 0.6 m next to one that missed it, a fin, 77.2)
      if (write) { const d = (off - OF[vi]) * ofA; OF[vi] += d > ofV ? ofV : d < -ofV ? -ofV : d; off = OF[vi]; }   // eased, and never faster than STO_VMAX
      const kk = k + off / rest; let wx = sX + x * kk * sc.x, wy = sY + y * kk * sc.y, wz = sZ + z * kk * sc.z;
      if (nw > 0) { if (write) { stoF.N0[o] = wx; stoF.N0[o + 1] = wy; stoF.N0[o + 2] = wz; } wx += (sX + NP[o] - wx) * nw; wy += (sY + NP[o + 1] - wy) * nw; wz += (sZ + NP[o + 2] - wz) * nw; }
      const ex = wx - cp.x, ey = wy - cp.y, ez = wz - cp.z, dc2 = ex * ex + ey * ey + ez * ez, lp = dc2 < 0.0784; STO_SN[vi] = lp ? 1 : 0; if (dc2 < 0.36) { if (i < l0) l0 = i; l1 = i; } if (lp) { const f = 0.28 / (Math.sqrt(dc2) || 1e-3); wx = cp.x + ex * f; wy = cp.y + ey * f; wz = cp.z + ez * f; }
      let push = 0;
      if (near) {                                                            // out past every part of her on its spoke from the centre (level, up the neck)
        const oy = sY + nw * (wy - sY), dx = wx - sX, dy = wy - oy, dz = wz - sZ, rho = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (rho > 1e-4 && nw < 0.95 && (nw > 0 ? Math.max(oy, wy) > box[1] - 0.1 && Math.min(oy, wy) < box[4] + 0.1 : dx * ax + dy * ay + dz * az >= cc * rho)) {
          const rest = hyp3(x * sc.x, y * sc.y, z * sc.z), e = nw > 0 ? bodyRayExitList(nN, sX, oy, sZ, dx / rho, dy / rho, dz / rho, STO_MG + 0.03 * nw, Math.max(rho, rest) + WALL_SLACK, 0) : wrapOn && STO_WC.fresh && !lp && STO_ER[vi] >= 0 ? STO_ER[vi] : bodyRayExit(sX, oy, sZ, dx / rho, dy / rho, dz / rho, STO_MG, rest + WALL_SLACK, 0, STO_PAD, STO_TPAD);   // (the wrap field already cast this spoke)
          if (e > 0) { if (nw < 0.5) { const kq = e / rest, nd = nr + W.nodeCol[j]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; } if (e > rho) { push = e - rho; if (i < r0) r0 = i; r1 = i; } }
        }
        if (ws > 0 && rho > 1e-4) { const pS = Math.max(0, SE[vi] + STO_SL_MIN - rho); push *= 1 - ws; if (pS > 0) { const f = pS / rho; wx += dx * f; wy += dy * f; wz += dz * f; push = Math.max(0, push - pS); } }   // (sealed: held off her drawn surface, not her padded proxy, at once; no dome spread round it)
      }
      PM[vi] = push; WS[o] = wx; WS[o + 1] = wy; WS[o + 2] = wz;
    }
  }
  stoNeckCurve(near, cp);                                                   // (the neck's rows: one curve per column from the ring to the dome, off her and the lens)
  sbNeedEnd(W, 0.45);
  if (r1 >= 0) {                                                             // spread the clamp into a bulge round her; then anything still inside her leaves along her own normal
    sbSpread(W, r0, r1);
    for (let vi = W.sr0 * cols, e = (W.sr1 + 1) * cols; vi < e; vi++) { const m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3, nw = NW[vi]; if (nw >= 0.95) continue;   // (the rows on the ring stay sewn to it)
      const dx = WS[o] - sX, dy = (WS[o + 1] - sY) * (1 - nw), dz = WS[o + 2] - sZ, f = m / (hyp3(dx, dy, dz) || 1);
      _cl.set(WS[o] + dx * f, WS[o + 1] + dy * f, WS[o + 2] + dz * f); if (!(seal && SW[vi] > 0.02)) bodyPushOut(_cl, STO_MG + 0.03 * nw); WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; }
  }
  if (near && box[4] > STO_TOP.y - 0.35) for (let vi = 0; vi < W.nF; vi++) {   // the neck's sparse rows: whatever of them is in her box
    const nw = NW[vi]; if (!(nw > 0)) break; if (nw >= 0.95) continue; const o = vi * 3;   // (the rows on the ring are the gullet's: its own clamp holds them off her)
    if (!(WS[o] > box[0] - 0.1 && WS[o + 1] > box[1] - 0.1 && WS[o + 2] > box[2] - 0.1 && WS[o] < box[3] + 0.1 && WS[o + 1] < box[4] + 0.1 && WS[o + 2] < box[5] + 0.1)) continue;
    _cl.set(WS[o], WS[o + 1], WS[o + 2]); if (bodyPushOut(_cl, STO_MG + 0.03 * nw) > 0) { WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; }
  }
  // the dome and its neck stay out of the gullet's lower run, which comes in over the dome: what of them is inside the tube there (the neck
  // drawn up to the ring, shoved out past her) goes down onto the tube's underside, behind its wall, keeping its place along and across it;
  // it used to hang a sheet across the tube that hid her from any lens up it as she reached the cardia
  { const GC = gulF.C, GU = STO_GUL_UP, a0 = STO_GUL[0], a1 = STO_GUL[1], R0 = GUL_R * 1.02, y0 = sY + 0.35;
    for (let vi = 0; vi < W.nF; vi++) { const o = vi * 3, wx = WS[o], wy = WS[o + 1], wz = WS[o + 2]; if (wy < y0 || NW[vi] > 0.5) continue;   // (not the neck's upper rows: they are sewn to the tube's end)
      let bi = -1, bd = 1e9;
      for (let q = a0; q <= GUL_SEGF; q += 3) { const d = (GC[q * 3] - wx) ** 2 + (GC[q * 3 + 1] - wy) ** 2 + (GC[q * 3 + 2] - wz) ** 2; if (d < bd) { bd = d; bi = q; } }
      if (bd > 0.36) continue;
      for (let q = Math.max(a0, bi - 2); q <= Math.min(GUL_SEGF, bi + 2); q++) { const d = (GC[q * 3] - wx) ** 2 + (GC[q * 3 + 1] - wy) ** 2 + (GC[q * 3 + 2] - wz) ** 2; if (d < bd) { bd = d; bi = q; } }
      if (bd >= R0 * R0 || bi >= a1) continue;
      const g = (bi - a0) * 9, cx = GC[bi * 3], cy = GC[bi * 3 + 1], cz = GC[bi * 3 + 2], dx = wx - cx, dy = wy - cy, dz = wz - cz;
      const al = dx * GU[g] + dy * GU[g + 1] + dz * GU[g + 2], lat = clamp(dx * GU[g + 6] + dy * GU[g + 7] + dz * GU[g + 8], -0.97 * R0, 0.97 * R0), dn = Math.sqrt(R0 * R0 - lat * lat);
      WS[o] = cx + GU[g] * al + GU[g + 6] * lat - GU[g + 3] * dn; WS[o + 1] = cy + GU[g + 1] * al + GU[g + 7] * lat - GU[g + 4] * dn; WS[o + 2] = cz + GU[g + 2] * al + GU[g + 8] * lat - GU[g + 5] * dn; } }
  if (STOWAVE) { STO_RG.on = false; stoWaveApply(t, near); }              // (round 13: the rolling rings, the exit, the crush and the clamp, 12a4)
  else { if (near && t > T_CLENCH) stoRingPrep(t); else STO_RG.on = false;       // the muscle rings: travelling waists, closing onto her where they cross her (12a3)
  stoRingApply(t); }
  if (!write) return;
  if (window.__stoCap) { const C = window.__stoCap; (C.A || (C.A = new Float32Array(WS.length))).set(WS); }   // (r19 sto19: tools/sto_probe: the target, before the flesh)
  { const D = W.despike; D.r0 = Math.max(2, Math.min(r0, l0, W.sr0 === undefined || r1 < 0 ? 1e9 : W.sr0) - 4); D.r1 = Math.max(r1, l1, r1 < 0 ? -1 : W.sr1) + 4; if (STO19) { D.r0 = t > T_FALL + 0.3 ? 2 : Math.min(D.r0, stoF.iC + 1); D.r1 = rows - 2; } }   // (sto19: every row every frame; the neck's too once its pleats are gone after the fall: row 6 in and out of the band, 62.65)   // (only round her clamp and the lens: the rugae elsewhere are folds it should not soften)
  stoFlesh(t, near, r1 >= 0);
  if (window.__stoCap) { const C = window.__stoCap; (C.B || (C.B = new Float32Array(WS.length))).set(WS); C.sub = W.sub; C.cols = cols; C.rs = W.rs; C.cs = W.cs; C.rsF = W.rsF; C.csF = W.csF; C.rows = W.rows; C.dc = W.cols; C.r0 = W.despike.r0; C.r1 = W.despike.r1; }
  stoNeckCurve(near, cp);                                                   // (again onto the dome's row as its flesh left it)
  if (near && t < T_FALL + 0.6 && !STO_NK.mouth) stoNeckUnfold(near);                        // (sph18: no column of the neck folds back where it lands on the dome)
  { const [tph, tA] = stoTremorAt(t);                                         // round 10: the strain tremor at the peak of the clench, on the drawn wall (after its
    if (tA > 1e-5 && !STO19) { const py = poolYAt(t), OFa = STO_OF;                      // spring, which would smother it): outward only (never into her), hardest where the wall is clenched in on her,
      for (let vi = 0; vi < W.nF; vi++) { if (NW[vi] > 0) continue; const o = vi * 3, x = WS[o] - sX, y = WS[o + 1] - sY, z = WS[o + 2] - sZ;   // not the neck, faded out over the acid (the pool's rim)
        const hw = sm(py + 0.1, py + 0.32, WS[o + 1]); if (hw <= 0) continue; const r = hyp3(x, y, z); if (r < 1e-4) continue;
        const bx = base[o], by = base[o + 1], bz = base[o + 2], sp = 1.6 * by + 1.1 * bx - 0.9 * bz;   // (a broad phase drift across the wall: a shudder through the muscle, not a rigid pulse)
        const q = 0.5 - 0.5 * (0.72 * Math.cos(tph + sp) + 0.28 * Math.cos(1.37 * tph + 1.7 * sp + 0.6)), d = tA * hw * (0.4 + 0.6 * sm(0.02, 0.14, -OFa[vi])) * q / r;
        WS[o] += x * d; WS[o + 1] += y * d; WS[o + 2] += z * d; } } }
  if (STO19 && STW.ry > 0 && STW.her) { sbDespike(W); stwRayShow(t); const D = W.despike; W.despike = null; sbShow(W, sX, sY, sZ, sc.x, sc.y, sc.z); W.despike = D; }   // (sto19: the clench's ray press, after the despike: 12a4)
  else sbShow(W, sX, sY, sZ, sc.x, sc.y, sc.z);
  const ca = stomach.geometry.attributes.color.array, sub = W.sub, cl = gutS.clench, c0 = 0.3 + 0.06 * cl, c1 = 0.95 + 0.25 * cl;   // crests of the rugae light, the creases dark; where the wall is squeezed in, it flushes
  // (round 7, slam, while she is in the cardia: the neck's rows are laid by stoNeckCurve / stoNeckWrap, not stretched by her, so their
  //  stretch does not darken them, and they are lit as their pleats: dark all over they read from below as a black ragged mass round the ring, 49.8-50.6)
  const nkD = SPH_SLAM ? STO_NK.kd * sm(T_SPHINCTER - 0.8, T_SPHINCTER - 0.2, t) * (1 - sm(T_FALL + 0.3, T_FALL + 1.0, t)) : 0, nkR = (stoF.iC + 2) / sub;
  for (let r = 0, q = 0; r < W.rows; r++) { const lat = 1 - r / (W.rows - 1), lf = 0.75 + 0.25 * sm(0.05, 0.3, lat), nkw = nkD > 0 ? nkD * (1 - sm(nkR - 2, nkR, r)) : 0;
    for (let c = 0; c < W.cols; c++, q += 3) { const vi = r * sub * cols + c * sub, crest = Math.sqrt(RU[vi]); let sh = c0 + c1 * crest + (nkw > 0 && KF[vi] > 1 ? 1.6 * (1 - KF[vi]) * (1 - nkw) : 1.6 * (1 - KF[vi]));
      if (nkw > 0) { const pc = 0.5 + 0.5 * Math.cos(STO_NK.gn * 2 * Math.PI * (c * sub) / (cols - 1)); sh = lerp(sh, Math.max(sh, STO_NK.k0 + STO_NK.k1 * pc), nkw); }   // (the neck has no rugae, so all of it took the creases' dark (c0): lit as its pleats, crests light, valleys dark, they run in onto the ring)
      sh = (sh < 0.18 ? 0.18 : sh > 1.4 ? 1.4 : sh) * lf * (1 - 0.42 * STO_RGS[vi]);   // (a muscle ring passing: darker, 12a3)
      const ti = stoF.TI; ca[q] = sh * ti[q]; ca[q + 1] = sh * (0.94 - 0.06 * crest) * ti[q + 1]; ca[q + 2] = sh * (0.96 - 0.04 * crest) * ti[q + 2]; } }
  stomach.geometry.attributes.color.needsUpdate = true;
}
/* the cone of bearings from the chamber's centre that can meet her (stomach spokes outside it skip the ray test) */
function stoCone() {
  const b = BP.box, cx = (b[0] + b[3]) / 2 - STO.x, cy = (b[1] + b[4]) / 2 - STO.y, cz = (b[2] + b[5]) / 2 - STO.z, l = hyp3(cx, cy, cz);
  if (l < 0.05) { gutS.coneC = -1; return; }
  const ax = cx / l, ay = cy / l, az = cz / l; let tot = 0;
  for (const C of BP.clusters) { const vx = C.c.x - STO.x, vy = C.c.y - STO.y, vz = C.c.z - STO.z, d = hyp3(vx, vy, vz), R0 = C.R + STO_MG + 0.02; if (d <= R0) { gutS.coneC = -1; return; }
    tot = Math.max(tot, Math.acos(clamp((vx * ax + vy * ay + vz * az) / d, -1, 1)) + Math.asin(R0 / d)); }
  gutS.coneX = ax; gutS.coneY = ay; gutS.coneZ = az; gutS.coneC = tot >= Math.PI ? -1 : Math.cos(tot);
}
const poolS = { rim: new Float32Array(POOL_SEGS + 1), bp: null };
// the pool: it climbs the chamber, its rim laid along the wall as the wall has it now; it carries rings from where she moves, where
// she lands, where she grabs, and where bubbles burst, and it slops with every crushing wave
const POOL_SLOPE = 0.8, POOL_IN = MAW_LO ? 0.04 : 0.02, _pr = new V(), _pw = new V(), _bW = new V(), _bInv = new THREE.Matrix4();
/* bring a world point (the middle of something of radius ext lying in the chamber) in, level, until all of it is inside the wall on its own
   bearing from the chamber's centre (the wall below the waterline leans in, and the rugae and the crushing waves stand in past the rim) */
const HERD_S = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const a of [-0.58, 0.58]) for (const b of [-0.58, 0.58]) for (const c of [-0.58, 0.58]) HERD_S.push([a, b, c]);   // the middle and round it
const herdOver = (x, y, z, ext, t) => { let need = -1; for (const [a, b, c] of HERD_S) { _pr.set(x + a * ext - STO.x, y + b * ext - STO.y, z + c * ext - STO.z); const l = _pr.length(); if (l < 1e-4) continue; stoWallAt(_pr.divideScalar(l), t, _pw); const o = l - (_pw.distanceTo(STO) - 0.05); if (o > need) need = o; } return need; };   // > 0: that far out past the wall less 5 cm (15 points of the piece's ball: the clenched wall folds between them)
/* returns false when there is no room for it anywhere on its level (the caller hides it: drawn under). Level, in along its own bearing
   (bisection: as the rings close round T_RISE the wall on a bearing is not monotonic, so the old fixed-step herd left pieces 0.1-0.4 m
   out); failing that, onto the pool's widest bearing (rimA: the pool's own angle; rimR its rim there); never up (the old fallback aimed at
   a point above the low acid and lifted pieces 0.1 m clear of it) */
const _foV = new V(), _foD = new V(), _foW = new V();
function flotOver(m, t) {   // how far the furthest vertex of a piece is out past the wall (less 1 cm) on its own bearing from the chamber's centre: > 0 is out
  m.updateMatrixWorld(true); const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 24)); let w = -1;
  for (let i = 0; i < P.count; i += st) { _foV.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); _foD.subVectors(_foV, STO); const l = _foD.length(); if (l < 1e-4) continue;
    stoWallAt(_foD.divideScalar(l), t, _foW); w = Math.max(w, l - (_foW.distanceTo(STO) - 0.01)); }
  return w;
}
function stoHerd(p, ext, t, rimA, rimR) {
  if (herdOver(p.x, p.y, p.z, ext, t) <= 0) return true;
  const hx = p.x - STO.x, hz = p.z - STO.z;
  for (let f = 0.75; f > 0.01; f -= 0.25) if (herdOver(STO.x + hx * f, p.y, STO.z + hz * f, ext, t) <= 0) {   // the first fraction in toward the axis that fits, then out again as far as it stays in
    let lo = f, hi = Math.min(1, f + 0.25); for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (herdOver(STO.x + hx * m, p.y, STO.z + hz * m, ext, t) <= 0) lo = m; else hi = m; }
    p.x = STO.x + hx * lo; p.z = STO.z + hz * lo; return true; }
  if (rimA !== undefined) { const ux = Math.cos(rimA), uz = -Math.sin(rimA);
    for (const f of [0.5, 0.3, 0.7, 0.15]) { const r = rimR * f; if (herdOver(STO.x + ux * r, p.y, STO.z + uz * r, ext, t) <= 0) { p.x = STO.x + ux * r; p.z = STO.z + uz * r; return true; } } }
  return herdOver(STO.x, p.y, STO.z, ext, t) <= 0 ? (p.x = STO.x, p.z = STO.z, true) : false;
}
function poolPass(t, body, flood, crush, epilogue) {
    const py = poolYAt(t), rim = poolS.rim;
    for (let j = 0; j < POOL_SEGS; j++) { const a = (j / POOL_SEGS) * Math.PI * 2; rim[j] = stoWallRadiusAtY(Math.cos(a), -Math.sin(a), py, t) - POOL_IN; }   // its rim just inside the wall (it used to stand 3 cm out through it)
    for (let j = 0; j < POOL_SEGS; j++) { const a = (j / POOL_SEGS) * Math.PI * 2, ca = Math.cos(a), sa = -Math.sin(a);   // and checked on its own bearing from the chamber's centre (the
      const dy = py - STO.y, mg = t <= T_CLENCH ? POOL_IN : POOL_IN + 0.025, inR = (r) => { _pr.set(ca * r, dy, sa * r); const l = _pr.length(); stoWallAt(_pr.divideScalar(l), t, _pw); return l <= _pw.distanceTo(STO) - mg; };   // rugae can stand in past the level sample;
      if (t <= T_CLENCH) { if (!inR(rim[j])) { let lo = 0.05, hi = rim[j]; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (inR(m)) lo = m; else hi = m; } rim[j] = lo; } continue; }
      // clenched, the rings close in and the wall along a bearing is not monotonic (in at 0.1 m, out at 0.2, in again at 0.3): the rim is
      // where the surface first meets the wall going out from the axis (every ring of the pool's grid is then inside), down to nothing
      // where the wall has closed over the axis at the waterline (the old pull-in left the rim up to 0.29 m out)
      let r = 0.005; if (!inR(r)) { rim[j] = r; continue; }
      let hi = -1; for (let x = 0.04; x < rim[j] + 0.039; x += 0.04) { const xx = Math.min(x, rim[j]); if (!inR(xx)) { hi = xx; break; } r = xx; }
      if (hi > 0) { for (let k = 0; k < 6; k++) { const m = (r + hi) / 2; if (inR(m)) r = m; else hi = m; } }
      rim[j] = r; }
    if (t > T_CLENCH) {   // a soft rim: where the wall closes over the axis on a few bearings (the clench's rings), the rim on either side eases in to them
      // (at most POOL_SLOPE m a radian of bearing: min-plus round the circle, so it only ever comes in). Bearing by bearing, a rim of 1 m next to
      // one of 0.17 m was a sharp grey wedge of acid to the centre, sweeping round one bearing a frame (60.1)
      const k = POOL_SLOPE * 2 * Math.PI / POOL_SEGS;
      for (let pass = 0; pass < 2; pass++) for (let q = 0; q < 2 * POOL_SEGS; q++) { const j = q % POOL_SEGS, o = (j + POOL_SEGS - 1) % POOL_SEGS; if (rim[j] > rim[o] + k) rim[j] = rim[o] + k; }
      for (let pass = 0; pass < 2; pass++) for (let q = 2 * POOL_SEGS - 1; q >= 0; q--) { const j = q % POOL_SEGS, o = (j + 1) % POOL_SEGS; if (rim[j] > rim[o] + k) rim[j] = rim[o] + k; }
    }
    rim[POOL_SEGS] = rim[0];
    const rimAt = (a) => { const x = ((a / (2 * Math.PI)) % 1 + 1) % 1 * POOL_SEGS, j = Math.floor(x); return rim[j] + (rim[j + 1] - rim[j]) * (x - j); };   // a: the pool's own angle (world bearing (cos a, -sin a))
    let rimA = 0, rimR = 0; for (let j = 0; j < POOL_SEGS; j++) if (rim[j] > rimR) { rimR = rim[j]; rimA = (j / POOL_SEGS) * Math.PI * 2; }   // (the widest bearing: where a piece with no room on its own goes)
    pool.position.y = py; pool.scale.set(1, 1, 1);
    const epi = epilogue ? 1 : 0, src = [];                                          // ripple sources: [x, z (stomach-relative world), amp, wavenumber, speed]
    if (body && t > T_FALL + 0.2) {
      const ids = poolS.bp || (poolS.bp = [["hipsL", 0], ["head", 0], ["handL", 1], ["handR", 1], ["footL", 1], ["footR", 1]].map(([nm, e]) => [BP.part.indexOf(nm), e]));
      const thr = 0.6 + 1.6 * flood + 0.8 * pulse(T_SPLASH, 1.5, t);
      for (const [bi, e] of ids) { const E = e ? BP.b : BP.a, nearP = Math.exp(-Math.abs(E[bi * 3 + 1] - py) * 7); if (nearP > 0.05) src.push([E[bi * 3] - STO.x, E[bi * 3 + 2] - STO.z, 0.008 * nearP * thr, 26, 9]); }
    }
    const rings = [];                                                               // expanding rings: [x, z, age, amp]
    const herLand = STO.clone().addScaledVector(away, 0.18), hx = body ? (BP.box[0] + BP.box[3]) / 2 - STO.x : 0, hz = body ? (BP.box[2] + BP.box[5]) / 2 - STO.z : 0;
    if (t > T_SPLASH && t < tsto(T_SPLASH, 2.5)) rings.push([herLand.x - STO.x, herLand.z - STO.z, t - T_SPLASH, 0.07]);
    if (t > tsto(T_STAB, -0.4) && t < tsto(T_STAB, 1.8)) rings.push([MACH_REST.x - STO.x, MACH_REST.z - STO.z, t - (tsto(T_STAB, -0.4)), 0.035]);
    for (const tf of [tsto(T_RISE, 0.4), tsto(T_RISE, 1), tsto(T_STILL, -0.3)]) if (t > tf && t < tf + 1.6 && body) rings.push([hx, hz, t - tf, 0.04]);
    if (body && typeof stoUnderRings === "function") stoUnderRings(t, rings, hx, hz);
    if (WEAR20 && typeof spew21LandAt === "function") { const L = spew21LandAt(t); for (let i = 0; i < L.length; i++) rings.push([L[i].x - STO.x, L[i].z - STO.z, L[i].age, 0.075 * L[i].strength]); }   // (round 20/21, wear20 with spew21: a slow heavy ring where each gush lands on the acid; under the deluge it heaves)   // round 11 (10b): her struggle under the surface
    // bubbles dome up and burst; each burst rings the surface
    const nDome = !domes.visible ? 0 : Math.round(DOME_N * (0.3 + 0.7 * flood) * (epilogue ? 0.4 : 1)), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sv = new V(), ss = new V();
    for (let i = 0; i < DOME_N; i++) {
      const P = 1.2 + 1.8 * hash(i, 44), tt = t + hash(i, 45) * P, cyc = Math.floor(tt / P), ph = tt / P - cyc, h = i * 131 + cyc * 7;
      const a = hash(h, 46) * Math.PI * 2, rr = Math.sqrt(hash(h, 47)) * 0.82 * rimAt(a), x = Math.cos(a) * rr, z = -Math.sin(a) * rr, r = WEAR20 ? 0.011 + 0.03 * Math.pow(hash(h, 48), 2) : 0.018 + 0.05 * Math.pow(hash(h, 48), 2);   // (round 20, wear20: smaller, 2 .. 8 cm across)
      let scl = 0, sy = 0.75, dy = 0;
      if (i < nDome) { if (!WEAR20) { if (ph < 0.82) scl = r * easeOut(ph / 0.82); else rings.push([x, z, (ph - 0.82) * P, 0.25 * r]); }
        else if (ph < 0.82) { const up = sm(0, 0.45, ph), pop = sm(0.76, 0.82, ph); scl = r * (0.55 + 0.45 * sm(0, 0.7, ph)) * (1 + 0.18 * pop); sy = 0.75 + 0.25 * up - 0.3 * pop; dy = -(1 - up) * scl * sy; }   // (wear20: it rises through the surface full size, sits, swells a touch and flattens, and is gone)
        else rings.push([x, z, (ph - 0.82) * P, 0.14 * r]); }                                                                                                   // (and a tiny ring where it went)
      m4.compose(sv.set(STO.x + x, py - 0.004 + dy, STO.z + z), q0, ss.set(scl + 1e-4, (scl + 1e-4) * sy, scl + 1e-4)); domes.setMatrixAt(i, m4);
    }
    domes.instanceMatrix.needsUpdate = true;
    const pp = pool.geometry.attributes.position, pa = pp.array, pb = pool.userData.base, pn = pool.geometry.attributes.normal.array, amb = 0.006 + 0.02 * flood - 0.004 * epi + 0.012 * crush, nS = src.length, nR = rings.length;
    for (let i = 1; i < pp.count; i++) {
      const j = (i - 1) % POOL_SEGS, R = rim[j], bx = pb[i * 3], by = pb[i * 3 + 1], x = bx * R, z = -by * R;
      let h = amb * Math.sin(x * 9 + t * 1.7) * Math.sin(z * 8 - t * 1.3) + 0.4 * amb * Math.sin(x * 21 - z * 17 + t * 3.1);
      for (let q = 0; q < nS; q++) { const S0 = src[q], d2 = (x - S0[0]) * (x - S0[0]) + (z - S0[1]) * (z - S0[1]); if (d2 > 2.2) continue; const d = Math.sqrt(d2); h += S0[2] * Math.sin(d * S0[3] - t * S0[4]) * Math.exp(-d * 2.2); }
      for (let q = 0; q < nR; q++) { const G = rings[q], rho = 0.9 * G[2], d2 = (x - G[0]) * (x - G[0]) + (z - G[1]) * (z - G[1]), lo = rho - 0.35, hi = rho + 0.35; if (d2 > hi * hi || (lo > 0 && d2 < lo * lo)) continue;
        const dd = Math.sqrt(d2) - rho; h += G[3] * Math.exp(-G[2] * 1.6) * (Math.exp(-dd * dd / 0.004) - 0.6 * Math.exp(-(dd + 0.09) * (dd + 0.09) / 0.004)); }
      const rr = bx * bx + by * by, r4 = rr * rr;
      pa[i * 3] = x; pa[i * 3 + 1] = by * R; pa[i * 3 + 2] = h * (1 - r4 * r4) * Math.min(1, (1 - Math.sqrt(rr)) * 9);   // still at the rim, where the wall leans in under the surface
    }
    pa[2] = amb * Math.sin(t * 1.7) * Math.sin(-t * 1.3);
    for (let i = 1; i < pp.count; i++) {                                           // normals from the polar grid's own neighbours
      const q = i - 1, rg = (q / POOL_SEGS) | 0, j = q - rg * POOL_SEGS, a = (1 + rg * POOL_SEGS + (j + 1) % POOL_SEGS) * 3, b = (1 + rg * POOL_SEGS + (j + POOL_SEGS - 1) % POOL_SEGS) * 3;
      const c = (rg < POOL_RINGS - 1 ? i + POOL_SEGS : i) * 3, d = (rg > 0 ? i - POOL_SEGS : 0) * 3;
      const ux = pa[a] - pa[b], uy = pa[a + 1] - pa[b + 1], uz = pa[a + 2] - pa[b + 2], vx = pa[c] - pa[d], vy = pa[c + 1] - pa[d + 1], vz = pa[c + 2] - pa[d + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      pn[i * 3] = nx / l; pn[i * 3 + 1] = ny / l; pn[i * 3 + 2] = nz / l;
    }
    pn[0] = pn[1] = 0; pn[2] = 1;
    pp.needsUpdate = true; pool.geometry.attributes.normal.needsUpdate = true;
    // fine fizz, thickest while it rises, a slow fizz in the epilogue
    const nb = Math.round(BUB_N * (0.25 + 0.75 * flood) * (epilogue ? 0.35 : 1));
    for (let i = 0; i < BUB_N; i++) { if (i >= nb) { bubPos[i * 3 + 1] = PARK_Y; continue; }
      const ph = (t * (0.6 + hash(i, 40)) + hash(i, 41)) % 1, a = hash(i, 42) * Math.PI * 2, rr = Math.sqrt(hash(i, 43)) * 0.94 * rimAt(a);
      bubPos[i * 3] = STO.x + Math.cos(a) * rr; bubPos[i * 3 + 1] = py + 0.01 + 0.06 * Math.sin(ph * Math.PI); bubPos[i * 3 + 2] = STO.z - Math.sin(a) * rr; }
    bubGeo.attributes.position.needsUpdate = true;
    for (const m of gutStuff.children) {                                           // the flotsam rides the surface, and is herded in as the walls close
      if (m === pool) continue; const u = m.userData; if (u.y0 === undefined) { u.y0 = m.position.y; u.x0 = m.position.x; u.z0 = m.position.z; }
      if (u.ext === undefined) { m.geometry.computeBoundingSphere(); u.ext = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z); }
      const r = Math.hypot(u.x0, u.z0) || 1e-6, lim = rimAt(Math.atan2(-u.z0, u.x0)) - 0.06 - u.ext, f = r > lim ? Math.max(0.05, lim) / r : 1;   // all of it inside the rim, not just its middle
      _bW.set(STO.x + u.x0 * f, WEAR20 ? py - 0.006 + 0.009 * Math.sin(t * 1.1 + u.x0 * 5) : u.y0 + (py - POOL_Y0) + 0.01 * Math.sin(t * 3 + u.x0 * 5), STO.z + u.z0 * f);   /* (wear20: what it has kept lies half sunk in the acid and bobs slowly; it rode on top of it, bobbing three times as fast) */ m.visible = stoHerd(_bW, u.ext, t, rimA, rimR);   // (no room on the surface anywhere: under it, unseen)
      { const c = cam.position, dl = Math.hypot(_bW.x - c.x, _bW.y - c.y, _bW.z - c.z) - u.ext; if (dl < 0.75) _bW.y -= (c.y < py ? -1 : 1) * (2 * u.ext + 0.05) * (1 - sm(0.35, 0.75, dl)); }   // (r12: a lens under the acid ("Under", 66.9): up out of it, behind the surface; sinking it brought the boot, a flat dark box, down at the lens)   // under the surface as it nears the lens (the hat brim, herded in by the closing rim, and the boot after it, rode up 0.3-0.4 m from the lens as hard grey slabs, 60.1; the herd steps them in, so they go under well before)
      m.position.set(_bW.x - STO.x, _bW.y, _bW.z - STO.z);
      if (BOLD_STO && m.visible && herdOver(_bW.x, _bW.y, _bW.z, u.ext, t) > -0.05 && flotOver(m, t) > 0) {   // (round 16 b16s, bold) herdOver's 15 points round its ball missed a clenched fold standing in between them through a ring (PS1 torus 40 mm out at 66.36): when its ball is within 10 cm of the wall, its vertices (up to 24), then in along its bearing until all are inside, or under, unseen
        const x0 = m.position.x, z0 = m.position.z; let lo = 0, hi = 1; m.position.x = 0; m.position.z = 0;
        if (flotOver(m, t) > 0) m.visible = false;
        else { for (let k = 0; k < 7; k++) { const f = (lo + hi) / 2; m.position.x = x0 * f; m.position.z = z0 * f; if (flotOver(m, t) > 0) hi = f; else lo = f; } m.position.x = x0 * lo; m.position.z = z0 * lo; }
      }
    }
    if (escapeAt === null && t >= T_EPI) {                                                           // what is left of her is herded in the same way (it lay out past the clenched walls)
      bones.updateMatrixWorld(true); const inv = _bInv.copy(bones.matrixWorld).invert();
      for (const m of bones.children) { const u = m.userData; if (u.p0 === undefined) { u.p0 = m.position.clone(); m.geometry.computeBoundingSphere(); u.ext = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z); }
        _bW.copy(u.p0).applyMatrix4(bones.matrixWorld); const dx = _bW.x - STO.x, dz = _bW.z - STO.z, r = Math.hypot(dx, dz) || 1e-6, lim = rimAt(Math.atan2(-dz, dx)) - 0.06 - u.ext;
        if (r > lim) { const f = Math.max(0.05, lim) / r; _bW.x = STO.x + dx * f; _bW.z = STO.z + dz * f; }
        m.visible = stoHerd(_bW, u.ext, t, rimA, rimR); m.position.copy(_bW.applyMatrix4(inv)); } }
  }
/* a wall's rest shape: its fine pass with the cage at rest (k = 1), nothing of her, the lens far away. The cage's clock is reset too, so
   the next simulated frame starts from a seek (reset + pre-roll), never from whatever it was doing when it was left */
function gulRest(t) {
  const W = gulWall, b = gutS.body; W.KF.fill(1); W.cage.k.fill(1); W.cage.v.fill(0); W.lastT = null;
  gutS.body = false; GUT_REST.lens = GUT_REST.far; GUL_FT.t = null; gulPass(t, true); GUT_REST.lens = null; gutS.body = b; GUT_REST.gul = true;
}
function stoRest(t, c) {
  const W = stoWall, b = gutS.body; W.KF.fill(1); W.cage.k.fill(1); W.cage.v.fill(0); W.lastT = null;
  stomach.scale.set(STO_R.x * (1 - STO_CX * c), STO_R.y * (1 - STO_CY * c), STO_R.z * (1 - STO_CX * c)); gutS.ra = 0.041 + 0.06 * c; gutS.roll = 0;
  gutS.body = false; GUT_REST.lens = GUT_REST.far; stoNeckLive(); STO_FT.t = null; stoPass(t, true); GUT_REST.lens = null; gutS.body = b; GUT_REST.sto = true; GUT_REST.stoC = c;
}
/* the gut while she is not in it (before the swallow, the escape branches, after the epilogue): at rest, breathing slowly; the second mouth
   shut; the pool lying still in the chamber (rippling only while a free lens may be looking) */
function gutRestPass(t, seen) {
  if (!GUT_REST.gul) gulRest(t);
  const c = escapeAt === null && t >= T_AFTER ? stoClenchAt(t) : 0, fresh = !GUT_REST.sto || GUT_REST.stoC !== c;   // after it has eaten, it stays clenched
  if (fresh) stoRest(t, c);
  STO_WALL.t = t;                                                           // the rest surface is this frame's (the pool's rim reads it)
  setSphincter(cardiaRing, sbSpringTo(gutS.carSpr, t, 0), 0.2);
  if (fresh || (seen && S.cam !== "cine")) poolPass(t, false, 0, 0, c > 0);
}
/* how far each sphincter is told to open (its spring's target): pure functions of t (12b's strands simulate the springs from them) */
/* round 7: the first slide is grip-and-slip (10_pose slipIn): the lobes part ahead of her as she slips and clamp hard as she is caught (slipCatch) */
const thrOpenAt = (t, thrB = throatChew(t)) => clamp(sm(T_GULP - 0.15, T_GULP + 0.15, t) * lerp(1, 0.1 - 0.07 * thrB + 0.05 * (1 - thrB) * chewEnv("thr", t), sm(T_GULP + 0.08, T_GULP + 0.32, gulpW(t)))
  + 0.45 * slipSpeed(THR_SLIP, T_GULP + 0.02, gulpW(t)) * gulpWd(t) - 0.6 * slipCatch(THR_SLIP, T_GULP + 0.02, gulpW(t)), 0, 1) * (1 - sm(T_THROAT + THROAT_X + 1.2, T_THROAT + THROAT_X + 1.8, t));
const carOpenAt = (t, carB = sphChew(t)) => sm(T_SPHINCTER - 0.1, T_SPHINCTER + 0.2, t) * lerp(0.2 - 0.15 * gulBeat(t) * (1 - sm(T_SPHINCTER, T_SPHINCTER + 0.3, t)) - 0.12 * carB + 0.08 * (1 - carB) * chewEnv("car", t), 1, sm(T_FALL - 0.05, T_FALL + 0.2, t)) * (1 - sm(T_FALL + 0.3, T_FALL + 0.9, t)) + 0.3 * slipSpeed(CAR_SLIP, CHEW_MK[0], t) - 0.15 * slipCatch(CAR_SLIP, CHEW_MK[0], t);
function gutAnim(t, real) { STO_NK.t = t;
  const on = inGut(t), epilogue = on && t >= T_EPI, seen = on || gutInView();
  gullet.visible = stomach.visible = gutStuff.visible = cardiaRing.visible = seen; throatRing.visible = true; mawLid.visible = on;
  bones.visible = seen && escapeAt === null && t >= (FIX18 ? T_BONES : T_BLACK); bubbles.visible = on && t > T_CLENCH && !SPW_NODOTS;   /* (r18d batch 8, mix: the fizz was fixed dots on the pool round her, banned) */ domes.visible = on && t > T_SPLASH;   // what is left of her stays down there
  // (fix18: the bones not beside her while she is still there: from T_BONES, the cut, 01_core T_HER_END)
  gutMat.userData.flesh.uBreathe.value = on ? 0 : 0.012; stomachMat.userData.flesh.uBreathe.value = on ? 0 : 0.007;   // the idle breath (none while the walls are simulated)
  if (!on) { slvHide(); gpwShow(false); gutLight.intensity = gutLight2.intensity = 0; setSphincter(throatRing, sbSpringTo(gutS.thrSpr, t, 0), 0.19); irisAnim(t, gutS.thrSpr.x); gutRestPass(t, seen); sphUpdate(t); updateStrands(t); gutFluids(t); return; }   // the throat stays shut under the funnel the rest of the time
  const s = herS(t), inTube = t >= T_GULP && t < T_FALL;
  const sq = pulse(T_SQUEEZE, 1.0, t), fade = 1 - sm(T_STILL, T_BLACK, t);
  const clench = stoClenchAt(t), flood = sm(T_RISE, tsto(T_RISE, 1), t) * (1 - sm(tsto(T_STILL, 0.5), T_BLACK, t));
  const crush = stoPulse(t, 0.6) * stoCrushEnv(t);                          // the crushing wave as a whole (the light, the rugae, the churn)
  const gbeat = mawBeat(t, 1.4 - 0.6 * sm(T_CLENCH, T_STILL, t)) * (epilogue ? 0.3 : 1);
  fleshU.uBeat.value = Math.max(gbeat, 0.8 * crush); fleshU.uHunger.value = epilogue ? 0.2 : 0.55 + 0.45 * Math.max(sq, gulSq(t), clench);
  const body = char.visible && t < T_HER_END;   // (fix18: until she goes, 01_core T_HER_END)
  if (body && BP.t !== t) updateBodyProxy();
  gutS.body = body; gutS.s = s; gutS.clench = clench; gutS.crush = crush;
  // the gullet (nobody sees into it before the throat parts, nor once she is well into the chamber)
  if (t > T_GULP - 0.7 && t < T_FALL + 0.6) { sbAdvance(gulWall, t, gulGoals, gulPass); GUT_REST.gul = false; }
  else if (!GUT_REST.gul) gulRest(t);                                       // outside its window it lies at rest (a seek never leaves it mid-squeeze)
  if (!(t > T_GULP - 0.7 && t < T_FALL + 0.6) && SLV.where === "gul") slvHide();
  gpwFrame(t);                                                              // round 10: the GPU wall over the CPU one, when "Walls: GPU" (12e)
  if (gpwNearEnd()) gpwSync();                                              // (round 11: its rows read back before the stomach's neck reads the gullet's end; else just before the strands)
  // the stomach (shut away behind the second mouth until she nears it)
  const k0 = 1 - STO_CX * clench, sy0 = STO_R.y * (1 - STO_CY * clench), stoOn = t > T_SPHINCTER - 1.2;
  if (!stoOn) { const fr = !GUT_REST.sto || GUT_REST.stoC !== 0; if (fr) stoRest(t, 0); STO_WALL.t = t; if (fr || (seen && S.cam !== "cine")) poolPass(t, false, 0, 0, false); if (!GUT_REST.gul) stoNeckPatch(); }   // (the gullet moves: its end ring takes the neck with it)
  if (stoOn) {
    GUT_REST.sto = false;
    stomach.scale.set(STO_R.x * k0, sy0, STO_R.z * k0);
    const slow = epilogue ? 0.4 : 1;
    gutS.ra = 0.035 + 0.06 * clench + 0.012 * (0.5 + 0.5 * Math.sin((sto19T(t) - EXIT_X) * 1.15 * slow)) + 0.005 * gbeat + 0.03 * crush;   // (the heartbeat in the rugae is a murmur: it popped them) gutS.roll = 0.9 * clench * (epilogue ? 0.3 : 1);
    { const c = cam.position, q = hyp3((c.x - STO.x) / stomach.scale.x, (c.y - STO.y) / stomach.scale.y, (c.z - STO.z) / stomach.scale.z); gutS.lensIn = q < 1.15; }   // (a free lens out in the earth: the walls neither part for it nor clear its sight line, or they stood out of the chamber in fins toward it)
    if (body) stoCone(); stoEyeSet(); stoNeckLive();
    const f18t0 = stoWall.lastT; sbAdvance(stoWall, t, stoGoals, stoPass);
    if (FIX18) {   // (fix18: on a cut the cage, a spring, parted round the new lens a frame late: the first frame of "At the surface (her face)", 77.94, had a fold and the sky in it. On a cut its nodes near the new lens take their goals at once)
      const lp = gutS.f18lens || (gutS.f18lens = cam.position.clone()), cut = f18t0 !== null && f18t0 !== undefined && t > f18t0 && t - f18t0 <= 0.25 && lp.distanceToSquared(cam.position) > 0.16;
      if (cut && gutS.lensIn) { const C = stoWall.cage, nb = stoF.nb, sc = stomach.scale, cp = cam.position; let n = 0;
        for (let i = 0; i < C.n; i++) { if (C.g1[i] <= C.k[i]) continue; const x = STO.x + nb[i * 3] * C.k[i] * sc.x - cp.x, y = STO.y + nb[i * 3 + 1] * C.k[i] * sc.y - cp.y, z = STO.z + nb[i * 3 + 2] * C.k[i] * sc.z - cp.z;
          if (x * x + y * y + z * z < 0.81) { C.k[i] = C.g1[i]; C.v[i] = 0; n++; } }
        const hold = typeof STW_HD !== "undefined" && STW_HD; if (hold) { STW_HD.fill(-1); if (STW_PD) STW_PD.fill(0); }   // (r20, cam19: sto19's hold lets the wall out no faster than STO19_VO: at a cut into a lens in here the wall it had held near the old lens took 12 frames to part round the new one (a fold and the sky in "At the surface (her face)"): on a cut it starts from where it goes)
        STO_OFT.t = null; STO_FT.t = null;   // (r20: and the wrap and sight-line offset (STO_TAU) and the flesh's own spring (stoFlesh) start where they go: the flesh carried the old wall's fold across the new lens for 12 frames)
        sbInterp(stoWall); stoPass(t, true); }
      lp.copy(cam.position); }
    STO_WALL.t = t;
  }
  if (stoOn) poolPass(t, body, flood, crush, epilogue);
  // the sphincters grip her as she passes: each gapes for the gulp / the drop, but while she is in it the ring is near shut, so its lobes
  // ride on her body (lobesAvoid squeezes each one only as thin as she needs), clamping and sliding along her; the cardia beats with the last squeeze
  const thrB = throatChew(t), carB = sphChew(t);                           // the rings chewing at her (10_pose): each bite clamps the opening, it gapes a little between
  const thrO = thrOpenAt(t, thrB), carO = carOpenAt(t, carB);
  setSphincter(throatRing, sbSpringTo(gutS.thrSpr, t, thrO), 0.19);
  setSphincter(cardiaRing, sbSpringTo(gutS.carSpr, t, carO), 0.2);
  if (body) for (let k = 0; k < 2; k++) { lobesAvoid(throatRing, 0.03, cam.position); lobesAvoid(cardiaRing, 0.05, cam.position); }   // (the cardia 5 cm: its lobes are thin discs her gear reaches past her capsules into; twice: its clearance is judged in the lobe's unit-sphere frame, so a squeezed lobe can still sit in her; the second pass sees it as squeezed: her hips were 2.4 mm in one at 49.9)
  sphUpdate(t);   // the rings as drawn, and the throat's junction (07d)
  irisAnim(t, gutS.thrSpr.x);   // the lobes give way round her (11b), and round the lens
  // light: something down here glows, and it beats; each crushing wave dims it as the walls come in
  const on1 = Math.max(sm(T_IN - 0.25, T_IN + 0.5, t) * fade, 0.7 * sm(T_BONES, T_BONES + 0.9, t) * (END20 ? (t < T_AFTER ? 1 : 0) : 1 - sm(T_BONES_END - 0.5, T_BONES_END, t)));   // (end20, qa19 53: with the dim dip in place of the second black, the gut's lights going out here left the jungle's light in the stomach (a yellow pool, a teal wall) for 0.4 s. They hold to the cut; only the exposure dips)
  gutLight.intensity = (1.3 + 0.6 * gbeat - 0.3 * crush) * on1; gutLight2.intensity = (0.55 + 0.25 * gbeat) * on1 * sm(T_FALL - 0.5, T_FALL, t);
  gutLight.distance = inTube ? 2.8 : 8; if (inTube) { if (SEEKFIX && (LAMP.t === null || t < LAMP.t || t - LAMP.t > 0.25)) LAMP.k = lampKAt(t); gutLight.intensity *= 1.15 * LAMP.k; }   // in the tube it is her lamp (12d)
  if (t < T_GULP) gutLight.position.copy(PIT).setY(-2.6);
  else if (inTube) gutLamp(t, s);
  else gutLight.position.copy(STO).add(new V(0, 0.62, 0)).addScaledVector(side, 0.4);     // off-centre and high, so it grazes the folds
  gutLight2.position.copy(STO).addScaledVector(away, 0.25).setY(poolYAt(t) + 0.1);        // the acid's own sickly up-light
  if (EXIT_X > 0) { const ex = sm(T_EXIT - 0.3, T_EXIT + 0.4, t) * (1 - sm(T_FALL + 0.3, T_FALL + 1.0, t)), lip = 1 - sm(T_FALL - 0.4, T_FALL + 0.6, t);   // (sph18, slam: the cardia's exit lit from the
    if (ex > 0) { gutLight2.intensity = Math.max(gutLight2.intensity, (0.7 + 0.2 * gbeat) * on1 * ex);                                   // pool's glow under its lip, so the pleated
      _exL.copy(cardiaRing.position).addScaledVector(SPH_AX.car, -0.32).add(_exU.set(0, -0.3, 0)); gutLight2.position.lerp(_exL, lip); } }   // ring reads from the floor; it sinks back to the acid as she drops)
  gpwSync(); updateStrands(t); gutFluids(t);
}
/* the throat's iris of fangs (07c), one on each lobe: raked in and up, twisted round like an iris, while the throat is shut; they fold down the
   gullet as it opens, and stay folded while she lies on the throat and goes through it. Pure function of t and the ring's spring. */
const _ir = { m: new THREE.Matrix4(), p: new V(), d: new V(), b: new V(), r: new V(), tn: new V() };
function irisAnim(t, open) {
  const im = GROSS.iris, R0 = throatRing, Z = _ir; im.visible = R0.visible; if (!im.visible) return;
  R0.updateMatrixWorld(true);
  const herOn = escapeAt === null ? sm(T_IN - 0.4, T_IN + 0.2, t) * (1 - sm(T_THROAT + THROAT_X + 2.2, T_THROAT + THROAT_X + 2.8, t)) : 0;
  const fold = clamp(Math.max(1.6 * open, 0.6 * herOn + 0.4 * herOn * sm(T_GULP - 0.4, T_GULP - 0.1, t)), 0, 1), clack = 0.3 * Math.pow(Math.max(0, Math.sin(t * 7.3)), 4) * (1 - fold) * (0.3 + mawM.hunger);
  R0.children.forEach((m, i) => {
    const a = m.userData.a, sw = 0.7 * (1 - fold) + 0.15;
    Z.r.set(Math.cos(a), 0, Math.sin(a)); Z.tn.set(-Math.sin(a), 0, Math.cos(a));
    Z.p.copy(m.position); { const WR = R0.userData.wallR, rr = Math.hypot(Z.p.x, Z.p.z), lim = WR ? WR[i] - 0.035 : 1e9; if (rr > lim) { Z.p.x *= lim / rr; Z.p.z *= lim / rr; } }   // (a lobe slid out of her way can stand past the wall: its fang does not)
    Z.p.add(Z.d.set(0, 0.07, 0)).applyMatrix4(R0.matrixWorld);
    Z.d.copy(Z.r).multiplyScalar(lerp(-1, -0.12, fold)).addScaledVector(Z.tn, sw).add(Z.b.set(0, lerp(0.3 + clack, -1.3, fold), 0)).normalize();   // (folded, along the wall and a little in: they used to point out through it)
    Z.b.set(0, -1, 0).addScaledVector(Z.r, -fold).normalize();   // (the hook curls in off the wall, not out through it)
    const tuck = 1 - 0.97 * sm(0.45, 0.9, fold);                              // folded, a fang draws back into its lobe (folded across the open mouth they crossed it as a lattice of white bars)
    toothMatrix(Z.p, Z.d, Z.b, (0.2 + 0.05 * hash(i, 77)) * tuck, 0.75 * Math.max(0.2, tuck), Z.m); im.setMatrixAt(i, Z.m);
  });
  im.instanceMatrix.needsUpdate = true;
}
