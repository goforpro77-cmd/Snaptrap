/* ---------- environment ---------- */
const groundShape = new THREE.Shape(); groundShape.absarc(0, 0, 40, 0, Math.PI * 2, false);
const holePath = new THREE.Path(); holePath.absarc(PIT.x, -PIT.z, RIM, 0, Math.PI * 2, true); groundShape.holes.push(holePath);
groundTex.repeat.set(0.18, 0.18);
const ground = new THREE.Mesh(new THREE.ShapeGeometry(groundShape, 72), M.ground);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// the earth around the maw heaves: a ring with real radial segments that pitAnim displaces
const heaveRing = new THREE.Mesh(new THREE.RingGeometry(RIM + 0.02, RIM + 2.2, 56, 9), M.ground);
heaveRing.rotation.x = -Math.PI / 2; heaveRing.position.set(PIT.x, 0.006, PIT.z); heaveRing.receiveShadow = true; scene.add(heaveRing);
{ const uv = heaveRing.geometry.attributes.uv, p = heaveRing.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + PIT.x) * 0.18 * 0.5 + 0.5, (p.getY(i) - PIT.z) * 0.18 * 0.5 + 0.5); heaveRing.userData.base = Float32Array.from(p.array); }
const fernGroups = [];
{
  const r = rnd(21);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.25, rad = 9 + r() * 5;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1;
    const h = 8 + r() * 4;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 + r() * 0.2, 0.55 + r() * 0.25, h, 8), M.bark);
    trunk.position.set(x, h / 2, z); trunk.castShadow = true; trunk.receiveShadow = true; scene.add(trunk);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + r() * 1.5, 1), M.canopy);
      c.position.set(x + (r() - 0.5) * 3, h - 0.5 + r() * 1.5, z + (r() - 0.5) * 3); c.castShadow = true; scene.add(c);
    }
  }
  const nearPath = (x, z) => {
    const p = new V(x, 0, z);
    if (p.distanceTo(PIT) < 3.6) return true;
    for (let s = 0; s <= 1; s += 0.1) if (p.distanceTo(W0.clone().lerp(W1, s)) < 1.1) return true;
    for (let s = 0; s <= 1; s += 0.1) if (p.distanceTo(K.clone().lerp(F, s)) < 0.9) return true;
    return p.distanceTo(F) < 1.4 || p.distanceTo(GEAR) < 1.0;
  };
  const fernAt = (x, z, s, onPath) => {
    const f = new THREE.Group(); f.position.set(x, 0, z); f.scale.setScalar(s); f.rotation.y = r() * 6; f.userData = { ph: r() * 6, onPath };
    for (let k = 0; k < 7; k++) {
      const leaf = joint(f); leaf.rotation.set(0, (k / 7) * Math.PI * 2, 0);
      const tilt = joint(leaf); tilt.rotation.x = -0.9;
      ell(tilt, M.fern, 0.13, 0.02, 0.6, 0, 0, 0.55);
    }
    scene.add(f); fernGroups.push(f); return f;
  };
  for (let i = 0; i < 44; i++) {
    const a = r() * Math.PI * 2, rad = 3.6 + r() * 6;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1;
    if (nearPath(x, z)) continue;
    fernAt(x, z, 0.7 + r() * 0.8, false);
  }
  // ferns she hacks through on the way in (they shake when the machete hits them)
  for (const [u, sd] of [[0.25, 0.95], [0.25, -0.9], [0.52, 1.0], [0.52, -0.95]]) { const p = W0.clone().lerp(W1, u).addScaledVector(side, sd); fernAt(p.x, p.z, 0.95, u < 0.4 ? 1 : 2); }
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, rad = 3.8 + r() * 6;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1;
    if (nearPath(x, z)) continue;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + r() * 0.45, 0), M.rock);
    rock.position.set(x, 0.05, z); rock.rotation.set(r() * 3, r() * 3, 0);
    rock.castShadow = rock.receiveShadow = true; scene.add(rock);
  }
}
// a fallen log across her escape line: she has to vault it
const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 2.6, 10), M.bark);
logMesh.position.copy(LOG).setY(0.2); logMesh.rotation.set(0, awayYaw, Math.PI / 2); logMesh.castShadow = logMesh.receiveShadow = true; scene.add(logMesh);
{ const r = rnd(8); for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.3 + r() * 0.3, 5), M.bark); st.position.copy(LOG).addScaledVector(side, -1.0 + r() * 2).setY(0.3); st.rotation.set(r() * 1.2 - 0.6, 0, r() * 1.2 - 0.6); st.castShadow = true; scene.add(st); } }
// hanging roots from the canopy
{ const r = rnd(91);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, rad = 2.4 + r() * 5.5, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1;
    const top = 7 + r() * 2, len = 2.4 + r() * 3.4, pts = [];
    for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push(new V(x + 0.35 * Math.sin(u * 5 + i), top - len * u, z + 0.35 * Math.cos(u * 4 + i))); }
    const root = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.022 + r() * 0.035, 5, false), M.bark); root.castShadow = true; scene.add(root);
  }
}
// ground tendrils: the clearing itself is part of the organism. They rise at the roar and grope toward her.
const tendrils = [];
{ const r = rnd(301);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + r() * 0.4, rad = 2.3 + r() * 1.3;
    const base = PIT.clone().add(new V(Math.cos(a) * rad, 0, Math.sin(a) * rad));
    const m = new THREE.Mesh(new THREE.BufferGeometry(), M.vineDark); m.castShadow = true; m.frustumCulled = false; scene.add(m);
    tendrils.push({ base, mesh: m, len: 0.8 + r() * 0.9, ph: r() * 6.3, delay: r() * 0.35, i });
  }
}
// things the outline pass must not see: mist, fireflies, sap drips, spores-in-fog
const noOutline = new THREE.Group(); scene.add(noOutline);
const mistTex = canvasTex(256, 256, (g, w, h) => { const grd = g.createRadialGradient(128, 128, 8, 128, 128, 128); grd.addColorStop(0, "rgba(255,255,255,0.6)"); grd.addColorStop(0.55, "rgba(255,255,255,0.2)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
const mistMat = new THREE.MeshLambertMaterial({ map: mistTex, transparent: true, opacity: 0.55, depthWrite: false, color: 0x9aa6b8 });
const mists = [];
{ const r = rnd(123);
  for (let i = 0; i < 11; i++) {
    const a = r() * Math.PI * 2, rad = 2.6 + r() * 4.5, sz = 3.5 + r() * 3.5;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), mistMat);
    m.rotation.set(-Math.PI / 2, 0, r() * 6.3); m.position.set(PIT.x + Math.cos(a) * rad, 0.18 + r() * 0.35, PIT.z + Math.sin(a) * rad);
    m.userData = { x: m.position.x, z: m.position.z, ph: r() * 6.3, sp: 0.1 + r() * 0.12 };
    noOutline.add(m); mists.push(m);
  }
}
const FF_N = 34, ffPos = new Float32Array(FF_N * 3), ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xd8ffa0, size: 3, sizeAttenuation: false, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
fireflies.frustumCulled = false; noOutline.add(fireflies);
const STAR_N = 160, starPos = new Float32Array(STAR_N * 3);
for (let i = 0; i < STAR_N; i++) { const a = hash(i, 50) * Math.PI * 2, el = 0.15 + hash(i, 51) * 1.35, r = 70; starPos[i * 3] = Math.cos(a) * Math.cos(el) * r; starPos[i * 3 + 1] = Math.sin(el) * r; starPos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r - 2; }
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })); stars.frustumCulled = false; noOutline.add(stars);
const DRIP_N = 70, dripPos = new Float32Array(DRIP_N * 3), dripGeo = new THREE.BufferGeometry(); dripGeo.setAttribute("position", new THREE.BufferAttribute(dripPos, 3));
const drips = new THREE.Points(dripGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false }));
drips.frustumCulled = false; noOutline.add(drips);
function updateAmbient(t, real) {
  mists.forEach((m) => { m.position.x = m.userData.x + 0.45 * Math.sin(real * m.userData.sp + m.userData.ph); m.position.z = m.userData.z + 0.35 * Math.cos(real * m.userData.sp * 0.8 + m.userData.ph); m.rotation.z += 0.0004; });
  // fireflies: gone during the hunt, drift back for the aftermath
  const ffOn = t < T_BURST ? 1 : escapeAt !== null ? sm(escapeAt + 3, escapeAt + 6, t) : sm(T_AFTER + 0.8, T_AFTER + 3, t);
  for (let i = 0; i < FF_N; i++) {
    const a = hash(i, 60) * Math.PI * 2 + real * (0.08 + 0.1 * hash(i, 61)), rad = 2.8 + hash(i, 62) * 5;
    const blink = Math.sin(real * (1.5 + hash(i, 63) * 2) + i) > 0.3 && hash(i, 65) < ffOn ? 1 : 0;
    ffPos[i * 3] = PIT.x + Math.cos(a) * rad; ffPos[i * 3 + 1] = blink ? 0.5 + hash(i, 64) * 1.6 + 0.2 * Math.sin(real * 0.9 + i) : -50; ffPos[i * 3 + 2] = PIT.z + Math.sin(a) * rad;
  }
  ffGeo.attributes.position.needsUpdate = true;
  const open = t > T_TWITCH && t < snapT();
  for (let i = 0; i < DRIP_N; i++) {
    if (!open) { dripPos[i * 3 + 1] = -50; continue; }
    const period = 1.3 + hash(i, 70) * 1.8, ph = (real / period + hash(i, 71)) % 1, a = hash(i, 72) * Math.PI * 2;
    const rr = RIM - 0.12 - ph * 0.35;
    dripPos[i * 3] = PIT.x + Math.cos(a) * rr; dripPos[i * 3 + 1] = 0.02 - ph * ph * 3.0; dripPos[i * 3 + 2] = PIT.z + Math.sin(a) * rr;
  }
  dripGeo.attributes.position.needsUpdate = true;
  // ferns: wind, plus the two she hacks at
  fernGroups.forEach((f) => { const k = f.userData.onPath, hit = k === 1 ? pulse(T_SWIPE1, 0.5, t) : k === 2 ? pulse(T_SWIPE2, 0.5, t) : 0; const roar = pulse(T_BURST, 0.9, t); f.rotation.z = 0.04 * Math.sin(real * 1.3 + f.userData.ph) + 0.4 * hit * Math.sin(t * 40) + 0.12 * roar * Math.sin(t * 30 + f.userData.ph); });
}
// what is left of the last one who came this way: a half-buried pack, a skull, a boot, a lantern pole, a journal
{ const boneM = lam(0xd8d0b8);
  const g = joint(scene, GEAR.x, 0, GEAR.z); g.rotation.y = -herAz + 0.9;
  const mk = (geo, color, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, lam(color)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  mk(new THREE.BoxGeometry(0.42, 0.3, 0.22), 0x5a5238, 0, 0.12, 0, 0.2, 0, 0.35);
  mk(new THREE.CylinderGeometry(0.07, 0.07, 0.46, 10), 0x7a6a4a, 0.02, 0.3, 0.02, 0, 0, Math.PI / 2 + 0.35);
  mk(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 14), 0x8a7c5c, 0.55, 0.05, 0.35, 0.3, 0, 0.2);
  mk(new THREE.CylinderGeometry(0.21, 0.21, 0.012, 18), 0x8a7c5c, 0.55, 0.012, 0.35, 0.3, 0, 0.2);
  mk(new THREE.TorusGeometry(0.16, 0.025, 6, 20), 0x9a8a6a, -0.45, 0.025, 0.3, Math.PI / 2, 0, 0);
  mk(new THREE.BoxGeometry(0.12, 0.18, 0.12), 0x2a2a2a, -0.2, 0.07, -0.35, 0.2, 0.4, 1.3);
  mk(new THREE.BoxGeometry(0.16, 0.025, 0.22), 0x6a5a40, 0.3, 0.015, -0.3, 0, 0.7, 0);          // journal
  mk(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 6), 0x3a3a3a, -0.7, 0.4, 0.1, 0, 0, 0.5);      // lantern pole, fallen
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), boneM); sk.scale.set(1, 0.86, 1.15); sk.position.set(0.95, 0.06, -0.15); sk.rotation.set(0.35, -0.4, 0.55); sk.castShadow = sk.receiveShadow = true; g.add(sk);
  for (const sx of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), lam(0x0a0806)); e.position.set(sx, 0.015, 0.108); sk.add(e); }
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.08), boneM); jaw.position.set(0, -0.085, 0.05); sk.add(jaw);
  for (let k = 0; k < 5; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.13 - k * 0.012, 0.011, 5, 12, Math.PI), boneM); rib.position.set(1.2 + k * 0.1, -0.03, 0.1); rib.rotation.set(0, Math.PI / 2, 0.25); rib.castShadow = true; g.add(rib); }
  // bones scattered along the drag line to the pit: this has happened before
  const r = rnd(17);
  for (let i = 0; i < 7; i++) { const p = PIT.clone().addScaledVector(away, 3.4 + r() * 1.3).addScaledVector(side, (r() - 0.5) * 2.4); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014 + r() * 0.012, 0.016, 0.12 + r() * 0.2, 6), boneM); b.position.set(p.x, 0.02, p.z); b.rotation.set(0, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.3); b.castShadow = true; scene.add(b); }
}
const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
moonDisc.position.set(-22, 20, -30); scene.add(moonDisc);

