/* ---------- props ---------- */
const lantern = new THREE.Group(); scene.add(lantern);
{
  const frame = lam(0x2a2a2a);
  ell(lantern, frame, 0.07, 0.015, 0.07, 0, 0.1, 0); ell(lantern, frame, 0.07, 0.015, 0.07, 0, -0.1, 0);
  for (const [x, z] of [[0.05, 0.05], [-0.05, 0.05], [0.05, -0.05], [-0.05, -0.05]]) ell(lantern, frame, 0.008, 0.1, 0.008, x, 0, z);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); lantern.add(core); lantern.userData.core = core;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 4, 12, Math.PI), frame); handle.position.y = 0.11; lantern.add(handle);
}
const hemi = new THREE.HemisphereLight(0xa8b8d8, 0x30241a, 0.15); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xd0dcff, 0.8);
moon.position.copy(PIT).addScaledVector(away, -7).addScaledVector(side, -3).setY(9); moon.target.position.copy(PIT).addScaledVector(away, 2); scene.add(moon.target);
moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
moon.shadow.bias = -0.0015; scene.add(moon);
const lampLight = new THREE.PointLight(0xffd29a, 1.2, 9, 1.4);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(256, 256); lampLight.shadow.bias = -0.004; lampLight.shadow.camera.near = 0.1;
lantern.add(lampLight);
const pitGlow = new THREE.PointLight(0xff8a6a, 0.6, 6, 1.4); pitGlow.position.copy(PIT).setY(-1.8); scene.add(pitGlow);
const herLight = new THREE.PointLight(0xffb088, 0, 2.6, 1.6); scene.add(herLight);
const ashGlow = new THREE.PointLight(0xff5a2a, 0, 30, 1.2); ashGlow.position.set(6, 6, -14); scene.add(ashGlow);

const machete = new THREE.Group(); scene.add(machete); machete.matrixAutoUpdate = false;
{ const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.006), new THREE.MeshLambertMaterial({ color: 0xd0d0d0, emissive: 0x222222 })); blade.position.y = -0.26; blade.castShadow = true; machete.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.06, 4), blade.material); tip.position.y = -0.47; tip.rotation.z = Math.PI; tip.scale.z = 0.15; machete.add(tip);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), lam(0x2a1d14)); grip.position.y = -0.03; machete.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.02), lam(0x2a1d14)); guard.position.y = -0.09; machete.add(guard); }
const grabTooth = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.44, 6), M.tooth); grabTooth.castShadow = true; grabTooth.matrixAutoUpdate = false; scene.add(grabTooth);
// grip points on the lip, the machete anchor, the fang she grabs: fixed in world space so hands can be IK'd onto them
const LIP_Y = 0.12;
const GRIP_L = PIT.clone().addScaledVector(away, RIM - 0.02).addScaledVector(side, -0.17).setY(LIP_Y);
const GRIP_R = PIT.clone().addScaledVector(away, RIM - 0.02).addScaledVector(side, 0.17).setY(LIP_Y);
const GRIP_IN_L = PIT.clone().addScaledVector(away, RIM - 0.3).addScaledVector(side, -0.2).setY(LIP_Y + 0.04);
const GRIP_IN_R = PIT.clone().addScaledVector(away, RIM - 0.3).addScaledVector(side, 0.2).setY(LIP_Y + 0.04);
const ANCHOR = PIT.clone().addScaledVector(away, RIM + 0.22).addScaledVector(side, -0.14).setY(0.11);
const TOOTH_PT = PIT.clone().addScaledVector(away, funnelR(-0.62) - 0.02).addScaledVector(side, 0.3).setY(-0.62);
const BITE_PT = PIT.clone().addScaledVector(away, funnelR(-0.95) - 0.5).addScaledVector(side, -0.05).setY(-0.78);
// rain, ash, birds, dust and spores live in the overlay scene (drawn solid in the 1-bit pass)
const RAIN_N = 650, rainPos = new Float32Array(RAIN_N * 6);
const rainSeed = Array.from({ length: RAIN_N }, (_, i) => { const r = rnd(100 + i); return [r() * 24 - 12, r() * 10, r() * 24 - 12]; });
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xffffff })); rain.frustumCulled = false; overlay.add(rain);
const ASH_N = 420, ashPos = new Float32Array(ASH_N * 3), ashGeo = new THREE.BufferGeometry(); ashGeo.setAttribute("position", new THREE.BufferAttribute(ashPos, 3));
const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false })); ash.frustumCulled = false; overlay.add(ash);
const BIRD_N = 26, birdPos = new Float32Array(BIRD_N * 6), birdGeo = new THREE.BufferGeometry(); birdGeo.setAttribute("position", new THREE.BufferAttribute(birdPos, 3));
const birds = new THREE.LineSegments(birdGeo, new THREE.LineBasicMaterial({ color: 0xffffff })); birds.frustumCulled = false; overlay.add(birds);
const THORN_N = 22;
const vines = [
  { root: PIT.clone().addScaledVector(away, 1.15).addScaledVector(side, 0.45).setY(-0.7), t0: T_BURST, t1: T_TRIP + 0.05, tgt: "ankleL", r: 0.05, coil: 0.075, cutAt: T_SLASH, miss: true },
  { root: PIT.clone().addScaledVector(away, 1.15).addScaledVector(side, -0.45).setY(-0.7), t0: T_BURST + 0.15, t1: T_TRIP + 0.12, tgt: "ankleR", r: 0.05, coil: 0.075 },
  { root: PIT.clone().addScaledVector(away, 0.95).addScaledVector(side, -0.35).setY(-0.8), t0: T_WRIST - 0.4, t1: T_WRIST, tgt: "wristL", r: 0.045, coil: 0.06, cutAt: T_ANCHOR - 0.2, tear: true },
  { root: PIT.clone().addScaledVector(away, 1.05).setY(-1.0), t0: T_WAIST - 0.45, t1: T_WAIST, tgt: "waist", r: 0.06, coil: 0.2 },
  { root: PIT.clone().addScaledVector(away, 0.95).addScaledVector(side, 0.3).setY(-0.9), t0: T_EDGE - 0.25, t1: T_EDGE + 0.15, tgt: "chest", r: 0.055, coil: 0.22, cutAt: T_BITEHIT + 0.2 },
  { root: PIT.clone().addScaledVector(away, 0.6).addScaledVector(side, 0.9).setY(-1.6), t0: T_BITE - 0.35, t1: T_BITE, tgt: "neck", r: 0.04, coil: 0.09, cutAt: T_BITEHIT + 0.2 },
].map((v, i) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), M.vine); m.castShadow = true; m.frustumCulled = false; scene.add(m);
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.016, 0.07, 4), M.tooth, THORN_N); im.castShadow = true; im.frustumCulled = false; scene.add(im); return { ...v, mesh: m, thorns: im, i }; });
// the whip that misses: a vine that cracks past her head and smacks the log
const whipVine = new THREE.Mesh(new THREE.BufferGeometry(), M.vine); whipVine.castShadow = true; whipVine.frustumCulled = false; whipVine.visible = false; scene.add(whipVine);
// claw furrows in the dirt along the drag line, and scrape marks on the lip
const furrows = [];
{ const mat = lam(0x3a3020);
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9; const p = F.clone().lerp(D, u); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.32), mat); m.position.copy(p).addScaledVector(side, s * 0.19 + 0.04 * Math.sin(i * 3)).setY(0.012); m.rotation.y = awayYaw + 0.15 * Math.sin(i * 2 + s); m.visible = false; scene.add(m); furrows.push({ m, at: lerp(T_PRONE, T_EDGE, u) }); } }
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.18), lam(0x5a2a2e)); m.position.copy(PIT).addScaledVector(away, RIM + 0.02).addScaledVector(side, -0.3 + i * 0.085).setY(0.1); m.rotation.y = awayYaw; m.rotation.x = -0.6; m.visible = false; scene.add(m); furrows.push({ m, at: T_LUNGE + 0.1 + i * 0.02, lip: true }); } }
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V(1, 1, 1), _up = new V(0, 1, 0);
function placeThorns(v, curve, shown) {
  v.thorns.visible = shown; if (!shown) return;
  for (let k = 0; k < THORN_N; k++) {
    const u = ((k + 0.5) / THORN_N) * 0.72;
    const p = curve.getPointAt(u), T = curve.getTangentAt(u);
    const a1 = new V().crossVectors(T, _up); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
    const a2 = new V().crossVectors(T, a1).normalize(), ang = k * 2.39 + v.i;
    const n = a1.multiplyScalar(Math.cos(ang)).addScaledVector(a2, Math.sin(ang)).addScaledVector(T, -0.35).normalize();
    _q.setFromUnitVectors(_up, n);
    _m4.compose(p.clone().addScaledVector(n, v.r + 0.025), _q, _s);
    v.thorns.setMatrixAt(k, _m4);
  }
  v.thorns.instanceMatrix.needsUpdate = true;
}
const DUST_N = 520, dustPos = new Float32Array(DUST_N * 3);
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false }));
dust.frustumCulled = false; overlay.add(dust);
let herAtEscape = null, _slashPt = null;
function slashPt() { if (!_slashPt) { const h = poseBase(T_SLASH).hip; _slashPt = h.clone().addScaledVector(away, -0.75).setY(0.12); } return _slashPt; }
function burstList() {
  const L = [
    { t0: T_POKE, o: K.clone().addScaledVector(away, -0.55).setY(0.12), n: 14, up: [0.3, 0.9], out: 0.4, seed: 21 },
    { t0: T_BURST - 0.05, o: PIT.clone().addScaledVector(away, RIM + 0.05).setY(0.1), n: 90, up: [2, 4.6], out: 1.5, seed: 1 },
    { t0: T_BURST, o: PIT.clone().setY(0.4), n: 60, up: [3, 6], out: 2.2, seed: 22 },
    { t0: T_WHIP + 0.05, o: LOG.clone().addScaledVector(side, 0.5).setY(0.4), n: 30, up: [0.5, 1.6], out: 0.9, seed: 23 },
    { t0: T_TRIP + 0.48, o: F.clone().setY(0.05), n: 45, up: [0.8, 2.0], out: 1.3, seed: 2 },
    { t0: T_SLASH, o: slashPt(), n: 46, up: [1.2, 2.6], out: 1.0, seed: 6 },
    { t0: T_EDGE + 0.6, o: PIT.clone().addScaledVector(away, RIM + 0.15).setY(0.12), n: 18, up: [0.6, 1.4], out: 0.6, seed: 7 },
    { t0: T_ANCHOR, o: ANCHOR.clone(), n: 26, up: [0.8, 1.8], out: 0.7, seed: 9 },
    { t0: T_POP, o: ANCHOR.clone(), n: 55, up: [1.2, 3.0], out: 1.3, seed: 10 },
    { t0: T_YANK, o: PIT.clone().addScaledVector(away, RIM + 0.05).setY(0.1), n: 30, up: [0.8, 2.0], out: 0.9, seed: 11 },
    { t0: T_TOOTH, o: TOOTH_PT.clone(), n: 40, up: [0.6, 2.4], out: 1.1, seed: 12 },
    { t0: T_BITEHIT + 0.03, o: BITE_PT.clone().add(new V(0, 0.1, 0)), n: 50, up: [0.8, 2.2], out: 1.2, seed: 13 },
    { t0: T_LUNGE + 0.1, o: PIT.clone().addScaledVector(away, RIM).setY(0.14), n: 24, up: [0.5, 1.3], out: 0.7, seed: 14 },
  ];
  if (escapeAt === null) { L.push({ t0: T_SNAP, o: PIT.clone().setY(0.3), n: 120, up: [1.5, 4.2], out: 2.4, seed: 3 }); }
  else { L.push({ t0: escapeAt, o: herAtEscape || PIT.clone().addScaledVector(away, RIM), n: 60, up: [1.5, 3.5], out: 1.8, seed: 4 }); L.push({ t0: snapT(), o: PIT.clone().setY(0.3), n: 90, up: [1.5, 4.2], out: 2.4, seed: 5 }); }
  return L;
}
function updateDust(t) {
  let slot = 0;
  const lean = S.clutter === "lean" ? 0.5 : 1;
  for (const b of burstList()) for (let i = 0; i < b.n * lean && slot < DUST_N; i++, slot++) {
    const tau = t - b.t0;
    if (tau < 0 || tau > 1.8) { dustPos[slot * 3 + 1] = -50; continue; }
    const a = hash(i, b.seed) * Math.PI * 2, sp = b.out * (0.3 + hash(i, b.seed + 9) * 0.7), vy = lerp(b.up[0], b.up[1], hash(i, b.seed + 17));
    const x = b.o.x + Math.cos(a) * sp * tau, z = b.o.z + Math.sin(a) * sp * tau; let y = b.o.y + vy * tau - 4.9 * tau * tau;
    if (y < 0.02) y = 0.02;
    dustPos[slot * 3] = x; dustPos[slot * 3 + 1] = y; dustPos[slot * 3 + 2] = z;
  }
  for (; slot < DUST_N; slot++) dustPos[slot * 3 + 1] = -50;
  dustGeo.attributes.position.needsUpdate = true;
}
const SPORE_N = 150, sporePos = new Float32Array(SPORE_N * 3);
const sporeGeo = new THREE.BufferGeometry(); sporeGeo.setAttribute("position", new THREE.BufferAttribute(sporePos, 3));
const spores = new THREE.Points(sporeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1, sizeAttenuation: false }));
spores.frustumCulled = false; overlay.add(spores);
function updateSpores(real) {
  for (let i = 0; i < SPORE_N; i++) {
    const a = hash(i, 40) * Math.PI * 2, r = Math.sqrt(hash(i, 41)) * 3.2, h = (hash(i, 42) * 4 + real * (0.15 + 0.15 * hash(i, 43))) % 4;
    sporePos[i * 3] = PIT.x + Math.cos(a + real * 0.05) * r * (0.4 + h * 0.2) + 0.15 * Math.sin(real * 0.7 + i);
    sporePos[i * 3 + 1] = h - 0.6;
    sporePos[i * 3 + 2] = PIT.z + Math.sin(a + real * 0.05) * r * (0.4 + h * 0.2) + 0.15 * Math.cos(real * 0.6 + i);
  }
  sporeGeo.attributes.position.needsUpdate = true;
}
function updateBirds(t) {
  const tau = t - T_BURST; birds.visible = tau > 0 && tau < 3.2;
  if (!birds.visible) return;
  for (let i = 0; i < BIRD_N; i++) {
    const a = hash(i, 80) * Math.PI * 2, rad = 6 + hash(i, 81) * 5, d = 0.1 + hash(i, 82) * 0.5, u = Math.max(0, tau - d);
    const x = Math.cos(a) * rad + u * (2 + hash(i, 83) * 3) * Math.cos(a), z = Math.sin(a) * rad - 1 + u * (2 + hash(i, 83) * 3) * Math.sin(a), y = 7 + hash(i, 84) * 2 + u * 3.5;
    const flap = 0.14 * Math.sin(u * 24 + i);
    birdPos.set([x - 0.12, y + flap, z, x + 0.12, y - flap, z], i * 6);
  }
  birdGeo.attributes.position.needsUpdate = true;
}

