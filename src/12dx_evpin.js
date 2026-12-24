/* ---------- round 19 (session "ev19"): the pin and the taunt ----------
   localStorage `snaptrap-evpin` = "on" (default) | "off" (01_core EVP_ON): EVP_X scene seconds inserted right before "The everter (close)".
   A fifth everter, its own (not one of 12dz's four, which draw back into their walls for it), rises out of the wall beside her; she lets go
   of the machete and backs up against the wall; it drives a loop of its body across her waist, lifts her off her knees and holds her there,
   its body braced on the wall to either side of her. Its head rears up in front of her face: it hovers, its lips rolling out and dripping;
   it feints and stops short; it draws off and watches her strain for the machete, a hand's width out of reach; it cinches and comes
   again down her other side; then it lets go, she drops and scrambles back to the machete's handle, and the film goes on as it was.
   Content: it holds her by the waist only; its mouth never touches her (EVK gap); fear and effort only; its drool falls past her.
   Everything is keyed in u, seconds from T_EVP0, through under-damped springs (10_pose spr), so moves have weight and never step; it is pure in t
   (and in this frame's walls and body proxy). The pin's frame (EVF): origin her hips against the wall, x the machete's side (the rig's +x), y up,
   z out from the wall. Hooks: 01 (the time), 12dz (evpClear, evpDraw, evpInit), 14 (evpShots); the chamber's sways run on evT. */
const EVP_DEG = Math.PI / 180, EVP_AZ = 218 * EVP_DEG, EVP_R = 1.62, EVP_HY = 0.1;   // where she is held: bearing (from away toward side), hips' radius from STO, height
const EVF = (() => { const z = new V().addScaledVector(away, -Math.cos(EVP_AZ)).addScaledVector(side, -Math.sin(EVP_AZ)).normalize(), yaw = Math.atan2(z.x, z.z);
  return { o: STO.clone().addScaledVector(z, -EVP_R).add(new V(0, EVP_HY, 0)), z, x: rightOf(yaw), yaw }; })();
const evpPt = (x, y, z, out = new V()) => out.copy(EVF.o).addScaledVector(EVF.x, x).addScaledVector(EVF.z, z).add(_evpU.set(0, y, 0)), _evpU = new V();
/* the beats, u */
const EVK = { notice: 0.25, back0: 0.45, back1: 1.55, hit: 1.95, rise: 2.35, hover: 3.2, feint: 4.75, off: 5.2, reach0: 5.75, cinch: 6.95, again: 7.15, close: 7.75, loose: 8.85, drop: 9.0, gone: 10.25 };
const evpOn = (t) => EVP_ON && escapeAt === null && t > T_EVP0 && t < T_EVP1;
const evU = (t) => t - T_EVP0;
/* springs from key to key: [u, seconds to get there, damping, { channel: value }] */
function evpTrack(keys, u, o) { for (const [u0, d, z, v] of keys) { if (u <= u0) break; const w = spr(u0, d, u, z); for (const k in v) o[k] += (v[k] - o[k]) * w; } return o; }
/* its head: where the stalk's end is (x, y, z), what it looks at (ax, ay, az: 0 0 0 her face), how far its lips roll out (e, in the head's own units),
   the head's cycle (c: 12dy), how close its mouth may come to her (gap, m), its roll of attention (weave); B: 0 reared in the open .. 1 round her waist; g: out of the wall */
const EVH0 = { x: -0.35, y: 0.1, z: 0.3, e: 0, c: 1, gap: 0.2, weave: 0, B: 0, g: 0 };
const EVH = [
  [0.0, 1.75, 0.9, { g: 1 }], [0.1, 1.25, 0.8, { x: 0.12, y: 0.62, z: 1.2, weave: 0.6 }],
  [1.45, 0.42, 0.75, { x: -0.02, y: 0.7, z: 1.42, weave: 0 }],                                     // it rears back
  [EVK.hit - 0.2, 0.24, 0.7, { B: 1 }], [EVK.hit - 0.2, 0.3, 0.7, { x: 0.62, y: 0.42, z: 0.55 }],  // and drives across her
  [EVK.rise, 0.85, 0.8, { x: 0.2, y: 0.8, z: 0.98, c: 2.6, weave: 0.5 }],                         // its head comes up round her, in front of her face
  [EVK.hover, 0.7, 0.8, { x: 0.12, y: 0.68, z: 0.74, c: 3.45, e: 0.1, weave: 1, gap: 0.08 }], [EVK.hover + 0.75, 0.6, 0.6, { e: 0.2, z: 0.7, y: 0.7 }],
  [EVK.feint - 0.45, 0.4, 0.8, { z: 0.86, y: 0.74, e: 0.05, weave: 0.1 }],                        // it gathers
  [EVK.feint - 0.04, 0.14, 0.62, { z: 0.58, y: 0.67, x: 0.07, e: 0.24, c: 3.68, gap: 0.05 }],     // the feint: it stops short
  [EVK.off, 1.0, 0.85, { x: 0.3, y: 0.86, z: 1.14, e: 0.03, c: 2.9, weave: 0.9, gap: 0.2 }],       // it draws off, and watches
  [EVK.again, 0.8, 0.85, { x: -0.3, y: 0.76, z: 0.8, e: 0.1, c: 3.4, weave: 0.4, gap: 0.12 }],     // it comes again, down her other side
  [EVK.close, 0.55, 0.8, { x: -0.27, y: 0.68, z: 0.62, e: 0.22, c: 3.66, gap: 0.05 }], [EVK.close + 0.55, 0.5, 0.7, { y: 0.73, z: 0.66, e: 0.14 }],
  [EVK.loose - 0.15, 0.6, 0.8, { x: 0.05, y: 0.8, z: 1.2, e: 0.02, c: 2.2, gap: 0.3, weave: 0 }], [EVK.loose, 0.8, 0.9, { B: 0 }], [EVK.loose + 0.35, 0.8, 0.9, { x: -0.5, y: 0.25, z: 0.55, c: 1 }],
  [EVK.loose + 0.35, 0.85, 1 - 1e-6, { g: 0 }],
];
/* her: how much of the pin's pose she is in, and what she does in it */
const EVR0 = { hx: 0.55, hy: -0.2, hz: 0.5, turn: 0, tilt: 0, chin: 0, away: 0, push: 0, reach: 0, sag: 0, up: 0, press: 0, brace: 0 };
const EVR = [
  [EVK.back0, 0.95, 0.85, { hx: 0.02, hy: -0.13, hz: 0.09, brace: 1 }],                            // back against the wall, still low
  [EVK.hit - 0.02, 0.16, 0.55, { hx: 0, hy: 0, hz: -0.05, press: 1, up: 1, brace: 0 }], [EVK.hit + 0.02, 0.12, 0.6, { chin: -0.35, sag: 0.35 }],   // driven into it, lifted, winded
  [EVK.hit + 0.35, 0.5, 0.8, { push: 1, sag: 0.1, hz: -0.02 }], [EVK.rise + 0.35, 0.45, 0.8, { turn: -0.55, chin: -0.05, away: 0.35 }],
  [EVK.hover + 0.1, 0.7, 0.8, { turn: -0.8, tilt: 0.16, chin: -0.18, away: 0.7 }],               // she turns her face from it, pressing back
  [EVK.feint - 0.02, 0.13, 0.6, { turn: -1.1, tilt: 0.26, chin: 0.05, away: 1.15, hz: -0.055 }],   // the feint: she wrenches aside
  [EVK.off + 0.35, 0.7, 0.85, { turn: 0.1, tilt: 0, chin: -0.05, away: 0.1, sag: 0.35, hz: -0.01 }],   // it has drawn off: a breath, she looks
  [EVK.reach0, 0.55, 0.8, { reach: 1, turn: 0.75, chin: 0.12, sag: 0.05, tilt: -0.08 }], [EVK.reach0 + 0.65, 0.35, 0.7, { reach: 1.12, tilt: -0.14 }],   // the machete
  [EVK.cinch, 0.15, 0.55, { reach: 0.25, hz: -0.06, hx: -0.03, chin: -0.32, turn: 0.35, sag: 0.3 }], [EVK.cinch + 0.25, 0.45, 0.85, { reach: 0, push: 1, hx: 0 }],   // it cinches: dragged back
  [EVK.again + 0.2, 0.6, 0.8, { turn: 0.7, tilt: -0.16, chin: -0.12, away: -0.7, sag: 0 }], [EVK.close + 0.15, 0.4, 0.75, { turn: 1.0, tilt: -0.24, chin: -0.2, away: -1.1, hz: -0.05 }],
  [EVK.loose, 0.4, 0.8, { press: 0, away: -0.2, turn: 0.4, tilt: 0, chin: 0.1, sag: 0.4 }], [EVK.drop, 0.35, 0.8, { up: 0, hy: -0.24, hz: 0.06, push: 0 }],
];
const _evo = {}, _evh = {};
const evpHer = (t) => evpTrack(EVR, evU(t), Object.assign(_evo, EVR0)), evpHead = (t) => evpTrack(EVH, evU(t), Object.assign(_evh, EVH0));
/* her in the beat (outermost on pose(t)): from the pose she had (kneeling at the machete) into the pin's and back to it */
const _evA = new V(), _evB = new V(), _evC = new V(), _evD = new V();
function evpPose(P, t) {
  if (!evpOn(t)) return P; const u = evU(t), H = evpHer(t);
  const wB = sst((u - EVK.back0) / 1.05) * (1 - sst((u - EVK.drop - 0.15) / 1.15)), wA = sst((u - EVK.back0 + 0.1) / 0.75) * (1 - sst((u - EVK.drop - 0.05) / 1.15));   // (her body; her arms: off the handle first)
  const look = sst((u - EVK.notice) / 0.35) * (1 - sst((u - EVK.back0 - 0.1) / 0.8));               // she hears it: her head comes round to it first
  const tq = evT(t), n1 = afbm(t * 1.1, 1901), n2 = afbm(t * 0.8, 1902), eff = Math.pow(0.5 + 0.5 * Math.sin(u * 3.1 + 1.2 * n2), 2) * H.push * H.press, br = Math.sin(u * 5.6);   // (effort in surges; breath)
  const L = (a, b, w = wB) => a + (b - a) * w;
  P.headY = L(P.headY, -0.95, look); P.headX = L(P.headX, -0.1, look); P.fear = Math.max(P.fear, look, wB);
  const yaw0 = P.yaw, dy = wrapA(EVF.yaw - yaw0);
  evpPt(H.hx + 0.012 * n1 * H.press - 0.02 * H.away, H.hy + 0.02 * eff - 0.012 * H.sag, H.hz + 0.012 * eff, _evA); P.hip.lerp(_evA, wB); P.hip.y += 0.09 * Math.sin(Math.PI * wB) * (1 - H.press);
  P.yaw = yaw0 + dy * wB + (0.05 * n2 - 0.1 * H.away) * wB * H.press; P.pitch = L(P.pitch, -0.05 + 0.1 * H.sag + 0.12 * H.brace); P.roll = L(P.roll, 0.05 * H.away + 0.02 * n1 - 0.1 * clamp(H.reach, 0, 1)); P.twist = L(P.twist, 0.12 * H.reach);
  P.spine = L(P.spine, 0.06 + 0.16 * H.sag - 0.08 * eff + 0.02 * br); P.spineY = L(P.spineY || 0, -0.16 * H.away + 0.3 * H.reach); P.spineZ = L(P.spineZ || 0, 0.07 * H.away - 0.16 * H.reach);
  P.headY = L(P.headY, H.turn + 0.05 * n1); P.headX = L(P.headX, H.chin + 0.025 * br - 0.08 * eff); P.headZ = L(P.headZ || 0, H.tilt);
  // her legs: off the ground, close together, her heels scrabbling at the wall for a purchase
  const kL = Math.sin(u * 4.3 + 0.8 * n1), kR = Math.sin(u * 4.3 + 2.6 + 0.8 * n2), k = H.up * H.press * (0.16 + 0.2 * eff), low = 1 - H.up;
  P.lHip = L(P.lHip, -0.55 - 0.95 * low + k * kL); P.rHip = L(P.rHip, -0.3 - 1.1 * low + k * kR); P.lKnee = L(P.lKnee, 1.0 + 0.95 * low - 1.6 * k * kL); P.rKnee = L(P.rKnee, 0.75 + 1.1 * low - 1.6 * k * kR);
  P.tailBase = L(P.tailBase, 0.5); P.flail = L(P.flail, 0.35 + 0.3 * eff); P.ikFootL = P.ikFootR = null;
  P.mouth = L(P.mouth, 0.35 + 0.15 * br + 0.2 * eff); P.squint = L(P.squint, 0.3 + 0.5 * Math.abs(H.away) * 0.6);
  // her arms: palms back on the wall as she backs up to it; both hands on the loop at her waist, shoving; the near one out for the machete
  const at = (x, y, z, out) => out.set(x, y, z).applyQuaternion(bodyQ(P)).add(P.hip);
  const side1 = (s, key) => {
    const T = at(s * 0.44, 0.24, 0.06, _evB); T.lerp(at(s * 0.15 + 0.02, 0.2 + 0.015 * eff, 0.4 + 0.03 * eff, _evC), clamp(H.push, 0, 1));
    if (u < EVK.hit + 0.9) T.lerp(at(s * 0.34, 0.5, 0.24, _evC), 0.7 * kick(EVK.hit, 0.2, u));   // (flung forward as she is driven back)
    const hint = new V(s * 0.8, -0.5, -0.15).applyQuaternion(bodyQ(P));
    if (s > 0 && H.reach > 0.01) { const sh = tnShoulder(P, 1, _evC), to = _evD.copy(TN_HANDLE).sub(sh), d = to.length(); to.multiplyScalar(1 / d);
      const q = clamp(H.reach, 0, 1), R1 = sh.addScaledVector(to, Math.min(d - 0.1, (ARM_UP + ARM_LO) * (0.9 + 0.07 * H.reach)));   // (short of it, always)
      R1.y += 0.012 * Math.sin(u * 7.3); T.lerp(R1, sst(q)); hint.lerp(new V(0.3, -0.9, 0.1).applyQuaternion(bodyQ(P)), q); }
    const cur = P[key] && P[key].w > 0 ? P[key] : null;
    P[key] = cur ? { p: cur.p.clone().lerp(T, wA), w: Math.max(cur.w, wA), hint: cur.hint.clone().lerp(hint, wA).normalize() } : { p: T.clone(), w: wA, hint: hint.normalize() }; };
  side1(-1, "ikL"); side1(1, "ikR");
  return P;
}
/* ---- its body ---- */
const EVP_N = LOOK.ps1 ? 26 : 60, EVP_R0 = LOOK.ps1 ? 0.098 : 0.096, EVP_RT = 0.058;
const EVPM = { sp: null, C: new Float32Array(EVP_N * 3), R: new Float32Array(EVP_N), B: new Float32Array(EVP_N), D: new Float32Array(EVP_N * 3), H: new V(), M: new V(), on: false, dir: null };
const EVP_AZR = 268 * EVP_DEG;
/* its two shapes, as control points in the pin's frame between the root and the neck: reared in the open; braced across her waist (out of the wall on
   her left, over her front at the waist, onto the wall on her right, up along it and out over into the chamber: a cobra's hood-high arch) */
const EVS_REAR = [[-0.62, 0.02, 0.5], [-0.52, 0.12, 0.68], [-0.42, 0.24, 0.84], [-0.32, 0.38, 0.98], [-0.22, 0.52, 1.1], [-0.14, 0.66, 1.22], [-0.08, 0.78, 1.36]];
const EVS_PIN = [[-0.46, 0.06, 0.3], [-0.21, 0.09, 0.31], [0.04, 0.1, 0.34], [0.26, 0.135, 0.22], [0.4, 0.29, 0.09], [0.5, 0.56, 0.16], [0.54, 0.84, 0.46]];
const _evQ = Array.from({ length: 12 }, () => new V()), _evR = new V(), _evN = new V(), _evF = new V(), _evH = new V(), _evT = new V(), _evP = new V();
function evpInit() {                                                      // (end of 12dz: its head and skin, shaders patched as the others')
  if (!EVP_ON || !SPHD) return;
  const sp = EVPM.sp = SPHD.mk("everter", 29, LOOK.ps1 ? 0.42 : 1, EVP_N); sprGroup.add(sp.g, sp.w); SPHD.hide(sp); if (typeof xrHook === "function") xrHook(sp.mat);
  EVPM.dir = new V().addScaledVector(away, Math.cos(EVP_AZR)).addScaledVector(side, Math.sin(EVP_AZR)).add(new V(0, -0.12, 0)).normalize();
  const _pose2 = pose; pose = function (t) { return evpPose(_pose2(t), t); };
  const K = (u, n, d, z, o) => ({ t: T_EVP0 + u, d, z, e: fExpr(n, o) });
  F_MAIN.push(K(0.2, "alarm", 0.12, 0.5), K(0.7, "terror", 0.25, 0.6, { eyeX: -0.3 }), K(EVK.hit, "wince", 0.06, 0.45, { jaw: 0.35 }), K(EVK.hit + 0.35, "strain", 0.18, 0.55, { eyeY: -0.4 }),
    K(EVK.rise + 0.4, "dread", 0.25, 0.6, { eyeY: 0.1, eyeX: 0.6 }), K(EVK.hover + 0.2, "darkFear", 0.35, 0.7, { eyeX: 0.75, teeth: 0.35, squint: 0.3 }), K(EVK.feint - 0.03, "wince", 0.06, 0.5, { teeth: 0.8 }),
    K(EVK.off + 0.1, "crushed", 0.3, 0.7), K(EVK.off + 0.42, "gasping", 0.2, 0.6, { tear: 0.8 }), K(EVK.reach0 + 0.1, "reaching", 0.2, 0.6, { eyeY: -0.35, eyeX: 0.4 }), K(EVK.cinch, "pain", 0.07, 0.45),
    K(EVK.again + 0.3, "darkFear", 0.25, 0.65, { eyeX: -0.75, teeth: 0.3, squint: 0.3 }), K(EVK.close + 0.2, "strain", 0.2, 0.6, { eyeX: -0.5, eyeY: 0.2 }), K(EVK.loose + 0.1, "gasp", 0.12, 0.5), K(EVK.drop + 0.35, "panic", 0.15, 0.55), K(EVP_X - 0.55, "breaking", 0.3, 0.7, { jaw: 0.3, eyeY: -0.3 }));
  F_MAIN.sort((a, b) => a.t - b.t);
  const Q = (u, ...c) => SPR_CUES.push([T_EVP0 + u, ...c]);
  Q(0.05, "slither", 1); Q(0.5, "squelch", 0.6); Q(EVK.hit - 0.12, "lash"); Q(EVK.hit, "clamp", 0.9); Q(EVK.hit + 0.05, "creak", 0.8); Q(EVK.hit + 0.12, "gasp", 1, "her"); Q(EVK.rise, "slither", 0.9); Q(EVK.hover + 0.2, "gurgle"); Q(EVK.hover + 0.75, "squelch", 0.8);
  Q(EVK.feint - 0.03, "squelch", 1); Q(EVK.feint, "hiss", 0.9); Q(EVK.feint + 0.06, "cry", 3, "her"); Q(EVK.off + 0.1, "slither", 0.6); Q(EVK.off + 0.5, "gasp", 0.8, "her"); Q(EVK.cinch, "clamp", 0.7); Q(EVK.cinch + 0.03, "creak", 0.7); Q(EVK.cinch + 0.1, "cry", 1, "her");
  Q(EVK.again, "slither", 0.8); Q(EVK.close, "gurgle"); Q(EVK.close + 0.3, "squelch", 0.9); Q(EVK.close + 0.5, "hiss", 0.6); Q(EVK.loose, "slither", 1); Q(EVK.drop + 0.2, "splash"); Q(EVK.drop + 0.35, "gasp", 1, "her");
}
/* (12dz spwFrame) how far 12dz's own spewers are drawn back into their walls for the beat (1: all the way) */
const evpClear = (t) => !evpOn(t) ? 0 : sst(evU(t) / 1.1) * (1 - sst((t - T_EVP1 + 1.3) / 1.25));
function evpFace(out) { R.head.getWorldPosition(out); return out.addScaledVector(_evT.set(0, 0.05, 0.1).applyQuaternion(R.head.getWorldQuaternion(_evq)), 1); }
const _evq = new THREE.Quaternion();
function evpPath(t, K, g) {                                               // the path (EVPM.C) from the control points: a uniform Catmull-Rom, resampled evenly, out to g of its length
  const S = _evS, M = 12, nq = evpPath.n; let m = 0, len = 0;
  for (let s = 0; s < nq - 1; s++) for (let i = 0; i < M; i++) { const f = i / M, a = _evQ[Math.max(0, s - 1)], b = _evQ[s], c = _evQ[s + 1], d = _evQ[Math.min(nq - 1, s + 2)];
    for (const ax of ["x", "y", "z"]) { const j = ax === "x" ? 0 : ax === "y" ? 1 : 2; S[m * 4 + j] = 0.5 * (2 * b[ax] + (c[ax] - a[ax]) * f + (2 * a[ax] - 5 * b[ax] + 4 * c[ax] - d[ax]) * f * f + (3 * b[ax] - a[ax] - 3 * c[ax] + d[ax]) * f * f * f); }
    m++; }
  const e = _evQ[nq - 1]; S[m * 4] = e.x; S[m * 4 + 1] = e.y; S[m * 4 + 2] = e.z; m++;
  S[3] = 0; for (let i = 1; i < m; i++) { const o = i * 4; len += Math.hypot(S[o] - S[o - 4], S[o + 1] - S[o - 3], S[o + 2] - S[o - 2]); S[o + 3] = len; }
  for (let j = 0, q = 0; j < EVP_N; j++) { const l = len * g * j / (EVP_N - 1); while (q < m - 2 && S[(q + 1) * 4 + 3] < l) q++; const o = q * 4, f = clamp((l - S[o + 3]) / Math.max(1e-6, S[o + 7] - S[o + 3]), 0, 1);
    for (let c = 0; c < 3; c++) EVPM.C[j * 3 + c] = S[o + c] + (S[o + 4 + c] - S[o + c]) * f; }
  return len * g;
}
const _evS = new Float32Array(16 * 12 * 4);
/* her trunk, head and legs alone (11b's capsules without arms, hands, hair, ears and tail): the loop yields to these; her hands ride on it, they do not shove it about */
let _evCap = null;
function evpSD(x, y, z) {
  if (!_evCap) { _evCap = []; BP.part.forEach((nm, i) => { if (!/arm|hand|palm|finger|thumb|hair|ear|tail/i.test(nm)) _evCap.push(i); }); }
  let m = 1e9; for (const i of _evCap) { const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], bx = BP.b[o] - ax, by = BP.b[o + 1] - ay, bz = BP.b[o + 2] - az, px = x - ax, py = y - ay, pz = z - az;
    const bb = bx * bx + by * by + bz * bz, h = bb > 1e-12 ? clamp((px * bx + py * by + pz * bz) / bb, 0, 1) : 0; m = Math.min(m, Math.hypot(px - bx * h, py - by * h, pz - bz * h) - BP.r[i]); }
  return m;
}
function evpDraw(t, py) {
  const E = EVPM, sp = E.sp; if (!sp) return; E.on = false;
  if (!evpOn(t)) { SPHD.hide(sp); return; }
  const u = evU(t), h = evpHead(t), H = evpHer(t); if (h.g < 0.02) { SPHD.hide(sp); return; }
  const B = h.B, C = E.C, RR = E.R, n = EVP_N, tr = u * 1.9;
  sprWall(E.dir, t, _evR, _evN); evpFace(_evF);
  // the head: where it hangs (never at a hand's touch: its mouth is kept `gap` off her by how far its lips may roll), weaving a little, slow
  evpPt(h.x + h.weave * (0.05 * Math.sin(u * 1.35) + 0.02 * afbm(u * 0.9, 1911)), h.y + h.weave * (0.028 * Math.sin(u * 2.1 + 0.8) + 0.012 * afbm(u * 0.8, 1912)), h.z + 0.03 * h.weave * Math.sin(u * 1.7 + 2), _evH);
  const seen = evpPt(0, 0.62, 0.12, _evP); seen.lerp(_evF, 0.6); if (u < EVK.back1) seen.lerp(_evF, 1);
  _evT.copy(seen).sub(_evH).normalize(); const dir = _evB.copy(_evT);
  const q = _evQ; let m = 0; q[m++].copy(_evR).addScaledVector(_evN, -0.05); q[m++].copy(_evR).addScaledVector(_evN, 0.17);
  for (let i = 0; i < EVS_PIN.length; i++) { const a = EVS_REAR[i], b = EVS_PIN[i], w = B; const x = lerp(a[0], b[0], w), y = lerp(a[1], b[1], w), z = lerp(a[2], b[2], w);
    const on = i < 5 ? B : B * (7 - i) / 3;                                 // (the loop rides her: her hips' give and shoves; its free end does not)
    evpPt(x + 0.8 * H.hx * on * H.press, y + H.hy * on * H.press, z + (H.hz * H.press + 0.012 * Math.sin(tr - i * 0.9) * (1 - on)) , q[m++]); }
  q[m++].copy(_evH).addScaledVector(dir, -0.22); q[m++].copy(_evH); evpPath.n = m;
  const len = evpPath(t, B, clamp(h.g, 0, 1));
  for (let j = 0; j < n; j++) { const s = j / (n - 1), a = sst((s - 0.0) / 1);
    const grip = Math.exp(-Math.pow((s - 0.42) / 0.16, 2)) * B, pul = 0.5 + 0.5 * Math.sin(s * 15 - u * 2.6);
    RR[j] = lerp(EVP_R0, EVP_RT, a) * (0.35 + 0.65 * sst(h.g * 1.6)) * (1 + 0.05 * pul + 0.04 * grip * (H.press + 0.5 * kick(EVK.hit, 0.2, u) + 0.6 * kick(EVK.cinch, 0.2, u))); E.B[j] = 0.35 * Math.exp(-Math.pow((s - 0.5 - 0.55 * sst((u - EVK.hover) / 1.4)) / 0.06, 2)) * sst((u - EVK.hover + 0.4) / 0.4) * (1 - sst((u - EVK.hover - 1.3) / 0.3)); }
  // off her body (it presses her at the waist: 8 mm into the proxy there), inside the walls; smoothed along it
  const D = E.D, e = 0.008;
  for (let it = 0; it < 10; it++) { D.fill(0);
    for (let j = 3; j < n; j++) { const o = j * 3, x = C[o], y = C[o + 1], z = C[o + 2], s = j / (n - 1), r = RR[j] - 0.008 + 0.02 * sst((s - 0.6) / 0.15), d = evpSD(x, y, z);
      if (d < r) { const gx = evpSD(x + e, y, z) - evpSD(x - e, y, z), gy = evpSD(x, y + e, z) - evpSD(x, y - e, z), gz = evpSD(x, y, z + e) - evpSD(x, y, z - e), gl = Math.hypot(gx, gy, gz); if (gl > 1e-6) { const f = Math.min(0.04, r - d) / gl; D[o] += gx * f; D[o + 1] += gy * f; D[o + 2] += gz * f; } }
      _evP.set(x, y, z).sub(STO); const l = _evP.length() || 1; _evP.multiplyScalar(1 / l); sprWall(_evP, t, _evC); const w = _evC.distanceTo(STO) - 0.7 * RR[j] * sst((j - 2) / 6); if (l > w) { const f = Math.min(0.05, l - w); D[o] -= _evP.x * f; D[o + 1] -= _evP.y * f; D[o + 2] -= _evP.z * f; } }
    for (let j = 3; j < n; j++) { const o = j * 3, a = j > 3 ? 0.18 : 0, b = j < n - 1 ? 0.18 : 0; for (let c = 0; c < 3; c++) C[o + c] += (1 - a - b) * D[o + c] + a * D[o - 3 + c] + b * (j < n - 1 ? D[o + 3 + c] : 0); } }
  const o = (n - 1) * 3, k = EVP_RT * 0.98 / 0.043 * (0.3 + 0.7 * sst(h.g * 1.4)); E.H.set(C[o], C[o + 1], C[o + 2]);
  const face = Math.max(0.02, Math.min(E.H.distanceTo(_evF), bodySD(E.H.x, E.H.y, E.H.z)));                   // (its reach: to the nearest of her, less the gap)
  sp.maxExt = clamp(Math.min(h.e * (1 + 0.1 * Math.sin(u * 5.2) * h.weave), (face - h.gap) / k - 0.19), 0.006, 0.3);
  const c = h.c + 0.1 * Math.sin(u * 3.3) * h.weave * (h.c > 3 ? 1 : 0);      // (its lips work: the frill flares and closes)
  SPHD.frame(sp, c, t, C, RR, n, E.B, k); E.M.copy(sp.Mw); E.on = true; E.len = len; E.k = k;
  // its drool: off the lip, straight down past her into the pool
  if (h.g > 0.9 && B > 0.8) { _evP.copy(sp.Mw).y -= 0.03 * k; sprDrool(_evP, u, 1.7, 1931, 0.007, py, 0.42); _evP.addScaledVector(EVF.x, 0.022).y += 0.008; sprDrool(_evP, u, 2.6, 1937, 0.005, py, 0.3); }
  if (spwKeyL) { const g = sst((u - 0.4) / 0.6) * (1 - sst((u - EVP_X + 0.8) / 0.6));
    spwWallL.position.lerp(evpPt(-0.35, 0.3, 0.62, _evP), g); spwWallL.intensity = lerp(spwWallL.intensity, 1.8, g);   // (a warm light low on its braced body and the wall round her)
    _evT.copy(cam.position).sub(E.H).normalize(); spwKeyL.position.copy(E.H).addScaledVector(_evT, 0.42).add(_evP.set(0, 0.32, 0)); spwKeyL.intensity = lerp(spwKeyL.intensity, 3.0 * (0.5 + 0.5 * sm(0.3, 0.8, spwKeyL.position.distanceTo(_evF))), g); }
}
try { window.__evp = { M: EVPM, evU, sd: evpSD, evpHer, evpHead, face: evpFace, F: EVF, wall: sprWall, T: [T_EVP0, T_EVP1] }; } catch (e) {}
/* ---- its shots (14_camera sprShots) ---- */
function evpShots(t, out) {
  const L = (x, y, z) => gutSafe(evpPt(x, y, z), t), u = evU(t), dr = (a, b, u0, u1) => lerp(a, b, sm(u0, u1, u));
  const add = (n, u0, f) => out.push([n, T_EVP0 + u0, f, 0]);
  add("It comes for her", 0, () => [L(dr(0.3, 0.75, 0, 1.6), 0.5, 2.2), evpPt(0.02, 0.32, 0.45)]);
  add("Pinned", 1.7, () => [L(-1.05, dr(0.5, 0.6, 1.7, 3.2), 1.25), evpPt(0.06, 0.38, 0.3)]);
  add("The taunt", EVK.hover, () => [L(-0.92, 0.74, dr(0.72, 0.62, EVK.hover, 5.2)), evpPt(0.06, 0.62, 0.36)]);
  add("Out of reach", EVK.off + 0.25, () => [L(dr(-0.25, -0.12, 5.4, 7), 0.66, 1.95), evpPt(0.22, 0.52, 0.3)]);
  add("It comes again", EVK.again + 0.1, () => [L(dr(0.82, 0.74, 7.2, 8.8), 0.76, 0.86), evpPt(-0.08, 0.6, 0.3)]);
  add("It lets her go", EVK.loose + 0.05, () => [L(-0.2, 0.6, 2.4), evpPt(0.3, 0.12, 0.45)]);
}
