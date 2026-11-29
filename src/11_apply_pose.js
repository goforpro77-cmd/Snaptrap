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
function applyPoseCore(P, t) {
  if (window.__charRest) { const o = window.__charRest, Q = basePose(); P.ikFootL = P.ikFootR = null; Q.hip.fromArray(o.pos); Q.yaw = o.yaw || 0; Q.lSh = [0.05, 0.12]; Q.rSh = [0.05, -0.12]; Q.lEl = Q.rEl = -0.2; Object.assign(Q, o.P || {}); P = Q; }
  char.position.copy(P.hip);
  char.rotation.set(P.pitch, P.yaw, P.roll);
  SEC_REST.forEach((b) => b.quaternion.copy(b.userData.rest0));
  R.spine.rotation.x = P.spine;
  R.head.rotation.set(P.headX, P.headY, P.headZ);
  // ears: perk forward when alert, pin back and out with fear
  R.ears.forEach((e) => { const s = e.userData.s, a = Math.max(0, P.ear), f = Math.max(0, -P.ear); e.rotation.set(0.18 * a - 0.55 * f, s * 0.12 * a, -s * (0.05 * a + 0.55 * f)); });
  R.armL.sh.rotation.set(P.lSh[0], 0, P.lSh[1] - 0.2); R.armR.sh.rotation.set(P.rSh[0], 0, P.rSh[1] + 0.2);
  R.pelvis.rotation.y = P.twist || 0;
  const flutter = (0.05 + 0.12 * P.flail) * Math.sin(t * (6 + 5 * P.flail));
  R.coatF.rotation.set(-0.08 * P.pitch + flutter * 0.6, 0, -0.1 * P.flail); R.coatB.rotation.set(-0.08 * P.pitch - flutter * 0.5, 0, 0.1 * P.flail);
  R.armL.el.rotation.x = P.lEl; R.armR.el.rotation.x = P.rEl;
  R.legL.hp.rotation.x = P.lHip; R.legR.hp.rotation.x = P.rHip; R.legL.kn.rotation.x = P.lKnee; R.legR.kn.rotation.x = P.rKnee;
  R.legL.ft.rotation.x = -P.lKnee * 0.5 + 0.6 * P.crouchKnee; R.legR.ft.rotation.x = -P.rKnee * 0.5 + 0.6 * P.crouchKnee;
  const tot = P.pitch + P.spine + P.headX;
  // hair locks: the analytic sway the springs chase
  R.hair.forEach((h, i) => { const ph = t * (4 + 6 * P.flail) - i * 1.3, amp = 0.05 + 0.12 * P.flail; h.rotation.set((i === 3 ? -0.1 : 0.05) * Math.min(1, Math.abs(tot)) + amp * Math.sin(ph), 0, (i === 1 ? -1 : i === 2 ? 1 : 0) * 0.04 * P.flail * Math.sin(t * 5 - i)); });
  // tail: eight bones; same shape as the old five-bone curl, spread along the extra joints
  const k = 5 / R.tail.length;
  R.tail.forEach((s, i) => { s.rotation.x = (i === 0 ? P.tailBase : 0.15 * k) + (0.1 + 0.25 * P.flail) * k * Math.sin(t * (3 + 8 * P.flail) - i * 0.9 * k); s.rotation.z = 0.2 * k * Math.sin(t * 2.3 - i * k); });
  // the face: pupils blow wide, the jaw drops for the scream, lids drop for the squint (and the odd blink), brows from scowl to fear
  const fear = clamp(P.fear, 0, 1), sq = clamp(P.squint, 0, 1);
  R.pupils.forEach((p) => p.scale.set(1 + 2.0 * fear, 1 + 0.25 * fear, 1));
  R.mouth.rotation.x = 0.3 * clamp(P.mouth, 0, 1.2);
  const ph = (t * 0.29 + 0.13) % 1, blink = ph < 0.035 ? Math.sin(ph / 0.035 * Math.PI) : 0;
  const close = clamp(0.03 - 0.35 * fear + 0.95 * sq + blink * (1 - sq), -0.3, 1.05);
  R.lids.forEach((l) => { if (l.userData.p0 === undefined) l.userData.p0 = l.position.clone(); const dn = new V(0, -0.0255 * Math.max(0, close) + 0.004 * Math.min(0, close), 0).applyQuaternion(l.userData.rest);
    l.position.copy(l.userData.p0).add(dn); l.quaternion.copy(l.userData.rest).multiply(_qa.setFromAxisAngle(_xA, 0.25 * close)); });
  const scowl = (0.3 + 0.25 * sq) * (1 - fear) - 0.35 * fear;
  R.brows.forEach((b) => { if (b.userData.p0 === undefined) b.userData.p0 = b.position.clone(); const s = b.userData.s; b.rotation.set(0, 0, s * scowl); b.position.copy(b.userData.p0); b.position.y += 0.005 * fear - 0.003 * sq; });
  R.claws.forEach((c) => c.scale.set(1, 0.35 + 0.9 * fear, 1));
  // hands: grip when holding something, splay with fear, otherwise a relaxed curl
  for (const [A, left, ik] of [[R.armL, true, P.ikL], [R.armR, false, P.ikR]]) {
    const g = Math.max(gripAt(t, left), ik ? ik.w : 0), relax = 0.35 - 0.3 * fear * (1 - g), c = lerp(relax, 1.25, g), s = A.s;
    A.fingers.forEach(([f1, f2], i) => { f1.quaternion.copy(f1.userData.rest).multiply(_qa.setFromAxisAngle(_zA, -s * c * (1 + 0.06 * i))); f2.rotation.set(0, 0, -s * c * 1.15); });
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
  if (main) { lostPropsAt(t); updateWear(t, P); if (LOOK.ps1) p1FaceUpdate(P, t);
    const inside = escapeAt === null && t > T_SNAP + 0.1 && t < T_AFTER - 0.2;
    if (R.recvShadow !== inside) { R.recvShadow = inside; R.meshes.forEach((m) => { m.receiveShadow = inside && m.userData.recv; }); } }
}
