/* ---------- body: fur lofts on the rig, then the clothes as offset lofts that share the body's weights ---------- */
const SILVER = [0.78, 0.78, 0.75], BRASS = [0.69, 0.54, 0.25];
const FUR_O = [0.9, 0.46, 0.1], FUR_C = [0.99, 0.93, 0.8];
const cMixc = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
/* torso cross-section by height (char space; pelvis at 0, spine bone .15, neck bone .58): [y, rx, front, back, cz].
   The figure follows the refs: an hourglass, a clearly narrow waist (y .15-.27) over wide hips and a full seat (y -.09-.02), a modest bust (torsoBump) */
const torsoP = profile([
  [-0.125, 0.08, 0.052, 0.056, 0.0], [-0.09, 0.146, 0.078, 0.104, -0.006], [-0.04, 0.186, 0.089, 0.12, -0.012], [0.02, 0.182, 0.088, 0.112, -0.008],
  [0.09, 0.148, 0.082, 0.086, 0.0], [0.15, 0.108, 0.072, 0.066, 0.0], [0.21, 0.092, 0.067, 0.062, 0.002], [0.27, 0.106, 0.076, 0.068, 0.004],
  [0.33, 0.128, 0.087, 0.077, 0.004], [0.39, 0.146, 0.094, 0.084, 0.002], [0.45, 0.152, 0.09, 0.086, 0.0], [0.5, 0.15, 0.078, 0.084, -0.006],
  [0.54, 0.122, 0.064, 0.072, -0.012], [0.575, 0.082, 0.054, 0.058, -0.01], [0.61, 0.056, 0.05, 0.052, -0.006]]);
const TORSO_E = 2.35;
function torsoBump(p, d, cloth) {
  let b = 0;
  for (const sx of [-1, 1]) b += 0.025 * gauss((p.x - sx * 0.07) ** 2 + (p.y - 0.395) ** 2, 0.0032) * Math.max(0, d.z);                 // a modest adult bust (round 10: 1.7 -> 2.5 cm, so she reads clearly as a grown woman; still natural, under her shirt)
  for (const sx of [-1, 1]) b += 0.018 * gauss((p.x - sx * 0.075) ** 2 + (p.y + 0.035) ** 2, 0.0045) * Math.max(0, -d.z);             // glutes: a full seat
  for (const sx of [-1, 1]) b += 0.006 * gauss((p.x - sx * 0.075) ** 2 + (p.y - 0.43) ** 2, 0.004) * Math.max(0, -d.z);               // shoulder blades
  if (!cloth) {
    b -= 0.006 * gauss(p.x * p.x, 0.0003) * sm(0.08, 0.15, p.y) * (1 - sm(0.45, 0.52, p.y)) * Math.max(0, -d.z);                       // spine groove
    b -= 0.004 * gauss(p.x * p.x + (p.y - 0.17) ** 2, 0.00012) * Math.max(0, d.z);                                                      // navel
    b -= 0.004 * gauss(p.x * p.x, 0.0006) * sm(0.2, 0.3, p.y) * (1 - sm(0.3, 0.36, p.y)) * Math.max(0, d.z);                          // a hint of abs line
    b -= 0.006 * gauss(p.x * p.x, 0.0002) * sm(-0.1, -0.05, p.y) * (1 - sm(0.02, 0.06, p.y)) * Math.max(0, -d.z);                     // between the glutes
  }
  return b;
}
function torsoRing(y, inflate = 0) { const [, rx, zf, zb, cz] = torsoP(y); return { c: new V(0, y, cz), rx: rx + inflate, rz: zf + inflate, rzB: zb + inflate, e: TORSO_E }; }
/* a point on the torso surface at height y, angle a (0 = +x side, pi/2 = front), pushed out by `off` */
function torsoPt(y, a, off = 0, cloth = true) {
  const r = torsoRing(y, off), ca = Math.cos(a), sa = Math.sin(a);
  const p = new V(r.rx * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / TORSO_E), y, r.c.z + (sa >= 0 ? r.rz : r.rzB) * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / TORSO_E));
  const d = new V(ca, 0, sa); p.addScaledVector(d, torsoBump(p, d, cloth)); return p;
}
function torsoW(p) {
  const y = p.y, ax = Math.abs(p.x), s = p.x >= 0 ? 1 : -1;
  const f = sm(0.05, 0.25, y), g = sm(0.56, 0.64, y);
  const A = s > 0 ? R.armR : R.armL, L = s > 0 ? R.legR : R.legL;
  const ws = 0.42 * sm(0.115, 0.175, ax) * sm(0.41, 0.53, y), wl = 0.5 * sm(-0.005, -0.11, y) * sm(0.015, 0.085, ax);
  const k = 1 - ws - wl;
  return [[R.pelvis, (1 - f) * k], [R.spine, f * (1 - g) * k], [R.neck, f * g * k], [A.sh, ws], [L.hp, wl]];
}
/* legs: [dy below the hip joint, side, front, back, inward shift, cz]. Full thighs: the top rows are wider and their centres sit further
   out (a negative inward shift), so the outer thigh carries the extra and the inner edge stays where it was (no more thigh-on-thigh) */
const legP = profile([
  [0.09, 0.098, 0.088, 0.098, -0.01, -0.004], [0.0, 0.109, 0.095, 0.106, -0.015, -0.004], [-0.08, 0.107, 0.094, 0.1, -0.014, 0.0], [-0.18, 0.095, 0.088, 0.085, -0.008, 0.004],
  [-0.29, 0.077, 0.073, 0.068, 0.001, 0.004], [-0.37, 0.057, 0.058, 0.053, 0.013, 0.003], [-0.42, 0.051, 0.055, 0.049, 0.015, 0.004], [-0.47, 0.05, 0.05, 0.053, 0.014, 0.0],
  [-0.55, 0.054, 0.049, 0.065, 0.012, -0.007], [-0.64, 0.047, 0.043, 0.053, 0.01, -0.005], [-0.74, 0.036, 0.034, 0.038, 0.008, -0.002], [-0.84, 0.032, 0.032, 0.035, 0.006, 0.0], [-0.88, 0.032, 0.033, 0.035, 0.006, 0.0]]);
const HIP_Y = -0.04;
function legRing(L, y, inflate = 0) { const [, rs, rf, rb, inw, cz] = legP(y - HIP_Y); return { c: new V(L.s * (0.088 - inw), y, cz), rx: rs + inflate, rz: rf + inflate, rzB: rb + inflate, e: 2.1 }; }
function legW(L, y) {
  const hipF = sm(0.035, -0.085, y), k = sm(-0.425, -0.495, y), a = sm(-0.85, -0.9, y);
  return [[R.pelvis, 1 - hipF], [L.hp, hipF * (1 - k)], [L.kn, hipF * k * (1 - a)], [L.ft, hipF * a]];
}
const legBump = (L) => (p, d, s, a, cap) => {   // kneecap and a soft inner-knee
  const y = p.y - HIP_Y; return 0.008 * gauss((y + 0.425) ** 2, 0.0012) * Math.max(0, d.z) + 0.004 * gauss((y + 0.3) ** 2, 0.004) * Math.max(0, -L.s * d.x);
};
/* arms: [dy below the shoulder joint, side, front, back] */
const armP = profile([
  [0.05, 0.032, 0.035, 0.035], [0.03, 0.043, 0.047, 0.047], [0.0, 0.047, 0.05, 0.049], [-0.06, 0.045, 0.047, 0.046], [-0.13, 0.043, 0.045, 0.042],
  [-0.21, 0.038, 0.037, 0.037], [-0.27, 0.034, 0.033, 0.035], [-0.32, 0.037, 0.037, 0.035], [-0.39, 0.033, 0.033, 0.031], [-0.46, 0.026, 0.03, 0.028],
  [-0.53, 0.02, 0.028, 0.026], [-0.55, 0.019, 0.028, 0.026]]);
const SH_Y = 0.5;
function armRing(A, y, inflate = 0) { const [, rs, rf, rb] = armP(y - SH_Y); return { c: new V(A.s * (0.19 - 0.012 * sm(-0.2, 0.0, y - SH_Y)), y, 0), rx: rs + inflate, rz: rf + inflate, rzB: rb + inflate, e: 2.05 }; }
function armW(A, y) {
  const dy = y - SH_Y, top = 0.42 * sm(-0.01, 0.055, dy), e = sm(-0.245, -0.315, dy), h = sm(-0.505, -0.55, dy);
  return [[R.spine, top], [A.sh, (1 - top) * (1 - e)], [A.el, (1 - top) * e * (1 - h)], [A.hand, (1 - top) * e * h]];
}
const vLoft = (y0, y1) => (s) => lerp(y0, y1, s);
/* rest spread of the fingers and the thumb's opposition, baked into the bind pose (applyPose curls on top of these): both model sets */
for (const A of [R.armL, R.armR]) {
  const s = A.s;
  A.fingers.forEach(([f1], i) => { f1.rotation.set([-0.1, -0.03, 0.04, 0.12][i], 0, -s * 0.05); f1.userData.rest = f1.quaternion.clone(); });
  A.thumb[0].rotation.set(-0.7, 0, -s * 0.45); A.thumb[0].userData.rest = A.thumb[0].quaternion.clone();
}
char.updateMatrixWorld(true);

if (!LOOK.ps1) {
  /* ---- torso (fur), with belly/throat cream ---- */
  const ty = vLoft(-0.125, 0.615);
  loft("skin", "fur", { n: 40, seg: 32, capS: 3, capLen: 0.25, ring: (s) => torsoRing(ty(s)), bump: (p, d) => torsoBump(p, d, false), w: torsoW,
    col: (p) => cMixc(FUR_O, FUR_C, 0.55 * sm(0.07, 0.0, Math.abs(p.x)) * Math.max(0, p.z / 0.08) * sm(0.02, 0.1, p.y) * (1 - sm(0.3, 0.36, p.y)) + 0.9 * sm(0.52, 0.58, p.y) * Math.max(0, p.z / 0.05)),
    uv: (s, a, len) => [a * 3, len * 3 / 0.95] });
  /* ---- neck: slender, cream throat ---- */
  loft("skin", "fur", { n: 12, seg: 24, ring: (s) => { const y = lerp(0.54, 0.72, s); return { c: new V(0, y, lerp(-0.006, 0.0, s)), rx: lerp(0.06, 0.05, sm(0, 0.4, s)), rz: lerp(0.052, 0.05, s), rzB: 0.05, e: 2 }; },
    w: (p) => { const g = sm(0.55, 0.62, p.y), h = sm(0.64, 0.7, p.y); return [[R.spine, 1 - g], [R.neck, g * (1 - h)], [R.head, g * h]]; },
    col: (p) => cMixc(FUR_O, FUR_C, sm(0.0, 0.035, p.z)), uv: (s, a, len) => [a * 2, len * 6] });

  for (const L of [R.legL, R.legR]) {
    const ly = vLoft(-0.005, -0.885);   // starts inside the shorts' leg (the head of the thigh used to reach y 0.05 and poke through the seat panel at the hip pockets)
    loft("skin", "fur", { n: 40, seg: 22, capE: 2, ring: (s) => legRing(L, ly(s)), bump: legBump(L), w: (p) => legW(L, p.y),
      col: (p) => cMixc(FUR_O, FUR_C, 0.42 * sm(0.0, 0.05, -L.s * (p.x - L.s * 0.078)) * sm(-0.35, -0.05, p.y)),
      uv: (s, a, len) => [a * 2, len * 2 / 0.5] });
  }
  for (const A of [R.armL, R.armR]) {
    const ay = vLoft(SH_Y + 0.055, SH_Y - 0.55);
    loft("skin", "fur", { n: 34, seg: 18, capS: 3, capLen: 0.45, ring: (s) => armRing(A, ay(s)), w: (p) => armW(A, p.y),
      bump: (p, d) => 0.004 * gauss((p.y - SH_Y + 0.13) ** 2, 0.002) * Math.max(0, d.z),
      col: (p) => cMixc(FUR_O, FUR_C, 0.3 * sm(0.0, 0.03, -A.s * (p.x - A.s * 0.19)) * sm(-0.0, 0.2, SH_Y - p.y)),
      uv: (s, a, len) => [a, len * 1 / 0.3] });
  }

  /* ---- hands: gloved palm, two-segment fingers (fur tips, leather over the first segment), a thumb, claws ---- */
  for (const A of [R.armL, R.armR]) {
    const s = A.s, hp = bpos(A.hand);
    wtag("gloves", 0.3, 1);
    loft("skin", "glove", { n: 10, seg: 16, capE: 3, capLen: 0.5, ring: (u) => { const y = lerp(0.004, -0.074, u); return { c: hp.clone().add(new V(-s * 0.003, y, 0.002)), rx: lerp(0.016, 0.0135, u) + 0.002 * Math.sin(u * Math.PI), rz: lerp(0.029, 0.036, sm(0, 0.6, u)), e: 2.6 }; },
      w: (p) => { const h = sm(0.006, -0.012, p.y - hp.y); return [[A.el, 1 - h], [A.hand, h]]; }, uv: (u, a, len) => [a, len * 4] });
    const fingerLoft = (b1, b2, tipLen, r0, mat, toLen, infl) => {
      const p1 = bpos(b1), p2 = bpos(b2), d1 = p2.clone().sub(p1).normalize(), tip = p2.clone().add(new V(0, -tipLen, 0).applyQuaternion(b2.getWorldQuaternion(new THREE.Quaternion())));
      const start = p1.clone().addScaledVector(d1, -0.01), total = start.distanceTo(p2) + p2.distanceTo(tip), lim = toLen || total;
      const along = (L) => { const l1 = start.distanceTo(p2); return L < l1 ? start.clone().lerp(p2, L / l1) : p2.clone().lerp(tip, (L - l1) / (total - l1)); };
      const jointL = start.distanceTo(p2);
      loft("skin", mat, { n: 9, seg: 8, capE: toLen ? 0 : 2, capLen: 0.9, ring: (u) => { const L = u * lim; const r = r0 * lerp(1, 0.78, L / total) + infl; return { c: along(L), rx: r * 0.92, rz: r }; },
        w: (p) => { const L = p.distanceTo(start), k = sm(jointL - 0.006, jointL + 0.006, L), h = sm(0.0, 0.01, L); return [[A.hand, 1 - h], [b1, h * (1 - k)], [b2, h * k]]; }, uv: (u, a, len) => [a, len * 8] });
      return tip;
    };
    A.fingers.forEach(([f1, f2], i) => {
      const r0 = [0.0088, 0.0092, 0.0088, 0.0078][i];
      wtag(); fingerLoft(f1, f2, f1.userData.l2, r0, "fur", 0, 0);
      wtag("gloves", 0.75 + 0.25 * hash(i, A.s), 0); fingerLoft(f1, f2, f1.userData.l2, r0, "glove", f1.userData.l1 + 0.013, 0.0016); wtag();
      // claw: a small dark hook on its own bone so it can unsheathe (scale) with fear
      const cl = A.claws[i], cp = bpos(cl);
      addGeo("skin", "dark", new THREE.ConeGeometry(0.0034, 0.013, 5), M4(cp.x - s * 0.004, cp.y - 0.004, cp.z, 0, 0, Math.PI - s * 0.35), [[cl, 1]], { col: hexRGB(0x2a1a10) });
    });
    fingerLoft(A.thumb[0], A.thumb[1], A.thumb[0].userData.l2, 0.0105, "fur", 0, 0);
    wtag("gloves", 0.8, 0); fingerLoft(A.thumb[0], A.thumb[1], A.thumb[0].userData.l2, 0.0105, "glove", A.thumb[0].userData.l1 + 0.01, 0.0016);
    // glove cuff over the wrist, a strap with a small buckle
    const ay = vLoft(SH_Y - 0.455, SH_Y - 0.545);
    wtag("gloves", (p) => 0.55 * sm(SH_Y - 0.5, SH_Y - 0.455, p.y), 0);
    loft("skin", "glove", { n: 6, seg: 20, ring: (u) => armRing(A, ay(u), 0.0045 + 0.004 * u), w: (p) => armW(A, p.y), uv: (u, a, len) => [a * 2, len * 4] });
    const by = SH_Y - 0.5; wtag("gear");
    loft("skin", "strap", { n: 3, seg: 20, ring: (u) => armRing(A, by + 0.007 - 0.014 * u, 0.0085), w: (p) => armW(A, p.y), uv: (u, a) => [u, a * 3] });
    addGeo("skin", "metal", new THREE.BoxGeometry(0.004, 0.016, 0.014), M4(A.s * (0.19 + 0.0), by, 0.037, 0, 0, 0), armW(A, by), { col: SILVER });
    wtag();
  }

  /* ---- tail: long, fluffy, ringed, dark tip. Bind pose hangs straight down from the base ---- */
  {
    const p0 = bpos(R.tail[0]), Lb = 0.072, N = R.tail.length, total = Lb * N + 0.07;
    loft("skin", "tail", { n: 56, seg: 16, capE: 4, ref: new V(0, 0, -1),
      ring: (s) => { const L = lerp(-0.035, total, s); const r = 0.03 + 0.022 * sm(-0.02, 0.18, L) - 0.012 * sm(0.4, 0.62, L) + 0.003 * Math.sin(L * 60); return { c: p0.clone().add(new V(0, -L, 0)), rx: r, rz: r * 1.04 }; },
      w: (p) => { const x = (p0.y - p.y) / Lb; const w = [[R.pelvis, clamp(0.5 - x, 0, 1)]]; R.tail.forEach((b, i) => w.push([b, Math.max(0, 1 - Math.abs(x - (i + 0.5)))])); if (x > N - 0.5) w.push([R.tail[N - 1], 1]); return w; },
      uv: (s, a, len, cap) => [a, cap ? 0.995 : clamp(lerp(-0.035, total, s) / total, 0, 0.995)] });
  }

  /* ================= clothes ================= */
  /* dark top: a fitted tank under the shirt, scoop neck, narrow straps, a ribbed hem */
  { const ty2 = vLoft(0.295, 0.575); wtag("top");
    loft("skin", "top", { n: 24, seg: 40, ring: (s) => torsoRing(ty2(s), 0.004), bump: (p, d) => torsoBump(p, d, true), w: torsoW,
      skip: (i, j, s, a) => { const y = ty2(s), x = Math.cos(a), front = Math.sin(a); const neck = front > 0 ? 0.475 + 0.06 * Math.abs(x) * Math.abs(x) : 0.53; const arm = Math.abs(x) > 0.78 && y > 0.44; return y > neck || arm || (y > 0.49 && Math.abs(x) > 0.55); },
      col: (p) => (p.y < 0.312 ? [0.7, 0.7, 0.7] : [1, 1, 1]), uv: (s, a) => [a, s] }); }

  /* khaki shirt: worn open, cropped above the midriff; front edges spread toward the bottom */
  const shirtGap = (y) => lerp(0.95, 0.62, sm(0.3, 0.56, y));          // opening angle at the front, radians
  const SY0 = 0.285, SY1 = 0.585, sy = vLoft(SY0, SY1);
  const shirtInfl = (y) => 0.009 + 0.006 * sm(0.42, 0.32, y) + 0.003 * sm(0.5, 0.56, y);
  /* where the shirt may tear: the hem, and holes over the back and flanks (the dark top is under all of it); never the front of the chest */
  wtag("shirt", (p) => Math.max(0.95 * sm(p.z > 0 ? 0.325 : 0.35, 0.287, p.y), 0.6 * sm(0.01, -0.035, p.z) * sm(0.3, 0.36, p.y) * (1 - sm(0.5, 0.56, p.y))), 0);
  { // drawn per-ring: the open span varies with height, so build it ring-by-ring with a varying angle range
    const n = 30, seg = 44, B = gbuf("skin", "shirt"), base = B.n, P = [];
    for (let i = 0; i < n; i++) { const s = i / (n - 1), y = sy(s), g = shirtGap(y), a0 = Math.PI / 2 + g / 2, a1 = Math.PI / 2 - g / 2 + Math.PI * 2;
      for (let j = 0; j <= seg; j++) { const u = j / seg, a = lerp(a0, a1, u); const hang = 0.004 * Math.sin(u * Math.PI * 8) * sm(0.36, 0.29, y);
        const p = torsoPt(y, a, shirtInfl(y) + hang); P.push([p, a, u, s]); } }
    const cols = seg + 1;
    for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) {
      const [p, a, u, s] = P[i * cols + j], pu = P[i * cols + Math.min(seg, j + 1)][0].clone().sub(P[i * cols + Math.max(0, j - 1)][0]), pv = P[Math.min(n - 1, i + 1) * cols + j][0].clone().sub(P[Math.max(0, i - 1) * cols + j][0]);
      const nn = new V().crossVectors(pu, pv); if (nn.dot(new V(Math.cos(a), 0, Math.sin(a))) < 0) nn.negate(); nn.normalize();
      // the open front panels swing with R.coatF / R.coatB near their free corners
      const w = torsoW(p), edge = sm(0.16, 0.0, Math.min(u, 1 - u)) * sm(0.42, 0.29, p.y) * 0.8; const panel = u < 0.5 ? R.coatF : R.coatB;
      pushVert(B, p, nn, u, 0.5 + 0.5 * s, w.map(([b, x]) => [b, x * (1 - edge)]).concat([[panel, edge]]));
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const q0 = base + i * cols + j, q1 = q0 + cols; B.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1); }
    wtag("shirt", 0.12, 0);
    // collar: a band that stands round the neck and rolls over, opening to the lapels at the front
    const cn = 6, cb = B.n;
    for (let i = 0; i < cn; i++) { const s = i / (cn - 1), g = shirtGap(SY1) + 0.25 * s, a0 = Math.PI / 2 + g / 2, a1 = Math.PI / 2 - g / 2 + Math.PI * 2;
      for (let j = 0; j <= seg; j++) { const u = j / seg, a = lerp(a0, a1, u), y = SY1 - 0.008 + 0.018 * Math.sin(s * Math.PI * 0.85) - 0.022 * s * s, base0 = torsoPt(SY1 - 0.005, a, shirtInfl(SY1));
        const out = new V(Math.cos(a), 0, Math.sin(a)), front = Math.max(0, Math.sin(a));
        const p = base0.clone().setY(y - 0.012 * front * s).addScaledVector(out, 0.003 + 0.022 * s * s + 0.01 * front * s);
        pushVert(B, p, out.clone().add(new V(0, 0.6 * (1 - s), 0)).normalize(), 0.5 + 0.5 * u, 0.5 * s, torsoW(p)); } }
    for (let i = 0; i < cn - 1; i++) for (let j = 0; j < seg; j++) { const q0 = cb + i * cols + j, q1 = q0 + cols; B.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1); }
    wtag("shirt", 0, 0);
    // lapels: the front edges folded back on themselves from the collar down to the second button
    for (const sd of [-1, 1]) { const lb = B.n;
      for (let i = 0; i < 6; i++) { const s = i / 5, y = lerp(0.45, SY1, s), g = shirtGap(y), aE = Math.PI / 2 - sd * g / 2;
        for (let k = 0; k <= 2; k++) { const wdt = (0.004 + 0.028 * s * s) * (k / 2), a = aE + sd * (wdt / 0.12); const p = torsoPt(y, a, shirtInfl(y) + 0.004); const out = new V(Math.cos(a), 0, Math.sin(a)); pushVert(B, p, out, 0.5 + 0.1 * k, 0.05 + 0.4 * s, torsoW(p)); } }
      for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) { const q0 = lb + i * 3 + k, q1 = q0 + 3; B.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1); } }
  }
  for (const A of [R.armL, R.armR]) {   // short sleeves with a rolled cuff
    const ay = vLoft(SH_Y + 0.05, SH_Y - 0.115);
    wtag("sleeves", (p) => sm(SH_Y - 0.015, SH_Y - 0.11, p.y), 0);
    loft("skin", "shirt", { n: 12, seg: 26, capS: 3, capLen: 0.8, ring: (s) => { const r = armRing(A, ay(s), 0.01 + 0.003 * s); return r; },
      w: (p) => armW(A, p.y), uv: (s, a) => [0.5 * a, 0.5 * (1 - s) * 0.85] });
    const cy = vLoft(SH_Y - 0.092, SH_Y - 0.135); wtag("sleeves", 1, 0);
    loft("skin", "shirt", { n: 5, seg: 26, ring: (s) => armRing(A, cy(s), 0.016 + 0.005 * Math.sin(s * Math.PI)), w: (p) => armW(A, p.y), uv: (s, a) => [0.5 * a, 0.02 + 0.06 * s] });
  }
  wtag();
  // a torn strip of shirt that hangs loose once the thorns have had her (R.rag)
  { const rag = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.16, 1, 4), cmat("shirt")); rag.geometry.translate(0, -0.08, 0); rag.position.set(-0.14, 0.14, 0.03); rag.rotation.y = -1.2; rag.visible = false; rag.castShadow = true; R.spine.add(rag); R.rag = rag; }

  /* khaki shorts: seat panel + two legs with rolled cuffs */
  /* shorts: the seat only ever goes threadbare (the cloth stays); the hems fray on the outside of the thigh */
  { const sy2 = vLoft(-0.125, 0.135); wtag("shorts", 0.36, 2);   // the seat ends where the torso does, in a shallow cap (capLen): a long round cap (0.85, down to y -0.176) hung between her thighs on the pelvis alone, a lump in the crotch once her legs moved apart
    loft("skin", "shorts", { n: 21, seg: 40, capS: 2, capLen: 0.32, ring: (s) => torsoRing(sy2(s), 0.011 + 0.004 * sm(0.3, 0, s)), bump: (p, d) => torsoBump(p, d, true), w: torsoW,
      uv: (s, a) => [a, 0.5 + 0.5 * clamp(s, 0, 1)] });
    for (const L of [R.legL, R.legR]) {
      const ly = vLoft(0.012, -0.165), outer = (p) => sm(0.0, 0.045, L.s * (p.x - L.s * 0.082));
      wtag("shorts", (p) => 0.85 * outer(p) * sm(-0.118, -0.165, p.y), 0);
      loft("skin", "shorts", { n: 11, seg: 30, capS: 2, ring: (s) => legRing(L, ly(s), 0.009 + 0.003 * s), w: (p) => legW(L, p.y), uv: (s, a) => [a, 0.42 * (1 - s) + 0.06] });   // capped above the top of the leg's fur: the thigh turns with the leg bone and the seat panel with the pelvis, so the leg's own cloth covers its head
      const cy = vLoft(-0.14, -0.178); wtag("shorts", (p) => 0.95 * outer(p), 0);
      loft("skin", "shorts", { n: 5, seg: 30, ring: (s) => legRing(L, cy(s), 0.0145 + 0.005 * Math.sin(s * Math.PI)), w: (p) => legW(L, p.y), uv: (s, a) => [a, 0.01 + 0.07 * s] });
    }
  }
  /* socks and boot shafts with a folded cuff */
  for (const L of [R.legL, R.legR]) {
    const ky = vLoft(-0.89, -0.66); wtag("socks", (p) => 0.4 + 0.6 * sm(-0.72, -0.665, p.y), 0);
    loft("skin", "sock", { n: 10, seg: 24, ring: (s) => legRing(L, ky(s), 0.004 + 0.003 * sm(0.85, 1, s)), w: (p) => legW(L, p.y), uv: (s, a) => [a * 4, s * 2] });
    const by = vLoft(-0.89, -0.745); wtag("boots");
    loft("skin", "boot", { n: 10, seg: 26, ring: (s) => { const r = legRing(L, by(s), 0.016 + 0.006 * sm(0.4, 0, s)); r.c.z += 0.006 * sm(0.5, 0, s); return r; }, w: (p) => legW(L, p.y), uv: (s, a) => [0.5 * a, 0.15 + 0.85 * s] });
    const cy = vLoft(-0.765, -0.712); wtag("boots", (p) => 0.6 * sm(-0.745, -0.715, p.y), 0);
    loft("skin", "bootCuff", { n: 5, seg: 26, ring: (s) => legRing(L, cy(s), 0.026 + 0.005 * Math.sin(s * Math.PI) + 0.004 * s), w: (p) => legW(L, p.y), uv: (s, a) => [a * 2, s] });
  }
  wtag();
}
