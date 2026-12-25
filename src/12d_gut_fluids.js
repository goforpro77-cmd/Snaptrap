/* ---------- the labyrinth's wet: what weeps, drips, pulses, hangs in the air and smokes, plus her lamp ----------
   All of it is environment (nothing is shot at her): glands on the duct's wall that swell and ooze, drips that bead on the upper wall, stretch,
   let go and fall (and vanish on whatever they land on, her included), a sour mist that hangs in the deeper chambers, a faint smoke off her
   clothes once the mist has got into them (WEAR.acid, 11d), and the small lamp on her left wrist whose light (gutLight, 12a) is the only
   thing that shows the walls round her. Every position is a pure function of scene time and the walls' current fine grid (gulWall.WS), so
   scrubbing needs no state. gutFluids(t) runs at the end of gutAnim. ---------- */
const GF_N = { gland: MAW_LO ? 18 : 42, drip: MAW_LO ? 26 : 64, mist: MAW_LO ? 14 : 30, smoke: MAW_LO ? 14 : 28 };
const _gf2 = new V(), _gf3 = new V(), _gfq = new THREE.Quaternion(), _gfm = new THREE.Matrix4(), _gfs = new V(), _gfY = new V(0, 1, 0);
const gfSoftTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,0.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.ps1Keep = true; return t; })();
// sites on the fine grid: [fine vertex index, metres down the tube]; the glands sit in the duct (past the valve), the drips on the upper wall all the way down
const GF = (() => {
  const W = gulWall, rows = W.rowsF, cols = W.colsF, r = rnd(5151), gl = [], dr = [], M = gulF.M;
  const upper = (i, j) => { const o = (i * cols + j) * 3, cx = gulF.C[i * 3], cy = gulF.C[i * 3 + 1], cz = gulF.C[i * 3 + 2]; return (W.base[o + 1] - cy) / GUL_R; };   // 1 at the top of the ring
  while (gl.length < GF_N.gland) { const i = Math.floor(r() * rows), j = Math.floor(r() * (cols - 1)); if (M[i] < VALVE_M + 0.45 || M[i] > GUL_LEN - 0.9 || gulF.pok[i * cols + j] > 0.15) continue; gl.push([i * cols + j, M[i], r()]); }
  let guard = 0; while (dr.length < GF_N.drip && guard++ < 20000) { const i = Math.floor(r() * rows), j = Math.floor(r() * (cols - 1)); if (M[i] < 0.6 || M[i] > GUL_LEN - 0.4 || upper(i, j) < 0.55) continue; dr.push([i * cols + j, M[i], r(), i]); }
  return { gl, dr };
})();
const _gfHead = new V();
const glandMesh = new THREE.InstancedMesh(MAW_LO ? new THREE.SphereGeometry(1, 6, 4) : new THREE.SphereGeometry(1, 12, 8),
  new THREE.MeshPhongMaterial({ color: 0xb8a048, emissive: 0x3a3008, specular: 0xfff0c0, shininess: 90 }), GF_N.gland);
const dripMesh = new THREE.InstancedMesh(MAW_LO ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 8, 6),
  new THREE.MeshPhongMaterial({ color: 0xd8d0a0, emissive: 0x1a1608, specular: 0xffffff, shininess: 160, transparent: true, opacity: 0.85 }), GF_N.drip);
const mistGeo = new THREE.BufferGeometry(); mistGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GF_N.mist * 3), 3)); mistGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(GF_N.mist * 3), 3));
const mist = new THREE.Points(mistGeo, new THREE.PointsMaterial({ map: gfSoftTex, size: 0.38, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GF_N.smoke * 3), 3)); smokeGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(GF_N.smoke * 3), 3));
const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ map: gfSoftTex, size: 0.16, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
for (const m of [glandMesh, dripMesh]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
/* round 16 ("b16g", BOLD_GUL; the lead: "yellow floating dots" in the gullet's shots): the glands (opaque mustard lumps) and the drips
   (opaque cream beads) read as pills floating in the tube. Bold: wet mucus. The glands are small flat blisters of it on the wall (GF_BG_K of
   their size, flatter), the drips clear beads; both translucent and glossy, tinted toward the wall, the drips shrinking away within
   GF_BD_LENS of the lens (one filled the frame's edge) */
/* (round 19, clamp18; localStorage snaptrap-gul-drips "none" (default) | "drips" (v40.86)) no drips in the gullet: even as the bold clear
   beads, a drip's white glint hanging off the upper wall read as a bright dot against the far wall as the lens moved ("Forced through (her
   face)" 32.1-32.3, one down the middle of the frame; 44.4, 45.9 at its edges). The glands stay, flat blisters on the wall */
const GF_NODRIP = BOLD_GUL && (() => { try { return localStorage.getItem("snaptrap-gul-drips") !== "drips"; } catch (e) { return true; } })();
const GF_BG_K = 0.6, GF_BD_LENS = 0.45;
if (BOLD_GUL) {
  Object.assign(glandMesh.material, { transparent: true, opacity: 0.5, depthWrite: false, shininess: 140 }); glandMesh.material.color.setHex(0xb87870); glandMesh.material.emissive.setHex(0x1c0606); glandMesh.material.specular.setHex(0xfff4f0);
  Object.assign(dripMesh.material, { opacity: 0.42, depthWrite: false, shininess: 200 }); dripMesh.material.color.setHex(0xc8a8a2); dripMesh.material.emissive.setHex(0x0c0404); dripMesh.material.specular.setHex(0xffffff);
  glandMesh.renderOrder = dripMesh.renderOrder = 3;
}
for (const m of [mist, smoke]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 4; noOutline.add(m); }
mist.material.userData.noPs1 = smoke.material.userData.noPs1 = true;
// her lamp: a small brass lamp strapped to the back of her left wrist, lit inside (gutLight sits at its lens)
const herLamp = (() => { const g = new THREE.Group(), brass = new THREE.MeshPhongMaterial({ color: 0x8a6a30, specular: 0x605030, shininess: 40 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.034, MAW_LO ? 6 : 10), brass); body.rotation.x = Math.PI / 2; g.add(body);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.011, MAW_LO ? 6 : 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8 })); lens.position.z = 0.018; g.add(lens);
  g.position.set(0, -0.012, -0.036); g.rotation.x = Math.PI / 2; g.visible = false; R.armL.hand.add(g); g.userData.lens = lens; return g; })();
const LAMP = { k: 1, p: new V(), t: null };
const lampKAt = (t) => (0.94 + 0.06 * Math.sin(t * 13) * Math.sin(t * 5.3)) * (1 - 0.35 * gulJolt(t)) * (0.7 + 0.3 * sm(-0.6, 0.6, afbm(t * 0.9, 777)));
/* her lamp lights the walls round her: gutLight at its lens (a little ahead of it), with a flicker that dips on the walls' blows */
function gutLamp(t, s) {
  herLamp.updateMatrixWorld(true); herLamp.userData.lens.getWorldPosition(LAMP.p);
  const c = gulletCurve.getPointAt(clamp(s, 0, 1)), d = _gf2.copy(LAMP.p).sub(c), l = d.length(), lim = GUL_R * 0.55;   // kept inside the tube's core so it never sits in a wall
  if (l > lim) LAMP.p.copy(c).addScaledVector(d, lim / l);
  gutLight.position.copy(LAMP.p);
  LAMP.k = lampKAt(t); LAMP.t = t;
}
/* how far (x, y, z), grown by ext, stands out past the gullet's wall as the simulation has it this frame: the nearest ring to it (searched
   round ring i0), the wall's radius on its bearing (> 0: through the wall) */
function gulPastWall(x, y, z, i0, ext) {
  const W = gulWall, C = gulF.C, T = gulF.T, WS = W.WS, cols = W.colsF; let bi = i0, bd = 1e9;
  for (let q = Math.max(0, i0 - 8); q <= Math.min(W.rowsF - 1, i0 + 8); q++) { const d = (C[q * 3] - x) ** 2 + (C[q * 3 + 1] - y) ** 2 + (C[q * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = q; } }
  const cx = C[bi * 3], cy = C[bi * 3 + 1], cz = C[bi * 3 + 2], qx = x - cx, qy = y - cy, qz = z - cz, al = qx * T[bi * 3] + qy * T[bi * 3 + 1] + qz * T[bi * 3 + 2];
  const rx = qx - al * T[bi * 3], ry = qy - al * T[bi * 3 + 1], rz = qz - al * T[bi * 3 + 2], rho = Math.hypot(rx, ry, rz); if (rho < 1e-5) return -1;
  let wr = 0, best = -2; for (let j = 0; j < cols - 1; j++) { const o = (bi * cols + j) * 3, wx = WS[o] - cx, wy = WS[o + 1] - cy, wz = WS[o + 2] - cz, l = Math.hypot(wx, wy, wz) || 1, dt = (wx * rx + wy * ry + wz * rz) / (l * rho); if (dt > best) { best = dt; wr = l * dt; } }
  return rho + ext - wr;
}
/* round 13 (the rolling stomach, 12a4): the spit-back's gush. As the pressure blasts her back through the ring (stoWave retro), acid
   sprays from the shut exit back toward the cardia, past her and over her (environmental): droplets each with its own launch time in the
   pulse, flying on a ballistic arc from round the exit, plus a sour spray cloud. Pure in t (a seek shows the same droplets). */
const GUSH_N = MAW_LO ? 60 : 140, GUSH_R = rnd(7313), GUSH = Array.from({ length: GUSH_N }, () => [GUSH_R(), GUSH_R(), GUSH_R(), GUSH_R(), GUSH_R()]);
const gushGeo = new THREE.BufferGeometry(); gushGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GUSH_N * 3), 3)); gushGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(GUSH_N * 3), 3));
const gush = new THREE.Points(gushGeo, new THREE.PointsMaterial({ map: gfSoftTex, size: MAW_LO ? 0.1 : 0.065, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
gush.frustumCulled = false; gush.visible = false; gush.renderOrder = 4; gush.material.userData.noPs1 = true; noOutline.add(gush);
const _gsA = new V(), _gsB = new V();
function gushPass(t) {
  const on = STOWAVE && inGut(t) && t > tsto(T_CLENCH, STOW_RE[0] - 0.05) && t < tsto(T_CLENCH, STOW_RE[2] + 1.2); gush.visible = on; if (!on) return;
  const t0 = tsto(T_CLENCH, STOW_RE[0]), t1 = tsto(T_CLENCH, STOW_RE[2]), P = gushGeo.attributes.position.array, Cc = gushGeo.attributes.color.array, d = STO_AX.d, py = poolYAt(t);
  stoAxisPt(0.97, _gsA); if (SPW_NODOTS && BP.t !== t) updateBodyProxy();
  for (let k = 0; k < GUSH_N; k++) { const [a, b, c, e, f] = GUSH[k], tl = lerp(t0, t1, Math.pow(a, 1.6)), age = t - tl, o = k * 3;   // (most of them early: the burst, then the tail of the gush)
    const life = 0.9 + 0.5 * e, ra = SPW_NODOTS && age >= 0 ? dropAge(t, age) : 0;   // (r18d batch 8, mix: 0.5 s on screen at most, ra; and gone on landing or on her, below)
    if (age < 0 || age > life || ra > 0.5) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; continue; }
    const th = 2 * Math.PI * b, rr = 0.12 + 0.35 * c, sp = 2.6 + 2.2 * e, up = 0.6 + 1.4 * f;   // out of the exit, back along the axis toward the cardia, fanned out
    const ox = STW_E1.x * Math.cos(th) * rr + STW_E2.x * Math.sin(th) * rr, oy = STW_E1.y * Math.cos(th) * rr + STW_E2.y * Math.sin(th) * rr, oz = STW_E1.z * Math.cos(th) * rr + STW_E2.z * Math.sin(th) * rr;
    let x = _gsA.x + ox * (1 + 1.6 * age) - d.x * sp * age, y = _gsA.y + oy * (1 + 1.6 * age) - d.y * sp * age + up * age - 4.9 * age * age, z = _gsA.z + oz * (1 + 1.6 * age) - d.z * sp * age;
    if (SPW_NODOTS && (y < py || (BP.t === t && bodySD(x, y, z) < 0.02))) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; continue; }
    if (y < py) y = py + 0.01;                                                // (it falls back into the acid)
    P[o] = x; P[o + 1] = y; P[o + 2] = z; const fade = (SPW_NODOTS ? 1 - sm(0.3, 0.5, ra) : 1 - sm(0.5, 1.4, age)) * sm(0.25, 0.6, hyp3(x - cam.position.x, y - cam.position.y, z - cam.position.z)), g = 0.55 + 0.3 * e;   // (thinned out right at the lens: no blobs over the frame)
    if (SPW_AMBER) { Cc[o] = 0.72 * g * fade; Cc[o + 1] = 0.46 * g * fade; Cc[o + 2] = 0.1 * g * fade; } else { Cc[o] = 0.55 * g * fade; Cc[o + 1] = 0.75 * g * fade; Cc[o + 2] = 0.12 * g * fade; } }   // (acid18c: bile amber under the spewer heads, not lime)
  gushGeo.attributes.position.needsUpdate = true; gushGeo.attributes.color.needsUpdate = true;
}
function gutFluids(t) {
  gushPass(t);
  const on = inGut(t), tube = on && t > T_GULP - 0.2 && t < T_FALL + 0.6, W = gulWall, WS = W.WS, m = tube ? herM(t) : 0, cp = cam.position;
  herLamp.visible = on && char.visible && t < T_FALL + 1.5; herLamp.userData.lens.material.color.setScalar(0.75 + 0.25 * LAMP.k);
  glandMesh.visible = gullet.visible; dripMesh.visible = tube && t > T_GULP && !GF_NODRIP;   // the glands are part of the wall: there whenever it is mist.visible = tube && t > T_VALVE - 0.5; smoke.visible = on && char.visible && WEAR.acid > 0.02 && t < T_EPI;
  if (glandMesh.visible && FIX18 && char.visible) { R.head.updateWorldMatrix(true, false); _gfHead.setFromMatrixPosition(R.head.matrixWorld); }
  if (glandMesh.visible) {                                                  // the glands: lumps on the duct's wall, swelling and easing in a slow wave down it
    for (let q = 0; q < GF.gl.length; q++) { const [vi, gm, h] = GF.gl[q], o = vi * 3, i = Math.floor(vi / W.colsF);
      let sc = 0; if (!tube || Math.abs(gm - m) < 4) {
        const cx = gulF.C[i * 3], cy = gulF.C[i * 3 + 1], cz = gulF.C[i * 3 + 2], px = WS[o], py = WS[o + 1], pz = WS[o + 2], dx = cx - px, dy = cy - py, dz = cz - pz, dl = Math.hypot(dx, dy, dz) || 1;
        const sw = Math.pow(0.5 + 0.5 * Math.sin(t * (1.6 + h) - gm * 2.2 + h * 6), 4); sc = (0.022 + 0.02 * h) * (0.7 + 0.5 * sw) * (BOLD_GUL ? GF_BG_K : 1);
        const gin = FIX18 && BOLD_GUL ? 0.3 : 0.62; _gf2.set(px + dx / dl * sc * gin, py + dy / dl * sc * gin, pz + dz / dl * sc * gin);   // (fix18: the bold blister is 0.35 sc high, so at 0.62 sc in it stood off the wall as a pale bead in the tube, 35-46 s: now just into the wall)   // the dome stands on the inner face (its flattened half-height 0.55 sc), never out through the wall
        if (tube && char.visible && BP.t !== null && bodySD(_gf2.x, _gf2.y, _gf2.z) < sc + 0.015) sc *= 0.15;   // pressed flat where she lies on it
        if (FIX18 && char.visible) sc *= sm(0.18, 0.4, _gf2.distanceTo(_gfHead));   // (fix18, r19: by her face her lamp lit the glands up as small white drops, 44.4-45.9 "It lets up": they ease down into the wall there)
        _gfq.setFromUnitVectors(_gfY, _gf3.set(dx / dl, dy / dl, dz / dl)); _gfm.compose(_gf2, _gfq, _gfs.set(sc, sc * (BOLD_GUL ? 0.35 : 0.55), sc)); }
      else _gfm.makeScale(1e-4, 1e-4, 1e-4);
      glandMesh.setMatrixAt(q, _gfm); }
    glandMesh.instanceMatrix.needsUpdate = true;
  }
  if (dripMesh.visible) {                                                   // drips: bead on the upper wall, stretch, let go, fall to the floor of the tube (or onto her)
    for (let q = 0; q < GF.dr.length; q++) { const [vi, dm, h, i] = GF.dr[q], o = vi * 3; let ok = Math.abs(dm - m) < 3.2;
      if (ok) { const P = 1.1 + 1.6 * h, ph = ((t + h * 7.3) / P) % 1, cx = gulF.C[i * 3], cy = gulF.C[i * 3 + 1], cz = gulF.C[i * 3 + 2], tx = gulF.T[i * 3], ty = gulF.T[i * 3 + 1], tz = gulF.T[i * 3 + 2];
        let sx = 0.006 + 0.006 * h, sy = sx;
        // it hangs from the inner face: its root is the wall vertex brought in along the spoke by its own size
        const ox = WS[o] - cx, oy = WS[o + 1] - cy, oz = WS[o + 2] - cz, wr = Math.hypot(ox, oy, oz) || 1, inset = Math.max(0, 1 - (FIX18 ? 0.003 + 0.5 * sx : 0.012 + 2.6 * sx) / wr), px = cx + ox * inset, py = cy + oy * inset, pz = cz + oz * inset;
        let y = py - 0.004;
        if (ph < 0.7) { const g = ph / 0.7; sx *= 0.4 + 0.6 * g; sy = sx * (1 + 2.2 * g * g); y = py - sy * 0.8; }      // beads and stretches
        else { const f = (ph - 0.7) * P; y = py - 0.02 - 4.9 * f * f; sy = sx * 1.7; if (y < cy - GUL_R) ok = false; }   // falls, and is gone where it meets the wall below
        if (ok && !(FIX18 && ph < 0.7) && gulPastWall(px, y, pz, i, Math.max(sx, sy) + 0.004) > 0) ok = false;   // (fix18: a bead still forming hangs from the wall itself, its top inside it: the 3-4 cm inset left it still in the tube, a floating dot; once it lets go it is checked as before)                                     // (on whatever ring it is over now, as the wall is this frame)
        _gf2.set(px, y, pz);
        if (ok && char.visible && BP.t !== null && bodySD(px, y, pz) < sx) ok = false;                                // landed on her
        if (ok && BOLD_GUL) { const k = sm(0.15, GF_BD_LENS, hyp3(px - cp.x, y - cp.y, pz - cp.z)); sx *= k; sy *= k; if (k <= 0) ok = false; }   // (away from the lens)
        if (ok) _gfm.compose(_gf2, _gfq.identity(), _gfs.set(sx, sy, sx)); }
      if (!ok) _gfm.makeScale(1e-4, 1e-4, 1e-4);
      dripMesh.setMatrixAt(q, _gfm); }
    dripMesh.instanceMatrix.needsUpdate = true;
  }
  if (mist.visible) {                                                       // the mist: slow sour clouds hanging in the deeper chambers, thickest past the folds
    const P = mistGeo.attributes.position.array, C = mistGeo.attributes.color.array, deep = sm(T_VALVE, T_FOLDS, t);
    for (let q = 0; q < GF_N.mist; q++) { const h1 = hash(q, 61), h2 = hash(q, 62), h3 = hash(q, 63);
      const mm = clamp(m + (h1 - 0.35) * 3.2 + 0.25 * Math.sin(t * 0.3 + q), 0.2, GUL_LEN - 0.2), u = mm / GUL_LEN, c = gulletCurve.getPointAt(u), gu = gulletUp(u);
      const a = h2 * 6.283 + t * 0.1 * (h3 - 0.5), rr = GUL_R * (0.08 + 0.22 * h3), tn = gulletCurve.getTangentAt(u), bn = _gf3.crossVectors(tn, gu).normalize();
      _gf2.copy(c).addScaledVector(gu, Math.cos(a) * rr).addScaledVector(bn, Math.sin(a) * rr);
      P[q * 3] = _gf2.x; P[q * 3 + 1] = _gf2.y; P[q * 3 + 2] = _gf2.z;
      // faint, and never up against the lens or packed round her where the walls close (big additive sprites there washed the wall that wraps
      // her out to a flat, near-white sheet with the walls' polygon edges cut into it)
      const near = sm(0.7, 1.6, _gf2.distanceTo(cp)), open = 1 - 0.8 * sm(0.2, 0.7, Math.max(gulSq(t), chokeSt(t))) * Math.exp(-Math.pow((mm - m) / 0.9, 2));
      const thick = deep * (0.35 + 0.65 * sm(VALVE_M, FOLDS_M[0], mm)) * near * open * (0.06 + 0.03 * Math.sin(t * 0.7 + q * 1.7));
      C[q * 3] = 0.8 * thick; C[q * 3 + 1] = 0.62 * thick; C[q * 3 + 2] = 0.5 * thick; }
    mistGeo.attributes.position.needsUpdate = true; mistGeo.attributes.color.needsUpdate = true;
  }
  if (smoke.visible) {                                                      // faint smoke off her clothes where the mist and the acid have got into them
    if (BP.t !== t) updateBodyProxy();
    const P = smokeGeo.attributes.position.array, C = smokeGeo.attributes.color.array, amt = clamp(WEAR.acid * 2.2, 0, 1) * (1 - sm(tsto(T_STILL, -0.4), T_STILL, t)), ids = GF.smokeIds || (GF.smokeIds = ["upperArmL", "upperArmR", "foreArmL", "foreArmR", "thighL", "thighR", "shinL", "shinR", "footL", "footR", "chestL", "chestR"].map((nm) => BP.part.indexOf(nm)).filter((i) => i >= 0));
    for (let q = 0; q < GF_N.smoke; q++) { const per = 1.3 + hash(q, 71), ph = ((t + hash(q, 72) * 5) / per) % 1, cyc = Math.floor((t + hash(q, 72) * 5) / per), bi = ids[(q + cyc * 5) % ids.length], o = bi * 3, f = hash(q * 13 + cyc, 73);
      const rr = BP.r[bi] * 0.9, ax = lerp(BP.a[o], BP.b[o], f), ay = lerp(BP.a[o + 1], BP.b[o + 1], f), az = lerp(BP.a[o + 2], BP.b[o + 2], f), an = hash(q, 74 + cyc) * 6.283;
      P[q * 3] = ax + Math.cos(an) * rr + 0.04 * Math.sin(t * 2 + q) * ph; P[q * 3 + 1] = ay + rr * 0.6 + ph * 0.16; P[q * 3 + 2] = az + Math.sin(an) * rr;
      const a = amt * Math.sin(Math.PI * ph) * 0.3; C[q * 3] = a; C[q * 3 + 1] = a * 0.98; C[q * 3 + 2] = a * 0.85; }
    smokeGeo.attributes.position.needsUpdate = true; smokeGeo.attributes.color.needsUpdate = true;
  }
}
