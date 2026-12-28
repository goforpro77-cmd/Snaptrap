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
lampLight.castShadow = true; lampLight.shadow.mapSize.set(256, 256); lampLight.shadow.bias = -0.004; lampLight.shadow.camera.near = 0.1; lampLight.shadow.camera.far = 6;   // shadow cube only draws what the light can reach
lantern.add(lampLight);
const pitGlow = new THREE.PointLight(0xff8a6a, 0.6, 6, 1.4); pitGlow.position.copy(PIT).setY(-1.8); scene.add(pitGlow);
const herLight = new THREE.PointLight(0xffb088, 0, 2.6, 1.6); scene.add(herLight);
/* (open22, "The last camp (her face)") the lantern's rim on the skull: her lantern is 2.4 m from it and lit it no more than the rest of the ground. A small
   warm light stands 0.45 m from the skull on the lantern's side, a hand above it, for that shot only (it reaches 1.5 m: the skull, the rib, the dirt
   round them). Off outside the shot: both ends are cuts. */
/* (ev19's skull, snaptrap-open-skull: turned to the lens and warmed by vertex colour. With it on, this light is not made: no double warmth) */
const campRim = OPEN22 && CAMPACT && !SKULL22 ? new THREE.PointLight(0xffd29a, 0, 1.5, 1.6) : null; if (campRim) scene.add(campRim);
const CAMP_SK = new V(0.95, 0.1, -0.15).applyAxisAngle(new V(0, 1, 0), -herAz + 0.9).add(new V(GEAR.x, 0, GEAR.z));
function campRimAt(t) { if (!campRim) return; const on = t >= T_CAMP && t < T_CAMP + CAMP_X && escapeAt === null; campRim.intensity = on ? 1.7 * Math.min(1, lampLight.intensity / 1.2) : 0; if (!on) return;
  const d = lantern.getWorldPosition(new V()).sub(CAMP_SK).setY(0); if (d.lengthSq() > 1e-6) d.normalize(); campRim.position.copy(CAMP_SK).addScaledVector(d, 0.45).setY(0.34); }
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
/* rope meshes: a fixed-topology tapered tube whose vertices are rewritten from the verlet points each frame (no geometry rebuilds) */
const ROPE_RAD = 8;
function ropeTube(rings, mat) {
  const g = new THREE.BufferGeometry(), n = rings * (ROPE_RAD + 1), idx = [], uv = new Float32Array(n * 2);
  for (let i = 0; i < rings; i++) for (let a = 0; a <= ROPE_RAD; a++) { const k = i * (ROPE_RAD + 1) + a; uv[k * 2] = a / ROPE_RAD; uv[k * 2 + 1] = i / (rings - 1) * 6; }
  for (let i = 0; i < rings - 1; i++) for (let a = 0; a < ROPE_RAD; a++) { const p0 = i * (ROPE_RAD + 1) + a, q0 = p0 + ROPE_RAD + 1; idx.push(p0, q0, p0 + 1, p0 + 1, q0, q0 + 1); }
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.userData.rings = rings; scene.add(m); return m;
}
const propLeafGeo = (() => { const g = new THREE.CircleGeometry(1, 7); const p = g.attributes.position;   // a pointed leaf, cupped along its midrib
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 0.38 * (1 - 0.35 * y), y, 0.18 * x * x); } g.translate(0, 1, 0); g.computeVertexNormals(); return g; })();
const VLEAF_N = 7;
// the feelers' glands (the vines are the pit creature's own feelers: its skin, 07c `tentMat`, and wet glands that swell in a wave, `glandMat`)
const vineLeaves = new THREE.InstancedMesh(glandGeo, glandMat, 6 * VLEAF_N + 5);
vineLeaves.castShadow = true; vineLeaves.frustumCulled = false; scene.add(vineLeaves);
{ const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < vineLeaves.count; i++) vineLeaves.setMatrixAt(i, z); }
const vines = [
  { root: PIT.clone().addScaledVector(away, 1.15).addScaledVector(side, 0.45).setY(-0.7), t0: T_BURST, t1: T_TRIP + 0.05, tgt: "ankleL", r: 0.05, coil: 0.075, cutAt: T_SLASH, miss: true },
  { root: PIT.clone().addScaledVector(away, 1.15).addScaledVector(side, -0.45).setY(-0.7), t0: T_BURST + 0.15, t1: T_TRIP + 0.12, tgt: "ankleR", r: 0.05, coil: 0.075 },
  { root: PIT.clone().addScaledVector(away, 0.95).addScaledVector(side, -0.35).setY(-0.8), t0: T_WRIST - 0.4, t1: T_WRIST, tgt: "wristL", r: 0.045, coil: 0.06, cutAt: T_ANCHOR - 0.2, tear: true },
  { root: PIT.clone().addScaledVector(away, 1.05).setY(-1.0), t0: T_WAIST - 0.45, t1: T_WAIST, tgt: "waist", r: 0.06, coil: 0.25 },
  // (they take her only at the ankles, the wrists and the waist) one hauls her left wrist up at the bite (she bites it through)
  { root: PIT.clone().addScaledVector(away, 0.6).addScaledVector(side, 0.9).setY(-1.6), t0: T_BITE - 0.35, t1: T_BITE, tgt: "wristL", r: 0.04, coil: 0.06, cutAt: T_BITEHIT + 0.2 },
].map((v, i) => {
  { const dx = v.root.x - PIT.x, dz = v.root.z - PIT.z, h = Math.hypot(dx, dz) || 1, rw = funnelR(v.root.y) - 0.05;   // rooted in the funnel wall, not out in the hole where she hangs
    v.root.x = PIT.x + dx / h * rw; v.root.z = PIT.z + dz / h * rw; }
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.016, 0.07, 4), M.tooth, THORN_N); im.castShadow = true; im.frustumCulled = false; scene.add(im);
  return { ...v, mesh: ropeTube(72, tentMat), stub: ropeTube(24, tentMat), thorns: im, i };
});
// the whip that misses: a vine that cracks past her head and smacks the log
const whipVine = ropeTube(48, tentMat);
// claw furrows in the dirt along the drag line, and scrape marks on the lip
const furrows = [];
{ const mat = lam(0x3a3020);
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9; const p = F.clone().lerp(D, u); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.32), mat); m.position.copy(p).addScaledVector(side, s * 0.19 + 0.04 * Math.sin(i * 3)).setY(0.012); m.rotation.y = awayYaw + 0.15 * Math.sin(i * 2 + s); m.visible = false; scene.add(m); furrows.push({ m, at: lerp(T_PRONE, T_EDGE, u) }); } }
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.18), lam(0x5a2a2e)); m.position.copy(PIT).addScaledVector(away, RIM + 0.02).addScaledVector(side, -0.3 + i * 0.085).setY(0.1); m.rotation.y = awayYaw; m.rotation.x = -0.6; m.visible = false; scene.add(m); furrows.push({ m, at: FIX18 ? Infinity : T_LUNGE + 0.1 + i * 0.02, lip: true }); } }   // (fix18: the lip scrape slats stood off the lip as loose pink boxes in the 18 s close-up; never shown)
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
let herAtEscape = null, _slashPt = null, _sceneT = 0;
function slashPt() { if (!_slashPt) { const h = poseBase(T_SLASH).hip; _slashPt = h.clone().addScaledVector(away, -0.75).setY(0.12); } return _slashPt; }
/* ballistics with linear air drag k, closed form: x(τ) = x0 + v/k (1 − e^−kτ), y(τ) = y0 + (vy + g/k)/k (1 − e^−kτ) − (g/k) τ.
   flight(): up to `bounces` bounces on the clearing floor (restitution e, friction mu), then rests; over the pit hole it just keeps falling.
   Pure in τ (no state), so scrubbing is free. Returns true once it has come to rest. */
function flight(o, v, tau, k, g, e, mu, bounces, floor, out) {
  let px = o.x, py = o.y, pz = o.z, vx = v.x, vy = v.y, vz = v.z, t0 = 0;
  const Y = (y0, vy0, tt) => y0 + (vy0 + g / k) / k * (1 - Math.exp(-k * tt)) - g / k * tt;
  const ex = (tt) => (1 - Math.exp(-k * tt)) / k;
  for (let b = 0; b <= bounces; b++) {
    const tr = tau - t0, ta = vy > 0 ? Math.log((vy + g / k) / (g / k)) / k : 0;
    let hi = (py - floor + (Math.max(vy, 0) + g / k) / k) * k / g + 0.05, th = -1;
    if (py >= floor - 1e-4 && Y(py, vy, hi) <= floor) { let lo = ta; for (let it = 0; it < 16; it++) { const m = (lo + hi) / 2; if (Y(py, vy, m) > floor) lo = m; else hi = m; } th = hi; }
    const hx = th > 0 ? px + vx * ex(th) : 0, hz = th > 0 ? pz + vz * ex(th) : 0;
    const overHole = th > 0 && Math.hypot(hx - PIT.x, hz - PIT.z) < RIM - 0.05;
    if (th < 0 || overHole || th >= tr) { out.set(px + vx * ex(tr), Y(py, vy, tr), pz + vz * ex(tr)); return false; }
    if (b === bounces) { out.set(hx, floor, hz); return true; }
    const d = Math.exp(-k * th); px = hx; pz = hz; py = floor;
    vx *= d * mu; vz *= d * mu; vy = -((vy + g / k) * d - g / k) * e; t0 += th;
  }
  return false;
}
const DUST_N = 520, dustPos = new Float32Array(DUST_N * 3);
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false }));
dust.frustumCulled = false; overlay.add(dust);
const dustLnPos = STREAK22 ? new Float32Array(DUST_N * 12) : null, dustLnCol = STREAK22 ? new Float32Array(DUST_N * 12) : null, dustLnGeo = STREAK22 ? new THREE.BufferGeometry() : null;
const dustLn = STREAK22 ? new THREE.Mesh(dustLnGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true })) : null;
if (STREAK22) { const ix = []; for (let i = 0; i < DUST_N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); dustLnGeo.setIndex(ix);
  dustLnGeo.setAttribute("position", new THREE.BufferAttribute(dustLnPos, 3)); dustLnGeo.setAttribute("color", new THREE.BufferAttribute(dustLnCol, 3)); dustLn.frustumCulled = false; dustLn.renderOrder = 50; scene.add(dustLn); }   // (slivers with real width, facing the lens: a 1 px line 2 cm long is lost in the low-res frame. In the scene, not the overlay: the overlay is a mask the post draws cream whatever its colour; drawn over the scene as the dots were, hidden behind ground and lip by dustHidden)
const STREAK_W = 0.006, STREAK_MIN = 0.03, STREAK_MAX = 0.07, STREAK_D = 2.2, STREAK_T0 = 0.045, _dw = new V(), _dc = new V();
function streakPark(slot) { for (let j = 0; j < 4; j++) dustLnPos[slot * 12 + j * 3 + 1] = PARK_Y; }
const STREAK_DIRT = [0.34, 0.25, 0.16], STREAK_SAP = [0.50, 0.27, 0.06], STREAK_LIFE = 0.3, STREAK_TAIL = 0.045, _dq = new V();
let _bl = null, _blK = null;
function burstList() {
  const key = escapeAt + branch; if (_blK === key) return _bl;
  const L = [
    { t0: T_POKE, o: K.clone().addScaledVector(away, -0.55).setY(0.12), n: 14, up: [0.3, 0.9], out: 0.4, seed: 21 },
    { t0: T_BURST - 0.05, o: PIT.clone().addScaledVector(away, RIM + 0.05).setY(0.1), n: 90, up: [2, 4.6], out: 1.5, seed: 1 },
    { t0: T_BURST, o: PIT.clone().setY(0.4), n: 60, up: [3, 6], out: 2.2, seed: 22 },
    { t0: T_WHIP + 0.05, o: LOG.clone().addScaledVector(side, 0.5).setY(0.4), n: 30, up: [0.5, 1.6], out: 0.9, seed: 23 },
    { t0: T_TRIP + 0.48, o: F.clone().setY(0.05), n: 45, up: [0.8, 2.0], out: 1.3, seed: 2 },
    { sap: 1, t0: T_SLASH, o: slashPt(), n: 46, up: [1.2, 2.6], out: 1.0, seed: 6 },
    { t0: T_EDGE + 0.6, o: PIT.clone().addScaledVector(away, RIM + 0.15).setY(0.12), n: 18, up: [0.6, 1.4], out: 0.6, seed: 7 },
    { sap: 1, t0: T_ANCHOR, o: ANCHOR.clone(), n: 26, up: [0.8, 1.8], out: 0.7, seed: 9 },
    { sap: 1, t0: T_POP, o: ANCHOR.clone(), n: 55, up: [1.2, 3.0], out: 1.3, seed: 10 },
    { t0: T_YANK, o: PIT.clone().addScaledVector(away, RIM + 0.05).setY(0.1), n: 30, up: [0.8, 2.0], out: 0.9, seed: 11 },
    { sap: 1, t0: T_TOOTH, o: TOOTH_PT.clone(), n: 40, up: [0.6, 2.4], out: 1.1, seed: 12 },
    { sap: 1, t0: T_BITEHIT + 0.03, o: BITE_PT.clone().add(new V(0, 0.1, 0)), n: 50, up: [0.8, 2.2], out: 1.2, seed: 13 },
    { t0: T_LUNGE + 0.1, o: PIT.clone().addScaledVector(away, RIM).setY(0.14), n: 24, up: [0.5, 1.3], out: 0.7, seed: 14 },
  ];
  // footfalls in the run kick up dirt; each clawed hold in the drag throws a spray out of the furrow
  for (let k = 0; k < 6; k++) { const ts = RUN_T0 + k * RUN_TC / 2; if (ts > T_TRIP) break; const f = gaitFoot(runGait(), k % 2, ts + 0.01).p; L.push({ t0: ts, o: f.setY(0.04), n: 6, up: [0.3, 0.9], out: 0.5, seed: 30 + k }); }
  for (let k = 0; k < 8; k++) for (const i of [0, 1]) { const ts = CLAW_T0 + (k + i * 0.5 + 0.55) * CLAW_TC; if (ts > T_EDGE + 0.3) continue; L.push({ t0: ts, o: clawHand(i, ts).setY(0.04), n: 5, up: [0.4, 1.1], out: 0.55, seed: 40 + k * 2 + i, back: true }); }
  if (escapeAt === null) L.push({ t0: T_SNAP, o: PIT.clone().setY(0.3), n: 120, up: [1.5, 4.2], out: 2.4, seed: 3 });
  else {
    for (let i = L.length - 1; i >= 0; i--) if (L[i].t0 > escapeAt) L.splice(i, 1);
    L.push({ sap: 1, t0: escapeAt, o: herAtEscape || PIT.clone().addScaledVector(away, RIM), n: 60, up: [1.5, 3.5], out: 1.8, seed: 4 }); L.push({ t0: snapT(), o: PIT.clone().setY(0.3), n: 90, up: [1.5, 4.2], out: 2.4, seed: 5 });
    if (branch === "escaped") for (let k = 0; k < 8; k++) { const ts = escapeAt + 1.4 + k * RUN_TC / 2; L.push({ t0: ts, o: gaitFoot(escGait(), k % 2, ts + 0.01).p.setY(0.04), n: 5, up: [0.3, 0.9], out: 0.5, seed: 60 + k }); }
  }
  _blK = key; _bl = L; return L;
}
const _dv = new V(), _dp = new V();
/* fix18: is the grain hidden from the lens by the ground or the lip's roll (13_vines groundH, which has both)? The line to it, sampled */
function dustHidden(P, i) { const c = cam.position, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
  for (let k = 1; k < 12; k++) { const f = k / 12, sx = c.x + (x - c.x) * f, sy = c.y + (y - c.y) * f, sz = c.z + (z - c.z) * f; if (sy < groundH(sx, sz) - 0.004) return true; }
  return y < groundH(x, z) - 0.004; }
function updateDust(t) {
  _sceneT = t;
  let slot = 0;
  const lean = S.clutter === "lean" ? 0.5 : 1;
  for (const b of burstList()) for (let i = 0; i < Math.ceil(b.n * lean) && slot < DUST_N; i++, slot++) {
    const tau = t - b.t0, life = STREAK22 ? STREAK_LIFE * (0.7 + 0.3 * hash(i, b.seed + 31)) : 1.4 + 0.9 * hash(i, b.seed + 31);
    if (STREAK22) { streakPark(slot); dustPos[slot * 3 + 1] = PARK_Y; }
    if (tau < 0 || tau > life) { dustPos[slot * 3 + 1] = PARK_Y; continue; }
    const a = hash(i, b.seed) * Math.PI * 2, sp = b.out * (0.3 + hash(i, b.seed + 9) * 0.7) * 1.6, vy = lerp(b.up[0], b.up[1], hash(i, b.seed + 17)) * 1.15;
    _dv.set(Math.cos(a) * sp, vy, Math.sin(a) * sp); if (b.back) _dv.addScaledVector(away, -0.8);
    const rest = flight(b.o, _dv, tau, 2.4, 9.81, 0.28, 0.45, 2, 0.02, _dp);
    if (STREAK22) {   // (open22: a streak from where the grain is back along its flight, shortening to nothing at the end of its life; never a point)
      if (rest || tau < STREAK_T0) continue; flight(b.o, _dv, Math.max(STREAK_T0 * 0.6, tau - STREAK_TAIL * (1 - sm(life * 0.55, life, tau))), 2.4, 9.81, 0.28, 0.45, 2, 0.02, _dq);   // (not in the first instant, and the tail never reaches back to the burst point: no fan from one spot)
      dustPos[slot * 3] = _dp.x; dustPos[slot * 3 + 1] = _dp.y; dustPos[slot * 3 + 2] = _dp.z; const hid = dustHidden(dustPos, slot); dustPos[slot * 3 + 1] = PARK_Y; if (hid) continue;
      const fade = 1 - sm(life * 0.55, life, tau); _dq.sub(_dp); const ln = _dq.length(); if (ln < 1e-5) continue; const dc = _dc.copy(cam.position).sub(_dp).length(), near = Math.min(1, dc / STREAK_D); _dq.multiplyScalar(clamp(ln, STREAK_MIN * fade, STREAK_MAX) * near / ln);   // (near the lens they shrink: same size on screen as at STREAK_D, never fat wedges)
      _dw.crossVectors(_dq, _dc); if (_dw.lengthSq() < 1e-12) continue; _dw.setLength(STREAK_W * (0.7 + 0.6 * hash(i, b.seed + 71)) * (0.35 + 0.65 * fade) * near);
      const c = b.sap ? STREAK_SAP : STREAK_DIRT, k = 0.8 + 0.4 * hash(i, b.seed + 53), o = slot * 12;
      for (let j = 0; j < 4; j++) { const e = j >> 1, sg = j & 1 ? -1 : 1, w = e ? 0.25 : 1;   // (head two corners, then the tail two, narrowing)
        dustLnPos[o + j * 3] = _dp.x + _dq.x * e + _dw.x * sg * w; dustLnPos[o + j * 3 + 1] = _dp.y + _dq.y * e + _dw.y * sg * w; dustLnPos[o + j * 3 + 2] = _dp.z + _dq.z * e + _dw.z * sg * w;
        for (let m = 0; m < 3; m++) dustLnCol[o + j * 3 + m] = c[m] * k * (e ? 0.6 : 1); }
      continue; }
    if (FIX18 && rest) { dustPos[slot * 3 + 1] = PARK_Y; continue; }   // (fix18 r20, banned-things sweep: a grain at rest lay on the dirt as a still white dot for up to 2 s, 11.6-13.4: it is gone once it lands)
    dustPos[slot * 3] = _dp.x; dustPos[slot * 3 + 1] = _dp.y - 0.05 * sm(life - 0.35, life, tau); dustPos[slot * 3 + 2] = _dp.z;   // settles into the dirt
    if (FIX18 && dustHidden(dustPos, slot)) dustPos[slot * 3 + 1] = PARK_Y;   // (fix18: the overlay has no depth: a grain behind the lip or the ground showed through it as a still white dot, 14.7-14.9)
  }
  for (; slot < DUST_N; slot++) { dustPos[slot * 3 + 1] = PARK_Y; if (STREAK22) streakPark(slot); }
  if (STREAK22) { dustLnGeo.attributes.position.needsUpdate = true; dustLnGeo.attributes.color.needsUpdate = true; }
  dustGeo.attributes.position.needsUpdate = true;
  updateLeaves(t);
}
/* leaves: kicked out of the ferns as she walks and hacks, blown off by the roar, slapped off by the whip. They flutter down (heavy drag,
   a slow sway and spin) and lie where they land. Pure in scene time. */
const LEAF_N = 64, kickLeaves = new THREE.InstancedMesh(propLeafGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), LEAF_N);
kickLeaves.castShadow = true; kickLeaves.frustumCulled = false; scene.add(kickLeaves);
{ const c = new THREE.Color(); for (let i = 0; i < LEAF_N; i++) { c.setHSL(0.17 + 0.12 * hash(i, 5), 0.45 + 0.2 * hash(i, 6), 0.22 + 0.14 * hash(i, 7)); kickLeaves.setColorAt(i, c); } kickLeaves.instanceColor.needsUpdate = true; }
let _ll = null, _llK = null;
function leafList() {
  const key = escapeAt + branch; if (_llK === key) return _ll;
  const L = [], wr = rightOf(Math.atan2(WALK_DIR.x, WALK_DIR.z));
  for (let k = 0; k < 12; k++) { const ts = WALK_T0 + k * WALK_TC / 2; L.push({ t0: ts, o: gaitFoot(walkGait(), k % 2, ts + 0.01).p.setY(0.12), n: k % 3 === 0 ? 2 : 1, up: [0.6, 1.1], out: 0.5, dir: WALK_DIR, seed: 200 + k }); }
  for (const ts of [T_SWIPE1, T_SWIPE2]) L.push({ t0: ts, o: walkHip(ts).addScaledVector(WALK_DIR, 0.8).addScaledVector(wr, -0.4).setY(0.6), n: 5, up: [0.6, 1.6], out: 1.4, dir: wr.clone().negate(), seed: 220 + ts });
  L.push({ t0: T_BURST, o: PIT.clone().addScaledVector(away, RIM + 0.5).setY(0.15), n: 12, up: [1.8, 3.2], out: 2.6, ring: true, seed: 230 });
  L.push({ t0: T_WHIP + 0.06, o: LOG.clone().addScaledVector(side, 0.5).setY(0.42), n: 6, up: [0.8, 1.6], out: 1.0, seed: 240 });
  L.push({ t0: T_TRIP + 0.46, o: F.clone().setY(0.08), n: 5, up: [0.6, 1.2], out: 0.8, seed: 250 });
  L.push({ t0: T_SLASH, o: slashPt().clone(), n: 4, up: [0.8, 1.5], out: 0.7, seed: 260 });
  if (escapeAt === null) L.push({ t0: T_SNAP, o: PIT.clone().setY(0.4), n: 8, up: [2, 3.5], out: 1.6, ring: true, seed: 270 });
  _llK = key; _ll = L.filter((b) => escapeAt === null || b.t0 <= escapeAt); return _ll;
}
const _lm = new THREE.Matrix4(), _lq3 = new THREE.Quaternion(), _le = new THREE.Euler(), _ls = new V(), _lv = new V(), _lp = new V(), _hide = new THREE.Matrix4().makeScale(0, 0, 0);
function updateLeaves(t) {
  let slot = 0;
  for (const b of leafList()) for (let i = 0; i < b.n && slot < LEAF_N; i++, slot++) {
    const tau = t - b.t0, h = (j) => hash(i + 1, b.seed + j);
    if (tau < 0 || tau > 30) { kickLeaves.setMatrixAt(slot, _hide); continue; }
    const a = h(1) * Math.PI * 2, sp = b.out * (0.4 + 0.6 * h(2));
    _lv.set(Math.cos(a) * sp * 0.6, lerp(b.up[0], b.up[1], h(3)), Math.sin(a) * sp * 0.6); if (b.dir) _lv.addScaledVector(b.dir, sp * 0.8);
    let o = b.o;
    if (b.ring) { o = b.o.clone().sub(PIT).setY(0); if (o.lengthSq() < 0.01) o.set(0.3, 0, 0); o.applyAxisAngle(_Y, (h(9) - 0.5) * 2.4); _lv.addScaledVector(o.clone().normalize(), sp); o.add(PIT).setY(b.o.y); }
    const landed = flight(o, _lv, tau, 3.2, 2.6, 0, 0, 0, 0.012, _lp);
    const sway = landed ? 0 : 0.14 * (1 - Math.exp(-2 * tau));
    _lp.x += sway * Math.sin(tau * (4 + 2 * h(4)) + h(5) * 6); _lp.z += sway * Math.cos(tau * (3.5 + 2 * h(6)) + h(7) * 6);
    if (landed) _le.set(-Math.PI / 2 + 0.1 * (h(8) - 0.5), h(9) * 6.28, 0); else _le.set(tau * (3 + 4 * h(10)), tau * (2 + 3 * h(11)) + h(9) * 6.28, 0.9 * Math.sin(tau * 5 + h(12) * 6));
    if (_lp.y < -0.1) { kickLeaves.setMatrixAt(slot, _hide); continue; }   // (fallen through the hole, under the shut lid: the SNAP's leaves sank on down the throat and hung as green flecks by the gullet's lens, 23.9-24.5)
    const sc = 0.035 + 0.025 * h(13); _ls.set(sc, sc * 1.1, sc);
    kickLeaves.setMatrixAt(slot, _lm.compose(_lp, _lq3.setFromEuler(_le), _ls));
  }
  for (; slot < LEAF_N; slot++) kickLeaves.setMatrixAt(slot, _hide);
  kickLeaves.instanceMatrix.needsUpdate = true;
}
/* spores: drifting on a slow turbulent flow (independent noise per axis, never looping), rising through the clearing; the roar blows them out */
const SPORE_N = 150, sporePos = new Float32Array(SPORE_N * 3);
const sporeGeo = new THREE.BufferGeometry(); sporeGeo.setAttribute("position", new THREE.BufferAttribute(sporePos, 3));
const spores = new THREE.Points(sporeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1, sizeAttenuation: false }));
spores.frustumCulled = false; overlay.add(spores);
function updateSpores(real) {
  const t = _sceneT, gust = (escapeAt === null || escapeAt > T_BURST ? 1 : 0) * sm(T_BURST, T_BURST + 0.5, t) * (1 - sm(T_BURST + 1.5, T_BURST + 5, t));
  for (let i = 0; i < SPORE_N; i++) {
    const a = hash(i, 40) * Math.PI * 2, r = Math.sqrt(hash(i, 41)) * 3.2, h = (hash(i, 42) * 4 + real * (0.12 + 0.12 * hash(i, 43))) % 4;
    const rr = r * (0.4 + h * 0.2) * (1 + 0.8 * gust), aa = a + real * 0.05 + 0.25 * afbm(real * 0.11, 400 + i);
    sporePos[i * 3] = PIT.x + Math.cos(aa) * rr + 0.32 * afbm(real * 0.23 + i * 0.37, 300 + i);
    sporePos[i * 3 + 1] = h - 0.6 + 0.18 * afbm(real * 0.31, 600 + i) + 0.9 * gust * hash(i, 44);
    sporePos[i * 3 + 2] = PIT.z + Math.sin(aa) * rr + 0.32 * afbm(real * 0.21 + i * 0.41, 500 + i);
    { const dx = sporePos[i * 3] - PIT.x, dz = sporePos[i * 3 + 2] - PIT.z, r2 = Math.hypot(dx, dz); if (sporePos[i * 3 + 1] < 0.02 && r2 > funnelR(Math.max(-3.6, sporePos[i * 3 + 1])) - 0.05) sporePos[i * 3 + 1] = 0.02 + 0.3 * hash(i, 45); }   // (none in the earth round the pit)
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

