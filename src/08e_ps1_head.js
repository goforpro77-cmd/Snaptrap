/* ---------- the PS1 model set: head, ears, hair, hat, and the painted face ----------
   The head is a 10 x 8 deformed sphere with planar-mapped paint; the jaw is real (the chin rows hang on R.mouth). Eyes, brows,
   mouth and tears are small quads floating on the face whose UVs are swapped between painted tiles (p1FaceUpdate): the eyes pick a
   lid / pupil / gaze tile, the mouth a shape or viseme tile, straight from FACE through R.faceApply (11c's faceStep calls it). Brows ride the brow bones, ears the ear bones, so whatever poses those poses these. */
const p1HeadShape = (x, y, z) => {
  let px = x, py = y, pz = z;
  const m = Math.exp(-((y + 0.36) ** 2) / 0.05 - (x * x) / (FOPT.face === "4" ? 0.1 : 0.08)) * Math.pow(Math.max(0, z), 2);
  pz += (FOPT.face === "4" ? 0.34 : 0.27) * m; py += 0.02 * m;
  pz -= 0.1 * x * x * Math.max(0, z) * sm(-0.6, 0.2, y);
  const low = Math.max(0, -y); px *= 1 - 0.36 * Math.pow(low, 1.4) * (0.55 + 0.45 * Math.max(0, z));
  for (const s of [-1, 1]) px += s * 0.09 * Math.exp(-((y + 0.14) ** 2) / 0.05) * Math.pow(Math.max(0, s * x), 2) * Math.max(0, z + 0.3);
  if (z < 0) pz *= 1.05;
  return new V(px * 0.112, py * 0.114, pz * 0.108);
};
function p1FaceUpdate(FC, P, tt) {
  const F = P1.face; if (!F || !F.mesh) return;
  // the bones the detailed head would pose: the jaw drops, the brows ride their bones (the decals are skinned to them)
  R.mouth.rotation.set(0.34 * FC.jaw, 0, 0);
  R.brows.forEach((b) => { if (b.userData.p0 === undefined) b.userData.p0 = b.position.clone(); const s = b.userData.s, r = s < 0 ? FC.browL : FC.browR;
    b.rotation.set(0, 0, s * (0.1 + 0.55 * FC.browKnit - 0.6 * FC.browSad)); b.position.copy(b.userData.p0); b.position.y += 0.014 * (r - 0.25) - 0.003 * FC.browKnit; });
  if (!secIsMain(tt)) return;                                              // a prop caching another moment's pose: bones only, the tiles stay the frame's
  const gx = FC.eyeX || 0, gy = FC.eyeY || 0, squint = FC.squint || 0, jaw = FC.jaw || 0, vis = FC.viseme || "rest";
  const gz = (s) => (gy > 0.45 ? "U" : gy < -0.45 ? "D" : gx > 0.33 ? (s > 0 ? "R" : "L") : gx < -0.33 ? (s > 0 ? "L" : "R") : "C");   // tiles are painted for the +x eye; the other mirrors
  // round 20 (face20): every tile choice has a little hold on its threshold, and a tile once shown stays 0.07 s (a lid shutting or opening is
  // never held): at film size a value hovering on a threshold flickered the whole eye or mouth (a third of all tile changes lasted <= 3 frames)
  const hy = (v, th, on, m = 0.045) => v > th + (on ? -m : m);
  if (FACE20) F.eyes.forEach((e) => { const lid = 1 - (1 - (e.s < 0 ? FC.lidL : FC.lidR)) * (1 - (FC.blink || 0)), c = e.cur || "", wc = c === "eye_closed"; let k;
    const gh = gy > (e.gh === "U" ? 0.38 : 0.52) ? "U" : gy < (e.gh === "D" ? -0.38 : -0.52) ? "D" : gx > (e.gh === "P" ? 0.26 : 0.4) ? "P" : gx < (e.gh === "N" ? -0.26 : -0.4) ? "N" : "C"; e.gh = gh;
    const g = gh === "P" ? (e.s > 0 ? "R" : "L") : gh === "N" ? (e.s > 0 ? "L" : "R") : gh, g3 = g === "U" || g === "D" ? "C" : g, pd = e.pd = FC.pupil > (e.pd ? 0.57 : 0.67);
    if (hy(lid, 0.8, wc)) k = "closed"; else if (hy(lid, 0.52, wc || c.startsWith("eye_half"))) k = "half_n_" + g3; else if (hy(squint, 0.55, c.startsWith("eye_squint"))) k = "squint_n_" + g3;
    else k = (lid < (c.startsWith("eye_wide") ? 0.18 : 0.1) ? "wide_" : "open_") + (pd ? "d" : "n") + "_" + g;
    p1TileH(e, "eye_" + k, e.s < 0, tt, wc || k === "closed" ? 0 : 0.07); });
  else F.eyes.forEach((e) => { const lid = 1 - (1 - (e.s < 0 ? FC.lidL : FC.lidR)) * (1 - (FC.blink || 0)); let k;
    if (lid > 0.8) k = "closed";
    else { const g = gz(e.s), g3 = g === "U" || g === "D" ? "C" : g, pu = FC.pupil > 0.62 ? "d" : "n";
      if (lid > 0.52) k = "half_n_" + g3; else if (squint > 0.55) k = "squint_n_" + g3; else k = (lid < 0.14 ? "wide_" : "open_") + pu + "_" + g; }
    p1Tile(e, "eye_" + k, e.s < 0); });
  let mk = "rest";
  if (FACE20) { const c = F.mouth.cur || "", is = (n) => c === "mouth_" + n, pk = FC.pucker || 0;
    if (hy(FC.teeth, 0.5, is("snarl") || is("clench"), 0.06)) mk = hy(jaw, 0.45, is("snarl")) ? "snarl" : "clench"; else if (hy(jaw, 0.6, is("scream"))) mk = "scream";
    else if (vis !== "rest" && P1.rects["mouth_" + vis]) mk = vis === "A" && jaw < 0.12 ? "E" : vis;
    else if (hy(jaw, 0.22, is("A") || is("O") || is("scream"), 0.04)) mk = hy(pk, 0.4, is("O")) ? "O" : "A"; else if (hy(FC.snarl, 0.45, is("snarl"))) mk = "snarl"; else if (hy(pk, 0.5, is("U"))) mk = "U";
    else if (FC.mouthSmile > 0.3) mk = "smile"; else if (hy(-FC.mouthSmile, 0.3, is("frown"), 0.06)) mk = "frown"; else if (hy(jaw, 0.1, is("U"), 0.03)) mk = "U"; }
  else if (FC.teeth > 0.5) mk = jaw > 0.45 ? "snarl" : "clench"; else if (jaw > 0.6) mk = "scream";
  else if (vis !== "rest" && P1.rects["mouth_" + vis]) mk = vis === "A" && jaw < 0.12 ? "E" : vis;
  else if (jaw > 0.22) mk = (FC.pucker || 0) > 0.4 ? "O" : "A"; else if (FC.snarl > 0.45) mk = "snarl"; else if ((FC.pucker || 0) > 0.5) mk = "U";
  else if (FC.mouthSmile > 0.3) mk = "smile"; else if (FC.mouthSmile < -0.3) mk = "frown"; else if (jaw > 0.1) mk = "U";
  let mflip = false;
  if (FACE20) { const cur = F.mouth.cur, was = cur === "mouth_disgust" || cur === "mouth_sealed", dg = FC.disgust || 0;   // (round 20: disgust has its own mouths; thresholds with a little hold so a tile never chatters)
    if (dg > (was ? 0.36 : 0.5) && jaw < 0.56 && (FC.speak || 0) < 0.3) { mk = jaw > (cur === "mouth_sealed" ? 0.14 : 0.08) ? "disgust" : "sealed"; mflip = (FC.asym || 0) < 0; } }
  if (FACE20 && F.mouth.flip !== mflip) { F.mouth.flip = mflip; F.mouth.cur = ""; }
  if (FACE20) p1TileH(F.mouth, "mouth_" + mk, mflip, tt, (FC.speak || 0) > 0.3 ? 0.045 : 0.07); else p1Tile(F.mouth, "mouth_" + mk, mflip);
  F.tears.forEach((d) => p1Tile(d, FC.tear > 0.45 ? "tear" : "blank", d.s < 0));
  if (F.dirty) { F.mesh.geometry.attributes.uv.needsUpdate = true; F.dirty = false; }
}
if (LOOK.ps1) R.faceApply = p1FaceUpdate;                                  // faceStep (11c) calls it right after FACE is written
/* (round 20) the same, but a tile shown less than `hold` seconds of scene time ago stays (going back in time, or a jump, is never held) */
function p1TileH(d, name, flip, tt, hold) {
  if (d.cur === name) return; if (hold > 0 && d.cur && d.t0 !== undefined && tt >= d.t0 && tt - d.t0 < hold) return;
  d.t0 = tt; p1Tile(d, name, flip);
}
/* point a decal (a small grid of vertices with stored tile fractions) at an atlas rect */
function p1Tile(d, name, flip) {
  if (d.cur === name) return; d.cur = name;
  const r = P1.rects[name], uv = P1.face.mesh.geometry.attributes.uv;
  for (let i = 0; i < d.vi.length; i++) { const q = p1UV(r, flip ? 1 - d.fu[i] : d.fu[i], d.fv[i]); uv.setXY(d.vi[i], q[0], q[1]); }
  P1.face.dirty = true;
}

if (LOOK.ps1) {
  const C = P1C, TAU = Math.PI * 2, DEG = Math.PI / 180;
  const HCp = bpos(R.head).add(new V(0, 0.106, 0.008)), headW = [[R.head, 1]];
  const hp = (x, y, z, k = 1, off = 0) => { const d = new V(x, y, z).normalize(); return HCp.clone().add(p1HeadShape(d.x, d.y, d.z).multiplyScalar(k)).addScaledVector(d, off); };
  const sph = (th, ph) => new V(Math.sin(th * DEG) * Math.sin(ph * DEG), Math.cos(th * DEG), Math.sin(th * DEG) * Math.cos(ph * DEG));   // th from the crown, ph from the front toward +x
  /* the point of the face surface in front of planar (x, y) (metres from the head centre), lifted off it by `off` */
  const surf = (x, y, off = 0) => { const d = new V(x / 0.112, y / 0.114, 0); d.z = Math.sqrt(Math.max(0.02, 1 - d.x * d.x - d.y * d.y));
    for (let i = 0; i < 12; i++) { const p = p1HeadShape(d.x, d.y, d.z); d.x += (x - p.x) / 0.112 * 0.8; d.y += (y - p.y) / 0.114 * 0.8; d.z = Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, d.x * d.x + d.y * d.y))); d.normalize(); }
    return HCp.clone().add(p1HeadShape(d.x, d.y, d.z)).add(new V(d.x * 0.35, d.y * 0.35, 0.75).normalize().multiplyScalar(off)); };
  /* bones the detailed head chunk normally makes: reuse them when they are there (same names, same places), make them when not */
  const HB = (name, p) => { const b = mkBone(R.head, 0, 0, 0, name); b.position.copy(p.clone().sub(bpos(R.head))); return b; };
  if (!R.ears.length) for (const s of [-1, 1]) { const e = HB("ear", hp(s * 0.58, 0.74, -0.1, 1, -0.014)); e.userData.s = s; R.ears.push(e); }
  if (!R.hair.length) { R.hair.push(HB("bangs", hp(0, 0.62, 0.78)), HB("lockL", hp(-0.78, 0.25, 0.45)), HB("lockR", hp(0.78, 0.25, 0.45)), HB("nape", hp(0, 0.2, -0.95))); R.hair.forEach((h, i) => { h.userData.i = i; }); }
  const eyeDir = (s) => new V(s * 0.345, 0.12, 0.93).normalize(), eyeP = (s) => { const d = eyeDir(s); return hp(d.x, d.y, d.z); };
  if (!R.brows.length) for (const s of [-1, 1]) { const b = HB("brow", hp(s * 0.33, 0.37, 0.88, 1, 0.0025)); b.userData.s = s; R.brows.push(b); }
  if (!R.lids.length) for (const s of [-1, 1]) { const l = HB("lid", eyeP(s)); l.userData.rest = l.quaternion.clone(); l.userData.s = s; R.lids.push(l); }
  if (!R.pupils.length) for (const s of [-1, 1]) R.pupils.push(HB("pupil", eyeP(s)));
  if (!R.hatAnchor) { R.hatAnchor = joint(R.head, 0, 0.18, -0.016); R.hatAnchor.rotation.x = -0.26; R.hat = new THREE.Group(); R.hatAnchor.add(R.hat); }
  char.updateMatrixWorld(true);

  /* ================= painting: head ================= */
  const EX = eyeP(1).x - HCp.x, EY = eyeP(1).y - HCp.y, NOSE = hp(0, -0.25, 0.97).y - HCp.y, FW = 0.25, FH = 0.281, FTOP = 0.141;
  const faceUV = (p) => [0.5 + (p.x - HCp.x) / FW, (FTOP - (p.y - HCp.y)) / FH];
  p1Px("face", (fu, fv, px, py) => {
    const x = (fu - 0.5) * FW, y = FTOP - fv * FH, ax = Math.abs(x);
    const FO = FOPT.face, mz = FO === "4" ? 1.18 : 1;
    let cr = sm(1.15, 0.75, Math.hypot(x / (0.05 * mz), (y - NOSE + 0.022) / (0.046 * mz)));                                           // muzzle
    cr = Math.max(cr, sm(-0.04, -0.062, y) * sm(0.075, 0.045, ax), 0.75 * sm(1.1, 0.85, Math.hypot((ax - EX) / 0.03, (y - EY + 0.012) / 0.022)));   // lower face, pale under the eyes
    let c = p1mix(C.fur, C.cream, clamp(cr, 0, 1));
    if (y > EY + 0.04) for (const k of [0.012, 0.034]) if (Math.abs(ax - k * (1 - (y - 0.05) * 2)) < 0.0045) c = C.spot;  // forehead stripes
    for (const [cx, cy, r] of [[0.082, -0.016, 0.0062], [0.094, -0.04, 0.0055], [0.074, -0.052, 0.005]]) if (Math.hypot(ax - cx, y - cy) < r) c = C.spot;   // cheek spots
    { const t = clamp((EY - 0.018 - y) / 0.035, 0, 1), lx = EX + 0.03 + 0.012 * t; if (y < EY - 0.016 && y > EY - 0.055 && Math.abs(ax - lx) < 0.004) c = C.spot; }   // the line from the eye down the cheek
    for (const [dx, dy] of FO === "4" ? [[0.013, -0.013], [0.022, -0.015], [0.031, -0.017], [0.017, -0.021], [0.026, -0.024], [0.021, -0.03]] : [[0.014, -0.014], [0.024, -0.017], [0.019, -0.024]]) if (Math.hypot(ax - dx, y - NOSE - dy) < (FO === "4" ? 0.0032 : 0.0028)) c = p1mul(C.spot, 1.1);   // whisker dots
    if (FO !== "1") { const tt = clamp((EY - 0.022 - y) / (EY - 0.022 - NOSE + 0.01), 0, 1); if (y < EY - 0.02 && y > NOSE + 0.008 && Math.abs(ax - lerp(EX - 0.02, 0.019, tt)) < 0.0024 * (1 - 0.3 * tt)) c = p1mix(c, C.spot, 0.85); }   // (round 17) the serval's tear marks
    if (FO === "3") for (const [cx, cy] of [[0.006, 0.017], [0.013, 0.021], [0.028, 0.011], [0.034, 0.018], [0.041, 0.012]]) if (Math.hypot(ax - cx - (x > 0 ? 0.0015 : 0), y - NOSE - cy) < 0.0016) c = p1mix(c, p1h(0x8a4a24), 0.7);   // freckles
    const nk = FO === "4" ? 1.2 : 1;
    if (Math.abs(y - NOSE) < 0.0065 * nk && ax < 0.011 * nk * (1 - (NOSE + 0.0065 * nk - y) / (0.02 * nk)) + 0.001 && ax < 0.01 * nk) c = FO === "4" ? (y > NOSE + 0.003 ? p1h(0x7a4036) : p1h(0x4a2420)) : y > NOSE + 0.003 ? p1h(0x5a3024) : p1h(0x3a1c14);   // nose
    c = p1mul(c, 1 - 0.16 * sm(-0.075, -0.115, y) - 0.1 * sm(0.085, 0.12, ax));                                           // painted shade under the chin and round the cheeks
    return p1mul(c, 0.95 + 0.1 * p1n(px, py, 60));
  });
  p1Px("headBack", (fu, fv, x, y) => p1Fur(fu * 0.25, fv * 0.25, 0, 0, 7, x, y));
  /* hair: blonde strands running down from the crown, a band of shine, darker underneath */
  p1Px("hair", (fu, fv, x, y) => { const st = hash(x * 3.7, 61), st2 = hash(Math.floor(x / 2) * 1.3, 62); let c = p1mix(C.hair, C.hairD, 0.55 * (st < 0.3 ? 1 : 0) + 0.25 * sm(0.55, 1, fv));
    if (st2 > 0.55 && Math.abs(fv - 0.34 - 0.06 * hash(x, 63)) < 0.07) c = p1mix(c, C.hairL, 0.8); if (fv < 0.12) c = p1mix(c, C.hairD, 0.3); return p1mul(c, 0.95 + 0.08 * p1n(x, y, 64)); });
  p1Px("hairTip", (fu, fv, x, y) => { const st = hash(x * 5.1, 65); let c = p1mix(C.hair, C.hairD, 0.5 * (st < 0.33 ? 1 : 0) + 0.45 * sm(0.3, 1, fv)); if (st > 0.75 && fv < 0.4) c = p1mix(c, C.hairL, 0.6); return p1mul(c, 0.95 + 0.08 * p1n(x, y, 66)); });
  /* ears: inside pale with white tufts and an orange rim; the back black with the serval's white bar and an orange base */
  if (FOPT.ear !== "D") p1Px("earIn", (fu, fv, x, y) => { const k = Math.abs(fu - 0.5) * 2, v = 1 - fv, edge = earW(EARO, Math.min(0.985, v)) * 1.05 / (EARO.W * 1.05);   // (round 17: the round ear's inside, edged along its own outline)
    if (k > edge - 0.2 || v > 0.9) return k > edge - 0.08 || v > 0.7 ? p1mul(C.ink, 1.4) : p1mul(p1h(0x9a6a3e), 0.96 + 0.08 * p1n(x, y, 67));   // a matte tawny rim, dark at the edge
    let c = p1mix(p1h(0xf6e4d6), p1h(0xffc0a0), 0.5 * sm(edge - 0.45, edge - 0.2, k)); if (v < 0.5 && (((x * 5 + y * 3) % 11 === 0) || k < 0.16 + 0.24 * (0.5 - v))) c = p1h(0xffffff); if (v < 0.1) c = p1mul(c, 0.8); return c; });
  else p1Px("earIn", (fu, fv, x, y) => { const k = Math.abs(fu - 0.5) * 2, wEdge = fv * 0.9 + 0.12; if (fv < 0.12) return p1mul(C.spot, 0.8);
    if (k > wEdge - 0.26) return p1mul(fv < 0.45 ? C.spot : C.fur, 0.96 + 0.08 * p1n(x, y, 67));
    let c = p1h(0xf2d6c4); if (fv > 0.4 && ((x * 3 + y) % 5 === 0 || k < 0.14)) c = p1h(0xffffff); if (fv < 0.4) c = p1mul(c, 0.86); return c; });
  p1Px("earOut", (fu, fv, x, y) => { let c = p1mul(C.ink, 1.5); if (fv > 0.36 && fv < 0.6 - 0.1 * Math.abs(fu - 0.5)) c = p1h(0xf4ead8); if (fv > 0.8) c = C.fur; if (fv > 0.74 && fv <= 0.8 && (x & 1)) c = C.fur; return p1mul(c, 0.94 + 0.1 * p1n(x, y, 68)); });
  p1Px("tuft", (fu, fv, x, y) => p1mul(p1mix(C.cream, C.fur, sm(0.25, 0.8, fv)), fv > 0.86 ? 0.55 : 0.95 + 0.1 * p1n(x, y, 69)));
  /* hat: felt crown with a dark band and the goggle strap, a wide brim; goggles: brass rims, dark glass with a glint */
  p1Px("hatCrown", (fu, fv, x, y) => { let c = p1mul(C.felt, 0.9 + 0.16 * p1n(x, y, 70)); const h = P1.rects.hatCrown.h;
    if (fv > 0.74) { c = p1mul(C.leatherD, 0.95 + 0.2 * p1n(x, y, 71)); if (y === Math.round(h * 0.76)) c = p1mul(c, 1.5); }
    else if (fv > 0.36 && fv < 0.58) { c = p1mul(C.leather, 1.05); if ((y === Math.round(h * 0.38) || y === Math.round(h * 0.55)) && x % 3 !== 2) c = p1mix(c, C.lace, 0.5); }
    else if (fv < 0.2) c = p1mul(c, 1.1);
    if (Math.abs(fu - 0.5) > 0.47) c = p1mul(c, 0.86); return c; });
  p1Px("hatTop", (fu, fv, x, y) => { const r = Math.hypot(fu - 0.5, fv - 0.5); let c = p1mul(C.felt, 1.0 + 0.14 * p1n(x, y, 72)); if (Math.abs(fu - 0.5) < 0.07 && r < 0.4) c = p1mul(c, 0.7); if (r > 0.42) c = p1mul(c, 1.12); return c; });
  p1Px("brim", (fu, fv, x, y) => { const r = Math.hypot(fu - 0.5, fv - 0.5) * 2, a = Math.atan2(fv - 0.5, fu - 0.5); let c = p1mul(C.felt, 0.86 + 0.18 * p1n(x, y, 73) + 0.06 * Math.sin(a * 9 + r * 7));
    if (r > 0.93) c = p1mul(C.feltD, 1.0); else if (Math.abs(r - 0.86) < 0.016 && (Math.floor(a * 14) & 1)) c = p1mix(c, C.lace, 0.35); if (r < 0.56) c = p1mul(c, 0.72); return c; });
  p1Px("goggle", (fu, fv, x, y) => { const r = Math.hypot(fu - 0.5, fv - 0.5) * 2; if (r > 0.98) return p1mul(C.leatherD, 1.0); if (r > 0.68) return p1mul(C.brass, (fv < 0.4 ? 1.2 : 0.85));
    let c = p1h(0x24343a); if (fv + fu < 0.82) c = p1h(0x4a6a72); if (Math.hypot(fu - 0.36, fv - 0.34) < 0.1) c = p1h(0xe8f4f4); return c; });
  p1Px("brow", (fu, fv, x, y) => { if (FOPT.face === "3") return Math.abs(fv - 0.5 - 0.06 * fu) < 0.48 * (1 - 0.3 * fu) && fu > 0.03 && fu < 0.97 ? [...p1h(0x4a250c), 255] : [0, 0, 0, 0];   // (round 17, face 3: thick and level)
    if (FOPT.face === "2") { const mid = 0.75 - 0.9 * fu * (1 - fu) * 1.6; return Math.abs(fv - mid) < 0.3 * (1 - 0.5 * fu) && fu > 0.05 && fu < 0.97 ? [...p1h(0x50290e), 255] : [0, 0, 0, 0]; }   // (face 2: high arches)
    const h = 0.5 + 0.34 * (1 - fu) + 0.06, mid = 0.6 - 0.25 * fu + 0.5 * fu * fu * 0.4; return Math.abs(fv - mid) < h * 0.5 * (1 - 0.55 * fu) && fu > 0.04 && fu < 0.97 ? [...p1h(0x50290e), 255] : [0, 0, 0, 0]; });
  p1Px("tear", (fu, fv) => { const d = Math.hypot((fu - 0.5) * 1.5, fv - 0.62); return d < 0.3 || (fv < 0.6 && Math.abs(fu - 0.5) < 0.16 * fv + 0.06) ? (d < 0.14 ? [255, 255, 255, 255] : [150, 210, 240, 255]) : [0, 0, 0, 0]; });
  p1Px("blank", () => [0, 0, 0, 0]);
  /* eye tiles (32 x 24, painted for her +x eye: the outer corner and the liner's wing are on the right; the other eye mirrors the UVs) */
  const INK = [...p1h(0x160a06), 255], NO = [0, 0, 0, 0];
  for (const key of P1_EYES) {
    const [lid, pu, gzk] = key.split("_"), closed = key === "closed", open = lid === "wide" ? 1.14 : lid === "open" ? 0.94 : lid === "half" ? 0.56 : 0.66, lift = lid === "squint" ? 0.34 : lid === "half" ? 0.06 : 0;
    const gx = gzk === "L" ? -1 : gzk === "R" ? 1 : 0, gy = gzk === "U" ? 1 : gzk === "D" ? -1 : 0;
    const base = (t) => lerp(14.5, 9.5, t), top0 = (t) => base(t) - 7.6 * Math.sin(Math.PI * Math.pow(t, 0.85)), bot0 = (t) => base(t) + 6.2 * Math.sin(Math.PI * Math.pow(t, 1.1)) * (1 - 0.3 * t);
    p1Px("eye_" + key, (fu, fv, x, y) => {
      const t = (x - 3) / 25, X = x + 0.5, Y = y + 0.5;
      const wing = (() => { const wx = (X - 27.5) / 4, d = Math.abs((Y - 9.5) + wx * 4.2); return wx > -0.3 && wx < 1 && d < 1.5 - 0.7 * wx; })();
      if (closed) { if (t < -0.04 || t > 1.04) return wing ? INK : NO; const yc = base(t) + 3.6 * Math.sin(Math.PI * clamp(t, 0, 1)); if (Math.abs(Y - yc) < 1.25) return INK; if ((x === 20 || x === 24 || x === 15) && Y > yc && Y < yc + 3) return INK; return NO; }
      if (t < -0.05 || t > 1.05) return wing ? INK : NO;
      const tc = clamp(t, 0, 1), B = bot0(tc) - (bot0(tc) - top0(tc)) * lift, T = Math.max(1.2, B - (bot0(tc) - top0(tc)) * open * (1 - lift * 0.6));
      const linerW = 1.9 + 1.3 * sm(0.45, 0.95, tc);
      if (Y < T && Y >= T - linerW && T < B) return INK;
      if ((x === 22 || x === 26 || (FOPT.face === "2" && (x === 18 || x === 29))) && Y < T - linerW + 0.5 && Y > T - linerW - (FOPT.face === "2" ? 3.2 : 2.2)) return INK;                               // lashes
      if (wing) return INK;
      if (Y > B && Y <= B + 1.1 && tc > 0.3 && tc < 0.97) return [...p1h(0x5a3216), 255];
      if (Y < T || Y > B || t < 0 || t > 1) return NO;
      const cx = 15.8 + gx * 4.4, cy = (lid === "wide" ? 11.6 : 11.9) - gy * 2.7, ir = (lid === "wide" ? 5.5 : 6.3) * (FOPT.face === "2" ? 1.12 : 1), d = Math.hypot(X - cx, Y - cy);
      let c = Y < T + 1.6 ? p1h(0xc4bbb4) : p1h(0xf8f2e6);
      if (d < ir) { c = d > ir - 1.2 ? p1h(0x6a3a10) : Y > cy + 1 ? p1h(0xffc64a) : p1h(0xdb8a1c);
        const prx = pu === "d" ? 3.7 : 1.7, pry = pu === "d" ? 4.6 : 4.5; if (Math.hypot((X - cx) / prx, (Y - cy) / pry) < 1) c = p1h(0x0a0504);
        if (X >= cx - 4 && X < cx - 2 && Y >= cy - 4 && Y < cy - 2) c = [255, 255, 255]; if (FOPT.face === "2" && X >= cx + 1 && X < cx + 2.2 && Y >= cy - 4 && Y < cy - 2.8) c = [255, 255, 255]; if (Math.abs(X - cx - 2.5) < 0.6 && Math.abs(Y - cy - 2.5) < 0.6) c = [255, 255, 255]; }
      return [...c, 255];
    });
  }
  /* mouth tiles (32 x 24): lines and shapes drawn over the cream muzzle; everything else is cut out */
  { const segD = (X, Y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, h = clamp(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(X - x0 - dx * h, Y - y0 - dy * h); };
    const LINE = [...p1h(0x3a1c10), 255], DARK = [...p1h(0x3c0c10), 255], TONGUE = [...p1h(0xd2606a), 255], TOOTH = [248, 244, 232, 255], GUM = [...p1h(0xa84048), 255];
    const lines = (pts, th = 0.85) => (X, Y) => { const ax = 16 - Math.abs(X - 16); let d = segD(X, Y, 16, 2.5, 16, 7); for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segD(ax, Y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); return d < th ? LINE : NO; };
    const open = (cy, rx, ry, o = {}) => (X, Y) => { const ax = Math.abs(X - 16), e = Math.hypot(ax / rx, (Y - cy) / ry);
      if (e > 1) return segD(X, Y, 16, 2.5, 16, cy - ry) < 0.85 ? LINE : NO; if (e > 1 - 1.3 / Math.min(rx, ry)) return LINE;
      if (o.teeth) { const TO = FOPT.teeth;                               // (round 17: T1 one band with faint divisions, T2 small teeth at the lips with the mouth dark between, T3 the classic row)
        if (TO === "2" && Math.abs(Y - cy) < ry * 0.42) return DARK;
        if (TO === "1" || TO === "2") { if (Math.abs(Y - cy) < 0.6 || Math.floor(X) % 5 === 0) return [...p1h(0xd8d0c2), 255]; return TOOTH; }
        if (Math.abs(Y - cy) < 0.6 || Math.floor(X) % 3 === 0) return [...p1h(0xb8b0a0), 255]; if (o.fang && Math.abs(ax - o.fang) < 1.3 && Math.abs(Y - cy) < ry - 0.5) return TOOTH; return TOOTH; }
      const fW = FOPT.teeth === "0" ? 1.5 : FOPT.teeth === "2" ? 1.0 : 1.2, fL = FOPT.teeth === "2" ? 0.6 : 1;   // (round 17: slimmer, shorter canines)
      if (o.fu && FOPT.teeth !== "0") { const fu = Math.min(o.fu, rx * 0.46), yt = cy - ry * Math.sqrt(1 - (fu / rx) ** 2), q = (Y - yt) / ((o.fl || 4) * fL);   // (round 17: canines hang from the lip edge so they always show)
        if (q > -0.2 && q < 1 && Math.abs(ax - fu) < (fW + 0.3) * (1 - Math.max(q, 0))) return TOOTH; }
      else if (o.fu && Math.abs(ax - o.fu) < fW - (Y - (cy - ry)) * 0.32 && Y < cy - ry + (o.fl || 4) * fL) return TOOTH;            // upper fangs
      if (o.fd && Math.abs(ax - o.fd) < 1.2 - ((cy + ry) - Y) * 0.4 && Y > cy + ry - 3) return TOOTH;                           // lower fangs
      if (o.tg && Math.hypot(ax / (rx * 0.62), (Y - (cy + ry * 0.55)) / (ry * 0.42)) < 1) return TONGUE;
      return DARK; };
    const M = { rest: lines([[16, 7], [11.5, 9.6], [8, 8.2]]), smile: lines([[16, 7], [11, 10.2], [6.5, 6.4]]), frown: lines([[16, 7], [11.5, 8.2], [7.5, 11]]), M: lines([[16, 8.6], [9, 8.6]], 0.75),
      F: (X, Y) => (Math.abs(X - 16) < 4 && Y > 9 && Y < 11.5 ? TOOTH : lines([[16, 8.6], [9, 8.6]], 0.75)(X, Y)),
      A: open(12.5, 6.4, 5.4, { fu: 4.2, fl: 3.5, tg: 1 }), scream: open(13.6, 8.4, 9.4, { fu: 5.4, fl: 5, fd: 4, tg: 1 }), O: open(11.6, 3.7, 4.6, {}), U: open(10.4, 2.7, 2.8, {}),
      E: open(10.6, 8.4, 3.3, { teeth: 1 }), clench: (X, Y) => { const ax = Math.abs(X - 16), c = open(11 + 0.12 * ax, 9.4, 4.3, { teeth: 1 })(X, Y); return c; },
      snarl: (X, Y) => { const k = sm(20, 9, X), top = 9.2 - 4.2 * k, bot = 12.6 + 0.6 * k; if (X < 5.5 || X > 26.5) return NO; if (Y < top - 1 || Y > bot + 1) return segD(X, Y, 16, 2.5, 16, top) < 0.85 ? LINE : NO;
        if (Y < top || Y > bot || X < 6.5 || X > 25.5) return LINE; if (Y < top + 1.4 && k > 0.3) return GUM; if (Math.abs(X - 10.5) < 1.6 - (Y - top) * 0.24 && Y < top + 6.5) return TOOTH; if (FOPT.teeth === "2" && Math.abs(Y - (top + bot) / 2 - 0.8) < (bot - top) * 0.22) return DARK; if (Math.floor(X) % (FOPT.teeth === "0" || FOPT.teeth === "3" ? 3 : 5) === 0 || Math.abs(Y - (top + bot) / 2 - 0.8) < 0.55) return [...p1h(FOPT.teeth === "0" ? 0xb8b0a0 : 0xd8d0c2), 255]; return TOOTH; } };
    if (FACE20) {   // (round 20, face20) disgust: the nose wrinkled, the upper lip lifted off the gum and teeth on one side, the other side pressed and dragged down, the chin bunched; and the same with the lips sealed white-tight
      const WR = (X, Y) => segD(X, Y, 10.2, 1.0, 13.4, 3.8) < 0.75 || segD(X, Y, 21.8, 1.0, 18.6, 3.8) < 0.75 || segD(X, Y, 8.6, 3.4, 11.2, 5.4) < 0.6 || segD(X, Y, 23.4, 3.4, 20.8, 5.4) < 0.6;
      const CH = (X, Y) => segD(X, Y, 11, 16.2, 16, 14.4) < 0.7 || segD(X, Y, 16, 14.4, 21, 16.2) < 0.7;
      M.disgust = (X, Y) => { if (WR(X, Y)) return LINE;                         // an open, lopsided grimace: gum and teeth bared under the lifted side, the dark of the mouth under them, the corners dragged down
        const k = clamp((X - 5) / 22, 0, 1), top = 9.4 - 5.2 * sm(0.3, 0.85, k) * (1 - 0.5 * sm(0.85, 1, k)), bot = 13.2 + 3.4 * Math.sin(Math.PI * Math.pow(k, 0.9));
        if (X < 4.5 || X > 27.5 || Y < top - 1 || Y > bot + 1) return segD(X, Y, 16, 2.5, 16, 5.6) < 0.85 ? LINE : NO;
        if (Y < top || Y > bot || X < 5.5 || X > 26.5) return LINE; if (Y < top + 1.5 && k > 0.35) return GUM;
        if (Y < top + 4.6) return Math.abs(X - 20.5) < 1.7 - (Y - top - 1.5) * 0.3 || Math.floor(X) % 3 !== 0 ? TOOTH : [...p1h(0xb8b0a0), 255];
        if (Math.abs(X - 20.5) < 1.2 && Y < top + 6.4) return TOOTH; if (Y > bot - 2.2 && Math.abs(X - 15) < 5) return TONGUE; return DARK; };
      M.sealed = (X, Y) => { const ax = 16 - Math.abs(X - 16); if (WR(X, Y) || segD(X, Y, 16, 2.5, 16, 8.2) < 0.85) return LINE;
        if (Math.min(segD(ax, Y, 16, 9.0, 10.5, 9.3), segD(ax, Y, 10.5, 9.3, 6.0, 13.0)) < 1.05) return LINE; return CH(X, Y) ? LINE : NO; };
    }
    if (FOPT.face === "3") { const r0 = M.rest, sm1 = lines([[16, 7], [11.5, 9.9], [7, 7.2]]); M.rest = (X, Y) => (X > 16 ? sm1(X, Y) : r0(X, Y)); }   // (round 17, face 3: a lopsided half-grin at rest)
    for (const k of P1_MOUTHS) p1Px("mouth_" + k, (fu, fv, x, y) => M[k](x + 0.5, y + 0.5)); }

  /* ================= geometry: head ================= */
  const TH = [0, 26, 50, 72, 92, 111, 130, 152, 180], NC = 10, rf = P1.rects.face, rbk = P1.rects.headBack;
  { const jawW = (d) => { const j = sm(-0.5, -0.74, d.y) * sm(-0.15, 0.35, d.z); return [[R.head, 1 - j], [R.mouth, j]]; };
    const vert = (i, j) => { const d = sph(TH[i], (j % NC) * 36); return { p: HCp.clone().add(p1HeadShape(d.x, d.y, d.z)), w: jawW(d) }; };
    const emit = (a, b, c) => { const front = (a.p.z + b.p.z + c.p.z) / 3 - HCp.z > 0.004, uv = (v) => { const [u, w] = faceUV(v.p); return front ? p1UV(rf, u, w) : p1UV(rbk, 1 - u, w); };
      p1Tri("skin", "ps1", { ...a, uv: uv(a) }, { ...b, uv: uv(b) }, { ...c, uv: uv(c) }, HCp); };
    for (let i = 0; i < TH.length - 1; i++) for (let j = 0; j < NC; j++) { const a = vert(i, j), b = vert(i, j + 1), c = vert(i + 1, j + 1), d = vert(i + 1, j); if (i > 0) emit(a, b, c); if (i < TH.length - 2) emit(a, c, d); } }
  /* cheek tufts: two flat spikes each side */
  for (const s of [-1, 1]) for (const [y0, y1, len, dn] of [[-0.06, -0.3, 0.05, 0.012], [-0.3, -0.52, 0.04, 0.026]]) {
    const rt = P1.rects.tuft, a = hp(s * 0.86, y0, 0.44, 1, -0.003), b = hp(s * 0.8, y1, 0.42, 1, -0.003), mid = a.clone().add(b).multiplyScalar(0.5), sk = FOPT.hair === "0" ? 1 : 0.55, tip = mid.clone().add(new V(s * len * sk, (-dn - 0.012) * sk, -0.006));   // (round 17 hair options: short cheek tufts)
    p1Tri("skin", "ps1c", { p: a, uv: p1UV(rt, 0, 0), w: headW }, { p: b, uv: p1UV(rt, 1, 0), w: headW }, { p: tip, uv: p1UV(rt, 0.5, 1), w: headW }, HCp.clone().add(new V(0, 0, -0.1))); }
  /* ears: tall, cupped, five-sided; the rim leans forward of a recessed inside, the back is a shallow pyramid */
  R.ears.forEach((e) => { const s = e.userData.s, EO = EARO, em = new THREE.Matrix4().multiplyMatrices(e.matrixWorld, M4(0, 0, 0, EO.rot[0], s * EO.rot[1], s * EO.rot[2])), w = [[e, 1]];
    /* (round 17) the classic five-sided ear, or the chosen design's outline: broad at the base, round at the top (EARD / earW in 08b) */
    let O = [[-0.05, -0.012, 0.004], [-0.05, 0.075, 0.01], [0, 0.19, 0.002], [0.05, 0.075, 0.01], [0.05, -0.012, 0.004]], UW = 0.104, UH = 0.205;
    if (FOPT.ear !== "D") { const vs = [0, 0.3, 0.55, 0.75, 0.9, 1], H = EO.H * 1.05, side = (sg) => vs.map((v) => { const wv = earW(EO, Math.min(v, 0.985)) * 1.05; return [sg * wv, v * H - 0.012, 0.004 + 0.008 * Math.min(1, wv / EO.W) * (1 - v)]; });
      O = side(-1).concat(side(1).reverse().slice(1)); O[vs.length - 1] = [0, H - 0.012, 0.002]; O.splice(vs.length, 0); UW = EO.W * 2.1; UH = H + 0.001; }
    const NO = O.length, mid = new V(0, 0.07, -0.012).applyMatrix4(em);
    const wc = e.userData.cup ? [[e.userData.cup, 1]] : w;   // (round 17: the pale inside rides the cup bone, which shrinks it as the ear pins; a dark fan behind it shows instead)
    const mk = (q, r, ww = w, uvAt) => ({ p: new V(...q).applyMatrix4(em), uv: uvAt || p1UV(P1.rects[r], clamp(0.5 + q[0] / UW, 0, 1), clamp(1 - (q[1] + 0.012) / UH, 0, 1)), w: ww });
    const fans = [["earIn", -0.004], ["earOut", -0.03]]; if (e.userData.cup) fans.push(["earDark", -0.009]);
    for (const [r, cz] of fans) { const dk = r === "earDark", rr = dk ? "earOut" : r, ww = r === "earIn" ? wc : w, uvAt = dk ? p1UV(P1.rects.earOut, 0.5, 0.06) : null;
      const cv = mk([0, (FOPT.ear === "D" ? 0.06 : EO.H * 0.33), cz], rr, ww, uvAt), hint = cz > -0.01 ? new V(0, 0.07, -0.05).applyMatrix4(em) : new V(0, 0.07, 0.03).applyMatrix4(em);
      for (let i = 0; i < NO; i++) { if (i === NO - 1 && r !== "earOut") continue; const q0 = dk ? [O[i][0] * 0.92, O[i][1], cz] : O[i], q1 = dk ? [O[(i + 1) % NO][0] * 0.92, O[(i + 1) % NO][1], cz] : O[(i + 1) % NO];
        p1Tri("skin", "ps1", mk(q0, rr, ww, uvAt), mk(q1, rr, ww, uvAt), cv, hint); } }
    if (FOPT.ear === "C") { const rt = P1.rects.tuft; for (const [x0, ang] of [[-0.012, 0.35], [0.012, -0.35], [0, 0]]) {   // long pale tufts out of the cup
      const b0 = new V(x0 - 0.007, 0.0, 0.006), b1 = new V(x0 + 0.007, 0.0, 0.006), tp = new V(x0 - Math.sin(ang) * 0.07, 0.075, 0.02);
      p1Tri("skin", "ps1c", { p: b0.applyMatrix4(em), uv: p1UV(rt, 0, 0), w: wc }, { p: b1.applyMatrix4(em), uv: p1UV(rt, 1, 0), w: wc }, { p: tp.applyMatrix4(em), uv: p1UV(rt, 0.5, 0.5), w: wc }, new V(0, 0.04, -0.05).applyMatrix4(em)); } }
    void mid; });
  /* hair: a blonde bob. A cap over the skull (lower at the back), then chunky spikes: bangs, side locks, a flicked nape, each on its hair bone */
  { const [bangs, lockL, lockR, nape] = R.hair, HT = [0, 28, 55, 82, 106, 128], low = [2, 2, 3, 4, 5, 5, 5, 4, 3, 2], rh = P1.rects.hair, rt = P1.rects.hairTip;
    const hk = (th) => 1.085 + 0.07 * sm(50, 128, th), hv = (i, j) => { const d = sph(HT[i], j * 36); return { p: HCp.clone().add(p1HeadShape(d.x, d.y, d.z).multiplyScalar(hk(HT[i]))), uv: p1UV(rh, j / NC, HT[i] / 128), w: headW }; };
    for (let j = 0; j < NC; j++) { const j1 = j + 1, la = low[j], lb = low[j1 % NC];
      for (let i = 0; i < 5; i++) { const a = hv(i, j), b = hv(i, j1), c = hv(i + 1, j1), d = hv(i + 1, j);
        if (i + 1 <= la && i + 1 <= lb) { if (i > 0) p1Tri("skin", "ps1", a, b, c, HCp); p1Tri("skin", "ps1", a, c, d, HCp); }
        else if (i + 1 <= la) p1Tri("skin", "ps1", a, b, d, HCp); else if (i + 1 <= lb) p1Tri("skin", "ps1", a, b, c, HCp); } }
    /* a spike: two root points on the cap, a ridge between them, a tip further down the head and lifted off it */
    const spike = (p0, p1, t0, tp, tt, bone, kTip, lift = 0.006) => { const hw = (b, k) => [[R.head, 1 - k], [b, k]];
      const A = { p: hp(...sph(t0, p0).toArray(), hk(t0) + 0.005), uv: p1UV(rt, 0, 0), w: hw(bone, 0.1) }, B = { p: hp(...sph(t0, p1).toArray(), hk(t0) + 0.005), uv: p1UV(rt, 1, 0), w: hw(bone, 0.1) };
      const M = { p: hp(...sph(lerp(t0, tt, 0.4), lerp((p0 + p1) / 2, tp, 0.4)).toArray(), lerp(hk(t0), kTip, 0.4), 0.012), uv: p1UV(rt, 0.5, 0.4), w: hw(bone, 0.45) }, T = { p: hp(...sph(tt, tp).toArray(), kTip, lift), uv: p1UV(rt, 0.5, 1), w: hw(bone, 0.85) };
      p1Tri("skin", "ps1c", A, M, T, HCp); p1Tri("skin", "ps1c", M, B, T, HCp); p1Tri("skin", "ps1c", A, B, M, HCp); };
    const HO = FOPT.hair;                                                    // (round 17: 1 refined, 2 shag, 3 tied back; chunky, no stray spikes)
    if (HO === "1") {
      for (const [p0, p1, tp, tt] of [[-64, -30, -47, 86], [-38, -6, -22, 80], [-16, 16, 0, 88], [6, 38, 22, 80], [30, 64, 47, 87]]) spike(p0, p1, 50, tp, tt, bangs, 1.08, 0.004);
      for (const [s, lk] of [[-1, lockL], [1, lockR]]) { spike(s * 60, s * 84, 60, s * 80, 112, lk, 1.1, 0.005); spike(s * 80, s * 106, 78, s * 100, 132, lk, 1.11, 0.006); spike(s * 102, s * 128, 98, s * 118, 142, lk, 1.12, 0.006); }
      for (const [p0, p1, tp] of [[122, 154, 138], [150, 182, 166], [178, 210, 194], [206, 238, 222]]) spike(p0, p1, 120, tp, 148, nape, 1.16, 0.008);
    } else if (HO === "2") {
      for (const [p0, p1, tp, tt] of [[-66, -34, -66, 96], [-40, -10, -42, 90], [-18, 14, -18, 96], [6, 38, 6, 88], [30, 64, 30, 92]]) spike(p0, p1, 48, tp, tt, bangs, 1.1, 0.006);
      for (const [s, lk] of [[-1, lockL], [1, lockR]]) { spike(s * 58, s * 84, 58, s * 82, 128, lk, 1.12, 0.008); spike(s * 80, s * 106, 76, s * 102, 150, lk, 1.15, 0.01); spike(s * 102, s * 130, 96, s * 122, 160, lk, 1.16, 0.01); spike(s * 126, s * 152, 104, s * 142, 156, lk, 1.17, 0.01); }
      for (const [p0, p1, tp] of [[124, 152, 138], [146, 174, 158], [170, 196, 186], [190, 218, 202], [212, 240, 226]]) spike(p0, p1, 118, tp, 162, nape, 1.2, 0.01);
    } else if (HO === "3") {
      for (const [p0, p1, tp, tt] of [[-56, -26, -24, 66], [-30, 0, 2, 62], [-6, 26, 26, 66], [20, 52, 50, 64]]) spike(p0, p1, 44, tp, tt, bangs, 1.08, 0.004);
      for (const s of [-1, 1]) { spike(s * 60, s * 86, 62, s * 124, 104, nape, 1.09, 0.004); spike(s * 84, s * 110, 80, s * 146, 116, nape, 1.09, 0.004); spike(s * 74, s * 84, 84, s * 84, 120, s < 0 ? lockL : lockR, 1.06, 0.004); }
      for (const [p0, p1, tp] of [[130, 160, 150], [160, 200, 180], [200, 230, 210]]) spike(p0, p1, 120, tp, 136, nape, 1.1, 0.004);
    } else {
    for (const [p0, p1, tp, tt] of [[-58, -32, -44, 88], [-34, -10, -19, 80], [-12, 12, 3, 90], [10, 34, 24, 79], [32, 58, 47, 90]]) spike(p0, p1, 50, tp, tt, bangs, 1.07);
    for (const [s, lk] of [[-1, lockL], [1, lockR]]) { spike(s * 60, s * 82, 60, s * 80, 112, lk, 1.1, 0.01); spike(s * 80, s * 104, 78, s * 100, 138, lk, 1.2, 0.012); spike(s * 102, s * 126, 98, s * 118, 148, lk, 1.26, 0.012); }
    for (const [p0, p1, tp] of [[124, 152, 138], [150, 180, 166], [180, 210, 194], [208, 236, 222]]) spike(p0, p1, 120, tp, 154, nape, 1.3, 0.014);
    }
  }
  /* ================= the face decals ================= */
  { const B = gbuf("skin", "ps1f"), F = { eyes: [], mouth: null, tears: [], brows: [], mesh: null, dirty: false };
    /* a decal: an nx x ny grid of quads; at(fu, fv) -> { p, w }; remembers every vertex's tile fraction so p1Tile can re-aim it */
    const decal = (nx, ny, at, rect, flip, extra = {}) => { const d = { vi: [], fu: [], fv: [], cur: rect, ...extra }, r = P1.rects[rect], n = new V(0, 0, 1);
      const put = (fu, fv) => { const q = at(fu, fv), uv = p1UV(r, flip ? 1 - fu : fu, fv); d.vi.push(pushVert(B, q.p, n, uv[0], uv[1], q.w, [1, 1, 1])); d.fu.push(fu); d.fv.push(fv); return d.vi[d.vi.length - 1]; };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny;
        const a = put(u0, v0), b = put(u1, v0), c = put(u1, v1), e = put(u0, v0), f = put(u1, v1), g = put(u0, v1); B.idx.push(a, c, b, e, g, f); }
      return d; };
    for (const s of [-1, 1]) {
      const ex = s * (EX + 0.002), EWd = 0.074 * PROP.eye, EHt = 0.0555 * PROP.eye;   // (PROP.eye, round 11)
      F.eyes.push(decal(2, 1, (fu, fv) => ({ p: surf(ex + (fu - 0.5) * EWd - s * 0.001, EY + 0.003 + (0.5 - fv) * EHt, 0.0035), w: headW }), "eye_open_n_C", s < 0, { s }));
      F.tears.push(decal(1, 1, (fu, fv) => ({ p: surf(ex + s * 0.012 + (fu - 0.5) * 0.014, EY - 0.03 + (0.5 - fv) * 0.022, 0.004), w: headW }), "blank", s < 0, { s }));
      const br = R.brows.find((b) => b.userData.s === s) || R.brows[0], bc = bpos(br).sub(HCp);
      F.brows.push(decal(1, 1, (fu, fv) => ({ p: surf(bc.x + (fu - 0.5 + s * 0.06) * 0.052, bc.y - 0.004 + (0.5 - fv) * 0.017 + s * (fu - 0.5) * 0.008, 0.0045), w: [[br, 1]] }), "brow", s < 0, { s }));
    }
    const MY0 = NOSE - 0.008, MH = 0.054, MW = 0.072;
    F.mouth = decal(2, 2, (fu, fv) => ({ p: surf((fu - 0.5) * MW, MY0 - fv * MH, 0.004), w: fv < 0.25 ? headW : fv < 0.75 ? [[R.head, 0.55], [R.mouth, 0.45]] : [[R.mouth, 1]] }), "mouth_rest", false);
    P1.face = F;
  }

  /* ================= hat: felt crown, wide brim, goggles on the band. A static mesh on its own anchor so it can come off ================= */
  { const T = R.hat, nw = [], crownR = (y) => [lerp(0.108, 0.09, y / 0.09), lerp(0.1, 0.083, y / 0.09)];
    p1cTube({ target: T, rect: "hatCrown", seg: 8, w: nw, rings: [0, 0.05, 0.09].map((y) => ({ c: new V(0, y, 0), rx: crownR(y)[0], rz: crownR(y)[1], e: 2.2, v: 1 - y / 0.09 })) });
    { const rt = P1.rects.hatTop, P = (a) => ({ p: new V(Math.cos(a) * crownR(0.09)[0], 0.09, Math.sin(a) * crownR(0.09)[1]), uv: p1UV(rt, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)), w: nw }), cv = { p: new V(0, 0.08, 0), uv: p1UV(rt, 0.5, 0.5), w: nw };
      for (let j = 0; j < 8; j++) p1Tri(T, "ps1", P(-Math.PI / 2 + j / 8 * TAU), P(-Math.PI / 2 + (j + 1) / 8 * TAU), cv, new V(0, 0, 0)); }
    const rb = P1.rects.brim, segB = 10, brimPt = (a, f) => { const [r0x, r0z] = crownR(0), rx = lerp(r0x, 0.21, f), rz = lerp(r0z, 0.2, f);
      return new V(Math.cos(a) * rx, -0.004 * f - 0.018 * f * f * Math.pow(Math.abs(Math.sin(a)), 2) + 0.014 * f * f * Math.pow(Math.cos(a), 2), Math.sin(a) * rz); };
    const bv = (j, f) => { const a = j / segB * TAU; return { p: brimPt(a, f), uv: p1UV(rb, 0.5 + 0.5 * lerp(0.5, 1, f) * Math.cos(a), 0.5 + 0.5 * lerp(0.5, 1, f) * Math.sin(a)), w: nw }; };
    for (const [f0, f1] of [[0, 0.55], [0.55, 1]]) for (let j = 0; j < segB; j++) p1cQuad(T, "ps1c", bv(j, f0), bv(j + 1, f0), bv(j + 1, f1), bv(j, f1), new V(0, -0.2, 0));
    for (const s of [-1, 1]) { const gm = M4(s * 0.037, 0.05, crownR(0.045)[1] + 0.012, -0.28, s * 0.34, 0), rgg = P1.rects.goggle, RG = 0.027;
      const P = (a, z, k) => ({ p: new V(Math.cos(a) * RG * k, Math.sin(a) * RG * k, z).applyMatrix4(gm), uv: p1UV(rgg, 0.5 + 0.5 * Math.cos(a) * (z > 0 ? 1 : 1), 0.5 - 0.5 * Math.sin(a)), w: nw }), cv = { p: new V(0, 0, 0.012).applyMatrix4(gm), uv: p1UV(rgg, 0.5, 0.5), w: nw }, back = new V(0, 0, -0.03).applyMatrix4(gm);
      for (let j = 0; j < 6; j++) { const a0 = j / 6 * TAU, a1 = (j + 1) / 6 * TAU; p1Tri(T, "ps1", P(a0, 0.011, 1), P(a1, 0.011, 1), cv, back);
        const q = (a, z) => ({ ...P(a, z, 1.04), uv: p1UV(rgg, 0.5 + 0.49 * Math.cos(a), 0.5 - 0.49 * Math.sin(a)) }); p1cQuad(T, "ps1", q(a0, 0.011), q(a1, 0.011), q(a1, -0.008), q(a0, -0.008), new V(0, 0, 0).applyMatrix4(gm)); } }
  }

  /* ================= finish the atlas: graded down for the scene's hot key light, 15-bit colour, hard alpha; one nearest-filtered texture ================= */
  { const img = P1.g.getImageData(0, 0, P1.W, P1.H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) { const v = Math.round(255 * 0.94 * Math.pow(d[i + k] / 255, 1.62)); d[i + k] = (v & 0xf8) | (v >> 5); } d[i + 3] = d[i + 3] > 127 ? 255 : 0; }
    P1.g.putImageData(img, 0, 0);
    const tx = new THREE.CanvasTexture(P1.cv); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; P1.tex = tx; }
}
/* normals and baked light for the PS1 buffers (called by 08f before the meshes are made): each corner's normal is a blend of its
   face normal and the smooth normal of the welded vertex (faceted, not harsh); the vertex colour takes a soft light from above */
function p1Finish(B) {
  const n = B.n, acc = new Map(), key = (i) => `${Math.round(B.pos[i * 3] * 2e3)},${Math.round(B.pos[i * 3 + 1] * 2e3)},${Math.round(B.pos[i * 3 + 2] * 2e3)}`, keys = [];
  for (let i = 0; i < n; i++) keys.push(key(i));
  const fn = new Float32Array(n * 3);
  for (let t = 0; t < B.idx.length; t += 3) { const [a, b, c] = [B.idx[t], B.idx[t + 1], B.idx[t + 2]], P3 = (k) => new V(B.pos[k * 3], B.pos[k * 3 + 1], B.pos[k * 3 + 2]);
    const f = new V().crossVectors(P3(b).sub(P3(a)), P3(c).sub(P3(a)));                                                   // area-weighted
    for (const k of [a, b, c]) { const s = acc.get(keys[k]) || new V(); s.add(f); acc.set(keys[k], s); fn[k * 3] = f.x; fn[k * 3 + 1] = f.y; fn[k * 3 + 2] = f.z; } }
  const decal = B.mat === "ps1f";
  for (let i = 0; i < n; i++) { const s = acc.get(keys[i]); if (!s) continue; const sn = s.clone().normalize(), f = new V(fn[i * 3], fn[i * 3 + 1], fn[i * 3 + 2]).normalize();
    const nn = decal ? sn : sn.clone().multiplyScalar(1 - P1.facet).addScaledVector(f, P1.facet).normalize();
    B.nrm[i * 3] = nn.x; B.nrm[i * 3 + 1] = nn.y; B.nrm[i * 3 + 2] = nn.z;
    if (!decal) { const k = lerp(0.68, 1.08, sn.y * 0.5 + 0.5); B.col[i * 3] *= k; B.col[i * 3 + 1] *= k; B.col[i * 3 + 2] *= k; } }
}
window.__p1 = P1;   // look-dev hook: the atlas canvas (P1.cv), its rects, the face decals
