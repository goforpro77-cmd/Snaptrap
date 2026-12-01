/* ---------- the swallow: peristalsis down the gullet, the walls closing round her, the stomach breathing, folding, crushing and
   clenching, the pool rippling where she moves and where its bubbles burst, the two sphincters, the gut light.
   All of the flesh is the soft body of 07b_softbody.js: this file states what the creature is trying to do (the goals of each
   wall's cage) and skins / sculpts / clamps the fine grids; how the walls get there (lag, overshoot, wobble, the bulge round her,
   the squeeze back) is the simulation's. ---------- */
const GUL_MG = MAW_LO ? 0.018 : 0.009, STO_MG = MAW_LO ? 0.06 : 0.05;    // how far the walls stand off her proxy: more where the mesh is coarse (chords between vertices sag in;
                                                                           // round her thin tail the chamber's ~12 cm rows sag ~4.5 cm)
const GUT_SCULPT = MAW_LO ? 0.5 : 1;                                       // (the low-poly build leaves most of the rings and folds to the paint)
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
  W.WS.set(W.base);
  const CR = W.cage.CR, cc = []; for (let r = 0; r < CR; r++) cc.push(gulletCurve.getPointAt(r / (CR - 1)));
  // the same diseased animal inside: irregular lumps in the lining (a stretch factor, eased off where the wall wraps her) and blotched colour
  const lump = new Float32Array(n), tint = new Float32Array(W.rows * W.cols * 3), o = [1, 1, 1];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const u = i / (rows - 1), a = j / (cols - 1);
    lump[i * cols + j] = 0.11 * (fbm(a, u, 3, Math.round(22 * GUL_XL), 3101, 3) - 0.5) + 0.05 * Math.pow(fbm(a, u, 8, Math.round(60 * GUL_XL), 3103, 2), 3) - 0.008; }
  for (let r = 0, q = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++, q += 3) { disease(c / (W.cols - 1), r / (W.rows - 1), 2, Math.round(14 * GUL_XL), 3105, o, 1.7); tint[q] = o[0]; tint[q + 1] = o[1]; tint[q + 2] = o[2]; }
  return { ring, fold, C, T, cc, lump, tint, pok, rib, M };
})();
const stoF = (() => {
  const W = stoWall, n = W.nF, uv = stomach.userData.uv, base = W.base, PH = new Float32Array(n), EN = new Float32Array(n), RU = new Float32Array(n), NW = new Float32Array(n), NP = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const lon = uv[i * 2], lat = uv[i * 2 + 1]; PH[i] = 2 * Math.PI * lon * 13 + 1.7 * Math.sin(lat * 7.5 + 2 * Math.PI * lon * 3); EN[i] = sm(0.04, 0.2, lat) * (1 - sm(0.82, 0.97, lat)) * (MAW_LO ? 0.7 : 1); }
  // lumps and blotches, as the gullet's (gulF): an irregular, diseased chamber
  const LU = new Float32Array(n), TI = new Float32Array(W.rows * W.cols * 3), suv = stomach.geometry.attributes.uv.array, o = [1, 1, 1];
  for (let i = 0; i < n; i++) { const lon = uv[i * 2], lat = uv[i * 2 + 1]; LU[i] = (0.1 * (fbm(lon, lat, 7, 4, 3201, 3) - 0.5) + 0.06 * Math.pow(fbm(lon, lat, 22, 12, 3203, 2), 3)) * sm(0.04, 0.15, lat) * (1 - sm(0.8, 0.9, lat)); }
  for (let q = 0; q < W.rows * W.cols; q++) { disease(suv[q * 2], suv[q * 2 + 1], 5, 3, 3205, o, 1.7); TI[q * 3] = o[0]; TI[q * 3 + 1] = o[1]; TI[q * 3 + 2] = o[2]; }
  // the cardia: the cap of the chamber above the second mouth is drawn up into a short neck that meets the gullet's open end, so
  // there is a way through (and she never has to pass through a closed dome). Each cap vertex blends toward the point of the gullet's
  // end ring (rest shape) at the same bearing round the chamber's axis; the top rows sit on the ring.
  const gb = gullet.userData.base, ring = [], GR = GUL_RADF;
  for (let j = 0; j < GR; j++) { const o = (GUL_SEGF * (GR + 1) + j) * 3; ring.push([gb[o] - STO.x, gb[o + 1] - STO.y, gb[o + 2] - STO.z]); }
  const az = ring.map((q) => Math.atan2(q[2], q[0]));
  for (let i = 0; i < n; i++) {
    const lat = uv[i * 2 + 1]; NW[i] = sm(0.86, 0.975, lat); if (!NW[i]) continue;
    const lo = 2 * Math.PI * uv[i * 2], phi = Math.atan2(Math.sin(lo) * STO_R.z, -Math.cos(lo) * STO_R.x);   // by longitude, so the pole row opens onto the ring too (not a fan across the passage)
    let best = 0, bd = 1e9; for (let j = 0; j < GR; j++) { const d = Math.abs(((phi - az[j] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d < bd) { bd = d; best = j; } }
    const j0 = best, d0 = ((phi - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI, j1 = (j0 + (d0 * (((az[(j0 + 1) % GR] - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) > 0 ? 1 : GR - 1)) % GR;
    const span = Math.abs(((az[j1] - az[j0] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) || 1, f = clamp(Math.abs(d0) / span, 0, 1);
    for (let k = 0; k < 3; k++) NP[i * 3 + k] = lerp(ring[j0][k], ring[j1][k], f);
  }
  // the cage's nodes: unit bearings, and the neck rows sewn to the gullet
  const C = W.cage, nb = new Float32Array(C.n * 3);
  for (let r = 0; r < C.CR; r++) for (let c = 0; c < C.CC; c++) { const th = Math.PI * r / (C.CR - 1), ph = 2 * Math.PI * c / C.CC, o = (r * C.CC + c) * 3; nb[o] = -Math.cos(ph) * Math.sin(th); nb[o + 1] = Math.cos(th); nb[o + 2] = Math.sin(ph) * Math.sin(th); }
  C.pin.fill(1, 0, 2 * C.CC);
  return { PH, EN, RU, NW, NP, nb, LU, TI };
})();

/* -- the gullet: goals, in metres down the tube (the coil made it 2.5x longer; every width here is the old one in metres). Waves travel
      down it; the ring behind her clamps hardest and shoves; ahead of her the tube is still tight, so she is forced into it and it bulges
      round her (her body holds the wall off, the volume pressure necks it in on either side); the big squeeze clamps the whole stretch
      she is in. The staged swallow (gulSq / gulDrive / gulBeat / gulClampOff, 10_pose.js): while a ring holds her, contraction waves run
      down the tube onto her one per beat and the stretch round her clamps on each; the clamp sits on her shoulders, then rides down onto
      her hips (the valve, the cardia); the ring behind her drives her on. The valve's collar is a standing ring of muscle; through the duct
      the walls clamp on every beat and open wide between (the ribs stand out); the choke shuts the whole stretch round her. Rings near
      the lens, and between the lens and her, stay open. -- */
const GUL_NW = Math.max(3, Math.round(GUL_LEN / 1.42));                     // travelling waves, ~1.4 m apart, ~0.85 m/s (as before)
function gulGoals(tt, g) {
  const C = gulWall.cage, CR = C.CR, CC = C.CC, L = GUL_LEN, m = herM(tt), hug = sm(T_GULP, T_GULP + 0.5, tt) * (1 - sm(T_FALL - 0.15, T_FALL, tt)), sq = pulse(T_SQUEEZE, 1.0, tt);
  const gs = gulSq(tt), drv = gulDrive(tt), gb = mawBeat(tt, 1.4), ahead = hug * (1 - sm(T_SPHINCTER - 0.5, T_SPHINCTER, tt)), cp = cam.position, cc = gulF.cc;
  const vSh = valveSh(tt), vHip = valveHip(tt), dSt = ductSt(tt), chS = chokeSt(tt), cSh = cardSh(tt), ring = Math.max(vSh, vHip, cSh), mc = m - gulClampOff(tt);
  const wvA = Math.max(sm(T_SQUEEZE - 0.4, T_SQUEEZE, tt) * (1 - sm(T_SHOVE - 0.2, T_SHOVE + 0.2, tt)), sm(T_CARDIA - 0.4, T_CARDIA, tt) * (1 - sm(T_SPHINCTER - 0.4, T_SPHINCTER, tt)),
    sm(T_VALVE - 0.4, T_VALVE, tt) * (1 - sm(T_DUCT - 0.3, T_DUCT, tt)), 0.8 * dSt, sm(T_CHOKE - 0.3, T_CHOKE, tt) * (1 - sm(T_CHOKE + 1.3, T_CHOKE + 1.6, tt)));
  let per = GUL_SEQ[0][1]; for (let i = 1; i < GUL_SEQ.length; i++) if (tt >= GUL_SEQ[i][0] - 0.1) per = GUL_SEQ[i][1];
  const wvP = gulBeatPh(tt) / per, wvU = m - 1.45 * (1 - (wvP < 0 ? wvP + 1 : wvP));   // a crest arrives at her on each beat
  // through the duct the walls round her open wide between the beats (a breath of space, the ribs standing out), and clamp on each
  const bq = wvP < 0 ? 0 : wvP, open = dSt * (1 - chS) * sm(0.3, 0.55, bq) * (1 - sm(0.8, 0.98, bq));
  let mCam = -1, dCam = 0.45; for (let r = 0; r < CR; r++) { const d = cc[r].distanceTo(cp); if (d < dCam) { dCam = d; mCam = r / (CR - 1) * L; } }
  for (let r = 0, i = 0; r < CR; r++) {
    const um = r / (CR - 1) * L;
    let k = 0.95 - 0.07 * Math.sin(um * 8.9 + tt * 1.5);
    for (let w = 0; w < GUL_NW; w++) { const ph = (tt * 0.852 + w * L / GUL_NW) % L; k -= 0.3 * Math.exp(-Math.pow((um - ph) / 0.256, 2)); }
    k -= 0.44 * hug * Math.exp(-Math.pow((um - (m - 0.43)) / 0.3, 2));
    k -= 0.14 * hug * Math.exp(-Math.pow((um - m) / 0.6, 2));
    k -= 0.17 * ahead * sm(m + 0.3, m + 0.85, um);
    const wq = lerp(0.68, 0.34, ring);                                        // the valve's / the cardia's ring is a ring: narrower and harder than the squeeze
    k -= (0.36 + 0.14 * ring) * Math.max(sq, gs) * Math.exp(-Math.pow((um - mc) / wq, 2));
    k -= 0.24 * drv * hug * Math.exp(-Math.pow((um - (m - 0.51)) / 0.3, 2));                          // the ring behind her drives her on
    if (wvA > 0) k -= 0.3 * wvA * Math.exp(-Math.pow((um - wvU) / 0.21, 2));                            // a contraction wave running down onto her
    k -= 0.035 * gb * Math.exp(-Math.pow((um - m) / 1.28, 2));
    k -= (0.38 + 0.06 * gb) * Math.exp(-Math.pow((um - VALVE_M) / VALVE_W, 2));                          // the valve's collar: a standing ring of muscle
    k -= 0.42 * chS * Math.exp(-Math.pow((um - m) / 0.9, 2)) + 0.12 * Math.exp(-Math.pow((um - CHOKE_M) / 0.35, 2));   // the choke: it shuts on all of her
    k += 0.16 * open * Math.exp(-Math.pow((um - m) / 1.1, 2));
    if (k < 0.32) k = 0.32;
    const dc = cc[r].distanceTo(cp); if (dc < 0.5) k = Math.max(k, Math.min(1, (dc + 0.18) / GUL_R));   // never close over the lens
    if (mCam >= 0 && (um - mCam) * (um - m) < 0) k = Math.max(k, 0.8);                                   // nor between it and her
    for (let c = 0; c < CC; c++, i++) g[i] = k + 0.02 * Math.sin(c * 2.4 + um * 2.1 + tt * 2.7);
  }
}
/* the gullet's fine grid: skin, sculpt (rings bunch and folds deepen where it contracts), clamp out past her */
const GUL_MR = new Float32Array(gulWall.nF), GUL_RHO = new Float32Array(gulWall.nF);   // per fine vertex: how far out it must stay (where its spoke leaves her), its radius (the smoothing pass)
const GUL_EX = new Float32Array(GUL_RADF + 1), GUL_EY = new Float32Array(GUL_RADF + 1), GUL_DROP = MAW_LO ? 0.022 : 0.016;   // per spoke: her exit, and that dilated round the ring
/* how hard the gullet wraps onto her (0..1 of the way from its own goal in to her surface + GUL_MG): a snug grip all the way down, slammed
   fully home on each beat of the ring (gulBeat's fast attack), at the squeeze and when the ring behind her drives her on */
const gulWrap = (t) => sm(T_GULP + 0.02, T_GULP + 0.4, t) * (1 - sm(T_FALL - 0.2, T_FALL, t)) * ((MAW_LO ? 0.97 : 0.92) + (MAW_LO ? 0.03 : 0.08) * Math.max(gulBeat(t) * sm(0.05, 0.3, gulSq(t)), pulse(T_SQUEEZE, 1.0, t), Math.min(1, gulDrive(t)), valveSh(t), valveHip(t), chokeSt(t), cardSh(t)));
function gulPass(t, write) {
  const W = gulWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, rows = W.rowsF, cols = W.colsF, CC = W.cage.CC, RG = gulF.ring, FD = gulF.fold, GC = gulF.C, GT = gulF.T, LU = gulF.lump, PK = gulF.pok;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, near = gutS.body && t >= T_IN - 0.3, cp = GUT_REST.lens || cam.position, iR = 1 / GUL_R, kq0 = 1 / (GUL_R * 0.93), EX = GUL_EX, EY = GUL_EY, wrap0 = near ? gulWrap(t) : 0;
  let r0 = 1e9, r1 = -1, w0 = 1e9, w1 = -1;
  for (let i = 0; i < rows; i++) {
    const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2], dc = hyp3(cx - cp.x, cy - cp.y, cz - cp.z), kLens = dc < 0.45 ? Math.min(1, (dc + 0.16) * iR) : 0, nr = W.nodeRow[i] * CC;
    const nL = near && bodyNear(cx, cy, cz, GUL_MG) < GUL_R + 0.2 ? capsAcrossPlane(cx, cy, cz, GT[i * 3], GT[i * 3 + 1], GT[i * 3 + 2], GUL_MG + 0.05) : 0;   // the capsules that cross this ring's plane
    // the contact surface: where each spoke leaves her (+ GUL_MG), dilated round the ring (a spoke that misses her, between her legs or past
    // her side, falls away from its neighbours' at GUL_DROP a column), so the wall lies on her silhouette without its chords cutting into her.
    // Not where the lens is (that ring stays open round it), and faded off at the tube's two open ends
    const wr = nL && kLens === 0 ? wrap0 * sm(0, 4, i) * sm(0, 6, rows - 1 - i) : 0;
    if (nL) {
      for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3; EX[j] = bodyRayExitList(nL, cx, cy, cz, (base[o] - cx) * iR, (base[o + 1] - cy) * iR, (base[o + 2] - cz) * iR, GUL_MG, GUL_R + WALL_SLACK, 0); }
      EX[cols - 1] = EX[0];
      if (wr > 0) { const per = cols - 1; for (let j = 0; j < per; j++) { let m = EX[j]; for (let d = 1; d <= 5; d++) { const q = Math.max(EX[(j + d) % per], EX[(j - d + per) % per]) - GUL_DROP * d; if (q > m) m = q; } EY[j] = m; }
        // round off the creases where the dilation meets: two passes of a [1 2 1] blur round the ring, never in past where a spoke leaves her
        for (let it = 0; it < 2; it++) { let prev = EY[per - 1]; const first = EY[0]; for (let j = 0; j < per; j++) { const nx = j + 1 < per ? EY[j + 1] : first, b = 0.25 * prev + 0.5 * EY[j] + 0.25 * nx; prev = EY[j]; EY[j] = Math.max(b, EX[j]); } }
        EY[per] = EY[0]; }
    }
    for (let j = 0; j < cols; j++) {
      const vi = i * cols + j, o = vi * 3; let k = KF[vi]; if (k < kLens) k = kLens;
      const contr = k < 1.15 ? 1 - k : -0.15, bx = base[o] - cx, by = base[o + 1] - cy, bz = base[o + 2] - cz;
      const pk = PK[vi];                                                     // a side chamber's sac: out past the tube, never wrapped onto her
      let kk = k * (1 - 0.075 * RG[vi] - (0.03 + 0.11 * contr) * FD[vi]) * (nL ? 1 : 1 + LU[vi]) * (1 + pk * (0.75 + 0.25 * k)), push = 0;   // (no lumps on the rings round her: contact as before)
      if (nL) {                                                              // the wall goes out past every part of her on its spoke from the centre line
        const e = EX[j];
        if (wr > 0 && EY[j] > 0 && EY[j] < GUL_R * kk) kk -= wr * (1 - Math.min(1, 2.5 * pk)) * (kk - EY[j] * iR);   // and in onto her: it wraps her
        if (e > 0) { const kq = e * kq0, nd = nr + W.nodeCol[j]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; if (e > GUL_R * kk) { push = e - GUL_R * kk; if (i < r0) r0 = i; r1 = i; } }
      }
      GUL_MR[vi] = nL && EX[j] > 0 ? EX[j] : 0; if (nL) { if (i < w0) w0 = i; w1 = i; }
      PM[vi] = push; WS[o] = cx + bx * kk; WS[o + 1] = cy + by * kk; WS[o + 2] = cz + bz * kk;
    }
  }
  sbNeedEnd(W, 0.6);
  if (r1 >= 0) {                                                             // the clamp spreads into the flesh round it: a bulge, not a tent
    sbSpread(W, r0, r1);
    for (let i = W.sr0; i <= W.sr1; i++) { const cx = GC[i * 3], cy = GC[i * 3 + 1], cz = GC[i * 3 + 2];
      for (let j = 0; j < cols; j++) { const vi = i * cols + j, m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3;
        const dx = WS[o] - cx, dy = WS[o + 1] - cy, dz = WS[o + 2] - cz, f = m / (hyp3(dx, dy, dz) || 1);
        _cl.set(WS[o] + dx * f, WS[o + 1] + dy * f, WS[o + 2] + dz * f); bodyPushOut(_cl, GUL_MG); WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; } }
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
  if (!write) return;
  sbShow(W, 0, 0, 0, 1, 1, 1);
  const ca = gullet.geometry.attributes.color.array, sub = W.sub;          // crests lit, creases dark, deeper as it squeezes
  for (let r = 0, q = 0; r < W.rows; r++) for (let c = 0; c < W.cols; c++, q += 3) {
    const vi = r * sub * cols + c * sub, k = KF[vi], contr = k < 1.15 ? 1 - k : -0.15, fd = FD[vi];
    const sh = Math.min(1.08, 0.38 + 0.3 * RG[vi] + (0.22 + 0.55 * contr) * fd) * (1 - 0.35 * contr * (1 - fd)) * (1 - 0.55 * Math.min(1, PK[vi] * 1.3));
    const tn = gulF.tint; ca[q] = sh * tn[q]; ca[q + 1] = sh * (0.92 + 0.08 * fd) * tn[q + 1]; ca[q + 2] = sh * tn[q + 2];
  }
  gullet.geometry.attributes.color.needsUpdate = true;
}

/* -- the stomach: goals. It breathes, flinches where she pounds it, recoils and convulses when the blade goes in, then clenches:
      contraction bands roll down it and, on top of them, rhythmic crushing waves (a sharp squeeze from the top down every 1.15 s,
      a slow let-go) that land on her and wrap her, since her body is all that holds the wall off. -- */
const stoCrush = (ph) => (ph < 0.14 ? sm(0, 0.14, ph) : Math.exp(-(ph - 0.14) * 2.6));
function stoGoals(tt, g) {
  const C = stoWall.cage, CR = C.CR, CC = C.CC, nb = stoF.nb, epi = tt >= T_BLACK, slow = epi ? 0.4 : 1, clench = stoClenchAt(tt), breath = Math.sin(tt * 1.15 * slow);
  const hit = (T_POUND + 0.1 <= tt && tt < T_STAB - 0.5) ? Math.pow(Math.max(0, Math.sin(tt * 13 - 1.2)), 6) : 0, stabW = pulse(T_STAB, 1.6, tt), stabK = pulse(T_STAB, 0.2, tt);
  const cEnv = clench * (1 - sm(T_STILL - 0.3, T_STILL + 0.6, tt)), tight = 0.15 * sm(T_CLENCH + 0.5, T_FLOOD + 0.8, tt) * (1 - 0.5 * sm(T_STILL, T_BLACK, tt)), land = pulse(T_SPLASH, 0.5, tt), wx = -away.x, wz = -away.z, sc = stomach.scale, cp = cam.position;
  for (let r = 0, i = 0; r < CR; r++) {
    const lat = 1 - r / (CR - 1), tau = tt - (T_CLENCH + 0.35) - 0.25 * (1 - lat), nC = Math.floor(tau / 1.15), crush = tau > 0 ? stoCrush(tau - nC * 1.15) * cEnv : 0;
    const band = 0.09 * clench * Math.pow(Math.max(0, Math.sin(lat * Math.PI * 3 + tt * 2.4)), 3);
    for (let c = 0; c < CC; c++, i++) {
      if (r < 2) { g[i] = 1; continue; }
      const bx = nb[i * 3], by = nb[i * 3 + 1], bz = nb[i * 3 + 2], facing = Math.max(0, bx * wx + bz * wz), f3 = facing * facing * facing;
      let k = 1 + 0.025 * Math.sin(by * 7 + tt * 2.1 * slow) + 0.02 * Math.sin(bx * 9 - tt * 3.3 * slow) + 0.022 * breath * Math.sin(lat * 3.1 - tt * 0.6);
      k -= 0.11 * hit * f3 * f3;                                                                         // it flinches where she hits it
      k += 0.1 * stabK * f3 - 0.14 * stabW * f3 * (0.5 + 0.5 * Math.sin(tt * 28 + by * 5)) - 0.07 * stabW * Math.abs(Math.sin(tt * 9 + bz * 4));   // the blade: it recoils, then convulses
      k -= 0.05 * clench * Math.abs(Math.sin(by * 6 + bx * 4 + tt * 1.3)) + band + tight * sm(0.92, 0.6, lat);   // and it goes on tightening: the chamber shrinks onto her
      k -= 0.15 * crush * (1 + 0.35 * Math.cos(2 * Math.PI * c / CC - nC * 2.1));                         // each crushing wave leans in from a different side
      k += 0.05 * land * sm(0.35, 0.1, lat);                                                             // she lands: the floor gives
      const px = STO.x + bx * k * sc.x - cp.x, py = STO.y + by * k * sc.y - cp.y, pz = STO.z + bz * k * sc.z - cp.z, d = Math.sqrt(px * px + py * py + pz * pz);
      if (d < 0.62) k += (0.62 - d) * 0.9 / hyp3(bx * sc.x, by * sc.y, bz * sc.z);                       // and it never closes over the lens
      g[i] = k < 0.5 ? 0.5 : k > 1.3 ? 1.3 : k;
    }
  }
}
const STO_GUL = [Math.round(GUL_SEGF * (1 - 2.34 / GUL_LEN)), Math.round(GUL_SEGF * (1 - 0.3 / GUL_LEN))];   // the gullet's fine rows that run over the stomach's dome (the last few join its neck)
const STO_GUL_UP = (() => { const a = new Float32Array((GUL_SEGF - STO_GUL[0] + 1) * 9); for (let q = STO_GUL[0]; q <= GUL_SEGF; q++) {   // per row: tangent, up, across
  const u = q / GUL_SEGF, tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize(); a.set([tn.x, tn.y, tn.z, gu.x, gu.y, gu.z, bn.x, bn.y, bn.z], (q - STO_GUL[0]) * 9); } return a; })();
/* the stomach's fine grid: skin, sculpt (the rugae roll and buckle deeper where the wall is squeezed), the neck, the lens, clamp out past her */
function stoPass(t, write) {
  const W = stoWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, rows = W.rowsF, cols = W.colsF, CC = W.cage.CC, PH = stoF.PH, EN = stoF.EN, RU = stoF.RU, NW = stoF.NW, NP = stoF.NP;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, sc = stomach.scale, cp = GUT_REST.lens || cam.position, ra = gutS.ra, near = gutS.body && t > T_SPHINCTER - 0.3, box = BP.box;
  const ax = gutS.coneX, ay = gutS.coneY, az = gutS.coneZ, cc = gutS.coneC, sX = STO.x, sY = STO.y, sZ = STO.z;
  // the neck goes round the parts of her that have reached it, not those still lying in the gullet's lower run: on its level spokes
  // from the chamber's axis those would drag it out along her body, a sheet across the tube
  let nN = 0; if (near) { const GC = gulF.C, a0 = STO_GUL[0], a1 = STO_GUL[1], inTube = (x, y, z) => { let bd = 1e9, bi = 0; for (let q = a0; q <= GUL_SEGF; q++) { const d = (GC[q * 3] - x) ** 2 + (GC[q * 3 + 1] - y) ** 2 + (GC[q * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = q; } } return bi < a1 && bd < GUL_R * GUL_R; };
    for (let q = 0, o = 0; q < BP.n; q++, o += 3) if (!(inTube(BP.a[o], BP.a[o + 1], BP.a[o + 2]) && inTube(BP.b[o], BP.b[o + 1], BP.b[o + 2]))) BP_LIST[nN++] = q; }
  let r0 = 1e9, r1 = -1;
  for (let i = 0; i < rows; i++) {
    const lat = 1 - i / (rows - 1), roll = gutS.roll * Math.sin(t * 1.1 - lat * 5) + gutS.roll * 0.5 * Math.sin(t * 0.37), nr = W.nodeRow[i] * CC;
    for (let j = 0; j < cols; j++) {
      const vi = i * cols + j, o = vi * 3, x = base[o], y = base[o + 1], z = base[o + 2], kf = KF[vi], c = 0.5 + 0.5 * Math.cos(PH[vi] + roll), ru = c * c * Math.sqrt(c) * EN[vi];
      RU[vi] = ru;
      const k = (kf - (ra + (kf < 1 ? 0.22 * (1 - kf) : 0)) * ru) * (1 + stoF.LU[vi]);
      let wx = sX + x * k * sc.x, wy = sY + y * k * sc.y, wz = sZ + z * k * sc.z;
      const nw = NW[vi]; if (nw > 0) { wx += (sX + NP[o] - wx) * nw; wy += (sY + NP[o + 1] - wy) * nw; wz += (sZ + NP[o + 2] - wz) * nw; }
      const ex = wx - cp.x, ey = wy - cp.y, ez = wz - cp.z, dc2 = ex * ex + ey * ey + ez * ez; if (dc2 < 0.0784) { const f = 0.28 / (Math.sqrt(dc2) || 1e-3); wx = cp.x + ex * f; wy = cp.y + ey * f; wz = cp.z + ez * f; }
      let push = 0;
      if (near) {                                                            // out past every part of her on its spoke from the centre (level, up the neck)
        const oy = sY + nw * (wy - sY), dx = wx - sX, dy = wy - oy, dz = wz - sZ, rho = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (rho > 1e-4 && (nw > 0 ? Math.max(oy, wy) > box[1] - 0.1 && Math.min(oy, wy) < box[4] + 0.1 : dx * ax + dy * ay + dz * az >= cc * rho)) {
          const rest = hyp3(x * sc.x, y * sc.y, z * sc.z), e = nw > 0 ? bodyRayExitList(nN, sX, oy, sZ, dx / rho, dy / rho, dz / rho, STO_MG + 0.03 * nw, Math.max(rho, rest) + WALL_SLACK, 0) : bodyRayExit(sX, oy, sZ, dx / rho, dy / rho, dz / rho, STO_MG, rest + WALL_SLACK, 0);
          if (e > 0) { if (nw < 0.5) { const kq = e / rest, nd = nr + W.nodeCol[j]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; } if (e > rho) { push = e - rho; if (i < r0) r0 = i; r1 = i; } }
        }
      }
      PM[vi] = push; WS[o] = wx; WS[o + 1] = wy; WS[o + 2] = wz;
    }
  }
  sbNeedEnd(W, 0.45);
  if (r1 >= 0) {                                                             // spread the clamp into a bulge round her; then anything still inside her leaves along her own normal
    sbSpread(W, r0, r1);
    for (let vi = W.sr0 * cols, e = (W.sr1 + 1) * cols; vi < e; vi++) { const m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3, nw = NW[vi];
      const dx = WS[o] - sX, dy = (WS[o + 1] - sY) * (1 - nw), dz = WS[o + 2] - sZ, f = m / (hyp3(dx, dy, dz) || 1);
      _cl.set(WS[o] + dx * f, WS[o + 1] + dy * f, WS[o + 2] + dz * f); bodyPushOut(_cl, STO_MG + 0.03 * nw); WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; }
  }
  if (near && box[4] > STO_TOP.y - 0.35) for (let vi = 0; vi < W.nF; vi++) {   // the neck's sparse rows: whatever of them is in her box
    const nw = NW[vi]; if (!(nw > 0)) break; const o = vi * 3;
    if (!(WS[o] > box[0] - 0.1 && WS[o + 1] > box[1] - 0.1 && WS[o + 2] > box[2] - 0.1 && WS[o] < box[3] + 0.1 && WS[o + 1] < box[4] + 0.1 && WS[o + 2] < box[5] + 0.1)) continue;
    _cl.set(WS[o], WS[o + 1], WS[o + 2]); if (bodyPushOut(_cl, STO_MG + 0.03 * nw) > 0) { WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; }
  }
  // the dome and its neck stay out of the gullet's lower run, which comes in over the dome: what of them is inside the tube there (the neck
  // drawn up to the ring, shoved out past her) goes down onto the tube's underside, behind its wall, keeping its place along and across it;
  // it used to hang a sheet across the tube that hid her from any lens up it as she reached the cardia
  { const GC = gulF.C, GU = STO_GUL_UP, a0 = STO_GUL[0], a1 = STO_GUL[1], R0 = GUL_R * 1.02, y0 = sY + 0.35;
    for (let vi = 0; vi < W.nF; vi++) { const o = vi * 3, wx = WS[o], wy = WS[o + 1], wz = WS[o + 2]; if (wy < y0) continue;
      let bi = -1, bd = 1e9;
      for (let q = a0; q <= GUL_SEGF; q += 3) { const d = (GC[q * 3] - wx) ** 2 + (GC[q * 3 + 1] - wy) ** 2 + (GC[q * 3 + 2] - wz) ** 2; if (d < bd) { bd = d; bi = q; } }
      if (bd > 0.36) continue;
      for (let q = Math.max(a0, bi - 2); q <= Math.min(GUL_SEGF, bi + 2); q++) { const d = (GC[q * 3] - wx) ** 2 + (GC[q * 3 + 1] - wy) ** 2 + (GC[q * 3 + 2] - wz) ** 2; if (d < bd) { bd = d; bi = q; } }
      if (bd >= R0 * R0 || bi >= a1) continue;
      const g = (bi - a0) * 9, cx = GC[bi * 3], cy = GC[bi * 3 + 1], cz = GC[bi * 3 + 2], dx = wx - cx, dy = wy - cy, dz = wz - cz;
      const al = dx * GU[g] + dy * GU[g + 1] + dz * GU[g + 2], lat = clamp(dx * GU[g + 6] + dy * GU[g + 7] + dz * GU[g + 8], -0.97 * R0, 0.97 * R0), dn = Math.sqrt(R0 * R0 - lat * lat);
      WS[o] = cx + GU[g] * al + GU[g + 6] * lat - GU[g + 3] * dn; WS[o + 1] = cy + GU[g + 1] * al + GU[g + 7] * lat - GU[g + 4] * dn; WS[o + 2] = cz + GU[g + 2] * al + GU[g + 8] * lat - GU[g + 5] * dn; } }
  if (!write) return;
  sbShow(W, sX, sY, sZ, sc.x, sc.y, sc.z);
  const ca = stomach.geometry.attributes.color.array, sub = W.sub, cl = gutS.clench, c0 = 0.3 + 0.06 * cl, c1 = 0.95 + 0.25 * cl;   // crests of the rugae light, the creases dark; where the wall is squeezed in, it flushes
  for (let r = 0, q = 0; r < W.rows; r++) { const lat = 1 - r / (W.rows - 1), lf = 0.75 + 0.25 * sm(0.05, 0.3, lat);
    for (let c = 0; c < W.cols; c++, q += 3) { const vi = r * sub * cols + c * sub, crest = Math.sqrt(RU[vi]); let sh = c0 + c1 * crest + 1.6 * (1 - KF[vi]); sh = (sh < 0.18 ? 0.18 : sh > 1.4 ? 1.4 : sh) * lf;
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
const POOL_IN = MAW_LO ? 0.04 : 0.02, _pr = new V(), _pw = new V(), _bW = new V(), _bInv = new THREE.Matrix4();
/* bring a world point (the middle of something of radius ext lying in the chamber) in, level, until all of it is inside the wall on its own
   bearing from the chamber's centre (the wall below the waterline leans in, and the rugae and the crushing waves stand in past the rim) */
const HERD_S = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const a of [-0.58, 0.58]) for (const b of [-0.58, 0.58]) for (const c of [-0.58, 0.58]) HERD_S.push([a, b, c]);   // the middle and round it
function stoHerd(p, ext, t) {
  for (let it = 0; it < 4; it++) {
    const hx = p.x - STO.x, hz = p.z - STO.z, h = Math.hypot(hx, hz); if (h < 1e-4) return; const ux = hx / h, uz = hz / h; let need = 0;   // (radial, up, across)
    for (const [a, b, c] of HERD_S) { const x = p.x + (ux * a - uz * c) * ext, y = p.y + b * ext, z = p.z + (uz * a + ux * c) * ext;
      _pr.set(x - STO.x, y - STO.y, z - STO.z); const l = _pr.length(); if (l < 1e-4) continue; stoWallAt(_pr.divideScalar(l), t, _pw);
      const over = l - (_pw.distanceTo(STO) - 0.035); if (over > need) need = over; }
    if (need <= 0) break; const f = Math.max(0.05, 1 - need * 1.15 / h); p.x = STO.x + hx * f; p.z = STO.z + hz * f; }   // (then the check below, on world axes too)
  for (let it = 0; it < 8; it++) {                                           // still not in (high in the narrowing dome as the acid rises): in toward the middle, and under
    let need = 0; for (const [a, b, c] of HERD_S) { _pr.set(p.x + a * ext - STO.x, p.y + b * ext - STO.y, p.z + c * ext - STO.z); const l = _pr.length(); if (l < 1e-4) continue; stoWallAt(_pr.divideScalar(l), t, _pw); need = Math.max(need, l - (_pw.distanceTo(STO) - 0.035)); }
    if (need <= 0) return; _pr.set(p.x - STO.x, p.y - STO.y + 0.25, p.z - STO.z); const l = _pr.length(); if (l < 1e-3) return; p.addScaledVector(_pr, -Math.min(0.9, need * 1.2 / l)); }   // (toward a point a little under the middle: it goes under)
}
function poolPass(t, body, flood, crush, epilogue) {
    const py = poolYAt(t), rim = poolS.rim;
    for (let j = 0; j < POOL_SEGS; j++) { const a = (j / POOL_SEGS) * Math.PI * 2; rim[j] = stoWallRadiusAtY(Math.cos(a), -Math.sin(a), py, t) - POOL_IN; }   // its rim just inside the wall (it used to stand 3 cm out through it)
    for (let j = 0; j < POOL_SEGS; j++) { const a = (j / POOL_SEGS) * Math.PI * 2, ca = Math.cos(a), sa = -Math.sin(a);   // and checked on its own bearing from the chamber's centre (the
      const dy = py - STO.y; for (let it = 0; it < 5; it++) { _pr.set(ca * rim[j], dy, sa * rim[j]); const l = _pr.length(); stoWallAt(_pr.divideScalar(l), t, _pw); const lim = _pw.distanceTo(STO) - POOL_IN; if (l <= lim) break; rim[j] = Math.min(rim[j] * 0.995, Math.sqrt(Math.max(0.0025, lim * lim - dy * dy))); } }   // rugae can stand in past the level sample)
    rim[POOL_SEGS] = rim[0];
    const rimAt = (a) => { const x = ((a / (2 * Math.PI)) % 1 + 1) % 1 * POOL_SEGS, j = Math.floor(x); return rim[j] + (rim[j + 1] - rim[j]) * (x - j); };   // a: the pool's own angle (world bearing (cos a, -sin a))
    pool.position.y = py; pool.scale.set(1, 1, 1);
    const epi = epilogue ? 1 : 0, src = [];                                          // ripple sources: [x, z (stomach-relative world), amp, wavenumber, speed]
    if (body && t > T_FALL + 0.2) {
      const ids = poolS.bp || (poolS.bp = [["hipsL", 0], ["head", 0], ["handL", 1], ["handR", 1], ["footL", 1], ["footR", 1]].map(([nm, e]) => [BP.part.indexOf(nm), e]));
      const thr = 0.6 + 1.6 * flood + 0.8 * pulse(T_SPLASH, 1.5, t);
      for (const [bi, e] of ids) { const E = e ? BP.b : BP.a, nearP = Math.exp(-Math.abs(E[bi * 3 + 1] - py) * 7); if (nearP > 0.05) src.push([E[bi * 3] - STO.x, E[bi * 3 + 2] - STO.z, 0.008 * nearP * thr, 26, 9]); }
    }
    const rings = [];                                                               // expanding rings: [x, z, age, amp]
    const herLand = STO.clone().addScaledVector(away, 0.18), hx = body ? (BP.box[0] + BP.box[3]) / 2 - STO.x : 0, hz = body ? (BP.box[2] + BP.box[5]) / 2 - STO.z : 0;
    if (t > T_SPLASH && t < T_SPLASH + 2.5) rings.push([herLand.x - STO.x, herLand.z - STO.z, t - T_SPLASH, 0.07]);
    if (t > T_STAB - 0.4 && t < T_STAB + 1.8) rings.push([MACH_REST.x - STO.x, MACH_REST.z - STO.z, t - (T_STAB - 0.4), 0.035]);
    for (const tf of [T_FLOOD + 1.1, T_FLOOD + 1.9, T_STILL - 0.3]) if (t > tf && t < tf + 1.6 && body) rings.push([hx, hz, t - tf, 0.04]);
    // bubbles dome up and burst; each burst rings the surface
    const nDome = !domes.visible ? 0 : Math.round(DOME_N * (0.3 + 0.7 * flood) * (epilogue ? 0.4 : 1)), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sv = new V(), ss = new V();
    for (let i = 0; i < DOME_N; i++) {
      const P = 1.2 + 1.8 * hash(i, 44), tt = t + hash(i, 45) * P, cyc = Math.floor(tt / P), ph = tt / P - cyc, h = i * 131 + cyc * 7;
      const a = hash(h, 46) * Math.PI * 2, rr = Math.sqrt(hash(h, 47)) * 0.82 * rimAt(a), x = Math.cos(a) * rr, z = -Math.sin(a) * rr, r = 0.018 + 0.05 * Math.pow(hash(h, 48), 2);
      let scl = 0;
      if (i < nDome) { if (ph < 0.82) scl = r * easeOut(ph / 0.82); else rings.push([x, z, (ph - 0.82) * P, 0.25 * r]); }
      m4.compose(sv.set(STO.x + x, py - 0.004, STO.z + z), q0, ss.set(scl + 1e-4, (scl + 1e-4) * 0.75, scl + 1e-4)); domes.setMatrixAt(i, m4);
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
      _bW.set(STO.x + u.x0 * f, u.y0 + (py - POOL_Y0) + 0.01 * Math.sin(t * 3 + u.x0 * 5), STO.z + u.z0 * f); stoHerd(_bW, u.ext, t);
      m.position.set(_bW.x - STO.x, _bW.y, _bW.z - STO.z);
    }
    if (escapeAt === null && t >= T_BLACK) {                                                           // what is left of her is herded in the same way (it lay out past the clenched walls)
      bones.updateMatrixWorld(true); const inv = _bInv.copy(bones.matrixWorld).invert();
      for (const m of bones.children) { const u = m.userData; if (u.p0 === undefined) { u.p0 = m.position.clone(); m.geometry.computeBoundingSphere(); u.ext = m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z); }
        _bW.copy(u.p0).applyMatrix4(bones.matrixWorld); const dx = _bW.x - STO.x, dz = _bW.z - STO.z, r = Math.hypot(dx, dz) || 1e-6, lim = rimAt(Math.atan2(-dz, dx)) - 0.06 - u.ext;
        if (r > lim) { const f = Math.max(0.05, lim) / r; _bW.x = STO.x + dx * f; _bW.z = STO.z + dz * f; }
        stoHerd(_bW, u.ext, t); m.position.copy(_bW.applyMatrix4(inv)); } }
  }
/* a wall's rest shape: its fine pass with the cage at rest (k = 1), nothing of her, the lens far away. The cage's clock is reset too, so
   the next simulated frame starts from a seek (reset + pre-roll), never from whatever it was doing when it was left */
function gulRest(t) {
  const W = gulWall, b = gutS.body; W.KF.fill(1); W.cage.k.fill(1); W.cage.v.fill(0); W.lastT = null;
  gutS.body = false; GUT_REST.lens = GUT_REST.far; gulPass(t, true); GUT_REST.lens = null; gutS.body = b; GUT_REST.gul = true;
}
function stoRest(t, c) {
  const W = stoWall, b = gutS.body; W.KF.fill(1); W.cage.k.fill(1); W.cage.v.fill(0); W.lastT = null;
  stomach.scale.set(STO_R.x * (1 - 0.2 * c), STO_R.y * (1 - 0.12 * c), STO_R.z * (1 - 0.2 * c)); gutS.ra = 0.041 + 0.06 * c; gutS.roll = 0;
  gutS.body = false; GUT_REST.lens = GUT_REST.far; stoPass(t, true); GUT_REST.lens = null; gutS.body = b; GUT_REST.sto = true; GUT_REST.stoC = c;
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
function gutAnim(t, real) {
  const on = inGut(t), epilogue = on && t >= T_BLACK, seen = on || gutInView();
  gullet.visible = stomach.visible = gutStuff.visible = cardiaRing.visible = seen; throatRing.visible = true; mawLid.visible = on;
  bones.visible = seen && escapeAt === null && t >= T_BLACK; bubbles.visible = on && t > T_CLENCH; domes.visible = on && t > T_SPLASH;   // what is left of her stays down there
  gutMat.userData.flesh.uBreathe.value = on ? 0 : 0.012; stomachMat.userData.flesh.uBreathe.value = on ? 0 : 0.007;   // the idle breath (none while the walls are simulated)
  if (!on) { gutLight.intensity = gutLight2.intensity = 0; setSphincter(throatRing, sbSpringTo(gutS.thrSpr, t, 0), 0.19); irisAnim(t, gutS.thrSpr.x); gutRestPass(t, seen); updateStrands(t); gutFluids(t); return; }   // the throat stays shut under the funnel the rest of the time
  const s = herS(t), inTube = t >= T_GULP && t < T_FALL;
  const sq = pulse(T_SQUEEZE, 1.0, t), fade = 1 - sm(T_STILL, T_BLACK, t);
  const clench = stoClenchAt(t), flood = sm(T_FLOOD, T_FLOOD + 1, t) * (1 - sm(T_STILL + 0.5, T_BLACK, t));
  const tauC = t - (T_CLENCH + 0.35), crush = tauC > 0 ? stoCrush(tauC % 1.15) * clench * (1 - sm(T_STILL - 0.3, T_STILL + 0.6, t)) : 0;
  const gbeat = mawBeat(t, 1.4 - 0.6 * sm(T_CLENCH, T_STILL, t)) * (epilogue ? 0.3 : 1);
  fleshU.uBeat.value = Math.max(gbeat, 0.8 * crush); fleshU.uHunger.value = epilogue ? 0.2 : 0.55 + 0.45 * Math.max(sq, gulSq(t), clench);
  const body = char.visible && t < T_BLACK + 0.2;
  if (body && BP.t !== t) updateBodyProxy();
  gutS.body = body; gutS.s = s; gutS.clench = clench; gutS.crush = crush;
  // the gullet (nobody sees into it before the throat parts, nor once she is well into the chamber)
  if (t > T_GULP - 0.7 && t < T_FALL + 0.6) { sbAdvance(gulWall, t, gulGoals, gulPass); GUT_REST.gul = false; }
  else if (!GUT_REST.gul) gulRest(t);                                       // outside its window it lies at rest (a seek never leaves it mid-squeeze)
  // the stomach (shut away behind the second mouth until she nears it)
  const k0 = 1 - 0.2 * clench, sy0 = STO_R.y * (1 - 0.12 * clench), stoOn = t > T_SPHINCTER - 1.2;
  if (!stoOn) { const fr = !GUT_REST.sto || GUT_REST.stoC !== 0; if (fr) stoRest(t, 0); STO_WALL.t = t; if (fr || (seen && S.cam !== "cine")) poolPass(t, false, 0, 0, false); }
  if (stoOn) {
    GUT_REST.sto = false;
    stomach.scale.set(STO_R.x * k0, sy0, STO_R.z * k0);
    const slow = epilogue ? 0.4 : 1;
    gutS.ra = 0.035 + 0.06 * clench + 0.012 * (0.5 + 0.5 * Math.sin(t * 1.15 * slow)) + 0.015 * gbeat + 0.03 * crush; gutS.roll = 0.9 * clench * (epilogue ? 0.3 : 1);
    if (body) stoCone();
    sbAdvance(stoWall, t, stoGoals, stoPass); STO_WALL.t = t;
  }
  if (stoOn) poolPass(t, body, flood, crush, epilogue);
  // the sphincters grip her as she passes: each gapes for the gulp / the drop, but while she is in it the ring is near shut, so its lobes
  // ride on her body (lobesAvoid slides each one out only as far as she is), clamping and sliding along her; the cardia beats with the last squeeze
  const thrO = sm(T_GULP - 0.15, T_GULP + 0.3, t) * lerp(1, 0.1, sm(T_GULP + 0.25, T_GULP + 0.6, t)) * (1 - sm(T_GULP + 1.2, T_GULP + 1.8, t));
  const carO = sm(T_SPHINCTER - 0.1, T_SPHINCTER + 0.2, t) * lerp(0.2 - 0.15 * gulBeat(t) * (1 - sm(T_SPHINCTER, T_SPHINCTER + 0.3, t)), 1, sm(T_FALL - 0.05, T_FALL + 0.2, t)) * (1 - sm(T_FALL + 0.3, T_FALL + 0.9, t));
  setSphincter(throatRing, sbSpringTo(gutS.thrSpr, t, thrO), 0.19);
  setSphincter(cardiaRing, sbSpringTo(gutS.carSpr, t, carO), 0.2);
  if (body) { lobesAvoid(throatRing, 0.008, cam.position); lobesAvoid(cardiaRing, 0.008, cam.position); }
  irisAnim(t, gutS.thrSpr.x);   // the lobes give way round her (11b), and round the lens
  // light: something down here glows, and it beats; each crushing wave dims it as the walls come in
  const on1 = Math.max(sm(T_IN - 0.25, T_IN + 0.5, t) * fade, 0.7 * sm(T_BONES, T_BONES + 0.9, t) * (1 - sm(T_BONES_END - 0.5, T_BONES_END, t)));
  gutLight.intensity = (1.3 + 0.6 * gbeat - 0.3 * crush) * on1; gutLight2.intensity = (0.55 + 0.25 * gbeat) * on1 * sm(T_FALL - 0.5, T_FALL, t);
  gutLight.distance = inTube ? 2.8 : 8; if (inTube) gutLight.intensity *= 1.15 * LAMP.k;   // in the tube it is her lamp (12d)
  if (t < T_GULP) gutLight.position.copy(PIT).setY(-2.6);
  else if (inTube) gutLamp(t, s);
  else gutLight.position.copy(STO).add(new V(0, 0.62, 0)).addScaledVector(side, 0.4);     // off-centre and high, so it grazes the folds
  gutLight2.position.copy(STO).addScaledVector(away, 0.25).setY(poolYAt(t) + 0.1);        // the acid's own sickly up-light
  updateStrands(t); gutFluids(t);
}
/* the throat's iris of fangs (07c), one on each lobe: raked in and up, twisted round like an iris, while the throat is shut; they fold down the
   gullet as it opens, and stay folded while she lies on the throat and goes through it. Pure function of t and the ring's spring. */
const _ir = { m: new THREE.Matrix4(), p: new V(), d: new V(), b: new V(), r: new V(), tn: new V() };
function irisAnim(t, open) {
  const im = GROSS.iris, R0 = throatRing, Z = _ir; im.visible = R0.visible; if (!im.visible) return;
  R0.updateMatrixWorld(true);
  const herOn = escapeAt === null ? sm(T_IN - 0.4, T_IN + 0.2, t) * (1 - sm(T_GULP + 2.2, T_GULP + 2.8, t)) : 0;
  const fold = clamp(Math.max(1.6 * open, 0.6 * herOn + 0.4 * herOn * sm(T_GULP - 0.4, T_GULP - 0.1, t)), 0, 1), clack = 0.3 * Math.pow(Math.max(0, Math.sin(t * 7.3)), 4) * (1 - fold) * (0.3 + mawM.hunger);
  R0.children.forEach((m, i) => {
    const a = m.userData.a, sw = 0.7 * (1 - fold) + 0.15;
    Z.r.set(Math.cos(a), 0, Math.sin(a)); Z.tn.set(-Math.sin(a), 0, Math.cos(a));
    Z.p.copy(m.position).add(Z.d.set(0, 0.07, 0)).applyMatrix4(R0.matrixWorld);
    Z.d.copy(Z.r).multiplyScalar(lerp(-1, 0.35, fold)).addScaledVector(Z.tn, sw).add(Z.b.set(0, lerp(0.3 + clack, -1.3, fold), 0)).normalize();
    Z.b.set(0, -1, 0).lerp(Z.r, fold);
    toothMatrix(Z.p, Z.d, Z.b, 0.2 + 0.05 * hash(i, 77), 0.75, Z.m); im.setMatrixAt(i, Z.m);
  });
  im.instanceMatrix.needsUpdate = true;
}
