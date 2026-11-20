/* ---------- her body proxy: capsules round the rig's bones (world space), for the flesh walls and the camera ----------
   API (all world space; cheap enough to call every frame):
     updateBodyProxy() -> BP    rebuild from the bones' current matrixWorld. Call after the frame's applyPose (the gut and pit
                                animations call it themselves; anything later in the frame, e.g. the camera, can just read BP).
     BP.n                       number of capsules; capsule i runs from BP.a[3i..] to BP.b[3i..] with radius BP.r[i]
                                (mesh radius + ~5 mm skin margin, calibrated against the skinned mesh by tools/clip_check.js)
     BP.part[i]                 its name ("hipsL", "chestR", "neck", "head", "muzzle", "earL", "hair0".., "upperArmL", "foreArmL",
                                "handL", "thumbL", "pouch", "thighL", "shinL", "footL" (boot), "tail0".."tail7"; R = right)
     BP.cl[i], BP.clusters[k]   bounding spheres per body part group: { c: V, R, i0, i1 } covering capsules i0..i1-1
                                (0 torso, 1 head with ears and hair, 2/3 arms L/R, 4/5 legs L/R, 6 tail)
     BP.box                     [minx, miny, minz, maxx, maxy, maxz] of the whole proxy
     BP.t                       the scene time it was last built for (null before the first build)
     bodySD(x, y, z) -> m       signed distance to the proxy surface (negative inside her)
     bodyPushOut(p: V, margin)  move p (in place) to outside every capsule + margin; returns how far it moved
     bodyRayExit(ox, oy, oz, dx, dy, dz, margin) -> t
                                along the unit ray O + tD, the farthest point where it leaves any capsule (inflated by margin), 0 if none.
                                A wall vertex at O + ρD with ρ < t has some of her beyond it along that ray: it must move out to t.
     bodyHug / spreadPush       the flesh-wall helpers the funnel, gullet and stomach use (below)
     gutInterior(x, y, z, out)  her containment in the unsqueezed throat / gullet / stomach (11b, used by the pose post-pass) */
const BP = { n: 0, a: null, b: null, r: null, part: [], cl: null, clusters: [], box: [0, 0, 0, 0, 0, 0], t: null, defs: [] };
{
  const D = [];   // [bone, ax, ay, az, bx, by, bz, r, part, cluster, boneB (b is in its frame; default bone)]
  const cap = (bone, a, b, r, part, cl, boneB) => D.push([bone, ...a, ...b, r, part, cl, boneB || bone]);
  for (const s of [-1, 1]) cap(R.pelvis, [s * 0.07, -0.07, -0.005], [s * 0.065, 0.12, 0.02], 0.142, s < 0 ? "hipsL" : "hipsR", 0);
  for (const s of [-1, 1]) cap(R.spine, [s * 0.065, 0.06, 0.015], [s * 0.055, 0.4, -0.005], 0.13, s < 0 ? "chestL" : "chestR", 0);
  cap(R.pouch, [0, -0.03, 0.033], [0, -0.08, 0.033], 0.064, "pouch", 0);
  cap(R.neck, [0, 0, 0], [0, 0.07, 0], 0.072, "neck", 0);
  cap(R.head, [0, 0.13, -0.02], [0, 0.09, 0.05], 0.14, "head", 1);
  cap(R.mouth, [0, -0.045, 0.07], [0, -0.045, 0.13], 0.06, "muzzle", 1);
  R.ears.forEach((e) => { const s = e.userData.s; cap(e, [s * 0.017, 0.03, 0], [s * 0.02, 0.13, 0], 0.048, s < 0 ? "earL" : "earR", 1); });
  [[[-0.035, -0.012, 0.02], [0.035, -0.012, 0.02]], [[-0.02, -0.035, -0.012], [-0.02, -0.08, -0.012]], [[0.02, -0.035, -0.012], [0.02, -0.08, -0.012]], [[-0.075, -0.07, 0.005], [0.075, -0.07, 0.005]]]
    .forEach(([a, b], i) => cap(R.hair[i], a, b, 0.045, "hair" + i, 1));
  for (const [A, sfx, k] of [[R.armL, "L", 2], [R.armR, "R", 3]]) {
    cap(A.sh, [0, 0.03, 0], [0, -ARM_UP + 0.01, 0], 0.075, "upperArm" + sfx, k);
    cap(A.el, [0, 0, 0], [0, -ARM_LO + 0.01, 0], 0.05, "foreArm" + sfx, k);
    cap(A.hand, [0, -0.02, 0.003], [0, -0.03, 0], 0.066, "hand" + sfx, k, A.fingers[1][1]);   // palm to the middle fingertip: follows the curl
    cap(A.thumb[0], [0, 0, 0], [0, -0.03, 0], 0.022, "thumb" + sfx, k, A.thumb[1]);
  }
  for (const [L, sfx, k] of [[R.legL, "L", 4], [R.legR, "R", 5]]) {
    cap(L.hp, [0, -0.02, 0], [0, -0.4, 0], 0.113, "thigh" + sfx, k);
    cap(L.kn, [0, -0.02, 0], [0, -0.4, 0], 0.088, "shin" + sfx, k);
    cap(L.ft, [0, -0.01, -0.035], [0, -0.01, 0.125], 0.075, "foot" + sfx, k);
  }
  R.tail.forEach((b, i) => cap(b, [0, 0, 0], [0, i < R.tail.length - 1 ? -0.072 : -0.17, 0], 0.06, "tail" + i, 6));
  D.sort((x, y) => x[9] - y[9]);
  BP.defs = D; BP.n = D.length; BP.a = new Float32Array(BP.n * 3); BP.b = new Float32Array(BP.n * 3); BP.r = new Float32Array(BP.n); BP.cl = new Uint8Array(BP.n);
  D.forEach((d, i) => { BP.r[i] = d[7]; BP.part[i] = d[8]; BP.cl[i] = d[9]; });
  for (let k = 0; k <= 6; k++) { let i0 = BP.n, i1 = 0; D.forEach((d, i) => { if (d[9] === k) { i0 = Math.min(i0, i); i1 = Math.max(i1, i + 1); } }); BP.clusters.push({ c: new V(), R: 0, i0, i1 }); }
}
const _bpv = new V(), WALL_SLACK = 0.2;   // a wall only goes round parts of her that start within its rest shape + this
function updateBodyProxy() {
  char.updateMatrixWorld(true);
  const A = BP.a, B = BP.b, box = BP.box; box[0] = box[1] = box[2] = 1e9; box[3] = box[4] = box[5] = -1e9;
  BP.defs.forEach((d, i) => {
    const o = i * 3;
    for (const [arr, x, y, z, bn] of [[A, d[1], d[2], d[3], d[0]], [B, d[4], d[5], d[6], d[10]]]) {
      const e = bn.matrixWorld.elements; arr[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; arr[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; arr[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    const r = BP.r[i];
    for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], A[o + k] - r, B[o + k] - r); box[k + 3] = Math.max(box[k + 3], A[o + k] + r, B[o + k] + r); }
  });
  for (const C of BP.clusters) {                                        // a bounding sphere per group: centre of the endpoints, radius to the farthest cap
    C.c.set(0, 0, 0); for (let i = C.i0; i < C.i1; i++) { C.c.x += A[i * 3] + B[i * 3]; C.c.y += A[i * 3 + 1] + B[i * 3 + 1]; C.c.z += A[i * 3 + 2] + B[i * 3 + 2]; }
    C.c.multiplyScalar(0.5 / (C.i1 - C.i0)); let R0 = 0;
    for (let i = C.i0; i < C.i1; i++) R0 = Math.max(R0, _bpv.fromArray(A, i * 3).distanceTo(C.c) + BP.r[i], _bpv.fromArray(B, i * 3).distanceTo(C.c) + BP.r[i]);
    C.R = R0;
  }
  try { BP.t = t; } catch (e) { BP.t = null; }
  return BP;
}
/* distance from (x,y,z) to capsule i's axis, and the closest axis point into _bpq */
const _bpq = new V();
function capAxisDist(i, x, y, z) {
  const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az;
  const px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz, h = bb > 1e-12 ? clamp((px * bx + py * by + pz * bz) / bb, 0, 1) : 0;
  _bpq.set(ax + bx * h, ay + by * h, az + bz * h);
  return Math.hypot(x - _bpq.x, y - _bpq.y, z - _bpq.z);
}
function bodySD(x, y, z) {
  let m = 1e9;
  for (const C of BP.clusters) { const dc = Math.hypot(x - C.c.x, y - C.c.y, z - C.c.z) - C.R; if (dc > m) continue;
    for (let i = C.i0; i < C.i1; i++) m = Math.min(m, capAxisDist(i, x, y, z) - BP.r[i]); }
  return m;
}
function bodyPushOut(p, margin) {
  let moved = 0;
  for (let it = 0; it < 3; it++) {
    let any = false;
    for (const C of BP.clusters) { if (p.distanceTo(C.c) > C.R + margin) continue;
      for (let i = C.i0; i < C.i1; i++) { const R0 = BP.r[i] + margin, d = capAxisDist(i, p.x, p.y, p.z); if (d >= R0) continue;
        const k = d > 1e-6 ? R0 / d : 0; if (!k) continue; const nx = _bpq.x + (p.x - _bpq.x) * k, ny = _bpq.y + (p.y - _bpq.y) * k, nz = _bpq.z + (p.z - _bpq.z) * k;
        moved += Math.hypot(nx - p.x, ny - p.y, nz - p.z); p.set(nx, ny, nz); any = true; } }
    if (!any) break;
  }
  return moved;
}
/* where the ray O + tD (|D| = 1) enters and leaves capsule i inflated to radius R0: returns the exit (-1 if it misses), entry in _bpE.v */
const _bpE = { v: 0 };
function capRayExit(i, ox, oy, oz, dx, dy, dz, R0) {
  const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2];
  const bax = B[o] - ax, bay = B[o + 1] - ay, baz = B[o + 2] - az, oax = ox - ax, oay = oy - ay, oaz = oz - az;
  const baba = bax * bax + bay * bay + baz * baz, bard = bax * dx + bay * dy + baz * dz, baoa = bax * oax + bay * oay + baz * oaz, rdoa = dx * oax + dy * oay + dz * oaz, oaoa = oax * oax + oay * oay + oaz * oaz;
  let ex = -1, en = 1e9;
  const a = baba - bard * bard, R2 = R0 * R0;
  if (a > 1e-9) { const b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - R2 * baba, h = b * b - a * c;
    if (h < 0) return -1;                                                 // misses the infinite cylinder: misses the caps too
    const sh = Math.sqrt(h), t1 = (-b - sh) / a, t2 = (-b + sh) / a, y1 = baoa + t1 * bard, y2 = baoa + t2 * bard;
    if (y2 > 0 && y2 < baba) ex = t2; if (y1 > 0 && y1 < baba) en = t1; }
  let b = dx * oax + dy * oay + dz * oaz, h = b * b - (oaoa - R2);                                   // the cap round A
  if (h >= 0) { const sh = Math.sqrt(h); ex = Math.max(ex, -b + sh); en = Math.min(en, -b - sh); }
  const obx = ox - B[o], oby = oy - B[o + 1], obz = oz - B[o + 2];                                   // the cap round B
  b = dx * obx + dy * oby + dz * obz; h = b * b - (obx * obx + oby * oby + obz * obz - R2);
  if (h >= 0) { const sh = Math.sqrt(h); ex = Math.max(ex, -b + sh); en = Math.min(en, -b - sh); }
  _bpE.v = en;
  return ex;
}
/* the farthest exit along the ray of every capsule (inflated by margin) that the ray enters before maxEntry (a part of her wholly
   beyond maxEntry is outside the wall's rest shape: the pose post-pass keeps her in, the wall does not chase it) */
function bodyRayExit(ox, oy, oz, dx, dy, dz, margin, maxEntry = 1e9) {
  let best = 0;
  for (const C of BP.clusters) {
    const cx = C.c.x - ox, cy = C.c.y - oy, cz = C.c.z - oz, along = cx * dx + cy * dy + cz * dz, R0 = C.R + margin;
    if (along + R0 <= best || along - R0 > maxEntry) continue;               // all of it nearer than what we have, or all of it beyond
    const perp2 = cx * cx + cy * cy + cz * cz - along * along; if (perp2 > R0 * R0) continue;
    for (let i = C.i0; i < C.i1; i++) { const e = capRayExit(i, ox, oy, oz, dx, dy, dz, BP.r[i] + margin); if (e > best && _bpE.v < maxEntry) best = e; }
  }
  return best;
}
/* the farthest any of her can reach from O (for skipping wall vertices that are certainly clear) */
function bodyNear(ox, oy, oz, margin) { let m = 1e9; for (const C of BP.clusters) m = Math.min(m, Math.hypot(C.c.x - ox, C.c.y - oy, C.c.z - oz) - C.R - margin); return m; }   // a lower bound on how near she comes
function bodyReach(ox, oy, oz, margin) { let m = 0; for (const C of BP.clusters) m = Math.max(m, Math.hypot(C.c.x - ox, C.c.y - oy, C.c.z - oz) + C.R + margin); return m; }

/* ---------- the flesh walls round her: hug, clamp, soften ----------
   bodyHug(p, w, reach, margin): a wall point within `reach` of her surface (+ margin) is drawn toward it by w (cling), never into her.
   Each wall then, per vertex, takes the ray from the point it is pushed out from (the tube's centre line, the chamber's centre) and
   moves out past every capsule that ray cuts (+ margin): wallPush[vi] = how far. spreadPush() spreads those pushes over the
   neighbouring vertices (max-preserving blur), so the wall reads as flesh bulging round her rather than tenting on single vertices. */
function bodyHug(p, w, reach, margin) {
  let best = 1e9, bi = -1;
  for (const C of BP.clusters) { if (p.distanceTo(C.c) > C.R + margin + reach) continue;
    for (let i = C.i0; i < C.i1; i++) { const d = capAxisDist(i, p.x, p.y, p.z) - BP.r[i] - margin; if (d < best) { best = d; bi = i; } } }
  if (bi < 0 || best <= 0 || best >= reach) return 0;
  const d = capAxisDist(bi, p.x, p.y, p.z), f = 1 - best / reach, m = w * best * f * f;   // toward the axis, by a share of the gap
  p.x += (_bpq.x - p.x) / d * m; p.y += (_bpq.y - p.y) / d * m; p.z += (_bpq.z - p.z) / d * m;
  return m;
}
/* spread the push-out m over a (rows x cols) vertex grid, vertex index = row * rs + col * cs; cols wrap (the last col is the seam twin of
   col 0); only rows r0..r1 (already widened by iters) are touched. req is scratch (same size as m). A vertex never ends up pushed less than it asked for. */
function spreadPush(m, req, rows, rs, cols, cs, r0, r1, iters) {
  r0 = Math.max(0, r0); r1 = Math.min(rows - 1, r1);
  for (let it = 0; it < iters; it++) {
    for (let r = Math.max(0, r0 - 1); r <= Math.min(rows - 1, r1 + 1); r++) for (let c = 0; c < cols - 1; c++) req[r * rs + c * cs] = m[r * rs + c * cs];   // req doubles as the read buffer
    for (let r = r0; r <= r1; r++) {
      const ru = Math.max(0, r - 1), rd = Math.min(rows - 1, r + 1);
      for (let c = 0; c < cols - 1; c++) {
        const cl = c === 0 ? cols - 2 : c - 1, cr = c === cols - 2 ? 0 : c + 1, vi = r * rs + c * cs, v = req[vi];
        const s4 = req[ru * rs + c * cs] + req[rd * rs + c * cs] + req[r * rs + cl * cs] + req[r * rs + cr * cs];
        if (v === 0 && s4 === 0) continue;
        m[vi] = Math.max(v, 0.36 * v + 0.16 * s4);
      }
    }
  }
  for (let r = r0; r <= r1; r++) m[r * rs + (cols - 1) * cs] = m[r * rs];   // seam twins move together
}

/* ---------- keeping her inside: the throat, the gullet and the stomach at rest shape (their squeezes are the walls' business) ----------
   gutDepth(x, y, z, tt) -> how far (x,y,z) is inside the union of the funnel bottom, the gullet, the passage through the second mouth
   and the stomach, at rest shape less its folds (negative: outside); the inward direction is left in GD.n.
   herContain(tt): after the frame's pose, swing any limb, the tail, an ear or a lock that pokes out of that space back in, root to tip,
   about its own joint (a pure function of the current pose, so seek-safe). pitAnim calls it first thing in the creature pass. */
const GD = { n: new V() }, THROAT_FLOOR = -3.36, GUL_IN = GUL_R * (1 - 0.105), CARDIA_R = 0.44;
function gutDepth(x, y, z, tt) {
  let best = -1e9, nx = 0, ny = 0, nz = 0;
  const shut = tt < T_GULP - 0.1;                                         // the throat is shut under the funnel until the gulp: a floor
  if (tt < T_GULP + 1.2 && y > -3.62 && y < 0) {                         // the bottom of the funnel
    const dx = x - PIT.x, dz = z - PIT.z, h = Math.hypot(dx, dz) || 1e-6; let d = funnelR(y) - 0.07 - h;
    if (d > best) { best = d; nx = -dx / h; ny = 0; nz = -dz / h; }
    if (shut && y - THROAT_FLOOR < best) { best = y - THROAT_FLOOR; nx = 0; ny = 1; nz = 0; }
  }
  if (shut) { GD.n.set(nx, ny, nz); return best; }
  { const Cs = gullet.userData.centers, n = Cs.length; let k = 0, kd = 1e9;   // the gullet: nearest point of its centre line (open at both ends)
    for (let i = 0; i < n; i += 4) { const c = Cs[i], d2 = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d2 < kd) { kd = d2; k = i; } }
    for (let i = Math.max(0, k - 4); i <= Math.min(n - 1, k + 4); i++) { const c = Cs[i], d2 = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d2 < kd) { kd = d2; k = i; } }
    let px = Cs[k].x, py = Cs[k].y, pz = Cs[k].z, inside = k > 0 && k < n - 1;
    for (let s = -1; s <= 1; s += 2) { const k2 = k + s; if (k2 < 0 || k2 >= n) continue;
      const a = Cs[k], b = Cs[k2], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, h = ((x - a.x) * ex + (y - a.y) * ey + (z - a.z) * ez) / (ex * ex + ey * ey + ez * ez);
      if (h > 0) { const hh = Math.min(1, h); px = a.x + ex * hh; py = a.y + ey * hh; pz = a.z + ez * hh; inside = h < 1 || (k2 > 0 && k2 < n - 1); break; } }
    if (inside) { const dx = px - x, dy = py - y, dz = pz - z, l = Math.hypot(dx, dy, dz) || 1e-6, d = GUL_IN - l; if (d > best) { best = d; nx = dx / l; ny = dy / l; nz = dz / l; } }
  }
  if (tt > T_SPHINCTER - 0.6) {
    const clench = sm(T_CLENCH, T_CLENCH + 1.4, tt), a = STO_R.x * (1 - 0.2 * clench) - 0.05, b = STO_R.y * (1 - 0.12 * clench) - 0.05, c = STO_R.z * (1 - 0.2 * clench) - 0.05;
    const dx = x - STO.x, dy = y - STO.y, dz = z - STO.z, rho = Math.hypot(dx, dy, dz) || 1e-6, f = Math.sqrt((dx / a) ** 2 + (dy / b) ** 2 + (dz / c) ** 2) || 1e-6;
    const d = rho / f - rho;                                                // along the ray from the centre: wall minus here
    if (d > best) { best = d; const gx = dx / (a * a), gy = dy / (b * b), gz = dz / (c * c), l = Math.hypot(gx, gy, gz) || 1e-6; nx = -gx / l; ny = -gy / l; nz = -gz / l; }
    const h = Math.hypot(dx, dz) || 1e-6;                                   // the passage from the gullet's mouth down through the second mouth
    if (y > STO.y + 0.5 && y < STO_TOP.y + 0.55) { const dn = CARDIA_R - 0.05 - h; if (dn > best) { best = dn; nx = -dx / h; ny = 0; nz = -dz / h; } }
  }
  GD.n.set(nx, ny, nz); return best;
}
const _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _ho = new V(), _hp0 = new V(), _hn0 = new V(), _hv0 = new V(), _hv1 = new V();
/* swing bone (about its own origin) so the proxy capsule ends ids come inside by at least their radius + IN */
function swingIn(bone, ids, tt, maxA) {
  for (let it = 0; it < 3; it++) {
    let worst = 0;
    for (const i of ids) { const d0 = BP.defs[i], e = d0[10].matrixWorld.elements, lx = d0[4], ly = d0[5], lz = d0[6];   // the capsule's far end, as posed now
      const x = e[0] * lx + e[4] * ly + e[8] * lz + e[12], y = e[1] * lx + e[5] * ly + e[9] * lz + e[13], z = e[2] * lx + e[6] * ly + e[10] * lz + e[14], d = gutDepth(x, y, z, tt) - BP.r[i] - 0.012;
      if (d < worst) { worst = d; _hp0.set(x, y, z); _hn0.copy(GD.n); } }
    if (worst >= 0) return;
    bone.getWorldPosition(_ho);
    const v0 = _hv0.copy(_hp0).sub(_ho), v1 = _hv1.copy(_hp0).addScaledVector(_hn0, 0.004 - worst).sub(_ho);
    if (v0.lengthSq() < 1e-8 || v1.lengthSq() < 1e-8) return;
    _hq.setFromUnitVectors(v0.normalize(), v1.normalize()); const ang = 2 * Math.acos(clamp(_hq.w, -1, 1)); if (ang > maxA) _hq.slerp(_hq2.identity(), 1 - maxA / ang);
    const pq = bone.parent.getWorldQuaternion(_hq2);                         // world swing, back into the bone's local frame
    const wq = pq.clone().multiply(bone.quaternion); bone.quaternion.copy(pq.invert().multiply(_hq.multiply(wq)));
    bone.updateMatrixWorld(true);
  }
}
function herContain(tt) {
  if (escapeAt !== null || tt < T_IN - 0.3 || tt > T_BLACK + 0.2 || !char.visible) return;
  char.updateMatrixWorld(true);
  const ci = (...names) => names.map((nm) => BP.part.indexOf(nm));
  for (let it = 0; it < 3; it++) {                                        // her trunk and head: shift all of her back in (the squeeze can't move her bones)
    updateBodyProxy(); let worst = 0;
    for (const i of ci("hipsL", "hipsR", "chestL", "chestR", "neck", "head", "muzzle")) for (const E of [BP.a, BP.b]) {
      const d = gutDepth(E[i * 3], E[i * 3 + 1], E[i * 3 + 2], tt) - BP.r[i] - 0.012; if (d < worst) { worst = d; _hn0.copy(GD.n); } }
    if (worst >= 0) break;
    char.position.addScaledVector(_hn0, 0.004 - worst); char.updateMatrixWorld(true);
  }
  for (const [A, s] of [[R.armL, "L"], [R.armR, "R"]]) { swingIn(A.sh, ci("upperArm" + s, "foreArm" + s, "hand" + s), tt, 1.2); swingIn(A.el, ci("hand" + s, "thumb" + s), tt, 1.2); }
  for (const [L, s] of [[R.legL, "L"], [R.legR, "R"]]) { swingIn(L.hp, ci("thigh" + s, "shin" + s, "foot" + s), tt, 1.0); swingIn(L.kn, ci("shin" + s, "foot" + s), tt, 1.2); swingIn(L.ft, ci("foot" + s), tt, 0.8); }
  R.tail.forEach((b, i) => swingIn(b, ci(...R.tail.slice(i).map((_, k) => "tail" + (i + k))), tt, 0.8));
  R.ears.forEach((e) => swingIn(e, ci(e.userData.s < 0 ? "earL" : "earR"), tt, 0.8));
  R.hair.forEach((h, i) => swingIn(h, ci("hair" + i), tt, 0.8));
  updateBodyProxy();
}

/* ---------- the sphincters' lobes give way: each lobe (a scaled sphere in its ring, local x pointing out from the ring's axis) slides out
   along its spoke until no capsule of her is inside it (+ margin). Called after setSphincter, so it is a pure function of the pose. ---------- */
function lobesAvoid(g, margin) {
  if (BP.t === null) return;
  const gp = g.position, b = BP.box; if (gp.x < b[0] - 0.7 || gp.x > b[3] + 0.7 || gp.y < b[1] - 0.4 || gp.y > b[4] + 0.4 || gp.z < b[2] - 0.7 || gp.z > b[5] + 0.7) return;
  for (const m of g.children) {
    const a = m.userData.a, ux = Math.cos(a), uz = Math.sin(a), sx = m.scale.x, sy = m.scale.y, sz = m.scale.z;
    for (let it = 0; it < 3; it++) {
      const cx = gp.x + m.position.x, cy = gp.y + m.position.y, cz = gp.z + m.position.z; let need = 0;
      for (const C of BP.clusters) { if (Math.hypot(C.c.x - cx, C.c.y - cy, C.c.z - cz) > C.R + Math.max(sx, sy, sz) * 1.15 + margin) continue;
        for (let i = C.i0; i < C.i1; i++) {
          // the capsule axis in the lobe's unit-sphere frame: closest point to the centre
          const o = i * 3, toL = (x, y, z) => [((x - cx) * ux + (z - cz) * uz) / sx, (y - cy) / sy, (-(x - cx) * uz + (z - cz) * ux) / sz];
          const A = toL(BP.a[o], BP.a[o + 1], BP.a[o + 2]), B = toL(BP.b[o], BP.b[o + 1], BP.b[o + 2]);
          const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], h = clamp(-(A[0] * ex + A[1] * ey + A[2] * ez) / ((ex * ex + ey * ey + ez * ez) || 1e-9), 0, 1);
          const qx = A[0] + ex * h, qy = A[1] + ey * h, qz = A[2] + ez * h, dl = Math.hypot(qx, qy, qz) || 1e-6;
          const wx = qx * sx, wy = qy * sy, wz = qz * sz, dw = Math.hypot(wx, wy, wz), surf = dw / dl;   // world distance from the centre along that bearing, and to the surface there
          const gap = dw - surf * 1.12 - BP.r[i] - margin;                     // (the lobes bulge ~12% past the unit sphere)
          if (gap < 0) need = Math.max(need, -gap / Math.max(0.35, -qx / dl));   // the spoke has to carry the lobe this far out
        } }
      if (need <= 1e-4) break;
      m.position.x += ux * need; m.position.z += uz * need;
    }
  }
}

/* ---------- test hook (tools/clip_check.js): step the swallow at a scene time and hand over what the clip check measures ---------- */
window.__clip = {
  step: (tt, withCam = true) => {
    window.__st.setT(tt);
    const P = pose(tt); applyPose(P, tt);
    if (withCam) { const [p, l] = shotAt(tt, P); cam.position.copy(p); cam.lookAt(l); }
    const T = performance.now(); herContain(tt); const T1 = performance.now(); pitAnim(tt); const T2 = performance.now(); gutAnim(tt, 0); const T3 = performance.now();
    window.__clip.ms = { contain: T1 - T, pit: T2 - T1, gut: T3 - T2 };
    scene.updateMatrixWorld(true);
  },
  cpu: () => window.__clip.ms,
  get: () => ({ char, R, BP, herS, gulletUp, away, side, gulletCurve, STO, STO_R, STO_TOP, gullet, stomach, funnel: pitGroup.userData.funnel, pitGroup, cam, GUL_SEG, GUL_RAD, STO_W, STO_H, FUN_SEG, throatRing, cardiaRing }),
  proxy: () => updateBodyProxy(), sd: (x, y, z) => bodySD(x, y, z),
};
