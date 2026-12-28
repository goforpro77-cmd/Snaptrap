/* ---------- pose -> rig ----------
   P fields consumed: hip yaw pitch roll spine headX headY headZ ear fear mouth squint lSh rSh lEl rEl lHip rHip lKnee rKnee tailBase flail twist ikL ikR crouchKnee
   sqS sqP (a sphincter crushing her: her ribcage / hips squashed across, up to 10_pose SQ_MAX, stretched a little along her; SQZ, for 11b).
   The analytic pose is applied first; on the frame's own call (t === scene time) the secondary-motion springs (11a) step from it
   and the lost hat / backpack are placed. Calls for other times (props caching a pose) get the pure analytic pose. */
const _qa = new THREE.Quaternion(), _ea = new THREE.Euler(), _xA = new V(1, 0, 0), _zA = new V(0, 0, 1);
/* the squash (a ring crushing her): the spine bone (her whole ribcage) or the pelvis scaled in across her (x side to side, z front to back) and
   a little longer along her, about the bone's root; their children (head, arms; legs, tail) are scaled back, so only the trunk is crushed and
   the shoulders / hips are drawn in with it. SQZ: this pose's amounts, for the body proxy (11b shrinks the chest / hip capsules with it) */
const SQZ = { s: 0, p: 0 };
function sqzApply(P) {   // (null: all back to 1)
  const s = P ? clamp(P.sqS || 0, 0, 0.15) : 0, p = P ? clamp(P.sqP || 0, 0, 0.15) : 0; SQZ.s = s; SQZ.p = p;
  const ps = [1 - p, 1 + 0.4 * p, 1 - 0.85 * p], ss = [1 - s, 1 + 0.4 * s, 1 - 0.85 * s];
  R.pelvis.scale.set(ps[0], ps[1], ps[2]); R.spine.scale.set(ss[0] / ps[0], ss[1] / ps[1], ss[2] / ps[2]);
  for (const b of [R.legL.hp, R.legR.hp, R.tail[0]]) b.scale.set(1 / ps[0], 1 / ps[1], 1 / ps[2]);
  for (const b of [R.neck, R.armL.sh, R.armR.sh]) b.scale.set(1 / ss[0], 1 / ss[1], 1 / ss[2]);
}
function gripAt(t, left) {   // how closed each hand is: holding the machete / the lantern / the fang, or the lip under IK
  const pre = (x) => escapeAt === null || escapeAt > x;
  if (left) return t < T_ANCHOR || (escapeAt !== null && escapeAt < T_ANCHOR) || (escapeAt === null && t >= tsto(T_STAB, -0.45) && t < tsto(T_STAB, 0.06)) ? 1 : 0;
  if (t < T_DROP) return 1;
  if (pre(T_TOOTH) && t >= T_TOOTH && t < T_LUNGE - 0.05) return 1;
  if (escapeAt !== null && branch === "clawed" && t >= escapeAt) return 1;
  return 0;
}
/* the keyed arm -> the grip IK, by w (was slerp(q0, 1 - w)). The keyed arm and the IK solution often point the same way and differ by
   ~180 deg of twist about the upper arm (the maw hang's overhead arm, the stomach's arms over her head); slerp takes the short way, and as
   the two drift the short way switched sides mid-ramp: the shoulder flipped 60-145 deg in a frame (14.52, 15.62, 57.6, 57.9).
   Still a slerp, but which way round (the hemisphere of q) is chosen by d, the twist about the keyed arm left once its direction has
   been swung the short way onto the IK's, read in a fixed window per arm and act (IKT_WIN, lower ends; measured over the film: the
   hunt's grabs before the slash sit at -231..-184 (left: the old short way kept, the wrist pass follows it), the hang's left arm at
   -228..9 deg (through the slash and the hang), the right at -93..54; in the stomach, where the tentacles drag her hands about, d wanders right
   round, but where w < 1 the left stays clear of -120 and the right of 0), not by the sign of the dot. Where the short way is the window's
   way (almost everywhere) it is the old slerp exactly; where d crosses the window's end it is at w ~ 1, where both ways are the same.
   An IK with its own twist weight (ik.tw >= w; the hang: its grip pops off in 0.07 s, and 180 deg of twist in four frames was a flip) is
   slerped by w and then twisted about the arm by what is left of d, x (tw - w) / (1 - w). */
const D2R = Math.PI / 180, IKT_WIN = [[-150 * D2R, -180 * D2R], [-270 * D2R, -180 * D2R], [-120 * D2R, -360 * D2R]], _ikQs = new THREE.Quaternion(), _ikS = new THREE.Quaternion(), _ikT = new THREE.Quaternion(), _ikR = new THREE.Quaternion(), _ikA0 = new V(), _ikA1 = new V(), _ikDn = new V(0, -1, 0);
/* round 11 (sto11): in the stomach the right arm's d wanders right round (her hand hauled about by the tentacles) and crossed the window's
   end at w ~ 0.75 (68.33: the slerp went the other way round, a 0.37 m hand snap). Within IKT_EDGE of either end of the window the result
   is eased onto a swing-twist blend, the arm's direction swung by w and twisted whole (S_w Rot(a0, d) q0): the same arm whichever way d is
   read, so the choice no longer jumps. Pure in t; before the stomach and away from the window's ends exactly as before */
/* fix18 (r18, lab18): at 73.38 the right arm's twist crossed the 0.7 band in ONE frame (0.7 rad per frame as she curls), so b went 0.995 -> 0
   and her elbow jumped 0.36 m. The band is 2.4 rad under fix18: the swing-twist blend eases in and out over ~3-4 frames each side at that speed. */
/* fix18 (lab18, 74.15-74.27): as her arm lets go (w 0.7 -> 0) the IK arm pointed up, the keyed arm down (a0.a1 down to -0.99): the swing
   between them neared 180 deg, its twist could not be read, and the rotation blend jumped (a 0.96 m hand flip at 74.23). Easing onto
   another blend near there jumped too (a0.a1 moves 0.2 per frame here). So in the gut up to the rise (T_RISE), under fix18, a part-weighted
   arm IK is solved to a blended target with a blended elbow: the hand's target lerped from the keyed hand to the IK's by w, and the elbow put
   on its circle nearest the direction turned from the keyed upper arm to the IK's by w (at an even rate). At w 0 it is the keyed arm, at w 1
   the IK, as before, and it is continuous whichever way the arms point. (A hand folded up to the shoulder swings its direction from there
   with every cm: the elbow nearest a set direction doesn't follow it, where an elbow from a set hinge swung 0.3 m a frame, 74.15.) */
const slerpDir = (a, b, k) => { const c = clamp(a.dot(b), -1, 1), th = Math.acos(c);   // (unit a toward unit b by k at an even turn: a lerp through two sides far apart shrinks and spins)
  if (th < 1e-3) return a.lerp(b, k).normalize(); const si = Math.sin(th); return a.multiplyScalar(Math.sin((1 - k) * th) / si).addScaledVector(b, Math.sin(k * th) / si).normalize(); };
const _pbH = new V(), _pbS = new V(), _pbU0 = new V(), _pbF0 = new V(), _pbX0 = new V(), _pbU1 = new V(), _pbF1 = new V(), _pbX1 = new V(), _pbT = new V(), _pbZ = new V(), _pbA = new V(), _pbB = new V();
const _pbQ = new THREE.Quaternion(), _pbQ2 = new THREE.Quaternion(), _pbM = new THREE.Matrix4();
/* an arm as three world directions: the upper arm (shoulder to elbow), the forearm (elbow to hand) and the elbow's hinge axis */
function armDirs(A, U, F, X) { A.sh.updateMatrixWorld(true); A.sh.getWorldPosition(_pbA); A.el.getWorldPosition(_pbB); U.copy(_pbB).sub(_pbA).normalize();
  A.hand.getWorldPosition(_pbA); F.copy(_pbA).sub(_pbB).normalize(); A.el.getWorldQuaternion(_pbQ); X.set(1, 0, 0).applyQuaternion(_pbQ); }
const IKT_EDGE = FIX18 ? 2.4 : 0.7, _ikSt = new THREE.Quaternion(), _ikSw = new THREE.Quaternion(), _ikU = new THREE.Quaternion(), _ikB0 = new V(), _ikB1 = new V();
function ikBlend(q, q0, w, left, t, tw) {
  let b = 0;
  if (t >= T_FALL && w < 1) {
    _ikB0.copy(_ikDn).applyQuaternion(q0); _ikB1.copy(_ikDn).applyQuaternion(q); _ikSw.setFromUnitVectors(_ikB0, _ikB1);
    _ikU.copy(q).multiply(_ikSt.copy(q0).invert()).premultiply(_ikSt.copy(_ikSw).invert());
    const d = 2 * Math.atan2(_ikU.x * _ikB0.x + _ikU.y * _ikB0.y + _ikU.z * _ikB0.z, _ikU.w), lo = IKT_WIN[2][left ? 0 : 1], dw = ((d - lo) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) + lo;
    b = 1 - sst(Math.min(dw - lo, lo + 2 * Math.PI - dw) / IKT_EDGE);
    if (b > 0) { _ikU.identity().slerp(_ikSw, w); _ikSt.setFromAxisAngle(_ikB0, d).multiply(q0).premultiply(_ikU); }
  }
  ikBlendWin(q, q0, w, left, t, tw);
  if (b > 0) q.slerp(_ikSt, b);
}
function ikBlendWin(q, q0, w, left, t, tw) {                             // q: the IK solution (in, out); q0: the keyed shoulder; tw: the twist's own weight (optional)
  _ikA0.copy(_ikDn).applyQuaternion(q0); _ikA1.copy(_ikDn).applyQuaternion(q);
  _ikS.setFromUnitVectors(_ikA0, _ikA1); _ikR.copy(q).multiply(_ikT.copy(q0).invert()).premultiply(_ikT.copy(_ikS).invert());   // S^-1 q q0^-1: the twist about a0
  const d = 2 * Math.atan2(_ikR.x * _ikA0.x + _ikR.y * _ikA0.y + _ikR.z * _ikA0.z, _ikR.w);   // (-2 pi, 2 pi]: which of q, -q this is
  const lo = IKT_WIN[t < T_SLASH ? 0 : t < T_FALL ? 1 : 2][left ? 0 : 1], dw = ((d - lo) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) + lo, sg = Math.round((dw - d) / (2 * Math.PI)) % 2 ? -1 : 1;
  let c = sg * (q0.x * q.x + q0.y * q.y + q0.z * q.z + q0.w * q.w), k0 = 1 - w, k1 = w * sg;   // slerp(q0, sg q, w), no hemisphere flip
  if (c < 0.9995) { const th = Math.acos(Math.max(-1, c)), si = Math.sin(th); k0 = Math.sin((1 - w) * th) / si; k1 = sg * Math.sin(w * th) / si; }
  const qs = _ikQs.set(k0 * q0.x + k1 * q.x, k0 * q0.y + k1 * q.y, k0 * q0.z + k1 * q.z, k0 * q0.w + k1 * q.w).normalize();
  if (tw === undefined || tw <= w + 1e-6 || w >= 1) { q.copy(qs); return; }
  // the twist ahead of the swing: what is left of it from qs to q (~(1 - w) dw, taken the same way round), by (tw - w) / (1 - w)
  _ikA0.copy(_ikDn).applyQuaternion(qs); _ikS.setFromUnitVectors(_ikA0, _ikA1); _ikR.copy(q).multiply(_ikT.copy(qs).invert()).premultiply(_ikT.copy(_ikS).invert());
  let d2 = 2 * Math.atan2(_ikR.x * _ikA0.x + _ikR.y * _ikA0.y + _ikR.z * _ikA0.z, _ikR.w); const aim = (1 - w) * dw; d2 += 2 * Math.PI * Math.round((aim - d2) / (2 * Math.PI));
  q.copy(_ikT.setFromAxisAngle(_ikA0, d2 * (tw - w) / (1 - w))).multiply(qs);
}
function applyPoseCore(P, t, noFace) {   // (noFace: 12b's body track poses her at other moments and leaves the face alone)
  if (window.__charRest) { const o = window.__charRest, Q = basePose(); P.ikFootL = P.ikFootR = null; Q.hip.fromArray(o.pos); Q.yaw = o.yaw || 0; Q.lSh = [0.05, 0.12]; Q.rSh = [0.05, -0.12]; Q.lEl = Q.rEl = -0.2; Object.assign(Q, o.P || {}); P = Q; }
  sqzApply(null);                                                         // (every scale the squash writes back to 1 first: nothing of the last frame's leaks into this one's IK)
  char.position.copy(P.hip);
  char.rotation.set(P.pitch, P.yaw, P.roll);
  SEC_REST.forEach((b) => b.quaternion.copy(b.userData.rest0));
  R.spine.rotation.set(P.spine, P.spineY || 0, P.spineZ || 0);
  R.head.rotation.set(P.headX, P.headY, P.headZ);
  R.armL.sh.rotation.set(P.lSh[0], 0, P.lSh[1] - 0.2); R.armR.sh.rotation.set(P.rSh[0], 0, P.rSh[1] + 0.2);
  /* every joint is written whole, every frame: a swing pass (contactPass, selfPass, herContain, the IK) turns a bone's quaternion, three
     re-derives its Euler, and writing one Euler component after that kept the others from the swing. The elbows and the left hand kept
     the machete / wall swings for the rest of the film (and a seek did not), and with the stomach's roll (twist = pi) the pelvis's
     stale x = z = pi flipped her 180 degrees every few frames. */
  R.pelvis.rotation.set(0, P.twist || 0, 0); R.neck.quaternion.identity(); R.armL.hand.quaternion.identity(); R.armR.hand.quaternion.identity();
  /* the flutter, the hair's sway and the tail's lash speed up as she flails: a cross-fade between a slow and a fast oscillator, never
     sin(t x rate(flail)), whose phase raced at t x d(rate)/dt (hundreds of rad/s by t ~ 50 s) whenever flail moved: the tail whipped */
  /* r18 sph18 7b: the sways' own clock (coat, hair, tail). After the cardia's added shot (CSHOT_X, slam) it runs CSHOT_X s behind, so every
     sway in the chamber is the one it was before that shot was added (on the scene clock her tail's tip swung through the stomach wall at
     69.45). It jumps back at the cut into that shot. 0 under new/classic */
  const tw = CSHOT_X > 0 && (FIX18 ? t >= T_EXIT + 0.15 : t > T_EXIT + 0.15) ? evT(t) - CSHOT_X : evT(t);
  const fw = clamp(P.flail, 0, 1), osc = (f0, f1, ph) => lerp(Math.sin(tw * f0 + ph), Math.sin(tw * f1 + ph), fw);
  const flutter = (0.05 + 0.12 * P.flail) * osc(6, 11, 0);
  R.coatF.rotation.set(-0.08 * P.pitch + flutter * 0.6, 0, -0.1 * P.flail); R.coatB.rotation.set(-0.08 * P.pitch - flutter * 0.5, 0, 0.1 * P.flail);
  R.armL.el.rotation.set(P.lEl, 0, 0); R.armR.el.rotation.set(P.rEl, 0, 0);
  R.legL.hp.rotation.set(P.lHip, P.lHipY || 0, P.lHipZ || 0); R.legR.hp.rotation.set(P.rHip, P.rHipY || 0, P.rHipZ || 0); R.legL.kn.rotation.set(P.lKnee, 0, 0); R.legR.kn.rotation.set(P.rKnee, 0, 0);   // (lab19 hook: her thighs' twist and spread, 10_pose gulLegHold; unset elsewhere)
  R.legL.ft.rotation.set(softLim(-P.lKnee * 0.5 + 0.6 * P.crouchKnee, -0.45, 1.2), P.lFtY || 0, 0); R.legR.ft.rotation.set(softLim(-P.rKnee * 0.5 + 0.6 * P.crouchKnee, -0.45, 1.2), P.rFtY || 0, 0);   // (a free foot is not cocked up past ~26 deg however bent the knee: hanging in the gut and the stomach they were held at 40)
  const tot = P.pitch + P.spine + P.headX;
  // hair locks: the analytic sway the springs chase
  R.hair.forEach((h, i) => { const amp = 0.05 + 0.12 * P.flail; h.rotation.set((i === 3 ? -0.1 : 0.05) * Math.min(1, Math.abs(tot)) + amp * osc(4, 10, -i * 1.3), 0, (i === 1 ? -1 : i === 2 ? 1 : 0) * 0.04 * P.flail * Math.sin(tw * 5 - i)); });
  // tail: eight bones; same shape as the old five-bone curl, spread along the extra joints
  const k = 5 / R.tail.length;
  const tp = GUL_WRACK ? (GUL_PERI ? periPinQ(t).tl : gulPinOn(t)) : 0;   // (gul18 r4: under the grip the tail lies flat along her legs: its curl, wag and sway pressed out)
  if (tp > 0) R.tail.forEach((s, i) => { s.rotation.set((i === 0 ? P.tailBase : lerp(0.15, WRP_TCURL, tp) * k) + (1 - 0.85 * tp) * (0.1 + 0.25 * P.flail) * k * osc(3, 11, -i * 0.9 * k), 0, (1 - 0.85 * tp) * 0.2 * k * Math.sin(tw * 2.3 - i * k)); });
  else R.tail.forEach((s, i) => { s.rotation.set((i === 0 ? P.tailBase : 0.15 * k) + (0.1 + 0.25 * P.flail) * k * osc(3, 11, -i * 0.9 * k), 0, 0.2 * k * Math.sin(tw * 2.3 - i * k) + (i === 0 ? P.tailSide || 0 : 0)); });   // (ev19: P.tailSide, optional: laid out sideways)
  // the face (ears, eyes, lids, brows, jaw, lips): 11c_face.js writes FACE for this moment and poses the head from it
  if (!noFace) faceStep(P, t);
  const fear = clamp(P.fear, 0, 1);
  R.claws.forEach((c) => c.scale.set(1, 0.35 + 0.9 * Math.max(fear, P.clawL || 0, P.clawR || 0), 1));
  // hands: grip when holding something, splay with fear, otherwise a relaxed curl
  for (const [A, left, ik] of [[R.armL, true, P.ikL], [R.armR, false, P.ikR]]) {
    const op = END20 && ik && ik.open ? ik.open : 0, g = Math.max(gripAt(t, left), ik ? ik.w * (1 - op) : 0), relax = 0.35 - 0.3 * fear * (1 - g), c = lerp(relax, 1.25, g), s = A.s;
    const cw = Math.max((left ? P.clawL : P.clawR) || 0, op),   /* (end20: ik.open: a reached hand held open and hooked in pain, not a fist: the burn) */ c1 = lerp(c, 0.5, cw * (1 - g)), c2 = lerp(c * 1.15, 1.45, cw * (1 - g));   // hooked into claws (10_pose desperation): the tips curled hard, the knuckles less
    A.fingers.forEach(([f1, f2], i) => { f1.quaternion.copy(f1.userData.rest).multiply(_qa.setFromAxisAngle(_zA, -s * c1 * (1 + 0.06 * i))); f2.rotation.set(0, 0, -s * c2); });
    A.thumb[0].quaternion.copy(A.thumb[0].userData.rest).multiply(_qa.setFromAxisAngle(_zA, -s * 0.5 * g)); A.thumb[1].rotation.set(0, 0, -s * (0.25 + 0.5 * g));
  }
  R.rag.visible = t > T_SLASH + 0.2 && (escapeAt === null || escapeAt > T_SLASH); R.rag.rotation.x = 0.3 * Math.sin(t * 7) * (0.5 + P.flail);
  if (P.ikL || P.ikR) {
    char.updateMatrixWorld(true);
    for (const [A, ik] of [[R.armL, P.ikL], [R.armR, P.ikR]]) {
      if (!ik || Math.max(ik.w, ik.tw || 0) <= 0) continue;
      const q0 = A.sh.quaternion.clone(), e0 = A.el.rotation.x, pb = FIX18 && t >= T_FALL && ik.w < 1;
      if (pb) { armDirs(A, _pbU0, _pbF0, _pbX0); A.hand.getWorldPosition(_pbH); A.sh.getWorldPosition(_pbS); }   // (the keyed arm, before the IK)
      armIK(A, ik.p, ik.hint);
      if (pb) armDirs(A, _pbU1, _pbF1, _pbX1);
      const s = pb ? 1 : 0;   // (round 3: the whole gut; after the rise (78.2) the target comes up to the shoulder and its hint swings 25 deg a frame, and the elbow nearest the blended direction rides that out)
      if (ik.w < 1) ikBlend(A.sh.quaternion, q0, ik.w, A === R.armL, t, ik.tw); A.el.rotation.x = lerp(e0, A.el.rotation.x, ik.w);
      if (s > 0) { const qr = A.sh.quaternion.clone(), er = A.el.rotation.x, tg = _pbH.lerp(ik.p, ik.w), d = _pbT.copy(tg).sub(_pbS).normalize();
        const cn = sm(0.17, 0.27, ik.p.distanceTo(_pbS)), k = ik.w * cn + (1 - cn) * ik.w ** 4;   // (an IK target folded up to the shoulder has no clear elbow: taken late)
        const ud = slerpDir(_pbU0, _pbU1, k).addScaledVector(d, -_pbU0.dot(d)), lu = ud.length();
        const hk = lu > 1e-3 ? _pbZ.crossVectors(d, ud.multiplyScalar(1 / lu)) : slerpDir(_pbX0, _pbX1, ik.w);
        armIK(A, tg, hk); A.sh.quaternion.copy(qr.slerp(A.sh.quaternion, s)); A.el.rotation.x = lerp(er, A.el.rotation.x, s); }
    }
  }
  sqzApply(P);                                                            // the sphincters' squash: scale only, after every rotation and the IK
}
let GSQ_T = null;   // (round 14b: the time her pose was last applied for; 12a6's squash of her capsules and drawn body follows it)
function applyPose(P, t) {
  GSQ_T = t;
  const main = secIsMain(t);
  if (main) lostPropsPrep(t);
  applyPoseCore(P, t);
  char.updateMatrixWorld(true);
  secondaryMotion(t, main, P);
  if (BP.raw) updateBodyProxy();   // (round 14b: the braids ran against her unsquashed proxy; the walls and the rest of the frame get the squashed one)
  if (main) { lostPropsAt(t); updateWear(t, P);
    const inside = escapeAt === null && t > T_SNAP + 0.1 && t < T_AFTER - 0.2;
    if (R.recvShadow !== inside) { R.recvShadow = inside; R.meshes.forEach((m) => { m.receiveShadow = inside && m.userData.recv; }); } }
}
