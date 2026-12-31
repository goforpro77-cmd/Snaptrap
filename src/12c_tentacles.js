/* ---------- the stomach's tentacles ----------
   Six muscular tentacles rooted in the stomach wall (roots named in 10b_stomach_pose.js, which also holds the beats, TNB). Each is a
   position-based rope: fixed 120 Hz steps from scene time, distance + bending constraints, a root that rides the wall, a tip that is
   flown along its strike, and (once it has a limb) its last points wound onto a helix round that limb, read from the rig each frame,
   the coil conforming to her body proxy (11b) and cinching tight; the free span stretches and contracts like muscle, slack to taut.
   Collisions: the stomach wall (the mesh as it is this frame, or the soft body's stoWallAt when it is there), her proxy capsules, the lens.
   The rings that are drawn are projected out of her and inside the wall last thing, so nothing drawn is through either.
   Each frame: drive all, step all ropes together (kept apart), project each one's rings, settle them (a spring after the projected place,
   clear of her and the wall again), separate the tentacles' rings, guard (thin / fold what is still not clear), build the meshes.
   Seek-safe: a jump in time relays every rope on its analytic line and pre-rolls it. LOOK.ps1: fewer points and sides, a small
   nearest-filtered texture, no sucker geometry.
   Hooked onto gutAnim (it runs right after it, so it sees this frame's walls and her final pose); nothing else needs to call it. */
/* round 16 (session "b16s"): the bold stomach. localStorage `snaptrap-bold-sto` = bold (default) | classic (v38.2 exactly). Bold: the
   tentacles are wet dark flesh (12d2 paints them), thicker, slower and heavier; one that has no limb to take or lash to make sinks back
   into the wall (TN_ACTIVE), so only the ones at work are out. Pure in t. */
/* (BOLD_STO itself is defined in 10b, which reads it first) */
/* (mob20, phone mode's lighter gut: the tentacles take ONE step a rendered frame, as long as the frame's own film time (two or more only when
   that is over 1/15 s; never over 1/15 s a step), not a fixed 120 a film second: at 10 fps that was 9 steps a frame, each with its length
   sweeps, and the slower the frame the more of them. The damping is per second (damp0 ^ (120 h)), the carried velocity is scaled by the
   ratio of this step to the last (Verlet with a varying step), the length sweeps are 32 for 64. Off: 120 Hz as before) */
let TN_H = PHONE.lite ? 1 / 60 : 1 / 120, tnHr = 1;
const TN_PS1 = LOOK.ps1, TN_IT = BOLD_STO ? 8 : 5, TN_ITC = BOLD_STO ? 5 : 4,   /* (TN_ITC: the iteration her contacts run in: classic the last) */ TN_RAD = TN_PS1 ? 5 : 9, TN_SUB = TN_PS1 ? 1 : 2, TN_GAP = TN_PS1 ? 0.009 : 0.006;
const tnTex = canvasTex(TN_PS1 ? 32 : 128, TN_PS1 ? 64 : 256, (g, w, h) => {
  // u: round the tentacle, the belly (suckers) in the middle; v: along it, tiling every 6 suckers
  const r = rnd(77), col = (x) => { const d = Math.abs(x / w - 0.5) * 2;                      // 0 belly .. 1 spine
    const a = [226, 172, 160], b = [158, 66, 78], c = [92, 30, 46], u = sm(0.3, 0.62, d), q = sm(0.6, 1, d);
    return `rgb(${Math.round(lerp(lerp(a[0], b[0], u), c[0], q))},${Math.round(lerp(lerp(a[1], b[1], u), c[1], q))},${Math.round(lerp(lerp(a[2], b[2], u), c[2], q))})`; };
  for (let x = 0; x < w; x++) { g.fillStyle = col(x + 0.5); g.fillRect(x, 0, 1, h); }
  for (let i = 0; i < (TN_PS1 ? 26 : 170); i++) {                                               // mottling on the back and flanks
    const side = r() < 0.5 ? 0 : 1, x = (side ? 0.68 + 0.32 * r() : 0.32 * r()) * w, y = r() * h, rr = (0.012 + 0.03 * r()) * w * (TN_PS1 ? 2 : 1);
    g.fillStyle = r() < 0.7 ? "rgba(52,12,28,0.5)" : "rgba(214,120,118,0.45)"; tileBlot(g, w, h, x, y, rr, rr * (0.6 + 0.8 * r()), r() * 3);
  }
  const rows = 6;
  for (let k = 0; k < rows; k++) {                                                             // ridges across the back, a crease between suckers
    const y = (k + 0.5) / rows * h; g.fillStyle = "rgba(40,8,20,0.5)"; g.fillRect(0, Math.round(y), w * 0.3, Math.max(1, h / 128)); g.fillRect(w * 0.7, Math.round(y), w * 0.3, Math.max(1, h / 128));
    g.fillStyle = "rgba(236,150,140,0.35)"; g.fillRect(0, Math.round(y) + Math.max(1, h / 128), w * 0.3, Math.max(1, h / 128)); g.fillRect(w * 0.7, Math.round(y) + Math.max(1, h / 128), w * 0.3, Math.max(1, h / 128));
  }
  for (let k = 0; k < rows; k++) for (const sx of [0.41, 0.59]) {                              // two rows of suckers: pale rim, dark cup
    const x = sx * w, y = (k + (sx < 0.5 ? 0 : 0.5)) / rows * h, rr = w * 0.07;
    g.fillStyle = "#f6dccc"; tileBlot(g, w, h, x, y, rr, rr * 1.15, 0); g.fillStyle = "#8a3442"; tileBlot(g, w, h, x, y, rr * 0.55, rr * 0.62, 0); g.fillStyle = "#3c0e1c"; tileBlot(g, w, h, x, y, rr * 0.25, rr * 0.28, 0);
  }
});
if (TN_PS1) { tnTex.magFilter = tnTex.minFilter = THREE.NearestFilter; tnTex.generateMipmaps = false; tnTex.anisotropy = 1; }
/* (parent, the user's note 7, 72.19 s: "texture for these tentacles is like... inverted?? fix!"; localStorage snaptrap-tn-cap = on (default) | off)
   a tentacle whose frame turns over along its length was drawn inside-out there: its near side culled, the inside of its far side showing.
   Both sides are drawn (the renderer turns the normal on the side that faces away) */
const TN_2S = (() => { try { return localStorage.getItem("snaptrap-tn-cap") !== "off"; } catch (e) { return true; } })();
const tnMat = TN_PS1 ? new THREE.MeshLambertMaterial({ map: tnTex, emissive: 0x260c10 })
  : new THREE.MeshPhongMaterial({ map: tnTex, specular: 0xb08a84, shininess: 130, emissive: 0x1c0709 });     // wet: a hard, bright highlight
/* sph18 r20 (localStorage `snaptrap-tentpith` = on (default) | off), fix18/qa19: at the stab the severed tentacle's cut face read as a
   detached pale blob below the stump: it was placed on the rope's own point while the tube is drawn through the guarded rings (up to
   several cm away), and it was khaki-pale. Now each cap sits on the drawn tube's last ring, along its last segment, at its drawn radius,
   and is dark wet flesh */
const TN_PITH = (() => { try { return localStorage.getItem("snaptrap-tentpith") !== "off"; } catch (e) { return true; } })();
const tnPithMat = TN_PITH ? new THREE.MeshPhongMaterial({ color: 0x5a1a1c, emissive: 0x1c0507, specular: 0x6a3a3a, shininess: 40, side: THREE.DoubleSide })
  : new THREE.MeshLambertMaterial({ color: 0xe6dc9a, emissive: 0x3a3410, side: THREE.DoubleSide });
const tnGroup = new THREE.Group(); tnGroup.visible = false; scene.add(tnGroup);
const TN_SPEC = [
  { key: "A", n: 30, wn: 13, len: 1.9, r0: 0.06, hand: 1 }, { key: "B", n: 30, wn: 13, len: 1.9, r0: 0.06, hand: -1 },
  { key: "C", n: 26, wn: 0, len: 1.25, r0: 0.054, hand: 1 }, { key: "W", n: 38, wn: 21, len: 3.0, r0: 0.07, hand: 1 },
  { key: "L1", n: 32, wn: 15, len: 2.15, r0: 0.055, hand: 1 }, { key: "L2", n: 32, wn: 15, len: 2.15, r0: 0.055, hand: -1 },].map((s) => !STO_BIG ? s : { ...s, n: Math.round(s.n * 1.25), len: s.len * 1.25 });   // (big chamber, 01 STO_BIG: their roots ~0.5 m further from her: +25% length and points, the wrap (wn) as it was)
function tnMesh(nPts) {
  const NR = (nPts - 1) * TN_SUB + 1, nv = NR * (TN_RAD + 1), g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  for (let j = 0; j < NR - 1; j++) for (let a = 0; a < TN_RAD; a++) { const p = j * (TN_RAD + 1) + a, q = p + TN_RAD + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  g.setIndex(idx);
  if (TN_2S) tnMat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, tnMat); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.userData.NR = NR; tnGroup.add(m); return m;
}
const TN_CUT_BACK = TN_PS1 ? 6 : 9;                                           // C is cut this many points back from its tip
const tents = TN_SPEC.map((s, i) => {
  const n = TN_PS1 ? Math.round(s.n * 0.7) : s.n, wn = TN_PS1 ? Math.round(s.wn * 0.7) : s.wn;
  const T = { key: s.key, i, n, wn, len: s.len, r0: s.r0, hand: s.hand, p: new Float32Array(n * 3), o: new Float32Array(n * 3), tg: new Float32Array(n * 3), tg0: new Float32Array(n * 3), inw: new Float32Array(n * 3),
    pin: new Float32Array(n), pinPrev: new Float32Array(n), rest0: new Float32Array(n), rest: new Float32Array(n), u: new Float32Array(n), rk: new Float32Array(n), anchor: new V(), anchor0: new V(), nIn: new V(), dir: TN_DIR[s.key],
    on: false, kc: -1, cutNow: false, scale: 1, grow: 0, mesh: tnMesh(n), mesh2: null, D: null, rings: null };
  let sum = 0; for (let k = 0; k < n - 1; k++) { T.rest0[k] = lerp(1.5, 0.62, k / (n - 2)); sum += T.rest0[k]; }
  let acc = 0; for (let k = 0; k < n - 1; k++) { T.rest0[k] *= s.len / sum; T.u[k] = acc / s.len; acc += T.rest0[k]; } T.u[n - 1] = 1;
  const NR = (n - 1) * TN_SUB + 1; T.rings = { c: new Float32Array(NR * 3), r: new Float32Array(NR), w: new Float32Array(NR), n: 0, root: true };
  if (s.key === "C") { T.kc = n - 1 - TN_CUT_BACK; T.mesh2 = tnMesh(TN_CUT_BACK); T.rings2 = { c: new Float32Array(T.mesh2.userData.NR * 3), r: new Float32Array(T.mesh2.userData.NR), w: new Float32Array(T.mesh2.userData.NR), n: 0 };
    T.caps = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, TN_PS1 ? 5 : 10), tnPithMat); m.frustumCulled = false; tnGroup.add(m); return m; }); }
  return T;
});
if (BOLD_STO) for (const T of tents) T.r0 *= T.key === "W" ? 1.1 : 1.3;   // (W, the waist, less: thicker it crossed the lens's line to her face at 64.9)                            // (bold: thicker, heavier muscle)
/* round 22 (ev19), SEEKFIX: a rope laid afresh starts from what it was when the page opened, not from its last visit (its stretch, its wind, its eased rings): arrays zeroed or put
   back, fields it has gathered since dropped. In a straight play the first lay finds just that, so the film is the same */
const TN_INIT = tents.map((T) => [T, T.rings, T.rings2].filter(Boolean).map((o) => [o, new Map(Object.entries(o).map(([k, v]) => [k, ArrayBuffer.isView(v) || v instanceof V ? v.clone ? v.clone() : v.slice() : v]))]));
function tnForget() {
  for (const L of TN_INIT) for (const [o, M] of L) { for (const k of Object.keys(o)) if (!M.has(k)) delete o[k];
    for (const [k, v] of M) { const c = o[k]; if (ArrayBuffer.isView(v)) { if (c.length === v.length) c.set(v); else o[k] = v.slice(); } else if (v instanceof V) c.copy(v); else o[k] = v; } } }
const tnByKey = {}; tents.forEach((T) => { tnByKey[T.key] = T; });
{ // static uvs: u round (belly at 0.5), v along the rest length
  for (const T of tents) for (const [mesh, k0] of [[T.mesh, 0], [T.mesh2, T.kc + 1]]) { if (!mesh) continue; const uv = mesh.geometry.attributes.uv.array, NR = mesh.userData.NR;
    for (let j = 0; j < NR; j++) { const f = j / TN_SUB, k = Math.min(k0 + Math.floor(f), T.n - 1), k2 = Math.min(k + 1, T.n - 1), uu = lerp(T.u[k], T.u[k2], f - Math.floor(f));
      for (let a = 0; a <= TN_RAD; a++) { const q = (j * (TN_RAD + 1) + a) * 2; uv[q] = a / TN_RAD; uv[q + 1] = uu * T.len / 0.3; } } }
}
// suckers standing proud along the belly of the free span (detailed models only), sap spurting from the cut
const TN_SUCK = TN_PS1 ? 0 : tents.reduce((a, T) => a + T.n, 0);
const tnSuckers = TN_SUCK ? new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshPhongMaterial({ color: 0xf0cfc2, specular: 0xa08080, shininess: 90, emissive: 0x1a0808 }), TN_SUCK) : null;
if (tnSuckers) { tnSuckers.frustumCulled = false; tnGroup.add(tnSuckers); }
const TN_SAP = 44, tnSapPos = new Float32Array(TN_SAP * 3).fill(PARK_Y), tnSapGeo = new THREE.BufferGeometry(); tnSapGeo.setAttribute("position", new THREE.BufferAttribute(tnSapPos, 3));
const tnSap = new THREE.Points(tnSapGeo, new THREE.PointsMaterial({ color: SPW_AMBER ? 0xc08a30 : 0xdfe676, size: 3, sizeAttenuation: false })); tnSap.frustumCulled = false; tnSap.visible = false; noOutline.add(tnSap);

/* ---- the wall: where it is along a ray from the chamber's centre ---- */
const TNW = new Float32Array((STO_W + 1) * (STO_H + 1)); let tnWallOK = false, tnT = 0;
const _tw = new V(), _tw2 = new V(), _tv = new V(), _tv2 = new V(), _tv3 = new V(), _tv4 = new V();
/* the wall as it is drawn: the stomach mesh's triangles this frame (STO-relative world space) with their unit normals into the chamber, and
   which triangles each grid cell has. A point's clearance is its distance to the nearest of the triangles round its bearing (3 x 3
   cells), signed by that triangle's side: a true distance, so it holds where the flesh bulges in round her and in the folds. */
/* (lab18) wall vertices folded deep into the chamber (the cardia's lip, drawn in round her at the pounding, 75.95 on v40.23: its fold hung
   0.26 m from the centre, rows away from the bearing of the tentacle beside it, so the quick test below said "clear"): listed each frame, and a
   point that comes near one also tests the triangles round it */
const TN_DEEP = 0.55, TN_DEEP_MAX = 256;
const TNP = { nd: 0, deep: null, cell: null, n: 0, pl: null, v: null, idx: null, bs: null, st: null, frame: 1, flip: 0 };
function tnWallPlanes() {
  const g = stomach.geometry, idx = g.index.array, a = g.attributes.position.array, sc = stomach.scale, nt = idx.length / 3, cols = STO_W + 1;
  if (!TNP.cell || TNP.n !== nt) {                                           // once: the triangles of each cell (row, col of its least corner; the seam column wraps)
    TNP.n = nt; TNP.idx = idx; TNP.pl = new Float32Array(nt * 4); TNP.bs = new Float32Array(nt * 4); TNP.st = new Int32Array(nt); TNP.flip = 0; TNP.v = new Float32Array(a.length); TNP.cell = new Int32Array(STO_W * STO_H * 2).fill(-1);
    for (let f = 0; f < nt; f++) { let r = 1e9, c = 1e9; for (let k = 0; k < 3; k++) { const v = idx[f * 3 + k]; r = Math.min(r, Math.floor(v / cols)); c = Math.min(c, v % cols); }
      if (r >= STO_H || c >= STO_W) continue; const q = (r * STO_W + c) * 2; if (TNP.cell[q] < 0) TNP.cell[q] = f; else TNP.cell[q + 1] = f; }
  }
  const WV = TNP.v, dthr = TN_DEEP * Math.min(STO_R.x, STO_R.y, STO_R.z); TNP.nd = 0; if (!TNP.deep) TNP.deep = new Int32Array(TN_DEEP_MAX);
  for (let i = 0; i < a.length; i += 3) { WV[i] = a[i] * sc.x; WV[i + 1] = a[i + 1] * sc.y; WV[i + 2] = a[i + 2] * sc.z;
    if (TNP.nd < TN_DEEP_MAX && WV[i] * WV[i] + WV[i + 1] * WV[i + 1] + WV[i + 2] * WV[i + 2] < dthr * dthr) TNP.deep[TNP.nd++] = i / 3; }
  tnDeepHash();
  TNP.frame++;                                                               // (each triangle's plane and bounding sphere are worked out when first asked for this frame)
  if (!TNP.flip) { let vote = 0; for (let f = 0; f < nt; f += 3) { tnTriPrep(f); if (TNP.pl[f * 4 + 3] < 1e8) vote += TNP.pl[f * 4 + 3] > 0 ? 1 : -1; }   // the winding is consistent: which way it faces is settled once, by a vote (the centre is inside)
    TNP.flip = vote < 0 ? -1 : 1; TNP.frame++; }
}
function tnTriPrep(f) {
  const WV = TNP.v, idx = TNP.idx, PL = TNP.pl, BS = TNP.bs, i = idx[f * 3] * 3, j = idx[f * 3 + 1] * 3, k = idx[f * 3 + 2] * 3, sg = TNP.flip || 1; TNP.st[f] = TNP.frame;
  const ax = WV[i], ay = WV[i + 1], az = WV[i + 2], e1x = WV[j] - ax, e1y = WV[j + 1] - ay, e1z = WV[j + 2] - az, e2x = WV[k] - ax, e2y = WV[k + 1] - ay, e2z = WV[k + 2] - az;
  let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
  const gx = ax + (e1x + e2x) / 3, gy = ay + (e1y + e2y) / 3, gz = az + (e1z + e2z) / 3, ra = (gx - ax) ** 2 + (gy - ay) ** 2 + (gz - az) ** 2, rb = (gx - WV[j]) ** 2 + (gy - WV[j + 1]) ** 2 + (gz - WV[j + 2]) ** 2, rc = (gx - WV[k]) ** 2 + (gy - WV[k + 1]) ** 2 + (gz - WV[k + 2]) ** 2;
  BS[f * 4] = gx; BS[f * 4 + 1] = gy; BS[f * 4 + 2] = gz; BS[f * 4 + 3] = Math.sqrt(Math.max(ra, rb, rc));   // its bounding sphere
  if (l < 1e-12) { PL[f * 4 + 3] = 1e9; return; }                            // (a degenerate triangle at a pole)
  nx *= sg / l; ny *= sg / l; nz *= sg / l; PL[f * 4] = nx; PL[f * 4 + 1] = ny; PL[f * 4 + 2] = nz; PL[f * 4 + 3] = -(nx * ax + ny * ay + nz * az);
}
const tnWN = { x: 0, y: 0, z: 0 }, tnCQ = { x: 0, y: 0, z: 0 };
function tnTriClosest(px, py, pz, WV, a, b, c) {                             // Ericson, Real-Time Collision Detection 5.1.5; the closest point into tnCQ
  const ax = WV[a], ay = WV[a + 1], az = WV[a + 2], bx = WV[b], by = WV[b + 1], bz = WV[b + 2], cx = WV[c], cy = WV[c + 1], cz = WV[c + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { tnCQ.x = ax; tnCQ.y = ay; tnCQ.z = az; return; }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { tnCQ.x = bx; tnCQ.y = by; tnCQ.z = bz; return; }
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); tnCQ.x = ax + abx * v; tnCQ.y = ay + aby * v; tnCQ.z = az + abz * v; return; }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { tnCQ.x = cx; tnCQ.y = cy; tnCQ.z = cz; return; }
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); tnCQ.x = ax + acx * w; tnCQ.y = ay + acy * w; tnCQ.z = az + acz * w; return; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); tnCQ.x = bx + (cx - bx) * w; tnCQ.y = by + (cy - by) * w; tnCQ.z = bz + (cz - bz) * w; return; }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; tnCQ.x = ax + abx * v + acx * w; tnCQ.y = ay + aby * v + acy * w; tnCQ.z = az + abz * v + acz * w;
}
const tnQ = { x: 0, y: 0, z: 0, best: 1e9, s: 1 };
function tnTri(f) {                                                          // one triangle of the query in tnQ: skipped if its bounding sphere is farther than the best so far
  if (TNP.st[f] !== TNP.frame) tnTriPrep(f);
  const PL = TNP.pl, BS = TNP.bs, I = TNP.idx, o = f * 4, x = tnQ.x, y = tnQ.y, z = tnQ.z; if (PL[o + 3] > 1e8) return;
  const gx = x - BS[o], gy = y - BS[o + 1], gz = z - BS[o + 2], lim = tnQ.best + BS[o + 3]; if (gx * gx + gy * gy + gz * gz >= lim * lim) return;
  tnTriClosest(x, y, z, TNP.v, I[f * 3] * 3, I[f * 3 + 1] * 3, I[f * 3 + 2] * 3); const ex = x - tnCQ.x, ey = y - tnCQ.y, ez = z - tnCQ.z, dd = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (dd >= tnQ.best) return;
  const d = PL[o] * x + PL[o + 1] * y + PL[o + 2] * z + PL[o + 3], sg = d >= 0 ? 1 : -1; tnQ.best = dd; tnQ.s = sg;
  if (dd > 1e-6) { tnWN.x = ex / dd * sg; tnWN.y = ey / dd * sg; tnWN.z = ez / dd * sg; } else { tnWN.x = PL[o]; tnWN.y = PL[o + 1]; tnWN.z = PL[o + 2]; }
}
/* clearance of the point (STO-relative) from the drawn wall (negative: through it); the direction to move it to gain clearance into tnWN.
   `enough`: any answer at or above this is as good as another (a point well clear costs only the plane tests) */
/* (perf) the deep vertices bucketed in 0.3 m cells (rebuilt each frame with the list), so a query visits the buckets round it, not all of them */
const TDH = { head: new Int32Array(1024), next: new Int32Array(TN_DEEP_MAX), key: new Int32Array(TN_DEEP_MAX), cand: new Int32Array(TN_DEEP_MAX), seen: new Int32Array(STO_W * STO_H), stamp: 0 }, TDH_S = 0.3;
const tdhKey = (ix, iy, iz) => ((ix + 64) & 127) * 16384 + ((iy + 64) & 127) * 128 + ((iz + 64) & 127), tdhSlot = (k) => (Math.imul(k, 0x9E3779B1) >>> 22) & 1023;
function tnDeepHash() {
  const WV = TNP.v, D = TNP.deep, H = TDH.head; H.fill(-1);
  for (let k = 0; k < TNP.nd; k++) { const i = D[k] * 3, key = tdhKey(Math.floor(WV[i] / TDH_S), Math.floor(WV[i + 1] / TDH_S), Math.floor(WV[i + 2] / TDH_S)), sl = tdhSlot(key); TDH.key[k] = key; TDH.next[k] = H[sl]; H[sl] = k; }
}
function tnDeepGather(x, y, z, rad) {                                       // the deep vertices within rad of the point, in the list's own order
  if (!TNP.nd) return 0;
  const WV = TNP.v, D = TNP.deep, H = TDH.head, C = TDH.cand, r2 = rad * rad, n = Math.ceil(rad / TDH_S), cx = Math.floor(x / TDH_S), cy = Math.floor(y / TDH_S), cz = Math.floor(z / TDH_S); let m = 0;
  for (let ix = cx - n; ix <= cx + n; ix++) for (let iy = cy - n; iy <= cy + n; iy++) for (let iz = cz - n; iz <= cz + n; iz++) { const key = tdhKey(ix, iy, iz);
    for (let k = H[tdhSlot(key)]; k >= 0; k = TDH.next[k]) { if (TDH.key[k] !== key) continue; const i = D[k] * 3, dx = x - WV[i], dy = y - WV[i + 1], dz = z - WV[i + 2]; if (dx * dx + dy * dy + dz * dz <= r2) C[m++] = k; } }
  if (m > 1) C.subarray(0, m).sort();
  return m;
}
function tnDeepNear(x, y, z, reach) {                                       // a deep-folded wall vertex within reach (+10 cm for its triangles' size)
  if (!TNP.nd) return false;
  const WV = TNP.v, D = TNP.deep, H = TDH.head, rad = reach + 0.1, r2 = rad * rad, n = Math.ceil(rad / TDH_S), cx = Math.floor(x / TDH_S), cy = Math.floor(y / TDH_S), cz = Math.floor(z / TDH_S);
  for (let ix = cx - n; ix <= cx + n; ix++) for (let iy = cy - n; iy <= cy + n; iy++) for (let iz = cz - n; iz <= cz + n; iz++) { const key = tdhKey(ix, iy, iz);
    for (let k = H[tdhSlot(key)]; k >= 0; k = TDH.next[k]) { if (TDH.key[k] !== key) continue; const i = D[k] * 3, dx = x - WV[i], dy = y - WV[i + 1], dz = z - WV[i + 2]; if (dx * dx + dy * dy + dz * dz < r2) return true; } }
  return false;
}
function tnDeepTris(x, y, z) {                                              // the triangles round each deep vertex within 0.3 m (each cell once)
  const m = tnDeepGather(x, y, z, 0.3); if (!m) return;
  const D = TNP.deep, CL = TNP.cell, cols = STO_W + 1, C = TDH.cand, SN = TDH.seen, st = ++TDH.stamp;
  for (let j = 0; j < m; j++) { const v = D[C[j]], r0 = Math.floor(v / cols), c0 = v % cols;
    for (let r = Math.max(0, r0 - 1); r <= Math.min(STO_H - 1, r0); r++) for (let c1 = c0 - 1; c1 <= c0; c1++) { const c = ((c1 % STO_W) + STO_W) % STO_W, cell = r * STO_W + c; if (SN[cell] === st) continue; SN[cell] = st;
      const q = cell * 2; if (CL[q] >= 0) tnTri(CL[q]); if (CL[q + 1] >= 0) tnTri(CL[q + 1]); } }
}
function tnWallClear(x, y, z, enough, wide) {
  const sc = stomach.scale; let qx = x / sc.x, qy = y / sc.y, qz = z / sc.z; const l = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-9; qy /= l;
  let fu = Math.atan2(qz, -qx) / (2 * Math.PI); if (fu < 0) fu += 1;
  const iv = Math.min(STO_H - 1, Math.floor(Math.acos(qy < -1 ? -1 : qy > 1 ? 1 : qy) / Math.PI * STO_H)), iu = Math.min(STO_W - 1, Math.floor(fu * STO_W)), CL = TNP.cell;
  { // well short of the wall on its own ray and the rays round it: no need to look at triangles (the planes and triangles are for the last 10 cm)
    const rho = Math.sqrt(x * x + y * y + z * z), wr = rho / l; let kmin = 1e9;   // wr: world length of a unit-sphere radius along this ray
    for (let r = Math.max(0, iv - 1); r <= Math.min(STO_H, iv + 2); r++) for (let c = iu - 1; c <= iu + 2; c++) { const v = TNW[r * (STO_W + 1) + (c < 0 ? c + STO_W : c > STO_W ? c - STO_W : c)]; if (v < kmin) kmin = v; }
    const quick = (kmin - l) * wr; if (quick > enough + 0.05 && !tnDeepNear(x, y, z, enough + 0.05)) return quick; }
  const sn = Math.max(0.15, Math.sqrt(1 - qy * qy)), pole = iv < 2 || iv > STO_H - 3;   // columns crowd toward the poles: as many more as cover the same ground; right round at a pole
  tnQ.x = x; tnQ.y = y; tnQ.z = z; tnQ.best = 1e9; tnQ.s = 1;
  tnDeepTris(x, y, z);
  { const q = (iv * STO_W + iu) * 2; if (CL[q] >= 0) tnTri(CL[q]); if (CL[q + 1] >= 0) tnTri(CL[q + 1]); }   // the cell on its own bearing first: a good bound for the rest
  for (let RH = 1; RH <= 2; RH++) {                                        // the cells round it; one ring of cells farther only if nothing nearer than those reach was found
    const cw = pole ? STO_W >> 1 : Math.min(STO_W >> 1, Math.ceil(RH / sn)), cin = RH === 1 ? 0 : pole ? STO_W : Math.min(STO_W >> 1, Math.ceil(1 / sn));
    for (let r = Math.max(0, iv - RH); r <= Math.min(STO_H - 1, iv + RH); r++) for (let c0 = iu - cw; c0 <= iu + cw; c0++) { if (r === iv && c0 === iu) continue;
      if (RH === 2 && Math.abs(r - iv) < 2 && Math.abs(c0 - iu) <= cin) continue;                    // (done in the first round)
      const c = ((c0 % STO_W) + STO_W) % STO_W, q = (r * STO_W + c) * 2; if (CL[q] >= 0) tnTri(CL[q]); if (CL[q + 1] >= 0) tnTri(CL[q + 1]); }
    if (!wide || STO_W <= 40 || tnQ.best < 0.045) break;
  }
  if (TN_STAGE && tnQ.best < TN_PAR) { const ins = tnRayIn(x, y, z, iv, iu, sn, pole); if (ins !== (tnQ.s > 0)) { tnQ.s = -tnQ.s; tnWN.x = -tnWN.x; tnWN.y = -tnWN.y; tnWN.z = -tnWN.z; } }
  return tnQ.best * tnQ.s;
}
/* sph18 (v40.51 note): near the wall, its sign by ray parity, as clip_check takes it: in a fold the nearest face's own side can lie (L2's lead-in at 77.2 was
   11 mm through the wall while the face said 11 mm inside). Crossings on the ray from the centre to the point: odd, it is through. (Not outward from the
   point: past a fold the wall crosses that ray again.) The wall is near radial, so the cells round its bearing hold every crossing. */
const TN_PAR = 0.03, TNRY = { seen: null, st: 0 };
function tnRayIn(x, y, z, iv, iu, sn, pole) {
  const WV = TNP.v, I = TNP.idx, CL = TNP.cell, l = Math.sqrt(x * x + y * y + z * z) || 1e-9, dx = x / l, dy = y / l, dz = z / l;
  if (!TNRY.seen || TNRY.seen.length < CL.length) TNRY.seen = new Uint32Array(CL.length); const SN = TNRY.seen, st = ++TNRY.st;
  let n = 0;
  const cross = (q) => { const f = CL[q]; if (f < 0 || SN[q] === st) return; SN[q] = st;
    const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, k = I[f * 3 + 2] * 3, ax = WV[a], ay = WV[a + 1], az = WV[a + 2];   // Moller-Trumbore
    const e1x = WV[b] - ax, e1y = WV[b + 1] - ay, e1z = WV[b + 2] - az, e2x = WV[k] - ax, e2y = WV[k + 1] - ay, e2z = WV[k + 2] - az;
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return;
    const iD = 1 / det, tx = x - ax, ty = y - ay, tz = z - az, u = (tx * px + ty * py + tz * pz) * iD; if (u < 0 || u > 1) return;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * iD; if (v < 0 || u + v > 1) return;
    const t = (e2x * qx + e2y * qy + e2z * qz) * iD; if (t < 0 && t > -l) n++; };
  const cw = pole ? STO_W >> 1 : Math.min(STO_W >> 1, Math.ceil(3 / sn));
  for (let r = Math.max(0, iv - 3); r <= Math.min(STO_H - 1, iv + 3); r++) for (let c0 = iu - cw; c0 <= iu + cw; c0++) { const q = (r * STO_W + ((c0 % STO_W) + STO_W) % STO_W) * 2; cross(q); cross(q + 1); }
  const m = tnDeepGather(x, y, z, 0.3);                                      // (and the wall drawn in deep, far from its own bearing: as tnDeepTris)
  if (m) { const D = TNP.deep, cols = STO_W + 1, C = TDH.cand;
    for (let j = 0; j < m; j++) { const v = D[C[j]], r0 = Math.floor(v / cols), c0 = v % cols;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(STO_H - 1, r0); r++) for (let c1 = c0 - 1; c1 <= c0; c1++) { const q = (r * STO_W + ((c1 % STO_W) + STO_W) % STO_W) * 2; cross(q); cross(q + 1); } } }
  return (n & 1) === 0;
}
function tnWallGrid() {
  const pos = stomach.geometry.attributes.position; tnWallOK = !!pos && pos.count === TNW.length; if (!tnWallOK) return;
  const a = pos.array; for (let i = 0, o = 0; i < TNW.length; i++, o += 3) TNW[i] = Math.sqrt(a[o] * a[o] + a[o + 1] * a[o + 1] + a[o + 2] * a[o + 2]);
  tnWallPlanes();
}
/* distance from STO to the wall along the unit direction (dx, dy, dz); the wall point goes into out */
function tnWallAt(dx, dy, dz, out, low) {
  const sc = stomach.scale;
  if (!tnWallOK) { const c = sm(T_CLENCH, tsto(T_CLENCH, 1.4), tnT), kx = 1 - STO_CX * c, rho = 0.86 / Math.hypot(dx / (STO_R.x * kx), dy / (STO_R.y * (1 - STO_CY * c)), dz / (STO_R.z * kx)); out.set(STO.x + dx * rho, STO.y + dy * rho, STO.z + dz * rho); return rho; }
  let qx = dx / sc.x, qy = dy / sc.y, qz = dz / sc.z; const l = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-9; qx /= l; qy /= l; qz /= l;
  let fv = Math.acos(qy < -1 ? -1 : qy > 1 ? 1 : qy) / Math.PI * STO_H, fu = Math.atan2(qz, -qx) / (2 * Math.PI); if (fu < 0) fu += 1; fu *= STO_W;
  const iv = Math.min(STO_H - 1, Math.floor(fv)), iu = Math.min(STO_W - 1, Math.floor(fu)), a = fv - iv, b = fu - iu, o = iv * (STO_W + 1) + iu;
  let kmin = Math.min(TNW[o], TNW[o + 1], TNW[o + STO_W + 1], TNW[o + STO_W + 2]);
  if (low) for (let r = Math.max(0, iv - 1); r <= Math.min(STO_H, iv + 2); r++) for (let c = iu - 1; c <= iu + 2; c++) { const v = TNW[r * (STO_W + 1) + (c < 0 ? c + STO_W : c > STO_W ? c - STO_W : c)]; if (v < kmin) kmin = v; }   // (low: the nearest the wall comes anywhere round here)
  const k = low || true ? kmin : kmin * 0.35 + 0.65 * ((TNW[o] * (1 - b) + TNW[o + 1] * b) * (1 - a) + (TNW[o + STO_W + 1] * (1 - b) + TNW[o + STO_W + 2] * b) * a);
  out.set(STO.x + qx * k * sc.x, STO.y + qy * k * sc.y, STO.z + qz * k * sc.z);
  return Math.hypot(out.x - STO.x, out.y - STO.y, out.z - STO.z);
}
/* keep the point (x,y,z in arr at o) at least m inside the wall; returns true if it moved */
function tnClampWall(arr, o, m, wide) {
  const dx = arr[o] - STO.x, dy = arr[o + 1] - STO.y, dz = arr[o + 2] - STO.z, r2 = dx * dx + dy * dy + dz * dz;
  if (r2 < 0.02) return false;                                                // deep in the chamber: nowhere near a wall
  if (!tnWallOK) { const rho = Math.sqrt(r2), rw = tnWallAt(dx / rho, dy / rho, dz / rho, _tw) - m * 1.45; if (rho <= rw) return false;
    const f = Math.max(rw, 0.05) / rho; arr[o] = STO.x + dx * f; arr[o + 1] = STO.y + dy * f; arr[o + 2] = STO.z + dz * f; return true; }
  let x = dx, y = dy, z = dz, moved = false;
  for (let it = 0; it < 3; it++) { const g = tnWallClear(x, y, z, m, wide); if (g >= m) break; const e = m - g + 1e-4; x += tnWN.x * e; y += tnWN.y * e; z += tnWN.z * e; moved = true; }
  if (moved) { arr[o] = STO.x + x; arr[o + 1] = STO.y + y; arr[o + 2] = STO.z + z; }
  return moved;
}
/* the simulation's wall: the same surface along the point's own ray only (cheap; the drawn rings get the exact test) */
function tnClampWallFast(arr, o, m) {
  const dx = arr[o] - STO.x, dy = arr[o + 1] - STO.y, dz = arr[o + 2] - STO.z, rho = Math.sqrt(dx * dx + dy * dy + dz * dz); if (rho < 0.15) return;
  const rw = tnWallAt(dx / rho, dy / rho, dz / rho, _tw) - m * 1.3; if (rho <= rw) return;
  const f = Math.max(rw, 0.05) / rho; arr[o] = STO.x + dx * f; arr[o + 1] = STO.y + dy * f; arr[o + 2] = STO.z + dz * f;
}
/* how far inside the drawn wall the point is (large when it is deep in the chamber) */
function tnWallGap(arr, o, enough = 0.02) {
  const dx = arr[o] - STO.x, dy = arr[o + 1] - STO.y, dz = arr[o + 2] - STO.z, r2 = dx * dx + dy * dy + dz * dz; if (r2 < 0.02) return 1;
  if (!tnWallOK) { const rho = Math.sqrt(r2); return (tnWallAt(dx / rho, dy / rho, dz / rho, _tw, true) - rho) / 1.8; }
  return tnWallClear(dx, dy, dz, enough, true);
}
/* keep the point off the lens, and out of the line from the lens to her face (so the fight never hides it) */
const tnEye = { c: new V(), h: new V(), d: new V(), len: 0 };
function tnSight() { tnEye.c.copy(cam.position); R.head.getWorldPosition(tnEye.h); tnEye.h.y += 0.08; tnEye.d.copy(tnEye.h).sub(tnEye.c); tnEye.len = tnEye.d.length() || 1e-6; tnEye.d.multiplyScalar(1 / tnEye.len); }
function tnPushLens(arr, o, r) {
  const c = tnEye.c, d = tnEye.d, ex = arr[o] - c.x, ey = arr[o + 1] - c.y, ez = arr[o + 2] - c.z, dc = Math.sqrt(ex * ex + ey * ey + ez * ez), m = 0.32 + r;
  if (dc > tnEye.len + 0.4) return;
  if (dc < m && dc > 1e-5) { const f = m / dc; arr[o] = c.x + ex * f; arr[o + 1] = c.y + ey * f; arr[o + 2] = c.z + ez * f; return; }
  const s = ex * d.x + ey * d.y + ez * d.z; if (s < 0 || s > tnEye.len - 0.3) return;                // (not in the last stretch: that is where she is)
  let qx = ex - d.x * s, qy = ey - d.y * s, qz = ez - d.z * s, q = Math.sqrt(qx * qx + qy * qy + qz * qz); const m2 = (0.1 + r) * Math.min(1, (tnEye.len - 0.3 - s) / 0.15 + 0.3);
  if (q >= m2) return; if (q < 1e-5) { qx = 0; qy = -1; qz = 0; q = 1; }
  const f = (m2 - q) / q; arr[o] += qx * f; arr[o + 1] += qy * f; arr[o + 2] += qz * f;
}
/* an idle tip keeps to the edge of the frame: out of a cone round the line from the lens to her face */
function tnClearView(p, r) {
  const c = tnEye.c, d = tnEye.d, ex = p.x - c.x, ey = p.y - c.y, ez = p.z - c.z, s = ex * d.x + ey * d.y + ez * d.z; if (s < 0 || s > tnEye.len - 0.2) return;
  let qx = ex - d.x * s, qy = ey - d.y * s, qz = ez - d.z * s, q = Math.sqrt(qx * qx + qy * qy + qz * qz); const m = (0.12 + 0.3 * s + r) * Math.min(1, (tnEye.len - 0.2 - s) / 0.25);
  if (q >= m) return; if (q < 1e-4) { qx = 0; qy = 1; qz = 0; q = 1; }
  const f = (m - q) / q; p.x += qx * f; p.y += qy * f; p.z += qz * f;
}
function tnPushBody(arr, o, m) { const bx = BP.box, x = arr[o], y = arr[o + 1], z = arr[o + 2];
  if (x < bx[0] - m || x > bx[3] + m || y < bx[1] - m || y > bx[4] + m || z < bx[2] - m || z > bx[5] + m) return false;
  _tv.set(x, y, z); if (bodyPushOut(_tv, m) > 0) { arr[o] = _tv.x; arr[o + 1] = _tv.y; arr[o + 2] = _tv.z; return true; } return false; }

/* the drawn rings: out of her for certain (bodyPushOut can ping-pong between two capsules that overlap), and where she is hard against the
   wall and a ring cannot be clear of both at its size, the tentacle is squeezed thin there. Returns the radius to draw. */
function tnPushHard(arr, o, m) {
  if (!tnPushBody(arr, o, m)) return false;
  if (bodySD(arr[o], arr[o + 1], arr[o + 2]) < m - 1e-4) {
    _tv.set(arr[o], arr[o + 1], arr[o + 2]);
    for (let it = 1; it < 7 && bodySD(_tv.x, _tv.y, _tv.z) < m - 1e-4; it++) bodyPushOut(_tv, m + 0.004 * it);
    if (bodySD(_tv.x, _tv.y, _tv.z) < m - 1e-4) {                            // still in: straight out from the middle of the nearest part of her
      let bk = 0, bd = 1e9; for (let c = 0; c < BP.nc; c++) { const C4 = BP.cc, q = c * 4, d = Math.hypot(_tv.x - C4[q], _tv.y - C4[q + 1], _tv.z - C4[q + 2]) - C4[q + 3]; if (d < bd) { bd = d; bk = c; } }
      _tw.set(_tv.x - BP.cc[bk * 4], _tv.y - BP.cc[bk * 4 + 1], _tv.z - BP.cc[bk * 4 + 2]); if (_tw.lengthSq() < 1e-8) _tw.set(0, 1, 0); _tw.normalize();
      for (let it = 0; it < 40 && bodySD(_tv.x, _tv.y, _tv.z) < m; it++) _tv.addScaledVector(_tw, 0.012);
    }
    arr[o] = _tv.x; arr[o + 1] = _tv.y; arr[o + 2] = _tv.z;
  }
  return true;
}
function tnFree(arr, o, r, wallToo) {
  for (let k = 0; k < 5; k++) {
    const rr = k ? r * Math.pow(0.6, k) : r;
    tnPushHard(arr, o, rr + TN_GAP * 0.75);
    if (!wallToo || !tnClampWall(arr, o, rr + 0.006, true)) return rr;             // clear of her, and the wall did not have to move it
    if (bodySD(arr[o], arr[o + 1], arr[o + 2]) >= rr) return rr;             // the wall moved it, and it is still clear of her
  }
  return r * 0.1;
}

/* ---- the limbs a coil goes round: axis a -> b, its own radius, where along it the coil starts and which way it winds on ---- */
const TN_LIMBS = {
  wristR: () => [wp(R.armR.el), wp(R.armR.hand), 0.05, 0.86, -1, tnAxis(R.armR.el, 0, 1), 1, 0.105], wristL: () => [wp(R.armL.el), wp(R.armL.hand), 0.05, 0.86, -1, tnAxis(R.armL.el, 0, 1), 1, 0.105],   // (a wrist coil hugs the wrist: it used to run on round her chest or her head where a ray met them, a loop 10 cm off her)
  ankleR: () => [wp(R.legR.kn), wp(R.legR.ankle), 0.085, 0.96, -1, tnAxis(R.legR.kn, 0, 1), 1, 0.15], ankleL: () => [wp(R.legL.kn), wp(R.legL.ankle), 0.085, 0.56, -1, tnAxis(R.legL.kn, 0, 1), 1, 0.15],   // (round both shins only where they touch: it used to loop out to the other leg 20 cm off)   // (staggered: with her shins together a coil goes round both)
  waist: () => [wp(R.spine), wp(R.neck), 0.1, 0.1, 1, tnAxis(R.spine, 2, -1), 0, 0.2],      // it always comes on from behind her
};
/* sph18 round 19 (localStorage `snaptrap-tentlay` = on (default) | off), qa19 issues 16 and the 79.5 hoop: a wound coil's targets jumped up
   to 20 cm in a frame, and most of those jumps were the coil being laid from its free end at a fixed angle: as it wound on (1.2 points a
   frame) every point already on her slid a segment round her, 17 cm a frame on the 35 cm waist coil. Now the coil is anchored at its tip:
   the angle (and the height up the limb) the tip took when it caught her is kept, and the turns go on from the free side, so what is on her
   stays put and the wrap travels round her with the free span (the tip touches first, then it wraps). Starts over on each new catch. */
const TN_LAY = (() => { try { return localStorage.getItem("snaptrap-tentlay") !== "off"; } catch (e) { return true; } })();
const TN_LAYU = 1.2;
const TN_HOOP = (() => { try { return localStorage.getItem("snaptrap-tenthoop") !== "off"; } catch (e) { return true; } })();   // (sph18 r19: see tnLoosen)
const _tnLayS = (T, k0, n, kb, lr, hf = 1, hp = 0) => { let S = 0, H = 0; for (let k = k0; k < n; k++) { const dth = T.rest0[k - 1] / (lr + T.rk[k] + TN_GAP) * Math.min(1, k - kb) * hf; S += dth; H += hp ? hp * dth : 2.25 * T.rk[k] * dth / (2 * Math.PI); } _tnLayS.h = H; return S; };
const tnAxis = (bone, c, sgn) => { const e = bone.matrixWorld.elements; return new V(e[c * 4] * sgn, e[c * 4 + 1] * sgn, e[c * 4 + 2] * sgn).normalize(); };
const tnE = { p: new V() };
/* wind the last W * wn points of T onto the limb: targets (tg), pins, inward directions; the point the free span arrives at into tnE.p */
function tnWind(T, limb, W, cinch) {
  let [a, b, lr, h0, hdir, ref, follow0, cap = lr * 2.4 + 0.08] = TN_LIMBS[limb]();
  if (TN_BIND && limb === "waist") { const pv = wp(R.pelvis), u = b.clone().sub(pv).normalize(); a = pv.addScaledVector(u, -TN_HELB); }   // (the helix: on an axis from below her pelvis, the band in metres up it: her navel is ~0.16 m up)
  const d = _tv2.copy(b).sub(a), L = d.length() || 1e-6; d.multiplyScalar(1 / L);
  const follow = BOLD_STO ? 0 : follow0;                                    // (bold: the coil is laid in the limb bone's own frame: it grips, it does not turn round the limb as she moves)
  // the frame the coil is laid in: toward the root where that is well defined (the span then arrives at a tangent), else fixed to the bone
  const c0 = _tv3.copy(a).addScaledVector(d, h0 * L), e1 = _tv4.copy(T.anchor).sub(c0), far = e1.length() || 1e-6; e1.addScaledVector(d, -e1.dot(d));
  let D = e1.length(); ref.addScaledVector(d, -ref.dot(d)).normalize(); if (e1.dot(ref) < 0 && follow > 0) ref.negate();
  const wf = follow * sm(0.2, 0.5, D / far); e1.multiplyScalar(wf / Math.max(D, 1e-6)).addScaledVector(ref, 1 - wf); if (e1.lengthSq() < 1e-6) e1.copy(ref); e1.normalize(); D = Math.max(D, 0.02);
  const e2 = new V().crossVectors(d, e1).multiplyScalar(T.hand), n = T.n, kb = n - 1 - W * T.wn, loose = (1 - cinch) * (BOLD_STO ? 0.025 : 0.05) + TN_GAP;
  const rE = T.rk[Math.max(1, Math.min(n - 1, Math.ceil(kb)))] || 0.02, rho0 = lr + rE + loose;
  let th = BOLD_STO ? 1.25 : Math.acos(Math.min(1, rho0 / Math.max(D, rho0))), h = h0 * L;
  // (sph18 r22 snaptrap-tentbind: the waist coil is a helix round her hips, on an axis from TN_HELB below her pelvis bone, rising TN_HELH per
  //  TN_HELT turns' worth of angle and tilted +-TN_HELTILT round her (diagonal). Each point is laid in from outside her (TN_HELCAP) onto
  //  her outermost surface there at TN_HELG off it (round all of her balled-up bundle, never inside it); each step round her is taken at the
  //  radius the last point lay at, so the rope is never stretched over chords through her: it makes as many turns as it has length for (the
  //  old fixed 2 turns over 15 points made 20-50 cm chords that the guards thinned away, 53% of its rings). No slide, no loosen. Its top
  //  edge stays 3.5 cm or more under her navel - 2 cm on every frame 112-137, gap to her 13 mm median, both models.)
  //  there, batch 3) and lapping down toward her shins as it winds: turns crossing her diagonally read as binding, one ring as a hoop)
  const hel = TN_BIND && limb === "waist", wcap = TN_WCAP && !hel && limb === "waist"; let hf = 1, hp = 0, hd = hdir;
  if (hel) { let Sf = 0; for (let k = Math.max(1, n - T.wn); k < n; k++) Sf += T.rest0[k - 1] / (lr + T.rk[k] + TN_GAP); hf = TN_HELT * 2 * Math.PI / Math.max(1e-3, Sf); hp = TN_HELH / (TN_HELT * 2 * Math.PI); hd = 1; h = TN_HEL0; }   // (from the bottom of the band up: TN_HEL0 + TN_HELH at most once fully wound; the tip anchoring only pulls it lower)
  if (TN_LAY) { const k0l = Math.max(1, Math.ceil(kb)), S = _tnLayS(T, k0l, n, kb, lr, hf, hp), H = _tnLayS.h, Ly = T.lay || (T.lay = { limb: null, t: -1, s: 0, h: 0, off: 0 });
    if (tnReset || Ly.limb !== limb || !(tnT >= Ly.t) || tnT - Ly.t > 0.1 || !T.pinPrev.some((v, k) => k > 0 && v > 0)) { Ly.s = S; Ly.h = H; Ly.off = 0; }
    else { const mx = TN_LAYU / Math.max(0.05, rho0) * Math.max(tnDt, 1 / 120); Ly.off += clamp(S - Ly.s - Ly.off, -mx, mx); }   // (the wrap's contact point travels round her at most TN_LAYU m/s; past that the turns slide on as before)
    Ly.limb = limb; Ly.t = tnT; const fo = (S - Ly.s) > 1e-6 ? Ly.off / (S - Ly.s) : 1; th -= Ly.off; h = clamp(h - hd * (H - Ly.h) * fo, 0.02, L); }   // (bold: a fixed start in the bone's frame; the tangent toward a moving root turned the whole coil round her limb, 0.6 rad in 0.1 s)
  // each wound point's ray out from the bone: how far out her surface is there (the limb itself, and whatever is pressed against it:
  // a folded leg, the other shin, a hand under the coil: it goes round both)
  const SC = tnWind.s, k0 = Math.max(1, Math.ceil(kb)), m = n - k0 + 1; let j = 0;
  const capH = hel ? Math.max(cap, TN_HELCAP) : cap; if (hel) { T.bax = T.bax || new Float32Array(6); T.bax[0] = a.x; T.bax[1] = a.y; T.bax[2] = a.z; T.bax[3] = d.x; T.bax[4] = d.y; T.bax[5] = d.z; T.baxT = tnT; }   // (the helix goes round all of her balled up: her knees and arms reach past the waist's 0.2 m, and points capped short lay inside her)
  const ray = (k, rk) => {
    const hh = hel ? h + TN_HELTILT * Math.sin(th) : wcap ? Math.min(h, TN_WCAPH * L / (R.neck.position.length() || 0.43) - rk - 0.01) : h, cx = a.x + d.x * hh, cy = a.y + d.y * hh, cz = a.z + d.z * hh, ct = Math.cos(th), st = Math.sin(th), ux = e1.x * ct + e2.x * st, uy = e1.y * ct + e2.y * st, uz = e1.z * ct + e2.z * st;
    const mg = rk + loose;                                                  // her capsules fattened by the tube's radius: where its centre line may run
    let ex = BOLD_STO ? tnSoftExit(cx, cy, cz, ux, uy, uz, mg, lr * 0.6, 0, capH + mg) : bodyRayExit(cx, cy, cz, ux, uy, uz, mg, lr * 0.6); if (!(ex > 0.01)) ex = lr + mg;
    if (BOLD_STO) { const e0 = ex; for (let it = 0; it < 3; it++) { const e3 = tnSoftExit(cx, cy, cz, ux, uy, uz, mg, e0 + rk * (it + 1), ex, capH + mg); if (e3 > ex + 1e-4) ex = e3; else break; } }   // (bold: by degrees, see tnSoftExit; the reach window from her limb's own surface, not from the last step, which fed back and snapped)
    else for (let it = 0; it < 3; it++) { const e3 = bodyRayExit(cx, cy, cz, ux, uy, uz, mg, ex + rk, ex); if (e3 > ex + 1e-4) ex = e3; else break; }
    if (hel) { const gp = rk + TN_HELG; let e = TN_HELCAP; while (e > lr * 0.5 && bodySD(cx + ux * (e - 0.005), cy + uy * (e - 0.005), cz + uz * (e - 0.005)) > gp) e -= 0.005; ex = e; }   // (the helix: in from outside to her outermost surface there, never inside her)
    const o = j * 8; SC[o] = cx; SC[o + 1] = cy; SC[o + 2] = cz; SC[o + 3] = ux; SC[o + 4] = uy; SC[o + 5] = uz; SC[o + 6] = Math.min(ex, capH + mg); SC[o + 7] = k > 0 ? T.rest0[k - 1] : 0.03; j++;
  };
  ray(0, rE);                                                               // (the point the free span arrives at)
  for (let k = k0; k < n; k++) { const frac = k - kb, rk = T.rk[k], dth = T.rest0[k - 1] / ((hel ? Math.max(lr, SC[(j - 1) * 8 + 6]) : lr) + rk + TN_GAP) * Math.min(1, frac) * (hel ? 1 : hf);   // (the helix: each step round her at the radius the last point lay at, so the rope is never stretched over chords through her; as many turns as it has length for)
    th += dth; h = clamp(h + (hp ? hp * dth : hdir * 2.25 * rk * dth / (2 * Math.PI)), 0.02, L); ray(k, rk); }
  if (TN_STAGE && !hel) { tnSlide(T, SC, k0, n, d, wcap); tnLoosen(T, SC, k0, n, limb); }   // (not the helix: it is laid from outside onto her surface; a slide or a loosen took it 10 cm into her or 24 cm off her)
  // no steps in it: where one ray finds more of her than the next, the coil ramps up to it (never below what its own ray needs)
  const rmp = hel ? TN_HELRMP : 0.8;   // (the helix: steeper steps allowed, it lies into the dips between her thighs and belly)
  for (let q = 1; q < m; q++) SC[q * 8 + 6] = Math.max(SC[q * 8 + 6], SC[q * 8 - 2] - rmp * SC[q * 8 + 7]);
  for (let q = m - 2; q >= 0; q--) SC[q * 8 + 6] = Math.max(SC[q * 8 + 6], SC[q * 8 + 14] - rmp * SC[q * 8 + 15]);
  if (BOLD_STO && !hel) for (let q = 1; q < m - 1; q++) SC[q * 8 + 6] = Math.max(SC[q * 8 + 6], Math.min(SC[q * 8 - 2], SC[q * 8 + 14]));   // (bold: no one-ray dents where a ray grazes the other shin's edge: it flickered 45 mm frame to frame)
  if (hel) { const q0 = !tnReset && tnBind.t !== undefined && tnT - tnBind.t > 0 && tnT - tnBind.t < 0.1 ? tnBind.sq : 0, mx = TN_BINDQV * Math.max(tnDt, 1 / 120); tnBind.sq = q0 + clamp(clamp(cinch, 0, 1) - q0, -mx, mx); tnBind.t = tnT; }   // (rate-limited: her tuck follows it after this lay, 10b; at full rate her knees came into the coil, 3.8 mm, 124.4)   // (the helix is laid from outside onto her at TN_HELG; tnBind's draw-in after the ramps pulled lifted points back into the dips, chords through her at 124.4; its tightening is the coil's own constriction, tnBuild's taut)
  else if (TN_BIND && limb === "waist") tnBind(T, SC, k0, n, m, lr, cinch);
  { const rho = SC[6]; tnE.p.set(SC[0] + SC[3] * rho, SC[1] + SC[4] * rho, SC[2] + SC[5] * rho); }
  for (let k = k0, q = 1; k < n; k++, q++) { const o = k * 3, c = q * 8, rho = SC[c + 6];
    T.tg[o] = SC[c] + SC[c + 3] * rho; T.tg[o + 1] = SC[c + 1] + SC[c + 4] * rho; T.tg[o + 2] = SC[c + 2] + SC[c + 5] * rho; T.inw[o] = -SC[c + 3]; T.inw[o + 1] = -SC[c + 4]; T.inw[o + 2] = -SC[c + 5]; T.pin[k] = Math.min(1, k - kb); }
}
tnWind.s = new Float32Array(48 * 8);
/* sph18 r20 (localStorage `snaptrap-tentbind` = on (default) | off), the arrival loop (119.5-120.0): she is balled up when W takes her
   waist, so its coil goes round all of her (chest, thighs, shins, an upper arm) and stood 4-15 cm off that bundle, a loose hoop round her
   outline on the film lens. Now each wound point is drawn in onto the bundle: its gap to her (tube surface to her capsules) closes from
   5 cm to 1.2 cm as the coil cinches, a binding that visibly tightens; in at TN_BINDV m/s at most (out at once: never into her), then the
   ramps again so no point steps off its neighbours. */
const TN_BIND = (() => { try { return localStorage.getItem("snaptrap-tentbind") !== "off"; } catch (e) { return true; } })();   // (default on since r22: from her navel down on every frame, both models (tools/sph18_helix_check.js); off: the old coil, capped by tentwcap)
/* sph18 r20 (localStorage `snaptrap-tentclay` = on (default) | off), qa #18 with sto19: in each squeeze of the clench (12a4 sto19,
   stoClenchSq; nothing without it or with its key off) her chamber closes onto her outline, but sto19's wall keeps a sheath round every
   drawn ring, so a free span standing off her flank or back held the wall off her there. Now in a squeeze each free ring 1-18 cm off her
   is drawn down onto her (centre along her field's slope to 3 cm off: she still moves after 12c in the frame), its root end left on the wall (ramped in over 6 rings), at
   TN_CLV m/s at most, and the thin-only last word runs again after it: the tentacles lie along her limbs and waist under the wall. */
const TN_CLAY = (() => { try { return localStorage.getItem("snaptrap-tentclay") !== "off"; } catch (e) { return true; } })();
const TN_CLV = 0.5, TN_CLG = 0.03, TN_CLR = 0.18;
const tnClenchQ = (t) => (typeof stoClenchSq === "function" ? clamp(stoClenchSq(t) || 0, 0, 1) : 0);
function tnClenchLay(T, RG, q) {
  if (!RG || !RG.n) return false; const n = RG.n, C = RG.c, R = RG.r, Wd = RG.w;
  if (!T.cla || T.cla.length < n) { T.cla = new Float32Array(n); T.claT = -1e9; }
  const A = T.cla, live = !tnReset && tnT - T.claT > 0 && tnT - T.claT < 0.1, mx = TN_CLV * Math.max(tnDt, 1 / 120), e = 0.004; T.claT = tnT;
  if (q <= 0 && !A.some((v) => v > 0)) return false; let moved = false;
  for (let j = 1; j < n; j++) { const o = j * 3, x = C[o], y = C[o + 1], z = C[o + 2], r = R[j];
    const d0 = bodySD(x, y, z); let want = 0, gx = 0, gy = 0, gz = 0;
    if (!(Wd && Wd[j] > 0.5) && d0 > r + TN_CLG && d0 < r + TN_CLR) { gx = bodySD(x + e, y, z) - bodySD(x - e, y, z); gy = bodySD(x, y + e, z) - bodySD(x, y - e, z); gz = bodySD(x, y, z + e) - bodySD(x, y, z - e);
      const gl = Math.hypot(gx, gy, gz); if (gl > 1e-6) { gx /= gl; gy /= gl; gz /= gl; want = q * Math.min(1, j / 6) * (d0 - r - TN_CLG) * sm(TN_CLR, TN_CLR * 0.67, d0 - r); } }
    let a = live ? clamp(want, A[j] - mx, A[j] + mx) : want; a = Math.max(0, Math.min(a, d0 - r - TN_CLG)); A[j] = a;
    if (a > 0 && (gx || gy || gz)) { C[o] = x - gx * a; C[o + 1] = y - gy * a; C[o + 2] = z - gz * a; moved = true; } }
  return moved;
}
/* sph18 r20 (localStorage `snaptrap-tentsurf` = on (default) | off), qa #14: in "At the surface (her face)" (T_SURF to T_CLS0, 12dz) the
   lens is low and close, looking up at her face, and the coil wound round her waist is the nearest thing to it: it lay across the bottom
   of the frame as a slab 36-41 cm off the lens. Its rings in view and within 0.7 m of the lens are drawn thinner there (to 0.45 at
   0.3 m), from the cut (unseen), back over 0.3 s after the shot */
const TN_SURF14 = (() => { try { return localStorage.getItem("snaptrap-tentsurf") !== "off"; } catch (e) { return true; } })();
const _tnSV = new V();
function tnSurfThin(RG) { if (!RG || !RG.n || typeof T_SURF !== "number") return; const t = tnT; if (t < T_SURF - 0.02 || t > T_CLS0 + 0.3) return;
  const k = t <= T_CLS0 ? 1 : 1 - sst((t - T_CLS0) / 0.3); if (k <= 0) return; cam.updateMatrixWorld();
  for (let j = 0; j < RG.n; j++) { if (RG.w[j] <= 0.5) continue; _tnSV.set(RG.c[j * 3], RG.c[j * 3 + 1], RG.c[j * 3 + 2]); const d = _tnSV.distanceTo(cam.position) - RG.r[j]; if (d > 0.7) continue;
    _tnSV.project(cam); if (Math.abs(_tnSV.x) > 1.15 || Math.abs(_tnSV.y) > 1.15 || _tnSV.z > 1) continue;
    const f = 0.45 + 0.55 * sst((d - 0.3) / 0.4); RG.r[j] *= 1 - k * (1 - f); } }
/* sph18 r20 (localStorage `snaptrap-tentwcap` = on (default) | off), qa19: with tentbind off the waist coil (the default path) rose to
   0.33 m up her spine bone's own frame (the lower edge of her chest; 0.05-0.32 over 123.7-132.8): its turns lap up from 0.1, tnSlide could slide the
   whole coil 14 cm up her, and the guards threw single rings up her back. Now no ring's top edge passes TN_WCAPH m up that frame (qa19_coil_height's: R.spine local y; navel ~0.02):
   the lay is capped there, the coil only slides down, and a wound ring drawn above it is moved down onto the cap (out of her straight
   from her spine where that puts it in her), or onto the ring before it */
const TN_WCAP = (() => { try { return localStorage.getItem("snaptrap-tentwcap") !== "off"; } catch (e) { return true; } })();
const TN_WCAPH = 0.22, _tnWa = new V(), _tnWb = new V();
function tnWaistCap(RG, capY = TN_WCAPH) { if (!RG || !RG.n) return; R.spine.getWorldPosition(_tnWa); R.neck.getWorldPosition(_tnWb); _tnWb.sub(_tnWa); const L = _tnWb.length() || 1e-6; _tnWb.multiplyScalar(1 / L);
  const C = RG.c, Rr = RG.r, Wd = RG.w, lim = capY * L / (R.neck.position.length() || 0.43) - 0.002, ax = _tnWa.x, ay = _tnWa.y, az = _tnWa.z, dx = _tnWb.x, dy = _tnWb.y, dz = _tnWb.z;
  for (let j = 1; j < RG.n; j++) { if (Wd[j] <= 0.5 && !(Wd[j - 1] > 0.5) && !(j + 1 < RG.n && Wd[j + 1] > 0.5)) continue; const o = j * 3; let x = C[o], y = C[o + 1], z = C[o + 2]; const h = (x - ax) * dx + (y - ay) * dy + (z - az) * dz, over = h + Rr[j] - lim;
    if (over <= 0) continue; const x0 = x - dx * over, y0 = y - dy * over, z0 = z - dz * over; let room = -1;
    for (let dn = 0; dn <= 0.08 && room < 0.004; dn += 0.01) { x = x0 - dx * dn; y = y0 - dy * dn; z = z0 - dz * dn;   // (down onto the cap; lower in 1 cm steps while there is no room there)
      if (bodySD(x, y, z) < Rr[j] + 0.002) { const hh = (x - ax) * dx + (y - ay) * dy + (z - az) * dz; let ux = x - ax - dx * hh, uy = y - ay - dy * hh, uz = z - az - dz * hh; const ul = Math.hypot(ux, uy, uz);
        if (ul > 1e-4) { ux /= ul; uy /= ul; uz /= ul; for (let st = 0; st < 60 && bodySD(x, y, z) < Rr[j] + 0.002; st++) { x += ux * 0.005; y += uy * 0.005; z += uz * 0.005; } } }
      _tnCM[0] = x; _tnCM[1] = y; _tnCM[2] = z; room = Math.min(bodySD(x, y, z) - 0.0015, tnWallGap(_tnCM, 0, 0.08) - 0.004); }
    if (room < 0.004) { C[o] = C[o - 3]; C[o + 1] = C[o - 2]; C[o + 2] = C[o - 1]; Rr[j] = Math.min(Rr[j], Rr[j - 1]); continue; }
    C[o] = x; C[o + 1] = y; C[o + 2] = z; Rr[j] = Math.min(Rr[j], room); } }
const TN_BINDQV = 0.6, TN_HELRMP = 2.5, TN_HELG = 0.012, TN_HELCAP = 0.6, TN_BINDV = 1.5, TN_HELT = 2.0, TN_HELB = 0.04, TN_HEL0 = 0.02, TN_HELH = 0.09, TN_HELTILT = 0.022;
// (the helix, in metres on its axis from TN_HELB below her pelvis: TN_HELT turns, its centre line from TN_HEL0 up over TN_HELH (2 cm below
//  the pelvis bone to 7 cm above it), each turn tilted +-TN_HELTILT round her (it crosses her diagonally, not a level hoop): its top edge
//  stays >= 2 cm under her navel (~0.16 m up) in every pose, asserted by tools: sph18 r20 batch f)
/* (for lab18: her tuck and gasp follow the coil) tnBindSq(t): how far the waist coil has cinched onto her, 0..1, as last laid (0 with the
   key off, or once W has not wound her for 0.1 s) */
/* (snaptrap-tentbind) the waist coil's wound rings stay where the rope lays them: a ring with no room there (pressed between her and the
   wall in a squeeze) was thrown by the guards' push-out up to 38 cm, up her back past the band (0.27 -> 1.07 of the spine bone, 122.96).
   Now a wound ring the guards moved over 6 cm keeps its own height: straight out of her from the helix axis, drawn thinner to the room
   there; where there is none, onto the ring before it */
function tnBindKeep(T, RG) { const C = RG.c, R = RG.r, Wd = RG.w, A = RG.raw, B = T.bax; if (!A) return; const axOK = B && Math.abs(tnT - T.baxT) < 0.05;
  for (let j = 1; j < RG.n; j++) { if (Wd[j] <= 0.5) continue; const o = j * 3; let x = A[o], y = A[o + 1], z = A[o + 2];
    if (Math.hypot(C[o] - x, C[o + 1] - y, C[o + 2] - z) < 0.06) continue;
    if (axOK && bodySD(x, y, z) < R[j] + 0.003) {                            // (inside her, or no room: straight out from her spine at the same height, not up her back)
      const vx = x - B[0], vy = y - B[1], vz = z - B[2], h = vx * B[3] + vy * B[4] + vz * B[5]; let ux = vx - B[3] * h, uy = vy - B[4] * h, uz = vz - B[5] * h; const ul = Math.hypot(ux, uy, uz);
      if (ul > 1e-4) { ux /= ul; uy /= ul; uz /= ul; for (let st = 0; st < 50 && bodySD(x, y, z) < R[j] + 0.003; st++) { x += ux * 0.005; y += uy * 0.005; z += uz * 0.005; } } }
    _tnCM[0] = x; _tnCM[1] = y; _tnCM[2] = z; const room = Math.min(bodySD(x, y, z) - 0.0015, tnWallGap(_tnCM, 0, 0.08) - 0.004);
    if (room < 0.004) { C[o] = C[o - 3]; C[o + 1] = C[o - 2]; C[o + 2] = C[o - 1]; R[j] = Math.min(R[j], R[j - 1]); continue; }   // (no room at its height: drawn up onto the ring before it, short a segment for that frame, as the guards do)
    C[o] = x; C[o + 1] = y; C[o + 2] = z; R[j] = Math.min(R[j], room); } }
function tnBindSq(t) { return TN_BIND && tnBind.t !== undefined && Math.abs((t === undefined ? tnT : t) - tnBind.t) < 0.1 ? tnBind.sq : 0; }
function tnBind(T, SC, k0, n, m, lr, cinch) {
  if (!T.bd || T.bd.length < n) { T.bd = new Float32Array(n); T.bdT = new Float32Array(n).fill(-1e9); }
  const BD = T.bd, BT = T.bdT, gap = 0.05 - 0.038 * clamp(cinch, 0, 1), dt = tnDt;   // (1.2 cm at full: on her)
  tnBind.sq = clamp(cinch, 0, 1); tnBind.t = tnT;
  for (let k = k0, q = 1; k < n; k++, q++) { const c = q * 8, rk = T.rk[k], ox = SC[c], oy = SC[c + 1], oz = SC[c + 2], ux = SC[c + 3], uy = SC[c + 4], uz = SC[c + 5];
    let rho = SC[c + 6], r = rho;
    for (let it = 0; it < 40 && r > lr * 0.6; it++) { const r2 = r - 0.005; if (bodySD(ox + ux * r2, oy + uy * r2, oz + uz * r2) < rk + gap) break; r = r2; }   // (in while it stays clear by the gap)
    if (!tnReset && dt > 0 && tnT - BT[k] > 0 && tnT - BT[k] < 0.1) r = Math.max(r, BD[k] - TN_BINDV * dt);
    r = Math.min(r, rho); BD[k] = r; BT[k] = tnT; SC[c + 6] = r; }
  for (let q = 1; q < m; q++) SC[q * 8 + 6] = Math.max(SC[q * 8 + 6], SC[q * 8 - 2] - TN_HELRMP * SC[q * 8 + 7]);
  for (let q = m - 2; q >= 0; q--) SC[q * 8 + 6] = Math.max(SC[q * 8 + 6], SC[q * 8 + 14] - TN_HELRMP * SC[q * 8 + 15]);
}
/* sph18 tentstage: a ring whose tube to the ring before it cuts her (or the wall) is drawn up toward that ring only as far as it must be (the
   furthest point along the way where it and the tube's middle are clear), not all the way onto it: the whole fold shortened the next
   tube to a chord that cut her too, and the fold ran on down the coil (a waist coil's rings thrown 70 cm onto one ring, 78.05 s) */
function tnFoldPart(C, o, ok, wallOn, RR, j) {
  const px = C[o - 3], py = C[o - 2], pz = C[o - 1], dx = C[o] - px, dy = C[o + 1] - py, dz = C[o + 2] - pz, need = Math.max(RR[j], RR[j - 1]);
  const good = (u) => ok(px + dx * u, py + dy * u, pz + dz * u, wallOn, RR[j]) && ok(px + dx * u / 2, py + dy * u / 2, pz + dz * u / 2, wallOn, need);
  let lo = 0, hi = 1; for (let it = 0; it < 7; it++) { const u = (lo + hi) / 2; if (good(u)) lo = u; else hi = u; }
  if (lo <= 0) return false; C[o] = px + dx * lo; C[o + 1] = py + dy * lo; C[o + 2] = pz + dz * lo; return true;
}
/* sph18 tentstage (b): where her other leg (or whatever of her) closes on a coil, the coil loosens out round it, by degrees: its targets
   were left up to 12 cm inside the other shin (the reach cap), and the drawn rings were shoved out of her the nearest way, which flipped
   between her two legs frame to frame (40-76 cm a frame at 73-83 s). Out at up to TN_LUP m/s, back in (it cinches again) at TN_LDN. */
const TN_LUP = 1.5, TN_LDN = 0.35, TN_LMAX = 0.15, TN_LDNW = 0.7;   // (TN_LDNW: the waist coil, snaptrap-tenthoop; 1.5 put a 68 cm hop in it at 80.16, 0.7 none)
/* and first the whole coil slides along the limb, off what has closed on it (her thigh when she balls up: the shin coil's rings sat 10-12 cm
   in it, out of reach of loosening), the shorter way, by degrees (TN_SUP m/s off, TN_SDN back) */
const TN_SUP = 1.0, TN_SDN = 0.3, TN_SMAX = 0.14;
const TN_SLW = 0.03, _tnWG = new Float32Array(3), tnWallGapAt = (x, y, z, r) => { _tnWG[0] = x; _tnWG[1] = y; _tnWG[2] = z; return tnWallGap(_tnWG, 0, r); };
function tnSlide(T, SC, k0, n, d, down) {   // (down: the waist helix under tentbind only slides toward her hips, never up onto her chest)
  const m = n - k0 + 1, cost = (sl) => { let w = 0;
    for (let q = 1; q < m; q++) { const c = q * 8, mg = T.rk[k0 + q - 1] + TN_GAP * 0.5, rho = SC[c + 6];
      const x = SC[c] + d.x * sl + SC[c + 3] * rho, y = SC[c + 1] + d.y * sl + SC[c + 4] * rho, z = SC[c + 2] + d.z * sl + SC[c + 5] * rho;
      w += Math.max(0, mg - bodySD(x, y, z)); if (sl) w += 2 * Math.max(0, mg + TN_SLW - tnWallGapAt(x, y, z, mg + TN_SLW + 0.01)); }   // (and never slid toward the wall: it drew a lead-in into a fold of it, 12 mm through, 77.0)
    return w + 0.05 * Math.abs(sl); };   // (how deep the coil is in her, slid by sl; a little against sliding at all)
  const prev = T.sld || 0, valid = !tnReset && tnDt > 0 && tnT - (T.sldT ?? -1e9) > 0 && tnT - T.sldT < 0.1;
  let tgt = 0, best = cost(0);
  if (best > 0.002) for (let q = 1; q <= TN_SMAX / 0.01 + 1e-6; q++) for (const sg of (down ? [-1] : [1, -1])) { const sl = sg * q * 0.01, c = cost(sl) - (Math.sign(sl) === Math.sign(prev) ? 0.003 : 0); if (c < best - 1e-4) { best = c; tgt = sl; } }
  let sl = tgt; if (valid) { const fast = Math.abs(tgt) > Math.abs(prev) || Math.sign(tgt) !== Math.sign(prev) ? TN_SUP : TN_SDN; sl = clamp(tgt, prev - fast * tnDt, prev + fast * tnDt); }
  T.sld = sl; T.sldT = tnT;
  if (sl) for (let q = 0; q < m; q++) { const c = q * 8; SC[c] += d.x * sl; SC[c + 1] += d.y * sl; SC[c + 2] += d.z * sl; }
}
function tnLoosen(T, SC, k0, n, limb) {
  if (!T.rh || T.rh.length < n) { T.rh = new Float32Array(n); T.rhT = new Float32Array(n).fill(-1e9); }
  const RH = T.rh, RT = T.rhT, dt = tnDt;
  for (let k = k0, q = 1; k < n; k++, q++) { const c = q * 8, mg = T.rk[k] + TN_GAP * 0.5; let rho = SC[c + 6];
    if (bodySD(SC[c] + SC[c + 3] * rho, SC[c + 1] + SC[c + 4] * rho, SC[c + 2] + SC[c + 5] * rho) < mg) { let r2 = rho;   // (only out round what is close: up to TN_LMAX, else as it was)
      for (let s = 0; s < TN_LMAX / 0.01; s++) { r2 += 0.01; const x = SC[c] + SC[c + 3] * r2, y = SC[c + 1] + SC[c + 4] * r2, z = SC[c + 2] + SC[c + 5] * r2;
        if (tnWallGapAt(x, y, z, mg + TN_SLW + 0.01) < mg + TN_SLW) break; if (bodySD(x, y, z) >= mg) { rho = r2; break; } } }   // (not out toward the wall)
    if (!tnReset && dt > 0 && tnT - RT[k] > 0 && tnT - RT[k] < 0.1) rho = clamp(rho, RH[k] - (TN_HOOP && limb === "waist" ? TN_LDNW : TN_LDN) * dt, RH[k] + TN_LUP * dt);   // (sph18 r19 snaptrap-tenthoop: the waist coil comes back in at 0.7 m/s: at 0.35 it stood 5-16 cm off her for a second after an arm or a leg had pushed it out, the 79.6-80.5 hoop)
    RH[k] = rho; RT[k] = tnT; SC[c + 6] = rho; }
}
/* bold: how far out past `from` the ray must go to clear what else of her lies just beyond (a hand, the other shin), taken in by degrees:
   past `far` (what the coil may stand off her) it fades out. A capsule counts by how deep the ray runs inside it (a graze ~0, even one along its length) and how far inside the reach window it starts. bodyRayExit's all-or-nothing
   flipped a coil point 45-55 mm frame to frame as a ray grazed an edge: the coil chattered on her. */
function tnSoftExit(ox, oy, oz, dx, dy, dz, mg, maxEntry, from, far = 9) {
  let best = from; const M = BP.m;
  for (let i = 0; i < BP.n; i++) { const R1 = M[i * 4 + 3] + mg, mx = M[i * 4] - ox, my = M[i * 4 + 1] - oy, mz = M[i * 4 + 2] - oz, al = mx * dx + my * dy + mz * dz;
    if (al + R1 <= from || mx * mx + my * my + mz * mz - al * al > R1 * R1) continue;
    const e = capRayExit(i, ox, oy, oz, dx, dy, dz, BP.r[i] + mg); if (e <= from) continue; const en = _bpE.v;
    const tm = (Math.max(en, from) + e) / 2, px = ox + dx * tm, py = oy + dy * tm, pz = oz + dz * tm, A = BP.a, B = BP.b, q = i * 3;   // how deep the ray runs in it, at the middle of its run
    const bx = B[q] - A[q], by = B[q + 1] - A[q + 1], bz = B[q + 2] - A[q + 2], u = clamp(((px - A[q]) * bx + (py - A[q + 1]) * by + (pz - A[q + 2]) * bz) / Math.max(1e-9, bx * bx + by * by + bz * bz), 0, 1);
    const dep = BP.r[i] + mg - Math.hypot(px - A[q] - bx * u, py - A[q + 1] - by * u, pz - A[q + 2] - bz * u);
    const w = sm(0, 0.025, dep) * (1 - sm(maxEntry - 0.025, maxEntry + 0.025, en)) * (1 - sm(far - 0.04, far + 0.04, e)); best = Math.max(best, from + (e - from) * w); }   // (and not what runs on past the coil's reach: her upper arm along a wrist ray swung it 55 mm a frame)
  return best;
}

/* ---- the drive: what each tentacle is doing at scene time t (a pure function of t and of her pose) ---- */
const B_ = TNB;
const TN_ACT = {
  A: { grow: (t) => sm(B_.emerge, B_.emerge + 0.6, t), bias: 0.35, grabs: [["wristR", B_.grabR, B_.letGo], ["wristL", B_.wrL, 1e9]], lashes: [[B_.emerge + 0.6, 0.34]] },
  B: { grow: (t) => sm(B_.emerge + 0.15, B_.emerge + 0.8, t), bias: 0.35, grabs: [["wristR", B_.wrR, B_.wrRfree], ["wristR", B_.wrR2, 1e9, 1]], lashes: [[tsto(T_POUND, 0.3), 0.34], [tsto(T_STAB, -0.95), 0.3]] },
  C: { grow: (t) => sm(B_.emerge + 0.55, B_.emerge + 1.5, t) * (0.62 + 0.38 * sm(B_.cutLunge - 0.3, B_.cutLunge, t)) * (1 - 0.6 * sm(B_.cut + 0.2, B_.cut + 1.4, t)), bias: 0.5, grabs: [], lashes: [] },
  W: { grow: (t) => 0.27 * sm(B_.emerge + 0.9, B_.emerge + 2.2, t) * (1 - sm(T_STAB, tsto(T_STAB, 0.3), t)) + sm(T_CLENCH, tsto(T_CLENCH, 0.5), t), bias: 0.1, grabs: [["waist", B_.waist, 1e9]], lashes: [] },
  L1: { grow: (t) => 0.75 * sm(B_.emerge + 0.2, B_.emerge + 1.4, t) + 0.25 * sm(tsto(T_CLENCH, -0.2), evK(tsto(T_CLENCH, 0.1)), evW(t)), bias: 0.6, grabs: [["ankleL", B_.ankL, B_.kickFree], ["ankleR", B_.ank2R, B_.ank2Rfree], ["ankleR", B_.ank3R, 1e9, 1]], lashes: [[tsto(T_POUND, 0.05), 0.36]] },
  L2: { grow: (t) => 0.75 * sm(B_.emerge + 0.45, B_.emerge + 1.6, t) + 0.25 * sm(tsto(T_CLENCH, -0.2), evK(tsto(T_CLENCH, 0.1)), evW(t)), bias: 0.6, grabs: [["ankleR", B_.ankR, B_.kickFree + 0.04], ["ankleL", B_.ank2L, 1e9]], lashes: [[tsto(T_STAB, -1.15), 0.36]] },
};
const TN_REACH = BOLD_STO ? 1.25 : 1.05, TN_STRIKE = BOLD_STO ? 0.32 : 0.2, TN_SLOW = BOLD_STO ? 2.8 : 2.1;                 // a reach for a limb: round 11: a slow wind-up (it draws back toward its root, rears and holds still, aimed) over
                                                                        // TN_REACH - TN_STRIKE, then a fast committed strike (TN_STRIKE, accelerating into her); a lash is 2.1x its old length, the same peak
/* bold: how far each tentacle is out of the wall (0 sunk back into it .. 1 out): out only from a little before each of its lashes /
   reaches until a little after (it swells out of a fold over TN_OUT, and sinks back over TN_IN); C (the cut) keeps its story and its
   stump sinks away after; W and a limb held to the end stay out. Pure in t. */
const TN_OUT = 1.1, TN_IN = 1.3;
function tnActive(T, t) {
  if (!BOLD_STO) return 1;
  const A = TN_ACT[T.key], win = (a, b) => sst(sm(a - TN_OUT, a, t)) * (1 - sst(sm(b, b + TN_IN, t)));
  if (T.key === "C") return 1 - 0.92 * sm(B_.cut + 1.2, B_.cut + 3.2, t);
  let v = 0;
  for (const [t0, dur] of A.lashes) { const c = t0 + dur / 2, h = dur * TN_SLOW / 2; v = Math.max(v, win(c - h - 0.2, c + h + 0.25)); }
  for (const [, t0, t1] of A.grabs) v = Math.max(v, win(t0 - TN_REACH - 0.15, t1 + 0.9));
  return v;
}
function tnDrive(T, t) { const tq = evT(t) - EXIT_X;   // (sph18b: its sway on the stomach's own clock: under slam the same draw as "new", 3 s on; a fresh draw put B through the wall at 66.85)
  const A = TN_ACT[T.key], D = T.D || (T.D = { tip: new V(), home: new V() }); if (!D.kDir) { D.kDir = new V(); D.K = 0; D.K0 = 0; }
  const flinch = sm(T_STAB, tsto(T_STAB, 0.07), t) * (1 - sm(tsto(T_STAB, 0.45), evK(tsto(T_CLENCH, -0.1)), evW(t))), calm = sm(T_STILL, tsto(T_STILL, 0.8), t);
  D.grow = A.grow(t) * (1 - 0.7 * flinch) * tnActive(T, t); D.writhe = (1 + 1.1 * flinch) * (1 - 0.8 * calm); D.limb = null; D.W = 0; D.cinch = 0; D.slack = 0.05; D.tipW = 0.07; D.cut = T.kc >= 0 && t >= B_.cut;
  const nat = Math.min(T.len * D.grow * (D.cut ? T.u[T.kc] : 1), 1.15); D.ext = nat;   // at rest it keeps itself short and thick
  // home: out from the wall, leaning toward her, swaying; never nearer her than a hand's breadth
  const her = _tv2.copy(char.position); her.y += 0.3;
  const shy = D.cut ? 1 : flinch;
  const aim = _tv3.copy(her).sub(T.anchor).normalize().multiplyScalar(A.bias * (1 - shy)).addScaledVector(T.nIn, 1 - A.bias * (1 - shy)).normalize();   // (flinching: straight back to its wall)
  const sw = (BOLD_STO ? 0.09 : 0.14) * nat * D.writhe * (TN_CALM ? 0.75 : 1), f = (0.75 + 0.1 * T.i) * (BOLD_STO ? 0.6 : 1) * (TN_CALM ? 0.55 : 1);                // a slow, heavy sway (it whipped about at twice this rate)
  D.home.copy(T.anchor).addScaledVector(aim, nat * 0.82).add(_tv4.set(afbm(tq * 0.36 * f, 300 + T.i) * sw, afbm(tq * 0.31 * f, 320 + T.i) * sw + 0.12 * nat, afbm(tq * 0.4 * f, 340 + T.i) * sw));
  if (T.key === "W" && t < T_CLENCH) D.home.set(T.anchor.x + T.nIn.x * 0.2 + 0.08 * afbm(tq * 0.3, 371), Math.min(poolYAt(t) + 0.3 * sm(0.05, 0.27, D.grow), T.anchor.y + nat), T.anchor.z + T.nIn.z * 0.2 + 0.08 * afbm(tq * 0.25, 372));   // a periscope by her hip
  if (T.key[0] === "L") D.home.y = Math.min(D.home.y, poolYAt(t) + 0.05 + 0.03 * afbm(tq * 0.5, 360 + T.i));   // the low ones slither along the surface
  tnClearView(D.home, 0.05); bodyPushOut(D.home, 0.5); D.tip.copy(D.home);   // (idle, it keeps its distance: it used to hover a hand's breadth off her)
  for (const [t0, dur] of A.lashes) { if (TN_STAGE && TN_FACES[T.key] && TN_FACES[T.key].some((g) => t0 < g && t0 > g - TN_HANG - 0.4)) continue;   // (staged: it rises into the open instead)
                                                                            // a lash: out at her and back (it falls short, or she is not there any more)
    const x = (t - t0 + (TN_SLOW - 1) / 2 * dur) / (dur * TN_SLOW); if (x <= 0 || x >= 1) continue;   // (longer, about the same peak: her flinches are timed on it)
    const w = Math.pow(Math.sin(Math.PI * x), 2), tgt = _tv4.copy(her).sub(T.anchor); tgt.multiplyScalar(Math.max(0.2, 1 - 0.42 / (tgt.length() || 1))).add(T.anchor);
    D.tip.lerp(tgt, w); D.tipW = lerp(D.tipW, 0.5, w); D.ext = lerp(D.ext, D.tip.distanceTo(T.anchor) * 1.1, w); D.writhe *= 1 - 0.7 * w;
  }
  for (const [limb, t0, t1, again] of A.grabs) {                          // (again: a re-catch straight after she tore free: it lunges without coiling back first)
    const faced = tnFaced(T.key, t0);
    if (t < t0 - (faced ? TN_HANG : TN_REACH) || t > t1 + 0.8) continue;
    const W = sst(sm(t0 - 0.06, t0 + (STO_PACE ? 0.55 : 0.42), t)) * (1 - sst(sm(t1, t1 + 0.4, t))), back = sm(t1 + 0.1, t1 + 0.7, t);   // (slow pace: a heavier take)
    let cinch = BOLD_STO ? sst(sm(t0 + 0.06, t0 + 0.42, t)) : sst(sm(t0 + 0.1, t0 + (STO_PACE ? 0.95 : 0.75), t));   // (bold: it snaps tight on the take)
    const give = stoCoilGive(t);                                            // (round 11: as she heaves the coil gives a little, then snaps back taut)
    if (W > 0.5) cinch *= 1 - 0.3 * give;
    if (limb === "waist") cinch *= !STO_PACE ? 1 - 0.35 * sm(B_.pry0 + 0.1, B_.pry0 + 0.4, t) * (1 - sm(B_.pry1 - 0.25, B_.pry1, t)) * (0.6 + 0.4 * Math.sin(tq * 4.5))   // she gets her fingers under it
      : 1 - 0.4 * stoPryPush(t);                                            // (slow: she shoves it off her twice and each time it cinches back down)
    else if (t1 < 1e8) cinch *= 1 - 0.45 * sm(t1 - 0.6, t1, t);            // (a limb she is tearing out of it: the coil gives as she hauls)
    const swq = STOWAVE && W > 0 ? Math.min(1, stoSqueezeAt(t, char.position) + 0.6 * stoWave(t).crush) : 0;   // round 13: each wave cinches every coil on her tight (and the crush hardest)
    if (swq > 0) cinch = lerp(cinch, 1, swq);
    T.pin.fill(0, 1); tnWind(T, limb, W, cinch);
    const reach = sst(sm(t0 - TN_REACH, t0, t)) * (1 - back);
    if (W > 0) { D.limb = limb; D.W = W; D.cinch = cinch; D.slack = (0.02 + 0.2 * (1 - cinch) + 0.05 * Math.max(0, afbm(tq * 0.7, 400 + T.i))) * (1 - 0.8 * give); D.ext = T.anchor.distanceTo(tnE.p) * (1 + D.slack); D.writhe *= 0.35; D.taut = cinch * (1 - 2.5 * Math.min(0.2, D.slack)) + 0.5 * give;
      if (swq > 0) { D.slack *= 1 - 0.85 * swq; D.ext = T.anchor.distanceTo(tnE.p) * (1 + D.slack); D.taut = Math.max(D.taut, lerp(D.taut, 1.15, swq)); } }
    else { // round 11: the wind-up (it draws back toward its root, shortens and thickens, rears, and goes still, aimed), then the strike
      const xs = clamp((t - (t0 - TN_STRIKE)) / TN_STRIKE, 0, 1), sr = xs * xs * (1.6 - 0.6 * xs);
      const pre = (again || faced ? 0 : 1) * sst((t - (t0 - TN_REACH)) / (TN_REACH - TN_STRIKE - 0.1)) * (1 - sst((t - (t0 - TN_STRIKE)) / (0.6 * TN_STRIKE))) * (1 - back);
      const rch = (again ? sst((t - t0 + 0.45) / 0.45) : sr) * (1 - back);   // (a re-catch straight after she tore free: no wind-up, a quick lunge)
      if (faced) {   // sph18 tentstage: it rises off its wall into the open chamber and hangs there, slow, still and aimed, where she can see it; then the lunge
        const hg = sst((t - (t0 - TN_HANG)) / (TN_HANG - TN_STRIKE - 0.62)) * (1 - sst((t - (t0 - TN_STRIKE)) / (0.6 * TN_STRIKE))) * (1 - back), S = tnStagePt(T.key, t, char.position, char.rotation.y, _tv4, TN_FLIP.includes(t0));
        S.add(_tv3.set(0.05 * afbm(tq * 0.45, 391), 0.04 * afbm(tq * 0.4, 392), 0.05 * afbm(tq * 0.5, 393)).multiplyScalar(1 - sm(t0 - 1.15, t0 - 0.92, t)));   // (a slow drift, then dead still and aimed for 0.6 s before the lunge)
        tnClearView(S, 0.08); D.tip.lerp(S, hg); D.tipW = lerp(D.tipW, 0.45, hg); D.ext = lerp(D.ext, S.distanceTo(T.anchor) * 1.06, hg); D.writhe *= 1 - 0.85 * hg; }
      else { D.tip.lerp(T.anchor, (BOLD_STO ? 0.4 : 0.3) * pre).addScaledVector(T.nIn, (BOLD_STO ? 0.15 : 0.05) * pre); D.tip.y += (BOLD_STO ? 0.13 : 0.07) * pre; }
      D.tip.lerp(tnE.p, rch); D.tipW = lerp(D.tipW, 0.75, Math.max(rch, pre));   // (bold: it coils right back, high and out off the wall (folded back onto the wall it went through it at 63.7), before it comes)
      D.ext = lerp(D.ext * (1 - 0.3 * pre), D.tip.distanceTo(T.anchor) * 1.06, rch); D.writhe *= 1 - 0.9 * Math.max(pre, rch); }
  }
  if (TN_STAGE) for (const [, , t1] of A.grabs) {                          // sph18 tentstage: let go, it recoils to its own wall (out along its normal, up), not back past her toward the lens
    if (t1 > 1e8 || t < t1 || t > t1 + TN_REC) continue;
    const u = (t - t1) / TN_REC, w = sst(sm(0, 0.25, u)) * (1 - sst(sm(0.7, 1, u))), R = _tv4.copy(T.anchor).addScaledVector(T.nIn, 0.35 * nat + 0.15).add(_tv3.set(0, 0.18, 0));
    tnClearView(R, 0.1); D.tip.lerp(R, w); D.tipW = Math.max(D.tipW, 0.12 * w); D.ext = lerp(D.ext, R.distanceTo(T.anchor) * 1.08, w); D.writhe *= 1 - 0.6 * w; }
  if (T.key === "C") {                                                      // the lunge across the blade's path, the cut, the stump whipping back
    const w = easeIn(sm(B_.cutLunge + 0.1, B_.cut - 0.04, t)), X = _tv4.copy(STAB_PT).addScaledVector(away, 0.13).addScaledVector(_Y, 0.03), dA = X.distanceTo(T.anchor);
    if (!D.cut && w > 0) { const sc = dA / (T.u[T.kc] * T.len), tgt = _tv3.copy(X).sub(T.anchor).multiplyScalar((dA + (1 - T.u[T.kc]) * T.len * sc * 0.98) / dA).add(T.anchor);
      D.tip.lerp(tgt, w); D.tipW = lerp(D.tipW, 0.6, w); D.ext = lerp(nat, T.len * sc, w); D.writhe *= 1 - 0.8 * w; }
    if (D.cut) { const rec = sm(B_.cut, B_.cut + 0.16, t), thr = 1 - sm(B_.cut + 0.3, B_.cut + 1.8, t);
      D.tip.copy(X).lerp(D.home, rec).add(_tv3.set(afbm(tq * 5, 381), afbm(tq * 4.3, 382), afbm(tq * 4.7, 383)).multiplyScalar(0.16 * thr)); D.tipW = 0.25; D.ext = lerp(dA, nat, rec); }
  }
  // round 16 (bold): momentum. K is a displacement (m) along the span toward her that the rope is given a little at a time: the follow-through
  // of each strike as it lands (the span carries on past, bows, and the rope and the root pull it back: overshoot and settle) and each
  // heave of hers (she hauls the span toward her, it resists, and swings back). 12c's step spreads K's change over the frame's steps.
  if (BOLD_STO) { let K = 0;
    for (const [, t0, t1, again] of A.grabs) { if (t < t0 - 0.1 || t > t1 + 0.5) continue; K += 0.1 * sst((t - t0 + 0.03) / 0.09) * (1 - sst((t - t0 - 0.12) / 0.5)); }
    if (D.limb) { const h = stoHeaveAt(t, STO_HEAVES), u = stoHeaveAt(t, STO_UHEAVES); K += 0.16 * h.a + 0.08 * u.a; }
    D.K = K; if (K > 1e-4) D.kDir.copy(tnE.p).sub(T.anchor).normalize(); }
  D.vis = D.grow > 0.02;
  return D;
}

/* ---- the rope ---- */
function tnRadii(T, D) {
  const st = clamp(1 / Math.sqrt(Math.max(T.scale, 0.3)), 0.78, 1.15), g = sm(0, 0.25, D.grow);
  for (let k = 0; k < T.n; k++) { const u = T.u[k]; T.rk[k] = T.r0 * (1 - 0.68 * Math.pow(u, 1.25)) * (k === T.n - 1 ? 0.6 : 1) * lerp(1, st, sm(0.02, 0.2, u)) * (0.35 + 0.65 * g); }
  if (SPRAY_ON && !D.limb) { const sw = sprTipSwell(T.key, tnT); if (sw > 0) for (let k = 0; k < T.n; k++) T.rk[k] *= 1 + 0.85 * sw * sm(0.72, 0.93, T.u[k]) * (k === T.n - 1 ? 0.75 : 1); }   // (round 18, acid18: the tip swells and spits, 12dz)
}
function tnRest(T, D) {                                                     // the free span stretches / contracts to the length the drive asks for
  const n = T.n, mFree = D.limb ? n - 1 - D.W * T.wn : (D.cut ? T.kc : n - 1);
  let sum = 0; for (let k = 0; k < Math.min(n - 1, Math.ceil(mFree)); k++) sum += T.rest0[k] * Math.min(1, mFree - k);
  const want = D.ext;
  const sc = clamp(want / Math.max(sum, 1e-4), 0.04, 2.4);
  T.scale = BOLD_STO && T.on && !tnReset ? lerp(T.scale, sc, 1 - Math.exp(-tnDt / 0.08)) : sc;   // (bold: the muscle lengthens and shortens, it is not re-sized every frame)
  for (let k = 0; k < n - 1; k++) T.rest[k] = T.rest0[k] * (k < mFree ? T.scale : (D.cut && k > T.kc ? 1 : Math.max(T.scale, 1)));
}
function tnLay(T, D) {                                                      // the analytic shape: a line from the root to the tip (or the coil), the coil on its helix
  const n = T.n, P = T.p, end = D.limb ? tnE.p : D.tip, last = D.limb ? Math.max(1, Math.floor(n - 1 - D.W * T.wn)) : (D.cut ? T.kc : n - 1);
  for (let k = 0; k < n; k++) { const o = k * 3;
    if (k <= last) { const f = k / last; P[o] = lerp(T.anchor.x, end.x, f); P[o + 1] = lerp(T.anchor.y, end.y, f) - 0.05 * Math.sin(Math.PI * f); P[o + 2] = lerp(T.anchor.z, end.z, f); }
    else if (D.limb) { P[o] = T.tg[o]; P[o + 1] = T.tg[o + 1]; P[o + 2] = T.tg[o + 2]; }
    else { // the severed end: falling from the cut, then adrift on the pool
      const tau = tnT - B_.cut, j = k - T.kc - 1, X = _tv4.copy(STAB_PT).addScaledVector(away, 0.13 + 0.2 * sm(0, 0.5, tau)).addScaledVector(side, 0.5 * sm(0, 0.5, tau)), py = poolYAt(tnT);
      P[o] = X.x + side.x * 0.04 * j; P[o + 1] = Math.max(py, X.y - 4.9 * tau * tau) + 0.002 * j; P[o + 2] = X.z + side.z * 0.04 * j; }
    T.o[o] = P[o]; T.o[o + 1] = P[o + 1]; T.o[o + 2] = P[o + 2]; }
  T.tg0.set(T.tg);
}
/* (snaptrap-tentlay) a point newly wound on her goes to its place on the coil at most TN_LAYV a step (plus what the place itself moved this
   frame), not in one step: newly caught points leapt 23-35 cm from the free span onto the coil in a frame. Once there it follows exactly. */
const TN_LAYV = 0.015;
function tnLayIn(T, o, x, y, z, w, k) {
  const P = T.p, dx = (x - P[o]) * w, dy = (y - P[o + 1]) * w, dz = (z - P[o + 2]) * w, dl = Math.hypot(dx, dy, dz);
  const mv = TN_LAYV * (PHONE.lite ? TN_H * 120 : 1) + Math.hypot(T.tg[o] - T.tg0[o], T.tg[o + 1] - T.tg0[o + 1], T.tg[o + 2] - T.tg0[o + 2]) * Math.min(1, TN_H / Math.max(tnDt, TN_H)), f = dl > mv ? mv / dl : 1;   // (the place's own move: this step's share of the frame's)
  P[o] += dx * f; P[o + 1] += dy * f; P[o + 2] += dz * f;
  if (w >= 1 && Math.hypot(x - P[o], y - P[o + 1], z - P[o + 2]) < 0.004) T.arr[k] = 1;
}
function tnStep(T, D, a) {
  const n = T.n, P = T.p, O = T.o, damp0 = TN_CALM ? (BOLD_STO ? 0.9 : 0.84) : BOLD_STO ? 0.93 : 0.86, hk = TN_H * 120, damp = PHONE.lite ? Math.pow(damp0, hk) * tnHr : damp0, gy = (BOLD_STO ? -4.2 : -2.6) * TN_H * TN_H, tipK = D.cut ? T.kc : n - 1, py = poolYAt(tnT);
  const wph = (tnT - EXIT_X) * (2.1 + 0.25 * T.i) * (BOLD_STO ? 0.55 : 1) * (TN_CALM ? 0.5 : 1) + T.i * 1.9, wamp = 0.00014 * D.writhe * D.grow * (TN_CALM ? 0.6 : 1);   // a slow swell along it, not a wiggle
  for (let k = 0; k < n; k++) {
    const o = k * 3;
    if (k === 0) { P[0] = lerp(T.anchor0.x, T.anchor.x, a) - T.nIn.x * 0.05; P[1] = lerp(T.anchor0.y, T.anchor.y, a) - T.nIn.y * 0.05; P[2] = lerp(T.anchor0.z, T.anchor.z, a) - T.nIn.z * 0.05; O[0] = P[0]; O[1] = P[1]; O[2] = P[2]; continue; }
    const w = T.pin[k];
    if (w >= 1) { O[o] = P[o]; O[o + 1] = P[o + 1]; O[o + 2] = P[o + 2];
      if (TN_LAY && !T.arr[k]) { tnLayIn(T, o, lerp(T.tg0[o], T.tg[o], a), lerp(T.tg0[o + 1], T.tg[o + 1], a), lerp(T.tg0[o + 2], T.tg[o + 2], a), 1, k); continue; }
      P[o] = lerp(T.tg0[o], T.tg[o], a); P[o + 1] = lerp(T.tg0[o + 1], T.tg[o + 1], a); P[o + 2] = lerp(T.tg0[o + 2], T.tg[o + 2], a); continue; }
    const loose = D.cut && k > T.kc, dm0 = loose ? (P[o + 1] < py + 0.01 || tnT > tsto(T_CLENCH, 0.2) ? 0.8 : 0.97) : damp, dm = loose && PHONE.lite ? Math.pow(dm0, hk) * tnHr : dm0;
    const vx = (P[o] - O[o]) * dm, vy = (P[o + 1] - O[o + 1]) * dm, vz = (P[o + 2] - O[o + 2]) * dm;
    O[o] = P[o]; O[o + 1] = P[o + 1]; O[o + 2] = P[o + 2];
    P[o] += vx; P[o + 1] += vy + (loose ? -9.8 * TN_H * TN_H : gy); P[o + 2] += vz;
    if (loose) { // the severed end: it floats, and twitches for a while
      const fy = py - 0.004 - 0.3 * sm(tsto(T_CLENCH, 0.2), tsto(T_CLENCH, 1.1), tnT);   // it floats; when the acid starts to rise it goes under
      if (P[o + 1] < fy) P[o + 1] = lerp(P[o + 1], fy, 0.5); else if (P[o + 1] > fy + 0.02 && tnT > tsto(T_CLENCH, 0.2)) P[o + 1] -= 0.0015;
      if (tnT - B_.cut < 0.3) { P[o] += side.x * 0.00025 + away.x * 0.0001; P[o + 2] += side.z * 0.00025 + away.z * 0.0001; }   // flung clear of her by the blade
      const tw = 0.0016 * Math.exp(-(tnT - B_.cut) / 1.5) * Math.sin((tnT - EXIT_X) * 31 + k * 1.3) * (0.4 + 0.6 * Math.max(0, Math.sin((tnT - EXIT_X) * 4.1))); P[o] += side.x * tw; P[o + 2] += side.z * tw; P[o + 1] += Math.abs(tw) * 0.4; continue; }
    if (D.dK && w < 1) { const fr = D.limb ? Math.min(1, k / Math.max(1, T.n - 1 - D.W * T.wn)) : T.u[k], bw = Math.sin(Math.PI * fr) * (1 - w) * D.dK; P[o] += D.kDir.x * bw; P[o + 1] += D.kDir.y * bw; P[o + 2] += D.kDir.z * bw; }
    const s = Math.sin(wph - T.u[k] * 9) * wamp * T.u[k], c = Math.cos(wph * 0.83 - T.u[k] * 7) * wamp * T.u[k];
    P[o] += side.x * s + away.x * c; P[o + 1] += 0.7 * c + 0.4 * s; P[o + 2] += side.z * s + away.z * c;
    if (k === 1) { const r = T.rest[0]; P[o] = lerp(P[o], P[0] + T.nIn.x * r, 0.6); P[o + 1] = lerp(P[o + 1], P[1] + T.nIn.y * r, 0.6); P[o + 2] = lerp(P[o + 2], P[2] + T.nIn.z * r, 0.6); }
    if (w > 0 && TN_LAY && !T.arr[k]) tnLayIn(T, o, lerp(T.tg0[o], T.tg[o], a), lerp(T.tg0[o + 1], T.tg[o + 1], a), lerp(T.tg0[o + 2], T.tg[o + 2], a), w, k);
    else if (w > 0) { P[o] = lerp(P[o], lerp(T.tg0[o], T.tg[o], a), w); P[o + 1] = lerp(P[o + 1], lerp(T.tg0[o + 1], T.tg[o + 1], a), w); P[o + 2] = lerp(P[o + 2], lerp(T.tg0[o + 2], T.tg[o + 2], a), w); }
    else if (k === tipK && !D.limb) { const wt = BOLD_STO ? D.tipW * 0.3 : D.tipW; P[o] = lerp(P[o], D.tip.x, wt); P[o + 1] = lerp(P[o + 1], D.tip.y, wt); P[o + 2] = lerp(P[o + 2], D.tip.z, wt); }   // (bold: a spring on the tip, not a placement: it carries its momentum)
  }
  for (let it = 0; it < TN_IT; it++) {
    for (let k = 0; k < n - 1; k++) {
      if (D.cut && k === T.kc) continue;
      const i = k * 3, j = i + 3, wa = k === 0 || T.pin[k] >= 1 ? 0 : 1, wb = T.pin[k + 1] >= 1 ? 0 : 1; if (wa + wb === 0) continue;
      const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - T.rest[k]) / d / (wa + wb);
      P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb;
    }
    for (let k = 1; k < n - 1; k++) {                                      // bending: muscle, stiffer at the root
      if (T.pin[k] >= 1 || (D.cut && (k === T.kc || k === T.kc + 1))) continue;
      const o = k * 3, b = lerp(0.3, 0.14, T.u[k]);
      P[o] += ((P[o - 3] + P[o + 3]) * 0.5 - P[o]) * b; P[o + 1] += ((P[o - 2] + P[o + 4]) * 0.5 - P[o + 1]) * b; P[o + 2] += ((P[o - 1] + P[o + 5]) * 0.5 - P[o + 2]) * b;
    }
    if (it === 1 || it === TN_ITC || it === TN_IT - 1) for (let k = 2; k < n; k++) {   // (bold: her and the lens three iterations before the end, so the rope ends each step near its length (the drawn rings are
      if (T.pin[k] >= 1) continue; const o = k * 3, rk = T.rk[k];               //  kept clear of her after); the wall, a few mm at most, last)
      if (k > 2 && it === TN_IT - 1) tnClampWallFast(P, o, rk + 0.02);
      if (it === TN_IT - 1 && TN_ITC !== it) continue;
      tnPushBody(P, o, rk + TN_GAP);
      tnPushLens(P, o, rk);
    }
  }
  if (TN_STAGE) {   // the soft margins: the free span eased off the wall and off her (not the coil, its lead-in, the root's first points, the cut end)
    const mF = D.limb ? Math.floor(n - 1 - D.W * T.wn) - 4 : n - 1, striking = !D.limb && D.tipW > 0.2;
    for (let k = 3; k < n; k++) { if (T.pin[k] > 0 || k > mF || (D.cut && k >= T.kc)) continue; const o = k * 3, rk = T.rk[k];
      const dx = P[o] - STO.x, dy = P[o + 1] - STO.y, dz = P[o + 2] - STO.z, rho = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (rho > 0.15) { const rw = tnWallAt(dx / rho, dy / rho, dz / rho, _tw, true), want = rw - rk - TN_SMW; if (rho > want) { const f = 1 - TN_SMK * (rho - Math.max(want, 0.1)) / rho; P[o] = STO.x + dx * f; P[o + 1] = STO.y + dy * f; P[o + 2] = STO.z + dz * f; } }
      if (!striking) { const sd = bodySD(P[o], P[o + 1], P[o + 2]), m = rk + TN_SMB; if (sd < m) { _tv3.set(P[o], P[o + 1], P[o + 2]); bodyPushOut(_tv3, m); P[o] += (_tv3.x - P[o]) * TN_SMK; P[o + 1] += (_tv3.y - P[o + 1]) * TN_SMK; P[o + 2] += (_tv3.z - P[o + 2]) * TN_SMK; } } }
  }
  if (TN_CALM) {   // each free point's step (O: where it began it) capped in speed and in its change from the last step; then out of her again
    const DQ = T.dq || (T.dq = new Float32Array(n * 3)), vl = TN_CVMAX * TN_H, al = TN_CAMAX * TN_H * TN_H;
    for (let k = 2; k < n; k++) { const o = k * 3; if (T.pin[k] > 0 || T.pin[k - 1] > 0 || (k + 1 < n && T.pin[k + 1] > 0) || (D.cut && k > T.kc)) { DQ[o] = P[o] - O[o]; DQ[o + 1] = P[o + 1] - O[o + 1]; DQ[o + 2] = P[o + 2] - O[o + 2]; continue; }
      let dx = P[o] - O[o], dy = P[o + 1] - O[o + 1], dz = P[o + 2] - O[o + 2];
      let ax = dx - DQ[o], ay = dy - DQ[o + 1], az = dz - DQ[o + 2]; const am = Math.sqrt(ax * ax + ay * ay + az * az); if (am > al) { const f = al / am; dx = DQ[o] + ax * f; dy = DQ[o + 1] + ay * f; dz = DQ[o + 2] + az * f; }
      const m = Math.sqrt(dx * dx + dy * dy + dz * dz); if (m > vl) { const f = vl / m; dx *= f; dy *= f; dz *= f; }
      P[o] = O[o] + dx; P[o + 1] = O[o + 1] + dy; P[o + 2] = O[o + 2] + dz; const rk = T.rk[k]; tnPushBody(P, o, rk + TN_GAP); tnPushLens(P, o, rk);
      DQ[o] = P[o] - O[o]; DQ[o + 1] = P[o + 1] - O[o + 1]; DQ[o + 2] = P[o + 2] - O[o + 2]; }
  }
}
/* ---- drawing: rings through the points (Catmull-Rom between them), each ring projected out of her and inside the wall ---- */
const TN_COS = Array.from({ length: TN_RAD + 1 }, (_, q) => -Math.cos(q / TN_RAD * Math.PI * 2)), TN_SIN = Array.from({ length: TN_RAD + 1 }, (_, q) => -Math.sin(q / TN_RAD * Math.PI * 2));
const _tn0 = new V(), _tn1 = new V(), _tnT = new V(), _tnN = new V(), _tnB = new V(), _tnM = new THREE.Matrix4(), _tnQ = new THREE.Quaternion(), _tnS = new V(), _tnZ = new THREE.Matrix4().makeScale(0, 0, 0);
function tnDraw(T, mesh, RG, k0, k1, suck0) {
  const m = k1 - k0 + 1, NR = (m - 1) * TN_SUB + 1, C = RG.c, RR = RG.r, WW = RG.w, P = T.ps || T.p; RG.n = NR;
  for (let j = 0; j < NR; j++) {
    const f = j / TN_SUB, s = Math.min(m - 2, Math.floor(f)), q = f - s, k = k0 + s, o = j * 3;
    if (j % TN_SUB === 0) { const i = (k0 + Math.min(m - 1, Math.round(f))) * 3; C[o] = P[i]; C[o + 1] = P[i + 1]; C[o + 2] = P[i + 2]; RR[j] = T.rk[i / 3]; WW[j] = T.pin[i / 3]; }
    else { const i1 = k * 3, i2 = i1 + 3, i0 = Math.max(k0, k - 1) * 3, i3 = Math.min(k1, k + 2) * 3;
      for (let c = 0; c < 3; c++) C[o + c] = (9 * (P[i1 + c] + P[i2 + c]) - (P[i0 + c] + P[i3 + c])) / 16;
      RR[j] = (T.rk[k] + T.rk[k + 1]) / 2; WW[j] = (T.pin[k] + T.pin[k + 1]) / 2; }
    if (TN_GEASE) { if (!RG.raw || RG.raw.length < C.length) RG.raw = new Float32Array(C.length); RG.raw[o] = C[o]; RG.raw[o + 1] = C[o + 1]; RG.raw[o + 2] = C[o + 2]; }   // (sph18 r19: the rope's own ring, before the guards: tnCalm, snaptrap-tentease)
    const wallToo = k0 + f > 2.5 || k0 > 0;
    if (WW[j] < 0.5) tnPushLens(C, o, RR[j] * 0.9);
    RR[j] = tnFree(C, o, RR[j], wallToo);
  }
  // The tube between rings is measured too (its middle), against the wall as drawn and against her proxy. Order: inside the wall first,
  // then out of her (she has the last word: the wall stands off her, so there is a gap); what is still not clear at its size (pinned
  // where the flesh has closed on her, a span caught across a limb in a yank) is squeezed thin, down to a thread in that gap.
  const TC = tnDraw.t, TH = tnDraw.h, GP = tnDraw.g, M = tnDraw.m, r0 = k0 === 0 ? 3 * TN_SUB + 1 : 0; TC.fill(0, 0, NR); TH.fill(0, 0, NR);
  for (let pass = 0; pass < 6; pass++) { let any = false;
    for (let j = 0; j < NR - 1; j++) { const o = j * 3, x = (C[o] + C[o + 3]) / 2, y = (C[o + 1] + C[o + 4]) / 2, z = (C[o + 2] + C[o + 5]) / 2; M[0] = x; M[1] = y; M[2] = z;
      if (!tnPushHard(M, 0, pass < 3 && !TH[j] && !TH[j + 1] ? (RR[j] + RR[j + 1]) / 2 + TN_GAP * 0.5 : 0.003)) continue;
      const ex = M[0] - x, ey = M[1] - y, ez = M[2] - z; C[o] += ex; C[o + 1] += ey; C[o + 2] += ez; C[o + 3] += ex; C[o + 4] += ey; C[o + 5] += ez; TC[j] = TC[j + 1] = 1; any = true; }
    if (!any) break;
    for (let j = 0; j < NR; j++) if (TC[j]) tnPushHard(C, j * 3, 0.003); }
  // and what cannot be put right where it is (no room, or thrown wide getting out of her) is drawn up onto the ring before it: the tube
  // is short a segment there for a frame rather than through anything
  { const G2 = tnDraw.g2; let gap = 1;                                       // GP[j]: the ring's clearance from the wall, G2[j]: that of the middle between rings j-1 and j
    const ok = (x, y, z, wallOn, need) => { M[0] = x; M[1] = y; M[2] = z; gap = wallOn ? tnWallGap(M, 0, need + 0.004) : 1; if (gap < 0.003) return false; return !tnPushBody(M, 0, 0.0025) || bodySD(x, y, z) >= 0.002; };
    GP[0] = 1; G2[0] = 1;
    for (let j = 1; j < NR; j++) { const o = j * 3, wallOn = j >= r0; G2[j] = 1;
      if (!ok(C[o], C[o + 1], C[o + 2], wallOn, RR[j])) { TH[j] = 1;
        for (let it = 0; it < 3; it++) { tnPushHard(C, o, 0.003); if (!wallOn || !tnClampWall(C, o, 0.004)) break; }
        if (!ok(C[o], C[o + 1], C[o + 2], wallOn, RR[j]) && (j - 1 >= r0 || !wallOn)) { if (!(TN_STAGE && tnFoldPart(C, o, ok, wallOn, RR, j))) { C[o] = C[o - 3]; C[o + 1] = C[o - 2]; C[o + 2] = C[o - 1]; } GP[j] = GP[j - 1]; continue; } }
      GP[j] = gap;
      if (j - 1 >= r0) { if (!ok((C[o] + C[o - 3]) / 2, (C[o + 1] + C[o - 2]) / 2, (C[o + 2] + C[o - 1]) / 2, true, Math.max(RR[j], RR[j - 1]))) { if (!(TN_STAGE && tnFoldPart(C, o, ok, true, RR, j))) { C[o] = C[o - 3]; C[o + 1] = C[o - 2]; C[o + 2] = C[o - 1]; } TH[j] = 1; GP[j] = GP[j - 1]; } else G2[j] = gap; }
    }
    for (let j = 0; j < NR; j++) for (let h = 0; h < 2; h++) {
      if (h && j === NR - 1) continue;
      const o = j * 3, need = h ? Math.max(RR[j], RR[j + 1]) : RR[j]; let fit = TH[j] || (h && TH[j + 1]) ? 0.0005 : (h ? Math.min(GP[j], GP[j + 1], G2[j + 1]) : GP[j]) - 0.003;
      if (h || TC[j] || TH[j]) { M[0] = h ? (C[o] + C[o + 3]) / 2 : C[o]; M[1] = h ? (C[o + 1] + C[o + 4]) / 2 : C[o + 1]; M[2] = h ? (C[o + 2] + C[o + 5]) / 2 : C[o + 2];
        const x = M[0], y = M[1], z = M[2]; if (tnPushBody(M, 0, need + 0.002)) fit = Math.min(fit, bodySD(x, y, z) - 0.0015); }
      if (fit >= need) continue; fit = Math.max(fit, 0.0005);
      RR[j] = Math.min(RR[j], fit); if (h) RR[j + 1] = Math.min(RR[j + 1], fit);
    } }
  tnSettle(T, RG, NR, k0, k0 === 0);
}
/* round 17 (bold): the tube read "spiky" up close: (1) where the drawn pass squeezed a ring thin to clear her or the wall, the radius jumped
   ring to ring (fat, a thread, fat: shards), and (2) at a bend tighter than the tube is thick its rings crossed each other and the skin
   folded through itself into fins. So, drawing only: no ring wider than ~0.8 of the bend's own radius there, the radius changing at most
   about as fast as the tube runs (a taper, not a step), then a light 1-2-1 blur. Every step only THINS a ring (min with what it was), so
   nothing the clearance passes kept off her or the wall is put back through it. */
const tnSmoothRings = (() => { const R0 = new Float32Array(4096), SG = new Float32Array(4096), OUT = new Float32Array(4096), PA = new Int32Array(4096), NB = new Int32Array(4096), AL = new Float32Array(4096), CP = new Float32Array(4096);
  /* round 16c (b16s): the clearance pass draws a ring it cannot place up onto the ring before it (C[o] = C[o-3]): a zero-length segment. Its
     bend was skipped and its tangent came from a different pair of rings than its twin's, so the two coincident rings faced different ways and
     the skin crossed itself in fins (61.6 upper right, 64.2 lower left). So: every ring's neighbours for the bend and the tangent are the
     nearest rings at least TN_COINC away (PA / NB, shared by tnBuild), coincident rings keep one radius, and the radius changes at most
     TN_TAPER x the length run along the tube (a squeeze to a thread tapers in over 3-4 rings, not one). Still thin-only. */
  const f = (C, RR0, NR) => { const RR = OUT;
    for (let j = 0; j < NR; j++) R0[j] = RR[j] = RR0[j];
    for (let j = 0; j < NR - 1; j++) { const o = j * 3; SG[j] = Math.hypot(C[o + 3] - C[o], C[o + 4] - C[o + 1], C[o + 5] - C[o + 2]); }
    const d = (a, b) => Math.hypot(C[a * 3] - C[b * 3], C[a * 3 + 1] - C[b * 3 + 1], C[a * 3 + 2] - C[b * 3 + 2]);
    for (let j = 0; j < NR; j++) { let a = j - 1; while (a > 0 && d(a, j) < TN_COINC) a--; let b = j + 1; while (b < NR - 1 && d(b, j) < TN_COINC) b++; PA[j] = Math.max(0, a); NB[j] = Math.min(NR - 1, b); }
    for (let j = 1; j < NR - 1; j++) { const pa = PA[j], nb = NB[j], A = d(pa, j), B = d(j, nb); if (A < TN_COINC || B < TN_COINC) continue;
      const o = j * 3, p = pa * 3, n = nb * 3, dot = ((C[o] - C[p]) * (C[n] - C[o]) + (C[o + 1] - C[p + 1]) * (C[n + 1] - C[o + 1]) + (C[o + 2] - C[p + 2]) * (C[n + 2] - C[o + 2])) / (A * B);
      const th = Math.acos(Math.max(-1, Math.min(1, dot))); if (th < 0.05) continue;
      const rb = 0.5 * (A + B) / (2 * Math.sin(th / 2)); RR[j] = Math.min(RR[j], Math.max(0.8 * rb, 0.3 * R0[j])); }
    // collapsed runs (rings drawn up onto one point): at the end of the tube it ends there, so the run is radius 0 and the taper below closes the
    // tube over the rings before it (50 concentric rings of 16-27 mm in one plane were a flat disc, a fin: 61.6); in the middle one radius
    for (let j = 1; j < NR;) { if (SG[j - 1] >= TN_COINC) { j++; continue; } let e = j; while (e + 1 < NR && SG[e] < TN_COINC) e++;
      if (e === NR - 1) { for (let q = j - 1; q <= e; q++) RR[q] = 0; } else { let m = RR[j - 1]; for (let q = j; q <= e; q++) m = Math.min(m, RR[q]); for (let q = j - 1; q <= e; q++) RR[q] = m; }
      j = e + 1; }
    // a pinch (a ring thinned under half its size) closes the tube round it like a fingertip, not a cone: a linear taper from a 7 cm tube to a
    // thread was a 10-ring blade with a point (61.6). Each pinch caps the rings either side with a half-circle profile of their own radius.
    AL[0] = 0; for (let j = 1; j < NR; j++) AL[j] = AL[j - 1] + SG[j - 1];
    for (let j = 0; j < NR; j++) CP[j] = RR[j];
    for (let q = 0; q < NR; q++) { const rq = CP[q]; if (rq >= 0.5 * R0[q]) continue;
      for (let dir = -1; dir <= 1; dir += 2) for (let j = q + dir; j >= 0 && j < NR; j += dir) { const ss = Math.abs(AL[j] - AL[q]), R = R0[j]; if (ss >= R) break;
        RR[j] = Math.min(RR[j], rq + Math.sqrt(ss * (2 * R - ss))); } }
    for (let j = 1; j < NR; j++) RR[j] = Math.min(RR[j], RR[j - 1] + TN_TAPER * SG[j - 1]);
    for (let j = NR - 2; j >= 0; j--) RR[j] = Math.min(RR[j], RR[j + 1] + TN_TAPER * SG[j]);
    for (let j = 0; j < NR; j++) SG[j] = RR[j];
    for (let j = 1; j < NR - 1; j++) RR[j] = Math.min(SG[j], 0.25 * SG[j - 1] + 0.5 * SG[j] + 0.25 * SG[j + 1]);
    return RR;
  };
  f.pa = PA; f.nb = NB; return f; })();
const TN_COINC = 0.0015, TN_TAPER = 1.2, _tnTp = new V(), _tnRq = new THREE.Quaternion();
function tnBuild(T, mesh, RG, k0, k1, suck0) {
  const C = RG.c, RR = RG.r, WW = RG.w, NR = RG.n;
  const pos = mesh.geometry.attributes.position.array, nor = mesh.geometry.attributes.normal.array, tip = k1 === T.n - 1, root = k0 === 0;
  _tnN.set(0, -1, 0);
  // round 11: a coil that is pulling constricts: its turns thin as it cinches (a slow squeeze running round them), and the free span thins
  // under tension toward the coil (D.taut), thickening again toward its root
  const D = T.D, taut = D && D.limb ? clamp(D.taut || 0, 0, 1.2) : 0; let jc = NR; if (taut > 0) for (let j = 0; j < NR; j++) if (WW[j] > 0.5) { jc = j; break; }
  const RD = BOLD_STO ? tnSmoothRings(C, RR, NR) : RR;   // (drawn radii: a copy, RG.r itself is the settle spring's state)
  for (let j = 0; j < NR; j++) {
    const o = j * 3, a = (BOLD_STO ? tnSmoothRings.pa[j] : Math.max(0, j - 1)) * 3, b = (BOLD_STO ? tnSmoothRings.nb[j] : Math.min(NR - 1, j + 1)) * 3;
    _tnT.set(C[b] - C[a], C[b + 1] - C[a + 1], C[b + 2] - C[a + 2]); if (_tnT.lengthSq() < 1e-12) { if (BOLD_STO && j > 0) _tnT.copy(_tnTp); else _tnT.copy(T.nIn); } _tnT.normalize();
    if (BOLD_STO) { if (j > 0) _tnN.applyQuaternion(_tnRq.setFromUnitVectors(_tnTp, _tnT)); _tnTp.copy(_tnT); }   // (round 16c) parallel transport: the frame turns with the tube, never twists it into a ribbon
    const w = WW[j]; if (w > 0) { const k = Math.min(k1, k0 + Math.round(j / TN_SUB)) * 3; _tnN.multiplyScalar(1 - w).add(_tn0.set(T.inw[k], T.inw[k + 1], T.inw[k + 2]).multiplyScalar(w)); }
    _tnN.addScaledVector(_tnT, -_tnN.dot(_tnT)); if (_tnN.lengthSq() < 1e-8) _tnN.set(_tnT.y, _tnT.z, _tnT.x).addScaledVector(_tnT, -(_tnT.x * _tnT.y + _tnT.y * _tnT.z + _tnT.z * _tnT.x)); _tnN.normalize(); _tnB.crossVectors(_tnT, _tnN);
    const u = j / (NR - 1), kf = k0 + j / TN_SUB;
    let r = RD[j] * (1 + 0.05 * Math.sin(kf * 1.2 - (tnT - EXIT_X) * 2.6 + T.i));    // a pulse of muscle running out along it
    if (root && kf < 2) r *= lerp(1.45, 1, kf / 2);                        // it flares where it comes out of the wall
    if (tip && u > 0.985) r *= 0.3;
    if (taut > 0) { if (j >= jc) r *= 1 - taut * (0.1 + 0.06 * Math.sin((j - jc) * 0.9 - (tnT - EXIT_X) * 5.5)); else r *= 1 - 0.2 * taut * Math.exp(-(jc - j) / (3.5 * TN_SUB)); }
    for (let q = 0; q <= TN_RAD; q++) {
      const ca = TN_COS[q], sa = TN_SIN[q], v = (j * (TN_RAD + 1) + q) * 3;
      const nx = _tnN.x * ca + _tnB.x * sa, ny = _tnN.y * ca + _tnB.y * sa, nz = _tnN.z * ca + _tnB.z * sa, rr = r * (1 - 0.1 * ca);   // a little flatter under the belly
      pos[v] = C[o] + nx * rr; pos[v + 1] = C[o + 1] + ny * rr; pos[v + 2] = C[o + 2] + nz * rr; nor[v] = nx; nor[v + 1] = ny; nor[v + 2] = nz;
    }
    if (tnSuckers && suck0 >= 0 && j % TN_SUB === 0) {                     // a sucker per point, zig-zag along the belly; none where it grips (they are flat against her) or at the root
      const k = k0 + j / TN_SUB, show = k > 2 && k < T.n - 1 && w < 0.3 ? 1 : 0, zz = (k % 2 ? 1 : -1) * 0.42, sr = r * 0.3 * show;
      _tn1.copy(_tnN).multiplyScalar(Math.cos(zz)).addScaledVector(_tnB, Math.sin(zz));
      if (sr > 0) { _tnQ.setFromUnitVectors(_Y, _tn1); _tnM.compose(_tn0.set(C[o], C[o + 1], C[o + 2]).addScaledVector(_tn1, r * (BOLD_STO ? 0.9 : 0.98)), _tnQ, _tnS.set(sr, sr * (BOLD_STO ? 0.3 : 0.45), sr)); tnSuckers.setMatrixAt(suck0 + k, _tnM); }   // (round 16c, bold: sunk in and flatter; side-on, a row standing out of the silhouette read as saw teeth, 53.6)
      else tnSuckers.setMatrixAt(suck0 + k, _tnZ);
    }
  }
  mesh.geometry.setDrawRange(0, (NR - 1) * TN_RAD * 6);
  mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.attributes.normal.needsUpdate = true;
}
/* what is drawn settles after the projected rings like heavy flesh: each ring off her follows its projected place on a critically damped
   spring (stiffer while the span is really going somewhere: the spring's rate rises with the target's own smoothed speed, so a strike
   does not lag, while the frame-to-frame scatter of the contacts, her shaking limbs at the coil, the wall's pulses, is filtered out),
   one pass of [1 2 1] along it takes out kinks, and then it is put clear of her and inside the wall once more (small moves now: it is
   next to where the projection put it). Rings wound on her, the root's and the two either side of the coil are drawn exactly where the
   projection put them. The radius follows the fit: down at once, back up over ~0.12 s. Reset on a seek (seek-safe as the rope is). */
/* round 18 "tentcalm" (localStorage snaptrap-tentcalm, on unless "off"; off: exactly as before): slow, heavy, deliberate. The sway and the
   wander at about half the rate, damped harder; each free point's velocity and its change capped per step (TN_CVMAX m/s, TN_CAMAX m/s2);
   the drawn rings on a softer spring with a lower acceleration cap and smoothed more along the free span. (Holding a guard's push into
   the next frame was tried: it threw A's middle about, 27 -> 118 m/s2 p95.) */
const TN_CALM = (() => { try { return localStorage.getItem("snaptrap-tentcalm") !== "off"; } catch (e) { return true; } })();
const TN_CVMAX = 1.3, TN_CAMAX = 28;
/* sph18 (round 18, tentstage): localStorage "snaptrap-tentstage", on unless "off" (off: as v40.36). The drawn rings jumped up to 1 m a frame
   (tools/tent_move.js) where a simulated point sat on a guard's boundary: the guards (out of her, inside the wall, folded onto the ring before)
   re-place every ring every frame, and a point a few mm off the wall or her flipped between placements. On: the free span keeps a margin
   off the wall (TN_SMW) and off her (TN_SMB), a spring over a few steps (TN_SMK a step) before the guards ever see it. */
const TN_SMW = 0.12, TN_SMB = 0.06, TN_SMK = 0.2, TN_REC = 1.4, TN_DGAP = 0.04;
const TN_W0 = TN_CALM ? 8 : 13, TN_W1 = TN_CALM ? 20 : 34, TN_WV = TN_CALM ? 6 : 9, TN_AMAX = TN_CALM ? 60 : 180;                                    // spring rate (rad/s) at rest .. at speed; per m/s of the target's speed
let tnDt = 0, tnReset = true;
function tnSettle(T, RG, NR, k0, root) {
  const C = RG.c, RR = RG.r, WW = RG.w;
  if (!RG.fx || RG.fx.length < NR * 3) { RG.fx = new Float32Array(NR * 3); RG.fv = new Float32Array(NR * 3); RG.fp = new Float32Array(NR * 3); RG.ft = new Float32Array(NR * 3); RG.fr = new Float32Array(NR); RG.fb = new Float32Array(NR); RG.fn = -1; }
  const X = RG.fx, Vv = RG.fv, Pp = RG.fp, Vt = RG.ft, FR = RG.fr, B = RG.fb, dt = tnDt, reset = tnReset || !T.drawn || RG.fn !== NR || !(dt > 0);
  // how exactly each ring is drawn where the projection put it (1: wound on her, at the root, next to the coil)
  for (let j = 0; j < NR; j++) { const kf = k0 + j / TN_SUB; let b = clamp((WW[j] - 0.15) / 0.35, 0, 1); if (root) b = Math.max(b, 1 - clamp((kf - 1) / 1.5, 0, 1)); B[j] = b; }
  for (let j = 0; j < NR; j++) if (WW[j] > 0.5) for (let q = 1; q <= 2 * TN_SUB; q++) { const f = 1 - q / (2 * TN_SUB + 1); if (j - q >= 0) B[j - q] = Math.max(B[j - q], f); if (j + q < NR) B[j + q] = Math.max(B[j + q], f); }
  if (!RG.dp || RG.dp.length < NR * 3) { RG.dp = new Float32Array(NR * 3); RG.dv = new Float32Array(NR * 3); }
  if (reset) { RG.fn = NR; X.set(C.subarray(0, NR * 3)); Pp.set(C.subarray(0, NR * 3)); Vv.fill(0); Vt.fill(0); for (let j = 0; j < NR; j++) FR[j] = RR[j]; RG.dp.set(C.subarray(0, NR * 3)); RG.dv.fill(0); return; }
  const ns = Math.max(1, Math.ceil(dt / (1 / 120) - 1e-6)), h = dt / ns, ka = 1 - Math.exp(-dt / 0.06);
  for (let j = 0; j < NR; j++) { const o = j * 3;
    let sp = 0; for (let c = 0; c < 3; c++) { Vt[o + c] += ((C[o + c] - Pp[o + c]) / dt - Vt[o + c]) * ka; Pp[o + c] = C[o + c]; sp += Vt[o + c] * Vt[o + c]; }
    const w = Math.min(TN_W1, TN_W0 + TN_WV * Math.sqrt(sp));
    for (let s = 0; s < ns; s++) for (let c = 0; c < 3; c++) { const a = w * w * (C[o + c] - X[o + c]) - 2 * w * Vv[o + c]; Vv[o + c] += a * h; X[o + c] += Vv[o + c] * h; }
    if (B[j] >= 1) { for (let c = 0; c < 3; c++) { Vv[o + c] = Vt[o + c]; X[o + c] = C[o + c]; } }
  }
  // drawn: the spring's place, eased into the exact one where it must be; one pass of smoothing along the free span
  const Q = tnSettle.q.length >= NR * 3 ? tnSettle.q : (tnSettle.q = new Float32Array(NR * 3 + 96));
  for (let j = 0; j < NR * 3; j++) { const b = B[(j / 3) | 0]; Q[j] = X[j] + (C[j] - X[j]) * b; }
  // round 11: what is drawn off her changes its velocity by at most TN_AMAX m/s2 a frame (less the more exactly it must sit): the blend
  // between the spring and the exact place, and the contacts' corrections, threw single rings by 1000-4000 m/s2 for a frame
  { const DP = RG.dp, DV = RG.dv;
    for (let j = 0; j < NR; j++) { const o = j * 3, lim = TN_AMAX * dt * (1 + 6 * B[j] * B[j]);
      const vx = (Q[o] - DP[o]) / dt, vy = (Q[o + 1] - DP[o + 1]) / dt, vz = (Q[o + 2] - DP[o + 2]) / dt; let ax = vx - DV[o], ay = vy - DV[o + 1], az = vz - DV[o + 2]; const am = Math.sqrt(ax * ax + ay * ay + az * az);
      const qx = Q[o], qy = Q[o + 1], qz = Q[o + 2];
      if (am > lim && B[j] < 1) { const f = lim / am; ax *= f; ay *= f; az *= f; Q[o] = DP[o] + (DV[o] + ax) * dt; Q[o + 1] = DP[o + 1] + (DV[o + 1] + ay) * dt; Q[o + 2] = DP[o + 2] + (DV[o + 2] + az) * dt; }
      if (TN_STAGE) {   // (sph18 tentstage: never more than TN_DGAP from where it is going, its velocity what it moved: the limit alone has no damping, and a
                        //  ring thrown once swung on round its target by up to 80 cm a frame (A's tail at 61.2-61.6), which the guards then flipped)
        const gx = Q[o] - qx, gy = Q[o + 1] - qy, gz = Q[o + 2] - qz, gm = Math.sqrt(gx * gx + gy * gy + gz * gz); if (gm > TN_DGAP) { const f = TN_DGAP / gm; Q[o] = qx + gx * f; Q[o + 1] = qy + gy * f; Q[o + 2] = qz + gz * f; }
        DV[o] = (Q[o] - DP[o]) / dt; DV[o + 1] = (Q[o + 1] - DP[o + 1]) / dt; DV[o + 2] = (Q[o + 2] - DP[o + 2]) / dt; }
      else { DV[o] += ax; DV[o + 1] += ay; DV[o + 2] += az; }
      DP[o] = Q[o]; DP[o + 1] = Q[o + 1]; DP[o + 2] = Q[o + 2]; } }
  for (let j = 0; j < NR; j++) { const o = j * 3, f = j > 0 && j < NR - 1 ? (TN_CALM ? 0.35 : 0.25) * (1 - B[j]) : 0; for (let c = 0; c < 3; c++) C[o + c] = Q[o + c] + (f > 0 ? f * (Q[o - 3 + c] + Q[o + 3 + c] - 2 * Q[o + c]) : 0); }
  // clear of her and inside the wall again; the radius as the fit allows it there
  const kd = 1 - Math.exp(-dt / 0.12);
  for (let j = 0; j < NR; j++) { const o = j * 3; let r = RR[j];
    if (B[j] < 1) { const kf = k0 + j / TN_SUB, wallToo = kf > 2.5 || k0 > 0;
      tnPushHard(C, o, r + TN_GAP * 0.5);
      if (wallToo && tnClampWall(C, o, r + 0.005, true)) { const sd = bodySD(C[o], C[o + 1], C[o + 2]); if (sd < r + 0.0015) r = Math.max(0.0005, Math.min(r, sd - 0.0015)); } }
    FR[j] = Math.min(RR[j], FR[j] + (RR[j] - FR[j]) * kd, r); RR[j] = Math.max(0.0005, B[j] >= 1 ? RR[j] : FR[j]);
  }
  tnSegClear(RG, NR, B);
}
/* the tube between two rings, measured at its middle: out of her (the move shared by whichever of the two may move), and thinner where
   it cannot be put right */
function tnSegClear(RG, NR, B) {
  const C = RG.c, RR = RG.r, M = tnDraw.m;
  for (let pass = 0; pass < 4; pass++) { let any = false;
    for (let j = 0; j < NR - 1; j++) { const o = j * 3, fa = 1 - (B ? B[j] : 0), fb = 1 - (B ? B[j + 1] : 0), rm = (RR[j] + RR[j + 1]) / 2;
      M[0] = (C[o] + C[o + 3]) / 2; M[1] = (C[o + 1] + C[o + 4]) / 2; M[2] = (C[o + 2] + C[o + 5]) / 2; const x = M[0], y = M[1], z = M[2];
      if (!tnPushHard(M, 0, rm + TN_GAP * 0.5)) continue;
      if (fa + fb < 0.05) { const sd = bodySD(x, y, z); if (sd < rm) { const k = Math.max(0.05, (sd - 0.0015) / rm); RR[j] *= k; RR[j + 1] *= k; } continue; }
      const ex = M[0] - x, ey = M[1] - y, ez = M[2] - z, ga = 2 * fa / (fa + fb), gb = 2 * fb / (fa + fb);
      C[o] += ex * ga; C[o + 1] += ey * ga; C[o + 2] += ez * ga; C[o + 3] += ex * gb; C[o + 4] += ey * gb; C[o + 5] += ez * gb; any = true;
      for (const [q, g] of [[o, ga], [o + 3, gb]]) if (g > 0 && tnClampWall(C, q, RR[q / 3] + 0.005, true)) { const sd = bodySD(C[q], C[q + 1], C[q + 2]); if (sd < RR[q / 3] + 0.0015) RR[q / 3] = Math.max(0.0005, sd - 0.0015); } }
    if (!any) break; }
  for (let j = 0; j < NR - 1; j++) { const o = j * 3, rm = (RR[j] + RR[j + 1]) / 2, sd = bodySD((C[o] + C[o + 3]) / 2, (C[o + 1] + C[o + 4]) / 2, (C[o + 2] + C[o + 5]) / 2);   // what is still in: thinner
    if (sd < rm + 0.001) { const k = Math.max(0.02, (sd - 0.0015) / rm); if (k < 1) { RR[j] *= k; RR[j + 1] *= k; } } }
  for (let j = 0; j < NR; j++) { const o = j * 3, sd = bodySD(C[o], C[o + 1], C[o + 2]); if (sd < RR[j] + 0.001) RR[j] = Math.max(0.0005, Math.min(RR[j], sd - 0.0015)); }
}
tnSettle.q = new Float32Array(96 * 3);
tnDraw.m = new Float32Array(3); tnDraw.t = new Uint8Array(96); tnDraw.g = new Float32Array(96); tnDraw.h = new Uint8Array(96); tnDraw.g2 = new Float32Array(96);
function tnCap(m, T, k, sgn) {                                               // the cut face: a disc of pale pith
  if (TN_PITH) { const RG = sgn > 0 ? T.rings : T.rings2; if (RG && RG.n > 1) { const j = sgn > 0 ? RG.n - 1 : 0, jb = sgn > 0 ? j - 1 : 1, C = RG.c;
    _tn0.set(C[j * 3] - C[jb * 3], C[j * 3 + 1] - C[jb * 3 + 1], C[j * 3 + 2] - C[jb * 3 + 2]); if (_tn0.lengthSq() < 1e-12) _tn0.set(0, 1, 0); _tn0.normalize();
    m.position.set(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]).addScaledVector(_tn0, 0.001); m.quaternion.setFromUnitVectors(_tn1.set(0, 0, 1), _tn0); const r = Math.max(0.002, RG.r[j]) * 1.02; m.scale.set(r, r, r); return; } }
  const o = k * 3, o2 = (k - sgn) * 3, P = T.p; _tn0.set(P[o] - P[o2], P[o + 1] - P[o2 + 1], P[o + 2] - P[o2 + 2]); if (_tn0.lengthSq() < 1e-12) _tn0.set(0, 1, 0); _tn0.normalize();
  m.position.set(P[o], P[o + 1], P[o + 2]).addScaledVector(_tn0, 0.002); m.quaternion.setFromUnitVectors(_tn1.set(0, 0, 1), _tn0); const r = T.rk[k] * 1.02; m.scale.set(r, r, r);
}

/* ---- the frame ---- */
let tnLast = null, tnAcc = 0, tnKey = "";
const tnLive = [];
/* the ropes keep clear of each other: each pair of free points (not the root's, not wound on her) closer than their radii and a gap are
   pushed apart, by how free each is; the bounding boxes skip pairs that are nowhere near */
function tnBox(T, P, n, out) { let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9; for (let k = 0; k < n; k++) { const o = k * 3; if (P[o] < a) a = P[o]; if (P[o] > d) d = P[o]; if (P[o + 1] < b) b = P[o + 1]; if (P[o + 1] > e) e = P[o + 1]; if (P[o + 2] < c) c = P[o + 2]; if (P[o + 2] > f) f = P[o + 2]; } out[0] = a; out[1] = b; out[2] = c; out[3] = d; out[4] = e; out[5] = f; return out; }
const tnBA = new Float32Array(6), tnBB = new Float32Array(6), TN_APART = 0.012;
/* round 16 (bold): the rope holds its length. After each step's contacts and the separation (which leave its segments up to 75% long or
   short), distance-only sweeps over the free span, alternately from each end; a free tentacle's span then follow-the-leader from the
   root (exact). Where its end is wound on her both ends are held and the sweeps converge onto them. What this leaves against her and the
   wall is taken up by the drawn rings (tnSettle / tnGuard), as before. */
const TN_LENIT = PHONE.lite ? 32 : 64, TN_LENW = 1.7;   // (sweeps; over-relaxed: the held span converges in ~60, not ~600)
function tnLen(T) {
  const D = T.D, P = T.p, n = T.n; let kE = D.cut ? T.kc : n - 1;
  for (let k = 1; k <= kE; k++) if (T.pin[k] > 0) { kE = k; break; }
  const held = T.pin[kE] > 0, R = T.rest;
  if (held) { let sum = 0; for (let k = 0; k < kE; k++) sum += R[k];            // both ends held further apart than it is long: it pays out (the muscle lengthens), it does not stretch
    const ch = Math.hypot(P[kE * 3] - P[0], P[kE * 3 + 1] - P[1], P[kE * 3 + 2] - P[2]) * 1.01;
    if (ch > sum && sum > 1e-4) { const f = ch / sum; for (let k = 0; k < kE; k++) R[k] *= f; T.scale *= f; } }
  for (let sw = 0; sw < TN_LENIT; sw++) { const fwd = (sw & 1) === 0;
    for (let q = 0; q < kE; q++) { const k = fwd ? q : kE - 1 - q, i = k * 3, j = i + 3, wa = k === 0 ? 0 : 1, wb = k + 1 === kE && held ? 0 : 1; if (wa + wb === 0) continue;
      const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (sw < TN_LENIT - 4 ? TN_LENW : 1) * (d - R[k]) / d / (wa + wb);
      P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb; } }
  if (!held) for (let k = 0; k < kE; k++) { const i = k * 3, j = i + 3, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = R[k] / d;
    P[j] = P[i] + dx * f; P[j + 1] = P[i + 1] + dy * f; P[j + 2] = P[i + 2] + dz * f; }
}
function tnApart(live, hard) {
  for (let x = 0; x < live.length; x++) for (let y = x + 1; y < live.length; y++) {
    const A = live[x], B = live[y], PA = A.p, PB = B.p; tnBox(A, PA, A.n, tnBA); tnBox(B, PB, B.n, tnBB);
    if (tnBA[0] > tnBB[3] + 0.2 || tnBB[0] > tnBA[3] + 0.2 || tnBA[1] > tnBB[4] + 0.2 || tnBB[1] > tnBA[4] + 0.2 || tnBA[2] > tnBB[5] + 0.2 || tnBB[2] > tnBA[5] + 0.2) continue;
    for (let i = 3; i < A.n; i++) { const fa = 1 - Math.min(1, A.pin[i]); for (let j = 3; j < B.n; j++) { const fb = 1 - Math.min(1, B.pin[j]); if (fa + fb <= 0) continue;
      const oi = i * 3, oj = j * 3, dx = PB[oj] - PA[oi], dy = PB[oj + 1] - PA[oi + 1], dz = PB[oj + 2] - PA[oi + 2], m = A.rk[i] + B.rk[j] + TN_APART, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= m * m) continue; const d = Math.sqrt(d2) || 1e-6, e = (m - d) / d / (fa + fb) * (hard ? 1 : 0.6);
      PA[oi] -= dx * e * fa; PA[oi + 1] -= dy * e * fa; PA[oi + 2] -= dz * e * fa; PB[oj] += dx * e * fb; PB[oj + 1] += dy * e * fb; PB[oj + 2] += dz * e * fb; } }
  }
}
/* and so are the rings that are drawn (after each one's own settling): free rings are moved apart, by how free each is (RG.fb: 1 where it
   is drawn exactly, wound on her or at the root); where neither can move (two coils on her shins pressed together) both are drawn thinner */
function tnRingsApart(live) {
  const L = []; for (const T of live) { L.push(T.rings); if (T.D.cut && T.rings2) L.push(T.rings2); }
  for (let pass = 0; pass < 2; pass++) for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) {
    const A = L[x], B = L[y]; if (A.n < 2 || B.n < 2) continue; const CA = A.c, CB = B.c; tnBox(null, CA, A.n, tnBA); tnBox(null, CB, B.n, tnBB);
    if (tnBA[0] > tnBB[3] + 0.2 || tnBB[0] > tnBA[3] + 0.2 || tnBA[1] > tnBB[4] + 0.2 || tnBB[1] > tnBA[4] + 0.2 || tnBA[2] > tnBB[5] + 0.2 || tnBB[2] > tnBA[5] + 0.2) continue;
    for (let i = 0; i < A.n; i++) { const fa = 1 - (A.fb ? A.fb[i] : 1); for (let j = 0; j < B.n; j++) { const fb = 1 - (B.fb ? B.fb[j] : 1);
      const oi = i * 3, oj = j * 3, dx = CB[oj] - CA[oi], dy = CB[oj + 1] - CA[oi + 1], dz = CB[oj + 2] - CA[oi + 2], m = A.r[i] + B.r[j] + 0.003, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= m * m) continue; const d = Math.sqrt(d2) || 1e-6;
      if (fa + fb < 0.05) { const k = Math.max(0.1, d - 0.003) / (A.r[i] + B.r[j]); A.r[i] *= k; B.r[j] *= k; continue; }
      const e = (m - d) / d / (fa + fb); CA[oi] -= dx * e * fa; CA[oi + 1] -= dy * e * fa; CA[oi + 2] -= dz * e * fa; CB[oj] += dx * e * fb; CB[oj + 1] += dy * e * fb; CB[oj + 2] += dz * e * fb;
      if (fa > 0) tnKeep(A, i); if (fb > 0) tnKeep(B, j); } }
  }
  const evRings = () => { if (TN_EVC.n) for (const RG of L) for (let pass = 0; pass < 3; pass++) { let any = false; for (let i = 1; i < RG.n; i++) { const fa = 1 - (RG.fb ? RG.fb[i] : 1); if (fa > 0.05) { const o = i * 3, x = RG.c[o], y = RG.c[o + 1], z = RG.c[o + 2], r = RG.r[i];
      if (!tnEvPush(RG.c, o, r, 0.015, Math.min(1, 2 * fa))) continue;
      if (bodySD(RG.c[o], RG.c[o + 1], RG.c[o + 2]) < r + 0.002 || tnWallGap(RG.c, o, r + 0.01) < r + 0.004) { RG.c[o] = x; RG.c[o + 1] = y; RG.c[o + 2] = z; continue; }   // (never into her or the wall: there it stays)
      any = true; } } if (!any) break; } };   // (sph18 r19: the drawn free rings off the everters)
  evRings();
  for (const RG of L) { tnSegClear(RG, RG.n, RG.fb); tnGuard(RG, RG.n, !!RG.root); }
  evRings();                                                                 // (and again after the guard: it re-lays rings it cannot clear)
  if (BOLD_STO) tnRingsThin(L);
  if (TN_EV && TN_EVC.n) for (const RG of L) tnEvThin(RG);                  // (sph18 r20: and what is still in an everter, a coil held on her above all, is thinned where the head presses)
}
/* sph18 r20 (snaptrap-tentev), qa19 #7: after the pushes a ring still inside an everter's stalk or head, almost always a coil wound on her that
   a head has come down on (W / S3 head 121.8, L2 / S1 120.3, B / S3 head 120.85), is drawn thinner there, down to 35% of its radius: a dent
   where the head presses, never a move (wound on her, it has nowhere to go). */
function tnEvThin(RG) {
  const E = TN_EVC, b = E.b, C = RG.c, R = RG.r;
  for (let j = 1; j < RG.n; j++) { const o = j * 3, x = C[o], y = C[o + 1], z = C[o + 2], m = R[j] + 0.2;
    if (x < b[0] - m || x > b[3] + m || y < b[1] - m || y > b[4] + m || z < b[2] - m || z > b[5] + m) continue;
    let r = R[j];
    for (let q = 0; q < E.n; q++) { const oq = q * 4, d = Math.hypot(x - E.c[oq], y - E.c[oq + 1], z - E.c[oq + 2]) - E.c[oq + 3] - 0.001; if (d < r) r = d; }
    if (r < R[j]) R[j] = Math.max(0.35 * R[j], r); }
}
/* round 16 (bold): the last word between tentacles. The guard above re-lays rings it cannot clear, which can put two tentacles' rings back
   into each other (two coils on her shins pressed together, the waist coil against an ankle coil when she is balled up). Radii only, never
   a move (so nothing comes back into her or the wall): where two rings still overlap, both are thinned to just meet, a dent where they press. */
function tnRingsThin(L) {
  for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) {
    const A = L[x], B = L[y]; if (A.n < 1 || B.n < 1) continue; const CA = A.c, CB = B.c; tnBox(null, CA, A.n, tnBA); tnBox(null, CB, B.n, tnBB);
    if (tnBA[0] > tnBB[3] + 0.2 || tnBB[0] > tnBA[3] + 0.2 || tnBA[1] > tnBB[4] + 0.2 || tnBB[1] > tnBA[4] + 0.2 || tnBA[2] > tnBB[5] + 0.2 || tnBB[2] > tnBA[5] + 0.2) continue;
    for (let i = 0; i < A.n; i++) for (let j = 0; j < B.n; j++) { const oi = i * 3, oj = j * 3, ra = A.r[i], rb = B.r[j];
      const dx = CB[oj] - CA[oi], dy = CB[oj + 1] - CA[oi + 1], dz = CB[oj + 2] - CA[oi + 2], m = ra + rb + 0.001, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= m * m) continue; const k = Math.max(0, Math.sqrt(d2) - 0.001) / (ra + rb); A.r[i] = Math.max(0.0005, ra * k); B.r[j] = Math.max(0.0005, rb * k); }
  }
}
/* last word: whatever ring or tube middle is still not clear of her (bodySD) or of the drawn wall at its size is drawn thinner there (down
   to a thread), never through either; the root's first points come out of the wall and are left to it */
const TN_WM0 = BOLD_STO ? 0.007 : 0;                                         // (bold: 7 mm more room off the wall as drawn: the guard's wall field and the wall's triangles disagree by a few mm in its folds)
const TN_WMB = 0.004;   // (sph18g, slam only: tentacle B's rings drawn 4 mm further off the wall still: its ring went 4.2 mm through it for one step at 72.55 (clip_check PS1, sph18e), insurance where the guard's field and the wall's triangles disagree)
function tnGuard(RG, NR, root) {
  const TN_WM = TN_WM0 + (SPH_SLAM && tnByKey.B && RG === tnByKey.B.rings ? TN_WMB : 0);
  const C = RG.c, RR = RG.r, M = tnDraw.m, w0 = root ? Math.ceil(3.5 * TN_SUB) : 0;
  const okAt = (o, wallOn) => bodySD(C[o], C[o + 1], C[o + 2]) >= 0.002 && (!wallOn || tnWallGap(C, o, 0.006 + TN_WM) >= 0.003 + TN_WM);
  if (STOWAVE) for (let j = w0; j < NR; j++) stwClampIn(C, j * 3, RR[j] + 0.035);   // (v35: inside the rolling rings' fitted outline too, 12a4; then the tests below)
  for (let j = 1; j < NR; j++) { const o = j * 3, wallOn = j >= w0; if (okAt(o, wallOn)) continue;   // a centre with no room at all (her pressed to the wall)
    for (let it = 0; it < 3; it++) { tnPushHard(C, o, 0.003); if (!wallOn || !tnClampWall(C, o, 0.004 + TN_WM, true)) break; }
    if (!okAt(o, wallOn)) { if (TN_STAGE) { const px = C[o - 3], py = C[o - 2], pz = C[o - 1], dx = C[o] - px, dy = C[o + 1] - py, dz = C[o + 2] - pz; let lo = 0, hi = 1;   // (sph18 tentstage: only as far toward it as it must)
        for (let it = 0; it < 7; it++) { const u = (lo + hi) / 2; C[o] = px + dx * u / 2; C[o + 1] = py + dy * u / 2; C[o + 2] = pz + dz * u / 2; const mid = okAt(o, wallOn);   // (and the tube's middle back to that ring: a thread left across a fold poked 12 mm through the wall, 77.0)
          C[o] = px + dx * u; C[o + 1] = py + dy * u; C[o + 2] = pz + dz * u; if (mid && okAt(o, wallOn)) lo = u; else hi = u; }
        C[o] = px + dx * lo; C[o + 1] = py + dy * lo; C[o + 2] = pz + dz * lo; }
      else { C[o] = C[o - 3]; C[o + 1] = C[o - 2]; C[o + 2] = C[o - 1]; } } }       // folded onto the ring before it: short a segment there, not through anything
  for (let j = 0; j < NR; j++) { const o = j * 3; let r = RR[j];
    const sd = bodySD(C[o], C[o + 1], C[o + 2]) - 0.0015; if (sd < r) r = sd;
    if (j >= w0) { const g = tnWallGap(C, o, r + 0.004 + TN_WM) - 0.002 - TN_WM; if (g < r) r = g; }
    RR[j] = Math.max(0.0005, r); }
  for (let j = 0; j < NR - 1; j++) { const o = j * 3; M[0] = (C[o] + C[o + 3]) / 2; M[1] = (C[o + 1] + C[o + 4]) / 2; M[2] = (C[o + 2] + C[o + 5]) / 2; const rm = (RR[j] + RR[j + 1]) / 2;
    let lim = bodySD(M[0], M[1], M[2]) - 0.0015; if (j >= w0) lim = Math.min(lim, tnWallGap(M, 0, rm + 0.004 + TN_WM) - 0.002 - TN_WM);
    if (lim < 0.0008) { const q = o + 3; C[q] = C[o]; C[q + 1] = C[o + 1]; C[q + 2] = C[o + 2]; RR[j + 1] = Math.min(RR[j + 1], RR[j]); continue; }   // the tube between two clear rings cuts her: folded
    if (lim < rm) { const k = Math.max(0, lim) / rm; RR[j] = Math.max(0.0005, RR[j] * k); RR[j + 1] = Math.max(0.0005, RR[j + 1] * k); } }
}
/* a ring the separation moved: back out of her and inside the wall (they have the last word), thinner if that leaves too little room */
function tnKeep(RG, j) {
  const C = RG.c, o = j * 3; let r = RG.r[j];
  if (tnPushHard(C, o, r + TN_GAP * 0.5)) {}
  if (tnClampWall(C, o, r + 0.005, true)) { const sd = bodySD(C[o], C[o + 1], C[o + 2]); if (sd < r + 0.0015) r = Math.max(0.0005, Math.min(r, sd - 0.0015)); }
  RG.r[j] = r;
}
const tnStats = { ms: 0, steps: 0, drive: 0, step: 0, draw: 0, q: 0, pl: 0, tri: 0, sd: 0 };
/* sph18 round 19 (localStorage `snaptrap-tentev` = on (default) | off): the tentacles never tangle with the everters, their necks or the
   sphincter head. 12dz places its stalks after 12c each frame and already keeps them off the tentacles' drawn rings; this is the other half:
   the stalks as last drawn (12dz SPW_PATH: each row's centre and radius, the head's rows included, and each head mesh's bounding sphere)
   are obstacles here. The rope's free points are pushed off them every step (as tnApart, off each other), the drawn free rings again before
   the guard, and a tentacle's tip target (its hang, its idle home, its reach) keeps a lane round each stalk (TN_EVL). The stalks are a frame
   old here (12c runs first): their margin TN_EVM covers a frame's move. */
const TN_EV = (() => { try { return localStorage.getItem("snaptrap-tentev") !== "off"; } catch (e) { return true; } })();
const TN_EVM = 0.03, TN_EVL = 0.14, TN_EVC = { n: 0, c: new Float32Array(4 * 512), b: new Float64Array(6) }, _tnES = new THREE.Sphere();
function tnEvCaps(t) {
  const E = TN_EVC; E.n = 0; if (!TN_EV || typeof SPW_PATH === "undefined" || !sprGroup.visible) return;
  const b = E.b; b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9;
  const add = (x, y, z, r) => { if (E.n >= 512) return; const o = E.n * 4; E.c[o] = x; E.c[o + 1] = y; E.c[o + 2] = z; E.c[o + 3] = r; E.n++;
    b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], y - r); b[2] = Math.min(b[2], z - r); b[3] = Math.max(b[3], x + r); b[4] = Math.max(b[4], y + r); b[5] = Math.max(b[5], z + r); };
  SPW_PATH.forEach((P, i) => { if (!P || !P.n || P.t === null || P.t > t || t - P.t > 0.12) return;   // (last frame's, or this one's on a re-render)
    for (let w = 1; w < P.n; w++) add(P.c[w * 3], P.c[w * 3 + 1], P.c[w * 3 + 2], P.r[w]);
    const h = SPW_H && SPW_H[i]; if (h && h.g && h.g.visible) { let g = null; h.g.traverse((m) => { if (!g && m.isMesh && m.visible && m.geometry) g = m; });
      if (g) { if (!g.geometry.boundingSphere) g.geometry.computeBoundingSphere(); _tnES.copy(g.geometry.boundingSphere).applyMatrix4(g.matrixWorld); add(_tnES.center.x, _tnES.center.y, _tnES.center.z, 0.8 * _tnES.radius); } } });
}
function tnEvPush(C, o, r, m, f) {   // push the point at C[o] off every stalk row (its radius r, margin m), f of the way; -> moved
  const E = TN_EVC, b = E.b, x0 = C[o], y0 = C[o + 1], z0 = C[o + 2], R = r + m + 0.2;
  if (x0 < b[0] - R || x0 > b[3] + R || y0 < b[1] - R || y0 > b[4] + R || z0 < b[2] - R || z0 > b[5] + R) return false;
  let mv = false;
  for (let q = 0; q < E.n; q++) { const oq = q * 4, dx = C[o] - E.c[oq], dy = C[o + 1] - E.c[oq + 1], dz = C[o + 2] - E.c[oq + 2], mm = r + E.c[oq + 3] + m;
    if (dx > mm || dx < -mm || dy > mm || dy < -mm || dz > mm || dz < -mm) continue; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d >= mm || d < 1e-6) continue;
    const e = (mm - d) / d * f; C[o] += dx * e; C[o + 1] += dy * e; C[o + 2] += dz * e; mv = true; }
  return mv;
}
function tnEvApart(live, f) { if (!TN_EVC.n) return; for (const T of live) { const P = T.p; for (let k = 2; k < T.n; k++) { const w = 1 - Math.min(1, T.pin[k]); if (w > 0) tnEvPush(P, k * 3, T.rk[k], TN_EVM, f * w); } } }
const _tnEA = new Float32Array(3);
function tnEvLane(p) { if (!TN_EVC.n) return; _tnEA[0] = p.x; _tnEA[1] = p.y; _tnEA[2] = p.z; for (let it = 0; it < 3; it++) if (!tnEvPush(_tnEA, 0, 0.06, TN_EVL, 1)) break; p.set(_tnEA[0], _tnEA[1], _tnEA[2]); }
/* sph18 round 19 (localStorage `snaptrap-tentease` = on (default) | off), qa19 issue 16: the guards (lens, her, the wall, each other, the
   everters) moved a drawn ring off the rope's own ring at once: 12% of the ring samples were drawn more than 1 cm further in a frame than the
   rope moved, up to 73 cm, the coils thrashing in the clench. Now the guards' offset (drawn minus the rope's ring) changes by at most TN_GEASEV
   a frame (60 fps; scaled by the frame time) where it can: a ring eased like that is kept only if it, and the tube's middle either side of
   it, is still clear of her and (past the root) the wall; else the guard's own answer stands (it is never drawn through her or the wall).
   r19 batch 3b (qa19 #24): the offsets are eased and then smoothed along the tube, rings wound on her are drawn exactly, and the easing is
   ramped out over 4 rings round anything it must not touch: the tube stays one smooth curve. A seek, a cut in time or a change in ring count starts it over. */
const TN_GEASE = (() => { try { return localStorage.getItem("snaptrap-tentease") !== "off"; } catch (e) { return true; } })();
const TN_GEASEV = 0.006, _tnCM = new Float32Array(3);
function tnCalm(RG, dt, root) {
  const n = RG.n, C = RG.c, RAW = RG.raw; if (!RAW || n < 2) return;
  if (!RG.po || RG.po.length < C.length) { RG.po = new Float32Array(C.length); RG.pn = -1; RG.gd = new Float32Array(C.length); RG.eo = new Float32Array(C.length); RG.wg = new Float32Array(C.length / 3); }
  const PO = RG.po, GD = RG.gd, E = RG.eo, WG = RG.wg, fresh = tnReset || RG.pn !== n || !(dt > 0); RG.pn = n;
  if (fresh) { for (let i = 0; i < n * 3; i++) PO[i] = C[i] - RAW[i]; return; }
  const v = TN_GEASEV * Math.min(3, dt * 60), r0 = root ? 3 * TN_SUB + 1 : 0;
  GD.set(C.subarray(0, n * 3));
  // 1. each ring's offset (drawn minus the rope's ring) eased from last frame's; 2. smoothed along the tube, so the eased tube stays one
  // smooth curve (qa19 #24: eased ring by ring, with some rings falling back, the waist coil broke into folded pieces at 81.3-81.8)
  for (let j = 0; j < n; j++) { const o = j * 3, dx = GD[o] - RAW[o] - PO[o], dy = GD[o + 1] - RAW[o + 1] - PO[o + 1], dz = GD[o + 2] - RAW[o + 2] - PO[o + 2], dl = Math.sqrt(dx * dx + dy * dy + dz * dz), f = dl > v ? v / dl : 1;
    E[o] = PO[o] + dx * f; E[o + 1] = PO[o + 1] + dy * f; E[o + 2] = PO[o + 2] + dz * f; }
  for (let pass = 0; pass < 3; pass++) { let px = E[0], py = E[1], pz = E[2];
    for (let j = 1; j < n - 1; j++) { const o = j * 3, cx = E[o], cy = E[o + 1], cz = E[o + 2]; E[o] = (px + 2 * cx + E[o + 3]) / 4; E[o + 1] = (py + 2 * cy + E[o + 4]) / 4; E[o + 2] = (pz + 2 * cz + E[o + 5]) / 4; px = cx; py = cy; pz = cz; } }
  // 3. how much of the eased tube each ring takes: none where it is wound on her (drawn exactly, as before) or where the eased ring would
  // not clear her or the wall; ramped over 4 rings either side, so nothing kinks where the easing gives way
  const bad = (x, y, z, r, wallOn, gx, gy, gz) => { if (bodySD(x, y, z) < r + 0.002) return true; if (!wallOn) return false; _tnCM[0] = x; _tnCM[1] = y; _tnCM[2] = z; const gl = tnWallGap(_tnCM, 0, r + 0.06); _tnCM[0] = gx; _tnCM[1] = gy; _tnCM[2] = gz; return gl < Math.min(tnWallGap(_tnCM, 0, r + 0.06), r + 0.04); };
  for (let j = 0; j < n; j++) WG[j] = j === 0 || (RG.w[j] || 0) > 0.5 ? 0 : 1;
  for (let round = 0; round < 3; round++) {
    for (let j = 1; j < n; j++) if (WG[j] > 0) WG[j] = Math.min(WG[j], WG[j - 1] + 0.25);
    for (let j = n - 2; j >= 0; j--) if (WG[j] > 0) WG[j] = Math.min(WG[j], WG[j + 1] + 0.25);
    let any = false;
    for (let j = 1; j < n; j++) { const o = j * 3, w = WG[j]; if (w <= 0) { C[o] = GD[o]; C[o + 1] = GD[o + 1]; C[o + 2] = GD[o + 2]; continue; }
      C[o] = GD[o] + (RAW[o] + E[o] - GD[o]) * w; C[o + 1] = GD[o + 1] + (RAW[o + 1] + E[o + 1] - GD[o + 1]) * w; C[o + 2] = GD[o + 2] + (RAW[o + 2] + E[o + 2] - GD[o + 2]) * w; }
    for (let j = 1; j < n; j++) { if (WG[j] <= 0) continue; const o = j * 3;
      let b = bad(C[o], C[o + 1], C[o + 2], RG.r[j], j >= r0, GD[o], GD[o + 1], GD[o + 2]);
      if (!b && j < n - 1) { const q = o + 3; b = bad((C[o] + C[q]) / 2, (C[o + 1] + C[q + 1]) / 2, (C[o + 2] + C[q + 2]) / 2, Math.max(RG.r[j], RG.r[j + 1]), j >= r0, (GD[o] + GD[q]) / 2, (GD[o + 1] + GD[q + 1]) / 2, (GD[o + 2] + GD[q + 2]) / 2); }
      if (b) { WG[j] = 0; any = true; } }
    if (!any) break;
    if (round === 2) C.set(GD.subarray(0, n * 3));                         // (still not clear: the guard's own tube, whole)
  }
  for (let i = 0; i < n * 3; i++) PO[i] = C[i] - RAW[i];
}
/* (snaptrap-tentease) the last word, thin-only: a ring or the tube's middle still closer to her or (past the root) the wall than its radius
   (the guard's own answer in a frame it could not solve) is drawn thinner there for that frame; never moved */
function tnFinalThin(RG, root) {
  const n = RG.n, C = RG.c, R = RG.r, r0 = root ? 3 * TN_SUB + 1 : 0;
  const lim = (x, y, z, wallOn) => { let m = bodySD(x, y, z) - 0.0015; if (wallOn) { _tnCM[0] = x; _tnCM[1] = y; _tnCM[2] = z; m = Math.min(m, tnWallGap(_tnCM, 0, 0.08) - 0.004); } return m; };
  for (let j = 0; j < n; j++) { const o = j * 3, m = lim(C[o], C[o + 1], C[o + 2], j >= r0); if (m < R[j]) R[j] = Math.max(0.0005, m);
    if (j < n - 1) { const mm = lim((C[o] + C[o + 3]) / 2, (C[o + 1] + C[o + 4]) / 2, (C[o + 2] + C[o + 5]) / 2, j >= r0); const rm = (R[j] + R[j + 1]) / 2; if (mm < rm) { const f = Math.max(0.0005, mm) / rm; R[j] *= f; R[j + 1] *= f; } } }
}
function tentAnim(t) {
  const on = escapeAt === null && t >= TNB.emerge && t < T_EPI && stomach.visible;   // (fix18: T_EPI, 01_core)
  tnGroup.visible = on; tnSap.visible = on && t > TNB.cut && t < TNB.cut + 1.6;
  if (!on) { tnLast = null; for (const T of tents) T.drawn = false; return; }
  const T0 = performance.now();
  tnT = t; if (BP.t !== t) updateBodyProxy();
  tnWallGrid();                                                               // collisions are against the wall as it is DRAWN this frame (its triangles), after the soft body's last clamp
  tnSight(); tnEvCaps(t);
  const key = String(escapeAt) + branch, dt = tnLast === null ? 1 : t - tnLast, reset = tnLast === null || dt < 0 || dt > 0.25 || key !== tnKey;
  if (reset && SEEKFIX) tnForget();
  tnLast = t; tnKey = key; tnDt = reset ? 0 : dt; tnReset = reset;
  let steps = 0;
  let hr0 = 1;
  if (PHONE.lite) { if (!reset && dt > 0) { steps = Math.min(4, Math.max(1, Math.ceil(dt * 15 - 1e-9))); const h = clamp(dt / steps, 1 / 240, 1 / 15); hr0 = h / TN_H; TN_H = h; } }
  else if (!reset) { tnAcc += dt; steps = Math.min(24, Math.floor(tnAcc / TN_H)); tnAcc -= steps * TN_H; if (tnAcc > TN_H) tnAcc = 0; } else tnAcc = 0;
  let suck0 = 0; const live = tnLive; live.length = 0;
  for (const T of tents) {
    T.anchor0.copy(T.anchor); T.suck0 = suck0; suck0 += T.n;
    if (typeof stoWallAt === "function") stoWallAt(T.dir, t, T.anchor); else tnWallAt(T.dir.x, T.dir.y, T.dir.z, T.anchor);   // the root rides the flesh (the same material point)
    if (typeof stoWallNormal === "function") { stoWallNormal(T.dir, t, T.nIn); if (T.nIn.dot(_tv.copy(STO).sub(T.anchor)) < 0) T.nIn.negate(); T.nIn.normalize(); }
    else { const sc = stomach.scale; T.nIn.set((STO.x - T.anchor.x) / (sc.x * sc.x), (STO.y - T.anchor.y) / (sc.y * sc.y), (STO.z - T.anchor.z) / (sc.z * sc.z)).normalize(); }
    if (reset || !T.on) T.anchor0.copy(T.anchor);
    T.tg0.set(T.tg); T.pinPrev.set(T.pin); T.pin.fill(0);
    if (TN_LAY) { if (!T.arr) T.arr = new Uint8Array(T.n); for (let k = 0; k < T.n; k++) if (T.pinPrev[k] <= 0 || reset || !T.on) T.arr[k] = reset || !T.on ? 1 : 0; }
    if (!T.D) { T.D = { tip: new V(), home: new V(), grow: 0 }; }
    T.scale = T.scale || 1; tnRadii(T, T.D);                                 // (last frame's stretch: the coil's radii need them before the drive)
    const Ta = performance.now(), D = tnDrive(T, t), Tb = performance.now(); tnStats.drive += Tb - Ta;
    if (TN_EVC.n && D.vis && !D.limb) tnEvLane(D.tip);                       // (sph18 r19: its tip keeps a lane round the everters)
    for (let k = 1; k < T.n; k++) if (T.pin[k] > 0 && T.pinPrev[k] <= 0) { const o = k * 3; T.tg0[o] = T.tg[o]; T.tg0[o + 1] = T.tg[o + 1]; T.tg0[o + 2] = T.tg[o + 2]; }   // newly wound: no stale target to blend from
    T.mesh.visible = D.vis; if (T.mesh2) { T.mesh2.visible = T.caps[1].visible = D.vis && D.cut && t < tsto(T_CLENCH, 1.1); T.caps[0].visible = D.vis && D.cut; }
    if (!D.vis) { T.on = false; T.drawn = false; if (tnSuckers) for (let k = 0; k < T.n; k++) tnSuckers.setMatrixAt(T.suck0 + k, _tnZ); continue; }
    tnRest(T, D); tnRadii(T, D);
    if (reset || !T.on) { tnLay(T, D); T.on = true; T.fresh = true; } else T.fresh = false;
    live.push(T);
  }
  // the ropes step together, so each keeps clear of the others as it moves (a fresh one is laid and pre-rolled first)
  const T1 = performance.now();
  tnHr = 1; if (PHONE.lite && live.some((T) => T.fresh)) { const h = TN_H; TN_H = 1 / 60; for (let s = 0; s < 24; s++) { for (const T of live) if (T.fresh) tnStep(T, T.D, 1); tnApart(live, true); tnEvApart(live, 1); if (BOLD_STO) for (const T of live) if (T.fresh) tnLen(T); } TN_H = h; }
  else if (live.some((T) => T.fresh)) for (let s = 0; s < 40; s++) { for (const T of live) if (T.fresh) tnStep(T, T.D, 1); tnApart(live, true); tnEvApart(live, 1); if (BOLD_STO) for (const T of live) if (T.fresh) tnLen(T); }
  for (const T of live) { const D = T.D; D.dK = BOLD_STO && !T.fresh && steps > 0 ? clamp((D.K || 0) - (D.K0 || 0), -0.03, 0.03) / steps : 0; D.K0 = D.K || 0; }
  for (let s = 0; s < steps; s++) { tnHr = s === 0 ? hr0 : 1; for (const T of live) if (!T.fresh) tnStep(T, T.D, (s + 1) / steps); tnApart(live, false); tnEvApart(live, 0.6); if (BOLD_STO) for (const T of live) if (!T.fresh) tnLen(T); }
  tnStats.step += performance.now() - T1;
  for (const T of live) { const D = T.D;
    { // what is drawn eases after the rope (~70 ms) where it is free: the solver's contacts (her, the wall, the pool) nudge its points every
      // step, and drawn as they fell the span shivered; where it is wound on her it is drawn exactly where the rope is
      if (!T.ps) T.ps = new Float32Array(T.p.length); const a = reset || !T.drawn ? 1 : 1 - Math.exp(-Math.max(0, dt) / 0.07), P = T.p, PS = T.ps;
      for (let k = 0; k < T.n; k++) { const o = k * 3, w = k === 0 ? 1 : Math.min(1, a + T.pin[k] * (1 - a)); PS[o] += (P[o] - PS[o]) * w; PS[o + 1] += (P[o + 1] - PS[o + 1]) * w; PS[o + 2] += (P[o + 2] - PS[o + 2]) * w; } }
    const Tc = performance.now();
    if (D.cut) { tnDraw(T, T.mesh, T.rings, 0, T.kc, T.suck0); tnDraw(T, T.mesh2, T.rings2, T.kc + 1, T.n - 1, T.suck0); }
    else tnDraw(T, T.mesh, T.rings, 0, T.n - 1, T.suck0);
    if (TN_BIND && TN_GEASE && T.lay && T.lay.limb === "waist") tnBindKeep(T, T.rings);
    if (TN_WCAP && !TN_BIND && T.lay && T.lay.limb === "waist") tnWaistCap(T.rings);
    tnStats.draw += performance.now() - Tc;
  }
  { const Tc = performance.now(); tnRingsApart(live);
    if (TN_GEASE) for (const T of live) { tnCalm(T.rings, tnDt, true); if (T.D.cut && T.rings2) tnCalm(T.rings2, tnDt, false); tnFinalThin(T.rings, true); if (T.D.cut && T.rings2) tnFinalThin(T.rings2, false); }
    if (TN_SURF14) for (const T of live) if (T.key === "W") tnSurfThin(T.rings);
    if (TN_CLAY) { const q = tnClenchQ(tnT); for (const T of live) if (tnClenchLay(T, T.rings, q)) tnFinalThin(T.rings, true); }
    for (const T of live) { const D = T.D; T.drawn = true;
      if (D.cut) { tnBuild(T, T.mesh, T.rings, 0, T.kc, T.suck0); tnBuild(T, T.mesh2, T.rings2, T.kc + 1, T.n - 1, T.suck0); tnCap(T.caps[0], T, T.kc, 1); tnCap(T.caps[1], T, T.kc + 1, -1); }
      else tnBuild(T, T.mesh, T.rings, 0, T.n - 1, T.suck0); }
    tnStats.draw += performance.now() - Tc; }
  if (tnSuckers) tnSuckers.instanceMatrix.needsUpdate = true;
  if (tnSap.visible) {                                                      // sap: spat from the stump as it whips back, a dribble from the severed end (a pure function of time since the cut)
    const C = tnByKey.C, tau = t - TNB.cut, py = poolYAt(t), P = C.p, a = C.kc * 3, b = a + 3; if (SPW_NODOTS && BP.t !== t) updateBodyProxy();
    _tn0.set(P[a] - P[a - 3], P[a + 1] - P[a - 2], P[a + 2] - P[a - 1]).normalize();
    for (let i = 0; i < TN_SAP; i++) {
      const fromTip = i % 4 === 3, born = hash(i, 91) * (fromTip ? 0.9 : 0.5), age = tau - born, o = i * 3;
      if (age < 0 || age > 0.75 || (SPW_NODOTS && dropOld(t, age))) { tnSapPos[o + 1] = PARK_Y; continue; }   // (r18d batch 8, mix: ~0.5 s on screen at most, even in the stab's hit-stop)
      const sp = fromTip ? 0.4 : 1.1 + 1.6 * hash(i, 92), vx = _tn0.x * sp + (hash(i, 93) - 0.5) * 0.9, vy = _tn0.y * sp + (hash(i, 94) - 0.2) * 1.1, vz = _tn0.z * sp + (hash(i, 95) - 0.5) * 0.9, q = fromTip ? b : a;
      const y = P[q + 1] + vy * age - 4.9 * age * age; tnSapPos[o] = P[q] + vx * age; tnSapPos[o + 1] = y < py || (SPW_NODOTS && BP.t === t && bodySD(tnSapPos[o], y, P[q + 2] + vz * age) < 0) ? PARK_Y : y; tnSapPos[o + 2] = P[q + 2] + vz * age;
    }
    tnSapGeo.attributes.position.needsUpdate = true;
  }
  tnStats.ms = performance.now() - T0; tnStats.steps = steps;
}
/* hook: straight after the gut's own pass (13_vines.js hooks applyPose the same way) */
try { const _gutAnim0 = gutAnim; gutAnim = function (t, real) { _gutAnim0(t, real); tentAnim(t); }; }
catch (e) { console.warn("tentacles not hooked; call tentAnim(t) after gutAnim(t, real)", e); }
/* test hooks: what is drawn, as spheres (ring centres and the points midway between rings): [x, y, z, r, flags] with flags 1 = at the root
   (it comes out of the wall there), 2 = wound on her; and the points themselves for the seek test */
window.__tent = {
  stats: tnStats, beats: TNB, tents,
  samples: () => { const out = [];
    for (const T of tents) { if (!tnGroup.visible || !T.mesh.visible) continue;
      for (const [RG, k0, vis] of [[T.rings, 0, true], [T.rings2, T.kc + 1, T.mesh2 && T.mesh2.visible]]) { if (!RG || !vis) continue;
        for (let j = 0; j < RG.n; j++) { const o = j * 3, fl = (k0 === 0 && j / TN_SUB < 3.5 ? 1 : 0) | (RG.w[j] > 0.5 ? 2 : 0); out.push(RG.c[o], RG.c[o + 1], RG.c[o + 2], RG.r[j], fl, T.i);
          if (j < RG.n - 1) out.push((RG.c[o] + RG.c[o + 3]) / 2, (RG.c[o + 1] + RG.c[o + 4]) / 2, (RG.c[o + 2] + RG.c[o + 5]) / 2, (RG.r[j] + RG.r[j + 1]) / 2, fl, T.i); } } }
    return out; },
  points: () => tents.filter((T) => T.on).map((T) => Array.from(T.p)),
  squeeze: () => { const W = stoWave(tnT); return [stoSqueezeAt(tnT, char.position), W.crush, W.rings.length]; },   // (sph18 tentstage: tools/tent_move.js)
  ev: () => (typeof SPW_PATH === "undefined" ? null : { P: SPW_PATH, H: SPW_H, S: SPW, C: TN_EVC, tn: tnT }),   // (sph18 r19: tools/tent_ev.js, the everters' and the sphincter head's drawn paths)
  wallGap: (x, y, z) => { tnDraw.m[0] = x; tnDraw.m[1] = y; tnDraw.m[2] = z; return tnWallGap(tnDraw.m, 0); },
};
setTimeout(() => { try { const r0 = window.__anim.ropes; window.__anim.ropes = () => r0().concat(window.__tent.points()); } catch (e) {} }, 0);
