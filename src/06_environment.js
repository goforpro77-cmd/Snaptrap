/* ---------- environment: the clearing ----------
   The gameplay layout (02_layout.js) is untouched: the maw, her path in from the camp, the log, the drag line.
   Around it the clearing is dressed as a jungle ruin at dusk; the ruin itself is 06a, the plants 06b, the far vista 06c.
   Everything dressed in is registered with envBlock(); on the first frame envCull() samples the cinematic camera
   through the whole timeline and hides any piece that would sit between the camera and her. */
/* ---------- placement helpers ---------- */
const CLEAR_C = new V(PIT.x + 1.2, 0, PIT.z + 1.6);                      // the middle of the open ground
const FWD = away.clone().negate();                                       // from the maw toward the temple (screen-in for the wide shots)
const at = (f, s, y = 0) => PIT.clone().addScaledVector(FWD, f).addScaledVector(side, s).setY(y);   // a point in the maw's frame
const segD2 = (p, a, b) => { const abx = b.x - a.x, abz = b.z - a.z, l = abx * abx + abz * abz; const u = l ? clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / l, 0, 1) : 0; const dx = p.x - (a.x + abx * u), dz = p.z - (a.z + abz * u); return Math.sqrt(dx * dx + dz * dz); };
const W_ENTRY = W0.clone().addScaledVector(W0.clone().sub(W1).normalize(), 4);   // where she comes from, off-screen
// true when (x, z) with footprint radius rad would intrude on the action: her walk in, the camp, the run and drag line, the maw, the log
function envKeepOut(x, z, rad = 0) {
  const p = new V(x, 0, z);
  if (p.distanceTo(PIT) < RIM + 2.5 + rad) return true;
  if (segD2(p, W_ENTRY, W1) < 1.3 + rad) return true;
  if (segD2(p, W1, G1) < 1.2 + rad || p.distanceTo(GEAR) < 1.6 + rad) return true;
  if (segD2(p, PIT, F.clone().addScaledVector(away, 1.2)) < 1.5 + rad) return true;
  if (segD2(p, LOG.clone().addScaledVector(side, -1.5), LOG.clone().addScaledVector(side, 1.5)) < 0.9 + rad) return true;
  return false;
}
const ENV_BLOCK = [];                                                     // { obj, idx, c, r }: things the camera check may hide
const envBlock = (obj, idx, c, r) => ENV_BLOCK.push({ obj, idx, c: c.clone(), r });
const _zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
let envCulled = false;
function envCull(tNow) {
  envCulled = true; const tc0 = performance.now();
  if (typeof shotAt !== "function" || typeof pose !== "function") return;
  const rays = [], st0 = S.staging, tanA = Math.tan(0.24);
  try {
    for (const stg of ["clear", "classic"]) {
      S.staging = stg;
      const ts = []; for (let x = 0; x < T_SNAP + 0.3; x += 0.05) ts.push(x); for (let x = T_AFTER - 0.2; x < T_END; x += 0.1) ts.push(x);
      for (const ts1 of ts) { const P = pose(ts1); if (typeof lanternAt === "function" && ts1 > T_AFTER - 1) lanternAt(ts1); const [p, l] = shotAt(ts1, P); rays.push([p.clone(), l.clone()]); }
    }
  } catch (e) { console.warn("envCull: camera sampling failed", e); }
  S.staging = st0;
  if (typeof lanternAt === "function") lanternAt(tNow);
  let hidden = 0; const v = new V(), d = new V();
  for (const b of ENV_BLOCK) {
    let hit = false;
    for (const [p, l] of rays) {
      d.copy(l).sub(p); const L = d.length(); d.multiplyScalar(1 / L);
      v.copy(b.c).sub(p); const along = v.dot(d);
      if (along < -b.r || along > L + 0.3) continue;
      const perp = v.addScaledVector(d, -along).length();
      if (perp - b.r < Math.max(along, 0) * tanA + 0.2) { hit = true; break; }
    }
    if (!hit) continue;
    hidden++;
    if (b.hide) b.hide(); else if (b.idx === null) b.obj.visible = false; else { b.obj.setMatrixAt(b.idx, _zeroM); b.obj.instanceMatrix.needsUpdate = true; }
  }
  window.__env = { blockers: ENV_BLOCK.length, hidden, rays: rays.length, ms: Math.round(performance.now() - tc0) };
}

/* ---------- geometry helpers: merge, leaf, frond ---------- */
function mergeGeos(list) {                                                 // [{ geo, m: Matrix4, color }] -> one indexed BufferGeometry with vertex colors
  let nv = 0, ni = 0;
  for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let vo = 0, io = 0; const v = new V(), nm = new THREE.Matrix3(), c = new THREE.Color();
  for (const { geo, m, color } of list) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color; nm.getNormalMatrix(m || new THREE.Matrix4());
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
      if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); }
      if (U) uv.set([U.getX(i), U.getY(i)], (vo + i) * 2);
      if (C) c.setRGB(C.getX(i), C.getY(i), C.getZ(i)); else c.set(color !== undefined ? color : 0xffffff);
      if (C && color !== undefined) c.multiply(new THREE.Color(color));
      col.set([c.r, c.g, c.b], (vo + i) * 3);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) idx[io + i] = geo.index.getX(i) + vo; else for (let i = 0; i < P.count; i++) idx[io + i] = i + vo;
    vo += P.count; io += geo.index ? geo.index.count : P.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new V(sx, sy, sz));
// one broad leaf along +z: width w, length l, arched by `arch`, folded along the midrib; vertex colour darkens to the stem
function leafGeo(w, l, arch = 0.5, fold = 0.25, segs = 7, shape = "oval") {
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, z = u * l, y = Math.sin(u * Math.PI * 0.85) * arch * l * 0.35 - u * u * arch * l * 0.55;
    const ww = shape === "lance" ? w * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (1 - 0.3 * u) : w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.98)), 0.7);
    const shade = 0.55 + 0.45 * Math.min(1, u * 2.2);
    for (const s of [-1, 0, 1]) { pos.push(s * ww * 0.5, y + (s === 0 ? fold * ww * 0.3 : 0), z); uv.push(0.5 + s * 0.5, u); col.push(shade, shade, shade); }
    if (i < segs) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a palm frond: a drooping rib with a comb of narrow leaflets
function frondGeo(l = 2.4, n = 16, droop = 0.9) {
  const pos = [], col = [], idx = []; let vi = 0;
  const rib = (u) => new V(0, Math.sin(u * 1.3) * 0.45 * l * 0.4 - u * u * droop * l * 0.5, u * l);
  for (let i = 0; i < n; i++) {
    const u = 0.12 + 0.86 * (i / (n - 1)), p = rib(u), q = rib(Math.min(1, u + 0.05)), ll = l * 0.34 * Math.sin(Math.PI * (0.15 + 0.85 * u)) + 0.06;
    for (const s of [-1, 1]) {
      const tip = p.clone().add(new V(s * ll * 0.85, -ll * 0.45, ll * 0.35));
      const sh = 0.6 + 0.4 * u;
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, tip.x, tip.y, tip.z); col.push(sh * 0.8, sh * 0.8, sh * 0.8, sh, sh, sh, sh * 1.1, sh * 1.1, sh * 1.1);
      idx.push(vi, vi + 1, vi + 2); vi += 3;
    }
  }
  for (let i = 0; i < 8; i++) { const a = rib(i / 8), b = rib((i + 1) / 8); pos.push(a.x - 0.02, a.y, a.z, a.x + 0.02, a.y, a.z, b.x, b.y, b.z); col.push(0.5, 0.45, 0.3, 0.5, 0.45, 0.3, 0.5, 0.45, 0.3); idx.push(vi, vi + 1, vi + 2); vi += 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// an instanced scatter: geometry + material, list of [x, y, z, ry, scale, color?]; registers blockers
function scatter(geo, mat, items, opt = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  const c = new THREE.Color();
  items.forEach((it, i) => {
    const [x, y, z, ry, s, col, rx = 0, rz = 0, sy = s] = it;
    im.setMatrixAt(i, mat4(x, y, z, rx, ry, rz, s, sy, s));
    if (opt.colors) im.setColorAt(i, c.set(col !== undefined && col !== null ? col : 0xffffff));
    if (opt.block !== false) envBlock(im, i, new V(x, y + (opt.cy || 0.5) * sy, z), (opt.r || 0.6) * Math.max(s, sy));
  });
  im.count = items.length; im.castShadow = !!opt.cast; im.receiveShadow = opt.receive !== false;
  if (opt.colors && im.instanceColor) im.instanceColor.needsUpdate = true;
  (opt.parent || scene).add(im); return im;
}

/* the ground and the heaving collar round the maw (detailed: a disc with the maw cut out; PS1: coarse rings with baked vertex colours) */
const ground = LOOK.ps1 ? ps1Ground() : (() => {
  const groundShape = new THREE.Shape(); groundShape.absarc(0, 0, 40, 0, Math.PI * 2, false);
  const holePath = new THREE.Path(); holePath.absarc(PIT.x, -PIT.z, RIM, 0, Math.PI * 2, true); groundShape.holes.push(holePath);
  groundTex.repeat.set(0.18, 0.18);
  const g = new THREE.Mesh(new THREE.ShapeGeometry(groundShape, 72), M.ground);
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); return g;
})();
// the earth around the maw heaves: a ring with real radial segments that pitAnim displaces
const heaveRing = LOOK.ps1 ? ps1HeaveRing() : (() => {
  const h = new THREE.Mesh(new THREE.RingGeometry(RIM + 0.02, RIM + 2.2, 56, 9), M.ground);
  h.rotation.x = -Math.PI / 2; h.position.set(PIT.x, 0.006, PIT.z); h.receiveShadow = true; scene.add(h);
  const uv = h.geometry.attributes.uv, p = h.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + PIT.x) * 0.18 * 0.5 + 0.5, (p.getY(i) - PIT.z) * 0.18 * 0.5 + 0.5); h.userData.base = Float32Array.from(p.array);
  return h;
})();

/* ---------- the ferns she hacks through on the way in (they shake when the machete hits them) ---------- */
const fernGroups = [];
const fernLeafMat = LOOK.ps1 ? p1Mat({ map: PT.foliage, cut: true, side: THREE.DoubleSide, wind: 0.05 }) : envMat({ color: 0xffffff, map: leafTex, vcol: true, side: THREE.DoubleSide, wind: 0.05 });
const fernLeafGeo = LOOK.ps1 ? ps1FernGeo() : (() => { const list = []; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + (k % 2) * 0.2; list.push({ geo: leafGeo(0.22, 0.7 + (k % 3) * 0.12, 0.9, 0.3, 6, "lance"), m: mat4(0, 0.02, 0, -0.55 - (k % 2) * 0.25, a, 0), color: k % 2 ? 0x6e9a48 : 0x5a8a3c }); } return mergeGeos(list); })();
{
  const r = rnd(21);
  const fernAt = (x, z, s, onPath) => {
    const f = new THREE.Group(); f.position.set(x, 0, z); f.scale.setScalar(s); f.rotation.y = r() * 6; f.userData = { ph: r() * 6, onPath };
    const m = new THREE.Mesh(fernLeafGeo, fernLeafMat); m.castShadow = true; m.receiveShadow = true; f.add(m);
    scene.add(f); fernGroups.push(f); return f;
  };
  for (const [u, sd] of [[0.25, 0.95], [0.25, -0.9], [0.52, 1.0], [0.52, -0.95]]) { const p = W0.clone().lerp(W1, u).addScaledVector(side, sd); fernAt(p.x, p.z, 1.15, u < 0.4 ? 1 : 2); }
}
// a fallen log across her escape line: she has to vault it
const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 2.6, LOOK.ps1 ? 6 : 12), M.bark);
if (LOOK.ps1) { const uv = logMesh.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2.5); }   // bark at the world's texel density
logMesh.position.copy(LOG).setY(0.2); logMesh.rotation.set(0, awayYaw, Math.PI / 2); logMesh.castShadow = logMesh.receiveShadow = true; scene.add(logMesh);
{ const r = rnd(8); for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.3 + r() * 0.3, LOOK.ps1 ? 3 : 5), M.bark); st.position.copy(LOG).addScaledVector(side, -1.0 + r() * 2).setY(0.3); st.rotation.set(r() * 1.2 - 0.6, 0, r() * 1.2 - 0.6); st.castShadow = true; scene.add(st); }
  // moss and a shelf fungus on the log
  const fung = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.025, LOOK.ps1 ? 4 : 9, 1, false, 0, Math.PI), LOOK.ps1 ? lam(0xc8a070) : envMat({ color: 0xc8a070 }));
  for (const [s, y, ry] of [[0.55, 0.3, 0.3], [0.7, 0.24, 0.1], [-0.8, 0.28, 2.9]]) { const f = fung.clone(); f.position.copy(LOG).addScaledVector(side, s).addScaledVector(away, -0.2).setY(y); f.rotation.y = awayYaw + Math.PI / 2 + ry; scene.add(f); }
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
// things the outline pass must not see: mist, fireflies, sap drips, spores-in-fog, the sky and the far vista
const noOutline = new THREE.Group(); scene.add(noOutline);
const mistTex = LOOK.ps1 ? PT.mist : canvasTex(256, 256, (g, w, h) => { const grd = g.createRadialGradient(128, 128, 8, 128, 128, 128); grd.addColorStop(0, "rgba(255,255,255,0.6)"); grd.addColorStop(0.55, "rgba(255,255,255,0.2)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
const mistMat = new THREE.MeshLambertMaterial({ map: mistTex, transparent: true, opacity: 0.55, depthWrite: false, color: 0x9aa6b8 });
const mists = [];
{ const r = rnd(123);
  for (let i = 0; i < (LOOK.ps1 ? 9 : 15); i++) {
    const a = r() * Math.PI * 2, rad = 2.6 + r() * 6.5, sz = 3.5 + r() * 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), mistMat);
    m.rotation.set(-Math.PI / 2, 0, r() * 6.3); { const ry = r(); m.position.set(PIT.x + Math.cos(a) * rad, FIX18 ? 0.035 + ry * 0.06 : 0.18 + ry * 0.35, PIT.z + Math.sin(a) * rad); }
    m.userData = { x: m.position.x, z: m.position.z, ph: r() * 6.3, sp: 0.1 + r() * 0.12 };
    m.userData.rz = m.rotation.z;
    noOutline.add(m); mists.push(m);
    /* fix18: the sheets hung at 0.18-0.53 m, through her waist as she lay or crawled, and a sheet seen edge-on drew as a flat translucent slab.
       They now hug the ground, and each fades out as the lens comes level with it (own copy of mistMat, which 16_sky still drives). */
    if (FIX18) { m.material = mistMat.clone(); m.onBeforeRender = (rr, sc, cam) => { const e = cam.matrixWorld.elements, dy = Math.abs(e[13] - m.position.y), dh = Math.hypot(e[12] - m.position.x, e[14] - m.position.z);
      m.material.color.copy(mistMat.color); m.material.opacity = mistMat.opacity * sm(0.06, 0.25, dy / Math.max(dh, 0.5)); }; }
  }
}
const FF_N = 60, ffPos = new Float32Array(FF_N * 3), ffGeo = new THREE.BufferGeometry(); ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
const fireflies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ color: 0xd8ffa0, size: 3, sizeAttenuation: false, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
fireflies.frustumCulled = false; noOutline.add(fireflies);
const STAR_N = 160, starPos = new Float32Array(STAR_N * 3);
for (let i = 0; i < STAR_N; i++) { const a = hash(i, 50) * Math.PI * 2, el = 0.15 + hash(i, 51) * 1.35, r = 150; starPos[i * 3] = Math.cos(a) * Math.cos(el) * r; starPos[i * 3 + 1] = Math.sin(el) * r; starPos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r - 2; }
if (FIX18) starPos[39 * 3 + 1] = -1000;   // (fix18 r20, the parent's ruling: the one star left alone in the aftermath, 138-140, reads as a dot)
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: FIX18 ? 1.5 : 2, sizeAttenuation: false, fog: false, transparent: true })); stars.frustumCulled = false; stars.renderOrder = -9; noOutline.add(stars);
const DRIP_N = 70, dripPos = new Float32Array(DRIP_N * 3), dripGeo = new THREE.BufferGeometry(); dripGeo.setAttribute("position", new THREE.BufferAttribute(dripPos, 3));
const drips = new THREE.Points(dripGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false }));
drips.frustumCulled = false; noOutline.add(drips);
const envTickers = [];                                                     // per-frame hooks for the other environment chunks: (t, real) => void
function updateAmbient(t, real) {
  if (!envCulled) envCull(t);
  ENVU.uTime.value = real;
  ENVU.uGust.value = 1 + 0.6 * Math.max(0, Math.sin(real * 0.37)) * Math.max(0, Math.sin(real * 0.23 + 1)) + 2.5 * pulse(T_BURST, 0.9, t);
  mists.forEach((m) => { m.position.x = m.userData.x + 0.45 * Math.sin(real * m.userData.sp + m.userData.ph); m.position.z = m.userData.z + 0.35 * Math.cos(real * m.userData.sp * 0.8 + m.userData.ph); if (FIX18) m.rotation.z = m.userData.rz + 0.024 * real; else m.rotation.z += 0.0004; });   // (fix18, r20: the turn was per frame, so it depended on how many frames had run (a page that loaded slower, e.g. one more Run setup row, drew the mist's dithered specks elsewhere): now 0.024 rad/s on the clock, the same at 60 fps)
  // fireflies: gone during the hunt, drift back for the aftermath
  const ffOn = t < T_BURST ? 1 : escapeAt !== null ? sm(escapeAt + 3, escapeAt + 6, t) : sm(T_AFTER + 0.8, T_AFTER + 3, t);
  for (let i = 0; i < FF_N; i++) {
    const a = hash(i, 60) * Math.PI * 2 + real * (0.08 + 0.1 * hash(i, 61)), rad = 2.8 + hash(i, 62) * 7.5;
    const blink = Math.sin(real * (1.5 + hash(i, 63) * 2) + i) > 0.3 && hash(i, 65) < ffOn ? 1 : 0;
    ffPos[i * 3] = CLEAR_C.x + Math.cos(a) * rad; ffPos[i * 3 + 1] = blink ? 0.4 + hash(i, 64) * 2.2 + 0.2 * Math.sin(real * 0.9 + i) : PARK_Y; ffPos[i * 3 + 2] = CLEAR_C.z + Math.sin(a) * rad;
  }
  ffGeo.attributes.position.needsUpdate = true;
  const open = t > T_TWITCH && t < snapT();
  for (let i = 0; i < DRIP_N; i++) {
    if (!open) { dripPos[i * 3 + 1] = PARK_Y; continue; }
    const period = 1.3 + hash(i, 70) * 1.8, ph = (real / period + hash(i, 71)) % 1, a = hash(i, 72) * Math.PI * 2;
    const rr = RIM - 0.12 - ph * 0.35;
    dripPos[i * 3] = PIT.x + Math.cos(a) * rr; dripPos[i * 3 + 1] = 0.02 - ph * ph * 3.0; dripPos[i * 3 + 2] = PIT.z + Math.sin(a) * rr;
  }
  dripGeo.attributes.position.needsUpdate = true;
  // the ferns she hacks at (the rest of the plants sway in their vertex shader)
  fernGroups.forEach((f) => { const k = f.userData.onPath, hit = k === 1 ? pulse(T_SWIPE1, 0.5, t) : k === 2 ? pulse(T_SWIPE2, 0.5, t) : 0; const roar = pulse(T_BURST, 0.9, t); f.rotation.z = 0.04 * Math.sin(real * 1.3 + f.userData.ph) + 0.4 * hit * Math.sin(t * 40) + 0.12 * roar * Math.sin(t * 30 + f.userData.ph); });
  for (const fn of envTickers) fn(t, real);
}
// what is left of the last one who came this way: a half-buried pack, a skull, a boot, a lantern pole, a journal
{ const boneM = lam(0xd8d0b8), lo = LOOK.ps1;
  const g = joint(scene, GEAR.x, 0, GEAR.z); g.rotation.y = -herAz + 0.9;
  const mk = (geo, color, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, lam(color)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  mk(new THREE.BoxGeometry(0.42, 0.3, 0.22), 0x6a5a38, 0, 0.12, 0, 0.2, 0, 0.35);
  mk(new THREE.CylinderGeometry(0.07, 0.07, 0.46, lo ? 6 : 10), 0x8a6a42, 0.02, 0.3, 0.02, 0, 0, Math.PI / 2 + 0.35);
  mk(new THREE.CylinderGeometry(0.11, 0.12, 0.09, lo ? 7 : 14), 0x8a7c5c, 0.55, 0.05, 0.35, 0.3, 0, 0.2);
  mk(new THREE.CylinderGeometry(0.21, 0.21, 0.012, lo ? 8 : 18), 0x6a7a5c, 0.55, 0.012, 0.35, 0.3, 0, 0.2);
  mk(new THREE.TorusGeometry(0.16, 0.025, lo ? 3 : 6, lo ? 8 : 20), 0x9a8a6a, -0.45, 0.025, 0.3, Math.PI / 2, 0, 0);
  mk(new THREE.BoxGeometry(0.12, 0.18, 0.12), 0x3a2a20, -0.2, 0.07, -0.35, 0.2, 0.4, 1.3);
  mk(new THREE.BoxGeometry(0.16, 0.025, 0.22), 0x7a4a30, 0.3, 0.015, -0.3, 0, 0.7, 0);          // journal
  mk(new THREE.CylinderGeometry(0.012, 0.012, 1.1, lo ? 3 : 6), 0x3a3a3a, -0.7, 0.4, 0.1, 0, 0, 0.5);      // lantern pole, fallen
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.13, lo ? 7 : 18, lo ? 5 : 14), boneM); sk.scale.set(1, 0.86, 1.15); sk.position.set(0.95, 0.06, -0.15); sk.rotation.set(0.35, -0.4, 0.55); sk.castShadow = sk.receiveShadow = true; g.add(sk);
  for (const sx of [-0.05, 0.05]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.032, lo ? 4 : 8, lo ? 3 : 6), lam(0x0a0806)); e.position.set(sx, 0.015, 0.108); sk.add(e); }
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.08), boneM); jaw.position.set(0, -0.085, 0.05); sk.add(jaw);
  if (SKULL22) {
    sk.position.y = 0.1; sk.rotation.set(0.02, 1.5, 0.16); sk.children[0].scale.set(0.95, 0.85, 0.9); sk.children[1].scale.set(0.95, 0.85, 0.9); jaw.position.set(0, -0.118, 0.06); jaw.scale.set(0.85, 0.7, 1);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.09, 3, 2, 2), boneM); cheek.position.set(0, -0.058, 0.082); sk.add(cheek);
    const dk = lam(0x0a0806), nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 3), dk); nose.position.set(0, -0.034, 0.124); sk.add(nose);
    for (let k = -2; k <= 2; k++) { const gap = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.024, 0.004), dk); gap.position.set(k * 0.02, -0.084, 0.127); sk.add(gap); }
    // warm toward the lantern (her side of it), dim and cool away from it
    const dir = new V(-1, 0.8, -0.1).normalize(), n = new V(), mat = lam(0xffffff); mat.vertexColors = true; g.updateMatrixWorld(true);
    for (const m of [sk, jaw, cheek]) { m.updateMatrixWorld(true); const N = m.geometry.attributes.normal, C = new Float32Array(N.count * 3);
      for (let i = 0; i < N.count; i++) { n.fromBufferAttribute(N, i).transformDirection(m.matrixWorld); const w = Math.pow(clamp(0.5 + 0.5 * n.dot(dir), 0, 1), 1.6); C[i * 3] = 0.42 + 1.58 * w; C[i * 3 + 1] = 0.39 + 0.88 * w; C[i * 3 + 2] = 0.37 + 0.23 * w; }
      m.geometry.setAttribute("color", new THREE.BufferAttribute(C, 3)); m.material = mat; } }
  for (let k = 0; k < 5; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(0.13 - k * 0.012, 0.011, lo ? 3 : 5, lo ? 5 : 12, Math.PI), boneM); rib.position.set(1.2 + k * 0.1, -0.03, 0.1); rib.rotation.set(0, Math.PI / 2, 0.25); rib.castShadow = true; g.add(rib); }
  // bones scattered along the drag line to the pit: this has happened before
  const r = rnd(17);
  for (let i = 0; i < 7; i++) { const p = PIT.clone().addScaledVector(away, 3.4 + r() * 1.3).addScaledVector(side, (r() - 0.5) * 2.4); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014 + r() * 0.012, 0.016, 0.12 + r() * 0.2, lo ? 3 : 6), boneM); b.position.set(p.x, 0.02, p.z); b.rotation.set(0, r() * 6, Math.PI / 2 + (r() - 0.5) * 0.3); b.castShadow = true; scene.add(b); }
}
const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(3.2, LOOK.ps1 ? 10 : 20, LOOK.ps1 ? 6 : 14), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
moonDisc.position.set(-55, 48, -75); noOutline.add(moonDisc);
