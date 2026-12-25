// a lid under the shut petals, so that from inside the maw the sky is gone
const mawLid = new THREE.Mesh(new THREE.CircleGeometry(RIM + 0.12, 40), new THREE.MeshLambertMaterial({ color: 0x5a3030, side: THREE.FrontSide })); mawLid.rotation.x = Math.PI / 2;   // one-sided, facing down: from above it never hides the maw mawLid.position.y = 0.04; mawLid.visible = false; pitGroup.add(mawLid);

/* ---------- under the maw: the throat, the gullet, the stomach. Always there (at rest whenever she is not in it: 12a GUT_REST). ---------- */
const STO = PIT.clone().addScaledVector(away, -3.2).setY(STO_BIG ? -7.8 : -7.3);   // (big: 0.5 m lower, so STO_TOP, below, stays put: 01 STO_BIG)
const STO_R = STO_BIG ? new V(2.1, 1.55, 1.75) : new V(1.55, 1.05, 1.3);
/* the clench: the half-axes close by (1 - STO_CX c, 1 - STO_CY c, 1 - STO_CX c), c = stoClenchAt (07b); STO_KH: the chamber's width over
   the classic's (what lengths across it scale by: 12a3's ring waves, 12c's tentacles); STO_WX: how much further the wall is, at her, along
   -away (relaxed), than in the classic chamber (the wall she crawls to and pounds, the machete in it: 10, 07a STAB_PT) */
const STO_CX = STO_BIG ? 0.38 : 0.2, STO_CY = STO_BIG ? 0.3 : 0.12, STO_KH = STO_R.x / 1.55;
const STO_WX = !STO_BIG ? 0 : (() => { const e = (r) => 1 / Math.hypot(away.x / r.x, away.z / r.z); return e(STO_R) - e(new V(1.55, 1.05, 1.3)); })();
const STO_TOP = STO.clone().add(new V(0, STO_R.y - 0.08, 0));
const POOL_Y0 = STO.y - 0.58;
const poolYAt = (t) => t >= T_EPI ? POOL_Y0 + 0.2 : POOL_Y0 + 0.05 * sm(T_CLENCH, T_RISE, t) + 1.05 * sm(T_RISE, tsto(T_STILL, 0.2), t) + 0.24 * evbTurn(t);   // (low through the clench: it rises after, T_RISE)
/* the gullet: down from the throat as before, then the labyrinth: one full turn of a descending coil (a ridged duct that winds round under
   the clearing, past side chambers and folds), then on over the stomach's dome to the second mouth. Its points are in the pit's frame
   (toward her camp, across, height); the coil passes ~1.1 m over its own lower run. Everything along it is measured in metres
   (GUL_LEN; GUL_L0 is the length of the old, short gullet that the sculpting was tuned on). */
const gulPt = (a, s, y) => PIT.clone().addScaledVector(away, a).addScaledVector(side, s).setY(y);
const GUL_COIL = { a0: -0.9, R: 1.05, y0: -4.9, y1: -6.12, n: 12 };
/* round 8 (the hood): the tube used to arrive nearly level (-7 to -11 deg) and she drops straight down from the cardia ring's centre, so she
   went out through its FLOOR: her clamp dragged the last rows 0.7 m down into the chamber round her, a hanging sock. With GUL_DIVE its last
   ~0.5 m rises a little and then dives into the dome, so the cardia ring (set from the curve below) and its mouth face down into the
   stomach and she leaves through the mouth */
const GUL_DIVE = false;   // (tried: a 28 deg dive left the drop at 0.5-0.7 m: her legs hang straight down past the ring and cross the last rows anyway; off)
const gulletCurve = new THREE.CatmullRomCurve3((() => { const C = GUL_COIL, P = [gulPt(0, 0, -3.55), gulPt(-0.22, 0, -4.3), gulPt(C.a0, 0, C.y0)];
  for (let k = 1; k <= C.n; k++) { const f = k / C.n, th = Math.PI / 2 + 2 * Math.PI * f; P.push(gulPt(C.a0 + C.R * Math.cos(th), -C.R + C.R * Math.sin(th), lerp(C.y0, C.y1, f))); }
  if (GUL_DIVE) P.push(gulPt(-2.3, 0, -5.92), gulPt(-2.68, 0, -5.88), STO_TOP.clone().add(new V(0, 0.2, 0)));   // (round 8: the last ~0.5 m dives into the dome, see GUL_DIVE)
  else P.push(gulPt(-2.3, 0, -5.92), STO_TOP.clone().add(new V(0, 0.3, 0))); return P; })(), false, "catmullrom", 0.5);
const GUL_LEN = gulletCurve.getLength(), GUL_L0 = 4.26, GUL_XL = GUL_LEN / GUL_L0;
/* landmarks along it (metres from the throat): the valve (a thick collar of muscle she is forced through), the side chambers (dead-end pockets
   bulging out of the wall: [metres, bearing round the tube (rad, in the tube's own frame), half-width (rad), half-length (m), depth (x radius)]),
   the folds (flaps of lining that hang across the duct), the choke (a stretch that shuts on her completely) */
/* a point in side chamber i's mouth (f 0) or deep in its sac (f 1), at rest */
const gulPocketPt = (i, f) => { const [pm, pa] = GUL_POCKETS[i], u = clamp(pm / GUL_LEN, 0, 1), tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize();
  return gulletCurve.getPointAt(u).addScaledVector(gu, Math.cos(pa) * GUL_R * (1 + f)).addScaledVector(bn, Math.sin(pa) * GUL_R * (1 + f)); };
const VALVE_M = 3.95, VALVE_W = 0.32, FOLDS_M = [7.7, 8.25], CHOKE_M = 8.75;
const GUL_POCKETS = [[5.3, 2.2, 0.55, 0.32, 0.9], [6.75, 4.4, 0.62, 0.38, 1.25], [7.35, 1.0, 0.5, 0.28, 0.8], [8.05, 3.5, 0.5, 0.3, 0.85], [9.4, 1.7, 0.45, 0.26, 0.6], [4.7, 5.6, 0.4, 0.22, 0.6]];
/* (round 20, clamp18 batch 8: localStorage snaptrap-gul-glint "soft" (default) | "sharp" (v40.97)) under the 80s look (16b vhs80Style) the
   lining's scales took specular 0x6a4652: near her wrist lamp every scale's facet flared into a white shard, a wall of spikes (45.7, "It lets
   up"). Soft: the lining's own specular (0x1a1010, as without the 80s look), the same tightness (broader highlights blinked more, r12);
   half of it (0x35232a) still read as shards under the film's bloom. The scales still read as wet ridges */
const GUL_GLINT_SOFT = (() => { try { return localStorage.getItem("snaptrap-gul-glint") !== "sharp"; } catch (e) { return true; } })();
const gutMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x8a7070, map: gulletTex, bumpMap: gulletBump, bumpScale: 0.016, vertexColors: true, side: THREE.DoubleSide, specular: 0x1a1010, shininess: 120 }),
  { breathe: true, vein: gutVeinMask, rep: [1 / 3, 2 / GUL_TILE_V], veinCol: 0xb02838, veinBase: 0.03, wave: -6, waveK: 6, rimCol: 0x701628, rim: 0.3 });
// shown resolution (GUL_SEG x GUL_RAD, STO_W x STO_H) and the fine grid the physics and her collision run on (x GUT_SUB); see 07_maw.js
// round 8: 48 spokes detailed / 32 low-poly (were 24 / 20: a lobe was 4 spokes, a polygon, and the slam's wall could not follow her
// outline); GUL_SPF is the ratio to the old count, which per-spoke constants (12a) scale by. The rows are as before.
// the gullet shows its whole fine grid on both sets (GUL_SUB 1): the low-poly one used to show every 2nd vertex, and where the wall wrapped
// her its big facets and creases read as hard shards; the physics grid is unchanged (180 x 20 low-poly, 240 x 24 detailed)
const STO_LO = LOOK.ps1;   // (mob20: the stomach keeps its own grid under phone mode's lighter gut: its low-poly grid is nearly as large (56 x 36 fine for 64 x 42) and, round the detailed her, let her feet and shoulder through, clip_check 60.5 / 104.7 s)
const GUT_SUB = STO_LO ? 2 : 1, GUL_SUB = 1, GUL_LOD = PHONE.lite && LOOK.ps1 && (() => { try { return localStorage.getItem("snaptrap-phone-lod") !== "off"; } catch (e) { return true; } })(), GUL_SEG = Math.round(GUL_XL * (GUL_LOD ? 48 : PHONE.lite ? (MAW_LO ? 56 : 64) : MAW_LO ? 72 : 96) / 2) * 2, GUL_RAD = GUL_LOD ? 24 : PHONE.lite ? 32 : MAW_LO ? 32 : 48,   /* (mob20 batch 15, "snaptrap-phone-lod": the gullet wall 48 x 24 in phone mode's lighter gut; the fine pass, her clamp and the despike all run on it, same frame) */   /* (mob20, phone mode: a coarser gullet wall: detailed 64 x 32 for 96 x 48, low-poly 56 x 32 for 72 x 32 (48 rings or 24 spokes let her feet through at 51.7-51.9 s, clip_check): its CPU passes cost by the vertex) */ GUL_SPF = GUL_RAD / (MAW_LO ? 20 : 24), GUL_R = 0.4, GUL_SEGF = GUL_SEG * GUL_SUB, GUL_RADF = GUL_RAD * GUL_SUB;
const gulletFine = new THREE.TubeGeometry(gulletCurve, GUL_SEGF, GUL_R, GUL_RADF, false);
const gullet = new THREE.Mesh(sbDecimate(gulletFine, GUL_SEGF + 1, GUL_RADF + 1, GUL_RADF + 1, 1, GUL_SUB), gutMat);
gullet.geometry.setAttribute("aTh", new THREE.BufferAttribute(new Float32Array(gullet.geometry.attributes.position.count).fill(1), 1));   // (r18 clamp, peri batch 2: the section cap's thickness per vertex, 15b xrCapMatW; 1 but under peri + the clamp, 12a)
gullet.receiveShadow = true; scene.add(gullet);   // frustum-culled on a sphere round its rest shape grown by what the walls can bulge (set below)
{ const uv = gullet.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * GUL_XL); }   // the lining's paint keeps its scale down the longer tube
gullet.userData.base = Float32Array.from(gulletFine.attributes.position.array);                     // the fine grid, at rest
{ const bs = new THREE.Sphere().setFromPoints(Array.from({ length: gullet.userData.base.length / 3 }, (_, i) => new V().fromArray(gullet.userData.base, i * 3))); bs.radius += 0.6; gullet.geometry.boundingSphere = bs; }
gullet.userData.nsign = sbNormalSign(gulletFine, GUL_SEGF + 1, GUL_RADF + 1, GUL_RADF + 1, 1);
gullet.userData.centers = []; for (let i = 0; i <= GUL_SEG; i++) gullet.userData.centers.push(gulletCurve.getPointAt(i / GUL_SEG));   // per shown ring
gullet.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(gullet.geometry.attributes.position.count * 3).fill(1), 3));
// vertex colours carry the folds' shading (deep in the creases, bright on the crests), updated as the walls move, so the
// rugae read even under the light from the middle of the chamber that hits every wall head-on
const stomachMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x987472, map: stomachTex2, bumpMap: stomachBump, bumpScale: 0.026, vertexColors: true, side: THREE.DoubleSide, specular: 0x160c0c, shininess: 140 }),
  { breathe: true, vein: stomachVein, veinCol: 0x7a1c26, veinBase: 0.03, wave: 3, waveK: 10, rimCol: 0x5a1220, rim: 0.3 });
const STO_W = STO_LO ? 28 : 64, STO_H = STO_LO ? 18 : 42, STO_WF = STO_W * GUT_SUB, STO_HF = STO_H * GUT_SUB;
const stomachFine = new THREE.SphereGeometry(1, STO_WF, STO_HF);
const stomach = new THREE.Mesh(sbDecimate(stomachFine, STO_HF + 1, STO_WF + 1, STO_WF + 1, 1, GUT_SUB), stomachMat);
// the top pole row is the neck's first row, spread out onto the gullet's end ring (12a stoNeckCurve), but three's sphere builds that band as a
// fan: one triangle per quad (the pole was one point). Spread onto the ring, every other triangle of it was a hole: a crown of alternating
// flesh teeth and gaps round the second mouth. The band gets its missing triangles (the low-poly set's sbDecimate grid has them already).
if (stomach.geometry === stomachFine) { const I = Array.from(stomachFine.index.array), c = STO_WF + 1; for (let x = 0; x < STO_WF; x++) I.push(x + 1, x, c + x + 1); stomachFine.setIndex(I); }
stomach.position.copy(STO); stomach.scale.copy(STO_R); stomach.receiveShadow = true; scene.add(stomach); stomach.geometry.boundingSphere = new THREE.Sphere(new V(0, 0.1, 0), 1.65);   // its unit space: the walls reach 1.4, the neck up to the gullet
stomach.userData.base = Float32Array.from(stomachFine.attributes.position.array);                   // the fine grid (unit sphere), at rest
stomach.userData.uv = Float32Array.from(stomachFine.attributes.uv.array); stomach.userData.nsign = sbNormalSign(stomachFine, STO_HF + 1, STO_WF + 1, STO_WF + 1, 1);
stomach.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(stomach.geometry.attributes.position.count * 3).fill(1), 3));
const gutStuff = joint(scene, STO.x, 0, STO.z);                               // everything that sits in the stomach, in stomach-relative coordinates (y absolute)
// the pool: a polar grid fine enough to carry ripples, acid-yellow with scum
const POOL_RINGS = MAW_LO ? 6 : 22, POOL_SEGS = MAW_LO ? 16 : 64;
const pool = (() => {
  const P = [0, 0, 0], UV = [0.5, 0.5], I = [];
  for (let i = 1; i <= POOL_RINGS; i++) for (let j = 0; j < POOL_SEGS; j++) { const r = Math.pow(i / POOL_RINGS, 0.85), a = (j / POOL_SEGS) * Math.PI * 2; P.push(Math.cos(a) * r, Math.sin(a) * r, 0); UV.push(0.5 + 0.5 * Math.cos(a) * r, 0.5 + 0.5 * Math.sin(a) * r); }
  const at = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * POOL_SEGS + (j % POOL_SEGS));
  for (let j = 0; j < POOL_SEGS; j++) I.push(0, at(1, j), at(1, j + 1));
  for (let i = 1; i < POOL_RINGS; i++) for (let j = 0; j < POOL_SEGS; j++) I.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x5a6020, map: poolTex, emissive: 0x141c04, specular: 0xffffe0, shininess: 120, side: THREE.DoubleSide, transparent: true, opacity: 0.84, depthWrite: false }));
})();
pool.renderOrder = 2;
pool.rotation.x = -Math.PI / 2; pool.position.y = POOL_Y0; gutStuff.add(pool); pool.geometry.boundingSphere = new THREE.Sphere(new V(), 1.7 * STO_KH);   // (its rim is laid along the stomach wall every frame: 12a)
pool.userData.base = Float32Array.from(pool.geometry.attributes.position.array);
{ // what it has kept: a skull, ribs, a boot, a canteen, a hat brim, a coil of rope; the last camper is down here
  const boneM = lam(0xd8d0b8), r = rnd(404);
  const mk = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; gutStuff.add(m); return m; };
  const sk = mk(new THREE.SphereGeometry(0.13, 18, 14), boneM, 0.55, POOL_Y0 + 0.04, 0.45, 0.6, 1.2, 0.3); sk.scale.set(1, 0.86, 1.15);
  for (const sx of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lam(0x0a0806)); e.position.set(sx, 0.015, 0.108); sk.add(e); }
  for (let k = 0; k < 5; k++) mk(new THREE.TorusGeometry(0.13 - k * 0.012, 0.011, 5, 12, Math.PI), boneM, -0.45 + k * 0.09, POOL_Y0 + 0.02, 0.6, 0.3, Math.PI / 2, 0.2);
  mk(new THREE.BoxGeometry(0.12, 0.18, 0.12), lam(0x2a2a2a), 0.2, POOL_Y0 + 0.05, -0.75, 1.2, 0.5, 0.3);                          // a boot
  mk(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 14), lam(0x8a7c5c), -0.7, POOL_Y0 + 0.03, -0.3, 1.3, 0, 0.4);                       // a canteen
  { const hb = mk(new THREE.TorusGeometry(0.2, 0.025, 6, 20), lam(0x5a5238), 0.85, POOL_Y0 + 0.01, -0.35, Math.PI / 2 + 0.2, 0, 0);   // a hat brim
    if (FIX18) { const cr = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 5, 0, 2 * Math.PI, 0, Math.PI / 2), (() => { const m = hb.material.clone(); if (m.color) m.color.multiplyScalar(0.72); return m; })()); cr.scale.set(1.05, 0.32, 0.9); cr.rotation.set(-Math.PI / 2 + 0.2, 0.15, 0); cr.position.set(0.02, -0.01, 0.006); cr.castShadow = cr.receiveShadow = true; hb.add(cr); } }
    // (fix18: the brim alone, lying on the bile by her left hand, read as a stray ring floating there (57.21): it has its crown, a sodden hat: a low soft dome slumped to one side and sagging into the bile, not a drum)
  for (let i = 0; i < 9; i++) mk(new THREE.CylinderGeometry(0.012 + r() * 0.012, 0.015, 0.1 + r() * 0.22, 6), boneM, (r() - 0.5) * 1.6, POOL_Y0 + 0.015, (r() - 0.5) * 1.3, 0, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.4);
}
// fizz on the surface (points) and the bubbles that dome up and burst (instanced, they ring the surface when they go)
const BUB_N = 90, bubPos = new Float32Array(BUB_N * 3), bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute("position", new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xfff8d0, size: 2.5, sizeAttenuation: false })); bubbles.frustumCulled = false; bubbles.visible = false; noOutline.add(bubbles);
const DOME_N = 34;
const domes = new THREE.InstancedMesh(MAW_LO ? new THREE.SphereGeometry(1, 5, 2, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xc8c070, emissive: 0x202808, specular: 0xffffff, shininess: 200, transparent: true, opacity: 0.7, depthWrite: false }), DOME_N);
domes.frustumCulled = false; domes.visible = false; domes.renderOrder = 3; noOutline.add(domes);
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
// two sphincters: the throat under the funnel and the second mouth at the top of the stomach. Rings of puckered gum lobes that part.
// the lobes are soft swollen pads (a ripple across each read as crystal shards round the throat)
const lobeGeo = (() => { const g = MAW_LO ? new THREE.SphereGeometry(1, 8, 6) : new THREE.SphereGeometry(1, 20, 14); g.rotateZ(Math.PI / 2);   // poles out along the ring's spoke, not up the throat (a pole read as a star of pinched paint from above)
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.06 * Math.cos(z * 3.1) * (1 - y * y) - 0.1 * Math.max(0, -x) * Math.max(0, -x); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })();
function sphincter(center, n, bulb) { const g = joint(scene, center.x, center.y, center.z); g.userData.r0 = 0; const lipM = gumMat;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const m = new THREE.Mesh(lobeGeo, lipM); m.scale.set(bulb, bulb * 0.6, bulb * 1.25); m.rotation.y = -a; m.userData.a = a; m.castShadow = true; g.add(m); } return g; }
const throatRing = sphincter(PIT.clone().setY(-3.5), 12, 0.19), cardiaRing = sphincter(STO_TOP, 13, 0.2);
/* the second mouth sits in the gullet's mouth, square across the tube CAR_M short of its end (its local +y up the tube, as the throat's is up
   the funnel): the gullet arrives nearly level, so a level ring on the dome cut through the tube's end and stood off the neck round it */
const CAR_M = 0.16;
{ const u = 1 - CAR_M / GUL_LEN; cardiaRing.position.copy(gulletCurve.getPointAt(u)); cardiaRing.quaternion.setFromUnitVectors(new V(0, 1, 0), gulletCurve.getTangentAt(u).negate()); }
/* each lobe's outer edge sits on the wall round the ring (its radius this frame, sphLobeWall: 07d): shut, the lobes reach in to meet in the
   middle; open, each is thinned back into the wall (it used to slide out through it). The lobes are not drawn: the collar (07d) is */
function setSphincter(g, open, bulb) { const W = sphLobeWall(g);
  g.children.forEach((m, i) => { const rW = W[i], sx = lerp((rW - 0.008) / 2.02, 0.03, open), rr = rW - 1.06 * sx;
    m.position.set(Math.cos(m.userData.a) * rr, 0, Math.sin(m.userData.a) * rr); m.scale.set(sx, bulb * 0.6 * lerp(1, 0.8, open), bulb * lerp(1.25, 0.85, open)); }); }
// where her machete ends up and where it goes in
const MACH_REST = STO.clone().addScaledVector(away, -0.42).addScaledVector(side, 0.42).setY(POOL_Y0 + 0.02);
const STAB_PT = STO.clone().addScaledVector(away, -1.02 - STO_WX).addScaledVector(side, -0.12).setY(POOL_Y0 + 0.82);
const gutLight = new THREE.PointLight(0xff7a58, 0, 8, 1.25); scene.add(gutLight);
const gutLight2 = new THREE.PointLight(0xd0b860, 0, 3.2, 1.5); scene.add(gutLight2);
gullet.visible = stomach.visible = gutStuff.visible = cardiaRing.visible = false;   // until gutAnim decides (gutInView)
const inGut = (t) => escapeAt === null && t > T_SNAP + 0.05 && t < T_AFTER;
