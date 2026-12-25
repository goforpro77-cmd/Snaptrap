/* ---------- wear: what the night does to her clothes ----------
   WEAR (0..1 per item) is a pure function of scene time, so it scrubs, restarts and steps by chapter like everything else:
     the drag (T_WHIP..T_WAIST)    thorn snags on sleeves and socks, the strip torn off the shirt, the bandana nicked, dirt ground in
     the lip (T_EDGE..T_SNAP)      the teeth: sleeves and hems ripped, a boot scored, glove fingers gone, sap stains
     the gullet (T_GULP..T_FALL)   scuffed and wrung in the ring's grip, gloves and sleeves scraped raw clawing back up (T_BRACE),
                                   the seat and hems dragged on the slide back (T_SLIP), wrung through the valve (T_VALVE), slick with
                                   the duct's mucus (T_DUCT), a glove torn on the side chamber's lip (T_POCKET), stained and faintly
                                   smoking from the mist in the folds (T_FOLDS: WEAR.acid starts here; 12d draws the smoke), soaked
                                   through by the choke and the last squeeze (T_CHOKE, T_CARDIA)
     the stomach (T_SPLASH..T_STILL) the acid: bleached and scorched from the feet up, everything frayed to rags at the edges
   An escape freezes it at the moment she got away. updateWear(t) (called from applyPose on the frame's own pose) writes the shader
   uniforms (08_character.js wearShader) and shows / swings the few torn flaps. Her clothes stay on and keep her covered throughout:
   the shader can only open a garment where its vertices allow it (hems, sleeves, the back of the shirt, sock tops, glove fingers). */
const WEAR = { shirt: 0, sleeves: 0, shorts: 0, socks: 0, boots: 0, gloves: 0, bandana: 0, stain: 0, acid: 0, wet: 0, grime: 0 };
const WEAR_TRACK = {
  shirt:   [[T_LOG, 0], [T_TRIP + 0.5, 0.06], [T_SLASH, 0.1], [T_SLASH + 0.2, 0.2], [T_EDGE, 0.26], [T_POP, 0.3], [T_BITEHIT, 0.36], [T_BITEHIT + 0.15, 0.46], [T_SNAP, 0.5], [T_SQUEEZE + 0.6, 0.55], [T_BRACE + 0.8, 0.58], [T_SLIP + 0.4, 0.6], [T_VALVE + 1.8, 0.62], [T_CHOKE + 1, 0.64], [T_SPLASH, 0.66], [T_FLOOD, 0.76], [T_STILL, 1]],
  sleeves: [[T_WHIP, 0], [T_WHIP + 0.15, 0.1], [T_TRIP + 0.6, 0.16], [T_WRIST, 0.2], [T_WRIST + 0.2, 0.3], [T_HANG, 0.36], [T_YANK, 0.4], [T_YANK + 0.2, 0.52], [T_SNAP, 0.58], [T_SQUEEZE + 0.6, 0.62], [T_BRACE + 0.8, 0.66], [T_SLIP + 0.4, 0.68], [T_VALVE + 1.8, 0.71], [T_POCKET + 1.2, 0.74], [T_SPLASH, 0.76], [T_FLOOD, 0.82], [T_STILL, 1]],
  shorts:  [[T_TRIP, 0], [T_PRONE + 0.6, 0.08], [T_WAIST, 0.12], [T_WAIST + 0.2, 0.2], [T_POP, 0.24], [T_DEEP + 0.3, 0.32], [T_SNAP, 0.36], [T_SQUEEZE + 0.6, 0.4], [T_SLIP + 0.4, 0.45], [T_VALVE + 1.4, 0.47], [T_SPLASH, 0.5], [T_FLOOD, 0.7], [T_STILL, 1]],
  socks:   [[T_WHIP, 0], [T_TRIP + 0.3, 0.12], [T_SLASH, 0.2], [T_EDGE, 0.26], [T_POP, 0.3], [T_POP + 0.15, 0.42], [T_SNAP, 0.48], [T_SPLASH, 0.55], [tsto(T_POUND, 1), 0.75], [T_FLOOD, 0.9], [T_STILL, 1]],
  boots:   [[T_LOG, 0], [T_PRONE + 0.5, 0.1], [T_EDGE, 0.16], [T_POP, 0.2], [T_POP + 0.15, 0.36], [T_SNAP, 0.42], [T_BRACE + 0.8, 0.46], [T_SPLASH, 0.5], [tsto(T_POUND, 1), 0.7], [T_FLOOD, 0.85], [T_STILL, 1]],
  gloves:  [[T_TRIP, 0], [T_PRONE + 0.6, 0.12], [T_WRIST, 0.16], [T_HANG, 0.22], [T_ANCHOR + 0.5, 0.34], [T_TOOTH, 0.38], [T_TOOTH + 0.15, 0.5], [T_SNAP, 0.54], [T_BRACE + 1.0, 0.58], [T_POCKET + 1.6, 0.62], [T_SPLASH, 0.64], [tsto(T_POUND, 1.2), 0.74], [T_FLOOD, 0.84], [T_STILL, 1]],
  bandana: [[T_TRIP, 0], [T_SLASH, 0.08], [T_SLASH + 0.2, 0.24], [T_EDGE, 0.3], [T_BITEHIT, 0.34], [T_BITEHIT + 0.15, 0.48], [T_SNAP, 0.52], [T_SQUEEZE + 0.6, 0.58], [T_CARDIA + 1, 0.62], [T_SPLASH, 0.66], [T_FLOOD, 0.82], [T_STILL, 1]],
  grime:   [[T_SCRAMBLE, 0], [T_TRIP, 0.05], [T_PRONE + 0.4, 0.3], [T_EDGE, 0.5], [T_SNAP, 0.56], [T_SQUEEZE, 0.6], [T_FOLDS, 0.66], [T_STILL, 0.72]],
  stain:   [[T_SLASH, 0], [T_SLASH + 0.2, 0.08], [T_EDGE, 0.12], [T_SNAP, 0.34], [T_GULP, 0.4], [T_SQUEEZE + 0.8, 0.5], [T_VALVE + 1.5, 0.58], [T_POCKET, 0.64], [T_FOLDS + 1, 0.7], [T_CARDIA + 1.2, 0.76], [T_SPLASH, 0.8], [T_STILL, 0.9]],
  wet:     [[T_EDGE, 0], [T_SNAP, 0.15], [T_IN, 0.2], [T_GULP, 0.35], [T_SQUEEZE + 0.8, 0.55], [T_VALVE + 1.8, 0.7], [T_DUCT + 2, 0.8], [T_FOLDS, 0.88], [T_CARDIA + 1.2, 0.92], [T_SPLASH, 0.95], [tsto(T_SPLASH, 0.3), 1]],
  acid:    [[T_FOLDS - 0.5, 0], [T_FOLDS + 1.5, 0.05], [T_CARDIA, 0.08], [T_SPLASH, 0.1], [tsto(T_SPLASH, 0.4), 0.17], [T_POUND, 0.22], [T_STAB, 0.34], [T_CLENCH, 0.44], [T_FLOOD, 0.56], [tsto(T_FLOOD, 1.2), 0.84], [T_STILL, 1]],
};
function wearTrack(k, tt) { const K = WEAR_TRACK[k]; if (tt <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (tt < K[i][0]) return lerp(K[i - 1][1], K[i][1], sm(K[i - 1][0], K[i][0], tt)); return K[K.length - 1][1]; }
function wearAt(tt, out = {}) { const te = escapeAt !== null ? Math.min(tt, escapeAt) : tt; for (const k in WEAR_TRACK) out[k] = wearTrack(k, te); return out; }

/* torn flaps: a few ragged strips that hang where the cloth has given way. [bone, x, y, z (bone frame, bind pose), yaw, w, h, colour, item, shows from] */
const WEAR_FLAPS = [];
{
  const khaki = 0xb89c6c, red = 0x8e1f1c, sock = 0xd8d2c4, mk = (bone, x, y, z, yaw, w, h, col, item, from) => {
    const g = new THREE.PlaneGeometry(w, h, 2, 3); g.translate(0, -h / 2, 0);
    const p = g.attributes.position, r = rnd(Math.round(1000 * (w + h) + from * 77));
    for (let i = 0; i < p.count; i++) { const f = -p.getY(i) / h; p.setX(i, p.getX(i) * (1 - 0.55 * f) + (r() - 0.5) * w * 0.5 * f); p.setY(i, p.getY(i) - (r() - 0.5) * h * 0.18 * (f > 0.9 ? 1 : 0)); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); m.castShadow = true; m.visible = false;
    m.position.set(x, y, z); m.rotation.y = yaw; m.userData = { rest: m.quaternion.clone(), item, from, ph: WEAR_FLAPS.length * 1.7, col: new THREE.Color(col) };
    bone.add(m); WEAR_FLAPS.push(m); return m; };
  mk(R.armL.sh, -0.058, -0.1, 0.012, -1.45, 0.034, 0.075, khaki, "sleeves", 0.28);
  mk(R.armR.sh, 0.058, -0.095, -0.012, 1.7, 0.03, 0.06, khaki, "sleeves", 0.5);
  mk(R.spine, 0.07, 0.145, -0.092, Math.PI, 0.04, 0.07, khaki, "shirt", 0.44);
  mk(R.spine, 0.045, 0.375, 0.098, 0.3, 0.026, 0.055, red, "bandana", 0.45);
  mk(R.legL.hp, -0.098, -0.132, 0.01, -1.5, 0.03, 0.045, khaki, "shorts", 0.42);
  mk(R.legR.kn, 0.05, -0.245, -0.01, 1.4, 0.026, 0.04, sock, "socks", 0.4);
}
const _wq = new THREE.Quaternion(), _wq2 = new THREE.Quaternion(), _wd = new V(), _wr = new V(), _wc = new THREE.Color();
function updateWear(tt, P) {
  wearAt(typeof window.__wearT === "number" ? window.__wearT : tt, WEAR); if (EVS_ON) evsWear(typeof window.__wearT === "number" ? window.__wearT : tt, WEAR);   // (round 19, acid18 12dz: the everter's direct hit on her sleeve)   // __wearT: look-dev override (another moment's wear on the current pose)
  const A = WEARU.uWearAmt.value;
  A[1] = WEAR.shirt; A[2] = WEAR.sleeves; A[3] = WEAR.shorts; A[4] = WEAR.socks; A[5] = WEAR.boots; A[6] = WEAR.gloves; A[7] = WEAR.bandana; A[8] = Math.max(WEAR.boots, WEAR.grime) * 0.8; A[9] = 0;
  WEARU.uWearFx.value.set(WEAR.stain, WEAR.acid, WEAR.wet, WEAR.grime);
  const fl = P ? P.flail || 0 : 0;
  for (const m of WEAR_FLAPS) {
    const u = m.userData, a = WEAR[u.item]; m.visible = a > u.from; if (!m.visible) continue;
    // hang toward the ground (dry cloth swings, wet cloth clings to her), with a flutter
    m.parent.getWorldQuaternion(_wq).invert(); _wd.set(0, -1, 0).applyQuaternion(_wq); _wr.set(0, -1, 0).applyQuaternion(u.rest);
    _wq2.setFromUnitVectors(_wr, _wd); const ang = 2 * Math.acos(clamp(_wq2.w, -1, 1)), lim = 0.7 * (1 - 0.85 * WEAR.wet);
    if (ang > lim) _wq2.slerp(_wq.identity(), 1 - lim / Math.max(ang, 1e-4));
    m.quaternion.copy(_wq2).multiply(u.rest).multiply(_wq.setFromAxisAngle(_xA, (0.12 + 0.3 * fl) * (1 - 0.8 * WEAR.wet) * Math.sin(tt * (6 + 4 * fl) + u.ph)));
    const k = sm(u.from, u.from + 0.12, a); m.scale.set(1, 0.35 + 0.65 * k, 1);
    _wc.copy(u.col).multiplyScalar(1 - 0.25 * WEAR.grime - 0.15 * WEAR.wet); _wc.lerp(new THREE.Color(0x4a4a22), 0.5 * WEAR.acid); m.material.color.copy(_wc);
  }
}
window.__wear = { WEAR, wearAt };
