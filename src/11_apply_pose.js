/* ---------- pose -> rig ----------
   P fields consumed: hip yaw pitch roll spine headX headY headZ ear fear mouth squint lSh rSh lEl rEl lHip rHip lKnee rKnee tailBase flail twist ikL ikR crouchKnee.
   The analytic pose is applied first; on the frame's own call (t === scene time) the secondary-motion springs (11a) step from it
   and the lost hat / backpack are placed. Calls for other times (props caching a pose) get the pure analytic pose. */
const _qa = new THREE.Quaternion(), _ea = new THREE.Euler(), _xA = new V(1, 0, 0), _zA = new V(0, 0, 1);
function gripAt(t, left) {   // how closed each hand is: holding the machete / the lantern / the fang, or the lip under IK
  const pre = (x) => escapeAt === null || escapeAt > x;
  if (left) return t < T_ANCHOR || (escapeAt !== null && escapeAt < T_ANCHOR) || (escapeAt === null && t >= T_STAB - 0.45 && t < T_STAB + 0.06) ? 1 : 0;
  if (t < T_DROP) return 1;
  if (pre(T_TOOTH) && t >= T_TOOTH && t < T_LUNGE - 0.05) return 1;
  if (escapeAt !== null && branch === "clawed" && t >= escapeAt) return 1;
  return 0;
}
function applyPoseCore(P, t, noFace) {   // (noFace: 12b's body track poses her at other moments and leaves the face alone)
  if (window.__charRest) { const o = window.__charRest, Q = basePose(); P.ikFootL = P.ikFootR = null; Q.hip.fromArray(o.pos); Q.yaw = o.yaw || 0; Q.lSh = [0.05, 0.12]; Q.rSh = [0.05, -0.12]; Q.lEl = Q.rEl = -0.2; Object.assign(Q, o.P || {}); P = Q; }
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
  const fw = clamp(P.flail, 0, 1), osc = (f0, f1, ph) => lerp(Math.sin(t * f0 + ph), Math.sin(t * f1 + ph), fw);
  const flutter = (0.05 + 0.12 * P.flail) * osc(6, 11, 0);
  R.coatF.rotation.set(-0.08 * P.pitch + flutter * 0.6, 0, -0.1 * P.flail); R.coatB.rotation.set(-0.08 * P.pitch - flutter * 0.5, 0, 0.1 * P.flail);
  R.armL.el.rotation.set(P.lEl, 0, 0); R.armR.el.rotation.set(P.rEl, 0, 0);
  R.legL.hp.rotation.set(P.lHip, 0, 0); R.legR.hp.rotation.set(P.rHip, 0, 0); R.legL.kn.rotation.set(P.lKnee, 0, 0); R.legR.kn.rotation.set(P.rKnee, 0, 0);
  R.legL.ft.rotation.set(softLim(-P.lKnee * 0.5 + 0.6 * P.crouchKnee, -0.45, 1.2), 0, 0); R.legR.ft.rotation.set(softLim(-P.rKnee * 0.5 + 0.6 * P.crouchKnee, -0.45, 1.2), 0, 0);   // (a free foot is not cocked up past ~26 deg however bent the knee: hanging in the gut and the stomach they were held at 40)
  const tot = P.pitch + P.spine + P.headX;
  // hair locks: the analytic sway the springs chase
  R.hair.forEach((h, i) => { const amp = 0.05 + 0.12 * P.flail; h.rotation.set((i === 3 ? -0.1 : 0.05) * Math.min(1, Math.abs(tot)) + amp * osc(4, 10, -i * 1.3), 0, (i === 1 ? -1 : i === 2 ? 1 : 0) * 0.04 * P.flail * Math.sin(t * 5 - i)); });
  // tail: eight bones; same shape as the old five-bone curl, spread along the extra joints
  const k = 5 / R.tail.length;
  R.tail.forEach((s, i) => { s.rotation.set((i === 0 ? P.tailBase : 0.15 * k) + (0.1 + 0.25 * P.flail) * k * osc(3, 11, -i * 0.9 * k), 0, 0.2 * k * Math.sin(t * 2.3 - i * k)); });
  // the face (ears, eyes, lids, brows, jaw, lips): 11c_face.js writes FACE for this moment and poses the head from it
  if (!noFace) faceStep(P, t);
  const fear = clamp(P.fear, 0, 1);
  R.claws.forEach((c) => c.scale.set(1, 0.35 + 0.9 * Math.max(fear, P.clawL || 0, P.clawR || 0), 1));
  // hands: grip when holding something, splay with fear, otherwise a relaxed curl
  for (const [A, left, ik] of [[R.armL, true, P.ikL], [R.armR, false, P.ikR]]) {
    const g = Math.max(gripAt(t, left), ik ? ik.w : 0), relax = 0.35 - 0.3 * fear * (1 - g), c = lerp(relax, 1.25, g), s = A.s;
    const cw = (left ? P.clawL : P.clawR) || 0, c1 = lerp(c, 0.5, cw * (1 - g)), c2 = lerp(c * 1.15, 1.45, cw * (1 - g));   // hooked into claws (10_pose desperation): the tips curled hard, the knuckles less
    A.fingers.forEach(([f1, f2], i) => { f1.quaternion.copy(f1.userData.rest).multiply(_qa.setFromAxisAngle(_zA, -s * c1 * (1 + 0.06 * i))); f2.rotation.set(0, 0, -s * c2); });
    A.thumb[0].quaternion.copy(A.thumb[0].userData.rest).multiply(_qa.setFromAxisAngle(_zA, -s * 0.5 * g)); A.thumb[1].rotation.set(0, 0, -s * (0.25 + 0.5 * g));
  }
  R.rag.visible = t > T_SLASH + 0.2 && (escapeAt === null || escapeAt > T_SLASH); R.rag.rotation.x = 0.3 * Math.sin(t * 7) * (0.5 + P.flail);
  if (P.ikL || P.ikR) {
    char.updateMatrixWorld(true);
    for (const [A, ik] of [[R.armL, P.ikL], [R.armR, P.ikR]]) {
      if (!ik || ik.w <= 0) continue;
      const q0 = A.sh.quaternion.clone(), e0 = A.el.rotation.x;
      armIK(A, ik.p, ik.hint);
      A.sh.quaternion.slerp(q0, 1 - ik.w); A.el.rotation.x = lerp(e0, A.el.rotation.x, ik.w);
    }
  }
}
function applyPose(P, t) {
  const main = secIsMain(t);
  if (main) lostPropsPrep(t);
  applyPoseCore(P, t);
  char.updateMatrixWorld(true);
  secondaryMotion(t, main, P);
  if (main) { lostPropsAt(t); updateWear(t, P);
    const inside = escapeAt === null && t > T_SNAP + 0.1 && t < T_AFTER - 0.2;
    if (R.recvShadow !== inside) { R.recvShadow = inside; R.meshes.forEach((m) => { m.receiveShadow = inside && m.userData.recv; }); } }
}
