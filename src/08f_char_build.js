/* ---------- the proportion pass (round 11, PROP in 08_character): retarget the bind pose before the meshes are made ----------
   Each bone b gets a bind-space stretch S_b (spine: longer and a little wider; upper arm / forearm, thigh / shin: longer); every node of the
   rig is moved by its parent bone's stretch (the shoulder joints spread by PROP.shoulder), and every built vertex goes by the blend of its
   bones' maps T_b(p) = b' + S_b (p - b) (the same weights it is skinned with; a rigid buffer by its target's bone). The bones themselves stay
   unscaled, so the pose code sees an ordinary rig with longer bones. The head's own bones only move with the neck, apart from the face below
   the eye line (PROP.face: a longer muzzle and jaw); the head is then scaled by PROP.head at run time, after the bind (below). */
const PROPX = (() => {
  char.updateMatrixWorld(true);
  const S = new Map(), one = new V(1, 1, 1), old = new Map(), nw = new Map(), headSet = new Set();
  S.set(R.spine, new V(PROP.chestW, PROP.torso, 1));
  for (const A of [R.armL, R.armR]) { S.set(A.sh, new V(1, PROP.arm, 1)); S.set(A.el, new V(1, PROP.arm, 1)); }
  for (const L of [R.legL, R.legR]) { S.set(L.hp, new V(1, PROP.leg, 1)); S.set(L.kn, new V(1, PROP.leg, 1)); }
  R.head.traverse((o) => { if (o !== R.head && o.isBone && o.name !== "braid") headSet.add(o); }); headSet.add(R.head);
  char.traverse((o) => old.set(o, o.getWorldPosition(new V())));
  for (const B of GBUF.values()) if (typeof B.target !== "string") B.oldM = B.target.matrixWorld.clone();
  const hb = old.get(R.head), yE = (LOOK.ps1 ? 0.118 : 0.119) + hb.y;     // the eye line (bind, char space)
  const faceW = (p) => { const dy = p.y - yE; if (dy >= 0) return p; const k = (PROP.face - 1) * sm(0, 0.03, -dy); return new V(p.x, yE + dy * (1 + k), p.z); };
  const boneOf = (o) => { while (o && !o.isBone) o = o.parent; return o; };
  const T = (b, p) => {                                                       // bone b's map of a bind point p (char space)
    if (!b) return p.clone();
    const b0 = old.get(b), b1 = nw.get(b);
    if (headSet.has(b) || b.name === "braid") return (headSet.has(b) ? faceW(p) : p).clone().sub(hb).add(nw.get(R.head));   // (the braids: carried, not reshaped)
    const s = S.get(b) || one; return p.clone().sub(b0).multiply(s).add(b1); };
  // the nodes, parents first
  char.traverse((o) => { if (o === char) { nw.set(o, old.get(o).clone()); return; }
    const pb = boneOf(o.parent);
    let p = T(pb, old.get(o));
    if (pb === R.spine && (o === R.armL.sh || o === R.armR.sh)) { const d = old.get(o).clone().sub(old.get(R.spine)); p = nw.get(R.spine).clone().add(d.multiply(new V(PROP.shoulder, PROP.torso, 1))); }
    if (o.name === "braid" && pb === R.head) p = old.get(o).clone().sub(hb).add(nw.get(R.head));
    nw.set(o, p); });
  char.traverse((o) => { if (o === char) return; o.parent.updateMatrixWorld(true); o.position.copy(o.parent.worldToLocal(nw.get(o).clone()));
    if (o.userData && o.userData.p0 && o.userData.p0.isVector3) o.userData.p0 = o.position.clone(); });
  char.updateMatrixWorld(true);
  ARM_UP *= PROP.arm; ARM_LO *= PROP.arm;
  // the vertices
  const nS = (b) => (S.get(b) || one), _p = new V(), _n = new V(), acc = new V(), accN = new V();
  for (const B of GBUF.values()) {
    const skinned = typeof B.target === "string", nv = B.pos.length / 3;
    const tb = skinned ? null : boneOf(B.target), oldM = skinned ? null : B.oldM, newInv = skinned ? null : new THREE.Matrix4().copy(B.target.matrixWorld).invert();
    for (let i = 0; i < nv; i++) {
      _p.set(B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2]); _n.set(B.nrm[i * 3], B.nrm[i * 3 + 1], B.nrm[i * 3 + 2]);
      if (skinned) { acc.set(0, 0, 0); accN.set(0, 0, 0);
        for (let k = 0; k < 4; k++) { const w = B.sw[i * 4 + k]; if (w <= 0) continue; const b = BONES[B.si[i * 4 + k]];
          acc.addScaledVector(T(b, _p), w); const s = headSet.has(b) && _p.y < yE ? new V(1, PROP.face, 1) : nS(b); accN.addScaledVector(_n.clone().divide(s), w); }
        if (accN.lengthSq() > 1e-12) accN.normalize(); else accN.copy(_n);
        B.pos[i * 3] = acc.x; B.pos[i * 3 + 1] = acc.y; B.pos[i * 3 + 2] = acc.z; B.nrm[i * 3] = accN.x; B.nrm[i * 3 + 1] = accN.y; B.nrm[i * 3 + 2] = accN.z;
      } else {
        const wp0 = _p.clone().applyMatrix4(oldM), q = T(tb, wp0).applyMatrix4(newInv);
        B.pos[i * 3] = q.x; B.pos[i * 3 + 1] = q.y; B.pos[i * 3 + 2] = q.z;
      }
    }
  }
  return { S, yE };
})();

/* ---------- build the meshes: one per (target, material) buffer that the body / head / gear chunks filled (either model set) ---------- */
{
  R.claws = [...R.armL.claws, ...R.armR.claws];
  char.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(BONES);
  R.skel = skeleton; R.meshes = []; let tris = 0;
  for (const B of GBUF.values()) {
    const ps1 = B.mat.startsWith("ps1");
    if (LOOK.ps1 !== ps1) continue;                    // the other model set's buffers (a chunk that built without checking LOOK) are dropped
    if (ps1) p1Finish(B);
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
      g.setAttribute("wearA", new THREE.Float32BufferAttribute(B.wr, 4));
      m = new THREE.SkinnedMesh(g, cmat(B.mat, true)); m.frustumCulled = false; char.add(m); m.bind(skeleton);
      if (B.target === "packStraps") (R.packStraps = R.packStraps || []).push(m);
    } else { g.computeBoundingSphere(); m = new THREE.Mesh(g, cmat(B.mat, false)); B.target.add(m); }
    // shadows: she always casts. Receiving is switched per frame in applyPose (a uniform, no recompile): off out in the open, where the
    // lantern's small shadow map and the moon's grazing angle only put blocky acne on cloth and fur; on inside the plant, where the walls darken her
    m.castShadow = !(B.mat === "glint" || B.mat === "mouth" || B.mat === "eye"); m.receiveShadow = false; m.userData.recv = skinned && B.mat !== "eye" && B.mat !== "glint";
    m.material.shadowSide = THREE.BackSide; m.userData.mat = B.mat;
    if (B.mat === "ps1f") { m.castShadow = false; P1.face.mesh = m; }
    R.meshes.push(m);
  }
  R.stats = { tris, meshes: R.meshes.length, bones: BONES.length }; window.__charStats = R.stats;
  R.head.scale.setScalar(PROP.head); char.updateMatrixWorld(true);    // (after the bind: the whole head, its face rig, ears, hat and braids, smaller)
  GBUF.clear();
}
window.__charDbg = { char, R, scene };   // look-dev hook (scratch scripts add lights / pose her in a neutral stance)
