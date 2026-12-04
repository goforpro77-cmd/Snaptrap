const wp = (o) => o.getWorldPosition(new V());
function vineTargets() {
  return {
    ankleL: [wp(R.legL.ankle), wp(R.legL.kn)], ankleR: [wp(R.legR.ankle), wp(R.legR.kn)],
    wristL: [wp(R.armL.hand).lerp(wp(R.armL.el), 0.3), wp(R.armL.el)],
    waist: [wp(R.pelvis), wp(R.spine)],
  };
}
/* ---------- vines: verlet ropes ----------
   Each vine is ROPE_N points, root pinned in the pit. While it reaches, the tip is flown kinematically along the strike arc and the body
   trails it with momentum (the whip). On contact the last ROPE_W points wind onto a helix around the limb and cinch tight; the free span goes
   from slack to taut. Cut / torn / escaped: the span parts at the coil, the root side snaps back and reels in, the severed coil falls off her.
   Fixed 120 Hz steps from scene time; collisions: the clearing floor, the lip torus, the funnel wall, capsules around her limbs.
   Seek-safe: a jump in time (or going backwards) resets every rope to its analytic shape and pre-rolls it. */
const ROPE_N = 30, ROPE_W = 10, ROPE_H = 1 / 120, ROPE_IT = 10, GRAV = 9.81;
function makeRope(n) { return { n, p: new Float32Array(n * 3), o: new Float32Array(n * 3), tg: new Float32Array(n * 3), tg0: new Float32Array(n * 3), pin: new Float32Array(n), rest: new Float32Array(n), link: new Uint8Array(n), rr: new Float32Array(n), skipCap: new Uint8Array(n), on: false }; }
vines.forEach((v) => { v.rope = makeRope(ROPE_N); });
whipVine.userData.rope = makeRope(22);
let ropeT = null, ropeAcc = 0, ropeKey = "";
const _ra = new V(), _vrb = new V(), _rc = new V(), _rd = new V();
const LIP_R = RIM + 0.05, LIP_Y0 = 0.03, LIP_TUBE = 0.11;
const funnelYAt = (r) => { for (let i = 0; i < PROF.length - 1; i++) { const [r0, y0] = PROF[i], [r1, y1] = PROF[i + 1]; if (r >= r0 && r <= r1) return lerp(y0, y1, (r - r0) / (r1 - r0)); } return r < PROF[0][0] ? PROF[0][1] : 0; };
/* the ground as a height field: the clearing floor, the lip ring, the inside of the funnel */
function groundH(x, z) {
  const r = Math.hypot(x - PIT.x, z - PIT.z), dl = r - LIP_R;
  let h = r >= RIM - 0.02 ? 0 : funnelYAt(r);
  if (Math.abs(dl) < LIP_TUBE) h = Math.max(h, LIP_Y0 + Math.sqrt(LIP_TUBE * LIP_TUBE - dl * dl));
  return Math.max(h, logTop(x, z));
}
function collidePoint(R3, k, rr, caps) {
  let x = R3.p[k * 3], y = R3.p[k * 3 + 1], z = R3.p[k * 3 + 2];
  const dx = x - PIT.x, dz = z - PIT.z, r = Math.hypot(dx, dz) || 1e-6;
  // the lip: a torus around the hole
  { const cx = PIT.x + dx / r * LIP_R, cz = PIT.z + dz / r * LIP_R, ex = x - cx, ey = y - LIP_Y0, ez = z - cz, d = Math.hypot(ex, ey, ez) || 1e-6, m = LIP_TUBE + rr;
    if (d < m) { x = cx + ex / d * m; y = LIP_Y0 + ey / d * m; z = cz + ez / d * m; } }
  const r2 = Math.hypot(x - PIT.x, z - PIT.z) || 1e-6;
  if (r2 > RIM + 0.02) { if (y < rr) { y = rr; const ox = R3.o[k * 3], oz = R3.o[k * 3 + 2]; R3.o[k * 3] = lerp(ox, x, 0.35); R3.o[k * 3 + 2] = lerp(oz, z, 0.35); } }   // floor + friction
  else if (y < 0.05) { const fr = funnelR(Math.max(y, -3.6)) - rr; if (r2 > fr) { x = PIT.x + (x - PIT.x) / r2 * fr; z = PIT.z + (z - PIT.z) / r2 * fr; } }   // the funnel wall
  { const dx2 = x - LOG.x, dz2 = z - LOG.z, l = dx2 * side.x + dz2 * side.z;           // the log: a cylinder across the drag line
    if (Math.abs(l) < LOG_HALF) { const s = dx2 * away.x + dz2 * away.z, ey = y - 0.2, d = Math.hypot(s, ey), m = LOG_R + rr;
      if (d < m && d > 1e-6) { const s2 = s / d * m; x += away.x * (s2 - s); z += away.z * (s2 - s); y = 0.2 + ey / d * m; } } }
  const bx = caps && caps.box;   // (round 11: a point farther than rr outside her whole box is clear of every capsule (each lies in it with its full radius): skip them)
  if (caps && !R3.skipCap[k] && !(bx && (x < bx[0] - rr - 1e-4 || y < bx[1] - rr - 1e-4 || z < bx[2] - rr - 1e-4 || x > bx[3] + rr + 1e-4 || y > bx[4] + rr + 1e-4 || z > bx[5] + rr + 1e-4))) for (const c of caps) {
    const abx = c[3] - c[0], aby = c[4] - c[1], abz = c[5] - c[2], l2 = abx * abx + aby * aby + abz * abz || 1e-6;
    const u = clamp(((x - c[0]) * abx + (y - c[1]) * aby + (z - c[2]) * abz) / l2, 0, 1);
    const qx = c[0] + abx * u, qy = c[1] + aby * u, qz = c[2] + abz * u, ex = x - qx, ey = y - qy, ez = z - qz, d = Math.hypot(ex, ey, ez), m = c[6] + rr;
    if (d < m && d > 1e-6) { x = qx + ex / d * m; y = qy + ey / d * m; z = qz + ez / d * m; }
  }
  R3.p[k * 3] = x; R3.p[k * 3 + 1] = y; R3.p[k * 3 + 2] = z;
}
function ropeStep(R3, a, caps) {
  const n = R3.n, damp = 0.975, gy = -GRAV * ROPE_H * ROPE_H, P = R3.p, O = R3.o;
  for (let k = 0; k < n; k++) {
    const i = k * 3, w = R3.pin[k];
    if (w >= 1) { O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2]; for (let j = 0; j < 3; j++) P[i + j] = lerp(R3.tg0[i + j], R3.tg[i + j], a); continue; }
    const vx = (P[i] - O[i]) * damp, vy = (P[i + 1] - O[i + 1]) * damp, vz = (P[i + 2] - O[i + 2]) * damp;
    O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2];
    P[i] += vx; P[i + 1] += vy + gy; P[i + 2] += vz;
    if (w > 0) for (let j = 0; j < 3; j++) P[i + j] = lerp(P[i + j], lerp(R3.tg0[i + j], R3.tg[i + j], a), w);
  }
  for (let it = 0; it < ROPE_IT; it++) {
    for (let k = 0; k < n - 1; k++) {
      if (!R3.link[k]) continue;
      const i = k * 3, j = i + 3, wa = R3.pin[k] >= 1 ? 0 : 1, wb = R3.pin[k + 1] >= 1 ? 0 : 1; if (wa + wb === 0) continue;
      const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - R3.rest[k]) / d / (wa + wb);
      P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb;
    }
    if (it % 3 === 2 || it === ROPE_IT - 1) for (let k = 0; k < n; k++) if (R3.pin[k] < 1) collidePoint(R3, k, R3.rr[k], caps);
  }
}
const setV = (arr, k, v) => { arr[k * 3] = v.x; arr[k * 3 + 1] = v.y; arr[k * 3 + 2] = v.z; };
const getV = (arr, k, v = new V()) => v.set(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2]);
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L; }
function resample(pts, n) { if (pts.length < 2) return Array.from({ length: n }, () => pts[0].clone()); return new THREE.CatmullRomCurve3(pts).getSpacedPoints(n - 1); }
/* what a vine is doing at time t: pins, targets, rest lengths, links; and its analytic shape (used on a seek) */
function vineDrive(v, t, T) {
  const R3 = v.rope, n = R3.n, up = _Y;
  const vis = !(t < v.t0 || (escapeAt === null && t >= T_SNAP + 0.05) || (escapeAt !== null && v.t0 >= escapeAt));
  const relCut = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null, relEsc = escapeAt !== null ? escapeAt : null;
  const relT = [relCut, relEsc].filter((x) => x !== null && t >= x).sort((a, b) => a - b)[0] ?? null;
  const ret = relT !== null ? sm(relT, relT + (v.tear ? 0.3 : relT === relEsc ? 0.5 : 0.45), t) : 0;
  const D = { vis, relT, ret, rootVis: vis && ret < 1, stubVis: vis && relT !== null && t < relT + 2.6, attached: t >= v.t1 };
  if (!vis) return D;
  const [tp, axisEnd] = T[v.tgt];
  const dur = v.t1 - v.t0, wa = clamp(0.4 * dur, 0.12, 0.3) / dur, xr = clamp((t - v.t0) / dur, 0, 1), yr = clamp((xr - wa) / (1 - wa), 0, 1);   // round 11 (sto11, after v34): a short low draw-back (it gathers itself along the ground), then a firm lunge that brakes into her: no overshoot, no recoil
  const reach = xr < wa ? -0.05 * sst(xr / wa) : -0.05 + 1.05 * Math.pow(sst(yr), 0.7), low = xr < wa ? sst(xr / wa) : 1 - sst(yr / 0.4), flat = tp.clone().sub(PIT).setY(0), outside = flat.length() > RIM - 0.1;
  const lipPt = PIT.clone().addScaledVector(flat.clone().normalize(), RIM - 0.05).setY(0.22), start = outside ? lipPt : v.root;
  // the helix the tip winds onto: around the limb axis, cinching from loose to tight
  const ax = axisEnd.clone().sub(tp).normalize(), a1 = new V().crossVectors(ax, up); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
  const a2 = new V().crossVectors(ax, a1).normalize(), cinch = sm(v.t1, v.t1 + 0.35, t), loose = relT !== null ? 1 + 0.5 * sm(relT, relT + 0.2, t) : 1;
  const crad = v.coil * (1.5 - 0.5 * cinch) * loose * (1 + 0.06 * Math.sin(t * 9 + v.i) * cinch);
  const helixRaw = (j) => tp.clone().addScaledVector(a1, Math.cos(j * 1.15 + v.i) * crad).addScaledVector(a2, Math.sin(j * 1.15 + v.i) * crad).addScaledVector(ax, (j / ROPE_W - 0.4) * v.coil * 1.6);
  const helix = (j) => pushOffHer(helixRaw(j), v.r * 0.75, 1);              // the coil lies on her, not in her (hips are wider than the waist ring); round 11: on her whole proxy + the drawn radius (it sat 5-10 cm inside it)
  const aim = pushOffHer(tp.clone().addScaledVector(start.clone().sub(tp).setY(0).normalize(), v.coil + 0.5 * v.r), v.r * 0.75, 1);   // round 11: it strikes at her surface on its own side (aimed at the limb's axis, inside her, its tip then jumped the coil's radius in one frame as it took hold)
  const tipPath = start.clone().lerp(aim, reach).addScaledVector(up, Math.sin(Math.PI * clamp(reach, 0, 1)) * 0.8 - 0.05 * low);   // (v33.2's arch; the round-11 rearing on top of it read as a tall pink bundle: gone, it draws back low instead)
  const cut = n - ROPE_W;                                                  // the first coil point; the span parts between cut-1 and cut
  const wind = sm(v.t1, v.t1 + 0.25, t);
  const ctrl = [v.root.clone()]; if (outside) { ctrl.push(v.root.clone().lerp(lipPt, 0.6).addScaledVector(flat.clone().normalize(), 0.08)); ctrl.push(lipPt.clone()); }
  const free = D.attached ? helix(ROPE_W - 1) : tipPath, arch = outside ? lerp(0.75, 0.15, sm(v.t1, v.t1 + 0.4, t)) : 0.1;
  for (let k = 1; k <= 4; k++) { const s = k / 5; ctrl.push(start.clone().lerp(free, s).addScaledVector(up, arch * Math.sin(Math.PI * s))); }
  ctrl.push(free.clone());
  const spanLen = polyLen(ctrl);
  for (let k = 0; k < n; k++) { R3.pin[k] = 0; R3.link[k] = k < n - 1 ? 1 : 0; R3.rr[k] = v.r * lerp(1.15, 0.55, k / (n - 1)) * vineGirth(k / (n - 1)); R3.skipCap[k] = 0; }
  R3.pin[0] = 1; setV(R3.tg, 0, v.root);
  if (!D.attached) {                                                       // reaching: the tip is flown, the body follows
    const segL = Math.max(spanLen * 1.12, 0.3) / (n - 1); for (let k = 0; k < n - 1; k++) R3.rest[k] = segL;
    R3.pin[n - 1] = 1; setV(R3.tg, n - 1, tipPath);
    D.shape = resample(ctrl, n);
  } else {
    const slack = lerp(1.22, 0.97, sm(v.t1, v.t1 + 0.4, t)) * (1.07 - 0.07 * vineTaut(v, t)), segA = spanLen * slack / (cut);
    const segR = Math.max(polyLen(ctrl.slice(0, -1).concat([aim])) * 1.12, 0.3) / (n - 1), segL = lerp(segR, segA, sst((t - v.t1) / 0.25));   // (round 11: from the reach's segment length onto the hold's over 0.25 s: switched at once, the rope whipped as it took hold, 2000-2900 m/s2)   // it hauls taut, then goes slack while she hauls back
    for (let k = 0; k < cut; k++) R3.rest[k] = segL;
    for (let j = 0; j < ROPE_W; j++) {                                     // j = 0 is the tip, deepest in the coil
      const k = n - 1 - j, chord = helix(j).distanceTo(helix(j + 1));
      if (k - 1 >= cut - 1) R3.rest[k - 1] = lerp(segL, j === ROPE_W - 1 ? segL * 0.5 : chord, wind);
      R3.pin[k] = j === 0 ? 1 : lerp(0.25, 0.7, cinch) * sst(ROPE_W * wind - j);   // (round 11: each turn's hold eases on as the wind reaches it; switched on whole it jerked the rope, 1500-1800 m/s2) setV(R3.tg, k, j === 0 ? aim.clone().lerp(helix(0), sst((t - v.t1) / 0.18)) : helix(j));   // (the tip slides round onto its coil over 0.18 s)
    }
    const sh = resample(ctrl, cut); D.shape = sh.concat(Array.from({ length: ROPE_W }, (_, q) => helix(ROPE_W - 1 - q)));
  }
  if (relT !== null) {                                                     // parted: root side reels in, the coil loosens and drops off her
    R3.link[cut - 1] = 0;
    const reel = 1 - 0.94 * easeIn(ret); for (let k = 0; k < cut - 1; k++) R3.rest[k] *= reel;
    const hold = t < relT + (v.tear ? 0.12 : 0.22);
    for (let k = cut; k < n; k++) { R3.pin[k] = hold ? Math.min(R3.pin[k], 0.5) : 0; R3.skipCap[k] = hold ? 1 : 0; }
    const tipR = tp.clone().lerp(v.root, easeIn(ret)).addScaledVector(up, Math.sin(Math.PI * ret) * 0.9).addScaledVector(side, 0.3 * Math.sin((t - relT) * 31) * Math.sin(Math.PI * ret));   // it recoils, thrashing
    const c2 = [v.root.clone()]; if (outside) c2.push(lipPt.clone()); c2.push(tipR);
    D.shape = resample(c2, cut).concat(D.shape.slice(cut));
    if (!hold) for (let k = cut; k < n; k++) { const p = D.shape[k]; p.y = Math.max(groundH(p.x, p.z) + v.r, Math.min(p.y, p.y - 0.5 * Math.min(1, t - relT))); }
  }
  return D;
}
function whipDrive(t) {
  const R3 = whipVine.userData.rope, n = R3.n, wt = t - (T_WHIP - 0.22);
  const D = { vis: wt > 0 && wt < 1.1 && (escapeAt === null || t < escapeAt) }; if (!D.vis) return D;
  const root = PIT.clone().addScaledVector(away, 1.0).addScaledVector(side, 0.6).setY(-0.5), logPt = LOG.clone().addScaledVector(side, 0.55).setY(0.45);
  const lash = sm(0, 0.22, wt), back = sm(0.45, 1.1, wt), end = root.clone().lerp(logPt, lash).lerp(root, back);
  const L = root.distanceTo(logPt) * 1.18 * (1 - 0.9 * back);
  for (let k = 0; k < n; k++) { R3.pin[k] = 0; R3.link[k] = k < n - 1 ? 1 : 0; R3.rest[k] = L / (n - 1); R3.rr[k] = 0.045 * lerp(1.15, 0.45, k / (n - 1)); R3.skipCap[k] = 0; }
  R3.pin[0] = 1; setV(R3.tg, 0, root);
  if (wt < 0.48) { R3.pin[n - 1] = 1; setV(R3.tg, n - 1, end); }          // flown out to the log, then let go to snap back on its own
  const head = char.position.clone().add(new V(0, 0.7, 0)).addScaledVector(side, 0.35), pts = [root];
  for (let k = 1; k <= 5; k++) { const s = k / 6; const p = root.clone().lerp(end, s).add(new V(0, Math.sin(Math.PI * s) * (1.6 * lash * (1 - back) + 0.2), 0)); if (k === 3) p.lerp(head, 0.3 * lash * (1 - back)); pts.push(p); }
  pts.push(end); D.shape = resample(pts, n); return D;
}
/* push a point out of her body proxy (capsule radii scaled to about her skin: the proxy is sized to her widest vertex) */
/* round 11 (sto11, after v34): the feelers' glands no longer share the maw's glands' material, whose emissive pulses with its heartbeat
   (0.6 .. 1.4): bright yellow points with a hard white highlight blinking along every feeler read as flicker; here they glow steadily and dully */
vineLeaves.material = glandMat.clone(); vineLeaves.material.emissiveIntensity = 0.45; vineLeaves.material.specular.setHex(0x8a7a50); vineLeaves.material.shininess = 60;
const HER_K = 0.82, VINE_TAU = 0.05, VINE_LAG = 0.08, VINE_AMAX = 300, VINE_STR = 1.3;
function pushOffHer(p, margin, k0 = HER_K) {
  if (BP.t === null || !char.visible) return p;
  for (let it = 0; it < 2; it++) for (let k = 0; k < BP.nc; k++) { if (!clNear(k, p.x, p.y, p.z, margin)) continue;
    for (let i = BP.ci0[k]; i < BP.ci1[k]; i++) { const R0 = BP.r[i] * k0 + margin, d = capAxisDist(i, p.x, p.y, p.z); if (d < R0 && d > 1e-6) p.sub(_bpq).multiplyScalar(R0 / d).add(_bpq); } }
  return p;
}
/* capsules around her limbs: [ax, ay, az, bx, by, bz, radius]: her body proxy, a little inside its widest */
function herCapsules() {
  if (!char.visible) return [];
  if (BP.t !== null) { const C = []; for (let i = 0; i < BP.n; i++) { const o = i * 3; C.push([BP.a[o], BP.a[o + 1], BP.a[o + 2], BP.b[o], BP.b[o + 1], BP.b[o + 2], BP.r[i] * HER_K]); } C.box = BP.box.slice(); return C; }   // (box: round 11, collidePoint's broad phase)
  const C = [], add = (a, b, r) => C.push([a.x, a.y, a.z, b.x, b.y, b.z, r]);
  for (const L of [R.legL, R.legR]) { add(wp(L.hp), wp(L.kn), 0.085); add(wp(L.kn), wp(L.ankle), 0.055); }
  for (const A of [R.armL, R.armR]) { add(wp(A.sh), wp(A.el), 0.048); add(wp(A.el), wp(A.hand), 0.038); }
  add(wp(R.pelvis), wp(R.neck), 0.13); const h = R.head.localToWorld(new V(0, 0.1, 0)); add(h, h, 0.12);
  return C;
}
/* tube writer: Catmull-Rom through the rope points, parallel-transport frames, a taper and a knobbly swell */
const _tc = [], _tt = [];
function writeTube(mesh, R3, i0, i1, rad, sampler) {
  const rings = mesh.userData.rings, m = i1 - i0 + 1, pos = mesh.geometry.attributes.position.array, nor = mesh.geometry.attributes.normal.array;
  const P = (k, out) => getV(R3.p, clamp(k, i0, i1) + 0, out);
  const c = mesh.userData.c || (mesh.userData.c = Array.from({ length: rings }, () => new V())), tg = mesh.userData.tg || (mesh.userData.tg = Array.from({ length: rings }, () => new V()));
  for (let j = 0; j < rings; j++) {
    const s = j / (rings - 1) * (m - 1), seg = Math.min(Math.floor(s), m - 2), f = s - seg, k = i0 + Math.max(seg, 0);
    P(k - 1, _ra); P(k, _vrb); P(k + 1, _rc); P(k + 2, _rd);
    const f2 = f * f, f3 = f2 * f;                                         // uniform Catmull-Rom
    c[j].set(0, 0, 0).addScaledVector(_ra, -0.5 * f3 + f2 - 0.5 * f).addScaledVector(_vrb, 1.5 * f3 - 2.5 * f2 + 1).addScaledVector(_rc, -1.5 * f3 + 2 * f2 + 0.5 * f).addScaledVector(_rd, 0.5 * f3 - 0.5 * f2);
  }
  for (let j = 0; j < rings; j++) { tg[j].subVectors(c[Math.min(rings - 1, j + 1)], c[Math.max(0, j - 1)]); if (tg[j].lengthSq() < 1e-10) tg[j].set(0, 1, 0); tg[j].normalize(); }
  const nn = new V().crossVectors(tg[0], Math.abs(tg[0].y) < 0.9 ? _Y : new V(1, 0, 0)).normalize(), bb = new V();
  for (let j = 0; j < rings; j++) {
    const T = tg[j]; nn.addScaledVector(T, -nn.dot(T)); if (nn.lengthSq() < 1e-8) nn.crossVectors(T, new V(1, 0, 0)); nn.normalize(); bb.crossVectors(T, nn);
    const u = j / (rings - 1), r = rad(u);
    for (let a = 0; a <= ROPE_RAD; a++) {
      const ang = a / ROPE_RAD * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang), q = (j * (ROPE_RAD + 1) + a) * 3;
      const nx = nn.x * ca + bb.x * sa, ny = nn.y * ca + bb.y * sa, nz = nn.z * ca + bb.z * sa;
      pos[q] = c[j].x + nx * r; pos[q + 1] = c[j].y + ny * r; pos[q + 2] = c[j].z + nz * r; nor[q] = nx; nor[q + 1] = ny; nor[q + 2] = nz;
    }
  }
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true;
  if (sampler) { sampler.c = c; sampler.tg = tg; }
}
const tubeSampler = (c, tg) => ({ getPointAt: (u) => { const s = clamp(u, 0, 1) * (c.length - 1), i = Math.min(Math.floor(s), c.length - 2); return c[i].clone().lerp(c[i + 1], s - i); },
  getTangentAt: (u) => { const s = clamp(u, 0, 1) * (tg.length - 1), i = Math.min(Math.floor(s), tg.length - 2); return tg[i].clone().lerp(tg[i + 1], s - i).normalize(); } });
const _vlm = new THREE.Matrix4(), _vlq = new THREE.Quaternion(), _vlq2 = new THREE.Quaternion(), _vls = new V(), _vhide = new THREE.Matrix4().makeScale(0, 0, 0);
let _glandT = 0;
const vineGirth = (u) => 1 + 0.95 * Math.pow(1 - sm(0.0, 0.62, u), 1.3);   // thick and muscular out of the pit, its old girth where it wraps her (drawn and collided alike)
/* how hard a feeler is hauling at t (0 slack .. 1 taut): on the drag's surges, while the wrist feeler holds her arm out, on the pulls of the
   fight in the pit; between them it goes slack while she claws back. vineWave: where the last haul's contraction is along it (1 at her, 0 at the
   root; -1 none). Pure functions of t. */
const VINE_PULLS = [T_EDGE, T_HANG, T_POP, T_DEEP + 0.1, T_YANK - 0.1, T_TOOTH, T_BITE];
function vineTaut(v, t) {
  if (t < v.t1) return 0;
  let k = 0; const pk = (a, d) => (t > a ? Math.exp(-(t - a) / d) : 0);
  if (t < T_EDGE + 0.3) for (const [a] of DRAG_SURGES) k += pk(a, 0.28);
  if (v.tgt === "wristL" && t < T_ANCHOR) k += 0.55 * sm(v.t1, v.t1 + 0.15, t);
  for (const a of VINE_PULLS) k += 0.8 * pk(a, 0.35);
  return clamp(k, 0, 1);
}
function vineWave(v, t) {
  let w = -1; for (const a of [...DRAG_SURGES.map((d) => d[0]), ...VINE_PULLS]) if (t > a && t < a + 0.75 && a >= v.t1) w = 1 - (t - a) / 0.65;
  return w;
}
/* the cut and torn feelers leak: a spurt off the cut, then a stream of drips off the end that reels back into the pit (pure function of t) */
const LEAK_N = MAW_LO ? 18 : 42, leakMesh = new THREE.InstancedMesh(glandGeo, new THREE.MeshPhongMaterial({ color: 0xa89430, emissive: 0x3a2c06, specular: 0xffffff, shininess: 160 }), LEAK_N);
leakMesh.frustumCulled = false; leakMesh.visible = false; scene.add(leakMesh);
const _lk = { p: new V(), q: new THREE.Quaternion(), s: new V(), m: new THREE.Matrix4() };
function updateLeak(t) {
  let n = 0;
  for (const v of vines) {
    const relT = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null; if (relT === null || t < relT || t > relT + 2.6 || !v.rope.on) continue;
    const R3 = v.rope, e = ROPE_N - ROPE_W - 1, ex = R3.p[e * 3], ey = R3.p[e * 3 + 1], ez = R3.p[e * 3 + 2], age = t - relT, per = Math.floor(LEAK_N / 3);
    for (let k = 0; k < per && n < LEAK_N; k++, n++) {
      const burst = k < 6, h1 = hash(k, v.i * 7 + 1), h2 = hash(k, v.i * 7 + 2), h3 = hash(k, v.i * 7 + 3);
      const a = burst ? age : ((age * 2.4 + k / per) % 1) * 0.42, live = burst ? (age < 0.5 ? 1 : 0) : (a < age ? 1 - sm(1.6, 2.6, age) : 0);
      const vx = (h1 - 0.5) * (burst ? 2.4 : 0.3), vz = (h2 - 0.5) * (burst ? 2.4 : 0.3), vy = burst ? 1 + 1.5 * h3 : -0.1;
      _lk.p.set(ex + vx * a, Math.max(groundH(ex + vx * a, ez + vz * a) + 0.005, ey + vy * a - 4.9 * a * a), ez + vz * a);
      const sc = live * (burst ? 0.02 : 0.012 + 0.008 * h3); _lk.s.set(sc, sc * (burst ? 1 : 1.8), sc);
      leakMesh.setMatrixAt(n, _lk.m.compose(_lk.p, _lk.q, _lk.s));
    }
  }
  leakMesh.visible = n > 0; leakMesh.count = n; if (n) leakMesh.instanceMatrix.needsUpdate = true;
}
function placeVineLeaves(base, smp, r, shown, count, u0, u1, seed) {
  for (let k = 0; k < count; k++) {
    if (!shown) { vineLeaves.setMatrixAt(base + k, _vhide); continue; }
    const u = lerp(u0, u1, (k + 0.5) / count), p = smp.getPointAt(u), T = smp.getTangentAt(u);
    const a1 = new V().crossVectors(T, _Y); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
    const a2 = new V().crossVectors(T, a1), ang = k * 2.4 + seed, out = a1.multiplyScalar(Math.cos(ang)).addScaledVector(a2, Math.sin(ang));
    const sw = 1 + 0.45 * Math.pow(Math.max(0, Math.sin(_glandT * 4.2 - k * 0.9 + seed)), 3);   // the glands swell in a wave along it
    _vlq.setFromUnitVectors(_Y, out); const sc = (0.016 + 0.008 * hash(k, seed)) * sw * r / 0.05; _vls.set(sc, sc * 0.8, sc);
    vineLeaves.setMatrixAt(base + k, _vlm.compose(p.addScaledVector(out, r * 0.85), _vlq, _vls));
  }
}
function updateVines(t, T) {
  _glandT = t;
  const key = escapeAt + branch, dt = ropeT === null ? 1 : t - ropeT;
  const reset = ropeT === null || dt < 0 || dt > 0.25 || key !== ropeKey;
  ropeT = t; ropeKey = key;
  if (char.visible) updateBodyProxy();
  const caps = herCapsules();
  const all = vines.map((v) => [v, v.rope, vineDrive(v, t, T)]); all.push([null, whipVine.userData.rope, whipDrive(t)]);
  let steps = 0;
  if (!reset) { ropeAcc += dt; steps = Math.min(30, Math.floor(ropeAcc / ROPE_H)); ropeAcc -= steps * ROPE_H; if (ropeAcc > ROPE_H) ropeAcc = 0; } else ropeAcc = 0;
  for (const [v, R3, D] of all) {
    if (!D.vis) { R3.on = false; continue; }
    if (reset || !R3.on) {                                                 // seek, or just appeared: the analytic shape, then a short pre-roll
      D.shape.forEach((p, k) => { setV(R3.p, k, p); setV(R3.o, k, p); }); R3.tg0.set(R3.tg); R3.on = true;
      for (let s = 0; s < 12; s++) ropeStep(R3, 1, caps);
    } else for (let s = 0; s < steps; s++) ropeStep(R3, (s + 1) / steps, caps);
    R3.tg0.set(R3.tg);
  }
  // round 11 (sto11, after v34): what is drawn of each feeler (R3.d) follows the rope on a first-order lag (VINE_TAU: never overshoots,
  // never rings; the old capped-acceleration follower sprang past the rope and back), never more than VINE_LAG behind it, and no segment
  // is drawn longer than VINE_STR x the rope's rest. A seek / a fresh rope: as is
  for (const [v, R3, D] of all) { if (!D.vis) continue; const n = R3.n, P = R3.p;
    if (!R3.d) { R3.d = new Float32Array(n * 3); R3.dt = -1; }
    const Dd = R3.d, fresh = reset || R3.dt < 0 || dt <= 0; R3.dt = 1;
    if (fresh) { Dd.set(P); if (R3.dv) R3.dv.fill(0); continue; }
    const lim = VINE_AMAX * dt, Vv = R3.dv || (R3.dv = new Float32Array(n * 3));
    for (let k = 0; k < n; k++) { const o = k * 3; if (k === 0) { for (let c = 0; c < 3; c++) { Vv[o + c] = (P[o + c] - Dd[o + c]) / dt; Dd[o + c] = P[o + c]; } continue; }
      // the velocity it wants: closing its lag to the rope in VINE_TAU (never past it); the change of velocity capped at VINE_AMAX m/s2
      let ax = (P[o] - Dd[o]) / VINE_TAU - Vv[o], ay = (P[o + 1] - Dd[o + 1]) / VINE_TAU - Vv[o + 1], az = (P[o + 2] - Dd[o + 2]) / VINE_TAU - Vv[o + 2]; const am = Math.hypot(ax, ay, az);
      if (am > lim) { const f = lim / am; ax *= f; ay *= f; az *= f; }
      Vv[o] += ax; Vv[o + 1] += ay; Vv[o + 2] += az; Dd[o] += Vv[o] * dt; Dd[o + 1] += Vv[o + 1] * dt; Dd[o + 2] += Vv[o + 2] * dt;
      let ex = Dd[o] - P[o], ey = Dd[o + 1] - P[o + 1], ez = Dd[o + 2] - P[o + 2]; const e = Math.hypot(ex, ey, ez);
      if (e > VINE_LAG && (k < n - ROPE_W || !v)) { const f = VINE_LAG / e; Dd[o] = P[o] + ex * f; Dd[o + 1] = P[o + 1] + ey * f; Dd[o + 2] = P[o + 2] + ez * f; } }   // (the free span never further than VINE_LAG behind: it would draw out in lines; the coil and the stub chase on, where the rope can snap a few cm at a cut)
    for (let pass = 0; pass < 2; pass++) for (let k = 1; k < (v ? n - ROPE_W : n); k++) { if (!R3.link[k - 1]) continue; const o = k * 3, q = o - 3, L = VINE_STR * R3.rest[k - 1];   // (from the root out, then once more; the free span only: in the coil, which end it moved flipped as the tip let go at a cut, a 3 cm jump)
      const dx = Dd[o] - Dd[q], dy = Dd[o + 1] - Dd[q + 1], dz = Dd[o + 2] - Dd[q + 2], d = Math.hypot(dx, dy, dz); if (d <= L || d < 1e-6) continue;
      const pinB = R3.pin[k] >= 1, f = (d - L) / d;
      if (pinB) { Dd[q] += dx * f; Dd[q + 1] += dy * f; Dd[q + 2] += dz * f; } else { Dd[o] -= dx * f; Dd[o + 1] -= dy * f; Dd[o + 2] -= dz * f; } }
    if (v) for (let k = 1; k < n; k++) { const o = k * 3; _rc.set(Dd[o], Dd[o + 1], Dd[o + 2]); const ox = _rc.x, oy = _rc.y, oz = _rc.z;
      for (let it = 0; it < 4; it++) { pushOffHer(_rc, R3.rr[k] * 0.75 + 0.002 * it, 1); if (bodySD(_rc.x, _rc.y, _rc.z) >= 0.002) break; }   // (between her shins one push can land in the other: until clear)
      if (_rc.x !== ox || _rc.y !== oy || _rc.z !== oz) { Dd[o] = _rc.x; Dd[o + 1] = _rc.y; Dd[o + 2] = _rc.z; } } }
  for (const [v, R3, D] of all) if (!D.vis && R3.d) R3.dt = -1;
  // draw
  vines.forEach((v, vi) => {
    const D = all[vi][2], R3 = v.rope, cut = ROPE_N - ROPE_W;
    v.mesh.visible = !!D.rootVis;
    const showThorns = S.clutter !== "lean";
    if (D.rootVis) {
      const last = D.relT !== null ? cut - 1 : ROPE_N - 1, smp = {}, tipF = D.relT !== null ? 0.5 : 0.35;
      const tk = vineTaut(v, t), wv = vineWave(v, t);   // taut: drawn thin; each haul: a contraction swelling down it from her to the root
      writeTube(v.mesh, { p: R3.d || R3.p }, 0, last, (u) => v.r * lerp(1.25, tipF, Math.pow(u, 1.4)) * (1 + 0.1 * Math.sin(u * 47 + v.i)) * (1 - 0.13 * tk + 0.15 * Math.exp(-Math.pow((u - wv) / 0.1, 2))) * vineGirth(u) * (1 + 0.07 * Math.pow(Math.abs(Math.sin(u * 70 + v.i)), 3) * (1 - sm(0.6, 0.67, u))) * (u > 0.97 ? lerp(1, 0.4, (u - 0.97) / 0.03) : 1), smp);
      const curve = tubeSampler(smp.c, smp.tg); placeThorns(v, curve, showThorns); placeVineLeaves(vi * VLEAF_N, curve, v.r, true, VLEAF_N, 0.06, 0.62, v.i * 7);
    } else { placeThorns(v, null, false); placeVineLeaves(vi * VLEAF_N, null, 0, false, VLEAF_N); }
    v.stub.visible = !!D.stubVis;
    if (D.stubVis) writeTube(v.stub, { p: R3.d || R3.p }, cut, ROPE_N - 1, (u) => v.r * 0.75 * (u > 0.9 ? lerp(1, 0.4, (u - 0.9) / 0.1) : 1) * (u < 0.06 ? lerp(0.5, 1, u / 0.06) : 1));
  });
  const WD = all[all.length - 1][2];
  whipVine.visible = !!WD.vis;
  if (WD.vis) { const smp = {}; writeTube(whipVine, { p: whipVine.userData.rope.d || whipVine.userData.rope.p }, 0, 21, (u) => 0.045 * lerp(1.2, 0.3, Math.pow(u, 1.2)), smp); placeVineLeaves(6 * VLEAF_N, tubeSampler(smp.c, smp.tg), 0.045, true, 5, 0.1, 0.6, 99); }
  else placeVineLeaves(6 * VLEAF_N, null, 0, false, 5);
  vineLeaves.instanceMatrix.needsUpdate = true; updateLeak(t);
  furrows.forEach((f) => { f.m.visible = t > f.at && (escapeAt === null || f.at < escapeAt || !f.lip); });
}
/* ---------- dropped things: a memoised rigid-point simulation (1/240 s, drag, bounce + friction on the height field, spin that dies on
   each impact and settles the body flat). A pure function of its launch, so it scrubs. ---------- */
const _tracks = new Map();
function track(key, p0, v0, w0, o) {
  let tr = _tracks.get(key); if (tr) return tr;
  const h = 1 / 240, N = Math.round((o.dur || 4) / h), pos = new Float32Array((N + 1) * 3), qs = new Float32Array((N + 1) * 4);
  const p = p0.clone(), v = v0.clone(), w = w0.clone(), q = (o.q0 || new THREE.Quaternion()).clone(), dq = new THREE.Quaternion(), ax = new V();
  let restAt = null, firstHit = null, restQ = null;
  for (let i = 0; i <= N; i++) {
    pos.set([p.x, p.y, p.z], i * 3); qs.set([q.x, q.y, q.z, q.w], i * 4);
    if (restAt !== null) { if (restQ) q.slerp(restQ, 0.06); continue; }
    v.y -= GRAV * h; v.multiplyScalar(1 - (o.k || 0.2) * h); p.addScaledVector(v, h);
    const wl = w.length(); if (wl > 1e-5) { dq.setFromAxisAngle(ax.copy(w).divideScalar(wl), wl * h); q.premultiply(dq); }
    const gh = groundH(p.x, p.z) + (o.r || 0.03);
    if (p.y < gh) {
      const e = 0.02, nx = groundH(p.x - e, p.z) - groundH(p.x + e, p.z), nz = groundH(p.x, p.z - e) - groundH(p.x, p.z + e), nrm = new V(nx, 2 * e, nz).normalize();
      p.y = gh; const vn = v.dot(nrm);
      if (vn < 0) { const vt = v.clone().addScaledVector(nrm, -vn); v.copy(vt.multiplyScalar(o.mu ?? 0.6)).addScaledVector(nrm, -vn * (o.e ?? 0.3)); w.multiplyScalar(0.55); if (firstHit === null) firstHit = i * h; }
      if (v.length() < 0.12 && nrm.y > 0.9) {
        restAt = i * h; v.set(0, 0, 0);
        if (o.lie) { const la = o.lie.clone().applyQuaternion(q), hz = la.clone().setY(0); if (hz.lengthSq() < 1e-4) hz.set(1, 0, 0); restQ = new THREE.Quaternion().setFromUnitVectors(la, hz.normalize()).multiply(q); }
      }
    }
    if (o.floorOut !== undefined && p.y < o.floorOut) { restAt = i * h; }
  }
  tr = { pos, qs, N, h, firstHit, restAt }; _tracks.set(key, tr); return tr;
}
function trackAt(tr, tau, p, q) {
  const s = clamp(tau / tr.h, 0, tr.N), i = Math.min(Math.floor(s), tr.N - 1), f = s - i;
  p.set(lerp(tr.pos[i * 3], tr.pos[i * 3 + 3], f), lerp(tr.pos[i * 3 + 1], tr.pos[i * 3 + 4], f), lerp(tr.pos[i * 3 + 2], tr.pos[i * 3 + 5], f));
  const a = new THREE.Quaternion().fromArray(tr.qs, i * 4), b = new THREE.Quaternion().fromArray(tr.qs, i * 4 + 4); q.copy(a.slerp(b, f)); return p;
}
/* pose the rig at another time, read something off it, then put the current pose back (cached by the callers) */
function rigAt(tRef, fn) {
  const P = pose(tRef); applyPose(P, tRef); char.updateMatrixWorld(true); const r = fn();
  const tc = typeof t === "number" ? t : tRef; applyPose(pose(tc), tc); char.updateMatrixWorld(true); return r;
}
/* ---------- lantern: a pendulum on its handle while she carries it (driven by her hand's motion), flung at the trip: it tumbles,
   bounces twice, skids and lies burning on its side ---------- */
const T_DROP = T_TRIP + 0.05, LANT_L = 0.16;
const lant = { p: new V(), o: new V(), piv0: new V(), t: null, acc: 0 };
let dropFrom = null;
function lanternAt(t) {
  if (t < T_DROP) {
    const piv = wp(R.armR.hand).add(new V(0, -0.02, 0)), dt = lant.t === null ? 1 : t - lant.t;
    if (lant.t === null || dt < 0 || dt > 0.25) {                          // seek: hang straight, settle a moment
      lant.p.copy(piv).add(new V(0, -LANT_L, 0)); lant.o.copy(lant.p); lant.piv0.copy(piv); lant.acc = 0;
    } else {
      lant.acc += dt; const n = Math.min(30, Math.floor(lant.acc / (1 / 240))); lant.acc -= n / 240;
      for (let s = 0; s < n; s++) {
        const pv = lant.piv0.clone().lerp(piv, (s + 1) / n), vel = lant.p.clone().sub(lant.o).multiplyScalar(0.985);
        lant.o.copy(lant.p); lant.p.add(vel).add(new V(0, -GRAV / (240 * 240), 0));
        const d = lant.p.clone().sub(pv); lant.p.copy(pv).addScaledVector(d.normalize(), LANT_L);
      }
      lant.piv0.copy(piv);
    }
    lant.t = t;
    updateBodyProxy();                                                     // it swings against her and the log, not through them
    for (let it = 0; it < 3; it++) {
      bodyPushOut(lant.p, 0.08); const n = surfLift(lant.p, 0.115); if (n > 0) lant.p.y += n;
      const d = lant.p.clone().sub(piv); if (d.lengthSq() < 1e-8) d.set(0, -1, 0); lant.p.copy(piv).addScaledVector(d.normalize(), LANT_L);
    }
    const upv = piv.clone().sub(lant.p).normalize();
    lantern.position.copy(lant.p); lantern.quaternion.setFromUnitVectors(_Y, upv).multiply(_vlq2.setFromAxisAngle(_Y, 0.25 * Math.sin(t * 1.3)));
    return;
  }
  lant.t = null;
  if (!dropFrom) dropFrom = rigAt(T_DROP, () => wp(R.armR.hand).add(new V(0, -LANT_L, 0)));
  const tr = track("lantern", dropFrom, away.clone().multiplyScalar(1.6).add(new V(0, 2.0, 0)), side.clone().multiplyScalar(7).add(new V(0, 2.5, 0)), { k: 0.25, r: 0.075, e: 0.32, mu: 0.55, lie: new V(0, 1, 0), dur: 5 });
  trackAt(tr, t - T_DROP, lantern.position, lantern.quaternion);
}
/* ---------- machete: in her hand, driven into the lip as an anchor, popped loose (a real arc into the funnel, skittering down the wall),
   then below: in the pool, in her hand, in the wall ---------- */
let anchorMat = null;
const _mOff = new THREE.Matrix4().makeRotationX(-0.25).setPosition(0, -0.06, 0.012);
const _mp = new V(), _mq = new THREE.Quaternion(), _ms = new V(1, 1, 1), _mv = new V();
function macheteAt(t) {
  const held = t < T_ANCHOR || (escapeAt !== null && escapeAt < T_ANCHOR);
  if (held) { machete.visible = true; R.armL.hand.updateWorldMatrix(true, false); machete.matrix.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); return; }
  if (!anchorMat) anchorMat = rigAt(T_ANCHOR + 0.02, () => new THREE.Matrix4().multiplyMatrices(R.armL.hand.matrixWorld, _mOff));
  const popped = t >= T_POP && (escapeAt === null || escapeAt >= T_POP);
  if (!popped) { machete.visible = true; machete.matrix.copy(anchorMat); return; }
  const p0 = new V(), q0 = new THREE.Quaternion(); anchorMat.decompose(p0, q0, _ms); _ms.set(1, 1, 1);
  const tr = track("machete", p0, away.clone().multiplyScalar(-1.1).addScaledVector(side, 0.4).add(new V(0, 1.4, 0)), new V(11, 2, 5).applyQuaternion(q0), { k: 0.15, r: 0.025, e: 0.25, mu: 0.7, q0, lie: new V(0, 1, 0), floorOut: -3.45, dur: 3 });
  trackAt(tr, t - T_POP, _mp, _mq);
  if (char.visible) { updateBodyProxy(); for (const f of [0, 0.5, 1]) { const q = _mv.set(0, -0.5 * f, 0).applyQuaternion(_mq).add(_mp), o = q.clone(); bodyPushOut(q, 0.03); _mp.add(q.sub(o)); } }   // knocked loose, it tumbles past her, not through her
  machete.visible = true;
  if (_mp.y > -3.4) { machete.matrix.compose(_mp, _mq, _ms); return; }
  if (escapeAt !== null) { machete.visible = false; return; }
  if (t < tsto(T_STAB, -0.45)) { machete.matrix.compose(MACH_REST, new THREE.Quaternion().setFromEuler(new THREE.Euler(2.6, 0.8, 0.5)), _ms); return; }   // it beat her down here: handle up out of the pool
  if (t < tsto(T_STAB, 0.06)) { R.armL.hand.updateWorldMatrix(true, false); machete.matrix.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); return; }
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, -1, 0), away.clone().negate().add(new V(0, 0.15, 0)).normalize());   // buried to the guard in the wall, quivering with it
  const jitter = 0.04 * Math.exp(-(t - T_STAB) * 2) * Math.sin(t * 40);
  machete.matrix.compose(STAB_PT.clone().addScaledVector(away, 0.2), q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(jitter, 0, jitter))), _ms);
}
/* ---------- the fang: snapped off, gripped, flung away at the lunge: it arcs out of the pit, bounces on the lip and the dirt, and lies there ---------- */
const toothQ = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), away.clone().negate().add(new V(0, -0.5, 0)).normalize());
const _toothOff = new THREE.Matrix4().makeRotationX(1.2).setPosition(0, -0.1, 0.06);
function toothAt(t) {
  const broken = t >= T_TOOTH && (escapeAt === null || escapeAt > T_TOOTH);
  if (!broken) { grabTooth.visible = true; grabTooth.matrix.compose(TOOTH_PT, toothQ, _ms.set(1, 1, 1)); return; }
  if ((escapeAt !== null && branch === "clawed" && t >= escapeAt) || t < T_LUNGE - 0.05) {   // in her right hand (and she keeps it if she claws out)
    R.armR.hand.updateWorldMatrix(true, false); grabTooth.visible = true; grabTooth.matrix.multiplyMatrices(R.armR.hand.matrixWorld, _toothOff); return;
  }
  if (!grabTooth.userData.drop) grabTooth.userData.drop = rigAt(T_LUNGE - 0.05, () => { const m = new THREE.Matrix4().multiplyMatrices(R.armR.hand.matrixWorld, _toothOff), p = new V(), q = new THREE.Quaternion(); m.decompose(p, q, new V()); return { p, q }; });
  const d = grabTooth.userData.drop, tr = track("tooth" + d.p.x.toFixed(4), d.p, away.clone().multiplyScalar(1.3).add(new V(0, 2.3, 0)), side.clone().multiplyScalar(9).add(new V(0, 3, 0)), { k: 0.2, r: 0.05, e: 0.35, mu: 0.6, q0: d.q, lie: new V(0, 1, 0), dur: 4 });
  trackAt(tr, t - (T_LUNGE - 0.05), _mp, _mq); grabTooth.visible = true; grabTooth.matrix.compose(_mp, _mq, _ms.set(1, 1, 1));
}
/* ---------- hook: run the performance post-pass (leg IK, foot plants, spine counter-rotation, ground clamp) right after applyPose.
   If the lead wires it explicitly instead (animPrePass(P); applyPose(P, t); legIKPass(P, t)), this wrapper is harmless: both passes are idempotent. ---------- */
try { const _applyPose0 = applyPose; applyPose = function (P, t) { animPrePass(P); _applyPose0(P, t); legIKPass(P, t); }; }
catch (e) { console.warn("legIKPass not hooked; call legIKPass(P, t) after applyPose(P, t)", e); }
/* the joint limits get the last word after the creature's containment pass too (10a jointLimits; herContain swings limbs, the tail, about any axis) */
try { const _herContain0 = herContain; herContain = function (tt) { _herContain0(tt); if (jointLimits(false)) updateBodyProxy(); }; }
catch (e) { console.warn("jointLimits not hooked after herContain", e); }
window.__anim = { pose, poseRaw, poseBase, fkLeg, gaitFoot, walkGait, runGait, legIKPass, ropes: () => vines.map((v) => Array.from(v.rope.on && v.rope.d && v.rope.dt > 0 ? v.rope.d : v.rope.p)), ropesOn: () => vines.map((v) => !!v.rope.on), groundH, ankles: () => [wp(R.legL.ft).toArray(), wp(R.legR.ft).toArray()],
  step: (tt) => { const P = pose(tt); applyPose(P, tt); scene.updateMatrixWorld(true); updateVines(tt, vineTargets()); lanternAt(tt); macheteAt(tt); toothAt(tt); updateDust(tt); updateSpores(tt); },
  at: (tt) => { const P = pose(tt); applyPose(P, tt); char.updateMatrixWorld(true); return { her: char.position.toArray(), ft: [wp(R.legL.ft).toArray(), wp(R.legR.ft).toArray()], toe: [R.legL.ft.localToWorld(new V(0, -0.059, 0.16)).toArray(), R.legR.ft.localToWorld(new V(0, -0.059, 0.16)).toArray()], hands: [wp(R.armL.hand).toArray(), wp(R.armR.hand).toArray()], ik: [P.ikFootL && P.ikFootL.w, P.ikFootR && P.ikFootR.w] }; } };
