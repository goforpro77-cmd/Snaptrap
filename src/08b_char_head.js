/* ---------- head: a sculpted sphere (muzzle, cheekbones, brow, eye sockets) with a real jaw, painted in sphere space ---------- */
MATDEF.fluff = { color: 0xffffff, vc: true };
const HC = bpos(R.head).add(new V(0, 0.106, 0.008));                      // head centre, bind pose (char space)
const HSX = 0.105, HSY = 0.11, HSZ = 0.107;
const FEL = FOPT.face === "4";                                             // (round 17, face 4: a fuller feline muzzle with whisker pads)
const muzW = (x, y, z) => Math.exp(-((y + 0.37) ** 2) / (FEL ? 0.058 : 0.05) - (x * x) / (FEL ? 0.09 : 0.075)) * Math.pow(Math.max(0, z), 2);
/* round 17 ear designs (FOPT.ear): where the ear root sits on the head (unit-sphere dir), how it is turned (x back, y round to face out,
   z splayed out), its height H and half-width W (m), where it is widest (vc, of the height), how broad the base stays (base), its
   thickness, how deeply it is cupped, and the paint. D is the classic ear (built by the old earGeo below). */
const EARD = {
  A: { pos: [0.5, 0.82, -0.06], rot: [-0.05, 0.22, -0.18], H: 0.185, W: 0.066, vc: 0.28, base: 0.96, th: 0.0065, cup: 1.35, inner: 0.8, bar: [0.4, 0.58], tufts: 1 },
  B: { pos: [0.56, 0.74, -0.04], rot: [-0.04, 0.3, -0.34], H: 0.15, W: 0.07, vc: 0.46, base: 0.82, th: 0.0075, cup: 1.6, inner: 0.78, bar: [0.42, 0.66], tufts: 0.7, spot: 1 },
  C: { pos: [0.44, 0.86, -0.04], rot: [-0.04, 0.2, -0.21], H: 0.17, W: 0.064, vc: 0.3, base: 0.97, th: 0.0065, cup: 1.75, inner: 0.8, bar: [0.36, 0.54], tufts: 1.5, wisp: 1,   // (r17 v2: broad as a serval's, 75 % of its height, high and close)
       pose: { back: 1.2, out: 0.5, twist: 1.4, fwd: 0.3, cup: 0.85 } },   // (r17 v3: pinned further round so the dark back faces out, the pale cup shrinks into the shell)
  D: { pos: [0.58, 0.74, -0.1], rot: [-0.08, 0.32, -0.2] } };
const EARO = EARD[FOPT.ear] || EARD.D;
const earTip = (s, t) => new V(0, (EARO.H || 0.17) * t, 0).applyEuler(new THREE.Euler(EARO.rot[0], s * EARO.rot[1], s * EARO.rot[2]));   // (a point up the ear's spine at fraction t, in the ear bone's frame: springs 11a, proxy 11b, contact 10a)
try { const LP = window.__LAB && window.__LAB.pose; if (LP && EARO.pose) LP.split(",").forEach((v, i) => { if (v !== "" && isFinite(+v)) EARO.pose[["back", "out", "twist", "fwd", "cup"][i]] = +v; }); } catch (e) {}   // (lab only: ?pose=back,out,twist,fwd,cup)
const earW = (o, v) => o.W * (v < o.vc ? lerp(o.base, 1, Math.sin(Math.PI / 2 * v / o.vc)) : Math.sqrt(Math.max(0, 1 - ((v - o.vc) / (1 - o.vc)) ** 2)));   // the outline: broad base, oval top
function headShape(x, y, z) {
  let px = x, py = y, pz = z;
  const m = muzW(x, y, z);
  pz += (FEL ? 0.4 : 0.33) * m; py += 0.02 * m;
  if (FEL) for (const s of [-1, 1]) pz += 0.055 * Math.exp(-((x - s * 0.115) ** 2) / 0.007 - ((y + 0.37) ** 2) / 0.007) * Math.max(0, z);   // whisker pads
  pz -= 0.12 * Math.pow(Math.abs(x), 2) * Math.max(0, z) * sm(-0.6, 0.2, y);
  const low = Math.max(0, -y);
  px *= 1 - 0.34 * Math.pow(low, 1.4) * (0.55 + 0.45 * Math.max(0, z));                                         // jaw narrows to a small chin
  if (y < -0.5) pz -= 0.3 * (-0.5 - y) * Math.max(0, z) * (1 - m);
  for (const s of [-1, 1]) px += s * 0.08 * Math.exp(-((y + 0.12) ** 2) / 0.05) * Math.pow(Math.max(0, s * x), 2) * Math.max(0, z + 0.3);   // cheekbones
  pz += 0.05 * Math.exp(-((y - 0.28) ** 2) / 0.012 - (x * x) / 0.25) * Math.max(0, z);                          // brow ridge
  for (const s of [-1, 1]) pz -= 0.06 * Math.exp(-((x - s * 0.345) ** 2) / 0.03 - ((y - 0.12) ** 2) / 0.02) * Math.max(0, z);   // eye sockets
  pz -= 0.03 * Math.exp(-((y + 0.2) ** 2) / 0.01 - (x * x) / 0.01) * Math.max(0, z) * 0;                       // (reserved)
  if (z < 0) pz *= 1.07;
  if (y > 0.3) py *= 1 + 0.04 * (y - 0.3);
  return new V(px * HSX, py * HSY, pz * HSZ);
}
const hpt = (x, y, z, off = 0) => { const d = new V(x, y, z).normalize(); const p = headShape(d.x, d.y, d.z), n = headNrm(d); return HC.clone().add(p).addScaledVector(n, off); };
function headNrm(d) { const e = 0.01, a = new V(1, 0, 0); if (Math.abs(d.x) > 0.9) a.set(0, 1, 0);
  const t1 = new V().crossVectors(d, a).normalize(), t2 = new V().crossVectors(d, t1).normalize();
  const p0 = headShape(d.x, d.y, d.z), q1 = d.clone().addScaledVector(t1, e).normalize(), q2 = d.clone().addScaledVector(t2, e).normalize();
  const n = new V().crossVectors(headShape(q1.x, q1.y, q1.z).sub(p0), headShape(q2.x, q2.y, q2.z).sub(p0)).normalize(); if (n.dot(d) < 0) n.negate(); return n; }

/* the painted head: base orange, cream muzzle/cheeks/throat, cream around the eyes, dark lip line, whisker dots, cheek spots */
/* the face needs the vertices: 96 x 112 over the sphere (about 12 columns across the mouth). The lip band is cut open from corner to corner
   (MOUTH_CUT); the jaw alone opens the middle (MOUTH_W), the corners are opened by the face morphs (11c). */
const HEAD_ROWS = 96, HEAD_COLS = 112, LIP_ROW = 62, MOUTH_W = 0.17, MOUTH_CUT = 0.3;
const lipY0 = Math.cos(LIP_ROW / HEAD_ROWS * Math.PI), lipY1 = Math.cos((LIP_ROW + 1) / HEAD_ROWS * Math.PI), LIP_MID = lerp(lipY0, lipY1, 0.55);
function headColor(x, y, z) {
  const O = [228, 130, 36], C = [252, 238, 210], D = [52, 32, 18], K = [22, 12, 8];
  const front = Math.max(0, z), m = muzW(x, y, z);
  let col = O;
  const h = Math.sin(x * 91.3 + y * 47.1 + z * 13.7) * 43758.5; const n = h - Math.floor(h);
  // cream: muzzle, lower face, chin and throat
  let cr = sm(0.25, 0.55, m) + sm(-0.3, -0.48, y) * sm(0.2, 0.5, z) * sm(0.55, 0.3, Math.abs(x)) + sm(-0.6, -0.85, y);
  for (const s of [-1, 1]) cr += 0.55 * Math.exp(-(((x - s * 0.36) ** 2) / 0.014 + ((y + 0.02) ** 2) / 0.006)) * front;           // pale mask round the eyes
  cr = clamp(cr, 0, 1); col = col.map((v, i) => lerp(v, C[i], cr));
  // dark marks: forehead stripes, a line from the eye down the cheek, spots on the cheeks and the back of the head
  if (front > 0.4 && y > 0.36 && y < 0.9) for (const k of [-0.16, -0.055, 0.055, 0.16]) if (Math.abs(x - k * (1 - (y - 0.36) * 0.5)) < 0.022) col = D;
  for (const s of [-1, 1]) { const t = clamp((0.0 - y) / 0.3, 0, 1); const lx = s * lerp(0.47, 0.6, t), ly = lerp(-0.02, -0.28, t); if (y < 0.0 && y > -0.3 && Math.hypot(x - lx, y - ly) < 0.024 && z > 0) col = D; }
  for (const s of [-1, 1]) for (const [cx, cy, r] of [[0.66, -0.12, 0.04], [0.74, 0.02, 0.035], [0.62, -0.3, 0.03], [0.8, -0.2, 0.03]]) if (qh2(s * x - cx, y - cy) < r && z > -0.1) col = D;
  if (z < 0.1 && y < 0.55 && y > -0.7) for (const k of [-0.24, -0.08, 0.08, 0.24]) if (Math.abs(x - k) < 0.04 + 0.01 * Math.sin(y * 9)) col = D;
  if (z < -0.2 && Math.sin(x * 17 + 1.3) * Math.sin(y * 15) * Math.sin(z * 13 + 0.7) > 0.5) col = D;
  // whisker pads: rows of dots on the muzzle
  if (front > 0.6) for (const s of [-1, 1]) for (const [dx, dy] of [[0.07, -0.33], [0.11, -0.32], [0.14, -0.36], [0.09, -0.37], [0.12, -0.4]]) if (Math.hypot(x - s * dx, y - dy) < 0.012) col = D;
  // the philtrum and the lip line (the band between LIP_ROW and the next is cut open for the mouth; paint it dark for the corners)
  if (front > 0.5 && Math.abs(x) < 0.012 && y < -0.3 && y > lipY0) col = D;
  if (front > 0.4 && Math.abs(y - LIP_MID) < 0.026 * (1 - 0.6 * sm(0.1, MOUTH_CUT, Math.abs(x))) && Math.abs(x) < MOUTH_CUT + 0.01) col = K;
  if (front > 0.4) for (const s of [-1, 1]) if (Math.hypot(x - s * (MOUTH_CUT + 0.012), y - (LIP_MID + 0.012)) < 0.013) col = K;   // corners turn up a touch
  // round 17 faces: the serval's tear marks (inner corner of each eye down beside the muzzle), freckle spots (3), spotted whisker pads (4)
  if (FOPT.face !== "1" && front > 0.3) for (const s of [-1, 1]) { const t = clamp((-0.06 - y) / 0.27, 0, 1), lx = s * lerp(0.12, 0.2, t);
    if (y < -0.04 && y > -0.34 && Math.abs(x - lx) < 0.017 * (1 - 0.45 * t)) col = D; }
  if (FOPT.face === "3" && front > 0.5) for (const s of [-1, 1]) for (const [cx, cy, r] of [[0.05, -0.16, 0.014], [0.1, -0.13, 0.015], [0.085, -0.2, 0.013], [0.15, -0.17, 0.014], [0.25, -0.14, 0.013], [0.21, -0.21, 0.012], [0.31, -0.1, 0.012]])
    if (Math.hypot(x - s * (cx + (s > 0 ? 0.008 : 0)), y - cy) < r) col = col.map((v, i) => lerp(v, [120, 62, 30][i], 0.85));
  if (FEL && front > 0.6) for (const s of [-1, 1]) for (const [dx, dy] of [[0.07, -0.33], [0.11, -0.32], [0.155, -0.335], [0.09, -0.37], [0.13, -0.37], [0.175, -0.375], [0.11, -0.41], [0.15, -0.415]]) if (Math.hypot(x - s * dx, y - dy) < 0.014) col = D;
  return col.map((v) => clamp(v * (0.93 + 0.12 * n), 0, 255));
}
TX.head = (() => { const W = 1024, H = 512, [c, g] = cnv(W, H), img = g.createImageData(W, H);
  for (let py = 0; py < H; py++) { const th = ((py + 0.5) / H) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let px = 0; px < W; px++) { const ph = ((px + 0.5) / W) * Math.PI * 2, col = headColor(-Math.cos(ph) * st, ct, Math.sin(ph) * st), o = (py * W + px) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255; } }
  g.putImageData(img, 0, 0); const r = rnd(41); strokes(g, W, H, 3000, ["rgba(255,250,235,.12)", "rgba(80,40,10,.08)"], 6, 1, r, 0, 0.4); return c; })();

/* The detailed head is built only for the detailed model set (LOOK contract). The face rig it leaves behind:
   R.mouth (jaw)  R.pupils[] (dilation, children of R.gaze[])  R.gaze[] (iris + pupil slide over the eyeball)  R.lids[] (upper)  R.lidsLo[] (lower)
   R.brows[]  R.nose  R.tears[] (wet-eye highlights, scaled in)  R.ears[]  and R.face = the head skin's morph table (CPU blend shapes, applied by 11c). */
if (!LOOK.ps1) {
  /* ---- head mesh: UV sphere deformed by headShape, the lip band cut open, the lower jaw weighted to R.mouth ---- */
  const B = gbuf("skin", "head"), base = B.n, cols = HEAD_COLS + 1, P = [], D = [];
  for (let iy = 0; iy <= HEAD_ROWS; iy++) { const v = iy / HEAD_ROWS, th = v * Math.PI;
    for (let ix = 0; ix <= HEAD_COLS; ix++) { const u = ix / HEAD_COLS, ph = u * Math.PI * 2;
      const d = new V(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); D.push(d); P.push(HC.clone().add(headShape(d.x, d.y, d.z))); } }
  // close the lips at rest: the rows either side of the cut meet, so only the jaw and the lip morphs open the mouth
  for (let ix = 0; ix <= HEAD_COLS; ix++) { const i0 = LIP_ROW * cols + ix, i1 = i0 + cols, d = D[i0];
    const k = sm(MOUTH_CUT + 0.04, MOUTH_CUT, Math.abs(d.x)) * sm(0.38, 0.5, d.z); if (k <= 0) continue;
    const mid = P[i0].clone().lerp(P[i1], 0.55); P[i0].lerp(mid, k); P[i1].lerp(mid, k); }
  const N = P.map(() => new V());
  const cut = (iy, ix) => { if (iy !== LIP_ROW) return false; const d0 = D[iy * cols + ix], d1 = D[iy * cols + ix + 1]; return d0.z > 0.45 && d1.z > 0.45 && Math.abs(d0.x) < MOUTH_CUT && Math.abs(d1.x) < MOUTH_CUT; };
  const tris = [];
  for (let iy = 0; iy < HEAD_ROWS; iy++) for (let ix = 0; ix < HEAD_COLS; ix++) {
    if (cut(iy, ix)) continue;
    const a = iy * cols + ix + 1, b = iy * cols + ix, c = (iy + 1) * cols + ix, d = (iy + 1) * cols + ix + 1;
    if (iy !== 0) tris.push([a, b, d]); if (iy !== HEAD_ROWS - 1) tris.push([b, c, d]);
  }
  for (const [a, b, c] of tris) { const n = new V().crossVectors(P[b].clone().sub(P[a]), P[c].clone().sub(P[a])); N[a].add(n); N[b].add(n); N[c].add(n); }
  // weld the seam and the poles so the normals don't crease
  const key = (p) => `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}`, acc = new Map();
  P.forEach((p, i) => { const k = key(p); acc.set(k, (acc.get(k) || new V()).add(N[i])); }); P.forEach((p, i) => N[i].copy(acc.get(key(p))).normalize());
  for (let i = 0; i < P.length; i++) { const d = D[i], iy = Math.floor(i / cols), ix = i % cols;
    const below = iy > LIP_ROW ? 1 : 0, soft = sm(lipY0 + 0.1, lipY0 - 0.16, d.y), sharp = sm(MOUTH_CUT - 0.01, MOUTH_W - 0.05, Math.abs(d.x)) * sm(0.3, 0.6, d.z);
    let jw = lerp(soft, below, sharp) * sm(-0.45, 0.2, d.z) * (1 - 0.35 * sm(-0.75, -0.95, d.y));
    pushVert(B, P[i], N[i], ix / HEAD_COLS, 1 - iy / HEAD_ROWS, [[R.head, 1 - jw], [R.mouth, jw]]); }
  for (const [a, b, c] of tris) B.idx.push(base + a, base + b, base + c);

  /* ---- blend shapes for the skin: each is a sparse list of vertex offsets (metres, bind space), blended on the CPU by 11c.
     s = -1 her left, +1 her right. yl = height above the closed lip line (unit-sphere units). ---- */
  { const morphs = {}, g2 = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy));
    const def = (name, fn) => { const idx = [], dl = []; for (let i = 0; i < P.length; i++) { const d = D[i]; if (d.z < 0.15) continue; const iy = Math.floor(i / cols);
        const v = fn(d, d.y - LIP_MID, iy <= LIP_ROW, Math.abs(d.x), Math.sign(d.x) || 1, sm(0.15, 0.5, d.z)); if (!v) continue;
        if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) < 2e-5) continue; idx.push(base + i); dl.push(v[0], v[1], v[2]); }
      morphs[name] = { idx: new Int32Array(idx), d: new Float32Array(dl) }; };
    const side = (s, x) => sm(-0.05, 0.05, s * x);
    for (const [s, n] of [[-1, "L"], [1, "R"]]) {
      def("browUp" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.33, d.y - 0.38, 0.22, 0.14) * f; return [0, 0.0065 * w, 0.001 * w]; });
      def("squint" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.36, d.y + 0.07, 0.2, 0.085) * f; return [0, 0.0055 * w, 0.0018 * w]; });
      def("cheek" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.5, d.y + 0.2, 0.2, 0.14) * f; return [s * 0.0035 * w, 0.007 * w, 0.0045 * w]; });
      // snarl: the upper lip peels up off the teeth, most over the fang, tethered a little at the philtrum
      def("snarl" + n, (d, yl, up, ax, sx, f) => { if (!up) return null; const w = lerp(0.6, 1, sm(0, 0.1, ax)) * sm(0.36, 0.2, ax) * side(s, d.x) * sm(0.24, 0, yl) * f; return [0, 0.0125 * w, 0.0035 * w * sm(0.12, 0, yl)]; });
      // corners: pulled out and back (wide), up (smile) or down (frown); cornerOpen parts the lips out to the corner
      def("wide" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.31, yl, 0.17, 0.17) * f; return [s * 0.0105 * w, 0, -0.0075 * w]; });
      def("smile" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.31, yl, 0.2, 0.19) * f; return [s * 0.0065 * w, 0.0115 * w, -0.005 * w]; });
      def("frown" + n, (d, yl, up, ax, sx, f) => { const w = g2(d.x - s * 0.31, yl, 0.19, 0.18) * f; return [s * 0.002 * w, -0.0105 * w, -0.002 * w]; });
      def("cornerOpen" + n, (d, yl, up, ax, sx, f) => { const w = sm(0.1, 0.19, ax) * sm(MOUTH_CUT + 0.02, MOUTH_CUT - 0.07, ax) * side(s, d.x) * sm(0.11, 0, Math.abs(yl)) * f; return [0, (up ? 0.004 : -0.0055) * w, 0]; });
    }
    def("browKnit", (d, yl, up, ax, sx, f) => { const w = g2(ax - 0.14, d.y - 0.36, 0.14, 0.11) * f; return [-sx * 0.0045 * w * sm(0, 0.05, ax), -0.003 * w, 0.0028 * w]; });
    def("browSad", (d, yl, up, ax, sx, f) => { const w = g2(ax - 0.15, d.y - 0.41, 0.13, 0.1) * f; return [0, 0.0055 * w, 0.001 * w]; });
    def("nose", (d, yl, up, ax, sx, f) => { const w = g2(d.x, d.y + 0.2, 0.17, 0.12) * f, w2 = g2(ax - 0.15, d.y + 0.13, 0.08, 0.07) * f; return [0, 0.005 * w + 0.003 * w2, -0.001 * w + 0.0035 * w2]; });
    def("loLip", (d, yl, up, ax, sx, f) => { if (up) return null; const w = sm(0.35, 0.2, ax) * sm(-0.22, 0, yl) * f; return [0, -0.0105 * w, 0.002 * w * sm(-0.1, 0, yl)]; });
    def("pucker", (d, yl, up, ax, sx, f) => { const w = g2(d.x, yl, 0.33, 0.2) * f, c = sm(0.12, 0.02, ax) * sm(0.08, 0, Math.abs(yl)) * f; return [-d.x * 0.03 * w, (up ? 0.0022 : -0.0032) * c, 0.0055 * w]; });
    def("pout", (d, yl, up, ax, sx, f) => { const w = g2(d.x, d.y + 0.63, 0.26, 0.13) * f, l = up ? 0 : sm(0.2, 0.05, ax) * sm(-0.12, 0, yl) * f; return [0, 0.0045 * w + 0.002 * l, 0.002 * w + 0.003 * l]; });
    R.face = { base, count: P.length, morphs };
  }

  /* ---- inside the mouth: a dark pocket (top on the head, bottom on the jaw), a tongue, two rows of teeth with real fangs ---- */
  const mc = hpt(0, -0.45, 0.89, -0.03);
  addGeo("skin", "mouth", new THREE.SphereGeometry(1, 18, 14), (MPOCKET ? M4(mc.x, mc.y - 0.003, mc.z, 0, 0, 0, 0.026, 0.018, 0.018) : M4(mc.x, mc.y, mc.z, 0, 0, 0, 0.027, 0.021, 0.027)),   /* (parent: something skin-coloured inside the opening stood in front of the back-faced pocket, a pale plate with the pocket as a dark crescent under it: it read as a grin. The pocket is now drawn on both sides and its front wall sits just behind the teeth, so the opening is dark) */ (p) => { const j = sm(mc.y + 0.007, mc.y - 0.007, p.y); return [[R.head, 1 - j], [R.mouth, j]]; }, FACE20 ? { col: hexRGB(0x38282c) } : {});   /* (face20: the mouth's lining reads dark under any key, never a lit pink shape) */
  addGeo("skin", FACE20 ? "mouth" : "fluff", new THREE.SphereGeometry(1, 12, 8), (FACE20 ? M4(mc.x, mc.y - 0.0185, mc.z - 0.012, 0.22, 0, 0, 0.0085, 0.003, 0.0085) : M4(mc.x, mc.y - 0.0155, mc.z - 0.001, 0.22, 0, 0, 0.0125, 0.0045, 0.018))   /* (face20 batch 16: her tongue lies down and back, well behind her lower teeth: it never shows past them or the lip) */, [[R.mouth, 1]], { col: hexRGB(FACE20 ? 0x503038 : 0xa8444e) });
  { const TB = gbuf("skin", "fluff"), IV = [0.99, 0.96, 0.88], SH = [0.74, 0.66, 0.56];
    const tooth = (x, y0, y1, w, bone, off) => { const b0 = TB.n, zf = (y) => Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
      const q = [[x - w, y0], [x + w, y0], [x - w * 0.72, y1], [x + w * 0.72, y1]].map(([qx, qy]) => hpt(qx, qy, zf(qy), off)), n = headNrm(new V(x, y0, zf(y0)).normalize());
      q.forEach((p, k) => pushVert(TB, p, n, 0, 0, [[bone, 1]], k < 2 ? SH : IV)); TB.idx.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3); };
    const TO = FOPT.teeth, LOW = FACE20 ? 0.028 : 0.11;   /* (face20: the lower teeth are a thin ivory edge along the lip with the dark mouth behind; the deep strip read as a pale oval filling an open cry) */
    /* round 17 teeth: a curved strip of enamel along the lip (T1 a solid band with faint divisions, T2 the same, small and set back behind the lips) */
    const band = (X, n, y0f, y1f, bone, off, divK) => { const b0 = TB.n, zf = (x, y) => Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
      for (let i = 0; i <= n; i++) { const x = lerp(-X, X, i / n), ya = y0f(x), yb = y1f(x), dv = divK && i % divK === 0 && i > 0 && i < n ? 0.84 : 1, nn = headNrm(new V(x, ya, zf(x, ya)).normalize());
        pushVert(TB, hpt(x, ya, zf(x, ya), off(x)), nn, 0, 0, [[bone, 1]], SH.map((c) => c * dv)); pushVert(TB, hpt(x, yb, zf(x, yb), off(x)), nn, 0, 0, [[bone, 1]], IV.map((c) => c * dv)); }
      for (let i = 0; i < n; i++) { const q = b0 + i * 2; TB.idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } };
    const fang = (s, upL, upR, loL, loR, back) => { const up = hpt(s * 0.096, LIP_MID + 0.05, 0.9, -0.0046 - back), lo = hpt(s * 0.083, LIP_MID - 0.045, 0.88, -0.0066 - back);
      addGeo("skin", "fluff", new THREE.ConeGeometry(upR, upL, 6), M4(up.x, up.y - 0.0055 + (0.0135 - upL) * 0.75, up.z, 0.2, 0, Math.PI), [[R.head, 1]], { col: hexRGB(0xfffbee) });
      addGeo("skin", "fluff", new THREE.ConeGeometry(loR, loL, 6), M4(lo.x, lo.y + 0.003 - (0.0085 - loL) * 0.5, lo.z, -0.1, 0, 0), [[R.mouth, 1]], { col: hexRGB(0xfffbee) }); };
    if (TO === "1" || TO === "2") { const hid = TO === "2", q2 = (x, X) => (x / X) ** 2;
      band(0.24, 24, () => LIP_MID + (FACE20 ? 0.03 : 0.1), (x) => LIP_MID + (hid ? 0.01 : -0.006) + 0.012 * q2(x, 0.24), R.head, (x) => (hid ? -0.0064 : -0.0047) - 0.0022 * q2(x, 0.24), 3);
      band(0.21, 22, () => LIP_MID - LOW, (x) => LIP_MID + (hid ? -0.012 : 0.002) - 0.01 * q2(x, 0.21), R.mouth, (x) => (hid ? -0.0078 : -0.0062) - 0.0022 * q2(x, 0.21), 3);
      for (const s of [-1, 1]) hid ? fang(s, 0.009, 0.0024, 0.006, 0.002, 0.0012) : fang(s, 0.011, 0.003, 0.0075, 0.0026, 0.0004);
    } else if (TO === "3") {                                                    // T3: the picket row tidied: no gap, shorter, set back, smaller fangs
      for (let i = -5; i <= 5; i++) { const x = i * 0.042, k = Math.min(2, Math.abs(i));
        tooth(x, LIP_MID + (FACE20 ? 0.03 : 0.1), LIP_MID - 0.005 + 0.012 * k * 0.5, 0.022, R.head, -0.0054 - 0.0006 * Math.abs(i));
        tooth(x * 0.92, LIP_MID - LOW, LIP_MID - 0.002 - 0.008 * k * 0.5, 0.021, R.mouth, -0.007 - 0.0006 * Math.abs(i)); }
      for (const s of [-1, 1]) fang(s, 0.0105, 0.0029, 0.0072, 0.0025, 0.0008);
    } else {
    for (let i = -5; i <= 5; i++) { const x = i * 0.047; if (Math.abs(i) === 2) continue;             // the gap is where the fang sits
      tooth(x, LIP_MID + (FACE20 ? 0.03 : 0.1), LIP_MID - 0.012 + 0.012 * Math.min(2, Math.abs(i)) * 0.5, 0.02, R.head, -0.0042 - 0.0006 * Math.abs(i));
      tooth(x * 0.92, LIP_MID - LOW, LIP_MID + 0.004 - 0.008 * Math.min(2, Math.abs(i)) * 0.5, 0.019, R.mouth, -0.0058 - 0.0006 * Math.abs(i)); }
    for (const s of [-1, 1]) {
      const up = hpt(s * 0.096, LIP_MID + 0.05, 0.9, -0.0046), lo = hpt(s * 0.083, LIP_MID - 0.045, 0.88, -0.0066);
      addGeo("skin", "fluff", new THREE.ConeGeometry(0.0034, 0.0135, 6), M4(up.x, up.y - 0.0055, up.z, 0.2, 0, Math.PI), [[R.head, 1]], { col: hexRGB(0xfffbee) });
      addGeo("skin", "fluff", new THREE.ConeGeometry(0.0029, 0.0085, 6), M4(lo.x, lo.y + 0.003, lo.z, -0.1, 0, 0), [[R.mouth, 1]], { col: hexRGB(0xfffbee) });
    }
    }
  }
  // nose: a small inverted triangle at the top of the muzzle, on its own bone so it lifts with the scrunch
  { const np = hpt(0, -0.25, 0.97, 0.002); R.nose = mkBone(R.head, 0, 0, 0, "nose"); R.nose.position.copy(np.clone().sub(bpos(R.head))); R.nose.userData.p0 = R.nose.position.clone(); char.updateMatrixWorld(true);
    addGeo("skin", "fluff", new THREE.SphereGeometry(1, 10, 8), M4(np.x, np.y, np.z, -0.35, 0, 0, FEL ? 0.0155 : 0.012, FEL ? 0.0095 : 0.0075, FEL ? 0.0085 : 0.007), [[R.nose, 1]], { col: hexRGB(FEL ? 0x7a3c34 : 0x3a2018), shape: (p) => { p.x *= 1 - 0.45 * (1 - (p.y + 1) / 2); } }); }

  if (FEL) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {          // (round 17, face 4: three white whiskers from each pad)
    const p0 = hpt(s * 0.15, -0.34 - 0.035 * k, 0.92, -0.001), dir = new V(s, 0.12 - 0.14 * k, -0.3).normalize();
    loft("skin", "fluff", { col: () => [1, 1, 1], n: 6, seg: 4, capE: 1, ring: (t) => ({ c: p0.clone().addScaledVector(dir, 0.075 * t).add(new V(0, -0.008 * t * t, 0)), rx: 0.0007 * (1 - 0.6 * t), rz: 0.0007 * (1 - 0.6 * t) }), w: () => [[R.head, 1]], uv: () => [0, 0] }); }
  /* ---- eyes: a pale eyeball, an amber iris and slit pupil that slide over it (gaze), an upper and a lower lid that open and close by
     stretching from the socket edge (no gap ever opens behind them), brows, and wet highlights that scale in when her eyes fill ---- */
  R.gaze = []; R.lidsLo = []; R.tears = [];
  for (const s of [-1, 1]) {
    const dir = new V(s * 0.345, 0.12, 0.93).normalize(), E = hpt(dir.x, dir.y, dir.z, 0.0012);
    const zA = headNrm(dir).lerp(new V(s * 0.25, 0, 1).normalize(), 0.55).normalize(), xA = new V(0, 1, 0).cross(zA).normalize(), yA = new V().crossVectors(zA, xA);
    const eq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA)).multiply(new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), s * 0.12));
    const EM = (lx, ly, lz, sx, sy, sz) => new THREE.Matrix4().compose(E.clone().add(new V(lx, ly, lz).applyQuaternion(eq)), eq, new V(sx, sy, sz));
    const EW = 0.0305 * PROP.eye, EH = 0.025 * PROP.eye, hb = bpos(R.head);   // (PROP.eye: a little smaller, round 11)
    const eyeBone = (name, lx = 0, ly = 0, lz = 0) => { const b = mkBone(R.head, 0, 0, 0, name); b.position.copy(E.clone().add(new V(lx, ly, lz).applyQuaternion(eq)).sub(hb)); b.quaternion.copy(eq); b.userData.rest = eq.clone(); b.userData.p0 = b.position.clone(); b.userData.s = s; return b; };
    addGeo("skin", "eye", new THREE.SphereGeometry(1, 20, 14), EM(0, 0, -0.0045, EW, EH, 0.0062), [[R.head, 1]], { uvPos: (p) => [0.04 + 0.02 * p.x, 0.22 + 0.2 * p.y] });   // the white: the pale corner of the iris texture, shaded darker under the lid
    const gz = eyeBone("gaze", 0, -0.001, 0.0008); R.gaze.push(gz);
    const pu = mkBone(gz, 0, 0, 0.0009, "pupil"); pu.userData.s = s; R.pupils.push(pu);
    char.updateMatrixWorld(true);
    { const ig = new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), ip = ig.attributes.position, ic = [];      // the iris: amber, a dark limbal ring, darker under the lid
      for (let k = 0; k < ip.count; k++) { const r = Math.hypot(ip.getX(k), ip.getZ(k)), up = 0.82 + 0.18 * sm(0.9, -0.2, -ip.getZ(k)), ray = 0.93 + 0.07 * Math.sin(Math.atan2(ip.getZ(k), ip.getX(k)) * 14);
        const c = r < 0.62 ? cMixc([1.0, 0.66, 0.1], [0.86, 0.42, 0.05], r / 0.62) : cMixc([0.86, 0.42, 0.05], [0.16, 0.07, 0.02], sm(0.62, 0.97, r)); ic.push(c[0] * up * ray, c[1] * up * ray, c[2] * up * ray); }
      ig.setAttribute("color", new THREE.Float32BufferAttribute(ic, 3));
      addGeo("skin", "fluff", ig, new THREE.Matrix4().multiplyMatrices(gz.matrixWorld, M4(0, 0, 0, Math.PI / 2, 0, 0, 0.0178 * PROP.eye * (FOPT.face === "2" ? 1.04 : 1), 0.0022, 0.0186 * PROP.eye * (FOPT.face === "2" ? 1.04 : 1))), [[gz, 1]]); }
    addGeo("skin", "dark", new THREE.SphereGeometry(1, 14, 8), new THREE.Matrix4().multiplyMatrices(pu.matrixWorld, M4(0, 0, 0, 0, 0, 0, 0.0056 * PROP.eye, 0.0098 * PROP.eye, 0.0017)), [[pu, 1]], { col: hexRGB(0x080404) });
    { const g = FOPT.face === "2" ? 1.35 : 1; addGeo("skin", "glint", new THREE.SphereGeometry(1, 8, 6), EM(-s * 0.006 * g, 0.0065 * g, 0.0046, 0.0032 * g, 0.0032 * g, 0.001), [[R.head, 1]]); }
    addGeo("skin", "glint", new THREE.SphereGeometry(1, 6, 4), EM(s * 0.005, -0.005, 0.0044, 0.0015, 0.0015, 0.0008), [[R.head, 1]]);
    // wet eyes: a bright line of water standing on the lower lid, a second big highlight, a drop gathering at the outer corner
    const tr = eyeBone("tear", 0, -0.012, 0.004); R.tears.push(tr); char.updateMatrixWorld(true);
    const TM = (lx, ly, lz, sx, sy, sz, rz = 0) => new THREE.Matrix4().multiplyMatrices(tr.matrixWorld, M4(lx, ly, lz, 0, 0, rz, sx, sy, sz));
    addGeo("skin", "glint", new THREE.SphereGeometry(1, 10, 5), TM(0, 0.001, 0, 0.019, 0.0024, 0.0012), [[tr, 1]]);
    addGeo("skin", "glint", new THREE.SphereGeometry(1, 8, 6), TM(s * 0.009, 0.013, 0.0008, 0.0052, 0.0042, 0.001), [[tr, 1]]);
    addGeo("skin", "glint", new THREE.SphereGeometry(1, 8, 6), TM(s * 0.02, -0.006, 0.0005, 0.0032, 0.0062, 0.0018, -s * 0.3), [[tr, 1]]);
    addGeo("skin", "glint", new THREE.SphereGeometry(1, 8, 6), TM(-s * 0.012, -0.011, 0.0012, 0.0024, 0.0048, 0.0016, s * 0.15), [[tr, 1]]);
    // lids: caps over the top and bottom of the eye, each on its own bone; a thick liner along the upper rim with a wing at the outer corner
    const lid = eyeBone("lid"); R.lids.push(lid); const lidLo = eyeBone("lidLo"); R.lidsLo.push(lidLo);
    char.updateMatrixWorld(true);
    const TH = 1.15, THL = 0.74, LW = EW * 1.08, LH = EH * 1.1, LD = 0.0078;
    lid.userData.rim = Math.cos(TH) * LH; lid.userData.top = LH; lidLo.userData.rim = -Math.cos(THL) * LH; lidLo.userData.top = -LH;
    addGeo("skin", "fluff", new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, TH), new THREE.Matrix4().multiplyMatrices(lid.matrixWorld, M4(0, 0, -0.0042, 0, 0, 0, LW, LH, LD)), [[lid, 1]], { col: hexRGB(0xf09434) });
    addGeo("skin", "fluff", new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, Math.PI - THL, THL), new THREE.Matrix4().multiplyMatrices(lidLo.matrixWorld, M4(0, 0, -0.0044, 0, 0, 0, LW, LH, LD * 0.96)), [[lidLo, 1]], { col: hexRGB(0xf6c888) });
    const rimY = Math.cos(TH) * LH, rimR = Math.sin(TH);
    const rimPt = (t) => { const a = lerp(0.05, Math.PI - 0.05, t); return new V(Math.cos(a) * LW * rimR, rimY, Math.sin(a) * LD * rimR - 0.0042); };   // front half of the rim
    const lm = lid.matrixWorld.clone();
    loft("skin", "dark", { col: () => hexRGB(0x0e0806), n: 16, seg: 6, capS: 1, capE: 1, ring: (t) => { const p = rimPt(t); const outer = s > 0 ? t < 0.5 : t > 0.5; const w = 0.0011 + 0.0012 * Math.sin(t * Math.PI) + (outer ? 0.0007 * Math.abs(t - 0.5) * 2 : 0); return { c: p.applyMatrix4(lm), rx: w, rz: w * 0.8 }; }, w: () => [[lid, 1]], uv: () => [0, 0] });
    // wing: from the outer corner, up and out
    const oc = rimPt(s > 0 ? 0 : 1), wingT = new V(s * 0.009, 0.0045, -0.003);
    loft("skin", "dark", { col: () => hexRGB(0x0e0806), n: 6, seg: 6, capE: 1, ring: (t) => ({ c: oc.clone().addScaledVector(wingT, t).applyMatrix4(lm), rx: 0.0013 * (1 - 0.8 * t), rz: 0.001 }), w: () => [[lid, 1]], uv: () => [0, 0] });
    if (FOPT.face === "2") for (const [t0, up] of [[0.12, 0.006], [0.22, 0.0068], [0.32, 0.0058]]) {   // (round 17, face 2: three lashes at the outer end of the upper lid)
      const r0 = rimPt(s > 0 ? t0 : 1 - t0), dir = new V(s * 0.6, 1, 0.25).normalize();
      loft("skin", "dark", { col: () => hexRGB(0x0e0806), n: 5, seg: 4, capE: 1, ring: (t) => ({ c: r0.clone().addScaledVector(dir, up * t).add(new V(s * 0.002 * t * t, 0, 0)).applyMatrix4(lm), rx: 0.0011 * (1 - 0.8 * t), rz: 0.0006 }), w: () => [[lid, 1]], uv: () => [0, 0] }); }
    // lower liner: a thin dark line along the rim of the lower lid
    { const rY = -Math.cos(THL) * LH, rR = Math.sin(THL), lm2 = lidLo.matrixWorld.clone();
      loft("skin", "dark", { col: () => hexRGB(0x2a160c), n: 12, seg: 5, capS: 1, capE: 1, ring: (t) => { const a = lerp(0.12, Math.PI - 0.12, t); return { c: new V(Math.cos(a) * LW * rR, rY, Math.sin(a) * LD * 0.96 * rR - 0.0044).applyMatrix4(lm2), rx: 0.0007, rz: 0.0006 }; }, w: () => [[lidLo, 1]], uv: () => [0, 0] }); }
    // brow: a thick dark stroke on its own bone, standing just proud of the fringe so it always reads
    const bc = hpt(s * 0.33, 0.37, 0.88, 0.0025), brow = mkBone(R.head, 0, 0, 0, "brow"); brow.position.copy(bc.clone().sub(hb)); brow.userData.s = s; brow.userData.p0 = brow.position.clone(); R.brows.push(brow);
    char.updateMatrixWorld(true);
    loft("skin", "dark", { col: () => hexRGB(0x4a280e), n: 10, seg: 6, capS: 2, capE: 2, ring: (t) => { const fo = FOPT.face, x = lerp(fo === "2" ? 0.12 : 0.11, fo === "2" ? 0.52 : 0.54, t);
      const y = fo === "2" ? 0.36 + 0.15 * t - 0.14 * t * t : fo === "3" ? 0.345 + 0.035 * t - 0.01 * t * t : 0.34 + 0.075 * t - 0.04 * t * t;   // (round 17: 2 high arches, 3 thick and level)
      const p = hpt(s * x, y, 0.88, 0.0068); return { c: p, rx: fo === "2" ? 0.0036 * (1 - 0.6 * t) + 0.0009 : fo === "3" ? 0.006 * (1 - 0.35 * t) + 0.0013 : 0.0044 * (1 - 0.55 * t) + 0.001, rz: fo === "3" ? 0.0026 : 0.002 }; }, ref: new V(0, 0, 1), w: () => [[brow, 1]], uv: () => [0, 0] });
  }

  /* ---- cheek fluff: tufts flaring out below the cheekbones ---- */
  const tuftLoft = (mat, p0, dir, len, wid, thick, bend, wts, colA, colB, ref) => {
    loft("skin", mat, { n: 7, seg: 6, capE: 1, ref: ref || new V(0, 0, 1), ring: (t) => ({ c: p0.clone().addScaledVector(dir, len * t).add(new V(0, -bend * t * t, 0)), rx: Math.max(0.0006, wid * Math.pow(1 - t, 0.9)), rz: Math.max(0.0005, thick * (1 - t)) }),
      w: (p) => wts(p.distanceTo(p0) / len), col: colA ? (p) => cMixc(colA, colB, clamp(p.distanceTo(p0) / len, 0, 1)) : null, uv: (t, a) => [a, t] });
  };
  for (const s of [-1, 1]) for (const [y, ox, len, wd] of [[-0.12, 0.0, 0.042, 0.016], [-0.27, 0.12, 0.04, 0.015], [-0.42, 0.25, 0.03, 0.012], [-0.2, 0.3, 0.035, 0.013]]) {
    const d = new V(s * 0.9, y, 0.42).normalize(), p0 = hpt(d.x, d.y, d.z, -0.004), out = headNrm(d).add(new V(0, -0.25 - ox, -0.1)).normalize();
    const soft = FOPT.hair !== "0";                                         // (round 17 hair options: shorter, softer cheek tufts, not pale spikes)
    tuftLoft("fluff", p0, out, len * (soft ? 0.6 : 1), wd * (soft ? 1.1 : 1), 0.004, 0.006, () => [[R.head, 1]], FUR_O, soft ? cMixc(FUR_O, FUR_C, 0.55) : FUR_C, new V(0, 1, 0));
  }

  /* ---- ears: tall serval ears, dark backs with a pale spot, orange rims, pale insides with white tufts ---- */
  const earGeo = (W, H, Dp, segs, colf) => { const g = new THREE.SphereGeometry(1, segs, 20), p = g.attributes.position, cols = [];
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), v = (y + 1) / 2;
      const taper = Math.pow(1 - Math.pow(v, 1.7), 0.75) * (0.85 + 0.15 * Math.sin(v * Math.PI));
      p.setXYZ(k, x * W * taper, v * H, z * Dp * (0.4 + 0.6 * taper) + Dp * 1.4 * x * x * taper); cols.push(...(colf ? colf(x, v, z) : [1, 1, 1])); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); cWeldNormals(g); return g; };
  const earCol = (x, v, z) => { if (v > 0.84) return hexRGB(0x2a1a10); if (z < -0.15) return Math.hypot(x / 0.45, (v - 0.42) / 0.13) < 1 ? FUR_C : hexRGB(0x3a2416); if (Math.abs(x) > 0.55 && v > 0.5) return hexRGB(0x4a2c18); return FUR_O; };
  /* round 17 ears (EARO): a cupped shell lofted up an outline that is broad at the base and round at the tip (an oval top, not a point).
     ring(v): half-width w(v), thickness, the cup (edges forward); colf(u across -1..1, v, front) paints it. */
  const earShell = (o, k, thk, colf) => { const NV = 22, NA = 24, g = new THREE.BufferGeometry(), pos = [], cols = [], idx = [];
    for (let i = 0; i <= NV; i++) { const v = i / NV, w = Math.max(1e-4, earW(o, v) * k), t = thk * (0.45 + 0.55 * Math.sqrt(Math.max(0, w / (o.W * k))));
      for (let j = 0; j < NA; j++) { const a = j / NA * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
        pos.push(x * w, v * o.H * k, z * t + o.cup * 0.011 * (1 - v * 0.6) * x * x * k * Math.min(1, w / (o.W * 0.5)));
        cols.push(...(colf ? colf(x, v, z > -0.2) : [1, 1, 1])); } }
    for (let i = 0; i < NV; i++) for (let j = 0; j < NA; j++) { const a0 = i * NA + j, a1 = i * NA + (j + 1) % NA, b0 = a0 + NA, b1 = a1 + NA; idx.push(a0, b0, a1, a1, b0, b1); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const BLK = hexRGB(0x17100b), WH = hexRGB(0xf6f0e4), TAWNY = FUR_O, RIMD = hexRGB(0x2e1c10), MATTE = hexRGB(0xa87648);   // (the rim: muted tawny fur, a dark edge; not the bright orange)
  const earPaint = (o) => (x, v, front) => {
    if (!front) { if (v < 0.1) return TAWNY; const bar = o.spot ? Math.hypot(x / 0.55, (v - (o.bar[0] + o.bar[1]) / 2) / ((o.bar[1] - o.bar[0]) / 2)) < 1 : v > o.bar[0] && v < o.bar[1] - 0.06 * x * x && Math.abs(x) < 0.85;
      return bar ? WH : v < 0.16 ? cMixc(TAWNY, BLK, (v - 0.1) / 0.06) : BLK; }
    if (Math.abs(x) > 0.86) return RIMD;                                                     // the front rim: a dark edge,
    if (Math.abs(x) > 0.6) return cMixc(MATTE, RIMD, sm(0.45, 0.85, v));                     // matte tawny fur inside it, darker toward the tip
    return v > 0.9 ? RIMD : MATTE; };
  for (const s of [-1, 1]) {
    const O = EARO, bp = hpt(s * O.pos[0], O.pos[1], O.pos[2], -0.014), e = mkBone(R.head, 0, 0, 0, "ear"); e.position.copy(bp.clone().sub(bpos(R.head))); e.userData.s = s; R.ears.push(e); if (O.pose) e.userData.cup = mkBone(e, 0, 0, 0, "earCup");   // (round 17: the inside of the cup, shrunk into the shell as the ear pins)
    char.updateMatrixWorld(true);
    const em = new THREE.Matrix4().multiplyMatrices(e.matrixWorld, M4(0, 0, 0, O.rot[0], s * O.rot[1], s * O.rot[2]));
    if (FOPT.ear === "D") {
      const H = 0.17;
      addGeo("skin", "fluff", earGeo(0.052, H, 0.014, 22, earCol), em, [[e, 1]]);
      addGeo("skin", "fluff", earGeo(0.037, H * 0.8, 0.007, 16, null), new THREE.Matrix4().multiplyMatrices(em, M4(0, 0.01, 0.012)), [[e, 1]], { col: hexRGB(0xf3d8c6) });
      for (const [x, y, ang, len] of [[0, 0.012, 0.1, 0.05], [-0.012, 0.01, 0.4, 0.04], [0.012, 0.01, -0.4, 0.04], [-0.006, 0.03, 0.25, 0.04], [0.006, 0.03, -0.25, 0.04]]) {
        addGeo("skin", "fluff", new THREE.ConeGeometry(0.0065, len, 5), new THREE.Matrix4().multiplyMatrices(em, M4(x, y + len / 2, 0.016, 0.25, 0, ang, 1, 1, 0.5)), [[e, 1]], { col: [1, 1, 1] }); }
      continue;
    }
    addGeo("skin", "fluff", earShell(O, 1, O.th, earPaint(O)), em, [[e, 1]]);
    const wc = [[e.userData.cup || e, 1]];
    // the inside: thin pale skin (warmer toward the rim, where the light comes through), standing in the cup
    addGeo("skin", "fluff", earShell(O, O.inner, O.th * 0.5, (x, v) => cMixc(hexRGB(0xf6e6d8), hexRGB(0xffc2a4), 0.45 * sm(0.45, 0.95, Math.abs(x)) * sm(0.15, 0.6, v))),
      new THREE.Matrix4().multiplyMatrices(em, M4(0, O.H * 0.07, O.th * 0.9 + 0.004)), wc);
    // white fur tufts fanning up and out from the bottom of the inside
    const tf = O.tufts;
    for (const [x, y, ang, len] of [[0, 0.012, 0.05, 0.05], [-0.013, 0.01, 0.42, 0.042], [0.013, 0.01, -0.42, 0.042], [-0.007, 0.028, 0.22, 0.045], [0.007, 0.028, -0.22, 0.045], [-0.018, 0.03, 0.6, 0.035], [0.018, 0.03, -0.6, 0.035]]) {
      const L2 = len * tf; addGeo("skin", "fluff", new THREE.ConeGeometry(0.0062, L2, 5), new THREE.Matrix4().multiplyMatrices(em, M4(x, y + L2 / 2, O.th + 0.011, 0.3 + 0.1 * tf, 0, ang, 1, 1, 0.5)), wc, { col: [1, 1, 1] }); }
    if (O.wisp) addGeo("skin", "fluff", new THREE.ConeGeometry(0.004, 0.035, 5), new THREE.Matrix4().multiplyMatrices(em, M4(0, O.H + 0.012, 0, -0.1, 0, 0, 1, 1, 0.6)), [[e, 1]], { col: hexRGB(0x1a120c) });
  }

  /* ---- hair: short choppy blonde. A cap over the skull, choppy bangs, locks framing the face, spiky nape ---- */
  { const HB = (x, y, z, name) => { const b = mkBone(R.head, 0, 0, 0, name); b.position.copy(hpt(x, y, z).sub(bpos(R.head))); return b; };
    R.hair.push(HB(0, 0.62, 0.78, "bangs"), HB(-0.78, 0.25, 0.45, "lockL"), HB(0.78, 0.25, 0.45, "lockR"), HB(0, 0.2, -0.95, "nape"));
    R.hair.forEach((h, i) => { h.userData.i = i; }); char.updateMatrixWorld(true);
    const capG = new THREE.SphereGeometry(1, 32, 22);
    const inHair = (d) => { const line = lerp(0.48, -0.55, sm(0.45, -0.5, d.z)) - 0.1 * sm(0.55, 0.85, Math.abs(d.x)) * sm(-0.2, 0.4, d.z); return d.y > line; };
    const HO = FOPT.hair, crown = HO === "0" ? 0 : HO === "2" ? 0.045 : 0.03;     // (round 17 hair options: a rounder, fuller crown)
    addGeo("skin", "hair", capG, M4(HC.x, HC.y, HC.z), [[R.head, 1]], { shape: (p) => { const d = p.clone().normalize(); const k = inHair(d) ? 1.075 + crown * sm(0.3, 0.9, d.y) + 0.02 * Math.sin(d.x * 23) * Math.sin(d.z * 19) : 0.9; p.copy(headShape(d.x, d.y, d.z).multiplyScalar(k)); },
      col: (p) => { const d = p.clone().sub(HC).normalize(); return d.y < 0 ? [0.88, 0.8, 0.7] : [1, 1, 1]; } });
    // a strand that follows the scalp from root to tip, then lifts off at the end
    const strand = (r0, r1, wid, thick, lift, bone, k0 = 1.07, blunt = HO !== "0") => {   // (blunt: round 17, a rounded lock end, not a needle)
      const a = new V(...r0).normalize(), b = new V(...r1).normalize();
      loft("skin", "hair", { n: 9, seg: 6, capE: 1, capLen: 0.5,
        ring: (t) => { const d = a.clone().lerp(b, t).normalize(); const p = HC.clone().add(headShape(d.x, d.y, d.z).multiplyScalar(k0)).addScaledVector(headNrm(d), 0.002 + lift * t * t); return { c: p, rx: Math.max(0.0007, wid * (blunt ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 4))) * (1 - 0.3 * t) : Math.pow(1 - t, 0.7))), rz: Math.max(0.0005, thick * (1 - 0.6 * t)), e: 2.4 }; },
        ref: headNrm(a.clone().lerp(b, 0.5).normalize()), w: (p) => { const t = clamp(p.clone().sub(HC).normalize().angleTo(a) / Math.max(1e-3, a.angleTo(b)), 0, 1); const k = bone ? 0.85 * sm(0.1, 0.9, t) : 0; return [[R.head, 1 - k], [bone || R.head, k]]; },
        col: (p) => { const t = clamp(p.clone().sub(HC).normalize().angleTo(a) / Math.max(1e-3, a.angleTo(b)), 0, 1); return cMixc([0.8, 0.68, 0.52], blunt ? [1.02, 0.92, 0.7] : [1.04, 1.0, 0.92], sm(0, 0.8, t)); }, uv: (t, u) => [u, t] });
    };
    const [bangs, lockL, lockR, nape] = R.hair;
    if (HO === "1") {          // H1: the classic cut refined: a layered fringe with gaps, three rounded locks a side, no needles
      [[-0.42, 0.36, 0.024], [-0.25, 0.28, 0.028], [-0.07, 0.25, 0.03], [0.11, 0.3, 0.028], [0.29, 0.27, 0.027], [0.45, 0.37, 0.022], [-0.16, 0.34, 0.02], [0.2, 0.36, 0.02]]
        .forEach(([x, y, w]) => strand([x * 0.8, 0.84, 0.5], [x * 1.12, y + 0.2, 0.95], w * 1.3, 0.006, 0.007, bangs, 1.1));
      for (const [s, lk] of [[-1, lockL], [1, lockR]]) [[0.55, 0.6, 0.35, 0.86, -0.3, 0.42, 0.015], [0.7, 0.5, 0.2, 0.93, -0.24, 0.25, 0.015], [0.8, 0.4, 0.0, 0.97, -0.12, 0.0, 0.013]]
        .forEach(([x0, y0, z0, x1, y1, z1, w]) => strand([s * x0, y0, z0], [s * x1, y1, z1], w * 1.7, 0.006, 0.008, lk, 1.09));
      for (let i = 0; i < 9; i++) { const x = lerp(-0.75, 0.75, i / 8), z = -Math.sqrt(Math.max(0.05, 1 - x * x)); strand([x * 0.7, 0.6, z * 0.8], [x * 1.05, -0.5 + 0.08 * Math.abs(Math.sin(i * 2.3)), z * 0.95], 0.03, 0.006, 0.014, nape, 1.08); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; strand([0.1 * Math.cos(a), 1, 0.1 * Math.sin(a)], [0.6 * Math.cos(a + 0.5), 0.72, 0.6 * Math.sin(a + 0.5) - 0.1], 0.03, 0.006, 0.01, null, 1.1); }
    } else if (HO === "2") {   // H2: an adventurer's shag: a fringe swept to her left, choppy layered locks to the jaw, a fuller crown
      [[-0.46, 0.4, 0.026, 0.1], [-0.3, 0.3, 0.03, 0.14], [-0.12, 0.24, 0.032, 0.2], [0.06, 0.2, 0.032, 0.24], [0.24, 0.24, 0.03, 0.26], [0.42, 0.34, 0.026, 0.2], [-0.2, 0.36, 0.022, 0.18], [0.15, 0.32, 0.022, 0.24]]
        .forEach(([x, y, w, sw]) => strand([x * 0.8, 0.86, 0.48], [x * 1.08 - sw, y + 0.18, 0.95], w * 1.3, 0.0065, 0.012, bangs, 1.12));
      for (const [s, lk] of [[-1, lockL], [1, lockR]]) [[0.5, 0.66, 0.4, 0.84, -0.44, 0.45, 0.016], [0.64, 0.56, 0.25, 0.92, -0.58, 0.28, 0.016], [0.6, 0.66, 0.05, 0.95, -0.36, 0.08, 0.015],
        [0.76, 0.46, -0.1, 0.9, -0.62, -0.25, 0.015], [0.7, 0.6, -0.3, 0.8, -0.5, -0.5, 0.014]]
        .forEach(([x0, y0, z0, x1, y1, z1, w]) => strand([s * x0, y0, z0], [s * x1, y1, z1], w * 1.8, 0.0065, 0.022, lk, 1.11));
      for (let i = 0; i < 11; i++) { const x = lerp(-0.78, 0.78, i / 10), z = -Math.sqrt(Math.max(0.05, 1 - x * x)); strand([x * 0.7, 0.62, z * 0.8], [x * 1.08, -0.66 + 0.16 * Math.abs(Math.sin(i * 2.7)), z * 0.96], 0.03, 0.0065, 0.03, nape, 1.1); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; strand([0.1 * Math.cos(a), 1, 0.1 * Math.sin(a)], [0.62 * Math.cos(a + 0.6), 0.68, 0.62 * Math.sin(a + 0.6) - 0.1], 0.032, 0.0065, 0.026, null, 1.12); }
    } else if (HO === "3") {   // H3: tied back: a short fringe swept off the brow, the sides drawn back into the braids, two loose wisps at the temples
      [[-0.36, 0.0], [-0.18, 0.0], [0.0, 0.0], [0.18, 0.0], [0.34, 0.0], [-0.08, 0.0]]
        .forEach(([x], i) => strand([x * 0.75, 0.9, 0.42], [x * 1.1 + 0.22, 0.52 - 0.04 * (i % 2), 0.86], 0.034, 0.006, 0.006, bangs, 1.1));
      for (const s of [-1, 1]) {
        for (const [y0, z0, y1, z1] of [[0.55, 0.45, 0.22, -0.5], [0.4, 0.35, 0.05, -0.62], [0.68, 0.3, 0.35, -0.55], [0.25, 0.3, -0.05, -0.7]]) strand([s * 0.7, y0, z0], [s * 0.62, y1, z1], 0.034, 0.006, 0.004, nape, 1.08);
        strand([s * 0.78, 0.42, 0.48], [s * 0.92, 0.02, 0.5], 0.012, 0.004, 0.01, s < 0 ? lockL : lockR, 1.08);
      }
      for (let i = 0; i < 7; i++) { const x = lerp(-0.6, 0.6, i / 6), z = -Math.sqrt(Math.max(0.05, 1 - x * x)); strand([x * 0.7, 0.62, z * 0.8], [x * 0.5, -0.1, z * 0.98], 0.034, 0.006, 0.006, nape, 1.08); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; strand([0.1 * Math.cos(a), 1, 0.1 * Math.sin(a)], [0.58 * Math.cos(a + 0.4), 0.74, 0.58 * Math.sin(a + 0.4) - 0.12], 0.034, 0.006, 0.006, null, 1.09); }
    } else {
      // bangs: choppy, uneven lengths, the middle ones reaching the brows
      [[-0.44, 0.34, 0.017], [-0.29, 0.27, 0.02], [-0.13, 0.25, 0.021], [0.02, 0.22, 0.02], [0.16, 0.27, 0.021], [0.31, 0.26, 0.019], [0.45, 0.35, 0.016], [-0.21, 0.33, 0.014], [0.09, 0.32, 0.014], [0.38, 0.31, 0.013]]
        .forEach(([x, y, w]) => strand([x * 0.8, 0.82, 0.5], [x * 1.12, y + 0.2, 0.95], w * 1.3, 0.0055, 0.008, bangs, 1.09));
      for (const [s, lk] of [[-1, lockL], [1, lockR]]) {
        [[0.55, 0.6, 0.35, 0.86, -0.42, 0.42, 0.012], [0.7, 0.5, 0.2, 0.93, -0.3, 0.25, 0.012], [0.62, 0.62, 0.45, 0.76, -0.5, 0.52, 0.01], [0.8, 0.4, 0.0, 0.97, -0.15, 0.0, 0.011]]
          .forEach(([x0, y0, z0, x1, y1, z1, w]) => strand([s * x0, y0, z0], [s * x1, y1, z1], w * 1.7, 0.0055, 0.014, lk, 1.08));
      }
      for (let i = 0; i < 9; i++) { const x = lerp(-0.75, 0.75, i / 8), z = -Math.sqrt(Math.max(0.05, 1 - x * x)); strand([x * 0.7, 0.55, z * 0.8], [x * 1.05, -0.62 + 0.1 * Math.abs(Math.sin(i * 2.3)), z * 0.95], 0.024, 0.0055, 0.024, nape, 1.07); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; strand([0.1 * Math.cos(a), 1, 0.1 * Math.sin(a)], [0.55 * Math.cos(a + 0.5), 0.75, 0.55 * Math.sin(a + 0.5) - 0.1], 0.024, 0.0055, 0.016, null, 1.07); }   // the crown, seen once the hat is gone
    }
  }

} else {
  /* PS1 model set: no detailed head. The rig both sets share still has to exist for the springs (11a), the body proxy (11b) and the poses,
     so if the PS1 head has not already made them, the ear and hair bones are put where the detailed head has them (no geometry). */
  if (!R.ears.length) for (const s of [-1, 1]) { const e = mkBone(R.head, 0, 0, 0, "ear"); e.position.copy(hpt(s * EARO.pos[0], EARO.pos[1], EARO.pos[2], -0.014).sub(bpos(R.head))); e.userData.s = s; R.ears.push(e); if (EARO.pose) e.userData.cup = mkBone(e, 0, 0, 0, "earCup"); }
  if (!R.hair.length) { [[0, 0.62, 0.78, "bangs"], [-0.78, 0.25, 0.45, "lockL"], [0.78, 0.25, 0.45, "lockR"], [0, 0.2, -0.95, "nape"]].forEach(([x, y, z, name], i) => { const b = mkBone(R.head, 0, 0, 0, name); b.position.copy(hpt(x, y, z).sub(bpos(R.head))); b.userData.i = i; R.hair.push(b); }); }
  char.updateMatrixWorld(true);
}
/* the hat is built here unless the chosen model set already made its own (R.hat) */
if (!R.hat) {
  /* ---- hat: brown felt, wide brim, dark band, aviator goggles strapped round the crown. A static mesh on its own anchor so it can come off ---- */
  R.hatAnchor = joint(R.head, 0, 0.18, -0.016); R.hatAnchor.rotation.x = -0.26;
  R.hat = new THREE.Group(); R.hatAnchor.add(R.hat);
  const T = R.hat;
  const crownR = (y) => [lerp(0.108, 0.09, y / 0.09), lerp(0.1, 0.083, y / 0.09)];
  loft(T, "felt", { n: 10, seg: 40, capE: 4, capLen: 0.25, ring: (s) => { const y = s * 0.088, [rx, rz] = crownR(y); return { c: new V(0, y, 0), rx, rz, e: 2.2 }; },
    bump: (p, d, s, a, cap) => (cap ? 0 : -0.008 * sm(0.5, 1, s) * gauss((Math.abs(p.x) - 0.04) ** 2, 0.0006) * Math.max(0, d.z)) - (cap ? 0.012 * gauss(p.x * p.x, 0.0012) : 0),
    col: () => [1, 1, 1], uv: (s, a, len) => [a * 3, len * 4], w: () => [] });
  loft(T, "leather", { n: 3, seg: 40, ring: (s) => { const y = 0.004 + 0.02 * s, [rx, rz] = crownR(y); return { c: new V(0, y, 0), rx: rx + 0.002, rz: rz + 0.002, e: 2.2 }; }, col: () => [0.55, 0.5, 0.46], uv: (s, a) => [a * 4, s * 0.3], w: () => [] });
  { // brim: an oval annulus, the front and back dipping, the sides turned up a touch, a rolled edge
    const B2 = gbuf(T, "felt"), b0 = B2.n, segB = 48, rad = 7;
    const brimPt = (a, f) => { const [r0x, r0z] = crownR(0), R1x = 0.205, R1z = 0.195, rx = lerp(r0x, R1x, f), rz = lerp(r0z, R1z, f);
      const y = -0.004 * f - 0.016 * f * f * Math.pow(Math.abs(Math.sin(a)), 2) + 0.012 * f * f * Math.pow(Math.cos(a), 2); return new V(Math.cos(a) * rx, y, Math.sin(a) * rz); };
    for (let i = 0; i <= rad; i++) for (let j = 0; j <= segB; j++) { const a = j / segB * Math.PI * 2, f = i / rad, p = brimPt(a, f);
      const n = new V().crossVectors(brimPt(a + 0.01, f).sub(p), brimPt(a, Math.min(1, f + 0.01)).sub(brimPt(a, Math.max(0, f - 0.01)))).normalize(); if (n.y < 0) n.negate();
      pushVert(B2, p, n, Math.cos(a) * f * 0.5 + 0.5, Math.sin(a) * f * 0.5 + 0.5, [], [0.92, 0.92, 0.92]); }
    for (let i = 0; i < rad; i++) for (let j = 0; j < segB; j++) { const q0 = b0 + i * (segB + 1) + j, q1 = q0 + segB + 1; B2.idx.push(q0, q1, q0 + 1, q0 + 1, q1, q1 + 1); }
    loft(T, "felt", { n: 49, seg: 6, ring: (s) => ({ c: brimPt(s * Math.PI * 2, 1), rx: 0.004, rz: 0.004 }), ref: new V(0, 1, 0), col: () => [0.8, 0.8, 0.8], uv: (s, a) => [s * 8, a], w: () => [] });
  }
  // goggles: a strap round the crown above the band, two brass-rimmed lenses resting on the front of the crown
  loft(T, "strap", { n: 3, seg: 40, ring: (s) => { const y = 0.03 + 0.016 * s, [rx, rz] = crownR(y); return { c: new V(0, y, 0), rx: rx + 0.004, rz: rz + 0.004, e: 2.2 }; }, uv: (s, a) => [s, a * 6], w: () => [] });
  for (const s of [-1, 1]) {
    const gp = new V(s * 0.034, 0.042, crownR(0.04)[1] + 0.012), q = [-0.25, s * 0.32, 0];
    const gm = M4(gp.x, gp.y, gp.z, q[0], q[1], q[2]);
    const rot = (m, rx) => new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, 0, rx, 0, 0));
    addGeo(T, "leather", new THREE.CylinderGeometry(0.022, 0.024, 0.016, 18), rot(gm, Math.PI / 2), [], { col: [0.4, 0.36, 0.33] });
    addGeo(T, "metal", new THREE.TorusGeometry(0.0205, 0.0042, 8, 22), new THREE.Matrix4().multiplyMatrices(gm, M4(0, 0, 0.009)), [], { col: BRASS });
    addGeo(T, "lens", new THREE.CylinderGeometry(0.0185, 0.0185, 0.003, 20), new THREE.Matrix4().multiplyMatrices(gm, M4(0, 0, 0.008, Math.PI / 2, 0, 0)), []);
    addGeo(T, "glint", new THREE.CircleGeometry(0.0045, 8), new THREE.Matrix4().multiplyMatrices(gm, M4(-0.007, 0.007, 0.0102)), []);
  }
  addGeo(T, "metal", new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), M4(0, 0.042, crownR(0.04)[1] + 0.014, 0, 0, Math.PI / 2), [], { col: BRASS });
}
