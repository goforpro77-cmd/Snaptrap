/* ---------- the earlier victims (round 11, session "horror11"): shapes inside the stomach's wall, seen only when it is lit from behind ----------
   Five earlier victims are embedded in the thin flesh of the stomach: three explorers, a caver and an animal, each contorted, reaching,
   faces turned up in a silent scream. They are not geometry: a layer on the stomach's material (stomachMat, 07a) reads a small painted
   atlas of their SILHOUETTES (clothed outlines and gear: a hat brim, a bedroll, a lantern, a rope coil, a helmet lamp; no anatomy, no gore)
   through each figure's own tangent frame on the wall's REST sphere (the mesh's uv is its rest latitude / longitude, so a figure rides the
   wall exactly as the flesh moves: embedded, never clipping, nothing to simulate). Unlit they are barely a darker blotch in the flesh; when the
   wall is lit from behind (HZ.glow: a pulse of the creature's own glow through the membrane, warm blood-orange, veins dark against it) they
   stand out as dark shapes with a soft scattered halo, like something pressed against a lamp-lit membrane from the far side.
   The beat (hzAt(t), pure in scene time, so seek-safe):
     hint     two faint glows sweep across the wall behind her while she pounds (the caver, the screamer) and after the stab (the hanged one,
              up in the dome) (HZ_WAVES): a shape there, then gone
     reveal   in the quiet after the stab the wall lights up from behind (tsto(T_STAB, 0.95 .. 1.5)) and holds: the shot of the wall and her
              face (14_camera "In the walls", "Bones (her face)"), the moan (03_audio FX.walls)
     clench   the glow sinks to a throb that swells with each crushing wave (stoPulse, 10b, read only); the figures slump a little as it heaves
     fade     as the acid rises they sink back into the dark (gone by T_STILL)
   Both model sets: the detailed one draws the atlas soft (blurred core + a wide halo); PS1 a 32 px-wide-per-figure nearest-filtered atlas,
   hard-edged and Bayer-dithered, so they read as blocky shadows. Cost: one texture lookup per figure that covers the fragment (bounded by
   a dot test first), on the stomach only. `window.__st.dbg.hz` exposes HZ / hzAt for tests (tools/hz_check.js). */
const HZ_N = 5, HZ_TW = LOOK.ps1 ? 32 : 192, HZ_TH = LOOK.ps1 ? 54 : 320, HZ_MW = 1.2, HZ_MH = 2.0;   // a tile: 1.2 x 2 m of wall
/* each figure's drawing, in metres in its own tile (x right, y up, origin the tile's centre). ctx helpers: L limb (a round-capped stroke
   through points, widths taper), B blob (ellipse), Pg polygon, H hole (cuts back out: a mouth, a lantern's glass), R ring */
const HZ_FIG = [
  (L, B, Pg, H, R) => {   // the screamer: spread against the wall, arms up clawing, head thrown back, her hat knocked off and hanging by its cord, a bedroll
    Pg([[-0.2, 0.46], [0.21, 0.47], [0.17, 0.02], [0.24, -0.3], [-0.26, -0.32], [-0.15, 0.0]]);                     // torso and the coat's tails
    L([[-0.24, 0.44], [0.27, 0.46]], 0.075);                                                                        // the bedroll across the shoulders
    L([[0.02, 0.44], [0.06, 0.56]], 0.08); B(0.08, 0.64, 0.095, 0.12, 0.4);                                          // neck, head turned up and aside
    L([[-0.05, 0.66], [-0.16, 0.74]], 0.012); B(-0.2, 0.78, 0.2, 0.032, -0.5); B(-0.18, 0.81, 0.08, 0.06, -0.5);   // the cord and the hat, brim and crown
    L([[-0.18, 0.43], [-0.36, 0.66], [-0.33, 0.92]], [0.08, 0.07, 0.06]); L([[0.19, 0.44], [0.38, 0.58], [0.5, 0.84]], [0.08, 0.07, 0.06]);
    for (const [hx, hy, a0] of [[-0.33, 0.92, 1.2], [0.5, 0.84, 0.9]]) for (let k = 0; k < 4; k++) { const a = a0 + (k - 1.5) * 0.32; L([[hx, hy], [hx + 0.07 * Math.cos(a), hy + 0.08 * Math.sin(a)], [hx + 0.1 * Math.cos(a + 0.35), hy + 0.12 * Math.sin(a + 0.3)]], 0.018); }
    L([[-0.09, -0.08], [-0.21, -0.46], [-0.18, -0.86]], [0.11, 0.09, 0.08]); B(-0.2, -0.9, 0.08, 0.04, 0.1);
    L([[0.09, -0.08], [0.25, -0.4], [0.15, -0.78]], [0.11, 0.09, 0.08]); B(0.17, -0.82, 0.08, 0.04, -0.2);
    H(0.1, 0.59, 0.028, 0.045, 0.4, 1); H(0.04, 0.67, 0.016, 0.012, 0.4, 0.55); H(0.12, 0.69, 0.016, 0.012, 0.4, 0.55);   // the open mouth, the eyes
    L([[-0.17, 0.44], [0.14, 0.03]], 0.014, 0.5); },                                                                 // the pack strap (a lighter line)
  (L, B, Pg, H, R) => {   // the hanged: caught upside down by one leg, arms dangling, a lantern still in one hand
    L([[0.02, 0.2], [0.05, 0.6], [0.03, 0.95]], [0.1, 0.085, 0.075]); L([[-0.06, 0.2], [-0.27, 0.46], [-0.12, 0.64]], [0.1, 0.085, 0.075]);
    B(0, 0.17, 0.15, 0.1, 0); Pg([[-0.17, 0.2], [0.17, 0.22], [0.27, -0.3], [-0.27, -0.3]]);
    L([[0.0, -0.26], [0.02, -0.34]], 0.08); B(0.02, -0.43, 0.1, 0.12, 0.1);
    L([[-0.18, -0.22], [-0.26, -0.55], [-0.23, -0.86]], [0.075, 0.065, 0.055]); L([[0.18, -0.22], [0.3, -0.5], [0.36, -0.72]], [0.075, 0.065, 0.055]);
    for (let k = 0; k < 4; k++) { const a = -1.6 + (k - 1.5) * 0.3; L([[-0.23, -0.86], [-0.23 + 0.09 * Math.cos(a), -0.86 + 0.09 * Math.sin(a)]], 0.018); }
    L([[0.36, -0.72], [0.36, -0.79]], 0.012); Pg([[0.31, -0.8], [0.41, -0.8], [0.42, -0.96], [0.3, -0.96]]); Pg([[0.33, -0.79], [0.39, -0.79], [0.36, -0.75]]);   // the lantern
    H(0.36, -0.88, 0.03, 0.05, 0, 0.75);                                                                             // its glass
    H(0.04, -0.49, 0.026, 0.04, 0.1, 1); H(-0.01, -0.4, 0.015, 0.011, 0.1, 0.55); H(0.07, -0.4, 0.015, 0.011, 0.1, 0.55); },
  (L, B, Pg, H, R) => {   // a long-necked, frilled grazer, twisted round on itself, jaws wide
    B(0, -0.05, 0.36, 0.14, 0.35);
    L([[0.27, 0.07], [0.36, 0.34], [0.2, 0.56]], [0.1, 0.08, 0.07]); B(0.06, 0.62, 0.13, 0.055, 0.45); B(0.12, 0.52, 0.11, 0.035, -0.35);   // neck, the jaws
    H(0.1, 0.575, 0.06, 0.018, 0.05, 1);
    for (let k = 0; k < 6; k++) { const a = 0.6 + k * 0.38; L([[0.2, 0.58], [0.2 + 0.15 * Math.cos(a), 0.58 + 0.15 * Math.sin(a)]], [0.03, 0.01]); }   // the frill
    for (const [x0, y0, x1, y1, x2, y2] of [[0.22, -0.02, 0.38, -0.32, 0.5, -0.5], [0.12, -0.12, 0.08, -0.45, 0.2, -0.7], [-0.2, -0.12, -0.38, -0.36, -0.3, -0.62], [-0.28, 0.02, -0.5, 0.2, -0.56, 0.45]]) {
      L([[x0, y0], [x1, y1], [x2, y2]], [0.08, 0.06, 0.045]); for (let k = 0; k < 3; k++) L([[x2, y2], [x2 + 0.05 * Math.cos(k - 1 + Math.atan2(y2 - y1, x2 - x1)), y2 + 0.05 * Math.sin(k - 1 + Math.atan2(y2 - y1, x2 - x1))]], 0.015); }
    L([[-0.32, -0.12], [-0.5, -0.32], [-0.45, -0.62], [-0.26, -0.8]], [0.08, 0.06, 0.04, 0.02]); },
  (L, B, Pg, H, R) => {   // the curled one: knees to chest, arms over the head, a rope coil on the shoulder, a pick beside
    B(0, 0, 0.21, 0.3, -0.3); L([[0.05, -0.16], [0.26, 0.1]], 0.12); L([[0.26, 0.1], [0.19, -0.3]], 0.09); B(0.22, -0.34, 0.08, 0.035, 0.2);
    L([[0.02, 0.24], [0.1, 0.3]], 0.08); B(0.14, 0.36, 0.1, 0.12, -0.5);
    L([[-0.06, 0.22], [0.08, 0.52], [0.26, 0.44]], [0.075, 0.065, 0.055]); L([[0.08, 0.18], [0.3, 0.3], [0.3, 0.52]], [0.075, 0.065, 0.055]);
    R(-0.18, 0.14, 0.14, 0.035); R(-0.18, 0.14, 0.1, 0.03);
    L([[-0.42, -0.55], [-0.27, 0.32]], 0.03); L([[-0.42, 0.25], [-0.3, 0.33], [-0.12, 0.36]], [0.04, 0.035, 0.015]);
    H(0.19, 0.31, 0.03, 0.04, -0.5, 1); },
  (L, B, Pg, H, R) => {   // the caver: reaching out across the wall, the other hand clawing at the helmet, a canteen on the hip
    Pg([[-0.14, 0.46], [0.17, 0.44], [0.16, -0.02], [-0.1, -0.04]]); L([[0.0, 0.44], [-0.02, 0.56]], 0.08); B(-0.02, 0.66, 0.1, 0.12, -0.2);
    B(0.0, 0.73, 0.13, 0.08, -0.2); L([[-0.14, 0.7], [0.15, 0.78]], 0.02); Pg([[-0.14, 0.72], [-0.2, 0.74], [-0.2, 0.68], [-0.14, 0.67]]);   // helmet, brim, lamp
    L([[-0.1, 0.43], [-0.34, 0.54], [-0.56, 0.62]], [0.075, 0.065, 0.055]);
    for (let k = 0; k < 4; k++) { const a = Math.PI + 0.3 + (k - 1.5) * 0.32; L([[-0.56, 0.62], [-0.56 + 0.1 * Math.cos(a), 0.62 + 0.1 * Math.sin(a)]], 0.018); }
    L([[0.14, 0.42], [0.24, 0.6], [0.08, 0.7]], [0.075, 0.065, 0.055]);
    B(0.2, -0.04, 0.06, 0.06, 0); L([[0.15, 0.42], [0.2, -0.02]], 0.012, 0.5);
    L([[-0.06, -0.04], [-0.2, -0.42], [-0.05, -0.8]], [0.11, 0.09, 0.08]); L([[0.1, -0.04], [0.12, -0.5], [0.3, -0.62]], [0.11, 0.09, 0.08]);
    H(-0.07, 0.61, 0.026, 0.045, -0.2, 1); H(-0.06, 0.68, 0.015, 0.011, -0.2, 0.55); H(0.03, 0.69, 0.015, 0.011, -0.2, 0.55); },
];
/* where they are: a point on the rest ellipsoid (the stomach's frame, world axes: the mesh has no rotation; unit-sphere direction), its
   size (1 = a tile 1.2 x 2 m), the tile's roll on the wall (rad; 0 = upright), mirror. The screamer is where her eyes go in the quiet
   (her head's forward axis meets the wall at ~(-0.52, 0.35, -0.78) at tsto(T_STAB, 1.5)); the caver beside it behind her in the clench's
   shots; the hanged one up in the dome behind her head in the face shots; the grazer and the curled one round the far side. */
const HZ_AT = [[[-0.56, 0.12, -0.82], 0.95, 0.08, 1], [[0.1, 0.84, -0.55], 0.8, 0.25, 1], [[0.74, 0.12, 0.66], 0.85, -0.5, 1], [[0.28, -0.12, -0.95], 0.72, 0.3, -1], [[-0.9, 0.26, -0.32], 0.85, -0.12, 1]];
const HZ = { glow: 0, sil: 0, tex: null, U: null };
HZ.tex = (() => {
  const W = 192 * HZ_N, H = 320, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = "#fff"; g.lineCap = g.lineJoin = "round";
  HZ_FIG.forEach((draw, i) => {
    g.setTransform(192 / HZ_MW, 0, 0, -H / HZ_MH, i * 192 + 96, H / 2);
    const L = (pts, w, a = 1) => { const ws = Array.isArray(w) ? w : [w];
        for (let k = 0; k + 1 < pts.length; k++) { g.globalAlpha = 1; g.globalCompositeOperation = a < 1 ? "destination-out" : "source-over"; if (a < 1) g.globalAlpha = a;
          g.lineWidth = ws[Math.min(k, ws.length - 1)]; g.beginPath(); g.moveTo(...pts[k]); g.lineTo(...pts[k + 1]); g.stroke(); }
        g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; },
      B = (x, y, rx, ry, rot) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); },
      Pg = (pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fill(); },
      Ho = (x, y, rx, ry, rot, a) => { g.globalCompositeOperation = "destination-out"; g.globalAlpha = a; B(x, y, rx, ry, rot); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; },
      Ri = (x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
    g.save(); g.beginPath(); g.rect(-HZ_MW / 2 + 0.01, -HZ_MH / 2 + 0.01, HZ_MW - 0.02, HZ_MH - 0.02); g.clip(); draw(L, B, Pg, Ho, Ri); g.restore();
  });
  g.setTransform(1, 0, 0, 1, 0, 0);
  // the holes were cut to transparent: flatten onto black, then a soft core (R) and a wide scattered halo (G)
  const flat = document.createElement("canvas"); flat.width = W; flat.height = H; const f = flat.getContext("2d"); f.fillStyle = "#000"; f.fillRect(0, 0, W, H); f.drawImage(cv, 0, 0);
  const blur = (px) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, W, H); x.filter = `blur(${px}px)`; x.drawImage(flat, 0, 0); return x.getImageData(0, 0, W, H).data; };
  const core = blur(1.6), halo = blur(11);
  const tw = HZ_TW * HZ_N, th = HZ_TH, out = document.createElement("canvas"); out.width = tw; out.height = th; const o = out.getContext("2d");
  const id = o.createImageData(W, H); for (let i = 0; i < W * H; i++) { id.data[i * 4] = core[i * 4]; id.data[i * 4 + 1] = halo[i * 4]; id.data[i * 4 + 2] = 0; id.data[i * 4 + 3] = 255; }
  const full = document.createElement("canvas"); full.width = W; full.height = H; full.getContext("2d").putImageData(id, 0, 0);
  o.imageSmoothingEnabled = true; o.drawImage(full, 0, 0, tw, th);
  const tx = new THREE.CanvasTexture(out); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; tx.generateMipmaps = false;
  tx.minFilter = tx.magFilter = LOOK.ps1 ? THREE.NearestFilter : THREE.LinearFilter; return tx;
})();
/* the figures' frames on the rest ellipsoid (in metres, the stomach's frame): centre C, across T / up B scaled to 1 / tile size */
HZ.U = (() => {
  const C = [], T = [], B = [], up0 = new V(0, 1, 0);
  for (const [d, s, roll, mir] of HZ_AT) {
    const n = new V(...d).normalize(), c = n.clone().multiply(STO_R), N = n.clone().divide(STO_R).normalize();
    let b = up0.clone().addScaledVector(N, -up0.dot(N)); if (b.lengthSq() < 1e-4) b.set(1, 0, 0).addScaledVector(N, -N.x); b.normalize();
    let tt = new V().crossVectors(N, b).normalize();                                  // seen from inside (looking along -N), +T is to the right
    const cr = Math.cos(roll), sr = Math.sin(roll), t2 = tt.clone().multiplyScalar(cr).addScaledVector(b, sr), b2 = b.clone().multiplyScalar(cr).addScaledVector(tt, -sr);
    C.push(c); T.push(t2.multiplyScalar(mir / (HZ_MW * s))); B.push(b2.multiplyScalar(1 / (HZ_MH * s)));
  }
  return { uHzTex: { value: HZ.tex }, uHzC: { value: C }, uHzT: { value: T }, uHzB: { value: B }, uHzR: { value: STO_R.clone() },
    uHzGlow: { value: 0 }, uHzSil: { value: 0 }, uHzSlump: { value: 0 }, uHzWave: { value: new THREE.Vector4(0, 1, 0, 0) }, uHzWW: { value: 0.9 },
    uHzSpot: { value: new V(-0.7, 0.2, -0.65).normalize() }, uHzCol: { value: new THREE.Color(0xff4a1c) } };
})();
const HZ_GLSL = `
uniform sampler2D uHzTex; uniform vec3 uHzC[${HZ_N}]; uniform vec3 uHzT[${HZ_N}]; uniform vec3 uHzB[${HZ_N}]; uniform vec3 uHzR;
uniform float uHzGlow; uniform float uHzSil; uniform float uHzSlump; uniform vec4 uHzWave; uniform float uHzWW; uniform vec3 uHzSpot; uniform vec3 uHzCol;
varying vec2 vHzUv;
float hzBayer(vec2 f) { vec2 q = mod(floor(f), 2.0); return (q.x + 2.0 * q.y == 0.0 ? 0.125 : q.x + 2.0 * q.y == 1.0 ? 0.625 : q.x + 2.0 * q.y == 2.0 ? 0.875 : 0.375); }
`;
const HZ_FRAG = `
  if (uHzSil > 0.001) {
    float hph = vHzUv.x * 6.2831853, hth = (1.0 - vHzUv.y) * 3.14159265;
    vec3 hd = vec3(-cos(hph) * sin(hth), cos(hth), sin(hph) * sin(hth)), hp = hd * uHzR;
    vec2 hs = vec2(0.0);
    for (int i = 0; i < ${HZ_N}; i++) {
      vec3 q = hp - uHzC[i]; if (dot(q, q) > 1.6) continue;
      vec2 l = vec2(dot(q, uHzT[i]), dot(q, uHzB[i]) + uHzSlump) + 0.5;
      if (l.x < 0.01 || l.x > 0.99 || l.y < 0.01 || l.y > 0.99) continue;
      hs = max(hs, texture2D(uHzTex, vec2((float(i) + l.x) / ${HZ_N}.0, l.y)).rg);
    }
#ifdef HZ_PS1
    hs.x = step(hzBayer(gl_FragCoord.xy) * 0.6 + 0.2, hs.x); hs.y = floor(hs.y * 3.0 + hzBayer(gl_FragCoord.xy)) / 3.0;
#endif
    float hwv = uHzWave.w * smoothstep(uHzWW, 1.0, dot(hd, uHzWave.xyz) / max(length(hd), 1e-4));
    float hspot = 0.12 + 0.88 * smoothstep(0.3, 0.9, dot(hd, uHzSpot));
    float hvm = texture2D(uVein, vUv * uVeinRep).r;
    float hg = (uHzGlow * hspot + hwv) * (0.82 + 0.18 * uBeat) * (1.0 - 0.65 * hvm);
    vec3 htr = diffuseColor.rgb * uHzCol * 2.4;                                    // the light comes through the flesh: tinted by it, its grain kept
    float hcore = uHzSil * hs.x, hhalo = uHzSil * hs.y;
    diffuseColor.rgb *= 1.0 - hcore * (0.15 + 0.8 * min(1.0, hg * 2.0));
    diffuseColor.rgb *= 1.0 - 0.3 * min(1.0, uHzGlow) * (1.0 - hcore);
    totalEmissiveRadiance += htr * hg * (1.0 - 0.96 * hcore) * (1.0 - 0.6 * hhalo);
  }`;
function hzPatch(sh) {
  if (!sh.fragmentShader.includes("#include <emissivemap_fragment>")) return;
  Object.assign(sh.uniforms, HZ.U);
  sh.vertexShader = "varying vec2 vHzUv;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vHzUv = uv;");
  sh.fragmentShader = (LOOK.ps1 ? "#define HZ_PS1\n" : "") + HZ_GLSL + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>" + HZ_FRAG);
}
if (HZ_ON) { const d = Object.getOwnPropertyDescriptor(stomachMat, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(stomachMat, "customProgramCacheKey");   // wrap fleshify's composed hook, keep its setter (ps1 / 15_post, the X-ray wraps this in turn)
  Object.defineProperty(stomachMat, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { f(sh, r); hzPatch(sh); }; }, set: d.set });
  Object.defineProperty(stomachMat, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => f() + "|hz"; }, set: k.set });
  stomachMat.needsUpdate = true; }
/* the hints: [time, from (unit dir), to, peak]: a glow slides across behind a figure over ~0.9 s (classic seconds through tsto) */
const HZ_WAVES = [[tsto(T_POUND, 0.85), [-0.97, 0.3, -0.05], [-0.55, 0.1, -0.85], 0.9], [tsto(T_STAB, 0.45), [0.55, 0.8, -0.25], [-0.25, 0.75, -0.62], 0.9]];   // (aimed where the directed lens looks then: the caver and the screamer, then the hanged one)
const HZ_REV0 = tsto(T_STAB, 0.95), HZ_REV1 = tsto(T_STAB, 1.5), HZ_HOLD = tsto(T_STAB, 2.45), HZ_LOW = tsto(T_CLENCH, 0.6);
const _hzA = new V(), _hzB = new V();
/* pure in scene time: { glow, sil, slump, wave: [dir, cos width, strength] } */
function hzAt(t) {
  const o = { glow: 0, sil: 0, slump: 0, wx: 0, wy: 1, wz: 0, ww: 0.9, ws: 0 };
  if (t < T_FALL || t > T_STILL) return o;
  const fade = 1 - sm(tsto(T_RISE, 0.3), tsto(T_SUB, -0.15), t);
  o.sil = sm(T_FALL, T_SPLASH, t) * fade;
  const rev = sm(HZ_REV0, HZ_REV1, t), hold = 1 - 0.55 * sm(HZ_HOLD, HZ_LOW, t);
  let g = rev * hold;
  if (t > T_CLENCH) g += 0.35 * stoPulse(t, 0.5) * stoCrushEnv(t) * sm(T_CLENCH, HZ_LOW, t);   // the light through the wall swells with each wave
  o.glow = g * (1 - sm(T_RISE, tsto(T_RISE, 1.4), t));
  o.slump = -0.035 * sm(T_CLENCH, tsto(T_CLENCH, 2.2), t) - (t > T_CLENCH ? 0.012 * stoPulse(t, 0.5) * stoCrushEnv(t) : 0);
  for (const [t0, a, b, pk] of HZ_WAVES) { const u = (t - t0) / 0.9 / (t0 > T_STAB ? 1.29 : 1.5); if (u <= 0 || u >= 1) continue;
    _hzA.set(...a).normalize(); _hzB.set(...b).normalize(); _hzA.lerp(_hzB, u * u * (3 - 2 * u)).normalize();
    const e = Math.sin(Math.PI * u); o.wx = _hzA.x; o.wy = _hzA.y; o.wz = _hzA.z; o.ws = pk * e * e; o.ww = 0.8; }
  return o;
}
const HZ_LIGHTR = new THREE.Color(0xff3c1c);
/* per frame, after gutAnim and dreadLight (17_game): set the layer's uniforms; the chamber's light warms and drops toward the glow's red */
function hzFrame(t) {
  if (!HZ_ON) return;                                                            // ("Victims: off": v33.2's stomach exactly)
  const h = hzAt(t), U = HZ.U; HZ.glow = h.glow; HZ.sil = h.sil;
  U.uHzGlow.value = h.glow; U.uHzSil.value = h.sil; U.uHzSlump.value = h.slump; U.uHzWave.value.set(h.wx, h.wy, h.wz, h.ws); U.uHzWW.value = h.ww;
  if (!HZ.set || !gutLight.color.equals(HZ.set)) HZ.base = gutLight.color.clone();                    // whatever else set it (the VHS gels, 16b) is the base
  gutLight.color.copy(HZ.base).lerp(HZ_LIGHTR, 0.7 * Math.min(1, h.glow)); HZ.set = gutLight.color.clone();
  if (h.glow > 0) gutLight.intensity *= 1 - 0.3 * Math.min(1, h.glow);
}
