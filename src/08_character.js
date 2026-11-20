/* ---------- the explorer: an original serval character on one skinned rig ----------
   Serval: small rounded head, very large oval ears set close together (black backs, white band), white chin and throat,
   streaks on cheeks and forehead, amber eyes with slit pupils, slender build, long legs, short ringed tail with a black tip. */
const CC = { fur: 0xd2a050, cream: 0xf0e4c8, dark: 0x16110d, jacket: 0x6e6a44, shorts: 0x8f7a52, boot: 0x3e2c1e, sole: 0x1c140e,
  strap: 0x3a281a, neckfur: 0xd2a050, coatS: 0x4c3b2a, hair: 0x2e1d12, bandana: 0x8f2e26, iris: 0xc89a3a, nose: 0x3a2420, metal: 0xa89660, earIn: 0xc9a77a, claw: 0x2a2420, mouth: 0x3a1818, tongue: 0xb05a5a };
const furSrc = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d"), r = rnd(31);
  g.fillStyle = "#d2a050"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#16110d";
  for (let i = 0; i < 70; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 512, 5 + r() * 7, 8 + r() * 12, (r() - .5) * .5, 0, 7); g.fill(); } return c; })();
const tailSrc = (() => { const c = document.createElement("canvas"); c.width = 32; c.height = 256; const g = c.getContext("2d");
  for (let y = 0; y < 256; y += 64) { g.fillStyle = "#d2a050"; g.fillRect(0, y, 32, 42); g.fillStyle = "#16110d"; g.fillRect(0, y + 42, 32, 22); } return c; })();
const jacketSrc = (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#6e6a44"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#4b482b"; g.fillRect(0, 0, 7, 256); g.fillRect(505, 0, 7, 256);
  for (const x of [40, 416]) { g.fillStyle = "#4b482b"; g.fillRect(x, 84, 56, 48); g.fillStyle = "#8a8552"; g.fillRect(x, 84, 56, 12); }
  g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(112, 0, 3, 256); g.fillRect(397, 0, 3, 256); g.fillStyle = "#4b482b"; g.fillRect(0, 238, 512, 18);
  g.fillStyle = "#2c2a18"; g.fillRect(253, 0, 6, 256); g.fillStyle = "#a89660"; for (let y = 12; y < 240; y += 18) g.fillRect(252, y, 8, 5);   // a zip down the front
  return c; })();
const coatSrc = (() => { const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d"), r = rnd(55);
  g.fillStyle = "#4c3b2a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 4 + r() * 10); }
  g.fillStyle = "#2c2117"; g.fillRect(124, 0, 8, 512);
  g.fillStyle = "#8a7a56"; for (let y = 40; y < 300; y += 44) g.fillRect(136, y, 8, 8);
  g.fillStyle = "#3a2c1f"; g.fillRect(60, 330, 52, 60); g.fillRect(150, 330, 52, 60);
  g.fillStyle = "#6a5a40"; g.fillRect(0, 500, 512, 12); g.fillRect(60, 330, 52, 8); g.fillRect(150, 330, 52, 8);
  return c; })();
const ctex = (src) => { const t = new THREE.CanvasTexture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
function muzzleW(x, y, z) { return Math.exp(-((y + 0.33) ** 2) / 0.07 - (x * x) / 0.1) * Math.pow(Math.max(0, z), 1.5); }
function headShape(x, y, z) {
  let px = x, py = y * 0.93, pz = z;
  const m = muzzleW(x, y, z);
  pz += 0.6 * m; py += 0.04 * m;
  px *= 1 - 0.3 * Math.max(0, -y) * (1 - 0.5 * m);
  if (y < -0.45) pz -= 0.25 * (-0.45 - y) * Math.max(0, z) * (1 - m);
  pz += 0.05 * Math.exp(-((y - 0.28) ** 2) / 0.02 - (x * x) / 0.2) * Math.max(0, z);
  for (const s of [-1, 1]) pz -= 0.05 * Math.exp(-(((x - s * 0.33) ** 2) + (y - 0.1) ** 2) / 0.012) * Math.max(0, z);
  for (const s of [-1, 1]) px += s * 0.05 * Math.exp(-((y + 0.1) ** 2) / 0.04) * Math.pow(Math.max(0, s * x), 3);
  return new V(px * 0.1, py * 0.106, pz * 0.104);
}
function headColor(x, y, z) {
  const front = z > 0, m = muzzleW(x, y, z);
  if (front && m > 0.3) {
    if (y < -0.43 && y > -0.47 && Math.abs(x) < 0.08) return "#16110d";
    if (Math.abs(x) < 0.01 && y < -0.38 && y > -0.45) return "#16110d";
    for (const s of [-1, 1]) for (const [dx, dy] of [[0.07, -0.37], [0.11, -0.36], [0.13, -0.4], [0.09, -0.41]]) if (Math.hypot(x - s * dx, y - dy) < 0.011) return "#16110d";
    return "#f0e4c8";
  }
  if (front && y < -0.5 && z > 0.35) return "#f0e4c8";
  if (front && y > 0.3 && y < 0.85) for (const k of [-0.17, -0.06, 0.06, 0.17]) if (Math.abs(x - k * (1 - (y - 0.3) * 0.4)) < 0.022) return "#16110d";
  if (front && z > 0.5) for (const s of [-1, 1]) {
    if (Math.abs(x - s * 0.33) < 0.09 && y > 0.25 && y < 0.3) return "#f0e4c8";
    const t = clamp((0.03 - y) / 0.28, 0, 1), lx = s * lerp(0.2, 0.23, t), ly = lerp(0.03, -0.25, t);
    if (y < 0.04 && y > -0.26 && Math.hypot(x - lx, y - ly) < 0.017) return "#16110d";
  }
  for (const s of [-1, 1]) for (const [cx, cy] of [[0.55, -0.12], [0.63, -0.22], [0.66, -0.04]]) if (Math.hypot(s * x - cx, y - cy) < 0.035 && z > 0) return "#16110d";
  if (z < 0.1 && y < 0.35 && y > -0.7) for (const k of [-0.22, -0.07, 0.07, 0.22]) if (Math.abs(x - k) < 0.035) return "#16110d";
  const n = Math.sin(x * 21 + 1.3) * Math.sin(y * 17) * Math.sin(z * 19 + 0.7);
  if (z < 0.3 && n > 0.55) return "#16110d";
  return "#d2a050";
}
const headSrc = (() => {
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H), cache = {};
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const phi = ((px + 0.5) / W) * Math.PI * 2, th = ((py + 0.5) / H) * Math.PI;
    const col = headColor(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
    const v = cache[col] || (cache[col] = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)]), o = (py * W + px) * 4;
    img.data[o] = v[0]; img.data[o + 1] = v[1]; img.data[o + 2] = v[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
})();
const matCache = {};
function cmat(kind, skinned) {
  const key = kind + (skinned ? "S" : ""); if (matCache[key]) return matCache[key];
  const map = { fur: furSrc, tail: tailSrc, jacket: jacketSrc, head: headSrc, coat: coatSrc }[kind];
  let m;
  if (kind === "glint") m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  else m = new THREE.MeshLambertMaterial({ color: map ? 0xffffff : CC[kind], map: map ? ctex(map) : null, skinning: !!skinned, side: THREE.DoubleSide,
    emissive: kind === "head" ? 0x1e1e1e : kind === "iris" ? 0x2a2a2a : 0x000000, emissiveMap: kind === "head" ? ctex(headSrc) : null });
  return (matCache[key] = m);
}
const char = new THREE.Group(); char.rotation.order = "YXZ"; scene.add(char);
const R = {};
const ARM_UP = 0.28, ARM_LO = 0.25;
{
  const bones = [];
  const SPHC = new THREE.SphereGeometry(1, 18, 12);
  const bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); parent.add(b); bones.push(b); return b; };
  const cell = (parent, kind, sx, sy, sz, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(SPHC, cmat(kind)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  R.pelvis = bone(char, 0, 0, 0); R.spine = bone(R.pelvis, 0, 0.15, 0); R.neck = bone(R.spine, 0, 0.43, 0); R.head = bone(R.neck, 0, 0.035, 0);
  const armB = (s) => { const sh = bone(R.spine, s * 0.19, 0.35, 0), el = bone(sh, 0, -ARM_UP, 0), hand = bone(el, 0, -ARM_LO, 0); return { sh, el, hand }; };
  const legB = (s) => { const hp = bone(R.pelvis, s * 0.088, -0.04, 0), kn = bone(hp, 0, -0.42, 0), ft = bone(kn, 0, -0.42, 0); return { hp, kn, ft, ankle: joint(kn, 0, -0.34, 0) }; };
  R.armL = armB(-1); R.armR = armB(1); R.legL = legB(-1); R.legR = legB(1);
  R.tail = []; { let p = R.pelvis; for (let i = 0; i < 5; i++) { p = bone(p, 0, i ? -0.075 : 0, i ? 0 : -0.12); R.tail.push(p); } }
  R.hair = []; { let p = R.head; for (let i = 0; i < 9; i++) { p = bone(p, 0, i ? -0.072 : 0.13, i ? -0.004 : -0.125); R.hair.push(p); } }
  R.coatF = bone(R.pelvis, 0, -0.02, 0.04); R.coatB = bone(R.pelvis, 0, -0.02, -0.04);
  char.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const bi = (b) => bones.indexOf(b), bpos = (b) => b.getWorldPosition(new V());
  function tube(nodes, kind, { capStart = true, capEnd = true, vScale = 2, seg = 18, sub = 4 } = {}) {
    const rings = [];
    const mix = (a, b, f) => { const w = {}; for (const k in a.w) w[k] = (w[k] || 0) + a.w[k] * (1 - f); for (const k in b.w) w[k] = (w[k] || 0) + b.w[k] * f; return { p: a.p.clone().lerp(b.p, f), rx: lerp(a.rx, b.rx, f), rz: lerp(a.rz, b.rz, f), w }; };
    for (let i = 0; i < nodes.length - 1; i++) for (let k = 0; k < sub; k++) { const f = k / sub, e = (1 - Math.cos(f * Math.PI)) / 2, r = mix(nodes[i], nodes[i + 1], f); r.rx = lerp(nodes[i].rx, nodes[i + 1].rx, e); r.rz = lerp(nodes[i].rz, nodes[i + 1].rz, e); rings.push(r); }
    rings.push(nodes[nodes.length - 1]);
    const tanAt = (i) => rings[Math.min(rings.length - 1, i + 1)].p.clone().sub(rings[Math.max(0, i - 1)].p).normalize();
    if (capStart) { const t = tanAt(0), r0 = rings[0], d = Math.min(r0.rx, r0.rz); rings.unshift({ ...r0, p: r0.p.clone().addScaledVector(t, -d * 0.85), rx: 0.001, rz: 0.001 }, { ...r0, p: r0.p.clone().addScaledVector(t, -d * 0.55), rx: r0.rx * 0.75, rz: r0.rz * 0.75 }); }
    if (capEnd) { const n = rings.length - 1, t = tanAt(n), r1 = rings[n], d = Math.min(r1.rx, r1.rz); rings.push({ ...r1, p: r1.p.clone().addScaledVector(t, d * 0.55), rx: r1.rx * 0.75, rz: r1.rz * 0.75 }, { ...r1, p: r1.p.clone().addScaledVector(t, d * 0.85), rx: 0.001, rz: 0.001 }); }
    const pos = [], uv = [], si = [], sw = [], idx = []; let len = 0;
    rings.forEach((r, i) => {
      if (i > 0) len += r.p.distanceTo(rings[i - 1].p);
      const T = tanAt(i); let U = new V().crossVectors(T, new V(0, 0, 1)); if (U.lengthSq() < 1e-6) U.set(1, 0, 0); U.normalize();
      const W = new V().crossVectors(U, T).normalize();
      const ws = Object.entries(r.w).map(([k, v]) => [+k, v]).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = ws.reduce((s, x) => s + x[1], 0) || 1;
      for (let a = 0; a <= seg; a++) { const ang = (a / seg) * Math.PI * 2, p = r.p.clone().addScaledVector(U, Math.cos(ang) * r.rx).addScaledVector(W, Math.sin(ang) * r.rz);
        pos.push(p.x, p.y, p.z); uv.push(a / seg, len * vScale); for (let j = 0; j < 4; j++) { si.push(ws[j] ? ws[j][0] : 0); sw.push(ws[j] ? ws[j][1] / tot : 0); } }
    });
    for (let i = 0; i < rings.length - 1; i++) for (let a = 0; a < seg; a++) { const p0 = i * (seg + 1) + a, q0 = p0 + seg + 1; idx.push(p0, q0, p0 + 1, p0 + 1, q0, q0 + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, cmat(kind, true)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; char.add(m); m.bind(skeleton); return m;
  }
  const N = (x, y, z, rx, rz, w) => { const ww = {}; for (const [b, v] of w) ww[bi(b)] = v; return { p: new V(x, y, z), rx, rz, w: ww }; };
  // low-rise shorts over full hips, a bare waist, and a fitted cropped top: an hourglass read even as a 1-bit cutout
  tube([N(0, -0.09, 0, 0.11, 0.08, [[R.pelvis, 1]]), N(0, -0.02, -0.008, 0.164, 0.118, [[R.pelvis, 1]]), N(0, 0.05, -0.004, 0.158, 0.114, [[R.pelvis, 1]]), N(0, 0.1, 0.0, 0.146, 0.106, [[R.pelvis, 0.8], [R.spine, 0.2]])], "shorts", { capEnd: false });
  tube([N(0, 0.085, 0.0, 0.14, 0.1, [[R.pelvis, 0.8], [R.spine, 0.2]]), N(0, 0.14, 0.004, 0.118, 0.088, [[R.pelvis, 0.5], [R.spine, 0.5]]), N(0, 0.2, 0.008, 0.106, 0.08, [[R.spine, 1]]), N(0, 0.25, 0.012, 0.112, 0.085, [[R.spine, 1]])], "fur", { capStart: false, capEnd: false, vScale: 1.5 });
  tube([N(0, 0.235, 0.012, 0.114, 0.088, [[R.spine, 1]]), N(0, 0.3, 0.018, 0.14, 0.108, [[R.spine, 1]]), N(0, 0.375, 0.03, 0.166, 0.13, [[R.spine, 1]]), N(0, 0.44, 0.022, 0.162, 0.118, [[R.spine, 1]]), N(0, 0.5, 0.01, 0.15, 0.1, [[R.spine, 1]]), N(0, 0.545, 0.002, 0.13, 0.086, [[R.spine, 1]]), N(0, 0.575, 0, 0.095, 0.07, [[R.spine, 0.7], [R.neck, 0.3]])], "jacket", { capStart: false, vScale: 1 });
  for (const s of [-1, 1]) cell(R.spine, "jacket", 0.062, 0.056, 0.054, s * 0.064, 0.235, 0.078);
  { const v = cell(R.spine, "cream", 0.03, 0.046, 0.012, 0, 0.318, 0.104); v.rotation.x = -0.35; }   // the V of chest fur above the neckline
  { const hem = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.009, 6, 32), cmat("coatS")); hem.rotation.x = Math.PI / 2; hem.scale.set(1, 0.77, 1); hem.position.set(0, 0.088, 0.012); R.spine.add(hem); }
  tube([N(0, 0.52, 0, 0.064, 0.058, [[R.spine, 0.5], [R.neck, 0.5]]), N(0, 0.58, 0.006, 0.056, 0.054, [[R.neck, 1]]), N(0, 0.64, 0.012, 0.054, 0.052, [[R.neck, 0.4], [R.head, 0.6]])], "neckfur", { capEnd: false });
  { const b = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 24), cmat("bandana")); b.rotation.x = Math.PI / 2 - 0.15; b.position.set(0, 0.0, 0.006); R.neck.add(b);
    const k = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 4), cmat("bandana")); k.position.set(0, -0.03, 0.06); k.rotation.set(Math.PI + 0.3, 0, 0); k.scale.z = 0.4; R.neck.add(k); R.bandana = [b, k]; }
  R.claws = [];
  for (const s of [-1, 1]) {
    const L = s < 0 ? R.legL : R.legR, A = s < 0 ? R.armL : R.armR, x = s * 0.088, ax = s * 0.19;
    // long legs: full thigh, a real knee, a drawn calf
    tube([N(x, 0.0, 0, 0.098, 0.096, [[R.pelvis, 0.5], [L.hp, 0.5]]), N(x, -0.12, 0.006, 0.092, 0.09, [[L.hp, 1]]), N(x, -0.3, 0.004, 0.072, 0.072, [[L.hp, 1]]), N(x, -0.42, 0, 0.055, 0.057, [[L.hp, 0.8], [L.kn, 0.2]]), N(x, -0.46, 0.006, 0.052, 0.055, [[L.hp, 0.5], [L.kn, 0.5]]), N(x, -0.52, -0.004, 0.054, 0.056, [[L.kn, 0.9], [L.hp, 0.1]]), N(x, -0.6, -0.014, 0.058, 0.061, [[L.kn, 1]]), N(x, -0.76, 0, 0.04, 0.04, [[L.kn, 1]]), N(x, -0.86, 0, 0.035, 0.035, [[L.kn, 0.6], [L.ft, 0.4]])], "fur");
    tube([N(x, -0.01, 0, 0.104, 0.102, [[R.pelvis, 0.5], [L.hp, 0.5]]), N(x, -0.08, 0.004, 0.098, 0.096, [[L.hp, 1]]), N(x, -0.105, 0.004, 0.096, 0.094, [[L.hp, 1]]), N(x, -0.115, 0.004, 0.1, 0.098, [[L.hp, 1]])], "shorts", { capStart: false, capEnd: false });
    tube([N(x, -0.64, -0.006, 0.058, 0.06, [[L.kn, 1]]), N(x, -0.66, -0.006, 0.055, 0.057, [[L.kn, 1]]), N(x, -0.78, 0, 0.05, 0.05, [[L.kn, 1]]), N(x, -0.87, 0, 0.048, 0.048, [[L.kn, 0.5], [L.ft, 0.5]])], "boot", { capStart: false });
    { const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 6, 20), cmat("coatS")); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.18, -0.006); L.kn.add(cuff); }   // folded boot cuff
    if (s > 0) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.011, 6, 24), cmat("strap")); st.rotation.x = Math.PI / 2; st.position.set(0, -0.2, 0.004); L.hp.add(st);         // thigh strap + knife pouch
      const po = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.045), cmat("boot")); po.position.set(0.085, -0.21, 0.01); po.rotation.z = -0.1; L.hp.add(po); }
    cell(L.ft, "boot", 0.05, 0.042, 0.11, 0, -0.01, 0.045); cell(L.ft, "sole", 0.052, 0.013, 0.114, 0, -0.046, 0.045);
    tube([N(ax, 0.5, 0, 0.053, 0.051, [[R.spine, 0.3], [A.sh, 0.7]]), N(ax, 0.4, 0, 0.05, 0.048, [[A.sh, 1]]), N(ax, 0.28, 0, 0.044, 0.042, [[A.sh, 1]]), N(ax, 0.22, 0, 0.04, 0.039, [[A.sh, 0.5], [A.el, 0.5]]), N(ax, 0.16, 0.003, 0.041, 0.04, [[A.el, 1]]), N(ax, 0.07, 0.003, 0.036, 0.034, [[A.el, 1]]), N(ax, -0.01, 0, 0.028, 0.026, [[A.el, 0.7], [A.hand, 0.3]])], "fur", { capStart: false });
    tube([N(ax, 0.51, 0, 0.062, 0.06, [[R.spine, 0.3], [A.sh, 0.7]]), N(ax, 0.45, 0, 0.06, 0.058, [[A.sh, 1]]), N(ax, 0.39, 0, 0.056, 0.054, [[A.sh, 1]]), N(ax, 0.375, 0, 0.06, 0.058, [[A.sh, 1]])], "jacket", { capEnd: false, vScale: 1 });   // cap sleeves
    { const band = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 16), cmat("bandana")); band.rotation.x = Math.PI / 2; band.position.set(0, -0.215, 0.002); A.el.add(band); }   // a wrap at the wrist
    cell(A.hand, "neckfur", 0.031, 0.043, 0.02, 0, -0.038, 0.004);
    for (let f = 0; f < 4; f++) { const fj = joint(A.hand, s * (0.02 - f * 0.0135), -0.073, 0.004); fj.rotation.x = -0.25 - f * 0.05; cell(fj, "neckfur", 0.008, 0.022, 0.0085, 0, -0.018, 0);
      const cl = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.016, 4), cmat("claw")); cl.position.set(0, -0.04, 0.003); cl.rotation.x = Math.PI + 0.3; cl.scale.set(1, 0.4, 1); fj.add(cl); R.claws.push(cl); }
    { const tj = joint(A.hand, -s * 0.026, -0.028, 0.015); tj.rotation.set(-0.3, 0, s * 0.6); cell(tj, "neckfur", 0.0095, 0.022, 0.0095, 0, -0.017, 0); }
  }
  { const nodes = [N(0, 0, -0.1, 0.048, 0.048, [[R.pelvis, 0.6], [R.tail[0], 0.4]])]; R.tail.forEach((b, i) => { const p = bpos(b); nodes.push(N(p.x, p.y - 0.02, p.z, 0.048 - i * 0.003, 0.048 - i * 0.003, [[b, 1]])); });
    const lp = bpos(R.tail[4]); nodes.push(N(lp.x, lp.y - 0.08, lp.z, 0.034, 0.034, [[R.tail[4], 1]])); tube(nodes, "tail", { vScale: 3.4 });
    const tip = new THREE.Mesh(SPHC, cmat("dark")); tip.scale.set(0.036, 0.05, 0.036); tip.position.y = -0.11; R.tail[4].add(tip); }
  { const nodes = []; R.hair.forEach((b, i) => { const p = bpos(b); const sw = 0.034 + 0.016 * Math.sin(Math.min(1, i / 3) * Math.PI * 0.5) - i * 0.0036; nodes.push(N(p.x, p.y, p.z, Math.max(0.012, sw), Math.max(0.01, sw * 0.8), [[b, 1]])); }); tube(nodes, "hair"); }
  // a torn strip of her sash that hangs loose once the thorns have had her
  { const rag = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.2, 1, 4), cmat("coat")); rag.position.set(-0.165, -0.08, -0.06); rag.rotation.y = Math.PI / 2; rag.visible = false; R.coatB.add(rag); R.rag = rag; }
  { const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 6, 36), cmat("strap")); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.72; belt.position.y = 0.12; R.pelvis.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.03, 0.012), cmat("metal")); buckle.position.set(0, 0.12, 0.124); R.pelvis.add(buckle);
    const sat = joint(R.pelvis, -0.175, 0.03, -0.075); sat.rotation.y = -0.95;                 // hip pouch, slung back so it never hides the line of her waist
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.045), cmat("strap")); box.castShadow = true; sat.add(box);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.045, 0.05), cmat("boot")); flap.position.y = 0.028; sat.add(flap);
    const sg = joint(R.spine, 0, 0.22, 0); sg.rotation.z = 0.55;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.01, 5, 48), cmat("strap")); strap.rotation.y = Math.PI / 2; strap.scale.set(0.62, 1.62, 1); sg.add(strap); }
  // head
  const H = joint(R.head, 0, 0.1, 0.008);
  const hg = new THREE.SphereGeometry(1, 72, 48), hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) { const v = headShape(hp.getX(i), hp.getY(i), hp.getZ(i)); hp.setXYZ(i, v.x, v.y, v.z); }
  hg.computeVertexNormals();
  const headMesh = new THREE.Mesh(hg, cmat("head")); headMesh.castShadow = headMesh.receiveShadow = true; H.add(headMesh);
  const cg = new THREE.SphereGeometry(1, 56, 36), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    const line = 0.6 + 0.06 * Math.abs(Math.sin(x * 15 + 0.4)) - 0.15 * Math.abs(x);
    let k = 1.03; if ((z > 0.1 && y < line) || (z > -0.4 && y < 0.15) || y < -0.25) k = 0.9;
    const v = headShape(x, y, z).multiplyScalar(k); cp.setXYZ(i, v.x, v.y, v.z); }
  cg.computeVertexNormals();
  const cap = new THREE.Mesh(cg, cmat("hair")); cap.castShadow = true; H.add(cap);
  for (const [bx, by, bz, rz, sx] of [[-0.055, 0.052, 0.082, 0.55, 0.026], [-0.018, 0.058, 0.094, 0.25, 0.022], [0.03, 0.054, 0.09, -0.35, 0.024], [0.062, 0.045, 0.078, -0.7, 0.02]]) {
    const bang = new THREE.Mesh(SPHC, cmat("hair")); bang.scale.set(sx, 0.042, 0.012); bang.position.set(bx, by - 0.012, bz - 0.008); bang.rotation.set(1.05, 0, rz); bang.castShadow = true; H.add(bang); }   // a swept fringe, lying along the brow
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 16), cmat("bandana")); tie.position.set(0, 0.03, -0.112); tie.rotation.x = 0.4; H.add(tie);
  // eyes: almond, mostly iris, slit pupil that blows wide with fear, small catch-light
  R.pupils = []; R.lids = [];
  for (const s of [-1, 1]) {
    const dir = new V(s * 0.33, 0.1, 0.94).normalize();
    const eye = new THREE.Group(); eye.position.copy(headShape(dir.x, dir.y, dir.z)); eye.quaternion.setFromUnitVectors(new V(0, 0, 1), new V(s * 0.42, 0.04, 0.9).normalize()); eye.rotateZ(s * 0.09); H.add(eye);
    const e = (kind, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(SPHC, cmat(kind)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); eye.add(m); return m; };
    e("dark", 0.031, 0.0185, 0.007, 0, 0, -0.002);
    e("iris", 0.026, 0.0155, 0.008, 0, 0, 0.001);
    R.pupils.push(e("dark", 0.0048, 0.0135, 0.005, 0, 0, 0.0066));
    const hl = new THREE.Mesh(SPHC, cmat("glint")); hl.scale.setScalar(0.0034); hl.position.set(-s * 0.006, 0.005, 0.009); eye.add(hl);
    R.lids.push(e("head", 0.033, 0.006, 0.012, 0, 0.018, 0.0));            // an upper lid that drops for the squint / the flinch
    // lashes: a dark line along the top of the lid and a flick at the outer corner
    { const lash = e("dark", 0.033, 0.0032, 0.004, 0, 0.0185, 0.0062); lash.rotation.z = s * 0.1;
      const flick = e("dark", 0.011, 0.0028, 0.003, s * 0.03, 0.021, 0.005); flick.rotation.z = s * 0.75; R.lids.push(lash, flick); }
  }
  const nd = new V(0, -0.27, 0.96).normalize();
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.013, 3), cmat("nose")); nose.position.copy(headShape(nd.x, nd.y, nd.z)).add(new V(0, 0.0, 0.002)); nose.rotation.set(-Math.PI / 2 - 0.45, 0, Math.PI); nose.scale.set(1, 1, 0.6); H.add(nose);
  // an open mouth: a dark wedge under the muzzle that scales with the scream, with a tongue and two small fangs
  { const md = new V(0, -0.46, 0.9).normalize(), mp = headShape(md.x, md.y, md.z);
    const mouth = joint(H, mp.x, mp.y - 0.004, mp.z - 0.006); mouth.rotation.x = 0.5;
    const cav = new THREE.Mesh(SPHC, cmat("mouth")); cav.scale.set(0.024, 0.012, 0.014); mouth.add(cav);
    const tongue = new THREE.Mesh(SPHC, cmat("tongue")); tongue.scale.set(0.012, 0.005, 0.012); tongue.position.set(0, -0.006, 0.002); mouth.add(tongue);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.012, 4), cmat("cream")); f.position.set(s * 0.012, 0.004, 0.006); f.rotation.x = Math.PI; mouth.add(f); }
    mouth.scale.setScalar(0.001); R.mouth = mouth; }
  const earGeo = (w, h, d) => { const g = new THREE.SphereGeometry(1, 20, 16), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), u = (y + 1) / 2;
      const taper = 1 - 0.62 * Math.pow(u, 1.3); p.setXYZ(k, x * w * taper, y * h, z * d * taper - 0.6 * d * x * x); }
    g.computeVertexNormals(); return g; };
  const outerG = earGeo(0.05, 0.062, 0.014), innerG = earGeo(0.036, 0.048, 0.008), bandG = earGeo(0.034, 0.012, 0.006);
  R.ears = [-1, 1].map((s) => {
    const base = headShape(s * 0.42, 0.78, -0.18);
    const e = joint(H, base.x, base.y - 0.012, base.z); e.rotation.set(-0.12, s * 0.15, -s * 0.22); e.userData.s = s;
    const add = (g, kind, y, z) => { const m = new THREE.Mesh(g, cmat(kind)); m.position.set(0, y, z); m.castShadow = true; e.add(m); return m; };
    add(outerG, "dark", 0.058, 0); add(innerG, "earIn", 0.052, 0.008); add(bandG, "cream", 0.062, -0.012);
    return e;
  });
}
/* two-bone analytic IK for an arm: aims the upper arm and bends the elbow so the hand lands on a world-space point */
const _ikA = new V(), _ikB = new V(), _ikQ = new THREE.Quaternion(), _ikM = new THREE.Matrix4(), _ikPQ = new THREE.Quaternion();
function armIK(A, target, hint) {
  A.sh.rotation.set(0, 0, 0); A.el.rotation.set(0, 0, 0); A.sh.updateWorldMatrix(true, false);
  const sh = A.sh.getWorldPosition(_ikA), d = _ikB.copy(target).sub(sh);
  const D = clamp(d.length(), 0.05, ARM_UP + ARM_LO - 0.005); d.normalize();
  const cosA = clamp((ARM_UP * ARM_UP + D * D - ARM_LO * ARM_LO) / (2 * ARM_UP * D), -1, 1), alpha = Math.acos(cosA);
  const cosG = clamp((ARM_UP * ARM_UP + ARM_LO * ARM_LO - D * D) / (2 * ARM_UP * ARM_LO), -1, 1), bend = Math.PI - Math.acos(cosG);
  const n = hint.clone().addScaledVector(d, -hint.dot(d)); if (n.lengthSq() < 1e-5) n.set(0, 1, 0).addScaledVector(d, -d.y); n.normalize();
  const w = new V().crossVectors(n, d).normalize();
  const u = d.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(w, Math.sin(alpha));
  const Y = u.clone().negate(), X = n, Z = new V().crossVectors(X, Y);
  _ikM.makeBasis(X, Y, Z); _ikQ.setFromRotationMatrix(_ikM);
  A.sh.parent.getWorldQuaternion(_ikPQ); A.sh.quaternion.copy(_ikPQ.invert().multiply(_ikQ));
  A.el.rotation.set(-bend, 0, 0);
}

