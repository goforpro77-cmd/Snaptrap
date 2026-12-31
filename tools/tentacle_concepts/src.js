/* Tentacle concepts: isolated physics sims for Snaptrap, the follow-up to the spewer heads. Appended by the build to the spewer
   concepts' own core (renderer, lights, flesh / mucus / pool shaders, Surf, frames, profile, revolve, Parts), so the flesh is the same.
   What is new: the motion is SIMULATED, not posed. Position-based chains at a fixed 240 Hz, pulled toward a muscle pose by damped springs
   (so they lag, overshoot and sag), sprung hinge jaws, elastic webs, mucus strands that snap when overstretched, a hung bone they
   catch, and contact. All state sits in one array per creature, so any time can be reached by replaying from a snapshot.
   The first five creatures (heads.js, pack.js and scenes.js hold the rest): jaw and jawbare (split mandibles with an everter in the throat, with or without filaments), crown and bare (the everter with a sphincter mouth in a fringe of filaments, spewing acid), snare (a constrictor). */
let HER = false, BONE_L = 0.27, BONE_R = 0.019;                                                       // the target: the hung bone, or her forearm
const HZ = 240, DT = 1 / HZ, TUNE = { stiff: 1, grav: 1, damp: 1 };
const mix3 = (o, a, b, f) => o.copy(a).lerp(b, f), UP = new V3(0, 1, 0);
const win = (c, a, b, d, e) => sm(a, b, c) * (1 - sm(d, e, c));                                   // up over a..b, down over d..e
const v0_ = new V3(), v1_ = new V3(), v2_ = new V3(), v3_ = new V3(), v4_ = new V3(), v5_ = new V3(), v6_ = new V3(), v7_ = new V3();
const get = (p, i, o) => o.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), put = (p, i, v) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z; };

/* ================= the solver ================= */
/* a chain: p now, q a step ago (velocity = p - q), g the muscle pose, gq the pose a step ago, w inverse mass (0 = pinned), k the
   muscle's pull per particle (rad/s, 0 = limp), rest the segment lengths */
const VMAX = 11;     // m/s: a pose that jumps, or a hard shove, can never fling a link faster than this
class Chain {
  constructor(cr, n, zeta = 0.35) { this.n = n; this.tn = cr.tn || TUNE; (cr.chains || (cr.chains = [])).push(this); this.p = cr.alloc(n * 3); this.q = cr.alloc(n * 3); this.g = cr.alloc(n * 3); this.gq = cr.alloc(n * 3);
    this.w = new Float64Array(n).fill(1); this.k = new Float64Array(n); this.rest = cr.alloc(n); this.zeta = zeta; }
  init() { this.p.set(this.g); this.q.set(this.g); this.gq.set(this.g); }
  integrate(grav, drag) {
    const { p, q, g, gq, w, k } = this, z0 = 2 * this.zeta * this.tn.damp, keep = Math.exp(-drag * this.tn.damp * DT);
    for (let i = 0; i < this.n; i++) { const kk = k[i] * Math.sqrt(this.tn.stiff), z = Math.min(z0, 0.45 * HZ / Math.max(kk, 1));     // (never more damping than a step can take)
      for (let a = 0; a < 3; a++) { const o = i * 3 + a, x = p[o];
        if (w[i] === 0) { q[o] = x; p[o] = g[o]; } else {
          const v = clamp((x - q[o]) * HZ * keep, -VMAX, VMAX), vg = clamp((g[o] - gq[o]) * HZ, -VMAX, VMAX);
          q[o] = x; p[o] = x + (v + (kk * kk * (g[o] - x) + z * kk * (vg - v) - (a === 1 ? grav * G * this.tn.grav : 0)) * DT) * DT; }
        gq[o] = g[o]; } }
  }
  lengths(iters, st = 1) {
    const { p, w, rest } = this;
    for (let it = 0; it < iters; it++) for (let i = 0; i < this.n - 1; i++) { const a = i * 3, b = a + 3, ws = w[i] + w[i + 1]; if (ws === 0) continue;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1e-9) continue;
      const f = st * (d - rest[i]) / (d * ws), fa = f * w[i], fb = f * w[i + 1];
      p[a] += dx * fa; p[a + 1] += dy * fa; p[a + 2] += dz * fa; p[b] -= dx * fb; p[b + 1] -= dy * fb; p[b + 2] -= dz * fb; }
  }
  restFromPose(rate) { const g = this.g, f = rate ? 1 - Math.exp(-rate * DT) : 1; for (let i = 0; i < this.n - 1; i++) { const a = i * 3; this.rest[i] += (Math.hypot(g[a + 3] - g[a], g[a + 4] - g[a + 1], g[a + 5] - g[a + 2]) - this.rest[i]) * f; } }   // muscle shortens and lengthens at a limited rate
}
/* push particle i of chain C (radius r) out of the bone; the bone gives way by its own mass. Returns the contact depth */
function hitBone(C, i, r, bone, wb = 0.35) {
  const p = C.p, b = bone.p, m = bone.n - 2, a = m * 3, e = a + 3, o = i * 3, ex = b[e] - b[a], ey = b[e + 1] - b[a + 1], ez = b[e + 2] - b[a + 2];
  const f = clamp(((p[o] - b[a]) * ex + (p[o + 1] - b[a + 1]) * ey + (p[o + 2] - b[a + 2]) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1);
  const dx = p[o] - b[a] - ex * f, dy = p[o + 1] - b[a + 1] - ey * f, dz = p[o + 2] - b[a + 2] - ez * f, d = Math.sqrt(dx * dx + dy * dy + dz * dz), R = r + BONE_R;
  if (d >= R || d < 1e-6) return 0;
  const s = (R - d) / (d * (C.w[i] + wb)), sp = s * C.w[i], sb = s * wb;
  p[o] += dx * sp; p[o + 1] += dy * sp; p[o + 2] += dz * sp;
  b[a] -= dx * sb * (1 - f); b[a + 1] -= dy * sb * (1 - f); b[a + 2] -= dz * sb * (1 - f); b[e] -= dx * sb * f; b[e + 1] -= dy * sb * f; b[e + 2] -= dz * sb * f;
  const fr = 0.25; for (let x = 0; x < 3; x++) C.q[o + x] += (p[o + x] - C.q[o + x]) * fr;             // wet friction
  return R - d;
}
/* sphere against sphere, between two particles */
function hitPair(A, i, B, j, R) { const p = A.p, q = B.p, a = i * 3, b = j * 3, dx = q[b] - p[a], dy = q[b + 1] - p[a + 1], dz = q[b + 2] - p[a + 2], d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= R * R || d2 < 1e-12) return; const d = Math.sqrt(d2), s = 0.5 * (d - R) / d; p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s; q[b] -= dx * s; q[b + 1] -= dy * s; q[b + 2] -= dz * s; }

/* ================= drawing a chain ================= */
const TC = vArr(110), TT = vArr(110), TN = vArr(110), TB = vArr(110);
function resample(p, n, nr) { for (let j = 0; j < nr; j++) { const x = j / (nr - 1) * (n - 1), i = Math.min(n - 2, Math.floor(x)), f = x - i, a = Math.max(0, i - 1) * 3, b = i * 3, c = b + 3, d = Math.min(n - 1, i + 2) * 3, C = TC[j];
  const cr = (k) => 0.5 * (2 * p[b + k] + (p[c + k] - p[a + k]) * f + (2 * p[a + k] - 5 * p[b + k] + 4 * p[c + k] - p[d + k]) * f * f + (3 * p[b + k] - p[a + k] - 3 * p[c + k] + p[d + k]) * f * f * f);
  C.set(cr(0), cr(1), cr(2)); } }
/* a tube along TC[0..nr): at(j) -> [radius, region, thin, dark, metres along]; warp(j, th) -> [radius scale, slide along] */
function skin(S, nr, N0, at, warp) {
  frames(TC, nr, TT, TN, TB, N0);
  for (let j = 0; j < nr; j++) { const [r, reg, thin, dark, u] = at(j), C = TC[j], N = TN[j], B = TB[j], T = TT[j];
    for (let k = 0; k < S.nc; k++) { const th = k / S.nc * TAU, [sc, sl] = warp ? warp(j, th) : [1, 0], x = Math.cos(th) * r * sc, y = Math.sin(th) * r * sc;
      S.set(j, k, C.x + N.x * x + B.x * y + T.x * sl, C.y + N.y * x + B.y * y + T.y * sl, C.z + N.z * x + B.z * y + T.z * sl, u, th, reg, thin, dark, Math.max(r, 0.004)); } }
  S.finish(nr);
}
/* an open sheet (the webs between the jaws) */
class Sheet {
  constructor(nu, nv, mat, parent) { this.nu = nu; this.nv = nv; const N = nu * nv, idx = [];
    for (let j = 0; j < nu - 1; j++) for (let k = 0; k < nv - 1; k++) { const a = j * nv + k; idx.push(a, a + 1, a + nv, a + 1, a + nv + 1, a + nv); }
    const g = this.geo = new THREE.BufferGeometry(); g.setIndex(idx); for (const [nm, key] of [['position', 'P'], ['normal', 'Nm'], ['aSt', 'S'], ['aX', 'X']]) { this[key] = new Float32Array(N * 3); g.setAttribute(nm, new THREE.BufferAttribute(this[key], 3).setUsage(THREE.DynamicDrawUsage)); }
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; parent.add(m); }
  write(p, thin) { this.P.set(p); const { nu, nv, S, X } = this;
    for (let i = 0; i < nu * nv; i++) { S[i * 3] = Math.floor(i / nv) * 0.02; S[i * 3 + 1] = (i % nv) * 0.5; S[i * 3 + 2] = 2; X[i * 3] = thin; X[i * 3 + 1] = 0.1; X[i * 3 + 2] = 0.04; }
    this.geo.computeVertexNormals(); for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true; }
}
/* a hooked fang, unit height along +y, curling hard toward -x */
const fangGeo = (() => { const nr = 14, nc = 10, pos = [], st = [], X = [], idx = [];
  for (let j = 0; j < nr; j++) { const v = j / (nr - 1), an = 1.15 * v * v + 0.1 * v, cx = -0.62 * Math.pow(v, 2.1), cy = v * (1 - 0.13 * v * v), r = 0.135 * Math.pow(1 - v, 1.2) * (1 + 0.55 * (1 - sm(0, 0.2, v))) + 0.0004, c0 = Math.cos(an), s0 = Math.sin(an);
    for (let k = 0; k <= nc; k++) { const th = k / nc * TAU, x = Math.cos(th) * r, z = -Math.sin(th) * r * 0.8; pos.push(cx + c0 * x, cy + s0 * x - (j ? 0 : 0.12), z); st.push(v * 0.03, th, 3); X.push(0, 1 - sm(0, 0.3, v), 0.005); } }
  for (let j = 0; j < nr - 1; j++) for (let k = 0; k < nc; k++) { const a = j * (nc + 1) + k, c = a + nc + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSt', new THREE.Float32BufferAttribute(st, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(X, 3)); g.computeVertexNormals(); return g; })();
/* a sucker cup, unit radius, opening along +y */
const cupGeo = (() => { const pr = [[-0.5, 0.55, 1, 0.1], [0.1, 0.72, 1, 0.3], [0.5, 1.0, 1, 0.8], [0.62, 0.95, 2, 0.5], [0.5, 0.72, 2, 0.1], [0.2, 0.42, 2, 0], [0.05, 0.02, 2, 0]], dk = [0, 0, 0, 0, 0.2, 0.7, 1], nc = 14, pos = [], st = [], X = [], idx = [];
  pr.forEach(([y, r, reg, thin], j) => { for (let k = 0; k <= nc; k++) { const th = k / nc * TAU; pos.push(Math.cos(th) * r, y, -Math.sin(th) * r); st.push(y * 0.01, th, reg); X.push(thin, dk[j], 0.008); } });
  for (let j = 0; j < pr.length - 1; j++) for (let k = 0; k < nc; k++) { const a = j * (nc + 1) + k, c = a + nc + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSt', new THREE.Float32BufferAttribute(st, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(X, 3)); g.computeVertexNormals(); return g; })();
class Inst { constructor(geo, mat, n, parent) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.m); this.k = 0; this.M = new THREE.Matrix4(); }
  /* at P, height axis Y, the hook curling toward K */
  put(P, Y, K, h, wd = 1) { v5_.copy(Y).normalize(); v6_.copy(K).addScaledVector(v5_, -K.dot(v5_)).normalize().negate(); v7_.crossVectors(v6_, v5_); this.M.makeBasis(v6_, v5_, v7_).scale(v4_.set(h * wd, h, h * wd)).setPosition(P.x, P.y, P.z); this.m.setMatrixAt(this.k++, this.M); }
  end() { this.m.count = this.k; this.k = 0; this.m.instanceMatrix.needsUpdate = true; } }

/* ================= a creature: stalk, bone, strands and drops; its head is one of the three below ================= */
const NS_ = 20, NBN = 12, STR_N = 9, NDROP = 120;
class Creature {
  constructor(kind, psi, seed, ext = null) {     // ext: one of a pack; whose limb it is after, and when, comes from there
    this.kind = kind; this.ext = ext; this.seed = seed; this.grp = new THREE.Group(); scene.add(this.grp); this.fill = { value: 0.4 }; this.mat = fleshMat(this.fill);
    this.top = 0; this.buf = new Float64Array(44000); this.snaps = new Map(); this.pokes = [];
    const dir = new V3(Math.sin(psi) * 0.976, ext ? ext.dy : 0.217, -Math.cos(psi) * 0.976).normalize(), s = 1 / Math.hypot(dir.x / CHR.x, dir.y / CHR.y, dir.z / CHR.z);
    this.base = CH.clone().addScaledVector(dir, s); this.nW = new V3(-dir.x / CHR.x ** 2, -dir.y / CHR.y ** 2, -dir.z / CHR.z ** 2).normalize();
    this.fw = new V3(-Math.sin(psi), 0, Math.cos(psi)); this.side = new V3(Math.cos(psi), 0, Math.sin(psi));
    this.home = this.base.clone().addScaledVector(this.fw, 0.78); this.home.y = HER ? 1.33 : 1.02;
    this.hook = this.base.clone().addScaledVector(this.fw, 1.5); this.hook.y = 2.42; this.boneRest = this.hook.clone(); this.boneRest.y = HER ? 1.375 : 0.92;
    this.F = { H: new V3(), T: new V3(), N: new V3(), B: new V3(), roll: 0 }; this.H = new V3(); this.aim = new V3(); this.bm = new V3(); this.bax = new V3();
    this.st = this.alloc(24);                                                 // scalars: 0-2 the frame's up, 3 roll, 4 roll speed, 5 the pool's splash, 6-7 where, 8.. the head's own
    this.ch = new Chain(this, NS_, 0.36); this.bone = new Chain(this, NBN); this.chains.length = 0; this.bone.w[0] = 0; this.bone.w[NBN - 1] = this.bone.w[NBN - 2] = 0.35;
    const cl = (this.hook.y - this.boneRest.y - BONE_L / 2) / (NBN - 2); this.boneRests = () => { for (let i = 0; i < NBN - 1; i++) this.bone.rest[i] = i === NBN - 2 ? BONE_L : cl; };
    this.drops = this.alloc(NDROP * 8); this.nextDrop = this.alloc(1);
    this.stalkS = new Surf(64, 30, this.mat, this.grp); this.boneS = new Surf(40, 18, this.mat, this.grp); this.cordS = new Surf(40, 7, this.mat, this.grp);
    this.girl = HER && !ext ? new Girl(this) : null; if (HER) { this.boneS.mesh.visible = this.cordS.mesh.visible = false; } this.parts = new Parts(this.grp); this.strands = []; this.K = 1; this.cork = 0.06; this.rollT = 0; this.L = 1;
    this.head = CREATURES[kind].make(this); this.P = this.head.P; this.mem = this.buf.subarray(0, this.top); this.k = -1;
  }
  alloc(n) { const a = this.buf.subarray(this.top, this.top + n); this.top += n; if (this.top > this.buf.length) throw Error('state too small'); return a; }
  strand(a, b, r, brk) { this.strands.push(new Strand(this, a, b, r, brk)); }
  drip(p, v, r) { const i = this.nextDrop[0]; this.nextDrop[0] = (i + 1) % NDROP; this.drops.set([p.x, p.y, p.z, v.x, v.y, v.z, r * 0.75, 1], i * 8); }
  poke() { this.pokes.push(this.k + 2); for (const k of [...this.snaps.keys()]) if (k > this.k) this.snaps.delete(k); }
  forget() { this.snaps.clear(); }
  /* the muscle pose of the stalk: a cubic from the wall to where the head wants to be, corkscrewing slowly, waves of peristalsis */
  pose(c, t, init) {
    this.head.drive(c, t); const st = this.st, fH = init ? 1 : 1 - Math.exp(-(this.quick || 9) * DT);
    ['x', 'y', 'z'].forEach((e, i) => { st[8 + i] += (this.H[e] - st[8 + i]) * fH; this.H[e] = st[8 + i]; st[11 + i] += (this.aim[e] - st[11 + i]) * fH; this.aim[e] = st[11 + i]; }); this.aim.normalize();
    const { base, H, aim } = this, n = NS_, g = this.ch.g, L = H.distanceTo(base), k1 = 0.4 * L, k2 = 0.38 * L; this.L = L;
    v3_.subVectors(H, base); v4_.crossVectors(v3_, UP).normalize(); v5_.crossVectors(v4_, v3_).normalize();
    for (let i = 0; i < n; i++) { const s = i / (n - 1), a = 1 - s, b0 = a * a * a, b1 = 3 * a * a * s, b2 = 3 * a * s * s, b3 = s * s * s, ca = this.cork * Math.sin(Math.PI * s), ph = s * 7 - t * 1.05 - this.seed;
      const X = (e) => base[e] * (b0 + b1) + this.nW[e] * k1 * b1 + (H[e] - aim[e] * k2) * b2 + H[e] * b3 + (v4_[e] * Math.cos(ph) + v5_[e] * Math.sin(ph)) * ca;
      g[i * 3] = X('x'); g[i * 3 + 1] = X('y') - 0.1 * b1; g[i * 3 + 2] = X('z'); this.ch.k[i] = lerp(24, 13, s) * this.K; }
    this.ch.w[0] = this.ch.w[1] = 0; this.ch.w[n - 1] = 0.4; this.ch.restFromPose(init ? 0 : 25);
  }
  frame() { const p = this.ch.p, F = this.F, n = NS_, st = this.st; get(p, n - 1, F.H); F.T.copy(F.H).sub(get(p, n - 3, v0_)).normalize();
    F.N.set(st[0], st[1], st[2]).lerp(UP, 0.1); F.N.addScaledVector(F.T, -F.N.dot(F.T)).normalize(); st[0] = F.N.x; st[1] = F.N.y; st[2] = F.N.z; F.B.crossVectors(F.T, F.N); F.roll = st[3]; }
  boneAt() { if (this.ext) return this.ext.at(this); const p = this.bone.p, m = NBN - 2; get(p, m, v0_); get(p, m + 1, v1_); this.bm.copy(v0_).lerp(v1_, HER ? 0.8 : 0.5); this.bax.subVectors(v0_, v1_).normalize(); if (HER) this.bax.negate(); }
  reset(k) { this.mem.fill(0); this.k = k; this.boneRests(); const t = k * DT, b = this.bone; this.st[1] = 1;
    for (let i = 0; i < NBN; i++) { v0_.copy(this.hook); for (let j = 0; j < i; j++) v0_.y -= b.rest[j]; put(b.g, i, v0_); } b.init(); if (this.girl) { this.girl.reset(); const S = this.girl.sh; put(b.p, NBN - 2, v0_.copy(S).addScaledVector(this.fw, -0.17).addScaledVector(UP, -0.2)); put(b.p, NBN - 1, v0_.addScaledVector(this.fw, -0.13).addScaledVector(UP, 0.2)); this.girl.tie(); this.girl.limb(); b.q.set(b.p); } this.boneAt();
    const P = this.P; this.pose(((t % P) + P) % P, t, 1); this.ch.init(); this.frame(); this.head.reset(); for (const s of this.strands) s.reset(); }
  step() {
    const k = ++this.k, t = k * DT, P = this.P, c = ((t % P) + P) % P, st = this.st, ch = this.ch, b = this.bone;
    this.boneAt(); this.pose(c, t); ch.integrate(0.5, 0.6);
    if (this.pokes.includes(k)) for (let i = 2; i < NS_; i++) { const f = i / NS_ * 3.2 * DT; ch.p[i * 3] += this.side.x * f; ch.p[i * 3 + 1] += f * 0.5; ch.p[i * 3 + 2] += this.side.z * f; }
    if (this.girl) this.girl.step(c, t); else if (!this.ext) { b.integrate(1, 0.8); put(b.p, 0, this.hook); }
    st[4] += (324 * (this.rollT - st[3]) - 2 * 0.3 * 18 * st[4]) * DT; st[3] += st[4] * DT;              // the head's roll: a sprung twist
    ch.lengths(5); if (!this.girl && !this.ext) b.lengths(14); this.frame(); this.head.step(c, t); if (this.girl) this.girl.after(); else if (!this.ext) b.lengths(6);
    for (const s of this.strands) s.step();
    const d = this.drops; st[5] *= Math.exp(-2.2 * DT);
    for (let i = 0; i < NDROP * 8; i += 8) if (d[i + 7]) { d[i + 4] -= G * DT; d[i] += d[i + 3] * DT; d[i + 1] += d[i + 4] * DT; d[i + 2] += d[i + 5] * DT; if (d[i + 1] < POOL_Y) { d[i + 7] = 0; st[5] = Math.min(1, st[5] * 0.6 + d[i + 6] * 90); st[6] = d[i]; st[7] = d[i + 2]; } }
    if (k % 60 === 0 && !this.ext) { this.snaps.set(k, this.mem.slice()); if (this.snaps.size > 60) this.snaps.delete(this.snaps.keys().next().value); }
  }
  /* go to time t: run on if it is just ahead, else from the nearest snapshot, else replay from a second before this cycle */
  seek(t) {
    const K = Math.floor(t * HZ + 1e-6);
    if (K < this.k || K - this.k > 150 || this.k < 0) { let best = -Infinity; for (const k of this.snaps.keys()) if (k <= K && k > best) best = k;
      const start = Math.floor(t / this.P) * this.P * HZ - HZ;
      if (best >= start) { this.mem.set(this.snaps.get(best)); this.k = best; if (this.girl) { this.girl.shoulder(); this.girl.limb(); } this.boneAt(); this.frame(); } else this.reset(Math.round(start)); }
    while (this.k < K) this.step();
  }
  draw(t) {
    const P = this.P, c = ((t % P) + P) % P, sd = this.seed, up = this.st.slice(0, 3), F0 = this.F, keep = [F0.N.clone(), F0.B.clone()]; this.boneAt(); this.frame(); this.st.set(up);     // drawing leaves the state as it was
    // the stalk: it thins as it stretches (constant volume), with peristalsis and whatever the head pumps up it
    resample(this.ch.p, NS_, 64); const thinK = Math.sqrt(clamp(1.02 / this.L, 0.7, 1.25)), bulge = this.head.bulge(c), r1 = this.head.neck || 0.043;
    skin(this.stalkS, 64, UP, (j) => { const s = j / 63, peri = 0.5 + 0.5 * Math.sin((s * 2.2 - t * 0.32 + sd) * TAU), b = bulge ? bulge[1] * gauss(s - bulge[0], 0.07) : 0;
      return [(r1 + 0.012 * (1 - s)) * lerp(thinK, 1, s ** 4) * (1 + 0.09 * peri * (1 - sm(0.8, 0.95, s)) + 0.8 * b * (1 - sm(0.9, 1, s))) + 0.05 * (1 - sm(0, 0.1, s)), 0, 0.7 * b, 0, s * 1.1]; },
      (j, th) => { const s = j / 63; return [1 + (0.06 * Math.sin(3 * th + s * 9 + sd) * Math.sin(s * 13 + sd) + 0.035 * Math.sin(5 * th - s * 7 + 2 * sd)) * (1 - s ** 6), 0]; });
    if (this.girl) this.girl.draw(c, t); else if (!this.ext) {   // the bone and its sinew
    const p = this.bone.p, m = NBN - 2; resample(p, NBN - 1, 40); skin(this.cordS, 40, v0_.set(1, 0, 0), (j) => [0.0042 * (1 + 0.25 * Math.sin(j * 2.3)), 0, 0.3, 0, j * 0.03]);
    get(p, m, v0_); get(p, m + 1, v1_); for (let j = 0; j < 40; j++) TC[j].lerpVectors(v0_, v1_, lerp(-0.04, 1.04, j / 39));
    skin(this.boneS, 40, v2_.set(1, 0, 0), (j) => { const s = j / 39, e = Math.min(s, 1 - s); return [(0.0135 + 0.017 * gauss(e - 0.075, 0.07)) * Math.sqrt(clamp(e / 0.045, 0, 1)) + 0.0003, 3, 0, 0, s * 0.27]; },
      (j, th) => { const e = Math.min(j, 39 - j) / 39; return [1 + 0.3 * gauss(e - 0.06, 0.08) * Math.cos(2 * th), 0]; }); }
    this.head.draw(c, t); for (const s of this.strands) s.draw();
    const pr = this.parts, d = this.drops; pr.begin(); for (let i = 0; i < NDROP * 8; i += 8) if (d[i + 7]) pr.drop(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5], d[i + 6]);
    for (let i = Math.floor((t - 1.2) * 3); i <= Math.floor(t * 3); i++) { const age = t - i / 3, life = 0.7 + 0.5 * hash(i, sd + 41); if (age < 0 || age > life) continue; const an = hash(i, sd + 42) * TAU, rd = 0.05 + 0.5 * Math.sqrt(hash(i, sd + 43)); pr.bubble(this.boneRest.x + Math.cos(an) * rd, this.boneRest.z + Math.sin(an) * rd, (0.003 + 0.006 * hash(i, sd + 44)) * sst(age / 0.3) * (1 - sm(life - 0.06, life, age))); }
    pr.end(); F0.N.copy(keep[0]); F0.B.copy(keep[1]);
  }
  /* pull the bone and the particles that hold it together (both give, by mass): holders [[chain, i]...] toward the bone's point f */
  hold(list, f, st) { const b = this.bone.p, a = (NBN - 2) * 3, e = a + 3, o = v0_.set(0, 0, 0); if (!list.length) return; for (const [C, i] of list) o.add(get(C.p, i, v1_)); o.multiplyScalar(1 / list.length);
    ['x', 'y', 'z'].forEach((x, q) => { const d = (o[x] - lerp(b[a + q], b[e + q], f)) * st; b[a + q] += d * 0.7; b[e + q] += d * 0.7; for (const [C, i] of list) C.p[i * 3 + q] -= d * 0.3 * C.w[i]; }); }
}
/* a mucus strand between two moving anchors: it sags, stretches thin, and snaps in the middle past brk metres; the halves recoil and drip;
   when the anchors touch again it glues back */
class Strand {
  constructor(cr, a, b, r, brk) { this.cr = cr; this.a = a; this.b = b; this.r = r; this.brk = brk; this.c = new Chain(cr, STR_N); cr.chains.pop(); this.f = cr.alloc(2); this.S = [new Surf(12, 6, mucusMat, cr.grp), new Surf(12, 6, mucusMat, cr.grp)]; this.half = new Float64Array(15); }
  reset() { this.a(v0_); this.b(v1_); for (let i = 0; i < STR_N; i++) put(this.c.g, i, v2_.lerpVectors(v0_, v1_, i / (STR_N - 1))); this.c.init(); this.f[0] = 0; }
  step() { const C = this.c, n = STR_N, f = this.f; this.a(v0_); this.b(v1_); const D = v0_.distanceTo(v1_), m = (n - 1) / 2;
    put(C.g, 0, v0_); put(C.g, n - 1, v1_); C.w[0] = C.w[n - 1] = 0; C.integrate(1, 5);
    if (!f[0] && D > this.brk) { f[0] = 1; f[1] = 0; get(C.p, m, v2_); this.cr.drip(v2_, v3_.set(0, -0.1, 0), 0.0045); }
    else if (f[0]) { f[1] += DT; if (D < 0.022 && f[1] > 0.6) f[0] = 0; }
    const L = f[0] ? this.brk * (0.3 + 0.35 * Math.exp(-f[1] * 5)) * Math.exp(-f[1] * 0.35) : D * 1.05 + 0.004; for (let i = 0; i < n - 1; i++) C.rest[i] = f[0] && i === m ? 0 : L / (n - 1);
    if (f[0]) { this.part(0, m); this.part(m + 1, n - 1); } else C.lengths(5); }
  part(i0, i1) { const C = this.c, p = C.p; for (let it = 0; it < 4; it++) for (let i = i0; i < i1; i++) { const a = i * 3, b = a + 3, ws = C.w[i] + C.w[i + 1], dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-9, f = (d - this.c.rest[Math.min(i, 1)]) / (d * ws);
    p[a] += dx * f * C.w[i]; p[a + 1] += dy * f * C.w[i]; p[a + 2] += dz * f * C.w[i]; p[b] -= dx * f * C.w[i + 1]; p[b + 1] -= dy * f * C.w[i + 1]; p[b + 2] -= dz * f * C.w[i + 1]; } }
  draw() { const n = STR_N, m = (n - 1) / 2, cut = this.f[0], p = this.c.p, D = Math.hypot(p[0] - p[24], p[1] - p[25], p[2] - p[26]), th = Math.sqrt(clamp(0.03 / Math.max(D, 0.008), 0.12, 1.3));
    if (!cut) { resample(p, n, 12); const S = this.S[0]; S.hide(D < 0.006); this.S[1].hide(true); skin(S, 12, v0_.set(0.3, 1, 0.2), (j) => { const w = Math.abs(2 * j / 11 - 1); return [this.r * lerp(th, 1, w ** 3), 5, 0, 0, j * 0.01]; }); return; }
    for (let h = 0; h < 2; h++) { const q = this.half, cnt = h ? n - 1 - m : m + 1; for (let i = 0; i < cnt; i++) { const s = (h ? n - 1 - i : i) * 3; q[i * 3] = p[s]; q[i * 3 + 1] = p[s + 1]; q[i * 3 + 2] = p[s + 2]; }
      resample(q, cnt, 12); const S = this.S[h], g = Math.exp(-this.f[1] * 0.35); S.hide(false); skin(S, 12, v0_.set(1, 0.1, 0.2), (j) => { const s = j / 11; return [this.r * g * (0.85 - 0.5 * s + 0.9 * gauss(s - 0.88, 0.09)) * (j === 11 ? 0.1 : 1), 5, 0, 0, s * 0.03]; }); } }
}

/*GIRLSRC*/
const CREATURES = {};
/* ---- 1. SPLIT JAW: an eyeless snout, one upper jaw over a lower jaw that splits down the chin into two mandibles, webbed between. Each
   jaw is a sprung hinge with a flexing tip; fangs along every edge hook in and back. It snaps when the bone is really inside its mouth. ---- */
const jawOf = (bare, solo) => ({ label: bare ? 'Jaw + bare everter' : 'Jaw + filaments', make(cr) {
  const P = 8, HA = 0.075, LJ = 0.25, D2R = Math.PI / 180, SEAM = 78 * D2R, GAP = 0.05, st = cr.st, F = cr.F;
  const J = [{ a: -SEAM + GAP, b: SEAM - GAP, up: 1, sg: 0 }, { a: SEAM + GAP, b: Math.PI - GAP * 0.7, up: -1, sg: 1 }, { a: Math.PI + GAP * 0.7, b: TAU - SEAM - GAP, up: -1, sg: -1 }];
  const q = cr.alloc(6 * 2 + 8), JS = J.map((_, i) => new Surf(22, 36, cr.mat, cr.grp)), skull = new Surf(14, 40, cr.mat, cr.grp), maw = new Surf(9, 30, cr.mat, cr.grp), teeth = new Inst(fangGeo, cr.mat, 240, cr.grp);
  // q: [upper, drop, split, flex up, flex low] angles 0-4, their speeds 5-9, 10-12 the head's last velocity, 13 snapped, 14 holding, 15 snap time, 16.. smoothed acceleration
  const rad = (u) => (u < 0.22 ? lerp(0.066, 0.079, sst(u / 0.22)) : lerp(0.079, 0.034, Math.pow((u - 0.22) / 0.78, 1.25))) * Math.sqrt(clamp((1 - u) / 0.09, 0, 1) * 0.999 + 0.001);
  // a jaw-local point (x up, y side, z along) swung about its hinge, into the world
  const swing = (i, x, y, z, u, out, dir) => { const jw = J[i], f = 0.85 + 0.3 * u, fx = (i ? q[4] : q[3]) * u * u, a = (i ? q[1] : q[0]) * f + fx, ca = Math.cos(a), sa = Math.sin(a) * jw.up, px = dir ? 0 : 0.018 * jw.up;
    let X = (x - px) * ca + z * sa + px, Z = -(x - px) * sa + z * ca, Y = y; if (jw.sg) { const b = q[2] * f * jw.sg, cb = Math.cos(b), sb = Math.sin(b), py = dir ? 0 : 0.02 * jw.sg, y0 = Y - py; Y = y0 * cb + Z * sb + py; Z = -y0 * sb + Z * cb; }
    const cr_ = Math.cos(F.roll), sr = Math.sin(F.roll), n = X * cr_ - Y * sr, b2 = X * sr + Y * cr_; if (!dir) { out.copy(F.H); Z += HA; } else out.set(0, 0, 0); return out.addScaledVector(F.T, Z).addScaledVector(F.N, n).addScaledVector(F.B, b2); };
  const wallK = (u) => 0.02 * (1 - u) + 0.006;
  const jawPt = (i, u, s, inner, out) => { const jw = J[i], th = lerp(jw.a, jw.b, s), r0 = rad(u), e = Math.min(s, 1 - s), r = inner ? Math.max(0.002, r0 - wallK(u) * lerp(0.55, 1, sst(e / 0.18))) : r0 * (1 + (i ? 0.03 * Math.sin(th * 7 + u * 9) : 0.1 * gauss(Math.abs(th) - 0.62, 0.3) * sm(0, 0.25, u) * (1 - sm(0.5, 0.95, u)) + 0.035 * Math.sin(u * 46) * gauss(th, 0.5)));
    return swing(i, r * Math.cos(th), r * Math.sin(th), u * LJ, u, out); };
  /* the webs: an elastic lattice pinned to two jaw edges */
  const webs = [[1, 1, 2, 0, 9, 9, 0.02, 0.72], [0, 1, 1, 0, 7, 7, 0.0, 0.4], [2, 1, 0, 0, 7, 7, 0.0, 0.4]].map(([ia, sa, ib, sb, nu, nv, u0, u1]) => ({ ia, sa, ib, sb, nu, nv, u0, u1, p: cr.alloc(nu * nv * 3), q: cr.alloc(nu * nv * 3), S: new Sheet(nu, nv, cr.mat, cr.grp), wide: 0 }));
  const webPins = (w, j) => { const u = lerp(w.u0, w.u1, j / (w.nu - 1)); jawPt(w.ia, u, w.sa, true, v0_); jawPt(w.ib, u, w.sb, true, v1_); };
  const webInit = (w) => { for (let j = 0; j < w.nu; j++) { webPins(w, j); for (let k = 0; k < w.nv; k++) put(w.p, j * w.nv + k, v2_.lerpVectors(v0_, v1_, k / (w.nv - 1))); } w.q.set(w.p); };
  const pull = (p, a, b, rest, wa, wb, s) => { a *= 3; b *= 3; const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d <= rest || d < 1e-9) return; const f = s * (d - rest) / (d * (wa + wb)); p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa; p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb; };
  const webStep = (w) => { const { p, q: o, nu, nv } = w;
    for (let j = 0; j < nu; j++) for (let k = 1; k < nv - 1; k++) for (let a = 0; a < 3; a++) { const e = (j * nv + k) * 3 + a, v = (p[e] - o[e]) * 0.965; o[e] = p[e]; p[e] += v - (a === 1 ? 6 * TUNE.grav * DT * DT : 0); }
    for (let j = 0; j < nu; j++) { webPins(w, j); put(p, j * nv, v0_); put(p, j * nv + nv - 1, v1_); if (j === nu - 1) w.wide = v0_.distanceTo(v1_); }
    for (let it = 0; it < 3; it++) for (let j = 0; j < nu; j++) for (let k = 0; k < nv - 1; k++) { const a = j * nv + k; pull(p, a, a + 1, 0.004, k ? 1 : 0, k < nv - 2 ? 1 : 0, 0.4); if (j < nu - 1 && k) pull(p, a, a + nv, LJ * (w.u1 - w.u0) / (nu - 1) * 0.72, 1, 1, 0.4); } };
  const mouth = (o) => o.copy(F.H).addScaledVector(F.T, HA + LJ * 0.52);
  const seams = [[0, 1, 1, 0], [0, 0, 2, 1], [1, 1, 2, 0]]; seams.forEach(([a, sa, b, sb], i) => { for (const u of [0.62, 0.9]) cr.strand((o) => jawPt(a, u, sa, true, o), (o) => jawPt(b, u + 0.03, sb, true, o), 0.0042, 0.07 + 0.05 * hash(i, 5 + u * 10)); });
  cr.strand((o) => jawPt(0, 0.5, 0.5, true, o), (o) => jawPt(1, 0.55, 0.7, true, o), 0.0045, 0.17); cr.strand((o) => jawPt(0, 0.4, 0.3, true, o), (o) => jawPt(2, 0.5, 0.4, true, o), 0.004, 0.2);
  /* the everter lives in its throat. The jaws' own 8 s clock waits, gaping, for WAIT seconds while the everter goes out, clings, spews and
     is whipped back in; then they strike at whatever is left. */
  const HOLD = 3.9, WAIT = 6, cj = (c) => (c < HOLD ? c : c < HOLD + WAIT ? HOLD : c - WAIT), ce = (c) => 2.1 + (c - 3.4) * 1.1;
  const W = EVW(bare), E = solo ? null : everter(cr, { bare, SH: 0.03, REACH: 0.42, back: [8.35, 0.25, 8.65, 9.05], idleM: (v) => jawPt(1, 0.97, 0.96, false, v) });
  const jaws = { bulge: (c) => (c > 4.9 && c < 6 ? [1 - sm(4.9, 6, c), 0.5] : null),
    grip() { return q[14] && mouth(v0_).distanceTo(cr.bm) < 0.06 ? 99 : 0; },
    phase: (c) => (c < 2.5 ? 'stalking' : c < 3.1 ? 'the jaw drops' : c < 4.05 ? 'the chin splits' : c < 4.35 ? 'strike' : c < 6.05 ? (q[14] ? 'caught: shaking it' : HER ? 'the teeth clash, just short' : 'missed') : 'lets go'),
    drive(c, t) { const sd = cr.seed, idle = 1 - win(c, 2.2, 2.8, 6.4, 7.6), rear = win(c, 2.6, 3.9, 4.04, 4.08), hit = c > 4.04 && c < 6.05, thr = win(c, 4.55, 4.7, 5.7, 6.0), bone = hit && !q[14] && !HER ? cr.bm : cr.boneRest;
      const H = cr.H.copy(cr.home).addScaledVector(cr.side, (0.13 * Math.sin(t * 0.9 + sd) + 0.05 * Math.sin(t * 2.1)) * (0.25 + 0.75 * idle)); H.y += 0.05 * Math.sin(t * 0.7 + sd) + 0.05 * Math.sin(t * 1.6) * idle + 0.07 * rear;
      cr.aim.copy(cr.boneRest).sub(H).normalize(); H.addScaledVector(cr.aim, 0.1 * gauss(c - 1.3, 0.16) - 0.16 * rear);
      if (hit) { cr.aim.copy(bone).sub(cr.home).normalize(); H.copy(bone).addScaledVector(cr.aim, -(HA + LJ * 0.5) - (HER ? 0.22 : 0)); if (q[14]) H.addScaledVector(cr.fw, -0.13).addScaledVector(cr.side, 0.2 * thr * Math.sin(c * TAU * 2.1)).addScaledVector(UP, 0.07 * thr * Math.sin(c * TAU * 3.1)); }
      cr.quick = c > 4.04 && c < 4.5 ? 26 : q[14] ? 22 : 7; cr.K = c > 4.04 && c < 4.5 ? 1.9 : q[14] ? 1.7 : 1; cr.cork = 0.05 * (0.4 + 0.6 * idle); cr.rollT = 0.22 * Math.sin(t * 0.8 + sd) * idle + 0.75 * thr * Math.sin(c * TAU * 2.1 + 0.9); },
    reset() { webs.forEach(webInit); },
    step(c, t) {
      get(cr.ch.p, NS_ - 1, v0_); get(cr.ch.q, NS_ - 1, v1_); v0_.sub(v1_).multiplyScalar(HZ);                       // the head's acceleration throws the jaws about
      for (let a = 0; a < 3; a++) { const v = v0_.getComponent(a), ac = clamp((v - q[10 + a]) * HZ, -60, 60); q[16 + a] += (ac - q[16 + a]) * 0.12; q[10 + a] = v; }
      const aUp = v1_.set(q[16], q[17], q[18]).dot(F.N), aF = v1_.dot(F.T);
      const D = mouth(v2_).distanceTo(cr.bm);
      if (solo) { q[13] = cr.ext.snap; q[14] = cr.ext.on; } else if (c < 4) { q[13] = 0; q[14] = 0; } if (!solo && c > 4.06 && c < 6.05 && !q[13] && (HER ? c > 4.3 : D < 0.05 || c > 4.45)) { q[13] = 1; q[15] = c; q[14] = !HER && D < 0.09 ? 1 : 0; for (let i = 0; i < 9; i++) cr.drip(jawPt(i % 3, 0.7, 0.5, false, v3_), v4_.copy(F.T).multiplyScalar(0.8 + hash(i, 3)).addScaledVector(F.B, 1.6 * (hash(i, 4) - 0.5)).addScaledVector(UP, 1.2 * hash(i, 5)), 0.003 + 0.004 * hash(i, 6)); }
      if (!solo && c > 6.05) q[13] = q[14] = 0;
      const op = sm(3.72, 4.02, c), snap = q[13], go = 1 - snap, after = win(c, 6.05, 6.15, 6.7, 7.3), br = 0.03 + 0.025 * Math.sin(t * 1.9), alive = c < 6.05 ? 1 : 0, gulp = snap ? 0.05 * Math.max(0, Math.sin(c * 13)) : 0;
      const tg = [go * alive * (br + 0.22 * sm(2.55, 2.85, c) + 0.42 * op) + 0.4 * after + (c > 6.05 ? br : 0) + gulp, go * alive * (br * 1.3 + 0.36 * sm(2.5, 2.75, c) + 0.3 * op) + 0.5 * after + (c > 6.05 ? br : 0) + gulp, go * alive * (0.42 * sm(3.05, 3.3, c) + 0.1 * Math.sin(t * 9) * sm(3.2, 3.6, c) * (1 - op) + 0.36 * op) + 0.3 * after, 0, 0]; if (solo) { const g = cr.ext.gape, h = cr.ext.pry; tg[0] = snap ? h : br + 0.72 * g; tg[1] = snap ? h : br * 1.3 + 0.66 * g; tg[2] = snap ? 0.25 * h : 0.7 * g + 0.1 * Math.sin(t * 9) * g * (1 - g); }
      const w = snap ? 62 : 19, z = (snap ? 0.45 : 0.3) * TUNE.damp, ks = TUNE.stiff, floor = q[14] ? (solo ? cr.ext.floor : 0.1) : 0; let acc0 = 0, acc1 = 0;
      for (let i = 0; i < 3; i++) { const thr_ = i === 0 ? -aUp * 1.6 - aF * 0.6 * q[0] : i === 1 ? (aUp + 4 * TUNE.grav) * 1.6 : aF * -0.8; const acc = w * w * ks * (tg[i] - q[i]) - 2 * z * w * q[5 + i] + thr_; if (i === 0) acc0 = acc; if (i === 1) acc1 = acc;
        q[5 + i] += acc * DT; q[i] += q[5 + i] * DT; const lo = i < 2 ? floor : 0; if (q[i] < lo) { q[i] = lo; q[5 + i] *= -0.28; } if (q[i] > 1.15) { q[i] = 1.15; q[5 + i] *= -0.2; } }   // teeth clash and bounce
      for (const [i, a] of [[3, acc0], [4, acc1]]) { q[5 + i] += (-1100 * ks * q[i] - 2 * 0.18 * 33 * q[5 + i] - 0.16 * clamp(a, -900, 900)) * DT; q[i] = clamp(q[i] + q[5 + i] * DT, -0.3, 0.3); }
      if (q[14] && !solo) { const b = cr.bone.p, a = (NBN - 2) * 3; mouth(v2_).sub(cr.bm); const C = cr.ch, e = (NS_ - 1) * 3; for (let x = 0; x < 3; x++) { const d = v2_.getComponent(x) * 0.6; b[a + x] += d * 0.8; b[a + 3 + x] += d * 0.8; C.p[e + x] -= d * 0.2; } }   // the bite: it holds the bone, the bone tugs back
      webs.forEach(webStep);
      if (Math.floor(t * 1.7) !== Math.floor((t - DT) * 1.7) && !snap) cr.drip(jawPt(1 + Math.floor(t * 1.7) % 2, 0.95, 0.5, false, v3_), v4_.set(0, 0, 0), 0.0045); },
    draw(c, t) { cr.fill.value = 0.4 + 0.4 * sm(2.5, 4, c) * (1 - sm(6, 7, c)); const sd = cr.seed, L = 1.1;
      const pr = []; profile([[-0.03, 0.04, 0, 0, 0], [0, 0.0505, 0, 0, 0], [0.03, 0.058, 0, 0, 0], [0.06, 0.068, 1, 0.05, 0], [HA + 0.012, rad(0.05) * 1.0, 1, 0.1, 0], [HA + 0.008, 0.06, 2, 0, 0.2], [HA - 0.01, 0.054, 2, 0, 0.4]], 14, pr); revolve(skull, F, pr, 14, (j, th) => [1 + 0.05 * Math.cos(2 * th) * (j / 13), 0], L);
      const mp = []; for (let j = 0; j < 9; j++) { const f = j / 8; mp[j] = [HA + 0.004 - 0.07 * f, 0.058 * Math.sqrt(1 - f * f) + 0.0002, 2, 0, 0.3 + 0.7 * f, f * 0.07]; } revolve(maw, F, mp, 9, null, L + 0.5);
      for (let i = 0; i < 3; i++) { const S = JS[i], half = S.nc / 2; for (let j = 0; j < S.nr; j++) { const u = j / (S.nr - 1); for (let k = 0; k < S.nc; k++) { const inner = k >= half, s = inner ? 1 - (k - half) / (half - 1) : k / (half - 1), e = Math.min(s, 1 - s); jawPt(i, u, s, inner, v0_); S.set(j, k, v0_.x, v0_.y, v0_.z, L + u * LJ, lerp(J[i].a, J[i].b, s), inner ? 2 : 1, 0.5 * sm(0.55, 1, u) + 0.35 * (1 - sm(0, 0.12, e)), inner ? 0.35 * (1 - u) : 0, 0.055); } } S.finish(); }
      // fangs: out of every edge toward the jaw that meets it, hooked in and back to the throat; biggest near the front. A second, smaller row inside
      const fang = (i, u, s, sgn, h) => { const jw = J[i], th = lerp(jw.a, jw.b, s), r = rad(u) - wallK(u) * 0.45, cs = Math.cos(th), sn = Math.sin(th); swing(i, r * cs, r * sn, u * LJ, u, v0_); const id = Math.round(u * 997) + i * 1009 + sgn * 31, la = 1.15 * (hash(id, 61) - 0.5), ob = 0.2 + 0.75 * (hash(id, 62) - 0.5), tw = 1.3 * (hash(id, 63) - 0.5);     // each leans, splays and twists its own way
        swing(i, -sn * sgn - cs * ob, cs * sgn - sn * ob, 0.12 + la, u, v1_, true); swing(i, -cs - sn * tw, -sn + cs * tw, -0.75, u, v2_, true); teeth.put(v0_, v1_, v2_, h, 0.72 + 0.4 * hash(id, 64)); };
      for (let i = 0; i < 3; i++) for (const e of [0, 1]) { const chin = i && (i === 1 ? e : 1 - e), n = chin ? 11 : 13; for (let k = 0; k < n; k++) { const id = k + i * 20 + e * 50, f = (k + (i ? 0.5 : 0) + (chin && i === 2 ? 0.5 : 0) + 0.75 * (hash(id, 65) - 0.5)) / n, u = 0.13 + 0.8 * f, hh = hash(id, sd + 3); if (u > 0.95) continue;
          const h = (0.021 + 0.027 * gauss(f - 0.78, 0.24)) * (hh < 0.14 ? 0.42 : 0.62 + 0.72 * hash(id, 66) ** 1.4) * (chin ? 0.85 : 1), s = e ? 0.985 : 0.015; fang(i, u, s, e ? 1 : -1, h); if (hash(id, 67) > 0.72) fang(i, Math.min(0.95, u + 0.022), e ? 0.955 : 0.045, e ? 1 : -1, h * (0.45 + 0.3 * hash(id, 68))); } }     // uneven: stubs, long ones, a few crowded in behind
      for (let i = 0; i < 3; i++) for (const s of i ? [0.35, 0.68] : [0.25, 0.5, 0.75]) for (let k = 0; k < 7; k++) { const u = 0.1 + 0.1 * k + 0.03 * hash(k, 9 + i), jw = J[i], th = lerp(jw.a, jw.b, s), r = rad(u) - wallK(u); swing(i, r * Math.cos(th), r * Math.sin(th), u * LJ, u, v0_); const a1 = 0.9 * (hash(k + i * 9, 71) - 0.5), a2 = 0.9 * (hash(k + i * 9, 72 + s * 10) - 0.5); swing(i, -Math.cos(th) - a1 * Math.sin(th), -Math.sin(th) + a1 * Math.cos(th), -0.25 + a2, u, v1_, true); swing(i, a2, a1, -1, u, v2_, true); teeth.put(v0_, v1_, v2_, 0.008 + 0.013 * hash(k + i * 9 + s * 100, sd)); }
      teeth.end(); webs.forEach((w) => w.S.write(w.p, clamp(0.25 + w.wide * 5, 0, 1))); } };
  if (solo) return { P: 16, neck: 0.05, held: () => q[14] > 0, mouth, bulge: () => null, phase: () => '', drive: (c, t) => cr.ext.drive(cr, c, t), reset: jaws.reset, step: (c, t) => jaws.step(2, t), draw: (c, t) => jaws.draw(2, t) };
  return { held: () => E.latched() > 0, danger: (c) => 0.25 * sm(2.4, 2.9, c) * (1 - sm(12.6, 13.6, c)) + 0.35 * win(c, 3.6, 4.5, 11.4, 12.6) + 0.4 * win(c, 7.7, 8, 8.8, 9.3) + 0.4 * win(c, 9.8, 10.02, 10.8, 11.8), face: (c) => [['wary', 1 - win(c, 2.4, 2.8, 12, 13.2)], ['shock', win(c, 2.4, 2.7, 4, 4.8) + 1.5 * win(c, 9.85, 10, 10.7, 11.2)], ['terror', win(c, 4, 4.8, 6.1, 6.5) + win(c, 9, 9.3, 9.9, 10) + win(c, 10.7, 11.2, 12, 13)], ['strain', win(c, 6.1, 6.5, 7.8, 8)], ['pain', win(c, 7.8, 8, 9, 9.3)]], eye: (o) => o.copy(F.H).addScaledVector(F.T, 0.1), P: P + WAIT, neck: 0.05, jawGrip: jaws.grip, everGrip: E.grip, grip: () => (E.latched() ? E.grip() : jaws.grip()), bulge: (c) => jaws.bulge(cj(c)) || E.bulge(ce(c)),
    phase(c) { const e = ce(c); return c < 3.4 || c > HOLD + WAIT + 0.15 ? jaws.phase(cj(c)) : c > 9.75 ? 'rears back' : e < 3.5 ? 'the everter lurches out' : e < 4.7 ? W[0] : e < 5.8 - 0.4 * bare ? W[1] : e < 6.15 ? W[2] : e < E.S_ON ? 'the mouth clenches' : e < E.S_OFF ? 'spews' : 'whipped back in'; },
    drive(c, t) { jaws.drive(cj(c), t); const e = ce(c), w = win(e, 3.6, 4.6, 8.6, 9.2); if (w > 0) { cr.H.addScaledVector(cr.aim, 0.16 * w); cr.H.y -= 0.07 * w; E.stance(e); } },
    reset() { jaws.reset(); E.reset(); }, step(c, t) { jaws.step(cj(c), t); E.step(ce(c), t); }, draw(c, t) { jaws.draw(cj(c), t); E.draw(ce(c), t); } };
} });
CREATURES.jaw = jawOf(false); CREATURES.jawbare = jawOf(true); CREATURES.biter = jawOf(false, true);

/* ---- 2. CROWNED EVERTER: the everter, its proboscis ending in a puckered sphincter mouth inside a fringe of hair-thin filaments. The
   filaments pour out, feel for the bone and cling to it; the mouth oozes all the while, clenches three times, and spews acid over it. ---- */
/* the acid: parcels thrown from the mouth, each on its own ballistic path (so the stream whips as the mouth moves), drawn as one necking,
   beading stream; they shatter on the bone and shove it, and splash in the pool */
class Gush {
  constructor(cr, n = 100) { this.cr = cr; this.n = n; this.a = cr.alloc(n * 8); this.h = cr.alloc(1); this.S = new Surf(n + 1, 14, acidMat, cr.grp); this.R = new Float64Array(n + 1); this.E = new Float64Array(n + 1); }
  step(M, D, flow, v0, r) { const { a, cr, n } = this, k = cr.k;
    if (k % 2 === 0) { const i = this.h[0] = (this.h[0] + 1) % n, w = 0.05 + 0.03 * n1(k * 0.05, 4); a.set([M.x, M.y, M.z, D.x * v0 + v0 * w * n1(k * 0.045, 1), D.y * v0 + v0 * w * n1(k * 0.045, 2), D.z * v0 + v0 * w * n1(k * 0.045, 3), flow > 0.02 ? r * Math.sqrt(flow) : 0, k], i * 8); }
    const b = cr.bone.p, bq = cr.bone.q, e = (NBN - 2) * 3;
    for (let i = 0; i < n * 8; i += 8) { if (!(a[i + 6] > 0)) continue; a[i + 4] -= G * DT; a[i] += a[i + 3] * DT; a[i + 1] += a[i + 4] * DT; a[i + 2] += a[i + 5] * DT; const hs = hash(k, i);
      v0_.set(a[i], a[i + 1], a[i + 2]).sub(cr.bm); const f = v0_.dot(cr.bax); v1_.copy(v0_).addScaledVector(cr.bax, -f); const d = v1_.length();
      if (d < BONE_R + a[i + 6] * 0.4 && Math.abs(f) < BONE_L / 2) { v1_.multiplyScalar(1 / Math.max(d, 1e-6)); for (let x = 0; x < 3; x++) { const j = a[i + 3 + x] * a[i + 6] * 0.9 * DT; bq[e + x] -= j; bq[e + 3 + x] -= j; }     // it shoves the bone and bursts
        for (let q = 0; q < 2; q++) { const h1 = hash(k + q * 7, i + 1) - 0.5, h2 = hash(k + q * 5, i + 2); v2_.set(a[i + 3], a[i + 4], a[i + 5]).multiplyScalar(0.25 + 0.3 * h2).addScaledVector(v1_, 0.5 + 0.9 * h2).addScaledVector(cr.bax, 1.6 * h1).addScaledVector(cr.side, 1.4 * (hs - 0.5)); cr.drip(v3_.set(a[i], a[i + 1], a[i + 2]).addScaledVector(v1_, 0.012), v2_, a[i + 6] * (0.3 + 0.5 * h2)); } a[i + 6] = 0; continue; }
      if (cr.girl && a[i + 6] > 0.003 && cr.girl.hit(v3_.set(a[i], a[i + 1], a[i + 2]), a[i + 6] * 0.4, v4_)) { for (let q = 0; q < 2; q++) { const h2 = hash(k + q * 5, i + 2); cr.drip(v5_.copy(v3_).addScaledVector(v4_, 0.015), v2_.set(a[i + 3], a[i + 4], a[i + 5]).multiplyScalar(0.12).addScaledVector(v4_, 0.4 + 0.7 * h2).addScaledVector(cr.side, 1.1 * (hash(k, i + q) - 0.5)), a[i + 6] * (0.3 + 0.4 * h2)); } a[i + 6] = 0; continue; }
      if (a[i + 1] < POOL_Y) { const st = cr.st; st[5] = Math.min(1, st[5] + a[i + 6] * 9); st[6] += (a[i] - st[6]) * 0.2; st[7] += (a[i + 2] - st[7]) * 0.2; if (hs < 0.55 && a[i + 6] > 0.006) cr.drip(v3_.set(a[i], POOL_Y + 0.004, a[i + 2]), v2_.set(1.3 * (hash(k, i + 3) - 0.5), 0.6 + 0.8 * hash(k, i + 4), 1.3 * (hash(k, i + 5) - 0.5)), a[i + 6] * (0.25 + 0.4 * hs)); a[i + 6] = 0; } } }
  draw(M) { const { a, n, R, E, S } = this, h = this.h[0]; let any = false; TC[0].copy(M); R[0] = 0;
    for (let j = 1; j <= n; j++) { const i = ((h - j + 1 + n) % n) * 8, em = a[i + 7], age = (this.cr.k - em) * DT, r = a[i + 6]; if (r > 0) TC[j].set(a[i], a[i + 1], a[i + 2]); else TC[j].copy(TC[j - 1]);
      const sp = Math.hypot(a[i + 3], a[i + 4], a[i + 5]), v0 = r > 0.007 ? 1.9 : 0.16, ph = em * 0.29 + 1.8 * n1(em * 0.02, 5), brk = sm(0.1, 0.24, age), pin = sm(-0.35, 0.55, Math.sin(ph)) * (0.8 + 0.5 * hash(Math.floor(ph / TAU), 7));   // thins as it speeds up, then necks into gobbets
      R[j] = r > 0 ? Math.max(0.0011, r * Math.sqrt(Math.min(1, v0 / Math.max(sp, 0.01))) * (1 + 0.28 * Math.sin(em * 0.11)) * (1 - brk + brk * pin * 1.25)) : 0; if (r > 0) any = true; }
    S.hide(!any); if (!any) return; R[0] = R[1];
    for (let j = 0; j <= n; j++) { let m = R[j]; for (let q = Math.max(0, j - 4); q <= Math.min(n, j + 4); q++) { const d = TC[q].distanceTo(TC[j]); if (q !== j && d < R[q]) m = Math.max(m, Math.sqrt(R[q] * R[q] - d * d)); } E[j] = m; }
    for (let j = 1; j <= n; j++) if (TC[j].distanceTo(TC[j - 1]) > 0.06) E[j] = E[j - 1] = 0;                          // a gap in the stream: close both ends, draw nothing across it
   
    skin(S, n + 1, v3_.set(1, 0.2, 0.1), (j) => [E[j], 5, 0, 0, j * 0.02], (j, th) => [1 + 0.11 * Math.sin(2 * th + j * 0.5) + 0.07 * Math.sin(3 * th - j * 0.8), 0]); }
}
/* o: where it is rooted along the head's axis (SH), how far it reaches, sheath or bare (inside a mouth), when it withdraws (back), where the
   acid dribbles from while it is away (idleM), bare: no filaments, the mouth sunk in a funnel that clamps on like a lamprey. Its clock c runs 1.8 (stirs) .. 3.5 (out) .. 5-7.5 (clings) .. 7.12-8.35 (spews) .. back */
function everter(cr, o) {
  const bare = !!o.bare, NF = bare ? 0 : 44, NPc = 14, NC = HER ? 27 : 17, SH = o.SH, REACH = o.REACH, NB = Math.round(REACH / 0.0068), CARRY = bare ? 0.037 + BONE_R : 0.115, BK = o.back, RS = REACH / 0.31, F = cr.F, sd = cr.seed, CL = [[6.25, 0.55], [6.6, 0.8], [6.98, 1]], S_ON = 7.12, S_OFF = 8.35;
  const main = new Chain(cr, NPc, 0.3), latch = cr.alloc(1);
  const fil = Array.from({ length: NF }, (_, i) => Object.assign(new Chain(cr, NC, 0.4), { i, an: (i + 0.5 * (hash(i, sd) - 0.5)) / NF * TAU, L: (i % 2 ? 0.17 : 0.24) + 0.07 * hash(i, sd + 1), r0: i % 2 ? 0.0305 : 0.0355, a0: 3.55 + 0.75 * hash(i, sd + 2), b0: BK[0] + BK[1] * hash(i, sd + 3), grips: HER ? i % 9 !== 4 : i % 3 !== 2, side: cr.alloc(2), gr: 0, sn: 0, en: 1 }));
  const sheath = o.sheath && new Surf(34, 44, cr.mat, cr.grp), prob = new Surf(NB, 34, cr.mat, cr.grp), bud = new Surf(56, 72, cr.mat, cr.grp), FR = HER ? 84 : 44, HC = 6, hair = bare ? null : new Surf(NF * FR, HC, cr.mat, cr.grp), prS = [], prB = [], acid = new Gush(cr);
  if (!bare) { const ix = hair.mesh.geometry.index.array, keep = []; for (let j = 0; j < NF * FR - 1; j++) if ((j + 1) % FR) for (let q = 0; q < HC * 6; q++) keep.push(ix[j * HC * 6 + q]); hair.mesh.geometry.setIndex(keep); }     // one mesh, no skin between one filament and the next
  const ext = (c) => RS * (0.09 * sm(2.2, 2.36, c) + 0.09 * sm(2.75, 2.9, c) + 0.13 * sm(3.25, 3.5, c)) * (1 - sm(BK[2], BK[3], c)) + (o.sheath ? 0.012 : 0) * Math.max(0, Math.sin(c * 1.7)) ** 4 * (1 - sm(1.8, 2, c)) + (bare ? 0.05 * win(c, 4.7, 5.15, 5.7, 6.1) : 0);
  const out = (m, c) => (0.3 * sm(m.a0, m.a0 + 0.12, c) + 0.7 * sm(m.a0 + 0.2, m.a0 + 0.6, c)) * (1 - sm(m.b0, m.b0 + 0.3, c));
  const bloom = (c) => win(c, 3.3, 3.8, BK[2] - 0.2, BK[2] + 0.2), grab = (c) => win(c, 5.0, 5.8, 7.25, 7.55), blast = (c) => win(c, S_ON, S_ON + 0.09, S_OFF - 0.3, S_OFF);
  const clench = (c) => { let v = 0; for (const [tk, s] of CL) { const x = c - tk; v = Math.max(v, s * sm(-0.09, 0, x) * (1 - sm(0.05, 0.27, x))); } return v; };
  const Tt = new V3(0, 0, 1), Nt = new V3(1, 0, 0), Bt = new V3(), tip = new V3(), M = new V3();
  const lip = (c, t) => { const op = blast(c), wind = win(c, 5.9, 6.6, 8.3, 8.9), ooze = 0.5 + 0.5 * Math.sin(t * 2.3); return { op, cl: clench(c) * (1 - op), pout: 0.007 * wind + 0.007 * clench(c) + 0.004 * op, ap: Math.max(0.0012, 0.0025 + 0.002 * ooze - 0.003 * clench(c) + op * (0.0145 + 0.002 * Math.sin(t * 17))) }; };
  const tipFrame = (c, t) => { get(main.p, NPc - 1, tip); Tt.copy(tip).sub(get(main.p, NPc - 3, v0_)); if (Tt.lengthSq() < 1e-8) Tt.copy(F.T); Tt.normalize(); Nt.copy(F.N).addScaledVector(Tt, -F.N.dot(Tt)).normalize(); Bt.crossVectors(Tt, Nt);
    if (ext(c) > 0.03) M.copy(tip).addScaledVector(Tt, (bare ? 0.016 : 0.04) + lip(c, t).pout); else if (o.idleM) o.idleM(M); else M.copy(F.H).addScaledVector(F.T, SH + 0.003); };
  const pinMain = () => { for (let i = 0; i < 2; i++) { v0_.copy(F.H).addScaledVector(F.T, SH - 0.012 + main.rest[0] * i); put(main.p, i, v0_); put(main.g, i, v0_); } };
  const pose = (c, t) => { const E = Math.max(0.004, ext(c)), wr = (1 - 0.6 * grab(c)) * (1 - 0.5 * blast(c));
    for (let j = 0; j < NPc; j++) { const s = j / (NPc - 1), v = E * s, bd = Math.pow(v / REACH, 1.5) * REACH; v0_.copy(F.H).addScaledVector(F.T, SH - 0.012 + v).addScaledVector(F.N, 0.3 * Math.sin(t * 2.0 - v * 18 + sd) * bd * wr + 0.12 * bd).addScaledVector(F.B, 0.32 * Math.cos(t * 1.5 - v * 14) * bd * wr); put(main.g, j, v0_); main.k[j] = lerp(34, 17, s); main.w[j] = j < 2 ? 0 : j === NPc - 1 ? 0.4 : 1; main.rest[j] = E / (NPc - 1); }
    if (bare) { const h = win(c, 4.5, 5.0, 7.0, 7.15); if (h > 0) { v0_.copy(cr.bm).addScaledVector(v1_.copy(cr.bm).sub(F.H).normalize(), -0.05).sub(get(main.g, NPc - 1, v2_)); const d = v0_.length(); v0_.multiplyScalar(h * Math.min(1, 0.26 / Math.max(d, 1e-6)));     // it homes in, and its muscle stiffens to press
      for (let j = 2; j < NPc; j++) { const s = j / (NPc - 1); get(main.g, j, v1_).addScaledVector(v0_, Math.pow(s, 1.4)); put(main.g, j, v1_); main.k[j] *= (1 + 1.8 * h) * (HER && latch[0] ? 1.6 : 1); } } } };
  const reflect = (x, a, b) => { const w = b - a, y = Math.abs(((x - a) % (2 * w) + 2 * w) % (2 * w)); return a + (y > w ? 2 * w - y : y); };
  const shaft = (f, an = 0) => HER ? cr.girl.armR(f, an) : 0.0135 + 0.017 * gauss(0.5 - Math.abs(f) / BONE_L * 0.926 - 0.075, 0.07);                   // the bone's own drawn radius, f metres from its middle
  /* a filament: rooted on the bud's rim, its first link pointing out of the skin. Free, waves run round the fringe like an anemone's; it
     jerks in at each clench and is thrown back flat when the mouth spews. Gripping, it lies along the bone in a loose turn */
  const filPose = (m, c, t) => { const ca = Math.cos(m.an), sa = Math.sin(m.an), op = blast(c), cl = clench(c), gr = m.gr = m.grips ? sm(0.35 * hash(m.i, 6), 0.6 + 0.4 * hash(m.i, 6), grab(c)) : 0, e = Math.max(0.02, out(m, c)), L = m.L * e * (HER ? 1 + 1.35 * gr : 1);     // on her they stretch as they wind, turn after turn
    const seek_ = win(c, 4.5, 5.2, 7.0, 7.3), sp0 = lerp(0.95 - 0.55 * seek_, 1.9, op) - 0.3 * cl, L2 = L / (NC - 1); let f = 0.016, o = m.r0, w = 0; v1_.copy(cr.bax); v2_.copy(cr.fw).negate().addScaledVector(v1_, cr.fw.dot(v1_)).normalize(); v3_.crossVectors(v1_, v2_);
    /* the wrap, laid out by length so nothing bunches: straight from the root to where it just touches the shaft, on its own side, then a
       helix round it; it first lays itself past the bone, then winds on from the point of contact out to the tip */
    if (!(gr > 0)) m.side.fill(0);
    let x0 = 0, y0 = 0, a0 = 0, xt = 0, yt = 0, at = 0, D = 0, d = 1, pd = 1, pt = 0, Rb = 0.015, wound = 0; const lay = HER ? 0.0004 + 0.0016 * hash(m.i, 21) : 0.0012 + 0.0022 * hash(m.i, 21), sq = HER ? 0.12 + 0.3 * hash(m.i, 22) : 0.13 + 0.17 * hash(m.i, 22), a00 = HER ? cr.girl.armA(v2_) : 0, cq = Math.sqrt(1 - sq * sq), near = sm(0, 0.45, gr);
    if (gr > 0) { v0_.copy(tip).addScaledVector(Tt, 0.026).addScaledVector(Nt, ca * m.r0).addScaledVector(Bt, sa * m.r0).sub(cr.bm); x0 = v0_.dot(v2_); y0 = v0_.dot(v3_); a0 = v0_.dot(v1_); if (!m.side[0]) { m.side[0] = sa * Bt.dot(v3_) >= 0 ? 1 : -1; m.side[1] = Math.sign(Nt.dot(v1_)) || 1; } d = m.side[0];     // which way round it goes is settled when it takes hold, not argued over at every step
      at = HER ? -0.05 + 0.035 * ca * m.side[1] + 0.1 * (hash(m.i, 12) - 0.5) : (0.2 * ca * m.side[1] + 0.16 * (hash(m.i, 12) - 0.5)) * BONE_L; pd = HER ? (hash(m.i, 23) > 0.5 ? 1 : -1) : at >= 0 ? 1 : -1; const rho = Math.max(Math.hypot(x0, y0), HER ? 0.045 : 0.02); for (let q = 0; q < 3; q++) { Rb = Math.min(rho * 0.98, shaft(at, a00 + pt) + lay); pt = Math.atan2(y0, x0) + d * Math.acos(Rb / rho); }
      xt = Math.cos(pt) * Rb; yt = Math.sin(pt) * Rb; D = Math.hypot(xt - x0, yt - y0, at - a0); wound = Math.max(0, L - D) * sm(0.3, 1, gr); m.sn = D / L; m.en = (D + wound) / L; }
    for (let j = 0; j < NC; j++) { const s = j / (NC - 1); if (j) { const sp = sp0 * (0.75 + 0.5 * s) + (0.45 + 0.25 * op) * Math.sin(t * (2.6 + 5 * op) - s * 5.5 + 3 * m.an + 1.5 * hash(m.i, 9)) * s + (m.i % 5 === 0 ? 0.9 * s * s : 0), sw = 0.7 * Math.sin(t * 1.9 - s * 4.5 + m.i * 1.7) * s; f += Math.cos(sp) * L2; o += Math.sin(sp) * Math.cos(sw) * L2; w += Math.sin(sw) * Math.sin(sp + 0.4) * L2; }
      v0_.copy(tip).addScaledVector(Tt, f).addScaledVector(Nt, ca * o - sa * w).addScaledVector(Bt, sa * o + ca * w);
      if (gr > 0 && j > 1) { const arc = j * L2; let X, Y, A;
        if (arc <= D) { const h = arc / D; X = lerp(x0, xt, h); Y = lerp(y0, yt, h); A = lerp(a0, at, h); }
        else { const e = arc - D, on = Math.min(e, wound), an = pt + d * on * cq / Rb, fr = e - on; A = at + pd * sq * e; if (HER) A = reflect(A, -0.135, 0.035); const R = shaft(A, a00 + an) + lay; X = Math.cos(an) * R - d * Math.sin(an) * fr * cq; Y = Math.sin(an) * R + d * Math.cos(an) * fr * cq; }
        v4_.copy(cr.bm).addScaledVector(v1_, A).addScaledVector(v2_, X).addScaledVector(v3_, Y); v0_.lerp(v4_, near); }
      if (gr > 0 && j > 1) { get(m.g, j, v4_); const h = v0_.distanceTo(v4_), lim = 1.5 * DT; if (h > lim) v0_.sub(v4_).multiplyScalar(lim / h).add(v4_); }     // a filament re-lays itself at 1.5 m/s at most: with the arm end-on to the mouth the turns would otherwise spin
      put(m.g, j, v0_); m.k[j] = lerp(34, 13, s) * (1 + (HER ? 4.2 : 2.6) * gr + 0.6 * op); m.w[j] = j < 2 ? 0 : 1; m.rest[j] = L2; } };
  const pinFil = (m) => { const ca = Math.cos(m.an), sa = Math.sin(m.an); for (let j = 0; j < 2; j++) { const d = j * m.rest[0], o = m.r0 + d * 0.6; v0_.copy(tip).addScaledVector(Tt, 0.026 + d * 0.8).addScaledVector(Nt, ca * o).addScaledVector(Bt, sa * o); put(m.p, j, v0_); put(m.g, j, v0_); } };
  const rimAt = (th, v) => v.copy(tip).addScaledVector(Tt, 0.04).addScaledVector(Nt, 0.041 * Math.cos(th)).addScaledVector(Bt, 0.041 * Math.sin(th));
  if (bare) [[0.5, 3.4], [1.7, 4.3], [2.5, 5.9], [5.5, 3.9]].forEach(([a, b], i) => cr.strand((v) => rimAt(a, v), (v) => rimAt(b, v), 0.0024, 0.3));                         // slime strung across the funnel
  else for (let i = 0; i < 5; i++) { const A = fil[i * 7 % NF], B = fil[(i * 7 + 2) % NF]; cr.strand((v) => get(A.p, 10, v), (v) => get(B.p, 10, v), 0.0015, 0.05 + 0.03 * hash(i, 8)); }
  if (o.sheath) for (let i = 0; i < 3; i++) cr.strand((v) => v.copy(F.H).addScaledVector(F.T, SH).addScaledVector(F.N, 0.03 * Math.cos(i * 2.1)).addScaledVector(F.B, 0.03 * Math.sin(i * 2.1)), (v) => get(main.p, 5 + i * 2, v), 0.0034, 0.08 + 0.04 * i);
  return { gush: acid, dbg: () => [latch[0], tip.distanceTo(cr.bm), F.H.distanceTo(cr.bm), F.H.distanceTo(tip), Tt.dot(F.T), v0_.copy(cr.bm).sub(tip).normalize().dot(Tt), cr.bm.distanceTo(cr.boneRest)], S_ON, S_OFF, latched: () => latch[0], bulge: (c) => (c > 1.9 && c < 3.5 ? [sm(1.9, 3.4, c) * 1.05, 0.9] : c > 5.9 && c < 7.2 ? [sm(5.9, 7.1, c) * 1.08, 1.3] : c > 7.2 && c < 8.3 ? [((c - 7.2) * 2.6) % 1.05, 0.55] : null),
    grip() { if (bare) { if (!latch[0]) return 0; v0_.copy(cr.bm).sub(tip); const L = v0_.length(); return L < CARRY + 0.045 && v0_.dot(Tt) > 0.6 * L ? 99 : 0; } let n = 0; for (const m of fil) for (let j = 2; j < NC; j++) { get(m.p, j, v0_).sub(cr.bm); const a = clamp(v0_.dot(cr.bax), -BONE_L / 2, BONE_L / 2); if (v0_.addScaledVector(cr.bax, -a).length() < BONE_R + 0.012) n++; } return n; },
    /* the head's part in it: moves H to its stand-off, hauls back once it clings, recoils at each clench and lunges into the spew */
    stance(c) { const H = cr.H, reach = HER ? win(c, 4.4, 5.2, 8.0, 8.8) : win(c, 4.4, 5.2, 5.9, 6.2), haul = win(c, 5.9, 6.2, 8.2, 8.8), jerk = win(c, 5.9, 6.0, 6.3, 6.5); v0_.copy(cr.boneRest).addScaledVector(cr.fw, -(SH + REACH + (bare ? 0.015 : CARRY))); v0_.y += 0.05; H.lerp(v0_, reach);
      H.addScaledVector(cr.fw, (HER ? 0 : -0.1) * haul - (HER ? 0.03 : 0.05) * jerk - 0.05 * clench(c) + 0.07 * gauss(c - S_ON - 0.08, 0.12)); H.y += (HER ? -0.03 : 0.04) * haul; cr.aim.copy(cr.boneRest).sub(H).normalize(); cr.quick = 9 + 8 * haul; cr.K = 1 + 0.5 * reach + 0.5 * haul; },
    reset() { tip.copy(F.H); pose(0, 0); main.init(); tipFrame(0, 0); fil.forEach((m) => { filPose(m, 0, 0); m.init(); }); },
    step(c, t) { pose(c, t); main.zeta = HER && latch[0] ? 0.75 : 0.3; main.integrate(0.7, 1); pinMain(); main.lengths(6); tipFrame(c, t);
      let hits = 0; if (bare && ext(c) > 0.1) { if (hitBone(main, NPc - 1, 0.055 - BONE_R, cr.bone, 0.3) > 0) hits = 9; get(main.p, NPc - 1, v0_).sub(cr.bm); v0_.addScaledVector(cr.bax, -v0_.dot(cr.bax)); if (v0_.length() < CARRY + 0.085) hits = 9;     // near enough: it sucks on
        tipFrame(c, t); }
      for (const m of fil) { filPose(m, c, t); m.integrate(0.35, 3); pinFil(m); if (out(m, c) < 0.1) { m.lengths(3); continue; } for (let it = 0; it < 3; it++) { m.lengths(3); for (let j = 2; j < NC; j++) hitBone(m, j, HER ? -0.012 : -0.0045, cr.bone, 0.006); }
        if (m.gr > 0.12) for (let j = 4; j < NC; j += 2) if (Math.hypot(m.p[j * 3] - cr.bm.x, m.p[j * 3 + 1] - cr.bm.y, m.p[j * 3 + 2] - cr.bm.z) < BONE_L / 2) { get(m.p, j, v0_).sub(cr.bm); v0_.addScaledVector(cr.bax, -v0_.dot(cr.bax)); if (v0_.length() < BONE_R + 0.006) hits++; } }
      const gp = bare ? win(c, 4.9, 5.4, 7.0, 7.12) : grab(c); latch[0] = gp > 0.1 && (hits > 1 || latch[0]) && c < 7.5 ? 1 : 0;
      if (latch[0]) { const f = 0.02 * sm(0.1, 0.3, gp) + 0.08 * sm(0.5, 1, gp), e = (NPc - 1) * 3, b = cr.bone.p, a = (NBN - 2) * 3; if (bare) { v1_.copy(F.H).sub(cr.bm); v1_.addScaledVector(cr.bax, -v1_.dot(cr.bax)).normalize().multiplyScalar(-CARRY).add(tip); } else v1_.copy(tip).addScaledVector(Tt, CARRY); v1_.lerp(v2_.copy(F.H).addScaledVector(F.T, SH + REACH + CARRY), bare ? 0.15 : 0.5).sub(cr.bm); for (let x = 0; x < 3; x++) { const d = v1_.getComponent(x) * f; b[a + x] += d; b[a + 3 + x] += d; main.p[e + x] -= d * 0.1; } }   // stuck on: the bone comes with it
      const op = blast(c), glug = 0.75 + 0.35 * Math.sin(t * 17) + 0.25 * n1(t * 9, sd), oo = Math.max(0, 0.55 + 0.45 * Math.sin(t * 2.3)) * (1 - clench(c)) * (c > S_OFF && c < 9.2 ? 1.7 : 1) * (c > 9.4 && c < 10.4 ? 0 : 1), sput = 0.35 * (gauss(c - 6.72, 0.03) + gauss(c - 7.04, 0.025));
      const fl = Math.max(op * glug, sput); v5_.copy(ext(c) > 0.03 ? Tt : F.T); if (HER) v5_.addScaledVector(UP, -0.55).normalize(); if (fl > 0.06) acid.step(M, v5_, fl, 1.9, 0.0155); else acid.step(v6_.copy(M).addScaledVector(UP, -0.006), v5_, oo, 0.12, 0.0052); },
    draw(c, t) { const E = ext(c), ev = clamp(E / REACH, 0, 1), bl = bloom(c), h = 1 + 0.2 * win(c, 1.9, 3.3, 3.6, 4.6) + 0.14 * gauss(c - 7.0, 0.15) + 0.12 * win(c, 9.1, 9.6, 10, 10.7), rs = o.sheath ? 0.012 + 0.022 * sm(0, 0.25, ev) : 0.03, L = lip(c, t);
      if (o.sheath) { profile([[-0.03, 0.035, 0, 0, 0], [0, 0.0435, 0, 0, 0], [0.05, 0.053 * h, 0, 0.05, 0], [0.1, 0.069 * h, 1, 0.35, 0], [0.14, 0.064 * h, 1, 0.65, 0], [0.165, 0.05 * h, 1, 0.85, 0], [0.176, rs * 1.35, 1, 0.9, 0], [0.179, rs, 2, 0.4, 0.1], [0.17, rs * 0.92, 2, 0, 0.45], [0.13, rs * 0.7, 2, 0, 0.85], [0.09, 0, 2, 0, 1]], 34, prS);
      revolve(sheath, F, prS, 34, (j, th, pr) => { const ci = pr[6], tp = sm(5.5, 6.5, ci) * (1 - sm(8, 9, ci)); return [1 + 0.16 * (1 - ev) * Math.cos(6 * th + 0.5) * tp + 0.03 * Math.sin(2 * th + sd) * sm(2, 4, ci) * (1 - sm(5, 6, ci)), 0]; }, 1.1); }
      tipFrame(c, t); acid.draw(M); const on = E > 0.006; prob.hide(!on); bud.hide(!on); if (hair) hair.hide(!on || c < 3.5 || c > 9.6); if (!on) return;
      // the proboscis: ribs fixed to its tip, so they roll out over the sheath's lip; the acid's bulge runs up it to the mouth
      const nb = NB, bp = sm(6.75, 7.1, c), run = c > S_ON && c < S_OFF ? ((c - S_ON) * 3.2) % 1 : -1; resample(main.p, NPc, nb);
      skin(prob, nb, F.N, (j) => { const w = j / (nb - 1), a = E * (1 - w), rib = Math.max(0, Math.sin(a * TAU / 0.017 + 1.8 * Math.sin(a * 70 + sd))) ** 1.5 * (0.5 + 0.5 * Math.sin(a * 31 + 2 * sd)), r = lerp(0.031, bare ? 0.029 : 0.024, sm(0.1, 0.8, w)) * (1 + 0.26 * rib) * (1 + 0.12 * Math.sin(a * 45 + sd)) * (1 + (bp > 0 && bp < 1 ? 0.5 * gauss(w - bp, 0.13) : 0) + (run >= 0 ? 0.2 * gauss(w - run, 0.12) : 0)); return [lerp(rs * 0.92, r, sm(0, 0.12, w)), 4, 0.35 * sm(0, 0.15, w), 0, 1.4 + a]; }, (j, th) => [1 + 0.05 * Math.sin(2 * th + j * 0.4), 0]);
      // the bud and its mouth: a rim that carries the filaments, a dished face, and a pursed ring of muscle in the middle, folded radially
      const g = lerp(0.62, 1, bl), ap = Math.min(L.ap, lerp(0.004, 1, bl)), po = L.pout, lo = Math.max(0.0165 + 0.002 * L.cl, ap + 0.0085), cs = Math.max(0.0085 - 0.002 * L.cl, ap + 0.0045);
      if (bare) {   // a fat rolled collar, a ridged funnel, and the sphincter sunk at the bottom of it. Clamped on, the collar curls round the shaft
        const hug = latch[0] * sm(5.1, 5.6, c), bx = cr.bax.dot(Nt), by = cr.bax.dot(Bt), cl = L.cl, fl = g * (1 + 0.1 * L.op - 0.07 * cl), lo2 = Math.max(0.018, ap + 0.0075), z = 0.018 + po * 1.3 - 0.006 * cl;
        profile([[-0.02, 0.014, 4, 0, 0], [-0.004, 0.0285 * lerp(0.95, 1, bl), 4, 0.1, 0], [0.01, 0.032 * fl, 4, 0.1, 0], [0.024, 0.041 * fl, 4, 0.2, 0], [0.036, 0.0475 * fl, 4, 0.35, 0], [0.0435, 0.0455 * fl, 4, 0.4, 0], [0.0445, 0.0405 * fl, 4, 0.3, 0], [0.039, 0.036 * fl, 4, 0.1, 0.15], [0.03, 0.0325 * fl, 4, 0, 0.3], [0.022, 0.0305 * fl, 4, 0, 0.45], [0.014, 0.0275 * fl, 4, 0, 0.6],
          [z - 0.001, lo2 * g + 0.002, 4, 0.1, 0.15], [z + 0.0045, (lo2 * 0.62 + 0.002) * g, 4, 0.3, 0.05], [z + 0.003, Math.max(0.0075 * g, ap + 0.003), 4, 0.2, 0.2], [z - 0.003, ap * 1.1 + 0.0004, 4, 0, 0.65], [z - 0.014, ap + 0.001, 4, 0, 0.95], [-0.008, ap * 0.7 + 0.002, 4, 0, 1], [-0.018, 0, 4, 0, 1]], 64, prB);
        revolve(bud, { H: tip, T: Tt, N: Nt, B: Bt, roll: 0 }, prB, 56, (j, th, pr) => { const ci = pr[6], ring = sm(10.2, 11.3, ci) * (1 - sm(14.4, 15.6, ci)), rim = gauss(ci - 5, 1.6), fun = sm(6.5, 7.5, ci) * (1 - sm(9.6, 10.6, ci)), al = Math.cos(th) * bx + Math.sin(th) * by, fold = 0.7 * Math.cos(13 * th + 0.8 * Math.sin(3 * th + sd)) + 0.3 * Math.cos(7 * th + sd);
          return [1 + (0.13 + 0.12 * cl) * (1 - 0.6 * L.op) * fold * ring + rim * (0.045 * Math.sin(5 * th + sd) + 0.03 * Math.cos(11 * th + t * 0.7)) + fun * (0.07 * Math.cos(9 * th + ci * 1.1) + 0.05 * Math.sin(ci * 5.5)), 0.003 * (1 - 0.5 * L.op) * fold * ring + rim * (0.003 * Math.sin(4 * th + t * 1.6 + sd) + hug * (0.018 * (1 - al * al) - 0.004))]; }, 1.4); return; }
      profile([[-0.02, 0.012, 4, 0, 0], [-0.004, 0.0235 * lerp(0.95, 1, bl), 4, 0.1, 0], [0.008, 0.029 * g, 4, 0.1, 0], [0.02, 0.0365 * g, 4, 0.2, 0], [0.03, 0.037 * g, 4, 0.3, 0], [0.0355, 0.032 * g, 4, 0.2, 0], [0.0335, 0.0255 * g, 4, 0, 0.2], [0.032, 0.0208 * g, 4, 0, 0.35], [0.037 + po, lo * g, 4, 0.1, 0.05], [0.0425 + po, (lo + cs) / 2 * g, 4, 0.25, 0], [0.0425 + po, cs * g, 4, 0.2, 0.08], [0.037 + po, ap * 1.1 + 0.0004, 4, 0, 0.55], [0.024, ap + 0.001, 4, 0, 0.9], [0.004, ap * 0.7 + 0.002, 4, 0, 1], [-0.012, 0, 4, 0, 1]], 56, prB);
      revolve(bud, { H: tip, T: Tt, N: Nt, B: Bt, roll: 0 }, prB, 56, (j, th, pr) => { const ci = pr[6], ring = sm(7, 8.4, ci) * (1 - sm(11.6, 13, ci)), rim = gauss(ci - 4, 1.1), fold = 0.72 * Math.cos(11 * th + 0.6 * Math.sin(3 * th + sd)) + 0.28 * Math.cos(6 * th + sd); return [1 + (0.09 + 0.1 * L.cl) * (1 - 0.6 * L.op) * fold * ring + 0.035 * rim * Math.cos(17 * th) + 0.03 * Math.sin(3 * th + sd) * rim, 0.0022 * (1 - 0.5 * L.op) * fold * ring]; }, 1.4);
      if (!hair.mesh.visible) return;
      for (const m of fil) { const e = out(m, c), o = m.i * FR; resample(m.p, NC, FR);
        for (let j = 4; j < FR; j++) { v0_.subVectors(TC[j], cr.bm); const f = v0_.dot(cr.bax); if (Math.abs(f) > BONE_L / 2) continue; v0_.addScaledVector(cr.bax, -f); const d = v0_.length(); if (d < 1e-5 || d > 0.09) continue; const w = j / (FR - 1), R = shaft(f, HER ? cr.girl.armA(v0_) : 0) + (HER ? 0.0004 + 0.0012 * hash(m.i, 21) : 0.0012), sn = HER ? sm(0.45, 0.9, m.gr) * sm(m.sn - 0.01, m.sn + 0.05, w) * (1 - sm(m.en, m.en + 0.04, w)) : 0; if (d < R || sn > 0) TC[j].addScaledVector(v0_, (d < R ? R : lerp(d, R, sn)) / d - 1); }     // drawn lying on the bone, never in it
        v2_.copy(Tt).multiplyScalar(0.3).addScaledVector(Nt, -Math.sin(m.an)).addScaledVector(Bt, Math.cos(m.an)); frames(TC, FR, TT, TN, TB, v2_);
        for (let j = 0; j < FR; j++) { const w = j / (FR - 1), bead = gauss(w - 0.955, 0.035), r = e < 0.03 ? 0 : (lerp(0.0025, 0.0009, Math.pow(w, 0.6)) * (1 + 0.12 * Math.sin(w * 60 + m.i)) + 0.0013 * bead * sm(0.5, 1, e)) * (j === FR - 1 ? 0.15 : 1) * (1 + 0.5 * gauss(w, 0.06));
          for (let k = 0; k < HC; k++) { const th = k / HC * TAU, x = Math.cos(th) * r, y = Math.sin(th) * r, C = TC[j], N = TN[j], B = TB[j]; hair.set(o + j, k, C.x + N.x * x + B.x * y, C.y + N.y * x + B.y * y, C.z + N.z * x + B.z * y, 1.8 + w * m.L + m.i * 0.13, th, 4, 0.3 + 0.6 * w, 0, 0.005); } } }
      hair.finish(NF * FR); } };
}
const EVW = (b) => (b ? ['the collar unfurls', 'nosing toward it', 'clamps on: hauls it in'] : ['the filaments pour out', 'feeling for it', 'clinging: hauls it in']);
const crownOf = (bare) => ({ label: bare ? 'Bare everter' : 'Everter + filaments', make(cr) {
  const W = EVW(bare), E = everter(cr, { bare, SH: 0.176, REACH: 0.31, sheath: true, back: [8.75, 0.5, 9.2, 10.1] }), sd = cr.seed;
  const F = cr.F; return { held: () => E.latched() > 0, danger: (c) => 0.25 * sm(1.9, 2.4, c) * (1 - sm(9, 10.4, c)) + 0.35 * win(c, 3.3, 4.2, 8.6, 9.6) + 0.4 * win(c, 6.9, 7.12, 8.2, 8.8), face: (c) => [['wary', 1 - win(c, 2.2, 2.8, 9.6, 10.6)], ['shock', win(c, 2.2, 2.6, 3.6, 4.4)], ['terror', win(c, 3.6, 4.4, 5.3, 5.8) + win(c, 8.3, 8.6, 9.6, 10.6)], ['strain', win(c, 5.3, 5.7, 6.9, 7.1)], ['pain', win(c, 7, 7.15, 8.3, 8.6)]], eye: (o) => o.copy(F.H).addScaledVector(F.T, 0.1), P: 11, bulge: E.bulge, grip: E.grip, dbg: E.dbg, reset: E.reset, step: E.step,
    phase: (c) => (c < 2.2 ? 'idle: oozing' : c < 3.5 ? 'everting' : c < 4.7 ? W[0] : c < 5.8 - 0.4 * bare ? W[1] : c < 6.15 ? W[2] : c < E.S_ON ? 'the mouth clenches' : c < E.S_OFF ? 'spews' : c < 9.4 ? 'dribbles, drawing in' : 'recover'),
    drive(c, t) { const idle = 1 - win(c, 1.8, 2.4, 9.6, 10.6), H = cr.H.copy(cr.home).addScaledVector(cr.fw, -0.02); H.addScaledVector(cr.side, (0.13 * Math.sin(t * 0.85 + sd) + 0.05 * Math.sin(t * 1.9)) * (0.12 + 0.88 * idle)); H.y += 0.05 * Math.sin(t * 0.7 + sd) - 0.03;
      E.stance(c); cr.cork = 0.035 + 0.035 * idle; cr.rollT = 0.35 * Math.sin(t * 0.8 + sd) * idle; },
    draw(c, t) { cr.fill.value = 0.35 + 0.6 * win(c, 2, 3.4, 8, 9.5); E.draw(c, t); } };
} });
CREATURES.crown = crownOf(false); CREATURES.bare = crownOf(true);

/* ---- 3. SNARE (extra): no mouth at all, a long tapering whip with two rows of suckers. It slides past the bone, the curl runs down it
   from the point of contact, it winds on, squeezes in pulses, wrenches, and peels off sucker by sucker. ---- */
CREATURES.snare = { label: 'Snare', make(cr) {
  const P = 9, N = HER ? 50 : 34, LW = HER ? 1.12 : 0.74, at = (f) => Math.round(f * (N - 1)), F = cr.F, sd = cr.seed, whip = new Chain(cr, N, 0.3), S = new Surf(96, 22, cr.mat, cr.grp), cups = new Inst(cupGeo, cr.mat, 80, cr.grp), inn = vArr(N), touch = cr.alloc(1), coil = cr.alloc(1);
  const rad = (s) => HER ? lerp(0.04, 0.0045, Math.pow(s, 0.6)) : lerp(0.043, 0.0065, Math.pow(s, 0.8)), wind = (c, s) => sm(3.5 + 1.0 * s, 4.1 + 1.0 * s, c) * (1 - sm(7.25 - 0.8 * s, 7.6 - 0.8 * s, c));
  const pose = (c, t) => { const idle = 1 - win(c, 1.9, 2.6, 7.6, 8.7), app = win(c, 2.4, 3.4, 7.1, 7.9), sq = win(c, 5.0, 5.2, 6.7, 6.9) * (0.5 + 0.5 * Math.sin(c * TAU * 1.6)), ax = v1_.copy(UP).lerp(cr.bax, app).normalize(), d = v2_.copy(cr.fw).addScaledVector(ax, -cr.fw.dot(ax)).normalize(), side = v3_.crossVectors(ax, d);
    // contact point beside the bone when it goes for it; its own place when it idles
    const Kp = v4_.copy(F.H).addScaledVector(F.T, 0.18); v5_.copy(cr.bm).addScaledVector(side, BONE_R + 0.026).addScaledVector(ax, HER ? -0.105 : -0.075); v5_.lerp(v0_.copy(F.H).addScaledVector(F.T, 0.25), (HER ? 0.12 : 0.75) * win(c, 4.7, 5.2, 6.6, 6.9)); Kp.lerp(v5_, app); const s0 = HER ? 0.22 : 0.27, D = Math.max(0.05, Kp.distanceTo(F.H));
    let bend = 0; const ds = LW * (1 - s0) / (N - 1 - Math.round(s0 * (N - 1))), i0 = Math.round(s0 * (N - 1)), sgn = -1; let px = Kp.x, py = Kp.y, pz = Kp.z;
    for (let i = 0; i < N; i++) { const s = i / (N - 1);
      if (i <= i0) { const f = i / i0, a = 1 - f, D1 = D * 0.4; ['x', 'y', 'z'].forEach((e, q) => { whip.g[i * 3 + q] = F.H[e] * (a * a * a + 3 * a * a * f) + F.T[e] * D1 * 3 * a * a * f + (Kp[e] - d[e] * D1) * 3 * a * f * f + Kp[e] * f * f * f; }); inn[i].copy(side).multiplyScalar(-1).lerp(UP, 0).addScaledVector(UP, -1.2 * (1 - f)).normalize(); }
      else { const q = wind(c, (s - s0) / (1 - s0)), R = (BONE_R + rad(s) * (1 - 0.25 * sq)), free = (12 + 7 * Math.sin(t * 0.9 + sd)) * s * s * idle + 2.2 * Math.sin(t * 1.7 - s * 6 + sd) * (1 - q) * (0.4 + 0.6 * idle) + (HER ? 8.5 * app * (1 - idle) : 0), kap = lerp(free, 1 / R, q); bend += kap * ds;
        const ca = Math.cos(bend), sa = Math.sin(bend) * sgn, up = 0.17 * q + 0.35 * Math.sin(t * 1.3 - s * 5) * (1 - q) * s, l = 1 / Math.hypot(1, up);
        px += (d.x * ca + side.x * sa + ax.x * up) * l * ds; py += (d.y * ca + side.y * sa + ax.y * up) * l * ds; pz += (d.z * ca + side.z * sa + ax.z * up) * l * ds;
        /* each turn sits on her forearm itself */
        if (HER && q > 0) { v0_.set(px, py, pz).sub(cr.bm); const f = v0_.dot(ax); v0_.addScaledVector(ax, -f); const r = Math.max(0.01, v0_.length()), R1 = cr.girl.armR(f, cr.girl.armA(v0_)) + rad(s) * 0.93, k = 0.6 * q; let e = Math.atan2(v0_.dot(d), v0_.dot(side)) - bend; e -= TAU * Math.round(e / TAU); bend += e * k; v0_.multiplyScalar(k * (R1 / r - 1)); px += v0_.x; py += v0_.y; pz += v0_.z; } whip.g[i * 3] = px; whip.g[i * 3 + 1] = py; whip.g[i * 3 + 2] = pz;
        inn[i].copy(side).multiplyScalar(ca * sgn).addScaledVector(d, -sa * sgn); }
      whip.k[i] = lerp(30, 12, s) * (1 + 1.1 * wind(c, s)); whip.w[i] = i < 2 ? 0 : 1; } whip.restFromPose(whip.rest[0] ? 20 : 0); };
  cr.strand((o) => get(whip.p, at(0.36), o), (o) => o.copy(cr.bm).addScaledVector(cr.bax, -0.04), 0.0036, 0.09); cr.strand((o) => get(whip.p, at(0.6), o), (o) => o.copy(cr.bm).addScaledVector(cr.bax, 0.05), 0.0032, 0.07); cr.strand((o) => get(whip.p, at(0.85), o), (o) => o.copy(cr.bm), 0.0028, 0.06);
  return { held: () => touch[0] > 2, danger: (c) => 0.3 * sm(2.2, 2.8, c) * (1 - sm(7.8, 8.8, c)) + 0.3 * win(c, 3.4, 4, 7, 7.8) + 0.3 * win(c, 5, 5.3, 6.7, 7.2), face: (c) => [['wary', 1 - win(c, 2.4, 2.9, 7.7, 8.7)], ['shock', win(c, 2.4, 2.8, 3.8, 4.6)], ['terror', win(c, 3.8, 4.6, 5, 5.3) + win(c, 6.8, 7.1, 7.7, 8.7)], ['strain', win(c, 5, 5.3, 6.8, 7.1)]], eye: (o) => o.copy(F.H).addScaledVector(F.T, 0.1), P, bulge: (c) => (c > 5 && c < 6.9 ? [((c - 5) * 0.9) % 1, 0.45] : null),
    grip() { let n = 0; for (let j = 6; j < N; j++) { get(whip.p, j, v0_).sub(cr.bm); const a = clamp(v0_.dot(cr.bax), -BONE_L / 2, BONE_L / 2); if (v0_.addScaledVector(cr.bax, -a).length() < BONE_R + rad(j / (N - 1)) + 0.012) n++; } return n; },
    phase: (c) => (c < 2.4 ? 'idle: tasting the air' : c < 3.6 ? 'slides past it' : c < 5 ? 'winding on' : c < 6.8 ? 'squeeze and wrench' : c < 7.7 ? 'peeling off' : 'recover'),
    drive(c, t) { const idle = 1 - win(c, 1.9, 2.6, 7.6, 8.7), app = win(c, 2.4, 3.4, 7.1, 7.9), yank = win(c, 5.3, 5.5, 6.5, 6.8) * (HER ? 0.35 : 1), H = cr.H.copy(cr.home).addScaledVector(cr.fw, 0.08 + 0.17 * app - 0.2 * yank - 0.1 * yank * Math.sin(c * TAU * 1.6) - (HER ? 0.1 * app : 0)); H.addScaledVector(cr.side, 0.13 * Math.sin(t * 0.8 + sd) * (0.15 + 0.85 * idle) + 0.05 * app + 0.12 * yank * Math.sin(c * TAU * 0.8)); H.y += 0.05 * Math.sin(t * 0.7 + sd) * idle;
      cr.aim.copy(cr.fw).addScaledVector(UP, -0.15 - 0.1 * idle).normalize(); cr.quick = 10; cr.K = 1 + 0.6 * yank; cr.cork = 0.05; cr.rollT = 0; },
    reset() { pose(0, 0); whip.init(); },
    step(c, t) { pose(c, t); whip.integrate(0.5, 1); for (let i = 0; i < 2; i++) { get(whip.g, i, v0_); put(whip.p, i, v0_); } let lst = [];
      for (let it = 0; it < 4; it++) { whip.lengths(2); lst = []; for (let i = 6; i < N; i++) { const s = i / (N - 1); if (hitBone(whip, i, rad(s) * 0.92 - (HER ? 0.007 : 0), cr.bone) > 0 && wind(c, s) > 0.7) lst.push([whip, i]); }
        if (it % 2) for (let i = 8; i < N; i++) for (let j = i + 5; j < N; j++) hitPair(whip, i, whip, j, (rad(i / (N - 1)) + rad(j / (N - 1))) * 0.9); }
      touch[0] = lst.length; if (HER) { if (c < 4.4 || c > 6.8) coil[0] = 0; else if (lst.length > 2) coil[0] = 1; if (coil[0]) { touch[0] = 9; const wr = []; for (let i = at(0.25); i < at(0.8); i++) wr.push([whip, i]); cr.hold(wr, 0.78, 0.35 * sm(4.4, 4.9, c)); } }     // round her wrist the whole turn holds: she cannot slide out of it
      else if (lst.length > 4) cr.hold(lst, 0.55, 0.4);
      if (Math.floor(t * 1.5) !== Math.floor((t - DT) * 1.5)) cr.drip(get(whip.p, 16, v3_).addScaledVector(UP, -0.02), v4_.set(0, 0, 0), 0.004); },
    draw(c, t) { cr.fill.value = 0.35; pose(c, t); const sq = win(c, 5.0, 5.2, 6.7, 6.9); resample(whip.p, N, 96); if (HER) for (let j = 18; j < 96; j++) { const s = j / 95, q = wind(c, (s - 0.22) / 0.78) * sm(0.2, 0.3, s); v0_.subVectors(TC[j], cr.bm); const f = v0_.dot(cr.bax); if (f < -0.2 || f > 0.12) continue; v0_.addScaledVector(cr.bax, -f); const r = v0_.length(); if (r < 1e-4 || r > 0.14) continue; const w = cr.girl.armR(f, cr.girl.armA(v0_)) + rad(s) * 0.93; if (r < w || q > 0) TC[j].addScaledVector(v0_, (r < w ? w : lerp(r, w, coil[0] * q)) / r - 1); }     // drawn snug
      const R = (s) => rad(s) * (1 + sq * 0.16 * Math.sin(s * 22 - c * 11) * (1 - s) * sm(0.1, 0.3, s));
      skin(S, 96, UP, (j) => { const s = j / 95; return [R(s) * (1 + 0.16 * gauss(s - 0.02, 0.022) - 0.25 * (1 - sm(0, 0.012, s))) * Math.sqrt(clamp((1 - s) / 0.02, 0, 1)) + 0.0002, s < 0.3 ? 0 : 1, 0.1 + 0.6 * s, 0, 1.1 + s * LW]; }, (j, th) => [1 + 0.05 * Math.sin(3 * th + j * 0.3) * (1 - j / 95), 0]);
      for (let k = 0; k < 34; k++) { const s = 0.2 + 0.76 * Math.pow(k / 33, 0.9), x = s * 95, j = Math.floor(x), f = x - j, i = s * (N - 1), i1 = Math.floor(i); v0_.lerpVectors(TC[j], TC[j + 1], f); v1_.copy(inn[i1]).lerp(inn[Math.min(N - 1, i1 + 1)], i - i1); v2_.copy(TT[j]); v1_.addScaledVector(v2_, -v1_.dot(v2_)).normalize(); v3_.crossVectors(v2_, v1_);
        for (const e of [-1, 1]) { const y = new V3().copy(v1_).multiplyScalar(0.74).addScaledVector(v3_, 0.67 * e), r = R(s), h = r * 0.42; cups.put(new V3().copy(v0_).addScaledVector(y, r * 0.93), y, v2_, h * (0.9 + 0.2 * hash(k, e + 3))); } }
      cups.end(); } };
} };

/*HEADSRC*/
/*PACKSRC*/
/*SCENESRC*/
/*FALLSRC*/
/*GUTSRC*/
/* ================= the page ================= */
const KINDS = ['jaw', 'jawbare', 'crown', 'bare', 'snare', 'zipper', 'glove', 'lure', 'hood', 'nested'], TRIO = ['jaw', 'bare', 'snare'], one = {}, trio = [], fights = {}, $ = (id) => document.getElementById(id);
const solo = (k) => { const id = k + (HER ? '+' : ''); return one[id] || (one[id] = new Creature(k, 0, 3)); }, three = () => { if (!trio.length) TRIO.forEach((k, i) => trio.push(new Creature(k, -0.62 + i * 0.62, 5 + i * 2))); return trio; };
let design = 'jaw', light = 'stomach', t = 0, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches, speed = 1, last = null, updMs = 0;
const VIEW1 = { tx: 0, ty: 0.98, tz: -0.98, az: 0.95, el: 0.1, dist: 1.4 }, VIEWH = { tx: 0, ty: 1.1, tz: -0.8, az: 1.75, el: 0.05, dist: 2.75 }, VIEWP = { tx: 0, ty: 0.95, tz: -0.75, az: 1.62, el: 0.06, dist: 3.1 }, VIEW3 = { tx: 0, ty: 0.98, tz: -1.15, az: 0.24, el: 0.2, dist: 2.8 }, view = { ...VIEW1 };
/* the scenes that need the fighting explorer */
const FIGHTS = { pack: () => new Pack(), braid: () => new Fray('braid', 0.62, 0.3, 4), harpoon: () => new Fray('harpoon', 0.7, 0.05, 6), carpet: () => new Fray('carpet', 1.5, 0, 8), takedown: () => new Takedown(), ...Object.fromEntries(Object.keys(GUTS).map((k) => [k, () => new Gut(k)])) };
const act = () => (FIGHTS[design] ? [fights[design] || (fights[design] = FIGHTS[design]())] : design === 'all' ? three() : [solo(design)]);
const VIEWS = { zipper: { dist: 1.6 }, lure: { dist: 1.6 }, nested: { dist: 1.7 }, hood: { az: 0.55, dist: 1.8, ty: 1.02 }, 'hood+': { az: 1.05, dist: 3 }, 'zipper+': { dist: 2.4, ty: 1.2 }, 'glove+': { dist: 2.4, ty: 1.25 }, braid: { tz: -1.0, dist: 3.2 }, harpoon: { tz: -0.95, az: 1.35, dist: 3.2, ty: 0.8 }, carpet: { ty: 0.85, dist: 3.4, el: 0.22 }, takedown: { tz: 0.12, ty: 0.66, az: 1.5, el: 0.2, dist: 3.9 }, ...Object.fromEntries(Object.entries(GUTS).map(([k, D]) => [k, D.fam === 'stomach' ? { tz: 0, ty: 1.0, az: D.plates ? 0.12 : 0.35, el: 0.12, dist: 4.4 } : { tz: 0, ty: D.fam === 'sphincter' ? 0.86 : 1.12, az: 0.2, el: 0.14, dist: D.fam === 'sphincter' ? 3.8 : 3.4 }])) };
const famOf = (d) => (GUTS[d] ? GUTS[d].fam : 'tentacle'), lastOf = {}; let lens = 'cut', aim = 0, zoom = 1;
function setTarget(her) { if (her && !GIRL) return; HER = her; lamp.position.set(...(her ? [1.5, 2.2, -1.5] : [0.9, 1.9, 1.3])); lamp.intensity = her ? 2.6 : 3; BONE_L = her ? 0.25 : 0.27; BONE_R = her ? 0.036 : 0.019; if ((her && design === 'all') || (!her && FIGHTS[design])) design = 'jaw'; $('tB').classList.toggle('on', !her); $('tH').classList.toggle('on', her); $('tB').setAttribute('aria-pressed', !her); $('tH').setAttribute('aria-pressed', her); applyDesign(); }
function applyDesign() { if (design === 'all' && HER) return setTarget(false); if (FIGHTS[design] && !HER) return GIRL ? setTarget(true) : 0; const on = act(); for (const s of [...Object.values(one), ...trio, ...Object.values(fights)]) s.grp.visible = on.includes(s); Object.assign(view, design === 'all' ? VIEW3 : FIGHTS[design] ? { ...VIEWP, ...(VIEWS[design] || {}) } : HER ? { ...VIEWH, ...(VIEWS[design + '+'] || {}) } : { ...VIEW1, ...(VIEWS[design] || {}) }); if (canvas.clientWidth < canvas.clientHeight) { view.dist *= HER ? 1.75 : 2.1; view.ty += HER ? 0.25 : -0.15; view.tz -= 0.15; }
  document.querySelectorAll('#designs button').forEach((b) => { b.classList.toggle('on', b.dataset.d === design); b.setAttribute('aria-pressed', b.dataset.d === design); }); $('pick').value = design; $('notes').innerHTML = NOTES[design] || ''; $('scrub').max = on[0].P; const gut = !!GUTS[design]; pool.visible = design !== 'takedown' && !gut; if (!gut) { lamp.position.set(...(HER ? [1.5, 2.2, -1.5] : [0.9, 1.9, 1.3])); lamp.intensity = HER ? 2.6 : 3; rimS.position.set(-1.2, 1.6, -2.0); rimS.intensity = 1.4; under.position.set(0.2, 0.25, -0.6); under.intensity = 0.5; under.color.copy(s2l(0x5a4a1a)); } lastOf[famOf(design)] = design; document.querySelectorAll('#tabs button').forEach((b) => { const on_ = b.dataset.f === famOf(design); b.classList.toggle('on', on_); b.setAttribute('aria-pressed', on_); }); document.querySelectorAll('#designs button').forEach((b) => { b.hidden = famOf(b.dataset.d) !== famOf(design); });
  $('target').hidden = gut; $('lens').hidden = $('who').hidden = !gut; $('tune').hidden = gut; $('tuneG').hidden = !gut; for (const k of ['acid', 'width', 'reflex', 'shut']) $('row_' + k).hidden = !gut || !labHas(k); showTake(); $('gauge').hidden = !gut; shot = -1; for (const k of ['vDir', 'fight', 'run', 'litP', 'snd']) $(k).hidden = !gut; if (!gut && light === 'lamp') light = 'stomach'; for (const b of ['vTop', 'vBot']) $(b).hidden = famOf(design) === 'stomach'; if (famOf(design) === 'stomach' && (lens === 'top' || lens === 'bot')) { const q = director; setLens('in'); director = q; markLens(); } if (gut && lens !== 'cut') aim = 0; stomachL.position.y = 0; applyLight(); }
function applyLight() { stomachL.visible = light !== 'lit'; wall.visible = light === 'stomach' && !GUTS[design]; litL.visible = light === 'lit'; scene.background = new THREE.Color(light === 'stomach' ? 0x050203 : light === 'lamp' ? 0x010101 : 0x5d5f63); U.uSSS.value = light === 'stomach' ? 0.16 : light === 'lamp' ? 0.05 : 0.07; $('litP').classList.toggle('on', light === 'lamp'); headL(light === 'lamp'); $('litS').classList.toggle('on', light === 'stomach'); $('litL').classList.toggle('on', light === 'lit'); }
function update() { const t0 = performance.now(); U.uTime.value = t; let im = null, i2 = null; cutPlane(); for (const s of act()) { s.seek(t); if (!s.mem.every(Number.isFinite)) { s.pokes.length = 0; s.forget(); s.k = 1e9; s.seek(t); } s.draw(t); if (s.gauge) { const a = view.az, Y = s.camY; stomachL.position.y = 0; const fix = s.tube && (lens === 'top' || lens === 'bot'); if (lens !== 'cut') { lamp.position.set(Math.sin(a) * 0.05, Y + (s.tube ? 2.35 : 1.95), Math.cos(a) * 0.05); lamp.intensity = s.tube ? 2.2 : 5; } else { lamp.position.set(Math.sin(a - 0.75) * 2.5, Y + 2.3, Math.cos(a - 0.75) * 2.5); lamp.intensity = s.tube ? 3.8 : 4.8; } rimS.position.set(Math.sin(a + 1.0) * 1.7, Y + 1.5, Math.cos(a + 1.0) * 1.7); rimS.intensity = lens === 'in' && !s.tube ? 0.9 : 2.4; under.position.set(Math.sin(a) * 1.2, Y + 0.3, Math.cos(a) * 1.2); under.intensity = 1.1; if (lens === 'in') { under.position.copy(s.eye); under.position.y += 0.1; under.intensity = s.tube ? 0.7 : 2.2; under.color.setRGB(1, 0.75, 0.6); } else under.color.copy(s2l(0x5a4a1a)); under.distance = 0; if (fix) { const e = s.eye.y, B = lens === 'bot', y0 = s.girl.P[1]; rimS.intensity = 0; under.color.setRGB(1, 0.75, 0.6);
        lamp.position.set(0.05, B ? e + 0.1 : Math.min(e, y0 + 2.3), 0.05); lamp.intensity = B ? 0 : 2.4; under.position.set(0.02, B ? e : e - 0.05, 0.02); const gp = Math.max(0.3, y0 - 0.95 - e); under.intensity = B ? 2.4 * (gp + 0.9) : 1.6; if (B) under.distance = gp + 0.9; }     // (from below, the light reaches her boots and the muscle round them and dies out above)
      if (light === 'lamp') headAim(s); $('gauge').textContent = s.gauge(); } if (!im || s.st[5] > im[5]) { i2 = im; im = s.st; } else i2 = s.st; }
  poolU.uImp.value.set(im[6], im[7]); poolU.uFlow.value = im[5] * 0.6; if (i2) poolU.uImp2.value.set(i2[6], i2[7], i2[5] * 0.6, 1); else poolU.uImp2.value.set(0, 0, 0, 0); updMs = lerp(updMs, performance.now() - t0, 0.1); lamp.target.position.set(view.tx, view.ty + (GUTS[design] ? act()[0].camY : 0), view.tz); }
const LENSES = [['vCut', 'cut'], ['vIn', 'in'], ['vTop', 'top'], ['vBot', 'bot']];
function setLens(l) { lens = l; director = false; markLens(); zoom = 1; for (const [id, q] of LENSES) { $(id).classList.toggle('on', q === l); $(id).setAttribute('aria-pressed', q === l); } }
/* the gut is cut open on the camera's side; "inside" keeps the wall whole and puts the lens in there with her, looking at her face */
function cutPlane() { GCUT.constant = lens !== 'cut' ? 99 : famOf(design) === 'stomach' ? 0.14 : 0.05; GCUT.normal.set(-Math.sin(view.az), 0, -Math.cos(view.az)); }
function placeCam() { const g = GUTS[design] && act()[0], fov = g && lens !== 'cut' ? clamp(g.eyeZ * zoom, 6, 85) : 38; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.up.set(0, 1, 0); if (g && lens !== 'cut') { cam.up.copy(g.eyeUp); cam.position.copy(g.eye); cam.lookAt(g.eyeTo); return; }
  const fy = g ? g.camY : 0; { const ce = Math.cos(view.el), y = view.ty + fy, dist = view.dist * (g && !g.tube ? 1 : (BD.ku + BD.kd) / 2); cam.position.set(view.tx + Math.sin(view.az) * ce * dist, y + Math.sin(view.el) * dist, view.tz + Math.cos(view.az) * ce * dist); cam.lookAt(view.tx, y, view.tz); } }
function resize() { const w = canvas.clientWidth, h = canvas.clientHeight, r = renderer.getPixelRatio(); if (canvas.width !== Math.floor(w * r) || canvas.height !== Math.floor(h * r)) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } }
function render() { resize(); placeCam(); const bh = GUTS[design] && !window.TNC_HEADLESS ? $('bar').offsetHeight : 0, W = canvas.clientWidth, H = canvas.clientHeight; if (bh) cam.setViewOffset(W, H, 0, -bh * 0.46, W, H); else if (cam.view && cam.view.enabled) cam.clearViewOffset();     // (the picture sits below the controls)
  renderer.render(scene, cam); }
function tick(now) { if (last != null && playing) { const n = act()[0].P, a = Math.floor(t / n); t += Math.min(0.1, (now - last) / 1000) * speed; if (Math.floor(t / n) > a) nextTake(); } runTick(last == null ? 0 : Math.min(0.1, (now - last) / 1000)); last = now; direct(); update(); render(); graph(); sound(); const s = act()[0], c = t % s.P;
  $('phase').textContent = (design === 'all' ? 'all three' : s.head.phase(c)) + '  ' + c.toFixed(1) + ' s'; if (playing) $('scrub').value = c.toFixed(2); $('stats').textContent = (renderer.info.render.triangles / 1000).toFixed(0) + 'k tris · ' + renderer.info.render.calls + ' draws · physics + mesh ' + updMs.toFixed(1) + ' ms'; if (!window.TNC_HEADLESS) requestAnimationFrame(tick); }
/* the acid is only in the stomachs; the wave width only where something travels or closes ring by ring (Suction, Wringer and Stretch sock grip along their whole length) */
const labHas = (k) => (k === 'acid' ? famOf(design) === 'stomach' : k === 'width' ? famOf(design) === 'gullet' && !GUTS[design].whole : k === 'reflex' || k === 'shut' ? famOf(design) === 'gullet' && LIVE : true);
const LABS = [['squeeze', 'Squeeze', 0.3, 1.8], ['tempo', 'Tempo', 0.4, 2], ['open', 'Opening', 0.7, 1.4], ['slick', 'Slime', 0.4, 3], ['folds', 'Folds', 0, 2], ['fight', 'Her strength', 0.2, 2], ['firm', 'Wall stiffness', 0.3, 2.5], ['weight', 'Her weight', 0.3, 2], ['width', 'Wave width', 0.3, 3], ['flat', 'Flatten', 0, 1.6], ['reflex', 'Reflex', 0, 2], ['shut', 'Rests shut', 0, 1.6], ['unrest', 'Unrest', 0, 2], ['lumps', 'Lumps', 0, 2], ['acid', 'Acid depth', 0, 2]];
$('tuneG').insertAdjacentHTML("beforeend", LABS.map(([k, n, lo, hi]) => `<div id="row_${k}">` + `<label for="g_${k}">${n}</label><input id="g_${k}" type="range" min="${lo}" max="${hi}" step="0.05" value="1"><span id="g_${k}V">1.00×</span></div>`).join(''));
/* her proportions and how loose she is: the same for every design. The ranges keep her a grown woman whatever is combined */
const BODYS = [['height', 'Height', 0.9, 1.3], ['torso', 'Torso length', 0.85, 1.25], ['legs', 'Leg length', 0.85, 1.3], ['arms', 'Arm length', 0.8, 1.3], ['shoulders', 'Shoulder width', 0.85, 1.3], ['build', 'Build', 0.8, 1.35], ['head', 'Head', 0.85, 1.12], ['hands', 'Hands and feet', 0.8, 1.3], ['ears', 'Ears', 0.5, 1.6], ['tail', 'Tail length', 0.5, 1.6], ['move', 'Looseness', 0, 2], ['flesh', 'Flesh', 0, 2]];
$('tuneH').insertAdjacentHTML('beforeend', BODYS.map(([k, n, lo, hi]) => `<div><label for="b_${k}">${n}</label><input id="b_${k}" type="range" min="${lo}" max="${hi}" step="0.05" value="1"><span id="b_${k}V">1.00×</span></div>`).join(''));
function setBody(o) { for (const [k] of BODYS) if (k in o) { $('b_' + k).value = o[k]; BODY[k] = +$('b_' + k).value; $('b_' + k + 'V').textContent = BODY[k].toFixed(2) + '×'; } sizes(); for (const g of Girl.all) Flop.resize(g); for (const s of [...Object.values(one), ...trio, ...Object.values(fights)]) { s.forget(); if (!s.gauge) s.k = 1e9; } }
for (const [k] of BODYS) $('b_' + k).oninput = () => setBody({ [k]: +$('b_' + k).value }); $('resetH').onclick = () => setBody(Object.fromEntries(BODYS.map(([k]) => [k, 1])));
const NOTES = /*NOTES*/{};
for (const [d, label] of [...KINDS.map((k) => [k, CREATURES[k].label]), ['pack', 'Three jaws bite'], ...['braid', 'harpoon', 'carpet'].map((k) => [k, CREATURES[k].label]), ['takedown', 'Takedown'], ['all', 'Three at once'], ...Object.entries(GUTS).map(([k, D]) => [k, D.label])]) { const b = document.createElement('button'); b.textContent = label; b.dataset.d = d; b.onclick = () => { stopRun(); design = d; applyDesign(); }; $('designs').appendChild(b); const o = document.createElement('option'); o.value = d; o.textContent = label; let og = $('pick').querySelector(`[label="${famOf(d)}"]`); if (!og) { og = document.createElement('optgroup'); og.label = famOf(d); $('pick').appendChild(og); } og.appendChild(o); }
for (const [f, label] of [['tentacle', 'Tentacles'], ['gullet', 'Gullet'], ['sphincter', 'Sphincter'], ['stomach', 'Stomach']]) { const b = document.createElement('button'); b.textContent = label; b.dataset.f = f; b.onclick = () => { stopRun(); design = lastOf[f] || (f === 'tentacle' ? 'jaw' : Object.keys(GUTS).find((k) => GUTS[k].fam === f)); t = 0; applyDesign(); }; $('tabs').appendChild(b); }
$('pick').onchange = () => { stopRun(); design = $('pick').value; applyDesign(); };
$('tB').onclick = () => setTarget(false); $('tH').onclick = () => setTarget(true);
$('litS').onclick = () => { light = 'stomach'; applyLight(); }; $('litL').onclick = () => { light = 'lit'; applyLight(); }; $('litP').onclick = () => { light = 'lamp'; applyLight(); };
const setPlay = (p) => { playing = p; $('play').textContent = p ? 'Pause' : 'Play'; }; $('play').onclick = () => setPlay(!playing); setPlay(playing);
$('spd').onclick = () => { speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1; $('spd').textContent = (speed === 1 ? '1' : speed === 0.5 ? '½' : '¼') + '×'; };
$('scrub').oninput = () => { setPlay(false); const P = act()[0].P; t = Math.floor(t / P) * P + Math.min(P - 0.01, +$('scrub').value); };
$('poke').onclick = () => { for (const s of act()) s.poke(); if (!playing) setPlay(true); };
for (const k of ['stiff', 'grav', 'damp']) $(k).oninput = () => { TUNE[k] = +$(k).value; $(k + 'V').textContent = TUNE[k].toFixed(2) + '×'; for (const s of [...Object.values(one), ...trio, ...Object.values(fights)]) s.forget(); };
for (const [k, , lo, hi] of LABS) $('g_' + k).oninput = () => { LAB[k] = +$('g_' + k).value; $('g_' + k + 'V').textContent = LAB[k].toFixed(2) + '×'; for (const s of Object.values(fights)) if (s.gauge) s.snaps.clear(); };     // (it runs on from here under the new setting; nothing saved under the old one comes back)
$('wIn').onclick = $('wOut').onclick = (e) => { EMPTY = e.target.id === 'wOut'; for (const [id, on] of [['wIn', !EMPTY], ['wOut', EMPTY]]) { $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', on); } for (const s of Object.values(fights)) if (s.gauge) { s.forget(); s.k = 1e9; } };
$('resetG').onclick = () => { $('preset').value = ''; for (const [k] of LABS) { $('g_' + k).value = 1; $('g_' + k).oninput(); } };
$('again').onclick = () => { t = 0; for (const s of act()) { s.pokes.length = 0; s.forget(); s.k = 1e9; } setPlay(true); };
/* one line that says exactly what is on screen, to paste back as feedback */
const recipe = () => { const s = act()[0], g = !!GUTS[design]; return `${famOf(design)} / ${g ? GUTS[design].label : $('pick').selectedOptions[0].textContent} at ${(t % s.P).toFixed(1)} s: ` + (g ? LABS.filter(([k]) => labHas(k)).map(([k, n]) => `${n.toLowerCase()} ${LAB[k].toFixed(2)}`) : ['stiff', 'grav', 'damp'].map((k) => `${{ stiff: 'muscle', grav: 'weight', damp: 'damping' }[k]} ${TUNE[k].toFixed(2)}`)).join(', ') + (g && famOf(design) === 'gullet' ? (LIVE ? `, take ${TAKE}` : ', clockwork') : '') + BODYS.filter(([k]) => BODY[k] !== 1).map(([k, n]) => `, ${n.toLowerCase()} ${BODY[k].toFixed(2)}`).join(''); };
$('copy').onclick = () => { const o = $('recipe'); o.value = recipe(); o.hidden = false; o.select(); const ok = () => { $('copy').textContent = 'Copied'; setTimeout(() => { $('copy').textContent = 'Copy settings'; }, 1500); }; if (navigator.clipboard) navigator.clipboard.writeText(o.value).then(ok, () => {}); };
for (const [id, l] of LENSES) $(id).onclick = () => setLens(l);
/*EXTRASRC*/
$('resetT').onclick = () => { for (const k of ['stiff', 'grav', 'damp']) { $(k).value = 1; $(k).oninput(); } };
$('noteBtn').onclick = () => $('panel').classList.toggle('hide'); if (innerWidth < 700) $('panel').classList.add('hide');
const ptrs = new Map(); let pinch0 = 0; canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => ptrs.delete(e.pointerId));
const pan = (dx, dy) => { const k = view.dist * 0.0016; view.tx -= dx * k * Math.cos(view.az); view.tz += dx * k * Math.sin(view.az); view.ty += dy * k; };
canvas.addEventListener('pointermove', (e) => { const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0 && d > 0) { if (GUTS[design] && lens !== 'cut') zoom = clamp(zoom * pinch0 / d, 0.3, 2.5); else view.dist = clamp(view.dist * pinch0 / d, 0.2, 6); } pinch0 = d; pan(dx / 2, dy / 2); } else if (p.b === 2 || e.shiftKey) pan(dx, dy); else { view.az -= dx * 0.006; view.el = clamp(view.el + dy * 0.005, -0.6, 1.35); } });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (GUTS[design] && lens !== 'cut') { zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.3, 2.5); return; } view.dist = clamp(view.dist * Math.exp(e.deltaY * 0.001), 0.2, 6); }, { passive: false });
window.addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('button,input,select')) return; if (e.key === ' ') { e.preventDefault(); setPlay(!playing); } if (e.key === 'p') $('poke').click(); if (e.key === 'f' && GUTS[design]) $('fight').click(); if (e.key === 'h') $('clean').click(); });
/* the hook the clip renderer and the checks drive */
window.TNC = { LAB, empty(x) { $(x ? 'wOut' : 'wIn').click(); }, lens(l) { setLens(l); }, setTarget, ready: () => Promise.all(girlParts.wait || []), setDesign(d) { design = d; applyDesign(); }, setLight(l) { light = l; applyLight(); }, setTime(x) { playing = false; t = x; update(); }, setView(v) { Object.assign(view, v); }, render() { render(); return renderer.info.render.triangles; }, creature: () => act()[0], TUNE, SND, BODY, BD, setBody, setLive(on, take) { LIVE = on; if (take) TAKE = take; fresh(); showTake(); }, take: () => TAKE, tick, state: () => ({ design, lens, director, run: run && run.i, light }), play(on, at) { setPlay(on); if (at != null) t = at; }, grip: () => act()[0].head.grip(),
  bench(d, n = 120) { this.setDesign(d); t = 20; update(); const t0 = performance.now(); for (let i = 1; i <= n; i++) { t = 20 + i / 60; update(); } const ms = (performance.now() - t0) / n; render(); return { ms: +ms.toFixed(2), tris: renderer.info.render.triangles, draws: renderer.info.render.calls, state: act()[0].top }; } };
applyDesign(); applyLight(); if (!window.TNC_HEADLESS) requestAnimationFrame(tick);
})();
