/* ---------- PS1 finish: runs after every model is built, before the game loop ----------
   With the PS1 model set (LOOK.ps1) this makes the whole scene behave like the console did:
     textures:  every material map goes to nearest filtering, no mipmaps, no anisotropy (texture.ps1Keep = true opts out; r128 textures have no userData)
     lighting:  Lambert is already per-vertex (Gouraud); Phong materials lose their tight per-pixel highlight (broad, dim sheen instead)
     shadows:   no shadow maps (the console had none): one whole scene pass saved; she gets a blob shadow on the ground instead
   The shader side (snap, affine mapping, fog bands) is compiled in by setSnap / ps1Shader in 15_post.js.
   window.__ps1 tunes all of it live; window.__r is the renderer (renderer.info for draw-call / triangle counts). */
window.__r = renderer; window.__pt = PT;
const PS1 = { affine: LOOK.ps1 ? 0.45 : PS1U.uPs1Aff.value, snapX: LOOK.ps1 ? 240 : 480, snapY: LOOK.ps1 ? 180 : 360,   // snap grid: 480x360 on PS1 models (gentle wobble), 960x720 on detailed (invisible)
  fogBands: PS1U.uPs1Fog.value, jitter: 0, levels: 31, dither: 1, shadows: !LOOK.ps1, blob: 0.55 };
function ps1Set(o) {
  Object.assign(PS1, o || {});
  PS1U.uPs1Aff.value = PS1.affine; PS1U.uPs1Snap.value.set(PS1.snapX, PS1.snapY); PS1U.uPs1Fog.value = PS1.fogBands; PS1U.uPs1Tex.value = PS1.jitter;
  post.uniforms.ps1Levels.value = PS1.levels; post.uniforms.ps1Dith.value = PS1.dither;
  if (renderer.shadowMap.enabled !== !!PS1.shadows) { renderer.shadowMap.enabled = !!PS1.shadows; scene.traverse((o2) => { if (o2.material) [].concat(o2.material).forEach((m) => { m.needsUpdate = true; }); }); renderer.shadowMap.needsUpdate = true; }
  return PS1;
}
window.__ps1 = { get: () => ({ ...PS1 }), set: ps1Set, U: PS1U };
if (LOOK.ps1) {
  const seenT = new Set(), seenM = new Set();
  const crisp = (tex) => { if (!tex || !tex.isTexture || seenT.has(tex) || tex.ps1Keep) return; seenT.add(tex);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.anisotropy = 1; tex.needsUpdate = true; };
  [scene, overlay].forEach((sc) => sc.traverse((o) => { if (!o.material) return; [].concat(o.material).forEach((m) => {
    if (seenM.has(m)) return; seenM.add(m);
    for (const k of ["map", "alphaMap", "emissiveMap", "specularMap", "bumpMap", "normalMap", "aoMap", "lightMap"]) crisp(m[k]);
    if (m.isMeshPhongMaterial && !m.userData.noPs1) { m.shininess = Math.min(m.shininess, 10); m.specular.multiplyScalar(0.3); }
  }); }));
  // the blob shadow: a soft dark disc under her hips while she is above ground
  const blobTex = canvasTex(32, 32, (g, w, h) => { const grd = g.createRadialGradient(16, 16, 1, 16, 16, 16); grd.addColorStop(0, "rgba(0,0,0,1)"); grd.addColorStop(0.62, "rgba(0,0,0,1)"); grd.addColorStop(0.8, "rgba(0,0,0,.5)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
  blobTex.magFilter = blobTex.minFilter = THREE.NearestFilter; blobTex.generateMipmaps = false;
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.5, depthWrite: false, color: 0x0a0612 }));
  blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1; blob.userData.ps1Blob = true; noOutline.add(blob);
  const _bp = new V();
  envTickers.push((t) => {
    R.pelvis.getWorldPosition(_bp);
    const gone = escapeAt === null ? t > T_SNAP - 0.2 && t < T_AFTER : false, overMaw = Math.hypot(_bp.x - PIT.x, _bp.z - PIT.z) < RIM + 0.15;
    blob.visible = !PS1.shadows && !gone && !overMaw && _bp.y > -0.2 && char.visible !== false;
    if (!blob.visible) return;
    const gh = groundH(_bp.x, _bp.z), hgt = Math.max(0, _bp.y - gh - 0.95), s = 1.2 + 0.4 * Math.min(hgt, 1.5);   // hgt: how far she is off the ground (hips stand at ~0.95)
    blob.position.set(_bp.x, gh + 0.025, _bp.z); blob.scale.set(s, s, 1); blob.material.opacity = PS1.blob * (1 - 0.5 * Math.min(1, hgt / 1.2));
  });
}
ps1Set();
/* round 22 (ev19), STO22: the ps1 fog's 14 bands drew their own edge on the stomach's dark smooth wall (a flat purple dome behind the creature, 88-92 s): no bands in there (the everter
   sequence keeps them) */
if (LOOK.ps1 && STO22) envTickers.push((t) => { PS1U.uPs1Fog.value = escapeAt === null && t >= T_FALL && t < T_BONES_END && !(t >= T_EVS0 && t < T_CLENCH) ? 0 : PS1.fogBands; });
/* round 22 (ev19), LATER22: "Aftermath: the lantern": her lantern and hat lie on the ground (their lowest points 5-8 mm over it), but the sun's shadow starts clear of them (its
   bias), and the ps1 set has none, so both looked to hang in the air. A soft dark patch where each one touches, from the aftermath's first frame */
if (LATER22) { document.body.classList.add("later22");
  const tx = canvasTex(32, 32, (g, w, h) => { const grd = g.createRadialGradient(16, 16, 1, 16, 16, 16); grd.addColorStop(0, "rgba(0,0,0,1)"); grd.addColorStop(0.5, "rgba(0,0,0,.75)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
  const mk = (sx, sz, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: op, depthWrite: false, color: 0x0a0612, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.rotation.order = "YXZ"; m.rotation.x = -Math.PI / 2; m.scale.set(sx, sz, 1); m.renderOrder = 1; m.visible = false; noOutline.add(m); return m; };
  const pl = mk(0.44, 0.34, 0.9), ph = mk(0.7, 0.66, 0.85), c = new V(), ax = new V(), q = new THREE.Quaternion();
  envTickers.push((t) => { const on = escapeAt === null && t >= T_AFTER; pl.visible = ph.visible = on; if (!on) return;
    lantern.updateWorldMatrix(true, true); LAT_BOX.setFromObject(lantern).getCenter(c); pl.position.set(c.x, groundH(c.x, c.z) + 0.006, c.z);
    ax.set(0, 1, 0).applyQuaternion(lantern.getWorldQuaternion(q)); pl.rotation.y = Math.atan2(-ax.z, ax.x);   // (along the lying lantern)
    R.hat.updateWorldMatrix(true, true); LAT_BOX.setFromObject(R.hat).getCenter(c); ph.position.set(c.x, groundH(c.x, c.z) + 0.006, c.z); });
}
const LAT_BOX = new THREE.Box3();
