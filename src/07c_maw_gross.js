/* ---------- the maw's growths and what it has kept (both model sets; the PS1 one low-poly):
     cysts      glossy pustules (sickly yellow, raw pink, bruise-purple), half sunk in the lip (thick on the swollen side) and the gums
     crust      the soil crust's roots, moss and leaf litter on the outer lip and the earth round it: the pit reads as the clearing's
                floor until it moves (the paint's share is lipCrust / petalCrust in 07_maw.js)
     debris     old things half absorbed into the lip: a rusted canteen, a buckle on its strap, a bone, a rib
     feelers    small tentacles rooted low in the throat that flex in its dark while it waits (posed by 12_maw_anim.js `feelerAnim`)
   Lip-borne things are children of the lip mesh (lip-local: x, y = pitGroup x, z; +z is down), placed with ringPoint, so they breathe with it.
   Nothing sits on her side of the ring (herMask), so her grip, the drag line and the clip checks see what they saw. All seeded. ---------- */
const GROSS = {};
const _gxq = new THREE.Quaternion(), _gY = new V(0, 1, 0), _gn = new V(), _gp = new V(), _gm = new THREE.Matrix4();
/* the outward surface normal of the lip / gum ring at (th, ph), lip-local (the lumps not counted) */
const ringNormal = (th, ph, out) => out.set(Math.cos(th) * Math.cos(ph), Math.sin(th) * Math.cos(ph), Math.sin(ph)).normalize();
/* a random azimuth away from her side: around `about` (gaussian, width w) or anywhere, never where herMask < m */
function grossAz(r, about, w, m) { for (let k = 0; k < 40; k++) { const a = about === null ? r() * Math.PI * 2 : about + (r() + r() + r() - 1.5) * w; if (herMask(a) >= m) return a; } return herAz + Math.PI; }
const cystTex = fleshTex(64, 64, (g, w, h) => {
  paintField(g, w, h, (u, v, o) => { const n = fbm(u, v, 4, 4, 2101, 3); o[0] = 200 + 50 * n; o[1] = 170 + 60 * n; o[2] = 150 + 50 * n; });
  const r = rnd(2102), lines = []; for (let i = 0; i < 5; i++) veinWalk(r, r() * w, r() * h, r() * 6.3, 40, 1.4, 2, lines);
  strokeVeins(g, lines, "rgba(120,20,60,.55)", 1, w, h, 2);
});
const cystMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xffffff, map: cystTex, specular: 0x8a7a70, shininess: 120 }),
  { vein: veinMaskTiled, rep: [1, 1], veinCol: 0xc02848, veinBase: 0.04, rimCol: 0xd09060, rim: 0.45 });
const CYST_COL = [0xd8c060, 0xc8b048, 0xe08898, 0xd06a80, 0x9a6aa8, 0x8a5a90, 0xe0d0a0];
function cystField(host, sh, R0, tube, n, seed, phLo, phHi, swellBias, minMask, extra) {
  const r = rnd(seed), im = new THREE.InstancedMesh(MAW_LO ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 8, 6), cystMat, n + extra.length), c = new THREE.Color();
  const put = (i, th, ph, s) => { ringPoint(sh, R0, tube, th, ph, -0.3 * s, _gp); ringNormal(th, ph, _gn); _gxq.setFromUnitVectors(_gY, _gn);
    _gm.compose(_gp, _gxq, new V(s, s * (0.75 + 0.3 * r()), s)); im.setMatrixAt(i, _gm); im.setColorAt(i, c.set(CYST_COL[(r() * CYST_COL.length) | 0])); };
  for (let i = 0; i < n; i++) { const th = r() < swellBias ? grossAz(r, SWELL_AZ, 0.9, minMask) : grossAz(r, null, 0, minMask), ph = lerp(phLo, phHi, r());
    put(i, th, ph, (0.01 + 0.028 * r() * r()) * (1 + 0.7 * swellW(th))); }
  extra.forEach(([th, ph, s], k) => put(n + k, th, ph, s));
  im.castShadow = false; im.receiveShadow = true; host.add(im); return im;
}
/* -- debris: one merged mesh, vertex colours (rust, leather, tarnished brass, old bone) -- */
function vNoiseCol(geo, cols, seed, fx = 9) {        // per-vertex colour: blotches between the given colours
  const p = geo.attributes.position, C = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = fbm(azU(Math.atan2(z, x)), (y + 1) * 0.5, fx, fx, seed, 2), k = clamp(n * cols.length * 1.2 - 0.1 * cols.length, 0, cols.length - 1.001);
    C.push(...mixc([0, 0, 0], cols[k | 0], cols[Math.min(cols.length - 1, (k | 0) + 1)], k % 1)); }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return geo;
}
/* a frame on the lip's surface at (th, ph): x along the ring, y out of the surface, z across; `sink` pushes the item into the flesh */
function lipFrame(th, ph, sink, rx = 0, ry = 0, rz = 0, s = 1) {
  ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, -sink, _gp); const N = ringNormal(th, ph, new V()), T = new V(-Math.sin(th), Math.cos(th), 0), B = new V().crossVectors(T, N);
  const base = new THREE.Matrix4().makeBasis(T, N, B).setPosition(_gp);
  return base.multiply(new THREE.Matrix4().compose(new V(), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(s, s, s)));
}
const debrisMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x2a2018, shininess: 30, side: THREE.DoubleSide });
{
  const lip = pitGroup.userData.lip, L = [], lo = MAW_LO, rust = [[0.26, 0.12, 0.05], [0.44, 0.21, 0.08], [0.33, 0.34, 0.2], [0.52, 0.3, 0.12]];
  const thC = SWELL_AZ + 0.4, thB = SWELL_AZ - 0.55, thF = SAG_AZ - 0.2, thR = SWELL_AZ + 1.05;
  // the canteen: a flat round flask, rusted through, swallowed to the shoulder in the swollen lip
  const can = vNoiseCol(new THREE.CylinderGeometry(0.095, 0.1, 0.07, lo ? 7 : 16, 1), rust, 2201, 6), neck = vNoiseCol(new THREE.CylinderGeometry(0.018, 0.022, 0.05, lo ? 4 : 8), rust, 2203), cap = vNoiseCol(new THREE.CylinderGeometry(0.026, 0.026, 0.022, lo ? 5 : 10), [[0.2, 0.2, 0.16], [0.36, 0.2, 0.1]], 2205);
  const mC = lipFrame(thC, -2.05, 0.05, 1.25, 0.4, 0.15);
  L.push({ geo: can, m: mC.clone() }, { geo: neck, m: mC.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0.1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)) },
    { geo: cap, m: mC.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0.135)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)) });
  // a belt strap over the lip, both ends grown in, the buckle on the top
  { const n = lo ? 6 : 14, P = [], C = [], I = [], w = 0.019, leather = [[0.16, 0.1, 0.06], [0.24, 0.15, 0.08], [0.12, 0.08, 0.05]];
    for (let k = 0; k <= n; k++) { const ph = lerp(-0.2, -2.9, k / n), end = Math.min(k, n - k) < 2 ? 0.012 : -0.004, th = thB + 0.06 * Math.sin(k * 0.9);
      ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, -end, _gp); const T = new V(-Math.sin(th), Math.cos(th), 0).multiplyScalar(w);
      P.push(_gp.x - T.x, _gp.y - T.y, _gp.z - T.z, _gp.x + T.x, _gp.y + T.y, _gp.z + T.z); const c = leather[k % 3]; C.push(...c, ...c);
      if (k) { const a = (k - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); L.push({ geo: g }); }
  const buckle = vNoiseCol(new THREE.TorusGeometry(0.032, 0.006, 4, 4), [[0.42, 0.34, 0.16], [0.3, 0.4, 0.3], [0.5, 0.4, 0.2]], 2207, 14), prong = vNoiseCol(new THREE.BoxGeometry(0.006, 0.006, 0.05), [[0.4, 0.3, 0.14], [0.3, 0.36, 0.28]], 2209);
  const mB = lipFrame(thB, -2.1, -0.006, Math.PI / 2, 0, Math.PI / 4); L.push({ geo: buckle, m: mB }, { geo: prong, m: lipFrame(thB, -2.1, -0.008, 0, 0.3, 0) });
  // a thigh bone across the torn lip, one knuckle sunk; a rib arcing out of the swollen side's inner face
  const bone = [[0.78, 0.72, 0.56], [0.62, 0.54, 0.38], [0.86, 0.82, 0.7], [0.45, 0.36, 0.24]];
  const shaft = vNoiseCol(new THREE.CylinderGeometry(0.016, 0.019, 0.3, lo ? 5 : 9), bone, 2211, 12), knob = vNoiseCol(new THREE.SphereGeometry(0.03, lo ? 5 : 9, lo ? 4 : 7), bone, 2213, 12);
  const mF = lipFrame(thF, -1.95, 0.012, 0.1, 0, Math.PI / 2 + 0.25);
  L.push({ geo: shaft, m: mF }, { geo: knob, m: mF.clone().multiply(new THREE.Matrix4().compose(new V(0, 0.15, 0), new THREE.Quaternion(), new V(1, 0.8, 1.1))) },
    { geo: knob, m: mF.clone().multiply(new THREE.Matrix4().compose(new V(0.01, -0.16, -0.02), new THREE.Quaternion(), new V(1.2, 0.9, 1))) });
  const rib = vNoiseCol(new THREE.TorusGeometry(0.13, 0.009, lo ? 3 : 5, lo ? 5 : 12, 2.1), bone, 2215, 12);
  L.push({ geo: rib, m: lipFrame(thR, -2.55, 0.05, 0.3, 0.2, 1.3) });
  const debris = new THREE.Mesh(mergeGeos(L), debrisMat); debris.castShadow = true; debris.receiveShadow = true; lip.add(debris); GROSS.debris = debris;
  GROSS.debrisAt = [[thC, -2.05], [thB, -0.25], [thB, -2.85], [thF, -1.95], [thR, -2.55]];   // where flesh has grown up round them (cysts, inflamed paint)
}
// cysts on the lip (more on the swollen side, clustered where the debris went in) and on the gums
GROSS.cystsLip = cystField(pitGroup.userData.lip, LIP_SH.lip, LIP_R0, LIP_T, MAW_LO ? 16 : 56, 2301, -2.9, -0.5, 0.55, 0.7,
  GROSS.debrisAt.flatMap(([th, ph], k) => [0, 1, 2].map((j) => [th + (hash(k, j) - 0.5) * 0.12, ph + (hash(k, j + 9) - 0.5) * 0.5, 0.012 + 0.014 * hash(k, j + 5)])).slice(0, MAW_LO ? 5 : 15));
GROSS.cystsGum = cystField(pitGroup.userData.gum, LIP_SH.gum, GUM_R0, GUM_T, MAW_LO ? 8 : 30, 2303, -3.0, -1.6, 0.5, 0.75, []);
/* -- the crust: roots over the outer lip into the earth, moss on its top, leaf litter on the lip and round it -- */
{
  const lip = pitGroup.userData.lip, r = rnd(2401), lo = MAW_LO;
  const roots = [];
  for (let i = 0; i < (lo ? 6 : 13); i++) {
    const th = grossAz(r, null, 0, 0.8), dth = (r() - 0.5) * 0.25, pts = [], n = 6;
    for (let k = 0; k <= n; k++) { const u = k / n, ph = lerp(0.9, -2.0 - 0.5 * r(), u), out = u < 0.25 ? (0.25 - u) * 1.6 : 0;   // from under the earth outside, over the top, down the rim
      ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th + dth * u, Math.min(ph, 0.3), 0.012 - 0.03 * Math.max(0, u - 0.8) * 5, _gp);
      const rad = Math.hypot(_gp.x, _gp.y); pts.push(new V(_gp.x * (rad + out) / rad, _gp.y * (rad + out) / rad, u < 0.25 ? Math.max(_gp.z, 0.03 + 0.0) : _gp.z)); }
    roots.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lo ? 6 : 14, 0.008 + 0.012 * r(), lo ? 3 : 5, false) });
  }
  const rm = new THREE.Mesh(mergeGeos(roots), M.bark); rm.castShadow = true; rm.receiveShadow = true; lip.add(rm); GROSS.roots = rm;
  // moss: flat cushions on the top and the outer side
  const NM = lo ? 12 : 44, moss = new THREE.InstancedMesh(new THREE.SphereGeometry(1, lo ? 5 : 8, lo ? 2 : 4, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xffffff), NM), c = new THREE.Color();
  for (let i = 0; i < NM; i++) { const th = grossAz(r, null, 0, 0.75), ph = lerp(-1.5, 0.3, r()), s = 0.03 + 0.06 * r();
    ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, -0.004, _gp); ringNormal(th, ph, _gn); _gxq.setFromUnitVectors(_gY, _gn);
    _gm.compose(_gp, _gxq, new V(s * (1 + r()), s * 0.3, s)); moss.setMatrixAt(i, _gm); moss.setColorAt(i, c.setRGB(0.3 + 0.12 * r(), 0.38 + 0.12 * r(), 0.16 + 0.06 * r())); }
  moss.receiveShadow = true; lip.add(moss); GROSS.moss = moss;
  // leaf litter: dead leaves stuck to the crust, and drifted against it on the ground (none on her side)
  const leafT = fleshTex(64, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.47, h * 0.4, 0, 0, 7); g.fill();
    g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(w * (0.25 + 0.17 * k), h * (k % 2 ? 0.12 : 0.9), 3 + k, 0, 7); g.fill(); } g.globalCompositeOperation = "source-over";
    g.strokeStyle = "rgba(60,40,20,.7)"; g.lineWidth = 1; g.beginPath(); g.moveTo(2, h / 2); g.lineTo(w - 2, h / 2); g.stroke(); }, true);
  const leafM = new THREE.MeshLambertMaterial({ color: 0xffffff, map: leafT, alphaTest: 0.5, side: THREE.DoubleSide }), leafG = new THREE.PlaneGeometry(1, 0.5);
  const LC = [[0.48, 0.3, 0.14], [0.56, 0.38, 0.18], [0.36, 0.22, 0.1], [0.44, 0.42, 0.18], [0.3, 0.2, 0.1]];
  const NL = lo ? 16 : 64, leaves = new THREE.InstancedMesh(leafG, leafM, NL);
  for (let i = 0; i < NL; i++) { const th = grossAz(r, null, 0, 0.75), ph = lerp(-1.7, 0.2, r()), s = 0.06 + 0.06 * r();
    ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, 0.004, _gp); ringNormal(th, ph, _gn); _gxq.setFromUnitVectors(new V(0, 0, 1), _gn).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), r() * 6.3));
    _gm.compose(_gp, _gxq, new V(s, s, s)); leaves.setMatrixAt(i, _gm); leaves.setColorAt(i, c.setRGB(...LC[i % 5])); }
  leaves.receiveShadow = true; lip.add(leaves); GROSS.leaves = leaves;
  const NG = lo ? 10 : 40, ground = new THREE.InstancedMesh(leafG, leafM, NG);
  for (let i = 0; i < NG; i++) { const th = grossAz(r, null, 0, 0.85), rr = (LIP_R0 + 0.12) * (1 + funIrr(th, 0.03)) + 0.35 * r() * r(), s = 0.07 + 0.06 * r();
    _gm.compose(new V(Math.cos(th) * rr, 0.012 + 0.004 * r(), Math.sin(th) * rr), _gxq.setFromEuler(new THREE.Euler(-Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * 6.3, "YXZ")), new V(s, s, s));
    ground.setMatrixAt(i, _gm); ground.setColorAt(i, c.setRGB(...LC[(i + 2) % 5])); }
  ground.receiveShadow = true; pitGroup.add(ground); GROSS.groundLeaves = ground;
}
/* -- the feelers: tapered tubes rooted on the throat's wall low down, rewritten each frame by feelerAnim (12_maw_anim.js) -- */
const FEEL_N = MAW_LO ? 5 : 9, FEEL_S = MAW_LO ? 4 : 8, FEEL_R = MAW_LO ? 3 : 5;
const feelerMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xc8a8a8, map: gumTex, specular: 0x5a3a3a, shininess: 110 }), { vein: veinMaskTiled, rep: [2, 4], veinCol: 0xff3050, veinBase: 0.05, rimCol: 0xd04060, rim: 0.4 });
{
  const r = rnd(2501), nV = FEEL_N * (FEEL_S * FEEL_R + 1), P = new Float32Array(nV * 3), UV = new Float32Array(nV * 2), I = [], list = [];
  for (let f = 0; f < FEEL_N; f++) {
    const b = f * (FEEL_S * FEEL_R + 1);
    for (let s = 0; s < FEEL_S; s++) for (let k = 0; k < FEEL_R; k++) { UV[(b + s * FEEL_R + k) * 2] = k / FEEL_R; UV[(b + s * FEEL_R + k) * 2 + 1] = s / FEEL_S;
      if (s < FEEL_S - 1) { const a = b + s * FEEL_R + k, a2 = b + s * FEEL_R + (k + 1) % FEEL_R; I.push(a, a2, a + FEEL_R, a2, a2 + FEEL_R, a + FEEL_R); } }
    const tip = b + FEEL_S * FEEL_R; UV[tip * 2 + 1] = 1; for (let k = 0; k < FEEL_R; k++) { const a = b + (FEEL_S - 1) * FEEL_R + k; I.push(a, b + (FEEL_S - 1) * FEEL_R + (k + 1) % FEEL_R, tip); }
    const az = (f / FEEL_N) * Math.PI * 2 + 0.4 * r(), y = -3.25 + 0.75 * r();
    list.push({ az, y, len: 0.32 + 0.3 * r(), rad: 0.022 + 0.014 * r(), ph: r() * 6.3, w1: 0.7 + 0.8 * r(), w2: 1.6 + 1.4 * r(), lag: 0.4 * sagW(az) });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nV * 3), 3));
  const mesh = new THREE.Mesh(g, feelerMat); mesh.frustumCulled = false; mesh.receiveShadow = true; pitGroup.add(mesh);
  GROSS.feelers = { mesh, list };
}
/* -- the veil: a skin of earth across the throat under the shut flaps, so the gaps between them show dirt, not the red inside. It draws back
      into the lip from the middle, ragged, as the flaps peel open (veilAnim, 12_maw_anim.js), and grows shut again when it lies back down. -- */
{
  const NA = MAW_LO ? 20 : 56, NR = MAW_LO ? 4 : 9, n = (NA + 1) * (NR + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), I = [], AZ = [], RO = [], JG = [];
  for (let i = 0; i <= NA; i++) { const az = herAz + (i / NA) * 2 * Math.PI; AZ.push(az); RO.push((RIM - 0.02) * (1 + funIrr(az, -0.05))); JG.push(fbm(i / NA, 0.5, 11, 1, 2601, 2) - 0.5);
    for (let j = 0; j <= NR; j++) { const k = i * (NR + 1) + j; UV[k * 2] = 3 * i / NA; UV[k * 2 + 1] = 0.12 + 0.88 * (1 - j / NR); N[k * 3 + 1] = 1; if (i < NA && j < NR) { const b = k + NR + 1; I.push(k, b, k + 1, k + 1, b, b + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  const veilMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xd8ccc0, map: petalOutTex, specularMap: flapOutSpec, specular: 0x201810, shininess: 20, side: THREE.DoubleSide }), { vein: petalOutVein, rep: [3, 1], veinCol: 0xff3a30, veinBase: 0.01, rimCol: 0x5a3020, rim: 0.2 });
  const mesh = new THREE.Mesh(g, veilMat); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; pitGroup.add(mesh);
  GROSS.veil = { mesh, AZ, RO, JG, NA, NR };
}
/* -- its feelers' skin (the grabbing feelers, 13_vines.js, and the ones that rise out of the rim): the flaps' crusted hide on one side, wet
      ridged flesh with pale sucker-pits on the other, so they read as the same animal. u round the tube, v along it (tiles). -- */
const tentTex = fleshTex(128, 256, (g, w, h) => {
  const hide = [84, 66, 58], crust = [96, 80, 58], wet = [150, 40, 56], deep = [70, 10, 26];
  paintField(g, w, h, (u, v, o) => {
    const side = 0.5 + 0.5 * Math.cos(2 * Math.PI * u), n = fbm(u, v, 4, 8, 2701, 3), ring = Math.pow(Math.abs(Math.sin(Math.PI * (v * 14 + 0.6 * n))), 6);
    mixc(o, deep, wet, 0.4 + 0.6 * n); mixc(o, o.slice(), lerp(0, 1, sm(0.55, 0.7, fbm(u, v, 6, 12, 2703, 2))) > 0.5 ? crust : hide, sm(0.35, 0.65, side + 0.25 * (n - 0.5)));
    const k = 1 - 0.6 * ring; o[0] *= k; o[1] *= k; o[2] *= k;
    disease(u, v, 3, 6, 2705, _dz, 1.2); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2];
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255);
  });
  const r = rnd(2707);
  for (let i = 0; i < 60; i++) { const x = w * (0.62 + 0.3 * r()), y = r() * h, s = 1.5 + 2.5 * r();             // sucker pits on the wet side
    g.fillStyle = "rgba(240,190,180,.8)"; g.beginPath(); g.ellipse(x, y, s * 1.2, s, 0, 0, 7); g.fill(); g.fillStyle = "rgba(60,6,20,.85)"; g.beginPath(); g.ellipse(x, y, s * 0.55, s * 0.45, 0, 0, 7); g.fill(); }
  cysts(g, rnd(2709), w, h, 18, 1.2, 2.5, null);
  mucus(g, rnd(2711), w, h, 160, true);
});
const tentMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xb09890, map: tentTex, specular: 0x6a5050, shininess: 90 }), { vein: veinMaskTiled, rep: [1, 3], veinCol: 0xff3050, veinBase: 0.03, wave: -6, waveK: 10, rimCol: 0x802030, rim: 0.12 });
/* wet glands along the feelers: pale, sickly, swelling and easing in a wave that runs along each one (the scale is set per frame) */
const glandMat = new THREE.MeshPhongMaterial({ color: 0xd8c860, emissive: 0x4a3a08, specular: 0xffffff, shininess: 140 });
const glandGeo = MAW_LO ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 9, 6);
/* -- the rim feelers: thick ones rooted under the lip between the flaps (never on her side), lying coiled out of sight until it strikes; then
      they rear out of the rim and grope toward her, and go back down when the crown shuts (rimFeelerAnim, 12_maw_anim.js) -- */
const RF_N = MAW_LO ? 3 : 4, RF_S = MAW_LO ? 6 : 14, RF_R = MAW_LO ? 4 : 7, RF_G = MAW_LO ? 3 : 6;
{
  const r = rnd(2801), per = RF_S * RF_R + 1, nV = RF_N * per, P = new Float32Array(nV * 3), UV = new Float32Array(nV * 2), I = [], list = [];
  const AZS = [1.33, 2.62, -2.2, -1.48];
  for (let f = 0; f < RF_N; f++) {
    const b = f * per;
    for (let s = 0; s < RF_S; s++) for (let k = 0; k < RF_R; k++) { UV[(b + s * RF_R + k) * 2] = k / RF_R; UV[(b + s * RF_R + k) * 2 + 1] = 3 * s / RF_S;
      if (s < RF_S - 1) { const a = b + s * RF_R + k, a2 = b + s * RF_R + (k + 1) % RF_R; I.push(a, a2, a + RF_R, a2, a2 + RF_R, a + RF_R); } }
    const tip = b + RF_S * RF_R; UV[tip * 2 + 1] = 3; for (let k = 0; k < RF_R; k++) { const a = b + (RF_S - 1) * RF_R + k; I.push(a, b + (RF_S - 1) * RF_R + (k + 1) % RF_R, tip); }
    const az = herAz + (MAW_LO ? [1.33, -2.2, 2.62][f] : AZS[f]) + 0.08 * (r() - 0.5);
    list.push({ az, len: 1.35 + 0.65 * r(), rad: 0.14 + 0.04 * r(), ph: r() * 6.3, w1: 1.1 + 0.8 * r(), w2: 1.8 + 1.2 * r(), delay: 0.05 + 0.35 * r(), lag: 0.4 * sagW(az), tilt: 0.25 + 0.2 * r() });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nV * 3), 3));
  const mesh = new THREE.Mesh(g, tentMat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; pitGroup.add(mesh);
  const glands = new THREE.InstancedMesh(glandGeo, glandMat, RF_N * RF_G); glands.frustumCulled = false; glands.visible = false; pitGroup.add(glands);
  GROSS.rimFeelers = { mesh, list, glands };
}
/* -- the jaws, the second mouth in from the flaps: a ring of big hooked mandibles just under the gums (a gap on her side), each a curved blade
      with a row of small teeth on its inner edge, rooted in a swollen gum. They lie folded down the wall at rest and flex in toward the middle
      (jawAnim, 12_maw_anim.js). One instanced mesh. -- */
const jawMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x4a4440, shininess: 70 });
const JAW_G = (() => {
  const lo = MAW_LO, list = [{ geo: toothGeo(1, 0.2, 1.55, 0.38, lo ? 4 : 10, lo ? 4 : 8, 1, 61), m: new THREE.Matrix4() }];
  let y = 0, z = 0; const n = 10, pts = [];
  for (let i = 1; i <= n; i++) { const thm = 1.55 * Math.pow((i - 0.5) / n, 1.3); y += Math.cos(thm) / n; z += Math.sin(thm) / n; pts.push([y, z, 1.55 * Math.pow(i / n, 1.3)]); }
  for (const [k, s] of lo ? [[3, 0.16]] : [[1, 0.2], [3, 0.16], [5, 0.12], [7, 0.08]]) {
    const [py, pz, th] = pts[k], rr = 0.2 * Math.pow(1 - (k + 1) / n, 0.85) * 0.85, pos = new V(0, py - Math.sin(th) * rr, pz + Math.cos(th) * rr), dir = new V(0, -Math.sin(th), Math.cos(th)).add(new V(0, -0.5, 0)).normalize();
    const m = new THREE.Matrix4(); toothMatrix(pos, dir, new V(0, -1, 0), s, 0.8, m); list.push({ geo: TOOTH_V[k % 4], m });
  }
  list.push({ geo: MOUND_G, m: new THREE.Matrix4().makeScale(0.26, 0.14, 0.26) });
  return mergeGeos(list);
})();
{
  const AZ = MAW_LO ? [1.05, 2.2, 3.43, -1.7, -1.05] : [1.0, 1.5, 2.15, 2.75, 3.38, -2.3, -1.72, -1.08], r = rnd(2901), list = [];
  AZ.forEach((d, i) => { const az = herAz + d + 0.06 * (r() - 0.5); list.push({ az, y: -0.4 + 0.08 * (r() - 0.5) - 0.05 * sagW(az), len: (0.5 + 0.28 * r()) * (1 + 0.25 * swellW(az)), thick: 0.85 + 0.3 * r(), ph: r() * 6.3, side: r() < 0.5 ? -1 : 1, lag: 0.3 * sagW(az) }); });
  const im = new THREE.InstancedMesh(JAW_G, jawMat, list.length); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; pitGroup.add(im);
  GROSS.jaws = { mesh: im, list };
}
/* -- the iris: the throat's own fangs, one hooked fang on each of the sphincter's lobes (07a), twisted round like the blades of an iris; they
      rake in and up while it is shut and fold down the gullet as it opens (irisAnim, 12a_gut_anim.js) -- */
GROSS.iris = (() => { const im = new THREE.InstancedMesh(toothGeo(1, 0.17, 1.2, 0.5, MAW_LO ? 3 : 8, MAW_LO ? 3 : 6, 1, 71), jawMat, 12); im.frustumCulled = false; im.castShadow = true; scene.add(im); return im; })();
