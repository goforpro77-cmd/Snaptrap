/* ---------- the pit maw ---------- */
const pitGroup = joint(scene, PIT.x, 0, PIT.z);
const PROF = [[0.4, -3.62], [0.42, -3.3], [0.5, -3.0], [0.72, -2.3], [1.1, -1.6], [1.38, -1.0], [1.53, -0.5], [1.6, 0.0]];
{
  const prof = [...PROF, [1.66, 0.05]].map(([r, y]) => new THREE.Vector2(r, y));
  const funnel = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), new THREE.MeshPhongMaterial({ color: 0xb85858, map: funnelTex, side: THREE.BackSide, specular: 0x7a4a4a, shininess: 38 }));
  funnel.receiveShadow = true; pitGroup.add(funnel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RIM + 0.05, 0.11, 10, 56), new THREE.MeshPhongMaterial({ color: 0x9a5a5e, map: lipTex, specular: 0x805050, shininess: 30 }));
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.03; lip.receiveShadow = true; lip.castShadow = true; pitGroup.add(lip);
  pitGroup.userData.lip = lip; pitGroup.userData.funnel = funnel;
  funnel.userData.base = Float32Array.from(funnel.geometry.attributes.position.array);
  // a second, inner lip ridge and "gum" nodules: the rim is a mouth, not a hole
  const r = rnd(202); const nod = joint(pitGroup); pitGroup.userData.nodules = nod;
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r() * 0.1; const n = new THREE.Mesh(new THREE.SphereGeometry(0.05 + r() * 0.05, 8, 6), lip.material); n.position.set(Math.cos(a) * (RIM - 0.06), -0.08 - r() * 0.1, Math.sin(a) * (RIM - 0.06)); n.scale.set(1, 0.6, 1.3); nod.add(n); }
}
const funnelR = (y) => { for (let i = 0; i < PROF.length - 1; i++) { const [r0, y0] = PROF[i], [r1, y1] = PROF[i + 1]; if (y >= y0 && y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0)); } return RIM; };
const teethRings = [];
{
  const up = new V(0, 1, 0);
  for (const [y, n, len, gap] of [[-0.3, 28, 0.3, true], [-0.95, 24, 0.36, true], [-1.6, 20, 0.32, false], [-2.3, 14, 0.26, false], [-2.9, 9, 0.2, false]]) {
    const ring = joint(pitGroup); ring.userData.y = y; teethRings.push(ring);
    const geo = new THREE.ConeGeometry(0.045 + len * 0.08, len, 5);
    const rr = funnelR(y);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (y * 1.7);
      const da = Math.atan2(Math.sin(a - herAz), Math.cos(a - herAz));
      if (gap && Math.abs(da) < 0.42) continue;
      const radial = new V(Math.cos(a), 0, Math.sin(a));
      const dir = radial.clone().negate().add(new V(0, -0.55, 0)).normalize();
      const tooth = new THREE.Mesh(geo, M.tooth);
      tooth.quaternion.setFromUnitVectors(up, dir);
      tooth.position.copy(radial).multiplyScalar(rr - 0.02).setY(y).addScaledVector(dir, len / 2);
      ring.add(tooth);
    }
  }
}
const PETALS = 12, PETAL_LEN = 1.62;
const petals = [];
const petalMat = new THREE.MeshPhongMaterial({ color: 0x8aa860, map: petalTex, specular: 0x405030, shininess: 22 });
for (let i = 0; i < PETALS; i++) {
  const a = herAz + ((i + 0.5) / PETALS) * Math.PI * 2;
  const pivot = joint(pitGroup, Math.cos(a) * (RIM + 0.02), 0.08, Math.sin(a) * (RIM + 0.02));
  pivot.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
  const hinge = joint(pivot);
  const blade = new THREE.Mesh(SPH, petalMat);
  blade.scale.set(0.46, 0.06, PETAL_LEN / 2); blade.position.z = PETAL_LEN / 2; blade.castShadow = true; blade.receiveShadow = true; hinge.add(blade);
  const fang = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), M.tooth);
  fang.rotation.x = Math.PI / 2; fang.position.set(0, 0.03, PETAL_LEN - 0.05); fang.castShadow = true; hinge.add(fang);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const z = 0.3 + k * 0.26, half = 0.46 * Math.sqrt(Math.max(0, 1 - Math.pow((z - PETAL_LEN / 2) / (PETAL_LEN / 2), 2)));
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.24, 4), M.tooth);
    t.position.set(s * (half - 0.04), 0.1, z); t.rotation.set(0.5, 0, -s * 0.35); t.castShadow = true; hinge.add(t);
  }
  petals.push(hinge);
}
// her bandana, left snagged on a petal thorn after the jaws close
const bandanaFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09, 4, 2), new THREE.MeshLambertMaterial({ color: 0x8f2e26, side: THREE.DoubleSide }));
bandanaFlag.position.set(0.1, 0.16, 0.9); bandanaFlag.visible = false; petals[0].add(bandanaFlag);
bandanaFlag.userData.base = Float32Array.from(bandanaFlag.geometry.attributes.position.array);

/* ---------- under the maw: the throat, the gullet, the stomach. Only the taken branch ever sees any of it. ---------- */
const STO = PIT.clone().addScaledVector(away, -3.2).setY(-7.3);
const STO_R = new V(1.55, 1.05, 1.3);
const STO_TOP = STO.clone().add(new V(0, STO_R.y - 0.08, 0));
const POOL_Y0 = STO.y - 0.58;
const poolYAt = (t) => t >= T_BLACK ? POOL_Y0 + 0.2 : POOL_Y0 + 0.3 * sm(T_CLENCH, T_FLOOD, t) + 0.8 * sm(T_FLOOD, T_STILL + 0.2, t);
const gulletCurve = new THREE.CatmullRomCurve3([
  PIT.clone().setY(-3.55), PIT.clone().setY(-4.3).addScaledVector(away, -0.22), PIT.clone().setY(-5.0).addScaledVector(away, -1.1),
  PIT.clone().setY(-5.6).addScaledVector(away, -2.2), STO_TOP.clone().add(new V(0, 0.3, 0)),
], false, "catmullrom", 0.5);
const gutMat = new THREE.MeshPhongMaterial({ color: 0xb05a5a, map: gutTex, side: THREE.DoubleSide, specular: 0x8a5a5a, shininess: 48 });
gutTex.repeat.set(3, 10);
const GUL_SEG = 64, GUL_RAD = 14, GUL_R = 0.4;
const gullet = new THREE.Mesh(new THREE.TubeGeometry(gulletCurve, GUL_SEG, GUL_R, GUL_RAD, false), gutMat);
gullet.receiveShadow = true; gullet.frustumCulled = false; scene.add(gullet);
gullet.userData.base = Float32Array.from(gullet.geometry.attributes.position.array);
gullet.userData.centers = []; for (let i = 0; i <= GUL_SEG; i++) gullet.userData.centers.push(gulletCurve.getPointAt(i / GUL_SEG));
const stomach = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 30), new THREE.MeshPhongMaterial({ color: 0xa85252, map: stomachTex, side: THREE.DoubleSide, specular: 0x7a4a4a, shininess: 55 }));
// a lid under the shut petals, so that from inside the maw the sky is gone
const mawLid = new THREE.Mesh(new THREE.CircleGeometry(RIM + 0.12, 40), new THREE.MeshLambertMaterial({ color: 0x5a3030, side: THREE.DoubleSide })); mawLid.rotation.x = Math.PI / 2; mawLid.position.y = 0.04; mawLid.visible = false; pitGroup.add(mawLid);
stomachTex.repeat.set(2, 1);
stomach.position.copy(STO); stomach.scale.copy(STO_R); stomach.receiveShadow = true; stomach.frustumCulled = false; scene.add(stomach);
stomach.userData.base = Float32Array.from(stomach.geometry.attributes.position.array);
const gutStuff = joint(scene, STO.x, 0, STO.z);                               // everything that sits in the stomach, in stomach-relative coordinates (y absolute)
const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhongMaterial({ color: 0x4a4428, specular: 0xffffff, shininess: 160, side: THREE.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false }));
pool.renderOrder = 2;
pool.rotation.x = -Math.PI / 2; pool.scale.set(1.3, 1.1, 1); pool.position.y = POOL_Y0; gutStuff.add(pool);
pool.userData.base = Float32Array.from(pool.geometry.attributes.position.array);
{ // what it has kept: a skull, ribs, a boot, a canteen, a hat brim, a coil of rope; the last camper is down here
  const boneM = lam(0xd8d0b8), r = rnd(404);
  const mk = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; gutStuff.add(m); return m; };
  const sk = mk(new THREE.SphereGeometry(0.13, 18, 14), boneM, 0.55, POOL_Y0 + 0.04, 0.45, 0.6, 1.2, 0.3); sk.scale.set(1, 0.86, 1.15);
  for (const sx of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lam(0x0a0806)); e.position.set(sx, 0.015, 0.108); sk.add(e); }
  for (let k = 0; k < 5; k++) mk(new THREE.TorusGeometry(0.13 - k * 0.012, 0.011, 5, 12, Math.PI), boneM, -0.45 + k * 0.09, POOL_Y0 + 0.02, 0.6, 0.3, Math.PI / 2, 0.2);
  mk(new THREE.BoxGeometry(0.12, 0.18, 0.12), lam(0x2a2a2a), 0.2, POOL_Y0 + 0.05, -0.75, 1.2, 0.5, 0.3);                          // a boot
  mk(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 14), lam(0x8a7c5c), -0.7, POOL_Y0 + 0.03, -0.3, 1.3, 0, 0.4);                       // a canteen
  mk(new THREE.TorusGeometry(0.2, 0.025, 6, 20), lam(0x5a5238), 0.85, POOL_Y0 + 0.01, -0.35, Math.PI / 2 + 0.2, 0, 0);                 // a hat brim
  for (let i = 0; i < 9; i++) mk(new THREE.CylinderGeometry(0.012 + r() * 0.012, 0.015, 0.1 + r() * 0.22, 6), boneM, (r() - 0.5) * 1.6, POOL_Y0 + 0.015, (r() - 0.5) * 1.3, 0, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.4);
}
const BUB_N = 90, bubPos = new Float32Array(BUB_N * 3), bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute("position", new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.5, sizeAttenuation: false })); bubbles.frustumCulled = false; bubbles.visible = false; noOutline.add(bubbles);
// what is left of her: a skeleton on its side in the flooded chamber, her boots still on it, the belt and the thigh strap, the tie out of the hair
const bones = joint(scene, 0, 0, 0); bones.visible = false;
{ const boneM = lam(0xd8d0b8), bm = (geo, x, y, z, rx = 0, ry = 0, rz = 0, mat = boneM) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; bones.add(m); return m; };
  bones.position.copy(STO).addScaledVector(away, -0.55).addScaledVector(side, 0.1).setY(POOL_Y0 + 0.09); bones.rotation.y = awayYaw + Math.PI + 0.6;
  const sk = bm(new THREE.SphereGeometry(0.095, 18, 14), 0, 0.09, 0.62, 0.5, 0.3, 1.3); sk.scale.set(0.95, 0.86, 1.1);
  bm(new THREE.CylinderGeometry(0.03, 0.045, 0.07, 10), 0.055, 0.06, 0.69, 0.9, 0.2, 1.1);                                     // the muzzle
  for (const sx of [-0.038, 0.038]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), lam(0x0a0806)); e.position.set(sx, 0.012, 0.085); sk.add(e); }
  for (let i = 0; i < 9; i++) bm(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6), 0, 0.03, 0.5 - i * 0.055, Math.PI / 2 + 0.1 * Math.sin(i), 0, 0);   // spine
  for (let k = 0; k < 7; k++) bm(new THREE.TorusGeometry(0.11 - k * 0.008, 0.009, 5, 12, Math.PI), 0, 0.03, 0.4 - k * 0.045, 0.2, Math.PI / 2, 0.3);   // ribs
  bm(new THREE.BoxGeometry(0.2, 0.05, 0.12), 0, 0.03, 0.0, 0.3, 0, 0.1);                                                           // pelvis
  const limb = (x, z, a, len, r) => bm(new THREE.CylinderGeometry(r, r * 1.2, len, 7), x, 0.03, z, Math.PI / 2, a, 0);
  limb(0.12, 0.35, 0.6, 0.26, 0.016); limb(0.3, 0.2, 0.9, 0.24, 0.013); limb(-0.1, 0.3, -0.3, 0.26, 0.016); limb(-0.22, 0.1, -0.6, 0.24, 0.013);        // arms
  limb(0.12, -0.15, 0.3, 0.4, 0.022); limb(0.2, -0.5, 0.1, 0.38, 0.018); limb(-0.1, -0.12, -0.5, 0.4, 0.022); limb(-0.3, -0.42, -0.2, 0.38, 0.018);   // legs
  bm(new THREE.BoxGeometry(0.1, 0.085, 0.22), 0.28, 0.04, -0.72, 0.2, 0.3, 1.2, lam(0x3e2c1e)); bm(new THREE.BoxGeometry(0.1, 0.085, 0.22), -0.42, 0.04, -0.62, -0.3, -0.4, 1.4, lam(0x3e2c1e));   // her boots
  bm(new THREE.TorusGeometry(0.17, 0.016, 6, 36), 0, 0.03, 0.0, Math.PI / 2 + 0.3, 0, 0, lam(0x3a281a)); bm(new THREE.BoxGeometry(0.038, 0.03, 0.012), 0.0, 0.08, 0.12, 0.3, 0, 0, lam(0xa89660));   // belt, buckle
  bm(new THREE.TorusGeometry(0.084, 0.011, 6, 24), 0.14, 0.03, -0.3, Math.PI / 2 + 0.2, 0.3, 0, lam(0x3a281a));                 // thigh strap
  bm(new THREE.TorusGeometry(0.03, 0.01, 6, 16), -0.2, 0.025, 0.75, Math.PI / 2, 0, 0, lam(0x8f2e26));                           // the hair tie
}
// two sphincters: the throat under the funnel and the second mouth at the top of the stomach. Rings of gum that part.
function sphincter(center, n, bulb) { const g = joint(scene, center.x, center.y, center.z); g.userData.r0 = 0; const lipM = pitGroup.userData.lip.material;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const m = new THREE.Mesh(SPH, lipM); m.scale.set(bulb, bulb * 0.6, bulb * 1.25); m.rotation.y = -a; m.userData.a = a; m.castShadow = true; g.add(m); } return g; }
const throatRing = sphincter(PIT.clone().setY(-3.5), 10, 0.19), cardiaRing = sphincter(STO_TOP, 11, 0.2);
function setSphincter(g, open, bulb) { g.children.forEach((m) => { const rr = lerp(bulb * 0.75, 0.48, open); m.position.set(Math.cos(m.userData.a) * rr, 0, Math.sin(m.userData.a) * rr); const sq = lerp(1.25, 0.85, open); m.scale.set(bulb * sq, bulb * 0.6, bulb * lerp(1.25, 1.0, open)); }); }
// where her machete ends up and where it goes in
const MACH_REST = STO.clone().addScaledVector(away, -0.42).addScaledVector(side, 0.42).setY(POOL_Y0 + 0.02);
const STAB_PT = STO.clone().addScaledVector(away, -1.02).addScaledVector(side, -0.12).setY(POOL_Y0 + 0.82);
const gutLight = new THREE.PointLight(0xff7a58, 0, 8, 1.25); scene.add(gutLight);
const gutLight2 = new THREE.PointLight(0xff9a70, 0, 4, 1.4); scene.add(gutLight2);
gullet.visible = stomach.visible = gutStuff.visible = throatRing.visible = cardiaRing.visible = false;
const inGut = (t) => escapeAt === null && t > T_SNAP + 0.05 && t < T_AFTER;

