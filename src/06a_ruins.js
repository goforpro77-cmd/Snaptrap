/* ---------- the ruin: a stepped pyramid, a great carved face with an open fanged mouth, a broken plaza ----------
   All masonry is two instanced unit boxes (brick courses / plain stone) with triplanar world mapping, so a box of any
   size reads as cut stone without stretched textures. Pieces near the clearing cast shadows; the rest don't. */
const MS = {
  brick: envMat({ color: 0xc4bcc8, map: brickTex, tri: 0.25, moss: 0.55, low: 0.4, mossCol: 0x58703a }),
  stone: envMat({ color: 0xbcb4c0, map: stoneTex, tri: 0.55, moss: 0.75, low: 0.35, mossCol: 0x5c7438 }),
  glyph: envMat({ color: 0xc8c0cc, map: glyphTex, moss: 0.3, low: 0.2 }),
  dark: new THREE.MeshBasicMaterial({ color: 0x030203 }),
  fang: envMat({ color: 0xf0e8d6, map: stoneTex, tri: 1.4, moss: 0.25, low: 0.2 }),
  ember: new THREE.MeshBasicMaterial({ color: 0xff5a3a }),
};
const ENV_PLANTERS = [];                                                  // [x, y, z, spread]: ledges and cracks the jungle chunk plants into
const ENV_VINE_EDGES = [];                                                // [x, y, z, len]: wall tops vines hang from
if (LOOK.ps1) ps1Ruins(); else {
  const UNIT = new THREE.BoxGeometry(1, 1, 1);
  const lists = { brick: [[], []], stone: [[], []], fang: [[], []] };     // [far, near]
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new V(), sv = new V();
  // add a box in a structure frame `fr` (Matrix4), local centre (x,y,z), size (sx,sy,sz), local rotation; tint multiplies the stone
  const box = (kind, fr, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint = 1) => {
    const m = new THREE.Matrix4().compose(pv.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, "YXZ")), sv.set(sx, sy, sz));
    m.premultiply(fr);
    const c = new V().setFromMatrixPosition(m), near = c.distanceTo(CLEAR_C) < 10 && Math.max(sx, sy, sz) < 4 ? 1 : 0;
    lists[kind][near].push({ m, tint, c, r: 0.5 * Math.hypot(sx, sy, sz), small: Math.max(sx, sy, sz) < 3.5 });
  };
  const frame = (p, yaw) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), yaw), new V(1, 1, 1));
  const faceYaw = (p, target) => Math.atan2(target.x - p.x, target.z - p.z);    // local +z looks at target
  const r = rnd(611);

  /* --- the stepped pyramid --- */
  const pyrC = at(21, -4.5), pyr = frame(pyrC, faceYaw(pyrC, CLEAR_C));
  const TIER = 1.75, NT = 5;
  for (let i = 0; i < NT; i++) {
    const hw = 8.5 - i * 1.45, y0 = i * TIER;
    box("brick", pyr, 0, y0 + TIER / 2 - (i === 0 ? 0.3 : 0), 0, hw * 2, TIER + (i === 0 ? 0.6 : 0), hw * 2);
    box("stone", pyr, 0, y0 + TIER - 0.08, 0, hw * 2 + 0.35, 0.22, hw * 2 + 0.35, 0, 0, 0, 0.95);        // cornice
    // ruination: blocks fallen out of the tier faces, a few slumped onto the terrace below
    for (let k = 0; k < 7; k++) {
      const sdx = (r() - 0.5) * hw * 1.7, face = r() < 0.6 ? 1 : r() < 0.5 ? -1 : 0;
      if (Math.abs(sdx) < 2.6 && face === 1) continue;                    // not on the stair
      const bx = face === 0 ? (r() < 0.5 ? -1 : 1) * (hw + 0.1) : sdx, bz = face === 0 ? sdx : face * (hw + 0.1);
      box("stone", pyr, bx, y0 + 0.4 + r() * (TIER - 0.8), bz, 0.9 + r() * 0.8, 0.5 + r() * 0.3, 0.6 + r() * 0.4, r() * 0.3, r() * 0.6, r() * 0.3, 0.8 + r() * 0.3);
    }
    for (let k = -3; k <= 3; k++) if (k !== 0 && r() < 0.8) ENV_PLANTERS.push([...new V(k * hw * 0.28, y0 + TIER + 0.05, hw - 0.5 + 0.3).applyMatrix4(pyr).toArray(), 0.9]);
    for (let k = 0; k < 6; k++) ENV_VINE_EDGES.push([...new V((r() - 0.5) * hw * 1.8, y0 + TIER, hw + 0.2).applyMatrix4(pyr).toArray(), 0.8 + r() * TIER * 0.9]);
  }
  // the stair: 26 steps up the front, with sloped balustrades; some treads cracked and shifted
  const NS = 26, STH = (NT * TIER) / NS, front = 8.5 + 2.2;
  for (let k = 0; k < NS; k++) {
    const zf = front - k * ((front - (8.5 - (NT - 1) * 1.45)) / NS), broken = r() < 0.18;
    box("stone", pyr, broken ? (r() - 0.5) * 0.6 : 0, k * STH + STH / 2, zf - 1.6, 4.2 - (broken ? 0.8 : 0), STH, 3.2, broken ? (r() - 0.5) * 0.06 : 0, broken ? (r() - 0.5) * 0.12 : 0, 0, 0.92 + r() * 0.12);
    if (k % 3 === 0) ENV_PLANTERS.push([...new V((r() < 0.5 ? -1 : 1) * 1.9, (k + 1) * STH, zf - 0.3).applyMatrix4(pyr).toArray(), 0.35]);
  }
  const balLen = Math.hypot(NT * TIER, front - (8.5 - (NT - 1) * 1.45)), balAng = Math.atan2(NT * TIER, front - (8.5 - (NT - 1) * 1.45));
  for (const sx of [-2.45, 2.45]) box("brick", pyr, sx, NT * TIER / 2 + 0.35, (front + 8.5 - (NT - 1) * 1.45) / 2, 0.75, 0.9, balLen, balAng, 0, 0);
  // the shrine on top
  const topY = NT * TIER, sh = 8.5 - (NT - 1) * 1.45;
  box("brick", pyr, 0, topY + 2.0, -0.6, 6.4, 4.0, 4.6);
  box("stone", pyr, 0, topY + 4.15, -0.6, 7.0, 0.35, 5.2);
  box("stone", pyr, 0, topY + 4.65, -0.6, 5.2, 0.7, 3.6);
  box("stone", pyr, 0, topY + 1.3, 1.72, 1.8, 2.6, 0.2, 0, 0, 0, 0.12);   // dark doorway (tinted near black)
  ENV_PLANTERS.push([...new V(2.6, topY + 4.4, 1.6).applyMatrix4(pyr).toArray(), 1.2], [...new V(-2.8, topY + 0.05, sh - 0.6).applyMatrix4(pyr).toArray(), 1]);
  for (let k = 0; k < 5; k++) ENV_VINE_EDGES.push([...new V(-2.8 + k * 1.4, topY + 4.0, 1.75).applyMatrix4(pyr).toArray(), 1 + r() * 2.2]);
  // glyph friezes across the front of tiers 1 and 3 (either side of the stair)
  for (const i of [1, 3]) {
    const hw = 8.5 - i * 1.45, wseg = hw - 2.7;
    for (const sgn of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(wseg, 0.75), MS.glyph);
      const g = pl.geometry.attributes.uv; for (let v = 0; v < g.count; v++) g.setX(v, g.getX(v) * wseg / 1.5);
      pl.applyMatrix4(new THREE.Matrix4().makeTranslation(sgn * (2.7 + wseg / 2), i * TIER + TIER * 0.55, hw + 0.03).premultiply(pyr)); pl.receiveShadow = true; scene.add(pl);
    }
  }
  glyphTex.wrapS = THREE.RepeatWrapping;

  /* --- the great face: a shrine wall carved as a head, its mouth a fanged doorway --- */
  const faceC = at(12.8, 8.8), fy = faceYaw(faceC, CLEAR_C.clone().addScaledVector(away, -1.5)), fc = frame(faceC, fy);
  const S_ = 1.4;                                                         // overall scale of the head
  const fb = (kind, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint = 1) => box(kind, fc, x * S_, y * S_, z * S_, sx * S_, sy * S_, sz * S_, rx, ry, rz, tint);
  fb("brick", 0, 2.6, -2.2, 9.5, 5.6, 4.0);                                // the shrine block behind the face
  for (let k = 0; k < 3; k++) fb("brick", 0, 5.6 + k * 0.55, -2.2 - k * 0.2, 8.6 - k * 1.6, 0.6, 3.6 - k * 0.4, 0, 0, 0, 0.95);   // roof steps
  fb("stone", 0, 0.15, 0.3, 10.5, 0.5, 2.0, 0, 0, 0, 0.9);                // plinth
  fb("stone", 0, 3.25, 0.05, 7.0, 3.5, 0.4, 0, 0, 0, 0.9);                 // the dressed face slab (open below for the mouth)
  fb("stone", -2.85, 0.65, 0.05, 1.3, 1.7, 0.4, 0, 0, 0, 0.9); fb("stone", 2.85, 0.65, 0.05, 1.3, 1.7, 0.4, 0, 0, 0, 0.9);
  fb("stone", 0, 5.15, 0.05, 7.4, 1.1, 0.7, 0, 0, 0, 1.0);                 // headdress band
  fb("stone", -2.9, 5.85, 0.0, 1.4, 1.2, 0.6, 0, 0, 0.2); fb("stone", 2.9, 5.85, 0.0, 1.4, 1.2, 0.6, 0, 0, -0.2); fb("stone", 0, 6.0, 0.0, 1.6, 1.4, 0.6);
  fb("stone", -1.65, 4.05, 0.25, 2.3, 0.55, 0.9, 0, 0, -0.32); fb("stone", 1.65, 4.05, 0.25, 2.3, 0.55, 0.9, 0, 0, 0.32);   // scowling brows
  for (const sx of [-1.6, 1.6]) {                                          // eye sockets with a dull ember deep inside
    fb("stone", sx, 3.35, 0.0, 1.3, 0.65, 0.6, 0, 0, 0, 0.06);             // the dark hollow, recessed
    fb("stone", sx, 3.75, 0.3, 1.9, 0.25, 0.6, 0, 0, 0, 1.0); fb("stone", sx, 2.95, 0.3, 1.9, 0.25, 0.6, 0, 0, 0, 0.95);   // the rim, standing proud
    fb("stone", sx - 0.82, 3.35, 0.3, 0.26, 0.65, 0.6, 0, 0, 0, 0.97); fb("stone", sx + 0.82, 3.35, 0.3, 0.26, 0.65, 0.6, 0, 0, 0, 0.97);
  }
  fb("stone", 0, 2.75, 0.55, 1.1, 1.9, 1.0, 0.12);                         // nose
  fb("stone", -0.35, 1.95, 0.85, 0.32, 0.25, 0.4, 0, 0, 0, 0.15); fb("stone", 0.35, 1.95, 0.85, 0.32, 0.25, 0.4, 0, 0, 0, 0.15);
  for (const sx of [-1, 1]) { fb("stone", sx * 3.0, 2.3, 0.15, 1.0, 2.8, 0.9); fb("stone", sx * 3.75, 3.2, 0.1, 0.45, 1.2, 1.2, 0, 0, 0, 0.9); }   // cheeks, ear spools
  fb("stone", 0, 1.55, 0.55, 4.6, 0.45, 1.1, 0, 0, 0, 1.02);               // upper lip
  fb("stone", 0, -0.05, 0.6, 4.8, 0.4, 1.2, 0, 0, 0, 1.02);                // lower lip / threshold
  fb("stone", -2.4, 0.75, 0.55, 0.45, 1.6, 1.1); fb("stone", 2.4, 0.75, 0.55, 0.45, 1.6, 1.1);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(4.3 * S_, 1.55 * S_, 0.3 * S_), MS.dark); mouth.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.72 * S_, 0.08 * S_).premultiply(fc)); scene.add(mouth);
  // a faint warm breath deep in the throat: a soft radial glow, not a lit panel
  const throatGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4 * S_, 1.3 * S_), new THREE.MeshBasicMaterial({ map: mistTex, color: 0x6a2410, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  throatGlow.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.5 * S_, 0.26 * S_).premultiply(fc)); noOutline.add(throatGlow);
  for (const sx of [-1.6, 1.6]) { const em = new THREE.Mesh(new THREE.SphereGeometry(0.1 * S_, 8, 6), MS.ember); em.position.set(sx * S_, 3.33 * S_, 0.36 * S_).applyMatrix4(fc); noOutline.add(em);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * S_, 0.6 * S_), new THREE.MeshBasicMaterial({ map: mistTex, color: 0xff6a30, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(sx * S_, 3.35 * S_, 0.5 * S_).applyMatrix4(fc); halo.quaternion.setFromRotationMatrix(fc); noOutline.add(halo); }
  // carving detail: stepped brow ridge, flared nostrils, cheek scroll plates, chin, tusk sockets, ear-spool discs, a glyph band on the headdress
  fb("stone", 0, 4.55, 0.35, 1.2, 0.5, 0.8, 0, 0, 0, 0.95);               // brow keystone between the eyes
  for (const sx of [-1, 1]) {
    fb("stone", sx * 0.62, 2.0, 0.78, 0.5, 0.42, 0.6, 0, 0, sx * 0.25, 0.98);   // nostril flares
    fb("stone", sx * 1.6, 2.6, 0.25, 1.7, 0.3, 0.75, 0, 0, sx * 0.12, 0.9);    // lower lids / cheekbones
    fb("stone", sx * 2.95, 3.95, 0.2, 1.2, 0.35, 0.8, 0, 0, sx * -0.3, 0.92);  // outer brow curl
    fb("stone", sx * 2.6, 1.35, 0.45, 0.9, 0.9, 0.8, 0, 0, sx * 0.2, 1.0);     // the corners of the snarl
    fb("stone", sx * 3.9, 3.2, 0.72, 0.8, 0.8, 0.12, 0, 0, Math.PI / 4, 0.75); // ear-spool discs
    fb("stone", sx * 3.9, 3.2, 0.8, 0.32, 0.32, 0.1, 0, 0, Math.PI / 4, 0.12);
    fb("stone", sx * 3.9, 1.8, 0.3, 0.5, 1.6, 0.6, 0, 0, 0, 0.88);            // ear pendants
  }
  fb("stone", 0, -0.55, 0.45, 3.2, 0.6, 1.0, 0, 0, 0, 0.92);              // chin step
  fb("stone", 0, 3.62, 0.75, 0.75, 0.3, 0.5, 0, 0, 0, 1.0);                // bridge of the nose
  for (let k = 0; k < 2; k++) {                                           // glyph bands across the headdress and the plinth
    const wseg = (k ? 10.0 : 7.0) * S_, pl = new THREE.Mesh(new THREE.PlaneGeometry(wseg, (k ? 0.42 : 0.7) * S_), MS.glyph);
    const g = pl.geometry.attributes.uv; for (let v = 0; v < g.count; v++) g.setX(v, g.getX(v) * wseg / 1.6);
    pl.applyMatrix4(new THREE.Matrix4().makeTranslation(0, (k ? 0.15 : 5.15) * S_, (k ? 1.31 : 0.41) * S_).premultiply(fc)); pl.receiveShadow = true; scene.add(pl);
  }
  // fangs: two great upper canines, a row of lesser teeth, lower tusks pointing up
  const fangs = [];
  const fang = (x, y, z, len, rad, down) => { const m = new THREE.Matrix4().compose(new V(x * S_, y * S_, z * S_), new THREE.Quaternion().setFromEuler(new THREE.Euler(down ? Math.PI : 0, 0, 0)), new V(rad * S_, len * S_, rad * S_)); m.premultiply(fc); fangs.push(m); };
  fang(-1.45, 0.82, 0.8, 1.45, 0.36, true); fang(1.45, 0.82, 0.8, 1.45, 0.36, true);
  for (const x of [-0.95, -0.48, 0, 0.48, 0.95]) fang(x, 1.08, 0.82, x ? 0.6 : 0.45, 0.17, true);
  for (const x of [-1.9, -1.2, -0.45, 0.45, 1.2, 1.9]) fang(x, 0.3, 0.84, x * x > 3 ? 1.05 : 0.5, x * x > 3 ? 0.28 : 0.15, false);
  const fim = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), MS.fang, fangs.length); fangs.forEach((m, i) => fim.setMatrixAt(i, m)); fim.receiveShadow = true; scene.add(fim);
  ENV_PLANTERS.push([...new V(-4.4, 5.75, -1).applyMatrix4(fc).toArray(), 1.4], [...new V(4.2, 6.3, -2.5).applyMatrix4(fc).toArray(), 1.2], [...new V(-5.6, 0.1, 0.9).applyMatrix4(fc).toArray(), 1.4], [...new V(5.8, 0.1, 0.6).applyMatrix4(fc).toArray(), 1.4]);
  for (let k = 0; k < 7; k++) ENV_VINE_EDGES.push([...new V((-4 + k * 1.3) * S_, 5.7 * S_, 0.45 * S_).applyMatrix4(fc).toArray(), 0.8 + r() * 2.6]);
  window.__envFace = faceC;

  /* --- the plaza: flagstones laid in courses, heaved and broken, grass in the joints --- */
  const plaza = frame(at(0, 0), faceYaw(at(0, 0), at(1, 0)));           // axes: x = side, z = toward the pyramid
  for (let gz = 0; gz < 14; gz++) for (let gx = -12; gx <= 12; gx++) {
    const lx = gx * 0.95 + (gz % 2) * 0.47, lz = 3.6 + gz * 0.9;
    const wp = new V(lx, 0, lz).applyMatrix4(plaza);
    const edge = efbmJS(wp.x * 0.25, wp.z * 0.25);
    const keep = edge > 0.42 - gz * 0.012 && r() > 0.12;
    if (!keep || envKeepOut(wp.x, wp.z, 0.4)) continue;
    const big = r() < 0.15, sx = (big ? 1.7 : 0.85) - r() * 0.08, sz = 0.82 - r() * 0.08, tilt = r() < 0.25;
    box("stone", plaza, lx + (big ? 0.42 : 0), -0.02 + (tilt ? 0.05 : 0) + r() * 0.03, lz, sx, 0.16, sz, tilt ? (r() - 0.5) * 0.25 : (r() - 0.5) * 0.04, (r() - 0.5) * 0.08, tilt ? (r() - 0.5) * 0.25 : 0, 0.85 + r() * 0.25);
  }
  /* --- pillars: standing stumps, a toppled column in drums, carved capitals --- */
  const drum = (fr, x, y, z, rad, h, rx, rz, tint) => box("stone", fr, x, y, z, rad * 2, h, rad * 2, rx, r() * 0.3, rz, tint);
  const pillar = (p, n, lean = 0) => { const fr = frame(p, r() * 6); box("stone", fr, 0, 0.12, 0, 1.25, 0.3, 1.25); for (let k = 0; k < n; k++) drum(fr, (r() - 0.5) * 0.06 + lean * k * 0.08, 0.27 + 0.55 * k + 0.275, 0, 0.42, 0.55, lean * 0.05, 0, 0.9 + r() * 0.2); if (n > 3) box("stone", fr, lean * n * 0.08, 0.27 + 0.55 * n + 0.18, 0, 1.15, 0.36, 1.15, 0, 0.3, 0); ENV_PLANTERS.push([...new V(0, 0.27 + 0.55 * n + 0.3, 0).applyMatrix4(fr).toArray(), 0.4]); };
  pillar(at(8.6, 4.2), 6); pillar(at(9.2, -5.6), 3); pillar(at(7.4, 10.5), 5, 0.6); pillar(at(4.5, -8.4), 2); pillar(at(-1.8, -9.6), 4, -0.5);
  pillar(at(-12.5, 5.2), 4); pillar(at(-12.2, 9.2), 5);                   // a gateway on her trail in
  box("stone", frame(at(-12.4, 7.2), faceYaw(at(-12.4, 7.2), CLEAR_C) + Math.PI / 2), 0, 3.25, 0, 5.2, 0.6, 1.0, 0, 0, 0.12);   // its lintel, slipped
  { const fr = frame(at(6.2, -4.8), 0.9 + Math.PI / 2);                    // the toppled column, drums rolled apart
    for (let k = 0; k < 5; k++) drum(fr, k * 0.62 + (k > 2 ? 0.25 : 0), 0.38, (r() - 0.5) * 0.25 + (k > 3 ? 0.3 : 0), 0.4, 0.58, Math.PI / 2 + (r() - 0.5) * 0.2, 0, 0.85 + r() * 0.2);
    box("stone", fr, -0.75, 0.3, 0.1, 1.1, 0.55, 1.1, 0.2, 0.4, 0.1); }
  /* --- a broken wall on the far side, split by a tree's roots (the roots themselves are in 06b) --- */
  const wallF = frame(at(1.5, -10.5), faceYaw(at(1.5, -10.5), CLEAR_C) + Math.PI / 2);
  for (let k = -7; k <= 7; k++) {
    const h = Math.max(0, Math.round(3.2 - Math.abs(k + 1) * 0.35 + (r() - 0.5) * 2.2));
    for (let j = 0; j < h; j++) { if (k === 1 && j < 3) continue; box("brick", wallF, k * 0.98 + (j % 2) * 0.3 + (k > 1 ? 0.25 : 0), 0.28 + j * 0.56, (r() - 0.5) * 0.1 + (k > 1 ? j * 0.06 : 0), 0.95, 0.54, 0.95, 0, (r() - 0.5) * 0.08, k > 1 ? 0.06 : 0, 0.9 + r() * 0.2); }
    if (h) ENV_PLANTERS.push([...new V(k * 0.98, 0.28 + h * 0.56, 0).applyMatrix4(wallF).toArray(), 0.5]);
    if (h > 2 && r() < 0.6) ENV_VINE_EDGES.push([...new V(k * 0.98, h * 0.56, 0.5).applyMatrix4(wallF).toArray(), 0.6 + r() * 1.2]);
  }
  for (let k = 0; k < 9; k++) box("brick", wallF, (r() - 0.5) * 12, 0.2, 1.0 + r() * 1.6, 0.95, 0.54, 0.95, (r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5, 0.85 + r() * 0.2);
  window.__envWall = new V().setFromMatrixPosition(wallF);
  /* --- a weathered stele with a little face, beyond the log (seen in the log shot) --- */
  { const p = at(-5.5, 10.2), fr = frame(p, faceYaw(p, LOG));
    box("stone", fr, 0, 0.2, 0, 1.6, 0.4, 1.2); box("stone", fr, 0, 1.55, 0, 1.15, 2.4, 0.7, 0, 0, 0.04);
    box("stone", fr, -0.25, 2.1, 0.36, 0.3, 0.16, 0.1, 0, 0, 0, 0.2); box("stone", fr, 0.25, 2.1, 0.36, 0.3, 0.16, 0.1, 0, 0, 0, 0.2); box("stone", fr, 0, 1.55, 0.37, 0.6, 0.22, 0.1, 0, 0, 0, 0.2);
    box("stone", fr, 0, 2.95, 0, 1.4, 0.4, 0.9, 0, 0, 0.05); ENV_PLANTERS.push([...new V(0, 3.2, 0).applyMatrix4(fr).toArray(), 0.4]); }
  /* --- scattered carved blocks, half sunk, around the edge of the clearing --- */
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, rad = 6.5 + r() * 7.5, x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad;
    if (envKeepOut(x, z, 0.8)) continue;
    const s = 0.4 + r() * 0.7;
    box(r() < 0.3 ? "brick" : "stone", frame(new V(x, 0, z), r() * 6), 0, s * 0.25, 0, s * (1.2 + r()), s * (0.6 + r() * 0.5), s * (0.9 + r() * 0.5), (r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4, 0.8 + r() * 0.3);
  }

  /* --- build the instanced meshes --- */
  const col = new THREE.Color();
  for (const kind of ["brick", "stone"]) for (const near of [0, 1]) {
    const L = lists[kind][near]; if (!L.length) continue;
    const im = new THREE.InstancedMesh(UNIT, MS[kind], L.length);
    L.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, col.setScalar(b.tint)); if (b.small) envBlock(im, i, b.c, b.r); });
    im.instanceColor.needsUpdate = true; im.castShadow = !!near; im.receiveShadow = true; scene.add(im);
  }
}
// JS twin of the shader noise, for placement
function efbmJS(x, y) {
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return lerp(lerp(h(ix, iy), h(ix + 1, iy), fx), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), fx), fy); };
  return 0.55 * n(x, y) + 0.3 * n(x * 2.3 + 7.1, y * 2.3 + 7.1) + 0.15 * n(x * 5.1 + 3.7, y * 5.1 + 3.7);
}
