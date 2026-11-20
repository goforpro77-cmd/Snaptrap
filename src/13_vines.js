const wp = (o) => o.getWorldPosition(new V());
function vineTargets() {
  return {
    ankleL: [wp(R.legL.ankle), wp(R.legL.kn)], ankleR: [wp(R.legR.ankle), wp(R.legR.kn)],
    wristL: [wp(R.armL.hand).lerp(wp(R.armL.el), 0.3), wp(R.armL.el)],
    waist: [wp(R.pelvis), wp(R.spine)], chest: [wp(R.spine).addScaledVector(wp(R.neck).sub(wp(R.spine)), 0.5), wp(R.neck)],
    neck: [wp(R.neck).lerp(wp(R.head), 0.3), wp(R.head)],
  };
}
function updateVines(t, T) {
  const up = new V(0, 1, 0);
  for (const v of vines) {
    const esc = escapeAt !== null && t >= escapeAt;
    const cut = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) && t >= v.cutAt ? sm(v.cutAt, v.cutAt + (v.tear ? 0.3 : 0.45), t) : 0;
    const ret = Math.max(esc ? sm(escapeAt, escapeAt + 0.5, t) : 0, cut);
    if (t < v.t0 || (escapeAt === null && t >= T_SNAP + 0.05) || (escapeAt !== null && v.t0 >= escapeAt) || ret >= 1) { v.mesh.visible = false; placeThorns(v, null, false); continue; }
    v.mesh.visible = true;
    const [tp, axisEnd] = T[v.tgt];
    const reach = easeOut((t - v.t0) / (v.t1 - v.t0));
    const flat = tp.clone().sub(PIT).setY(0);
    const outside = flat.length() > RIM - 0.1;
    const lipPt = PIT.clone().addScaledVector(flat.clone().normalize(), RIM - 0.05).setY(0.22);
    const start = outside ? lipPt : v.root;
    let tip = t < v.t1 ? start.clone().lerp(tp, reach).addScaledVector(up, Math.sin(Math.PI * reach) * 0.8) : tp.clone();
    if (ret > 0) tip = tp.clone().lerp(v.root, easeIn(ret)).addScaledVector(up, Math.sin(Math.PI * ret) * 0.9).add(new V(0.25 * Math.sin(t * 40 + v.i), 0, 0.25 * Math.cos(t * 37 + v.i)).multiplyScalar(1 - ret));
    const taut = sm(v.t1, v.t1 + 0.4, t);
    const arch = outside ? lerp(0.75, 0.15, taut) : 0.1;
    const pts = [v.root.clone()];
    if (outside) { pts.push(v.root.clone().lerp(lipPt, 0.6).addScaledVector(flat.clone().normalize(), 0.08)); pts.push(lipPt); }
    const perp = new V().crossVectors(tip.clone().sub(start), up).normalize();
    for (let k = 1; k <= 4; k++) {
      const s = k / 5;
      const p = start.clone().lerp(tip, s).addScaledVector(up, arch * Math.sin(Math.PI * s));
      p.addScaledVector(perp, 0.14 * Math.sin(Math.PI * s) * Math.sin(t * 4.5 + v.i * 1.7 + s * 6));
      pts.push(p);
    }
    pts.push(tip);
    if (t >= v.t1 && ret === 0) {
      const coil = sm(v.t1, v.t1 + 0.25, t);
      const ax = axisEnd.clone().sub(tp).normalize();
      const a1 = new V().crossVectors(ax, up); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
      const a2 = new V().crossVectors(ax, a1).normalize();
      const turns = Math.max(1, Math.round(10 * coil));
      for (let j = 1; j <= turns; j++) {
        const ang = j * 1.15 + t * 0.6, along = (j / 10 - 0.25) * (v.coil * 1.4);
        pts.push(tp.clone().addScaledVector(a1, Math.cos(ang) * v.coil).addScaledVector(a2, Math.sin(ang) * v.coil).addScaledVector(ax, along));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    v.mesh.geometry.dispose();
    v.mesh.geometry = new THREE.TubeGeometry(curve, 70, v.r, 6, false);
    placeThorns(v, curve, S.clutter !== "lean");
  }
  // the whip that misses: lashes out over the lip, cracks past her head and slaps the log
  const wt = t - (T_WHIP - 0.22);
  whipVine.visible = wt > 0 && wt < 1.1 && (escapeAt === null || t < escapeAt);
  if (whipVine.visible) {
    const root = PIT.clone().addScaledVector(away, 1.0).addScaledVector(side, 0.6).setY(-0.5);
    const lash = sm(0, 0.22, wt), snapBack = sm(0.45, 1.1, wt);
    const head = char.position.clone().add(new V(0, 0.7, 0)).addScaledVector(side, 0.35);
    const end = root.clone().lerp(LOG.clone().addScaledVector(side, 0.55).setY(0.45), lash).lerp(root, snapBack);
    const pts = [root]; for (let k = 1; k <= 5; k++) { const s = k / 6; const p = root.clone().lerp(end, s).add(new V(0, Math.sin(Math.PI * s) * (1.6 * lash * (1 - snapBack) + 0.2), 0)).addScaledVector(side, 0.3 * Math.sin(s * 9 + wt * 30) * lash); if (k === 3) p.lerp(head, 0.3 * lash * (1 - snapBack)); pts.push(p); } pts.push(end);
    whipVine.geometry.dispose(); whipVine.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 6, false);
  }
  furrows.forEach((f) => { f.m.visible = t > f.at && (escapeAt === null || f.at < escapeAt || !f.lip); });
}
/* lantern: held, lowered at the rim, flung at the trip, burns on its side, gutters out in the aftermath */
const T_DROP = T_TRIP + 0.05;
let dropFrom = null;
function lanternAt(t) {
  if (t < T_DROP) { const h = wp(R.armR.hand); lantern.position.copy(h).add(new V(0, -0.15, 0)); lantern.rotation.set(0.15 * Math.sin(t * 7), 0, 0.1 * Math.sin(t * 5)); return; }
  if (!dropFrom) { const P = poseBase(T_DROP); applyPose(P, T_DROP); char.updateMatrixWorld(true); dropFrom = wp(R.armR.hand).add(new V(0, -0.15, 0)); }
  const v0 = away.clone().multiplyScalar(1.6).add(new V(0, 2.0, 0)), g = 9.81, y0 = dropFrom.y - 0.11;
  const tl = (v0.y + Math.sqrt(v0.y * v0.y + 2 * g * y0)) / g;
  const tau = t - T_DROP;
  if (tau < tl) { lantern.position.copy(dropFrom).addScaledVector(v0, tau).add(new V(0, -0.5 * g * tau * tau, 0)); lantern.rotation.set(tau * 6, 0, tau * 4); }
  else {
    const land = dropFrom.clone().addScaledVector(v0, tl).setY(0.07);
    const s = 1 - Math.exp(-(tau - tl) * 3);
    lantern.position.copy(land).addScaledVector(away, 0.45 * s);
    lantern.rotation.set(0, awayYaw, Math.PI / 2 + 0.3 * (1 - s));
  }
}
let anchorMat = null;
const _mOff = new THREE.Matrix4().makeRotationX(-0.25).setPosition(0, -0.06, 0.012);
function macheteAt(t) {
  const held = t < T_ANCHOR || (escapeAt !== null && escapeAt < T_ANCHOR);
  if (held) { machete.visible = true; R.armL.hand.updateWorldMatrix(true, false); machete.matrix.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); return; }
  if (!anchorMat) {
    const Pk = poseBase(T_ANCHOR + 0.02); applyPose(Pk, T_ANCHOR + 0.02); char.updateMatrixWorld(true);
    anchorMat = new THREE.Matrix4().multiplyMatrices(R.armL.hand.matrixWorld, _mOff);
    const Pn = pose(t); applyPose(Pn, t); char.updateMatrixWorld(true);
  }
  const popped = t >= T_POP && (escapeAt === null || escapeAt >= T_POP);
  if (!popped) { machete.visible = true; machete.matrix.copy(anchorMat); return; }
  const tau = t - T_POP, p = new V().setFromMatrixPosition(anchorMat).addScaledVector(away, -1.1 * tau).addScaledVector(side, 0.4 * tau).add(new V(0, 1.4 * tau - 4.905 * tau * tau, 0));
  machete.visible = true;
  if (p.y > -3.4) { machete.matrix.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(tau * 11, tau * 2, 0.6 + tau * 5)), new V(1, 1, 1)); return; }
  if (escapeAt !== null) { machete.visible = false; return; }
  if (t < T_STAB - 0.45) { machete.matrix.compose(MACH_REST, new THREE.Quaternion().setFromEuler(new THREE.Euler(2.6, 0.8, 0.5)), new V(1, 1, 1)); return; }   // it beat her down here: handle up out of the pool
  if (t < T_STAB + 0.06) { R.armL.hand.updateWorldMatrix(true, false); machete.matrix.multiplyMatrices(R.armL.hand.matrixWorld, _mOff); return; }
  const q = new THREE.Quaternion().setFromUnitVectors(new V(0, -1, 0), away.clone().negate().add(new V(0, 0.15, 0)).normalize());   // buried to the guard in the wall, quivering with it
  const jitter = 0.04 * Math.exp(-(t - T_STAB) * 2) * Math.sin(t * 40);
  machete.matrix.compose(STAB_PT.clone().addScaledVector(away, 0.2), q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(jitter, 0, jitter))), new V(1, 1, 1));
}
const toothQ = new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), away.clone().negate().add(new V(0, -0.5, 0)).normalize());
function toothAt(t) {
  const broken = t >= T_TOOTH && (escapeAt === null || escapeAt > T_TOOTH);
  if (!broken) { grabTooth.visible = true; grabTooth.matrix.compose(TOOTH_PT, toothQ, new V(1, 1, 1)); return; }
  if (escapeAt !== null && branch === "clawed" && t >= escapeAt) {        // she keeps it: it rides in her right hand
    R.armR.hand.updateWorldMatrix(true, false); grabTooth.visible = true; grabTooth.matrix.multiplyMatrices(R.armR.hand.matrixWorld, new THREE.Matrix4().makeRotationX(1.2).setPosition(0, -0.1, 0.06)); return;
  }
  const hold = escapeAt === null ? sm(T_TOOTH, T_TOOTH + 0.1, t) : 1;
  if (t < T_LUNGE - 0.05) { R.armR.hand.updateWorldMatrix(true, false); grabTooth.visible = true; grabTooth.matrix.multiplyMatrices(R.armR.hand.matrixWorld, new THREE.Matrix4().makeRotationX(1.2).setPosition(0, -0.1, 0.06)); return; }
  const tau = t - (T_LUNGE - 0.05), p0 = wp(R.armR.hand), base = grabTooth.userData.drop || (grabTooth.userData.drop = p0.clone());
  const p = base.clone().addScaledVector(away, 0.9 * tau).add(new V(0, 1.2 * tau - 4.905 * tau * tau, 0));
  if (p.y < 0.06) { p.y = 0.06; }                                          // it lands on the lip and lies there
  grabTooth.visible = true; grabTooth.matrix.compose(p, toothQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.min(tau, 0.6) * 9, 0, Math.min(tau, 0.6) * 4))), new V(1, 1, 1));
}

