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
const WEAR20 = (() => { try { return localStorage.getItem("snaptrap-wear20") !== "off"; } catch (e) { return true; } })();   // (round 20, wear20: see the block at the end)
const FILM20 = (() => { try { return localStorage.getItem("snaptrap-film20") !== "off"; } catch (e) { return true; } })();   // (round 20: 16d's wet film on her in the stomach; see film20Frame)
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
  stain:   [[T_SLASH, 0], [T_SLASH + 0.2, 0.08], [T_EDGE, 0.12], [T_SNAP, 0.34], [T_THROAT, 0.4], [T_SQUEEZE + 0.8, 0.5], [T_VALVE + 1.5, 0.58], [T_POCKET, 0.64], [T_FOLDS + 1, 0.7], [T_CARDIA + 1.2, 0.76], [T_SPLASH, 0.8], [T_STILL, 0.9]],
  wet:     [[T_EDGE, 0], [T_SNAP, 0.15], [T_IN, 0.2], [T_THROAT, 0.35], [T_SQUEEZE + 0.8, 0.55], [T_VALVE + 1.8, 0.7], [T_DUCT + 2, 0.8], [T_FOLDS, 0.88], [T_CARDIA + 1.2, 0.92], [T_SPLASH, 0.95], [tsto(T_SPLASH, 0.3), 1]],
  acid:    [[T_FOLDS - 0.5, 0], [T_FOLDS + 1.5, 0.05], [T_CARDIA, 0.08], [T_SPLASH, 0.1], [tsto(T_SPLASH, 0.4), 0.17], [T_POUND, 0.22], [T_STAB, 0.34], [T_CLENCH, 0.44], [T_FLOOD, 0.56], [tsto(T_FLOOD, 1.2), 0.84], [T_STILL, 1]],
};
/* (round 20, wear20) with the stomach's two added beats on, the stomach is a minute long and these tracks crossed it almost flat (sleeves
   0.76 to 0.82 from the splash to the flood, then everything to 1 in the last 8 s, when she is under the acid). Their stomach stretch is
   re-keyed to climb through it: by the pool creature's beat, by the end of the everter sequence, by the flood, to the end. Arms, legs,
   boots, gloves and the acid's reach only; the shirt, shorts and bandana tracks are as they were */
if (WEAR20) { const a = Math.min(T_EVB0, T_EVS0), b = T_EVS1 < 1e8 ? T_EVS1 : T_EVB1;
  if (a < 1e8 && b < 1e8) { const tail = (k, v0, arr) => { WEAR_TRACK[k] = WEAR_TRACK[k].filter((p) => p[0] < T_SPLASH).concat([[T_SPLASH, v0], ...arr]); };
    tail("sleeves", 0.76, [[a, 0.8], [b, 0.9], [T_FLOOD, 0.95], [T_STILL, 1]]);
    tail("socks", 0.55, [[tsto(T_POUND, 1), 0.7], [a, 0.78], [b, 0.9], [T_FLOOD, 0.95], [T_STILL, 1]]);
    tail("boots", 0.5, [[tsto(T_POUND, 1), 0.66], [a, 0.75], [b, 0.88], [T_FLOOD, 0.94], [T_STILL, 1]]);
    tail("gloves", 0.64, [[tsto(T_POUND, 1.2), 0.72], [a, 0.78], [b, 0.9], [T_FLOOD, 0.95], [T_STILL, 1]]);
    tail("acid", 0.1, [[tsto(T_SPLASH, 0.4), 0.17], [T_POUND, 0.22], [T_STAB, 0.3], [a, 0.36], [b, 0.5], [T_CLENCH, 0.56], [T_FLOOD, 0.64], [tsto(T_FLOOD, 1.2), 0.84], [T_STILL, 1]]); } }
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
  if (WEAR20 && EVS_ON) { const tw = typeof window.__wearT === "number" ? window.__wearT : tt, b = sm(0, 0.5, tw - (T_EVS0 + EVS.aSpew + 0.17));   // (qa20: the direct hit is a step in the tracks too, within half a second)
    WEAR.sleeves = Math.min(1, WEAR.sleeves + 0.1 * b); WEAR.acid = Math.min(1, WEAR.acid + 0.08 * b); WEAR.wet = Math.min(1, WEAR.wet + 0.15 * b); }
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
  if (WEAR20) wear20Frame(tt);
}
window.__wear = { WEAR, wearAt };

/* ---------- round 20 (wear20): she is being pre-digested, and it shows where the acid has been ----------
   Toggle WEAR20 (localStorage `snaptrap-wear20` = on (default) | off (v40.90 exactly: nothing below is compiled in or drawn)).
   The acid's marks follow what happens to her. Every gush that lands on her (acid18's SPR_HITS: the time it lands, its flow, where) doses
   the zones of her it reached: hair, upper back, either shoulder, either upper arm, either forearm and glove. A zone's dose builds over the
   seconds after a hit and never heals, so the marks pile up to the end. In a zone the shader (08 wearShader, patched by wear20Patch):
     cloth     bleaches, then pits: small dark holes in the weave with pale frayed rims, more and wider as the dose grows (the cloth stays:
               a pit shows a dark threadbare weave, never what is under it)
     leather   (gloves, boots, the pack and its straps) dulls and greys, its surface eaten pale in patches
     fur, hair mat into dark wet clumps, the fur faintly reddened (irritated); no pits, no wounds
   and a fresh hit is dark and wet with a pale froth that dies down over a few seconds, steaming (soft wisps, W20 steam below).
   Where it may show is fixed by her build, not by the zones: forearms, upper arms and shoulders (the arm bones' skin weights), the upper
   back (behind her spine, above the waist), the pack, the legs below mid-thigh, boots, gloves, hair. Never chest, hips or groin: the mask
   is 0 there whatever lands. Pure in t (it seeks); an escape freezes it. */
const W20U = { uW20A: { value: new THREE.Vector4() }, uW20B: { value: new THREE.Vector4() }, uW20F: { value: new THREE.Vector4() }, uW20G: { value: new THREE.Vector4() },
  uW20P: { value: new THREE.Vector4(0, -2, 0, 0) }, uW20Pl: { value: new THREE.Vector4(0, 0, 0, 10) }, uW20W: { value: 0 }, uW20X: { value: 0 }, uW20Y: { value: 0 } };   // (Pl: the acid's surface as a plane in view space; 12d2 wear20Pool)   // A, B: the zones' dose; F, G: how fresh; P: the pool's dose on her legs, its line (bind y), (free), scene time
/* zones: 0 hair, 1 upper back, 2 / 3 her left / right shoulder, 4 / 5 upper arm, 6 / 7 forearm and glove (her left is -x) */
const W20_PART = { head: [1, 0.35, 0.3, 0.3, 0, 0, 0, 0], back: [0.2, 1, 0.45, 0.45, 0.15, 0.15, 0, 0], shoulderL: [0, 0.3, 1, 0, 0.6, 0, 0.15, 0], shoulderR: [0, 0.3, 0, 1, 0, 0.6, 0, 0.15],
  armL: [0, 0, 0.3, 0, 1, 0, 0.7, 0], armR: [0, 0, 0, 0.3, 0, 1, 0, 0.7], "@A": [0.1, 0.7, 1, 0, 0.9, 0, 0.35, 0], "@B": [0, 0, 0, 0.2, 0, 0.5, 0, 1] };   // (@B lands by her right hip: only her forearm and glove take its mark)
const W20_ALL = [1, 1, 1, 1, 0.9, 0.9, 0.7, 0.7];                                // (the roof's deluge: all of her that may be marked)
const W20S = { t: null, D: new Float32Array(8), F: new Float32Array(8), S: new Float32Array(8) };
/* the zones at scene time t: D dose 0..1, F fresh 0..1, S steam 0..1 (pure) */
function wear20At(t, out = W20S) {
  if (out === W20S && out.t === t) return out; out.t = t; const D = out.D, F = out.F, S = out.S; D.fill(0); F.fill(0); S.fill(0);
  out.W = 0; out.Wh = 0;
  if (typeof SPR_HITS === "undefined" || t < T_FALL) return out;
  const te = escapeAt !== null ? Math.min(t, escapeAt) : t;
  let r21 = null; if (typeof spew21HitsAt === "function") { r21 = spew21HitsAt(); if (!r21 || !r21.length) r21 = null; }   // (round 21, spew21 12dzs: what lands where in the everter sequence now, rows of the same shape. They stand in for SPR_HITS's rows of that sequence only: the sprayers' earlier hits still count)
  let wet = 0;
  for (let pass = 0; pass < 2; pass++) { const rows = pass ? r21 : SPR_HITS; if (!rows) continue;
   for (const [th0, fl, , part] of rows) { if (!pass && r21 && th0 >= T_EVS0 && th0 < T_EVS1) continue;
    const th = th0 - (fl > 1.4 ? 0.12 : 0), h = te - th; if (h <= 0) continue;   // (the deluge's mouth is 0.4 m over her: its first contact is that much before the row's time)
    if (fl > 1.4) { wet = Math.max(wet, sm(0.05, 0.9, h)); out.Wh = Math.max(out.Wh, h); }                          // (the deluge drenches her, and she stays drenched)
    const W = fl > 1.4 ? W20_ALL : W20_PART[part] || W20_PART.back, k = clamp(0.42 + 0.32 * fl, 0, 0.92);
    const grow = 0.55 * sm(0.03, 0.5, h) + 0.45 * sm(0.5, 7, h),   /* (qa20: a hit is an event: over half its marks bloom in the first half second, the rest eats in) */ fr = sm(0, 0.25, h) * (1 - sm(1.2, 4.5, h)), st = sm(0.05, 0.35, h) * Math.max(0.1 + 0.9 * Math.exp(-h / 2.4), fl > 1.4 ? 0.34 * (1 - sm(7, 14, h)) : 0);   // (after the deluge she smoulders for a good ten seconds: the close-up of her face after it has steam off her)   // (dense at the hit, thinning over 3-4 s to a faint smoulder)
    for (let z = 0; z < 8; z++) { const w = W[z]; if (w <= 0) continue; D[z] = 1 - (1 - D[z]) * (1 - k * w * grow); F[z] = Math.max(F[z], w * fr); S[z] = Math.max(S[z], Math.min(1, w * 1.2) * st * (fl > 1.4 && z >= 2 && h > 1.5 ? 3.2 : 1)); }   /* (after the deluge her sleeves smoulder the most) */ } }
  out.W = wet; return out;
}
const W20_VERT_HEAD = "uniform vec4 uW20Pl; varying vec4 vW20;\n", W20_VERT = `
  { vW20 = vec4(0.0, 0.0, dot(uW20Pl.xyz, mvPosition.xyz) + uW20Pl.w, 0.0);            // (z: metres above the acid's surface)
  #ifdef USE_SKINNING
    for (int w20i = 0; w20i < 4; w20i++) { float bi = skinIndex[w20i], bw = skinWeight[w20i];
      if ((bi > 3.5 && bi < 9.5) || (bi > 15.5 && bi < 43.5)) vW20.x += bw;       // the arms: shoulder, elbow, hand, fingers
      if (bi > 9.5 && bi < 15.5) vW20.y += bw;
      if (bi > 43.5 && bi < 51.5) vW20.w += bw; }                                // her tail                                  // the legs
  #endif
  }`;
const W20_FRAG_HEAD = "uniform float uW20W; uniform float uW20X; uniform float uW20Y; uniform vec4 uW20Pl; uniform vec4 uW20A; uniform vec4 uW20B; uniform vec4 uW20F; uniform vec4 uW20G; uniform vec4 uW20P; varying vec4 vW20;\n" + `
  // where the acid's marks may show (x arms, y upper back and pack, z legs below mid-thigh, w hair); 0 on chest, hips, groin and the shorts
  vec4 w20M(vec3 q, float id, vec4 w) { float arm = smoothstep(0.5, 0.85, w.x);
    float back = (1.0 - arm) * smoothstep(-0.03, -0.065, q.z) * smoothstep(0.3, 0.35, q.y) * step(q.y, 0.66);
    if (id > 7.5 && id < 8.5) back = max(back, smoothstep(-0.06, -0.09, q.z) * step(0.05, q.y));
    float leg = smoothstep(0.5, 0.85, w.y) * smoothstep(-0.27, -0.31, q.y);
    float hair = smoothstep(0.66, 0.7, q.y) * (1.0 - 0.7 * smoothstep(0.03, 0.07, q.z) * step(q.y, 0.84));   // (her face: the lightest touch, wet fur only)
    if (id > 2.5 && id < 3.5) { arm = 0.0; back = 0.0; }
    return vec4(arm, back, leg, hair); }
  float w20z(vec3 q, vec3 c, float r, float n) { return 1.0 - smoothstep(r * (0.4 + 0.35 * n), r * (0.85 + 0.55 * n), length(q - c)); }
`;
const W20_COLOR = `
  float w20Pit = 0.0, w20D = 0.0, w20Fr = 0.0, w20Fur = 0.0, w20Rim = 0.0, w20Wet = 0.0, w20Bead = 0.0, w20Fz = 0.0, w20Dr = 0.0, w20Ru = 0.0;
  if (uW20A.x + uW20A.y + uW20A.z + uW20A.w + uW20B.x + uW20B.y + uW20B.z + uW20B.w + uW20P.x + uW20W + step(vW20.z, 0.06) > 0.002) {
    vec3 q = vWearP; float pix = step(0.5, uWearPix); if (pix > 0.5) q = floor(q * 128.0 + 0.5) / 128.0;
    int wi = int(vWearI + 0.5);
    vec4 wm = w20M(q, vWearI, vW20); float arm = wm.x, back = wm.y, leg = wm.z, hair = wm.w;
    float n = wf(q * 14.0 + 2.0);
    float zb = max(max(uW20A.y * w20z(q, vec3(0.0, 0.42, -0.1), 0.26, n), uW20A.z * w20z(q, vec3(-0.17, 0.5, -0.03), 0.17, n)), uW20A.w * w20z(q, vec3(0.17, 0.5, -0.03), 0.17, n));
    float fb = max(max(uW20F.y * w20z(q, vec3(0.0, 0.42, -0.1), 0.26, n), uW20F.z * w20z(q, vec3(-0.17, 0.5, -0.03), 0.17, n)), uW20F.w * w20z(q, vec3(0.17, 0.5, -0.03), 0.17, n));
    float za = max(max(uW20B.x * w20z(q, vec3(-0.205, 0.34, 0.0), 0.2, n), uW20B.y * w20z(q, vec3(0.205, 0.34, 0.0), 0.2, n)), max(uW20B.z * w20z(q, vec3(-0.205, 0.06, 0.0), 0.2, n), uW20B.w * w20z(q, vec3(0.205, 0.06, 0.0), 0.2, n)));
    float fa = max(max(uW20G.x * w20z(q, vec3(-0.205, 0.34, 0.0), 0.2, n), uW20G.y * w20z(q, vec3(0.205, 0.34, 0.0), 0.2, n)), max(uW20G.z * w20z(q, vec3(-0.205, 0.06, 0.0), 0.2, n), uW20G.w * w20z(q, vec3(0.205, 0.06, 0.0), 0.2, n)));
    float zs = max(uW20A.z * w20z(q, vec3(-0.17, 0.5, -0.03), 0.17, n), uW20A.w * w20z(q, vec3(0.17, 0.5, -0.03), 0.17, n)), fs = max(uW20F.z * w20z(q, vec3(-0.17, 0.5, -0.03), 0.17, n), uW20F.w * w20z(q, vec3(0.17, 0.5, -0.03), 0.17, n));
    float mTop = back;
    w20D = max(max(mTop * zb, arm * max(za, zs)), hair * uW20A.x);
    w20Fr = max(max(mTop * fb, arm * max(fa, fs)), hair * uW20F.x);
    float w20Ff = 1.0 - w20Face(q); w20D *= w20Ff; w20Fr *= w20Ff;   // (never over her eyes, brows, nose or mouth)
    float lineY = uW20P.y + 0.07 * (n - 0.5), inAcid = leg * smoothstep(lineY + 0.04, lineY - 0.1, q.y);   // (her legs, as high as the acid has stood on them)
    w20D = max(w20D, uW20P.x * max(inAcid, 0.9 * smoothstep(0.5, 0.85, vW20.w)));   // (and her tail, which trails in it: its fur mats)
    float tide = uW20P.x * leg * step(q.y, lineY + 0.02) * smoothstep(0.011, 0.003, abs(fract((q.y + 0.035 * n) / 0.085) - 0.5) * 0.085) * smoothstep(0.35, 0.6, wf(q * 21.0 + 5.0));   // (the lines it left as it stood at each level)
    float scum = uW20P.z * max(max(leg, arm), back) * smoothstep(0.055, 0.012, vW20.z) * smoothstep(-0.025, 0.0, vW20.z) * smoothstep(0.3, 0.62, wf(q * 30.0 + vec3(0.0, 0.1 * uW20P.w, 0.0)));   // (a collar of scum where she breaks the surface now)
    w20Fur = wi == 0 ? 1.0 : 0.0;
    bool leather = wi == 5 || wi == 6 || wi == 8;
    float w20Late = uW20Y * smoothstep(0.2, 0.6, w20D);   // (and from then to the flood all her marked gear goes on going: worse by the shot)
    float w20L = uW20X * arm;   // (her arms after the deluge, through the close-up of her face: it goes on eating there)
    float fq = mix(54.0, 26.0, pix), cell = 0.55 * wn(q * fq) + 0.37 * wn(q * fq * 0.41 + 7.0) + 0.08 * wn(q * fq * 2.3 + 3.0), th = mix(0.78, 0.52, w20D) - (wi == 5 ? 0.1 * uW20P.x * smoothstep(-0.82, -0.74, q.y) : 0.0) - (leather ? 0.15 : 0.03) * w20L - (leather ? 0.13 : 0.05) * w20Late * (1.0 - arm);   // (a boot's top edge goes first)
    float pit = smoothstep(th, th + (leather ? 0.06 : 0.11), cell) * smoothstep(0.03, 0.12, w20D), rim = smoothstep(th - 0.08, th - 0.01, cell) * smoothstep(0.03, 0.12, w20D) - pit, thr = rim * smoothstep(th - 0.03, th - 0.012, cell) * smoothstep(0.56, 0.7, wf(q * 9.0 + 2.0));   /* (thr: a hairline of dull tan frayed thread, on one side of a patch only) */
    vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.3, 0.55, 0.15));
    if (w20Fur > 0.5) {
      float clump = smoothstep(0.42, 0.6, wf(vec3(q.x * mix(70.0, 40.0, pix), q.y * 6.0, q.z * mix(70.0, 40.0, pix))));   // (wet strings: long down her, narrow across)
      c *= 1.0 - 0.6 * w20D * clump; c = mix(c, c * vec3(1.06, 0.7, 0.62), 0.45 * w20D * (1.0 - hair)); w20Pit = 0.55 * clump * w20D;
    } else if (leather) {
      c = mix(c, mix(c, vec3(lum), 0.35) * vec3(0.66, 0.56, 0.46), 0.7 * w20D);   /* (worn leather: duller and darker, still brown. Grey, it read as lichen) */
      c = mix(c, vec3(0.15, 0.1, 0.065) * (0.7 + 0.5 * n), 0.85 * pit); c *= 1.0 - 0.45 * rim; w20Pit = 0.45 * pit; w20Rim = 0.0;   /* (eaten leather: dark, wet, sunken. Pale, it read as grey lace) */
    } else {
      c = mix(c, vec3(lum) * vec3(1.06, 0.95, 0.74) + vec3(0.05, 0.045, 0.03), 0.5 * w20D * (1.0 - pit));
      c = mix(c, c * vec3(0.5, 0.36, 0.25), 0.8 * rim); c = mix(c, vec3(0.2, 0.13, 0.08) * (0.7 + 0.6 * n), 0.88 * pit); c = mix(c, vec3(0.52, 0.42, 0.28), 0.6 * thr); w20Pit = 0.55 * pit; w20Rim = 0.0;   /* (eaten cloth: a dark soaked centre, a dark-brown rim; no pale ring) */   // (pitted cloth is mid-brown and soft-edged: near black, on her sleeves, it read as charred flesh)
    }
    float w20H = leather ? max(w20L, w20Late) : 0.0;   // (holes: her sleeves and gloves; later her boots' tops and her pack's straps too. Not her shirt's back: that only pits)
    if (w20H > 0.01 && w20Fur < 0.5) { float hn = wf(q * mix(23.0, 16.0, pix) + 11.0), hth = mix(0.74, 0.56, w20H), hole = smoothstep(hth, hth + 0.025, hn), ring = smoothstep(hth - 0.04, hth - 0.005, hn) - hole;   // (holes eaten through her sleeve and her glove's cuff, wider as it works: her fur under them, matted and dark, and each hole's ragged rim still fizzing)
      float mat = smoothstep(0.42, 0.6, wf(vec3(q.x * 60.0, q.y * 6.0, q.z * 60.0)));
      c = mix(c, (wi == 5 || wi == 8) ? vec3(0.07, 0.045, 0.03) : vec3(0.25, 0.12, 0.04) * (0.45 + 0.55 * mat), hole); c = mix(c, c * vec3(0.45, 0.32, 0.22), 0.85 * ring);   // (a glove's cuff: a wide pale frayed rim, so it reads off her bandana in the close-up)
      w20Pit = mix(w20Pit, 0.3, hole); w20Rim = 0.0;
      w20Fz = 0.5 * ring * smoothstep(0.52, 0.66, wf(q * mix(150.0, 64.0, pix) + vec3(0.0, 0.35 * uW20P.w, 0.0))); }
    if (w20L > 0.01 && w20Fur > 0.5) { float mn = wf(q * 19.0 + 3.0), m0 = mix(0.72, 0.6, w20L), mp = smoothstep(m0, m0 + 0.14, mn), me = smoothstep(m0 - 0.07, m0, mn) * (1.0 - mp);   // (her arm's fur: wet mid-brown matted patches that spread, each with a paler, dried, frayed edge. Wet fur, not wounds: no red, no black)
      c = mix(c, c * vec3(0.6, 0.45, 0.33), 0.85 * mp); c = mix(c, c * vec3(0.78, 0.66, 0.52), 0.6 * me); w20Pit = max(w20Pit, 0.2 * mp); }
    c = mix(c, vec3(0.74, 0.68, 0.5) * (0.75 + 0.4 * n), 0.42 * tide);
    c *= 1.0 - 0.38 * w20Fr;
    { float fqw = mix(64.0, 36.0, pix), run = smoothstep(0.5, 0.68, wf(vec3(q.x * fqw, q.y * 4.0 + 0.3 * uW20P.w, q.z * fqw)));   // (drenched by the deluge, for the rest of the film: darker, her fur slicked into strings, slow runs down her)
      float w20Ck = (1.0 - pix) * (1.0 - w20Ff) * max(smoothstep(0.045, 0.062, abs(q.x)), 1.0 - smoothstep(0.675, 0.7, q.y));   // (the outer cheeks and the jaw line: thin runs are let back in there; nothing over eyes, brows, nose, mouth)
      float wetK = uW20W * w20Ff;
      c *= 1.0 - wetK * (0.2 + 0.22 * run + (w20Fur > 0.5 ? 0.16 * smoothstep(0.42, 0.6, wf(vec3(q.x * fqw * 1.1, q.y * 6.0, q.z * fqw * 1.1))) : 0.0));
      c = mix(c, c * vec3(1.0, 0.8, 0.55), 0.3 * wetK * run); w20Wet = w20Fr; w20Dr = wetK * ((w20Fur > 0.5 ? 0.55 : 0.8) + (w20Fur > 0.5 ? 0.35 : 0.2) * run); w20Ru = wetK * run + 0.8 * uW20W * w20Ck * smoothstep(0.6, 0.72, wf(vec3(q.x * 90.0, q.y * 5.0 + 0.3 * uW20P.w, q.z * 90.0)));   // (wet is her own colours, darker: the amber is only in the runs. She had become an amber glass figure)   // (wet cloth goes darker than wet fur: her shirt's back was a bright halo in the rim light)
      float w20cl = smoothstep(0.45, 1.3, gl_FragCoord.w), fqb = mix(150.0, 64.0, pix);   // (close to the lens: beads of it run down her, small and bright)
      w20Bead = uW20W * w20cl * smoothstep(0.74, 0.84, wf(vec3(q.x * fqb, q.y * 20.0 + 1.1 * uW20P.w, q.z * fqb))) * (0.4 + 0.6 * run);
      if (w20Fur > 0.5) { float fqr = mix(84.0, 44.0, pix); w20Bead = max(w20Bead, 0.8 * uW20W * w20cl * smoothstep(0.7, 0.78, wf(vec3(q.x * fqr, q.y * 7.0 + 0.9 * uW20P.w, q.z * fqr))) * smoothstep(0.35, 0.6, wf(q * 9.0 + 4.0))); } }   // (on her fur they gather and run: longer drops, in patches)
    w20Bead *= w20Ff;
    w20Fr *= smoothstep(0.58, 0.72, wf(q * 36.0 + vec3(0.0, 0.22 * uW20P.w, 0.0)) + 0.25 * (w20Fr - 0.5));
    w20Fr = max(w20Fr, 0.8 * scum);
    diffuseColor.rgb = c;
  }
`;
const W20_OUT = `
  { float w20w = smoothstep(0.2, 0.0, vW20.z); w20w *= w20w;   // (qa19 #43) wet and dim toward the acid's surface and under it: her parts that break it grade into it, not bright flat patches beside dimmed ones
    outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.46, 0.33, 0.16) + vec3(0.028, 0.015, 0.003), 0.8 * w20w); }
  { float w20dep = max(-vW20.z, 0.0) * step(0.0, uW20Pl.w);   // (qa19 #43: seen from above the acid her sunk body was flat bright slabs under the surface. She fades into it with depth; from under it, "Under", she is clear)
    outgoingLight = mix(outgoingLight, vec3(0.075, 0.04, 0.011), 0.94 * (1.0 - exp(-w20dep * 5.5))); }
  outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.56, 0.43, 0.29), 0.82 * w20Wet); outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.66, 0.61, 0.56), 0.7 * w20Dr); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.0, 0.76, 0.46), 0.3 * w20Ru); outgoingLight += vec3(0.62, 0.45, 0.2) * w20Bead; outgoingLight = mix(outgoingLight, vec3(0.78, 0.6, 0.3), 0.7 * w20Fz);   // (wet with it: dark and amber after the light too, so her rim light does not wash a fresh hit or the drench away)
  if (w20D + w20Fr > 0.002) {
    outgoingLight *= (1.0 - 0.66 * w20Pit) * (1.0 - 0.4 * w20D * (1.0 - 0.6 * w20Fur));   // (the marks are matte and dark: they hold against her rim light)
    outgoingLight = mix(outgoingLight, vec3(0.62, 0.57, 0.45) * (0.45 + 0.55 * clamp(dot(outgoingLight, vec3(0.5)), 0.0, 1.0)), 0.45 * w20Rim);   // (the frayed, eaten edges: pale)
    outgoingLight = mix(outgoingLight, vec3(0.6, 0.56, 0.44) * (0.3 + 0.7 * clamp(dot(outgoingLight, vec3(0.6)), 0.0, 1.0)), 0.5 * w20Fr);
  }
`;
const F20U = { uF20: { value: new THREE.Vector2(0, 0) } };   // x: the film tinted to her own surface colour; y: the film masked off her face's features
const W20_FACE = "float w20Face(vec3 q) { return smoothstep(0.02, 0.06, q.z) * smoothstep(0.655, 0.675, q.y) * (1.0 - smoothstep(0.83, 0.86, q.y)) * (1.0 - smoothstep(0.07, 0.1, abs(q.x))); }\n";   // (her eyes, brows, nose and mouth, in bind space: nothing wet or eaten is drawn over them)
/* (the parent's ruling, v41.04: under "Her: bold" she was a pale glass figure in the stomach. 16d's film (an added pale light: a broad highlight, a
   fresnel sheet, glints, the cold rim) at full strength washed her own colours out. From the fall on: a fifth of it, tinted by what it lies on,
   a quarter of the rim, none of it on her face's features. Uniforms scaled after herBoldFrame set them; pure in t) */
function film20Frame(t) { const s = sm(T_FALL - 0.1, T_SPLASH, t); F20U.uF20.value.set(0.85 * s, s); if (s <= 0) return;
  const k = lerp(1, 0.2, s), r = lerp(1, 0.25, s);   /* (by variants at 128 s: the cold rim washed her as much as the film did) */ HERU.uHerWet.value.z *= k; HERU.uHerWet.value.w *= k; HERU.uHerRim.value.x *= r; HERU.uHerRim.value.y *= r; HERU.uHerRim.value.z *= r; }
function wear20Patch(sh) {
  if (!sh.fragmentShader.includes(BS_OUT) || !sh.fragmentShader.includes("#include <emissivemap_fragment>")) return;
  sh.fragmentShader = W20_FACE + sh.fragmentShader;
  if (FILM20 && sh.fragmentShader.includes("totalEmissiveRadiance += uHerWetC * hbWet * (")) { Object.assign(sh.uniforms, F20U);
    sh.fragmentShader = "uniform vec2 uF20;\n" + sh.fragmentShader.replace("totalEmissiveRadiance += uHerWetC * hbWet * (", "totalEmissiveRadiance += mix(uHerWetC, uHerWetC * clamp(diffuseColor.rgb * 1.5 + 0.06, 0.0, 1.0), uF20.x) * (1.0 - uF20.y * w20Face(vWearP)) * hbWet * (")
      .replace(BS_OUT, "  { float f20l = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (f20l > 0.5) outgoingLight *= mix(1.0, (0.5 + (f20l - 0.5) * 0.3) / f20l, uF20.y); }\n" + BS_OUT); }   /* (and a knee on her highlights in the stomach: the spewers' key lamps (12dz spwKeyL / spwWallL, 2.6 at arm's length) and the chamber's burn her pale cloth and fur out to a lantern; she keeps her hue, her brights are held under white) */
  if (!WEAR20) return;
  Object.assign(sh.uniforms, W20U);
  sh.vertexShader = W20_VERT_HEAD + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n" + W20_VERT);
  // (the old bleach and scorch, 08 WEAR_FRAG's acid line: under the same mask, so it too stays off her chest, hips and groin)
  sh.fragmentShader = sh.fragmentShader.replace("float ac = uWearFx.y * soil * smoothstep(", "vec4 w20m = w20M(wq, vWearI, vW20); float ac = uWearFx.y * soil * max(max(w20m.x, w20m.y), max(w20m.z, w20m.w)) * smoothstep(");
  const i = sh.fragmentShader.indexOf("#include <emissivemap_fragment>");
  sh.fragmentShader = W20_FRAG_HEAD.replace("\n", "\n") + sh.fragmentShader.slice(0, i) + W20_COLOR + sh.fragmentShader.slice(i).replace(BS_OUT, W20_OUT + BS_OUT);
}
/* the steam: a few soft wisps that rise off a zone the acid is working on, thick just after a hit, a faint smoulder after. Shaded quads that
   face the lens (a curling, tapering streak of vapour each: no points, nothing additive), 16 in all. Pure: a wisp's zone, place and age are
   hashed from its index and its cycle; the zone is chosen by what was steaming when it was born */
const W20_NW = 20, W20_NDR = 19, W20_NPW = 16, W20_NZW = 12,   /* (0-11 off her zones, 12-15 off the waterline, 16-18 the drops off her chin, 19 the string of it) */ w20Steam = (() => {
  if (!WEAR20) return null;
  const g = new THREE.BufferGeometry(), P = new Float32Array(W20_NW * 12), C = new Float32Array(W20_NW * 8), A = new Float32Array(W20_NW * 16), I = [];
  for (let k = 0; k < W20_NW; k++) { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([x, y], j) => { C[(k * 4 + j) * 2] = x; C[(k * 4 + j) * 2 + 1] = y; }); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aC", new THREE.BufferAttribute(C, 2)); g.setAttribute("aW", new THREE.BufferAttribute(A, 4)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uCol: { value: new THREE.Color(0.5, 0.46, 0.4) }, uWH: { value: LOOK.ps1 ? new THREE.Vector2(1.5, 1.5) : new THREE.Vector2(1.15, 1.8) } },   // (PS1: wide low puffs, not tall thin wisps: those read as streaks at its resolution)
    vertexShader: `uniform vec2 uWH; attribute vec2 aC; attribute vec4 aW; varying vec2 vC; varying vec4 vWs;
      void main() { vC = aC; vWs = aW; vec4 mv = viewMatrix * vec4(position, 1.0); mv.xy += vec2(aC.x * aW.y * uWH.x, aC.y * aW.y * uWH.y); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol; uniform vec2 uWH; varying vec2 vC; varying vec4 vWs;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() { float y = vC.y, s = abs(vWs.x);
        if (vWs.z < 0.0 && vWs.x > 0.5) { float xm = abs(vC.x) * vWs.y * uWH.x, ym = y * vWs.y * uWH.y, len = vWs.y * uWH.y;   // (the string: thinnest at its middle, a bead at its foot)
          float wd = mix(0.0032, 0.0011, sin(3.1416 * clamp(y, 0.0, 1.0)) * smoothstep(0.02, 0.09, len)), sa = 1.0 - smoothstep(wd * 0.6, wd, xm), bd = 1.0 - smoothstep(0.004, 0.0062, length(vec2(xm, ym - 0.0062)));
          float da = max(sa, bd) * -vWs.z; if (da < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.5, 0.29, 0.07), vec3(0.95, 0.74, 0.36), max(bd * (1.0 - smoothstep(0.0, 0.006, length(vec2(xm - 0.002, ym - 0.008)))), 0.35 * (1.0 - smoothstep(0.0, wd * 0.5, xm)))), da); return; }
        if (vWs.z < 0.0) { float dx = vC.x / (0.3 + 0.7 * smoothstep(1.0, 0.25, y)), d = length(vec2(dx, (y - 0.38) * 1.25)), da = (1.0 - smoothstep(0.26, 0.36, d)) * -vWs.z;   // (a drop of it: a small amber bead with a tail, lit at its foot)
          if (da < 0.02) discard; gl_FragColor = vec4(mix(vec3(0.5, 0.29, 0.07), vec3(0.95, 0.74, 0.36), 1.0 - smoothstep(0.0, 0.2, length(vec2(dx + 0.08, (y - 0.3) * 1.25)))), da); return; }
        float x = vC.x + 0.32 * y * sin(y * 4.2 + s * 6.0 + vWs.w) + 0.18 * (n(vec2(y * 3.0 + s * 9.0, vWs.w * 0.6)) - 0.5);
        float sheet = step(vWs.x, -0.001); float wd = mix(mix(0.16, 0.6, y), mix(0.5, 0.95, y), sheet), a = pow(1.0 - smoothstep(0.0, wd, abs(x)), 1.6) * smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(mix(0.45, 0.3, sheet), mix(1.0, 0.85, sheet), y));
        a *= 0.45 + 0.55 * n(vec2(x * 3.0 + s * 5.0, y * 5.0 - vWs.w * 0.9));
        gl_FragColor = vec4(uCol, a * vWs.z); if (gl_FragColor.a < 0.004) discard; }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.material.userData.noPs1 = true; noOutline.add(m); return m;
})();
const W20_CHIN = [0.0, 0.092];   // (her chin in her head's space: y, z)
const W20_SRC = [() => [R.head, 0, 0.2, 0, 0.1], () => [R.spine, 0, 0.3, -0.1, 0.1], () => [R.armL.sh, 0, 0.02, 0, 0.06], () => [R.armR.sh, 0, 0.02, 0, 0.06], () => [R.armL.sh, 0, -0.16, 0, 0.06], () => [R.armR.sh, 0, -0.16, 0, 0.06],
  () => [R.armL.el, 0, -0.14, 0, 0.05], () => [R.armR.el, 0, -0.14, 0, 0.05]], _w20v = new V(), _w20h = new V(), _w20n = new V(), _w20S = { t: null, D: new Float32Array(8), F: new Float32Array(8), S: new Float32Array(8) };
function wear20Frame(tt) {
  if (!WEAR20) return;
  const t = typeof window.__wearT === "number" ? window.__wearT : tt, Z = wear20At(t);
  W20U.uW20W.value = Z.W || 0;
  { const wh = Z.Wh || 0, bx = typeof BURN_X !== "undefined" && BURN_X > 0, te = escapeAt !== null ? Math.min(t, escapeAt) : t;   // (her left arm after the deluge: worse by the second; through face20's close-up, visibly)
    W20U.uW20Y.value = sm(2.5, 15, wh);
    W20U.uW20X.value = wh <= 0 ? 0 : bx ? 0.3 * sm(0.3, 1, wh) + 0.7 * sm(T_EVS1 - BURN_X, T_EVS1, te) : sm(0.5, 3, wh); }
  W20U.uW20A.value.set(Z.D[0], Z.D[1], Z.D[2], Z.D[3]); W20U.uW20B.value.set(Z.D[4], Z.D[5], Z.D[6], Z.D[7]);
  W20U.uW20F.value.set(Z.F[0], Z.F[1], Z.F[2], Z.F[3]); W20U.uW20G.value.set(Z.F[4], Z.F[5], Z.F[6], Z.F[7]);
  { const te = escapeAt !== null ? Math.min(t, escapeAt) : t;   // the pool on her legs: a dose for as long as she has stood in it, and how high it has stood
    W20U.uW20P.value.set(te < T_SPLASH ? 0 : clamp(0.12 * sm(T_SPLASH, T_SPLASH + 2, te) + 0.5 * sm(T_SPLASH + 2, T_CLENCH, te) + 0.38 * sm(T_CLENCH, T_STILL, te), 0, 1),
      -0.8 + 0.28 * sm(T_SPLASH, T_CLENCH, te) + 0.22 * sm(T_CLENCH, T_FLOOD + 1.5, te), 1 - sm(T_SUB - 1.0, T_SUB - 0.2, te), tt); W20U.uW20Pl.value.set(0, 0, 0, 10); }   // (z: the scum collar's gain: gone as the flood closes over her, qa19 #43: it capped her head from under the surface)
  let any = 0; for (let z = 0; z < 8; z++) any = Math.max(any, Z.S[z]);
  const on = char.visible && escapeAt === null && tt > T_FALL && tt < T_SUB; w20Steam.visible = on; if (!on) return;
  const P = w20Steam.geometry.attributes.position.array, A = w20Steam.geometry.attributes.aW.array;
  for (let k = W20_NZW; k < W20_NPW; k++) for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3; P[o] = P[o + 1] = P[o + 2] = PARK_Y; A[(k * 4 + j) * 4 + 2] = 0; }   // (the waterline's: wear20Pool places them)
  const w20ShK = sm(0.8, 1.6, Z.Wh || 0) * (1 - sm(9, 14, Z.Wh || 0)); let w20Sh = 0;
  const w20Py = poolYAt(tt), w20End = 1 - sm(T_FLOOD + 0.5, T_SUB - 0.3, tt); let w20Under = false;   // (the steam ends with the flood: none once she is under)
  for (let k = 0; k < W20_NZW; k++) { const per = 2.2 + 1.4 * hash(k, 201), tc = (tt + hash(k, 202) * 7) / per, cyc = Math.floor(tc), ph = tc - cyc, tb = tt - ph * per;
    const Sb = wear20At(tb, _w20S).S; let tot = 0; for (let z = 0; z < 8; z++) tot += Sb[z];
    let zi = -1, al = 0; if (tot > 0.01) { let pick = hash(k * 31 + cyc, 203) * tot; for (let z = 0; z < 8; z++) { pick -= Sb[z]; if (pick <= 0) { zi = z; break; } } if (zi < 0) zi = 7; al = Sb[zi] * Math.min(1, Z.S[zi] * 3 + 0.4); }
    if (w20ShK > 0.05 && k < 6 && k % 2 === 0) { zi = [6, 2, 7][k / 2]; al = Math.min(1, Z.S[zi]); }
    else if (w20ShK > 0.05 && (k === 1 || k === 3)) { zi = k === 1 ? 7 : 6; al = Math.min(1, Z.S[zi]); }   // (and two thin wisps off her forearms themselves)   // (three of them are hers after the deluge: her left forearm, shoulder, upper arm)
    for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3, q = (k * 4 + j) * 4;
      if (zi < 0 || al < 0.01 || (LOOK.ps1 && k % 2)) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; A[q + 2] = 0; continue; }   // (PS1: half as many)
      if (j === 0) { const [b, x, y, z, r] = W20_SRC[zi](), an = hash(k * 17 + cyc, 204) * 6.283; _w20v.set(x + Math.cos(an) * r, y, z + Math.sin(an) * r); b.localToWorld(_w20v); w20Under = _w20v.y < w20Py + 0.03; _w20v.y += 0.03 + 0.1 * ph; }
      if (w20Under) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; A[q + 2] = 0; continue; }   // (nothing steams under the acid)
      if (j === 0) { w20Sh = 0; if (w20ShK > 0.05 && (zi === 2 || zi === 6 || zi === 7) && k % 2 === 0) {   // (off her left shoulder and arm after the deluge: soft sheets of it, thinned where they would cross her face)
          _w20h.set(0, 0.1, 0.05); R.head.localToWorld(_w20h).project(cam); _w20n.copy(_w20v).project(cam);
          w20Sh = w20ShK * (_w20n.z < _w20h.z + 0.002 ? 0.3 + 0.7 * sm(0.1, 0.3, Math.abs(_w20n.x - _w20h.x)) : 1); } }
      if (w20Sh > 0) { P[o] = _w20v.x; P[o + 1] = _w20v.y; P[o + 2] = _w20v.z; A[q] = -(0.01 + hash(k, 205) + cyc * 0.37); A[q + 1] = 0.15 + 0.07 * ph; A[q + 2] = 0.42 * w20End * w20Sh * Math.min(1, al) * sm(0, 0.2, ph) * (1 - sm(0.6, 1, ph)); A[q + 3] = tt; continue; }
      P[o] = _w20v.x; P[o + 1] = _w20v.y; P[o + 2] = _w20v.z;
      A[q] = hash(k, 205) + cyc * 0.37; A[q + 1] = 0.08 + 0.12 * ph + 0.04 * hash(k, 206); A[q + 2] = (LOOK.ps1 ? 0.2 : 0.27) * w20End * al * sm(0, 0.2, ph) * (1 - sm(0.55, 1, ph)); A[q + 3] = tt; } }
  { // drops off her chin after the deluge, for as long as it runs off her (some 8 s), and only near the lens: farther off they would be specks
    _w20v.set(0, W20_CHIN[0], W20_CHIN[1]); R.head.localToWorld(_w20v); const cx = _w20v.x, cy = _w20v.y, cz = _w20v.z, dc = cam.position.distanceTo(_w20v);
    const dk = (Z.W || 0) * sm(0.4, 1.2, Z.Wh || 0) * (1 - sm(5, 9, Z.Wh || 0)) * (1 - sm(1.3, 2.0, dc)) * (cy > w20Py + 0.05 ? 1 : 0);
    for (let k = W20_NPW; k < W20_NDR; k++) { const per = 1.5 + 0.7 * hash(k, 221), tc = (tt + hash(k, 222) * 3) / per, cyc = Math.floor(tc), ph = tc - cyc, tf = Math.max(0, ph - 0.5) * per, fall = 1.6 * tf * tf;   // (thick stuff: it hangs, then falls slowly)
      const ox = (hash(k * 13 + cyc, 223) - 0.5) * 0.03, a = dk * sm(0, 0.25, ph) * (1 - sm(0.16, 0.3, fall));
      for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3, q = (k * 4 + j) * 4; if (a < 0.02) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; A[q + 2] = 0; continue; }
        P[o] = cx + ox; P[o + 1] = cy - 0.014 * sm(0, 0.5, ph) - fall; P[o + 2] = cz; A[q] = 0; A[q + 1] = 0.011 + 0.007 * sm(0, 0.5, ph) + 0.004 * sm(0, 0.03, fall);   /* (at 0.8 m the doubled drops were gold marbles) */ A[q + 2] = -a; A[q + 3] = tt; } }
    { const k = W20_NDR, per = 2.8, tc = (tt + 1.1) / per, ph = tc - Math.floor(tc), hy = w20Steam.material.uniforms.uWH.value.y;   // (one long string of it: it stretches from her chin, thins, snaps; its bead falls)
      const snap = ph > 0.7, u = Math.min(1, ph / 0.7), len = 0.012 + 0.11 * u * u, tf = Math.max(0, ph - 0.7) * per, fall = 1.6 * tf * tf, a = dk * (snap ? 1 - sm(0.16, 0.3, fall) : sm(0, 0.08, ph));
      for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3, q = (k * 4 + j) * 4; if (a < 0.02) { P[o] = P[o + 1] = P[o + 2] = PARK_Y; A[q + 2] = 0; continue; }
        P[o] = cx + 0.008; P[o + 2] = cz; A[q + 2] = -a; A[q + 3] = tt;
        if (snap) { P[o + 1] = cy - 0.122 - fall - 0.012; A[q] = 0; A[q + 1] = 0.018; } else { P[o + 1] = cy - len; A[q] = 1; A[q + 1] = len / hy; } } } }
  w20Steam.geometry.attributes.position.needsUpdate = true; w20Steam.geometry.attributes.aW.needsUpdate = true;
}
/* (12d2 boldStoFrame, once the lens is placed and her waterline circles are known) the acid's surface for her shader, and the steam where it
   touches her: a few wisps off the collar round her legs, until the flood. H: 12d2's circles (x, z, r, on), n of them; py the surface */
function wear20Pool(t, py, H, n) {
  if (!WEAR20) return;
  _w20v.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); const e = cam.matrixWorldInverse.elements;   // (the plane in view space: h = up . (V p) - up . (V (0, py, 0)))
  W20U.uW20Pl.value.set(_w20v.x, _w20v.y, _w20v.z, -(_w20v.x * (e[4] * py + e[12]) + _w20v.y * (e[5] * py + e[13]) + _w20v.z * (e[6] * py + e[14])));
  if (!w20Steam.visible || n <= 0) return;
  const P = w20Steam.geometry.attributes.position.array, A = w20Steam.geometry.attributes.aW.array, amp = sm(T_SPLASH + 0.5, T_SPLASH + 2.5, t) * (1 - sm(T_RISE, T_RISE + 1.5, t)); if (amp <= 0.01) return;
  for (let k = W20_NZW; k < W20_NPW; k++) { const per = 2.6 + 1.2 * hash(k, 211), tc = (t + hash(k, 212) * 7) / per, cyc = Math.floor(tc), ph = tc - cyc, c = H[Math.floor(hash(k * 7 + cyc, 213) * Math.min(n, 4))], an = hash(k * 17 + cyc, 214) * 6.283;
    const x = c.x + Math.cos(an) * c.z, y = py + 0.02 + 0.09 * ph, z = c.y + Math.sin(an) * c.z;
    for (let j = 0; j < 4; j++) { const o = (k * 4 + j) * 3, q = (k * 4 + j) * 4; P[o] = x; P[o + 1] = y; P[o + 2] = z;
      A[q] = hash(k, 205) + cyc * 0.37; A[q + 1] = 0.06 + 0.09 * ph + 0.03 * hash(k, 206); A[q + 2] = (LOOK.ps1 ? 0.12 : 0.2) * amp * sm(0, 0.2, ph) * (1 - sm(0.55, 1, ph)); A[q + 3] = t; } }
  w20Steam.geometry.attributes.position.needsUpdate = true; w20Steam.geometry.attributes.aW.needsUpdate = true;
}
window.__wear.w20 = { on: WEAR20, at: (t) => { const Z = wear20At(t, { t: null, D: new Float32Array(8), F: new Float32Array(8), S: new Float32Array(8) }); return { D: Array.from(Z.D), F: Array.from(Z.F), S: Array.from(Z.S) }; } };
