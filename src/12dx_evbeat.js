/* ---------- round 19 (session "ev19"): the thing in the pool ----------
   localStorage `snaptrap-evbeat` = "on" (default) | "off" (01_core EVB_ON): EVB_X = 14 scene seconds right before "The everter (close)".
   Something that lives in the acid surfaces behind her: a broad blind-eyed head, and its jaws come apart, all teeth. She sees it. It comes for her;
   she wrenches the machete out of the wall and backs off until the wall stops her. It lunges and she cuts it across the snout: it recoils, shrieks,
   and goes under. She gets a breath. Then the stomach turns on her: the walls close in, the acid swells up round her legs and the roof lets go a
   column of it into the pool, out in front of her (never on her); her footing goes, and she drives the machete back into the wall to hold on.
   Nothing touches her. Its jaws stay >= 0.4 m off her. 12dz's spewers are drawn back into their walls for the whole beat.
   Keyed in u, seconds from T_EVB0, through springs; pure in t. Frame EVF: origin on the wall behind her, x her right, y up, z out into the chamber. */
const EVB = { rise: 0.35, jaws: 1.9, seen: 3.2, come: 4.4, pull: 4.7, wall: 6.4, lunge: 6.95, cut: 7.42, under: 8.3, breath: 9.0, turn: 10.0, slip: 10.7, stab: 11.55 };
const EVF = (() => { const a = 197 * Math.PI / 180, z = new V().addScaledVector(away, -Math.cos(a)).addScaledVector(side, -Math.sin(a)).normalize(), yaw = Math.atan2(z.x, z.z);
  return { o: STO.clone().addScaledVector(z, -1.85), z, x: rightOf(yaw), yaw }; })();
const evbPt = (x, y, z, out) => (out || new V()).copy(EVF.o).addScaledVector(EVF.x, x).addScaledVector(EVF.z, z).add(_ebU.set(0, y, 0)), _ebU = new V();
const evbOn = (t) => EVB_ON && escapeAt === null && t > T_EVB0 && t < T_EVB1, evbU = (t) => t - T_EVB0;
/* (12c, sph18) 0..1 while the beat runs: keep the tentacles clear of her front and the pool before her */
function evPinW(t) { if (!evbOn(t)) return 0; const u = evbU(t); return sst(u / 0.8) * (1 - sst((u - EVB_X + 0.9) / 0.9)); }
const evbClear = (t) => !evbOn(t) ? 0 : sst(evbU(t) / 1.1) * (1 - sst((t - T_EVB1 + 1.3) / 1.25));
function evbTrack(keys, u, o) { for (const [u0, d, z, v] of keys) { if (u <= u0) break; const w = spr(u0, d, u, z); for (const k in v) o[k] += (v[k] - o[k]) * w; } return o; }
/* the head: its hinge (x, z in the frame, y over the acid), nose up (p), swung (yw), rolled (r), jaws (j, radians) */
const EVH0 = { x: 0.15, y: -0.75, z: 2.15, p: 0.1, yw: 0, r: 0, j: 0.03 };
const EVH = [
  [EVB.rise, 2.2, 0.95, { y: 0.1, p: -0.12 }], [EVB.jaws, 1.3, 0.9, { j: 0.85, p: -0.3, y: 0.16 }],                                 // it surfaces, slow; its jaws come apart
  [EVB.come - 0.2, 1.0, 0.9, { j: 0.3, p: -0.02, y: 0.06 }], [EVB.come, 2.3, 0.95, { z: 1.72, x: 0.05 }],                          // low in the acid, toward her
  [EVB.lunge - 0.45, 0.45, 0.9, { z: 1.92, p: 0.12, j: 0.15 }], [EVB.lunge, 0.42, 0.75, { z: 1.52, y: 0.42, p: -0.22, j: 1.0 }],      // it gathers, and lunges
  [EVB.cut, 0.28, 0.6, { z: 1.95, y: 0.5, p: -0.6, yw: -0.55, r: 0.4 }], [EVB.cut + 0.42, 0.22, 0.7, { j: 0.12 }], [EVB.cut + 0.55, 0.6, 0.8, { yw: 0.35, r: -0.25, p: -0.2, j: 0.45 }],   // cut: flung back, thrashing
  [EVB.under, 1.1, 0.95, { y: -0.95, z: 2.3, p: 0.35, j: 0.05 }],
];
const _ebh = {}, evbHead = (u) => evbTrack(EVH, u, Object.assign(_ebh, EVH0));
/* ---- the machete: 0 in the wall .. 1 in her left hand ---- */
const evbGrip = (u) => sst((u - EVB.pull - 0.2) / 0.22) * (1 - sst((u - EVB.stab - 0.1) / 0.16));
const _emA = new V(), _emB = new V(), _emQ = new THREE.Quaternion(), _emR = new THREE.Quaternion(), _emS = new V(), _emM = new THREE.Matrix4();
function evbMachete(t) {
  if (!evbOn(t)) return; const g = evbGrip(evbU(t)); if (g <= 0) return;
  R.armL.hand.updateWorldMatrix(true, false); _emM.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); _emM.decompose(_emB, _emR, _emS); machete.matrix.decompose(_emA, _emQ, _emS);
  machete.matrix.compose(_emA.lerp(_emB, g), _emQ.slerp(_emR, g), _ms.set(1, 1, 1));
}
/* ---- her ---- */
const _epW = new V(), _epF = new V(), _epT = new V();
/* her left hand, in the frame: guard, the cut (up over her shoulder, across), guard again */
const EVL0 = { x: -0.42, y: 0.42, z: 0.62 };
const EVL = [[EVB.pull + 0.5, 0.7, 0.8, { x: -0.3, y: 0.5, z: 0.68 }], [EVB.lunge - 0.1, 0.4, 0.85, { x: -0.52, y: 0.92, z: 0.3 }], [EVB.cut - 0.13, 0.2, 0.7, { x: 0.3, y: 0.3, z: 0.72 }],
  [EVB.cut + 0.5, 0.7, 0.85, { x: -0.22, y: 0.42, z: 0.66 }], [EVB.breath + 0.2, 0.9, 0.9, { x: -0.3, y: 0.28, z: 0.56 }], [EVB.slip, 0.4, 0.7, { x: -0.5, y: 0.5, z: 0.5 }]];
const _epl = {};
function evbPose(P, t) {
  if (!evbOn(t)) return P; const u = evbU(t), w = sst((u - EVB.seen + 0.35) / 1.0) * (1 - sst((u - EVB.stab - 0.35) / 1.75)), H0 = P.ikL ? P.ikL.p.clone() : null;
  if (w <= 0) { const k = sst((u - 1.2) / 0.7); P.headY = lerp(P.headY, -0.7, 0.6 * k); P.fear = Math.max(P.fear || 0, k); return P; }   // (she hears it: her head comes round)
  const h = evbHead(u), py = poolYAt(t) - STO.y, k = (a) => kick(T_EVB0 + a, 0.14, t); evbPt(h.x, py + Math.max(h.y, -0.1) + 0.15, h.z - 0.5, _epF);
  if (u > EVB.breath) _epF.lerp(evbPt(0.5, 0.5, 1.5, _epT), sst((u - EVB.breath) / 0.8));                                              // (then the acid coming down)
  evbPt(0, 0.2, 0, _epW);
  const slip = sst((u - EVB.slip) / 0.45) * (1 - 0.7 * sst((u - EVB.stab) / 0.6));
  herPinned(P, t, { w, wall: _epW, face: _epF, back: sst((u - EVB.come - 0.1) / (EVB.wall - EVB.come)), slump: 0.42 * slip + 0.2 * k(EVB.wall), flinch: Math.min(1, 0.8 * k(EVB.wall) + 0.7 * k(EVB.lunge + 0.1) + k(EVB.turn + 0.45) + 0.8 * k(EVB.slip)), wr: 0, seed: 1961 });
  // the cut goes through her whole body: wound up away from it, then round and through
  const wind = sst((u - EVB.lunge + 0.1) / 0.35) * (1 - sst((u - EVB.cut + 0.13) / 0.14)), thr = sst((u - EVB.cut + 0.13) / 0.18) * (1 - sst((u - EVB.cut - 0.45) / 0.7));
  P.twist = (P.twist || 0) + 0.45 * wind - 0.6 * thr; P.spine += 0.25 * thr - 0.12 * wind; P.roll += 0.1 * thr; P.headY -= 0.3 * wind - 0.4 * thr;
  if (thr > 0 || wind > 0) P.mouth = lerp(P.mouth, 0.75, Math.max(thr, 0.5 * wind));
  // her left arm: on the handle, wrenching; then the machete is hers until she drives it back in
  const L = evbTrack(EVL, u, Object.assign(_epl, EVL0)), on = sst((u - EVB.pull - 0.2) / 0.5) * (1 - sst((u - EVB.stab + 0.1) / 0.25)), T = evbPt(L.x, L.y, L.z, new V()), hd = TN_HANDLE.clone().addScaledVector(EVF.z, 0.05 * Math.sin(Math.PI * clamp((u - EVB.pull + 0.3) / 0.5, 0, 1)));
  T.y += 0.015 * Math.sin(u * 2.6); const tg = hd.lerp(T, on), back = sst((u - EVB.stab - 0.7) / 1.3);
  if (H0 && P.ikL) P.ikL.p.copy(tg.lerp(H0, back)); return P;
}
/* ---- the creature: built once, moved rigidly but for its jaw ---- */
const EVC = { g: null };
function evbBuild() {
  const ps = LOOK.ps1, NS = ps ? 11 : 26, NC = ps ? 14 : 36, hs = SPHD ? SPHD.hash : hash, nz = (x, s) => afbm(x, s);
  const mk = (o) => ps ? new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, flatShading: false }, o)) : new THREE.MeshPhongMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, specular: 0x8a7a70, shininess: 70 }, o));
  const skin = mk({ emissive: 0x0a0706 }), bone = mk({ emissive: 0x14100a }), eyeM = new THREE.MeshPhongMaterial({ color: 0x5a4a20, emissive: 0x2a1c06, specular: 0xffffff, shininess: 90 });
  const wid = (s) => 0.36 * Math.pow(Math.max(0, 1 - Math.pow(s, 3.2)), 0.5) * (0.82 + 0.18 * Math.sin(Math.PI * Math.min(1, s * 1.3)));   // (s: 0 the hinge .. 1 the snout)
  const LEN = 0.72, geo = (sg, hgt) => { const pos = [], col = [], idx = [], c = new THREE.Color(), _c2 = new THREE.Color(0.13, 0.1, 0.07);
    for (let i = 0; i < NS; i++) { const s = 1 - Math.pow(1 - i / (NS - 1), 1.4), w = Math.max(0.012, wid(s)), h = hgt * (1 - 0.62 * s * s) * (w / 0.36 * 0.45 + 0.55) * (s > 0.97 ? 0.5 : 1);
      for (let k = 0; k <= NC; k++) { const f = k / NC, out = f < 0.62, a = out ? f / 0.62 * Math.PI : (1 - (f - 0.62) / 0.38) * Math.PI;                  // (the hide over, then back across inside the mouth)
        const lump = 0.02 * nz(s * 7 + 3 * Math.cos(a), 1931 + sg) + 0.012 * nz(9 * a + s * 13, 1934), x = Math.cos(a) * w * (out ? 1 : 0.9), y = out ? Math.pow(Math.sin(a), 0.8) * h + lump : Math.sin(a) * h * 0.42;
        pos.push(x, sg * y, s * LEN); const m = 0.5 + 0.5 * nz(s * 11 + a * 3, 1937);
        if (out) c.setRGB(0.022 + 0.04 * m * m, 0.024 + 0.03 * m * m, 0.026 + 0.016 * m).lerp(_c2, 0.45 * Math.pow(1 - Math.sin(a), 2) + (sg < 0 ? 0.15 : 0)); else c.setRGB(0.012 + 0.07 * s * s, 0.006 + 0.008 * s, 0.008 + 0.008 * s);
        col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < NS - 1; i++) for (let k = 0; k < NC; k++) { const a = i * (NC + 1) + k, b = a + 1, d = a + NC + 1; idx.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const teeth = (sg, seed) => { const pos = [], col = [], idx = []; const n = ps ? 15 : 23;
    for (let r = 0; r < 2; r++) for (let q = 0; q < n; q++) { const f = (q + 0.5 + 0.4 * (hs(q, seed + r) - 0.5)) / n, a = f * Math.PI, s = 0.12 + 0.86 * Math.pow(Math.sin(a), 0.7), sx = f < 0.5 ? 1 : -1, w = wid(s) * (r ? 0.72 : 0.95), h = (0.05 + 0.085 * Math.pow(hs(q, seed + 5 + r), 1.6)) * (r ? 0.6 : 1), rd = 0.011 + 0.1 * h, b = pos.length / 3;
      const X = Math.max(0, wid(s)) > 0.1 ? sx * w : Math.cos(a) * w * 2, Z = s * LEN * (r ? 0.93 : 0.985);
      for (let k = 0; k < 5; k++) { const th = k / 5 * Math.PI * 2; pos.push(X + Math.cos(th) * rd, sg * 0.012, Z + Math.sin(th) * rd); col.push(0.09, 0.05, 0.02); }
      pos.push(X * 0.86, -sg * h, Z - 0.35 * h); col.push(0.42, 0.34, 0.2); for (let k = 0; k < 5; k++) idx.push(b + k, b + (k + 1) % 5, b + 5); }   // (each hooks back into the mouth)
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const g = new THREE.Group(), up_ = new THREE.Group(), jaw = new THREE.Group(); g.add(up_, jaw);
  const add = (p, ge, m) => { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; p.add(o); return o; };
  add(up_, geo(1, 0.24), skin); add(jaw, geo(-1, 0.15), skin); add(up_, teeth(1, 41), bone); add(jaw, teeth(-1, 47), bone);
  for (const s of [-1, 1]) { const e = add(up_, new THREE.SphereGeometry(0.03, ps ? 7 : 16, ps ? 5 : 12), eyeM); e.position.set(s * 0.2, 0.125, 0.45); const e2 = add(up_, new THREE.SphereGeometry(0.017, 6, 5), eyeM); e2.position.set(s * 0.25, 0.1, 0.33); }
  // its back, humped, going down into the acid behind the head
  const bg = new THREE.SphereGeometry(1, ps ? 12 : 30, ps ? 9 : 20), bp = bg.attributes.position, bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), l = 1 + 0.07 * nz(x * 5 + z * 7, 1941) + 0.1 * Math.pow(Math.max(0, y), 4) * Math.max(0, Math.sin(z * 16)), m = 0.5 + 0.5 * nz(z * 9 + x * 4, 1943); bp.setXYZ(i, x * 0.4 * l, y * 0.27 * l - 0.03, z * 0.55 * l - 0.38); bc.set([0.022 + 0.035 * m * m, 0.024 + 0.026 * m * m, 0.026 + 0.014 * m], i * 3); }
  bg.setAttribute("color", new THREE.BufferAttribute(bc, 3)); bg.computeVertexNormals(); add(g, bg, skin);
  // the cut she gives it: a dark gash across the snout
  const cut = add(up_, new THREE.CylinderGeometry(0.012, 0.006, 0.3, 6), ps ? new THREE.MeshLambertMaterial({ color: 0x120406 }) : new THREE.MeshPhongMaterial({ color: 0x160507, specular: 0x907068, shininess: 90 })); cut.position.set(0.02, 0.135, 0.55); cut.rotation.set(0.25, 0, 1.25); cut.scale.z = 0.6;
  EVC.cut = cut; EVC.g = g; EVC.up = up_; EVC.jaw = jaw; g.visible = false; sprGroup.add(g); if (typeof xrHook === "function") { xrHook(skin); xrHook(bone); }
  // the roof's column of acid (SPHD's own acid)
  if (SPHD) { EVC.fall = new SPHD.Surf(26, ps ? 10 : 20, SPHD.acidTube, sprGroup); EVC.fall.mesh.visible = false; }
}
const _ecA = new V(), _ecB = new V(), EVB_FX = 0.75, EVB_FZ = 1.75;   // (where the column lands: out in front of her, to her right)
function evbDraw(t, py) {
  if (!EVC.g) return; const G = EVC.g, F = EVC.fall; G.visible = false; if (F) F.mesh.visible = false; if (!evbOn(t)) return;
  const u = evbU(t), h = evbHead(u), sway = sst((u - 1) / 2) * (1 - sst((u - EVB.under) / 1));
  if (u > EVB.rise - 0.1 && u < EVB.under + 1.3) { G.visible = true;
    evbPt(h.x + 0.06 * sway * Math.sin(u * 1.3), py - STO.y + h.y + 0.025 * Math.sin(u * 1.9), h.z, G.position); G.rotation.set(h.p, EVF.yaw + Math.PI + h.yw + 0.09 * sway * Math.sin(u * 1.1 + 1), h.r, "YXZ");
    EVC.up.rotation.x = -0.42 * h.j; EVC.jaw.rotation.x = 0.58 * h.j; EVC.cut.visible = u > EVB.cut; G.updateMatrixWorld(true);
    // the acid breaking round it
    for (const [a, big] of [[0.75, 1.2], [1.25, 1.5], [1.8, 1.1], [EVB.lunge + 0.08, 1.8], [EVB.cut + 0.5, 1.6], [EVB.under + 0.45, 2.2]]) for (const s of [-1, 1]) { evbPt(h.x + s * 0.34, 0, h.z - 0.25, _ecA); sprSplash(_ecA.x, py, _ecA.z, T_EVB0 + a + 0.05 * s, t, big, 700 + Math.round(a * 10) + s); } }
  const f0 = sst((u - EVB.turn - 0.25) / 0.5), f1 = sst((u - 12.3) / 0.7), top = 1.5, bot = py - STO.y;
  if (F && f0 > 0 && f1 < 1) { F.mesh.visible = true; const y0 = top - (top - bot) * Math.pow(f1, 1.6), y1 = top - (top - bot) * f0 * f0;                // (it falls: its foot first, then its tail)
    for (let j = 0; j < F.nr; j++) { const v = j / (F.nr - 1), y = lerp(y0, y1, v), d = top - y, end = Math.min(1, 7 * v, 1) * (f0 < 1 ? Math.min(1, 6 * (1 - v)) : 1), r = Math.max(0.002, (0.15 - 0.03 * d + 0.03 * Math.sin(d * 5 - u * 9) + 0.02 * Math.sin(d * 11 - u * 13) + (f0 >= 1 ? 0.09 * Math.pow(v, 10) : 0)) * end * (1 - 0.5 * f1));
      evbPt(EVB_FX + 0.03 * Math.sin(d * 3 - u * 4), y, EVB_FZ + 0.02 * Math.sin(d * 4 - u * 5), _ecA);
      for (let k = 0; k < F.nc; k++) { const th = k / F.nc * Math.PI * 2, rr = r * (1 + 0.14 * Math.sin(3 * th + d * 2 - u * 2) + 0.07 * Math.sin(7 * th - d * 3)); F.set(j, k, _ecA.x + Math.cos(th) * rr, _ecA.y, _ecA.z + Math.sin(th) * rr, d - u * 2.5, th, 0, 0, 0, Math.max(r, 0.01)); } }
    F.finish(F.nr); }
  evbPt(EVB_FX, 0, EVB_FZ, _ecB); for (let q = 0; q < 6; q++) sprSplash(_ecB.x + 0.12 * Math.sin(q * 2.4), py, _ecB.z + 0.12 * Math.cos(q * 2.4), T_EVB0 + EVB.turn + 0.75 + q * 0.32, t, 2.4, 760 + q);
  // light: a key on it from the lens's side, a warm one behind it
  if (spwKeyL) { const w = evPinW(t); if (G.visible) { _ecA.copy(G.position).addScaledVector(EVF.z, -0.35).add(_ebU.set(0, 0.15, 0)); } else evbPt(EVB_FX, 0.2, EVB_FZ, _ecA);
    _ecB.copy(cam.position).sub(_ecA).normalize(); spwKeyL.position.copy(_ecA).addScaledVector(_ecB, 0.55).add(_ebU.set(0, 0.35, 0)); spwKeyL.intensity = lerp(spwKeyL.intensity, 3.0 * (0.25 + 0.75 * sm(0.4, 1.0, spwKeyL.position.distanceTo(headW()))), w);
    spwWallL.position.copy(_ecA).addScaledVector(_ecB, -0.6).add(_ebU.set(0, 0.3, 0)); spwWallL.intensity = lerp(spwWallL.intensity, 2.8, w); }
}
function evbInit() {
  if (!EVB_ON) return; evbBuild(); const _p = pose; pose = function (t) { return evbPose(_p(t), t); };
  const K = (u, n, d, z, o) => ({ t: T_EVB0 + u, d, z, e: fExpr(n, o) });
  F_MAIN.push(K(1.2, "dread", 0.4, 0.7), K(EVB.seen + 0.1, "alarm", 0.12, 0.5), K(EVB.seen + 0.4, "terror", 0.25, 0.6), K(EVB.pull - 0.1, "strain", 0.15, 0.5), K(EVB.pull + 0.6, "terror", 0.3, 0.6, { teeth: 0.3 }), K(EVB.wall, "gasp", 0.12, 0.5), K(EVB.lunge, "strain", 0.12, 0.5, { jaw: 0.4 }),
    K(EVB.cut + 0.5, "alarm", 0.25, 0.6), K(EVB.breath, "gasping", 0.35, 0.7), K(EVB.turn + 0.2, "dread", 0.2, 0.6), K(EVB.turn + 0.7, "terror", 0.2, 0.6), K(EVB.stab - 0.15, "strain", 0.12, 0.5), K(EVB.stab + 0.7, "gasping", 0.3, 0.7), K(EVB_X - 0.55, "breaking", 0.3, 0.7, { jaw: 0.3, eyeY: -0.3 }));
  F_MAIN.sort((a, b) => a.t - b.t); const Q = (u, ...c) => SPR_CUES.push([T_EVB0 + u, ...c]);
  Q(0.3, "gurgle"); Q(0.75, "splash"); Q(1.3, "groan", 0.6); Q(EVB.jaws + 0.2, "creak", 0.9); Q(EVB.jaws + 0.7, "hiss", 0.6); Q(EVB.seen + 0.25, "gasp", 1, "her"); Q(EVB.come + 0.2, "gurgle"); Q(EVB.pull + 0.2, "cut"); Q(EVB.wall, "creak", 0.5); Q(EVB.lunge, "splash"); Q(EVB.lunge + 0.05, "hiss", 1); Q(EVB.cut - 0.1, "cry", 1, "her");
  Q(EVB.cut, "cut"); Q(EVB.cut + 0.08, "roar"); Q(EVB.under + 0.45, "splash"); Q(EVB.breath + 0.3, "gasp", 0.8, "her"); Q(EVB.turn, "groan", 1); Q(EVB.turn + 0.3, "creak", 0.9); Q(EVB.turn + 0.7, "splash"); Q(EVB.turn + 1.3, "splash"); Q(EVB.slip + 0.05, "gasp", 1, "her"); Q(EVB.stab + 0.15, "cut");
}
/* ---- its shots ---- */
function evbShots(t, out) {
  const u = evbU(t), L = (x, y, z) => gutSafe(evbPt(x, y, z), t), dr = (a, b, u0, u1) => lerp(a, b, sm(u0, u1, u)), add = (n, u0, f) => out.push([n, T_EVB0 + u0, f, 0]);
  add("Something in the pool (close)", 0, () => [L(dr(0.98, 0.9, 0, 3.2), dr(-0.12, -0.06, 0, 3), dr(1.0, 1.12, 0, 3.2)), evbPt(0.15, dr(-0.42, -0.24, 0.3, 2.6), 1.8)]);
  add("Her face: it is in here with her", EVB.seen, () => sprFaceLens(t, pose(t), 24, 0.95, 0.04));
  add("It comes for her", EVB.come, () => [L(dr(1.1, 0.95, 4.4, 6.6), dr(0.3, 0.4, 4.4, 6.6), dr(2.65, 2.5, 4.4, 6.6)), evbPt(-0.02, dr(0.14, 0.18, 4.4, 6.6), 0.8)]);
  add("She cuts it", EVB.lunge - 0.15, () => [L(-1.4, 0.55, 1.35), evbPt(0.1, 0.36, dr(0.92, 1.02, 7.3, 7.9))]);
  add("A breath", EVB.breath - 0.1, () => sprFaceLens(t, pose(t), 28, 1.05, 0.06));
  add("The stomach turns on her", EVB.turn + 0.1, () => [L(dr(-0.7, -0.55, 10, 13.5), 0.5, 2.55), evbPt(0.42, 0.22, 0.6)]);
}
/* (tools) the beat's start; the machete's hilt and tip, her left hand, her face, the snout's tip, in the frame (m) */
if (EVB_ON) window.__evb = { t0: T_EVB0, t1: T_EVB1, K: EVB, probe: (t) => { const f = (p) => { const q = p.clone().sub(EVF.o); return [q.dot(EVF.x), q.y, q.dot(EVF.z)].map((v) => +v.toFixed(2)); }; machete.updateMatrixWorld(true);
  const m = machete.matrixWorld; let sd = 9; if (EVC.g.visible) { const v = new V(); for (const pr of [EVC.up, EVC.jaw]) for (const o of pr.children) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); sd = Math.min(sd, bodySD(v.x, v.y, v.z)); } } }
  return [f(new V().applyMatrix4(m)), f(new V(0, -0.5, 0).applyMatrix4(m)), f(wp(R.armL.hand)), f(headW()), f(EVC.up.localToWorld(new V(0, 0.05, 0.72))), +sd.toFixed(3), machete.visible]; } };
