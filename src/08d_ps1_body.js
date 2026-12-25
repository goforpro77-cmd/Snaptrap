/* ---------- the PS1 model set (LOOK.ps1): kit, atlas, body and clothes ----------
   The same rig, bone names and R.* handles as the detailed set, built the way a 1998 console would have it: ~3,000 faceted
   triangles, one 512x256 hand-painted atlas (nearest filter, no mipmaps, 15-bit colour), light baked into the vertex colours.
   08d  the kit (atlas packer, pixel painters, tube / band / box / strip builders), body, limbs, tail, shirt, boots, gear, backpack
   08e  head, ears, hair, hat, and the face: painted eye / mouth tiles on small quads whose UVs are swapped from FACE
   Three materials share the atlas: "ps1" (opaque), "ps1c" (double-sided cut-out cloth and hair), "ps1f" (the face decals).
   Geometry is triangle soup pushed through the same buffers as the detailed set (gbuf / pushVert), so 08f builds the meshes;
   normals (a blend of face and smooth) and the baked light are worked out there by p1Finish(). */
const P1 = { W: 512, H: 256, rects: {}, cv: null, g: null, tex: null, facet: 0.7, tag: null, face: null };
const p1h = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const p1mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const p1mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const p1n = (x, y, s = 0) => hash(x * 7 + y * 131 + 3, s + 1.37);
/* atlas rectangles: [name, w, h]; packed on shelves, tallest first, 1 px gutters */
const P1_SPEC = [
  ["leg", 64, 128], ["tail", 28, 128], ["torso", 120, 112], ["arm", 48, 96], ["face", 64, 72], ["packBack", 64, 72], ["packSide", 28, 72], ["brim", 64, 64],
  ["shirt", 128, 56], ["bootFoot", 48, 44], ["hair", 80, 40], ["earIn", 20, 36], ["earOut", 20, 36], ["headBack", 32, 32], ["sidePocket", 20, 32],
  ["pocket", 40, 30], ["sleeve", 48, 28], ["bootShaft", 48, 28], ["hand", 32, 28], ["pouch", 28, 28], ["pouchSide", 12, 28], ["bandana", 48, 28], ["packTop", 64, 28], ["roll", 64, 28],
  ["hairTip", 24, 24], ["hatCrown", 96, 22], ["hatTop", 22, 22], ["rollEnd", 22, 22], ["goggle", 16, 16], ["tuft", 12, 16], ["thumb", 8, 16], ["strapV", 8, 48],
  ["neck", 24, 12], ["knot", 12, 12], ["buckle", 14, 12], ["tab", 6, 12], ["bootCuff", 48, 10], ["collar", 96, 8], ["belt", 80, 8], ["strapH", 48, 6], ["brow", 20, 6], ["tear", 8, 8], ["blank", 4, 4],
];
const P1_EYES = [], P1_MOUTHS = ["rest", "smile", "frown", "A", "scream", "O", "U", "E", "M", "F", "snarl", "clench"];
if (FACE20) P1_MOUTHS.push("disgust", "sealed");   // (round 20, face20: 08e paints them)
for (const lid of ["wide", "open"]) for (const pu of ["n", "d"]) for (const gz of ["C", "L", "R", "U", "D"]) P1_EYES.push(`${lid}_${pu}_${gz}`);
for (const lid of ["half", "squint"]) for (const gz of ["C", "L", "R"]) P1_EYES.push(`${lid}_n_${gz}`);
P1_EYES.push("closed");
if (LOOK.ps1) {
  [P1.cv, P1.g] = cnv(P1.W, P1.H); P1.g.imageSmoothingEnabled = false;
  const spec = P1_SPEC.concat(P1_EYES.map((k) => ["eye_" + k, 32, 24]), P1_MOUTHS.map((k) => ["mouth_" + k, 32, 24])).sort((a, b) => b[2] - a[2]);
  /* guillotine packer: best short-side fit into the free rectangles, 1 px gutters */
  const free = [{ x: 0, y: 0, w: P1.W + 1, h: P1.H + 1 }]; let used = 0;
  for (const [name, w0, h0] of spec) { const w = w0 + 1, h = h0 + 1; let best = -1, bs = 1e9;
    free.forEach((f, i) => { if (f.w >= w && f.h >= h) { const sc = Math.min(f.w - w, f.h - h); if (sc < bs) { bs = sc; best = i; } } });
    if (best < 0) throw new Error("ps1 atlas full at " + name);
    const f = free.splice(best, 1)[0]; P1.rects[name] = { x: f.x, y: f.y, w: w0, h: h0, name }; used += w * h;
    if (f.w - w < f.h - h) { free.push({ x: f.x + w, y: f.y, w: f.w - w, h }, { x: f.x, y: f.y + h, w: f.w, h: f.h - h }); }
    else { free.push({ x: f.x + w, y: f.y, w: f.w - w, h: f.h }, { x: f.x, y: f.y + h, w, h: f.h - h }); } }
  P1.used = used / (P1.W * P1.H);
}
/* paint a rect per pixel: fn(fu, fv, x, y) -> [r, g, b] or [r, g, b, a] (0..255), fu / fv at the pixel centre */
function p1Px(name, fn) {
  const r = P1.rects[name], img = P1.g.createImageData(r.w, r.h);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const c = fn((x + 0.5) / r.w, (y + 0.5) / r.h, x, y), o = (y * r.w + x) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = c.length > 3 ? c[3] : 255; }
  P1.g.putImageData(img, r.x, r.y);
}
/* draw into a rect with the 2D context (rect-local pixels, clipped) */
function p1G(name, fn) { const r = P1.rects[name], g = P1.g; g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.translate(r.x, r.y); fn(g, r.w, r.h); g.restore(); }
const p1css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const p1UV = (r, fu, fv) => [(r.x + 0.5 + clamp(fu, 0, 1) * (r.w - 1)) / P1.W, 1 - (r.y + 0.5 + clamp(fv, 0, 1) * (r.h - 1)) / P1.H];
/* palette */
const P1C = { fur: p1h(0xe67e1c), furD: p1h(0xc06410), cream: p1h(0xf9e6bc), spot: p1h(0x4a2810), khaki: p1h(0xb09258), khakiD: p1h(0x80683a), khakiL: p1h(0xccb07a), shorts: p1h(0xa08650),
  top: p1h(0x4c3222), leather: p1h(0x6e4022), leatherD: p1h(0x432412), leatherL: p1h(0x96623a), sock: p1h(0xece7d8), boot: p1h(0x5c3218), sole: p1h(0x24160e), lace: p1h(0xd8c296),
  red: p1h(0xb42a1e), redD: p1h(0x7c1612), felt: p1h(0x664222), feltD: p1h(0x432812), hair: p1h(0xf4c648), hairD: p1h(0xc88a22), hairL: p1h(0xffe690), metal: p1h(0xc4c4bc), brass: p1h(0xb89040), ink: p1h(0x1c0e08) };
/* serval spots on a surface measured in metres (mx wraps every `wrap` cells): returns 0..1 */
function p1Spot(mx, my, wrap, seed = 0, cell = 0.082) {
  const gx = mx / cell, gy = my / cell, ix = Math.floor(gx), iy = Math.floor(gy); let m = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = ix + dx, cy = iy + dy, wx = wrap ? ((cx % wrap) + wrap) % wrap : cx;
    const h1 = hash(wx * 3.1 + cy * 17.7, seed + 0.3), h2 = hash(wx * 5.3 + cy * 11.9, seed + 2.1), h3 = hash(wx + cy * 7.3, seed + 4.4);
    if (h3 < 0.12) continue;
    const px = (cx + 0.5 + (h1 - 0.5) * 0.55) * cell, py = (cy + 0.5 + (h2 - 0.5) * 0.55) * cell, r = 0.015 + 0.009 * h3;
    const d = Math.hypot((mx - px) / (1 + 0.3 * (h1 - 0.5)), (my - py) / (1.15 - 0.3 * h2)); if (d < r) m = 1; }
  return m;
}
const p1Fur = (mx, my, wrap, cream, seed, x, y) => { const c = p1mix(P1C.fur, P1C.cream, clamp(cream, 0, 1)); const s = cream < 0.55 ? p1Spot(mx, my, wrap, seed) : 0;
  return p1mul(s ? P1C.spot : c, 0.95 + 0.1 * p1n(x, y, seed)); };
const p1Cloth = (base, x, y, seed) => p1mul(base, 0.94 + 0.07 * p1n(x, y, seed) + (((x + y) & 1) ? 0.015 : -0.015));

/* ---- geometry: triangle soup into the shared buffers ----
   a vertex is { p: V, uv: [u, v], w: weights, col }; `hint` is a point the face must look away from.
   P1.tag (set with p1Tag) gives each triangle its wear tag from its centroid: fn(c) -> [item, vuln (number | fn(p)), under] or null */
function p1Tag(fn) { P1.tag = fn || null; }
function p1Tri(target, mat, a, b, c, hint) {
  const B = gbuf(target, mat), n = new V().crossVectors(b.p.clone().sub(a.p), c.p.clone().sub(a.p));
  if (n.lengthSq() < 1e-14) return;
  const cen = a.p.clone().add(b.p).add(c.p).multiplyScalar(1 / 3);
  if (hint && n.dot(cen.clone().sub(hint)) < 0) { const t = b; b = c; c = t; n.negate(); }
  n.normalize();
  const tg = P1.tag ? P1.tag(cen) : null; if (tg) wtag(tg[0], tg[1] || 0, tg[2] || 0); else wtag();
  for (const v of [a, b, c]) B.idx.push(pushVert(B, v.p, n, v.uv[0], v.uv[1], v.w, v.col || null));
  wtag();
}
const p1cQuad = (target, mat, a, b, c, d, hint) => { p1Tri(target, mat, a, b, c, hint); p1Tri(target, mat, a, c, d, hint); };
const p1RingPt = (r, a) => { const ca = Math.cos(a), sa = Math.sin(a), e = r.e || 2; return new V(r.c.x + r.rx * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / e), r.c.y, r.c.z + (sa >= 0 ? r.rz : (r.rzB || r.rz)) * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / e)); };
/* a tube of rings. o = { rings: [{ c, rx, rz, rzB?, e?, v, pt?(a) }], seg, rect, w(p), col?(p), a0 (default: seam at the back), mirror (x -> -x),
   U / W (ring axes; default x / z), capS / capE: { v, push } (a fan to the ring centre, pushed along the axis), target, mat, u0, u1 } */
function p1cTube(o) {
  const seg = o.seg, a0 = o.a0 === undefined ? -Math.PI / 2 : o.a0, r = P1.rects[o.rect], target = o.target || "skin", mat = o.mat || "ps1", mx = o.mirror ? -1 : 1;
  const U = o.U || new V(1, 0, 0), W = o.W || new V(0, 0, 1), u0 = o.u0 || 0, u1 = o.u1 === undefined ? 1 : o.u1;
  const fix = (p) => (mx < 0 ? new V(-p.x, p.y, p.z) : p);
  const rows = o.rings.map((rg) => { const row = []; for (let j = 0; j <= seg; j++) { const a = a0 + (j / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = rg.e || 2;
    const p = rg.pt ? rg.pt(a) : rg.c.clone().addScaledVector(U, rg.rx * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / e)).addScaledVector(W, (sa >= 0 ? rg.rz : (rg.rzB || rg.rz)) * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / e));
    const q = fix(p); row.push({ p: q, uv: p1UV(r, lerp(u0, u1, j / seg), rg.v), w: typeof o.w === "function" ? o.w(q) : o.w, col: o.col ? o.col(q) : null }); } return row; });
  const cen = o.rings.map((rg) => fix(rg.c.clone()));
  for (let i = 0; i < rows.length - 1; i++) { const hint = cen[i].clone().add(cen[i + 1]).multiplyScalar(0.5);
    for (let j = 0; j < seg; j++) p1cQuad(target, mat, rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j], hint); }
  const cap = (i, cp, inner) => { if (!cp) return; const axis = cen[i].clone().sub(cen[inner]).normalize(), p = cen[i].clone().addScaledVector(axis, cp.push || 0);
    const v = { p, uv: p1UV(r, (u0 + u1) / 2, cp.v), w: typeof o.w === "function" ? o.w(p) : o.w, col: o.col ? o.col(p) : null };
    for (let j = 0; j < seg; j++) p1Tri(target, mat, rows[i][j], rows[i][j + 1], { ...v, uv: p1UV(r, lerp(u0, u1, (j + 0.5) / seg), cp.v) }, cen[inner]); };
  cap(0, o.capS, 1); cap(rows.length - 1, o.capE, rows.length - 2);
}
/* a raised band (belt, strap, cuff) round a ring profile: ringAt(y, inflate) -> ring; four rings, bevelled */
function p1cBand(o) {
  const mk = (y, k, v) => ({ ...o.ringAt(y, o.infl * k + (o.under || 0)), v, pt: o.ptAt ? (a) => o.ptAt(y, a, o.infl * k + (o.under || 0)) : undefined });
  p1cTube({ ...o, rings: [mk(o.y0, 0.15, 0), mk(o.y0, 1, 0.12), mk(o.y1, o.flare === undefined ? 1 : o.flare, 0.88), mk(o.y1, 0.15, 1)] });
}
/* a box: centre matrix m, size w h d, faces = { px, nx, py, ny, pz, nz: rect name | [rect, u0, v0, u1, v1] } (missing faces are skipped), taper narrows the top */
function p1cBox(target, mat, m, w, h, d, faces, wts, taper = 1, col = null) {
  const P = (x, y, z) => new V(x * w / 2 * (y > 0 ? taper : 1), y * h / 2, z * d / 2 * (y > 0 ? taper : 1)).applyMatrix4(m), cen = new V(0, 0, 0).applyMatrix4(m);
  const F = { px: [[1, 1, 1], [1, 1, -1], [1, -1, -1], [1, -1, 1]], nx: [[-1, 1, -1], [-1, 1, 1], [-1, -1, 1], [-1, -1, -1]], py: [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]],
    ny: [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], pz: [[-1, 1, 1], [1, 1, 1], [1, -1, 1], [-1, -1, 1]], nz: [[1, 1, -1], [-1, 1, -1], [-1, -1, -1], [1, -1, -1]] };
  for (const k in F) { let f = faces[k]; if (!f) continue; if (typeof f === "string") f = [f, 0, 0, 1, 1]; const r = P1.rects[f[0]], uvs = [[f[1], f[2]], [f[3], f[2]], [f[3], f[4]], [f[1], f[4]]];
    const vs = F[k].map((c, i) => { const p = P(...c); return { p, uv: p1UV(r, uvs[i][0], uvs[i][1]), w: typeof wts === "function" ? wts(p) : wts, col }; });
    p1cQuad(target, mat, vs[0], vs[1], vs[2], vs[3], cen); }
}
/* a flat strip along points with surface normals: half-width hw, the rect tiled every `per` quads */
function p1Strip(target, mat, pts, nrm, hw, rect, wts, per = 4, hint = null) {
  const r = P1.rects[rect], n = pts.length, L = [], Rr = [];
  for (let i = 0; i < n; i++) { const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), s = new V().crossVectors(nrm[i], t).normalize();
    L.push(pts[i].clone().addScaledVector(s, -hw)); Rr.push(pts[i].clone().addScaledVector(s, hw)); }
  const vx = (p, u, v) => ({ p, uv: p1UV(r, u, v), w: typeof wts === "function" ? wts(p) : wts });
  for (let i = 0; i < n - 1; i++) { const v0 = (i % per) / per, v1 = v0 + 1 / per, h = hint || pts[i].clone().addScaledVector(nrm[i], -0.05);
    p1cQuad(target, mat, vx(L[i], 0, v0), vx(Rr[i], 1, v0), vx(Rr[i + 1], 1, v1), vx(L[i + 1], 0, v1), h); }
}

if (LOOK.ps1) {
  MATDEF.ps1 = { tex: () => P1.tex, vc: true, emissive: 0x0e0b08 };
  MATDEF.ps1c = { tex: () => P1.tex, vc: true, emissive: 0x0e0b08, side: THREE.DoubleSide, alphaTest: 0.5 };
  MATDEF.ps1f = { tex: () => P1.tex, vc: true, emissive: 0x14100c, alphaTest: 0.5, polyOff: -3 };
  const C = P1C, TAU = Math.PI * 2;
  const stitchRow = (c, x, on = 3, off = 2) => ((x % (on + off)) < on ? p1mix(c, C.khakiL, 0.55) : p1mul(c, 0.8));

  /* ================= painting: body ================= */
  /* torso: u round the body from the spine (0) by her +x side (.25), the front (.5), back to the spine; v from the neck (.575) down to the crotch (-.125) */
  p1Px("torso", (fu, fv, x, y) => {
    const Y = lerp(0.575, -0.125, fv), a = -Math.PI / 2 + fu * TAU, sx = Math.cos(a), fr = Math.sin(a), mx = fu * 0.9;
    const fur = (cr) => p1Fur(mx, Y, 11, cr, 1, x, y);
    if (Y < 0.137) {                                                      // shorts
      let c = p1Cloth(C.shorts, x, y, 3);
      if (Y > 0.096) { c = p1mul(c, 0.86); if (Math.abs(Y - 0.1) < 0.004) c = stitchRow(c, x); }                           // waistband (under the belt)
      if (fr > 0.9 && Math.abs(sx) < 0.05 && Y < 0.1 && Y > -0.07) c = p1mul(c, Math.abs(sx) < 0.02 ? 0.62 : 0.84);        // fly
      if (fr > 0.2 && Math.abs(Math.abs(sx) - (0.52 + (0.09 - Y) * 1.6)) < 0.035 && Y > 0.0 && Y < 0.095) c = p1mul(c, 0.66);   // front pocket slits
      if (fr < -0.5 && Math.abs(Math.abs(sx) - 0.5) < 0.24 && Y > -0.01 && Y < 0.075) { const e = Math.abs(Math.abs(sx) - 0.5) > 0.2 || Y < 0.0 || Y > 0.066; c = e ? p1mul(c, 0.68) : p1mul(c, 0.95); }   // back pockets
      if (Math.abs(fr) < 0.06) c = p1mul(c, 0.78);                                                                        // side seams
      if (fr < -0.97 && Y < 0.09) c = p1mul(c, 0.8);                                                                      // seat seam
      c = p1mul(c, 0.8 + 0.2 * sm(-0.125, -0.03, Y));                                                                     // shade into the crotch
      if (Math.abs(Y + 0.03 - 0.03 * Math.abs(sx)) < 0.005 && fr > 0) c = p1mul(c, 0.84);                                 // hip crease
      return c;
    }
    const neck = fr > 0 ? 0.474 + 0.07 * sx * sx : 0.535, arm = Math.abs(sx) > 0.8 && Y > 0.445, strapGap = Y > 0.492 && Math.abs(sx) > 0.56;
    if (Y >= 0.298 && Y < neck && !arm && !strapGap) {                    // the dark top
      let c = p1Cloth(C.top, x, y, 5);
      if (Y < 0.312) c = p1mul(c, (x & 1) ? 1.35 : 1.1);                                                                  // ribbed hem
      if (neck - Y < 0.008) c = p1mul(c, 1.3);                                                                            // neckline trim
      if (fr > 0) c = p1mul(c, 1 + 0.22 * gauss((Y - 0.425) ** 2, 0.0012) * sm(0.2, 0.7, Math.abs(sx)) - 0.2 * gauss((Y - 0.355) ** 2, 0.0006));   // painted light on the chest, shade beneath
      return c;
    }
    let cr = 0;                                                           // fur: cream belly and throat
    if (Y < 0.3) cr = sm(0.5, 0.92, fr) * sm(0.14, 0.2, Y);
    else cr = sm(0.2, 0.75, fr);
    let c = fur(cr);
    if (Y < 0.3 && fr > 0.98 && Math.abs(Y - 0.172) < 0.006) c = p1mul(c, 0.7);                                           // navel
    if (Y < 0.3 && Y > 0.285) c = p1mul(c, 0.82);                                                                         // shade under the hem
    if (Y < 0.152) c = p1mul(c, 0.84);                                                                                    // and over the belt
    return c;
  });
  /* leg: u from the back (0) by the outside (.25), the front (.5), the inside (.75); v from above the hip (.03) to inside the boot (-.74) */
  p1Px("leg", (fu, fv, x, y) => {
    const Y = lerp(0.03, -0.74, fv), a = -Math.PI / 2 + fu * TAU, out = Math.cos(a), fr = Math.sin(a), mx = fu * 0.49;
    if (Y > -0.152) {                                                     // shorts leg with a rolled cuff
      let c = p1Cloth(C.shorts, x, y, 3);
      if (Y < -0.112) { c = p1mul(p1mix(c, C.khakiL, 0.35), 1.0); if (Math.abs(Y + 0.116) < 0.004) c = stitchRow(c, x); if (Y < -0.146) c = p1mul(c, 0.6); }
      else { if (Math.abs(out - 0.98) < 0.02 || out > 0.985) c = p1mul(c, 0.8); c = p1mul(c, 1 - 0.14 * gauss((Y + 0.06 + 0.03 * fr) ** 2, 0.0002)); if (Y > -0.118 && Y < -0.11) c = p1mul(c, 0.8); }
      return c;
    }
    if (Y < -0.662) {                                                     // sock
      let c = p1mul(C.sock, (x % 3 === 0 ? 0.86 : 1) * (0.96 + 0.05 * p1n(x, y, 8)));
      if (Y > -0.672) c = p1mul(c, 0.82); if (Y < -0.715) c = p1mul(c, 0.7);
      return c;
    }
    let c = p1Fur(mx, Y, 6, 0.75 * sm(0.35, 0.9, -out) * sm(-0.5, -0.18, Y), 2, x, y);
    if (Y > -0.168) c = p1mul(c, 0.8);                                                                                    // shade under the cuff
    c = p1mul(c, 1 + 0.08 * gauss((Y + 0.435) ** 2, 0.0008) * Math.max(0, fr));                                           // knee
    return c;
  });
  /* arm: u as the leg; v from the shoulder cap (+.05) to the wrist (-.55). Glove cuff, strap and buckle at the bottom */
  p1Px("arm", (fu, fv, x, y) => {
    const dY = lerp(0.05, -0.55, fv), a = -Math.PI / 2 + fu * TAU, out = Math.cos(a), fr = Math.sin(a);
    if (dY < -0.452) { let c = p1mul(C.leather, 0.92 + 0.14 * p1n(x, y, 9)); if (dY > -0.462) c = stitchRow(c, x, 2, 2); if (Math.abs(dY + 0.5) < 0.009) { c = p1mul(C.leatherD, 1); if (fr > 0.75) c = Math.abs(dY + 0.5) < 0.005 && fr > 0.93 ? p1mul(C.metal, 0.55) : C.metal; } return c; }
    let c = p1Fur(fu * 0.27, dY, 3, 0.55 * sm(0.3, 0.9, -out) * sm(-0.02, -0.2, dY), 4, x, y);
    if (dY < -0.44) c = p1mul(c, 0.8);
    return c;
  });
  p1Px("neck", (fu, fv, x, y) => p1Fur(fu * 0.33, fv * 0.16, 4, sm(-0.2, 0.6, -Math.cos(fu * TAU)), 6, x, y));
  /* tail: v base -> tip; orange with a cream underside, dark rings with ragged edges, a dark tip */
  p1Px("tail", (fu, fv, x, y) => {
    const jag = ((x + (y >> 3)) % 4 < 2 ? 0.012 : -0.008) + 0.012 * (p1n(x, 0, 12) - 0.5);
    let c = p1mix(C.fur, C.cream, 0.85 * sm(0.5, 0.95, Math.cos(fu * TAU)));
    for (const b of [0.3, 0.46, 0.61, 0.74]) if (fv > b + jag && fv < b + 0.065 - jag) c = C.spot;
    if (fv > 0.87 + jag) c = p1mul(C.spot, 0.85);
    if (fv < 0.22 && p1Spot(fu * 0.3, fv * 0.7, 4, 9, 0.075)) c = C.spot;
    return p1mul(c, 0.94 + 0.1 * p1n(x, y, 13));
  });
  /* hand: v wrist -> fingertips. Fingerless glove (leather, stitched) to the first knuckle, then fur fingers with dark gaps and claw tips */
  p1Px("hand", (fu, fv, x, y) => {
    const face = Math.floor(fu * 4), k = (fu * 4) % 1, broad = face === 1 || face === 3;
    if (fv < 0.6) { let c = p1mul(C.leather, 0.9 + 0.16 * p1n(x, y, 14)); if (fv > 0.54) c = p1mul(C.leatherD, 1); if (broad && Math.abs(fv - 0.36) < 0.03) c = stitchRow(c, x, 2, 1); if (fv < 0.07) c = p1mul(c, 0.75); return c; }
    let c = p1mul(p1mix(C.fur, C.cream, face === 1 ? 0.5 : 0.1), 0.95 + 0.1 * p1n(x, y, 15));
    if (broad && (Math.abs(k - 0.26) < 0.045 || Math.abs(k - 0.5) < 0.045 || Math.abs(k - 0.74) < 0.045)) c = p1mul(C.spot, 0.9);
    if (fv > 0.93) c = p1mul(C.ink, 1.6);
    return c;
  });
  p1Px("thumb", (fu, fv, x, y) => (fv < 0.45 ? p1mul(C.leather, 0.9 + 0.16 * p1n(x, y, 16)) : fv > 0.9 ? p1mul(C.ink, 1.6) : p1mul(C.fur, 0.95 + 0.1 * p1n(x, y, 17))));

  /* ================= painting: clothes and gear ================= */
  /* shirt: u from one front edge round the back to the other; v collar -> hem. Plackets and buttons, chest pockets with flaps, yoke, side seams, folds */
  p1Px("shirt", (fu, fv, x, y) => {
    let c = p1Cloth(C.khaki, x, y, 20); const e = Math.min(fu, 1 - fu), R0 = P1.rects.shirt, px = e * R0.w, py = fv * R0.h;
    if (e < 0.04) { c = p1mul(c, 0.88); if (y % 9 === 4 && px > 1 && px < 4) c = fu < 0.5 ? p1mul(C.leatherD, 1.2) : p1mul(c, 0.6); }           // placket, buttons / holes
    if (px >= 5 && px < 6) c = p1mul(c, 0.8);
    const pk = Math.abs(e - 0.115) * R0.w;                                                                                // chest pockets
    if (pk < 9 && py > 17 && py < 40) { c = p1mix(c, C.khakiL, 0.25); if (pk > 7.6 || py > 38.4) c = p1mul(C.khakiD, 0.9); if (py < 25 - pk * 0.35) { c = p1mix(C.khakiL, C.khaki, 0.4); if (py > 23.4 - pk * 0.35) c = p1mul(C.khakiD, 0.85); } if (pk < 1 && py > 20 && py < 22.5) c = p1mul(C.leatherD, 1.2); }
    if (fv > 0.21 && fv < 0.25 && e > 0.3) c = p1mul(c, fv > 0.235 ? 0.78 : 1.08);                                        // back yoke
    if (Math.abs(e - 0.27) < 0.006) c = p1mul(c, 0.78);                                                                   // side seams
    if (fv > 0.9) { c = p1mul(c, 0.9); if (y === R0.h - 5) c = stitchRow(c, x); }                                         // hem
    for (const [u0, s0] of [[0.2, 0.5], [0.34, -0.4], [0.5, 0.25], [0.66, 0.4], [0.8, -0.5]]) if (Math.abs(fu - u0 - s0 * (fv - 0.5) * 0.12) < 0.008 && fv > 0.3 && fv < 0.88) c = p1mul(c, 0.86);   // folds
    return p1mul(c, 0.93 + 0.1 * sm(0.0, 0.5, fv) - 0.05 * sm(0.6, 1, fv));
  });
  p1Px("collar", (fu, fv, x, y) => { let c = p1Cloth(p1mix(C.khaki, C.khakiL, 0.3), x, y, 21); if (y === 1 || y === P1.rects.collar.h - 2) c = stitchRow(c, x); if (y === P1.rects.collar.h - 1) c = p1mul(c, 0.7); return c; });
  p1Px("sleeve", (fu, fv, x, y) => { let c = p1Cloth(C.khaki, x, y, 22); if (fv > 0.72) { c = p1mix(c, C.khakiL, 0.4); if (Math.abs(fv - 0.76) < 0.03) c = stitchRow(c, x); if (fv > 0.94) c = p1mul(c, 0.65); } else if (fv > 0.66) c = p1mul(c, 0.74);
    if (Math.abs(fu - 0.75) < 0.02) c = p1mul(c, 0.8); if (Math.abs(fu - 0.3 - 0.2 * fv) < 0.02 && fv < 0.6) c = p1mul(c, 0.88); return p1mul(c, 0.92 + 0.12 * sm(0, 0.5, fv)); });
  /* boots: shaft (laces up the front), foot (u round the section from the sole, top at .5; v heel -> toe), folded cuff */
  const laces = (c, k, row, half) => { if (k < half) { c = p1mul(C.leatherD, 0.9); const d = (row + Math.round(k)) % 5; if (d === 0 || ((row - Math.round(k)) % 5 + 5) % 5 === 0) c = C.lace; } else if (k < half + 1.2 && row % 5 === 2) c = C.metal; return c; };
  p1Px("bootShaft", (fu, fv, x, y) => { let c = p1mul(C.boot, 0.9 + 0.18 * p1n(x, y, 30)); c = laces(c, Math.abs(fu - 0.5) * P1.rects.bootShaft.w, y, 4.2); if (Math.abs(fu - 0.5) > 0.47) c = p1mul(c, 0.75); if (fv > 0.86) c = p1mul(c, 0.82); return p1mul(c, 0.9 + 0.2 * (1 - fv)); });
  p1Px("bootFoot", (fu, fv, x, y) => { const k = Math.abs(fu - 0.5); let c = p1mul(C.boot, 0.9 + 0.18 * p1n(x, y, 31));
    if (k > 0.3) c = k > 0.34 ? p1mul(C.sole, (k < 0.39 && x % 3 === 0) ? 1.5 : 1) : p1mul(C.leatherD, 0.8);                // sole and welt
    else { if (fv < 0.52) c = laces(c, k * P1.rects.bootFoot.w, y, 3.6); if (Math.abs(Math.hypot(k * 2.2, fv - 1.02) - 0.34) < 0.02) c = stitchRow(c, x, 2, 1); if (fv > 0.74) c = p1mul(c, 1.14 - 0.5 * k); if (fv < 0.12) c = p1mul(c, 0.82); }
    return c; });
  p1Px("bootCuff", (fu, fv, x, y) => { let c = p1mul(C.leatherL, 0.9 + 0.16 * p1n(x, y, 32)); if (y === 1) c = stitchRow(c, x, 2, 2); if (fv > 0.8) c = p1mul(c, 0.7); if (Math.abs(fu - 0.5) < 0.03) c = p1mul(c, 0.6); return c; });
  const leatherPx = (seed, base = C.leather) => (fu, fv, x, y) => p1mul(base, 0.9 + 0.16 * p1n(x, y, seed));
  p1Px("belt", (fu, fv, x, y) => { let c = leatherPx(33)(fu, fv, x, y); const h = P1.rects.belt.h; if (y === 0 || y === h - 1) c = p1mul(C.leatherD, 0.9); if ((y === 1 || y === h - 2) && x % 3 !== 2) c = p1mix(c, C.lace, 0.55);
    for (const u of [0.05, 0.2, 0.36, 0.64, 0.8, 0.95]) if (Math.abs(fu - u) < 0.012) c = p1mul(C.shorts, 0.82); if (Math.abs(fu - 0.62) < 0.004 || Math.abs(fu - 0.66) < 0.004) c = p1mul(C.ink, 1.5); return c; });
  p1Px("buckle", (fu, fv, x, y) => { const R0 = P1.rects.buckle, e = x < 2 || y < 2 || x >= R0.w - 2 || y >= R0.h - 2; if (e) return p1mul(C.metal, (x + y) % 5 === 0 ? 1.25 : y < 2 || x < 2 ? 1.05 : 0.78); if (Math.abs(x - R0.w * 0.55) < 1) return p1mul(C.metal, 0.9); return p1mul(C.leatherD, 1.1); });
  p1Px("strapH", (fu, fv, x, y) => { let c = leatherPx(34, C.leatherD)(fu, fv, x, y); c = p1mul(c, 1.25); const h = P1.rects.strapH.h; if ((y === 0 || y === h - 1) && x % 3 !== 2) c = p1mix(c, C.lace, 0.5);
    if (Math.abs(fu - 0.25) < 0.075) { c = C.metal; if (Math.abs(fu - 0.25) < 0.04 && y > 0 && y < h - 1) c = p1mul(C.leatherD, 1.2); if (Math.abs(fu - 0.255) < 0.012) c = p1mul(C.metal, 0.8); } return c; });
  p1Px("strapV", (fu, fv, x, y) => { let c = leatherPx(35)(fu, fv, x, y); const w = P1.rects.strapV.w; if (x === 0 || x === w - 1) c = p1mul(C.leatherD, 0.9); if ((x === 1 || x === w - 2) && y % 3 !== 2) c = p1mix(c, C.lace, 0.5); return c; });
  p1Px("tab", (fu, fv, x, y) => { let c = leatherPx(36, C.leatherD)(fu, fv, x, y); c = p1mul(c, 1.25); if (fv > 0.4 && x === 2 && y % 3 === 0) c = p1mul(C.ink, 1.4); return c; });
  const panel = (seed, base, flapV) => (fu, fv, x, y, R0) => { let c = p1mul(base, 0.9 + 0.16 * p1n(x, y, seed)); const e = Math.min(x, y, R0.w - 1 - x, R0.h - 1 - y);
    if (e === 0) c = p1mul(c, 0.62); else if (e === 2 && (x + y) % 3 !== 0) c = p1mix(c, C.lace, 0.5);
    if (flapV) { const edge = flapV * R0.h + 2.5 * Math.cos((fu - 0.5) * Math.PI); if (y < edge) c = p1mul(c, 1.12); if (Math.abs(y - edge) < 1) c = p1mul(c, 0.55); else if (Math.abs(y - edge + 2) < 0.6 && x % 3 !== 0) c = p1mix(c, C.lace, 0.5); }
    return c; };
  const rectPx = (name, fn) => p1Px(name, (fu, fv, x, y) => fn(fu, fv, x, y, P1.rects[name]));
  rectPx("pouch", (fu, fv, x, y, R0) => { let c = panel(40, C.leather, 0.5)(fu, fv, x, y, R0); if (Math.hypot(x - R0.w / 2 + 0.5, y - R0.h * 0.55) < 2) c = C.brass; return c; });
  rectPx("pouchSide", panel(41, p1mul(C.leather, 0.85), 0));
  /* backpack: outer face (flap, two buckled straps, the front pocket is its own box), sides, top; bedroll with a stripe and spiral ends */
  rectPx("packBack", (fu, fv, x, y, R0) => { let c = panel(42, C.leather, 0.46)(fu, fv, x, y, R0);
    for (const u of [0.26, 0.74]) { const k = Math.abs(fu - u) * R0.w; if (k < 3 && fv < 0.62) { c = p1mul(C.leatherD, 1.1); if (k > 2) c = p1mix(c, C.lace, 0.4); if (fv > 0.44 && fv < 0.53) c = k < 1.3 ? p1mul(C.leatherD, 1.2) : C.metal; } }
    return p1mul(c, 0.86 + 0.2 * (1 - fv)); });
  rectPx("packSide", (fu, fv, x, y, R0) => p1mul(panel(43, p1mul(C.leather, 0.88), 0)(fu, fv, x, y, R0), 0.86 + 0.2 * (1 - fv)));
  rectPx("packTop", (fu, fv, x, y, R0) => { let c = panel(44, p1mul(C.leather, 1.08), 0)(fu, fv, x, y, R0); for (const u of [0.26, 0.74]) if (Math.abs(fu - u) * R0.w < 3) c = p1mul(C.leatherD, 1.1); return c; });
  rectPx("pocket", (fu, fv, x, y, R0) => { let c = panel(45, p1mul(C.leather, 0.92), 0.38)(fu, fv, x, y, R0); if (Math.hypot(x - R0.w / 2 + 0.5, y - R0.h * 0.42) < 1.6) c = C.brass; return c; });
  rectPx("sidePocket", panel(46, p1mul(C.leather, 0.84), 0.3));
  p1Px("roll", (fu, fv, x, y) => { let c = p1Cloth(p1h(0x8c7248), x, y, 47); if (Math.abs(fv - 0.12) < 0.05 || Math.abs(fv - 0.88) < 0.05) c = p1mul(p1h(0x5a3a22), 1); if (Math.abs(fv - 0.21) < 0.02 || Math.abs(fv - 0.79) < 0.02) c = p1h(0xcdb684);
    if (Math.abs(fv - 0.32) < 0.045 || Math.abs(fv - 0.7) < 0.045) c = p1mul(C.leather, 1.1); if (x % 9 === 3) c = p1mul(c, 0.84); return p1mul(c, 0.8 + 0.3 * Math.abs(Math.sin(fu * Math.PI * 2 + 0.6))); });
  p1Px("rollEnd", (fu, fv, x, y) => { const dx = fu - 0.5, dy = fv - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); const k = ((r * 9 - a / TAU) % 1 + 1) % 1; return k < 0.3 ? p1h(0x4a3418) : p1mul(p1h(0x8c7248), 0.9 + 0.2 * p1n(x, y, 48)); });
  /* bandana: red with pale paisley flecks, darker folds; the top rows are the neck band */
  p1Px("bandana", (fu, fv, x, y) => { let c = p1mul(C.red, 0.93 + 0.12 * p1n(x, y, 50)); if (hash(Math.floor(x / 3) * 3.3 + Math.floor(y / 3) * 7.1, 5) > 0.8 && (x % 3 === 1) && (y % 3 === 1)) c = p1h(0xf4dcc8);
    if ((x + y * 2) % 11 === 0 || Math.abs(fu - 0.5 - 0.3 * (fv - 0.3)) < 0.015) c = p1mul(c, 0.72); if (fv < 0.2 && y % 3 === 0) c = p1mul(c, 0.76); if (fv > 0.93) c = p1mul(c, 0.7); return c; });
  p1Px("knot", (fu, fv, x, y) => p1mul(Math.abs(fu - fv) < 0.12 || Math.abs(fu + fv - 1) < 0.1 ? C.redD : C.red, 0.95 + 0.1 * p1n(x, y, 51)));

  /* ================= geometry: body ================= */
  const VW = (s) => 0, rg = (r, v, extra) => ({ ...r, v, ...(extra || {}) });
  void VW;
  /* torso: 12 rings x 10, the bust and hips from the same profile as the detailed body. Wear per band: shorts below the belt line, top above the hem */
  { const ys = [-0.125, -0.085, -0.02, 0.06, 0.135, 0.21, 0.298, 0.36, 0.415, 0.475, 0.535, 0.575];
    p1Tag((c) => (c.y < 0.135 ? ["shorts", 0.3, 2] : c.y > 0.298 ? ["top", 0, 0] : null));
    p1cTube({ rect: "torso", seg: 10, w: torsoW, rings: ys.map((y) => ({ c: new V(0, y, torsoRing(y).c.z), v: (0.575 - y) / 0.7, pt: (a) => torsoPt(y, a, 0, false) })), capS: { v: 1, push: 0.012 } }); }
  p1Tag();
  p1cTube({ rect: "neck", seg: 6, rings: [[0.545, 0.06, 0.052, -0.006], [0.63, 0.053, 0.05, -0.002], [0.715, 0.05, 0.05, 0]].map(([y, rx, rz, cz], i) => ({ c: new V(0, y, cz), rx, rz, v: 1 - i / 2 })),
    w: (p) => { const g = sm(0.55, 0.62, p.y), h = sm(0.64, 0.7, p.y); return [[R.spine, 1 - g], [R.neck, g * (1 - h)], [R.head, g * h]]; } });
  /* legs: the shorts leg ends in a stepped, rolled cuff; the sock top is a small flare. Built on the +x leg's profile and mirrored */
  for (const L of [R.legR, R.legL]) {
    const LR = R.legR, lv = (y) => (0.03 - y) / 0.77, ring = (y, infl) => rg(legRing(LR, y, infl), lv(y));
    const outer = (p) => sm(0.0, 0.045, L.s * (p.x - L.s * 0.082));
    p1Tag((c) => (c.y > -0.152 ? ["shorts", (p) => 0.9 * outer(p) * sm(-0.1, -0.15, p.y), 1] : c.y < -0.655 ? ["socks", (p) => 0.35 + 0.65 * sm(-0.74, -0.66, p.y), 1] : null));
    p1cTube({ rect: "leg", seg: 8, mirror: L.s < 0, w: (p) => legW(L, p.y),
      rings: [ring(0.03, 0.01), ring(-0.05, 0.012), ring(-0.115, 0.016), ring(-0.152, 0.019), ring(-0.153, 0.001), ring(-0.25, 0), ring(-0.34, 0), ring(-0.43, 0.003), ring(-0.5, 0), ring(-0.58, 0.002), ring(-0.655, 0), ring(-0.662, 0.007), ring(-0.74, 0.004)] });
    /* boots: shaft, a big folded cuff, and a chunky foot with the sole built in */
    p1Tag(() => ["boots", 0, 0]);
    p1cTube({ rect: "bootShaft", seg: 8, mirror: L.s < 0, w: (p) => legW(L, p.y), rings: [[-0.7, 0.015, 0], [-0.8, 0.019, 0.002], [-0.89, 0.024, 0.007]].map(([y, infl, dz], i) => { const r = legRing(LR, y, infl); r.c.z += dz; return rg(r, i / 2); }) });
    p1Tag(() => ["boots", (p) => 0.55 * sm(-0.75, -0.715, p.y), 2]);
    p1cBand({ rect: "bootCuff", seg: 8, mirror: L.s < 0, w: (p) => legW(L, p.y), ringAt: (y, infl) => legRing(LR, y, infl), y0: -0.708, y1: -0.772, infl: 0.03, flare: 1.12 });
    p1Tag(() => ["boots", 0, 0]);
    { const fm = bwm(LR.ft), k = 1.1, fp = [[-0.066, 0.033, 0.03], [-0.03, 0.041, 0.034], [0.025, 0.045, 0.014], [0.075, 0.048, -0.004], [0.125, 0.045, -0.012], [0.168, 0.034, -0.017]];
      p1cTube({ rect: "bootFoot", seg: 8, mirror: L.s < 0, w: [[L.ft, 1]], U: new V(1, 0, 0), W: new V(0, 1, 0), capS: { v: 0, push: 0.012 }, capE: { v: 1, push: 0.014 },
        rings: fp.map(([z, hw, top], i) => ({ c: new V(0.003, -0.012, z * k).applyMatrix4(fm), rx: hw * k, rz: (top + 0.012) * k, rzB: 0.04, e: 3.4, v: i / (fp.length - 1) })) }); }
  }
  p1Tag();
  /* arms: shoulder cap to wrist, a flared glove cuff; mirrored like the legs */
  for (const A of [R.armR, R.armL]) {
    const AR = R.armR, av = (dy) => (0.05 - dy) / 0.6, ring = (dy, infl) => rg(armRing(AR, SH_Y + dy, infl), av(dy)), mir = A.s < 0;
    p1Tag((c) => (c.y < SH_Y - 0.452 ? ["gloves", (p) => 0.5 * sm(SH_Y - 0.51, SH_Y - 0.455, p.y), 1] : null));
    p1cTube({ rect: "arm", seg: 6, mirror: mir, w: (p) => armW(A, p.y), capS: { v: 0, push: 0.012 },
      rings: [ring(0.04, -0.004), ring(0.0, 0.002), ring(-0.07, 0.001), ring(-0.15, 0), ring(-0.22, 0), ring(-0.275, 0.002), ring(-0.33, 0.002), ring(-0.4, 0), ring(-0.452, 0), ring(-0.455, 0.008), ring(-0.5, 0.0075), ring(-0.548, 0.006)] });
    /* hand: a mitten. Palm, a finger block that curls on the middle finger's two bones, a thumb on its own bones */
    const hp = bpos(AR.hand), [f1, f2] = A.fingers[1], HS = 1.12;
    p1Tag((c) => ["gloves", (p) => (p.y < hp.y - 0.07 ? 0.95 : 0.25), 1]);
    p1cTube({ rect: "hand", seg: 4, a0: -Math.PI * 0.75, mirror: mir, capE: { v: 1, push: 0.006 },
      rings: [[0.004, 0.016, 0.027, 0], [-0.04, 0.0165, 0.034, 0.32], [-0.08, 0.0145, 0.035, 0.6], [-0.116, 0.012, 0.032, 0.8], [-0.15, 0.009, 0.026, 0.97]].map(([y, rx, rz, v]) => ({ c: hp.clone().add(new V(-0.003, y * HS, 0.002)), rx: rx * HS, rz: rz * HS, e: 5, v })),
      w: (p) => { const y = (p.y - hp.y) / HS; return y > -0.06 ? [[A.el, sm(-0.012, 0.006, y)], [A.hand, 1 - sm(-0.012, 0.006, y)]] : y > -0.1 ? [[A.hand, 1]] : y > -0.13 ? [[f1, 1]] : [[f2, 1]]; } });
    { const [t1, t2] = A.thumb, p1 = bpos(t1), p2 = bpos(t2), dir = p2.clone().sub(p1).normalize(), tip = p2.clone().addScaledVector(dir, 0.03);
      const U = new V().crossVectors(dir, new V(0, 0, 1)).normalize(), W = new V().crossVectors(U, dir).normalize();
      p1Tag(() => ["gloves", 0.8, 1]);
      p1cTube({ rect: "thumb", seg: 4, a0: -Math.PI * 0.75, U, W, capE: { v: 1, push: 0.005 }, w: (p) => { const d = p.clone().sub(p1).dot(dir); return d < 0.012 ? [[A.hand, 0.5], [t1, 0.5]] : d < 0.04 ? [[t1, 0.5], [t2, 0.5]] : [[t2, 1]]; },
        rings: [[p1.clone().addScaledVector(dir, -0.012), 0.012, 0], [p2, 0.011, 0.5], [tip, 0.007, 0.95]].map(([c, r, v]) => ({ c, rx: r, rz: r, e: 4, v })) }); }
  }
  p1Tag();
  /* tail: ten rings x 6, chunkier than the detailed one; same bone weights */
  { const p0 = bpos(R.tail[0]), Lb = 0.072, N = R.tail.length, Ls = [-0.035, 0.03, 0.11, 0.19, 0.27, 0.35, 0.43, 0.51, 0.58, 0.635], tot = 0.67;
    p1cTube({ rect: "tail", seg: 6, a0: Math.PI / 2, capE: { v: 1, push: 0.035 },
      rings: Ls.map((L) => { const r = 1.12 * (0.03 + 0.022 * sm(-0.02, 0.18, L) - 0.012 * sm(0.4, 0.62, L)) * (L < 0 ? 0.8 : 1); return { c: p0.clone().add(new V(0, -L, 0)), rx: r, rz: r * 1.04, v: clamp(L / tot, 0, 1) }; }),
      w: (p) => { const x = (p0.y - p.y) / Lb; const w = [[R.pelvis, clamp(0.5 - x, 0, 1)]]; R.tail.forEach((b, i) => w.push([b, Math.max(0, 1 - Math.abs(x - (i + 0.5)))])); if (x > N - 0.5) w.push([R.tail[N - 1], 1]); return w; } }); }

  /* ================= geometry: clothes ================= */
  /* khaki shirt: an open shell over the top, cropped above the midriff, the free front corners on R.coatF / R.coatB. Double-sided */
  { const shirtGap = (y) => lerp(0.98, 0.62, sm(0.3, 0.56, y)), SY1 = 0.585, infl = (y) => 0.013 + 0.008 * sm(0.42, 0.3, y) + 0.003 * sm(0.5, 0.56, y);
    const ys = [0.285, 0.335, 0.4, 0.465, 0.53, SY1], seg = 10, r = P1.rects.shirt, hint = new V(0, 0.42, 0);
    const vuln = (p) => Math.max(0.95 * sm(p.z > 0 ? 0.325 : 0.36, 0.287, p.y), 0.6 * sm(0.01, -0.035, p.z) * sm(0.3, 0.36, p.y) * (1 - sm(0.5, 0.56, p.y)));
    const rows = ys.map((y, i) => { const g = shirtGap(y), a0 = Math.PI / 2 + g / 2, a1 = Math.PI / 2 - g / 2 + TAU, row = [];
      for (let j = 0; j <= seg; j++) { const u = j / seg, a = lerp(a0, a1, u), p = torsoPt(y, a, infl(y) + (i === 0 ? 0.004 * Math.cos(u * Math.PI * 6) : 0));
        const edge = sm(0.16, 0.0, Math.min(u, 1 - u)) * sm(0.42, 0.29, y) * 0.8, panel = u < 0.5 ? R.coatF : R.coatB;
        row.push({ p, uv: p1UV(r, u, 1 - i / (ys.length - 1)), w: torsoW(p).map(([b, x]) => [b, x * (1 - edge)]).concat([[panel, edge]]) }); } return row; });
    p1Tag(() => ["shirt", vuln, 0]);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) p1cQuad("skin", "ps1c", rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j], hint);
    // collar: stands off the neck and rolls outward, opening to points at the front
    p1Tag(() => ["shirt", 0.1, 0]);
    const rc = P1.rects.collar, crow = [0, 0.55, 1].map((s) => { const g = shirtGap(SY1) + 0.3 * s, a0 = Math.PI / 2 + g / 2, a1 = Math.PI / 2 - g / 2 + TAU, row = [];
      for (let j = 0; j <= seg; j++) { const u = j / seg, a = lerp(a0, a1, u), out = new V(Math.cos(a), 0, Math.sin(a)), front = Math.max(0, Math.sin(a));
        const p = torsoPt(SY1 - 0.004, a, infl(SY1)).setY(SY1 - 0.006 + 0.024 * Math.sin(s * Math.PI * 0.8) - 0.026 * s * s - 0.014 * front * s).addScaledVector(out, 0.002 + 0.03 * s * s + 0.012 * front * s);
        row.push({ p, uv: p1UV(rc, u, 1 - s), w: torsoW(p) }); } return row; });
    for (let i = 0; i < 2; i++) for (let j = 0; j < seg; j++) p1cQuad("skin", "ps1c", crow[i][j], crow[i][j + 1], crow[i + 1][j + 1], crow[i + 1][j], new V(0, 0.6, 0));
  }
  /* short sleeves with a rolled cuff: a flared shell over the upper arm */
  for (const A of [R.armR, R.armL]) {
    const AR = R.armR, ring = (dy, infl, v) => rg(armRing(AR, SH_Y + dy, infl), v);
    p1Tag(() => ["sleeves", (p) => sm(SH_Y - 0.015, SH_Y - 0.105, p.y), 0]);
    p1cTube({ rect: "sleeve", mat: "ps1c", seg: 6, mirror: A.s < 0, w: (p) => armW(A, p.y), capS: { v: 0, push: 0.014 },
      rings: [ring(0.05, 0.006, 0.05), ring(0.01, 0.013, 0.25), ring(-0.06, 0.014, 0.5), ring(-0.098, 0.017, 0.68), ring(-0.1, 0.024, 0.74), ring(-0.136, 0.025, 0.93), ring(-0.136, 0.016, 1)] });
  }
  p1Tag();

  /* ================= gear ================= */
  const surfPath = (pts, off) => { const cr = new THREE.CatmullRomCurve3(pts.map(([y, a]) => new V(y, a, 0))); return (s) => { const q = cr.getPoint(s); return { p: torsoPt(q.x, q.y, off), n: new V(Math.cos(q.y), 0, Math.sin(q.y)) }; }; };
  /* bandana: a band round the neck, a triangle over the chest, a knot at the side with two tails on their own bones */
  { p1Tag(() => ["bandana", 0.3, 0]);
    p1cTube({ rect: "bandana", mat: "ps1c", seg: 8, w: torsoW, rings: [[0.55, 0.088, 0.084, 0.074, 0.002, 0.2], [0.578, 0.074, 0.073, 0.066, -0.001, 0.1], [0.604, 0.06, 0.061, 0.058, -0.004, 0]].map(([y, rx, rz, rzB, cz, v]) => ({ c: new V(0, y, cz), rx, rz, rzB, v })) });
    const rb = P1.rects.bandana, tp = (x, y, off) => { const p = torsoPt(y, Math.acos(clamp(x / torsoRing(y).rx, -1, 1)), off); return p; };
    const tv = (x, y, off, u, v) => { const p = tp(x, y, off); return { p, uv: p1UV(rb, u, v), w: torsoW(p) }; };
    p1Tag(() => ["bandana", (p) => 0.25 + 0.75 * sm(0.565, 0.5, p.y), 0]);
    const TL = tv(-0.066, 0.582, 0.03, 0.02, 0.24), TM = tv(0, 0.585, 0.034, 0.5, 0.24), TR = tv(0.066, 0.582, 0.03, 0.98, 0.24), ML = tv(-0.034, 0.535, 0.034, 0.25, 0.6), MR = tv(0.034, 0.535, 0.034, 0.75, 0.6), TIP = tv(0.004, 0.482, 0.036, 0.5, 0.98), hint = new V(0, 0.5, 0);
    p1Tri("skin", "ps1c", TL, TM, ML, hint); p1Tri("skin", "ps1c", TM, TR, MR, hint); p1Tri("skin", "ps1c", TM, MR, ML, hint); p1Tri("skin", "ps1c", ML, MR, TIP, hint);
    const kp = torsoPt(0.567, 1.05, 0.036), knot = mkBone(R.spine, kp.x, kp.y - 0.15, kp.z, "knot"); R.bandana = [knot];
    p1Tag(() => ["bandana", 0.15, 0]);
    { const rk = P1.rects.knot, K = (x, y, z, u, v) => ({ p: kp.clone().add(new V(x, y, z)), uv: p1UV(rk, u, v), w: torsoW(kp) }), s = 0.019;
      const T = K(0, s * 0.8, 0, 0.5, 0), Bt = K(0, -s * 0.8, 0, 0.5, 1), E = [K(s, 0, 0, 1, 0.5), K(0, 0, s * 0.8, 0.5, 0.5), K(-s, 0, 0, 0, 0.5), K(0, 0, -s * 0.8, 0.5, 0.5)];
      for (let i = 0; i < 4; i++) { p1Tri("skin", "ps1", T, E[i], E[(i + 1) % 4], kp); p1Tri("skin", "ps1", Bt, E[(i + 1) % 4], E[i], kp); } }
    [[-0.5, 0.062], [0.45, 0.05]].forEach(([ang]) => { const tb = mkBone(R.spine, kp.x, kp.y - 0.15, kp.z + 0.004, "bandanaTail"); tb.rotation.z = ang; R.bandanaTails.push(tb); });
    char.updateMatrixWorld(true);
    p1Tag(() => ["bandana", 0.9, 0]);
    R.bandanaTails.forEach((tb, i) => { const len = [0.062, 0.05][i], m = tb.matrixWorld, q = (x, y, u, v) => { const p = new V(x, y, 0.003).applyMatrix4(m); return { p, uv: p1UV(rb, u, v), w: [[R.spine, y > -0.01 ? 1 : 0.15], [tb, y > -0.01 ? 0 : 0.85]] }; };
      p1cQuad("skin", "ps1c", q(-0.009, 0, 0.3, 0.3), q(0.009, 0, 0.5, 0.3), q(0.017, -len, 0.55, 0.9), q(-0.013, -len * 0.82, 0.25, 0.9), kp.clone().add(new V(0, 0, -0.05))); });
  }
  /* belt and buckle */
  p1Tag(() => ["gear", 0, 0]);
  p1cBand({ rect: "belt", seg: 10, w: torsoW, ringAt: (y, infl) => torsoRing(y, infl), ptAt: (y, a, infl) => torsoPt(y, a, infl), y0: 0.134, y1: 0.092, infl: 0.022 });
  { const bp = torsoPt(0.113, Math.PI / 2, 0.028); p1cBox("skin", "ps1", M4(bp.x, bp.y, bp.z), 0.056, 0.048, 0.012, { pz: "buckle", px: ["buckle", 0, 0, 0.12, 1], nx: ["buckle", 0, 0, 0.12, 1], py: ["buckle", 0, 0, 1, 0.12], ny: ["buckle", 0, 0.9, 1, 1] }, torsoW(bp)); }
  /* hip pouch on its own bone, hanging from the belt */
  { const pp = torsoPt(0.1, Math.PI * 0.86, 0.03); R.pouch = mkBone(R.pelvis, pp.x, pp.y, pp.z, "pouch"); R.pouch.rotation.y = -1.25; R.pouch.userData.rest = R.pouch.quaternion.clone(); char.updateMatrixWorld(true);
    const pm = R.pouch.matrixWorld.clone(), PW = (x, y, z, rx = 0) => new THREE.Matrix4().multiplyMatrices(pm, M4(x, y, z, rx)), w1 = [[R.pouch, 1]];
    p1cBox("skin", "ps1", PW(0, -0.062, 0.03), 0.1, 0.09, 0.046, { pz: ["pouch", 0, 0.3, 1, 1], nz: "pouchSide", px: "pouchSide", nx: "pouchSide", ny: ["pouchSide", 0, 0.8, 1, 1] }, w1);
    p1cBox("skin", "ps1", PW(0, -0.036, 0.033, 0.06), 0.108, 0.052, 0.054, { pz: ["pouch", 0, 0, 1, 0.52], px: ["pouchSide", 0, 0, 1, 0.5], nx: ["pouchSide", 0, 0, 1, 0.5], py: ["pouch", 0, 0.02, 1, 0.3], ny: ["pouchSide", 0, 0.8, 1, 1], nz: ["pouchSide", 0, 0, 1, 0.5] }, w1);
    p1cBox("skin", "ps1", PW(0, -0.004, 0.008), 0.026, 0.05, 0.008, { pz: ["strapV", 0, 0, 1, 0.5], px: ["strapV", 0, 0, 0.2, 0.5], nx: ["strapV", 0, 0, 0.2, 0.5] }, [[R.pelvis, 0.5], [R.pouch, 0.5]]); }
  /* thigh strap with a buckle, and its loose tongue on a small bone */
  { const L = R.legR, y0 = -0.235;
    p1cBand({ rect: "strapH", seg: 8, w: (p) => legW(L, p.y), ringAt: (y, infl) => legRing(L, y, infl), y0: y0 + 0.016, y1: y0 - 0.016, infl: 0.009 });
    const r0 = legRing(L, y0, 0.012); R.strapTab = mkBone(L.hp, L.s * (r0.rx + 0.006) + (r0.c.x - L.s * 0.088), y0 + 0.04, r0.c.z - 0.012, "strapTab"); char.updateMatrixWorld(true);
    const tm = R.strapTab.matrixWorld.clone(), rt = P1.rects.tab, q = (z, y, u, v) => ({ p: new V(0.001, y, z).applyMatrix4(tm), uv: p1UV(rt, u, v), w: [[L.hp, y > -0.01 ? 1 : 0.2], [R.strapTab, y > -0.01 ? 0 : 0.8]] });
    p1cQuad("skin", "ps1c", q(-0.011, 0, 0, 0), q(0.011, 0, 1, 0), q(0.009, -0.055, 1, 1), q(-0.009, -0.055, 0, 1), r0.c); }
  /* the diagonal strap: over her -x... from the shoulder, across the chest, to the pouch */
  { const pth = surfPath([[0.44, -0.95], [0.53, -0.35], [0.556, 0.15], [0.51, 0.72], [0.42, 1.15], [0.32, 1.55], [0.22, 1.95], [0.13, 2.45], [0.105, 2.75]], 0.034), pts = [], nr = [];
    for (let i = 0; i <= 12; i++) { const q = pth(i / 12); pts.push(q.p); nr.push(q.n); }
    p1Strip("skin", "ps1", pts, nr, 0.012, "strapV", torsoW, 4, new V(0, 0.35, 0)); }
  p1Tag();

  /* ================= backpack + bedroll: a static mesh on its own anchor so it can be torn away; shoulder straps skinned ================= */
  R.packAnchor = joint(R.spine, 0, 0.36, -0.098); R.pack = new THREE.Group(); R.packAnchor.add(R.pack);
  { const K = R.pack, nw = [];
    p1cBox(K, "ps1", M4(0, -0.175, -0.085), 0.29, 0.34, 0.15, { nz: ["packBack", 0, 0, 1, 1], pz: "packSide", px: "packSide", nx: "packSide", py: "packTop", ny: ["packTop", 0, 0.5, 1, 1] }, nw, 0.9);
    p1cBox(K, "ps1", M4(0, -0.245, -0.172), 0.2, 0.15, 0.05, { nz: "pocket", px: ["sidePocket", 0, 0.3, 0.5, 1], nx: ["sidePocket", 0, 0.3, 0.5, 1], py: ["pocket", 0, 0, 1, 0.3], ny: ["sidePocket", 0, 0.8, 1, 1] }, nw, 0.94);
    for (const s of [-1, 1]) p1cBox(K, "ps1", M4(s * 0.158, -0.24, -0.085), 0.045, 0.16, 0.095, { [s > 0 ? "px" : "nx"]: "sidePocket", pz: ["sidePocket", 0, 0.3, 0.4, 1], nz: ["sidePocket", 0, 0.3, 0.4, 1], py: ["sidePocket", 0, 0, 1, 0.28], ny: ["sidePocket", 0, 0.8, 1, 1] }, nw, 0.9);
    // the flap's lip standing proud of the outer face
    p1cBox(K, "ps1", M4(0, -0.085, -0.163), 0.3, 0.165, 0.014, { nz: ["packBack", 0, 0, 1, 0.47], px: ["packSide", 0, 0, 0.3, 0.3], nx: ["packSide", 0, 0, 0.3, 0.3], ny: ["packSide", 0, 0.9, 1, 1], py: ["packTop", 0, 0, 1, 0.2] }, nw, 0.94);
    const rc = new V(0.02, 0.06, -0.1), RL = 0.36, RR = 0.058;   // the bedroll across the top
    p1cTube({ target: K, rect: "roll", seg: 8, U: new V(0, 1, 0), W: new V(0, 0, 1), w: nw, rings: [0, 0.5, 1].map((s) => ({ c: new V(rc.x - RL / 2 + RL * s, rc.y, rc.z), rx: RR, rz: RR, v: 0 })).map((r, i) => ({ ...r, v: i / 2 })), a0: 0 });
    for (const s of [-1, 1]) { const re = P1.rects.rollEnd, cx = rc.x + s * RL / 2, cv = { p: new V(cx + s * 0.004, rc.y, rc.z), uv: p1UV(re, 0.5, 0.5), w: nw };
      for (let j = 0; j < 8; j++) { const a0 = j / 8 * TAU, a1 = (j + 1) / 8 * TAU, P = (a) => ({ p: new V(cx, rc.y + Math.cos(a) * RR, rc.z + Math.sin(a) * RR), uv: p1UV(re, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)), w: nw }); p1Tri(K, "ps1", P(a0), P(a1), cv, rc); } }
  }
  p1Tag(() => ["gear", 0, 0]);
  for (const s of [-1, 1]) {
    const A = (a) => (s > 0 ? a : Math.PI - a), pts = [], nr = [];
    const pth = surfPath([[0.25, A(-0.75)], [0.265, A(-0.1)], [0.29, A(0.55)], [0.33, A(1.0)], [0.42, A(1.03)], [0.5, A(0.86)], [0.54, A(0.45)], [0.551, A(0.0)], [0.537, A(-0.5)], [0.5, A(-0.85)], [0.47, A(-1.05)]], 0.036);
    for (let i = 0; i <= 12; i++) { const q = pth(i / 12); pts.push(q.p); nr.push(q.n); }
    p1Strip("packStraps", "ps1", pts, nr, 0.015, "strapV", torsoW, 4, new V(0, 0.4, 0));
  }
  p1Tag();
  // the strip of shirt the thorns tear loose (R.rag, shown by applyPose after the slash)
  { const rag = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.16, 1, 2), new THREE.MeshLambertMaterial({ color: 0xa8956a, side: THREE.DoubleSide })); rag.geometry.translate(0, -0.08, 0); rag.position.set(-0.14, 0.14, 0.03); rag.rotation.y = -1.2; rag.visible = false; rag.castShadow = true; R.spine.add(rag); R.rag = rag; }
}
