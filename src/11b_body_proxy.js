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
const _bpv = new V();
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
/* the far exit of the ray O + tD (|D| = 1) from capsule i inflated to radius R0, or -1 if it misses */
function capRayExit(i, ox, oy, oz, dx, dy, dz, R0) {
  const A = BP.a, B = BP.b, o = i * 3, ax = A[o], ay = A[o + 1], az = A[o + 2];
  const bax = B[o] - ax, bay = B[o + 1] - ay, baz = B[o + 2] - az, oax = ox - ax, oay = oy - ay, oaz = oz - az;
  const baba = bax * bax + bay * bay + baz * baz, bard = bax * dx + bay * dy + baz * dz, baoa = bax * oax + bay * oay + baz * oaz, rdoa = dx * oax + dy * oay + dz * oaz, oaoa = oax * oax + oay * oay + oaz * oaz;
  let ex = -1;
  const a = baba - bard * bard;
  if (a > 1e-9) { const b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - R0 * R0 * baba, h = b * b - a * c;
    if (h < 0) return -1;                                                 // misses the infinite cylinder: misses the caps too
    const t2 = (-b + Math.sqrt(h)) / a, yy = baoa + t2 * bard; if (yy > 0 && yy < baba) ex = t2; }
  for (const [cx, cy, cz] of [[oax, oay, oaz], [ox - B[o], oy - B[o + 1], oz - B[o + 2]]]) {
    const b = dx * cx + dy * cy + dz * cz, c = cx * cx + cy * cy + cz * cz - R0 * R0, h = b * b - c; if (h >= 0) ex = Math.max(ex, -b + Math.sqrt(h));
  }
  return ex;
}
function bodyRayExit(ox, oy, oz, dx, dy, dz, margin) {
  let best = 0;
  for (const C of BP.clusters) {
    const cx = C.c.x - ox, cy = C.c.y - oy, cz = C.c.z - oz, along = cx * dx + cy * dy + cz * dz, R0 = C.R + margin;
    if (along + R0 <= best) continue;                                       // all of it nearer than what we already have
    const perp2 = cx * cx + cy * cy + cz * cz - along * along; if (perp2 > R0 * R0) continue;
    for (let i = C.i0; i < C.i1; i++) { const e = capRayExit(i, ox, oy, oz, dx, dy, dz, BP.r[i] + margin); if (e > best) best = e; }
  }
  return best;
}
/* the farthest any of her can reach from O (for skipping wall vertices that are certainly clear) */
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
   col 0); only rows r0..r1 (already widened by iters) are touched. req keeps each vertex's own requirement: nothing ends up less pushed. */
function spreadPush(m, req, rows, rs, cols, cs, r0, r1, iters) {
  r0 = Math.max(0, r0); r1 = Math.min(rows - 1, r1);
  for (let it = 0; it < iters; it++) {
    for (let r = r0; r <= r1; r++) for (let c = 0; c < cols - 1; c++) req[r * rs + c * cs] = m[r * rs + c * cs];   // req doubles as the read buffer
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

/* ---------- test hook (tools/clip_check.js): step the swallow at a scene time and hand over what the clip check measures ---------- */
window.__clip = {
  step: (tt, withCam = true) => {
    window.__st.setT(tt);
    const P = pose(tt); applyPose(P, tt);
    if (withCam) { const [p, l] = shotAt(tt, P); cam.position.copy(p); cam.lookAt(l); }
    pitAnim(tt); gutAnim(tt, 0); scene.updateMatrixWorld(true);
  },
  get: () => ({ char, R, BP, gullet, stomach, funnel: pitGroup.userData.funnel, pitGroup, cam, GUL_SEG, GUL_RAD, STO_W, STO_H, FUN_SEG, throatRing, cardiaRing }),
  proxy: () => updateBodyProxy(),
};
