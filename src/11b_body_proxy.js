/* ---------- her body proxy: capsules round the rig's bones (world space), for the flesh walls and the camera ----------
   API (all world space; cheap enough to call every frame):
     updateBodyProxy() -> BP    rebuild from the bones' current matrixWorld (~0.02 ms). The creature pass calls it after the frame's
                                pose and after herContain, so anything later in the frame (the camera) can just read BP; call it
                                yourself if you read it before pitAnim, or for a pose applied outside the frame.
     BP.n                       number of capsules (35); capsule i runs from BP.a[3i..] to BP.b[3i..] with radius BP.r[i]
                                (covers every vertex of the skinned mesh mapped to it, calibrated over the swallow; walls add their margin)
     BP.part[i]                 its name: hipsL/R, chestL/R, pouch, neck, head, muzzle, earL/R, hair0..3, upperArmL/R, foreArmL/R,
                                handL/R (palm to middle fingertip, follows the curl), thumbL/R, thighL/R, shinL/R, footL/R (boot), tail0..7
     BP.cl[i], BP.clusters[k]   bounding spheres per group: { c: V, R, i0, i1 } over capsules i0..i1-1
                                (0 torso, 1 head with ears and hair, 2/3 arms L/R, 4/5 legs L/R, 6 tail); BP.cc / BP.m are flat copies
     BP.box                     [minx, miny, minz, maxx, maxy, maxz] of the whole proxy
     BP.t                       the scene time it was last built for (null before the first build)
     bodySD(x, y, z) -> m       signed distance to the proxy surface (negative inside her)
     bodyPushOut(p: V, margin)  move p (in place) to outside every capsule + margin; returns how far it moved
     bodyRayExit(ox, oy, oz, dx, dy, dz, margin, maxEntry?, from?) -> t
                                along the unit ray O + tD, the farthest point where it leaves any capsule (inflated by margin) that it
                                enters before maxEntry; exits nearer than `from` are ignored (returns <= from then). A wall vertex at
                                O + ρD with ρ < t has some of her beyond it along that ray: it must move out to t.
     bodyHug, spreadPush, capsAcrossPlane, bodyRayExitList   the flesh-wall helpers the funnel, gullet and stomach use
     gutDepth(x, y, z, t)       how far a point is inside the throat / gullet / cardia / stomach at rest shape (GD.n: inward)
     herContain(t)              the pose post-pass that keeps all of her inside (pitAnim calls it first)
     lobesAvoid(ring, margin)   the sphincter lobes slide out of her way (gutAnim, after setSphincter) */
const BP = { n: 0, a: null, b: null, r: null, part: [], cl: null, clusters: [], box: [0, 0, 0, 0, 0, 0], t: null, defs: [] };
{
  const D = [];   // [bone, ax, ay, az, bx, by, bz, r, part, cluster, boneB (b is in its frame; default bone)]
  // (round 11: the offsets were measured on the v33 bones; 08f's proportion pass stretched some bones' frames (PROPX.S), and the head's
  // capsules shrink with its run-time scale: the offsets through its matrixWorld, the radius here)
  const pst = (bone, a) => { const k = PROPX.S.get(bone); return k ? [a[0] * k.x, a[1] * k.y, a[2] * k.z] : a; };
  let hset = null; const inHead = (bone) => { if (!hset) { hset = new Set(); R.head.traverse((o) => hset.add(o)); } return hset.has(bone); };
  const cap = (bone, a, b, r, part, cl, boneB) => { const k = PROPX.S.get(bone); D.push([bone, ...pst(bone, a), ...pst(boneB || bone, b), r * (inHead(bone) ? PROP.head : k ? Math.max(k.x, k.z) : 1), part, cl, boneB || bone]); };
  for (const s of [-1, 1]) cap(R.pelvis, [s * 0.07, -0.07, -0.005], [s * 0.065, 0.12, 0.02], 0.165, s < 0 ? "hipsL" : "hipsR", 0);
  for (const s of [-1, 1]) cap(R.spine, [s * 0.065, 0.06, 0.015], [s * 0.055, 0.4, -0.005], 0.13, s < 0 ? "chestL" : "chestR", 0);
  cap(R.pouch, [0, -0.03, 0.033], [0, -0.08, 0.033], 0.085, "pouch", 0);
  cap(R.neck, [0, 0, 0], [0, 0.07, 0], 0.072, "neck", 0);
  cap(R.head, [0, 0.13, -0.02], [0, 0.09, 0.05], 0.14, "head", 1);
  cap(R.mouth, [0, -0.045, 0.07], [0, -0.045, 0.13], 0.06, "muzzle", 1);
  R.ears.forEach((e) => { const s = e.userData.s;   // the PS1 ears are flat five-sided blades, a little taller and wider than the sculpted ones
    if (FOPT.ear !== "D") { const a = earTip(s, 0.2), b = earTip(s, 0.78); cap(e, [a.x, a.y, a.z], [b.x, b.y, b.z], EARO.W * (LOOK.ps1 ? 1.05 : 1.0), s < 0 ? "earL" : "earR", 1); return; }   // (round 17: the round ear, along its own spine)
    if (LOOK.ps1) cap(e, [s * 0.004, 0.022, -0.004], [s * 0.01, 0.148, -0.004], 0.058, s < 0 ? "earL" : "earR", 1); else cap(e, [s * 0.017, 0.03, 0], [s * 0.02, 0.13, 0], 0.05, s < 0 ? "earL" : "earR", 1); });
  [[[-0.035, -0.012, 0.02], [0.035, -0.012, 0.02]], [[-0.02, -0.035, -0.012], [-0.02, -0.08, -0.012]], [[0.02, -0.035, -0.012], [0.02, -0.08, -0.012]], [[-0.075, -0.07, 0.005], [0.075, -0.07, 0.005]]]
    .forEach(([a, b], i) => cap(R.hair[i], a, b, 0.045, "hair" + i, 1));
  for (const [A, sfx, k] of [[R.armL, "L", 2], [R.armR, "R", 3]]) {
    cap(A.sh, [0, 0.03, 0], [0, -ARM_UP / PROP.arm + 0.01, 0], 0.082, "upperArm" + sfx, k);
    cap(A.el, [0, 0, 0], [0, -ARM_LO / PROP.arm + 0.01, 0], 0.05, "foreArm" + sfx, k);
    cap(A.hand, [0, -0.02, 0.003], [0, -0.03, 0], 0.066, "hand" + sfx, k, A.fingers[1][1]);   // palm to the middle fingertip: follows the curl
    cap(A.thumb[0], [0, 0, 0], [0, -0.03, 0], 0.022, "thumb" + sfx, k, A.thumb[1]);
  }
  for (const [L, sfx, k] of [[R.legL, "L", 4], [R.legR, "R", 5]]) {
    cap(L.hp, [0, -0.02, 0], [0, -0.4, 0], 0.138, "thigh" + sfx, k);
    cap(L.kn, [0, -0.02, 0], [0, -0.4, 0], 0.088, "shin" + sfx, k);
    cap(L.ft, [0, -0.01, -0.035], [0, -0.01, 0.125], 0.075, "foot" + sfx, k);
  }
  R.tail.forEach((b, i) => cap(b, [0, 0, 0], [0, i < R.tail.length - 1 ? -0.072 : -0.17, 0], i === 0 ? 0.068 : 0.06, "tail" + i, 6));
  D.sort((x, y) => x[9] - y[9]);
  BP.defs = D; BP.n = D.length; BP.a = new Float32Array(BP.n * 3); BP.b = new Float32Array(BP.n * 3); BP.r = new Float32Array(BP.n); BP.cl = new Uint8Array(BP.n);
  /* PS1 set: the low-poly flesh walls bridge straight between far fewer vertices, so each chord sags inside the arc the detailed wall
     follows; the capsules carry that sag (and the chunkier mitten hands, boots and hair of the PS1 mesh) as extra radius */
  const P1_PAD = 0, P1_ADD = { head: 0.02, handL: 0.008, handR: 0.008, chestL: 0.008, chestR: 0.008, footL: 0.004, footR: 0.004 };
  D.forEach((d, i) => { BP.r[i] = LOOK.ps1 ? d[7] + P1_PAD + (P1_ADD[d[8]] || 0) : d[7]; BP.part[i] = d[8]; BP.cl[i] = d[9]; });
  BP.r0 = Float32Array.from(BP.r); BP.sqI = D.map((d, i) => /^chest/.test(d[8]) ? [i, "s"] : /^hips/.test(d[8]) ? [i, "p"] : null).filter(Boolean);   // (the trunk's capsules shrink with the squash, 11_apply_pose SQZ)
  for (let k = 0; k <= 6; k++) { let i0 = BP.n, i1 = 0; D.forEach((d, i) => { if (d[9] === k) { i0 = Math.min(i0, i); i1 = Math.max(i1, i + 1); } }); BP.clusters.push({ c: new V(), R: 0, i0, i1 }); }
  BP.cc = new Float32Array(BP.clusters.length * 4); BP.m = new Float32Array(BP.n * 4); BP.ci0 = BP.clusters.map((C) => C.i0); BP.ci1 = BP.clusters.map((C) => C.i1); BP.nc = BP.clusters.length;
  /* the gullet's wrap (bodyRayExitList) lies a few mm off the proxy: the parts whose mesh is not wholly inside its capsule (the ear tips, the boots,
     the tail's fur, the chest strap's tabs) get that much more there */
  const WALL_PAD = { earL: LOOK.ps1 ? 0.046 : 0.034, earR: LOOK.ps1 ? 0.046 : 0.034, chestL: 0.02, chestR: 0.02, thighL: 0.016, thighR: 0.016, footL: LOOK.ps1 ? 0.022 : 0.016, footR: LOOK.ps1 ? 0.022 : 0.016 }; BP.wp = new Float32Array(BP.n); BP.part.forEach((nm, i) => { BP.wp[i] = WALL_PAD[nm] || (nm.startsWith("tail") ? 0.04 : 0); }); BP.sp = new Float32Array(BP.n); BP.part.forEach((nm, i) => { BP.sp[i] = nm.startsWith("tail") ? 0.065 : /^hand[LR]$/.test(nm) ? 0.03 : 0; });   // (fix18: the detailed stomach's pads: the tail's fur (0.065: under peri's clench the 0.04 the gullet uses still let its chords cut the tail by her, 77.25), the claws past the hand caps, 62.05)
}
let _gsqReady = false, GSQ_RAW = false;   // (12a6 sets _gsqReady once its gullet squash exists; GSQ_RAW: build her proxy unsquashed (11a's braids, then rebuilt))
const hyp3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const _bpv = new V(), WALL_SLACK = 0.2;   // a wall only goes round parts of her that start within its rest shape + this
function updateBodyProxy() {
  char.updateMatrixWorld(true);
  const RB = BP.rb || (BP.rb = new Float32Array(BP.n)); RB.set(BP.r0); for (const [i, k] of BP.sqI) RB[i] = BP.r0[i] * (1 - 0.85 * SQZ[k]);
  const A = BP.a, B = BP.b, box = BP.box; box[0] = box[1] = box[2] = 1e9; box[3] = box[4] = box[5] = -1e9;
  BP.defs.forEach((d, i) => {
    const o = i * 3;
    for (const [arr, x, y, z, bn] of [[A, d[1], d[2], d[3], d[0]], [B, d[4], d[5], d[6], d[10]]]) {
      const e = bn.matrixWorld.elements; arr[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; arr[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; arr[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  });
  if (_gsqReady && GSQ_T !== null) gsqRawStore(GSQ_T, A, B, RB, BP.n);   // (round 18 r6 review, gul18, peri only: her capsules unsquashed, for the gullet's drape, 12a6)
  if (BP_SKINON && _gsqReady && GSQ_T !== null && !GSQ_RAW) { const SK = BP.sk || (BP.sk = new Float32Array(BP.n));   // (r20 clamp18, snaptrap-gul-skin: the gullet wall's tight proxy, her drawn body squashed, 12a6 gsqTight)
    for (let i = 0; i < BP.n; i++) { const f = BP_SKFIT[BP.part[i]]; SK[i] = f ? Math.min(RB[i] + BP.wp[i], f + BP_SKPAD) : RB[i] + BP.wp[i]; }
    BP.tight = gsqTight(GSQ_T, A, B, SK, BP.n); }
  if (!(_gsqReady && GSQ_T !== null && !GSQ_RAW && gsqCaps(GSQ_T, A, B, BP.r, RB, BP.n))) BP.r.set(RB);
  BP.raw = GSQ_RAW && _gsqReady && GSQ_T !== null && gsqAt(GSQ_T).n > 0;   // (unsquashed while a ring is on her: applyPose rebuilds it after her secondary motion)   // (round 14b, 12a6: a gullet ring squeezes her capsules as it squeezes her drawn body)
  BP.defs.forEach((d, i) => {
    const o = i * 3, r = BP.r[i];
    for (let k = 0; k < 3; k++) { box[k] = Math.min(box[k], A[o + k] - r, B[o + k] - r); box[k + 3] = Math.max(box[k + 3], A[o + k] + r, B[o + k] + r); }
  });
  for (const C of BP.clusters) {                                        // a bounding sphere per group: centre of the endpoints, radius to the farthest cap
    C.c.set(0, 0, 0); for (let i = C.i0; i < C.i1; i++) { C.c.x += A[i * 3] + B[i * 3]; C.c.y += A[i * 3 + 1] + B[i * 3 + 1]; C.c.z += A[i * 3 + 2] + B[i * 3 + 2]; }
    C.c.multiplyScalar(0.5 / (C.i1 - C.i0)); let R0 = 0;
    for (let i = C.i0; i < C.i1; i++) R0 = Math.max(R0, _bpv.fromArray(A, i * 3).distanceTo(C.c) + BP.r[i], _bpv.fromArray(B, i * 3).distanceTo(C.c) + BP.r[i]);
    C.R = R0;
  }
  const CC = BP.cc, M = BP.m;                                             // flat copies for the hot loops: cluster spheres, capsule mid + bound
  BP.clusters.forEach((C, k) => { CC[k * 4] = C.c.x; CC[k * 4 + 1] = C.c.y; CC[k * 4 + 2] = C.c.z; CC[k * 4 + 3] = C.R; });
  for (let i = 0, o = 0; i < BP.n; i++, o += 3) { const hx = (B[o] - A[o]) / 2, hy = (B[o + 1] - A[o + 1]) / 2, hz = (B[o + 2] - A[o + 2]) / 2;
    M[i * 4] = A[o] + hx; M[i * 4 + 1] = A[o + 1] + hy; M[i * 4 + 2] = A[o + 2] + hz; M[i * 4 + 3] = Math.sqrt(hx * hx + hy * hy + hz * hz) + BP.r[i]; }
  try { BP.t = t; } catch (e) { BP.t = null; }
  return BP;
}
/* distance from (x,y,z) to capsule i's axis, and the closest axis point into _bpq */
const _bpq = new V();
function capAxisDist(i, x, y, z) {
  const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az;
  const px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
  const qx = ax + bx * h, qy = ay + by * h, qz = az + bz * h; _bpq.x = qx; _bpq.y = qy; _bpq.z = qz;
  return Math.sqrt((x - qx) * (x - qx) + (y - qy) * (y - qy) + (z - qz) * (z - qz));
}
/* is (x,y,z) within `pad` of capsule i's bounding sphere? */
const capNear = (i, x, y, z, pad) => { const M = BP.m, o = i * 4, dx = x - M[o], dy = y - M[o + 1], dz = z - M[o + 2], R0 = M[o + 3] + pad; return dx * dx + dy * dy + dz * dz < R0 * R0; };
const clNear = (k, x, y, z, pad) => { const C = BP.cc, o = k * 4, dx = x - C[o], dy = y - C[o + 1], dz = z - C[o + 2], R0 = C[o + 3] + pad; return dx * dx + dy * dy + dz * dz < R0 * R0; };
function bodySD(x, y, z) {
  // (perf, lab18: the same arithmetic as capAxisDist, inline; a group is skipped on its squared distance where that decision is certain,
  //  and on the exact old test, hypot - R > m, in a thin band round the edge: the same result, bit for bit)
  let m = 1e9; const A = BP.a, B = BP.b, RR = BP.r, CL = BP.clusters, MM = BP.m;
  for (let k = 0, nk = CL.length; k < nk; k++) { const C = CL[k], c = C.c, ex = x - c.x, ey = y - c.y, ez = z - c.z, lim = m + C.R;
    if (lim > 1e-6) { const s2 = ex * ex + ey * ey + ez * ez, l2 = lim * lim; if (s2 > l2 * 1.000001) continue; if (s2 >= l2 * 0.999999 && Math.hypot(ex, ey, ez) - C.R > m) continue; }
    else if (Math.hypot(ex, ey, ez) - C.R > m) continue;
    for (let i = C.i0; i < C.i1; i++) { const q4 = i * 4, fx = x - MM[q4], fy = y - MM[q4 + 1], fz = z - MM[q4 + 2], T = m + MM[q4 + 3] + 1e-4; if (T < 0 || fx * fx + fy * fy + fz * fz > T * T) continue;   // (r19 perf: its bounding sphere (float32, so 0.1 mm to spare) cannot come nearer than m)
      const o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az;
      const px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; let h = bb > 1e-12 ? (px * bx + py * by + pz * bz) / bb : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
      const qx = ax + bx * h, qy = ay + by * h, qz = az + bz * h;
      m = Math.min(m, Math.sqrt((x - qx) * (x - qx) + (y - qy) * (y - qy) + (z - qz) * (z - qz)) - RR[i]); } }
  return m;
}
function bodyPushOut(p, margin) {
  let moved = 0;
  for (let it = 0; it < 3; it++) {
    let any = false;
    for (let k = 0; k < BP.nc; k++) { if (!clNear(k, p.x, p.y, p.z, margin)) continue;
      for (let i = BP.ci0[k]; i < BP.ci1[k]; i++) { if (!capNear(i, p.x, p.y, p.z, margin)) continue;
        const R0 = BP.r[i] + margin, d = capAxisDist(i, p.x, p.y, p.z); if (d >= R0 || d < 1e-6) continue;
        const f = R0 / d, nx = _bpq.x + (p.x - _bpq.x) * f, ny = _bpq.y + (p.y - _bpq.y) * f, nz = _bpq.z + (p.z - _bpq.z) * f;
        moved += R0 - d; p.x = nx; p.y = ny; p.z = nz; any = true; } }
    if (!any) break;
  }
  return moved;
}
/* where the ray O + tD (|D| = 1) enters and leaves capsule i inflated to radius R0: returns the exit (-1 if it misses), entry in _bpE.v */
const _bpE = { v: 0 };
function capRayExit(i, ox, oy, oz, dx, dy, dz, R0, A = BP.a, B = BP.b) {
  const o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2];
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
function bodyRayExit(ox, oy, oz, dx, dy, dz, margin, maxEntry = 1e9, from = 0, pad = 0, tpad = 0) {   // (tpad, fix18: the tail's fur pad alone, for the detailed stomach)   // exits nearer than `from` are of no interest (returns <= from then); pad: x WALL_PAD (round 11: the PS1 stomach)
  let best = from; const CC = BP.cc, M = BP.m, WP = BP.wp;
  for (let k = 0; k < BP.nc; k++) {
    const cx = CC[k * 4] - ox, cy = CC[k * 4 + 1] - oy, cz = CC[k * 4 + 2] - oz, along = cx * dx + cy * dy + cz * dz, R0 = CC[k * 4 + 3] + margin + 0.05 * pad;
    if (along + R0 <= best || along - R0 > maxEntry) continue;               // all of it nearer than what we have, or all of it beyond
    if (cx * cx + cy * cy + cz * cz - along * along > R0 * R0) continue;     // the ray passes wide of the group
    for (let i = BP.ci0[k]; i < BP.ci1[k]; i++) {
      const pw = pad * WP[i] + (pad ? 0 : tpad * BP.sp[i]), mx = M[i * 4] - ox, my = M[i * 4 + 1] - oy, mz = M[i * 4 + 2] - oz, al = mx * dx + my * dy + mz * dz, R1 = M[i * 4 + 3] + margin + pw;
      if (al + R1 <= best || mx * mx + my * my + mz * mz - al * al > R1 * R1) continue;
      const e = capRayExit(i, ox, oy, oz, dx, dy, dz, BP.r[i] + margin + pw); if (e > best && _bpE.v < maxEntry) best = e;
    }
  }
  return best;
}
/* the same for a short list of capsules (those that cross the plane a wall ring lies in: rays in that plane can only meet those) */
const BP_LIST = new Int32Array(64);
function capsAcrossPlane(px, py, pz, nx, ny, nz, pad) {
  let n = 0; const A = BP.a, B = BP.b;
  for (let i = 0, o = 0; i < BP.n; i++, o += 3) {
    const da = (A[o] - px) * nx + (A[o + 1] - py) * ny + (A[o + 2] - pz) * nz, db = (B[o] - px) * nx + (B[o + 1] - py) * ny + (B[o + 2] - pz) * nz, R0 = BP.r[i] + pad;
    if (Math.min(da, db) <= R0 && Math.max(da, db) >= -R0) BP_LIST[n++] = i;
  }
  return n;
}
/* (r20 clamp18, snaptrap-gul-skin: the gullet wall's exits off her drawn surface. Measured, 39 s, both models: her proxy plus its wall pad stood
   25-45 mm out from her drawn body on her tail, thighs and feet, 15-25 on her hands and chest (the proxy is fat for her own collisions), so the wall
   could never lie on her. Per part, her drawn extent off the capsule's axis (about its p97, the larger of the two models) + BP_SKPAD; it only ever
   lowers the radius. 12a6 gsqTight then maps it through the squash as the shader draws her. 12a sets BP_SKUSE round the gullet's exits only.
   Off by default: hug under the peak PS1 63 -> 94 %, but the wall then copies her limbs' motion, jitter within shots p99 3.0 -> 5.8, docs/r19_clamp.md) */
const BP_SKINON = (() => { try { return localStorage.getItem("snaptrap-gul-skin") === "on"; } catch (e) { return false; } })(), BP_SKPAD = 0.005;
const BP_SKFIT = { thighL: 0.135, thighR: 0.135, shinL: 0.08, shinR: 0.08, footL: 0.08, footR: 0.08, handL: 0.066, handR: 0.066, chestL: 0.11, chestR: 0.112, earL: 0.095, earR: 0.095,
  tail0: 0.07, tail1: 0.07, tail2: 0.075, tail3: 0.072, tail4: 0.068, tail5: 0.068, tail6: 0.068, tail7: 0.068 };
let BP_SKUSE = false;
function bodyRayExitList(n, ox, oy, oz, dx, dy, dz, margin, maxEntry, from = 0) {
  if (BP_SKUSE && BP.tight && BP.tight.n) { let best = from; const T = BP.tight, TM = T.m;   // (r20 clamp18: off her squashed, drawn body: each listed capsule's short pieces)
    for (let k = 0; k < n; k++) { const i = BP_LIST[k]; for (let j = T.s[i]; j < T.s[i + 1]; j++) {
      const mx = TM[j * 4] - ox, my = TM[j * 4 + 1] - oy, mz = TM[j * 4 + 2] - oz, al = mx * dx + my * dy + mz * dz, R1 = TM[j * 4 + 3] + margin;
      if (al + R1 <= best || mx * mx + my * my + mz * mz - al * al > R1 * R1) continue;
      const e = capRayExit(j, ox, oy, oz, dx, dy, dz, T.r[j] + margin, T.a, T.b); if (e > best && _bpE.v < maxEntry) best = e; } }
    return best; }
  let best = from; const M = BP.m;
  for (let k = 0; k < n; k++) { const i = BP_LIST[k];
    const mx = M[i * 4] - ox, my = M[i * 4 + 1] - oy, mz = M[i * 4 + 2] - oz, al = mx * dx + my * dy + mz * dz, R1 = M[i * 4 + 3] + margin + BP.wp[i];
    if (al + R1 <= best || mx * mx + my * my + mz * mz - al * al > R1 * R1) continue;
    const e = capRayExit(i, ox, oy, oz, dx, dy, dz, BP.r[i] + margin + BP.wp[i]); if (e > best && _bpE.v < maxEntry) best = e;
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
  let best = reach, bi = -1; const M = BP.m, x = p.x, y = p.y, z = p.z;
  for (let k = 0; k < BP.nc; k++) { if (!clNear(k, x, y, z, margin + best)) continue;
    for (let i = BP.ci0[k]; i < BP.ci1[k]; i++) {
      const o = i * 4, ex = x - M[o], ey = y - M[o + 1], ez = z - M[o + 2], R0 = M[o + 3] + margin + best; if (ex * ex + ey * ey + ez * ez >= R0 * R0) continue;   // can't beat the best so far
      const d = capAxisDist(i, x, y, z) - BP.r[i] - margin; if (d < best) { best = d; bi = i; } } }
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
/* the same, as rounded domes: every vertex goes out as far as the largest of its neighbours' pushes eased off with a smooth kernel
   ((1 - x^2)^2: flat on top, flat at the foot) over a reach that grows with the push, past a plateau of `plat` cells (the low-poly walls
   need the largest ask within one shown cell, so their chords clear her). A push on one spoke used to leave a cone (a needle of flesh
   pulled out from the wall); now it is a soft bulge. rowH: metres between rows; colW[r]: metres between columns on row r.
   Writes m in place over rows r0 - reach .. r1 + reach; returns that span in SP. */
const SP = { a: 0, b: 0 }, SP_SRC = [];
function softSpread(m, rows, rs, cols, cs, r0, r1, rowH, colW, plat) {
  const per = cols - 1, src = SP_SRC; let n = 0, pmax = 0;
  r0 = Math.max(0, r0); r1 = Math.min(rows - 1, r1);
  for (let r = r0; r <= r1; r++) for (let c = 0; c < per; c++) { const p = m[r * rs + c * cs]; if (p > 1e-5) { src[n++] = r; src[n++] = c; src[n++] = p; if (p > pmax) pmax = p; } }
  const reach = (p, r) => 0.02 + 0.9 * p, rr = Math.ceil(reach(pmax) / rowH) + plat;
  const a = Math.max(0, r0 - rr), b = Math.min(rows - 1, r1 + rr);
  for (let q = 0; q < n; q += 3) {
    const sr = src[q], sc = src[q + 1], p = src[q + 2], R = reach(p, sr), iR2 = 1 / (R * R), nr = Math.ceil(R / rowH) + plat;
    for (let r = Math.max(0, sr - nr); r <= Math.min(rows - 1, sr + nr); r++) {
      const dr = Math.max(0, Math.abs(r - sr) - plat) * rowH, cw = colW[r] || colW[0], nc = Math.min(per >> 1, Math.ceil(R / cw) + plat);
      if (dr >= R) continue;
      for (let d = -nc; d <= nc; d++) { const dc = Math.max(0, Math.abs(d) - plat) * cw, x2 = (dr * dr + dc * dc) * iR2; if (x2 >= 1) continue;
        const k = 1 - x2, v = p * k * k, vi = r * rs + ((sc + d + per) % per) * cs; if (v > m[vi]) m[vi] = v; }
    }
  }
  for (let r = a; r <= b; r++) m[r * rs + per * cs] = m[r * rs];             // seam twins move together
  SP.a = a; SP.b = b; return SP;
}

/* ---------- keeping her inside: the throat, the gullet and the stomach at rest shape (their squeezes are the walls' business) ----------
   gutDepth(x, y, z, tt) -> how far (x,y,z) is inside the union of the funnel bottom, the gullet, the passage through the second mouth
   and the stomach, at rest shape less its folds (negative: outside); the inward direction is left in GD.n.
   herContain(tt): after the frame's pose, swing any limb, the tail, an ear or a lock that pokes out of that space back in, root to tip,
   about its own joint (a pure function of the current pose, so seek-safe). pitAnim calls it first thing in the creature pass. */
const GD_RUN = 45;   // (r12: gutDepth's gullet search window round her station, in centre-line points)
const GD = { n: new V(), kt: null, kc: -1 }, THROAT_FLOOR = -3.36, THR_OPEN = 0.2, FLOOR_DROP = 1.0, GUL_IN = GUL_R * (1 - 0.105), CARDIA_R = 0.44;
const GD_XT = 0.6;   // (end20: how far past the cardia the gullet's axis is carried on, in the stomach; gutDepth)
let GD_NOXT = false;   // (fix18: set while her tail is swung in: it ignores the tube carried on past the cardia, gutDepth)
function gutDepth(x, y, z, tt) {
  let best = -1e9, nx = 0, ny = 0, nz = 0;
  /* the throat is shut under the funnel until the gulp: a floor. It opens over THR_OPEN s (it used to vanish in one frame at T_GULP - 0.1,
     the gullet switching in on the same frame: what herContain swung her legs against changed in a frame, and both hips snapped ~60 deg):
     the floor sinks FLOOR_DROP m while the gullet's tube grows in from nothing to its rest radius */
  const fo = sm(T_GULP - 0.1 - THR_OPEN, T_GULP - 0.1, tt), shut = fo <= 0, floorY = THROAT_FLOOR - FLOOR_DROP * fo;
  if (tt < T_THROAT + THROAT_X + 1.2 && y > -3.62 && y < 0) {                         // the bottom of the funnel
    const dx = x - PIT.x, dz = z - PIT.z, h = Math.hypot(dx, dz) || 1e-6; let d = funnelR(y) - 0.07 - h;
    if (d > best) { best = d; nx = -dx / h; ny = 0; nz = -dz / h; }
    if (shut && y - THROAT_FLOOR < best) { best = y - THROAT_FLOOR; nx = 0; ny = 1; nz = 0; }
  }
  if (shut) { GD.n.set(nx, ny, nz); return best; }
  const gIn = fo >= 1 ? GUL_IN : GUL_IN - (1 - fo) * (GUL_IN + 0.1);
  { const Cs = gullet.userData.centers, n = Cs.length; let k = 0, kd = 1e9;   // the gullet: nearest point of its centre line (open at both ends)
    // r12: only along her own run of the tube (her station +- GD_RUN points, ~2 m): a hand reaching out ~0.5 m from the axis near the coil's
    // last turn was as near the run above it (48.72: the push flipped from up to down between frames and her arm jumped 36 cm)
    if (GD.kt !== tt) { GD.kt = tt; GD.kc = tt > T_GULP - 0.3 && tt < T_FALL + 0.5 ? Math.round(clamp(herM(tt) / GUL_LEN, 0, 1) * (n - 1)) : -1; }
    const i0 = GD.kc < 0 ? 0 : Math.max(0, GD.kc - GD_RUN), i1 = GD.kc < 0 ? n - 1 : Math.min(n - 1, GD.kc + GD_RUN); k = i0;
    for (let i = i0; i <= i1; i += 4) { const c = Cs[i], d2 = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d2 < kd) { kd = d2; k = i; } }
    for (let i = Math.max(i0, k - 4); i <= Math.min(i1, k + 4); i++) { const c = Cs[i], d2 = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d2 < kd) { kd = d2; k = i; } }
    let px = Cs[k].x, py = Cs[k].y, pz = Cs[k].z, inside = k > 0 && k < n - 1, xt = 0;
    if (GUL_PERI) { let bd = kd;   // (r7, peri: the nearer of the two segments at k, not the first one the point projects onto: that one stood 2.5 cm off for her head and the push came and went (27.5))
      for (let s = -1; s <= 1; s += 2) { const k2 = k + s; if (k2 < 0 || k2 >= n) continue;
        const a = Cs[k], b = Cs[k2], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, h = ((x - a.x) * ex + (y - a.y) * ey + (z - a.z) * ez) / (ex * ex + ey * ey + ez * ez);
        if (h <= 0) continue; const hh = Math.min(1, h), qx = a.x + ex * hh, qy = a.y + ey * hh, qz = a.z + ez * hh, d2 = (qx - x) ** 2 + (qy - y) ** 2 + (qz - z) ** 2;
        if (d2 < bd) { bd = d2; px = qx; py = qy; pz = qz; inside = h < 1 || (k2 > 0 && k2 < n - 1); } } }
    else
    for (let s = -1; s <= 1; s += 2) { const k2 = k + s; if (k2 < 0 || k2 >= n) continue;
      const a = Cs[k], b = Cs[k2], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, h = ((x - a.x) * ex + (y - a.y) * ey + (z - a.z) * ez) / (ex * ex + ey * ey + ez * ez);
      if (h > 0) { const hh = Math.min(1, h); px = a.x + ex * hh; py = a.y + ey * hh; pz = a.z + ez * hh; inside = h < 1 || (k2 > 0 && k2 < n - 1); break; } }
    /* fix18 (lab18), in the stomach: past the tube's open end at the cardia a point was simply not in the tube any more, so its depth jumped
       (a hand reaching up past the end, 56.23: -0.14 -> -0.74 m in 2 cm, and the arm swung in after it). There its axis is carried on.
       Her tail alone (GD_NOXT) sees a round cap there instead: the carried-on tube held it 30-38 cm out above the stomach's roof, 50.9-55.15
       (a finite tube for all of her swung her feet, 48.9-49.5) */
    if (!inside && FIX18 && tt > T_SPHINCTER - 0.6 && k === n - 1) { const a = Cs[n - 2], b = Cs[n - 1], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, h = ((x - b.x) * ex + (y - b.y) * ey + (z - b.z) * ez) / (ex * ex + ey * ey + ez * ez);
      /* end20: once she is wholly in the stomach (T_FALL + 0.5) the carried-on axis closes GD_XT m past the cardia (its depth falls off 1:1
         past that: no step). It ran on for ever, out over the chamber's roof: pinned at the wall under it (the everter sequence, 99.6 /
         100.15) her head, 0.3 m outside the rest chamber, read as nearer that tube than the chamber, and the trunk push threw all of her
         0.54 m UP for 6-8 frames, twice */
      if (h >= 0) { if (GD_NOXT) { px = b.x; py = b.y; pz = b.z; } else { px = b.x + ex * h; py = b.y + ey * h; pz = b.z + ez * h; } inside = true; if (END20 && tt > T_FALL + 0.5) xt = Math.max(0, h * Math.hypot(ex, ey, ez) - GD_XT); } }
    if (inside) { const dx = px - x, dy = py - y, dz = pz - z, l = Math.hypot(dx, dy, dz) || 1e-6, d = gIn - l - xt; if (d > best) { best = d; nx = dx / l; ny = dy / l; nz = dz / l; } }
  }
  if (fo < 1 && tt < T_GULP && y - floorY < best) { best = y - floorY; nx = 0; ny = 1; nz = 0; }   // (the sinking floor caps the union)
  if (tt > T_SPHINCTER - 0.6) {
    const clench = sm(T_CLENCH, tsto(T_CLENCH, 1.4), tt), a = STO_R.x * (1 - STO_CX * clench) - 0.05, b = STO_R.y * (1 - STO_CY * clench) - 0.05, c = STO_R.z * (1 - STO_CX * clench) - 0.05;
    const dx = x - STO.x, dy = y - STO.y, dz = z - STO.z, rho = Math.hypot(dx, dy, dz) || 1e-6, f = Math.sqrt((dx / a) ** 2 + (dy / b) ** 2 + (dz / c) ** 2) || 1e-6;
    const d = rho / f - rho;                                                // along the ray from the centre: wall minus here
    if (d > best) { best = d; const gx = dx / (a * a), gy = dy / (b * b), gz = dz / (c * c), l = Math.hypot(gx, gy, gz) || 1e-6; nx = -gx / l; ny = -gy / l; nz = -gz / l; }
    const h = Math.hypot(dx, dz) || 1e-6;                                   // the passage from the gullet's mouth down through the second mouth
    if (y > STO.y + 0.5 && y < STO_TOP.y + 0.55) { const dn = CARDIA_R - 0.05 - h; if (dn > best) { best = dn; nx = -dx / h; ny = 0; nz = -dz / h; } }
  }
  GD.n.set(nx, ny, nz); return best;
}
const HC_STO_MAX = 0.18;   // (lab19: the stomach push, at most this in all a frame)
const _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _ho = new V(), _hp0 = new V(), _hn0 = new V(), _hn1 = new V(), _hv0 = new V(), _hv1 = new V();
/* swing bone (about its own origin) so the proxy capsule ends ids come inside by at least their radius + IN */
function swingIn(bone, ids, tt, maxA, yMax = 1e9, pad = 0) {   // (pad: open20, extra clearance for parts wider than their capsule)
  for (let it = 0; it < 3; it++) {
    let worst = 0;
    for (const i of ids) { const d0 = BP.defs[i], e = d0[10].matrixWorld.elements, lx = d0[4], ly = d0[5], lz = d0[6];   // the capsule's far end, as posed now
      const x = e[0] * lx + e[4] * ly + e[8] * lz + e[12], y = e[1] * lx + e[5] * ly + e[9] * lz + e[13], z = e[2] * lx + e[6] * ly + e[10] * lz + e[14]; if (y > yMax) continue;
      const d = gutDepth(x, y, z, tt) - BP.r[i] - 0.012 - pad;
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
/* fix18 (lab18): a hand outside the gut is reached back in: its point is moved in along the wall's normal and the arm is solved to it by the
   two-bone IK with the elbow on its circle nearest the posed elbow (armIK's hint is the hinge axis: the posed hinge where the arm is
   straight), so with the hand just at the wall it is the posed arm.
   No change while the hand is inside */
const _hrH = new V(), _hrE = new V(), _hrS = new V(), _hrD = new V(), _hrU = new V(), _hrX = new V(), _hrQ = new THREE.Quaternion();
function handReachIn(A, tt, rad) {
  A.hand.getWorldPosition(_hrH); const d = gutDepth(_hrH.x, _hrH.y, _hrH.z, tt) - rad; if (d >= 0) return;
  const sh = A.sh.getWorldPosition(_hrS); _hrD.copy(_hrH).sub(sh).normalize();                         // (the posed arm's own line)
  A.el.getWorldPosition(_hrU).sub(sh); _hrU.addScaledVector(_hrD, -_hrU.dot(_hrD)); const lu = _hrU.length();   // (its elbow's side of that line;
  A.sh.getWorldQuaternion(_hrQ); _hrX.set(0, 0, -1).applyQuaternion(_hrQ);                                  //  the side a bend would take where it is near straight)
  const tg = _hrH.addScaledVector(GD.n, 0.004 - d), dT = _hrD.copy(tg).sub(sh).normalize(), wu = sst(lu / 0.06);
  if (lu > 1e-6) _hrU.multiplyScalar(wu / lu); else _hrU.set(0, 0, 0); _hrU.addScaledVector(_hrX, 1 - wu);
  _hrE.crossVectors(dT, _hrU); if (_hrE.lengthSq() < 1e-10) { A.el.getWorldQuaternion(_hrQ); _hrE.set(1, 0, 0).applyQuaternion(_hrQ); }   // (armIK's hint is the hinge: the elbow then lies on that side)
  armIK(A, tg, _hrE); A.sh.updateMatrixWorld(true);
}
/* fix18 (lab18): the same for a foot: moved in along the wall's normal and the leg solved to it by legIK, the knee put on its circle nearest the
   posed knee (legIK's hint is the way the knee points), so a foot just at the wall keeps the posed leg */
const _frF = new V(), _frK = new V(), _frH = new V(), _frD = new V(), _frZ = new V(), _frQ = new THREE.Quaternion();
function footReachIn(L, tt, rad) {
  L.ft.getWorldPosition(_frF); const d = gutDepth(_frF.x, _frF.y, _frF.z, tt) - rad; if (d >= 0) return;
  const hp = L.hp.getWorldPosition(_frH); _frD.copy(_frF).sub(hp).normalize();                       // (the posed leg's own line)
  L.kn.getWorldPosition(_frK).sub(hp); _frK.addScaledVector(_frD, -_frK.dot(_frD)); const lk = _frK.length();   // (its knee's side of that line: the way it points;
  L.hp.getWorldQuaternion(_frQ); _frZ.set(0, 0, 1).applyQuaternion(_frQ);                                  //  the thigh's front where the leg is near straight)
  const tg = _frF.addScaledVector(GD.n, 0.004 - d), dT = _frD.copy(tg).sub(hp).normalize(), wk = sst(lk / 0.08);
  if (lk > 1e-6) _frK.multiplyScalar(wk / lk); else _frK.set(0, 0, 0); _frK.addScaledVector(_frZ, 1 - wk);
  legIK(L, tg, _frK); L.hp.updateMatrixWorld(true);
}
/* round 18 r7 (peri, the gullet, before the cardia): the swing as the penetration-weighted mean of what every point needs (each point's own
   rotation onto the wall, axis x angle, weighted by its soft depth^2, HC_SOFT, as herContain's push): the hard swing took the deepest point
   only, and as it changed (or its shortest arc flipped) her shoulder swung 1.35 rad in one frame and her hand jumped 0.55 m (26.99) */
const _sgW = new V(), _sgA = new V();
function swingInSoft(bone, ids, tt, maxA, yMax = 1e9, tol = 0) {
  for (let it = 0; it < 3; it++) {
    let ws = 0; _sgW.set(0, 0, 0); bone.getWorldPosition(_ho);
    for (const i of ids) { const d0 = BP.defs[i], e = d0[10].matrixWorld.elements, lx = d0[4], ly = d0[5], lz = d0[6];
      const x = e[0] * lx + e[4] * ly + e[8] * lz + e[12], y = e[1] * lx + e[5] * ly + e[9] * lz + e[13], z = e[2] * lx + e[6] * ly + e[10] * lz + e[14]; if (y > yMax) continue;
      const d = gutDepth(x, y, z, tt) - BP.r[i] - 0.012 + tol, p = d <= -HC_SOFT ? -d : d < HC_SOFT ? (HC_SOFT - d) * (HC_SOFT - d) / (4 * HC_SOFT) : 0; if (p <= 0) continue;
      const v0 = _hv0.set(x, y, z).sub(_ho), v1 = _hv1.set(x, y, z).addScaledVector(GD.n, p).sub(_ho); if (v0.lengthSq() < 1e-8 || v1.lengthSq() < 1e-8) continue;
      v0.normalize(); v1.normalize(); _sgA.crossVectors(v0, v1); const sn = _sgA.length(), ang = Math.atan2(sn, v0.dot(v1)); if (sn < 1e-9) continue;
      _sgW.addScaledVector(_sgA, p * p * ang / sn); ws += p * p; }
    if (ws <= 0) return;
    _sgW.multiplyScalar(1 / ws); const ang = _sgW.length(); if (ang < 1e-6) return;
    _hq.setFromAxisAngle(_sgA.copy(_sgW).multiplyScalar(1 / ang), Math.min(ang, maxA));
    const pq = bone.parent.getWorldQuaternion(_hq2), wq = pq.clone().multiply(bone.quaternion); bone.quaternion.copy(pq.invert().multiply(_hq.multiply(wq)));
    bone.updateMatrixWorld(true);
  }
}
const PERI_ARMTOL = 0, swingG = (tt) => (GUL_PERI && tt < T_CARDIA ? swingInSoft : swingIn);
/* (round 11) the knee's own swing through the cardia passage (T_FALL - 1.5 .. + 0.3): none. Its swing (about any axis, x3 iterations, to the rest-shape depth, which flips at
   the cardia seam from frame to frame) fought the knee hinge: the knee flicked 0 <-> 2.5 rad every other frame from 49.8 to 49.95 s (in v33.2
   too), and with the longer shin the half-folded foot went up through the wall (49.9, -337 mm). The hip and foot swings keep her legs in */
/* sph18b ("Grip: slam" only): through the chew and the exit her legs come through the ring at its height, out past the passage this depth
   models (0.55 m out at 49.5): the hip's and foot's swings could not bring them in, and one frame in a while their 3 passes found a big swing
   and the leg popped up 0.6-0.8 m for that frame (49.57). There, no swing: her legs as posed */
const LEG_SWING = (tt) => (EXIT_X > 0 && tt > T_SPHINCTER - 0.6 && tt < T_FALL + 0.3 ? 0 : 1);
const HC_SOFT = 0.02;   // (r7, peri: herContain's push grows in over 2 cm either side of the limit (quadratic, then linear), not on at the limit: her root jerked 20-40 mm a frame as points crossed it)
const KN_SWING = (tt) => (tt > T_EXIT - 1.5 && tt < T_FALL + 0.3 ? 0 : 1.2);   // (only through the cardia passage; the old 1.2 elsewhere. sph18b: from T_EXIT, the old drop: under slam the passage is EXIT_X longer and the knee flicked up 0.8 m at 49.57)
function herContain(tt) {
  if (escapeAt === null && tt >= T_HANG - 0.2 && tt < T_IN - 0.3 && char.visible) {   // hanging in the maw: her legs and tail kick inside the funnel, not through its wall
    char.updateMatrixWorld(true); const ci = (...names) => names.map((nm) => BP.part.indexOf(nm)), c0 = char.position.clone();
    for (let it = 0; it < 3; it++) {                                      // her trunk and head off the wall (what is below the lip of it)
      updateBodyProxy(); let worst = 0;
      for (const i of ci("hipsL", "hipsR", "chestL", "chestR", "pouch", "neck", "head", "muzzle")) for (const E of [BP.a, BP.b]) { if (E[i * 3 + 1] > -0.05) continue;
        const d = gutDepth(E[i * 3], E[i * 3 + 1], E[i * 3 + 2], tt) - BP.r[i] - 0.012; if (d < worst) { worst = d; _hn0.copy(GD.n); } }
      if (worst >= 0) break;
      char.position.addScaledVector(_hn0, 0.004 - worst); char.updateMatrixWorld(true);
    }
    ROOTDBG.hc = char.position.clone().sub(c0).toArray();
    const k = sm(T_HANG - 0.2, T_HANG + 0.1, tt);                        // (the swings come in over 0.3 s, not all at once at T_HANG: the right shoulder was swung 33 deg in one frame)
    for (const [L, s] of [[R.legL, "L"], [R.legR, "R"]]) { swingIn(L.hp, ci("thigh" + s, "shin" + s, "foot" + s), tt, 1.0 * k, -0.05); swingIn(L.kn, ci("shin" + s, "foot" + s), tt, 1.2 * k, -0.05); swingIn(L.ft, ci("foot" + s), tt, 0.8 * k, -0.05); }
    GD_NOXT = FIX18; R.tail.forEach((b, i) => swingIn(b, ci(...R.tail.slice(i).map((_, j) => "tail" + (i + j))), tt, 0.8 * k, -0.05)); GD_NOXT = false;
    for (const [A, s] of [[R.armL, "L"], [R.armR, "R"]]) { swingIn(A.sh, ci("upperArm" + s, "foreArm" + s), tt, 1.0 * k, -0.05); swingIn(A.el, ci("hand" + s, "thumb" + s), tt, 1.0 * k, -0.05); }
    if (OPEN20) { updateBodyProxy(); for (const [L, s] of [[R.legL, "L"], [R.legR, "R"]]) { swingIn(L.hp, ci("thigh" + s, "shin" + s, "foot" + s), tt, 1.0 * k, -0.05, 0.05); swingIn(L.kn, ci("shin" + s, "foot" + s), tt, 1.2 * k, -0.05, 0.05); swingIn(L.ft, ci("foot" + s), tt, 0.8 * k, -0.05, 0.05); }
      for (const [A, s] of [[R.armL, "L"], [R.armR, "R"]]) { swingIn(A.sh, ci("upperArm" + s, "foreArm" + s), tt, 1.0 * k, -0.05, tt > T_POP + 0.1 ? 0.02 : 0); swingIn(A.el, ci("hand" + s, "thumb" + s), tt, 1.0 * k, -0.05, tt > T_POP + 0.1 ? 0.06 : 0); } }   // (open20, clip_check 12-24 s: one pass left a kicked foot 52 mm and a hand 45 mm through the funnel wall for a step or three; a second pass takes up what the first one's limit left)
    updateBodyProxy(); return;
  }
  if (escapeAt !== null || tt < T_IN - 0.3 || tt > T_HER_END || !char.visible) return;   // (fix18: T_HER_END, 01_core)
  char.updateMatrixWorld(true);
  const ci = (...names) => names.map((nm) => BP.part.indexOf(nm));
  // (gul18 r2, wrack only, the gullet only: the push's direction blends toward the depth^2-weighted mean of every penetrating point's normal, so
  //  it no longer flips when the deepest point changes (her trunk jumped 50+ mm in a frame); in 1 - sm(T_CARDIA, T_SPHINCTER - 0.8) out before
  //  the stomach, so bold, classic and the stomach's shots run the old push unchanged)
  const rawP = GUL_PERI && _gsqReady, rawP0 = GSQ_RAW; if (rawP) GSQ_RAW = true;   // (r7, peri: her trunk is held in by her unsquashed body: the squash only draws her in toward the axis, and through the fit it moved as the push moved her (the push and her head's cap flipped together, 3 cm a frame, 27.53))
  const wS = GUL_WRACK || GUL_PERI ? sm(T_IN - 0.3, T_IN + 0.2, tt) * (1 - sm(T_CARDIA, T_SPHINCTER - 0.8, tt)) : 0;
  const pin = herPinAt && tt > T_FALL ? herPinAt(tt) : null, pg = pin && pin.w > 0 ? PIN_GIVE * clamp(pin.w, 0, 1) : 0;   // (r19: pinned to the stomach wall by ev19's everter, her trunk lies back into the wall's give (10b herPinned))
  /* lab19 (round 19, qa19 #27): pinned in the narrow top of the stomach no place held all of her (her head 0.4 m out one side, her chest out
     the other once her head was in): each pass pushed whichever point was deepest, and on alternate frames she ended 0.5 m apart. In the
     stomach she is pushed once a pass along the depth-weighted mean of every point's push (a balance, continuous in t), at most HC_STO_MAX
     in all. What is left is for her pose (10b herPinned fits her lean to the wall) */
  const hcSto = LAB19 && tt > T_FALL && wS <= 0; let hcTot = 0;
  for (let it = 0; it < 3; it++) {                                        // her trunk and head: shift all of her back in (the squeeze can't move her bones)
    if (hcSto) { updateBodyProxy(); _hn1.set(0, 0, 0); let ws = 0, wd = 0;
      for (const i of ci("hipsL", "hipsR", "chestL", "chestR", "neck", "head", "muzzle")) for (const E of [BP.a, BP.b]) {
        const d = gutDepth(E[i * 3], E[i * 3 + 1], E[i * 3 + 2], tt) - BP.r[i] - 0.012 + pg; if (d < 0) { _hn1.addScaledVector(GD.n, -d * d * d); ws += d * d; wd += -d * d * d; } }
      if (ws <= 0 || hcTot >= HC_STO_MAX) break;
      const l = _hn1.length(); if (l < 1e-9) break; const step = Math.min(l / ws, HC_STO_MAX - hcTot); hcTot += step;
      char.position.addScaledVector(_hn1, step / l); char.updateMatrixWorld(true); continue; }
    updateBodyProxy(); let worst = 0, ws = 0;
    if (wS > 0) _hn1.set(0, 0, 0);
    for (const i of ci("hipsL", "hipsR", "chestL", "chestR", "neck", "head", "muzzle")) for (const E of [BP.a, BP.b]) {
      const d = gutDepth(E[i * 3], E[i * 3 + 1], E[i * 3 + 2], tt) - BP.r[i] - 0.012 + pg; if (d < worst) { worst = d; _hn0.copy(GD.n); }
      if (GUL_PERI && wS > 0) { const p = d <= -HC_SOFT ? -d : d < HC_SOFT ? (HC_SOFT - d) * (HC_SOFT - d) / (4 * HC_SOFT) : 0; if (p > 0) { _hn1.addScaledVector(GD.n, p * p * p); ws += p * p; } }
      else if (wS > 0 && d < 0) { _hn1.addScaledVector(GD.n, d * d); ws += d * d; } }
    if (worst >= 0 && !(GUL_PERI && wS > 0 && ws > 0)) break;
    if (GUL_PERI && wS > 0 && ws > 0) { char.position.addScaledVector(_hn0, Math.max(0, -worst) * (1 - wS)).addScaledVector(_hn1, wS / ws); char.updateMatrixWorld(true); continue; }   // (r7, peri: the push is the penetration-weighted mean of every point's own push (sum d^3 n / sum d^2), a smooth function of her pose: the hard worst point flipped between head, hips and chest and shook her 2-4 cm a frame)
    if (wS > 0 && ws > 0) { _hn1.multiplyScalar(1 / ws); _hn0.multiplyScalar(1 - wS).addScaledVector(_hn1, wS); const l = _hn0.length(); if (l > 1e-9) _hn0.multiplyScalar(1 / l); }
    char.position.addScaledVector(_hn0, -worst + 0.004 * (1 - wS + wS * sm(0, 0.004, -worst))); char.updateMatrixWorld(true);
  }
  const sw = swingG(tt);   // (r7, peri: the soft swing through the gullet)
  const aT = sw === swingInSoft ? PERI_ARMTOL : 0;   // (r7, peri: her arms may press the soft wall out (the drape follows her fine body out): swung across the tube they point straight at the wall, and holding them inside it swung them up or down, whichever way the push fell, a frame at a time (26.99))
  /* fix18 (lab18), in the stomach: a hand outside is brought in by the arm IK (handReachIn), not by swinging the shoulder and the elbow about
     the deepest point. Those swings folded the arm whichever way was shortest, and as her hand punched round outside the clenched wall
     ("Pounding" 58.14-58.99, "It lets her go" 56.2-57.0) that way flipped: the elbow went -0.81 -> -1.87 -> -0.30 rad in two frames and her
     hand jumped 0.3-0.7 m. The shoulder's swing then keeps only the upper arm and forearm in */
  const hr = FIX18 ? sm(T_IN - 0.3, T_IN, tt) : 0;   // (eased in: the swings and the reach disagree, and switching in a frame stepped her elbow 0.3 m, 46.5)
  for (const [A, s] of [[R.armL, "L"], [R.armR, "R"]]) {
    const q0 = hr > 0 && hr < 1 ? A.sh.quaternion.clone() : null, e0 = A.el.rotation.x;
    if (hr < 1) { sw(A.sh, ci("upperArm" + s, "foreArm" + s, "hand" + s), tt, 1.2, 1e9, aT); sw(A.el, ci("hand" + s, "thumb" + s), tt, 1.2, 1e9, aT); }
    if (hr <= 0) continue;
    const qs = q0 && A.sh.quaternion.clone(), es = A.el.rotation.x;
    if (q0) { A.sh.quaternion.copy(q0); A.el.rotation.x = e0; A.sh.updateMatrixWorld(true); }
    handReachIn(A, tt, BP.r[ci("hand" + s)[0]] + 0.012);
    if (q0) { A.sh.quaternion.copy(qs.slerp(A.sh.quaternion, hr)); A.el.rotation.x = lerp(es, A.el.rotation.x, hr); A.sh.updateMatrixWorld(true); } }
  /* fix18 (lab18): with the hip swung at all (lw > 0), a foot outside is reached back in by the leg IK (footReachIn), not by swinging the hip
     and the knee about the deepest point: in the gullet ("Dragged down", 19.85) that swing flipped, her hip 0.8 rad and her knee 1.39 -> 1.96
     in one frame, and her foot jumped 0.65 m. Eased in from the gullet's start (T_IN - 0.3 .. T_IN) */
  { const lw = LEG_SWING(tt), fr0 = FIX18 && lw > 0 ? sm(T_IN - 0.3, T_IN, tt) : 0;
    /* fix18 (lab18): while her legs are not swung (sphincter to fall) a foot out past the stomach's chamber (its rest ellipsoid, eased in
       from 0.9 to 1.3 of it: from 0.95 to 1.1 it stepped a foot 11 cm at 56.23) is brought in too: peri's longer passage left one 39 cm out up through the roof by the cardia at 54.45. In the
       stomach the dangling feet are left as keyed (brought in there they stepped 10-27 cm) */
        for (const [L, s] of [[R.legL, "L"], [R.legR, "R"]]) {
      let fr = fr0; if (FIX18 && lw <= 0) { L.ft.getWorldPosition(_frF); fr = sm(0.9, 1.3, Math.sqrt(((_frF.x - STO.x) / STO_R.x) ** 2 + ((_frF.y - STO.y) / STO_R.y) ** 2 + ((_frF.z - STO.z) / STO_R.z) ** 2)); }
      const q0 = fr > 0 && fr < 1 ? L.hp.quaternion.clone() : null, k0 = L.kn.rotation.x;
      if (fr < 1) { sw(L.hp, ci("thigh" + s, "shin" + s, "foot" + s), tt, 1.0 * lw); (LAB19 ? swingInSoft : sw)(L.kn, ci("shin" + s, "foot" + s), tt, KN_SWING(tt)); }
      /* (lab19, r21: the knee's hard swing (deepest point) flipped as her shin met the stomach's wall: 0.48 -> 0.81 -> 0.47 rad in 4 frames at 59.14. The soft, depth-weighted swing) */
      if (fr > 0) { const qs = q0 && L.hp.quaternion.clone(), ks = L.kn.rotation.x;
        if (q0) { L.hp.quaternion.copy(q0); L.kn.rotation.x = k0; L.hp.updateMatrixWorld(true); }
        if (!(LAB19 && LEGHOLD19 && SECG.on && tt < T_SPHINCTER - 1.4)) footReachIn(L, tt, BP.r[ci("foot" + s)[0]] + 0.012);   // (lab19, under clamp18's leg hold: her legs are held tucked (10 gulLegHold) and the wall holds them; reached in every frame against the moving wall they reversed 6 mm a frame, p99, which the held wall copied)
        if (q0) { L.hp.quaternion.copy(qs.slerp(L.hp.quaternion, fr)); L.kn.rotation.x = lerp(ks, L.kn.rotation.x, fr); L.hp.updateMatrixWorld(true); } }
      sw(L.ft, ci("foot" + s), tt, 0.8 * lw); } }
  GD_NOXT = FIX18; R.tail.forEach((b, i) => sw(b, ci(...R.tail.slice(i).map((_, k) => "tail" + (i + k))), tt, 0.8)); GD_NOXT = false; if (END20) end20TailSide(tt); tailCalm2(tt);
  /* end20: in the stomach the wall has the last word. The calm above eases the tail towards this frame's swing-in, so when her body is thrown it lagged
     and stayed out through the wall (ps1: up to 336 mm at 106.3 .. 106.7). Swing it in once more from the calmed pose (near last frame's, so the same one
     of the wall's two answers), and the calm remembers the contained pose */
  if (END20) tailRate(tt);
  if (END20 && (TC2.sto || TR.hit)) { R.tail[0].updateMatrixWorld(true); GD_NOXT = FIX18; R.tail.forEach((b, i) => sw(b, ci(...R.tail.slice(i).map((_, k) => "tail" + (i + k))), tt, 0.8)); GD_NOXT = false; tailCalm2Keep(); tailRateKeep(); R.tail[0].updateMatrixWorld(true); }
  R.ears.forEach((e) => sw(e, ci(e.userData.s < 0 ? "earL" : "earR"), tt, 0.8));
  R.hair.forEach((h, i) => sw(h, ci("hair" + i), tt, 0.8));
  if (rawP) GSQ_RAW = rawP0;
  armCalm(tt);   // (end20, 11a)
  { const fb = END20 && tt > T_EVS1 - 0.2 && tt < T_CLENCH + 0.4 ? 0.035 * sm(T_EVS1 - 0.2, T_EVS1 + 0.1, tt) * (1 - sm(T_CLENCH + 0.1, T_CLENCH + 0.4, tt)) : 0;   // (between the everter sequence and the clench she beats at the wall, and her fingers went 17 mm into it at each blow (119.9): her hand is kept that much further in there)
    if (END20 && (AC.hit || fb > 0)) { for (const [A, s] of [[R.armL, "L"], [R.armR, "R"]]) handReachIn(A, tt, BP.r[ci("hand" + s)[0]] + 0.012 + fb); armCalmKeep(); } }   // (held to the rate, a hand can be left outside the wall (her fingers 17 mm out at 119.9): reached back in, and the calm remembers it)
  updateBodyProxy();
}

/* ---------- the sphincters' lobes give way: each lobe (a scaled sphere in its ring, local x pointing out from the ring's axis) is squeezed
   thinner along its spoke, its outer edge kept where it is (on the wall: 07d), until no capsule of her is inside it (+ margin), nor the
   lens (`lens`, optional: kept LOBE_LENS clear); only if even the thinnest lobe (SPH_SX0) is not clear does it slide out along its spoke.
   Called after setSphincter, so it is a pure function of the pose, the wall and the lens. ---------- */
const LOBE_LENS = 0.12, _lbQ = new THREE.Quaternion(), _lbV = new V(), _lbA = new Float32Array(3);
const _lbTA = [0, 0, 0], _lbTB = [0, 0, 0];
function lobesAvoid(g, margin, lens) {
  if (BP.t === null) return;
  const gp = g.position, b = BP.box, qi = _lbQ.copy(g.quaternion).invert(),     // (the ring's own frame: the cardia's lies across the gullet's mouth)
    loc = (x, y, z) => { _lbV.set(x - gp.x, y - gp.y, z - gp.z).applyQuaternion(qi); _lbA[0] = _lbV.x; _lbA[1] = _lbV.y; _lbA[2] = _lbV.z; return _lbA; }, near = !(gp.x < b[0] - 0.7 || gp.x > b[3] + 0.7 || gp.y < b[1] - 0.4 || gp.y > b[4] + 0.4 || gp.z < b[2] - 0.7 || gp.z > b[5] + 0.7);
  const lensNear = lens && lens.distanceTo(gp) < 0.9; if (!near && !lensNear) return;
  g.updateMatrixWorld();
  for (const m of g.children) {
    const a = m.userData.a, ux = Math.cos(a), uz = Math.sin(a), sy = m.scale.y, sz = m.scale.z, sx0 = m.scale.x, R0 = Math.max(sx0, sy, sz) * 1.15 + margin;
    const x0 = m.position.x, z0 = m.position.z, c0 = Math.hypot(x0, z0), outer = c0 + 1.06 * sx0;
    const worst = (sx, off, f = 1) => {                                            // the deepest any of her (or the lens) is inside the lobe at radial semi-axis sx, slid `off` out
      const c = outer - 1.06 * sx + off, cx = ux * c, cy = m.position.y, cz = uz * c; let w = 0;
      g.localToWorld(_lbV.set(cx, cy, cz)); const wx = _lbV.x, wy = _lbV.y, wz = _lbV.z;
      const fy = sy * f, fz = sz * f, toL = (X, Y, Z, O) => { const L = loc(X, Y, Z), x = L[0], y = L[1], z = L[2]; O[0] = ((x - cx) * ux + (z - cz) * uz) / sx; O[1] = (y - cy) / fy; O[2] = (-(x - cx) * uz + (z - cz) * ux) / fz; return O; };   // (r19 perf: into scratch, not a new array a call)
      const seg = (A, B, r) => {                                            // a segment of radius r, in the lobe's unit-sphere frame: closest point to the centre
        const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], h = clamp(-(A[0] * ex + A[1] * ey + A[2] * ez) / ((ex * ex + ey * ey + ez * ez) || 1e-9), 0, 1);
        const qx = A[0] + ex * h, qy = A[1] + ey * h, qz = A[2] + ez * h, dl = Math.hypot(qx, qy, qz) || 1e-6;
        const dw = Math.hypot(qx * sx, qy * fy, qz * fz), gap = dw - (dw / dl) * 1.12 - r - margin;   // world distance from the centre, less the surface there (the lobes bulge ~12% past the unit sphere)
        if (gap < w) w = gap;
      };
      if (near) for (const C of BP.clusters) { if (Math.hypot(C.c.x - wx, C.c.y - wy, C.c.z - wz) > C.R + R0) continue;
        for (let i = C.i0; i < C.i1; i++) { const o = i * 3; seg(toL(BP.a[o], BP.a[o + 1], BP.a[o + 2], _lbTA), toL(BP.b[o], BP.b[o + 1], BP.b[o + 2], _lbTB), BP.r[i] + BP.wp[i]); } }   // (+ the pads the walls use: ear tips, tail fur, the strap tabs reach past the capsules)
      if (lensNear) { const L = toL(lens.x, lens.y, lens.z, _lbTA); seg(L, L, LOBE_LENS); }
      return w;
    };
    if (worst(sx0, 0) >= 0) continue;
    let sx = SPH_SX0, off = 0, fs = 1;
    if (worst(SPH_SX0, 0) >= 0) { let lo = SPH_SX0, hi = sx0; for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; if (worst(mid, 0) >= 0) lo = mid; else hi = mid; } sx = lo; }   // as thick as it can be and still clear
    else { let lo = 0.04, hi = 1; for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (worst(sx, 0, mid) < 0) hi = mid; else lo = mid; } fs = lo; }   // no room even squeezed thin: it shrinks into the wall where it is (it used to slide out through the wall, up to 0.24 m)
    const c = outer - 1.06 * sx + off; m.scale.x = sx; m.position.x = ux * c; m.position.z = uz * c;
    if (fs < 1) { m.scale.y = sy * fs * 0.55; m.scale.z = sz * fs * 0.7; }
    else if (sx < sx0) { const f = Math.max(0.55, Math.sqrt(sx / sx0)); m.scale.y = sy * f; m.scale.z = sz * Math.max(0.7, f); }   // (squeezed thin, a pad is lower and narrower too: a thin disc still reached her)
  }
}

/* ---------- test hook (tools/clip_check.js): step the swallow at a scene time and hand over what the clip check measures ---------- */
window.__clip = {
  step: (tt, withCam = true) => {
    window.__st.setT(tt);
    const P = pose(herT(tt)); applyPose(P, herT(tt));
    if (escapeAt === null && tt >= T_SNAP + 0.3) char.visible = tt < T_HER_END;   // (as the frame loop sets it (17_game): from T_BLACK + 0.2 she is not drawn. The hook
    //  left her as the last rendered frame had, and measured her undrawn, parked pose 0.3 m through the stomach wall, 83.6-83.95)
    if (withCam) { const [p, l] = shotAt(tt, P); cam.position.copy(p); cam.lookAt(l); }
    const T1 = performance.now(); pitAnim(tt); const T2 = performance.now(); gutAnim(tt, 0); const T3 = performance.now();
    window.__clip.ms = { pit: T2 - T1, gut: T3 - T2 };
    scene.updateMatrixWorld(true);
  },
  cpu: () => window.__clip.ms,
  get: () => ({ char, R, BP, herS, gulletUp, away, side, gulletCurve, STO, STO_R, STO_TOP, gullet, stomach, funnel: pitGroup.userData.funnel, pitGroup, cam, GUL_SEG, GUL_RAD, STO_W, STO_H, FUN_SEG, throatRing, cardiaRing }),
  proxy: () => updateBodyProxy(), sd: (x, y, z) => bodySD(x, y, z),
  squash: (P) => _gsqReady && GSQ_T !== null ? gsqWarpArray(P, GSQ_T) : 0,   // (round 14b: her CPU-skinned vertices through 12a6's gullet squash, as the shader draws them)
};
