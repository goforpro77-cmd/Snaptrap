/* ---------- pit maw animation: petals, lip, throat ripple, heartbeat glow, heaving earth ---------- */
function pitAnim(t) {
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
  let quiver = sm(T_BURST - 0.1, T_BURST + 0.2, t) * (t < snapT() ? 1 : 0) + tw * 2;
  if (escapeAt === null && t > T_POP && t < T_POP + 0.6) quiver += 3.5 * Math.exp(-(t - T_POP) * 7);
  if (escapeAt === null && t > T_BITEHIT && t < T_BITEHIT + 0.6) quiver += 3 * Math.exp(-(t - T_BITEHIT) * 6);   // it feels the bite
  petals.forEach((p, i) => { p.rotation.x = -(a + quiver * 0.04 * Math.sin(t * 31 + i * 1.7)); });
  const breathe = 1 + 0.025 * Math.sin(t * 2.1) + 0.04 * quiver * Math.sin(t * 9);
  pitGroup.userData.lip.scale.set(breathe, breathe, 1);
  const hunger = 0.35 * sm(T_TWITCH, T_BURST, t) + 0.65 * sm(T_PRONE, T_HANG, t) + 0.5 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  const amp = 0.11 * hunger * (escapeAt === null ? 1 - sm(T_AFTER, T_AFTER + 1.5, t) : 1), deepNow = escapeAt === null && t >= T_POP;
  const wave = (y) => 1 - amp * Math.pow(Math.max(0, Math.sin(y * 3.2 - t * 6.5)), 3) * (deepNow ? 1 - sm(-1.5, -1.2, y) : 1 - sm(-0.55, -0.05, y));
  const fn = pitGroup.userData.funnel, base = fn.userData.base, pos = fn.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) { const k = wave(base[i * 3 + 1]); pos.array[i * 3] = base[i * 3] * k; pos.array[i * 3 + 2] = base[i * 3 + 2] * k; }
  pos.needsUpdate = true; fn.geometry.computeVertexNormals();
  teethRings.forEach((r, i) => { const k = wave(r.userData.y); r.scale.set(k, 1, k); r.rotation.y = 0.05 * Math.sin(t * 0.6 + i) * (i < 2 ? 0 : 1); });
  const beat = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * 1.35)), 10) * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  pitGlow.intensity = 0.6 + 0.6 * sm(T_TWITCH, T_BURST, t) + 0.12 * Math.sin(t * 3) + 1.6 * (escapeAt === null ? sm(T_POP, T_DEEP, t) * (1 - sm(T_AFTER, T_AFTER + 2, t)) : 0) + 0.6 * beat;
  pitGlow.position.y = -1.8 + 0.7 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0);
  // the ground around the maw heaves up with the roar and shudders with every big pull
  const hv = 0.14 * pulse(T_BURST - 0.05, 1.4, t) + 0.1 * pulse(T_POP, 0.8, t) + 0.1 * pulse(T_YANK, 0.6, t) + 0.3 * pulse(snapT(), 1.6, t) + 0.05 * hunger * Math.abs(Math.sin(t * 2.1));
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
/* ---------- the swallow: peristalsis down the gullet, the stomach breathing and clenching, the pool, the two sphincters, the gut light ---------- */
function gutAnim(t, real) {
  const on = inGut(t), epilogue = on && t >= T_BLACK;
  gullet.visible = stomach.visible = gutStuff.visible = throatRing.visible = cardiaRing.visible = mawLid.visible = on;
  bones.visible = epilogue; bubbles.visible = on && t > T_CLENCH;
  if (!on) { gutLight.intensity = gutLight2.intensity = 0; throatRing.visible = true; setSphincter(throatRing, 0, 0.19); return; }   // the throat stays shut under the funnel the rest of the time
  const s = herS(t), inTube = t >= T_GULP && t < T_FALL;
  const hug = sm(T_GULP, T_GULP + 0.5, t) * (1 - sm(T_FALL - 0.15, T_FALL, t)), sq = pulse(T_SQUEEZE, 1.0, t), fade = 1 - sm(T_STILL, T_BLACK, t);
  // the gullet: three waves travel down it, the ring just above her squeezes hardest, and the big squeeze clamps the whole tube around her
  { const pos = gullet.geometry.attributes.position, base = gullet.userData.base, C = gullet.userData.centers;
    for (let i = 0; i <= GUL_SEG; i++) {
      const u = i / GUL_SEG, c = C[i];
      let k = 1 - 0.07 * Math.sin(u * 38 + t * 1.5) - 0.04 * Math.sin(u * 90 - t * 3);
      for (let w = 0; w < 3; w++) { const ph = (t * 0.2 + w / 3) % 1; k -= 0.28 * Math.exp(-Math.pow((u - ph) / 0.055, 2)); }
      k -= 0.36 * hug * Math.exp(-Math.pow((u - (s - 0.09)) / 0.07, 2));
      k -= 0.14 * hug * Math.exp(-Math.pow((u - s) / 0.14, 2));                  // and it stays snug around her the whole way
      k -= 0.26 * sq * Math.exp(-Math.pow((u - s) / 0.16, 2));
      k = Math.max(0.36, k);
      for (let j = 0; j <= GUL_RAD; j++) { const o = (i * (GUL_RAD + 1) + j) * 3; pos.array[o] = c.x + (base[o] - c.x) * k; pos.array[o + 1] = c.y + (base[o + 1] - c.y) * k; pos.array[o + 2] = c.z + (base[o + 2] - c.z) * k; }
    }
    pos.needsUpdate = true; gullet.geometry.computeVertexNormals(); }
  // the stomach: it breathes, flinches where she hits it, rolls when the blade goes in, and then it clenches
  { const clench = sm(T_CLENCH, T_CLENCH + 1.4, t), k0 = 1 - 0.2 * clench;
    stomach.scale.set(STO_R.x * k0, STO_R.y * (1 - 0.12 * clench), STO_R.z * k0);
    const hit = (T_POUND + 0.1 <= t && t < T_STAB - 0.5) ? Math.pow(Math.max(0, Math.sin(t * 13 - 1.2)), 6) : 0;
    const stabW = pulse(T_STAB, 1.6, t), pos = stomach.geometry.attributes.position, base = stomach.userData.base;
    const wd = away.clone().negate();
    for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const facing = Math.max(0, x * wd.x + z * wd.z);
      let k = 1 + 0.025 * Math.sin(y * 7 + t * 2.1) + 0.02 * Math.sin(x * 9 - t * 3.3);
      k -= 0.09 * hit * Math.pow(facing, 6); k -= 0.12 * stabW * Math.pow(facing, 3) * (0.5 + 0.5 * Math.sin(t * 28 + y * 5)); k -= 0.06 * stabW * Math.abs(Math.sin(t * 9 + z * 4));
      k -= 0.05 * clench * Math.abs(Math.sin(y * 6 + x * 4 + t * 1.3));
      pos.array[i * 3] = x * k; pos.array[i * 3 + 1] = y * k; pos.array[i * 3 + 2] = z * k; }
    pos.needsUpdate = true; stomach.geometry.computeVertexNormals();
    const py = poolYAt(t), yr = clamp((py - STO.y) / (STO_R.y * (1 - 0.12 * clench)), -0.95, 0.95), sec = Math.sqrt(1 - yr * yr);   // the surface widens as it climbs the chamber wall
    pool.position.y = py; pool.scale.set(1.65 * k0 * sec, 1.4 * k0 * sec, 1);
    const flood = sm(T_FLOOD, T_FLOOD + 1, t) * (1 - sm(T_STILL + 0.5, T_BLACK, t)), epi = epilogue ? 1 : 0;
    const pp = pool.geometry.attributes.position, pb = pool.userData.base, ripple = 0.015 + 0.05 * pulse(T_SPLASH, 1.2, t) + 0.025 * pulse(T_STAB - 0.4, 0.8, t) + 0.03 * flood - 0.01 * epi;
    for (let i = 0; i < pp.count; i++) { const x = pb[i * 3], y = pb[i * 3 + 1]; pp.array[i * 3 + 2] = ripple * Math.sin(x * 9 + t * 7) * Math.sin(y * 8 - t * 5); }
    pp.needsUpdate = true;
    // it boils: bubbles break the surface, thickest while it rises, a slow fizz in the epilogue
    const nb = Math.round(BUB_N * (0.25 + 0.75 * flood) * (epilogue ? 0.35 : 1));
    for (let i = 0; i < BUB_N; i++) { if (i >= nb) { bubPos[i * 3 + 1] = -50; continue; }
      const ph = (real * (0.6 + hash(i, 40)) + hash(i, 41)) % 1, a = hash(i, 42) * Math.PI * 2, rr = Math.sqrt(hash(i, 43)) * 1.25 * k0 * sec;
      bubPos[i * 3] = STO.x + Math.cos(a) * rr; bubPos[i * 3 + 1] = py + 0.01 + 0.06 * Math.sin(ph * Math.PI); bubPos[i * 3 + 2] = STO.z + Math.sin(a) * rr; }
    bubGeo.attributes.position.needsUpdate = true;
    gutStuff.children.forEach((m) => { if (m !== pool) { if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; m.position.y = m.userData.y0 + (py - POOL_Y0) + 0.01 * Math.sin(t * 3 + m.position.x * 5); } }); }
  setSphincter(throatRing, sm(T_GULP - 0.15, T_GULP + 0.3, t) * (1 - sm(T_GULP + 1.2, T_GULP + 1.8, t)), 0.19);
  setSphincter(cardiaRing, sm(T_SPHINCTER - 0.1, T_SPHINCTER + 0.45, t) * (1 - sm(T_FALL + 0.3, T_FALL + 0.9, t)), 0.2);
  // light: something down here glows, and it beats
  const beat = Math.pow(Math.max(0, Math.sin(t * 2 * Math.PI * (1.4 - 0.6 * sm(T_CLENCH, T_STILL, t)))), 8) * (epilogue ? 0.3 : 1);
  const on1 = Math.max(sm(T_IN - 0.25, T_IN + 0.5, t) * fade, 0.7 * sm(T_BONES, T_BONES + 0.9, t) * (1 - sm(T_BONES_END - 0.5, T_BONES_END, t)));
  gutLight.intensity = (1.6 + 0.7 * beat) * on1; gutLight2.intensity = (0.8 + 0.4 * beat) * on1 * sm(T_FALL - 0.5, T_FALL, t);
  if (t < T_GULP) gutLight.position.copy(PIT).setY(-2.6);
  else if (inTube) gutLight.position.copy(gulletCurve.getPointAt(clamp(s + 0.12, 0, 1))).addScaledVector(gulletUp(s), 0.1);
  else gutLight.position.copy(STO).add(new V(0, 0.55, 0));
  gutLight2.position.copy(STO).addScaledVector(away, 0.9).add(new V(0, -0.1, 0));
}
/* vines */
