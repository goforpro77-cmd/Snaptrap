/* ---------- pit maw animation: petals (with follow-through), lip, throat ripple and cling, heartbeat glow, heaving earth ---------- */
// the petals' hinge angle: 2.78 lies open on the ground, ~0 is shut. A pure function of t, so a petal can sample its own past (lag).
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
    a = d < 0.11 ? lerp(aPre, -0.06, easeIn(d / 0.11)) : -0.06 + 0.05 * Math.exp(-d * 7) * Math.sin(d * 45);
    if (escapeAt === null) a = lerp(a, 2.78, sm(T_AFTER + 0.6, T_AFTER + 2.6, t));   // aftermath: the petals lie back down to wait
  }
  return a;
}
// lub-dub: the heart of the thing, faster as it gets hungry
function mawBeat(t, rate) { const ph = t * rate; return Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI)), 12) + 0.55 * Math.pow(Math.max(0, Math.sin(ph * 2 * Math.PI - 0.9)), 14); }
const PETAL_LAG = [0, 0.04, 0.08, 0.12], FUN_MG = 0.026;
function pitAnim(t) {
  herContain(t);                                                           // Act IV: nothing of her pokes out of the throat, gullet or stomach (11b)
  const SN = snapT(), tw = pulse(T_TWITCH, 0.6, t);
  let quiver = sm(T_BURST - 0.1, T_BURST + 0.2, t) * (t < SN ? 1 : 0) + tw * 2;
  if (escapeAt === null && t > T_POP && t < T_POP + 0.6) quiver += 3.5 * Math.exp(-(t - T_POP) * 7);
  if (escapeAt === null && t > T_BITEHIT && t < T_BITEHIT + 0.6) quiver += 3 * Math.exp(-(t - T_BITEHIT) * 6);   // it feels the bite
  const hunger = 0.35 * sm(T_TWITCH, T_BURST, t) + 0.65 * sm(T_PRONE, T_HANG, t) + 0.5 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  const fed = escapeAt === null ? 1 - sm(T_AFTER, T_AFTER + 1.5, t) : 1;
  const beat = mawBeat(t, 0.55 + 0.5 * hunger * fed + (escapeAt === null ? 0.3 * sm(T_POP, T_DEEP, t) * fed : 0));
  fleshU.uTime.value = t; fleshU.uBeat.value = beat; fleshU.uHunger.value = 0.15 + 0.85 * clamp(hunger, 0, 1) * (0.25 + 0.75 * fed);
  // petals: each samples the hinge curve a beat later than the last (stagger), and each bone a little later again,
  // so the tips trail the roots when the petals move and whip past them when they stop
  petals.forEach((p, i) => {
    const di = 0.03 * hash(i, 7), a = mawAngle(t - di), q = quiver * 0.04 * Math.sin(t * 31 + i * 1.7);
    p.rotation.x = -(a + q);
    const bones = p.userData.bones, shut = clamp((0.9 - a) / 0.96, 0, 1), tau = t - (SN + di);
    let prev = 0;
    for (let k = 1; k < 4; k++) {
      const lag = mawAngle(t - di - PETAL_LAG[k]) - a;
      let b = -(lag - prev) * 0.75; prev = lag;
      b += (0.03 + 0.03 * hunger) * Math.sin(t * 1.4 + i * 0.9 - k * 0.8) + quiver * 0.025 * Math.sin(t * 23 + i * 2.1 - k * 1.3);   // breathing fronds, a wave down each
      b += 0.06 * shut;                                                                       // shut: the tips curl down over the mouth
      if (tau > 0 && tau < 2) b += 0.2 * Math.exp(-tau * 4.2) * Math.sin(tau * 24 - k * 1.1) * (0.4 + 0.3 * k);   // the slam rings out along each petal
      bones[k].rotation.x = b;
    }
  });
  const breathe = 1 + 0.025 * Math.sin(t * 2.1) + 0.04 * quiver * Math.sin(t * 9) + 0.012 * beat * hunger;
  pitGroup.userData.lip.scale.set(breathe, breathe, 1); const gs = 1 - 0.5 * (breathe - 1) + 0.01 * beat * hunger; pitGroup.userData.gum.scale.set(gs, gs, 1);   // the gums work against the lip
  // the funnel: hunger ripples run down the throat, the whole of it throbs with the beat, and where she is it closes round her
  const amp = 0.11 * hunger * fed, deepNow = escapeAt === null && t >= T_POP;
  const wave = (y) => 1 - amp * Math.pow(Math.max(0, Math.sin(y * 3.2 - t * 6.5)), 3) * (deepNow ? 1 - sm(-1.5, -1.2, y) : 1 - sm(-0.55, -0.05, y)) - 0.012 * beat * hunger * sm(-0.2, -1.5, y);
  const fn = pitGroup.userData.funnel, base = fn.userData.base, pos = fn.geometry.attributes.position, arr = pos.array;
  const inPit = escapeAt === null ? t >= T_EDGE && t < T_GULP + 0.6 : t >= T_EDGE && t < escapeAt + 0.6;
  const hugW = inPit ? (0.3 + 0.35 * quiver * 0.2 + 0.4 * sm(T_POP, T_DEEP, t) + 0.3 * sm(T_IN - 0.3, T_IN + 0.6, t)) * (escapeAt !== null ? 1 - sm(escapeAt, escapeAt + 0.5, t) : 1) : 0;
  let body = null, box = null;
  const swallow = escapeAt === null && t >= T_IN - 0.5;                       // Act IV: the walls clamp to her proxy (11b) and bulge round her
  if (hugW > 0 && !swallow) { body = updateHerBody().map((b) => ({ p: b.p.clone().sub(PIT), r: b.r + 0.02 })); box = bodyBox(body, 0.45); }
  if (swallow && t < T_GULP + 1.5) { box = updateBodyProxy().box; box = [box[0] - PIT.x - 0.45, box[1] - 0.45, box[2] - PIT.z - 0.45, box[3] - PIT.x + 0.45, box[4] + 0.45, box[5] - PIT.z + 0.45]; }
  const skipFunnel = escapeAt === null && t > T_GULP + 1.5 && t < T_AFTER;   // the camera is down the gullet: nobody sees the funnel
  const np = fn.userData.np, PM = fn.userData.pm || (fn.userData.pm = new Float32Array(pos.count)), PQ = fn.userData.pq || (fn.userData.pq = new Float32Array(pos.count));
  let r0 = 1e9, r1 = -1;
    if (!skipFunnel) for (let i = 0; i < pos.count; i++) {
    const o = i * 3, y = base[o + 1], rowK = wave(y);
    let x = base[o] * rowK, z = base[o + 2] * rowK;
    if (body && inBox(box, x, y, z)) { cling(x, y, z, body, hugW, 0.45, _cl); arr[o] = _cl.x; arr[o + 1] = _cl.y; arr[o + 2] = _cl.z; }
    else if (swallow && box && inBox(box, x, y, z)) {
      _cl.set(x + PIT.x, y, z + PIT.z); if (hugW > 0) bodyHug(_cl, hugW, 0.45, FUN_MG);
      let push = 0; const dx = _cl.x - PIT.x, dz = _cl.z - PIT.z, rho = Math.sqrt(dx * dx + dz * dz);   // horizontal rays out from the axis
      if (rho > 1e-4 && _cl.y > BP.box[1] - FUN_MG && _cl.y < BP.box[4] + FUN_MG) { const e = bodyRayExit(PIT.x, _cl.y, PIT.z, dx / rho, 0, dz / rho, FUN_MG, Math.hypot(base[o], base[o + 2]) + WALL_SLACK, rho); if (e > rho) push = e - rho; }
      PM[i] = push; if (push > 0) { r0 = Math.min(r0, i % np); r1 = Math.max(r1, i % np); }
      arr[o] = _cl.x - PIT.x; arr[o + 1] = _cl.y; arr[o + 2] = _cl.z - PIT.z; continue;
    }
    else { arr[o] = x; arr[o + 1] = y; arr[o + 2] = z; }
    PM[i] = 0;
  }
  if (!skipFunnel && r1 >= 0) {                                               // spread the push into a bulge round her
    spreadPush(PM, PQ, np, 1, FUN_SEG + 1, np, r0 - 3, r1 + 3, 3);
    for (let i = 0; i <= FUN_SEG; i++) for (let j = Math.max(0, r0 - 3); j <= Math.min(np - 1, r1 + 3); j++) { const vi = i * np + j, m = PM[vi]; if (!(m > 0)) continue; const o = vi * 3, rr = Math.hypot(arr[o], arr[o + 2]) || 1; arr[o] *= 1 + m / rr; arr[o + 2] *= 1 + m / rr; }
  }
  if (!skipFunnel && swallow && box) for (let i = 0; i < pos.count; i++) {   // and last, anything still inside her (a shelf she lies on) goes out along her own normal
    const o = i * 3, bb = BP.box; if (!(arr[o] + PIT.x > bb[0] - FUN_MG && arr[o] + PIT.x < bb[3] + FUN_MG && arr[o + 1] > bb[1] - FUN_MG && arr[o + 1] < bb[4] + FUN_MG && arr[o + 2] + PIT.z > bb[2] - FUN_MG && arr[o + 2] + PIT.z < bb[5] + FUN_MG)) continue;
    _cl.set(arr[o] + PIT.x, arr[o + 1], arr[o + 2] + PIT.z); if (bodyPushOut(_cl, FUN_MG) > 0) { arr[o] = _cl.x - PIT.x; arr[o + 1] = _cl.y; arr[o + 2] = _cl.z - PIT.z; }
  }
  if (!skipFunnel) { pos.needsUpdate = true; fn.geometry.computeVertexNormals(); weldNormals(fn.geometry, fn.userData.seams); }
  teethRings.forEach((r, i) => { const k = wave(r.userData.y); r.scale.set(k, 1, k); r.rotation.y = 0.05 * Math.sin(t * 0.6 + i) * (i < 2 || i === 5 ? 0 : 1); });
  pitGlow.intensity = 0.6 + 0.6 * sm(T_TWITCH, T_BURST, t) + 0.12 * Math.sin(t * 3) + 0.85 * (escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_AFTER, T_AFTER + 2, t)) : 0) + (0.25 + 0.6 * hunger) * beat;
  pitGroup.userData.funnel.material.userData.flesh.uGlowCol.value.copy(pitGroup.userData.funnel.userData.glow0).multiplyScalar(escapeAt === null ? 1 - 0.7 * sm(T_IN - 0.3, T_IN + 0.3, t) : 1);
  if (escapeAt === null) pitGlow.intensity *= 1 - 0.55 * sm(T_IN, T_GULP, t);   // in the throat with her it would flood the walls
  pitGlow.position.y = -1.8 + 0.7 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  throatGlow.material.opacity = (0.12 + 0.18 * hunger + 0.3 * beat * (0.3 + hunger)) * fed;
  throatGlow.scale.setScalar(0.85 + 0.25 * beat);
  // the ground around the maw heaves up with the roar and shudders with every big pull
  const hv = 0.14 * pulse(T_BURST - 0.05, 1.4, t) + 0.1 * pulse(T_POP, 0.8, t) + 0.1 * pulse(T_YANK, 0.6, t) + 0.3 * pulse(snapT(), 1.6, t) + 0.05 * hunger * Math.abs(Math.sin(t * 2.1));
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
