/* ---------- round 19 (session "ev19"): the thing in the pool ----------
   localStorage `snaptrap-evbeat` = "on" | "off" (default for now; 01_core EVB_ON): EVB_X = 16.5 scene seconds right before "The everter (close)".
   Something that lives in the acid surfaces behind her: a broad blind-eyed head, and its jaws come apart, all teeth. She sees it. It comes for her;
   she wrenches the machete out of the wall and backs off until the wall stops her. It lunges and she cuts it across the snout: it recoils, shrieks,
   and goes under. She gets a breath. Then the stomach turns on her: the walls close in, the acid swells up round her legs and the roof lets go a
   column of it into the pool, out in front of her (never on her); her footing goes, and she drives the machete back into the wall to hold on.
   Nothing touches her. Its jaws stay >= 0.4 m off her. 12dz's spewers are drawn back into their walls for the whole beat.
   Keyed in u, seconds from T_EVB0, through springs; pure in t. Frame EVF: origin on the wall behind her, x her right, y up, z out into the chamber. */
const EVB = { rise: 0.35, jaws: 3.0, seen: 4.7, come: 5.9, pull: 6.2, wall: 7.9, lunge: 8.45, cut: 8.92, under: 10.2, breath: 11.6, turn: 12.5, slip: 13.2, stab: 14.05, hit: 13.86, land: 14.36, look: 14.72, haul: 15.62 };
if (EVB_LONG) Object.assign(EVB, { land: 14.56, look: 15.1, haul: 16.1 });
const EVF = (() => { const a = 197 * Math.PI / 180, z = new V().addScaledVector(away, -Math.cos(a)).addScaledVector(side, -Math.sin(a)).normalize(), yaw = Math.atan2(z.x, z.z);
  return { o: STO.clone().addScaledVector(z, -1.85), z, x: rightOf(yaw), yaw }; })();
const evbPt = (x, y, z, out) => (out || new V()).copy(EVF.o).addScaledVector(EVF.x, x).addScaledVector(EVF.z, z).add(_ebU.set(0, y, 0)), _ebU = new V();
const evbOn = (t) => EVB_ON && escapeAt === null && t > T_EVB0 && t < T_EVB1, evbU = (t) => t - T_EVB0;
/* (12c, sph18) 0..1 while the beat runs: keep the tentacles clear of her front and the pool before her */
function evPinW(t) { if (!evbOn(t)) return 0; const u = evbU(t); return sst(u / 0.8) * (1 - sst((u - EVB_X + 0.9) / 0.9)); }
const evbClear = (t) => !evbOn(t) ? 0 : sst(evbU(t) / 1.1) * (1 - sst((t - T_EVB1 + 1.3) / 1.25));
function evbTrack(keys, u, o) { for (const [u0, d, z, v] of keys) { if (u <= u0) break; const w = spr(u0, d, u, z); for (const k in v) o[k] += (v[k] - o[k]) * w; } return o; }
/* the head: its hinge (x, z in the frame, y over the acid), nose up (p), swung (yw), rolled (r), jaws (j, radians) */
const EVH0 = { x: 0.15, y: -0.75, z: 2.32, p: 0.1, yw: 0, r: 0, j: 0.03 };
const EVH = [
  [EVB.rise, 2.0, 0.98, { y: -0.12, p: 0.02 }], [EVB.rise + 1.35, 2.1, 0.98, { y: 0.1, p: -0.1 }], [EVB.jaws, 1.6, 0.95, { j: 0.85, p: -0.3, y: 0.16 }],                                 // it surfaces, slow; its jaws come apart
  [EVB.come - 0.2, 0.9, 0.9, { j: 0.35, p: -0.04, y: 0.1 }], [EVB.come, 2.1, 0.95, { z: 1.8, x: 0.05 }], [EVB.come + 0.9, 1.0, 0.85, { y: 0.3, p: -0.16, j: 0.95 }], [EVB.come + 1.5, 0.7, 0.8, { yw: 0.14, r: -0.12 }],                          // low in the acid, toward her
  [EVB.lunge - 0.45, 0.45, 0.9, { z: 1.92, p: 0.12, j: 0.15 }], [EVB.lunge, 0.42, 0.75, { z: 1.4, y: 0.56, p: -0.06, j: 0.8 }],      // it gathers, and lunges
  [EVB.cut - 0.02, 0.17, 0.75, { y: 0.5, p: 0.34, yw: 0.12, r: -0.5, j: 0.25 }], [EVB.cut + 0.17, 0.4, 0.55, { z: 1.95, y: 0.56, p: -0.65, yw: -0.5, r: 0.35, j: 0.9 }], [EVB.cut + 0.55, 0.22, 0.8, { j: 0.15 }], [EVB.cut + 0.62, 0.6, 0.7, { yw: 0.5, r: -0.45, p: -0.25, j: 0.7 }],   // cut: flung back, thrashing
  [EVB.cut + 1.1, 0.5, 0.7, { yw: -0.35, r: 0.3, p: -0.45, j: 0.3 }], [EVB.under - 0.1, 0.8, 0.9, { y: 0.2, p: -0.55, j: 0.6 }], [EVB.under + 0.3, 2.3, 0.97, { y: -0.95, z: 2.1, p: -0.75 }], [EVB.under + 0.4, 0.7, 0.8, { yw: 0.25, r: -0.25 }],   // it goes down backwards, its jaws last
  [EVB.look - 0.32, 0.5, 0.95, { x: 0.0, y: 0.1, z: 1.75, p: -0.08, yw: -0.55, r: 0.12, j: 0.1 }], [EVB.look + 0.12, 0.6, 0.97, { yw: 0.42, r: -0.06, p: 0.02 }], [EVB.haul - 0.05, 1.0, 0.95, { y: -0.95, p: -0.2, j: 0.03 }],   // (r22) it has struck: it comes up, turns its head to her, slowly, and looks; and is gone
];
if (EVB_LONG) for (const k of EVH) if (Math.abs(k[0] - EVB.look + 0.32) < 1e-6) Object.assign(k[3], { y: 0.24, z: 2.0, x: 0.12, yw: 1.25, p: -0.2, j: 0.3 }); if (EVB_LONG) { EVH.splice(-1, 0, [EVB.look + 0.05, 1.0, 0.98, { y: 0.46 }], [EVB.look + 0.4, 0.8, 0.98, { z: 2.2, x: 0.1 }]); for (const k of EVH) if (Math.abs(k[0] - EVB.look - 0.12) < 1e-6) Object.assign(k[3], { yw: 0.75, r: 0.05, p: -0.24, j: 0.16 }); }   // (and it stays up as the pool drops away under it: it stands between the lens and her, and draws off as it sinks: 0.4 m from her legs, which it passed at 0.08)
const _ebh = {}, evbHead = (u) => evbTrack(EVH, u, Object.assign(_ebh, EVH0));
/* ---- the machete: 0 in the wall .. 1 in her left hand ---- */
const EVB_WR = 0.55;
const evbGrip = (u) => sst((u - EVB.pull - 0.2) / 0.22) * (u < EVB.land ? 1 : 0);
const _emA = new V(), _emB = new V(), _emQ = new THREE.Quaternion(), _emR = new THREE.Quaternion(), _emS = new V(), _emM = new THREE.Matrix4(), _emT = new THREE.Quaternion(), _emU = new THREE.Quaternion();
function evbMachete(t) {
  if (EVB_ON) { const f = evbOn(t) ? (evbU(t) - EVB.hit) / (EVB.land - EVB.hit) : 0; machete.children[0].material.emissive.setHex(0x222222).addScalar(f > 0 && f < 1 ? 0.3 * Math.exp(-Math.pow((f - 0.5) / 0.13, 2)) : 0); }   // (r24: the light runs along the blade at the top of its arc: a slow swell, not a flash)
  if (EVB_ON && STO22) { const M = machete.children[0].material, d = escapeAt === null && t >= T_EVB0 && inGut(t); M.color.setHex(0xd0d0d0); if (d) { M.color.multiplyScalar(0.36); M.emissive.multiplyScalar(0.45); } }   // (ev19: her key light an arm's length off burned the blade out to a flat white shape)
  if (!evbOn(t)) return; const g = evbGrip(evbU(t));
  { const a = evbU(t) - EVB.land; if (a >= 0 && a < 0.9 + 9) { const hv = evbHaul(evbU(t)); if (hv) machete.matrix.multiply(_emM.makeRotationAxis(_xA, 0.05 * hv)); if (a >= 0.9) return; machete.matrix.multiply(_emM.makeRotationAxis(_xA, 0.2 * Math.exp(-6 * a) * Math.sin(a * 58))); return; } }   // (it judders where it struck)
  if (g <= 0) return;
  _mClip.constant += 1e6 * g; _mPucker.visible = _mPucker.visible && g < 0.5; if (_mPucker.visible) _mPucker.matrix.scale(_ms.setScalar(1 - 2 * g));   // (out of the wall: the blade is whole again, and the wound closes after it)
  { const u = evbU(t), c = sst((u - EVB.lunge) / 0.3) * (1 - sst((u - EVB.cut - 0.15) / 0.6)); R.armL.hand.quaternion.setFromAxisAngle(_xA, EVB_WR * g * (1 - c) * (1 - sst((u - EVB.hit) / 0.26))); }   // (her wrist cocked on guard: the blade stands up off her forearm; it lines up into the cut)
  R.armL.hand.updateWorldMatrix(true, false); _emM.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); _emM.decompose(_emB, _emR, _emS); machete.matrix.decompose(_emA, _emQ, _emS);
  { const aim = sst((evbU(t) - EVB.slip + 0.05) / 0.75); if (aim > 0) { _emS.set(0, -1, 0).applyQuaternion(_emR); _epF.set(0, -1, 0).applyQuaternion(_emQ); _emR.premultiply(_emT.identity().slerp(_emU.setFromUnitVectors(_emS, _epF), aim)); } }   // (r21, qa19: she brings the point round to the wall as she winds up: it goes in the way it is already pointing, never flipped in her fist)
  /* (r21, qa20 #13: the lash strikes her wrist: the blade leaves her hand, turns once over on an arc, and goes into the wall) */
  { const f = clamp((evbU(t) - EVB.hit) / (EVB.land - EVB.hit), 0, 1); if (f > 0) { _emB.lerp(_emA, f).addScaledVector(EVF.x, -0.1 * Math.sin(Math.PI * f)).addScaledVector(EVF.z, 0.08 * Math.sin(Math.PI * f)).y += (EVB_LONG ? 0.36 : 0.38) * 4 * f * (1 - f); _emR.slerp(_emQ, sst(f)).multiply(_emT.setFromAxisAngle(_xA, -2 * Math.PI * f)); } }
  machete.matrix.compose(_emA.lerp(_emB, g), _emQ.slerp(_emR, g), _ms.set(1, 1, 1));
}
/* ---- her ---- */
const _egE = new THREE.Euler(), _egB = new V();
function evbGash(u, out) { const h = evbHead(u); out.set(-0.12, 0.09, 0.585).applyAxisAngle(_xA, -0.42 * h.j).applyEuler(_egE.set(h.p, EVF.yaw + Math.PI + h.yw, h.r, "YXZ")); return out.add(evbPt(h.x, h.y, h.z, _egB)); }   // where the cut is on its snout, in the world (over the acid)
const _epW = new V(), _epF = new V(), _epT = new V();
/* her left hand, in the frame: guard, the cut (up over her shoulder, across), guard again */
const EVL0 = { x: -0.42, y: 0.42, z: 0.62 };
const EVL = [[EVB.pull + 0.5, 0.7, 0.8, { x: -0.3, y: 0.5, z: 0.68 }], [EVB.lunge - 0.1, 0.4, 0.85, { x: -0.52, y: 0.92, z: 0.3 }], [EVB.cut - 0.13, 0.2, 0.7, { x: 0.02, y: 0.08, z: 0.95 }],
  [EVB.cut + 0.45, 0.55, 0.85, { x: -0.5, y: 0.02, z: 0.3 }], [EVB.breath + 0.2, 0.9, 0.9, { x: -0.3, y: 0.28, z: 0.56 }], [EVB.slip - 0.1, 0.5, 0.85, { x: 0.0, y: 0.74, z: 0.95 }], [EVB.hit - 0.13, 0.24, 0.8, { x: 0.16, z: 0.8, y: 0.6 }], [EVB.hit, 0.2, 0.55, { x: -0.3, y: 0.78, z: 0.85 }], [EVB.hit + 0.3, 0.5, 0.9, { x: -0.18, y: 0.42, z: 0.8 }]];
const _epl = {}, evbHaul = (u) => { const k = (a) => u < a ? 0 : sst((u - a) / 0.12) * (1 - sst((u - a - 0.16) / 0.16)); return k(EVB.haul + 0.12) + 0.8 * k(EVB.haul + 0.5); };
/* (r20) the grip where the machete really is: 13_vines keeps it buried in the moving wall, up to half a metre in from TN_HANDLE, so her hand held the air beside it.
   Its place in the frame: */
const EVG = typeof mLodge === "function" ? [0.385, 0.25, 0.262] : [0.355, 0.295, 0.262] /* (r24: with fix18's fixed seat, 13_vines mLodge, the blade sits a little lower and further over) */, evbHandle = (out) => evbPt(EVG[0], EVG[1], EVG[2], out);
function evbPose(P, t) {
  if (!evbOn(t)) return P; const u = evbU(t), w = sst((u - EVB.seen + 1.2) / 1.1), H0 = P.ikL ? P.ikL.p.clone() : null;
  const HL = P.ikL && P.ikL.hint ? P.ikL.hint.clone() : null, HR = P.ikR && P.ikR.hint ? P.ikR.hint.clone() : null;
  { const k = sst((u - 2.2) / 0.9) * (1 - sst((u - EVB.come) / 1.0)); P.headY = lerp(P.headY, -0.7, 0.6 * k); P.fear = Math.max(P.fear || 0, k); }   // (she hears it: her head comes round)
  const gq = sst((u - EVB.seen + 1.2) / 1.1), re = EVB_LONG ? sst((u - EVB.look - 0.55) / 0.5) : sst((u - EVB.look - 0.1) / 0.75), wb = sst((u - EVB.come - 0.1) / (EVB.wall - EVB.come)) * (1 - (EVB_LONG ? 0.55 : 0.9) * re);   // (gq: her hand on the grip itself, and she has stepped in to reach it; she holds on to the beat's last frame, a cut, where the film's own hold takes over)
  if (w <= 0 && gq <= 0) return P;
  P.hip = P.hip.clone().addScaledVector(EVF.z, -(u < EVB.slip - 0.3 ? 0.36 : 0.3 * re) * gq * (1 - w * wb));   // (after the stab she already hangs off it, close)
  const h = evbHead(u), py = poolYAt(t) - STO.y, k = (a) => kick(T_EVB0 + a, 0.14, t); evbPt(h.x, py + Math.max(h.y, -0.1) + 0.15, h.z - 0.5, _epF);
  if (u > EVB.breath) _epF.lerp(evbPt(0.5, 0.5, 1.5, _epT), sst((u - EVB.breath) / 0.8));                                              // (then the acid coming down)
  evbPt(0, 0.2, 0, _epW);
  const slip = sst((u - EVB.slip) / 0.45) * (1 - 0.7 * sst((u - EVB.stab) / 0.6));
  // (r20, qa20: she looks at it over her shoulder, her hand still on the machete, and comes round only as she wrenches it out; and turns back to the wall to drive it in)
  const turn = 0.3 + 0.7 * sst((u - EVB.pull - 0.25) / 0.95) - 0.38 * sst((u - EVB.slip + 0.1) / 0.6) - 0.3 * re, hv = evbHaul(u);   // (r22: only half round to drive it in, her face to the lens; further as she goes back for the grip)
  herPinned(P, t, { w, turn, cor: 0, aside: -1, wall: _epW, face: _epF, back: wb, slump: 0.42 * slip + 0.2 * k(EVB.wall), flinch: Math.min(1, 0.8 * k(EVB.wall) + 0.7 * k(EVB.lunge + 0.1) + k(EVB.turn + 0.45) + 0.8 * k(EVB.slip)), wr: 0, seed: 1961 });
  P.hip = P.hip.clone().addScaledVector(EVF.z, 0.045 * hv + 0.055 * sst((u - EVB.hit) / 0.35) * (1 - sst((u - EVB.look - 0.25) / 0.6))); P.spine -= 0.26 * hv; P.headX -= 0.18 * hv;   // (two wrenches at it; it does not come)
  for (const [k, h] of [["ikL", HL], ["ikR", HR]]) { const q = k === "ikL" ? w * sst((u - EVB.pull - 0.2) / 0.6) * (1 - re) : w;   // (her left elbow stays down under the handle while her hand is on it, not out sideways)
    if (P[k] && h && q < 1) { const a = h.normalize(), b = P[k].hint.normalize(); P[k].hint = slerpDir(a, b, q).clone(); } }   // (her elbows swing over to the new way with w, not in a frame)
  if (re > 0 && P.ikL && P.ikL.hint) P.ikL.hint = slerpDir(P.ikL.hint.clone().normalize(), (EVB_LONG ? new V().crossVectors(EVF.x, new V(0, -1, 0).addScaledVector(EVF.z, 0.5)) : new V(0, -1, 0).addScaledVector(EVF.x, 0.25).addScaledVector(EVF.z, 0.2)).normalize(), re).clone();   // (her elbow down under the grip to haul; r22: the hint is the hinge's AXIS, so "down" put the elbow straight out at the lens, a cone)
  for (const k of ["ikFootL", "ikFootR"]) if (P[k] && w > 0) P[k] = Object.assign({}, P[k], { flat: (P[k].flat ?? 1) * (1 - w) ** 3 });   // (her soles take their set last, once her legs are there: no foot turned the long way round in a frame)
  { const tk = w * sst((u - EVB.come - 0.3) / 0.7); P.tailBase = lerp(P.tailBase, 0.8, 0.85 * tk); P.tailSide = -1.3 * tk; }   // (her tail laid out sideways along the wall behind her: straight back, the wall pushed it through under her to the front)
  { const e = sst((u - EVB.hit - 0.06) / 0.2) * (1 - sst((u - EVB.haul) / 0.6)), a = sst((u - EVB.slip) / 0.4) * (1 - e); P.headY = lerp(P.headY, 0.3, 0.8 * a); P.headY = lerp(P.headY, 0.62, 0.85 * e); P.headX = lerp(P.headX, 0.1, 0.8 * e) - 0.3 * e * (1 - sst((u - EVB.hit - 0.26) / 0.24)); }   // (she looks where she means to put it; then her face goes up after the blade and down with it to the wall)
  if (EVB_LONG) { const lk = sst((u - EVB.look + 0.12) / 0.22) * (1 - sst((u - EVB.look - 0.7) / 0.35)); P.headY = lerp(P.headY, -0.95, lk); P.headX = lerp(P.headX, 0.3, lk);
    P.headY -= 0.55 * sst((u - EVB.haul + 0.34) / 0.34); }   // (and round to it, when it comes up; she does not move while it looks)
  // the cut goes through her whole body: wound up away from it, then round and through
  const wind = sst((u - EVB.lunge + 0.1) / 0.35) * (1 - sst((u - EVB.cut + 0.13) / 0.14)), thr = sst((u - EVB.cut + 0.13) / 0.18) * (1 - sst((u - EVB.cut - 0.45) / 0.7));
  P.twist = (P.twist || 0) + 0.45 * wind - 0.6 * thr; P.spine += 0.4 * thr - 0.12 * wind; P.roll += 0.1 * thr; P.headY -= 0.3 * wind - 0.4 * thr;
  if (thr > 0 || wind > 0) P.mouth = lerp(P.mouth, 0.75, Math.max(thr, 0.5 * wind));
  // her left arm: on the handle, wrenching; then the machete is hers until she drives it back in
  const L = evbTrack(EVL, u, Object.assign(_epl, EVL0)), on = sst((u - EVB.pull - 0.2) / 0.5) * (1 - sst((u - EVB.look - 0.16) / 0.7)), T = evbPt(L.x, L.y, L.z, new V()), hd = TN_HANDLE.clone().lerp(evbHandle(_epT), gq).addScaledVector(EVF.z, 0.05 * Math.sin(Math.PI * clamp((u - EVB.pull + 0.3) / 0.5, 0, 1)));
  if (EVB_LONG) { const c = sst((u - EVB.hit - 0.42) / 0.5); if (c > 0) T.lerp(tnShoulder(P, -1).addScaledVector(EVF.x, 0.06).addScaledVector(EVF.z, 0.24).add(_epT.set(0, -0.1, 0)), 0.9 * c); }   // (her hand is empty: it does not hang there, it comes in against her, a fist at her collarbone)
  T.y += 0.015 * Math.sin(u * 2.6);
  { const c0 = EVB.cut + 0.035, f = u > c0 ? 1 - sst((u - EVB.cut - 0.18) / 0.14) : 0; if (f > 0) T.addScaledVector(evbGash(u, _epT).sub(evbGash(c0, _epF)), 1.2 * f); }   // (r23, qa19 #34: the blade stays in the cut as the head goes down under it, then rips clear)
  { const sh = tnShoulder(P, -1), d = T.clone().sub(sh), l = d.length(), A = ARM_UP + ARM_LO, cutW = sst((u - EVB.lunge + 0.15) / 0.3) * (1 - sst((u - EVB.cut - 0.2) / 0.6)), mx = A * lerp(0.7, 0.985, cutW);   // (a bent elbow on guard; the arm straightens only into the cut)
    if (l > mx) T.copy(sh).addScaledVector(d, mx / l); T.addScaledVector(EVF.z, 0.03 * afbm(u * 1.3, 1977) * (1 - cutW)).y += 0.04 * afbm(u * 1.1, 1978) * (1 - cutW); }
  const tg = hd.lerp(T, on), back = u > EVB.stab ? 1 - gq : 0;
  const off = w; if (P.ikR && off > 0) { P.ikR.p.lerp(evbPt(0.55, 0.02, 0.25, _epT), off); if (u > EVB.slip) { const sh = tnShoulder(P, 1), d = P.ikR.p.clone().sub(sh), l = d.length(), b = Math.sin(Math.PI * off) * 0.48; if (l < b) { d.addScaledVector(EVF.x, 0.3 * sst(1 - l / b)).normalize(); P.ikR.p.copy(sh).addScaledVector(d, Math.sqrt((l * l + b * b) / 2)); } P.ikR.p.addScaledVector(EVF.z, 0.07 * Math.sin(Math.PI * off)); } }   // (on its way back to her it goes round her shoulder, not through it)
     // (her other hand braced on the wall beside her, from the moment she sees it until her footing goes: never out at the lens or across her)
  if (H0 && P.ikL) P.ikL = Object.assign({}, P.ikL, { p: tg.lerp(H0, back) }); return P;
}
/* ---- the creature: built once, moved rigidly but for its jaw ---- */
/* (parent, the user: "the jaw creature in the stomach should be creepier ... it should [have a throat], a weird, gross looking sphincter that opens
   up and thick slimy and misshapen tentacles slowly slide out. its teeth should be more jagged and its overall design scarier";
   localStorage snaptrap-jaw-throat = on (default) | off: off is the creature as it was) */
const JAW22 = (() => { try { return localStorage.getItem("snaptrap-jaw-throat") !== "off"; } catch (e) { return true; } })();
const EVC = { g: null };
function evbBuild() {
  const ps = LOOK.ps1, NS = ps ? 11 : 26, NC = ps ? 14 : 36, hs = SPHD ? SPHD.hash : hash, nz = (x, s) => afbm(x, s);
  // its hide: mottled, veined, wet like the walls; and the cut she gives it (uCut: how far open, uOoze: how far it has run)
  const U = EVC.U = { uCut: { value: 0 }, uOoze: { value: 0 }, uT: { value: 0 } };
  const HN = `
varying vec3 vOb; uniform float uCut, uOoze, uT;
float eh(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float en(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(eh(i), eh(i + vec3(1, 0, 0)), f.x), mix(eh(i + vec3(0, 1, 0)), eh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(eh(i + vec3(0, 0, 1)), eh(i + vec3(1, 0, 1)), f.x), mix(eh(i + vec3(0, 1, 1)), eh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
  const mk = (o, kind) => { const m = new THREE.MeshPhongMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, specular: 0xb09a86, shininess: 46 }, o));
    chainShader(m, "evb" + kind, (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = "varying vec3 vOb;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vOb = position;");
      sh.fragmentShader = HN + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
  float eWet = 1.0, ePore = 1.0; {
  vec3 q = vOb; float m1 = en(q * 9.0), m2 = en(q * 27.0 + 4.0), m3 = en(q * 70.0);
  ${kind === "skin" ? `diffuseColor.rgb *= 0.45 + 1.1 * m1 * m2 + 0.5 * m3;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.022, 0.02), 0.65 * smoothstep(0.52, 0.72, m1));                              // (livid patches)
  float vn1 = abs(en(q * vec3(13.0, 13.0, 8.0) + 1.7 * m1) - 0.5), vn2 = abs(en(q * 24.0 + 9.0 + 1.5 * m2) - 0.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.006, 0.016), 0.85 * (1.0 - smoothstep(0.012, 0.05, vn1)));                     // (veins, big and fine)
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.008, 0.014), 0.5 * (1.0 - smoothstep(0.01, 0.04, vn2)));
  eWet = 0.2 + 0.7 * smoothstep(0.35, 0.7, m2); ePore = 0.22 + 0.78 * smoothstep(0.38, 0.68, 0.5 * m3 + 0.5 * en(q * 150.0)); if (vColor.g < 0.0155) { diffuseColor.rgb = vec3(0.03, 0.006, 0.008) * (0.5 + m1); eWet = 0.22; }   // (inside its mouth: raw, dark)` : `diffuseColor.rgb *= 0.6 + 0.7 * m2;`}
  ${kind === "skin" ? `if (uCut > 0.0 /* where the blade meets it: measured from the machete against this skin, u 8.89-8.94 */ && q.y > 0.0 && q.z > 0.0) { vec2 gq = q.xz - vec2(-0.12, 0.585); float ax = dot(gq, vec2(-0.752, -0.658)), ln = dot(gq, vec2(-0.658, 0.752)) + 0.012 * (m2 - 0.5), e = smoothstep(0.19, 0.11, abs(ax)), w = 0.024 * uCut * e, d = abs(ln);
    float lip = (1.0 - smoothstep(w, w + 0.045, d)) * e * uCut; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.06, 0.045), 0.9 * lip);          // (its edges, swollen)
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.001, 0.002), (1.0 - smoothstep(w * 0.7, w, d)) * step(0.001, w));                            // (and the cut itself)
    float col = en(vec3(ax * 34.0, 3.0, 1.0)), run = ln * -1.0, len = (0.03 + 0.09 * col) * uOoze; float dr = smoothstep(0.6, 0.8, col) * step(0.0, -run + 0.0) * (1.0 - smoothstep(len * 0.8, len + 0.004, -run)) * e;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.004, 0.005), 0.6 * dr); eWet = mix(eWet, 0.4, max(dr, lip)); }` : ""}
  }`).replace("#include <aomap_fragment>", `float eSp = dot(reflectedLight.directSpecular, vec3(0.34)) * eWet * ${ps ? "1.0" : "0.5"}; ${kind === "skin" ? "eSp = 0.2 * (1.0 - exp(-eSp / 0.2)) * ePore;" : ""}   // (its shine is capped, and broken up by its pores: no pale sheets on it)
  reflectedLight.directSpecular = eSp * vec3(0.95, 0.76, 0.6);
  { float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); reflectedLight.indirectDiffuse += vec3(0.16, 0.035, 0.03) * fr * ${kind === "skin" ? "0.7" : "0.2"}; }
  #include <aomap_fragment>`); });
    return m; };
  const skin = mk({ emissive: 0x050203 }, "skin"), bone = mk({ emissive: 0x0a0703, shininess: 80 }, "bone"), gum = mk({ emissive: 0x070102, shininess: 90 }, "gum"), eyeM = new THREE.MeshPhongMaterial({ color: 0x050302, emissive: 0x020101, specular: 0xa08a70, shininess: 120 });
  const wid = (s) => 0.36 * Math.pow(Math.max(0, 1 - Math.pow(s, 3.2)), 0.5) * (0.82 + 0.18 * Math.sin(Math.PI * Math.min(1, s * 1.3)));   // (s: 0 the hinge .. 1 the snout)
  const LEN = 0.72, geo = (sg, hgt) => { const pos = [], col = [], idx = [], c = new THREE.Color(), _c2 = new THREE.Color(0.13, 0.1, 0.07);
    for (let i = 0; i < NS; i++) { const s = 1 - Math.pow(1 - i / (NS - 1), 1.4), w = Math.max(0.012, wid(s)), h = hgt * (1 - 0.62 * s * s) * (w / 0.36 * 0.45 + 0.55) * (s > 0.97 ? 0.5 : 1);
      for (let k = 0; k <= NC; k++) { const f = k / NC, out = f < 0.62, a = out ? f / 0.62 * Math.PI : (1 - (f - 0.62) / 0.38) * Math.PI;                  // (the hide over, then back across inside the mouth)
        const brow = 0.035 * Math.exp(-Math.pow((s - 0.5) / 0.13, 2) - Math.pow((Math.abs(Math.cos(a)) - 0.62) / 0.2, 2)) - 0.03 * Math.exp(-Math.pow((s - 0.62) / 0.07, 2) - Math.pow((Math.abs(Math.cos(a)) - 0.72) / 0.12, 2)), keel = 0.022 * Math.max(0, Math.sin(s * 34)) * Math.exp(-Math.pow(Math.cos(a) / 0.25, 2)) * (1 - s), lump = (sg > 0 ? brow + keel : 0) + 0.02 * nz(s * 7 + 3 * Math.cos(a), 1931 + sg) + 0.012 * nz(9 * a + s * 13, 1934), x = Math.cos(a) * w * (out ? 1 : 0.9), y = out ? Math.pow(Math.sin(a), 0.8) * h + lump : Math.sin(a) * h * 0.42;
        pos.push(x, sg * y, s * LEN); const m = 0.5 + 0.5 * nz(s * 11 + a * 3, 1937);
        if (out) c.setRGB(0.022 + 0.04 * m * m, 0.024 + 0.03 * m * m, 0.026 + 0.016 * m).lerp(_c2, 0.45 * Math.pow(1 - Math.sin(a), 2) + (sg < 0 ? 0.15 : 0)); else c.setRGB(0.012 + 0.07 * s * s, 0.006 + 0.008 * s, 0.008 + 0.008 * s);
        col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < NS - 1; i++) for (let k = 0; k < NC; k++) { const a = i * (NC + 1) + k, b = a + 1, d = a + NC + 1; idx.push(a, d, b, b, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const teeth = (sg, seed) => { const pos = [], col = [], idx = []; const n = ps ? 17 : 25;
    for (let r = 0; r < 3; r++) for (let q = 0; q < n; q++) { const f = (q + 0.5 + 0.4 * (hs(q, seed + r) - 0.5)) / n, a = f * Math.PI, s = 0.12 + 0.86 * Math.pow(Math.sin(a), 0.7), sx = f < 0.5 ? 1 : -1, w = wid(s) * [0.95, 0.76, 0.58][r], h = (0.05 + 0.085 * Math.pow(hs(q, seed + 5 + r), 1.3)) * [1, 0.72, 0.5][r], rd = 0.011 + 0.1 * h, b = pos.length / 3;
      const X = Math.max(0, wid(s)) > 0.1 ? sx * w : Math.cos(a) * w * 2, Z = s * LEN * [0.985, 0.92, 0.84][r];
      for (let k = 0; k < 5; k++) { const th = k / 5 * Math.PI * 2; pos.push(X + Math.cos(th) * rd, sg * 0.012, Z + Math.sin(th) * rd); col.push(0.09, 0.05, 0.02); }
      pos.push(X * 0.86, -sg * h, Z - 0.35 * h); col.push(0.42, 0.34, 0.2); for (let k = 0; k < 5; k++) idx.push(b + k, b + (k + 1) % 5, b + 5); }   // (each hooks back into the mouth)
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  // (JAW22) jagged: crooked, bladed, uneven, some of them fangs and some broken off
  const teethJ = (sg, seed) => { const pos = [], col = [], idx = [], n = ps ? 15 : 23;
    for (let r = 0; r < 3; r++) for (let q = 0; q < n; q++) { const f = (q + 0.5 + 0.75 * (hs(q, seed + r) - 0.5)) / n, a = f * Math.PI, s = 0.12 + 0.86 * Math.pow(Math.sin(a), 0.7), sx = f < 0.5 ? 1 : -1, w = wid(s) * [0.95, 0.76, 0.58][r];
      const fang = r === 0 && hs(q, seed + 9) > 0.7 ? 1.6 : 1, brk = hs(q, seed + 11) > 0.85 ? 0.45 : 1, h = Math.min((0.04 + 0.12 * Math.pow(hs(q, seed + 5 + r), 1.6)) * [1, 0.76, 0.52][r] * fang * brk, 0.15), rd = 0.012 + 0.085 * h, b = pos.length / 3;
      const X = Math.max(0, wid(s)) > 0.1 ? sx * w : Math.cos(a) * w * 2, Z = s * LEN * [0.985, 0.92, 0.84][r], yw = hs(q, seed + 13) * 6.283, cy = Math.cos(yw), sy = Math.sin(yw), kx = (hs(q, seed + 15) - 0.5) * 0.55 * h, kz = (hs(q, seed + 17) - 0.5) * 0.5 * h;
      for (let k = 0; k < 5; k++) { const th = k / 5 * Math.PI * 2, ex = Math.cos(th) * rd * 1.4, ez = Math.sin(th) * rd * 0.6; pos.push(X + ex * cy - ez * sy, sg * 0.012, Z + ex * sy + ez * cy); col.push(0.06, 0.03, 0.012); }
      for (let k = 0; k < 5; k++) { const th = k / 5 * Math.PI * 2, ex = Math.cos(th) * rd * 0.8, ez = Math.sin(th) * rd * 0.3; pos.push(X * 0.93 + kx + ex * cy - ez * sy, -sg * h * 0.55, Z - 0.16 * h + kz + ex * sy + ez * cy); col.push(0.27, 0.2, 0.1); }
      pos.push(X * 0.87 - kx * 0.7, -sg * h, Z - 0.36 * h - kz * 0.6); col.push(brk < 1 ? 0.2 : 0.44, brk < 1 ? 0.13 : 0.36, brk < 1 ? 0.07 : 0.2);
      for (let k = 0; k < 5; k++) { const k1 = (k + 1) % 5; idx.push(b + k, b + k1, b + 5 + k, b + k1, b + 5 + k1, b + 5 + k, b + 5 + k, b + 5 + k1, b + 10); } }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const gums = (sg) => { const n = ps ? 40 : 90, m = 6, pos = [], col = [], idx = [];                                                  // (a swollen, lumpy ridge the teeth stand in)
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, sx = a < Math.PI / 2 ? 1 : -1, s0 = 0.04 + 0.945 * Math.pow(Math.sin(a), 0.7), w = Math.max(0, wid(s0)), X = w > 0.1 ? sx * w * 0.93 : Math.cos(a) * w * 2, Z = s0 * LEN * 0.975, r = 0.021 + 0.009 * Math.sin(i * 2.1) * nz(i * 0.7, 1951) + 0.006 * nz(i * 1.9, 1952);
      for (let k = 0; k < m; k++) { const th = k / m * Math.PI * 2; pos.push(X + Math.cos(th) * r * (X >= 0 ? 1 : -1), -sg * (0.004 + Math.sin(th) * r), Z + Math.cos(th) * r * 0.5); const q = 0.6 + 0.4 * nz(i * 0.9 + k, 1953); col.push(0.12 * q, 0.02 * q, 0.022 * q); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const g = new THREE.Group(), up_ = new THREE.Group(), jaw = new THREE.Group(); g.add(up_, jaw);
  const add = (p, ge, m) => { const o = new THREE.Mesh(ge, m); o.frustumCulled = false; p.add(o); return o; };
  add(up_, geo(1, 0.24), skin); add(jaw, geo(-1, 0.15), skin); add(up_, (JAW22 ? teethJ : teeth)(1, 41), bone); add(jaw, (JAW22 ? teethJ : teeth)(-1, 47), bone); add(up_, gums(1), gum); add(jaw, gums(-1), gum);
  for (const s of [-1, 1]) { const e = add(up_, new THREE.SphereGeometry(0.017, ps ? 7 : 16, ps ? 5 : 12), eyeM); e.position.set(s * 0.215, 0.118, 0.45); const e2 = add(up_, new THREE.SphereGeometry(0.009, 6, 5), eyeM); e2.position.set(s * 0.262, 0.098, 0.35); }
  // its back, humped, going down into the acid behind the head
  const bg = new THREE.SphereGeometry(1, ps ? 12 : 30, ps ? 9 : 20), bp = bg.attributes.position, bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), l = 1 + 0.07 * nz(x * 5 + z * 7, 1941) + 0.1 * Math.pow(Math.max(0, y), 4) * Math.max(0, Math.sin(z * 16)), m = 0.5 + 0.5 * nz(z * 9 + x * 4, 1943); bp.setXYZ(i, x * 0.4 * l, y * 0.27 * l - 0.03, z * 0.55 * l - 0.6); bc.set([0.022 + 0.035 * m * m, 0.024 + 0.026 * m * m, 0.026 + 0.014 * m], i * 3); }
  bg.setAttribute("color", new THREE.BufferAttribute(bc, 3)); bg.computeVertexNormals(); EVC.hump = add(g, bg, skin);
  if (EVB_LONG) EVC.eyes = evbEyes(add, up_, eyeM, skin, ps);
  { const n = 20, m = ps ? 6 : 10, ge = new THREE.BufferGeometry(), idx = [], co = []; for (let i = 0; i < n; i++) for (let k = 0; k <= m; k++) { const q = 0.6 + 0.4 * nz(i * 0.8 + k, 1957); co.push(0.1 * q, 0.03 * q, 0.03 * q); if (i < n - 1 && k < m) { const a = i * (m + 1) + k, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    ge.setIndex(idx); ge.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * (m + 1) * 3), 3)); ge.setAttribute("color", new THREE.Float32BufferAttribute(co, 3)); const o = add(sprGroup, ge, gum); o.visible = false; EVC.lash = { o, n, m }; }   // (its tail)
  if (JAW22) { const dyn = (nv, idx, co) => { const ge = new THREE.BufferGeometry(); ge.setIndex(idx); ge.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); ge.setAttribute("color", new THREE.Float32BufferAttribute(co, 3)); return add(g, ge, gum); };
    const grid = (n, m, wrap, cf) => { const idx = [], co = []; for (let i = 0; i < n; i++) for (let k = 0; k <= m; k++) { co.push(...cf(i / (n - 1), k / m)); if (i < n - 1 && k < m) { const a = i * (m + 1) + k, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } } return dyn(n * (m + 1), idx, co); };
    // its throat: a puckered ring of muscle at the back of its mouth (rows: the mouth's wall .. the pucker's crest .. down its gullet)
    const TN = ps ? 9 : 13, TM = ps ? 16 : 40; EVC.thr = { n: TN, m: TM, o: grid(TN, TM, 1, (v, f) => { const q = 0.55 + 0.45 * nz(f * 23 + v * 5, 1961), cr = Math.exp(-Math.pow((v - 0.5) / 0.2, 2)), dk = 1 - sst((v - 0.62) / 0.2); return [(0.075 + 0.15 * cr * q) * dk + 0.006, (0.012 + 0.04 * cr * q * q) * dk + 0.001, (0.016 + 0.04 * cr * q) * dk + 0.002]; }) };
    // what lives down it: thick, slick, lumpen, no two alike
    EVC.tnt = [[0.56, 0.044, 0.3, -0.5], [0.44, 0.034, 2.2, 0.7], [0.62, 0.038, 4.1, 0.2], [0.36, 0.05, 5.3, -0.9], [0.5, 0.027, 1.2, 1.0]].map(([len, rad, ph, sp], i) => { const n = ps ? 12 : 30, m = ps ? 6 : 12;
      return { len, rad, ph, sp, i, n, m, o: grid(n, m, 1, (v, f) => { const q = 0.5 + 0.5 * nz(v * 9 + i * 5 + 3 * Math.sin(f * 6.283), 1967), bl = sst((nz(v * 4 + i * 3 + 2 * Math.cos(f * 6.283), 1969) - 0.1) / 0.5); return [0.1 + 0.12 * q * q - 0.05 * bl, 0.03 + 0.045 * q * q * (1 - bl), 0.045 + 0.05 * q * (1 - 0.5 * bl)]; }) }; });
    // and the sinew at the corners of its mouth, drawn out as its jaws part
    EVC.snw = []; for (const sx of [-1, 1]) for (let q = 0; q < 4; q++) EVC.snw.push({ sx, q, n: 7, m: 4, o: grid(7, 4, 1, (v) => { const c = 0.5 + 0.5 * Math.sin(v * Math.PI); return [0.16 - 0.07 * c, 0.035 - 0.015 * c, 0.035 - 0.012 * c]; }) }); }
  EVC.skinM = skin; EVC.g = g; EVC.up = up_; EVC.jaw = jaw; g.visible = false; sprGroup.add(g); if (typeof xrHook === "function") { xrHook(skin); xrHook(bone); xrHook(gum); }
  // the roof's column of acid (SPHD's own acid)
  if (SPHD) { EVC.fall = Array.from({ length: 13 }, (_, q) => { const f = new SPHD.Surf(q < 4 ? 40 : 34, q < 4 ? 12 : 7, q < 4 ? SPHD.acidFilm : SPHD.acidTube, sprGroup); f.mesh.visible = false; return f; });   // (four thin sheets, nine streaks)
    EVC.sheet = Array.from({ length: 11 }, () => { const f = new SPHD.Surf(9, 7, SPHD.acidTube, sprGroup); f.mesh.visible = false; return f; }); }
}
/* (r24, ev19) it reads as a head from behind and from the side: a heavy brow over each eye, running back as a low crest, a larger wet eye under it and a point of light in that */
function evbEyes(add, up_, eyeM, skin, ps) { const out = [];
  for (const s of [-1, 1]) { const e = add(up_, new THREE.SphereGeometry(0.03, ps ? 8 : 18, ps ? 6 : 14), eyeM); e.position.set(s * 0.222, 0.122, 0.43);
    const n = ps ? 9 : 22, m = ps ? 6 : 12, pos = [], col = [], idx = [];                                                          // (the brow: a swollen ridge from over the eye back to the hinge)
    for (let i = 0; i < n; i++) { const v = i / (n - 1), r = (0.044 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.88 * v)), 0.7)) * (1 + 0.18 * Math.sin(v * 17)), cx = s * (0.212 - 0.04 * v), cy = 0.148 + 0.045 * Math.sin(Math.PI * (0.1 + 0.7 * v)), cz = 0.52 - 0.42 * v;
      for (let k = 0; k <= m; k++) { const a = k / m * Math.PI * 2, q = 0.6 + 0.4 * Math.sin(i * 1.7 + k); pos.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, cz); col.push(0.05 * q, 0.034 * q, 0.034 * q); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) { const a = i * (m + 1) + k, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const ge = new THREE.BufferGeometry(); ge.setIndex(idx); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); ge.computeVertexNormals(); const b = add(up_, ge, skin);
    const gl = add(up_, new THREE.SphereGeometry(0.0062, 6, 5), new THREE.MeshBasicMaterial({ color: 0xe8c8a0 })); out.push({ e, b, gl }); }
  return out; }
/* (JAW22) its throat, the things in it, the sinew at the corners of its mouth: in the head's frame (z: its hinge .. its snout), by the beat's clock u
   and how far its jaws stand open j. Slow: nothing in it moves faster than its jaws. Nothing reaches past its snout */
const EVT_Z = 0.2;
const nzE = (x, sd) => afbm(x, sd);
function evbThroat(u, j) { const T = EVC.thr; if (!T) return; const su = Math.sin(0.42 * j), sd = Math.sin(0.58 * j), cy = 0.5 * EVT_Z * (su - sd), hy = Math.max(0.01, 0.5 * EVT_Z * (su + sd) * 1.12), hx = 0.215;
  const jf = sst((j - 0.14) / 0.34), cut = sst((u - EVB.cut) / 0.16), op = sst((u - 2.9) / 1.2) * jf * (0.72 + 0.28 * Math.sin(u * 1.15 + 0.6)) * (1 - 0.6 * cut * (1 - sst((u - EVB.look + 0.4) / 0.4))), ap = 0.1 + 0.46 * op, ax = 0.018, ay = -0.012;
  { const p = T.o.geometry.attributes.position; for (let i = 0; i < T.n; i++) { const v = i / (T.n - 1), w = Math.min(1, v / 0.62), back = Math.max(0, (v - 0.62) / 0.38);
      for (let k = 0; k <= T.m; k++) { const f = (k % T.m) / T.m, a = f * Math.PI * 2, mis = 1 + (0.2 * nzE(f * 5 + 0.3, 1971) + 0.09 * Math.sin(3 * a + 1.1)) * (0.3 + 0.7 * w), fold = Math.cos(a * 11 + 2.2 * nzE(f * 7, 1973)) * Math.sin(Math.PI * Math.pow(w, 0.8)) * (1 - 0.55 * op);
        const rho = (1.16 + (ap - 1.16) * Math.pow(w, 0.85)) * (1 - 0.28 * back) * mis + 0.05 * fold * (1 - back), z = EVT_Z + 0.062 * Math.pow(Math.sin(Math.PI * Math.min(1, w * 0.86)), 0.8) * (1.15 - 0.4 * op) * (1 + 0.3 * nzE(f * 9, 1975)) + 0.016 * fold - 0.2 * back;
        p.setXYZ(i * (T.m + 1) + k, ax * w + hx * rho * Math.cos(a), cy + ay * w + hy * rho * Math.sin(a), z); } }
    p.needsUpdate = true; T.o.geometry.computeVertexNormals(); }
  const lk = sst((u - EVB.look + 0.3) / 0.6);
  for (const Q of EVC.tnt) { const e = (sst((u - 3.25 - 0.3 * Q.i) / 1.9) * (1 - 0.8 * cut) + 0.55 * lk * cut) * jf, L = Q.len * e, p = Q.o.geometry.attributes.position; Q.o.visible = L > 0.012 && op > 0.05; if (!Q.o.visible) continue;
    const bx = ax + hx * ap * 0.42 * Math.cos(Q.ph), by = hy * ap * 0.42 * Math.sin(Q.ph), z0 = EVT_Z - 0.13;
    for (let i = 0; i < Q.n; i++) { const s = i / (Q.n - 1), z = z0 + s * (0.13 + L), out = Math.max(0, z - EVT_Z) / Math.max(1e-4, L), tau = 1 - (1 - s) * (0.13 + L) / (0.13 + Q.len), o2 = out * out;
      const x = bx + Q.sp * 0.2 * o2 * e + 0.04 * out * Math.sin(u * 0.8 + 3.0 * out + Q.ph), gd = z * sd, gu = z * su, y = cy * (1 - out) + by * (1 - out) + out * (-0.36 * gd + 0.16 * (gu + gd) * (0.5 + 0.5 * Math.sin(Q.ph * 1.7))) * Math.min(1, e * 1.6) + 0.035 * o2 * Math.sin(u * 0.62 + 2.2 * out + Q.ph * 2.1) + 0.05 * o2 * out * Math.sin(u * 0.7 + Q.i * 2.4);
      const r = i === Q.n - 1 ? 0.004 : Q.rad * (1 - 0.3 * tau) * (1 + 0.24 * nzE(tau * 7 + Q.i * 7, 1963) + 0.3 * Math.exp(-Math.pow((tau - 0.84) / 0.09, 2)) + 0.07 * Math.sin(u * 1.3 - tau * 9 + Q.ph)) * Math.min(1, 1.25 * Math.pow(Math.max(0, 1 - Math.pow(s, 9)), 0.5)) * (0.55 + 0.45 * sst((op - 0.05) / 0.3));
      for (let k = 0; k <= Q.m; k++) { const th = (k % Q.m) / Q.m * Math.PI * 2, rr = r * (1 + 0.2 * Math.cos(2 * th + Q.ph + tau * 3) + 0.13 * nzE(tau * 5 + 2 * Math.cos(th) + Q.i, 1965)); p.setXYZ(i * (Q.m + 1) + k, x + Math.cos(th) * rr, y + Math.sin(th) * rr * 0.86, z); } }
    p.needsUpdate = true; Q.o.geometry.computeVertexNormals(); }
  for (const Q of EVC.snw) { const p = Q.o.geometry.attributes.position, z = 0.07 + 0.055 * Q.q, wx = Q.sx * (0.3 - 0.012 * Q.q) * (0.62 + 0.9 * z), yu = z * su, yd = -z * sd, span = yu - yd; Q.o.visible = span > 0.012; if (!Q.o.visible) continue;
    for (let i = 0; i < Q.n; i++) { const v = i / (Q.n - 1), bow = Math.sin(Math.PI * v), r = (0.0035 + 0.007 * (1 - bow) * (1 - bow)) * (1 + 0.3 * Math.sin(Q.q * 2.3)), x = wx * (1 - 0.1 * bow * Math.min(1, span * 6)), y = yd + span * v, zz = z * Math.cos((v > 0.5 ? 0.42 : 0.58) * j) - 0.012 * bow;
      for (let k = 0; k <= Q.m; k++) { const th = (k % Q.m) / Q.m * Math.PI * 2; p.setXYZ(i * (Q.m + 1) + k, x + Math.cos(th) * r, y, zz + Math.sin(th) * r); } }
    p.needsUpdate = true; Q.o.geometry.computeVertexNormals(); } }
/* (r21) its tail, out of the pool: up, back, and across her wrist at EVB.hit, then on past and under again. Pure in t */
const _elA = new V(), _elB = new V(), _elC = new V(), _elP = new V(), _elT = new V(), _elN = new V(), _elM = new V();
function evbLash(t, py) { const L = EVC.lash; if (!L) return; L.o.visible = false; if (!evbOn(t)) return; const u = evbU(t), a = u - EVB.hit; if (a < -0.62 || a > 1.0) return;
  const y0 = py - STO.y, up = sst((a + 0.62) / 0.42), st = a < 0 ? Math.pow(clamp((a + 0.13) / 0.13, 0, 1), 1.6) : 1, on = sst(a / 0.22), dn = sst((a - 0.2) / 0.7);
  evbPt(0.72, y0 - 0.25, 0.95, _elA); evbPt(0.82, lerp(y0 - 0.3, 0.98, up), 1.05, _elC); R.armL.hand.getWorldPosition(_elB); _elC.lerp(_elB, st * (1 - on)); evbPt(0.55, 0.95, 1.05, _elB); _elC.lerp(_elB, on); evbPt(0.7, y0 - 0.4, 1.15, _elB); _elC.lerp(_elB, dn);
  evbPt(1.0 - 0.3 * st, lerp(y0, 0.7 + 0.3 * st, up * (1 - dn)), 1.0 + 0.05 * (1 - st), _elB);
  const p = L.o.geometry.attributes.position; for (let i = 0; i < L.n; i++) { const v = i / (L.n - 1), w = 1 - v; _elP.set(0, 0, 0).addScaledVector(_elA, w * w).addScaledVector(_elB, 2 * w * v).addScaledVector(_elC, v * v); _elT.set(0, 0, 0).addScaledVector(_elA, -2 * w).addScaledVector(_elB, 2 * (w - v)).addScaledVector(_elC, 2 * v).normalize();
    _elN.set(-_elT.z, 0, _elT.x).normalize(); _elM.crossVectors(_elT, _elN); const r = i === L.n - 1 ? 0.002 : (0.062 * Math.pow(w, 0.8) + 0.016) * (1 + 0.1 * Math.sin(v * 40));
    for (let k = 0; k <= L.m; k++) { const th = k / L.m * Math.PI * 2, c = Math.cos(th) * r, d = Math.sin(th) * r; p.setXYZ(i * (L.m + 1) + k, _elP.x + _elN.x * c + _elM.x * d, _elP.y + _elN.y * c + _elM.y * d, _elP.z + _elN.z * c + _elM.z * d); } }
  p.needsUpdate = true; L.o.geometry.computeVertexNormals(); L.o.visible = true;
  evbHandle(_elB); sprSplash(_elB.x, _elB.y, _elB.z, T_EVB0 + EVB.land, t, 1.4, 813); sprSplash(_elA.x, py, _elA.z, T_EVB0 + EVB.hit - 0.52, t, 2.0, 811); sprSplash(_elA.x, py, _elA.z, T_EVB0 + EVB.hit + 0.72, t, 1.8, 812); }
const _ecA = new V(), _ecB = new V(), EVB_FX = 0.75, EVB_FZ = 1.75;   // (where the column lands: out in front of her, to her right)
/* (r24, ev19) a fold of the wall under her hips, bare once the pool has dropped: she is down on something, not sitting on air */
function evbFold(t) {
  if (!EVB_LONG) return; const on = evbOn(t) && evbU(t) > EVB.look; if (!EVC.fold) { if (!on) return; const ps = LOOK.ps1, ge = new THREE.SphereGeometry(1, ps ? 12 : 32, ps ? 8 : 20), p = ge.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = 1 + 0.16 * Math.sin(x * 5 + 1) * Math.cos(z * 4) + 0.08 * Math.sin(x * 11 + z * 6), m = 0.55 + 0.45 * Math.sin(x * 9 + y * 5 + z * 7) * Math.sin(x * 4 - z * 6); p.setXYZ(i, x * l, y * l, z * l); c.set([0.05 + 0.07 * m * m, 0.007 + 0.009 * m, 0.013 + 0.012 * m], i * 3); }
    ge.setAttribute("color", new THREE.BufferAttribute(c, 3)); ge.computeVertexNormals(); EVC.fold = new THREE.Mesh(ge, new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x1c0e0c, shininess: 14, emissive: 0x050102 })); EVC.fold.frustumCulled = false; sprGroup.add(EVC.fold); if (typeof xrHook === "function") xrHook(EVC.fold.material); }
  EVC.fold.visible = on; if (on) { evbPt(0.14, -0.45, -0.04, EVC.fold.position); EVC.fold.rotation.y = EVF.yaw; EVC.fold.scale.set(0.85, 0.25, 0.42); } }
function evbDraw(t, py) {
  if (!EVC.g) return; evbLash(t, py); evbFold(t); const G = EVC.g, F = EVC.fall; G.visible = false; if (F) { for (const f of F) f.mesh.visible = false; for (const f of EVC.sheet) f.mesh.visible = false; } BSU.uBSwarm.value = evbOn(t) ? evPinW(t) : 0; if (!evbOn(t)) return;
  const u = evbU(t), h = evbHead(u), sway = sst((u - 1) / 2) * (1 - sst((u - EVB.under) / 1)) + 1.4 * sst((u - EVB.look + 0.3) / 0.3) * (1 - sst((u - EVB.haul) / 0.6));
  if ((u > EVB.rise - 0.1 && u < EVB.under + 1.9) || (u > EVB.look - 0.32 && u < EVB.haul + 0.85)) { G.visible = true;
    evbPt(h.x + 0.06 * sway * Math.sin(u * 1.3), py - STO.y + h.y + 0.025 * Math.sin(u * 1.9), h.z, G.position); G.rotation.set(h.p, EVF.yaw + Math.PI + h.yw + 0.09 * sway * Math.sin(u * 1.1 + 1), h.r, "YXZ");
    if (EVC.eyes) { const lk = u > EVB.look - 0.4; EVC.hump.position.y = lk ? -0.3 : 0; for (const q of EVC.eyes) { q.e.visible = q.b.visible = q.gl.visible = lk; if (lk) { EVC.up.updateWorldMatrix(true, false); evbPt(-0.42, 1.0, 2.58, _ecA); EVC.up.worldToLocal(_ecA).sub(q.e.position).normalize(); q.gl.position.copy(q.e.position).addScaledVector(_ecA, 0.0285); } } }   // (only in the look: nearer shots before it keep the head they were made for)
    EVC.up.rotation.x = -0.42 * h.j; EVC.jaw.rotation.x = 0.58 * h.j; evbThroat(u, h.j); EVC.U.uCut.value = sst((u - EVB.cut) / 0.1) * (0.7 + 0.3 * sst((u - EVB.cut - 0.3) / 0.8)) * (JAW_END ? 1 - 0.7 * sst((u - EVB.look + 0.35) / 1.1) : 1);   // (JAW_END: when it comes up to look at her the cut has all but closed) EVC.U.uOoze.value = sst((u - EVB.cut - 0.12) / 1.0); G.updateMatrixWorld(true);
    // the acid sheeting off it as it comes up: curtains from the edge of its upper jaw to the pool, thinning to strings, breaking
    if (F) EVC.sheet.forEach((f, q) => { const a = (q + 0.5) / 11 * Math.PI, s0 = 0.2 + 0.76 * Math.pow(Math.sin(a), 0.7), t0 = 0.95 + 0.9 * hash(q, 71), k = sst((u - t0) / 0.35) * (1 - sst((u - t0 - 1.5 - 1.6 * hash(q, 72)) / 0.9)), k2 = 0.5 * sst((u - EVB.lunge - 0.05) / 0.15) * (1 - sst((u - EVB.lunge - 0.5 - 0.4 * hash(q, 73)) / 0.4)), wd = Math.max(k, k2);
      if (wd < 0.02) return; const w0 = Math.max(0.02, 0.36 * Math.pow(Math.max(0, 1 - Math.pow(s0, 3.2)), 0.5)); EVC.up.localToWorld(_ecA.set(Math.cos(a) * w0 * 0.98 / Math.max(0.35, Math.abs(Math.cos(a)) > 0.35 ? Math.abs(Math.cos(a)) : 0.35), 0.0, s0 * 0.72));
      const y0 = _ecA.y, h0 = y0 - py; if (h0 < 0.015) return; f.mesh.visible = true; _ecB.copy(EVF.x);                                                                          // (flat: broad along the jaw, thin through)
      for (let j = 0; j < f.nr; j++) { const v = j / (f.nr - 1), neck = 1 - 0.75 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * (1 - 0.7 * k), r = (0.006 + 0.034 * wd * wd) * neck * (0.8 + 0.3 * Math.sin(v * 9 - u * 7 + q)), rz = Math.min(r, 0.004 + 0.008 * wd);
        for (let c = 0; c < f.nc; c++) { const th = c / f.nc * Math.PI * 2; f.set(j, c, _ecA.x + EVF.x.x * Math.cos(th) * r + EVF.z.x * Math.sin(th) * rz, y0 - h0 * v, _ecA.z + EVF.x.z * Math.cos(th) * r + EVF.z.z * Math.sin(th) * rz, v * h0 - u * 1.2, th, 0, 0, 0, Math.max(r, 0.006)); } }
      f.finish(f.nr); });
    if (u > EVB.cut && u < EVB.cut + 0.42) { const hc = evbHead(EVB.cut); evbPt(hc.x, py - STO.y + hc.y + 0.12, hc.z - 0.52, _ecA); for (let q = 0; q < 3; q++) sprSplash(_ecA.x + EVF.x.x * 0.09 * (q - 1), _ecA.y, _ecA.z + EVF.x.z * 0.09 * (q - 1), T_EVB0 + EVB.cut + 0.02 * q, t, 2.6, 790 + q); evbHead(u); }   // (the blow knocks the acid off its snout)
    // the acid breaking round it
    for (const [a, big] of [[1.0, 1.0], [1.7, 1.3], [2.5, 1.2], [3.3, 1.0], [EVB.lunge + 0.08, 1.8], [EVB.cut + 0.55, 1.6], [EVB.cut + 1.1, 1.8], [EVB.under + 0.45, 2.0], [EVB.under + 0.85, 2.4], [EVB.under + 1.15, 2.4], [EVB.look - 0.1, 1.3], [EVB.haul + 0.25, 1.4]]) for (const s of [-1, 1]) { evbPt(h.x + s * 0.34, 0, h.z - 0.25, _ecA); sprSplash(_ecA.x, py, _ecA.z, T_EVB0 + a + 0.05 * s, t, big, 700 + Math.round(a * 10) + s); } }
  // the roof lets go: thin sheets that tear open and run into strings as they fall, with streaks between; nothing solid
  const top = 1.5, H = top - (py - STO.y); if (F) F.forEach((f, q) => { const film = q < 4, t0 = EVB.turn + 0.2 + 0.5 * hash(q, 81), t1 = 14.5 + 0.7 * hash(q, 82), a = u - t0, b = u - t1; if (a <= 0 || b >= 0.75) return;
    const foot = Math.min(H, 3.2 * a * a + 0.4 * a), tail = b > 0 ? Math.min(H, 3.2 * b * b + 0.2 * b) : 0; if (foot - tail < 0.02) return; f.mesh.visible = true;
    const an = film ? (q - 1.5) * 0.5 : hash(q, 83) * 6.28, ox = film ? (q - 1.5) * 0.115 : 0.27 * (hash(q, 84) * 2 - 1), oz = 0.07 * (hash(q, 85) * 2 - 1), ca = Math.cos(an), sa = Math.sin(an);
    for (let j = 0; j < f.nr; j++) { const v = j / (f.nr - 1), d = lerp(tail, foot, v), run = d * (film ? 2.6 : 3.6) - u * (film ? 5.5 : 8), n = 0.5 + 0.5 * afbm(run + q * 7.3, 1961 + q), tear = sm(film ? 0.12 : 0.3, film ? 0.4 : 0.55, n), ends = Math.min(1, 9 * v, 9 * (1 - v)), thin = 1 - 0.35 * d / H;
      const rx = Math.max(0.0012, (film ? 0.17 : 0.03) * tear * ends * thin * (0.75 + 0.5 * hash(q, 86))), rz = film ? Math.min(rx, 0.0045) : rx, wob = 0.03 * Math.sin(d * 3.2 - u * 3 + q) * v;
      evbPt(EVB_FX + ox * (1 + 0.35 * v) + wob, top - d, EVB_FZ + oz, _ecA);
      for (let k = 0; k < f.nc; k++) { const th = k / f.nc * Math.PI * 2, lx = Math.cos(th) * rx * (1 + (film ? 0.25 * Math.sin(d * 17 - u * 21 + (k < f.nc / 2 ? 0 : 2)) : 0)), lz = Math.sin(th) * rz + (film ? 0.012 * Math.sin(Math.cos(th) * 5 + d * 6 - u * 9) : 0), X = lx * ca - lz * sa, Z = lx * sa + lz * ca;
        f.set(j, k, _ecA.x + EVF.x.x * X + EVF.z.x * Z, _ecA.y, _ecA.z + EVF.x.z * X + EVF.z.z * Z, d - u * 2.5, th, 0, film ? 0.8 : 0, 0, Math.max(rx, 0.006)); } }
    f.finish(f.nr); });
  evbPt(EVB_FX, 0, EVB_FZ, _ecB); for (let q = 0; q < 6; q++) sprSplash(_ecB.x + 0.24 * Math.sin(q * 2.4), py, _ecB.z + 0.12 * Math.cos(q * 2.4), T_EVB0 + EVB.turn + 0.75 + q * 0.32, t, 2.4, 760 + q);
  // light: a key on it from the lens's side, a warm one behind it
  if (spwKeyL) { const w = evPinW(t); if (G.visible) { _ecA.copy(G.position).addScaledVector(EVF.z, -0.35).add(_ebU.set(0, 0.15, 0)); } else evbPt(EVB_FX, 0.2, EVB_FZ, _ecA);
    _ecB.copy(cam.position).sub(_ecA).normalize(); spwKeyL.position.copy(_ecA).addScaledVector(_ecB, 0.55).add(_ebU.set(0, 0.35, 0)); spwKeyL.intensity = lerp(spwKeyL.intensity, (G.visible ? (LOOK.ps1 ? 1.5 : 0.9) : 3.0) * (0.25 + 0.75 * sm(0.4, 1.0, spwKeyL.position.distanceTo(headW()))), w);
    spwWallL.position.copy(_ecA).addScaledVector(_ecB, -0.6).add(_ebU.set(0, 0.3, 0)); spwWallL.intensity = lerp(spwWallL.intensity, 2.8, w); }
}
function evbInit() {
  if (!EVB_ON) return; evbBuild(); const _p = pose; pose = function (t) { return evbPose(_p(t), t); };
  const K = (u, n, d, z, o) => ({ t: T_EVB0 + u, d, z, e: fExpr(n, o) });
  F_MAIN.push(K(2.2, "dread", 0.4, 0.7), K(EVB.seen + 0.1, "alarm", 0.12, 0.5), K(EVB.seen + 0.4, "terror", 0.25, 0.6), K(EVB.pull - 0.1, "strain", 0.15, 0.5), K(EVB.pull + 0.6, "terror", 0.3, 0.6, { teeth: 0.3 }), K(EVB.wall, "gasp", 0.12, 0.5), K(EVB.lunge, "strain", 0.12, 0.5, { jaw: 0.4 }),
    K(EVB.cut + 0.5, "alarm", 0.25, 0.6), K(EVB.breath, "gasping", 0.35, 0.7), K(EVB.turn + 0.2, "dread", 0.2, 0.6), K(EVB.turn + 0.7, "terror", 0.2, 0.6), K(EVB.hit - 0.25, "strain", 0.12, 0.5), K(EVB.hit + 0.03, "alarm", 0.1, 0.5, { eyeX: -0.7, eyeY: 0.35 }), K(EVB.stab + 0.7, "gasping", 0.3, 0.7), K(EVB.haul + 0.08, "strain", 0.1, 0.5, { teeth: 0.5 }), K(EVB_X - 0.2, "breaking", 0.2, 0.7, { jaw: 0.3 }));
  F_MAIN.sort((a, b) => a.t - b.t); const Q = (u, ...c) => SPR_CUES.push([T_EVB0 + u, ...c]);
  Q(0.3, "gurgle"); Q(1.0, "splash"); Q(1.7, "groan", 0.6); Q(2.5, "gurgle"); Q(EVB.jaws + 0.2, "creak", 0.9); Q(EVB.jaws + 0.7, "hiss", 0.6); Q(EVB.seen + 0.25, "gasp", 1, "her"); Q(EVB.come + 0.2, "gurgle"); Q(EVB.pull + 0.2, "cut"); Q(EVB.wall, "creak", 0.5); Q(EVB.lunge, "splash"); Q(EVB.lunge + 0.05, "hiss", 1); Q(EVB.cut - 0.1, "cry", 1, "her");
  Q(EVB.cut, "cut"); Q(EVB.cut + 0.08, "roar"); Q(EVB.cut + 0.6, "splash"); Q(EVB.cut + 1.1, "groan", 0.8); Q(EVB.under + 0.35, "splash"); Q(EVB.under + 0.9, "gurgle"); Q(EVB.breath + 0.3, "gasp", 0.8, "her"); Q(EVB.turn, "groan", 1); Q(EVB.turn + 0.3, "creak", 0.9); Q(EVB.turn + 0.7, "splash"); Q(EVB.turn + 1.3, "splash"); Q(EVB.slip + 0.05, "gasp", 1, "her"); Q(EVB.hit, "splash"); Q(EVB.land, "cut"); Q(EVB.look + 0.05, "gurgle"); Q(EVB.haul + 0.12, "creak", 0.8); Q(EVB.haul + 0.5, "creak", 1);
}
/* ---- its shots ---- */
/* a point on its skull (head's own frame), averaged over half a second round u: a lens that goes with it but not with every jerk */
const _esA = new V(), _esB = new V(), _esE = new THREE.Euler();
function evbHeadPt(u, x, y, z, out) { out.set(0, 0, 0); const py = poolYAt(T_EVB0 + u) - STO.y; for (let q = -3; q <= 3; q++) { const h = evbHead(u + q * 0.09); _esE.set(h.p - 0.42 * h.j, EVF.yaw + Math.PI + h.yw, h.r, "YXZ"); out.add(_esB.set(x, y, z).applyEuler(_esE)).add(evbPt(h.x, py + h.y, h.z, _esB)); } return out.multiplyScalar(1 / 7); }
function evbShots(t, out) {
  const u = evbU(t), L = (x, y, z) => gutSafe(evbPt(x, y, z), t), dr = (a, b, u0, u1) => lerp(a, b, sm(u0, u1, u)), add = (n, u0, f) => out.push([n, T_EVB0 + u0, f, 0]);
  add("Something in the pool (close)", 0, () => [L(dr(0.98, 0.86, 0, 4.7), dr(-0.12, -0.05, 0, 4.4), dr(1.17, 1.31, 0, 4.7)), evbPt(0.15, dr(-0.44, -0.24, 0.5, 3.6), 1.97)]);
  add("Her face: it is in here with her", EVB.seen, () => sprFaceLens(t, pose(t), 20, 0.47, 0.13));
  add("It comes for her", EVB.come, () => [L(dr(1.1, 0.95, 5.9, 8.1), dr(0.3, 0.4, 5.9, 8.1), dr(2.65, 2.5, 5.9, 8.1)), evbPt(-0.02, dr(0.14, 0.18, 5.9, 8.1), 0.8)]);
  add("It comes for her (close)", EVB.come + 1.1, () => [L(dr(-0.72, -0.6, 7, 8.3), dr(0.5, 0.4, 7, 8.3), dr(0.42, 0.52, 7, 8.3)), evbPt(0.04, dr(-0.08, -0.02, 7, 8.3), 1.4)]);   // (r20, qa19 #35: from beside her, down its throat)
  add("She cuts it", EVB.lunge - 0.15, () => { const a = u - EVB.cut, kk = a > 0 ? Math.sin(Math.min(Math.PI * 1.5, a * 14)) * Math.exp(-5 * a) : 0; return [L(-1.4, 0.55 + 0.03 * kk, 1.35), evbPt(0.1 + 0.05 * kk, 0.36 - 0.1 * kk, dr(0.9, 1.05, 8.8, 9.4))]; });
  add("The cut (close)", EVB.cut + 0.42, () => { evbHeadPt(u, 0, 0.13, 0.5, _esA); return [gutSafe(_esA.clone().addScaledVector(EVF.x, -0.14).addScaledVector(EVF.z, -0.52).add(up(0.42)), t), _esA.clone()]; });
  add("It goes under", EVB.under - 0.1, () => [L(-0.85, 0.52, 1.2), evbPt(0.28, dr(0.06, -0.12, 10.3, 11.4), 1.75)]);
  add("A breath", EVB.breath - 0.1, () => sprFaceLens(t, pose(t), 28, 0.54, 0.12));
  add("The stomach turns on her", EVB.turn + 0.1, () => [L(dr(0.0, 0.12, 12.6, 14.7), dr(0.62, 0.58, 12.6, 14.7), dr(2.0, 2.15, 12.6, 14.0)), evbPt(0.22, 0.46 + 0.24 * sst((u - EVB.hit + 0.35) / 0.5) * (1 - sst((u - EVB.land + 0.1) / 0.4)), 0.55)]);   // (r22: from in front of her: the tail, the blow, the blade over her head and her face after it)
  if (EVB_LONG) {
    out.pop(); add("The stomach turns on her", EVB.turn + 0.1, () => { const h = EVB.hit, k = sst((u - h - 0.06) / 0.72);   // from in front of her; as the blade leaves her hand the lens goes round to her right with it, to where it sticks
      const kz = sst((u - h + 0.3) / 0.62);   // (in first, then across: round the inside of the falling acid)
      return [L(lerp(dr(0.0, 0.1, 12.6, h), 0.92, k), lerp(0.6, 0.56, k), lerp(dr(2.0, 2.12, 12.6, h), 1.47, kz)), evbPt(lerp(0.12, 0.26, k) - 0.17 * sst((u - h + 0.3) / 0.36) * (1 - sst((u - h - 0.24) / 0.3)), 0.44 + 0.25 * sst((u - h + 0.02) / 0.3) * (1 - sst((u - EVB.land + 0.34) / 0.42)) - 0.04 * k, lerp(0.55, 0.38, k))]; });
    add("It looks at her", EVB.look, () => [L(-0.42, 0.5, dr(2.62, 2.54, EVB.look, EVB.haul)), evbPt(0.05, 0.16, 0.9)]);
    add("The wall has the blade", EVB.haul, () => [L(1.12, 0.56, 0.72), evbPt(0.17, 0.52, 0.3)]);
    return; }
  add("It looks at her", EVB.look, () => [L(-0.52, 0.2, 0.86), evbPt(0, dr(-0.42, -0.38, 14.7, 15.6), 1.7)]);
  add("The wall has the blade", EVB.haul, () => [L(1.1, 0.72, 0.85), evbPt(0.36, dr(0.5, 0.48, 15.6, 16.5), 0.36)]);
}
/* (tools) the beat's start; the machete's hilt and tip, her left hand, her face, the snout's tip, in the frame (m) */
if (EVB_ON) window.__evb = { pose: (t) => pose(t), fr: (v) => { const d = new V().fromArray(v).sub(EVF.o); return [d.dot(EVF.x), d.y, d.dot(EVF.z)]; }, handle: () => TN_HANDLE.toArray(), mach: () => machete.matrix.elements.slice(), up: () => EVC.up, wall: (v, t) => { const p = new V().fromArray(v), d = p.clone().sub(STO), w = stoWallAt(d.clone(), t, new V()); return w.distanceTo(STO) - d.length(); }, T3: THREE, sto: () => stomach, c0: () => STO, near: () => { const v = new V(), ab = new V(), ap = new V(); let m = [9, ""]; for (const pr of [EVC.up, EVC.jaw]) for (const o of pr.children) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
    BP.part.forEach((n, c) => { const k = c * 3; ab.set(BP.b[k] - BP.a[k], BP.b[k + 1] - BP.a[k + 1], BP.b[k + 2] - BP.a[k + 2]); ap.set(v.x - BP.a[k], v.y - BP.a[k + 1], v.z - BP.a[k + 2]); const h = clamp(ap.dot(ab) / Math.max(1e-9, ab.lengthSq()), 0, 1), d = ap.addScaledVector(ab, -h).length() - BP.r[c]; if (d < m[0]) m = [+d.toFixed(3), n]; }); } } return m; }, t0: T_EVB0, t1: T_EVB1, K: EVB, probe: (t) => { const f = (p) => { const q = p.clone().sub(EVF.o); return [q.dot(EVF.x), q.y, q.dot(EVF.z)].map((v) => +v.toFixed(2)); }; machete.updateMatrixWorld(true);
  const m = machete.matrixWorld; let sd = 9; if (EVC.g.visible) { const v = new V(); for (const pr of [EVC.up, EVC.jaw]) for (const o of pr.children) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); sd = Math.min(sd, bodySD(v.x, v.y, v.z)); } } }
  return [f(new V().applyMatrix4(m)), f(new V(0, -0.5, 0).applyMatrix4(m)), f(wp(R.armL.hand)), f(headW()), f(EVC.up.localToWorld(new V(0, 0.05, 0.72))), +sd.toFixed(3), (() => { if (!EVC.g.visible) return 9; let b = 9; const v = new V(), a = EVC.up.children[0].geometry.attributes.position, P0 = [0.2, 0.3, 0.4, 0.48].map((y) => new V(0, -y, 0).applyMatrix4(m)); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(EVC.up.matrixWorld); for (const p of P0) b = Math.min(b, p.distanceTo(v)); } return +b.toFixed(3); })()]; } };

/* ---------- (parent) the thing in the pool has her in the end ----------
   the user: "She slices the creature but doesn't kill it. I think it should play a part in her ultimate defeat/digestion" and "Why can't it bite
   her and pull her under?". localStorage snaptrap-jaw-end = on (default) | off.
   As the acid rises it comes for her under the surface, its back breaking it; it rears up beside her, its jaws apart and its throat open; it
   shuts its front teeth on her left shoulder (a = 0, just before she goes under) and it has her all the way down. When the chamber
   lies flooded it comes up once more by what is left, looks at the lens, and goes under. The cut she gave it has closed to a scar.
   No clock moves: it is drawn into the shots that are there. Pure in t (her bones' places are) */
const JAW_END = EVB_ON && (() => { try { return localStorage.getItem("snaptrap-jaw-end") !== "off"; } catch (e) { return true; } })();
const _eeA = new V(), _eeB = new V(), _eeD = new V(), _eeM = new V(), _eeP = new V(), _eeQ = new V();
function evbEndEyes(on) { if (EVC.eyes) { EVC.hump.position.y = on ? -0.3 : 0; for (const q of EVC.eyes) q.e.visible = q.b.visible = q.gl.visible = on; } }
/* (the spewers' group is put away at T_BLACK: for its last look the creature stands in the scene itself) */
function evbEndLate(t) { const G = EVC.g; if (!JAW_END || !G) return; const w = escapeAt === null && t > T_BONES + 0.45 && t < T_BONES_END + 0.9;
  if (w) { if (G.parent !== scene) scene.add(G); G.visible = false; evbEnd(t, poolYAt(t)); } else if (G.parent !== sprGroup) { sprGroup.add(G); G.visible = false; EVC.skinM.emissive.setHex(0x050203); } }
function evbEnd(t, py) { if (!JAW_END || !EVC.g || escapeAt !== null || evbOn(t)) return; EVC.skinM.emissive.setHex(0x050203); const G = EVC.g, tb = T_SUB - 0.15, a = t - tb;
  if (a > -3.4 && a < 5.0) {
    R.armL.sh.getWorldPosition(_eeM); R.armR.sh.getWorldPosition(_eeD).sub(_eeM); _eeD.y = 0; if (_eeD.lengthSq() < 1e-6) _eeD.copy(side); _eeD.normalize();   // (its front teeth on her left shoulder, from her left: its snout reaches no further in than that)
    const stalk = sst((a + 3.4) / 2.0), rise = sst((a + 1.45) / 0.7), lunge = Math.pow(clamp((a + 0.4) / 0.4, 0, 1), 2.2), held = a >= 0 ? 1 : 0, dn = sst((a - 0.1) / 1.2);
    const dist = lerp(lerp(2.5, 1.35, stalk), 0.62, lunge), y = lerp(lerp(lerp(py - 0.5, py - 0.17, stalk), py + 0.1, rise), _eeM.y - 0.02, lunge), thr = held * (1 - 0.6 * dn) * Math.sin(a * 5.2) * Math.exp(-0.5 * a);
    G.visible = true; G.position.copy(_eeM).addScaledVector(_eeD, -dist); G.position.y = y;
    EVC.skinM.emissive.setRGB(0.02 + 0.05 * held, 0.008 + 0.02 * held, 0.012 + 0.016 * held);   // (under the acid it is lit a little: the murk took it whole)
    if (lunge < 1) { R.head.getWorldPosition(_eeA); _eeQ.copy(_eeA).sub(cam.position); _eeQ.y = 0; if (_eeQ.lengthSq() > 1e-6) { _eeQ.normalize(); _eeB.copy(_eeA).addScaledVector(_eeQ, 0.8).addScaledVector(_eeP.set(-_eeQ.z, 0, _eeQ.x), 0.5); _eeB.y = Math.max(y, _eeA.y - 0.22);   // (it rears where the lens sees it: behind her, past her shoulder)
        G.position.lerp(_eeB, rise * (1 - lunge)); } }
    G.rotation.set(-0.5 * rise * (1 - lunge) + 0.1 * thr, Math.atan2(_eeD.x, _eeD.z) + 0.16 * thr + 0.05 * (1 - lunge) * Math.sin(t * 1.1), 0.12 * thr, "YXZ");
    const j = lerp(0.04 + 0.9 * rise, 0.33 + 0.04 * Math.sin(a * 2.1) * held, a < 0 ? Math.pow(lunge, 6) : 1);
    EVC.up.rotation.x = -0.42 * j; EVC.jaw.rotation.x = 0.58 * j; EVC.U.uCut.value = 0.3; EVC.U.uOoze.value = 0; evbEndEyes(false); evbThroat(clamp(3.0 + (a + 1.6) * 2.4, 0, 8.6), a < 0 ? j : 0.5 * (1 - dn)); G.updateMatrixWorld(true);
    _eeP.copy(_eeM).addScaledVector(_eeD, -0.5); for (const [da, big, k] of [[-1.3, 1.5, 0], [-0.42, 2.0, 1], [-0.05, 2.6, 2], [0.2, 2.2, 3]]) sprSplash(_eeP.x + _eeD.z * 0.2 * (k - 1.5), py, _eeP.z - _eeD.x * 0.2 * (k - 1.5), tb + da, t, big, 900 + k);
    return; }
  const b = t - (T_BONES + 0.45), b1 = T_BONES_END - 1.2 - (T_BONES + 0.45);
  if (b > 0 && b < b1 + 1.2 && typeof bones !== "undefined") { const up = sst(b / 0.9) * (1 - sst((b - b1) / 1.0));
    _eeQ.copy(bones.position).sub(cam.position); _eeQ.y = 0; if (_eeQ.lengthSq() < 1e-6) _eeQ.copy(away); _eeQ.normalize();
    G.visible = true; EVC.skinM.emissive.setRGB(0.045 * up, 0.018 * up, 0.016 * up); G.position.copy(bones.position).addScaledVector(_eeQ, 0.5).addScaledVector(_eeP.set(-_eeQ.z, 0, _eeQ.x), 0.3); G.position.y = py - 0.62 + 0.7 * up + 0.012 * Math.sin(t * 1.7);
    G.rotation.set(-0.1 * up, Math.atan2(-_eeQ.x, -_eeQ.z) + 0.5 - 0.42 * sst((b - 0.6) / 1.4), 0, "YXZ"); const j = 0.05 + 0.2 * sst((b - 1.2) / 1.0) * (1 - sst((b - b1 + 0.3) / 0.6));
    EVC.up.rotation.x = -0.42 * j; EVC.jaw.rotation.x = 0.58 * j; EVC.U.uCut.value = 0.3; EVC.U.uOoze.value = 0; evbEndEyes(true); evbThroat(3.4, j); G.updateMatrixWorld(true);
    if (EVC.eyes) for (const q of EVC.eyes) { _eeA.copy(cam.position); EVC.up.worldToLocal(_eeA).sub(q.e.position).normalize(); q.gl.position.copy(q.e.position).addScaledVector(_eeA, 0.0285); }
    sprSplash(G.position.x, py, G.position.z, T_BONES + 0.45 + 0.3, t, 1.6, 921); sprSplash(G.position.x, py, G.position.z, T_BONES + 0.45 + b1 + 0.5, t, 1.8, 922); } }
