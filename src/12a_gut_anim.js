/* ---------- the swallow: peristalsis down the gullet, the walls closing round her, the stomach breathing, folding and clenching,
   the pool rippling where she moves and where its bubbles burst, the two sphincters, the gut light ---------- */
// static per-vertex shape terms, computed once
{ const C = gullet.userData.centers, n = (GUL_SEG + 1) * (GUL_RAD + 1), ring = new Float32Array(n), fold = new Float32Array(n);
  for (let i = 0; i <= GUL_SEG; i++) for (let j = 0; j <= GUL_RAD; j++) { const u = i / GUL_SEG, th = (j / GUL_RAD) * Math.PI * 2; ring[i * (GUL_RAD + 1) + j] = gulRing(u); fold[i * (GUL_RAD + 1) + j] = gulFold(th, u); }
  gullet.userData.ring = ring; gullet.userData.fold = fold; void C; }
{ const uv = stomach.userData.uv, n = uv.length / 2, ruga = new Float32Array(n);
  for (let i = 0; i < n; i++) { const lon = uv[i * 2], lat = uv[i * 2 + 1]; ruga[i] = stoRuga(lon, lat) * sm(0.04, 0.2, lat) * (1 - sm(0.82, 0.97, lat)); }
  stomach.userData.ruga = ruga; }
const _w = new V();
function gutAnim(t, real) {
  const on = inGut(t), epilogue = on && t >= T_BLACK;
  gullet.visible = stomach.visible = gutStuff.visible = throatRing.visible = cardiaRing.visible = mawLid.visible = on;
  bones.visible = epilogue; bubbles.visible = on && t > T_CLENCH; domes.visible = on && t > T_SPLASH;
  if (!on) { gutLight.intensity = gutLight2.intensity = 0; throatRing.visible = true; setSphincter(throatRing, 0, 0.19); updateStrands(t); return; }   // the throat stays shut under the funnel the rest of the time
  const s = herS(t), inTube = t >= T_GULP && t < T_FALL;
  const hug = sm(T_GULP, T_GULP + 0.5, t) * (1 - sm(T_FALL - 0.15, T_FALL, t)), sq = pulse(T_SQUEEZE, 1.0, t), fade = 1 - sm(T_STILL, T_BLACK, t);
  const clench = sm(T_CLENCH, T_CLENCH + 1.4, t), flood = sm(T_FLOOD, T_FLOOD + 1, t) * (1 - sm(T_STILL + 0.5, T_BLACK, t));
  const gbeat = mawBeat(t, 1.4 - 0.6 * sm(T_CLENCH, T_STILL, t)) * (epilogue ? 0.3 : 1);
  fleshU.uBeat.value = gbeat; fleshU.uHunger.value = epilogue ? 0.2 : 0.55 + 0.45 * Math.max(sq, clench);
  const body = !epilogue && t < T_STILL + 0.6 ? updateHerBody() : null, cp = cam.position;
  // the gullet: waves travel down it, the ring just above her squeezes hardest, the big squeeze clamps the whole tube around her;
  // its rings bunch and its folds deepen where it contracts, and where she is it closes over her shape
  if (t < T_FALL + 0.6) {
    const pos = gullet.geometry.attributes.position, arr = pos.array, base = gullet.userData.base, C = gullet.userData.centers, RG = gullet.userData.ring, FD = gullet.userData.fold;
    const col = gullet.geometry.attributes.color, ca = col.array;
    const hugW = 0.15 + 0.55 * hug + 0.4 * sq, near = body && t >= T_GULP - 0.2, box = near ? bodyBox(body, 0.3) : null;
    for (let i = 0; i <= GUL_SEG; i++) {
      const u = i / GUL_SEG, c = C[i];
      let k = 1 - 0.07 * Math.sin(u * 38 + t * 1.5) - 0.04 * Math.sin(u * 90 - t * 3);
      for (let w = 0; w < 3; w++) { const ph = (t * 0.2 + w / 3) % 1; k -= 0.28 * Math.exp(-Math.pow((u - ph) / 0.055, 2)); }
      k -= 0.36 * hug * Math.exp(-Math.pow((u - (s - 0.09)) / 0.07, 2));
      k -= 0.14 * hug * Math.exp(-Math.pow((u - s) / 0.14, 2));                  // and it stays snug around her the whole way
      k -= 0.26 * sq * Math.exp(-Math.pow((u - s) / 0.16, 2));
      k -= 0.03 * gbeat * Math.exp(-Math.pow((u - s) / 0.3, 2));
      k = Math.max(0.36, k);
      const dc = c.distanceTo(cp); if (dc < 0.45) k = Math.max(k, Math.min(1, (dc + 0.16) / GUL_R));   // never close over the lens
      const contr = 1 - k, cling_ = near && Math.abs(u - s) < 0.3;
      for (let j = 0; j <= GUL_RAD; j++) {
        const vi = i * (GUL_RAD + 1) + j, o = vi * 3, kk = k * (1 - 0.075 * RG[vi] - (0.03 + 0.16 * contr) * FD[vi]);
        let x = c.x + (base[o] - c.x) * kk, y = c.y + (base[o + 1] - c.y) * kk, z = c.z + (base[o + 2] - c.z) * kk;
        if (cling_ && inBox(box, x, y, z)) { cling(x, y, z, body, hugW, 0.3, _cl); x = _cl.x; y = _cl.y; z = _cl.z; }
        arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
        const sh = Math.min(1.08, 0.38 + 0.3 * RG[vi] + (0.22 + 0.55 * contr) * FD[vi]) * (1 - 0.35 * contr * (1 - FD[vi]));   // crests lit, creases dark, deeper as it squeezes
        ca[o] = sh; ca[o + 1] = sh * (0.92 + 0.08 * FD[vi]); ca[o + 2] = sh;
      }
    }
    pos.needsUpdate = true; col.needsUpdate = true; gullet.geometry.computeVertexNormals(); weldNormals(gullet.geometry, gullet.userData.seams);
  }
  // the stomach: it breathes, its rugae fold deeper as it tightens, contraction bands roll down it, it flinches where she hits it,
  // rolls when the blade goes in, then clenches and closes round her
  const k0 = 1 - 0.2 * clench, sy0 = STO_R.y * (1 - 0.12 * clench);
  {
    stomach.scale.set(STO_R.x * k0, sy0, STO_R.z * k0);
    const hit = (T_POUND + 0.1 <= t && t < T_STAB - 0.5) ? Math.pow(Math.max(0, Math.sin(t * 13 - 1.2)), 6) : 0;
    const stabW = pulse(T_STAB, 1.6, t), pos = stomach.geometry.attributes.position, arr = pos.array, base = stomach.userData.base, uv = stomach.userData.uv, RU = stomach.userData.ruga;
    const ca = stomach.geometry.attributes.color.array;
    const wd = away.clone().negate(), sc = stomach.scale, slow = epilogue ? 0.4 : 1;
    const breath = Math.sin(t * 1.15 * slow), ra = 0.035 + 0.06 * clench + 0.012 * (0.5 + 0.5 * breath) + 0.015 * gbeat;
    const hugW = 0.1 + 0.55 * clench * (1 - sm(T_STILL, T_BLACK, t)), doCling = body && t > T_FALL, box = doCling ? bodyBox(body, 0.5) : null;
    for (let i = 0; i < pos.count; i++) { const o = i * 3, x = base[o], y = base[o + 1], z = base[o + 2], lat = uv[i * 2 + 1];
      const facing = Math.max(0, x * wd.x + z * wd.z);
      let k = 1 + 0.025 * Math.sin(y * 7 + t * 2.1 * slow) + 0.02 * Math.sin(x * 9 - t * 3.3 * slow) + 0.022 * breath * Math.sin(lat * 3.1 - t * 0.6);
      k -= ra * RU[i];
      k -= 0.09 * hit * Math.pow(facing, 6); k -= 0.12 * stabW * Math.pow(facing, 3) * (0.5 + 0.5 * Math.sin(t * 28 + y * 5)); k -= 0.06 * stabW * Math.abs(Math.sin(t * 9 + z * 4));
      k -= 0.05 * clench * Math.abs(Math.sin(y * 6 + x * 4 + t * 1.3));
      k -= 0.055 * clench * Math.pow(Math.max(0, Math.sin(lat * Math.PI * 3 + t * 2.4)), 3);     // contraction bands rolling down the walls
      let wx = STO.x + x * k * sc.x, wy = STO.y + y * k * sc.y, wz = STO.z + z * k * sc.z;
      if (doCling && inBox(box, wx, wy, wz)) { cling(wx, wy, wz, body, hugW, 0.5, _cl); wx = _cl.x; wy = _cl.y; wz = _cl.z; }
      const ex = wx - cp.x, ey = wy - cp.y, ez = wz - cp.z, dc = Math.hypot(ex, ey, ez); if (dc < 0.28) { const f = 0.28 / (dc || 1e-3); wx = cp.x + ex * f; wy = cp.y + ey * f; wz = cp.z + ez * f; }
      arr[o] = (wx - STO.x) / sc.x; arr[o + 1] = (wy - STO.y) / sc.y; arr[o + 2] = (wz - STO.z) / sc.z;
      const crest = Math.sqrt(RU[i]), inw = 1 - k - ra * RU[i];                   // crests of the rugae light, the creases between them dark; where a band squeezes in, it flushes
      const sh = clamp((0.36 + 0.06 * clench) + (0.62 + 0.25 * clench) * crest + 1.6 * inw, 0.22, 1.12) * (0.75 + 0.25 * sm(0.05, 0.3, lat));
      ca[o] = sh; ca[o + 1] = sh * (0.94 - 0.06 * crest); ca[o + 2] = sh * (0.96 - 0.04 * crest); }
    pos.needsUpdate = true; stomach.geometry.attributes.color.needsUpdate = true; stomach.geometry.computeVertexNormals(); weldNormals(stomach.geometry, stomach.userData.seams);
  }
  // the pool: it climbs the chamber, it carries rings from where she moves, where she lands, where she grabs, and where bubbles burst
  {
    const py = poolYAt(t), yr = clamp((py - STO.y) / sy0, -0.95, 0.95), sec = Math.sqrt(1 - yr * yr), sx = 1.65 * k0 * sec, sz = 1.4 * k0 * sec;   // the surface widens as it climbs the chamber wall
    pool.position.y = py; pool.scale.set(sx, sz, 1);
    const epi = epilogue ? 1 : 0, src = [];                                          // ripple sources: [x, z (stomach-relative world), amp, wavenumber, speed]
    if (body && t > T_FALL + 0.2) { const thr = 0.6 + 1.6 * flood + 0.8 * pulse(T_SPLASH, 1.5, t); for (const bi of [0, 3, 6, 7, 10, 11]) { const b = body[bi]; const near = Math.exp(-Math.abs(b.p.y - py) * 7); if (near > 0.05) src.push([b.p.x - STO.x, b.p.z - STO.z, 0.008 * near * thr, 26, 9]); } }
    const rings = [];                                                               // expanding rings: [x, z, age, amp]
    const herLand = STO.clone().addScaledVector(away, 0.18);
    if (t > T_SPLASH && t < T_SPLASH + 2.5) rings.push([herLand.x - STO.x, herLand.z - STO.z, t - T_SPLASH, 0.07]);
    if (t > T_STAB - 0.4 && t < T_STAB + 1.8) rings.push([MACH_REST.x - STO.x, MACH_REST.z - STO.z, t - (T_STAB - 0.4), 0.035]);
    for (const tf of [T_FLOOD + 1.1, T_FLOOD + 1.9, T_STILL - 0.3]) if (t > tf && t < tf + 1.6 && body) rings.push([body[0].p.x - STO.x, body[0].p.z - STO.z, t - tf, 0.04]);
    // bubbles dome up and burst; each burst rings the surface
    const nDome = !domes.visible ? 0 : Math.round(DOME_N * (0.3 + 0.7 * flood) * (epilogue ? 0.4 : 1)), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sv = new V();
    for (let i = 0; i < DOME_N; i++) {
      const P = 1.2 + 1.8 * hash(i, 44), tt = t + hash(i, 45) * P, cyc = Math.floor(tt / P), ph = tt / P - cyc, h = i * 131 + cyc * 7;
      const a = hash(h, 46) * Math.PI * 2, rr = Math.sqrt(hash(h, 47)) * 0.85, x = Math.cos(a) * rr * sx, z = Math.sin(a) * rr * sz, r = 0.018 + 0.05 * Math.pow(hash(h, 48), 2);
      let scl = 0;
      if (i < nDome) { if (ph < 0.82) scl = r * easeOut(ph / 0.82); else rings.push([x, z, (ph - 0.82) * P, 0.25 * r]); }
      m4.compose(sv.set(STO.x + x, py - 0.004, STO.z + z), q0, new V(scl + 1e-4, (scl + 1e-4) * 0.75, scl + 1e-4)); domes.setMatrixAt(i, m4);
    }
    domes.instanceMatrix.needsUpdate = true;
    const pp = pool.geometry.attributes.position, pa = pp.array, pb = pool.userData.base, amb = 0.006 + 0.02 * flood - 0.004 * epi;
    for (let i = 0; i < pp.count; i++) { const bx = pb[i * 3], by = pb[i * 3 + 1], x = bx * sx, z = -by * sz;
      let h = amb * Math.sin(x * 9 + t * 1.7) * Math.sin(z * 8 - t * 1.3) + 0.4 * amb * Math.sin(x * 21 - z * 17 + t * 3.1);
      for (const [qx, qz, A, kw, w] of src) { const d = Math.hypot(x - qx, z - qz); h += A * Math.sin(d * kw - t * w) * Math.exp(-d * 2.2); }
      for (const [qx, qz, age, A] of rings) { const d = Math.hypot(x - qx, z - qz), rho = 0.9 * age, e = A * Math.exp(-age * 1.6), dd = d - rho; if (Math.abs(dd) < 0.35) h += e * (Math.exp(-dd * dd / 0.004) - 0.6 * Math.exp(-(dd + 0.09) * (dd + 0.09) / 0.004)); }
      pa[i * 3 + 2] = h * (1 - Math.pow(Math.min(1, Math.hypot(bx, by)), 8)); }
    pp.needsUpdate = true; pool.geometry.computeVertexNormals();
    // fine fizz, thickest while it rises, a slow fizz in the epilogue
    const nb = Math.round(BUB_N * (0.25 + 0.75 * flood) * (epilogue ? 0.35 : 1));
    for (let i = 0; i < BUB_N; i++) { if (i >= nb) { bubPos[i * 3 + 1] = -50; continue; }
      const ph = (t * (0.6 + hash(i, 40)) + hash(i, 41)) % 1, a = hash(i, 42) * Math.PI * 2, rr = Math.sqrt(hash(i, 43)) * 1.25 * k0 * sec;
      bubPos[i * 3] = STO.x + Math.cos(a) * rr; bubPos[i * 3 + 1] = py + 0.01 + 0.06 * Math.sin(ph * Math.PI); bubPos[i * 3 + 2] = STO.z + Math.sin(a) * rr; }
    bubGeo.attributes.position.needsUpdate = true;
    gutStuff.children.forEach((m) => { if (m !== pool) { if (m.userData.y0 === undefined) m.userData.y0 = m.position.y; m.position.y = m.userData.y0 + (py - POOL_Y0) + 0.01 * Math.sin(t * 3 + m.position.x * 5); } });
  }
  setSphincter(throatRing, sm(T_GULP - 0.15, T_GULP + 0.3, t) * (1 - sm(T_GULP + 1.2, T_GULP + 1.8, t)), 0.19);
  setSphincter(cardiaRing, sm(T_SPHINCTER - 0.1, T_SPHINCTER + 0.45, t) * (1 - sm(T_FALL + 0.3, T_FALL + 0.9, t)), 0.2);
  // light: something down here glows, and it beats
  const on1 = Math.max(sm(T_IN - 0.25, T_IN + 0.5, t) * fade, 0.7 * sm(T_BONES, T_BONES + 0.9, t) * (1 - sm(T_BONES_END - 0.5, T_BONES_END, t)));
  gutLight.intensity = (1.3 + 0.6 * gbeat) * on1; gutLight2.intensity = (0.55 + 0.25 * gbeat) * on1 * sm(T_FALL - 0.5, T_FALL, t);
  if (t < T_GULP) gutLight.position.copy(PIT).setY(-2.6);
  else if (inTube) gutLight.position.copy(gulletCurve.getPointAt(clamp(s + 0.12, 0, 1))).addScaledVector(gulletUp(s), 0.1);
  else gutLight.position.copy(STO).add(new V(0, 0.62, 0)).addScaledVector(side, 0.4);     // off-centre and high, so it grazes the folds
  gutLight2.position.copy(STO).addScaledVector(away, 0.25).setY(poolYAt(t) + 0.1);        // the acid's own sickly up-light
  updateStrands(t);
}
