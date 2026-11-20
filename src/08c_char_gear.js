/* ---------- gear: bandana, belt + buckle, hip pouch, thigh strap, shoulder strap, boots, backpack + bedroll; then build the meshes ---------- */
{
  const surfPath = (pts, off, n) => { const cr = new THREE.CatmullRomCurve3(pts.map(([y, a]) => new V(y, a, 0))); return (s) => { const q = cr.getPoint(s); return { p: torsoPt(q.x, q.y, off), a: q.y, y: q.x }; }; };
  /* ---- bandana: a wrinkled band round the neck, a triangle over the chest, a knot with two short tails at the side ---- */
  loft("skin", "bandana", { n: 6, seg: 36, capS: 1, capE: 1, capLen: 0.3, ring: (s) => { const y = lerp(0.553, 0.6, s); return { c: new V(0, y, lerp(0.002, -0.004, s)), rx: lerp(0.083, 0.06, s), rz: lerp(0.08, 0.06, s), rzB: lerp(0.07, 0.058, s), e: 2 }; },
    bump: (p, d) => 0.0045 * Math.sin(Math.atan2(d.z, d.x) * 7 + p.y * 90), w: torsoW, uv: (s, a) => [a * 3, s * 0.6] });
  { const B = gbuf("skin", "bandana"), b0 = B.n, NU = 8, NV = 8;
    for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) { const v = i / NV, u = j / NU * 2 - 1, y = lerp(0.578, 0.485, v), hw = 0.062 * (1 - v) + 0.004;
      const x = u * hw, base = torsoPt(y, Math.acos(clamp(x / torsoRing(y).rx, -1, 1)), 0.026 + 0.004 * (1 - Math.abs(u)) + 0.008 * (1 - v));
      pushVert(B, base, new V(0, 0.2, 1).normalize(), 0.5 + u * 0.4, v, torsoW(base)); }
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const q0 = b0 + i * (NU + 1) + j, q1 = q0 + NU + 1; B.idx.push(q0, q1, q0 + 1, q0 + 1, q1, q1 + 1); }
    const kp = torsoPt(0.567, 1.05, 0.035), knot = mkBone(R.spine, kp.x, kp.y - 0.15, kp.z, "knot");
    addGeo("skin", "bandana", new THREE.SphereGeometry(1, 10, 8), M4(kp.x, kp.y, kp.z, 0.3, 0.2, 0.4, 0.016, 0.013, 0.012), torsoW(kp));
    [[-0.5, 0.05], [0.45, 0.042]].forEach(([ang, len]) => { const tb = mkBone(R.spine, kp.x, kp.y - 0.15, kp.z + 0.004, "bandanaTail"); tb.rotation.z = ang; R.bandanaTails.push(tb); });
    char.updateMatrixWorld(true);
    R.bandanaTails.forEach((tb, i) => { const len = [0.05, 0.042][i], m = tb.matrixWorld;
      loft("skin", "bandana", { n: 5, seg: 4, ring: (s) => ({ c: new V(0, -len * s, 0.002 * s).applyMatrix4(m), rx: 0.013 * (1 - 0.6 * s) + 0.002, rz: 0.0025, e: 2 }), ref: new V(0, 0, 1), w: (p) => [[R.spine, 0.2], [tb, 0.8]], uv: (s, a) => [a, s] }); });
    R.bandana = [knot];
  }

  /* ---- belt: wide leather with a big silver buckle ---- */
  loft("skin", "strap", { n: 4, seg: 44, ring: (s) => { const r = torsoRing(lerp(0.096, 0.13, s), 0.021); return r; }, bump: (p, d) => torsoBump(p, d, true), w: torsoW, uv: (s, a) => [s, a * 9] });
  { const bp = torsoPt(0.113, Math.PI / 2, 0.026), F = (x, y, w, h) => addGeo("skin", "metal", new THREE.BoxGeometry(w, h, 0.006), M4(bp.x + x, bp.y + y, bp.z + 0.002), torsoW(bp), { col: SILVER });
    F(0, 0.019, 0.05, 0.007); F(0, -0.019, 0.05, 0.007); F(-0.022, 0, 0.007, 0.044); F(0.022, 0, 0.007, 0.044); F(0.004, 0, 0.004, 0.034);
    addGeo("skin", "strap", new THREE.BoxGeometry(0.036, 0.028, 0.004), M4(bp.x - 0.004, bp.y, bp.z - 0.001), torsoW(bp)); }

  /* ---- hip pouch on the right of the belt: a box with a flap, a stud, its own bone so it can swing ---- */
  { const pp = torsoPt(0.1, Math.PI * 0.86, 0.03); R.pouch = mkBone(R.pelvis, pp.x, pp.y, pp.z, "pouch"); R.pouch.rotation.y = -1.25; R.pouch.userData.rest = R.pouch.quaternion.clone(); char.updateMatrixWorld(true);
    const pm = R.pouch.matrixWorld.clone(), PW = (x, y, z, rx = 0) => new THREE.Matrix4().multiplyMatrices(pm, M4(x, y, z, rx)), wp1 = [[R.pouch, 1]];
    const round = (k) => (p) => { p.x = Math.sign(p.x) * Math.pow(Math.abs(p.x), 1); };
    addGeo("skin", "leather", new THREE.BoxGeometry(0.1, 0.085, 0.042, 2, 2, 1), PW(0, -0.06, 0.03), wp1, { col: [1, 1, 1] });
    addGeo("skin", "leather", new THREE.BoxGeometry(0.106, 0.05, 0.048, 2, 1, 1), PW(0, -0.035, 0.032, 0.05), wp1, { col: [0.8, 0.76, 0.72] });
    addGeo("skin", "metal", new THREE.CylinderGeometry(0.006, 0.006, 0.004, 10), PW(0, -0.055, 0.057, Math.PI / 2), wp1, { col: BRASS });
    addGeo("skin", "strap", new THREE.BoxGeometry(0.024, 0.05, 0.006), PW(0, -0.005, 0.006), [[R.pelvis, 0.5], [R.pouch, 0.5]]);
    void round; }

  /* ---- thigh strap round the right thigh with a buckle and a loose tongue on a small bone ---- */
  { const L = R.legR, y0 = -0.235;
    loft("skin", "strap", { n: 3, seg: 30, ring: (s) => legRing(L, y0 + 0.013 - 0.026 * s, 0.006), w: (p) => legW(L, p.y), uv: (s, a) => [s, a * 6] });
    const rg = legRing(L, y0, 0.012), bx = rg.c.x + L.s * rg.rx, F = (x, y, z, w, h, d) => addGeo("skin", "metal", new THREE.BoxGeometry(w, h, d), M4(bx + x, y0 + y, rg.c.z + z), legW(L, y0), { col: SILVER });
    F(0, 0.014, 0, 0.004, 0.005, 0.03); F(0, -0.014, 0, 0.004, 0.005, 0.03); F(0, 0, 0.013, 0.004, 0.03, 0.005); F(0, 0, -0.013, 0.004, 0.03, 0.005);
    R.strapTab = mkBone(L.hp, L.s * (rg.rx + 0.006) + (rg.c.x - L.s * 0.088), y0 + 0.04, rg.c.z - 0.012, "strapTab"); char.updateMatrixWorld(true);
    const tm = R.strapTab.matrixWorld.clone();
    loft("skin", "strap", { n: 5, seg: 6, capE: 1, ring: (s) => ({ c: new V(0, -0.002 - 0.05 * s, 0).applyMatrix4(tm), rx: 0.002, rz: 0.012, e: 4 }), ref: new V(1, 0, 0), w: (p) => [[L.hp, 0.25], [R.strapTab, 0.75]], uv: (s, a) => [a, s] }); }

  /* ---- diagonal leather strap: over the right shoulder, across the chest, to the pouch on the left hip ---- */
  { const pth = surfPath([[0.44, -0.95], [0.53, -0.35], [0.556, 0.15], [0.51, 0.72], [0.42, 1.15], [0.32, 1.55], [0.22, 1.95], [0.13, 2.45], [0.105, 2.75]], 0.026);
    loft("skin", "strap", { n: 40, seg: 8, ring: (s) => ({ c: pth(s).p, rx: 0.011, rz: 0.0022, e: 6 }), refAt: (s) => { const a = pth(s).a; return new V(Math.cos(a), 0, Math.sin(a)); }, w: torsoW, uv: (s, a) => [a, s * 7] }); }

  /* ---- boots: chunky lace-ups. The foot is a loft from heel to toe on the ankle bone, a thick dark sole underneath ---- */
  const footP = profile([[-0.06, 0.034, 0.028, -0.032], [-0.03, 0.039, 0.032, -0.034], [0.01, 0.042, 0.018, -0.034], [0.05, 0.045, 0.0, -0.034], [0.09, 0.046, -0.01, -0.034], [0.13, 0.042, -0.012, -0.034], [0.16, 0.032, -0.015, -0.034]]);
  for (const L of [R.legL, R.legR]) {
    const fm = bwm(L.ft), wf = [[L.ft, 1]];
    loft("skin", "boot", { n: 18, seg: 22, capS: 2, capE: 3, ref: new V(0, 1, 0), ring: (s) => { const z = lerp(-0.06, 0.16, s), [, hw, top, bot] = footP(z); return { c: new V(L.s * 0.003, (top + bot) / 2, z).applyMatrix4(fm), rx: hw, rz: (top - bot) / 2, e: 3 }; },
      w: () => wf, uv: (s, a) => [0.5 + 0.5 * a, 1 - clamp(lerp(-0.06, 0.16, s) / 0.15, 0, 1) * 0.9] });
    loft("skin", "dark", { col: () => hexRGB(0x2a1c12), n: 14, seg: 22, capS: 2, capE: 2, capLen: 0.4, ref: new V(0, 1, 0), ring: (s) => { const z = lerp(-0.064, 0.166, s), [, hw] = footP(clamp(z, -0.06, 0.16)); return { c: new V(L.s * 0.003, -0.041, z).applyMatrix4(fm), rx: hw + 0.005, rz: 0.0095, e: 5 }; },
      bump: (p, d) => (d.y < -0.5 ? -0.002 * (Math.sin(p.z * 400) > 0 ? 1 : 0) : 0), w: () => wf, uv: () => [0, 0] });
    // pull tab at the back of the shaft and a hook at the top of the laces
    addGeo("skin", "bootCuff", new THREE.BoxGeometry(0.018, 0.03, 0.005), M4(L.s * 0.08 + legRing(L, -0.72).c.x - L.s * 0.08, -0.715, -0.055, 0.2), legW(L, -0.72));
  }

  /* ---- backpack: a big rounded leather pack with a flap, front pocket, side pockets, a bedroll strapped on top. Static mesh on its own anchor ---- */
  R.packAnchor = joint(R.spine, 0, 0.36, -0.098); R.pack = new THREE.Group(); R.packAnchor.add(R.pack);
  const K = R.pack, nw = () => [];
  const box = (target, mat, c, w, h, d, e = 5, col = [1, 1, 1], capH = 0.012) => loft(target, mat, { n: 8, seg: 28, capS: 2, capE: 2, capLen: capH / Math.min(w, d) * 2, ref: new V(0, 0, 1),
    ring: (s) => ({ c: new V(c.x, c.y - h / 2 + h * s, c.z), rx: w / 2 * (1 - 0.05 * (1 - s)), rz: d / 2, e }), bump: (p, dd, s) => 0.004 * Math.sin(s * Math.PI) * Math.abs(dd.z), w: nw, col: () => col, uv: (s, a) => [a * 2, s] });
  box(K, "pack", new V(0, -0.175, -0.085), 0.29, 0.34, 0.15, 5);
  box(K, "pack", new V(0, -0.24, -0.17), 0.2, 0.15, 0.05, 4, [0.85, 0.8, 0.76]);                       // front pocket
  for (const s of [-1, 1]) box(K, "pack", new V(s * 0.155, -0.24, -0.085), 0.04, 0.16, 0.09, 3, [0.82, 0.78, 0.74]);   // side pockets
  { // the top flap: over the top and down the outer face, with two buckled straps
    const B = gbuf(K, "pack"), b0 = B.n, NU = 10, NV = 10;
    for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) { const u = j / NU * 2 - 1, v = i / NV, ang = v * Math.PI * 0.62;
      const r = 0.06, cy = -0.008 - 0.06, cz = -0.085 - 0.0, z0 = cz + 0.09 - 0.18 * sm(0, 0.45, v) , p = new V(u * 0.152, cy + Math.cos(ang) * r + 0.06 * sm(0.3, 0, v) * 0, z0 - Math.sin(ang) * 0.02);
      if (v > 0.45) { const t = (v - 0.45) / 0.55; p.set(u * 0.153 * (1 - 0.15 * t), -0.004 - 0.15 * t, -0.168 - 0.004 * (1 - Math.abs(u))); } else p.set(u * 0.152, 0.0 - 0.005 * Math.sin(v / 0.45 * Math.PI), lerp(0.0, -0.165, v / 0.45));
      pushVert(B, p, v > 0.45 ? new V(0, 0, -1) : new V(0, 1, 0), 0.5 + u * 0.5, v, [], [0.9, 0.86, 0.8]); }
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const q0 = b0 + i * (NU + 1) + j, q1 = q0 + NU + 1; B.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1); }
    for (const x of [-0.07, 0.07]) { addGeo(K, "strap", new THREE.BoxGeometry(0.022, 0.2, 0.004), M4(x, -0.12, -0.172), nw);
      addGeo(K, "metal", new THREE.BoxGeometry(0.026, 0.02, 0.005), M4(x, -0.14, -0.176), nw, { col: SILVER }); }
  }
  { // bedroll across the top: a blanket roll with spiral ends, two straps
    const rc = new V(0.02, 0.06, -0.1), RL = 0.36, RR = 0.056;
    loft(K, "roll", { n: 10, seg: 24, ref: new V(0, 1, 0), ring: (s) => ({ c: new V(-RL / 2 + RL * s, rc.y, rc.z), rx: RR + 0.003 * Math.sin(s * Math.PI * 5), rz: RR }), w: nw, uv: (s, a) => [a, s] });
    for (const s of [-1, 1]) addGeo(K, "rollEnd", new THREE.CircleGeometry(RR, 20), M4(s * RL / 2, rc.y, rc.z, 0, s * Math.PI / 2, 0), nw);
    for (const x of [-0.09, 0.13]) loft(K, "strap", { n: 3, seg: 24, ref: new V(0, 1, 0), ring: (s) => ({ c: new V(x - 0.01 + 0.02 * s, rc.y, rc.z), rx: RR + 0.004, rz: RR + 0.004 }), w: nw, uv: (s, a) => [s, a * 5] });
  }
  // shoulder straps: over each shoulder, down the front, back under the arm. Their own skinned mesh so they go with the pack
  for (const s of [-1, 1]) {
    const A = (a) => (s > 0 ? a : Math.PI - a);
    const pth = surfPath([[0.25, A(-0.75)], [0.265, A(-0.1)], [0.29, A(0.55)], [0.33, A(1.0)], [0.42, A(1.03)], [0.5, A(0.86)], [0.54, A(0.45)], [0.551, A(0.0)], [0.537, A(-0.5)], [0.5, A(-0.85)], [0.47, A(-1.05)]], 0.03);
    loft("packStraps", "strap", { n: 44, seg: 8, ring: (t) => ({ c: pth(t).p, rx: 0.014, rz: 0.003, e: 6 }), refAt: (t) => { const a = pth(t).a; return new V(Math.cos(a), 0, Math.sin(a)); }, w: torsoW, uv: (t, a) => [a, t * 8] });
    const bk = pth(0.36).p; addGeo("packStraps", "metal", new THREE.BoxGeometry(0.026, 0.02, 0.005), M4(bk.x, bk.y, bk.z + 0.004), torsoW(bk), { col: SILVER });
  }

  /* ================= build the meshes ================= */
  R.claws = [...R.armL.claws, ...R.armR.claws];
  char.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONES);
  R.skel = skeleton; R.meshes = []; let tris = 0;
  for (const B of GBUF.values()) {
    // wind every triangle to agree with its vertex normals (hand-built sheets: shirt, collar, bandana, brim, flap), so double-sided cloth lights the right way out
    for (let i = 0; i < B.idx.length; i += 3) { const [a, b, c] = [B.idx[i], B.idx[i + 1], B.idx[i + 2]], P3 = (k) => new V(B.pos[k * 3], B.pos[k * 3 + 1], B.pos[k * 3 + 2]);
      const fn = new V().crossVectors(P3(b).sub(P3(a)), P3(c).sub(P3(a))), vn = new V(B.nrm[a * 3] + B.nrm[b * 3] + B.nrm[c * 3], B.nrm[a * 3 + 1] + B.nrm[b * 3 + 1] + B.nrm[c * 3 + 1], B.nrm[a * 3 + 2] + B.nrm[b * 3 + 2] + B.nrm[c * 3 + 2]);
      if (fn.dot(vn) < 0) { B.idx[i + 1] = c; B.idx[i + 2] = b; } }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
    g.setIndex(B.idx); tris += B.idx.length / 3;
    const skinned = typeof B.target === "string";
    let m;
    if (skinned) {
      g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(B.si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(B.sw, 4));
      m = new THREE.SkinnedMesh(g, cmat(B.mat, true)); m.frustumCulled = false; char.add(m); m.bind(skeleton);
      if (B.target === "packStraps") (R.packStraps = R.packStraps || []).push(m);
    } else { g.computeBoundingSphere(); m = new THREE.Mesh(g, cmat(B.mat, false)); B.target.add(m); }
    // shadows: she always casts. Receiving is switched per frame in applyPose (a uniform, no recompile): off out in the open, where the
    // lantern's small shadow map and the moon's grazing angle only put blocky acne on cloth and fur; on inside the plant, where the walls darken her
    m.castShadow = !(B.mat === "glint" || B.mat === "mouth" || B.mat === "eye"); m.receiveShadow = false; m.userData.recv = skinned && B.mat !== "eye" && B.mat !== "glint";
    m.material.shadowSide = THREE.BackSide;
    R.meshes.push(m);
  }
  R.stats = { tris, meshes: R.meshes.length, bones: BONES.length }; window.__charStats = R.stats;
  GBUF.clear();
}
window.__charDbg = { char, R, scene };   // look-dev hook (scratch scripts add lights / pose her in a neutral stance)
