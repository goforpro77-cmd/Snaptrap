/* ---------- the creature's soft body: mass-spring flesh on low-res control cages, skinned onto the visible walls ----------
   FOR OTHER CHUNKS (the stomach tentacles anchor their roots with these):

     stoWallAt(dir, t, out) -> out      dir: unit V pointing out from STO (world axes); t: scene time; out: V (world).
                                        The point of the stomach's inner wall whose rest bearing from STO is dir, where the simulated
                                        surface has it this frame (breathing, crushing waves, the clench, the bulge round her, the
                                        jiggle). It is the same material point from frame to frame, so a root planted there rides the
                                        flesh; it lies within a few cm of where the ray STO + s*dir meets the wall.
     stoWallNormal(dir, t, out) -> out  the unit normal of the wall there, pointing INTO the chamber.

   Both read the surface gutAnim(t) left behind, so call them after gutAnim in the frame (17_game runs pitAnim, gutAnim, then the
   rest). Before the stomach has been simulated for a time near t (page load, a seek not yet stepped, outside inGut) they fall back
   to the analytic wall (the ellipsoid at its clench for t), so they are always safe to call. Cost: ~0.2 µs a call. dir need not
   be exactly unit. Avoid the top cap (dir.y > 0.85: the cardia neck) and expect the pool below poolYAt(t).
   STO_WALL.t is the scene time the surface was last simulated for (null: never).

   HOW IT WORKS. Each wall (funnel, gullet, stomach) is a grid of spokes out from its axis / centre. A coarse cage of nodes
   (sbCage, ~200 per wall) carries one degree of freedom each, the radial stretch k of its spoke (1 = rest), and is a mass-spring
   lattice: every node is sprung to its story goal (peristaltic waves, the gulp, the squeeze, the crushing waves of the clench,
   breathing, flinches: all of them goals / pressures, never positions), coupled to its four neighbours (so a shove travels through
   the flesh as a wave and rings down), under a volume pressure (flesh pushed out here pulls it in around: it squeezes back), damped,
   and unilaterally constrained by her body: a node cannot be nearer the axis than the capsules of her proxy (11b) reach in its
   patch. Semi-implicit Euler at a fixed ~1/60 s from the scene-time delta; on a seek (|dt| > 0.25 s or time going backwards)
   the cage is reset to its goal half a second earlier and pre-rolled to t against her current pose (sbAdvance), so scrubbing lands
   in the same jiggle as playing through. The fine wall grid is then skinned from the cage (separable cubic B-spline of k, two
   passes), sculpted with the folds (which buckle deeper where the cage is compressed), and last, per fine vertex, clamped out
   past every part of her on its own spoke (the hard no-clip guarantee the clip check measures), the clamp spread into a bulge.
   The petals are chains of torsional springs with inertial coupling (sbPetals): the hinge is servoed to the story angle against
   a hard stop, each bone further out is thrown by the acceleration of the ones before it: lag, whip, ring-out. ---------- */
const SB_H = 1 / 60, SB_MAXSTEPS = 12;
const _sbck = { seek: false, steps: 0, h: 0 };
function sbClock(o, t) {
  const seek = o.lastT === null || o.lastT === undefined || t < o.lastT - 1e-6 || t - o.lastT > 0.25, dT = seek ? 0 : t - o.lastT; o.lastT = t;
  const steps = seek || dT < 1e-5 ? 0 : Math.min(SB_MAXSTEPS, Math.max(1, Math.round(dT / SB_H)));
  _sbck.seek = seek; _sbck.steps = steps; _sbck.h = steps ? dT / steps : 0; return _sbck;
}
/* a scalar on a spring (lip, sphincters): follows its target with weight, overshoots, settles. Seek: snaps to the target. */
function sbSpring(w, zeta) { return { x: 0, v: 0, tg: 0, lastT: null, w, zeta }; }
function sbSpringTo(s, t, target) {
  const ck = sbClock(s, t);
  if (ck.seek) { s.x = s.tg = target; s.v = 0; return s.x; }
  const t0 = s.tg, damp = Math.exp(-2 * s.zeta * s.w * ck.h);
  for (let i = 1; i <= ck.steps; i++) { const g = t0 + (target - t0) * (i / ck.steps); s.v = (s.v + s.w * s.w * (g - s.x) * ck.h) * damp; s.x += s.v * ck.h; }
  if (ck.steps) s.tg = target;
  return s.x;
}

/* -- the cage: CR rows x CC columns of nodes (columns wrap), state k (radial stretch) and its rate v -- */
function sbCage(CR, CC, o) {
  const n = CR * CC, f1 = () => new Float32Array(n).fill(1);
  return Object.assign({ CR, CC, n, k: f1(), v: new Float32Array(n), g0: f1(), g1: f1(), u: new Float32Array(n), need: new Float32Array(n), pin: new Float32Array(n),
    rm: new Float32Array(CR), pr: new Float32Array(CR), w2: 256, zeta: 0.2, c2: 400, kv: 150, win: 3, kmin: 0.25, kmax: 1.5 }, o);
}
/* steps of h: goals blend from g0 (last frame's) to g1 (this frame's) across them */
function sbStep(C, steps, h) {
  const CR = C.CR, CC = C.CC, n = C.n, k = C.k, v = C.v, g0 = C.g0, g1 = C.g1, u = C.u, need = C.need, pin = C.pin, rm = C.rm, pr = C.pr, w2 = C.w2, c2 = C.c2, win = C.win;
  const damp = Math.exp(-2 * C.zeta * Math.sqrt(w2) * h);
  for (let s = 1; s <= steps; s++) {
    const a = s / steps;
    for (let r = 0, i = 0; r < CR; r++) { let m = 0; for (let c = 0; c < CC; c++, i++) { const uu = k[i] - (g0[i] + (g1[i] - g0[i]) * a); u[i] = uu; m += uu; } rm[r] = m / CC; }
    if (win >= CR) { let m = 0; for (let r = 0; r < CR; r++) m += rm[r]; pr.fill(m / CR); }             // volume: the mean stretch over a window of rows
    else for (let r = 0; r < CR; r++) { let m = 0, q = 0; for (let j = Math.max(0, r - win); j <= Math.min(CR - 1, r + win); j++) { m += rm[j]; q++; } pr[r] = m / q; }
    for (let r = 0, i = 0; r < CR; r++) {
      const up = r > 0 ? -CC : 0, dn = r < CR - 1 ? CC : 0, P = C.kv * pr[r];
      for (let c = 0; c < CC; c++, i++) {
        const l = c === 0 ? i + CC - 1 : i - 1, rr = c === CC - 1 ? i - CC + 1 : i + 1, uu = u[i];
        v[i] = (v[i] + (-w2 * uu + c2 * (0.25 * (u[l] + u[rr] + u[i + up] + u[i + dn]) - uu) - P) * h) * damp;
      }
    }
    for (let i = 0; i < n; i++) {
      let x = k[i] + v[i] * h; const nd = need[i];
      if (x < nd) { x = nd; if (v[i] < 0) v[i] = 0; }                                                    // her body: the flesh rests on it, inelastic
      if (x < C.kmin) { x = C.kmin; if (v[i] < 0) v[i] = 0; } else if (x > C.kmax) { x = C.kmax; if (v[i] > 0) v[i] = 0; }
      const p = pin[i]; if (p > 0) { x += (g0[i] + (g1[i] - g0[i]) * a - x) * p; v[i] *= 1 - p; }      // where the wall is sewn to something rigid
      k[i] = x;
    }
  }
}
/* -- a wall: the mesh, its fine grid (rowsF x colsF, strides rsF / csF), the shown grid (every sub-th vertex), and the cage -- */
function sbBspline(x, taps, wts, o, n, wrap) {
  const i0 = Math.floor(x), t = x - i0, t2 = t * t, t3 = t2 * t, w = [(1 - 3 * t + 3 * t2 - t3) / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6];
  for (let a = 0; a < 4; a++) { const q = i0 - 1 + a; taps[o + a] = wrap ? ((q % n) + n) % n : Math.max(0, Math.min(n - 1, q)); wts[o + a] = w[a]; }
}
function sbWall(mesh, rowsF, colsF, rsF, csF, sub, CR, CC, o) {
  const nF = rowsF * colsF, rows = (rowsF - 1) / sub + 1, cols = (colsF - 1) / sub + 1, rs = rsF === 1 ? 1 : cols, cs = csF === 1 ? 1 : rows, nc = CR * CC;
  const W = { mesh, rowsF, colsF, rsF, csF, nF, sub, rows, cols, rs, cs, n: rows * cols, base: mesh.userData.base, nsign: mesh.userData.nsign, lastT: null,
    WS: new Float32Array(nF * 3), PM: new Float32Array(nF), PQ: new Float32Array(nF), KF: new Float32Array(nF).fill(1), cage: sbCage(CR, CC, o), tmp: new Float32Array(CR * colsF),
    colTap: new Int32Array(colsF * 4), colW: new Float32Array(colsF * 4), rowTap: new Int32Array(rowsF * 4), rowW: new Float32Array(rowsF * 4),
    nodeRow: new Int32Array(rowsF), nodeCol: new Int32Array(colsF), nMax: new Float32Array(nc), nSum: new Float32Array(nc), nCnt: new Float32Array(nc) };
  for (let j = 0; j < colsF; j++) { const x = (j / (colsF - 1)) * CC; sbBspline(x, W.colTap, W.colW, j * 4, CC, true); W.nodeCol[j] = Math.round(x) % CC; }
  for (let i = 0; i < rowsF; i++) { const y = (i / (rowsF - 1)) * (CR - 1); sbBspline(y, W.rowTap, W.rowW, i * 4, CR, false); W.nodeRow[i] = Math.round(y); }
  mesh.userData.wall = W;
  return W;
}
/* cage k -> KF on the fine grid */
function sbInterp(W) {
  const C = W.cage, k = C.k, CC = C.CC, CR = C.CR, tmp = W.tmp, KF = W.KF, colsF = W.colsF, rowsF = W.rowsF, rsF = W.rsF, csF = W.csF, cT = W.colTap, cW = W.colW, rT = W.rowTap, rW = W.rowW;
  for (let r = 0; r < CR; r++) { const b = r * CC, t0 = r * colsF; for (let j = 0, o = 0; j < colsF; j++, o += 4) tmp[t0 + j] = cW[o] * k[b + cT[o]] + cW[o + 1] * k[b + cT[o + 1]] + cW[o + 2] * k[b + cT[o + 2]] + cW[o + 3] * k[b + cT[o + 3]]; }
  for (let i = 0; i < rowsF; i++) {
    const o = i * 4, a0 = rT[o] * colsF, a1 = rT[o + 1] * colsF, a2 = rT[o + 2] * colsF, a3 = rT[o + 3] * colsF, w0 = rW[o], w1 = rW[o + 1], w2 = rW[o + 2], w3 = rW[o + 3], b = i * rsF;
    for (let j = 0; j < colsF; j++) KF[b + j * csF] = w0 * tmp[a0 + j] + w1 * tmp[a1 + j] + w2 * tmp[a2 + j] + w3 * tmp[a3 + j];
  }
}
/* what her body asks of the cage: per node, between the mean and the largest stretch its patch of fine vertices needs to clear her */
function sbNeedEnd(W, mix) {
  const C = W.cage, nd = C.need, mx = W.nMax, sm_ = W.nSum, ct = W.nCnt;
  for (let i = 0; i < C.n; i++) { if (ct[i] > 0) { const m = sm_[i] / ct[i]; nd[i] = Math.min(C.kmax, m + (mx[i] - m) * mix); } else nd[i] = 0; mx[i] = sm_[i] = ct[i] = 0; }
}
/* the clamp-out PM (how far each fine vertex must move out along its spoke), spread into the flesh round it. Detailed build: a
   max-preserving blur (11b spreadPush). Low-poly build: the largest ask within one shown cell each way, so that the big triangles
   between shown vertices clear whatever of her lies between their spokes. Returns the first and last row touched in W.sr. */
function sbSpread(W, r0, r1) {
  const sub = W.sub, rowsF = W.rowsF, colsF = W.colsF, rsF = W.rsF, csF = W.csF, PM = W.PM, PQ = W.PQ;
  if (W.cellW) {                                                            // rounded domes (11b), over the old max-preserving blur on the detailed walls (its near ring keeps the chords off her)
    let a0 = 1e9, b0 = -1; if (sub === 1) { a0 = Math.max(0, r0 - 3); b0 = Math.min(rowsF - 1, r1 + 3); spreadPush(PM, PQ, rowsF, rsF, colsF, csF, a0, b0, 3); }
    const sp = softSpread(PM, rowsF, rsF, colsF, csF, r0, r1, W.cellH, W.cellW, sub === 1 ? 0 : sub); W.sr0 = Math.min(sp.a, a0); W.sr1 = Math.max(sp.b, b0); return; }
  if (sub === 1) { r0 = Math.max(0, r0 - 3); r1 = Math.min(rowsF - 1, r1 + 3); spreadPush(PM, PQ, rowsF, rsF, colsF, csF, r0, r1, 3); W.sr0 = r0; W.sr1 = r1; return; }
  const a = Math.max(0, r0 - sub), b = Math.min(rowsF - 1, r1 + sub), per = colsF - 1;
  for (let r = Math.max(0, r0); r <= Math.min(rowsF - 1, r1); r++) for (let c = 0; c < per; c++) { let m = 0; for (let d = -sub; d <= sub; d++) { const q = PM[r * rsF + ((c + d + per) % per) * csF]; if (q > m) m = q; } PQ[r * rsF + c * csF] = m; }
  for (let r = a; r <= b; r++) for (let c = 0; c < per; c++) { let m = 0; for (let d = -sub; d <= sub; d++) { const q = r + d; if (q < r0 || q > r1 || q < 0 || q >= rowsF) continue; const x = PQ[q * rsF + c * csF]; if (x > m) m = x; } PM[r * rsF + c * csF] = m; }
  for (let r = a; r <= b; r++) PM[r * rsF + per * csF] = PM[r * rsF];
  W.sr0 = a; W.sr1 = b;
}
/* run a wall's cage up to scene time t. goals(tt, g): the story goal of every node at time tt. pass(t, write): the fine-grid pass
   (skin, sculpt, clamp round her; it also leaves what her body asks of the cage for the next step); write = false is the dry run
   a seek needs to learn her shape before the pre-roll. */
function sbAdvance(W, t, goals, pass) {
  const C = W.cage, ck = sbClock(W, t), steps = ck.steps, h = ck.h;
  if (ck.seek) {
    goals(t - 0.5, C.g1); C.g0.set(C.g1); C.k.set(C.g1); C.v.fill(0); C.need.fill(0);
    sbInterp(W); pass(t, false);
    for (let q = 1; q <= 5; q++) { C.g0.set(C.g1); goals(t - 0.5 + 0.1 * q, C.g1); sbStep(C, 6, 1 / 60); }
  } else if (steps) { C.g0.set(C.g1); goals(t, C.g1); sbStep(C, steps, h); }
  sbInterp(W); pass(t, true);
}
/* the last word on sharp edges (W.despike = { mg, r0, r1 }: her margin, the rows it may touch): wherever a fine vertex stands off the mean
   of its four neighbours by more than SB_DS_T of their spacing (a crease or a spike, whatever made it: a clamp's edge, the lens's sphere,
   a wave's crest on one row), it is drawn toward that mean (SB_DS_L of the way, SB_DS_N passes), never into her (bodySD < mg) nor toward
   the lens. Only what is drawn: the cage, the flesh's springs and her clamp's bookkeeping never see it. Below the threshold nothing moves,
   so the rings, folds and waves keep their depth. */
const SB_DS_T = 0.22, SB_DS_L = 0.6, SB_DS_N = 2, _dsU = new Float32Array(3);
function sbDespike(W) { const D = W.despike; return D ? sbDespikeGrid(W.WS, W.rsF, W.csF, W.rowsF, W.colsF, D.mg, D.r0 || 1, D.r1 === undefined ? W.rowsF - 2 : D.r1, D.hold) : 0; }
/* the same on any world-space grid (WS: rows x cols, strides rsF / csF; columns wrap, the last is the first's twin), rows r0..r1 */
function sbDespikeGrid(WS, rsF, csF, rows, cols, mg, r0, r1, hold) {   // (hold: per vertex, > 0.5 where something else has laid it exactly, e.g. a stomach ring closed onto her: held, like her body)
  const per = cols - 1, T2 = SB_DS_T * SB_DS_T, her = gutS.body && BP.t !== null, bx = BP.box, cp = cam.position; let moved = 0;
  r0 = Math.max(1, r0); r1 = Math.min(rows - 2, r1);
  for (let it = 0; it < SB_DS_N; it++) {
    for (let r = r0; r <= r1; r++) for (let c = 0; c < per; c++) {
      const v = (r * rsF + c * csF) * 3, u = v - rsF * 3, d = v + rsF * 3, l = (r * rsF + ((c + per - 1) % per) * csF) * 3, rr = (r * rsF + ((c + 1) % per) * csF) * 3;
      const x = WS[v], y = WS[v + 1], z = WS[v + 2];
      const mx = 0.25 * (WS[u] + WS[d] + WS[l] + WS[rr]), my = 0.25 * (WS[u + 1] + WS[d + 1] + WS[l + 1] + WS[rr + 1]), mz = 0.25 * (WS[u + 2] + WS[d + 2] + WS[l + 2] + WS[rr + 2]);
      if ((mx - x) ** 2 + (my - y) ** 2 + (mz - z) ** 2 <= T2 * 4e-4) continue;   // (nothing with its four neighbours 2 cm off can be over the threshold: most of the wall, cheaply)
      const h2 = 0.25 * ((WS[u] - x) ** 2 + (WS[u + 1] - y) ** 2 + (WS[u + 2] - z) ** 2 + (WS[d] - x) ** 2 + (WS[d + 1] - y) ** 2 + (WS[d + 2] - z) ** 2 + (WS[l] - x) ** 2 + (WS[l + 1] - y) ** 2 + (WS[l + 2] - z) ** 2 + (WS[rr] - x) ** 2 + (WS[rr + 1] - y) ** 2 + (WS[rr + 2] - z) ** 2);
      const ux = mx - x, uy = my - y, uz = mz - z, U2 = ux * ux + uy * uy + uz * uz; if (U2 <= T2 * h2 || h2 < 1e-8) continue;
      const k = SB_DS_L * (1 - SB_DS_T * Math.sqrt(h2 / U2)), nx = x + ux * k, ny = y + uy * k, nz = z + uz * k;   // (only the excess over the threshold)
      let held = (nx - cp.x) ** 2 + (ny - cp.y) ** 2 + (nz - cp.z) ** 2 < Math.min(0.0676, (x - cp.x) ** 2 + (y - cp.y) ** 2 + (z - cp.z) ** 2);   // (not in toward the lens)
      if (hold && hold[v / 3] > 0.5) held = true;
      if (!held && her && nx > bx[0] - 0.15 && ny > bx[1] - 0.15 && nz > bx[2] - 0.15 && nx < bx[3] + 0.15 && ny < bx[4] + 0.15 && nz < bx[5] + 0.15) { const sd = bodySD(nx, ny, nz); if (sd < mg && sd < bodySD(x, y, z)) held = true; }
      if (held) {                                                             // a point held where it is (her body, the lens): its four neighbours come up to it instead
        const f = -k * 0.5; for (const q of r > r0 && r < r1 ? [u, d, l, rr] : r > r0 ? [u, l, rr] : r < r1 ? [d, l, rr] : [l, rr]) {   // (not the rows it may not touch)
          if (hold && hold[q / 3] > 0.5) continue;                            // (nor one laid exactly)
          const qx = WS[q] + ux * f, qy = WS[q + 1] + uy * f, qz = WS[q + 2] + uz * f;
          if (her && qx > bx[0] - 0.15 && qy > bx[1] - 0.15 && qz > bx[2] - 0.15 && qx < bx[3] + 0.15 && qy < bx[4] + 0.15 && qz < bx[5] + 0.15) { const sq = bodySD(qx, qy, qz); if (sq < mg && sq < bodySD(WS[q], WS[q + 1], WS[q + 2])) continue; }   // (a neighbour drawn up to a point held on her never into her: a ring pinched onto her pulled its neighbours through her)
          WS[q] = qx; WS[q + 1] = qy; WS[q + 2] = qz; }
        if (c === 0 || c === 1 || c === per - 1) { for (let rq = r - 1; rq <= r + 1; rq++) { const e = (rq * rsF + per * csF) * 3, o = rq * rsF * 3; WS[e] = WS[o]; WS[e + 1] = WS[o + 1]; WS[e + 2] = WS[o + 2]; } }
        moved++; continue; }
      WS[v] = nx; WS[v + 1] = ny; WS[v + 2] = nz; moved++;
      if (c === 0) { const e = (r * rsF + per * csF) * 3; WS[e] = nx; WS[e + 1] = ny; WS[e + 2] = nz; }   // (the seam's twin)
    }
  }
  return moved;
}
/* fine grid -> the shown mesh: positions (through toLocal: the mesh's own frame), grid normals */
function sbShow(W, ox, oy, oz, sx, sy, sz) {
  sbDespike(W);
  const geo = W.mesh.geometry, P = geo.attributes.position.array, WS = W.WS, sub = W.sub, rows = W.rows, cols = W.cols, rs = W.rs, cs = W.cs, rsF = W.rsF * sub, csF = W.csF * sub;
  const ix = 1 / sx, iy = 1 / sy, iz = 1 / sz;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const o = (r * rs + c * cs) * 3, f = (r * rsF + c * csF) * 3; P[o] = (WS[f] - ox) * ix; P[o + 1] = (WS[f + 1] - oy) * iy; P[o + 2] = (WS[f + 2] - oz) * iz; }
  sbGridNormals(P, geo.attributes.normal.array, rows, cols, rs, cs, W.nsign);
  geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
}

/* -- the petals: per petal a hinge and three bones, torsional springs thrown by the acceleration of what they hang from -- */
const PET_W = [55, 30, 24, 18], PET_Z = [0.42, 0.2, 0.16, 0.13], PET_G = [0, 0.85, 0.9, 0.95], PET_STOP = -0.1, PET_DT = 1 / 120;
const petalSim = { lastT: null, a: new Float32Array(PETALS * 4), w: new Float32Array(PETALS * 4), tg: new Float32Array(4) };
/* targets(i, tt, out[4]): the hinge angle the story wants (2.78 open .. ~0 shut) and each bone's rest curl */
function sbPetalStep(tt, h, targets) {
  const A = petalSim.a, Wv = petalSim.w, tg = petalSim.tg;
  for (let i = 0; i < PETALS; i++) {
    const o = i * 4; targets(i, tt, tg);
    let acc = PET_W[0] * PET_W[0] * (tg[0] - A[o]) - 2 * PET_Z[0] * PET_W[0] * Wv[o], w0 = Wv[o] + acc * h, a0 = A[o] + w0 * h;
    if (a0 < PET_STOP) { a0 = PET_STOP; if (w0 < 0) w0 = -0.3 * w0; }                                   // the jaws meet: a hard stop, a little bounce
    else if (a0 > 3.1) { a0 = 3.1; if (w0 > 0) w0 = -0.2 * w0; }                                         // flat on the ground
    let par = -(w0 - Wv[o]) / h; if (par > 500) par = 500; else if (par < -500) par = -500;              // what the hinge did, as the bones feel it (rotation.x = -a)
    Wv[o] = w0; A[o] = a0;
    for (let k = 1; k < 4; k++) {
      const q = o + k, ak = PET_W[k] * PET_W[k] * (tg[k] - A[q]) - 2 * PET_Z[k] * PET_W[k] * Wv[q] - PET_G[k] * par;
      const wk = Wv[q] + ak * h; let bk = A[q] + wk * h;
      if (bk > 0.85) bk = 0.85; else if (bk < -0.85) bk = -0.85;
      par += (wk - Wv[q]) / h * 0.6; if (par > 500) par = 500; else if (par < -500) par = -500;
      Wv[q] = wk; A[q] = bk;
    }
  }
}
function sbPetals(t, targets) {
  const ck = sbClock(petalSim, t), A = petalSim.a, tg = petalSim.tg;
  if (ck.seek) {
    for (let i = 0; i < PETALS; i++) { targets(i, t - 0.6, tg); for (let k = 0; k < 4; k++) A[i * 4 + k] = tg[k]; }
    petalSim.w.fill(0);
    for (let q = 1; q <= 72; q++) sbPetalStep(t - 0.6 + q * PET_DT, PET_DT, targets);
  } else if (ck.steps) { const n = ck.steps * 2, h = ck.h / 2, t0 = t - ck.steps * ck.h; for (let q = 1; q <= n; q++) sbPetalStep(t0 + q * h, h, targets); }
  return A;
}

/* the fine grid's spacing at rest (metres; sx, sy, sz scale the base, as the stomach's unit sphere): cellH between rows, cellW[r] round row r (W.colW is the B-spline weights).
   sbSpread uses it to spread the clamp into rounded domes (softSpread, 11b) */
function sbMetric(W, sx = 1, sy = 1, sz = 1) {
  const b = W.base, at = (r, c) => (r * W.rsF + c * W.csF) * 3, d = (p, q) => Math.hypot((b[p] - b[q]) * sx, (b[p + 1] - b[q + 1]) * sy, (b[p + 2] - b[q + 2]) * sz);
  let sum = 0; for (let r = 0; r < W.rowsF - 1; r++) sum += d(at(r, 0), at(r + 1, 0)); W.cellH = sum / (W.rowsF - 1);
  W.cellW = new Float32Array(W.rowsF); for (let r = 0; r < W.rowsF; r++) W.cellW[r] = Math.max(0.01, d(at(r, 0), at(r, 1)));
}
/* -- the walls -- */
const funWall = sbWall(pitGroup.userData.funnel, FUN_ROWSF + 1, FUN_SEGF + 1, 1, FUN_ROWSF + 1, FUN_SUB, 12, 14, { w2: 16 * 16, zeta: 0.2, c2: 420, kv: 120, win: 3, kmin: 0.3, kmax: 1.35 });
const gulWall = sbWall(gullet, GUL_SEGF + 1, GUL_RADF + 1, GUL_RADF + 1, 1, GUL_SUB, Math.round(32 * GUL_XL), 8, { w2: 17 * 17, zeta: 0.16, c2: 560, kv: 230, win: 3, kmin: 0.3, kmax: 1.25 });
const stoWall = sbWall(stomach, STO_HF + 1, STO_WF + 1, STO_WF + 1, 1, GUT_SUB, 13, 20, { w2: 9 * 9, zeta: 0.42, c2: 300, kv: 290, win: 99, kmin: 0.35, kmax: 1.4 });   // heavy: slower and well damped (it rang at 12 rad/s, zeta 0.16)
sbMetric(funWall); sbMetric(gulWall); sbMetric(stoWall, STO_R.x, STO_R.y, STO_R.z);
{ const b = stomach.userData.base, WS = stoWall.WS; for (let i = 0; i < stoWall.nF; i++) { WS[i * 3] = STO.x + b[i * 3] * STO_R.x; WS[i * 3 + 1] = STO.y + b[i * 3 + 1] * STO_R.y; WS[i * 3 + 2] = STO.z + b[i * 3 + 2] * STO_R.z; } }

/* -- the stomach wall for other chunks (see the top of this file) -- */
const STO_WALL = { t: null }, _swP = [new V(), new V(), new V(), new V(), new V()], _swA = new V(), _swB = new V();
const stoClenchAt = (t) => sm(T_CLENCH, tsto(T_CLENCH, 1.4), t) + 0.22 * evbTurn(t);
/* the fine-grid coordinates (fx: column, fy: row) of the rest bearing dir */
function stoParam(dx, dy, dz, o) {
  const s = stomach.scale, bx = dx / s.x, by = dy / s.y, bz = dz / s.z, l = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
  let u = Math.atan2(bz, -bx) / (2 * Math.PI); if (u < 0) u += 1;
  o.x = u * STO_WF; o.y = Math.acos(clamp(by / l, -1, 1)) / Math.PI * STO_HF; return o;
}
function stoSample(fx, fy, out) {
  const WS = stoWall.WS, cols = STO_WF + 1; fy = clamp(fy, 0, STO_HF); fx = ((fx % STO_WF) + STO_WF) % STO_WF;
  const i0 = Math.min(STO_HF - 1, Math.floor(fy)), j0 = Math.min(STO_WF - 1, Math.floor(fx)), ty = fy - i0, tx = fx - j0, a = (i0 * cols + j0) * 3, b = a + 3, c = a + cols * 3, d = c + 3;
  const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
  return out.set(WS[a] * w00 + WS[b] * w10 + WS[c] * w01 + WS[d] * w11, WS[a + 1] * w00 + WS[b + 1] * w10 + WS[c + 1] * w01 + WS[d + 1] * w11, WS[a + 2] * w00 + WS[b + 2] * w10 + WS[c + 2] * w01 + WS[d + 2] * w11);
}
const _swQ = { x: 0, y: 0 };
function stoWallAt(dir, t, out) {
  if (STO_WALL.t === null || Math.abs(t - STO_WALL.t) > 0.3) {             // not simulated for this time: the analytic chamber
    const c = stoClenchAt(t), ax = STO_R.x * (1 - STO_CX * c), ay = STO_R.y * (1 - STO_CY * c), az = STO_R.z * (1 - STO_CX * c), f = 1 / (Math.sqrt((dir.x / ax) ** 2 + (dir.y / ay) ** 2 + (dir.z / az) ** 2) || 1);
    return out.set(STO.x + dir.x * f, STO.y + dir.y * f, STO.z + dir.z * f);
  }
  stoParam(dir.x, dir.y, dir.z, _swQ); return stoSample(_swQ.x, _swQ.y, out);
}
function stoWallNormal(dir, t, out) {
  if (STO_WALL.t === null || Math.abs(t - STO_WALL.t) > 0.3) {
    const c = stoClenchAt(t), ax = STO_R.x * (1 - STO_CX * c), ay = STO_R.y * (1 - STO_CY * c), az = STO_R.z * (1 - STO_CX * c), f = 1 / (Math.sqrt((dir.x / ax) ** 2 + (dir.y / ay) ** 2 + (dir.z / az) ** 2) || 1);
    return out.set(-dir.x * f / (ax * ax), -dir.y * f / (ay * ay), -dir.z * f / (az * az)).normalize();
  }
  stoParam(dir.x, dir.y, dir.z, _swQ); const fx = _swQ.x, fy = clamp(_swQ.y, 1.2, STO_HF - 1.2);
  stoSample(fx + 1, fy, _swP[0]); stoSample(fx - 1, fy, _swP[1]); stoSample(fx, fy + 1, _swP[2]); stoSample(fx, fy - 1, _swP[3]); stoSample(fx, fy, _swP[4]);
  out.crossVectors(_swA.subVectors(_swP[0], _swP[1]), _swB.subVectors(_swP[2], _swP[3]));
  if (out.lengthSq() < 1e-14) out.copy(STO).sub(_swP[4]);
  out.normalize(); if (out.dot(_swA.copy(STO).sub(_swP[4])) < 0) out.negate();
  return out;
}
/* the wall's distance from the chamber's axis at height y on the bearing (ux, uz) (unit, horizontal): for the pool's rim, the flotsam */
function stoWallRadiusAtY(ux, uz, y, t) {
  const s = stomach.scale; let yy = clamp((y - STO.y) / s.y, -0.97, 0.97), R = 0;
  for (let it = 0; it < 3; it++) {                                           // the wall is not where the ellipsoid says: correct the latitude twice
    const h = Math.sqrt(1 - yy * yy), dx = ux * h * s.x, dz = uz * h * s.z; _swA.set(dx, yy * s.y, dz).normalize(); stoWallAt(_swA, t, _swB);
    R = Math.hypot(_swB.x - STO.x, _swB.z - STO.z); if (it < 2) yy = clamp(yy + (y - _swB.y) / s.y, -0.97, 0.97);
  }
  return R;
}
