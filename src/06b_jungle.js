/* ---------- the jungle: broad-leaf plants, palms, big trees, hanging vines, ground clutter ----------
   Every plant type is one merged prototype drawn as an InstancedMesh; wind is a vertex-shader sway (envMat wind),
   so nothing is rebuilt per frame. Near instances (around the action) cast shadows, far ones don't. */
const MJ = {
  leaf: envMat({ color: 0xffffff, map: leafTex, vcol: true, side: THREE.DoubleSide, wind: 0.022 }),
  grass: envMat({ color: 0xffffff, vcol: true, side: THREE.DoubleSide, wind: 0.5 }),
  frond: envMat({ color: 0xffffff, vcol: true, side: THREE.DoubleSide, wind: 0.012 }),
  palm: envMat({ color: 0xe0d0c0, map: palmTex, low: 0.3 }),
  canopy: envMat({ color: 0xffffff, vcol: true, wind: 0.0015 }),
  vine: envMat({ color: 0xffffff, vcol: true, side: THREE.DoubleSide, wind: 0.03, hang: true }),
  clutter: envMat({ color: 0xffffff, vcol: true, side: THREE.DoubleSide }),
  pebble: envMat({ color: 0xa8a0a8, map: stoneTex, tri: 2.5, low: 0.0 }),
};
MJ.canopy.flatShading = true;
if (LOOK.ps1) ps1Jungle(); else {
  const r = rnd(733);
  const GREENS = [0x4e7a34, 0x5a8a3a, 0x3e6a30, 0x6a9640, 0x48703a, 0x7a9a48];
  const pick = (a) => a[(r() * a.length) | 0];
  // split a scatter into a near (shadow-casting) and far mesh
  const scatter2 = (geo, mat, items, opt = {}) => {
    const near = [], far = [];
    for (const it of items) (Math.hypot(it[0] - CLEAR_C.x, it[2] - CLEAR_C.z) < (opt.nearR || 9) ? near : far).push(it);
    if (near.length) scatter(geo, mat, near, { ...opt, cast: opt.cast !== false });
    if (far.length) scatter(geo, mat, far, { ...opt, cast: false });
  };
  const ringPick = (n, r0, r1, pad, filt) => { const out = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const a = r() * Math.PI * 2, rad = r0 + Math.sqrt(r()) * (r1 - r0), x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (envKeepOut(x, z, pad)) continue; if (filt && !filt(x, z)) continue; out.push([x, z]); } return out; };
  const inTempleView = (x, z) => { const p = new V(x - PIT.x, 0, z - PIT.z), f = p.dot(FWD), s = p.dot(side); return (f > 9 && s > -11 && s < 13) || (f > 5.5 && s > 3 && s < 15); };   // keep the temple and the face clear

  /* --- prototypes --- */
  const bananaGeo = (() => { const L = []; const n = 7;                    // big paddle leaves on long stalks (banana / elephant ear)
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + (k % 2) * 0.4, h = 0.25 + (k % 3) * 0.18, len = 1.1 + (k % 3) * 0.25;
      L.push({ geo: new THREE.CylinderGeometry(0.018, 0.03, h + 0.6, 4).translate(0, (h + 0.6) / 2, 0), m: mat4(0, 0, 0, -0.25, a, 0), color: 0x6a8a3a });
      L.push({ geo: leafGeo(0.55, len, 0.8, 0.2, 7), m: mat4(Math.sin(a) * 0.15, h + 0.55, Math.cos(a) * 0.15, -0.6 + (k % 2) * 0.25, a, 0), color: 0xffffff }); }
    return mergeGeos(L); })();
  const fernGeo = (() => { const L = []; for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; L.push({ geo: leafGeo(0.16, 0.75 + (k % 3) * 0.12, 1.0, 0.3, 6, "lance"), m: mat4(0, 0.02, 0, -0.7 - (k % 2) * 0.3, a, 0), color: 0xffffff }); } return mergeGeos(L); })();
  const bushGeo = (() => { const L = []; for (let k = 0; k < 26; k++) { const a = k * 2.4, el = 0.15 + (k % 5) * 0.12, rr = 0.25 + (k % 4) * 0.1; L.push({ geo: leafGeo(0.22, 0.42, 0.5, 0.2, 4), m: mat4(Math.sin(a) * rr, 0.2 + (k % 6) * 0.12, Math.cos(a) * rr, -el - 0.2, a, 0), color: k % 3 ? 0xffffff : 0xc8d8a0 }); } return mergeGeos(L); })();
  const tuftGeo = (() => { const pos = [], col = [], idx = []; for (let k = 0; k < 9; k++) { const a = k * 0.7 + (k % 3), h = 0.22 + (k % 4) * 0.08, lean = 0.08 + (k % 3) * 0.05, w = 0.025, ca = Math.cos(a), sa = Math.sin(a), b = pos.length / 3;
      pos.push(-w * ca, 0, w * sa, w * ca, 0, -w * sa, lean * sa, h, lean * ca); col.push(0.35, 0.45, 0.2, 0.35, 0.45, 0.2, 0.75, 0.85, 0.45); idx.push(b, b + 1, b + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals();
    for (let i = 0; i < g.attributes.normal.count; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);    // lit like the ground it grows from
    return g; })();
  const litterGeo = (() => { const g = new THREE.CircleGeometry(0.07, 5); g.rotateX(-Math.PI / 2); g.scale(1, 1, 0.45); return mergeGeos([{ geo: g, color: 0xffffff }]); })();
  const flowerGeo = (() => { const L = []; for (let k = 0; k < 5; k++) { const a = k * 1.256; L.push({ geo: new THREE.CircleGeometry(0.035, 4).rotateX(-Math.PI / 2 + 0.4), m: mat4(Math.sin(a) * 0.04, 0.16, Math.cos(a) * 0.04, 0, a, 0), color: 0xffffff }); }
    L.push({ geo: new THREE.CylinderGeometry(0.004, 0.006, 0.16, 3).translate(0, 0.08, 0), color: 0x4a6a2a }); return mergeGeos(L); })();
  const crownGeo = (() => { const L = []; for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2 + (k % 2) * 0.3; L.push({ geo: frondGeo(2.6 + (k % 3) * 0.4, 16, 0.75 + (k % 2) * 0.35), m: mat4(0, 0, 0, -0.35 + (k % 3) * 0.12, a, 0), color: k % 2 ? 0x6a9a3e : 0x58883a }); }
    L.push({ geo: new THREE.SphereGeometry(0.28, 6, 4), m: mat4(0, -0.1, 0), color: 0x6a5a3a }); return mergeGeos(L); })();
  const clumpGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position, q = rnd(91); for (let i = 0; i < p.count; i++) { const v = new V().fromBufferAttribute(p, i); const n = 0.82 + 0.3 * hash(Math.round(v.x * 7) * 13 + Math.round(v.y * 7) * 7 + Math.round(v.z * 7), 3); v.multiplyScalar(n); v.y *= 0.72; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const out = mergeGeos([{ geo: g }]); const c = out.attributes.color, P = out.attributes.position; for (let i = 0; i < c.count; i++) { const s = 0.6 + 0.4 * clamp((P.getY(i) + 0.7) / 1.4, 0, 1); c.setXYZ(i, s, s, s); } return out; })();
  const leafyGeo = (() => { const L = [{ geo: new THREE.IcosahedronGeometry(0.78, 1), color: 0x2a4a22 }]; const n = 46;     // a canopy clump: a dark core shingled with leaves
    for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, rr = Math.sqrt(1 - y * y), th = k * 2.39996; const d = new V(Math.cos(th) * rr, y * 0.75, Math.sin(th) * rr).normalize();
      const p = d.clone().multiplyScalar(0.62); L.push({ geo: leafGeo(0.62, 0.95, 0.6, 0.25, 4), m: mat4(p.x, p.y, p.z, -Math.asin(clamp(d.y - 0.35, -1, 1)), Math.atan2(d.x, d.z), 0), color: k % 3 ? 0xffffff : 0xd0e0b0 }); }
    return mergeGeos(L); })();
  const vineProto =(len, seed) => { const q = rnd(seed), L = []; const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(new V(0.15 * Math.sin(u * 4 + seed), -len * u, 0.12 * Math.cos(u * 3 + seed))); }
    const curve = new THREE.CatmullRomCurve3(pts); L.push({ geo: new THREE.TubeGeometry(curve, 10, 0.018, 4, false), color: 0x4a5a2a });
    for (let k = 0; k < len * 9; k++) { const u = q(), p = curve.getPointAt(u), a = q() * 6.3; L.push({ geo: leafGeo(0.09, 0.16, 0.3, 0.1, 2), m: mat4(p.x, p.y, p.z, 0.6 + q() * 0.6, a, 0), color: q() < 0.5 ? 0x6a9a40 : 0x4a7a32 }); }
    return mergeGeos(L); };

  /* --- the understory: big leaves at the edges, ferns, bushes --- */
  const ring = ringPick(150, 6.2, 16, 0.9, (x, z) => !inTempleView(x, z) || r() < 0.15);
  scatter2(bananaGeo, MJ.leaf, ring.slice(0, 60).map(([x, z]) => [x, 0, z, r() * 6, 0.9 + r() * 0.9, pick(GREENS)]), { colors: true, r: 0.9, cy: 0.7 });
  scatter2(fernGeo, MJ.leaf, ring.slice(60, 115).map(([x, z]) => [x, 0, z, r() * 6, 0.8 + r() * 0.7, pick(GREENS)]), { colors: true, r: 0.6, cy: 0.3 });
  scatter2(bushGeo, MJ.leaf, ring.slice(115).map(([x, z]) => [x, 0, z, r() * 6, 1.1 + r() * 1.2, pick(GREENS)]), { colors: true, r: 0.7, cy: 0.5 });
  // closer to the action: low ferns and young leaves (small, so they never hide her)
  const inner = ringPick(55, 4.2, 8, 0.6);
  scatter2(fernGeo, MJ.leaf, inner.map(([x, z]) => [x, 0, z, r() * 6, 0.55 + r() * 0.45, pick(GREENS)]), { colors: true, r: 0.5, cy: 0.25 });
  // plants on the ruin: ledges, the shrine roof, wall tops
  const plantersB = [], plantersF = [];
  for (const [x, y, z, s] of ENV_PLANTERS) { (r() < 0.55 ? plantersB : plantersF).push([x, y, z, r() * 6, s * (0.8 + r() * 0.6), pick(GREENS)]); }
  scatter2(bushGeo, MJ.leaf, plantersB, { colors: true, r: 0.6 }); scatter2(fernGeo, MJ.leaf, plantersF, { colors: true, r: 0.5 });

  /* --- ground clutter: grass tufts, leaf litter, pebbles, little pink flowers ---
     (kept out of the outline pass: hundreds of tiny silhouettes would turn the ink styles into noise) */
  const tufts = []; for (let i = 0; i < 1400 && tufts.length < 700; i++) { const a = r() * 6.3, rad = 2.0 + Math.pow(r(), 0.7) * 14, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; const p = new V(x, 0, z);
    if (p.distanceTo(PIT) < RIM + 2.4 || segD2(p, W_ENTRY, W1) < 0.55 || segD2(p, PIT, F.clone().addScaledVector(away, 1.2)) < 0.7 || segD2(p, W1, G1) < 0.6) continue;
    tufts.push([x, 0, z, r() * 6, 0.7 + r() * 0.9, [0x9ab86a, 0x88a858, 0xaab070, 0x7a9a50][i % 4]]); }
  scatter(tuftGeo, MJ.grass, tufts, { colors: true, r: 0.35, cy: 0.15, cast: false, parent: noOutline });
  const litter = []; for (let i = 0; i < 900 && litter.length < 420; i++) { const a = r() * 6.3, rad = 1.0 + r() * 13, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (new V(x, 0, z).distanceTo(PIT) < RIM + 2.3) continue;
    litter.push([x, 0.012 + r() * 0.01, z, r() * 6, 0.8 + r() * 0.9, [0x9a6a32, 0xb07a3a, 0x7a5a2a, 0x8a8a3a, 0x6a4a2a, 0xc09048][i % 6], (r() - 0.5) * 0.3, (r() - 0.5) * 0.3]); }
  scatter(litterGeo, MJ.clutter, litter, { colors: true, block: false, cast: false, parent: noOutline });
  const pebbles = []; for (let i = 0; i < 600 && pebbles.length < 180; i++) { const a = r() * 6.3, rad = 2.5 + r() * 12, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (envKeepOut(x, z, -0.6)) continue;
    pebbles.push([x, 0.01, z, r() * 6, 0.04 + r() * 0.09, null, r() * 3, r() * 3, (0.04 + r() * 0.09) * 0.6]); }
  scatter(new THREE.DodecahedronGeometry(1, 0), MJ.pebble, pebbles, { block: false, cast: false, parent: noOutline });
  const flowers = []; for (let i = 0; i < 400 && flowers.length < 90; i++) { const a = r() * 6.3, rad = 5 + r() * 10, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (envKeepOut(x, z, 0.2)) continue; flowers.push([x, 0, z, r() * 6, 0.8 + r() * 0.8, [0xe86a9a, 0xf0a0c0, 0xe8d070, 0xd85a7a][i % 4]]); }
  scatter(flowerGeo, MJ.grass, flowers, { colors: true, r: 0.2, cy: 0.1, cast: false, parent: noOutline });
  // moss mounds where stones meet earth
  const mounds = ringPick(40, 5, 14, 0.4).map(([x, z]) => [x, -0.05, z, r() * 6, 0.3 + r() * 0.5, pick([0x5a7a34, 0x4e6e30, 0x6a8a3a]), 0, 0, 0.12 + r() * 0.1]);
  scatter(clumpGeo, MJ.canopy, mounds, { colors: true, block: false, cast: false, parent: noOutline });

  /* --- palms: leaning ringed trunks, drooping crowns --- */
  const palms = [[at(10.5, -9.5), 9.5, 0.25], [at(14, 15.5), 11, -0.3], [at(4.5, 13.5), 8.5, 0.2], [at(-7.5, -10), 9, 0.35], [at(-13.5, 2.5), 10.5, -0.2], [at(-10.5, 13.5), 8, 0.3],
    [at(17, -13), 12, 0.15], [at(-2, -13.5), 10, -0.25], [at(-15, -6), 9, 0.25], [at(24, 10), 12.5, -0.1], [at(2, 17.5), 11, 0.2]];
  const trunks = [], crowns = [];
  for (const [p, h, lean] of palms) {
    if (envKeepOut(p.x, p.z, 0.4)) continue;
    const dir = CLEAR_C.clone().sub(p).setY(0).normalize(), pts = [];
    for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(p.clone().addScaledVector(dir, lean * h * u * u * 0.6).setY(h * u)); }
    const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 14, 0.2, 7, false);
    { const P = tube.attributes.position, U = tube.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, U.getY(i) * h * 0.8); }
    const pr = tube.attributes.position; for (let i = 0; i < pr.count; i++) { const y = pr.getY(i), u = y / h, k = 1.35 - 0.45 * u + 0.6 * Math.max(0, 1 - y * 2); const c = curve.getPointAt(clamp(u, 0, 1)); pr.setXYZ(i, c.x + (pr.getX(i) - c.x) * k, y, c.z + (pr.getZ(i) - c.z) * k); }
    tube.computeVertexNormals(); trunks.push({ geo: tube }); const top = pts[6];
    crowns.push([top.x, top.y, top.z, r() * 6, 0.9 + r() * 0.3, null]);
  }
  const trunkGeo = mergeGeos(trunks); const trunkMesh = new THREE.Mesh(trunkGeo, MJ.palm); trunkMesh.castShadow = true; trunkMesh.receiveShadow = true; scene.add(trunkMesh);
  scatter(crownGeo, MJ.frond, crowns, { block: false, cast: true });

  /* --- the big trees behind the palms: buttressed trunks, layered canopy clumps, a strangler fig on the wall --- */
  const treeTrunks = [], clumps = [];
  const trees = ringPick(26, 13, 22, 1.5, (x, z) => !inTempleView(x, z));
  trees.push([window.__envWall.x + 0.6, window.__envWall.z + 0.4]);
  for (const [x, z] of trees) {
    const h = 9 + r() * 6, rad = 0.35 + r() * 0.35;
    treeTrunks.push({ geo: new THREE.CylinderGeometry(rad * 0.7, rad, h, 9, 4, true), m: mat4(x, h / 2, z, (r() - 0.5) * 0.06, r() * 6, (r() - 0.5) * 0.06) });
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + r() * 0.6; treeTrunks.push({ geo: new THREE.ConeGeometry(0.9 + r() * 0.5, 1.6 + r() * 0.8, 3, 1, true), m: mat4(x + Math.sin(a) * rad * 0.5, 0.7, z + Math.cos(a) * rad * 0.5, 0, a, 0, 0.35, 1, 1.4) }); }
    for (let k = 0; k < 4; k++) clumps.push([x + (r() - 0.5) * 4, h - 1 + r() * 2.5, z + (r() - 0.5) * 4, r() * 6, 2.2 + r() * 1.8, pick([0x3e6a30, 0x4a7a36, 0x56803a, 0x34602a])]);
  }
  // the strangler: roots pouring over and through the broken wall
  { const w = window.__envWall, L = []; const q = rnd(77);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, pts = [];
      for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push(new V(w.x + 0.6 + Math.cos(a) * (0.3 + u * u * 2.6) + (q() - 0.5) * 0.2, 4.5 * (1 - u) + Math.sin(u * Math.PI) * 0.6, w.z + 0.4 + Math.sin(a) * (0.3 + u * u * 2.6) + (q() - 0.5) * 0.2)); }
      L.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.09 + q() * 0.06, 5, false) }); }
    const rootMesh = new THREE.Mesh(mergeGeos(L), M.bark); rootMesh.castShadow = rootMesh.receiveShadow = true; scene.add(rootMesh); }
  const ttMesh = new THREE.Mesh(mergeGeos(treeTrunks), M.bark); ttMesh.receiveShadow = true; scene.add(ttMesh);
  scatter(leafyGeo, MJ.leaf, clumps, { colors: true, block: false, cast: false });

  /* --- hanging vines: off the ruin's ledges and the canopy, swaying from the top --- */
  const vp = [vineProto(1, 1), vineProto(2.2, 2), vineProto(3.6, 3)];
  const vl = [[], [], []];
  for (const [x, y, z, len] of ENV_VINE_EDGES) { const k = len < 1.3 ? 0 : len < 2.6 ? 1 : 2; vl[k].push([x, y, z, r() * 6, len / [1, 2.2, 3.6][k] * (0.9 + r() * 0.2), pick(GREENS)]); }
  for (const c of clumps) for (let k = 0; k < 2; k++) { const len = 2 + r() * 4; vl[len < 2.6 ? 1 : 2].push([c[0] + (r() - 0.5) * 2.5, c[1] - 0.6, c[2] + (r() - 0.5) * 2.5, r() * 6, len / 3.6, pick(GREENS)]); }
  vl.forEach((items, k) => items.length && scatter(vp[k], MJ.vine, items, { colors: true, block: false, cast: false }));
}
