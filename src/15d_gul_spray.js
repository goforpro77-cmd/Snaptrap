/* ---------- round 18 (session "gul18"): the gullet's acid nozzles, the "water slide" ----------
   The user: acid-spraying appendages in the gullet. A few small, asymmetric nodules sit in the gullet wall, each with a short tilted nozzle.
   As the wrack ring rolls over her and clamps the wall round a nozzle, it squirts a thin, connected stream of murky olive-brown acid onto her.
   - Where: GSP_LIST, [metres down the tube, column round it (0..1 of the wall's spokes), size, tilt along the tube (rad)], placed where the ring
     passes her (27.0 s at m 2.0, 31.25 s at 3.35, 35.3 s at 7.1, 45 s at 9.6) and away from the valve, the side pockets and the folds.
     A nodule sits on one vertex of the wall (12a moves the wall's CPU grid each frame), so it rides the wall as the ring squeezes it; with the
     GPU walls it sits at the ring's own radius there (12a5 gulSqueezeAt) instead.
   - When: the moments the ring's middle crosses each nozzle while she is within 1.1 m of it (scanned once from gulSqueezeAt and herM, pure
     functions of t), so the film's timing is unchanged and seeking stays exact. Each squirt comes as the ring arrives (from ~1 s before its
     middle is over the nozzle): the stream shoots out (0.3 s), bulges ride down it (the squeeze pumping), it holds as the ring closes in, then
     its tail lets go and falls onto her (0.25 s) just before the wall clamps over the nozzle.
   - What: one tube per nozzle (GSP_SEG x GSP_SIDES), from the nozzle's tip along a sagging curve to the nearest point of her body proxy (11b BP);
     no droplets. Thin (8 mm, swelling to ~13 mm in a bulge), tapered at its front; thinner as she moves away from the nozzle (none past 0.45 m).
   - Not in the outline pass (noOutline), cut by the X-ray views like the walls (15b xrHook). Pure in t.
   Toggle: localStorage snaptrap-gulspray ("off" = none of this is built: the film is pixel-identical without it). Under the wrack gullet only
   (bold and classic stay as they were). The run setup panel (17z) lists it. */
const GUL_SPRAY = GUL_WRACK && (() => { try { return localStorage.getItem("snaptrap-gulspray") !== "off"; } catch (e) { return true; } })();
const GSP_LIST = [[1.55, 0.44, 1.0, 0.45], [2.55, 0.75, 0.8, -0.3], [3.05, 0.375, 1.15, 0.6], [4.35, 0.0, 0.9, 0.35], [6.15, 0.375, 1.05, -0.5], [7.55, 0.31, 0.85, 0.4], [9.05, 0.0, 1.0, 0.55]];   // (columns: the widest gap to her at each squirt, measured)
const GSP_SEG = 28, GSP_SIDES = 6, GSP_R = 0.008, GSP_REACH = 0.45, GSP_COL = 0x6e5c2a;
const GSP = { built: false, list: [], ev: null };
function gspEvents() {   // the squirts: [nozzle, the time the ring's middle is over it]
  const ev = []; for (let n = 0; n < GSP_LIST.length; n++) { const m = GSP_LIST[n][0]; let q0 = 0, q1 = 0;
    for (let t = T_SQUEEZE; t < T_SPHINCTER; t += 0.02) { const q = gulSqueezeAt(t, m);
      if (q1 > 0.6 && q1 >= q0 && q1 > q && Math.abs(herM(t - 0.02) - m) < 1.1) { const pv = ev[ev.length - 1];
        if (pv && pv[0] === n && t - 0.02 - pv[2] < 0.7) { pv[2] = t - 0.02; pv[1] = 0.5 * (pv[3] + pv[2]); }   // (the squeeze's double crest under one pass: one squirt, at its middle)
        else ev.push([n, t - 0.02, t - 0.02, t - 0.02]); } q0 = q1; q1 = q; } }
  return ev;
}
function gspBuild() {
  GSP.built = true; if (!GUL_SPRAY) return;
  GSP.ev = gspEvents();
  const nodMat = new THREE.MeshPhongMaterial({ color: 0x7a463c, specular: 0x2a1410, shininess: 70, flatShading: false });
  const tipMat = new THREE.MeshPhongMaterial({ color: 0x3e2c1a, specular: 0x2a2414, shininess: 50 });
  const strMat = new THREE.MeshPhongMaterial({ color: GSP_COL, specular: 0x8a8460, shininess: 110, emissive: 0x1c1708, transparent: true, opacity: 0.92 });   // (murky olive-brown, wet: a hard highlight, a little of its own light to read against the red)
  for (const m of [nodMat, tipMat]) xrHook(m);   // (the nodules are wall: cut with it. A stream is the tube's contents, like her: drawn whole, but only while its nozzle is not cut away, gspCut)
  GSP_LIST.forEach(([m, col, sz, tilt], n) => {
    // a lumpy, lopsided nodule: an icosphere pushed out by a fixed hash per vertex, squat along its normal
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = 0.82 + 0.3 * (0.5 + 0.5 * Math.sin(x * 5.1 + y * 3.7 + z * 4.3 + n * 1.9)) + 0.12 * Math.sin(x * 11 - z * 9 + n);
      p.setXYZ(i, x * h * (1.25 + 0.2 * Math.sin(n * 2.3)), Math.max(-0.2, y) * h * 0.62, z * h * (0.95 + 0.15 * Math.cos(n * 1.7))); }
    g.computeVertexNormals();
    const nod = new THREE.Group(), body = new THREE.Mesh(g, nodMat); body.scale.setScalar(0.034 * sz); nod.add(body);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.013, 0.032, 8, 1, true), tipMat); tip.position.y = 0.026 * sz; tip.rotation.z = tilt; nod.add(tip);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0068, 0.0025, 5, 10), tipMat); lip.rotation.x = Math.PI / 2; tip.add(lip); lip.position.y = 0.016;
    for (const o of [body, tip, lip]) { o.castShadow = false; o.receiveShadow = true; }
    nod.visible = false; noOutline.add(nod);
    const sg = new THREE.BufferGeometry(), nv = (GSP_SEG + 1) * GSP_SIDES, idx = [];
    for (let i = 0; i < GSP_SEG; i++) for (let j = 0; j < GSP_SIDES; j++) { const a = i * GSP_SIDES + j, b = i * GSP_SIDES + (j + 1) % GSP_SIDES, c = a + GSP_SIDES, d = b + GSP_SIDES; idx.push(a, c, b, b, c, d); }
    sg.setIndex(idx); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); sg.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    const str = new THREE.Mesh(sg, strMat); str.frustumCulled = false; str.visible = false; str.castShadow = false; noOutline.add(str);
    const row = clamp(Math.round(m / GUL_LEN * GUL_SEG), 1, GUL_SEG - 1), j = Math.round(col * GUL_RAD) % GUL_RAD;
    GSP.list.push({ m, sz, tilt, nod, tip, str, vi: row * (GUL_RAD + 1) + j, row, seed: n * 2.71 });
  });
}
const _gpP = new V(), _gpC = new V(), _gpN = new V(), _gpT = new V(), _gpX = new V(), _gpZ = new V(), _gpM = new THREE.Matrix4(), _gpA = new V(), _gpB = new V(), _gpQ = new V(), _gpD = new V(),
  _gp0 = new V(), _gp1 = new V(), _gp2 = new V(), _gpU = new V(), _gpW1 = new V(), _gpW2 = new V(), _gpTip = new V();
/* 15b xrCut in JS (the same uniforms): > 0 where the X-ray view cuts p away */
function gspCut(p) {
  const U = XRU, md = U.uXMode.value; if (md < 0.5) return -1;
  if (md < 1.5) { const A = U.uXA.value, B = U.uXB.value, R = U.uXR.value; _gpD.subVectors(B, A); const l2 = Math.max(_gpD.lengthSq(), 1e-6), xu = _gpQ.subVectors(p, A).dot(_gpD) / l2, c = clamp(xu, 0, 1);
    const r = lerp(R.x, R.y, c) * R.z, d = _gpQ.copy(A).addScaledVector(_gpD, c).distanceTo(p); return Math.min(r - d, xu * 4, (1 - xu) * 0.6); }
  const P = U.uXP.value, Nn = U.uXN.value, T = U.uXT.value, L = U.uXL.value; _gpQ.subVectors(p, P); const a = _gpQ.dot(T), off = _gpD.copy(_gpQ).addScaledVector(T, -a).length();
  return Math.min(_gpQ.dot(Nn) + 0.5 * (1 - L.z), L.x - Math.abs(a), L.y - off);
}
/* the nearest point of her body proxy to p (a little inside her skin), and how far her skin is; null when she is not there */
function gspHer(p, out) {
  if (BP.t === null || !char.visible || !BP.n) return -1; let best = 1e9;
  for (let i = 0; i < BP.n; i++) { _gpA.fromArray(BP.a, i * 3); _gpB.fromArray(BP.b, i * 3); _gpD.subVectors(_gpB, _gpA); const l2 = _gpD.lengthSq();
    const h = l2 > 1e-9 ? clamp(_gpQ.subVectors(p, _gpA).dot(_gpD) / l2, 0, 1) : 0; _gpQ.copy(_gpA).addScaledVector(_gpD, h); const d = _gpQ.distanceTo(p) - BP.r[i];
    if (d < best) { best = d; out.copy(p).sub(_gpQ).normalize().multiplyScalar(Math.max(0, BP.r[i] - 0.008)).add(_gpQ); } }
  return best;
}
function gulSprayFrame(t) {
  if (!GUL_SPRAY) return; if (!GSP.built) gspBuild();
  const seen = gullet.visible && t > T_SQUEEZE - 0.5 && t < T_SPHINCTER + 0.5, pos = gullet.geometry.attributes.position.array, base = gullet.userData.base, C = gullet.userData.centers;
  for (const N of GSP.list) {
    N.nod.visible = seen; N.str.visible = false; if (!seen) continue;
    // where the nodule sits: its wall vertex (CPU walls), or the ring's radius along the rest spoke (GPU walls)
    _gpC.copy(C[N.row]); const u = N.row / GUL_SEG;
    if (GPW.on) { _gpN.fromArray(base, N.vi * 3).sub(_gpC); const l = _gpN.length() || 1; _gpP.copy(_gpC).addScaledVector(_gpN, GUL_R * (1 - WR_C * gulSqueezeAt(t, N.m)) / l); }
    else _gpP.fromArray(pos, N.vi * 3);
    _gpN.subVectors(_gpC, _gpP); const rr = _gpN.length(); if (rr < 1e-4) { N.nod.visible = false; continue; } _gpN.multiplyScalar(1 / rr);   // inward
    _gpT.copy(gulletCurve.getTangentAt(clamp(u, 0, 1))); _gpX.copy(_gpT).addScaledVector(_gpN, -_gpT.dot(_gpN)).normalize(); _gpZ.crossVectors(_gpX, _gpN);
    // its squirts: the envelope (out, hold, let go) and where the stream is
    let e = 0, hd = 0, tl = 1, tc = 0;
    // (as the ring ARRIVES: by the time its middle is over the nozzle the wall there is clamped onto her and there is no room for a stream)
    for (const [n, c] of GSP.ev) { if (GSP.list[n] !== N || t < c - 1.1 || t > c + 0.1) continue; tc = c;
      e = sm(c - 1.05, c - 0.88, t) * (1 - sm(c - 0.2, c - 0.04, t)); hd = sm(c - 1.02, c - 0.72, t); tl = sm(c - 0.34, c - 0.08, t); }
    const sw = 1 + 0.22 * e + 0.05 * e * Math.sin(t * 19 + N.seed);   // it swells and twitches as it pumps
    _gpM.makeBasis(_gpX, _gpN, _gpZ).setPosition(_gpP.x + _gpN.x * 0.006, _gpP.y + _gpN.y * 0.006, _gpP.z + _gpN.z * 0.006);
    N.nod.matrixAutoUpdate = false; N.nod.matrix.copy(_gpM).scale(_gpU.set(sw, sw * (1 + 0.1 * e), sw)); N.nod.updateMatrixWorld(true);
    if (e <= 0 || hd <= tl) continue;
    // the stream: from the nozzle's tip to her, a quadratic curve sagging down and bowing in toward the tube's middle
    N.tip.updateMatrixWorld(true); _gp0.set(0, 0.018, 0).applyMatrix4(N.tip.matrixWorld);
    if (gspCut(_gp0) > -0.01) continue;   // (its nozzle is cut away in this X-ray view: no jet out of nowhere)
    const dh = gspHer(_gp0, _gp2); if (dh < 0) continue; const reach = 1 - sm(GSP_REACH * 0.66, GSP_REACH, dh); if (reach <= 0) continue;
    _gpQ.copy(_gp0).addScaledVector(_gpN, 0.12).addScaledVector(_gpX, -0.22 * Math.sign(N.tilt || 1)); gspHer(_gpQ, _gp2);   // (aimed along the slide, the way its nozzle leans: a squirt down her, not a dab)
    const L = _gp0.distanceTo(_gp2); if (L < 0.02) continue;
    _gp1.addVectors(_gp0, _gp2).multiplyScalar(0.5).addScaledVector(_gpN, 0.1 * L); _gp1.y -= 0.12 * L;
    const P = N.str.geometry.attributes.position.array, NR = N.str.geometry.attributes.normal.array, R0 = GSP_R * reach * (0.8 + 0.25 * N.sz);
    const pt = (s, o) => { const a = 1 - s; o.set(0, 0, 0).addScaledVector(_gp0, a * a).addScaledVector(_gp1, 2 * a * s).addScaledVector(_gp2, s * s); return o; };
    for (let i = 0; i <= GSP_SEG; i++) {
      const f = i / GSP_SEG, s = tl + (hd - tl) * f;                         // along the curve: from the tail (0 at the nozzle) to the front
      pt(s, _gpA); pt(Math.min(1, s + 0.02), _gpB); if (s + 0.02 > 1) { pt(s - 0.02, _gpB); _gpD.subVectors(_gpA, _gpB); } else _gpD.subVectors(_gpB, _gpA); _gpD.normalize();
      _gpW1.crossVectors(_gpD, Math.abs(_gpD.y) < 0.9 ? _gpU.set(0, 1, 0) : _gpU.set(1, 0, 0)).normalize(); _gpW2.crossVectors(_gpD, _gpW1);
      const wob = 0.011 * 4 * s * (1 - s), w1 = wob * Math.sin(9 * s - 14 * t + N.seed), w2 = 0.6 * wob * Math.cos(7 * s - 11 * t + 2 * N.seed);
      _gpA.addScaledVector(_gpW1, w1).addScaledVector(_gpW2, w2);
      const bulge = Math.max(0, Math.sin(2 * Math.PI * (3.2 * (t - tc) - 2.5 * s))), front = sm(0, 0.04, (hd - s) * L), back = tl > 0 ? sm(0, 0.04, (s - tl) * L) : 1;   // (its front and a let-go tail taper over 4 cm)
      const r = R0 * (0.85 + 0.75 * bulge * bulge) * (0.25 + 0.75 * front) * (0.35 + 0.65 * back) * (0.7 + 0.3 * e);
      for (let j = 0; j < GSP_SIDES; j++) { const a = (j / GSP_SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (i * GSP_SIDES + j) * 3;
        const nx = _gpW1.x * ca + _gpW2.x * sa, ny = _gpW1.y * ca + _gpW2.y * sa, nz = _gpW1.z * ca + _gpW2.z * sa;
        P[k] = _gpA.x + nx * r; P[k + 1] = _gpA.y + ny * r; P[k + 2] = _gpA.z + nz * r; NR[k] = nx; NR[k + 1] = ny; NR[k + 2] = nz; } }
    N.str.geometry.attributes.position.needsUpdate = true; N.str.geometry.attributes.normal.needsUpdate = true; N.str.visible = true;
  }
}
try { window.__gsp = { GSP, on: GUL_SPRAY, build: () => { if (!GSP.built) gspBuild(); return GSP.ev; } }; } catch (e) {}   // (tools / probes)
