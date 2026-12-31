/* ---------- secondary motion: verlet chains that chase the analytic pose ----------
   Each chain is a run of bones (or a single bone) with a tip point. Its particles are pulled toward where the analytic pose
   puts them, carry their own momentum, sag under gravity and keep their lengths; the bones are then swung (no twist) to aim
   at the simulated particles. Fixed 1/120 s steps from the scene-time delta. On a seek (|dt| > .25 s or time going back)
   every chain snaps to the analytic pose, so scrubbing is always stable; paused frames re-apply the last solution. */
const __sceneT = () => t;                                                     // the frame's scene time (17_game)
const secIsMain = (tt) => { try { return tt === __sceneT(); } catch (e) { return false; } };
const SEC = { lastT: null, chains: [] };
const _sq = new THREE.Quaternion(), _sq2 = new THREE.Quaternion(), _sv = new V(), _sv2 = new V(), _sw3 = new V();
/* down the gullet the tail and the hair are matted and shoved about by the walls: their particles are kept inside the tube's core, which
   narrows as the walls clamp (gulSq), they cling (wet: stiffer toward the pose, more damping), and each blow of the walls (gulJolt) knocks
   them back up the tube against the way she is driven. SECG is set per frame from scene time (secondaryMotion), so it is seek-safe. */
const SECG = { on: false, t: 0, sq: 0, wet: 0, kick: 0, dx: 0, dy: 0, dz: 0 };
let TAIL_C = null;
/* end20 (qa19 60, the parent): in the everter sequence's cower her tail hung in front of her, between her legs: the wall is at her back
   and the containment brought it forward. From the cower to the sequence's end each link is turned toward a line out from the tail's root
   to her LEFT, then forward along her flank and curling down by her thigh, never across her front. A bias on the bones after the chain
   and the first swing-in (a pull on the chain's particles alone did not reach the picture: the swing-in re-places them); the calm and the
   rate limit after it ease it, and the wall's second swing-in keeps the last word (11b herContain). In over 0.6 s, out over 0.5 s. */
const END20_TS = { w: 0 }, END20_TSD = [[-1, -0.3, -0.1], [-0.75, -0.5, 0.3], [-0.35, -0.65, 0.6], [-0.1, -0.6, 0.85], [-0.05, -0.5, 0.9], [0.1, -0.7, 0.75], [0.2, -0.85, 0.5], [0.25, -0.95, 0.25]].map((a) => new V(a[0], a[1], a[2]).normalize());
const _tsQ = new THREE.Quaternion(), _tsP = new THREE.Quaternion(), _tsR = new THREE.Quaternion(), _tsD = new V(), _tsW = new V();
function end20TailSide(tt) { const e = END20_TS; e.w = 0; if (!END20 || !EVS_ON || escapeAt !== null) return;
  const u = tt - T_EVS0; if (u < EVS.aSpew - 0.95 || tt > T_EVS1 + 0.5) return; e.w = sm(EVS.aSpew - 0.95, EVS.aSpew - 0.35, u) * (1 - sm(T_EVS1, T_EVS1 + 0.5, tt)); if (!(e.w > 0)) return;
  R.pelvis.getWorldQuaternion(_tsP);
  R.tail.forEach((b, i) => { b.parent.updateMatrixWorld(true); b.updateMatrixWorld(true); b.getWorldQuaternion(_tsQ); _tsD.set(0, -1, 0).applyQuaternion(_tsQ); _tsW.copy(END20_TSD[Math.min(i, END20_TSD.length - 1)]).applyQuaternion(_tsP);
    _tsR.setFromUnitVectors(_tsD, _tsW); _tsR.multiply(_tsQ); b.parent.getWorldQuaternion(_tsQ); _tsR.premultiply(_tsQ.invert()); b.quaternion.slerp(_tsR, e.w); }); R.tail[0].updateMatrixWorld(true); }
function secChain(bones, tipLocal, o) {
  const n = bones.length;
  const c = { bones, tipLocal, stiff: o.stiff, damp: o.damp || 0.06, grav: o.grav || 0, maxAng: o.maxAng || 1.1, X: [], Xp: [], T0: [], T1: [], len: [], out: bones.map(() => new THREE.Quaternion()), ok: false };
  for (let i = 0; i <= n; i++) { c.X.push(new V()); c.Xp.push(new V()); c.T0.push(new V()); c.T1.push(new V()); c.len.push(0); }
  SEC.chains.push(c); return c;
}
function secTargets(c, dst) {
  const n = c.bones.length;
  for (let i = 0; i < n; i++) c.bones[i].getWorldPosition(dst[i]);
  dst[n].copy(c.tipLocal).applyMatrix4(c.bones[n - 1].matrixWorld);
}
{
  const s3 = (a) => new V(...a);
  TAIL_C = secChain(R.tail, s3([0, -0.07, 0]), { stiff: [0.2, 0.17, 0.14, 0.11, 0.09, 0.075, 0.065, 0.055, 0.05], damp: 0.045, grav: 1.2, maxAng: 0.9 }); TAIL_C.gut = 1; TAIL_C.tail = 1;
  R.ears.forEach((e) => secChain([e], FOPT.ear === "D" ? new V(0, 0.13, 0).applyEuler(new THREE.Euler(-0.08, e.userData.s * 0.32, -e.userData.s * 0.2)) : earTip(e.userData.s, 0.85),   // (round 17: the chosen ear's own tip)
    { stiff: [0.3], damp: 0.12, grav: 0.4, maxAng: 0.5 }));
  R.hair.forEach((h, i) => { secChain([h], [s3([0, -0.035, 0.012]), s3([0, -0.05, 0]), s3([0, -0.05, 0]), s3([0, -0.05, -0.012])][i], { stiff: [0.1], damp: 0.08, grav: 3, maxAng: 0.6 }).gut = 1; });
  R.bandanaTails.forEach((b) => secChain([b], s3([0, -0.045, 0]), { stiff: [0.05], damp: 0.05, grav: 6, maxAng: 1.2 }));
  secChain([R.pouch], s3([0, -0.08, 0.025]), { stiff: [0.09], damp: 0.07, grav: 4, maxAng: 0.7 });
  secChain([R.strapTab], s3([0, -0.05, 0]), { stiff: [0.05], damp: 0.05, grav: 6, maxAng: 1.0 });
  for (const b of [R.coatF, R.coatB]) secChain([b], s3([0, -0.06, 0.015]), { stiff: [0.14], damp: 0.08, grav: 2, maxAng: 0.6 });
  secChain([R.hatAnchor], s3([0, 0.12, 0]), { stiff: [0.4], damp: 0.14, grav: 0, maxAng: 0.25 });
  secChain([R.packAnchor], s3([0, -0.3, -0.06]), { stiff: [0.18], damp: 0.08, grav: 2.5, maxAng: 0.45 });
  for (const b of R.braids) { const c = secChain(b, s3([0, -BR_LB, BR_DZ]), { stiff: [0.1, 0.03, 0.02, 0.015, 0.012, 0.01, 0.01], damp: 0.14, grav: 12, maxAng: 1.4 }); c.gut = 1; c.braid = 1; }   // (v33.2: the braids)
}
/* the braids rest on her back and on the pack, never in them: her proxy (signed distance, pushed out along its gradient) and the pack's box */
const BRD = { gi: -1, inv: new THREE.Matrix4(), sInv: new THREE.Matrix4(), back: new V(), down: new V(), pack: false, gut: false }, _brq = new V();
function braidPrep(seek, tt) { if (BRD.gut || (seek && SEEKFIX)) { GSQ_RAW = true; updateBodyProxy(); GSQ_RAW = false; }   // (round 14b: against her UNSQUASHED proxy: 12a6's squash then maps the braids with the rest of her, as one shape)
    // (round 11: this frame's proxy, not the last one's; she moves metres a second in the gulp)
  BRD.pack = seek && SEEKFIX ? !packLost(tt) : R.pack.parent === R.packAnchor && R.pack.visible !== false; if (BRD.pack) BRD.inv.copy(R.packAnchor.matrixWorld).invert();
  BRD.sInv.copy(R.spine.matrixWorld).invert(); BRD.back.set(0, 0, -1).transformDirection(R.spine.matrixWorld); BRD.down.set(0, -1, 0).transformDirection(R.spine.matrixWorld); }
/* round 11: they trail down her back. A braid point that has come round in front of her back plane, high on her (over a shoulder), is
   pulled back toward her spine's -z and in toward its midline (accelerations, so it slides round the shoulder on her proxy rather than
   jumping), out of the walls only */
const BR_BACK = 18, _brs = new V();
function braidBack(x, g2, s) { _brs.copy(x).applyMatrix4(BRD.sInv); if (_brs.y < 0.08) return;
  const k = sm(-0.16, -0.02, _brs.z) * sm(0.04, 0.12, Math.abs(_brs.x) + 0.5 * Math.max(0, _brs.z + 0.1)); if (k > 0) x.addScaledVector(BRD.back, BR_BACK * k * g2);
  if (BRD.pack) { if (_brs.y > 0.42) { x.addScaledVector(BRD.down, 6 * g2); return; }   // (over the roll: let them fall, no outward pull at the top corners)
    const ex = s * 0.21 - _brs.x; x.addScaledVector(BRD.down, 6 * g2); { _brs.set(Math.sign(ex), 0, 0).transformDirection(R.spine.matrixWorld); x.addScaledVector(_brs, 8 * clamp(Math.abs(ex) / 0.08, 0, 1) * g2); } return; }   // (pack on: each down its own outside edge of the pack, where they read from behind)
  const kx = sm(0.09, 0.2, Math.abs(_brs.x)); if (kx > 0) { _brs.set(-Math.sign(_brs.x), 0, 0).transformDirection(R.spine.matrixWorld); x.addScaledVector(_brs, 6 * kx * g2); } }   // (and in toward her spine)
/* sph18f (slam only): a braid point kept inside the gullet's wall as the simulation has it (12d gulPastWall's ring and bearing): her proxy's
   shell is not the wall, and at the cardia's exit a braid swung through it (-12.9 mm, 51.65, in "The ring on her waist (section)"). It
   acts only on a point that would be through the wall: no other braid moves */
function braidWall(x) { if (BRD.gi < 0) return; const W = gulWall, C = gulF.C, T = gulF.T, WS = W.WS, cols = W.colsF; let bi = BRD.gi, bd = 1e9;
  for (let q = Math.max(0, BRD.gi - 8); q <= Math.min(W.rowsF - 1, BRD.gi + 8); q++) { const d = (C[q * 3] - x.x) ** 2 + (C[q * 3 + 1] - x.y) ** 2 + (C[q * 3 + 2] - x.z) ** 2; if (d < bd) { bd = d; bi = q; } }
  const cx = C[bi * 3], cy = C[bi * 3 + 1], cz = C[bi * 3 + 2], qx = x.x - cx, qy = x.y - cy, qz = x.z - cz, al = qx * T[bi * 3] + qy * T[bi * 3 + 1] + qz * T[bi * 3 + 2];
  const rx = qx - al * T[bi * 3], ry = qy - al * T[bi * 3 + 1], rz = qz - al * T[bi * 3 + 2], rho = Math.hypot(rx, ry, rz); if (rho < 1e-5) return;
  let wr = 0, best = -2; for (let j = 0; j < cols - 1; j++) { const o = (bi * cols + j) * 3, wx = WS[o] - cx, wy = WS[o + 1] - cy, wz = WS[o + 2] - cz, l = qh3(wx, wy, wz) || 1, dt = (wx * rx + wy * ry + wz * rz) / (l * rho); if (dt > best) { best = dt; wr = l * dt; } }
  const past = rho + BR_R * PROP.head + 0.006 - wr; if (past > 0) { const k = Math.max(0, rho - past) / rho; x.x = cx + al * T[bi * 3] + rx * k; x.y = cy + al * T[bi * 3 + 1] + ry * k; x.z = cz + al * T[bi * 3 + 2] + rz * k; } }
function braidPush(x) {
  if (BRD.gut) { braidPush0(x); braidWall(x); return; }
  braidPush0(x); }
function braidPush0(x) {
  if (BRD.gut) {   // (round 11) inside her body proxy's shell, never out on it: the walls wrap the proxy, so a braid outside it is through them
    const rw = BR_R * PROP.head, sd = bodySD(x.x, x.y, x.z), hi = -(rw + 0.004), lo = -(rw + 0.04), d = sd > hi ? sd - hi : sd < lo ? sd - lo : 0;
    if (d !== 0) { const e = 0.004, gx = bodySD(x.x + e, x.y, x.z) - bodySD(x.x - e, x.y, x.z), gy = bodySD(x.x, x.y + e, x.z) - bodySD(x.x, x.y - e, x.z), gz = bodySD(x.x, x.y, x.z + e) - bodySD(x.x, x.y, x.z - e), gl = Math.hypot(gx, gy, gz);
      if (gl > 1e-6) { x.x -= gx / gl * d; x.y -= gy / gl * d; x.z -= gz / gl * d; } }
    return; }
  const m = BR_R + 0.015, d = bodySD(x.x, x.y, x.z) - m;
  if (d < 0 && d > -0.12) { const e = 0.004, gx = bodySD(x.x + e, x.y, x.z) - bodySD(x.x - e, x.y, x.z), gy = bodySD(x.x, x.y + e, x.z) - bodySD(x.x, x.y - e, x.z), gz = bodySD(x.x, x.y, x.z + e) - bodySD(x.x, x.y, x.z - e), gl = Math.hypot(gx, gy, gz);
    if (gl > 1e-6) { x.x -= gx / gl * d; x.y -= gy / gl * d; x.z -= gz / gl * d; } }
  if (BRD.pack) { _brq.copy(x).applyMatrix4(BRD.inv); const hx = 0.165 + m, hy = 0.18 + m, hz = 0.1 + m, cx = 0, cy = -0.175, cz = -0.1;
    const px = hx - Math.abs(_brq.x - cx), py = hy - Math.abs(_brq.y - cy), pz = hz - Math.abs(_brq.z - cz);
    if (px > 0 && py > 0 && pz > 0) { if (px < Math.min(py, pz) + 0.03 && _brq.y - cy < hy - 0.06) _brq.x = cx + Math.sign(_brq.x - cx || 1) * hx; else if (_brq.y - cy > hy - 0.04 && py < pz) _brq.y += py; else _brq.z = cz - hz;   // (over the top, else down its back face: they drape over the pack)
      x.copy(_brq.applyMatrix4(R.packAnchor.matrixWorld)); }
    else { const dy = _brq.y - 0.06, dz = _brq.z + 0.1, rr = Math.hypot(dy, dz), rm = 0.058 + m;   // (round 11) the bedroll on top: over it, not through it
      if (rr < rm && Math.abs(_brq.x - 0.02) < 0.18 + m) { const k = rr > 1e-5 ? rm / rr : 0; if (k) { _brq.y = 0.06 + dy * k; _brq.z = -0.1 + dz * k; } else _brq.y = 0.06 + rm; x.copy(_brq.applyMatrix4(R.packAnchor.matrixWorld)); } } }
}
/* bones only the springs move: their analytic pose is their rest pose, restored before every solve so the springs never chase themselves */
const SEC_REST = [R.hatAnchor, R.packAnchor, R.pouch, R.strapTab, ...R.bandanaTails]; SEC_REST.forEach((b) => { b.userData.rest0 = b.quaternion.clone(); });
const BRD_REST = R.braids.flatMap((c) => c.map((b) => [b, b.quaternion.clone()]));   // (round 21, ev19: the braids are not in SEC_REST: each solve chases its own last one, which is their look in play. On a seek they start from here, not from the last scene's: SEEKFIX)
const SEC_DT = 1 / 120, SEC_G = new V(0, -1, 0);
function secondaryMotion(tt, main, P) {
  if (!main) return;                                               // a prop caching another moment's pose: analytic only
  const dt = SEC.lastT === null ? 1e9 : tt - SEC.lastT;
  const reset = !(dt >= 0 && dt <= 0.25) || reduceMotion;
  if (dt === 0 && !reset) { secApply(); return; }                  // same frame applied again (props re-pose): reuse the solution
  SEC.lastT = tt; if (reset && SEEKFIX) { BRD_REST.forEach(([b, q]) => b.quaternion.copy(q)); R.head.updateMatrixWorld(true); }
  SECG.on = escapeAt === null && tt > T_THROAT + 0.3 && tt < T_FALL - 0.05; SECG.t = tt;
  if (SECG.on) { const s = herS(tt), tn = gulletCurve.getTangentAt(s); SECG.sq = 0.12 * gulSq(tt); SECG.wet = clamp(WEAR.wet, 0, 1); SECG.kick = 0.004 * gulJolt(tt); SECG.dx = -tn.x; SECG.dy = -tn.y; SECG.dz = -tn.z; }
  SECG.cl = 0; if (SECG.on) try { SECG.cl = gulGulClamp(tt); } catch (e) {}   // (r18 clamp batch 2: the gullet's clamp presses her tail onto her legs, secTailPress)
  SECG.clS = FIX18 && tt > T_CLENCH - 0.3 ? sm(T_CLENCH - 0.3, T_CLENCH + 0.1, tt) * (1 - sm(T_RISE - 0.3, T_RISE + 0.3, tt)) : 0;   // (fix18: the clench presses her tail onto her, secStep)
  SECG.soak = escapeAt === null && tt > T_FALL - 0.15 && tt < (END20 ? Math.max(T_BLACK + 0.2, T_HER_END) : T_BLACK + 0.2) ? sm(T_FALL - 0.15, T_FALL + 0.25, tt) : 0;   /* (end20: to her last frame, not T_BLACK + 0.2: let go in the black, her tail whipped 25 .. 55 degrees a frame there; unseen, but the gate counts it) */   /* (from the drop, not the splash: freed of the tube's core at T_FALL, the wet tail whipped out through the gullet's mouth) */   // in the stomach the tail and hair are soaked: heavy, held to the pose (they whipped through the clenching wall)
  _f20bWet = F20B && EVS_ON && escapeAt === null && typeof EVS !== "undefined" ? sm(T_EVS0 + EVS.deluge + 0.3, T_EVS0 + EVS.deluge + 1.6, tt) : 0;   // (face20: drenched by the deluge, her braids hang heavier)
  BRD.gut = escapeAt === null && tt > T_IN - 0.4; BRD.boldGul = BOLD_GUL && tt < T_FALL; braidPrep(reset, tt);
  BRD.gi = -1; if ((SPH_SLAM || GUL_PERI) && BRD.gut && tt > T_THROAT + 0.3 && tt < T_FALL - 0.05 && typeof gulWall !== "undefined" && gulWall.WS) { const C = gulF.C, n = gulWall.rowsF; R.head.getWorldPosition(_brq); let bd = 1e9;   // (sph18f: the gullet's ring nearest her head, for braidWall)
    for (let q = 0; q < n; q++) { const d = (C[q * 3] - _brq.x) ** 2 + (C[q * 3 + 1] - _brq.y) ** 2 + (C[q * 3 + 2] - _brq.z) ** 2; if (d < bd) { bd = d; BRD.gi = q; } } }
  for (const c of SEC.chains) {
    const n = c.bones.length;
    if (reset || !c.ok) {   // seek: snap to the pose, then pre-roll half a second against the still pose so sag and settle are already there
      c.Yok = false; secTargets(c, c.T1); for (let i = 0; i <= n; i++) { c.X[i].copy(c.T1[i]); c.Xp[i].copy(c.T1[i]); c.T0[i].copy(c.T1[i]); if (i) c.len[i] = c.T1[i].distanceTo(c.T1[i - 1]); }
      c.ok = true; secStep(c, 60, SEC_DT); if (F20B && c.braid) f20bFollow(c, 0); continue; }
    for (let i = 0; i <= n; i++) c.T0[i].copy(c.T1[i]);
    secTargets(c, c.T1); for (let i = 1; i <= n; i++) c.len[i] = c.T1[i].distanceTo(c.T1[i - 1]);
    const steps = SEC_LITE ? Math.min(8, Math.max(1, Math.ceil(dt * 30 - 1e-9))) : Math.min(30, Math.max(1, Math.round(dt / SEC_DT))); secStep(c, steps, dt / steps); if (F20B && c.braid) f20bFollow(c, dt);
    // a runaway (huge teleport, NaN) never survives: snap back to the pose
    if (!c.X.every((x, i) => Number.isFinite(x.x) && x.distanceTo(c.T1[i]) < 0.6)) { for (let i = 0; i <= n; i++) { c.X[i].copy(c.T1[i]); c.Xp[i].copy(c.T1[i]); } }
  }
  secSolve(); if (LAB19) tailCalm(tt, reset ? 0 : dt); secApply();
}
/* lab19 (round 19; clamp18 and sto19): down the gullet her tail's tip trembled (tail.7 moved 35 mm a frame against her pelvis, p99, 28-46 s:
   the walls' core and the clamp shove its particles about every substep), and in the stomach it leapt 270-400 mm in one frame (81.66,
   84.64: the wall's clamp and the runaway snap-back), with the wall wrapping it. Its bones' rotations (against her body) are now eased
   (tau 0.6 s and at most 0.004 rad a frame a bone in the gullet, where the walls hold it matted along her; 0.12 s and 0.05 rad after): the springs still drive it, the tremble and the leaps are filtered out */
const TC_TAU_G = 0.6, TC_TAU_S = 0.12, TC_CAP_G = 0.004, TC_CAP_S = 0.05;
function tailCalm(tt, dt) { const c = TAIL_C; if (!c || !c.ok) return;
  if (!c.S) c.S = c.out.map((q) => q.clone());
  const on = SECG.on || SECG.soak > 0; if (!dt || !on) { c.out.forEach((q, i) => c.S[i].copy(q)); return; }
  const a = 1 - Math.exp(-dt / (SECG.on ? TC_TAU_G : TC_TAU_S)), cap = (SECG.on ? TC_CAP_G : TC_CAP_S) * dt * 60;
  const g = SECG.on ? 1 - sm(T_SPHINCTER - 1.6, T_SPHINCTER - 0.6, tt) : 1;   // (not through the cardia: eased there, her foot went 33 cm out through the stomach at 54.45)
  c.out.forEach((q, i) => { const S = c.S[i]; let f = a; const ang = S.angleTo(q) * a; if (ang > cap) f = a * cap / ang; S.slerp(q, f); q.slerp(S, g); }); }
/* ... and after 11b's herContain has swung the tail's bones back inside the gullet's moving wall (per frame, from the wall: that was the
   rest of the tremble, tail.7 15 mm a frame against her pelvis with it, 3 without), the final rotations are eased the same way. Same t again
   (props re-posing): the last result reapplied */
const TC2 = { S: null, t: null };
/* end20: in the stomach too (from T_FALL + 0.5, the stomach's tau and cap). Backed against the wall (the pool creature beat, the everter
   sequence) herContain's swing of the tail is two-valued, under her or up the wall behind her, and it flipped between them in one frame:
   its tip 0.6-0.9 m a frame at 85.6-85.9, 89.75, 107.45, 109.25, 109.4. Eased, a flip is a 0.3 s sweep */
/* end20 (round 21): her arms never whip. Through the stomach (T_FALL + 0.5 .. T_BLACK) each shoulder and elbow turns at most AC_RATE a second
   (11.5 degrees a frame at 60 fps): the pose blends there (the pin coming in and out, the hits, the catches) each had moments where an IK
   target passed her shoulder or an elbow hinge reversed, and the arm went 50 .. 140 degrees in one frame; every merge moved them. A turn
   faster than that is held to the rate and catches up over the next frames; anything slower passes untouched. Not across a cut (END20_SI, the
   shot's index, set by 17_game with the pose: a new shot starts from its own pose), a seek or a pause. Called last in herContain */
const AC = { S: null, t: null, si: -1 }, AC_RATE = 12, AC_RATE_W = 18; let END20_SI = -1, END20_T = -1, END20_HT = NaN;
function armCalm(tt, wide) {   // (wide: 17_game's call for the rest of the film, the parent's ruling: the same net at a looser AC_RATE_W, so the hack and the slash keep their speed)
  const inW = tt > T_FALL + 0.5 && tt < T_BLACK; if (!END20) return; if (!!wide === inW) return; AC.hit = false;
  if (escapeAt !== null || !char.visible) { AC.t = null; return; }
  const bs = [R.armL.sh, R.armL.el, R.armR.sh, R.armR.el];
  if (!AC.S || AC.t === null || AC.si !== END20_SI) { AC.S = bs.map((b) => b.quaternion.clone()); AC.P = null; AC.t = tt; AC.si = END20_SI; return; }
  const dt = tt - AC.t;
  /* (a second call in the same frame: the whole-film net is called from applyPose and again after pitAnim, whose containment solves her arms
     again, 11b. Each is held to the same cap from LAST frame's final arms, AC.P; with none yet, the first call's arms are put back) */
  if (dt === 0) { if (wide && AC.P) { let ch = false; bs.forEach((b, i) => { const a = AC.P[i].angleTo(b.quaternion); if (a > AC.cap) { b.quaternion.copy(AC.S[i].copy(AC.P[i]).slerp(b.quaternion, AC.cap / a)); ch = true; } else AC.S[i].copy(b.quaternion); });
      if (ch) { R.armL.sh.updateMatrixWorld(true); R.armR.sh.updateMatrixWorld(true); } return; }
    bs.forEach((b, i) => b.quaternion.copy(AC.S[i])); R.armL.sh.updateMatrixWorld(true); R.armR.sh.updateMatrixWorld(true); return; }
  if (!(dt > 0 && dt <= 0.25)) { bs.forEach((b, i) => AC.S[i].copy(b.quaternion)); AC.P = null; AC.t = tt; return; }
  if (wide) { if (!AC.P) AC.P = AC.S.map((q) => q.clone()); else AC.P.forEach((q, i) => q.copy(AC.S[i])); }
  AC.t = tt; const cap = AC.cap = (inW ? AC_RATE : lerp(AC_RATE_W, AC_RATE, sm(T_EDGE, T_EDGE + 0.5, tt) * (1 - sm(T_SNAP, T_SNAP + 0.3, tt)))) * dt; let ch = false;   // (the parent: the tighter cap also through the fight at the lip, T_EDGE .. T_SNAP: arms 35 .. 47 degrees a frame at 19.71, 21.05, 22.65 under the looser one; the hack and the slash before it keep 18)
  bs.forEach((b, i) => { const S = AC.S[i], a = S.angleTo(b.quaternion); if (a > cap) { S.slerp(b.quaternion, cap / a); b.quaternion.copy(S); ch = true; } else S.copy(b.quaternion); });
  AC.hit = ch; if (ch) { R.armL.sh.updateMatrixWorld(true); R.armR.sh.updateMatrixWorld(true); }
}
function armCalmKeep() { if (AC.S && AC.t !== null) [R.armL.sh, R.armL.el, R.armR.sh, R.armR.el].forEach((b, i) => AC.S[i].copy(b.quaternion)); }
/* end20 (round 21, the parent's whole-film bone_turn): her tail's tip whipped 30 .. 175 degrees a frame for 5 s (57.9 .. 62.7, 138 frames) as she
   went through the cardia and down: the calm above lets go there (g -> 0 from T_SPHINCTER - 1.6: eased, the swing-in lagged and her foot went
   out through the wall) and the stomach's starts at T_FALL + 0.5. Through the whole gut (T_GULP + 0.3 .. her last frame) each tail link turns
   at most TR_RATE a second after the wall's swing-in; herContain then swings it in once more, so the wall keeps the last word. TR.hit: capped
   this frame */
const TR = { S: null, t: null, si: -1, hit: false }, TR_RATE = 3.6;
function tailRate(tt) {
  TR.hit = false; if (!END20 || escapeAt !== null || !TAIL_C || !TAIL_C.ok || !(tt > T_SNAP - 0.3 && tt < T_HER_END) || !char.visible) { TR.t = null; return; }
  const bs = TAIL_C.bones; if (!TR.S || TR.t === null) { TR.S = bs.map((b) => b.quaternion.clone()); TR.t = tt; return; }   // (not reset on a cut: the same moment either side of it, and reset there her tail jumped 50 .. 160 degrees at every cut in the gullet)
  const dt = tt - TR.t; if (dt === 0) { bs.forEach((b, i) => b.quaternion.copy(TR.S[i])); return; }
  if (!(dt > 0 && dt <= 0.25)) { bs.forEach((b, i) => TR.S[i].copy(b.quaternion)); TR.t = tt; return; }
  TR.t = tt; const cap = TR_RATE * dt;
  bs.forEach((b, i) => { const S = TR.S[i], a = S.angleTo(b.quaternion); if (a > cap) { S.slerp(b.quaternion, cap / a); b.quaternion.copy(S); TR.hit = true; } else S.copy(b.quaternion); });
}
function tailRateKeep() { if (TR.S && TR.t !== null) TAIL_C.bones.forEach((b, i) => { const S = TR.S[i], a = S.angleTo(b.quaternion), cap = 2 * TR_RATE / 60; if (a > cap) { S.slerp(b.quaternion, cap / a); b.quaternion.copy(S); } else S.copy(b.quaternion); }); }   // (the second swing-in's own turn, held to twice the rate)
function tailCalm2Keep() { if (TC2.S && TC2.t !== null) TAIL_C.bones.forEach((b, i) => TC2.S[i].copy(b.quaternion)); }
function tailCalm2(tt) { const sto = END20 && !SECG.on && SECG.soak > 0 && tt > T_FALL + 0.5;
  TC2.sto = false; if (!LAB19 || !(SECG.on || sto) || !TAIL_C || !TAIL_C.ok) { TC2.t = null; return; } TC2.sto = sto;
  const bs = TAIL_C.bones; if (!TC2.S || TC2.t === null) { TC2.S = bs.map((b) => b.quaternion.clone()); TC2.t = tt; return; }
  const dt = tt - TC2.t; if (dt === 0) { bs.forEach((b, i) => b.quaternion.copy(TC2.S[i])); return; }
  if (!(dt > 0 && dt <= 0.25)) { bs.forEach((b, i) => TC2.S[i].copy(b.quaternion)); TC2.t = tt; return; }
  TC2.t = tt; const a = 1 - Math.exp(-dt / (sto ? TC_TAU_S : TC_TAU_G)), cap = (sto ? TC_CAP_S : TC_CAP_G) * dt * 60, g = sto ? sm(T_FALL + 0.5, T_FALL + 0.9, tt) : 1 - sm(T_SPHINCTER - 1.6, T_SPHINCTER - 0.6, tt);
  bs.forEach((b, i) => { const S = TC2.S[i], q = b.quaternion; let f = a; const ang = S.angleTo(q) * a; if (ang > cap) f = a * cap / ang; S.slerp(q, f); q.slerp(S, g); }); }
/* ---- round 20 (face20): the braids as drawn, behind snaptrap-face20 (a hook; lab18's secChain runs as it did and is what this follows).
   Measured before (PS1, whole film, 60 fps): a fold of over 120 degrees between two links in 29 % of frames, 473 frames with the tip jumping over
   3 cm, seconds of back-and-forth chatter: the chain has lengths but no bend limit, and the shell's push-out acts on each bead by itself.
   Here each link's direction FOLLOWS the simulated one through a critically damped spring with its turn rate and its acceleration capped (so no
   pop and no chatter reaches the picture); then, bead by bead down the chain, the shell pushes it out (the beads below build on the pushed
   one, so the push bends the chain, not one bead) and no link may bend more than F20B_BEND from the one above. A seek or reset starts it on the
   simulated chain, at rest. Wet after the deluge: slower still (it clings). */
const F20B = FACE20 && (() => { try { return localStorage.getItem("snaptrap-face20-braids") !== "off"; } catch (e) { return true; } })(), /* (parent: the braid follower is opt-in until it stops leaving the braids behind through the walls at the drop: clip_check 56-68) */ F20B_BEND = 52 * Math.PI / 180, F20B_K = 170, F20B_A = 42, F20B_W = 5; let _f20bWet = 0;
const _fb1 = new V(), _fb2 = new V(), _fb3 = new V();
function f20bBend(p, e) { const cs = clamp(p.dot(e), -1, 1); if (Math.acos(cs) <= F20B_BEND) return;      // e turned back to within the limit of p, in their plane
  _fb3.copy(e).addScaledVector(p, -cs); if (_fb3.lengthSq() < 1e-10) _fb3.set(p.y, p.z, p.x).addScaledVector(p, -(p.x * p.y + p.y * p.z + p.z * p.x)); _fb3.normalize();
  e.copy(p).multiplyScalar(Math.cos(F20B_BEND)).addScaledVector(_fb3, Math.sin(F20B_BEND)); }
const F20B_LAG = 0.04, _fbw = new V(), _fbw3 = new V();
function f20bWall(x) {
  if (SECG.on) { const d = gutDepth(x.x, x.y, x.z, SECG.t) - 0.025 - SECG.sq; if (d < 0) x.addScaledVector(GD.n, -d); }
  else if (SECG.soak > 0 && SECG.t > T_FALL + 0.3) { _fbw.subVectors(x, STO); const r = _fbw.length(); if (r > 1e-4) { const rw = stoWallAt(_fbw, SECG.t, _fbw3).distanceTo(STO) - 0.08; if (r > rw) x.copy(STO).addScaledVector(_fbw, rw / r); } }
  if (BRD.gut) braidWall(x); }
function f20bFollow(c, dt) { const n = c.bones.length, X = c.X;
  if (!c.Y) { c.Y = X.map((x) => x.clone()); c.Z = X.map((x) => x.clone()); c.G = X.map(() => new V(0, -1, 0)); c.D = X.map(() => new V(0, -1, 0)); c.W = X.map(() => new V()); c.Yok = false; }
  const fresh = !c.Yok; c.Yok = true; c.Y[0].copy(X[0]); c.Z[0].copy(X[0]); const wet = 1 - 0.45 * _f20bWet, k = F20B_K * wet, cd = 2 * Math.sqrt(k), h = Math.min(dt, 1 / 30);
  // 1: where the chain should lie: the simulated links, pushed out of her bead by bead down the chain, no link bent past the limit
  for (let i = 1; i <= n; i++) { const d = _fb1.subVectors(X[i], X[i - 1]); if (d.lengthSq() < 1e-12) d.set(0, -1, 0); d.normalize();
    const z = c.Z[i].copy(c.Z[i - 1]).addScaledVector(d, c.len[i]); braidPush(z); const g = c.G[i].subVectors(z, c.Z[i - 1]); if (g.lengthSq() < 1e-12) g.copy(d); g.normalize();
    if (i > 1) f20bBend(c.G[i - 1], g); z.copy(c.Z[i - 1]).addScaledVector(g, c.len[i]); }
  // 2: the drawn chain follows it: each link's direction on a critically damped spring, its acceleration and turn rate capped
  for (let i = 1; i <= n; i++) { const g = c.G[i], D = c.D[i], W = c.W[i];
    if (fresh) { D.copy(g); W.set(0, 0, 0); }
    else { const a = _fb2.subVectors(g, D).multiplyScalar(k).addScaledVector(W, -cd), al = a.length(), am = F20B_A * wet; if (al > am) a.multiplyScalar(am / al);
      W.addScaledVector(a, h); const wl = W.length(); if (wl > F20B_W) W.multiplyScalar(F20B_W / wl); D.addScaledVector(W, h).normalize(); W.addScaledVector(D, -W.dot(D)); }
    const e = _fb1.copy(D); if (i > 1) f20bBend(_fb2.subVectors(c.Y[i - 1], c.Y[i - 2]).normalize(), e);
    const y = c.Y[i].copy(c.Y[i - 1]).addScaledVector(e, c.len[i]);
    // (batch 11) never left behind: a bead trails its place on the target chain by F20B_LAG a link at most (falling into the stomach the capped
    // spring lagged it 40 cm, through the wall), and the walls have the last word, as they do on the simulated chain
    if (i === 1) c.noLag = BRD.gut && SECG.t > T_FALL - 0.3 && SECG.t < T_FALL + 1.0;
    const lg = _fb2.subVectors(y, X[i]), ll = lg.length(), lm = (BRD.gut ? 0.03 * (1 - sm(T_FALL - 0.6, T_FALL - 0.3, SECG.t) * (1 - sm(T_FALL + 1.0, T_FALL + 1.6, SECG.t))) : 1) * F20B_LAG * i;   /* (in her gut the walls are close: a third of a centimetre a link; through the drop into the stomach none at all, the simulated chain as it is) */ if (ll > lm) { y.copy(X[i]).addScaledVector(lg, lm / ll); D.subVectors(y, c.Y[i - 1]).normalize(); W.multiplyScalar(0.5); }
    f20bWall(y); const f = _fb2.subVectors(y, c.Y[i - 1]), fl = f.length() || 1e-6; y.copy(c.Y[i - 1]).addScaledVector(f, c.len[i] / fl); f20bWall(y); }
}
/* (mob20 batch 16, phone mode's lighter gut, "snaptrap-phone-hair" = "off" for the old steps) her hair, braid and tail took a step per 1/120 s
   of film: 9 a frame at 13 fps. Now 1/30 s a step at most (1-3 a frame), the damping restated per second and the carried velocity scaled
   by the ratio of this step to the chain's last. */
const SEC_LITE = PHONE.lite && (() => { try { return localStorage.getItem("snaptrap-phone-hair") !== "off"; } catch (e) { return true; } })();
function secStep(c, steps, h) {
  const n = c.bones.length, g2 = h * h, hk = SEC_LITE ? h / SEC_DT : 1, hr = SEC_LITE && c.hLast > 0 ? h / c.hLast : 1; if (SEC_LITE) c.hLast = h;
  for (let k = 1; k <= steps; k++) {
    const a = k / steps;
    c.X[0].lerpVectors(c.T0[0], c.T1[0], a);
    for (let i = 1; i <= n; i++) {
      const gw = c.gut ? (SECG.on ? SECG.wet : SECG.soak) : 0, x = c.X[i], tgt = _sv.lerpVectors(c.T0[i], c.T1[i], a), st = 1 - Math.pow(1 - c.stiff[Math.min(i - 1, c.stiff.length - 1)] * (1 + 0.8 * gw), h / SEC_DT), dmp = c.damp + 0.06 * gw + (F20B && c.braid ? 0.16 * _f20bWet * i / n : 0);   // (face20: a braid's tip is damped more than its root; wet after the deluge, more again)
      const kd = SEC_LITE ? Math.pow(1 - dmp, hk) * (k === 1 ? hr : 1) : 1 - dmp, vx = (x.x - c.Xp[i].x) * kd, vy = (x.y - c.Xp[i].y) * kd, vz = (x.z - c.Xp[i].z) * kd;
      c.Xp[i].copy(x); x.x += vx; x.y += vy - c.grav * g2 * (1 - 0.6 * gw); x.z += vz;
      x.lerp(tgt, st);
      if (c.braid && !SECG.on && !(SECG.soak > 0)) braidBack(x, g2, c.bones[0].userData.s);
      if (c.tail) ringTailIn(x);                                           // (12a: inside the second ring's lip, in the gullet's end or hanging out of it)
      if (SECG.on && (gw > 0 || c.gut)) {                                  // the walls: knocked back up the tube on a blow, kept inside the clamped core
        const kk = SECG.kick * i / n; x.x += SECG.dx * kk; x.y += SECG.dy * kk; x.z += SECG.dz * kk;
        const d = gutDepth(x.x, x.y, x.z, SECG.t) - 0.025 - SECG.sq; if (d < 0) x.addScaledVector(GD.n, -d);
        if (c.gut && SECG.cl > 0) secTailPress(x, SECG.cl, i / n);
      } else if (c.gut && SECG.soak > 0 && SECG.t > T_FALL + 0.3) {         // the stomach (round 10): kept 8 cm inside the chamber's wall (the PS1 tail went 8 mm through its floor in the slow pace's wrestle)
        _sv2.subVectors(x, STO); const r = _sv2.length(); if (r > 1e-4) { const rw = stoWallAt(_sv2, SECG.t, _sw3).distanceTo(STO) - 0.08; if (r > rw) x.copy(STO).addScaledVector(_sv2, rw / r); }
        /* fix18 (lab18): as the stomach clenches it closes onto her trunk (its clamp wraps her body, not her tail), and her tail, standing off
           her, went out through it (72.55: 63 mm). Under the clench it is pressed in onto her hips and legs, as the gullet's clamp does (secTailPress) */
        if (FIX18 && c.gut) { const cl = SECG.clS; if (cl > 0) secTailPress(x, cl, i / n, 1.0, 0.0); }
      }
      if (c.braid) braidPush(x);
    }
    for (let i = 1; i <= n; i++) { const d = _sv2.subVectors(c.X[i], c.X[i - 1]), l = d.length() || 1e-6; c.X[i].copy(c.X[i - 1]).addScaledVector(d, c.len[i] / l); }
    if (c.braid && BRD.gut) for (let it = 0; it < 2; it++) for (let i = 1; i <= n; i++) { braidPush(c.X[i]); const d = _sv2.subVectors(c.X[i], c.X[i - 1]), l = d.length() || 1e-6; c.X[i].copy(c.X[i - 1]).addScaledVector(d, c.len[i] / l); }   // (round 11: the shell holds after the lengths)
    if (c.braid && BRD.gut && BRD.boldGul) for (let i = 1; i <= n; i++) braidPush(c.X[i]);   // (round 16, b16g, bold gullet: the lengths last left a bead out of her shell, through the wall (33.9, 39.3, 45.25 as the motion upstream changed): the shell has the last word, a few mm of stretch)
  }
}
/* r18 clamp batch 2 (snaptrap-gulclamp): while the gullet's clamp lies on her (12a gulGulClamp) the wall squeezes her tail in against
   the backs of her legs: a tail particle farther than SEC_TPG from the surface of her hips, thighs or shins (11b's proxy capsules) is drawn
   toward that surface, SEC_TPK of the excess a substep (the root's first particles barely: they stand off her by the tail's own set).
   Her pose is not touched; it is the tail's chain that gives (it hung off her legs in a loop through the gullet, 30.3 s section) */
const SEC_TPG = 0.03, SEC_TPK = 0.35, SEC_TPX = /^(hips|thigh|shin)/; let _secTP = null, _secTPn = -1;
function secTailPress(x, w, f, tk = SEC_TPK, tg = SEC_TPG) {
  if (!BP.a || BP.n <= 0) return; if (_secTPn !== BP.n) { _secTP = []; for (let k = 0; k < BP.n; k++) if (SEC_TPX.test(BP.part[k])) _secTP.push(k); _secTPn = BP.n; }
  let best = 1e9, bx = 0, by = 0, bz = 0;
  for (const k of _secTP) { const o = k * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], dx = BP.b[o] - ax, dy = BP.b[o + 1] - ay, dz = BP.b[o + 2] - az, l2 = dx * dx + dy * dy + dz * dz;
    const h = l2 > 1e-12 ? clamp(((x.x - ax) * dx + (x.y - ay) * dy + (x.z - az) * dz) / l2, 0, 1) : 0, px = ax + h * dx, py = ay + h * dy, pz = az + h * dz, d = Math.hypot(x.x - px, x.y - py, x.z - pz) - BP.r[k];
    if (d < best) { best = d; bx = px; by = py; bz = pz; } }
  const ex = best - tg; if (!(ex > 0) || best > 0.5) return;
  const L = Math.hypot(x.x - bx, x.y - by, x.z - bz) || 1, k = Math.min(1, tk * w * sm(0.1, 0.35, f)) * ex / L; x.x -= (x.x - bx) * k; x.y -= (x.y - by) * k; x.z -= (x.z - bz) * k; }
/* swing each bone so it points at its simulated child particle; keep the result as local quaternions */
function secSolve() {
  for (const c of SEC.chains) {
    const n = c.bones.length; let parentQ = null;
    for (let i = 0; i < n; i++) {
      const b = c.bones[i], qa = b.getWorldQuaternion(new THREE.Quaternion());
      const fy = F20B && c.braid && c.Y, da = c.T1[i + 1].clone().sub(c.T1[i]).normalize(), ds = fy ? c.Y[i + 1].clone().sub(c.Y[i]).normalize() : c.X[i + 1].clone().sub(c.X[i]).normalize();
      _sq.setFromUnitVectors(da, ds); const ang = 2 * Math.acos(clamp(_sq.w, -1, 1)), mA = fy && !c.noLag ? 9 : c.braid && BRD.gut && BRD.boldGul ? 3.0 : c.maxAng; if (ang > mA) _sq.slerp(new THREE.Quaternion(), 1 - mA / ang);   // (round 16, b16g, bold gullet: a braid follows its sim, held in her shell; capped at 1.4 rad its drawn bones kept to the rest pose, which in the tube points out through the wall: 114 verts 17 mm out at 31.6)
      const qw = _sq.clone().multiply(qa);
      const pq = i === 0 || !parentQ ? b.parent.getWorldQuaternion(new THREE.Quaternion()) : parentQ;
      c.out[i].copy(pq.clone().invert().multiply(qw)); parentQ = qw;
    }
  }
}
function secApply() { for (const c of SEC.chains) if (c.ok) c.bones.forEach((b, i) => b.quaternion.copy(c.out[i])); char.updateMatrixWorld(true); }

/* ---------- lost props: the hat is knocked off at the trip and left on the ground; the pack is torn away at the lip ---------- */
const T_HATOFF = T_TRIP + 0.12, T_PACKOFF = T_EDGE + 0.05;
const LOST = { hat0: null, pack0: null };
const hatLost = (tt) => tt >= T_HATOFF && (escapeAt === null || escapeAt > T_HATOFF);
const packLost = (tt) => tt >= T_PACKOFF && (escapeAt === null || escapeAt > T_PACKOFF);
function lostPropsPrep(tt) {   // cache where the hat / pack were (world) at the moment they came off: the analytic pose at that instant
  if ((hatLost(tt) && !LOST.hat0) || (packLost(tt) && !LOST.pack0)) {
    if (R.hat.parent !== R.hatAnchor) { R.hatAnchor.add(R.hat); R.hat.position.set(0, 0, 0); R.hat.quaternion.identity(); R.hat.scale.set(1, 1, 1); }
    if (R.pack.parent !== R.packAnchor) { R.packAnchor.add(R.pack); R.pack.position.set(0, 0, 0); R.pack.quaternion.identity(); }
    if (hatLost(tt) && !LOST.hat0) { applyPoseCore(poseBase(T_HATOFF), T_HATOFF); char.updateMatrixWorld(true); LOST.hat0 = R.hat.matrixWorld.clone(); }
    if (packLost(tt) && !LOST.pack0) { applyPoseCore(poseBase(T_PACKOFF), T_PACKOFF); char.updateMatrixWorld(true); LOST.pack0 = R.pack.matrixWorld.clone(); }
  }
}
function placeLost(obj, M0, tau, v0, rest, restQ, flight) {
  const p0 = new V(), q0 = new THREE.Quaternion(), s0 = new V(); M0.decompose(p0, q0, s0);
  if (obj.parent !== scene) scene.add(obj);
  const g = 9.81;
  // ballistic toward the rest point; the flight time is fixed so it always lands exactly there
  const u = clamp(tau / flight, 0, 1), p = p0.clone().lerp(rest, u); p.y = lerp(p0.y, rest.y, u) + v0 * flight * u * (1 - u) - 0 * g;
  const q = q0.clone().slerp(restQ, easeOut(u)); if (u < 1) q.multiply(_sq2.setFromAxisAngle(new V(1, 0.3, 0.2).normalize(), Math.sin(u * Math.PI) * 2.2));
  const settle = tau > flight ? Math.exp(-(tau - flight) * 9) * Math.sin((tau - flight) * 30) * 0.06 : 0;
  q.multiply(_sq2.setFromAxisAngle(new V(1, 0, 0), settle));
  obj.position.copy(p); obj.quaternion.copy(q); obj.scale.copy(s0);   // (s0: the hat keeps the head's run-time scale, PROP.head)
}
/* the lowest point of a prop (its meshes' vertices, in its own frame) once turned by q: so it can be set down on the ground exactly */
function lowestY(obj, q) {
  const key = q.toArray().map((x) => x.toFixed(5)).join(","); obj.userData.lowY = obj.userData.lowY || {}; if (obj.userData.lowY[key] !== undefined) return obj.userData.lowY[key];
  const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), par = obj.parent; obj.position.set(0, 0, 0); obj.quaternion.copy(q); obj.updateMatrix();
  const inv = new THREE.Matrix4(); let m = 0; const v = new V();
  obj.updateMatrixWorld(true); inv.copy(obj.matrixWorld).invert().premultiply(obj.matrix);
  obj.traverse((o) => { if (!o.isMesh) return; const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y < m) m = v.y; } });
  obj.position.copy(p0); obj.quaternion.copy(q0); obj.updateMatrix(); if (par) obj.updateMatrixWorld(true);
  return (obj.userData.lowY[key] = m);
}
function lostPropsAt(tt) {
  if (hatLost(tt) && LOST.hat0) {
    const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, awayYaw + 2.1, 0.06, "YXZ"));
    const rest = S2.clone().addScaledVector(away, 0.95).addScaledVector(side, 0.55).setY(0.003 - lowestY(R.hat, restQ));   // the brim's lowest edge on the dirt, not in it
    placeLost(R.hat, LOST.hat0, tt - T_HATOFF, 1.6, rest, restQ, 0.55);
  } else if (R.hat.parent !== R.hatAnchor) { R.hatAnchor.add(R.hat); R.hat.position.set(0, 0, 0); R.hat.quaternion.identity(); R.hat.scale.set(1, 1, 1); }
  if (packLost(tt) && LOST.pack0) {
    const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.1, awayYaw + 0.7, 0, "YXZ"));
    const rest = PIT.clone().addScaledVector(away, RIM + 0.4).addScaledVector(side, 0.75).sub(new V(0, -0.175, -0.085).applyQuaternion(restQ).setY(0)).setY(0.003 - lowestY(R.pack, restQ));
    placeLost(R.pack, LOST.pack0, tt - T_PACKOFF, 0.9, rest, restQ, 0.45);
  } else if (R.pack.parent !== R.packAnchor) { R.packAnchor.add(R.pack); R.pack.position.set(0, 0, 0); R.pack.quaternion.identity(); }
  (R.packStraps || []).forEach((m) => { m.visible = !packLost(tt); });
}
