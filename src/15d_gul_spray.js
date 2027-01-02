/* ---------- round 18 (session "gul18"): the gullet's acid nozzles, the "water slide" ----------
   The user: acid-spraying appendages in the gullet. A few small, asymmetric nodules sit in the gullet wall, each with a short tilted nozzle.
   As the wrack ring rolls up to a nozzle it squirts a stream of murky olive-brown acid onto her.
   - Where: GSP_LIST, [metres down the tube, column round it (0..1 of the wall's spokes), size, tilt along the tube (rad)], placed where the ring
     passes her (27.0 s at m 2.0, 31.25 s at 3.35, 35.3 s at 7.1, 45 s at 9.6) and away from the valve, the side pockets and the folds.
     A nodule sits on one vertex of the wall (12a moves the wall's CPU grid each frame), so it rides the wall as the ring squeezes it; with the
     GPU walls it sits at the ring's own radius there (12a5 gulSqueezeAt) instead.
   - When: the moments the ring's middle crosses each nozzle while she is within 1.1 m of it (scanned once from gulSqueezeAt and herM, pure
     functions of t), so the film's timing is unchanged and seeking stays exact. Each squirt comes as the ring arrives (from ~1 s before its
     middle is over the nozzle): the stream shoots out (0.3 s), glugs ride down it, it holds as the ring closes in, then its tail necks into
     beads and lets go (0.25 s) just before the wall clamps over the nozzle.
   - Where it lands: one part of her per squirt (GSP_PART, measured: the part of her body proxy nearest the nozzle through that squirt; never
     her head), at a fixed point along that part, on its side facing the nozzle. It rides on her as she moves.
   - What (round 18c, the fluid look shared with acid18's stomach, 12dz):
       the stream: one connected tube (GSP_SEG x GSP_SIDES), 15-20 mm thick, glugs (slugs) running down it, its section wobbling and twisting,
         a fat ragged front, the tail necking into beads as it lets go. Dark murky olive-brown, glossy, its highlight kept olive (no lime);
       drops (GSP_DN, instanced): peeled off its edges where it glugs, off its front as it shoots out, the tail's beads, and a crown thrown up
         where it hits her. Each flies a ballistic arc and dies when it hits her or the wall, or within 0.6 s; none hangs;
       the splash: a few short petals flicking out of where it hits her, each glug a smaller one (0.4 s each);
       the runs: after it hits, three thin glossy runs creep down round that part of her along gravity, beaded at their heads, and fade (2 s).
   - Not in the outline pass (noOutline). The nodules are wall (cut by the X-ray views, 15b xrHook); the acid is the tube's contents, drawn
     whole, but not while its nozzle is cut away (gspCut). Pure in t.
   Toggle: localStorage snaptrap-gulspray ("off" = none of this is built: the film is pixel-identical without it). Under the wrack gullet only
   (bold and classic stay as they were). The run setup panel (17z) lists it. The shot "The nozzle (it spits)" (14_camera gspShots) is part of it. */
const GUL_SPRAY = GUL_WRACK && (() => { try { return localStorage.getItem("snaptrap-gulspray") !== "off"; } catch (e) { return true; } })();
const GSP_LIST = [[1.55, 0.44, 1.0, 0.45], [2.55, 0.75, 0.8, -0.3], [3.05, 0.375, 1.15, 0.6], [4.35, 0.0, 0.9, 0.35], [6.15, 0.375, 1.05, -0.5], [7.55, 0.31, 0.85, 0.4], [9.05, 0.0, 1.0, 0.55]];   // (columns: the widest gap to her at each squirt, measured)
// the part of her each squirt lands on, in gspEvents' order (measured, a probe over each squirt: a part 0.2-0.45 m from the nozzle, so it
// arcs over to her and reads at film distance; the nearest part was 5-15 cm away, a dab. Never her head. #8 has nothing in reach: no squirt)
const GSP_PART = ["thighR", "shinR", "upperArmL", "hipsR", "thighL", "shinL", "upperArmL", "shinL", "shinR", "hipsR"];
const GSP_PS1 = LOOK.ps1, GSP_SEG = GSP_PS1 ? 24 : 40, GSP_SIDES = GSP_PS1 ? 6 : 10, GSP_R = 0.0098, GSP_REACH = 0.62, GSP_DN = GSP_PS1 ? 70 : 130, GSP_PN = 36, GSP_RUNS = 3, GSP_RNP = 12, GSP_RNS = GSP_PS1 ? 4 : 6;
const GSP = { built: false, list: [], ev: null, drops: null, petals: null, runs: [], dUsed: 0, pUsed: 0, rUsed: 0 };
const GSP_PERI_LAG = 1.25;   // (round 18 r6, peri: the squirt follows the wave over the nozzle by this, not leads it)
// (round 18 r6, peri: the same measure per squirt of gspEvents under peri: a part of her 0.2-0.45 m from the nozzle through it; never her head, chest or
// pouch; #1 has nothing in reach: no squirt)
const GSP_PART_PERI = ["upperArmR", "", "upperArmR", "upperArmL", "thighR", "upperArmR", "shinL", "upperArmR", "hipsR", "foreArmL", "shinR", "foreArmR", "hipsL"];
function gspEvents() {   // the squirts: [nozzle, the time the ring's middle is over it]
  const ev = []; for (let n = 0; n < GSP_LIST.length; n++) { const m = GSP_LIST[n][0]; let q0 = 0, q1 = 0;
    for (let t = T_SQUEEZE; t < T_SPHINCTER; t += 0.02) { const q = gulSqueezeAt(t, m);
      if (q1 > 0.6 && q1 >= q0 && q1 > q && Math.abs(herM(t - 0.02) - m) < 1.1) { const pv = ev[ev.length - 1];
        if (pv && pv[0] === n && t - 0.02 - pv[2] < 0.7) { pv[2] = t - 0.02; pv[1] = 0.5 * (pv[3] + pv[2]); }   // (the squeeze's double crest under one pass: one squirt, at its middle)
        else ev.push([n, t - 0.02, t - 0.02, t - 0.02]); } q0 = q1; q1 = q; } }
  if (GUL_PERI) {   // (round 18 r6, peri: into the relaxed wall just behind the wave, once it has passed: the stream runs c+0.20 .. c+1.21; none into the slam's or the choke's clamp)
    for (const e of ev) e[1] += GSP_PERI_LAG;
    for (const e of ev) if (e[0] === 3 && e[1] > T_VALVE && e[1] < T_DUCT) e[1] = Math.max(e[1], T_VALVE + 1.9);   // (the one "The nozzle (it spits)" watches: held a little longer, so its stream fills the shot, 31.25-32.26)
    return ev.filter((e) => { let h = 0; for (let t = e[1] - 1.1; t <= e[1]; t += 0.05) h = Math.max(h, slamSt(t), chokeSt(t)); return h < 0.3; }); }
  return ev;
}
/* the acid's look (acid18's, 12dz): dark murky olive-brown, glossy; its gloss and diffuse kept olive-brown whatever colour the light is (the VHS
   style's green gel turned it lime), brighter at its grazing edges (it is translucent there), a few slow flecks of froth riding down it */
const GSP_GLINT = (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>")) return;
  const spec = sh.fragmentShader.includes("directSpecular") ? "reflectedLight.directSpecular = vec3(dot(reflectedLight.directSpecular, vec3(0.34))) * vec3(0.72, 0.68, 0.5);\n  " : "";
  const face = sh.fragmentShader.includes("vViewPosition") && sh.fragmentShader.includes("vNormal") ? "float gsz = abs(dot(normalize(vNormal), normalize(vViewPosition))); float gsc = mix(1.2, 0.66, gsz * gsz);\n  reflectedLight.directDiffuse *= gsc; reflectedLight.indirectDiffuse *= gsc;\n  totalEmissiveRadiance += vec3(0.1, 0.085, 0.05) * (1.0 - gsz) * (1.0 - gsz);\n  " : "";
  sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", spec + "reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, vec3(dot(reflectedLight.directDiffuse, vec3(0.34))) * vec3(0.74, 0.7, 0.5), 0.85);\n  " + face + "#include <aomap_fragment>"); };
const GSP_PS1CLIP = (sh) => { if (!sh.fragmentShader.includes("#include <aomap_fragment>") || sh.fragmentShader.includes("directSpecular")) return;   // (ps1: her lamp right over it would blow it out to ochre)
  sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", "{ vec3 gdd = vec3(dot(reflectedLight.directDiffuse, vec3(0.34))) * vec3(0.95, 0.8, 0.5); reflectedLight.directDiffuse = 0.09 * gdd / (0.09 + gdd); }\n#include <aomap_fragment>"); };
function gspMat(o) {
  const m = GSP_PS1 ? new THREE.MeshLambertMaterial({ color: o.ps1, emissive: 0x0a0602 })
    : new THREE.MeshPhongMaterial({ color: o.col, emissive: o.em, specular: o.spec, shininess: o.sh, transparent: o.op < 1, opacity: o.op });
  chainShader(m, "gspfluid" + (GSP_PS1 ? "1" : ""), (sh) => { GSP_GLINT(sh); GSP_PS1CLIP(sh); }); return m;
}
/* a tube mesh (np rings of ns sides; positions and normals written per frame) */
function gspTube(np, ns, mat) {
  const g = new THREE.BufferGeometry(), nv = np * ns, idx = [];
  for (let i = 0; i < np - 1; i++) for (let j = 0; j < ns; j++) { const a = i * ns + j, b = i * ns + (j + 1) % ns, c = a + ns, d = b + ns; idx.push(a, c, b, b, c, d); }
  g.setIndex(idx); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.castShadow = false; m.userData.np = np; m.userData.ns = ns; noOutline.add(m); return m;
}
function gspBuild() {
  GSP.built = true; if (!GUL_SPRAY) return;
  GSP.ev = gspEvents();
  const nodMat = new THREE.MeshPhongMaterial({ color: 0x7a463c, specular: 0x2a1410, shininess: 70, flatShading: false });
  const tipMat = new THREE.MeshPhongMaterial({ color: 0x3e2c1a, specular: 0x2a2414, shininess: 50 });
  const strMat = gspMat({ col: 0x272010, em: 0x060504, spec: 0x6e6244, sh: 70, op: 0.95, ps1: 0x150d06 });   // the stream
  const dropMat = gspMat({ col: 0x221c0e, em: 0x050403, spec: 0x5c4c3a, sh: 60, op: 1, ps1: 0x150d06 });     // the drops and the splash (a duller gloss)
  const runMat = gspMat({ col: 0x282011, em: 0x060504, spec: 0xd0bc88, sh: 130, op: 0.88, ps1: 0x1a1008 });  // the runs down her: a wet film, the glossiest
  for (const m of [nodMat, tipMat]) xrHook(m);   // (the nodules are wall: cut with it. The acid is the tube's contents, like her: drawn whole, but only while its nozzle is not cut away, gspCut)
  GSP_LIST.forEach(([m, col, sz, tilt], n) => {
    // a lumpy, lopsided nodule: an icosphere pushed out by a fixed hash per vertex, squat along its normal
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = 0.82 + 0.3 * (0.5 + 0.5 * Math.sin(x * 5.1 + y * 3.7 + z * 4.3 + n * 1.9)) + 0.12 * Math.sin(x * 11 - z * 9 + n);
      p.setXYZ(i, x * h * (1.25 + 0.2 * Math.sin(n * 2.3)), Math.max(-0.2, y) * h * 0.62, z * h * (0.95 + 0.15 * Math.cos(n * 1.7))); }
    g.computeVertexNormals();
    const nod = new THREE.Group(), body = new THREE.Mesh(g, nodMat); body.scale.setScalar(0.04 * sz); nod.add(body);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.018, 0.04, 10, 1, true), tipMat); tip.position.y = 0.03 * sz; tip.rotation.z = tilt; nod.add(tip);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0035, 6, 12), tipMat); lip.rotation.x = Math.PI / 2; tip.add(lip); lip.position.y = 0.02;
    for (const o of [body, tip, lip]) { o.castShadow = false; o.receiveShadow = true; }
    nod.visible = false; noOutline.add(nod);
    const str = gspTube(GSP_SEG + 1, GSP_SIDES, strMat);
    const row = clamp(Math.round(m / GUL_LEN * GUL_SEG), 1, GUL_SEG - 1), j = Math.round(col * GUL_RAD) % GUL_RAD;
    GSP.list.push({ m, sz, tilt, nod, tip, str, vi: row * (GUL_RAD + 1) + j, row, seed: n * 2.71 });
  });
  GSP.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, GSP_PS1 ? 5 : 8, GSP_PS1 ? 3 : 6), dropMat, GSP_DN);
  GSP.petals = new THREE.InstancedMesh(new THREE.SphereGeometry(1, GSP_PS1 ? 4 : 6, GSP_PS1 ? 3 : 4), dropMat, GSP_PN);
  for (const im of [GSP.drops, GSP.petals]) { im.frustumCulled = false; im.castShadow = false; im.visible = false; noOutline.add(im); }
  for (let k = 0; k < GSP_RUNS * 4; k++) GSP.runs.push(gspTube(GSP_RNP, GSP_RNS, runMat));
}
const _gpP = new V(), _gpC = new V(), _gpN = new V(), _gpT = new V(), _gpX = new V(), _gpZ = new V(), _gpM = new THREE.Matrix4(), _gpA = new V(), _gpB = new V(), _gpQ = new V(), _gpD = new V(),
  _gp0 = new V(), _gp1 = new V(), _gp2 = new V(), _gpU = new V(), _gpW1 = new V(), _gpW2 = new V(), _gpH = new V(), _gpHn = new V(), _gpV = new V(), _gpK = new V(), _gpO = new V(), _gpE = new V(),
  _gpDp = new V(), _gpDv = new V(), _gpLn = new V(), _gpY = new V(0, 1, 0), _gpQt = new THREE.Quaternion(), _gpS = new V();
/* 15b xrCut in JS (the same uniforms): > 0 where the X-ray view cuts p away */
function gspCut(p) {
  const U = XRU, md = U.uXMode.value; if (md < 0.5) return -1;
  if (md < 1.5) { const A = U.uXA.value, B = U.uXB.value, R = U.uXR.value; _gpD.subVectors(B, A); const l2 = Math.max(_gpD.lengthSq(), 1e-6), xu = _gpQ.subVectors(p, A).dot(_gpD) / l2, c = clamp(xu, 0, 1);
    const r = lerp(R.x, R.y, c) * R.z, d = _gpQ.copy(A).addScaledVector(_gpD, c).distanceTo(p); return Math.min(r - d, xu * 4, (1 - xu) * 0.6); }
  const P = U.uXP.value, Nn = U.uXN.value, T = U.uXT.value, L = U.uXL.value; _gpQ.subVectors(p, P); const a = _gpQ.dot(T), off = _gpD.copy(_gpQ).addScaledVector(T, -a).length();
  return Math.min(_gpQ.dot(Nn) + 0.5 * (1 - L.z), L.x - Math.abs(a), L.y - off);
}
/* where a squirt lands on her: on capsule `part` at fraction h along it, on its side facing `from` (out: the point on her skin, nrm: its normal);
   the capsule's index, or -1 when she is not there */
function gspLand(part, h, from, out, nrm) {
  if (BP.t === null || !char.visible || !BP.n) return -1; const i = BP.part.indexOf(part); if (i < 0) return -1;
  _gpA.fromArray(BP.a, i * 3); _gpB.fromArray(BP.b, i * 3); _gpD.subVectors(_gpB, _gpA); const l = _gpD.length() || 1e-6; _gpD.multiplyScalar(1 / l);
  _gpQ.copy(_gpA).addScaledVector(_gpD, l * h); nrm.subVectors(from, _gpQ); nrm.addScaledVector(_gpD, -nrm.dot(_gpD)); if (nrm.lengthSq() < 1e-8) nrm.set(0, 1, 0); nrm.normalize();
  out.copy(_gpQ).addScaledVector(nrm, BP.r[i]); return i;
}
/* a drop: from p0 at velocity v0, age a (s), radius r, life (<= 0.6 s). Dies on her (after `herAfter` s), at the wall (wall: [centre, tangent,
   radius] of the tube at its nozzle) or at the end of its life; it shrinks over its last 0.12 s and stretches along its speed */
function gspDrop(p0, v0, a, r, life, herAfter, W) {
  if (a < 0 || a > life || GSP.dUsed >= GSP_DN) return;
  _gpO.set(p0.x + v0.x * a, p0.y + v0.y * a - 4.9 * a * a, p0.z + v0.z * a);
  if (a > herAfter && BP.t !== null && bodySD(_gpO.x, _gpO.y, _gpO.z) < 0) return;
  // (it hit her somewhere on its way here: checked half-way too, so a fast drop does not pass through a limb)
  if (a > herAfter * 2 && BP.t !== null && bodySD(p0.x + v0.x * a * 0.5, p0.y + v0.y * a * 0.5 - 1.225 * a * a, p0.z + v0.z * a * 0.5) < 0) return;
  _gpE.subVectors(_gpO, W[0]); const ax = _gpE.dot(W[1]); _gpE.addScaledVector(W[1], -ax); if (_gpE.length() > W[2] - 0.004) return;
  _gpV.set(v0.x, v0.y - 9.8 * a, v0.z); const sp = _gpV.length() || 1e-6; _gpV.multiplyScalar(1 / sp);
  const rr = r * (1 - sm(life - 0.12, life, a)); if (rr < 0.0007) return;
  _gpQt.setFromUnitVectors(_gpY, _gpV); _gpM.compose(_gpO, _gpQt, _gpS.set(rr * 0.92, rr * (1 + Math.min(0.9, sp * 0.25)), rr * 0.92)); GSP.drops.setMatrixAt(GSP.dUsed++, _gpM);
}
/* a splash where it hits her: k petals flicking out round the normal and drooping, 0.4 s */
function gspSplash(p, nrm, ts, t, big, seed) {
  const a = t - ts; if (a < 0 || a > 0.4) return; const k = 5 + Math.round(2 * big);
  _gpW1.set(0, 1, 0).cross(nrm); if (_gpW1.lengthSq() < 1e-4) _gpW1.set(1, 0, 0); _gpW1.normalize(); _gpW2.crossVectors(nrm, _gpW1);
  for (let q = 0; q < k && GSP.pUsed < GSP_PN; q++) { const an = (q / k + 0.3 * hash(seed, q)) * Math.PI * 2, len = (0.02 + 0.025 * hash(seed, q + 9)) * big * sst(a / 0.1) * (1 - 0.5 * sm(0.2, 0.4, a)), droop = sm(0.05, 0.4, a);
    _gpK.copy(_gpW1).multiplyScalar(Math.cos(an)).addScaledVector(_gpW2, Math.sin(an)).addScaledVector(nrm, 0.9 - 1.4 * droop).addScaledVector(_gpY, -0.5 * droop).normalize();
    _gpQt.setFromUnitVectors(_gpY, _gpK); const w = 0.0045 * big * (1 - sm(0.25, 0.4, a));
    _gpO.copy(p).addScaledVector(_gpK, len * 0.5); _gpM.compose(_gpO, _gpQt, _gpS.set(w, Math.max(1e-4, len * 0.5), w * 0.6)); GSP.petals.setMatrixAt(GSP.pUsed++, _gpM); }
}
/* the runs down her: from the landing point on capsule ci, round it along gravity (re-hugged to its skin each step), beaded at the head */
const GSP_RC = new Float32Array(GSP_RNP * 3), GSP_RR = new Float32Array(GSP_RNP);
function gspRun(ci, p0, age, life, seed) {
  if (age <= 0 || GSP.rUsed >= GSP.runs.length) return; const hk = (c) => hash(seed, 70 + c);
  const spd = 0.08 + 0.1 * hk(1), len = Math.min(0.16 + 0.12 * hk(2), spd * age + 0.015), env = sm(0, 0.15, age) * (1 - sm(life - 0.8, life, age)); if (env <= 0) return;
  const rr = (0.0032 + 0.0026 * hk(3)) * (GSP_PS1 ? 1.4 : 1), step = len / (GSP_RNP - 1);
  _gpA.fromArray(BP.a, ci * 3); _gpB.fromArray(BP.b, ci * 3); _gpD.subVectors(_gpB, _gpA); const l = _gpD.length() || 1e-6; _gpD.multiplyScalar(1 / l); const R0 = BP.r[ci];
  _gpH.copy(p0).addScaledVector(_gpW1.set(hk(4) - 0.5, 0, hk(5) - 0.5), 0.03);   // (the three start a little apart round the landing point)
  let n = 0;
  for (let j = 0; j < GSP_RNP; j++) {
    // hug the capsule: back onto its skin (a film: half sunk)
    const h = clamp(_gpQ.subVectors(_gpH, _gpA).dot(_gpD), 0, l); _gpQ.copy(_gpA).addScaledVector(_gpD, h); _gpHn.subVectors(_gpH, _gpQ); const dl = _gpHn.length();
    if (dl < 1e-5) break; _gpHn.multiplyScalar(1 / dl); _gpH.copy(_gpQ).addScaledVector(_gpHn, R0 + rr * 0.25);
    const o = n * 3; GSP_RC[o] = _gpH.x; GSP_RC[o + 1] = _gpH.y; GSP_RC[o + 2] = _gpH.z;
    const f = j / (GSP_RNP - 1), bead = 1 + 0.3 * Math.max(0, Math.sin(f * 15 + seed - age * 3)) + 0.7 * sm(0.78, 1, f);
    GSP_RR[n++] = rr * lerp(1.3, 0.7, f) * bead * env;
    // on down: gravity along her skin (mostly round the limb, a little along it), wandering
    _gpV.set(0, -1, 0).addScaledVector(_gpHn, _gpHn.y); _gpV.addScaledVector(_gpD, -0.6 * _gpV.dot(_gpD));
    const g = _gpV.length(); if (g < 0.12) break; _gpV.multiplyScalar(1 / g);
    _gpW2.crossVectors(_gpHn, _gpV); _gpV.addScaledVector(_gpW2, 0.35 * Math.sin(f * (4 + 4 * hk(6)) + seed));
    _gpH.addScaledVector(_gpV.normalize(), step);
  }
  if (n < 3) return; GSP_RR[n - 1] *= 0.6; GSP_RR[0] *= 0.6;
  gspWrite(GSP.runs[GSP.rUsed++], GSP_RC, GSP_RR, n, null);
}
/* write a tube through C (n points) with radii Rr (and prof(i, angle) -> radial scale) */
function gspWrite(mesh, C, Rr, n, prof) {
  const g = mesh.geometry, P = g.attributes.position.array, NR = g.attributes.normal.array, np = mesh.userData.np, ns = mesh.userData.ns;
  let px = 0, py = 1, pz = 0;
  for (let i = 0; i < np; i++) {
    const ii = Math.min(i, n - 1), o = ii * 3, a = Math.max(0, ii - 1) * 3, b = Math.min(n - 1, ii + 1) * 3;
    let tx = C[b] - C[a], ty = C[b + 1] - C[a + 1], tz = C[b + 2] - C[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    if (i === 0) { if (Math.abs(ty) > 0.9) { px = 1; py = 0; pz = 0; } else { px = 0; py = 1; pz = 0; } }
    const d = px * tx + py * ty + pz * tz; px -= d * tx; py -= d * ty; pz -= d * tz; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;   // (transported: no twist)
    const bx = ty * pz - tz * py, by = tz * px - tx * pz, bz = tx * py - ty * px, r = i < n ? Rr[ii] : 0;
    for (let j = 0; j < ns; j++) { const th = j / ns * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = prof ? prof(ii, th) : 1, v = (i * ns + j) * 3;
      const nx = px * c + bx * s, ny = py * c + by * s, nz = pz * c + bz * s;
      P[v] = C[o] + nx * r * k; P[v + 1] = C[o + 1] + ny * r * k; P[v + 2] = C[o + 2] + nz * r * k; NR[v] = nx; NR[v + 1] = ny; NR[v + 2] = nz; } }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; mesh.visible = true;
}
const GSP_SC = new Float32Array((GSP_SEG + 1) * 3), GSP_SR = new Float32Array(GSP_SEG + 1), GSP_SS = new Float32Array(GSP_SEG + 1), GSP_W = [new V(), new V(), 0];
let gspPh = 0, gspX = 0;
const gspProf = (i, th) => { const x = GSP_SS[i]; return 1 + 0.2 * Math.sin(2 * th + 9 * x - 9 * gspPh + gspX) + 0.09 * Math.sin(3 * th - 6 * x + 7 * gspPh + 2 * gspX); };   // (an oval, twisting, wobbling section)
function gulSprayFrame(t) {
  if (!GUL_SPRAY) return; if (!GSP.built) gspBuild();
  const seen = gullet.visible && t > T_SQUEEZE - 0.5 && t < T_SPHINCTER + 0.5, pos = gullet.geometry.attributes.position.array, base = gullet.userData.base, C = gullet.userData.centers;
  GSP.dUsed = 0; GSP.pUsed = 0; GSP.rUsed = 0; for (const R of GSP.runs) R.visible = false;
  for (const N of GSP.list) {
    N.nod.visible = seen; N.str.visible = false; if (!seen) continue;
    // where the nodule sits: its wall vertex (CPU walls), or the ring's radius along the rest spoke (GPU walls)
    _gpC.copy(C[N.row]); const u = N.row / GUL_SEG;
    if (GPW.on) { _gpN.fromArray(base, N.vi * 3).sub(_gpC); const l = _gpN.length() || 1; _gpP.copy(_gpC).addScaledVector(_gpN, GUL_R * (1 - WR_C * gulSqueezeAt(t, N.m)) / l); }
    else _gpP.fromArray(pos, N.vi * 3);
    _gpN.subVectors(_gpC, _gpP); const rr = _gpN.length(); if (rr < 1e-4) { N.nod.visible = false; continue; } _gpN.multiplyScalar(1 / rr);   // inward
    _gpT.copy(gulletCurve.getTangentAt(clamp(u, 0, 1))); _gpX.copy(_gpT).addScaledVector(_gpN, -_gpT.dot(_gpN)).normalize(); _gpZ.crossVectors(_gpX, _gpN);
    GSP_W[0].copy(_gpC); GSP_W[1].copy(_gpT); GSP_W[2] = rr + 0.01;   // (the tube here, for the drops' wall test)
    // its squirts: the envelope (out, hold, let go) and where the stream is
    let e = 0, hd = 0, tl = 1, tc = 0, ei = -1;
    // (as the ring ARRIVES: by the time its middle is over the nozzle the wall there is clamped onto her and there is no room for a stream)
    for (let k = 0; k < GSP.ev.length; k++) { const [n, c] = GSP.ev[k]; if (GSP.list[n] !== N || t < c - 1.1 || t > c + 2.4) continue; tc = c; ei = k;
      e = sm(c - 1.05, c - 0.88, t) * (1 - sm(c - 0.2, c - 0.04, t)); hd = sm(c - 1.02, c - 0.72, t); tl = sm(c - 0.34, c - 0.08, t); }
    const sw = 1 + 0.22 * e + 0.05 * e * Math.sin(t * 19 + N.seed);   // it swells and twitches as it pumps
    _gpM.makeBasis(_gpX, _gpN, _gpZ).setPosition(_gpP.x + _gpN.x * 0.006, _gpP.y + _gpN.y * 0.006, _gpP.z + _gpN.z * 0.006);
    N.nod.matrixAutoUpdate = false; N.nod.matrix.copy(_gpM).scale(_gpU.set(sw, sw * (1 + 0.1 * e), sw)); N.nod.updateMatrixWorld(true);
    if (ei < 0) continue;
    N.tip.updateMatrixWorld(true); _gp0.set(0, 0.022, 0).applyMatrix4(N.tip.matrixWorld);
    if (gspCut(_gp0) > -0.01) continue;   // (its nozzle is cut away in this X-ray view: no jet out of nowhere)
    // where it lands on her
    const part = GUL_PERI ? GSP_PART_PERI[ei] : GSP_PART[ei] || "chestR", hh = 0.3 + 0.4 * hash(ei, 31), ci = gspLand(part, hh, _gp0, _gp2, _gpHn); if (ci < 0) continue;
    const L = _gp0.distanceTo(_gp2), reach = 1 - sm(GSP_REACH * 0.7, GSP_REACH, L), sd = ei * 3.1 + 0.7, big = (0.8 + 0.4 * hash(ei, 32)) * reach;
    const ta = tc - 0.82;   // (when its front reaches her: hd ramps c-1.02 .. c-0.72)
    // the runs down her and the splashes (after it lands; the runs outlive the stream)
    _gpLn.copy(_gpHn);
    if (reach > 0.05) { _gp1.copy(_gp2);
      for (let k = 0; k < GSP_RUNS; k++) gspRun(ci, _gp1, t - ta - 0.06 * k, 2.6 + 0.3 * hash(ei, 40 + k), sd * 5 + k);
      if (e > 0 && hd > tl) { gspSplash(_gp2, _gpLn, ta, t, big * 1.2, sd); for (let g = 1; g < 4; g++) gspSplash(_gp2, _gpLn, ta + g * 0.21 + 0.05 * hash(ei, 50 + g), t, big * 0.7, sd + g); } }
    if (reach <= 0 || t > tc + 0.6) continue;
    // the stream: from the nozzle's tip to her, a quadratic curve sagging down and bowing in toward the tube's middle
    _gp1.addVectors(_gp0, _gp2).multiplyScalar(0.5).addScaledVector(_gpN, 0.14 * L); _gp1.y -= 0.22 * L;
    const R0 = GSP_R * reach * (0.85 + 0.25 * N.sz) * (0.75 + 0.25 * e);
    const pt = (s, o) => { const a = 1 - s; return o.set(0, 0, 0).addScaledVector(_gp0, a * a).addScaledVector(_gp1, 2 * a * s).addScaledVector(_gp2, s * s); };
    const tan = (s, o) => o.copy(_gp1).sub(_gp0).multiplyScalar(2 * (1 - s)).addScaledVector(_gpE.copy(_gp2).sub(_gp1), 2 * s);   // (d/ds)
    const spd = L / 0.3;   // (it crosses in 0.3 s)
    gspPh = t; gspX = N.seed;
    if (e > 0 && hd > tl) for (let i = 0; i <= GSP_SEG; i++) {
      const f = i / GSP_SEG, s = tl + (hd - tl) * f, x = s * L, o = i * 3;                 // along it: from the tail (at the nozzle until it lets go) to the front
      pt(s, _gpA); tan(s, _gpD).normalize();
      _gpW1.crossVectors(_gpD, Math.abs(_gpD.y) < 0.9 ? _gpU.set(0, 1, 0) : _gpU.set(1, 0, 0)).normalize(); _gpW2.crossVectors(_gpD, _gpW1);
      const wob = 0.016 * 4 * s * (1 - s); _gpA.addScaledVector(_gpW1, wob * Math.sin(9 * s - 14 * t + N.seed)).addScaledVector(_gpW2, 0.6 * wob * Math.cos(7 * s - 11 * t + 2 * N.seed));
      GSP_SC[o] = _gpA.x; GSP_SC[o + 1] = _gpA.y; GSP_SC[o + 2] = _gpA.z; GSP_SS[i] = x;
      // glugs: slugs running down it at its speed, in pulses (the squeeze pumping), each its own size
      const slug = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (x - spd * 0.55 * (t - tc)) / 0.09 + N.seed), 2), pulse = 0.65 + 0.35 * Math.sin(2 * Math.PI * (3.2 * (t - tc) - 1.3 * x / L));
      // its front: a fat ragged head, then a short taper; its tail (as it lets go) necking into beads on a thinning thread
      const df = (hd - s) * L, front = sm(0, 0.022, df) * (1 + 0.35 * (1 - sm(0.01, 0.05, df)));
      const dt = tl > 0 ? (s - tl) * L : 1, neckW = tl > 0 ? 1 - sm(0.02, 0.13, dt) : 0, beads = Math.pow(Math.abs(Math.sin(Math.PI * x / 0.028 + 1.3 * t)), 0.7);
      const neck = lerp(1, (0.12 + 0.88 * beads) * (0.55 + 0.45 * sm(0, 0.12, dt)), neckW) * sm(0, 0.008, dt);
      GSP_SR[i] = R0 * (0.62 + 0.85 * slug * pulse) * front * neck;
    }
    if (e > 0 && hd > tl) gspWrite(N.str, GSP_SC, GSP_SR, GSP_SEG + 1, GSP_PS1 ? null : gspProf);
    // the drops (pure: each hashed from its spawn index, its path a function of its age)
    const key = ei * 1000;
    // off its edges where it glugs (during the hold)
    const RB = GSP_PS1 ? 16 : 30;
    for (let k = Math.max(0, Math.ceil((t - 0.55 - (tc - 0.95)) * RB)); k <= Math.floor((Math.min(t, tc - 0.12) - (tc - 0.95)) * RB); k++) {
      const te = tc - 0.95 + k / RB, a = t - te, s = 0.15 + 0.8 * hash(key + k, 1); if (hash(key + k, 2) < 0.35 || s > sm(tc - 1.02, tc - 0.72, te) || s < sm(tc - 0.34, tc - 0.08, te)) continue;
      pt(s, _gpO); tan(s, _gpV).normalize(); _gpW1.crossVectors(_gpV, _gpY); if (_gpW1.lengthSq() < 1e-4) _gpW1.set(1, 0, 0); _gpW1.normalize(); _gpW2.crossVectors(_gpV, _gpW1);
      const an = 6.283 * hash(key + k, 3); _gpK.copy(_gpW1).multiplyScalar(Math.cos(an)).addScaledVector(_gpW2, Math.sin(an));
      _gpDp.copy(_gpO).addScaledVector(_gpK, R0); _gpDv.copy(_gpV).multiplyScalar(spd * (0.35 + 0.3 * hash(key + k, 4))).addScaledVector(_gpK, 0.35 + 0.5 * hash(key + k, 5)); _gpDv.y += 0.2;
      gspDrop(_gpDp, _gpDv, a, R0 * (0.35 + 0.4 * hash(key + k, 6)), 0.3 + 0.25 * hash(key + k, 7), 0.05, GSP_W); }
    // off its front as it shoots out
    const RF = GSP_PS1 ? 30 : 60;
    for (let k = 0; k <= Math.floor(Math.min(0.28, t - (tc - 1.02)) * RF); k++) { const te = tc - 1.02 + k / RF, a = t - te; if (a > 0.6) continue;
      const s = sm(tc - 1.02, tc - 0.72, te + 0.02); pt(Math.min(1, s), _gpO); tan(Math.min(1, s), _gpV).normalize();
      _gpW1.crossVectors(_gpV, _gpY); if (_gpW1.lengthSq() < 1e-4) _gpW1.set(1, 0, 0); _gpW1.normalize(); _gpW2.crossVectors(_gpV, _gpW1);
      const an = 6.283 * hash(key + 500 + k, 8); _gpK.copy(_gpW1).multiplyScalar(Math.cos(an)).addScaledVector(_gpW2, Math.sin(an));
      _gpDv.copy(_gpV).multiplyScalar(spd * (0.55 + 0.3 * hash(key + 500 + k, 9))).addScaledVector(_gpK, 0.5 + 0.6 * hash(key + 500 + k, 10)); _gpDv.y += 0.15; _gpDp.copy(_gpO);
      gspDrop(_gpDp, _gpDv, a, R0 * (0.35 + 0.4 * hash(key + 500 + k, 11)), 0.28 + 0.2 * hash(key + 500 + k, 12), 0.04, GSP_W); }
    // the crown where it hits her: a burst as it arrives, then a few as long as it pours
    const RC = GSP_PS1 ? 12 : 22;
    for (let k = 0; k <= Math.floor((Math.min(t, tc - 0.2) - ta) * RC); k++) { if (k < 0) break; const burst = k < 7, te = ta + (burst ? k * 0.01 : (k - 6) / RC), a = t - te; if (a < 0 || a > 0.6) continue;
      _gpW1.set(0, 1, 0).cross(_gpLn); if (_gpW1.lengthSq() < 1e-4) _gpW1.set(1, 0, 0); _gpW1.normalize(); _gpW2.crossVectors(_gpLn, _gpW1);
      const an = 6.283 * hash(key + 800 + k, 13); _gpK.copy(_gpW1).multiplyScalar(Math.cos(an)).addScaledVector(_gpW2, Math.sin(an));
      _gpDv.copy(_gpK).multiplyScalar((0.5 + 0.6 * hash(key + 800 + k, 14)) * (burst ? 1.3 : 1)).addScaledVector(_gpLn, 0.45 + 0.5 * hash(key + 800 + k, 15)); _gpDv.y += 0.25;
      _gpDp.copy(_gp2).addScaledVector(_gpLn, 0.006);
      gspDrop(_gpDp, _gpDv, a, R0 * (0.28 + 0.3 * hash(key + 800 + k, 16)) * (burst ? 1.2 : 1), 0.32 + 0.18 * hash(key + 800 + k, 17), 0.1, GSP_W); }
    // the tail's last beads, falling as it lets go
    for (let k = 0; k < 4; k++) { const te = tc - 0.3 + 0.06 * k + 0.03 * hash(key + k, 18), a = t - te; if (a < 0 || a > 0.6) continue;
      const s = Math.max(tl, sm(tc - 0.34, tc - 0.08, te)); pt(s, _gpO); tan(s, _gpV).normalize();
      _gpDv.copy(_gpV).multiplyScalar(spd * (0.5 + 0.2 * hash(key + k, 19))); _gpDp.copy(_gpO);
      gspDrop(_gpDp, _gpDv, a, R0 * (0.55 + 0.25 * hash(key + k, 20)), 0.6, 0.06, GSP_W); }
  }
  // (unused instances parked)
  for (let q = GSP.dUsed; q < GSP_DN; q++) GSP.drops.setMatrixAt(q, _gpM.makeScale(0, 0, 0)); GSP.drops.instanceMatrix.needsUpdate = true; GSP.drops.visible = GSP.dUsed > 0;
  for (let q = GSP.pUsed; q < GSP_PN; q++) GSP.petals.setMatrixAt(q, _gpM.makeScale(0, 0, 0)); GSP.petals.instanceMatrix.needsUpdate = true; GSP.petals.visible = GSP.pUsed > 0;
}
/* the nozzle shot's lens (14_camera gspShots): nozzle 3 (4.35 m), from 0.4 m down the tube on the far side, easing in to 0.32 m; aimed between
   the nozzle and her legs coming down at it. Pure: the tube's rest frame and the nozzle's rest spoke */
function gspShotLens(t, t0) {
  const [m, col] = GSP_LIST[3], s = m / GUL_LEN, row = clamp(Math.round(s * GUL_SEG), 1, GUL_SEG - 1), j = Math.round(col * GUL_RAD) % GUL_RAD, C0 = gullet.userData.centers[row];
  const d = new V().fromArray(gullet.userData.base, (row * (GUL_RAD + 1) + j) * 3).sub(C0).normalize(), tn = gulletCurve.getTangentAt(clamp(s, 0, 1)), k = sm(t0, t0 + 0.93, t);
  const lens = tubePt(m + 0.8 - 0.08 * k).addScaledVector(d, -0.1).add(up(0.05)), look = tubePt(m - 0.04).addScaledVector(d, 0.21);
  return [gutSafe(lens, t), look];
}
try { window.__gsp = { GSP, SR: GSP_SR, SC: GSP_SC, on: GUL_SPRAY, build: () => { if (!GSP.built) gspBuild(); return GSP.ev; } }; } catch (e) {}   // (tools / probes)

/* ---------- (parent) a nozzle spits in her face ----------
   the user: "there needs to be at least one closeup where the nozzles spray her face". localStorage snaptrap-gulspray-face = on (default) | off.
   Its own beat, GSF_X (01_core) more of the false relief: the gullet lets up, she crawls back up it, and a nodule in the wall just ahead of
   her swells and spits a thin jet of the same murky acid into her face (GSF_T): it lands on her cheek under her eye; her head snaps aside,
   her eyes screwed shut, her ears back, her mouth shut (10_pose, FACE_HITS). It runs down her face. Then the slam. Creature horror: the
   spitter. The nozzle is fixed in the tube (GSF_K up it from where her hips are at GSF_T); the wall there from the CPU grid, or one texel
   of the GPU walls' radius. The shot "It spits in her face" (14_camera): across the jet, the nozzle on one side of frame, her face on the
   other. Pure in t */
const GSF_ON = GUL_SPRAY && GSF_X > 0, GSF_K = 0.62, GSF = { built: false, ok: false, lens: new V(), look: new V(), up: new V(), gi: -1, gj: 0, k: 0 };
if (GSF_ON) FACE_HITS.push([GSF_T + 0.03, 0.05, 1.2, { blink: 1, squint: 1, earsBack: 1 }]);
const GSF_NP = 33, GSF_C = new Float32Array(GSF_NP * 3), GSF_R = new Float32Array(GSF_NP), _gsfPx = new Float32Array(4), _gsfH = new V(), _gsfF = new V(), _gsfT = new V(), _gsfN = new V(), _gsfP = new V(), _gsfL = new V(), _gsfM = new V(), _gsfA = new V(), _gsfB = new V(), _gsfQ = new THREE.Quaternion(), _gsfX = new V(), _gsfZ = new V(), _gsfS = new V(), _gsfU = new V(), _gsfE = new V(), _gsfMx = new THREE.Matrix4();
function gsfGeom(t) {   // her face, the nozzle in the wall ahead of her, where it lands, the lens: false if she is not in the gullet
  if (!char.visible || !gullet.visible) return false; R.head.getWorldPosition(_gsfH); R.head.getWorldQuaternion(_gsfQ); _gsfF.set(0, 0, 1).applyQuaternion(_gsfQ).normalize(); _gsfX.set(1, 0, 0).applyQuaternion(_gsfQ); _gsfU.set(0, 1, 0).applyQuaternion(_gsfQ);
  { const m0 = herM(t); let mB = 0, dB = 1e9; for (let k = 0; k <= 30; k++) { const m = m0 - 1.7 + k * 0.06, d = gulletCurve.getPointAt(clamp(m / GUL_LEN, 0, 1), _gsfA).distanceToSquared(_gsfH); if (d < dB) { dB = d; mB = m; } } GSF.k = m0 - mB; }   // (probes: what GSF_K is measured from)
  const mN = herM(GSF_T) - GSF_K - 0.3, uN = clamp(mN / GUL_LEN, 0.01, 0.99), fr = tubeFrame(uN); gulletCurve.getPointAt(uN, _gsfA); _gsfT.copy(fr.tn); _gsfN.copy(fr.bn).multiplyScalar(-1);
  let rr = GUL_R * (1 - WR_C * gulSqueezeAt(t, mN));
  if (GPW.on) { if (GSF.gi < 0) { const C = GPW.cen, D = GPW.dir, RG = GPW.RG, CG = GPW.CG; let bd = 1e9; for (let I = 0; I < RG; I++) { const d = _gsfB.set(C[I * 4], C[I * 4 + 1], C[I * 4 + 2]).distanceToSquared(_gsfA); if (d < bd) { bd = d; GSF.gi = I; } }
      let bq = -2; for (let J = 0; J < CG - 1; J++) { const v = GSF.gi * CG + J, q = D[v * 4] * _gsfN.x + D[v * 4 + 1] * _gsfN.y + D[v * 4 + 2] * _gsfN.z; if (q > bq) { bq = q; GSF.gj = J; } } }
    const C = GPW.cen, D = GPW.dir, v = GSF.gi * GPW.CG + GSF.gj; _gsfA.set(C[GSF.gi * 4], C[GSF.gi * 4 + 1], C[GSF.gi * 4 + 2]); _gsfN.set(D[v * 4], D[v * 4 + 1], D[v * 4 + 2]).normalize();
    if (GPW.live && GPW.fin) { try { renderer.readRenderTargetPixels(GPW.fin, GSF.gj, GSF.gi, 1, 1, _gsfPx); if (_gsfPx[0] > 0.02 && _gsfPx[0] < 3) rr = _gsfPx[0]; } catch (e) {} }
    _gsfP.copy(_gsfA).addScaledVector(_gsfN, rr); }
  else { const pos = gullet.geometry.attributes.position.array, row = clamp(Math.round(uN * GUL_SEG), 1, GUL_SEG - 1); let best = -1e9; _gsfP.copy(_gsfA).addScaledVector(_gsfN, rr);
    for (let j = 0; j < GUL_RAD; j++) { _gsfB.fromArray(pos, (row * (GUL_RAD + 1) + j) * 3); const q = _gsfS.subVectors(_gsfB, _gsfA).normalize().dot(_gsfN); if (q > best) { best = q; _gsfP.copy(_gsfB); } } }
  _gsfS.subVectors(_gsfA, _gsfP).normalize();   // (inward, at the nozzle)
  _gsfL.copy(_gsfH).addScaledVector(_gsfF, 0.1).addScaledVector(_gsfX, 0.035).addScaledVector(_gsfU, 0.115);
  // the lens: across the jet, from up the tube, on the side her face is turned to
  _gsfM.copy(_gsfP).addScaledVector(_gsfS, 0.075); gulletCurve.getPointAt(clamp((herM(GSF_T) - GSF_K) / GUL_LEN, 0.01, 0.99), _gsfB).lerp(_gsfL, 0.35); GSF.look.copy(_gsfB).lerp(_gsfM, 0.5); _gsfB.sub(_gsfM).normalize();   // (the lens from fixed things: the tube at her head's station, the nozzle; a third of her own face's place, so her flinch barely moves it)
  _gsfE.copy(_gsfT).multiplyScalar(-1); _gsfZ.crossVectors(_gsfB, _gsfE); if (_gsfZ.lengthSq() < 1e-4) _gsfZ.copy(fr.gu); _gsfZ.normalize(); if (_gsfZ.dot(fr.gu) < 0) _gsfZ.multiplyScalar(-1);
  { const mL = herM(GSF_T) - GSF_K - 0.13, th = 0.15; let mf = mL - 1.2, q1 = gulSqueezeAt(t, mL - 0.05);   // (the slam's ring comes down the tube behind the lens: the lens keeps 0.22 m ahead of it, in toward her)
    for (let m = mL - 0.1; m > mL - 1.0; m -= 0.05) { const q0 = gulSqueezeAt(t, m); if (q0 > th && q1 <= th) { mf = m + 0.05 * (q0 - th) / Math.max(1e-6, q0 - q1); break; } q1 = q0; }
    const dd = clamp(mL - mf - 0.22, 0.04, 0.4); GSF.d = dd; GSF.lens.copy(GSF.look).addScaledVector(_gsfE, dd).addScaledVector(_gsfZ, 0.26 + 0.12 * (1 - dd / 0.4)).addScaledVector(_gsfS, 0.05); }   // (as it comes, the lens swings round beside her)
  GSF.up.subVectors(GSF.look, GSF.lens).normalize(); GSF.up.crossVectors(GSF.up, _gsfB).normalize(); if (GSF.up.dot(_gsfU) < 0) GSF.up.multiplyScalar(-1);
  return true; }
function gsfFrame(t) { if (!GSF_ON || !GSP.built) return;
  if (!GSF.built) { GSF.built = true; const nodMat = new THREE.MeshPhongMaterial({ color: 0x7a463c, specular: 0x2a1410, shininess: 70 }), tipMat = new THREE.MeshPhongMaterial({ color: 0x3e2c1a, specular: 0x2a2414, shininess: 50 }); for (const m of [nodMat, tipMat]) xrHook(m);
    const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = 0.85 + 0.28 * (0.5 + 0.5 * Math.sin(x * 4.7 + y * 3.1 + z * 5.3 + 2.2)) + 0.1 * Math.sin(x * 10 - z * 8); p.setXYZ(i, x * h * 1.3, Math.max(-0.2, y) * h * 0.66, z * h); } g.computeVertexNormals();
    const nod = new THREE.Group(), body = new THREE.Mesh(g, nodMat); body.scale.setScalar(0.055); nod.add(body); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.022, 0.05, 10, 1, true), tipMat); tip.position.y = 0.04; nod.add(tip);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.004, 6, 12), tipMat); lip.rotation.x = Math.PI / 2; lip.position.y = 0.025; tip.add(lip); nod.visible = false; nod.matrixAutoUpdate = false; noOutline.add(nod); GSF.nod = nod; GSF.tip = tip;
    GSF.str = gspTube(GSF_NP, GSP_SIDES, gspMat({ col: 0x272010, em: 0x060504, spec: 0x6e6244, sh: 70, op: 0.95, ps1: 0x150d06 })); }
  const a = t - GSF_T, on = escapeAt === null && a > -2.2 && a < 2.6 && gsfGeom(t); GSF.ok = on; GSF.nod.visible = on; GSF.str.visible = false; if (!on) return;
  const e = sm(-0.95, -0.35, a) * (1 - sm(0.5, 0.75, a)), hd = sm(-0.24, 0, a), tl = sm(0.42, 0.68, a), sw = 1 + 0.32 * e + 0.05 * e * Math.sin(t * 17);
  _gsfB.copy(_gsfL).sub(_gsfP); _gsfB.addScaledVector(_gsfS, -_gsfB.dot(_gsfS)).normalize(); _gsfZ.crossVectors(_gsfB, _gsfS);   // (its nozzle leans toward her)
  _gsfMx.makeBasis(_gsfB, _gsfS, _gsfZ).setPosition(_gsfP.x + _gsfS.x * 0.006, _gsfP.y + _gsfS.y * 0.006, _gsfP.z + _gsfS.z * 0.006); GSF.nod.matrix.copy(_gsfMx).scale(_gsfA.set(sw, sw * (1 + 0.12 * e), sw)); GSF.tip.rotation.z = -0.7; GSF.nod.updateMatrixWorld(true);
  _gsfM.set(0, 0.027, 0).applyMatrix4(GSF.tip.matrixWorld); if (gspCut(_gsfM) > -0.01) return;
  if (a > 0) { const ci = BP.part.indexOf("head"); if (ci >= 0) for (let k = 0; k < GSP_RUNS; k++) gspRun(ci, _gsfL, a - 0.07 * k, 2.3 + 0.2 * k, 611 + k);
    if (a < 0.9) for (let g = 0; g < 4; g++) gspSplash(_gsfL, _gsfF, GSF_T + g * 0.17, t, g ? 0.7 : 1.15, 620 + g); }
  if (!(hd > tl)) return; const L = _gsfM.distanceTo(_gsfL); _gsfA.addVectors(_gsfM, _gsfL).multiplyScalar(0.5).addScaledVector(_gsfS, 0.06 * L); _gsfA.y -= 0.08 * L;
  for (let i = 0; i < GSF_NP; i++) { const f = i / (GSF_NP - 1), s = tl + (hd - tl) * f, q = 1 - s, x = s * L, o = i * 3;
    _gsfB.set(0, 0, 0).addScaledVector(_gsfM, q * q).addScaledVector(_gsfA, 2 * q * s).addScaledVector(_gsfL, s * s); GSF_C[o] = _gsfB.x; GSF_C[o + 1] = _gsfB.y; GSF_C[o + 2] = _gsfB.z;
    const slug = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (x - 1.6 * a) / 0.085), 2), df = (hd - s) * L, front = sm(0, 0.02, df) * (1 + 0.35 * (1 - sm(0.01, 0.05, df))), dt = tl > 0 ? (s - tl) * L : 1, neck = tl > 0 ? lerp(0.25 + 0.75 * Math.pow(Math.abs(Math.sin(Math.PI * x / 0.03)), 0.7), 1, sm(0.02, 0.13, dt)) * sm(0, 0.008, dt) : 1;
    GSF_R[i] = 0.0092 * (0.62 + 0.8 * slug) * front * neck; }
  gspWrite(GSF.str, GSF_C, GSF_R, GSF_NP, null); }
try { window.__gsf = GSF; } catch (e) {}   // (probes)
