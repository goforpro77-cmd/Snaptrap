function applyPose(P, t) {
  char.position.copy(P.hip);
  char.rotation.set(P.pitch, P.yaw, P.roll);
  R.spine.rotation.x = P.spine;
  R.head.rotation.set(P.headX, P.headY, P.headZ);
  R.ears.forEach((e) => { e.rotation.x = -0.35 * P.ear; e.rotation.z = -e.userData.s * (0.22 + 0.35 * Math.max(0, -P.ear)); });
  R.armL.sh.rotation.set(P.lSh[0], 0, P.lSh[1] - 0.2); R.armR.sh.rotation.set(P.rSh[0], 0, P.rSh[1] + 0.2);
  R.pelvis.rotation.y = P.twist || 0;
  const flutter = (0.05 + 0.12 * P.flail) * Math.sin(t * (6 + 5 * P.flail));
  R.coatF.rotation.x = Math.min(P.lHip, P.rHip, 0) * 0.9 - 0.1 * P.pitch + flutter;
  R.coatB.rotation.x = Math.max(P.lHip, P.rHip, 0) * 0.9 + 0.15 * P.flail + 0.6 * Math.max(0, P.pitch - 0.3) - flutter * 0.7;
  R.armL.el.rotation.x = P.lEl; R.armR.el.rotation.x = P.rEl;
  R.legL.hp.rotation.x = P.lHip; R.legR.hp.rotation.x = P.rHip; R.legL.kn.rotation.x = P.lKnee; R.legR.kn.rotation.x = P.rKnee;
  R.legL.ft.rotation.x = -P.lKnee * 0.5 + 0.6 * P.crouchKnee; R.legR.ft.rotation.x = -P.rKnee * 0.5 + 0.6 * P.crouchKnee;
  const tot = P.pitch + P.spine + P.headX;
  R.hair.forEach((h, i) => { h.rotation.x = (i === 0 ? -tot * 0.9 + 0.2 : 0.05) + (0.06 + 0.1 * P.flail) * Math.sin(t * (4 + 6 * P.flail) - i * 0.8); h.rotation.z = 0.08 * P.flail * Math.sin(t * 5 - i); });
  R.tail.forEach((s, i) => { s.rotation.x = (i === 0 ? P.tailBase : 0.15) + (0.1 + 0.25 * P.flail) * Math.sin(t * (3 + 8 * P.flail) - i * 0.9); s.rotation.z = 0.2 * Math.sin(t * 2.3 - i); });
  // the face: pupils blow wide, the mouth opens for the scream, lids drop for the squint
  R.pupils.forEach((p) => p.scale.x = 0.0048 + 0.012 * P.fear);
  R.mouth.scale.setScalar(0.001 + P.mouth);
  R.lids.forEach((l) => { if (l.userData.y0 === undefined) l.userData.y0 = l.position.y; l.position.y = l.userData.y0 - 0.012 * P.squint; });
  R.claws.forEach((c) => c.scale.set(1, 0.4 + 1.0 * P.fear, 1));
  R.rag.visible = t > T_SLASH + 0.2; R.rag.rotation.x = 0.3 * Math.sin(t * 7) * (0.5 + P.flail);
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

