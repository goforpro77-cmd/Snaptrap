/* ================= the explorer as the target: her film model (girl.json, taken out of snaptrap.html by tools/export_girl.js), simulated =================
   She stands shin deep in the pool, one arm up between her and it. That forearm takes the bone's place in the solver: filaments wind round
   the wrist, the bare mouth clamps on the gauntlet, the snare coils it. Her pelvis and chest are sprung masses the pull drags about, over
   feet planted by IK; ears, hair, braids and tail are damped springs. The rules of docs/REDESIGN.md hold: only the wrist is ever held, the
   jaws snap shut short of her, acid lands on the gauntlet and boots and runs off, and nothing happens to her clothes. */
const GIRL = /*GIRL*/null, qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), m4A = new THREE.Matrix4(), eA = new THREE.Euler();
const b64 = (s, T) => { const a = atob(s), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new T(u.buffer); };
const girlParts = () => girlParts.c || (girlParts.c = (() => { const tex = {}; for (const k in GIRL.tex) { const t = tex[k] = new THREE.Texture(), im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = GIRL.tex[k]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; girlParts.wait = (girlParts.wait || []).concat(im.decode()); }
  return GIRL.meshes.map((m) => { const g = new THREE.BufferGeometry(), f = (s, T, k) => Float32Array.from(b64(s, T), (x) => x / k), col = m.C && f(m.C, Uint8Array, 255); if (col) for (let i = 0; i < col.length; i++) col[i] = Math.pow(col[i], 1.75);
    g.setAttribute('position', new THREE.BufferAttribute(f(m.P, Int16Array, 20000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(f(m.N, Int8Array, 127), 3)); const uv = f(m.U, Int16Array, 32767 / m.uvk); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(b64(m.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b64(m.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(b64(m.I, Uint16Array), 1));
    const p = { color: s2l(m.color).multiplyScalar(0.82), side: m.side, vertexColors: !!col, map: m.tex ? tex[m.tex] : null, skinning: true }, wet = /glove|boot|strap|leather|eye|metal|lens|pack/.test(m.mat);
    const mat = m.mat === 'mouth' ? new THREE.MeshBasicMaterial({ ...p, color: s2l(0x3a0a0e) }) : m.type === 'MeshBasicMaterial' ? new THREE.MeshBasicMaterial(p) : new THREE.MeshPhongMaterial({ ...p, shininess: m.mat === 'eye' || m.mat === 'lens' ? 90 : wet ? 38 : 14, specular: m.mat === 'eye' || m.mat === 'lens' || m.mat === 'metal' ? 0x4a4640 : wet ? 0x12100d : 0x060505 }); pressMat(mat); return { g, mat, head: !!m.head }; }); })());
/* the squeeze on her surface: at each height, how far out she reaches (M) and how much of that the wall leaves her (k). The rim goes to k M, the middle
   hardly moves, and nothing passes through anything on the way. Used by the gullets (gut.js); off everywhere else */
if (GIRL) for (const y of [0.08, 0.2]) GIRL.bones.push({ n: 'back', p: 0, b: [0, y, 0, 0, 0, 0, 1, 1, 1, 1] });
const PRN = 64, PRESS = { uPk: { value: Array.from({ length: PRN }, () => new THREE.Vector3(1, 1, 9)) }, uPt: { value: new THREE.Vector3(0, 1, 0) } };
const pressMat = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, PRESS, FLESH); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uPk[${PRN}]; uniform vec3 uPt; uniform vec2 uFl[${FBN}]; uniform vec3 uFo;`).replace('#include <project_vertex>', `
      #ifdef PHONG
      if (uFo.z > 0.5) { float fu = clamp((uFo.x - transformed.y) / uFo.y, 0.0, ${FBN - 1}.0 - 0.001); int fi = int(fu); float ff = fu - float(fi); vec2 fl = mix(uFl[fi], uFl[fi + 1], ff * ff * (3.0 - 2.0 * ff)); transformed += normalize(objectNormal) * fl.x; transformed.y += fl.y; vNormal = normalize(vNormal + normalMatrix * vec3(0.0, 2.2 * (uFl[fi + 1].x - uFl[fi].x) / uFo.y, 0.0)); }     // (the light has to see the ripple too)
      #endif
      if (uPt.z > 0.5) { float pu = clamp((uPt.x - transformed.y) / uPt.y, 0.0, ${PRN - 1}.0 - 0.001); int pi = int(pu); vec3 pk = mix(uPk[pi], uPk[pi + 1], pu - float(pi)); float ps = 1.0 - min(1.0, length(transformed.xz) / pk.y); transformed.xz *= pk.x + (1.0 - pk.x) * ps * ps;
      #ifdef USE_SKINNING
      vec4 eb = step(67.5, skinIndex) * step(skinIndex, vec4(71.5)); float ear = dot(eb, skinWeight) / max(1e-4, dot(vec4(1.0), skinWeight));
      float bent = 0.0; if (ear > 0.01) for (int it = 0; it < 2; it++) { float eu = clamp((uPt.x - transformed.y) / uPt.y, 0.0, ${PRN - 1}.0 - 0.001); int ei = int(eu); float ew = mix(uPk[ei].z, uPk[ei + 1].z, eu - float(ei)), ea = max(0.004, ew - 0.022), er = length(transformed.xz); if (er > ea) { float en = ea + 0.018 * (1.0 - exp((ea - er) / 0.04)); transformed.xz *= mix(1.0, en / er, ear); bent += ear * (er - en); transformed.y += ear * 0.8 * (er - en) * smoothstep(0.04, 0.1, ew) * (it == 0 ? 1.0 : 0.0); } }
      #ifdef PHONG
      if (bent > 0.0) vNormal = normalize(mix(vNormal, normalize(normalMatrix * vec3(0.0, 1.0, 0.0)), 0.75 * smoothstep(0.0, 0.05, bent)));     // (a folded ear lies flat, so it catches the light from above)
      #endif
      #endif
      }\n#include <project_vertex>`); }; m.customProgramCacheKey = () => 'press'; return m; };
/*BODYSRC*/
const EXN = Object.keys((GIRL || { expr: {} }).expr);
class Girl {
  constructor(cr) { this.cr = cr; this.s = cr.alloc(48); Flop.make(this, cr); Girl.all.push(this); this.g = new THREE.Group(); cr.grp.add(this.g); const B = this.B = GIRL.bones.map((d) => { const b = new THREE.Bone(); b.position.fromArray(d.b); b.quaternion.fromArray(d.b, 3); b.name = d.n; return b; });
    GIRL.bones.forEach((d, i) => (d.p < 0 ? this.g : B[d.p]).add(B[i])); this.g.updateMatrixWorld(true); const sk = this.sk = new THREE.Skeleton(B, (() => { const inv = new THREE.Matrix4().copy(this.g.matrixWorld).invert(); return B.map((b) => new THREE.Matrix4().copy(inv).multiply(b.matrixWorld).invert()); })());
    this.inv0 = sk.boneInverses.map((m) => m.clone()); this.face = []; for (const m of girlParts()) { let g = m.g; if (m.head) { g = g.clone(); this.headG = g; } const me = new THREE.SkinnedMesh(g, m.mat); me.frustumCulled = false; me.rigid = this.g.children.filter((q) => q.isSkinnedMesh).length >= GIRL.meshes.findIndex((q) => q.mat === 'pack'); this.g.add(me); me.bind(sk, new THREE.Matrix4()); }
    this.ex = {}; for (const e of EXN) this.ex[e] = Float32Array.from(b64(GIRL.expr[e].P, Int16Array), (x) => x / 20000); this.mix = ''; this.w = {};
    // char space: +y up, +z where she faces, +x her right side on screen left. She faces the creature, bladed, the guarding shoulder forward
    this.yaw = Math.atan2(-cr.fw.x, -cr.fw.z) - 0.75; this.rootQ = new THREE.Quaternion().setFromAxisAngle(UP, this.yaw); this.home = cr.boneRest.clone().addScaledVector(cr.fw, 0.44).addScaledVector(cr.side, 0.1); this.home.y = BD.home;
    this.sh = new V3(); this.want = [new V3(), new V3()]; this.feet = [new V3(-0.16, 0, -0.17), new V3(0.12, 0, 0.17)].map((v) => v.applyQuaternion(this.rootQ).add(this.home).setY(BD.ft)); this.st = new V3(); Flop.resize(this); }
  /* s: 0-2 pelvis offset, 3-5 its speed, 6-7 chest lean (forward, side), 8-9 speeds, 10-11 twist, 12-19 springs (ears, hair, tail), 20 splash, 24.. last pull */
  reset() { this.s.fill(0); this.fl.fill(0); this.shoulder(); }
  /* where the ribs' frame sits, measured from her hips, in the world's directions */
  base(o) { if (!BODY.move) return o.set(0, BD.sp, 0).applyQuaternion(this.rootQ); spineFrames(this); return o.set(0, BD.sp - SPINE[2] * BD.t, 0).applyQuaternion(sA[2]).add(sP[2]).applyQuaternion(this.rootQ); }
  spinePose() { const { B, s } = this; B[1].quaternion.setFromEuler(eA.set(s[6], s[10], s[7])); if (!BODY.move) { B[1].position.set(0, BD.sp, 0); return; } spineFrames(this); B[1].position.set(0, BD.sp - SPINE[2] * BD.t, 0).applyQuaternion(sA[2]).add(sP[2]); for (const i of [0, 1]) { B[95 + i].position.copy(sP[i]); B[95 + i].quaternion.copy(sA[i]); } }
  spineQ(q) { const s = this.s; return q.copy(this.rootQ).multiply(qB.setFromEuler(eA.set(s[6], s[10], s[7]))); }
  shoulder() { const s = this.s; this.pel = (this.pel || new V3()).copy(this.home).add(v0_.set(s[0], s[1], s[2])); this.spineQ(qA); this.sh.set(BD.sh, BD.shY, 0).applyQuaternion(qA).add(this.base(v0_)).add(this.pel); return this.sh; }
  /* the state of mind: which face, how hard she pulls back, from the head's own signals */
  mood(c) { const h = this.cr.head, held = h.held(), d = h.danger(c); return { held, d }; }
  step(c, t) { const { cr, s } = this, { held, d } = this.mood(c), b = cr.bone, e = (NBN - 2) * 3, w = e + 3, fw = cr.fw, sd = cr.seed;
    s[21] += ((held ? 1 : 0) - s[21]) * (1 - Math.exp(-(held ? 9 : 3) * DT)); s[22] += (d - s[22]) * (1 - Math.exp(-(d > s[22] ? 14 : 3.5) * DT)); const H = s[21], D = s[22], heave = H * (0.5 + 0.5 * Math.sin(t * 7.3 + sd)) ** 2;
    // the pelvis: springs to its place; she backs off from danger, throws her weight back in heaves when held; the arm's pull drags her in
    const pull = v5_.set(s[24], s[25], s[26]), br = Math.sin(t * 2.1 + sd), wx = v6_.copy(fw).multiplyScalar(0.02 + 0.09 * D + 0.1 * H * (0.4 + heave)).addScaledVector(cr.side, 0.02 * Math.sin(t * 0.9 + sd) - 0.03 * D); wx.y = -0.03 * D - 0.05 * H + 0.005 * br;
    ['x', 'y', 'z'].forEach((a, i) => { s[3 + i] += (55 * (wx[a] - s[i]) - 9 * TUNE.damp ** 0.5 * s[3 + i] + 26 * pull[a]) * DT; s[i] = clamp(s[i] + s[3 + i] * DT, -0.24, 0.24); });
    // the chest: leans back and away, twisted by the pull
    const pf = -pull.dot(fw), ps = pull.dot(cr.side), lean = -0.02 - 0.2 * D - 0.2 * H * (0.5 + 0.7 * heave) + 1.1 * pf + 0.012 * br, tw = 0.12 * D + 0.6 * ps + 0.1 * H * Math.sin(t * 5.1);
    s[8] += (70 * (lean - s[6]) - 8 * s[8]) * DT; s[6] = clamp(s[6] + s[8] * DT, -0.55, 0.5); s[9] += (60 * (-0.05 * D - 0.4 * ps - s[7]) - 8 * s[9]) * DT; s[7] = clamp(s[7] + s[9] * DT, -0.3, 0.3); s[11] += (60 * (tw - s[10]) - 8 * s[11]) * DT; s[10] = clamp(s[10] + s[11] * DT, -0.5, 0.5);
    Flop.bow(this); const S = this.shoulder(); // the arm: elbow and wrist, two masses with muscle, tied by the bones' lengths
    const guard = 0.35 + 0.65 * Math.max(D, H), El = this.want[0].copy(S).addScaledVector(fw, -0.17 - 0.03 * guard + 0.05 * H * heave).addScaledVector(cr.side, -0.03); El.y -= 0.2 - 0.04 * guard + 0.4 * BD.low; const Wr = this.want[1].copy(El).addScaledVector(fw, -0.13 + 0.07 * H * heave).addScaledVector(cr.side, 0.06 + 0.03 * Math.sin(t * 1.3)); Wr.y += 0.2 + 0.03 * br - 0.6 * BD.low;
    const k = (held ? 13 : 17) * Math.sqrt(TUNE.stiff), z = 2 * 0.5 * TUNE.damp * k, p = b.p, q = b.q; for (const [o, W] of [[e, El], [w, Wr]]) ['x', 'y', 'z'].forEach((a, i) => { const x = p[o + i], v = (x - q[o + i]) * HZ; q[o + i] = x; p[o + i] = x + (v + (k * k * (W[a] - x) - z * v - (i === 1 ? 1.5 * TUNE.grav : 0)) * DT) * DT; });
    this.tie(); this.limb(); for (let i = 0; i < 3; i++) b.g[e + i] = p[e + i];
    // loose ends: springs driven by how the chest moves
    const av = -s[8] * 0.05 - (s[3] * fw.x + s[5] * fw.z) * 0.35, as = (s[3] * cr.side.x + s[5] * cr.side.z) * 0.35 + s[9] * 0.05; [[12, 120, 6, av], [14, 90, 5, as], [16, 45, 3, av + 0.12 * Math.sin(t * 1.7)], [18, 45, 3, as + 0.25 * Math.sin(t * (1.6 + 2 * D * 0)) * (1 + D)]].forEach(([i, kk, zz, f]) => { s[i + 1] += (kk * (f - s[i]) - zz * s[i + 1]) * DT; s[i] = clamp(s[i] + s[i + 1] * DT, -0.7, 0.7); }); Flop.step(this, t); }
  tie() { const b = this.cr.bone, p = b.p, e = (NBN - 2) * 3, w = e + 3, S = this.sh; for (let it = 0; it < 6; it++) {
      let dx = p[e] - S.x, dy = p[e + 1] - S.y, dz = p[e + 2] - S.z, L = Math.hypot(dx, dy, dz) || 1e-6, f = UPARM / L; p[e] = S.x + dx * f; p[e + 1] = S.y + dy * f; p[e + 2] = S.z + dz * f;
      dx = p[w] - p[e]; dy = p[w + 1] - p[e + 1]; dz = p[w + 2] - p[e + 2]; L = Math.hypot(dx, dy, dz) || 1e-6; f = (L - FOREARM) / L * 0.5; p[e] += dx * f; p[e + 1] += dy * f; p[e + 2] += dz * f; p[w] -= dx * f; p[w + 1] -= dy * f; p[w + 2] -= dz * f; } }
  /* the arm's joints: the wrist stays in front of her, within reach; the elbow is a hinge that only folds one way, and hangs below and a
     little outside the line from shoulder to wrist, swinging at most 30 degrees off that however hard it is pulled. ax is the hinge's axis */
  limb() { const b = this.cr.bone, p = b.p, q = b.q, e = (NBN - 2) * 3, w = e + 3, S = this.sh, fw = this.cr.fw, d = this.lD || (this.lD = new V3()), o = this.lO || (this.lO = new V3()), po = this.lP || (this.lP = new V3()), ax = this.ax || (this.ax = new V3()), N = this.lN || (this.lN = new V3());
    d.set(p[w] - S.x, p[w + 1] - S.y, p[w + 2] - S.z); const fr = -d.dot(fw); if (fr < 0.16) d.addScaledVector(fw, fr - 0.16); d.y = clamp(d.y, -0.24 - Math.max(0, BD.low), 0.16 - Math.min(0, BD.low)); let L = d.length(); d.multiplyScalar(1 / L); L = clamp(L, 0.25 * BD.a, 0.525 * BD.a);
    po.set(0.3, -1, -0.1).applyQuaternion(this.rootQ); po.addScaledVector(d, -po.dot(d)).normalize(); N.crossVectors(d, po); o.set(p[e] - S.x, p[e + 1] - S.y, p[e + 2] - S.z); const an = clamp(Math.atan2(o.dot(N), o.dot(po)), -0.5, 0.5);
    o.copy(po).multiplyScalar(Math.cos(an)).addScaledVector(N, Math.sin(an)); const x = (UPARM * UPARM - FOREARM * FOREARM + L * L) / (2 * L), h = Math.sqrt(Math.max(0, UPARM * UPARM - x * x));
    ['x', 'y', 'z'].forEach((a, i) => { const E = S[a] + d[a] * x + o[a] * h, W = S[a] + d[a] * L; q[e + i] += E - p[e + i]; p[e + i] = E; q[w + i] += W - p[w + i]; p[w + i] = W; }); ax.crossVectors(d, o);
    this.fz = (this.fz || new V3()).set(p[e] - p[w], p[e + 1] - p[w + 1], p[e + 2] - p[w + 2]).normalize(); this.fz.crossVectors(ax, this.fz).normalize(); }
  /* the forearm as it really is: its surface's distance from the bone, f metres from the point they aim at (toward the hand +), at angle an */
  armA(v) { return Math.atan2(-v.dot(this.ax), v.dot(this.fz)); }
  armR(f, an) { const T = Girl.arm || (Girl.arm = Girl.measure()), x = clamp((f + 0.8 * FOREARM) / (0.27 * BD.a), 0, 1) * 27, y = ((an / TAU) % 1 + 1) % 1 * 24, i = Math.min(26, Math.floor(x)), j = Math.floor(y) % 24, k = (j + 1) % 24, u = x - i, v = y - Math.floor(y); return BD.b * lerp(lerp(T[i * 24 + j], T[i * 24 + k], v), lerp(T[i * 24 + 24 + j], T[i * 24 + 24 + k], v), u); }
  static measure() { const T = new Float64Array(28 * 24), n = new V3(), B = GIRL.bones; let bx = 0, by = 0, bz = 0; for (let i = 8; i >= 0; i = B[i].p) { bx += B[i].b[0]; by += B[i].b[1]; bz += B[i].b[2]; } const pts = [];
    for (const m of GIRL.meshes) if (/^(fur|glove)$/.test(m.mat)) { const P = b64(m.P, Int16Array), si = b64(m.si, Uint8Array), sw = b64(m.sw, Uint8Array); for (let i = 0; i < P.length / 3; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] === 8 || si[i * 4 + k] === 9 || si[i * 4 + k] === 7) w += sw[i * 4 + k]; if (w < 200) continue; const x = P[i * 3] / 20000 - bx, y = by - P[i * 3 + 1] / 20000, z = P[i * 3 + 2] / 20000 - bz; if (y > -0.03 && y < 0.3) pts.push([y, Math.atan2(-x, z), Math.hypot(x, z)]); } }
    for (let i = 0; i < 28; i++) for (let j = 0; j < 24; j++) { let best = 0, wd = 0.012; while (!best && wd < 0.2) { for (const [y, a, r] of pts) { if (Math.abs(y - i * 0.01) > wd) continue; let da = Math.abs(a - j / 24 * TAU) % TAU; if (da > Math.PI) da = TAU - da; if (da < 0.2 + wd * 6 && r < 0.07) best = Math.max(best, r); } wd *= 1.6; } T[i * 24 + j] = best || 0.036; } return T; }
  /* after the head has had its way with the arm: what it was dragged by goes into her body */
  after() { const { s } = this, p = this.cr.bone.p, w = (NBN - 1) * 3, W = this.want[1]; this.tie(); this.limb(); const f = 1 - Math.exp(-14 * DT), h = s[21]; s[24] += ((p[w] - W.x) * h - s[24]) * f; s[25] += ((p[w + 1] - W.y) * h - s[25]) * f; s[26] += ((p[w + 2] - W.z) * h - s[26]) * f; for (let i = 24; i < 27; i++) s[i] = clamp(s[i], -0.3, 0.3); this.fence(); }
  /* the keep-out plane: nothing of the creature's comes closer to her face and body than this, 30 cm out in front of her neck. Only the raised
     forearm reaches past it. Checked by tools/tentacle_clear.js */
  front(v) { const n = this.nk || (this.nk = new V3()); n.set(0, 0.9 * BD.nk, 0).applyQuaternion(this.spineQ(qA)).add(this.base(v7_)).add(this.pel); return v ? -(v.x - n.x) * this.cr.fw.x - (v.z - n.z) * this.cr.fw.z : 0; }
  fence() { const { cr } = this, fw = cr.fw; this.front(); const n = this.nk, lim = 0.3; for (const C of cr.chains) { const p = C.p, q = C.q; for (let i = 0; i < C.n * 3; i += 3) { const d = lim - (-(p[i] - n.x) * fw.x - (p[i + 2] - n.z) * fw.z); if (d > 0) { p[i] -= fw.x * d; p[i + 2] -= fw.z * d; for (let a = 0; a < 3; a++) q[i + a] += (p[i + a] - q[i + a]) * 0.5; } } } }
  /* acid against her: capsules for the legs and trunk; returns the outward normal in o when a parcel of radius r at v is inside */
  hit(v, r, o) { const P = this.pel, S = this.s; if (Math.abs(v.x - P.x) > 0.5 || Math.abs(v.z - P.z) > 0.5) return false; const cap = (a, b, R) => { v7_.subVectors(b, a); const f = clamp(v6_.subVectors(v, a).dot(v7_) / v7_.lengthSq(), 0, 1); o.copy(v6_).addScaledVector(v7_, -f); const d = o.length(); if (d < R + r && d > 1e-5) { o.multiplyScalar(1 / d); return true; } return false; };
    const hp = this.hp || (this.hp = [new V3(), new V3()]), an = this.an || (this.an = [new V3(), new V3()]); for (let i = 0; i < 2; i++) { hp[i].set(i ? BD.hx : -BD.hx, BD.hy, 0).applyQuaternion(this.rootQ).add(P); an[i].copy(this.feet[i]); if (cap(hp[i], an[i], 0.065)) return true; }
    return cap(P, this.st.copy(this.sh).lerp(P, 0.15).addScaledVector(this.cr.fw, 0.05), 0.13); }
  bend(i, qw) { const p = this.B[i].parent; p.updateWorldMatrix(true, false); p.getWorldQuaternion(qC); this.B[i].quaternion.copy(qC.invert().multiply(qw)); }
  /* world rotation that points a bone's -y along d, its +z as near f as it can */
  aimQ(d, f, o) { v5_.copy(d).normalize().negate(); v6_.copy(f).addScaledVector(v5_, -f.dot(v5_)).normalize(); v7_.crossVectors(v5_, v6_); m4A.makeBasis(v7_, v5_, v6_); return o.setFromRotationMatrix(m4A); }
  draw(c, t) { PRESS.uPt.value.z = 0; const { cr, B, s, cr: { bone: b } } = this, D = s[22], H = s[21]; this.shoulder(); B[0].position.copy(this.pel); B[0].quaternion.copy(this.rootQ); const q = new THREE.Quaternion(), face = v0_.clone().set(0, 0, 1).applyQuaternion(this.rootQ);
    this.spinePose();
    // legs: planted, two-bone IK, knees forward
    for (const [i, hp, kn, ft] of [[0, 10, 11, 12], [1, 13, 14, 15]]) { const h = new V3(i ? BD.hx : -BD.hx, BD.hy, 0).applyQuaternion(this.rootQ).add(this.pel), an = new V3().copy(this.feet[i]), d = new V3().subVectors(an, h), L = Math.min(d.length(), BD.Lm), a = BD.L; d.normalize(); const x = L / 2, y = Math.sqrt(Math.max(0, a * a - x * x)), kd = new V3().copy(face).addScaledVector(d, -face.dot(d)).normalize(), K = new V3().copy(h).addScaledVector(d, x).addScaledVector(kd, y);
      this.bend(hp, this.aimQ(v1_.subVectors(K, h), face, q)); this.bend(kn, this.aimQ(v1_.subVectors(v2_.copy(h).addScaledVector(d, L), K), face, q)); this.bend(ft, q.copy(this.rootQ).multiply(qA.setFromAxisAngle(UP, i ? 0.12 : -0.3))); }
    // the held arm, from the solver; the hand carries on the forearm's line, a little back
    const e = (NBN - 2) * 3, El = new V3(b.p[e], b.p[e + 1], b.p[e + 2]), Wr = new V3(b.p[e + 3], b.p[e + 4], b.p[e + 5]), up = new V3().subVectors(El, this.sh), fo = new V3().subVectors(Wr, El), ho = (d) => new V3().copy(d).negate().normalize().cross(this.ax).negate();     // both bones turn about the one hinge
    this.bend(7, this.aimQ(up, ho(up), q)); this.bend(8, this.aimQ(fo, ho(fo), q)); const fr = 0.5 + 0.5 * Math.sin(t * 9 + cr.seed); B[9].quaternion.setFromEuler(eA.set(-0.35 - 0.25 * H * fr, 0.5, 0.15 * H * (fr - 0.5)));
    // the free arm: out for balance, then clenched and hauling back
    const g = Math.max(D * 0.7, H), wv = 0.06 * Math.sin(t * 2.4); B[4].quaternion.setFromEuler(eA.set(0.35 + 0.35 * g + wv, 0, -0.35 - 0.5 * g + wv)); B[5].quaternion.setFromEuler(eA.set(-0.9 - 0.5 * g - 0.5 * H * fr * 0.4, 0, 0)); B[6].quaternion.identity();
    const cu = [[16, -1, 0.55 + 0.6 * H], [30, 1, 0.12 + 0.9 * H * (0.35 + 0.65 * fr) * 0.8]]; for (const [i0, sg, k] of cu) for (let f = 0; f < 4; f++) { const f1 = i0 + f * 3; B[f1].quaternion.fromArray(GIRL.bones[f1].rest).multiply(qA.setFromAxisAngle(v1_.set(0, 0, 1), -sg * k * (1 + 0.12 * f))); B[f1 + 1].quaternion.setFromAxisAngle(v1_, -sg * k * 1.15); }
    for (const [i, sg, k] of [[28, -1, 0.3 + 0.4 * H], [42, 1, 0.1 + 0.4 * H * fr]]) { B[i].quaternion.fromArray(GIRL.bones[i].rest).multiply(qA.setFromAxisAngle(v1_.set(0, 0, 1), -sg * k)); B[i + 1].quaternion.setFromAxisAngle(v1_, -sg * k); }
    this.headTo(cr.head.eye(new V3()), D, H, t); this.faceFrom(cr.head.face(c)); this.loose(t, D); Flop.draw(this); }
  /* the head: on the thing in front of her, flinching away at the worst of it */
  headTo(look, D, H, t) { const { B, s } = this, q = new THREE.Quaternion(); for (const i of [18, 21, 24, 27, 32, 35, 38, 41]) B[i].scale.set(1, 0.4 + 0.35 * D, 1);
    const nk = new V3(0, 1.18 * BD.nk, 0).applyQuaternion(this.spineQ(q)).add(this.pel), l = look.sub(nk).applyQuaternion(qC.copy(this.spineQ(q)).invert()).normalize(), fl = sm(0.55, 1, D) * (0.5 + 0.5 * H), ya = clamp(Math.atan2(l.x, l.z), -0.9, 0.9) * (1 - 0.55 * fl) + 0.28 * fl, pi = clamp(-Math.asin(clamp(l.y, -1, 1)), -0.5, 0.5) - 0.1 * fl;
    B[2].quaternion.setFromEuler(eA.set(pi * 0.4 - s[6] * 0.3, ya * 0.4, 0)); B[3].quaternion.setFromEuler(eA.set(pi * 0.6 - s[6] * 0.3 + 0.012 * Math.sin(t * 13) * D, ya * 0.6, -0.12 * fl + 0.05 * Math.sin(t * 0.8))); }
  loose(t, D) { const { B, s } = this, sw = (i, x, z) => B[i].quaternion.setFromEuler(eA.set(x, 0, z));
    sw(72, s[12] * 0.4, s[14] * 0.3); sw(73, s[12], s[14]); sw(74, s[12], s[14]); sw(75, s[12] * 0.8, s[14] * 0.7); sw(53, s[12] * 0.5, 0.03 * Math.sin(t * 2)); sw(54, s[12] * 0.5, -0.03 * Math.sin(t * 2)); sw(77, s[12], s[14]); sw(78, s[12], s[14]); for (let i = 81; i < 95; i++) sw(i, (i === 81 || i === 88 ? 1 : 0.35) * s[12] * 0.6, (i === 81 || i === 88 ? 1 : 0.35) * s[14] * 0.6);
    for (let i = 0; i < 8; i++) sw(44 + i, (i ? 0.06 + 0.05 * D : 1.05 + 0.35 * D) + s[16] * 0.25 + 0.05 * Math.sin(t * 2.6 - i * 0.7), s[18] * 0.22 + 0.09 * (1 + D) * Math.sin(t * (2.2) - i * 0.6)); }
  faceFrom(list) { const W = {}; let tot = 0; for (const [e, w] of list) if (w > 0.01) { W[e] = (W[e] || 0) + w; tot += w; } const sig = Object.entries(W).map(([k, w]) => k + Math.round(w / tot * 50)).join(); if (sig === this.mix) return; this.mix = sig; const P = this.headG.attributes.position, a = P.array; a.fill(0);
    const acc = {}; let first = true; for (const k in W) { const w = W[k] / tot, x = this.ex[k]; for (let i = 0; i < a.length; i++) a[i] += x[i] * w; const bb = GIRL.expr[k].B; for (const i in bb) { const v = bb[i], o = acc[i] || (acc[i] = new Array(10).fill(0)), sg = first ? 1 : Math.sign(o[3] * v[3] + o[4] * v[4] + o[5] * v[5] + o[6] * v[6]) || 1; for (let j = 0; j < 10; j++) o[j] += v[j] * w * (j > 2 && j < 7 ? sg : 1); } first = false; }
    P.needsUpdate = true; for (const i in acc) { const o = acc[i], bn = this.B[i]; bn.position.fromArray(o); bn.quaternion.fromArray(o, 3).normalize(); bn.scale.fromArray(o, 7); } }
}
Girl.all = [];
