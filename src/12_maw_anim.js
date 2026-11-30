/* ---------- pit maw animation: petals, lip, the throat's soft walls, heartbeat glow, heaving earth ----------
   The story here is goals and pressures; the motion is the soft body's (07b_softbody.js): the petals are sprung chains servoed to
   mawAngle, the lip a sprung ring, the funnel a mass-spring cage that her body pushes out and that squeezes back. */
// the petals' hinge angle the story asks for: 2.78 lies open on the ground, ~0 is shut. A pure function of t (each petal follows it a beat late).
function mawAngle(t) {
  let a = 2.78 + 0.03 * Math.sin(t * 1.2);
  const tw = pulse(T_TWITCH, 0.6, t);                                      // the poke: petals twitch, settle
  a -= 0.35 * tw * Math.abs(Math.sin((t - T_TWITCH) * 28));
  a = lerp(a, 2.1, sm(T_BURST - 0.08, T_BURST + 0.25, t));
  a = lerp(a, 1.75, sm(T_PRONE, T_EDGE, t));
  a = lerp(a, 1.22, sm(T_HANG - 0.8, T_HANG, t));
  if (escapeAt === null) { a = lerp(a, 0.98, sm(T_POP, T_DEEP, t)); a = lerp(a, 0.72, sm(T_TOOTH, T_SNAP - 0.1, t)); a = lerp(a, 0.55, sm(T_POV, T_SNAP - 0.05, t)); }
  const SN = snapT(), aPre = a;
  if (t >= SN) {
    const d = t - SN;
    a = d < 0.09 ? lerp(aPre, -0.07, easeIn(d / 0.09)) : -0.07;            // the slam: the bounce and the ring-out are the springs' own
    if (escapeAt === null) a = lerp(a, 2.78, sm(T_AFTER + 0.6, T_AFTER + 2.6, t));   // aftermath: the petals lie back down to wait
  }
  return a;
}
// lub-dub: the heart of the thing, faster as it gets hungry
function mawBeat(t, rate) { const ph = t * rate; return Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI)), 12) + 0.55 * Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI - 0.9)), 14); }
const FUN_MG = MAW_LO ? 0.05 : 0.03;            // how far the funnel wall stands off her proxy (more where the mesh is coarse: chords sag in)
/* its mood at a time: quiver (shudders), hunger, fed (1 until it has eaten), beat */
const mawM = { quiver: 0, hunger: 0, fed: 1, beat: 0 }, _fm = { quiver: 0, hunger: 0, fed: 1, beat: 0 };
function mawMood(t, o) {
  const SN = snapT(), tw = pulse(T_TWITCH, 0.6, t), esc = escapeAt !== null;
  let quiver = sm(T_BURST - 0.1, T_BURST + 0.2, t) * (t < SN ? 1 : 0) + tw * 2;
  if (!esc && t > T_POP && t < T_POP + 0.6) quiver += 3.5 * Math.exp(-(t - T_POP) * 7);
  if (!esc && t > T_BITEHIT && t < T_BITEHIT + 0.6) quiver += 3 * Math.exp(-(t - T_BITEHIT) * 6);   // it feels the bite
  o.quiver = quiver;
  o.hunger = 0.35 * sm(T_TWITCH, T_BURST, t) + 0.65 * sm(T_PRONE, T_HANG, t) + 0.5 * (esc ? 0 : sm(T_POP, T_DEEP, t));
  o.fed = esc ? 1 : 1 - sm(T_AFTER, T_AFTER + 1.5, t);
  o.beat = mawBeat(t, 0.55 + 0.5 * o.hunger * o.fed + (esc ? 0 : 0.3 * sm(T_POP, T_DEEP, t) * o.fed));
  return o;
}
/* -- the unnerving idle (pure functions of t, seek-safe) --
   mawBreath: breathing on a warped clock that slows to a stall, catches and runs on, with a hitch now and then (-1..1, ~)
   mawIdle:   1 while it lies waiting (before the poke; after it has eaten or she got away), 0 while it hunts
   mawRipple: a swallow reflex that runs down the throat every 6-11 s while it waits: its phase 0..1, or -1 between them
   The sag side lags every motion (LAG_SAG s at full sagW): its lip, its petals, its throat's columns, its feelers. */
function mawBreath(t) {
  const ph = 2.1 * t + 1.7 * Math.sin(0.53 * t + 0.4) + 0.9 * Math.sin(1.31 * t + 2.0) + 0.6 * Math.sin(0.19 * t + 1.0);
  return Math.sin(ph) + 0.4 * Math.pow(Math.max(0, Math.sin(0.71 * t + 1.1)), 30) * Math.sin(t * 26);
}
function mawIdle(t) { const esc = escapeAt !== null; return clamp(1 - sm(T_TWITCH - 0.6, T_TWITCH, t) + (esc ? sm(escapeAt + 4, escapeAt + 6, t) : sm(T_AFTER + 2.6, T_AFTER + 4.5, t)), 0, 1); }
const RIP_T = (() => { const a = []; let t = 2.4; while (t < 80) { a.push(t); t += 6 + 5 * hash(a.length, 77); } return a; })(), RIP_DUR = 1.9, LAG_SAG = 0.45;
function mawRipple(t) { for (let i = RIP_T.length - 1; i >= 0; i--) if (RIP_T[i] <= t) return t - RIP_T[i] < RIP_DUR ? (t - RIP_T[i]) / RIP_DUR : -1; return -1; }
const PET_LAG = Array.from({ length: PETALS }, (_, i) => 0.16 * sagW(herAz + ((i + 0.5) / PETALS) * Math.PI * 2));
/* what the story asks of petal i at time tt: its hinge angle and the rest curl of its three bones (breathing fronds, a shudder
   when it is hurt, tips curled down over the mouth when shut). The lag, the whip and the ring-out come from sbPetals. */
function petalTargets(i, tt, out) {
  const a = mawAngle(tt - 0.03 * hash(i, 7) - PET_LAG[i]), shut = clamp((0.9 - a) / 0.96, 0, 1), hg = mawM.hunger, qv = mawM.quiver;
  const spasm = mawIdle(tt) * Math.pow(Math.max(0, Math.sin(tt * (0.37 + 0.31 * hash(i, 3)) + 6.3 * hash(i, 4))), 40);   // now and then one petal curls, alone
  out[0] = a;
  for (let k = 1; k < 4; k++) out[k] = (0.03 + 0.03 * hg) * Math.sin(tt * 1.4 + i * 0.9 - k * 0.8) + qv * 0.014 * Math.sin(tt * 23 + i * 2.1 - k * 1.3) + 0.06 * shut + 0.09 * spasm * (0.6 + 0.4 * Math.sin(tt * 17 + k));
}
/* -- the funnel's cage: goals -- */
const FUN_CR = funWall.cage.CR, FUN_CC = funWall.cage.CC;
const funS = { swallow: false, pre: null, preBuf: null, box: null, hugS: 0, y0: 0, y1: 0, cling: new Float32Array(funWall.cage.n), lipF: new Float32Array(funWall.rowsF), rho0: new Float32Array(funWall.nF),
  lipSpr: sbSpring(22, 0.25), phi0: pitGroup.userData.funnel.userData.phi0, lagC: new Float32Array(FUN_CC), colB: new Float32Array(FUN_CC), colQ: new Float32Array(FUN_CC), idleK: new Float32Array(funWall.cage.n) };
for (let c = 0; c < FUN_CC; c++) { const az = funS.phi0 + (c / FUN_CC) * 2 * Math.PI; funS.lagC[c] = LAG_SAG * sagW(Math.atan2(Math.cos(az), Math.sin(az))); }
{ const W = funWall, b = W.base; for (let j = 0; j < W.rowsF; j++) funS.lipF[j] = 1 - sm(0.9, 0.985, j / (W.rowsF - 1));
  for (let i = 0; i < W.nF; i++) funS.rho0[i] = Math.hypot(b[i * 3], b[i * 3 + 2]);
  W.WS.set(b); funWall.cage.pin.fill(1, (FUN_CR - 1) * FUN_CC); }
const funRowY = (r) => lerp(-3.62, 0.05, r / (FUN_CR - 1));
function funGoals(tt, g) {
  const m = mawMood(tt, _fm), esc = escapeAt !== null, SN = snapT(), amp = 0.11 * m.hunger * m.fed, deepNow = !esc && tt >= T_POP;
  const tw = pulse(T_TWITCH, 0.35, tt), hurt = esc ? 0 : pulse(T_POP, 0.4, tt) + pulse(T_BITEHIT, 0.4, tt), slam = pulse(SN, 0.45, tt);
  const gulpA = esc ? 0 : sm(T_GULP - 0.3, T_GULP - 0.1, tt) * (1 - sm(T_GULP + 0.5, T_GULP + 0.9, tt)), gulpY = lerp(-0.4, -4.0, sm(T_GULP - 0.25, T_GULP + 0.5, tt));
  const cl = funS.cling, hugS = funS.swallow ? funS.hugS : 0, idle = mawIdle(tt), FL = funS.lagC;
  if (idle > 0) for (let c = 0; c < FUN_CC; c++) { const tc = tt - FL[c]; funS.colB[c] = mawBreath(tc); funS.colQ[c] = mawRipple(tc); }
  for (let r = 0, i = 0; r < FUN_CR; r++) {
    const y = funRowY(r), deep = sm(-0.2, -1.5, y), rings = 0.045 * sm(-1.6, -2.6, y);
    let k = 1 - amp * Math.pow(Math.max(0, Math.sin(y * 3.2 - tt * 6.5)), 3) * (deepNow ? 1 - sm(-1.5, -1.2, y) : 1 - sm(-0.55, -0.05, y)) - 0.014 * m.beat * m.hunger * deep;
    if (idle > 0) for (let c = 0; c < FUN_CC; c++) {                          // waiting: it breathes (hitching), the deep muscle rings flex, a swallow runs down now and then
      const tc = tt - FL[c], q = funS.colQ[c], yr = q < 0 ? 9 : lerp(-0.3, -3.5, q * q * (3 - 2 * q));
      funS.idleK[r * FUN_CC + c] = idle * (0.022 * funS.colB[c] * deep - rings * Math.pow(0.5 + 0.5 * Math.sin(y * 8.5 - tc * 1.25 + 0.8 * Math.sin(tc * 0.41)), 4)
        - (q < 0 ? 0 : 0.2 * Math.sin(Math.PI * q) * Math.exp(-Math.pow((y - yr) / 0.38, 2))));
    }
    k -= 0.07 * tw * deep + 0.08 * hurt * sm(-0.1, -0.9, y) + 0.1 * slam * sm(0, -0.8, y);                // the poke, the wounds, the slam: it clenches
    k -= 0.24 * gulpA * Math.exp(-Math.pow((y - gulpY) / 0.5, 2));                                         // the gulp: a ring of contraction runs down the throat behind her
    if (hugS > 0) k -= 0.24 * hugS * sm(funS.y0 - 0.5, funS.y0, y) * (1 - sm(funS.y1, funS.y1 + 0.5, y)); // and where she is, it closes on her
    for (let c = 0; c < FUN_CC; c++, i++) g[i] = r === FUN_CR - 1 ? 1 : Math.max(0.35, k - cl[i] + 0.01 * m.quiver * Math.sin(tt * 31 + c * 1.7 + r * 0.9) + (idle > 0 ? funS.idleK[i] : 0));
  }
}
/* -- the funnel's fine grid: skinned from the cage, then clamped out past her (pitGroup space) -- */
function funPass(t, write) {
  const W = funWall, KF = W.KF, WS = W.WS, PM = W.PM, base = W.base, np = W.rowsF, cols = W.colsF, CC = FUN_CC, lipF = funS.lipF, R0 = funS.rho0, sw = funS.swallow, pre = funS.pre, box = funS.box;
  const mx = W.nMax, sx = W.nSum, ct = W.nCnt, by0 = sw ? BP.box[1] - FUN_MG : 0, by1 = sw ? BP.box[4] + FUN_MG : 0;
  let r0 = 1e9, r1 = -1;
  for (let j = 0; j < np; j++) {
    const lf = lipF[j], y = base[j * 3 + 1], rays = sw && y > by0 && y < by1, nr = W.nodeRow[j] * CC;
    for (let i = 0; i < cols; i++) {
      const vi = i * np + j, o = vi * 3, k = 1 + (KF[vi] - 1) * lf; let x = base[o] * k, z = base[o + 2] * k, push = 0;
      if (rays) {
        const q0 = R0[vi], e = bodyRayExit(PIT.x, y, PIT.z, base[o] / q0, 0, base[o + 2] / q0, FUN_MG, q0 + WALL_SLACK, 0);
        if (e > 0) { const kq = e / q0, nd = nr + W.nodeCol[i]; if (kq > mx[nd]) mx[nd] = kq; sx[nd] += kq; ct[nd]++; if (e > q0 * k) { push = e - q0 * k; if (j < r0) r0 = j; if (j > r1) r1 = j; } }
      } else if (pre && inBox(box, x, y, z)) { cling(x, y, z, pre, 0, 0.45, _cl); PM[vi] = 0; WS[o] = _cl.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z; continue; }
      PM[vi] = push; WS[o] = x; WS[o + 1] = y; WS[o + 2] = z;
    }
  }
  sbNeedEnd(W, 0.6);
  if (r1 >= 0) {                                                             // the clamp spreads into a bulge round her, then anything still inside her leaves along her own normal
    sbSpread(W, r0, r1);
    for (let j = W.sr0; j <= W.sr1; j++) for (let i = 0; i < cols; i++) {
      const vi = i * np + j, m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3, rr = Math.hypot(WS[o], WS[o + 2]) || 1, f = 1 + m / rr; WS[o] *= f; WS[o + 2] *= f;
      _cl.set(WS[o] + PIT.x, WS[o + 1], WS[o + 2] + PIT.z); if (bodyPushOut(_cl, FUN_MG) > 0) { WS[o] = _cl.x - PIT.x; WS[o + 1] = _cl.y; WS[o + 2] = _cl.z - PIT.z; }
    }
  }
  if (write) sbShow(W, 0, 0, 0, 1, 1, 1);
}
/* the mean stretch of the funnel's cage at height y (the teeth ride it) */
function funKAt(y) {
  const C = funWall.cage, x = clamp((y + 3.62) / 3.67, 0, 1) * (FUN_CR - 1), r = Math.min(FUN_CR - 2, Math.floor(x)), f = x - r; let a = 0, b = 0;
  for (let c = 0; c < FUN_CC; c++) { a += C.k[r * FUN_CC + c]; b += C.k[(r + 1) * FUN_CC + c]; }
  return (a + (b - a) * f) / FUN_CC;
}
function pitAnim(t) {
  herContain(t);                                                           // Act IV: nothing of her pokes out of the throat, gullet or stomach (11b)
  const SN = snapT(), esc = escapeAt !== null, m = mawMood(t, mawM), quiver = m.quiver, hunger = m.hunger, fed = m.fed, beat = m.beat;
  fleshU.uTime.value = t; fleshU.uBeat.value = beat; fleshU.uHunger.value = 0.15 + 0.85 * clamp(hunger, 0, 1) * (0.25 + 0.75 * fed);
  // petals: sprung chains. Each hinge is servoed to the story's angle (a beat later than the last petal) against the stop where the
  // jaws meet; the bones further out are thrown by it, so the tips trail when the petals move, whip past when they stop, and ring
  const A = sbPetals(t, petalTargets);
  petals.forEach((p, i) => {
    p.rotation.x = -(A[i * 4] + quiver * 0.04 * Math.sin(t * 31 + i * 1.7));
    const bones = p.userData.bones; for (let k = 1; k < 4; k++) bones[k].rotation.x = A[i * 4 + k];
  });
  // the lip: a sprung ring; the slam drives it down and it wobbles back; the gums work against it
  const breathe = sbSpringTo(funS.lipSpr, t, lipTarget(t));
  pitGroup.userData.lip.scale.set(breathe, breathe, 1); const gs = 1 - 0.5 * (breathe - 1) + 0.01 * beat * hunger; pitGroup.userData.gum.scale.set(gs, gs, 1);
  const skipLip = !esc && t > T_GULP + 1.5 && t < T_AFTER;
  if (!skipLip) lipYield(t);
  // the funnel: hunger ripples run down the throat, it throbs with the beat, flinches when it is hurt, gulps; where she is it closes
  // on her and her body holds it off
  const inPit = !esc ? t >= T_EDGE && t < T_GULP + 0.6 : t >= T_EDGE && t < escapeAt + 0.6;
  const hugW = inPit ? (0.3 + 0.35 * quiver * 0.2 + 0.4 * sm(T_POP, T_DEEP, t) + 0.3 * sm(T_IN - 0.3, T_IN + 0.6, t)) * (esc ? 1 - sm(escapeAt, escapeAt + 0.5, t) : 1) : 0;
  const swallow = !esc && t >= T_IN - 0.5;                                    // Act IV: the walls clamp to her proxy (11b) and bulge round her
  const skipFunnel = !esc && t > T_GULP + 1.5 && t < T_AFTER;               // the camera is down the gullet: nobody sees the funnel
  funS.swallow = swallow && t < T_GULP + 1.5; funS.pre = null; funS.hugS = hugW;
  if (funS.swallow) { const b = (BP.t === t ? BP : updateBodyProxy()).box; funS.y0 = b[1]; funS.y1 = b[4]; }
  const cl = funS.cling;
  if (hugW > 0 && !swallow) {                                                // before the swallow: the wall is drawn to her where she hangs in it
    const body = updateHerBody(), pre = funS.preBuf || (funS.preBuf = body.map(() => ({ p: new V(), r: 0 })));
    body.forEach((b, q) => { pre[q].p.copy(b.p).sub(PIT); pre[q].r = b.r + 0.02; }); funS.pre = pre; funS.box = bodyBox(pre, 0.45);
    for (let r = 0, i = 0; r < FUN_CR; r++) {
      const y = funRowY(r), rad = funnelR(clamp(y, -3.62, 0)), fade = 1 - sm(-0.5, -0.05, y);
      for (let c = 0; c < FUN_CC; c++, i++) {
        const az = funS.phi0 + (c / FUN_CC) * 2 * Math.PI, x = Math.sin(az) * rad, z = Math.cos(az) * rad; let d = 0.45;
        if (inBox(funS.box, x, y, z)) for (const b of pre) { const e = Math.hypot(b.p.x - x, b.p.y - y, b.p.z - z) - b.r; if (e < d) d = e; }
        cl[i] = d < 0.45 ? hugW * fade * Math.max(0, d) * (1 - d / 0.45) * (1 - d / 0.45) / rad : 0;
      }
    }
  } else cl.fill(0);
  if (!skipFunnel) sbAdvance(funWall, t, funGoals, funPass);
  teethRings.forEach((r, i) => { const k = skipFunnel ? 1 : funKAt(r.userData.y); r.scale.set(k, 1, k); r.rotation.y = 0.05 * Math.sin(t * 0.6 + i) * (i < 2 || i === 5 ? 0 : 1); });
  pitGlow.intensity = 0.6 + 0.6 * sm(T_TWITCH, T_BURST, t) + 0.12 * Math.sin(t * 3) + 0.85 * (escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_AFTER, T_AFTER + 2, t)) : 0) + (0.25 + 0.6 * hunger) * beat;
  pitGroup.userData.funnel.material.userData.flesh.uGlowCol.value.copy(pitGroup.userData.funnel.userData.glow0).multiplyScalar(escapeAt === null ? 1 - 0.7 * sm(T_IN - 0.3, T_IN + 0.3, t) : 1);
  if (escapeAt === null) pitGlow.intensity *= 1 - 0.55 * sm(T_IN, T_GULP, t);   // in the throat with her it would flood the walls
  pitGlow.position.y = -1.8 + 0.7 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  throatGlow.material.opacity = (0.12 + 0.18 * hunger + 0.3 * beat * (0.3 + hunger)) * fed;
  throatGlow.scale.setScalar(0.85 + 0.25 * beat);
  // the ground around the maw heaves up with the roar and shudders with every big pull
  if (!skipFunnel) feelerAnim(t);
  const hv = 0.012 * mawIdle(t) * (0.6 + 0.4 * mawBreath(t - 0.25)) + 0.14 * pulse(T_BURST - 0.05, 1.4, t) + 0.1 * pulse(T_POP, 0.8, t) + 0.1 * pulse(T_YANK, 0.6, t) + 0.3 * pulse(snapT(), 1.6, t) + 0.05 * hunger * Math.abs(Math.sin(t * 2.1));
  pitGroup.userData.heave = hv;
  const hp = heaveRing.geometry.attributes.position, hb = heaveRing.userData.base;
  for (let i = 0; i < hp.count; i++) { const x = hb[i * 3], y = hb[i * 3 + 1], r = Math.hypot(x, y), u = clamp((r - RIM) / 2.2, 0, 1); hp.array[i * 3 + 2] = hv * Math.pow(1 - u, 2) * (0.8 + 0.2 * Math.sin(Math.atan2(y, x) * 7 + t * 3)); }
  hp.needsUpdate = true;
  // tendrils rise from the dirt around the clearing and grope
  const up = new V(0, 1, 0); pitAnim.f = (pitAnim.f || 0) + 1;
  for (const td of tendrils) {
    if ((pitAnim.f + td.i) % 2) continue;
    const rise = escapeAt !== null && t > escapeAt ? 1 - sm(escapeAt + 0.2, escapeAt + 1.2, t) : sm(T_BURST + td.delay, T_BURST + td.delay + 0.5, t) * (escapeAt === null ? 1 - sm(T_SNAP + 0.2, T_SNAP + 1.0, t) : 1);
    td.mesh.visible = rise > 0.02 && S.clutter !== "lean"; if (!td.mesh.visible) continue;
    const L = td.len * rise, toward = char.position.clone().sub(td.base).setY(0).normalize(), pts = [td.base.clone().setY(-0.1)];
    for (let k = 1; k <= 5; k++) { const s = k / 5; pts.push(td.base.clone().addScaledVector(up, L * s).addScaledVector(toward, 0.5 * L * s * s * (0.7 + 0.3 * Math.sin(t * 3 + td.ph))).addScaledVector(side, 0.15 * L * Math.sin(t * 5 + td.ph + s * 4))); }
    td.mesh.geometry.dispose(); td.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.035 * (0.6 + 0.4 * rise), 5, false);
  }
  // the bandana snagged on a petal, flapping in the aftermath
  bandanaFlag.visible = escapeAt === null && t > T_SNAP + 0.05;
  if (bandanaFlag.visible) { const bp = bandanaFlag.geometry.attributes.position, bb = bandanaFlag.userData.base; for (let i = 0; i < bp.count; i++) { const x = bb[i * 3]; bp.array[i * 3 + 2] = 0.03 * (x + 0.08) * Math.sin(t * 9 + x * 20); } bp.needsUpdate = true; }
}
// the tooth she breaks off is one of these teeth: same curve, same stained enamel
{ const g = toothGeo(0.44, 0.15, 0.7); g.translate(0, -0.22, -g.userData.tip.z / 2); grabTooth.geometry.dispose(); grabTooth.geometry = g; grabTooth.material = toothMat; }

/* the lip's breathing (its scale: the spring's target): hitching breath, the shudders, the hunger's beat, the slam. Pure function of t. */
function lipTarget(t) { const m = mawMood(t, _fm); return 1 + 0.024 * mawBreath(t) + 0.04 * m.quiver * Math.sin(t * 9) + 0.012 * m.beat * m.hunger - 0.07 * pulse(snapT(), 0.3, t); }
/* ---------- the lip and the gums move in sections, then give under her ----------
   Motion (pure function of t, written from the rest shape every frame): seven sections round the ring twitch on their own irregular
   clocks (a sharp clench in and up, a flutter), and the sag side lags the ring's breathing (it moves as lipTarget did LAG_SAG s ago).
   Then wherever her body (the proxy, at about her skin) lies on them, their vertices are pressed out of it (lipYield's dent, as before). */
const LIP_SEC = 7, LIP_SEC_AZ = Array.from({ length: LIP_SEC }, (_, k) => herAz + 0.9 + k * (2 * Math.PI - 1.8) / (LIP_SEC - 1)), _lipTw = new Float32Array(LIP_SEC);
function lipMoveInit(m) {
  const B = m.userData.base, n = B.length / 3, W = new Float32Array(n * LIP_SEC), RX = new Float32Array(n), RY = new Float32Array(n), SG = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = B[i * 3], y = B[i * 3 + 1], th = Math.atan2(y, x), l = Math.hypot(x, y) || 1; RX[i] = x / l; RY[i] = y / l; SG[i] = sagW(th) * l;
    for (let k = 0; k < LIP_SEC; k++) W[i * LIP_SEC + k] = Math.exp(-Math.pow(angD(th, LIP_SEC_AZ[k]) / 0.3, 2)) * herMask(th); }
  m.userData.mv = { W, RX, RY, SG };
}
const _lyW = new V(), _lyI = new THREE.Matrix4();
function lipYield(t) {
  if (char.visible) updateBodyProxy();
  const b = BP.box, ringR = RIM + 0.3, lag = lipTarget(t - LAG_SAG) - lipTarget(t), awake = 0.5 + 0.5 * mawIdle(t) + 0.6 * mawM.quiver;
  for (let k = 0; k < LIP_SEC; k++) { const ph = t * (0.45 + 0.09 * k) + 1.7 * k + 0.6 * Math.sin(t * 0.31 + k), s = Math.pow(Math.max(0, Math.sin(ph)), 26); _lipTw[k] = awake * s * (1 + 0.35 * Math.sin(t * 41 + k * 3)); }
  const near = char.visible && BP.t !== null && b[1] < 0.35 && b[4] > -0.35 && b[0] < PIT.x + ringR && b[3] > PIT.x - ringR && b[2] < PIT.z + ringR && b[5] > PIT.z - ringR;
  for (const [m, amp] of [[pitGroup.userData.lip, 0.03], [pitGroup.userData.gum, 0.02]]) {
    const P = m.geometry.attributes.position, A = P.array; if (!m.userData.base) m.userData.base = A.slice(); const B = m.userData.base;
    if (!m.userData.mv) lipMoveInit(m); const { W, RX, RY, SG } = m.userData.mv;
    for (let i = 0, n = B.length / 3; i < n; i++) {
      let tw = 0; for (let k = 0, o = i * LIP_SEC; k < LIP_SEC; k++) tw += W[o + k] * _lipTw[k];
      const dr = -amp * tw + SG[i] * lag, o = i * 3;
      A[o] = B[o] + RX[i] * dr; A[o + 1] = B[o + 1] + RY[i] * dr; A[o + 2] = B[o + 2] - 0.6 * amp * tw;
    }
    if (!near) { P.needsUpdate = true; m.userData.dented = false; continue; }
    m.updateMatrixWorld(true); const e = m.matrixWorld.elements; _lyI.copy(m.matrixWorld).invert(); let any = false;
    for (let i = 0; i < A.length; i += 3) {
      const x = A[i], y = A[i + 1], z = A[i + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (wx < b[0] - 0.02 || wx > b[3] + 0.02 || wy < b[1] - 0.02 || wy > b[4] + 0.02 || wz < b[2] - 0.02 || wz > b[5] + 0.02) continue;
      _lyW.set(wx, wy, wz); let hit = false;
      for (let k = 0; k < BP.nc; k++) { if (!clNear(k, _lyW.x, _lyW.y, _lyW.z, 0.01)) continue;
        for (let j = BP.ci0[k]; j < BP.ci1[k]; j++) { const R0 = BP.r[j] * 0.85 + 0.008, d = capAxisDist(j, _lyW.x, _lyW.y, _lyW.z); if (d < R0 && d > 1e-6) { _lyW.sub(_bpq).multiplyScalar(R0 / d).add(_bpq); hit = true; } } }
      if (hit) { _lyW.applyMatrix4(_lyI); A[i] = _lyW.x; A[i + 1] = _lyW.y; A[i + 2] = _lyW.z; any = true; }
    }
    P.needsUpdate = true; m.userData.dented = any; if (any) m.geometry.computeBoundingSphere();
  }
}
/* ---------- the feelers (07c_maw_gross.js): small tentacles low in the throat, flexing and groping in its dark while it waits, quicker while it
   hunts; drawn back flat into the wall (length 0) from when she goes prone at the edge until it has eaten or she got away. Pure function of t. */
const _fd = new V(), _fs = new V(), _fb = new V(), _fp = new V(), _fUp = new V(0, 1, 0);
function feelerAnim(t) {
  const F = GROSS.feelers, mesh = F.mesh, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array, esc = escapeAt !== null;
  const ext = clamp(1 - sm(T_PRONE, T_EDGE, t) + (esc ? sm(escapeAt + 2, escapeAt + 4, t) : sm(T_AFTER + 2.6, T_AFTER + 4.5, t)), 0, 1), hunt = 1 + 1.2 * mawM.hunger;
  mesh.visible = ext > 0.01; if (!mesh.visible) return;
  const per = FEEL_S * FEEL_R + 1;
  F.list.forEach((f, fi) => {
    const tt = t - f.lag, ca = Math.cos(f.az), sa = Math.sin(f.az), rad = funnelR(f.y) * (1 + funIrr(f.az, f.y)) * funKAt(f.y) - 0.01, L = f.len * ext / (FEEL_S - 1), b = fi * per;
    _fp.set(ca * rad, f.y, sa * rad); let o = b * 3;
    for (let s = 0; s < FEEL_S; s++) {
      const u = s / (FEEL_S - 1), al = 0.35 + 0.9 * u * (0.5 + 0.5 * Math.sin(tt * f.w1 * hunt + f.ph - u * 2.4)), be = 1.1 * u * Math.sin(tt * f.w2 * 0.6 * hunt + f.ph * 1.7 - u * 1.8);
      _fd.set(-ca, 0, -sa).multiplyScalar(Math.cos(al) * Math.cos(be)).addScaledVector(_fUp, Math.sin(al)).addScaledVector(_fs.set(-sa, 0, ca), Math.cos(al) * Math.sin(be)).normalize();
      if (s > 0) _fp.addScaledVector(_fd, L);
      _fs.crossVectors(_fd, _fUp); if (_fs.lengthSq() < 1e-6) _fs.set(1, 0, 0); _fs.normalize(); _fb.crossVectors(_fs, _fd);
      const r = (f.rad * Math.pow(1 - 0.85 * u, 0.8) + 0.002) * Math.sqrt(ext);
      for (let k = 0; k < FEEL_R; k++, o += 3) { const a = (k / FEEL_R) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), nx = _fs.x * c + _fb.x * sn, ny = _fs.y * c + _fb.y * sn, nz = _fs.z * c + _fb.z * sn;
        P[o] = _fp.x + nx * r; P[o + 1] = _fp.y + ny * r; P[o + 2] = _fp.z + nz * r; N[o] = nx; N[o + 1] = ny; N[o + 2] = nz; }
    }
    _fp.addScaledVector(_fd, L * 0.5); P[o] = _fp.x; P[o + 1] = _fp.y; P[o + 2] = _fp.z; N[o] = _fd.x; N[o + 1] = _fd.y; N[o + 2] = _fd.z;
  });
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true;
}
