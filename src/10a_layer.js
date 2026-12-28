/* ---------- the performance layer: planted feet, hand contacts, gaze, breath, struggle noise, seamless segment joins ----------
   pose(t) = poseRaw(t) (the keyed segments in 10_pose.js) → blendJumps → animLayer. Still a pure function of scene time.
   New P fields (all optional; 11_apply_pose.js may ignore them, legIKPass below consumes them after applyPose):
     P.spineY, P.spineZ    spine yaw / side-bend relative to the pelvis (shoulders counter-rotating the hips)
     P.ikFootL, P.ikFootR  { p: world ankle (foot-bone origin) target, w: 0..1, hint: world knee direction,
                             yaw, pitch: world foot orientation (pitch > 0 toes down), flat: 0..1 how much of that orientation to take }
     P.ground              true while she stands on the clearing floor: legIKPass keeps soles out of the dirt */
const FOOT_Y = 0.059, LEG_UP = 0.42 * PROP.leg, LEG_LO = 0.42 * PROP.leg, LEG_MAX = 0.83 * PROP.leg, _Y = new V(0, 1, 0);
/* round 11: the legs are PROP.leg longer than the poses were keyed for; standing on the clearing floor the hips ride up by the difference
   (all of it once she is upright, none lying down or kneeling low; eased out toward the pit's rim), so her knees bend as they were keyed */
const LEG_DL = (LEG_UP + LEG_LO) - 0.84;
const legLift = (P) => LEG_DL * sm(0.42, 0.8, P.hip.y) * sm(RIM + 0.1, RIM + 0.45, Math.hypot(P.hip.x - PIT.x, P.hip.z - PIT.z));
const rightOf = (yaw) => new V(Math.cos(yaw), 0, -Math.sin(yaw)), fwdOf = (yaw) => new V(Math.sin(yaw), 0, Math.cos(yaw));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _eu = new THREE.Euler(0, 0, 0, "YXZ"), _lqa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const bodyQ = (P, q = new THREE.Quaternion()) => q.setFromEuler(_eu.set(P.pitch, P.yaw, P.roll, "YXZ"));
/* forward kinematics of a leg straight from P (no rig): i = 0 left, 1 right */
function fkLeg(P, i) {
  const q = bodyQ(P).multiply(_lqa.setFromAxisAngle(_Y, P.twist || 0));
  const hipJ = new V((i ? 1 : -1) * 0.088, -0.04, 0).applyQuaternion(q).add(P.hip);
  q.multiply(_qb.setFromAxisAngle(new V(1, 0, 0), i ? P.rHip : P.lHip));
  const knee = new V(0, -LEG_UP, 0).applyQuaternion(q).add(hipJ);
  q.multiply(_qb.setFromAxisAngle(new V(1, 0, 0), i ? P.rKnee : P.lKnee));
  return { hipJ, knee, ankle: new V(0, -LEG_LO, 0).applyQuaternion(q).add(knee) };
}
/* feet pinned where a keyed pose puts them (cached: the keyed pose is a pure function of time) */
const _pinC = new Map();
function pinsAt(tRef) {
  if (_pinC.has(tRef)) return _pinC.get(tRef);
  const P = poseBase(tRef), r = [0, 1].map((i) => { const a = fkLeg(P, i).ankle; a.y = Math.max(a.y, FOOT_Y); return a; });
  r.yaw = P.yaw; _pinC.set(tRef, r); return r;
}
/* ---- stepping: heel strikes on a clock, each foot planted exactly where the hips will pass over it at mid-stance ----
   g: { t0 (a left heel strike), Tc (cycle = two steps), sw (swing fraction), hipAt(t), yawAt(t), width, lift, roll (heel/toe roll scale),
        start: [pL, pR] + tStart (feet stay here until the hips move), end: [pL, pR] + tEnd (feet end here) } */
function toePivot(p, yaw, th) { const f = fwdOf(yaw), c = Math.cos(th), s = Math.sin(th); return p.clone().addScaledVector(f, 0.16 + (-0.16 * c + 0.059 * s)).setY(p.y - FOOT_Y + 0.16 * s + 0.059 * c); }
function heelPivot(p, yaw, th) { const f = fwdOf(yaw), c = Math.cos(-th), s = Math.sin(-th); return p.clone().addScaledVector(f, -0.07 + (0.07 * c - 0.059 * s)).setY(p.y - FOOT_Y + 0.07 * s + 0.059 * c); }
function gaitFoot(g, i, t) {
  const off = i * 0.5, c = (t - g.t0) / g.Tc + g.sw - off, n = Math.floor(c), f = c - n;
  const plant = (k) => {
    const tm = g.t0 + (k + (1 + g.sw) / 2 - g.sw + off) * g.Tc;
    if (g.start && g.t0 + (k + off) * g.Tc < g.tStart) return { p: g.start[i].clone(), yaw: g.start.yaw };
    if (g.end && tm > g.tEnd) return { p: g.end[i].clone(), yaw: g.end.yaw };
    const yaw = g.yawAt(tm), p = g.hipAt(tm).addScaledVector(rightOf(yaw), (i ? 1 : -1) * g.width); return { p: p.setY(FOOT_Y + logTop(p.x, p.z)), yaw };   // a step that lands on the log lands on top of it
  };
  const ra = (A, B) => clamp(A.p.distanceTo(B.p) / 0.4, 0, 1) * (g.roll ?? 1);
  const TOE = 0.55, HEEL = -0.28;
  if (f < g.sw) {                                                          // swing: toe-off → heel strike, lifted over the ground
    const A = plant(n - 1), B = plant(n), q = f / g.sw, e = q * q * q * (q * (q * 6 - 15) + 10), k = ra(A, B);
    const a0 = toePivot(A.p, A.yaw, TOE * k), a1 = heelPivot(B.p, B.yaw, HEEL * k), p = a0.lerp(a1, e);
    p.y += g.lift * k * Math.sin(Math.PI * Math.pow(q, 0.8)); p.y = Math.max(p.y, FOOT_Y + logTop(p.x, p.z, 0.08));   // the swing clears the log
    return { p, yaw: A.yaw + wrapA(B.yaw - A.yaw) * e, pitch: lerp(TOE, HEEL, sm(0.1, 0.85, q)) * k, swing: 1 - Math.abs(2 * q - 1) };
  }
  const B = plant(n), q = (f - g.sw) / (1 - g.sw), kin = ra(plant(n - 1), B), kout = ra(B, plant(n + 1));
  const pitch = HEEL * kin * (1 - sm(0, 0.22, q)) + TOE * kout * sm(0.62, 1, q);
  return { p: pitch < 0 ? heelPivot(B.p, B.yaw, pitch) : toePivot(B.p, B.yaw, pitch), yaw: B.yaw, pitch, swing: 0 };
}
const walkGait = () => walkGait.g || (walkGait.g = { t0: WALK_T0, Tc: WALK_TC, sw: 0.38, hipAt: walkHip, yawAt: () => Math.atan2(WALK_DIR.x, WALK_DIR.z), width: 0.095, lift: 0.1,
  end: Object.assign([-1, 1].map((s) => G1.clone().addScaledVector(rightOf(Math.atan2(WALK_DIR.x, WALK_DIR.z)), s * 0.11).setY(FOOT_Y)), { yaw: Math.atan2(WALK_DIR.x, WALK_DIR.z) }), tEnd: WALK_TS - 0.12 });
const creepYaw = (t) => lerp(gearYaw, plantYaw, sm(T_SEE - 0.1, T_SEE + 0.5, t));
const creepGait = () => creepGait.g || (creepGait.g = { t0: CREEP_T0, Tc: CREEP_TC, sw: 0.4, hipAt: creepHip, yawAt: creepYaw, width: 0.1, lift: 0.07, roll: 0.6,
  start: pinsAt(T_GEAR + 0.9), tStart: T_SEE + 0.3, end: pinsAt(T_KNEEL + 0.6), tEnd: T_KNEEL - 0.12 });
const runGait = () => runGait.g || (runGait.g = { t0: RUN_T0, Tc: RUN_TC, sw: 0.6, hipAt: fleeHip, yawAt: () => awayYaw, width: 0.075, lift: 0.17,
  start: scramblePins(), tStart: T_FLEE + 0.02 });
/* scrambling up: she scoots her feet in toward her hips (staggered, the push-off foot back) and drives up off them into the first stride */
function scramblePins() { if (scramblePins.r) return scramblePins.r; const P = poseBase(T_SCRAMBLE + 0.3), r = rightOf(P.yaw), f = fwdOf(P.yaw), fk = pinsAt(T_SCRAMBLE - 0.3);
  return (scramblePins.r = Object.assign([-1, 1].map((sg, i) => P.hip.clone().addScaledVector(r, sg * 0.12).addScaledVector(f, sg < 0 ? 0.06 : -0.12).lerp(fk[i], 0.35).setY(FOOT_Y)), { yaw: P.yaw })); }
let _escG = null, _escGk = null;
const escGait = () => { const k = escapeAt + branch; if (_escGk !== k) { _escGk = k; const A2 = escA2();
  _escG = { t0: escapeAt + 1.4, Tc: RUN_TC, sw: 0.6, hipAt: (tt) => escRunHip(A2, tt - escapeAt - 1.4), yawAt: () => awayYaw, width: 0.075, lift: 0.16, tStart: escapeAt + 1.42 };
  _escG.start = Object.assign([-1, 1].map((sg) => A2.clone().addScaledVector(away, -0.12 + 0.1 * sg).addScaledVector(rightOf(awayYaw), sg * 0.1).setY(FOOT_Y)), { yaw: awayYaw });   // she comes up onto her feet under her hips
  const endH = escRunHip(A2, 2.6); _escG.end = Object.assign([-1, 1].map((s) => endH.clone().addScaledVector(rightOf(awayYaw), s * 0.11).setY(FOOT_Y)), { yaw: awayYaw }); _escG.tEnd = escapeAt + 1.4 + 2.2; }
  return _escG; };
function setFoot(P, i, f, w, flat = 1) { const ik = { p: f.p, w, hint: fwdOf(P.yaw), yaw: f.yaw, pitch: f.pitch || 0, flat, pin: f.pin || 0 }; if (i) P.ikFootR = ik; else P.ikFootL = ik; }
/* the hips can only be as high as the planted legs reach: this is what makes the walk bob and settle into each step */
function hipReach(P, feet, k = 0.035, wt = 1) {
  const r = rightOf(P.yaw); let m = Infinity;
  feet.forEach((f, i) => { if (!f) return; const hj = P.hip.clone().addScaledVector(r, (i ? 1 : -1) * 0.088); const d = Math.hypot(hj.x - f.p.x, hj.z - f.p.z);
    if (d > LEG_MAX * 0.97) return;                                        // a foot she is already stepping off: no hold on the hips
    m = Math.min(m, f.p.y + 0.04 + Math.sqrt(Math.max(0, LEG_MAX * LEG_MAX - d * d))); });
  if (m === Infinity) return;
  const a = P.hip.y, h = clamp(0.5 + 0.5 * (m - a) / k, 0, 1); P.hip.y = lerp(a, lerp(m, a, h) - k * h * (1 - h), wt);   // smooth min
}
function feetLayer(P, t) {
  if (escapeAt !== null && t >= escapeAt) {
    const tau = t - escapeAt;
    if (branch === "escaped" && tau >= 1.2) { const w = sm(1.2, 1.45, tau), g = escGait(), F2 = [0, 1].map((i) => gaitFoot(g, i, Math.max(t, escapeAt + 1.4))); F2.forEach((f, i) => setFoot(P, i, f, w)); hipReach(P, F2, 0.05, w); }
    return;
  }
  if (t < T_GEAR + 0.6) {                                                  // the walk in, then a settling step into the crouch by the pack
    const g = walkGait(), F2 = [0, 1].map((i) => gaitFoot(g, i, t));
    if (t > T_GEAR - 0.1) { const pins = pinsAt(T_GEAR + 0.9);
      F2.forEach((f, i) => { const u = sm(T_GEAR - 0.05 + 0.18 * i, T_GEAR + 0.28 + 0.18 * i, t); f.p = f.p.clone().lerp(pins[i], u); f.p.y += 0.07 * Math.sin(Math.PI * u); f.yaw = lerp(f.yaw, pins.yaw, u); f.pitch *= 1 - u; f.flat = 1 - u; f.pin = u; }); }
    F2.forEach((f, i) => setFoot(P, i, f, 1, f.flat ?? 1)); hipReach(P, F2, 0.035, 1 - sm(T_GEAR - 0.15, T_GEAR + 0.05, t));
    return;
  }
  if (t < T_SEE + 0.2) { const pins = pinsAt(T_GEAR + 0.9); pins.forEach((p, i) => setFoot(P, i, { p, yaw: pins.yaw, pin: 1 }, 1, 0)); return; }
  if (t < T_BURST) {                                                       // up, turn, creep to the hole, kneel
    const g = creepGait(), F2 = [0, 1].map((i) => gaitFoot(g, i, t)); const flat = sm(T_SEE + 0.2, T_SEE + 0.5, t) * (1 - sm(T_KNEEL - 0.15, T_KNEEL + 0.3, t));
    F2.forEach((f, i) => setFoot(P, i, f, 1, flat)); hipReach(P, F2, 0.035, sm(T_SEE + 0.3, T_SEE + 0.6, t) * (1 - sm(T_KNEEL - 0.2, T_KNEEL, t))); return;
  }
  if (t < T_FLEE + 0.2) {                                                  // thrown off her feet, then scrambling up into the run
    const w = 1 - sm(T_BURST, T_BURST + 0.15, t), pins = pinsAt(T_KNEEL + 0.6);
    if (w > 0) pins.forEach((p, i) => setFoot(P, i, { p, yaw: pins.yaw }, w, 0));
    const wr = sm(T_SCRAMBLE - 0.32, T_SCRAMBLE - 0.12, t);
    if (wr > 0) { const g = runGait(), F2 = [0, 1].map((i) => gaitFoot(g, i, Math.max(t, T_FLEE)));
      F2.forEach((f, i) => { const u = sm(T_SCRAMBLE - 0.3 + 0.08 * i, T_SCRAMBLE + 0.18 + 0.08 * i, t), fk = pinsAt(T_SCRAMBLE - 0.3)[i];
        if (u < 1) f.p = fk.clone().lerp(f.p, u).add(new V(0, 0.12 * Math.sin(Math.PI * u), 0));
        if (EASE21 && u > 0 && u < 1) f.p.addScaledVector(rightOf(P.yaw), (i ? 0.24 : -0.24) * Math.pow(Math.sin(Math.PI * u), 2));   // (open21: the foot swings out to its own side on its way back under her: the straight path went through her pelvis (0.09 m from the hip joint) and the leg turned 120 deg in a frame)
        setFoot(P, i, f, wr, sm(T_SCRAMBLE - 0.1, T_SCRAMBLE + 0.2, t));
      });
      if (EASE21) { let lift = 0; for (const f of [P.ikFootL, P.ikFootR]) { if (!f) continue; const h = Math.hypot(f.p.x - P.hip.x, f.p.z - P.hip.z), need = 0.2 - (P.hip.y - f.p.y); if (need > 0) lift = Math.max(lift, need * sm(0.55, 0.16, h)); }
        P.hip.y += lift * wr;
        const rr = rightOf(P.yaw); [P.ikFootL, P.ikFootR].forEach((f, i) => { if (!f) return; const ax = f.p.clone().sub(P.hip).addScaledVector(rr, (i ? -1 : 1) * 0.088); if (ax.lengthSq() > 1e-4) f.hint = ax.cross(rr).normalize(); }); }   // (and the knee's hint is ACROSS the leg, in her own fore-and-aft plane: up while the leg runs forward (thrown on her back), forward once it runs down. A fixed hint lay along the leg at one moment or another and the leg spun round it)   // (open21: a foot drawn in beside her pelvis at its own height folds the leg to nothing and it spins (80-120 deg a frame): her hips ride up over a foot that comes in under them)
      hipReach(P, F2, 0.05, sm(T_SCRAMBLE + 0.25, T_SCRAMBLE + 0.4, t)); }
    return;
  }
  if (t < T_TRIP + 0.14) {                                                 // the run, the vault
    const g = runGait(), F2 = [0, 1].map((i) => gaitFoot(g, i, t));
    const vault = sm(T_LOG - 0.26, T_LOG - 0.08, t) * (1 - sm(T_LOG + 0.06, T_LOG + 0.3, t)), w = (1 - vault) * (1 - sm(T_TRIP - 0.04, T_TRIP + 0.14, t));
    F2.forEach((f, i) => setFoot(P, i, f, w)); hipReach(P, F2, 0.05, w);
  }
}
/* ---- hands: brace the fall, then claw at the dirt as she is hauled backwards (each hand digs in, is dragged, tears free and reaches again) ---- */
const CLAW_T0 = T_TRIP + 0.62, CLAW_TC = 0.5;
const groundHip0 = (x) => groundHip(x);
function clawHand(i, t) {
  // (open21: after the taunt the clawing's cycle is the one it had without the taunt (tc); un() takes a time on that clock back to the scene's for where her hips were)
  const cut = PHASE21 && OPEN_X > 0 && t >= T_TAUNT1, tc = cut ? t - OPEN_X : t, un = (x) => (cut && x >= T_TAUNT ? x + OPEN_X : x), groundHip = (x) => groundHip0(un(x));
  const off = i * 0.5, c = (tc - CLAW_T0) / CLAW_TC - off, n = Math.floor(c), f = c - n, fw = fwdOf(awayYaw), sd = rightOf(awayYaw);
  const plantAt = (k) => { const tp = CLAW_T0 + (k + off) * CLAW_TC, h = groundHip(Math.max(tp, T_TRIP + 0.45));
    const p = h.addScaledVector(fw, 0.98 + 0.08 * hash(k, 70 + i)).addScaledVector(sd, (i ? 1 : -1) * (0.24 + 0.06 * hash(k, 72 + i)));
    const r = Math.hypot(p.x - PIT.x, p.z - PIT.z); if (r < RIM + 0.12) p.sub(PIT).setY(0).multiplyScalar((RIM + 0.12) / r).add(PIT);
    return { p: p.setY(0.035), tp }; };
  const drag = (k, tt) => { const A = plantAt(k); return A.p.clone().add(groundHip(tt).sub(groundHip(A.tp)).multiplyScalar(0.82)).setY(0.03); };
  if (f < 0.62) return drag(n, tc);                                         // dug in, dragged: the furrow
  const q = (f - 0.62) / 0.38, a = drag(n, CLAW_T0 + (n + off + 0.62) * CLAW_TC), b = plantAt(n + 1).p, e = sm(0, 1, q);
  return a.lerp(b, e).add(new V(0, 0.16 * Math.sin(Math.PI * q), 0));
}
function hangGripR() { if (hangGripR.r === undefined) { const P = poseBase(T_HANG + 0.03); hangGripR.r = P.ikR && P.ikR.p ? P.ikR.p.clone() : null; } return hangGripR.r; }
function handLayer(P, t) {
  let fade = 1;
  if (escapeAt !== null && t >= escapeAt) { fade = 1 - sm(escapeAt, escapeAt + 0.25, t); if (fade <= 0) return; t = escapeAt; }
  if (t < T_TRIP + 0.25 || t > T_HANG) return;
  const brace = sm(T_TRIP + 0.3, T_TRIP + 0.43, t) * (1 - sm(T_TRIP + 0.62, T_TRIP + 0.85, t)), claw = sm(T_TRIP + 0.55, T_TRIP + 0.75, t) * (1 - sm(T_HANG - 0.35, T_HANG - 0.1, t));
  const h = groundHip(T_TRIP + 0.45), fw = fwdOf(awayYaw), sd = rightOf(awayYaw);
  const sw = sm(T_SLASH - 0.45, T_SLASH - 0.3, t) * (1 - sm(T_SLASH + 0.15, T_SLASH + 0.4, t)), wrist = sm(T_WRIST - 0.05, T_WRIST + 0.05, t) * (1 - sm(T_ANCHOR - 0.35, T_ANCHOR - 0.2, t));
  for (const i of [0, 1]) {
    let w = Math.max(brace, claw) * fade; if (i === 0) w *= (1 - sw) * (1 - wrist);
    const hk = HACK21 ? sm(0.05, 0.55, tauntW(t) - T_TAUNT) * (1 - sm(OPEN_X0 - 0.34, OPEN_X0 - 0.04, tauntW(t) - T_TAUNT)) : 0;   // (open21, the hack: the pose's own IK has her blade arm (it comes in as P.ikL and outweighs the clawing below))
    if (w <= 0 && !(EASE21 && i === 1 && t > T_HANG - 0.24 && fade >= 1)) continue;
    const bp = h.clone().addScaledVector(fw, 0.82).addScaledVector(sd, (i ? 1 : -1) * 0.3).setY(0.03);
    const p = claw > 0 ? clawHand(i, t).lerp(bp, brace / Math.max(brace + claw, 1e-3)) : bp;
    if (hk > 0 && i === 1) p.lerp(groundHip(t).addScaledVector(fw, 0.6).addScaledVector(sd, 0.26).setY(0.04), hk);   // (her right forearm is the prop she lies on: planted, not clawing)
    const hint = sd.clone().multiplyScalar(i ? 0.8 : -0.8).add(new V(0, 0.9, 0)).addScaledVector(fw, -0.3);
    const ex = i ? P.ikR : P.ikL, ew = ex ? ex.w : 0, ik = { p, w: w * (1 - ew), hint };
    if (ex && ew > 0) ik.p = p.clone().lerp(ex.p, ew), ik.w = Math.max(w, ew), ik.hint = ex.hint;
    ik.p = ik.p.clone(); ik.p.y = Math.max(ik.p.y, logTop(ik.p.x, ik.p.z, 0.03) + 0.03);
    if (EASE21 && i === 1 && t > T_HANG - 0.24) { const G = hangGripR(); if (G) { const k = sm(T_HANG - 0.24, T_HANG - 0.13, t);   // (open21: between the last claw letting go and the grip on the lip taking hold her right hand fell back to its keyed pose and went THROUGH the lip, low (25 mm inside it at T_HANG - 0.1, clip_check): it is carried up over the lip and down onto its grip)
      ik.p.lerp(G.clone().add(new V(0, 0.16 * (1 - sm(T_HANG - 0.09, T_HANG, t)), 0)), k); ik.w = Math.max(ik.w, k); } }
    if (i) P.ikR = ik; else P.ikL = ik;
  }
}
/* ---- gaze: she looks at what matters, the head leading and the shoulders following a little ---- */
const POI = () => POI.l || (POI.l = [
  [-1, 0, 2.5, 2.8, (t) => walkHip(t).addScaledVector(WALK_DIR, 4).addScaledVector(rightOf(walkYaw), 1.4 * afbm(t * 0.35, 81)).setY(1.1 + 0.4 * afbm(t * 0.3, 82)), 0.55],
  [T_SWIPE1 - 0.35, T_SWIPE1 - 0.15, T_SWIPE1 + 0.2, T_SWIPE1 + 0.45, (t) => walkHip(T_SWIPE1).addScaledVector(WALK_DIR, 0.9).addScaledVector(rightOf(walkYaw), -0.35).setY(0.7), 0.8],
  [T_SWIPE2 - 0.35, T_SWIPE2 - 0.15, T_SWIPE2 + 0.2, T_SWIPE2 + 0.45, (t) => walkHip(T_SWIPE2).addScaledVector(WALK_DIR, 0.9).addScaledVector(rightOf(walkYaw), -0.35).setY(0.7), 0.8],
  [T_GEAR + (EASE21 ? 0.25 : -0.1), T_GEAR + (EASE21 ? 0.55 : 0.3), T_SEE - 0.45, T_SEE - 0.25, () => GEAR.clone().setY(0.12), 0.9],   // (open21: the look begins once her turn has brought the pack round in front of her: begun at T_GEAR - 0.1 the pack passed BEHIND her in the turn and her head whipped from one shoulder to the other, 43 deg a frame)
  [T_SEE - 0.4, T_SEE - 0.15, T_KNEEL + 0.2, T_KNEEL + 0.5, () => PIT.clone().addScaledVector(away, 0.8).setY(0.05), 0.85],
  [T_KNEEL + 0.3, T_KNEEL + 0.6, T_BURST - 0.05, T_BURST + 0.02, () => PIT.clone().addScaledVector(away, RIM - 0.1).setY(0.0), 0.8],
  [T_BURST + 0.02, T_BURST + 0.1, T_SCRAMBLE + 0.15, T_FLEE - 0.05, () => PIT.clone().setY(1.3), 0.9],
  [T_FLEE + 0.04, T_FLEE + 0.13, T_FLEE + 0.26, T_FLEE + 0.36, () => PIT.clone().setY(0.6), 0.85],   // a glance back over her shoulder
  [T_WRIST - 0.1, T_WRIST + 0.05, T_WRIST + 0.3, T_WRIST + 0.5, (t) => groundHip(t).addScaledVector(fwdOf(awayYaw), 1.2).addScaledVector(rightOf(awayYaw), -0.25).setY(0.1), 0.6],
  [T_ANCHOR - 0.35, T_ANCHOR - 0.2, T_ANCHOR + 0.25, T_ANCHOR + 0.45, () => ANCHOR.clone(), 0.7],
  [T_YANK + 0.0, T_YANK + 0.12, T_TOOTH + 0.1, T_TOOTH + 0.25, () => TOOTH_PT.clone(), 0.75],
]);
const _lq = new THREE.Quaternion(), _lq2 = new THREE.Quaternion(), _lE = new THREE.Euler();
function lookLayer(P, t) {
  let fade = 1, tt = t;
  if (escapeAt !== null && t >= escapeAt) { fade = 1 - sm(escapeAt, escapeAt + 0.25, t); if (fade <= 0) return; tt = escapeAt; }   // whatever she was looking at lets go of her over a quarter second
  for (const [a, b, c, d, fn, wMax] of POI()) {
    let w = sm(a, b, tt) * (1 - sm(c, d, tt)) * wMax * fade; if (w <= 0) continue;
    const tgt = fn(tt), q = bodyQ(P, _lq).multiply(_lq2.setFromAxisAngle(_Y, P.twist || 0));
    const qs = _lq2.setFromEuler(_lE.set(P.spine, P.spineY || 0, P.spineZ || 0)); q.multiply(qs);
    const head = new V(0, 0.15, 0).applyQuaternion(bodyQ(P, new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(_Y, P.twist || 0))).add(P.hip).add(new V(0, 0.57, 0).applyQuaternion(q));
    const dl = tgt.sub(head).normalize().applyQuaternion(q.invert());
    let yaw = Math.atan2(dl.x, dl.z), pitch = Math.atan2(-dl.y, Math.hypot(dl.x, dl.z));
    const wb = w * (1 - sm(2.1, 2.7, Math.abs(yaw)));                    // straight behind her: don't flip-flop, just let go
    const over = clamp(Math.abs(yaw) - 0.9, 0, 0.7) * Math.sign(yaw); yaw = clamp(yaw, -0.9, 0.9); pitch = clamp(pitch, -0.6, 0.75);
    w = wb; P.headY = lerp(P.headY, yaw, w); P.headX = lerp(P.headX, pitch, w * 0.8); P.spineY = (P.spineY || 0) + 0.6 * over * w;
  }
}
/* ---- breath and struggle: never a loop. Calm breathing at rest, panting when spent, layered noise on everything when she fights ---- */
function lifeLayer(P, t) {
  t = CSHOT_X > 0 && (FIX18 ? t >= T_EXIT + 0.15 : t > T_EXIT + 0.15) ? t - CSHOT_X : t;   // (r18 sph18 7b: the noise on the clock it had before the cardia's added shot: see 10_pose tq)
  const px = openPhX(t), tr = gPh(t), tq = px < 1 ? openPh(t) : tr, mixq = px > 0 && px < 1 && tq !== tr;   // (open21: in the opening, the clock without the opening's inserts (01_core); a 0.3 s cross-fade to the scene clock as the throat takes her)
  const ex = clamp(Math.max(P.flail, 0.7 * P.fear), 0, 1), br0 = lerp(Math.sin(tq * 1.9), Math.sin(tq * 8.5), ex), br = mixq ? lerp(br0, lerp(Math.sin(tr * 1.9), Math.sin(tr * 8.5), ex), px) : br0;
  P.spine += 0.022 * br * (1 + ex); P.headX -= 0.014 * br; P.lSh[1] += 0.012 * br; P.rSh[1] -= 0.012 * br;
  if (ex > 0.5) P.mouth = Math.max(P.mouth, 0.25 * (ex - 0.5) * 2 * (0.5 + 0.5 * br));
  const a = clamp(P.flail, 0, 1.2) * clamp(P.fear, 0, 1), calm = 1 - clamp(P.fear * 2, 0, 1);
  const N = mixq ? (f, s) => lerp(afbm(tq * f, s), afbm(tr * f, s), px) : (f, s) => afbm(tq * f, s);
  P.lSh[0] += 0.16 * a * N(3.1, 101); P.lSh[1] += 0.08 * a * N(2.7, 102); P.rSh[0] += 0.16 * a * N(3.3, 103); P.rSh[1] += 0.08 * a * N(2.9, 104);
  P.lEl = Math.min(-0.02, P.lEl + 0.22 * a * N(3.7, 105)); P.rEl = Math.min(-0.02, P.rEl + 0.22 * a * N(3.5, 106));
  P.lHip += 0.1 * a * N(2.4, 107); P.rHip += 0.1 * a * N(2.6, 108); P.lKnee = Math.max(0, P.lKnee + 0.14 * a * N(2.8, 109)); P.rKnee = Math.max(0, P.rKnee + 0.14 * a * N(3.0, 110));
  P.headY += 0.1 * a * N(1.9, 111) + 0.04 * calm * N(0.45, 112); P.headX += 0.06 * a * N(2.2, 113) + 0.025 * calm * N(0.5, 114); P.headZ += 0.05 * a * N(1.7, 115) + 0.03 * calm * N(0.4, 116);
  P.spine += 0.04 * a * N(1.6, 117); P.spineZ = (P.spineZ || 0) + 0.05 * a * N(1.3, 118);
}
/* ---- seamless joins: a jump between two keyed segments is measured once and decays away after the boundary (inertial blending) ---- */
const JOINS = [T_WALK, T_SEE, T_KNEEL, T_BURST, T_FLEE, T_TRIP, T_PRONE, T_EDGE, T_HANG, T_IN - 0.4, T_THROAT + 0.45, T_FALL], JOIN_W = 0.2;
const NUMF = ["pitch", "yaw", "roll", "spine", "spineY", "spineZ", "headX", "headY", "headZ", "ear", "fear", "mouth", "squint", "lEl", "rEl", "lHip", "rHip", "lKnee", "rKnee", "tailBase", "flail", "twist", "crouchKnee"];
const _joinC = new Map();
function poseDelta(A, B) { const d = { hip: A.hip.clone().sub(B.hip), lSh: [A.lSh[0] - B.lSh[0], A.lSh[1] - B.lSh[1]], rSh: [A.rSh[0] - B.rSh[0], A.rSh[1] - B.rSh[1]] };
  for (const k of NUMF) d[k] = k === "yaw" ? wrapA((A[k] || 0) - (B[k] || 0)) : (A[k] || 0) - (B[k] || 0); return d; }
function addDelta(P, d, w) { P.hip.addScaledVector(d.hip, w); P.lSh = [P.lSh[0] + d.lSh[0] * w, P.lSh[1] + d.lSh[1] * w]; P.rSh = [P.rSh[0] + d.rSh[0] * w, P.rSh[1] + d.rSh[1] * w]; for (const k of NUMF) P[k] = (P[k] || 0) + d[k] * w; }
function blendJumps(P, t) {
  const esc = escapeAt !== null;
  for (const Tb of JOINS) {
    if (t < Tb || t >= Tb + JOIN_W || (esc && Tb >= escapeAt)) continue;
    let d = _joinC.get(Tb); if (!d) { d = poseDelta(poseBase(Tb - 1e-4), poseBase(Tb + 1e-4)); _joinC.set(Tb, d); }
    addDelta(P, d, 1 - sm(Tb, Tb + JOIN_W, t));
  }
  if (esc && t >= escapeAt && t < escapeAt + JOIN_W) {
    const key = "esc" + escapeAt + branch; let d = _joinC.get(key);
    if (!d) { d = poseDelta(poseBase(escapeAt), poseRaw(escapeAt + 1e-4)); _joinC.set(key, d); }
    addDelta(P, d, 1 - sm(escapeAt, escapeAt + JOIN_W, t));
  }
  const e2 = esc ? escapeAt + 1.4 : -1;                                    // escaped: the scramble up into the run
  if (esc && branch === "escaped" && t >= e2 && t < e2 + 0.3) {
    const key = "esc2" + escapeAt; let d = _joinC.get(key);
    if (!d) { d = poseDelta(poseRaw(e2 - 1e-4), poseRaw(e2 + 1e-4)); _joinC.set(key, d); }
    addDelta(P, d, 1 - sm(e2, e2 + 0.3, t));
  }
}
/* ---- the log: she is hauled feet-first back over the log she vaulted. Her body rides up over it (hips, then a tilt as the chest and
   head bump across), the legs lift over it first; the clawing hands catch on its top. LOG_R / logTop(x, z) are also the rope + prop collider. ---- */
const LOG_R = 0.205, LOG_HALF = 1.3;
function logTop(x, z, extra = 0, soft = 0) {                                          // smoothed: a body being dragged rides up the side, it doesn't teleport onto it
  const dx = x - LOG.x, dz = z - LOG.z, s = dx * away.x + dz * away.z, l = dx * side.x + dz * side.z, w = LOG_R + extra + 0.12 + soft;
  if (Math.abs(l) > LOG_HALF + 0.05 || Math.abs(s) > w) return 0;
  return (0.2 + LOG_R) * (1 - sm(0, w, Math.abs(s))) * (1 - sm(LOG_HALF - 0.1, LOG_HALF + 0.05, Math.abs(l)));
}
const _logSamp = [[-0.86, 0.05, 0.06, 0.25], [-0.43, 0.07, 0.09, 0.25], [0, 0.12, 0.2, 0.05], [0.4, 0.14, 0.2, 0.1], [0.72, 0.1, 0.25, 0.1]];   // along the body (+ = toward her head), radius, rest height, extra softening
function logLayer(P, t) {
  const crawl = escapeAt !== null && branch === "escaped";                 // breaking free before the lip: she crawls off over the log too
  if (t < T_TRIP + 0.3 || (escapeAt === null && t >= T_EDGE + 0.3) || (escapeAt !== null && t >= escapeAt + (crawl ? 1.4 : 0.4))) return;
  const fade = escapeAt === null ? 1 : crawl ? 1 - sm(escapeAt + 0.8, escapeAt + 1.4, t) : 1 - sm(escapeAt + 0.15, escapeAt + 0.4, t);
  const fw = fwdOf(P.yaw), sd = rightOf(P.yaw), L = _logSamp.map(([o, r, y0, soft]) => {
    let m = 0; for (const lat of [-0.12, 0, 0.12]) { const x = P.hip.x + fw.x * o + sd.x * lat, z = P.hip.z + fw.z * o + sd.z * lat; m = Math.max(m, logTop(x, z, r, soft)); }
    return Math.max(0, m + r - y0) * fade; });
  if (Math.max(...L) <= 0) return;
  const [lf, lk, lh, lc, lhd] = L, smax = (a, b, k = 0.06) => { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return lerp(b, a, h) + k * h * (1 - h); };
  const Lh = smax(lh, smax(0.55 * lc, 0.45 * lk));
  const mF = smax((lc - Lh) / 0.4, (lhd - Lh) / 0.72, 0.15), mB = smax((lk - Lh) / 0.43, (lf - Lh) / 0.86, 0.15);
  P.hip.y += Lh; P.pitch -= clamp(Math.atan(mF) * 0.8, -0.6, 0.6);         // chest up over the log (or down off it): the head end rises
  const leg = clamp(Math.atan(mB) + 0.8 * Math.atan(mF), -0.7, 0.6);       // legs follow the log, not the torso tilt (undo the pitch change, then lie along the bump)
  P.lHip += leg; P.rHip += leg;
  const kf = Math.max(0, (lf - (Lh + mB * 0.86)) / 0.43); P.lKnee += 0.7 * Math.atan(kf); P.rKnee += 0.7 * Math.atan(kf);
  P.spine -= 0.25 * Math.atan(Math.max(0, mF));
}
/* ---- follow-through and overlap: nothing in her starts or stops at once. The chest trails the hips, the head trails the chest, the arms
   are left behind by every lurch and carry on after every stop. Measured from the keyed pose a few frames back (finite differences of a
   pure function of time are a pure function of time), clamped, and eased right down inside the creature where there is no room to swing. ---- */
const OV_D = 0.07, _ovQ = new THREE.Quaternion(), _ovA = new V(), _ovB = new V();
const poseCore = (t) => { const P = poseRaw(t); blendJumps(P, t); return P; };
function overlapLayer(P, t) {
  if (reduceMotion) return;
  const A = poseCore(t - OV_D), B = poseCore(t - 2 * OV_D), d = OV_D;
  const g = (escapeAt === null && t > T_SNAP ? 0.35 : 1) * (1 - 0.5 * sm(T_HANG - 0.2, T_HANG + 0.2, t) * (escapeAt === null ? 1 : 0)), cl = (x, lo, hi) => { const lim = x < 0 ? -lo : hi; return lim * Math.tanh(x * g / lim); };   // soft limits: it saturates, it never snaps
  const wp0 = (P.pitch - A.pitch) / d, wp1 = (A.pitch - B.pitch) / d, wy0 = wrapA(P.yaw - A.yaw) / d, wy1 = wrapA(A.yaw - B.yaw) / d, wr0 = (P.roll - A.roll) / d, wr1 = (A.roll - B.roll) / d;
  const al = _ovA.copy(P.hip).sub(A.hip).sub(_ovB.copy(A.hip).sub(B.hip)).multiplyScalar(1 / (d * d)).applyQuaternion(bodyQ(P, _ovQ).invert());   // hip acceleration in her own frame: x her side, y up her spine, z out of her chest
  P.spine -= cl(0.03 * wp0, -0.2, 0.2); P.headX -= cl(0.045 * wp1, -0.28, 0.28);
  P.spineY = (P.spineY || 0) - cl(0.03 * wy0, -0.2, 0.2); P.headY -= cl(0.045 * wy1, -0.3, 0.3);
  P.spineZ = (P.spineZ || 0) - cl(0.03 * wr0, -0.16, 0.16); P.headZ -= cl(0.04 * wr1, -0.22, 0.22);
  P.spine += cl(-0.009 * al.z, -0.16, 0.16) + cl(0.005 * al.y, -0.04, 0.1); P.headX += cl(-0.008 * al.z, -0.16, 0.16) + cl(0.006 * al.y, -0.06, 0.13);
  P.spineZ += cl(0.008 * al.x, -0.12, 0.12); P.headZ += cl(0.008 * al.x, -0.14, 0.14);
  const arm = cl(0.012 * al.z, -0.3, 0.3) + cl(0.02 * wp0, -0.2, 0.2), drop = cl(0.006 * al.y, -0.1, 0.16), out = cl(0.006 * al.x, -0.12, 0.12);
  P.lSh = [P.lSh[0] + arm, P.lSh[1] + out + 0.5 * drop]; P.rSh = [P.rSh[0] + arm, P.rSh[1] + out - 0.5 * drop];
  P.lEl = Math.min(-0.02, P.lEl + 0.6 * drop); P.rEl = Math.min(-0.02, P.rEl + 0.6 * drop);
  P.tailBase += cl(0.02 * wp0, -0.25, 0.25);
}
/* planted feet never cross under her: turning on the spot (the creep, the crouch by the pack) used to leave one foot on the wrong side
   of the other until it stepped, the shins grinding through each other. Each foot keeps to its own side of her hips' heading. */
const FEET_SEP = 0.17;
function uncrossFeet(P) {
  const L = P.ikFootL, Rr = P.ikFootR, r = rightOf(P.yaw);
  for (const [F, sg] of [[L, -1], [Rr, 1]]) { if (!F || F.w <= 0) continue;   // and each on its own side of her hips (scooted in under her, a foot went into the other thigh)
    const s = sg * F.p.clone().sub(P.hip).dot(r); if (s < 0.07) F.p = F.p.clone().addScaledVector(r, sg * (0.07 - s) * F.w * (1 - (F.pin || 0))); }   // (not a foot planted on a pin: those are a keyed pose's own feet, and the push slid them through the dirt as her hips turned over them)
  if (!L || !Rr || L.w <= 0 || Rr.w <= 0) return;
  const s = Rr.p.clone().sub(L.p).dot(r); if (s >= FEET_SEP) return;
  const fL = 1 - (L.pin || 0), fR = 1 - (Rr.pin || 0), fs = fL + fR; if (fs < 1e-4) return;   // the free foot makes the room; a pinned one stays put
  const d = (FEET_SEP - s) * Math.min(L.w, Rr.w) * Math.max(fL, fR);
  L.p = L.p.clone().addScaledVector(r, -d * fL / fs); Rr.p = Rr.p.clone().addScaledVector(r, d * fR / fs);
}
/* hanging in the maw (Act III) her kicks are keyed in the open: a thigh flexed 45-85 deg put the knee and boot into the funnel wall, and
   herContain (11b) swung the thigh back to hanging and, on frames where a different capsule was the worst, folded the knee through itself
   (to 245 deg): the legs popped between the two every few frames. Here each leg's kick is eased, from P alone (fkLeg), just as far as its
   knee and ankle need to sit inside the funnel's rest profile: first the thigh toward hanging (u 0..1), then, if the boot still does not
   fit, the knee toward straight (u 1..2). The need is sampled on a fixed 30 Hz grid of the keyed pose (poseCore: a pure function of time)
   and taken as a Lipschitz envelope (max over the grid of u_k - FIT_SLOPE |t - t_k|), so the easing can never change faster than
   ~0.25 s from free to straight: no pops, seek-safe; herContain is left with millimetres. */
const FIT_R = [0.06, 0.055], FIT_DT = 1 / 30, FIT_SLOPE = 8, FIT_K = 8, _fitC = new Map();
const fitOn = (t) => escapeAt === null && t >= T_HANG - 0.3 && t < T_IN - 0.3;
function fitNeed(P, t, i) {                                               // u in 0..2 for leg i of pose P at time t
  const hk = i ? "rHip" : "lHip", kk = i ? "rKnee" : "lKnee", h0 = P[hk], k0 = P[kk], k1 = Math.min(k0, 0.3);
  const bad = (h, k) => { P[hk] = h; P[kk] = k; const L = fkLeg(P, i); let m = 1; [L.knee, L.ankle].forEach((p, j) => { if (p.y < -0.05) m = Math.min(m, gutDepth(p.x, p.y, p.z, t) - FIT_R[j]); }); return m < 0; };
  const least = (f) => { if (!f(0)) return 0; let lo = 0, hi = 1; for (let k = 1; k <= 16; k++) { if (!f(k / 16)) { hi = k / 16; break; } lo = k / 16; } if (lo >= 1) return 1;
    for (let it = 0; it < 5; it++) { const mid = 0.5 * (lo + hi); if (f(mid)) lo = mid; else hi = mid; } return hi; };
  let u = least((s) => bad(lerp(h0, 0, s), k0)); if (u >= 1) u = 1 + least((s) => bad(0, lerp(k0, k1, s)));
  P[hk] = h0; P[kk] = k0; return u;
}
function fitGrid(n) {
  if (_fitC.has(n)) return _fitC.get(n);
  const tk = n * FIT_DT, r = fitOn(tk) ? (() => { const P = poseCore(tk); lifeLayer(P, tk); return [fitNeed(P, tk, 0), fitNeed(P, tk, 1)]; })() : [0, 0];
  if (_fitC.size > 4000) _fitC.clear(); _fitC.set(n, r); return r;
}
function funnelFit(P, t) {
  if (!fitOn(t)) return;
  const w = sm(T_HANG - 0.3, T_HANG, t) * (1 - sm(T_IN - 0.55, T_IN - 0.3, t)); if (w <= 0) return;
  const n0 = Math.round(t / FIT_DT), u = [0, 0];
  for (let k = -FIT_K; k <= FIT_K; k++) { const g = fitGrid(n0 + k), d = FIT_SLOPE * Math.abs(t - (n0 + k) * FIT_DT); u[0] = Math.max(u[0], g[0] - d); u[1] = Math.max(u[1], g[1] - d); }
  for (const i of [0, 1]) { const hk = i ? "rHip" : "lHip", kk = i ? "rKnee" : "lKnee", sh = Math.min(1, u[i]) * w, sk = Math.max(0, u[i] - 1) * w;
    P[hk] = lerp(P[hk], 0, sh); P[kk] = lerp(P[kk], Math.min(P[kk], 0.3), sk); }
}
/* the same down the gullet and the labyrinth for her arms (T_SQUEEZE..T_CARDIA, the sphincters' holds excluded): herContain only knows
   the tube's core, so an arm keyed out into a side chamber's mouth (the pocket) or straight up the wall was swung back in by a different
   amount each frame (the elbow 49 -> -3 -> 53 -> 83 deg within 0.2 s, the hand flapping 25 cm, the wall wrapping it). Each arm's reach is
   eased at the elbow (folding toward ~110 deg, no further: folded tighter, or drawn in at the shoulder too, her hand came up by her head
   and the folds' wall pressed an ear out) as far as elbow and hand (fkArm, straight from P) need to sit in the tube: the same 30 Hz grid,
   a gentler Lipschitz envelope (3/s). What is left is herContain's, by a few cm. An arm under IK is left alone. */
const AFIT_R = 0.06, AFIT_SLOPE = 3, AFIT_K = 11, _afC = new Map(),   // (a gentler envelope than the legs': ~0.33 s per stage, the arms are in shot)
      _afQ = new THREE.Quaternion(), _afQ2 = new THREE.Quaternion(), _afE = new THREE.Euler();
const afitOn = (t) => escapeAt === null && t >= T_SQUEEZE - 0.2 && t < T_CARDIA;
function fkArm(P, i) {                                                     // elbow and hand of arm i (0 left) straight from P, as applyPose sets them
  const q = bodyQ(P, _afQ).multiply(_afQ2.setFromAxisAngle(_Y, P.twist || 0)), sp = new V(0, 0.15, 0).applyQuaternion(q).add(P.hip);
  q.multiply(_afQ2.setFromEuler(_afE.set(P.spine, P.spineY || 0, P.spineZ || 0)));
  const s = i ? 1 : -1, sh = new V(s * 0.19, 0.35, 0).applyQuaternion(q).add(sp), S = i ? P.rSh : P.lSh;
  q.multiply(_afQ2.setFromEuler(_afE.set(S[0], 0, S[1] + s * 0.2)));
  const el = new V(0, -ARM_UP, 0).applyQuaternion(q).add(sh); q.multiply(_afQ2.setFromAxisAngle(_xA, i ? P.rEl : P.lEl));
  return { el, hand: new V(0, -ARM_LO, 0).applyQuaternion(q).add(el) };
}
function leastFit(f) { if (!f(0)) return 0; let lo = 0, hi = 1; for (let k = 1; k <= 16; k++) { if (!f(k / 16)) { hi = k / 16; break; } lo = k / 16; } if (lo >= 1) return 1;
  for (let it = 0; it < 5; it++) { const mid = 0.5 * (lo + hi); if (f(mid)) lo = mid; else hi = mid; } return hi; }
function armNeed(P, t, i) {
  if (i ? P.ikR : P.ikL) return 0;
  const ek = i ? "rEl" : "lEl", e0 = P[ek], e1 = Math.min(e0, -1.9);
  const bad = () => { const A = fkArm(P, i); return gutDepth(A.el.x, A.el.y, A.el.z, t) < AFIT_R || gutDepth(A.hand.x, A.hand.y, A.hand.z, t) < AFIT_R; };
  let u = leastFit((x) => { P[ek] = lerp(e0, e1, x); return bad(); });
  P[ek] = e0; return u;
}
function armGrid(n) {
  if (_afC.has(n)) return _afC.get(n);
  const tk = n * FIT_DT, r = afitOn(tk) ? (() => { const P = poseCore(tk); lifeLayer(P, tk); return [armNeed(P, tk, 0), armNeed(P, tk, 1)]; })() : [0, 0];
  if (_afC.size > 4000) _afC.clear(); _afC.set(n, r); return r;
}
/* round 18 r7 (peri): the envelope taken at t itself is a saw of cones, a kink every grid step (1/30 s): at slope 3 it rippled the fold
   by 0.05 a frame, her elbows and hands shook 0.03 rad / 5-10 mm frame to frame and the wall on them (30.6). Here the envelope is taken
   at the grid's nodes only and joined by a uniform cubic B-spline (C2), padded by what the spline can shave off a node (slope dt / 3) */
const AFIT_BPAD = AFIT_SLOPE * FIT_DT / 3 + 0.005, _afE4 = [[0, 0], [0, 0], [0, 0], [0, 0]];
function armEnvNode(n, out) { out[0] = out[1] = 0;
  for (let k = -AFIT_K; k <= AFIT_K; k++) { const g = armGrid(n + k), d = AFIT_SLOPE * Math.abs(k) * FIT_DT; out[0] = Math.max(out[0], g[0] - d); out[1] = Math.max(out[1], g[1] - d); } }
function armEnvB(t, u) { const x = t / FIT_DT, n = Math.floor(x), s = x - n, s2 = s * s, s3 = s2 * s;
  const B = [(1 - s) ** 3 / 6, (3 * s3 - 6 * s2 + 4) / 6, (-3 * s3 + 3 * s2 + 3 * s + 1) / 6, s3 / 6];
  for (let m = 0; m < 4; m++) armEnvNode(n - 1 + m, _afE4[m]);
  for (const i of [0, 1]) { let a = 0, mx = 0; for (let m = 0; m < 4; m++) { a += B[m] * _afE4[m][i]; mx = Math.max(mx, _afE4[m][i]); } u[i] = mx > 0 ? a + AFIT_BPAD * sm(0, 0.1, a) : 0; } }
function armFit(P, t) {
  if (!afitOn(t)) return;
  if (GUL_PERI) { const wf = sm(T_SQUEEZE - 0.2, T_SQUEEZE, t) * (1 - sm(T_CARDIA - 0.25, T_CARDIA, t));   // (r7, peri: an arm swung between her side and over her head points straight at the tube's wall half way: there its elbow folds (her hand toward her shoulder) so it passes close along her; held straight, the swing that keeps it in the tube took it up or down a frame at a time, 26.99 / 44.5)
    if (wf > 0) for (const [k, e] of [["lSh", "lEl"], ["rSh", "rEl"]]) { const b = wf * Math.exp(-(((P[k][0] + 1.5) / 0.8) ** 2)); P[e] = lerp(P[e], Math.min(P[e], -2.4), b); } }
  const w = sm(T_SQUEEZE - 0.2, T_SQUEEZE, t) * (1 - sm(T_CARDIA - 0.25, T_CARDIA, t)) * (GUL_WRACK ? 1 - (GUL_PERI ? periPinQ(t).a : gulPinOn(t)) : 1); if (w <= 0) return;   // (gul18 r4: under the grip her arms are pinned straight down her sides and squeezed in with her (12a6), not folded up to her chest)
  const n0 = Math.round(t / FIT_DT), u = [0, 0];
  if (GUL_PERI) armEnvB(t, u); else
  for (let k = -AFIT_K; k <= AFIT_K; k++) { const g = armGrid(n0 + k), d = AFIT_SLOPE * Math.abs(t - (n0 + k) * FIT_DT); u[0] = Math.max(u[0], g[0] - d); u[1] = Math.max(u[1], g[1] - d); }
  for (const i of [0, 1]) { if (i ? P.ikR : P.ikL) continue; const ek = i ? "rEl" : "lEl", a = Math.min(1, u[i]) * w;
    P[ek] = lerp(P[ek], Math.min(P[ek], -1.9), a); }
}
/* her trunk in the funnel while she hangs (Act III): the hang is keyed in the open, and herContain (11b) shifted her whole body back off
   the funnel wall by whatever the worst capsule asked on that frame (0 -> 9 cm in one frame, up to 0.4 m): the hips and head jerked at
   80k-175k m/s^3. Here the root (P.hip) is drawn in toward the funnel's axis, from P alone (fkTrunk: hips, chest, neck and head capsules
   as 11b's proxy has them), as far as the trunk needs to sit inside gutDepth: the need is sampled on the 30 Hz grid of the pose without
   this pass (a pure function of time), taken as a Lipschitz envelope (ROOT_SLOPE m/s, the peaks padded by what the smoothing can shave
   off) and averaged over +-ROOT_H s with a smooth kernel: continuous in position AND velocity, seek-safe. herContain is left with mm. */
const ROOT_SLOPE = 1.6, ROOT_H = 0.12, ROOT_K = 12, ROOT_PAD = 0.02, _rtC = new Map(), _rtQ = new THREE.Quaternion(), _rtQ2 = new THREE.Quaternion(), _rtE = new THREE.Euler(), _rtV = new V();
const rootOn = (t) => escapeAt === null && t >= T_HANG - 0.35 && t < T_IN - 0.3;
function fkTrunk(P) {                                                      // [x, y, z, r] of her trunk capsules' ends straight from P (11b defs)
  const out = [], q0 = bodyQ(P, _rtQ).multiply(_rtQ2.setFromAxisAngle(_Y, P.twist || 0)), h = P.hip;
  const put = (q, o, x, y, z, r) => { _rtV.set(x, y, z).applyQuaternion(q).add(o); out.push([_rtV.x, _rtV.y, _rtV.z, r]); };
  for (const s of [-1, 1]) { put(q0, h, s * 0.07, -0.07, -0.005, 0.165); put(q0, h, s * 0.065, 0.12, 0.02, 0.165); }
  const sp = new V(0, 0.15, 0).applyQuaternion(q0).add(h), q1 = q0.clone().multiply(_rtQ2.setFromEuler(_rtE.set(P.spine, P.spineY || 0, P.spineZ || 0)));
  for (const s of [-1, 1]) { put(q1, sp, s * 0.065, 0.06, 0.015, 0.13); put(q1, sp, s * 0.055, 0.4, -0.005, 0.13); }
  const nk = new V(0, 0.43, 0).applyQuaternion(q1).add(sp); put(q1, nk, 0, 0, 0, 0.072); put(q1, nk, 0, 0.07, 0, 0.072);
  const hd = new V(0, 0.035, 0).applyQuaternion(q1).add(nk), q2 = q1.clone().multiply(_rtQ2.setFromEuler(_rtE.set(P.headX || 0, P.headY || 0, P.headZ || 0)));
  put(q2, hd, 0, 0.13, -0.02, 0.14); put(q2, hd, 0, 0.09, 0.05, 0.14); put(q2, hd, 0, 0.0, 0.11, 0.07);
  return out;
}
function rootNeed(P, t) {                                                  // metres toward the funnel's axis the trunk needs
  const dx = PIT.x - P.hip.x, dz = PIT.z - P.hip.z, l = Math.hypot(dx, dz); if (l < 0.05) return 0;
  const ux = dx / l, uz = dz / l, pts = fkTrunk(P).filter((p) => p[1] < -0.05); if (!pts.length) return 0;
  const bad = (a) => pts.some((p) => gutDepth(p[0] + ux * a, p[1], p[2] + uz * a, t) - p[3] - 0.012 < 0);
  if (!bad(0)) return 0; let lo = 0, hi = Math.min(0.9, l); if (bad(hi)) return hi;
  for (let it = 0; it < 12; it++) { const m = 0.5 * (lo + hi); if (bad(m)) lo = m; else hi = m; } return hi;
}
function rootGrid(n) {
  if (_rtC.has(n)) return _rtC.get(n);
  const tk = n * FIT_DT, r = rootOn(tk) ? rootNeed(poseNoRoot(tk), tk) : 0;
  if (_rtC.size > 4000) _rtC.clear(); _rtC.set(n, r); return r;
}
function envAt(grid, t, pad) {                                             // the padded Lipschitz envelope of a grid's need at t
  const n0 = Math.round(t / FIT_DT); let u = 0;
  for (let k = -ROOT_K; k <= ROOT_K; k++) { const g = grid(n0 + k); if (g > 0) u = Math.max(u, g + pad - ROOT_SLOPE * Math.abs(t - (n0 + k) * FIT_DT)); }
  return u;
}
const ROOT_KW = [1, 4, 9, 14, 16, 14, 9, 4, 1].map((x) => x / 72);        // a smooth bump over +-ROOT_H (9 taps)
const envSmooth = (grid, t, pad) => { let a = 0; ROOT_KW.forEach((k, i) => { a += k * envAt(grid, t + (i - 4) * ROOT_H / 4, pad); }); return a; };
function rootFit(P, t) {
  if (!rootOn(t)) return;
  const w = sm(T_HANG - 0.35, T_HANG - 0.1, t) * (1 - sm(T_IN - 0.55, T_IN - 0.3, t)); if (w <= 0) return;
  const a = envSmooth(rootGrid, t, ROOT_PAD + ROOT_SLOPE * ROOT_H * 0.4) * w; if (a <= 0) return;
  const dx = PIT.x - P.hip.x, dz = PIT.z - P.hip.z, l = Math.hypot(dx, dz); if (l < 1e-4) return;
  P.hip = P.hip.clone(); P.hip.x += dx / l * Math.min(a, l); P.hip.z += dz / l * Math.min(a, l);
}
/* the same for contactBody's lift (her trunk, head and knees onto the floor, the lip and the log, up to the hang): it was taken per frame
   from the posed rig, and a knee or head reaching the log or the lip lifted her whole body 0.1-0.27 m within a frame or two (the log
   10.3, the slash 12.55, the slip over the edge 14.0). Here the lift is taken from P (fkTrunk + fkLeg, the points and radii contactBody
   uses), on the same grid, envelope and kernel; contactBody is left with the residual. */
const LIFT_PAD = 0.03, _lfC = new Map(), liftOn = (t) => escapeAt === null && t < T_IN - 0.3;
function liftNeed(P, t) {
  _ctHW = ctHang(t);
  const T = fkTrunk(P), pts = [[P.hip.x, P.hip.y, P.hip.z, 0.12], [(T[4][0] + T[6][0]) / 2, (T[4][1] + T[6][1]) / 2, (T[4][2] + T[6][2]) / 2, 0.12],   // (fkTrunk: 0-3 hips, 4-7 chest, 8-9 neck, 10-11 head, 12 muzzle)
    [T[8][0], T[8][1], T[8][2], 0.1], [T[10][0], T[10][1], T[10][2], 0.11], [T[11][0], T[11][1], T[11][2], 0.1]];
  for (const i of [0, 1]) { const k = fkLeg(P, i).knee; pts.push([k.x, k.y, k.z, 0.065]); }
  let lift = 0; for (const p of pts) lift = Math.max(lift, surfLift(_rtV.set(p[0], p[1], p[2]), p[3]));
  _ctHW = 0; return lift;
}
function liftGrid(n) {
  if (_lfC.has(n)) return _lfC.get(n);
  const tk = n * FIT_DT; let r = 0; if (liftOn(tk)) { const P = poseNoRoot(tk); rootFit(P, tk); r = liftNeed(P, tk); }
  if (_lfC.size > 4000) _lfC.clear(); _lfC.set(n, r); return r;
}
function liftFit(P, t) {
  if (!liftOn(t)) return;
  const a = envSmooth(liftGrid, t, LIFT_PAD) * (1 - sm(T_IN - 0.55, T_IN - 0.3, t)); if (a <= 1e-5) return;   // (lightly padded: she lies ON the floor; what the kernel shaves off a short peak is contactBody's)
  P.hip = P.hip.clone(); P.hip.y += a;
}
function poseNoRoot(t) {
  const P = poseRaw(t);
  { const l = legLift(P); if (l > 0) { P.hip = P.hip.clone(); P.hip.y += l; } }   // (round 11: the longer legs)
  blendJumps(P, t); overlapLayer(P, t); logLayer(P, t);
  feetLayer(P, t); uncrossFeet(P); handLayer(P, t); lifeLayer(P, t); lookLayer(P, t); funnelFit(P, t); armFit(P, t);
  return P;
}
/* round 18 r5 ("gul18", GUL_WRACK): under the grip she is drawn in onto the tube's centre line, so the round bore closes on her all round, not
   on one side: her root moves by the mean of how far her trunk, head and knees stand off the centre line (each across the tube where it is,
   fkTrunk / fkLeg from P), GRIP_CTR of it, eased in and out with the pin (10_pose gulPinOn). A pure function of P and t: no pops.
   The centre line: gulletCurve as a 2 cm polyline (once), searched within GRIP_WIN m of her. */
const GRIP_CTR = 0.9, GRIP_WIN = 1.7, GRIP_DS = 0.02; let _gcPL = null;
function gripAxisOff(x, y, z, m0, out) {   // out = the point's offset from the centre line, across it
  if (!_gcPL) { const n = Math.ceil(GUL_LEN / GRIP_DS); _gcPL = new Float64Array((n + 1) * 3); for (let i = 0; i <= n; i++) { const p = gulletCurve.getPointAt(i / n); _gcPL[i * 3] = p.x; _gcPL[i * 3 + 1] = p.y; _gcPL[i * 3 + 2] = p.z; } }
  const PL = _gcPL, N = PL.length / 3 - 1, i0 = Math.max(0, Math.floor((m0 - GRIP_WIN) / GUL_LEN * N)), i1 = Math.min(N - 1, Math.ceil((m0 + GRIP_WIN) / GUL_LEN * N)); let bd = 1e9;
  for (let i = i0; i <= i1; i++) { const ax = PL[i * 3], ay = PL[i * 3 + 1], az = PL[i * 3 + 2], dx = PL[i * 3 + 3] - ax, dy = PL[i * 3 + 4] - ay, dz = PL[i * 3 + 5] - az, l2 = dx * dx + dy * dy + dz * dz;
    const h = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2, 0, 1), ox = x - ax - h * dx, oy = y - ay - h * dy, oz = z - az - h * dz, d = ox * ox + oy * oy + oz * oz;
    if (GUL_PERI) { _gcD[i - i0] = Math.sqrt(d); _gcX[(i - i0) * 3] = ox; _gcX[(i - i0) * 3 + 1] = oy; _gcX[(i - i0) * 3 + 2] = oz; }
    if (d < bd) { bd = d; out.set(ox, oy, oz); } }
  if (GUL_PERI) {   // (round 18 r6, peri: a soft nearest point, every segment weighted by how near it is, within ~3 cm of the nearest: the hard one jumped segments on the inside of a bend (her root 176 m/s2 at 36.90))
    const b0 = Math.sqrt(bd); let sw = 0, sx = 0, sy = 0, sz = 0;
    for (let i = 0; i <= i1 - i0; i++) { const wq = Math.exp(-(_gcD[i] - b0) / 0.03); if (wq < 1e-4) continue; sw += wq; sx += wq * _gcX[i * 3]; sy += wq * _gcX[i * 3 + 1]; sz += wq * _gcX[i * 3 + 2]; }
    out.set(sx / sw, sy / sw, sz / sw); }
  return out;
}
const _gcD = new Float64Array(512), _gcX = new Float64Array(1536);
const _gcO = new V(), _gcS = new V();
function gripCentre(P, t) {
  const w = GUL_WRACK ? GRIP_CTR * (GUL_PERI ? periPinQ(t).c : gulPinOn(t)) : 0; if (w <= 0) return;   // (round 18 r6, peri: only while a wave is on her)
  const T = fkTrunk(P), m0 = herM(t); _gcS.set(0, 0, 0); let n = 0;
  const add = (x, y, z) => { gripAxisOff(x, y, z, m0, _gcO); _gcS.add(_gcO); n++; };
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11]) add(T[k][0], T[k][1], T[k][2]);
  for (const i of [0, 1]) { const L = fkLeg(P, i); add(L.knee.x, L.knee.y, L.knee.z); add(L.ankle.x, L.ankle.y, L.ankle.z); }
  P.hip = P.hip.clone().addScaledVector(_gcS, -w / n);
}
function pose(t) {
  const P = poseNoRoot(t); rootFit(P, t); liftFit(P, t); gripCentre(P, t);
  const r = Math.hypot(P.hip.x - PIT.x, P.hip.z - PIT.z); P.ground = r > RIM + 0.2 && P.hip.y > 0;
  return P;
}
/* ---------- legIKPass(P, t): the rig post-pass. Runs right after applyPose (13_vines.js wraps applyPose so nothing else has to call it).
   Two-bone analytic leg IK (mirrors armIK), foot orientation, spine counter-rotation, and a ground clamp so soles never sink into the dirt. ---------- */
const _lkA = new V(), _lkB = new V(), _lkM = new THREE.Matrix4(), _lkQ = new THREE.Quaternion(), _lkP = new THREE.Quaternion();
function legIK(L, target, hint) {
  L.hp.rotation.set(0, 0, 0); L.kn.rotation.set(0, 0, 0); L.hp.updateWorldMatrix(true, false);
  const hp = L.hp.getWorldPosition(_lkA), d = _lkB.copy(target).sub(hp);
  const D = clamp(d.length(), 0.182, LEG_UP + LEG_LO - 0.004); d.normalize();   // (0.182: the knee folds at most 155 deg; a target closer in is left short)
  const alpha = Math.acos(clamp((LEG_UP * LEG_UP + D * D - LEG_LO * LEG_LO) / (2 * LEG_UP * D), -1, 1));
  const bend = Math.PI - Math.acos(clamp((LEG_UP * LEG_UP + LEG_LO * LEG_LO - D * D) / (2 * LEG_UP * LEG_LO), -1, 1));
  const fp = hint.clone().addScaledVector(d, -hint.dot(d)); if (fp.lengthSq() < 1e-6) fp.set(0, 0, 1).addScaledVector(d, -d.z); fp.normalize();
  const u = d.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(fp, Math.sin(alpha));
  const Z = fp.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(d, -Math.sin(alpha)), Y = u.negate(), X = new V().crossVectors(Y, Z);
  _lkM.makeBasis(X, Y, Z); _lkQ.setFromRotationMatrix(_lkM);
  L.hp.parent.getWorldQuaternion(_lkP); L.hp.quaternion.copy(_lkP.invert().multiply(_lkQ));
  L.kn.rotation.set(bend, 0, 0);
}
const _ftQ = new THREE.Quaternion(), _ftP = new THREE.Quaternion(), _ftE = new THREE.Euler(0, 0, 0, "YXZ");
function footOrient(L, yaw, pitch, w) {
  if (w <= 0) return; L.kn.updateWorldMatrix(true, false); L.kn.getWorldQuaternion(_ftP);
  _ftQ.setFromEuler(_ftE.set(pitch, yaw, 0, "YXZ")); _ftQ.premultiply(_ftP.invert());
  L.ft.quaternion.slerp(_ftQ, w);
}
const _sole = [new V(0, -0.059, 0.16), new V(0, -0.059, -0.07)];
/* animPrePass(P): before applyPose, so its arm IK already sees the counter-rotated spine (applyPose only writes spine.rotation.x) */
function animPrePass(P) { R.spine.rotation.y = P.spineY || 0; R.spine.rotation.z = P.spineZ || 0; }
function legIKPass(P, t) {
  animPrePass(P);
  const legs = [R.legL, R.legR];
  legs.forEach((L, i) => { L.hp.rotation.set(L.hp.rotation.x, (i ? P.rHipY : P.lHipY) || 0, (i ? P.rHipZ : P.lHipZ) || 0); L.kn.rotation.set(L.kn.rotation.x, 0, 0); L.ft.rotation.set(L.ft.rotation.x, (i ? P.rFtY : P.lFtY) || 0, 0); });   // drop last frame's IK twist: FK is x-only (lab19 hook: but for the thigh twist / spread and foot twist the pose asks for, 10_pose gulLegHold; unset elsewhere)
  char.updateMatrixWorld(true);
  contactBody(P, t);
  legs.forEach((L, i) => {
    const ik = i ? P.ikFootR : P.ikFootL;
    if (ik && ik.w > 0) {
      const q0 = L.hp.quaternion.clone(), k0 = L.kn.rotation.x, f0 = L.ft.quaternion.clone();
      legIK(L, ik.p, ik.hint || fwdOf(P.yaw));
      L.hp.quaternion.slerp(q0, 1 - ik.w); L.kn.rotation.x = lerp(k0, L.kn.rotation.x, ik.w); L.ft.quaternion.copy(f0);
      footOrient(L, ik.yaw ?? P.yaw, ik.pitch || 0, (ik.flat ?? 1) * ik.w);
    }
    if (!P.ground) return;
    L.ft.updateWorldMatrix(true, false);
    const a = L.ft.getWorldPosition(new V());
    if (Math.hypot(a.x - PIT.x, a.z - PIT.z) < RIM + 0.15) return;
    if (a.y < FOOT_Y - 0.004) { a.y = FOOT_Y; const f0 = L.ft.quaternion.clone(); legIK(L, a, ESC21 && escapeAt !== null && t >= escapeAt ? new V(0, 0, 1).applyQuaternion(L.hp.getWorldQuaternion(new THREE.Quaternion())) : fwdOf(P.yaw).add(new V(0, 0.2, 0)));   // (open22, the break-free ending: the clamp re-solved the leg with a fixed knee hint (forward), and prone that is nowhere near the plane her knee is bending in: the frame a foot first touched the dirt the whole leg turned 28-55 deg about its own line. In an escape the hint is the thigh's own knee-forward axis as posed, so the clamp lifts the foot and leaves the leg's plane alone)
      L.ft.quaternion.copy(f0); L.ft.updateWorldMatrix(true, false); }
    soleTip(L);
  });
  selfPass(P, t);
  contactPass(P, t);
  if (escapeAt !== null || t < T_IN) { legsApart(P); contactPass(P, t); }   // the floor may have pushed them together, and apart may be into the log
  jointLimits();
  if (P.ground) for (const L of legs) { const a = wpt(L.ft); if (Math.hypot(a.x - PIT.x, a.z - PIT.z) >= RIM + 0.15) soleTip(L); }   // the ground has the last word over the ankle's range
}
function soleTip(L) {                                                      // tip the foot so neither toe nor heel is under the ground
  L.ft.updateWorldMatrix(true, false);
  for (const s of _sole) {
    const p = s.clone().applyMatrix4(L.ft.matrixWorld); if (p.y >= 0) continue;
    L.ft.rotateX((s.z > 0 ? -1 : 1) * Math.asin(clamp(-p.y / Math.abs(s.z), 0, 0.9))); L.ft.updateWorldMatrix(true, false);
  }
}
/* ---------- jointLimits(): the last word on every frame's limbs (runs at the end of legIKPass, so on every applyPose; a pure function
   of the bones as posed). The swing passes above (contactPass, selfPass, the IK's slerps) turn a bone about whatever axis gets a point
   clear, and the keyed + IK poses can ask for more than a body bends: the scramble's deep squat folded the flat-planted feet back along
   the shins (to 160 deg), wall and floor swings bent knees and elbows sideways. Here, softly (each limit is approached on a tanh, so a
   pose running into it slows rather than stops):
     knee / elbow   hinge only: the bend about the hinge axis kept in [-3, 155] deg (knee) / [-3, 150] deg (elbow), what is off the hinge
                    kept within 10 / 12 deg
     ankle          the foot against the shin: pitch -42 (toes up: a deep squat, heels down) .. +55 (toes down), turn +-28, roll +-25 deg
     wrist          within a 70 deg cone of straight (only the machete swing turns the hand)
     tail           each bone within 50 deg of the one before (the wet tail in the gullet kinked to 160)
   It runs again after herContain (13_vines.js hook), whose swings into the gut bend about any axis, bar the tail; and down the gullet
   (SECG.on) the tail is left to the walls altogether: straightened there, it lay differently against the wall and the drape round it
   came sharper (wave_check 24.17: 111 -> 128 deg).
   ---------- */
const _jlE = new THREE.Euler(0, 0, 0, "YXZ"), _jlQ = new THREE.Quaternion(), _jlT = new THREE.Quaternion(), _jlI = new THREE.Quaternion();
const softLim = (x, lo, hi, k = 0.12) => { if (x > hi - k) return hi - k + k * Math.tanh((x - hi + k) / k); if (x < lo + k) return lo + k - k * Math.tanh((lo + k - x) / k); return x; };
function hingeLimit(b, lo, hi, off) {                                      // b's local rotation -> twist about x (the hinge) in [lo, hi] times a swing of at most off
  const q = b.quaternion; let w = q.w, x = q.x; if (w < 0) { w = -w; x = -x; }
  const ang = 2 * Math.atan2(x, w); _jlT.setFromAxisAngle(_xA, ang);
  const sw = _jlQ.copy(q).multiply(_jlI.copy(_jlT).invert()); if (sw.w < 0) { sw.x = -sw.x; sw.y = -sw.y; sw.z = -sw.z; sw.w = -sw.w; }
  const sa = 2 * Math.acos(Math.min(1, sw.w)), sl = sa > 1e-6 ? off * Math.tanh(sa / off) : 0;
  const a2 = softLim(ang, lo, hi); if (Math.abs(a2 - ang) < 1e-5 && Math.abs(sl - sa) < 1e-5) return false;
  if (sa > 1e-6) sw.slerp(_jlI.identity(), 1 - sl / sa);
  q.copy(sw).multiply(_jlT.setFromAxisAngle(_xA, a2)); return true;
}
function jointLimits(tail = true) {
  const D2R = Math.PI / 180; let ch = false;
  for (const L of [R.legL, R.legR]) {
    ch = hingeLimit(L.kn, -3 * D2R, 155 * D2R, 10 * D2R) || ch;
    _jlE.setFromQuaternion(L.ft.quaternion, "YXZ");
    const px = softLim(_jlE.x, -42 * D2R, 55 * D2R), py = softLim(_jlE.y, -28 * D2R, 28 * D2R), pz = softLim(_jlE.z, -25 * D2R, 25 * D2R);
    if (Math.abs(px - _jlE.x) + Math.abs(py - _jlE.y) + Math.abs(pz - _jlE.z) > 1e-5) { L.ft.quaternion.setFromEuler(_jlE.set(px, py, pz, "YXZ")); ch = true; }
  }
  for (const A of [R.armL, R.armR]) {
    ch = hingeLimit(A.el, -150 * D2R, 3 * D2R, 12 * D2R) || ch;
    const q = A.hand.quaternion, a = 2 * Math.acos(Math.min(1, Math.abs(q.w))), lim = 70 * D2R; if (a > lim - 0.12) { const a2 = softLim(a, -1, lim); q.slerp(_jlI.identity(), 1 - a2 / a); ch = true; }
  }
  if (tail && !SECG.on) for (let i = 1; i < R.tail.length; i++) {                      // the tail curls, it does not kink: each bone within 50 deg of the last
    const q = R.tail[i].quaternion, a = 2 * Math.acos(Math.min(1, Math.abs(q.w))), lim = 50 * D2R; if (a > lim - 0.12) { const a2 = softLim(a, -1, lim); q.slerp(_jlI.identity(), 1 - a2 / a); ch = true; } }
  if (ch) char.updateMatrixWorld(true);
  return ch;
}
/* ---------- contactPass(P, t): nothing of her goes into the clearing floor or the log. Runs last in legIKPass (so on every applyPose,
   a pure function of the pose). Her hips, chest and head (and knees, which carry her when she kneels) lift the whole body onto the
   surface; then each limb is swung at its root joint just far enough that its joints sit on the surface instead of in it: thigh for the
   knee, shin for the boot, upper arm for the elbow, forearm for the hand, wrist for a held machete's blade, each tail bone for the next.
   Over the hole itself nothing is touched (the funnel's business: herContain); the lip ring counts as ground. ---------- */
const CT_SKIP = RIM - 0.02, _ctA = new V(), _ctB = new V(), _ctC = new V(), _ctQ = new THREE.Quaternion(), _ctP = new THREE.Quaternion(), _ctQ2 = new THREE.Quaternion();
/* hanging in the maw (_ctHW 1) a point deep under the lip ring is in the funnel's flesh, herContain's: it used to read as "0.8 m under the
   ground" the frame a head or knee crossed CT_SKIP and contactBody threw her whole body up out of the hole for a fraction of a second
   (15.80, 17.53: 0 -> 0.8 m in one frame). There the lift now fades out with the depth under the lip, and everywhere it fades in over the
   lip's first 12 cm past CT_SKIP, so it is continuous in the pose. */
let _ctHW = 0;
function surfLift(p, rad) {                                                // how far (up) a sphere at p has to move to rest on the floor, the lip / the log
  const rp = Math.hypot(p.x - PIT.x, p.z - PIT.z); if (rp < CT_SKIP) return 0;
  let need = (rp < RIM + 0.3 ? groundH(p.x, p.z) : 0) + rad - p.y;
  if (rp < RIM + 0.3 && need > 0) {
    need *= sm(CT_SKIP, CT_SKIP + 0.12, rp);                                // (and no step at CT_SKIP: a knee over the hole's edge at the slip, 14.13, lifted her 0.26 m in one frame)
    if (_ctHW > 0) need *= 1 - _ctHW * sm(0.04, 0.12, need) * (1 - sm(RIM + 0.15, RIM + 0.3, rp));
  }
  const dx = p.x - LOG.x, dz = p.z - LOG.z, l = dx * side.x + dz * side.z;
  if (Math.abs(l) < LOG_HALF + rad * 0.5) { const s = dx * away.x + dz * away.z, m = LOG_R + rad; if (Math.abs(s) < m) need = Math.max(need, 0.2 + Math.sqrt(m * m - s * s) - p.y); }
  return need;
}
function swingTo(bone, p, q) {                                            // turn bone (about its origin) so the world point p heads for q
  bone.updateWorldMatrix(true, false); const o = bone.getWorldPosition(_ctA), a = _ctB.copy(p).sub(o), b = _ctC.copy(q).sub(o); if (a.lengthSq() < 1e-8 || b.lengthSq() < 1e-8) return;
  _ctQ.setFromUnitVectors(a.normalize(), b.normalize()); bone.parent.getWorldQuaternion(_ctP); _ctQ2.copy(_ctP).invert().multiply(_ctQ).multiply(_ctP);
  bone.quaternion.premultiply(_ctQ2); bone.updateWorldMatrix(false, true);
}
function swingUp(bone, p, need) {                                          // turn bone (about its origin) so the world point p rises by need
  bone.updateWorldMatrix(true, false); const o = bone.getWorldPosition(_ctA), a = _ctB.copy(p).sub(o), L = a.length(); if (L < 1e-4) return;
  const b = _ctC.copy(a); b.y += need; const hz = Math.hypot(a.x, a.z);
  if (b.y > L) b.y = L;                                                     // can only reach straight up
  const h2 = Math.sqrt(Math.max(0, L * L - b.y * b.y)), f = hz > 1e-5 ? h2 / hz : 0; b.x = a.x * f; b.z = a.z * f; if (hz <= 1e-5) return;
  _ctQ.setFromUnitVectors(a.normalize(), b.normalize());
  bone.parent.getWorldQuaternion(_ctP); _ctQ2.copy(_ctP).invert().multiply(_ctQ).multiply(_ctP);
  bone.quaternion.premultiply(_ctQ2); bone.updateWorldMatrix(false, true);
}
const _ctHead = new V(0, 0.1, 0.02), _ctCrown = new V(0, 0.16, -0.04), _ctToe = new V(0, -0.035, 0.13), _ctHeel = new V(0, -0.04, -0.05), _ctTip = new V(0, -0.5, 0), _ctTail = new V(0, -0.1, 0), _ctShin = new V(0, -0.22, 0), _ctEar = new V(0, 0.13, 0), _ctHair = new V(0, -0.08, 0);
const ctOn = (t) => escapeAt !== null || t < T_IN - 0.3;                // then she is in the creature (herContain)
const ctHang = (t) => (escapeAt === null ? sm(T_HANG - 0.25, T_HANG, t) : ESC21 && branch === "clawed" ? 1 - sm(escapeAt + 0.55, escapeAt + 1.15, t) : 0);   // (open21, qa E1: clawing out, the hang let go in the frame of the escape and the lift onto the ground took her as each part of her crossed the lip's edge: 8-12 cm root steps (at +0.17 s before, +0.4 s once the heave was eased). It lets go as she comes to lie on the ground.)   // hanging in the maw: the funnel (herContain) has her below the lip
const wpt = (o, v, out = new V()) => (v ? out.copy(v).applyMatrix4(o.matrixWorld) : o.getWorldPosition(out));
const ROOTDBG = { cb: 0, hc: [0, 0, 0] };                                    // tools: the root's per-frame shifts (contactBody lift, herContain)
function contactBody(P, t) {                                               // before the leg IK, so planted feet stay planted
  ROOTDBG.cb = 0; if (!ctOn(t)) return;
  _ctHW = ctHang(t);
  let lift = 0;
  let wi = -1; [[R.pelvis, null, 0.12], [R.spine, null, 0.12], [R.neck, null, 0.1], [R.head, _ctHead, 0.11], [R.head, _ctCrown, 0.1], [R.legL.kn, null, 0.065], [R.legR.kn, null, 0.065]].forEach(([o, v, r], i) => { const k = surfLift(wpt(o, v), r); if (k > lift) { lift = k; wi = i; } }); ROOTDBG.cbi = wi;
  ROOTDBG.cb = lift; _ctHW = 0; if (lift > 1e-4) { char.position.y += lift; char.updateMatrixWorld(true); }
}
function contactPass(P, t) {
  if (!ctOn(t)) return;
  _ctHW = ctHang(t);
  char.updateMatrixWorld(true);
  // legs: knee (thigh), then ankle / toe / heel (shin); standing, the soles are legIKPass's
  for (const L of [R.legL, R.legR]) {
    const ik = L === R.legL ? P.ikFootL : P.ikFootR, planted = P.ground && ik && ik.w > 0.5;
    let n = surfLift(wpt(L.kn), 0.065); if (n > 1e-4) swingUp(L.hp, wpt(L.kn), n);
    n = 0; let at = null; for (const [o, v, r] of planted ? [[L.kn, _ctShin, 0.06]] : [[L.ft, null, 0.055], [L.ft, _sole[0], 0.006], [L.ft, _sole[1], 0.006], [L.kn, _ctShin, 0.06]]) { const p = wpt(o, v), k = surfLift(p, r); if (k > n) { n = k; at = p; } }
    if (n > 1e-4) swingUp(L.kn, at, n);
  }
  // arms: elbow (upper arm), then the hand and fingertips (forearm), then a held machete's blade (the wrist)
  for (const A of [R.armL, R.armR]) {
    let n = surfLift(wpt(A.el), 0.05); if (n > 1e-4) swingUp(A.sh, wpt(A.el), n);
    n = 0; let at = null; for (const [o, r] of [[A.hand, 0.04], [A.fingers[1][1], 0.025], [A.fingers[3][1], 0.025]]) { const p = wpt(o), k = surfLift(p, r); if (k > n) { n = k; at = p; } }
    if (n > 1e-4) swingUp(A.el, at, n);
  }
  if (gripAt(t, true) && t < T_ANCHOR + 0.5) {                            // the machete in her left hand: its blade neither in the dirt nor in her
    const tip = wpt(R.armL.hand, _ctTip.clone().applyMatrix4(_mOff)), n = surfLift(tip, 0.02); if (n > 1e-4) swingUp(R.armL.hand, tip, n);
    updateBodyProxy();
    for (const f of [1, 0.65]) { const q = wpt(R.armL.hand, _ctTip.clone().multiplyScalar(f).applyMatrix4(_mOff)), o = q.clone();
      for (let it = 0; it < 2; it++) for (let i = 0; i < BP.n; i++) { if (/L$/.test(BP.part[i]) && /Arm|hand|thumb/.test(BP.part[i])) continue;
        const R0 = BP.r[i] + 0.02, d = capAxisDist(i, q.x, q.y, q.z); if (d < R0 && d > 1e-6) q.sub(_bpq).multiplyScalar(R0 / d).add(_bpq); }
      if (q.distanceToSquared(o) > 1e-8) swingTo(R.armL.hand, o, q); }
  }
  // ears and hair locks lying on the dirt bend up off it
  R.ears.forEach((e) => { const p = wpt(e, FOPT.ear === "D" ? _ctEar : (e.userData.ct || (e.userData.ct = earTip(e.userData.s, 0.85)))), n = surfLift(p, 0.025); if (n > 1e-4) swingUp(e, p, n); });   // (round 17: the chosen ear's tip)
  R.hair.forEach((h) => { const p = wpt(h, _ctHair), n = surfLift(p, 0.03); if (n > 1e-4) swingUp(h, p, n); });
  // the tail: each bone lifts the next joint (the last its tip) onto the surface
  /* (open22, clawing out: her tail hangs straight down the funnel behind her as she comes over the lip, and a bone hanging plumb has to turn 26 deg
     for its end to rise the first centimetre (the angle goes as the root of the lift): 38 deg in a frame at +0.42 s pressed at 20.0. In that
     ending the lift asked of a tail joint starts soft (n^2 / (n + 3 cm): a quarter of the first centimetre, all but 2.6 cm of 20) */
  const tSoft = ESC21 && escapeAt !== null && branch === "clawed" && t >= escapeAt;
  R.tail.forEach((b, i) => { const p = i < R.tail.length - 1 ? wpt(R.tail[i + 1]) : wpt(b, new V(0, -0.17, 0)); let n = surfLift(p, 0.05); if (tSoft && n > 0) n = n * n / (n + 0.03); if (n > 1e-4) swingUp(b, p, n); });
  _ctHW = 0;
}

/* ---------- selfPass(P, t): her limbs don't pass through her. Runs in legIKPass before contactPass, up to the swallow (the stomach fight
   has its own, 10b). Knees are kept apart by turning each leg about its hip-ankle line (so a planted foot stays planted); elbows, forearms
   and hands are swung out of her torso, legs and head (upper arm at the shoulder for the elbow, forearm at the elbow for the hand), the
   capsules taken at about her skin (BP is sized to her widest vertex). ---------- */
const _spA = new V(), _spB = new V(), _spU = new V(), _spK = new V(), _spD = new V(), _spX = new V(), _spQ = new THREE.Quaternion(), _spP = new THREE.Quaternion();
function segClosest(p0, p1, q0, q1, outP, outQ) {                          // closest points of two segments (Ericson 5.1.9)
  const d1 = _spA.subVectors(p1, p0), d2 = _spB.subVectors(q1, q0), r = _spX.subVectors(p0, q0), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s0 = 0, t0 = 0;
  if (a > 1e-9 && e > 1e-9) { const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b; s0 = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0; t0 = (b * s0 + f) / e;
    if (t0 < 0) { t0 = 0; s0 = clamp(-c / a, 0, 1); } else if (t0 > 1) { t0 = 1; s0 = clamp((b - c) / a, 0, 1); } }
  outP.copy(p0).addScaledVector(d1, s0); outQ.copy(q0).addScaledVector(d2, t0); return outP.distanceTo(outQ);
}
function kneeTo(L, delta) {                                                // turn the leg about its hip-ankle line so the knee moves by (the part of) delta
  L.hp.updateWorldMatrix(true, true); const h = wpt(L.hp), a = wpt(L.ft), k = wpt(L.kn), u = _spU.subVectors(a, h);
  if (u.lengthSq() < 1e-6) return; u.normalize();
  const kp = _spK.subVectors(k, h); kp.addScaledVector(u, -kp.dot(u)); if (kp.lengthSq() < 4e-4) { swingTo(L.hp, k, k.clone().add(delta)); return; }
  const kd = _spD.copy(kp).add(delta); kd.addScaledVector(u, -kd.dot(u));
  const ang = Math.atan2(u.dot(_spX.crossVectors(kp, kd)), kp.dot(kd)); if (Math.abs(ang) < 1e-4) return;
  _spQ.setFromAxisAngle(u, ang); L.hp.parent.getWorldQuaternion(_spP); const q = _spP.clone().invert().multiply(_spQ).multiply(_spP);
  L.hp.quaternion.premultiply(q); L.hp.updateWorldMatrix(false, true);
}
const SP_AVOID = /chest|hips|thigh|shin|head|muzzle|neck|pouch/, _spC = new V(), _spE = new V(), _spM = new V();
function outOfBody(p, r, skip) {                                           // where p (a sphere of radius r) has to go to clear her proxy (at ~skin), or null
  const q = p.clone(); let moved = false;
  for (let it = 0; it < 2; it++) for (let i = 0; i < BP.n; i++) { const nm = BP.part[i]; if (!SP_AVOID.test(nm) || (skip && skip.test(nm))) continue;
    const R0 = BP.r[i] * 0.8 + r, d = capAxisDist(i, q.x, q.y, q.z); if (d < R0 && d > 1e-6) { q.sub(_bpq).multiplyScalar(R0 / d).add(_bpq); moved = true; } }
  return moved ? q : null;
}
function legsApart(P) {                                                    // knees, shins and thighs apart
  const L = R.legL, Rr = R.legR, fl = 1 - (P.ikFootL ? P.ikFootL.w : 0), fr = 1 - (P.ikFootR ? P.ikFootR.w : 0);
  for (let it = 0; it < 3; it++) {
    const hL = wpt(L.hp), kL = wpt(L.kn), aL = wpt(L.ft), hR = wpt(Rr.hp), kR = wpt(Rr.kn), aR = wpt(Rr.ft), mL = hL.clone().lerp(kL, 0.4), mR = hR.clone().lerp(kR, 0.4), uL = hL.clone().lerp(kL, 0.1), uR = hR.clone().lerp(kR, 0.1), tL = wpt(L.ft, _ctToe), tR = wpt(Rr.ft, _ctToe);
    let pen = 0; const n = new V(), cL = new V(), cR = new V();
    for (const [a0, a1, b0, b1, m, kn] of [[kL, aL, kR, aR, 0.13, true], [mL, kL, mR, kR, 0.165, true], [kL, aL, uR, kR, 0.15, false], [uL, kL, kR, aR, 0.15, false], [aL, tL, uR, kR, 0.13, false], [uL, kL, aR, tR, 0.13, false], [aL, tL, kR, aR, 0.12, false], [kL, aL, aR, tR, 0.12, false]]) {
      const d = segClosest(a0, a1, b0, b1, _spC, _spE); if (m - d > pen) { pen = m - d; n.subVectors(_spC, _spE); cL.copy(_spC); cR.copy(_spE); } }
    if (pen <= 0.003) return;
    if (n.lengthSq() < 1e-8 || n.dot(_spX.subVectors(hL, hR)) < 0) n.subVectors(hL, hR);   // crossed over: back out the way they came
    n.normalize();
    // a planted leg turns about its hip-ankle line (the foot stays put), a free one swings at the hip
    if (fl < 0.5) kneeTo(L, n.clone().multiplyScalar(pen * 0.55)); else swingTo(L.hp, cL, cL.clone().addScaledVector(n, pen * 0.55));
    if (fr < 0.5) kneeTo(Rr, n.clone().multiplyScalar(-pen * 0.55)); else swingTo(Rr.hp, cR, cR.clone().addScaledVector(n, -pen * 0.55));
  }
}
function selfPass(P, t) {
  if (escapeAt === null && t >= T_IN) return;
  char.updateMatrixWorld(true);
  legsApart(P);
  updateBodyProxy();
  for (const [A, sfx] of [[R.armL, "L"], [R.armR, "R"]]) {
    for (let it = 0; it < 2; it++) {
      const el = wpt(A.el), q1 = outOfBody(el, 0.045, null); if (q1) { swingTo(A.sh, el, q1); updateBodyProxy(); }
      const hd = wpt(A.hand), mid = wpt(A.el).lerp(hd, 0.5); let worst = null, wd = 0;
      for (const [p, r] of [[hd, 0.04], [mid, 0.045], [wpt(A.fingers[1][1]), 0.025]]) { const q = outOfBody(p, r, null); if (q && q.distanceTo(p) > wd) { wd = q.distanceTo(p); worst = [p, q]; } }
      if (worst) { swingTo(A.el, worst[0], worst[1]); updateBodyProxy(); }
      if (!q1 && !worst) break;
    }
  }
}
