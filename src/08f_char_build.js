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
  GBUF.clear();
}
window.__charDbg = { char, R, scene };   // look-dev hook (scratch scripts add lights / pose her in a neutral stance)
