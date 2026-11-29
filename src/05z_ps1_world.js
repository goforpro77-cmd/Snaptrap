/* ---------- the PS1 world: builders for the low-poly set (called from 06 / 06a / 06b / 06c / 16 when LOOK.ps1; helpers they need from 06 are only touched at call time) ----------
   Everything is a handful of merged meshes (one per small painted texture) or an InstancedMesh of a few-poly prototype:
     masonry   boxes with their faces split into <= ~2.6 m cells (affine mapping wants small polygons), UVs in metres so courses line up
     plants    alpha-cut cards from one 256 px foliage atlas (P1_ATLAS), lit like the ground, swaying in the vertex shader
     lighting  per-vertex Lambert plus baked vertex colours: contact AO, moss on tops and low walls, violet shade / warm sun sides
   Same layout, same handles (ground, heaveRing, ENV_PLANTERS, waterfall, vistaGroup, skyDome...) as the detailed set.
   Pieces that could sit between a lens and her are registered with envBlock just like the detailed ones (G.hide ranges). */
function P1G() { return { pos: [], nor: [], uv: [], col: [], idx: [], hide: [], foot: [] }; }
const p1Push = (G, p, n, u, v, c) => { G.pos.push(p.x, p.y, p.z); G.nor.push(n.x, n.y, n.z); G.uv.push(u, v); G.col.push(c[0], c[1], c[2]); return G.pos.length / 3 - 1; };
function p1Geo(G) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(G.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(G.nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(G.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(G.col, 3));
  g.setIndex(G.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(G.idx, 1) : new THREE.Uint16BufferAttribute(G.idx, 1));
  return g;
}
function p1Mesh(G, mat, parent) {
  const m = new THREE.Mesh(p1Geo(G), mat); (parent || scene).add(m);
  const P = m.geometry.attributes.position;
  for (const h of G.hide) ENV_BLOCK.push({ c: h.c.clone(), r: h.r, hide: () => { for (let i = h.a; i < h.b; i++) P.setXYZ(i, h.c.x, -9, h.c.z); P.needsUpdate = true; } });
  return m;
}
const P1_SUN = away.clone().multiplyScalar(-7).addScaledVector(side, -3).normalize();   // toward the low sun (the key light's bearing)
const P1_MOSS = [0.64, 1.0, 0.46];
// baked vertex colour for stonework: contact AO, moss on tops and low on walls, violet shade and warm sun sides
function p1Bake(P, n, o = {}) {
  const tint = o.tint !== undefined ? o.tint : 1, nz = efbmJS(P.x * 0.45 + P.y * 0.3, P.z * 0.45 + P.y * 0.3), y = P.y - (o.y0 || 0);
  let c = p1sc([1, 1, 1], tint * lerp(o.ao !== undefined ? o.ao : 0.6, 1, sm(0, 1.7, y + (nz - 0.5) * 0.8)));
  if (tint < 0.4) return c;
  if (n.y < 0.7) { const f = n.x * P1_SUN.x + n.z * P1_SUN.z; c = f < -0.1 ? [c[0] * 0.94, c[1] * 0.9, c[2] * 1.0] : f > 0.3 ? [c[0] * 1.12, c[1] * 1.03, c[2] * 0.9] : c; }
  const mk = o.moss !== undefined ? o.moss : 1, moss = (n.y > 0.7 ? sm(0.36, 0.62, nz) * 0.8 : sm(1.4, 0, y + (nz - 0.5) * 1.6) * 0.6) * mk;
  return moss > 0 ? p1mx(c, p1sc(P1_MOSS, 1.05 * Math.max(c[0], c[2])), clamp(moss, 0, 1)) : c;
}
// a quad p00 -> p10 (u) / p01 (v), split nu x nv; uvf(s, t, P) -> [u, v]; colf(P, n) -> [r, g, b]
function p1Quad(G, p00, p10, p01, p11, nu, nv, uvf, colf, N) {
  const n = N || new V().subVectors(p10, p00).cross(new V().subVectors(p01, p00)).normalize(), b = G.pos.length / 3, P = new V();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv;
    P.copy(p00).multiplyScalar((1 - s) * (1 - t)).addScaledVector(p10, s * (1 - t)).addScaledVector(p01, (1 - s) * t).addScaledVector(p11, s * t);
    const uv = uvf(s, t, P); p1Push(G, P, n, uv[0], uv[1], colf(P, n)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; G.idx.push(a, a + 1, c, a + 1, c + 1, c); }
}
// a box in frame fr: local centre, size, o: { rx, ry, rz, tex (metres a tile), cell, tint, moss, ao, y0, bottom, top:false, u0, block: r }
function p1Box(G, fr, x, y, z, sx, sy, sz, o = {}) {
  const m = mat4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0).premultiply(fr), hx = sx / 2, hy = sy / 2, hz = sz / 2, T = o.tex || 2, cell = o.cell || 2.6;
  const K = (a, b, c) => new V(a * hx, b * hy, c * hz).applyMatrix4(m), v0 = o.v0 !== undefined ? o.v0 : y - hy, u0 = o.u0 !== undefined ? o.u0 : p1h2(Math.round(x * 7), Math.round(z * 7), 3) * 4;
  const col = o.col || ((P, n) => p1Bake(P, n, o)), a0 = G.pos.length / 3;
  const sideF = (p00, p10, p01, p11, w, uo) => p1Quad(G, p00, p10, p01, p11, Math.max(1, Math.ceil(w / cell)), Math.max(1, Math.ceil(sy / cell)), (s, t) => [(u0 + uo + s * w) / T, (v0 + t * sy) / T], col);
  sideF(K(-1, -1, 1), K(1, -1, 1), K(-1, 1, 1), K(1, 1, 1), sx, 0);
  sideF(K(1, -1, -1), K(-1, -1, -1), K(1, 1, -1), K(-1, 1, -1), sx, sx + sz);
  sideF(K(1, -1, 1), K(1, -1, -1), K(1, 1, 1), K(1, 1, -1), sz, sx);
  sideF(K(-1, -1, -1), K(-1, -1, 1), K(-1, 1, -1), K(-1, 1, 1), sz, 2 * sx + sz);
  const TT = o.texTop || T;
  if (o.top !== false) p1Quad(G, K(-1, 1, 1), K(1, 1, 1), K(-1, 1, -1), K(1, 1, -1), Math.max(1, Math.ceil(sx / (cell * 1.6))), Math.max(1, Math.ceil(sz / (cell * 1.6))), (s, t) => [(u0 + s * sx) / TT, (u0 + t * sz) / TT], col);
  if (o.bottom) p1Quad(G, K(-1, -1, -1), K(1, -1, -1), K(-1, -1, 1), K(1, -1, 1), 1, 1, (s, t) => [(u0 + s * sx) / TT, (u0 + t * sz) / TT], col);
  const c = new V().setFromMatrixPosition(m);
  if (o.block) G.hide.push({ a: a0, b: G.pos.length / 3, c, r: o.block === true ? 0.5 * Math.hypot(sx, sy, sz) : o.block });
  if (o.foot !== false && c.y - hy < 0.35 && Math.max(sx, sz) > 0.7 && sy > 0.3) G.foot.push({ inv: m.clone().invert(), hx, hz });
  return m;
}
// an n-sided column up +y of matrix m: radius r0 (bottom) to r1 (top), smooth radial normals; o: { segs, uRep, tex, cap, col, tint... }
function p1Prism(G, m, r0, r1, h, sides, o = {}) {
  const segs = o.segs || 1, b = G.pos.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m), P = new V(), n = new V(), T = o.tex || 1.1, col = o.col || ((P2, n2) => p1Bake(P2, n2, o));
  for (let j = 0; j <= segs; j++) for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2, t = j / segs, r = lerp(r0, r1, t);
    P.set(Math.sin(a) * r, t * h, Math.cos(a) * r).applyMatrix4(m); n.set(Math.sin(a), 0, Math.cos(a)).applyMatrix3(nm).normalize();
    p1Push(G, P, n, (k / sides) * (o.uRep || 2), (o.v0 || 0) + t * h / T, col(P, n)); }
  for (let j = 0; j < segs; j++) for (let k = 0; k < sides; k++) { const a = b + j * (sides + 1) + k, c = a + sides + 1; G.idx.push(a, a + 1, c, a + 1, c + 1, c); }
  if (o.cap) { const up = new V(0, 1, 0).applyMatrix3(nm).normalize(), c0 = p1Push(G, P.set(0, h, 0).applyMatrix4(m), up, 0.5, 0.5, col(P, up));
    for (let k = 0; k < sides; k++) { const a1 = (k / sides) * Math.PI * 2, a2 = ((k + 1) / sides) * Math.PI * 2;
      const i1 = p1Push(G, P.set(Math.sin(a1) * r1, h, Math.cos(a1) * r1).applyMatrix4(m), up, 0.5 + 0.4 * Math.sin(a1), 0.5 + 0.4 * Math.cos(a1), col(P, up));
      const i2 = p1Push(G, P.set(Math.sin(a2) * r1, h, Math.cos(a2) * r1).applyMatrix4(m), up, 0.5 + 0.4 * Math.sin(a2), 0.5 + 0.4 * Math.cos(a2), col(P, up)); G.idx.push(c0, i1, i2); } }
}
// a tube through world points (trunks, roots): rad(u) radius, colf(u, P) colour
function p1Tube(G, pts, rad, sides, colf, vRep = 1) {
  const b = G.pos.length / 3, P = new V(), n = new V(), tan = new V(), bx = new V(), bz = new V(), N = pts.length;
  for (let j = 0; j < N; j++) { const u = j / (N - 1); tan.subVectors(pts[Math.min(N - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize();
    bx.set(1, 0, 0).addScaledVector(tan, -tan.x).normalize(); bz.crossVectors(tan, bx).normalize();
    for (let k = 0; k <= sides; k++) { const a = (k / sides) * Math.PI * 2; n.copy(bx).multiplyScalar(Math.cos(a)).addScaledVector(bz, Math.sin(a)); P.copy(pts[j]).addScaledVector(n, rad(u)); p1Push(G, P, n, (k / sides) * 2, u * vRep, colf(u, P)); } }
  for (let j = 0; j < N - 1; j++) for (let k = 0; k < sides; k++) { const a = b + j * (sides + 1) + k, c = a + sides + 1; G.idx.push(a, a + 1, c, a + 1, c + 1, c); }
}
// a foliage card: base at the origin of m, running up +y and drooping toward +z; uv = atlas rect [u0, v0, u1, v1]; colours c0 (base) -> c1 (tip); normals up
function p1Card(G, m, w, len, uv, segs, droop, c0, c1, taper = 1) {
  const b = G.pos.length / 3, P = new V(), up = new V(0, 1, 0);
  for (let j = 0; j <= segs; j++) { const t = j / segs, y = len * t * (1 - 0.35 * droop * t), z = droop * len * t * t * 0.8, hw = w * 0.5 * lerp(1, taper, t), c = p1mx(c0, c1, t);
    p1Push(G, P.set(-hw, y, z).applyMatrix4(m), up, uv[0], lerp(uv[1], uv[3], t), c); p1Push(G, P.set(hw, y, z).applyMatrix4(m), up, uv[2], lerp(uv[1], uv[3], t), c); }
  for (let j = 0; j < segs; j++) { const a = b + j * 2; G.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}
const p1Frame = (p, yaw) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), yaw), new V(1, 1, 1));
const p1FaceYaw = (p, target) => Math.atan2(target.x - p.x, target.z - p.z);
const p1BermY = (x, z) => { const rad = Math.hypot(x - CLEAR_C.x, z - CLEAR_C.z); return rad < 14.5 ? 0 : (sm(15.5, 34, rad) * 5.5 + sm(18.5, 46, rad) * 3) * (0.55 + 0.9 * efbmJS(x * 0.08, z * 0.08)); };
const P1W = { foot: [], mats: null, ground: null };                       // shared between the builders
function p1Mats() {
  if (P1W.mats) return P1W.mats;
  const F = p1Mat({ map: PT.foliage, cut: true, side: THREE.DoubleSide, wind: 0.02 });
  return (P1W.mats = { brick: p1Mat({ map: PT.brick }), stone: p1Mat({ map: PT.stone }), flag: p1Mat({ map: PT.flag }), glyph: p1Mat({ map: PT.glyph }), column: p1Mat({ map: PT.column }),
    unlit: new THREE.MeshBasicMaterial({ vertexColors: true }), foliage: F, foliageM: p1Mat({ map: PT.foliage, cut: true, side: THREE.DoubleSide }),   // foliage: instanced plants only; foliageM: merged meshes (r128 keeps one program per material)
     grass: p1Mat({ map: PT.foliage, cut: true, side: THREE.DoubleSide, wind: 0.4 }),
    hang: p1Mat({ map: PT.foliage, cut: true, side: THREE.DoubleSide, wind: 0.03, hang: true }), canopy: p1Mat({ map: PT.canopy, wind: 0.0015 }), bark: p1Mat({ map: PT.bark }), palm: p1Mat({ map: PT.palmbark }),
    cliff: p1Mat({ map: PT.cliff }) });
}

/* ---------- ground: rings round the maw out to the rim of the bowl, vertex colours baked once the ruin's footprints are known ---------- */
function ps1Ground() {
  const G = P1G(), SEC = 40, radii = [RIM + 2.2, 4.8, 6, 7.4, 9, 11, 13.5, 16.5, 20, 25, 31, 38, 47], P = new V(), up = new V(0, 1, 0);
  for (let i = 0; i < radii.length; i++) for (let j = 0; j < SEC; j++) { const a = (j / SEC) * Math.PI * 2, x = PIT.x + Math.cos(a) * radii[i], z = PIT.z + Math.sin(a) * radii[i]; p1Push(G, P.set(x, p1BermY(x, z), z), up, x * 0.25, z * 0.25, [1, 1, 1]); }
  for (let i = 0; i < radii.length - 1; i++) for (let j = 0; j < SEC; j++) { const a = i * SEC + j, b = i * SEC + (j + 1) % SEC, c = a + SEC, d = b + SEC; if ((i + j) % 2) G.idx.push(a, b, c, b, d, c); else G.idx.push(a, b, d, a, d, c); }
  const m = new THREE.Mesh(p1Geo(G), M.ground); m.geometry.computeVertexNormals(); scene.add(m); P1W.ground = m;
  window.__bermY = p1BermY;
  return m;
}
function p1GroundCol(x, z) {
  const p = new V(x, 0, z), dPit = Math.hypot(x - PIT.x, z - PIT.z), rad = Math.hypot(x - CLEAR_C.x, z - CLEAR_C.z);
  let c = p1mx([0.78, 0.76, 0.9], [1.06, 1.0, 0.92], sm(0.25, 0.65, efbmJS(x * 0.09, z * 0.09)));
  c = p1mx(c, [0.6, 0.9, 0.5], sm(0.5, 0.7, efbmJS(x * 0.21 + 3, z * 0.21 + 3)) * sm(3.5, 7, dPit) * 0.8);
  const path = 1 - sm(0.5, 1.5, Math.min(segD2(p, W_ENTRY, W1), segD2(p, W1, G1), segD2(p, PIT, F)));
  c = p1mx(c, [1.14, 1.06, 0.9], path * 0.55);
  c = p1mx(c, [0.5, 0.74, 0.46], sm(12.5, 22, rad) * 0.85); c = p1sc(c, lerp(1, 0.62, sm(22, 46, rad)));
  c = p1sc(c, lerp(0.5, 1, sm(RIM + 0.1, RIM + 2.8, dPit)));
  let ao = 1; const q = new V();
  for (const f of P1W.foot) { q.set(x, 0, z).applyMatrix4(f.inv); const d = Math.hypot(Math.max(Math.abs(q.x) - f.hx, 0), Math.max(Math.abs(q.z) - f.hz, 0)); ao = Math.min(ao, lerp(0.55, 1, sm(0, 1.5, d))); }
  return p1sc(c, ao);
}
function p1GroundBake() {
  for (const m of [P1W.ground, heaveRing]) { const P = m.geometry.attributes.position, C = m.geometry.attributes.color, v = new V(); m.updateMatrixWorld();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const c = p1GroundCol(v.x, v.z); C.setXYZ(i, c[0], c[1], c[2]); } C.needsUpdate = true; }
}
// the heaving collar round the maw (12_maw_anim displaces its z from userData.base): a coarse ring with world UVs and a colour attribute
function ps1HeaveRing() {
  const g = new THREE.RingGeometry(RIM + 0.02, RIM + 2.2, 40, 3), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + PIT.x) * 0.25, (-p.getY(i) + PIT.z) * 0.25);
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(p.count * 3).fill(1), 3));
  const m = new THREE.Mesh(g, M.ground); m.rotation.x = -Math.PI / 2; m.position.set(PIT.x, 0.006, PIT.z); m.userData.base = Float32Array.from(p.array); scene.add(m); return m;
}

/* ---------- the ruin ---------- */
function ps1Ruins() {
  const MT = p1Mats(), GB = P1G(), GS = P1G(), GF = P1G(), GG = P1G(), GC = P1G(), GU = P1G(), r = rnd(611);
  const glyphBand = (fr, x, y, z, w, h) => p1Quad(GG, new V(x - w / 2, y - h / 2, z).applyMatrix4(fr), new V(x + w / 2, y - h / 2, z).applyMatrix4(fr), new V(x - w / 2, y + h / 2, z).applyMatrix4(fr), new V(x + w / 2, y + h / 2, z).applyMatrix4(fr),
    Math.max(1, Math.ceil(w / 2.4)), 1, (s, t) => [s * w / (h * 4), t], (P, n) => p1Bake(P, n, { moss: 0.5, ao: 0.75 }));
  const unlit = (fr, x, y, z, w, h, c) => p1Quad(GU, new V(x - w / 2, y - h / 2, z).applyMatrix4(fr), new V(x + w / 2, y - h / 2, z).applyMatrix4(fr), new V(x - w / 2, y + h / 2, z).applyMatrix4(fr), new V(x + w / 2, y + h / 2, z).applyMatrix4(fr), 1, 1, () => [0, 0], () => c);

  /* --- the stepped pyramid: five tiers, a giant stair, a shrine --- */
  const pyrC = at(21, -4.5), pyr = p1Frame(pyrC, p1FaceYaw(pyrC, CLEAR_C)), TIER = 1.75, NT = 5;
  for (let i = 0; i < NT; i++) {
    const hw = 8.5 - i * 1.45, y0 = i * TIER;
    p1Box(GB, pyr, 0, y0 + TIER / 2, 0, hw * 2, TIER, hw * 2, { cell: 3, tex: 3.5, y0: y0 > 0 ? y0 - 0.2 : 0, ao: i ? 0.72 : 0.55, u0: i * 1.3, texTop: 3.5 });
    p1Box(GS, pyr, 0, y0 + TIER - 0.08, 0, hw * 2 + 0.4, 0.26, hw * 2 + 0.4, { cell: 4, tex: 1.6, tint: 1.06, ao: 1, moss: 0.7, top: false, foot: false });
    for (let k = 0; k < 3; k++) { const sdx = (r() - 0.5) * hw * 1.7, onSide = r() < 0.4; if (Math.abs(sdx) < 2.9 && !onSide) continue;
      p1Box(GS, pyr, onSide ? (r() < 0.5 ? -1 : 1) * (hw + 0.1) : sdx, y0 + 0.5 + r() * (TIER - 0.9), onSide ? sdx : hw + 0.12, 1.0 + r() * 0.8, 0.55 + r() * 0.3, 0.7, { rx: r() * 0.3, ry: r() * 0.6, rz: r() * 0.3, tint: 0.86 + r() * 0.24, y0, foot: false }); }
    for (let k = -3; k <= 3; k++) if (k !== 0 && r() < 0.7) ENV_PLANTERS.push([...new V(k * hw * 0.28, y0 + TIER + 0.05, hw - 0.5 + 0.3).applyMatrix4(pyr).toArray(), 0.9]);
    for (let k = 0; k < 5; k++) ENV_VINE_EDGES.push([...new V((r() - 0.5) * hw * 1.8, y0 + TIER, hw + 0.22).applyMatrix4(pyr).toArray(), 0.8 + r() * TIER * 0.9]);
  }
  const NS = 13, STH = (NT * TIER) / NS, front = 8.5 + 2.2, back = 8.5 - (NT - 1) * 1.45, run = (front - back) / NS;
  for (let k = 0; k < NS; k++) {                                           // riser + tread a step; worn lighter treads, mossy risers
    const zf = front - k * run, y0 = k * STH, tint = 0.9 + r() * 0.16, w = 4.2;
    p1Quad(GS, new V(-w / 2, y0, zf).applyMatrix4(pyr), new V(w / 2, y0, zf).applyMatrix4(pyr), new V(-w / 2, y0 + STH, zf).applyMatrix4(pyr), new V(w / 2, y0 + STH, zf).applyMatrix4(pyr), 2, 1, (s, t) => [s * 2.5 + k * 0.37, t * 0.42 + 0.1], (P, n) => p1mx(p1sc([0.74, 0.76, 0.72], tint), p1sc([0.5, 0.74, 0.4], tint), P.y - y0 < 0.1 ? 0.7 * efbmJS(P.x * 0.9 + k, P.z * 0.9) + 0.1 : 0));
    p1Quad(GS, new V(-w / 2, y0 + STH, zf).applyMatrix4(pyr), new V(w / 2, y0 + STH, zf).applyMatrix4(pyr), new V(-w / 2, y0 + STH, zf - run).applyMatrix4(pyr), new V(w / 2, y0 + STH, zf - run).applyMatrix4(pyr), 2, 1, (s, t) => [s * 2.5 + k * 0.61, t * 0.5 + 0.5], (P, n) => p1sc([1.12, 1.08, 1.0], tint));
    if (k % 3 === 0) ENV_PLANTERS.push([...new V((r() < 0.5 ? -1 : 1) * 1.9, (k + 1) * STH, zf - 0.3).applyMatrix4(pyr).toArray(), 0.35]);
  }
  const balLen = Math.hypot(NT * TIER, front - back), balAng = Math.atan2(NT * TIER, front - back);
  for (const sx of [-2.45, 2.45]) p1Box(GB, pyr, sx, NT * TIER / 2 + 0.3, (front + back) / 2, 0.75, 0.95, balLen + 0.6, { rx: balAng, cell: 3, tex: 3.5, v0: 0, ao: 0.9, foot: false });
  for (const sx of [-2.45, 2.45]) p1Box(GS, pyr, sx, 0.55, front + 0.5, 1.1, 1.1, 1.1, { tint: 1.02 });   // newel blocks at the foot
  const topY = NT * TIER, sh = back;
  p1Box(GB, pyr, 0, topY + 2.0, -0.6, 6.4, 4.0, 4.6, { cell: 3.2, tex: 3.5, y0: topY, ao: 0.7, foot: false });
  p1Box(GS, pyr, 0, topY + 4.15, -0.6, 7.0, 0.36, 5.2, { cell: 4, tint: 1.05, ao: 1, y0: topY, foot: false, bottom: true });
  p1Box(GS, pyr, 0, topY + 4.68, -0.6, 5.2, 0.7, 3.6, { cell: 4, ao: 1, y0: topY, foot: false });
  for (const sx of [-1.15, 1.15]) p1Box(GS, pyr, sx, topY + 1.4, 1.78, 0.5, 2.8, 0.36, { y0: topY, ao: 0.8, moss: 0.4, foot: false });
  p1Box(GS, pyr, 0, topY + 2.98, 1.8, 3.0, 0.42, 0.44, { y0: topY, ao: 1, moss: 0.5, foot: false });
  unlit(pyr, 0, topY + 1.4, 1.72, 1.8, 2.8, [0.02, 0.012, 0.03]);
  ENV_PLANTERS.push([...new V(2.6, topY + 4.4, 1.6).applyMatrix4(pyr).toArray(), 1.2], [...new V(-2.8, topY + 0.05, sh - 0.6).applyMatrix4(pyr).toArray(), 1]);
  for (let k = 0; k < 5; k++) ENV_VINE_EDGES.push([...new V(-2.8 + k * 1.4, topY + 4.0, 1.78).applyMatrix4(pyr).toArray(), 1 + r() * 2.2]);
  for (const i of [1, 3]) { const hw = 8.5 - i * 1.45, wseg = hw - 2.9; for (const sgn of [-1, 1]) glyphBand(pyr, sgn * (2.9 + wseg / 2), i * TIER + TIER * 0.55, hw + 0.03, wseg, 0.8); }

  /* --- the great face: a shrine wall carved as a head, its mouth a fanged doorway --- */
  const faceC = at(12.8, 8.8), fc = p1Frame(faceC, p1FaceYaw(faceC, CLEAR_C.clone().addScaledVector(away, -1.5))), S_ = 1.4;
  const fb = (G, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint = 1, o = {}) => p1Box(G, fc, x * S_, y * S_, z * S_, sx * S_, sy * S_, sz * S_, { rx, ry, rz, tint, cell: 3, tex: G === GB ? 3.5 : 2.4, ao: 0.62, foot: sz > 1.5, ...o });
  fb(GB, 0, 2.6, -2.2, 9.5, 5.6, 4.0, 0, 0, 0, 0.86);                      // the shrine block behind the face
  for (let k = 0; k < 3; k++) fb(GB, 0, 5.6 + k * 0.55, -2.2 - k * 0.2, 8.6 - k * 1.6, 0.6, 3.6 - k * 0.4, 0, 0, 0, 0.96, { ao: 1 });
  fb(GS, 0, 0.15, 0.3, 10.5, 0.5, 2.0, 0, 0, 0, 0.92, { foot: true });     // plinth
  fb(GS, 0, 3.25, 0.05, 7.0, 3.5, 0.4, 0, 0, 0, 0.72, { moss: 0.5 });      // the dressed face slab (open below for the mouth): darker, so the carving stands off it
  fb(GS, -2.85, 0.65, 0.05, 1.3, 1.7, 0.4, 0, 0, 0, 0.9); fb(GS, 2.85, 0.65, 0.05, 1.3, 1.7, 0.4, 0, 0, 0, 0.9);
  fb(GS, 0, 5.15, 0.05, 7.4, 1.1, 0.7, 0, 0, 0, 1.0);                      // headdress band
  fb(GS, -2.9, 5.85, 0.0, 1.4, 1.2, 0.6, 0, 0, 0.2); fb(GS, 2.9, 5.85, 0.0, 1.4, 1.2, 0.6, 0, 0, -0.2); fb(GS, 0, 6.0, 0.0, 1.6, 1.4, 0.6);
  fb(GS, -1.65, 4.05, 0.25, 2.3, 0.55, 0.9, 0, 0, -0.32, 1.16, { moss: 0.4 }); fb(GS, 1.65, 4.05, 0.25, 2.3, 0.55, 0.9, 0, 0, 0.32, 1.16, { moss: 0.4 });   // scowling brows
  for (const sx of [-1.6, 1.6]) {                                          // eye sockets: a dark hollow, a proud rim, an ember deep inside
    fb(GS, sx, 3.35, 0.02, 1.5, 0.72, 0.6, 0, 0, 0, 0.07);
    fb(GS, sx, 2.95, 0.3, 1.9, 0.25, 0.6, 0, 0, 0, 0.95);
    fb(GS, sx - 0.82, 3.35, 0.3, 0.26, 0.65, 0.6, 0, 0, 0, 0.97); fb(GS, sx + 0.82, 3.35, 0.3, 0.26, 0.65, 0.6, 0, 0, 0, 0.97);
    unlit(fc, sx * S_, 3.33 * S_, 0.33 * S_, 0.24 * S_, 0.2 * S_, [1.0, 0.36, 0.2]);
  }
  fb(GS, 0, 2.75, 0.55, 1.1, 1.9, 1.0, 0.12, 0, 0, 1.14, { moss: 0.3 });   // nose
  fb(GS, 0, 3.62, 0.75, 0.75, 0.3, 0.5); fb(GS, 0, 4.55, 0.35, 1.2, 0.5, 0.8, 0, 0, 0, 0.95);
  for (const sx of [-1, 1]) {
    fb(GS, sx * 0.35, 1.95, 0.85, 0.32, 0.25, 0.4, 0, 0, 0, 0.15);         // nostrils
    fb(GS, sx * 0.62, 2.0, 0.78, 0.5, 0.42, 0.6, 0, 0, sx * 0.25, 0.98);
    fb(GS, sx * 3.0, 2.3, 0.15, 1.0, 2.8, 0.9); fb(GS, sx * 3.75, 3.2, 0.1, 0.45, 1.2, 1.2, 0, 0, 0, 0.9);   // cheeks, ear spools
    fb(GS, sx * 1.6, 2.6, 0.25, 1.7, 0.3, 0.75, 0, 0, sx * 0.12, 0.9);     // cheekbones
    fb(GS, sx * 2.95, 3.95, 0.2, 1.2, 0.35, 0.8, 0, 0, sx * -0.3, 0.92);   // outer brow curl
    fb(GS, sx * 2.6, 1.35, 0.45, 0.9, 0.9, 0.8, 0, 0, sx * 0.2, 1.0);      // the corners of the snarl
    fb(GS, sx * 3.9, 3.2, 0.72, 0.8, 0.8, 0.12, 0, 0, Math.PI / 4, 0.78); fb(GS, sx * 3.9, 3.2, 0.8, 0.32, 0.32, 0.1, 0, 0, Math.PI / 4, 0.14);
    fb(GS, sx * 3.9, 1.8, 0.3, 0.5, 1.6, 0.6, 0, 0, 0, 0.88);              // ear pendants
    fb(GS, sx * 2.4, 0.75, 0.55, 0.45, 1.6, 1.1);                          // mouth posts
  }
  fb(GS, 0, 1.55, 0.55, 4.6, 0.45, 1.1, 0, 0, 0, 1.04, { bottom: true }); // upper lip
  fb(GS, 0, -0.05, 0.6, 4.8, 0.4, 1.2, 0, 0, 0, 1.04);                     // lower lip / threshold
  fb(GS, 0, -0.55, 0.45, 3.2, 0.6, 1.0, 0, 0, 0, 0.92);                    // chin step
  unlit(fc, 0, 0.72 * S_, 0.22 * S_, 4.3 * S_, 1.55 * S_, [0.012, 0.008, 0.012]);          // the black of the throat
  glyphBand(fc, 0, 5.15 * S_, 0.41 * S_, 7.0 * S_, 0.7 * S_); glyphBand(fc, 0, 0.15 * S_, 1.31 * S_, 10.0 * S_, 0.42 * S_);
  // fangs: three-sided spikes in the stone mesh, bone white
  const fang = (x, y, z, len, rad, down) => p1Prism(GS, mat4(x * S_, y * S_, z * S_, down ? Math.PI : 0, 0, 0).premultiply(fc), rad * S_, 0.02, len * S_, 3, { uRep: 1, tex: 2, col: (P) => p1mx([1.5, 1.42, 1.2], [1.05, 0.98, 0.8], efbmJS(P.x * 2, P.y * 2)) });
  fang(-1.45, 1.5, 0.8, 1.45, 0.36, true); fang(1.45, 1.5, 0.8, 1.45, 0.36, true);
  for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) fang(x, 1.36, 0.82, x ? 0.6 : 0.45, 0.17, true);
  for (const x of [-1.9, -1.2, -0.45, 0.45, 1.2, 1.9]) fang(x, 0.1, 0.84, x * x > 3 ? 0.85 : 0.5, x * x > 3 ? 0.28 : 0.15, false);
  // the warm breath in the throat and the ember halos: additive quads (the console did those well)
  const glowM = (c, o) => new THREE.MeshBasicMaterial({ map: PT.mist, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
  const throatGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4 * S_, 1.3 * S_), glowM(0x6a2410, 0.6)); throatGlow.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.5 * S_, 0.28 * S_).premultiply(fc)); noOutline.add(throatGlow);
  for (const sx of [-1.6, 1.6]) { const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * S_, 0.6 * S_), glowM(0xff6a30, 0.6)); halo.position.set(sx * S_, 3.35 * S_, 0.5 * S_).applyMatrix4(fc); halo.quaternion.setFromRotationMatrix(fc); noOutline.add(halo); }
  ENV_PLANTERS.push([...new V(-4.4, 5.75, -1).applyMatrix4(fc).toArray(), 1.4], [...new V(4.2, 6.3, -2.5).applyMatrix4(fc).toArray(), 1.2], [...new V(-5.6, 0.1, 0.9).applyMatrix4(fc).toArray(), 1.4], [...new V(5.8, 0.1, 0.6).applyMatrix4(fc).toArray(), 1.4]);
  for (let k = 0; k < 7; k++) ENV_VINE_EDGES.push([...new V((-4 + k * 1.3) * S_, 5.7 * S_, 0.45 * S_).applyMatrix4(fc).toArray(), 0.8 + r() * 2.6]);
  window.__envFace = faceC;

  /* --- the plaza: flagstones as flat quads, heaved and broken, grass in the joints (painted) --- */
  const plaza = p1Frame(at(0, 0), p1FaceYaw(at(0, 0), at(1, 0))), SLABS = [[0, 0, 34, 32], [34, 0, 30, 32], [16, 32, 30, 32], [46, 32, 34, 32]];
  for (let gz = 0; gz < 14; gz++) for (let gx = -12; gx <= 12; gx++) {
    const lx = gx * 0.95 + (gz % 2) * 0.47, lz = 3.6 + gz * 0.9, wp = new V(lx, 0, lz).applyMatrix4(plaza);
    if (!(efbmJS(wp.x * 0.25, wp.z * 0.25) > 0.42 - gz * 0.012 && r() > 0.12) || envKeepOut(wp.x, wp.z, 0.4)) continue;
    const sx = 0.92 - r() * 0.06, sz = 0.87 - r() * 0.06, tilt = r() < 0.2 ? 0.07 : 0, y = 0.035 + r() * 0.02, sl = SLABS[(r() * 4) | 0], tint = 0.86 + r() * 0.26, ry = (r() - 0.5) * 0.1;
    const K = (a, b) => new V(lx + a * sx / 2 * Math.cos(ry) + b * sz / 2 * Math.sin(ry), y + (a * (gx % 2 ? 1 : -1) > 0 ? tilt : 0), lz - a * sx / 2 * Math.sin(ry) + b * sz / 2 * Math.cos(ry)).applyMatrix4(plaza);
    p1Quad(GF, K(-1, 1), K(1, 1), K(-1, -1), K(1, -1), 1, 1, (s, t) => [(sl[0] + 0.5 + s * (sl[2] - 1)) / 64, 1 - (sl[1] + 0.5 + (1 - t) * (sl[3] - 1)) / 64], (P) => p1sc(p1GroundTint(P.x, P.z), tint), new V(0, 1, 0));
  }
  /* --- pillars: six-sided shafts on square bases, carved capitals; a toppled column in drums --- */
  const pillar = (p, n, lean = 0) => { const fr = p1Frame(p, r() * 6), a0 = GC.pos.length / 3, h = 0.55 * n;
    p1Box(GS, fr, 0, 0.14, 0, 1.25, 0.32, 1.25, { tint: 0.96 });
    p1Prism(GC, mat4(0, 0.28, 0, lean * 0.05, 0, lean * 0.04).premultiply(fr), 0.44, 0.4, h, 6, { segs: Math.max(1, Math.round(n / 2)), uRep: 2, tex: 1.1, cap: n <= 3, tint: 0.95 + r() * 0.1, moss: 0.8 });
    GC.hide.push({ a: a0, b: GC.pos.length / 3, c: p.clone().setY(0.3 + h / 2), r: Math.max(0.6, h / 2) });
    if (n > 3) p1Box(GS, fr, lean * n * 0.03, 0.28 + h + 0.18, lean * n * 0.03, 1.15, 0.36, 1.15, { ry: 0.3, y0: h, ao: 0.9, foot: false, block: 0.8 });
    ENV_PLANTERS.push([...new V(0, 0.28 + h + (n > 3 ? 0.36 : 0), 0).applyMatrix4(fr).toArray(), 0.4]); };
  pillar(at(8.6, 4.2), 6); pillar(at(9.2, -5.6), 3); pillar(at(7.4, 10.5), 5, 0.6); pillar(at(4.5, -8.4), 2); pillar(at(-1.8, -9.6), 4, -0.5);
  pillar(at(-12.5, 5.2), 4); pillar(at(-12.2, 9.2), 5);                   // a gateway on her trail in
  p1Box(GS, p1Frame(at(-12.4, 7.2), p1FaceYaw(at(-12.4, 7.2), CLEAR_C) + Math.PI / 2), 0, 3.25, 0, 5.2, 0.6, 1.0, { rz: 0.12, y0: 3, ao: 0.9, bottom: true, foot: false });   // its lintel, slipped
  { const fr = p1Frame(at(6.2, -4.8), 0.9 + Math.PI / 2);                  // the toppled column, drums rolled apart
    for (let k = 0; k < 5; k++) { const a0 = GC.pos.length / 3, m = mat4(k * 0.62 + (k > 2 ? 0.25 : 0) - 0.29, 0.4, (r() - 0.5) * 0.25 + (k > 3 ? 0.3 : 0), 0, 0, -Math.PI / 2 + (r() - 0.5) * 0.2).premultiply(fr);
      p1Prism(GC, m, 0.4, 0.4, 0.58, 6, { uRep: 2, tex: 1.1, cap: true, col: (P, n) => p1Bake(P, n, { tint: 0.88 + 0.1 * (k % 2), moss: 0.9 }) });
      GC.hide.push({ a: a0, b: GC.pos.length / 3, c: new V(0, 0.29, 0).applyMatrix4(m), r: 0.55 }); }
    p1Box(GS, fr, -0.75, 0.3, 0.1, 1.1, 0.55, 1.1, { rx: 0.2, ry: 0.4, rz: 0.1, block: true }); }
  /* --- a broken wall on the far side, split by a tree's roots --- */
  const wallP = at(1.5, -10.5), wallF = p1Frame(wallP, p1FaceYaw(wallP, CLEAR_C) + Math.PI / 2);
  for (let k = -7; k <= 7; k++) {
    const h = Math.max(0, Math.round(3.2 - Math.abs(k + 1) * 0.35 + (r() - 0.5) * 2.2)); if (!h) continue;
    const gap = k === 1 ? 3 : 0; if (h > gap) p1Box(GB, wallF, k * 0.98 + (k > 1 ? 0.25 : 0), 0.28 + gap * 0.56 + (h - gap) * 0.28 - 0.28, (r() - 0.5) * 0.1, 0.98, (h - gap) * 0.56, 0.95, { ry: (r() - 0.5) * 0.06, rz: k > 1 ? 0.05 : 0, tex: 2.24, u0: k * 0.98, tint: 0.9 + r() * 0.2, block: h < 3 });
    ENV_PLANTERS.push([...new V(k * 0.98, 0.28 + h * 0.56, 0).applyMatrix4(wallF).toArray(), 0.5]);
    if (h > 2 && r() < 0.6) ENV_VINE_EDGES.push([...new V(k * 0.98, h * 0.56, 0.5).applyMatrix4(wallF).toArray(), 0.6 + r() * 1.2]);
  }
  for (let k = 0; k < 7; k++) p1Box(GB, wallF, (r() - 0.5) * 12, 0.2, 1.0 + r() * 1.6, 0.95, 0.54, 0.95, { rx: (r() - 0.5) * 0.5, ry: r() * 3, rz: (r() - 0.5) * 0.5, tex: 2.24, tint: 0.85 + r() * 0.2, block: true });
  window.__envWall = wallP.clone();
  /* --- a weathered stele with a little face, beyond the log --- */
  { const p = at(-5.5, 10.2), fr = p1Frame(p, p1FaceYaw(p, LOG));
    p1Box(GS, fr, 0, 0.2, 0, 1.6, 0.4, 1.2, {}); p1Box(GS, fr, 0, 1.55, 0, 1.15, 2.4, 0.7, { rz: 0.04, block: 1.3 });
    for (const [x, y, w, h] of [[-0.25, 2.1, 0.3, 0.16], [0.25, 2.1, 0.3, 0.16], [0, 1.55, 0.6, 0.22]]) p1Box(GS, fr, x, y, 0.37, w, h, 0.1, { tint: 0.2, foot: false });
    p1Box(GS, fr, 0, 2.95, 0, 1.4, 0.4, 0.9, { rz: 0.05, y0: 2.5, foot: false }); ENV_PLANTERS.push([...new V(0, 3.2, 0).applyMatrix4(fr).toArray(), 0.4]); }
  /* --- scattered carved blocks, half sunk, around the edge of the clearing --- */
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, rad = 6.5 + r() * 7.5, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad, s = 0.45 + r() * 0.7, brick = r() < 0.3;
    if (envKeepOut(x, z, 0.8) || i % 4 === 3) continue;
    p1Box(brick ? GB : GS, p1Frame(new V(x, 0, z), r() * 6), 0, s * 0.25, 0, s * (1.2 + r()), s * (0.6 + r() * 0.5), s * (0.9 + r() * 0.5), { rx: (r() - 0.5) * 0.4, rz: (r() - 0.5) * 0.4, tint: 0.8 + r() * 0.3, tex: brick ? 2.4 : 1.6, block: true });
  }
  for (const G of [GB, GS, GC]) P1W.foot.push(...G.foot);
  p1Mesh(GB, MT.brick); p1Mesh(GS, MT.stone); p1Mesh(GF, MT.flag); p1Mesh(GG, MT.glyph); p1Mesh(GC, MT.column); p1Mesh(GU, MT.unlit);
  p1GroundBake();
}
// the large-scale tint of the ground under a flagstone (without the AO pass)
function p1GroundTint(x, z) { return p1mx([0.82, 0.8, 0.94], [1.08, 1.02, 0.94], sm(0.25, 0.65, efbmJS(x * 0.09, z * 0.09))); }

/* ---------- the jungle ---------- */
function ps1Jungle() {
  const MT = p1Mats(), r = rnd(733), pick = (a) => a[(r() * a.length) | 0];
  const TINTS = [0xffffff, 0xe4ffd8, 0xfff2d0, 0xd8f0e8, 0xf0ffc0, 0xc8e8c0];
  const scatter2 = (geo, mat, items, opt = {}) => scatter(geo, mat, items, { ...opt, cast: false });
  const ringPick = (n, r0, r1, pad, filt) => { const out = []; for (let i = 0; i < n * 4 && out.length < n; i++) { const a = r() * Math.PI * 2, rad = r0 + Math.sqrt(r()) * (r1 - r0), x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (envKeepOut(x, z, pad)) continue; if (filt && !filt(x, z)) continue; out.push([x, z]); } return out; };
  const inTempleView = (x, z) => { const p = new V(x - PIT.x, 0, z - PIT.z), f = p.dot(FWD), s = p.dot(side); return (f > 9 && s > -11 && s < 13) || (f > 5.5 && s > 3 && s < 15); };
  const proto = (fn) => { const G = P1G(); fn(G); return p1Geo(G); }, D = [0.46, 0.54, 0.48], L = [0.96, 1.0, 0.88];
  /* prototypes: a few alpha-cut cards each */
  const bananaGeo = proto((G) => { for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + (k % 2) * 0.4; p1Card(G, mat4(Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08, 0.5 + (k % 3) * 0.16, a, 0), 0.62, 1.5 + (k % 3) * 0.22, p1uv("leaf"), 2, 0.5, D, L); } });
  const fernGeo = P1W.fernGeo;
  const bushGeo = proto((G) => { for (let k = 0; k < 3; k++) p1Card(G, mat4(0, -0.04, 0, 0, k * Math.PI / 3 + 0.2, 0), 1.15, 0.95, p1uv("bush"), 1, 0, [0.62, 0.66, 0.62], L); });
  const tuftGeo = proto((G) => { for (let k = 0; k < 2; k++) p1Card(G, mat4(0, 0, 0, 0.12, k * Math.PI / 2 + 0.3, 0), 0.5, 0.42, p1uv("grass"), 1, 0, [0.7, 0.75, 0.66], [1.1, 1.12, 1.0]); });
  const flowerGeo = proto((G) => { for (let k = 0; k < 2; k++) p1Card(G, mat4(0, 0, 0, 0, k * Math.PI / 2, 0), 0.3, 0.3, p1uv("flower"), 1, 0, [0.9, 0.9, 0.9], [1.15, 1.15, 1.15]); });
  const weedGeo = proto((G) => { for (let k = 0; k < 2; k++) p1Card(G, mat4(0, 0, 0, 0, k * Math.PI / 2 + 0.5, 0), 0.4, 0.4, p1uv("weed"), 1, 0, [0.7, 0.72, 0.68], L); });
  const crownGeo = proto((G) => { for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + (k % 2) * 0.3; p1Card(G, mat4(0, 0, 0, 0.75 + (k % 3) * 0.22, a, 0), 1.25, 3.0 + (k % 3) * 0.4, p1uv("palm"), 3, 0.85 + (k % 2) * 0.25, [0.56, 0.6, 0.52], [0.96, 1.0, 0.86]); }
    p1Prism(G, mat4(0, -0.35, 0), 0.2, 0.3, 0.45, 5, { uRep: 0.2, tex: 9, col: () => [0.45, 0.36, 0.2] }); });
  const clumpGeo = proto((G) => {                                          // a canopy mass: a flat-shaded 20-face lump with a wall-of-leaves texture, dark underneath
    const ico = new THREE.IcosahedronGeometry(1, 0), p = ico.attributes.position, A = new V(), B = new V(), C = new V(), n = new V(), tu = new V(), tv = new V();
    const bump = (v) => v.multiplyScalar(0.84 + 0.3 * hash(Math.round(v.x * 7) * 13 + Math.round(v.y * 7) * 7 + Math.round(v.z * 7), 3)).setY(v.y * 0.74);
    for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); bump(A); bump(B); bump(C);
      n.subVectors(B, A).cross(tv.subVectors(C, A)).normalize(); tu.set(-n.z, 0, n.x); if (tu.lengthSq() < 0.01) tu.set(1, 0, 0); tu.normalize(); tv.crossVectors(n, tu);
      const b = G.pos.length / 3; for (const q of [A, B, C]) { const s = 0.5 + 0.62 * clamp((q.y + 0.6) / 1.3, 0, 1) + 0.08 * n.y; p1Push(G, q, n, q.dot(tu) * 0.55 + i * 0.13, q.dot(tv) * 0.55 + i * 0.07, [s * 0.95, s, s * 0.9]); } G.idx.push(b, b + 1, b + 2); } });
  const skirtGeo = proto((G) => { for (let k = 0; k < 4; k++) p1Card(G, mat4(0, 0, 0, 0, k * Math.PI / 4, 0).multiply(mat4(0, -0.75, 0)), 2.6, 1.6, p1uv("clump"), 1, 0, [0.5, 0.56, 0.5], [0.95, 1.0, 0.9]); });
  const vineGeo = (nm) => proto((G) => { const uv = p1uv(nm), P = new V(), up = new V(0, 1, 0); for (let j = 0; j <= 3; j++) { const t = j / 3, c = p1mx([1.0, 1.02, 0.95], [0.62, 0.68, 0.6], t); p1Push(G, P.set(-0.16, -t, 0.05 * Math.sin(t * 5)), up, uv[0], lerp(uv[3], uv[1], t), c); p1Push(G, P.set(0.16, -t, 0.05 * Math.sin(t * 5)), up, uv[2], lerp(uv[3], uv[1], t), c); }
    for (let j = 0; j < 3; j++) { const a = j * 2; G.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });

  /* --- the understory --- */
  const ring = ringPick(120, 6.2, 16, 0.9, (x, z) => !inTempleView(x, z) || r() < 0.15);
  scatter2(bananaGeo, MT.foliage, ring.slice(0, 50).map(([x, z]) => [x, 0, z, r() * 6, 0.9 + r() * 0.9, pick(TINTS)]), { colors: true, r: 0.9, cy: 0.7 });
  scatter2(fernGeo, MT.foliage, ring.slice(50, 92).map(([x, z]) => [x, 0, z, r() * 6, 0.9 + r() * 0.8, pick(TINTS)]), { colors: true, r: 0.6, cy: 0.3 });
  const planters = ENV_PLANTERS.map(([x, y, z, s]) => [x, y, z, r() * 6, s * (0.8 + r() * 0.6), pick(TINTS)]);
  scatter2(bushGeo, MT.foliage, ring.slice(92).map(([x, z]) => [x, 0, z, r() * 6, 1.1 + r() * 1.2, pick(TINTS)]).concat(planters.filter((p, i) => i % 2 === 0)), { colors: true, r: 0.7, cy: 0.5 });
  const inner = ringPick(40, 4.2, 8, 0.6);
  scatter2(fernGeo, MT.foliage, inner.map(([x, z]) => [x, 0, z, r() * 6, 0.55 + r() * 0.45, pick(TINTS)]).concat(planters.filter((p, i) => i % 2 === 1)), { colors: true, r: 0.5, cy: 0.25 });
  /* --- ground clutter: grass tufts, weeds, flowers (crossed cards, kept out of the outline pass) --- */
  const tufts = []; for (let i = 0; i < 900 && tufts.length < 300; i++) { const a = r() * 6.3, rad = 2.0 + Math.pow(r(), 0.7) * 14, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad, p = new V(x, 0, z);
    if (p.distanceTo(PIT) < RIM + 2.4 || segD2(p, W_ENTRY, W1) < 0.55 || segD2(p, PIT, F.clone().addScaledVector(away, 1.2)) < 0.7 || segD2(p, W1, G1) < 0.6) continue;
    tufts.push([x, 0, z, r() * 6, 0.8 + r() * 1.0, [0xffffff, 0xe8f0c0, 0xfff0c8, 0xd0f0d0][i % 4]]); }
  scatter(tuftGeo, MT.grass, tufts, { colors: true, r: 0.3, cy: 0.15, cast: false, parent: noOutline });
  const small = (n, seedR0, geo, cols, s0) => { const out = []; for (let i = 0; i < n * 5 && out.length < n; i++) { const a = r() * 6.3, rad = seedR0 + r() * 10, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad; if (envKeepOut(x, z, 0.2)) continue; out.push([x, 0, z, r() * 6, s0 + r() * s0, cols[i % cols.length]]); }
    scatter(geo, MT.grass, out, { colors: true, r: 0.2, cy: 0.1, cast: false, parent: noOutline }); };
  small(50, 5, flowerGeo, [0xffffff, 0xffe0a0, 0xffc0d8, 0xe0d0ff], 0.8); small(70, 4, weedGeo, [0xffffff, 0xe8ffd0, 0xfff0c8], 0.8);

  /* --- palms: leaning five-sided trunks with ring scars, crowns of drooping frond cards --- */
  const palms = [[at(10.5, -9.5), 9.5, 0.25], [at(14, 15.5), 11, -0.3], [at(4.5, 13.5), 8.5, 0.2], [at(-7.5, -10), 9, 0.35], [at(-13.5, 2.5), 10.5, -0.2], [at(-10.5, 13.5), 8, 0.3],
    [at(17, -13), 12, 0.15], [at(-2, -13.5), 10, -0.25], [at(-15, -6), 9, 0.25], [at(24, 10), 12.5, -0.1], [at(2, 17.5), 11, 0.2]];
  const GT = P1G(), crowns = [];
  for (const [p, h, lean] of palms) {
    if (envKeepOut(p.x, p.z, 0.4)) continue;
    const dir = CLEAR_C.clone().sub(p).setY(0).normalize(), pts = [];
    for (let k = 0; k <= 5; k++) { const u = k / 5; pts.push(p.clone().addScaledVector(dir, lean * h * u * u * 0.6).setY(h * u - 0.1)); }
    p1Tube(GT, pts, (u) => 0.27 - 0.1 * u + 0.14 * Math.max(0, 1 - u * 6), 5, (u) => p1sc([1, 0.98, 0.92], 0.66 + 0.4 * sm(0, 0.3, u)), h * 0.7);
    crowns.push([pts[5].x, pts[5].y, pts[5].z, r() * 6, 0.9 + r() * 0.3, pick(TINTS)]);
  }
  p1Mesh(GT, MT.palm);
  scatter(crownGeo, MT.foliage, crowns, { colors: true, block: false, cast: false });
  /* --- the big trees behind the palms: six-sided buttressed trunks, canopy lumps with a leafy skirt; a strangler fig on the wall --- */
  const GK = P1G(), clumps = [], skirts = [];
  const trees = ringPick(26, 13, 22, 1.5, (x, z) => !inTempleView(x, z)); trees.push([window.__envWall.x + 0.6, window.__envWall.z + 0.4]);
  for (const [x, z] of trees) {
    const h = 9 + r() * 6, rad = 0.35 + r() * 0.35, m = mat4(x, -0.2, z, (r() - 0.5) * 0.06, r() * 6, (r() - 0.5) * 0.06), shade = (P) => p1sc([1, 0.98, 0.95], 0.55 + 0.5 * sm(0, 3, P.y) - 0.25 * sm(h - 4, h, P.y));
    p1Prism(GK, m, rad * 1.25, rad * 0.7, h + 0.2, 6, { segs: 2, uRep: 2, tex: 2.2, col: shade });
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + r() * 0.6, b = GK.pos.length / 3, n = new V(Math.cos(a), 0, -Math.sin(a)), f = new V(Math.sin(a), 0, Math.cos(a)), o = new V(x, 0, z);   // a buttress fin: one triangle, both sides
      for (const [q, u, v, s] of [[o.clone().addScaledVector(f, rad * 0.5).setY(1.9 + r()), 0.2, 1, 0.9], [o.clone().addScaledVector(f, rad * 0.5), 0.2, 0, 0.5], [o.clone().addScaledVector(f, rad + 1.0 + r() * 0.5), 0.9, 0, 0.55]]) p1Push(GK, q, n, u, v, [s, s * 0.98, s * 0.95]);
      GK.idx.push(b, b + 1, b + 2, b, b + 2, b + 1); }
    for (let k = 0; k < 4; k++) { const c = [x + (r() - 0.5) * 4, h - 1 + r() * 2.5, z + (r() - 0.5) * 4, r() * 6, 2.2 + r() * 1.8, pick([0xffffff, 0xe0f0d0, 0xf0ffd8, 0xd0e8d0])]; clumps.push(c); if (k < 2) skirts.push([c[0], c[1] - c[4] * 0.2, c[2], r() * 6, c[4] * 0.62, c[5]]); }
  }
  { const w = window.__envWall, q = rnd(77);                               // the strangler: roots pouring over and through the broken wall
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, pts = []; for (let j = 0; j <= 4; j++) { const u = j / 4; pts.push(new V(w.x + 0.6 + Math.cos(a) * (0.3 + u * u * 2.6) + (q() - 0.5) * 0.2, 4.5 * (1 - u) + Math.sin(u * Math.PI) * 0.6 - 0.1 * u, w.z + 0.4 + Math.sin(a) * (0.3 + u * u * 2.6) + (q() - 0.5) * 0.2)); }
      const rr = 0.1 + q() * 0.06; p1Tube(GK, pts, () => rr, 4, (u) => p1sc([1, 0.97, 0.92], 0.95 - 0.35 * u), 3); } }
  p1Mesh(GK, MT.bark);
  scatter(clumpGeo, MT.canopy, clumps, { colors: true, block: false, cast: false });
  scatter(skirtGeo, MT.foliage, skirts, { colors: true, block: false, cast: false });
  /* --- hanging vines: one card each, off the ruin's ledges and the canopy --- */
  const vl = [[], []];
  for (const [x, y, z, len] of ENV_VINE_EDGES) vl[(r() * 2) | 0].push([x, y, z, r() * 6, 1, pick(TINTS), 0, 0, len]);
  for (const c of clumps) if (r() < 0.6) { const len = 2 + r() * 4; vl[(r() * 2) | 0].push([c[0] + (r() - 0.5) * 2.5, c[1] - 0.6, c[2] + (r() - 0.5) * 2.5, r() * 6, 1.2, pick(TINTS), 0, 0, len]); }
  vl.forEach((items, k) => items.length && scatter(vineGeo(k ? "vineB" : "vineA"), MT.hang, items, { colors: true, block: false, cast: false }));
}
// the fern prototype (also the four ferns she hacks through in 06): six frond cards
function ps1FernGeo() { const G = P1G(); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + (k % 2) * 0.3; p1Card(G, mat4(0, 0.02, 0, 0.75 + (k % 2) * 0.28, a, 0), 0.42, 0.95 + (k % 3) * 0.14, p1uv("fern"), 2, 0.6, [0.52, 0.58, 0.5], [1.1, 1.1, 1.0]); } return (P1W.fernGeo = p1Geo(G)); }

/* ---------- the vista: ridges of painted tree crowns, the cliff and its waterfall ---------- */
function ps1Skyline(rad, y0, hBase, hVar, freq, rep, seed, base, top, haze, fogB, gapAz, gapW) {
  const N = 40, pos = [], uv = [], hz = [], idx = [], q = rnd(seed), ph = [q() * 6, q() * 6, q() * 6];
  for (let j = 0; j <= N; j++) {
    const a = (j / N) * Math.PI * 2; let hh = hBase + hVar * (0.5 * Math.sin(a * freq + ph[0]) + 0.3 * Math.sin(a * freq * 2.3 + ph[1]) + 0.2 * Math.sin(a * freq * 5.7 + ph[2]));
    if (j === N) hh = hBase + hVar * (0.5 * Math.sin(ph[0]) + 0.3 * Math.sin(ph[1]) + 0.2 * Math.sin(ph[2]));
    if (gapAz !== undefined) { const d = Math.abs(Math.atan2(Math.sin(a - gapAz), Math.cos(a - gapAz))); hh *= 0.35 + 0.65 * sm(gapW * 0.5, gapW, d); }
    const x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad;
    pos.push(x, y0, z, x, y0 + hh, z); uv.push(j / N * rep, 0, j / N * rep, 1); hz.push(haze + (1 - haze) * fogB, haze);
    if (j < N) { const b = j * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("hz", new THREE.Float32BufferAttribute(hz, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({                    // unlit, its own haze per vertex (fog off), tinted per sky mode through VISTA like the detailed layers
    uniforms: { hazeCol: VISTA.hazeCol, lightCol: VISTA.lightCol, dim: VISTA.dim, hazeMin: VISTA.hazeMin, cBase: { value: new THREE.Color(base) }, cTop: { value: new THREE.Color(top) }, map: { value: PT.hills } },
    vertexShader: `attribute float hz; varying vec2 vUv; varying float vH; void main(){ vUv = uv; vH = hz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 hazeCol; uniform vec3 lightCol; uniform float dim; uniform float hazeMin; uniform vec3 cBase; uniform vec3 cTop; varying vec2 vUv; varying float vH;
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.5) discard; vec3 c = mix(cBase, cTop, vUv.y) * (0.5 + 0.62 * t.r) + lightCol * 0.08 * smoothstep(0.78, 0.95, t.r);
        gl_FragColor = vec4(mix(c, hazeCol, clamp(max(vH, hazeMin), 0.0, 1.0)) * dim, 1.0); }`,
    fog: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; vistaGroup.add(m); return m;
}
function ps1Vista() {
  ps1Skyline(205, -8, 44, 16, 3, 10, 11, 0x6a5a8a, 0x8a74a8, 0.62, 0.3);
  ps1Skyline(150, -6, 28, 10, 5, 14, 12, 0x3e5a5a, 0x5a7a6a, 0.48, 0.6);
  ps1Skyline(110, -4, 26, 9, 7, 14, 13, 0x2e4a3a, 0x4a6a44, 0.36, 0.7);
  ps1Skyline(75, -3, 19, 6, 9, 16, 14, 0x23402c, 0x3e6236, 0.24, 0.8);
  ps1Skyline(44, -1, 16, 4, 13, 18, 15, 0x1a3220, 0x37582e, 0.1, 0.85, WF_AZ, 0.32);
}
function ps1Waterfall() {
  const MT = p1Mats(), grp = new THREE.Group(), grpN = new THREE.Group(); scene.add(grp); noOutline.add(grpN);
  const yaw = Math.atan2(CLEAR_C.x - WF.x, CLEAR_C.z - WF.z); grp.position.copy(WF); grp.rotation.y = yaw; grpN.position.copy(WF); grpN.rotation.y = yaw;
  const H = 21, Wd = 17, G = P1G(), NX = 8, NY = 9, P = new V(), cz = (x, y) => (efbmJS(x * 0.35, y * 0.35) - 0.5) * 2.4 - Math.floor(y / 2.6) * 0.15 + x * x * 0.035 - Math.exp(-x * x / 3.0) * 1.8 - 1.0;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = (i / NX - 0.5) * Wd, y = (j / NY) * (H + 4) - 2, e = 0.2, n = new V(cz(x - e, y) - cz(x + e, y), cz(x, y - e) - cz(x, y + e), 2 * e).normalize();
    const s = (0.62 + 0.5 * sm(0, H, y)) * (0.8 + 0.4 * efbmJS(x * 0.5 + 9, y * 0.5)), mo = sm(0.5, 0.68, efbmJS(x * 0.3 + 4, y * 0.3)) * 0.8 + sm(H - 2.5, H + 1, y) * 0.8;
    p1Push(G, P.set(x, y, cz(x, y)), n, x / 4.5, y / 4.5, p1mx([s, s * 0.97, s * 1.05], p1sc(P1_MOSS, s), clamp(mo, 0, 1))); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, c = a + NX + 1; G.idx.push(a, a + 1, c, a + 1, c + 1, c); }
  p1Mesh(G, MT.cliff, grp);
  // the water: two sheets of one small scrolling texture; uniforms kept in the detailed shape so applySky can tint and dim them
  const wMat = new THREE.MeshBasicMaterial({ map: PT.water, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }); wMat.userData.noPs1 = true;
  const wU = { time: { value: 0 }, light: { value: new THREE.Color(0xffd0e0) }, dim: { value: 1 } };
  const sheetGeo = (w, h, bow) => { const g = new THREE.PlaneGeometry(w, h, 1, 4), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const v = uv.getY(i); p.setZ(i, Math.sin(v * 9) * 0.12 + (1 - v) * (1 - v) * bow); uv.setXY(i, uv.getX(i) * w / 3.2, v * h / 7); } return g; };
  const sheet = new THREE.Mesh(sheetGeo(3.2, H, 1.2), wMat); sheet.position.set(0, H / 2 - 0.2, 0.4); grpN.add(sheet);
  const sheet2 = new THREE.Mesh(sheetGeo(1.6, H * 0.6, 0.8), wMat); sheet2.position.set(2.3, H * 0.3 + 1.2, 0.2); sheet2.rotation.y = -0.2; grpN.add(sheet2);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 8), new THREE.MeshLambertMaterial({ color: 0x3a4a68, emissive: 0x1a2236 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.25, 2.6); grp.add(pool);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: PT.mist, color: 0xe8ecff, transparent: true, opacity: 0.8, depthWrite: false })); foam.position.set(0, 1.0, 1.6); grpN.add(foam);
  const GR = P1G(), capR = rnd(41);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI + capR() * 0.3, rr = 4 + capR() * 1.2, s = 1.0 + capR() * 1.1; p1Prism(GR, mat4(Math.cos(a) * rr, -0.3, 2.6 + Math.sin(a) * rr * 0.6, capR() * 0.5, capR() * 3, capR() * 0.5), s, s * 0.45, s * 1.1, 5, { cap: true, tex: 2, uRep: 2, moss: 1.2, y0: -99, ao: 0.8 }); }
  p1Mesh(GR, MT.stone, grp);
  // jungle on the cliff top: a few canopy lumps and clump cards
  const tops = []; for (let k = 0; k < 9; k++) tops.push([(capR() - 0.5) * Wd * 1.1, H - 0.4 + capR() * 1.2, -1.8 - capR() * 3, capR() * 6, 2.8 + capR() * 2]);
  const lump = new THREE.IcosahedronGeometry(1, 0), lc = [], lp = lump.attributes.position; for (let i = 0; i < lp.count; i++) { const s = 0.5 + 0.5 * clamp((lp.getY(i) + 0.6) / 1.3, 0, 1); lc.push(s, s, s * 0.92); } lump.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3));
  const tg = new THREE.InstancedMesh(lump, MT.canopy, tops.length); const tc = new THREE.Color(); tops.forEach((tp, i) => { tg.setMatrixAt(i, mat4(tp[0], tp[1], tp[2], 0, tp[3], 0, tp[4], tp[4] * 0.7, tp[4])); tg.setColorAt(i, tc.set([0xd0e8d0, 0xffffff, 0xe0f0d0][i % 3])); }); grp.add(tg);
  const GV = P1G(); for (let k = 0; k < 8; k++) { const x = (capR() - 0.5) * Wd * 0.9; if (Math.abs(x) < 2.4) continue; const len = 3 + capR() * 5, y = H - 1 - capR() * 2, uv = p1uv("moss"), b = GV.pos.length / 3, z = cz(x, y - len / 2) + 0.9;
    for (const [dx, dy, u, v] of [[-1.2, 0, uv[0], uv[3]], [1.2, 0, uv[2], uv[3]], [-1.2, -len, uv[0], uv[1]], [1.2, -len, uv[2], uv[1]]]) p1Push(GV, P.set(x + dx, y + dy, z), new V(0, 1, 0), u, v, dy ? [0.6, 0.66, 0.6] : [1, 1, 0.95]); GV.idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  p1Mesh(GV, MT.foliageM, grp);
  return { grp, wMat: { uniforms: wU }, sMat: null, tick: (real) => { PT.water.offset.y = (real * 0.42) % 1; wMat.color.copy(wU.light.value).multiplyScalar(wU.dim.value); } };
}

/* ---------- the sky: a painted panorama on a low dome (a backdrop: no snap, no affine warp) ---------- */
function ps1Sky(U, sunDir) {
  const sunAz = Math.atan2(sunDir.z, sunDir.x), E0 = -0.14, ESPAN = 1.25, cf = (c) => [c.r, c.g, c.b];
  const zen = cf(U.zen.value), mid = cf(U.mid.value), hor = cf(U.hor.value), sun = cf(U.sun.value), cLit = cf(U.cLit.value), cDark = cf(U.cDark.value);
  const tex = ps1Tex(256, 128, (x, y, u, v) => {
    const el = E0 + (1 - v) * ESPAN, e = Math.sin(el), az = u * Math.PI * 2, dAz = Math.atan2(Math.sin(az - sunAz), Math.cos(az - sunAz)), sd = Math.max(0, Math.cos(el) * Math.cos(dAz) * Math.cos(Math.asin(sunDir.y)) + e * sunDir.y);
    let c = p1mx(hor, mid, sm(0, 0.32, e)); c = p1mx(c, zen, sm(0.28, 0.95, e));
    if (e < 0) c = p1mx(c, [hor[0] * 0.55 + 0.12, hor[1] * 0.55 + 0.08, hor[2] * 0.55 + 0.16], sm(0, -0.25, e));
    const glow = Math.pow(sd, 6) * sm(0.55, -0.05, e); c = [c[0] + sun[0] * (0.55 * glow + 0.9 * Math.pow(sd, 60)), c[1] + sun[1] * (0.55 * glow + 0.9 * Math.pow(sd, 60)), c[2] + sun[2] * (0.55 * glow + 0.9 * Math.pow(sd, 60))];
    // clouds: long painted streaks, pink where they face the sun, violet away, a bright underlit rim
    const cl = p1Noise(u, v * 0.9 + u / 7, 6, 14, 201) * 0.6 + p1Noise(u, v * 0.9 + u / 7, 14, 28, 203) * 0.4, cov = sm(0.53, 0.65, cl) * sm(0.02, 0.14, e) * (1 - sm(0.6, 0.95, e));
    const below = p1Noise(u, (v + 2.5 / 128) * 0.9 + u / 7, 6, 14, 201) * 0.6 + p1Noise(u, (v + 2.5 / 128) * 0.9 + u / 7, 14, 28, 203) * 0.4;
    let cc = p1mx(cDark, cLit, clamp(0.25 + 0.75 * Math.pow(sd, 1.5) + 0.3 * (1 - e), 0, 1)); if (below < cl - 0.035) cc = [cc[0] * 1.2 + sun[0] * 0.25 * Math.pow(sd, 2), cc[1] * 1.15 + sun[1] * 0.25 * Math.pow(sd, 2), cc[2] * 1.1];
    c = p1mx(c, cc, cov);
    c = p1mx(c, p1sc(hor, 1.05), sm(0.07, 0.0, Math.abs(e - 0.05 - 0.02 * Math.sin(az * 6))) * 0.35);
    return c;
  }, { pal: 32, dither: 0.07, clamp: false });
  tex.wrapT = THREE.ClampToEdgeWrapping;
  const els = [E0, 0, 0.09, 0.2, 0.36, 0.58, 0.85, 1.11, Math.PI / 2], NA = 16, pos = [], uv = [], idx = [];
  for (let j = 0; j < els.length; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, el = els[j]; pos.push(Math.cos(a) * Math.cos(el) * 240, Math.sin(el) * 240, Math.sin(a) * Math.cos(el) * 240); uv.push(i / NA, clamp((el - E0) / ESPAN, 0, 1)); }
  for (let j = 0; j < els.length - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, c = a + NA + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, depthWrite: false, depthTest: false, fog: false }); mat.userData.noPs1 = true; mat.userData.noSnap = true;
  const dome = new THREE.Mesh(g, mat); dome.userData.tex = tex; return dome;
}
