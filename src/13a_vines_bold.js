/* ---------- round 17 (session "t17v"): the bold feelers, 9.0-18.75 s ----------
   Behind the page button "Feelers" (localStorage `snaptrap-vines` = bold (default) | classic: classic runs 13_vines exactly as v39.3).
   docs/analysis/r17_vines.md has the before / after measurements. What changed, and why (the user: "wily", "atrocious"):
   * MUSCLE, NOT RUBBER. A feeler has a fixed length of material (VB_LEN per vine; its rest lengths never change). The length it needs
     comes out of, and goes back into, a burrow behind its root hole in the funnel wall: `out` (metres of material outside the hole) is
     a pure function of t, the nodes behind the hole are pinned along the burrow (out of sight in the earth), so feeding out is the
     feeler shooting out of its hole and a haul is it reeling back in, dragging her. Nothing stretches (v39.3: up to 1158 %; its length
     ran 0.36-3.84 m for the waist feeler).
   * WEIGHT AND BEND. Less damping (0.988 per 1/120 s step, v39.3 0.975) so a strike carries through; bending stiffness (a smoothing
     pull and a hard kink limit, VB_KINK) so it moves as a heavy muscular limb, not a string.
   * ANTICIPATION, STRIKE, FOLLOW-THROUGH. Every grab: it rears and draws its tip back (the body bunches into an S because its length
     is held while the tip retreats), then strikes fast; the tip's path flows straight into the wrap (it meets the limb off-centre,
     going along the coil's tangent), so there is no stop at contact; the span behind it overshoots on its slack and settles as the
     feeler reels in taut. The long ankle feelers burst out of the pit, rear, then slither after her before they gather and strike.
   * THE COIL IS IN HER LIMB'S FRAME. It is laid like a snake wraps: the tip runs round a helix fixed in the limb's own bone frame
     (shin, forearm, pelvis) and the nodes behind it follow the same path (each node wound at helix(sigma_tip - its distance behind the
     tip)), so a wound node never slides on her (v39.3: 6-9 mm per frame, 21-30 cm drift). Coil steps are 0.8 rad (v39.3 ~2.3 rad: the
     drawn spline cut up to 10 cm into her). It cinches from loose to tight (the gap to her proxy closes to ~0.6 of its radius) and pulses
     tighter on each haul.
   * HER LIMB IS DRAGGED. vbPull (an applyPose post-pass, pure in t): a gripped ankle / wrist is swung toward the feeler's pull on the
     grab and on each haul (vineTaut), the waist feeler shifts her hips. Wrists, ankles and waist only.
   * CUT / TORN: the root side reels back into its hole thrashing (v39.3: the reel line was commented out, it flopped into the ground);
     the severed coil gives a little, then is let go and falls off her as a short rope of its own length (the simulation uncoils it).
   * Seek-safe as before: a jump in time re-seeds each rope from its analytic shape and pre-rolls it (VB_PRE steps). */
const VINES_BOLD = (() => { try { return localStorage.getItem("snaptrap-vines") !== "classic"; } catch (e) { return true; } })();
const VB_NF = 34, VB_W = 12, VB_N = VB_NF + VB_W, VB_DTH = 0.8, VB_IT = 12, VB_DAMP = 0.988, VB_BEND = 0.03, VB_KINK = Math.cos(0.42), VB_PRE = 24;
/* per vine (vines[] order): free material (m), the coil's nominal radius, its rise along the limb over the coil, wrap sense, the limb's bone */
const VB_CFG = [
  { len: 6.7, rho: 0.085, rise: 0.11, dir: 1, bone: () => R.legL.kn, strike: 0.24, parts: ["shinL", "footL"] },
  { len: 7.2, rho: 0.085, rise: 0.11, dir: -1, bone: () => R.legR.kn, strike: 0.24, parts: ["shinR", "footR"] },
  { len: 7.3, rho: 0.07, rise: 0.08, dir: 1, bone: () => R.armL.el, strike: 0.2, lead: 1.7, parts: ["foreArmL", "handL", "thumbL"] },
  { len: 6.4, rho: 0.2, rise: 0.06, dir: -1, bone: () => R.pelvis, strike: 0.22, lead: 1.6, dth: 0.5, tight: 0.9, parts: ["hipsL", "hipsR", "pouch"] },
  { len: 2.9, rho: 0.07, rise: 0.08, dir: -1, bone: () => R.armL.el, strike: 0.18, lead: 1.15, parts: ["foreArmL", "handL", "thumbL"] },
];
const vbMakeRope = (n) => ({ n, p: new Float32Array(n * 3), o: new Float32Array(n * 3), tg: new Float32Array(n * 3), tg0: new Float32Array(n * 3), pin: new Float32Array(n), pin0: new Float32Array(n),
  rest: new Float32Array(n), link: new Uint8Array(n), rr: new Float32Array(n), skipCap: new Uint8Array(n), s: new Float32Array(n), on: false });
const vbMat = VINES_BOLD ? fleshify(new THREE.MeshPhongMaterial({ color: 0x7e4c4c, map: tentTex, specular: 0x8a6058, shininess: 74 }), { vein: veinMaskTiled, rep: [1, 3], veinCol: 0xa0182c, veinBase: 0.03, wave: -6, waveK: 10, rimCol: 0x5a1422, rim: 0.14 }) : null;
if (VINES_BOLD) {
  vines.forEach((v, i) => { const C = VB_CFG[i], R3 = vbMakeRope(VB_N), sc = C.rho * (C.dth || VB_DTH), sf = C.len / (VB_NF - 1);
    for (let k = 0; k < VB_N; k++) R3.s[k] = k < VB_NF ? k * sf : C.len + (k - VB_NF + 1) * sc;
    for (let k = 0; k < VB_N - 1; k++) R3.rest[k] = R3.s[k + 1] - R3.s[k];
    R3.L = R3.s[VB_N - 1]; R3.sc = sc; R3.sf = sf; R3.Lcoil = (VB_W - 1) * sc; v.rope = R3; v.cfg = C;
    scene.remove(v.mesh); scene.remove(v.stub); v.mesh = ropeTube(120, vbMat); v.stub = ropeTube(36, vbMat); });
  { const R3 = vbMakeRope(30), L = 5.6; for (let k = 0; k < 30; k++) R3.s[k] = k * L / 29; for (let k = 0; k < 29; k++) R3.rest[k] = L / 29; R3.L = L; whipVine.userData.rope = R3;
    whipVine.material = vbMat; }
  if (GROSS.rimFeelers && GROSS.rimFeelers.mesh) GROSS.rimFeelers.mesh.material = vbMat;   // (the rim feelers are the same animal)
}
const _vb = { a: new V(), b: new V(), c: new V(), d: new V(), e: new V(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4() };
const vbSt = (x) => sst(x);
/* (open20, the taunt: the wrist and waist feelers rise out of the pit as the beat starts, on camera, and are held off her until their strikes) */
const vbT0 = (v) => OPEN_X > 0 && v.i === 2 ? T_TAUNT - 0.75 : OPEN_X > 0 && v.i === 3 ? T_TAUNT - 0.35 : v.cfg && v.cfg.lead ? Math.min(v.t0, v.t1 - v.cfg.lead) : v.t0;   // (the short feelers rise out of the pit earlier than v39.3's t0: not a T_ anchor)
/* the hole a feeler comes out of, and the burrow behind it (out into the earth and down) */
function vbHole(v) { if (!v.hole) { const d = v.root.clone().sub(PIT).setY(0).normalize(); v.hole = v.root.clone(); v.bdir = d.clone().multiplyScalar(0.75).add(new V(0, -0.66, 0)).normalize(); } return v.hole; }
/* the limb's own frame: origin at the grip, axis up the limb, e1 / e2 from the bone's own axes (so the coil turns with her limb) */
function vbFrame(v, T) {
  const [tp, axisEnd] = T[v.tgt], B = v.cfg.bone(), F = v.fr || (v.fr = { c: new V(), ax: new V(), e1: new V(), e2: new V() });
  F.c.copy(tp); F.ax.copy(axisEnd).sub(tp).normalize();
  B.updateWorldMatrix(true, false); const me = B.matrixWorld.elements;
  F.e1.set(me[0], me[1], me[2]); F.e1.addScaledVector(F.ax, -F.e1.dot(F.ax)); if (F.e1.lengthSq() < 1e-4) { F.e1.set(me[8], me[9], me[10]); F.e1.addScaledVector(F.ax, -F.e1.dot(F.ax)); }
  F.e1.normalize(); F.e2.crossVectors(F.ax, F.e1); return F;
}
/* where it meets her: fixed once per vine in her limb's frame, from the pose at the grab (rigAt, cached): the side the feeler comes from,
   turned a quarter round so its strike runs along the coil's tangent there (it meets the limb off-centre and wraps on) */
function vbEntry(v) {
  const key = escapeAt + branch; if (v.entK === key) return v.ent; v.entK = key;
  v.ent = rigAt(v.t1, () => { const T = vineTargets(), F = vbFrame(v, T), h = vbHole(v), from = vbApproachFrom(v, F.c).sub(F.c);
    from.addScaledVector(F.ax, -from.dot(F.ax)); if (from.lengthSq() < 1e-6) from.copy(F.e1); from.normalize();
    const th = Math.atan2(from.dot(F.e2), from.dot(F.e1)) - v.cfg.dir * Math.PI / 2; void h; return { th }; });
  return v.ent;
}
/* where the feeler comes from as it closes on a point p: over the lip if p is out on the clearing, else straight from its hole */
function vbApproachFrom(v, p) { const flat = p.clone().sub(PIT).setY(0), h = vbHole(v); return flat.length() > RIM - 0.1 ? PIT.clone().addScaledVector(flat.normalize(), RIM - 0.05).setY(0.25) : h.clone(); }
/* its path from the hole to p (over the lip when p is outside), and that path's length */
function vbPath(v, p, out) { const h = vbHole(v), flat = p.clone().sub(PIT).setY(0); out.length = 0; out.push(h.clone());
  if (flat.length() > RIM - 0.1) { const n = flat.normalize(); out.push(PIT.clone().addScaledVector(n, RIM - 0.28).setY(-0.12)); out.push(PIT.clone().addScaledVector(n, RIM + 0.02).setY(0.2)); }
  out.push(p.clone()); return polyLen(out); }
/* her limb's outline round the coil, sampled once per vine (cached like the entry) with her posed at the grab: the surface
   radius at each angle th past the entry, in the limb's frame, from the capsules of the limb it grips (cfg.parts) only. The coil is laid on it plus its gap, so the wound turns are rigid with
   her limb: they cannot creep along it or flicker as her proxy shifts frame to frame (they hug her real outline: hips wider than the
   waist ring, the calf wider than the ankle) */
const VB_RS_D = 0.08, VB_RS_N = 220, VB_SE = 1.4;   // (VB_SE: the strike's ease exponent (1.7 in round 17 a): a touch less late acceleration, so it lands at a speed its body can follow)
const vbCoilA = (C, th) => (C.a0 || 0.012) + C.rise * (th / (VB_W * VB_DTH));
function vbRadTab(v) {
  const key = escapeAt + branch; if (v.rsK === key) return v.rs; v.rsK = key;
  const ent = vbEntry(v), C = v.cfg, rs = new Float32Array(VB_RS_N), d = new V();
  const ci = C.parts.map((p) => BP.part.indexOf(p)).filter((i) => i >= 0);
  const sd = (x, y, z) => { let m = 1e9; for (const i of ci) m = Math.min(m, capAxisDist(i, x, y, z) - BP.r[i]); return m; };   // (this limb's own capsules: the outline of the limb it grips, not whatever lies against it then)
  rigAt(v.t1, () => { updateBodyProxy(); const F = vbFrame(v, vineTargets()); let r = C.rho;
    for (let j = 0; j < VB_RS_N; j++) { const th = ent.th + C.dir * j * VB_RS_D, a = vbCoilA(C, j * VB_RS_D);
      d.copy(F.e1).multiplyScalar(Math.cos(th)).addScaledVector(F.e2, Math.sin(th)); const ox = F.c.x + F.ax.x * a, oy = F.c.y + F.ax.y * a, oz = F.c.z + F.ax.z * a;
      for (let it = 0; it < 8; it++) { const nr = clamp(r - sd(ox + d.x * r, oy + d.y * r, oz + d.z * r), 0.35 * C.rho, 2.4 * C.rho); if (Math.abs(nr - r) < 2e-4) { r = nr; break; } r = nr; }
      rs[j] = r; }
    // the coil's tangent at its entry, in the world, at the grab: the strike's line (its cocked point is set back along this fixed
    // line, not along her ankle's live frame, which spins as she falls and would whip the cocked point round with a 1 m lever)
    const r0 = rs[0], th0 = ent.th, tg = F.e1.clone().multiplyScalar(-Math.sin(th0) * C.dir * r0).addScaledVector(F.e2, Math.cos(th0) * C.dir * r0).addScaledVector(F.ax, C.rise / (VB_W * VB_DTH));
    v.tanRef = tg.normalize();
    v.offRef = vbCoilPt(F, ent, C, rs, 0, 0.8 * v.r, new V()).sub(R.pelvis.getWorldPosition(new V()));   // (the grab point off her pelvis at the grab: where it hunts)
  });
  updateBodyProxy();
  for (let p = 0; p < 2; p++) for (let j = 1; j < VB_RS_N - 1; j++) rs[j] = 0.25 * rs[j - 1] + 0.5 * rs[j] + 0.25 * rs[j + 1];   // (no kinks in the outline)
  v.rs = rs; return rs;
}
let _vbR = 0;
function vbCoilPt(F, ent, C, rs, th, gap, out) {
  const x = clamp(th / VB_RS_D, 0, VB_RS_N - 1.001), j = Math.floor(x), r = lerp(rs[j], rs[j + 1], x - j) + gap, ang = ent.th + C.dir * th, a = vbCoilA(C, th);
  const cx = Math.cos(ang), sx = Math.sin(ang); _vbR = r;
  return out.copy(F.c).addScaledVector(F.ax, a).addScaledVector(F.e1, cx * r).addScaledVector(F.e2, sx * r);
}
/* the drive: what a feeler is doing at t (pure): which nodes are buried / wound / free, their targets, and an analytic shape for a seek */
const _vbPath = [], _vbP2 = [];
function vbDrive(v, t, T) {
  const R3 = v.rope, n = R3.n, C = v.cfg, up = _Y, NF = VB_NF;
  const t0 = vbT0(v), vis = !(t < t0 || (escapeAt === null && t >= T_SNAP + 0.05) || (escapeAt !== null && t0 >= escapeAt));
  const relCut = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null, relEsc = escapeAt !== null ? escapeAt : null;
  const relT = [relCut, relEsc].filter((x) => x !== null && t >= x).sort((a, b) => a - b)[0] ?? null;
  const reelD = v.tear ? 0.6 : 0.8, ret = relT !== null ? clamp((t - relT) / reelD, 0, 1) : 0;
  const D = { vis, relT, ret, rootVis: vis && ret < 1, stubVis: vis && relT !== null && t < relT + 2.6, attached: t >= v.t1 };
  if (!vis) return D;
  const ent = vbEntry(v), rs = vbRadTab(v), h = vbHole(v), F = vbFrame(v, T);   // (the entry and the outline first: their rigAt rewrites v.fr)
  const dur = v.t1 - t0, Ts = C.strike, tS = v.t1 - Ts, long = dur > 1;
  const taut = vineTaut(v, t), cinch = sm(v.t1 + 0.12, v.t1 + 0.5, t), pulse = 0.1 * taut;
  const loosen = relT !== null ? sm(relT, relT + 0.25, t) : 0;
  const gapF = (k) => R3.rr[k] * (lerp(1.55, C.tight || 0.62, cinch) - pulse) + 0.2 * v.r * loosen;   // (parted: a little give, the same for every turn so the held turns keep their spacing)
  // the coil: sigma (arc wound past the entry) -> a point; the entry E is sigma 0
  // the angle for an arc sigma comes from walking the coil on its real radius (it hugs her outline, which is not rho): the wound
  // material lies on the limb at its own length, never stretched round a thicker shin
  // where it hunts: her pelvis (it moves smoothly) plus the grab point's offset from it at the grab. The seek and the gather track that,
  // not her flailing wrist or striding ankle: tracking those swept the whole span round at their speed (30 m/s mid-span at the slash)
  const A = T.waist[0].clone().add(v.offRef);
  // the strike: the last Ts seconds before the grab; it comes from its own side (from the hole / over the lip) and turns onto the coil's
  // tangent only in its last stretch (the tangent alone can point down into the ground or round the far side of her)
  const from = vbApproachFrom(v, F.c), dir = A.clone().sub(from).setY(0); if (dir.lengthSq() < 1e-6) dir.set(away.x, 0, away.z); dir.normalize();
  const tanS = v.tanRef.clone().addScaledVector(dir, 0.7).normalize();   // (round 17 b: 1.5 -> 0.7: the links behind the tip came in up to 60 deg off the coil and overshot its wrap, 190 %)
  const back = long ? 1.15 : 0.85, hgt = long ? 0.42 : 0.55;
  const dP2 = tanS.clone().multiplyScalar(-0.35 * back).addScaledVector(up, 0.08), vArr = 3 * dP2.length() * VB_SE / Ts;   // the tip's speed as it meets her (m/s)
  const sigTip0 = D.attached ? R3.Lcoil * (1 - Math.exp(-(t - v.t1) * vArr / R3.Lcoil)) : 0;   // it wraps on at the strike's speed, slowing as it closes
  // a turn's gap by where it lies on the coil (its distance behind the tip sets its thickness, so its gap): round 17 b, the table was laid
  // at the tip's gap, and the thicker turns behind it, wider out, were laid 40 % further apart than their links (unseen while fully held)
  const rrAt = (dT) => v.r * (0.5 + 0.5 * sm(0, 0.9, dT)) * (1 + 0.85 * sm(0.9, 3.2, dT));
  const gapS = (sig) => rrAt(Math.max(0, sigTip0 - sig)) * (lerp(1.55, C.tight || 0.62, cinch) - pulse) + 0.2 * v.r * loosen;
  const dSg = R3.sc * 0.5, thTab = [0], pitch = C.rise / (VB_W * VB_DTH);
  for (let j = 0, th = 0; j * dSg < R3.Lcoil + 2 * R3.sc; j++) {
    const gS = gapS(j * dSg), p0 = vbCoilPt(F, ent, C, rs, th, gS, _vb.c), dth = dSg / Math.hypot(_vbR, pitch);
    const ch = vbCoilPt(F, ent, C, rs, th + dth, gapS((j + 1) * dSg), _vb.d).distanceTo(p0);   // (the chord, radius changes included: one correction)
    th += dth * clamp(dSg / Math.max(1e-5, ch), 0.25, 1.5); thTab.push(th); }
  const thAt = (sig) => { const x = Math.max(0, sig) / dSg, j = Math.min(Math.floor(x), thTab.length - 2); return lerp(thTab[j], thTab[j + 1], x - j); };
  const helix = (sig, k, out) => vbCoilPt(F, ent, C, rs, thAt(sig), gapF(k), out);
  // a wound turn's target: on the outline, then (live, outward only) clear of her as she bends now (a waist coil laid at the grab would
  // sink into her hip as she folds), and never under the clearing or the lip (her ankle lies on the ground once she is down)
  const helixT = (sig, k, out) => { const th = thAt(sig), g = gapF(k); vbCoilPt(F, ent, C, rs, th, g, out);
    if (BP.t !== null && char.visible) for (let it = 0, ex = 0; it < 2; it++) { const d = bodySD(out.x, out.y, out.z); if (d >= g - 0.004) break; ex = Math.min(ex + g - d, (C.push || 0.3) * C.rho); vbCoilPt(F, ent, C, rs, th, g + ex, out); }
    const rP = Math.hypot(out.x - PIT.x, out.z - PIT.z);
    if (rP > LIP_R + LIP_TUBE) { const fy = vbFloor(out.x, out.z, true) + 0.5 * R3.rr[k]; if (out.y < fy) out.y = fy; }
    else if (Math.abs(rP - LIP_R) < LIP_TUBE + 0.5 * R3.rr[k]) {   // (over the lip's roll: lifted onto its top, as its free neighbours are (16.79: a held turn in the roll, 162 %; 14.11: the waist's tip under it, 18 cm))
      const m = LIP_TUBE + 0.5 * R3.rr[k], dl = rP - LIP_R, top = LIP_Y0 + Math.sqrt(Math.max(0, m * m - dl * dl));
      if (out.y < top) out.y = lerp(out.y, top, sm(LIP_Y0 - m, LIP_Y0 - 0.4 * m, out.y) * (1 - sm(0.75 * m, m, Math.abs(dl)))); }   // (eased by depth and toward the roll's sides: continuous, no jump as a turn crosses it)
    const rQ = Math.hypot(out.x - PIT.x, out.z - PIT.z); if (out.y < -0.05 && rQ < RIM + 0.3) { const rm = funnelR(Math.max(out.y, -3.6)) - R3.rr[k]; if (rQ > rm && rQ > 1e-4) { const f = rm / rQ; out.x = PIT.x + (out.x - PIT.x) * f; out.z = PIT.z + (out.z - PIT.z) * f; } }
    if (FIX18 && BP.t !== null && char.visible && bodySD(out.x, out.y, out.z) < g - 0.004) offHer(out, g);   // (fix18: the lip's lift and the funnel's clamp ran after the push clear of her and set the waist's turns back into her hip, 14.07-14.15 tip 85 mm, 14.22-14.3 58 mm: clear of her again, last)   // (round 17 b: in the funnel a turn on her far side is kept inside its wall (her hips against it: 18 cm into the wall at 14.11))
    return out; };   // (on the clearing only: over the lip's roll a clamp would jump the turn up as she slides across it)
  const E = helix(0, n - 1, new V());
  // the cocked point: reared back along its approach and up, off where it hunts
  const Pc = A.clone().addScaledVector(dir, -back).addScaledVector(up, hgt); if (Pc.y < groundH(Pc.x, Pc.z) + 0.12) Pc.y = groundH(Pc.x, Pc.z) + 0.12;
  const P2 = E.clone().add(dP2);
  const lipO = h.clone().setY(0).sub(PIT.clone().setY(0)).normalize(), lat = new V(-dir.z, 0, dir.x);
  const PsAt = (gap, sway) => { const p = A.clone().addScaledVector(dir, -gap).addScaledVector(lat, sway); p.y = groundH(p.x, p.z) + 0.1 + 0.08 * Math.abs(Math.sin(openPh(t) * 3 + v.i)); return p; };
  const tC = tS - (long ? 0.4 : 0.28);    // the gathering beat: it draws back with its length held
  const em = long ? 0.5 : 0.32, sk0 = t0 + (long ? 0.45 : 0.24), sk1 = t0 + (long ? 0.95 : 0.52), gap0 = long ? 2.3 : 1.5;
  // the length it holds out of its hole while it gathers and strikes (so drawing its tip back bunches it)
  const cockRef = vbPath(v, PsAt(0.75, 0), _vbP2) * 1.22;
  let tip = null, outRef = 0, sigTip = -1;
  if (!D.attached) {
    if (t >= tS) {                                                         // the strike: accelerating along a low arc into E
      const x = (t - tS) / Ts, u = Math.pow(x, VB_SE);
      const P1 = Pc.clone().addScaledVector(up, 0.12), a = 1 - u;
      tip = Pc.clone().multiplyScalar(a * a * a).addScaledVector(P1, 3 * a * a * u).addScaledVector(P2, 3 * a * u * u).addScaledVector(E, u * u * u);
      outRef = cockRef;
    } else {
      // before the strike: it bursts up out of the pit and rears, writhing; slithers after her, low; gathers (rears back, its length held)
      const rear = PIT.clone().addScaledVector(lipO, RIM * 0.55).setY(Math.min(1.05, E.y + 0.9));
      const e = vbSt((t - t0) / em), seekW = sm(Math.max(sk0, t0 + 0.8 * em), sk1, t);   // (it has reared before it goes for her)
      const P = h.clone().lerp(rear, e).addScaledVector(side, 0.25 * Math.sin(openPh(t) * 7 + v.i) * e);
      const gap = lerp(gap0, 0.75, sm(sk0 + 0.15, tC, t)), sway = (long ? 0.28 : 0.16) * Math.sin(openPh(t) * 4.3 + v.i * 2) * (1 - sm(tC - 0.3, tC, t)), Ps = PsAt(gap, sway);
      if (seekW > 0) {   // over the lip to her, not through the funnel wall: along rear -> the lip's top toward her -> Ps
        const fl = Ps.clone().sub(PIT).setY(0), out2 = fl.length() > RIM - 0.1;
        if (out2) { const lp = PIT.clone().addScaledVector(fl.normalize(), RIM).setY(LIP_Y0 + LIP_TUBE + 0.25), a = P.distanceTo(lp), b = lp.distanceTo(Ps), d = seekW * (a + b);
          if (d < a) P.lerp(lp, d / Math.max(1e-4, a)); else P.copy(lp).lerp(Ps, (d - a) / Math.max(1e-4, b)); }
        else P.lerp(Ps, seekW); }
      outRef = lerp(vbPath(v, P, _vbPath) * 1.16 + 0.05, t < tC ? vbPath(v, Ps, _vbPath) * 1.22 : cockRef, seekW);
      if (OPEN_X > 0 && (v.i === 2 || v.i === 3)) { const tw = sm(t0 + 0.5, t0 + 1.15, t) * (1 - (HACK21 && v.i === 2 ? sm(tC - 0.14, tC, t) : sm(tC - 0.55, tC - 0.05, t))); /* (open21: the one she hacks at holds off until the blade has passed) */ if (tw > 0) { P.lerp(vbTauntPt(v, t, A, dir, lat), tw); D.taunt = tw; } }
      const g = vbSt((t - tC) / (tS - tC)); if (g > 0) P.lerp(Pc, g);
      tip = P;
    }
  } else {
    sigTip = sigTip0;
  }
  // how much of it is out of the hole
  let out;
  if (!D.attached) out = Math.max(outRef, vbPath(v, tip, _vbP2) * 1.14 + 0.08);
  else {
    // at the grab it holds what it had out (the span's follow-through runs on that slack), then it reels in taut; hauls tighten it
    const pE = vbPath(v, E, _vbPath), had = Math.max(cockRef, pE * 1.14 + 0.08), slack = lerp(1.14, 1.07, taut) + 0.04;
    out = lerp(had, pE * slack, sm(v.t1 + 0.12, v.t1 + 0.6, t)) + sigTip;
  }
  const outMax = R3.L - 0.05; out = Math.min(out, outMax);
  const sH = R3.L - out;                                                  // the material coordinate at the hole
  const rootS = relT !== null ? sH + (R3.s[NF - 1] - sH) * vbSt(ret) : sH;   // severed: the root side reels back into its hole
  D.sH = rootS; D.cutK = NF; D.free = NF;
  // per node
  for (let k = 0; k < n; k++) { const dTip = R3.L - R3.s[k]; R3.pin[k] = 0; R3.link[k] = k < n - 1 ? 1 : 0; R3.skipCap[k] = 0;
    R3.rr[k] = v.r * (0.5 + 0.5 * sm(0, 0.9, dTip)) * (1 + 0.85 * sm(0.9, 3.2, dTip)); }
  const bur = (k, out3) => out3.copy(h).addScaledVector(v.bdir, Math.max(0, rootS - R3.s[k]));
  const kH = (() => { let k = 0; while (k < n - 1 && R3.s[k + 1] <= rootS) k++; return k; })(); D.kH = kH;
  for (let k = 0; k <= Math.min(kH + 1, n - 1); k++) { const w = clamp((rootS - R3.s[k]) / (0.5 * R3.rest[Math.max(0, k - 1)] + 1e-4) + (k < kH ? 1 : 0), 0, 1); if (w > 0) { R3.pin[k] = k < kH ? 1 : w; setV(R3.tg, k, bur(k, _vb.a)); } }
  R3.pin[0] = 1;
  // muscle: a slow wave along the free span, stronger while it hunts and as it gathers; calm once it holds
  // (a force, m/s2: at the wave's ~5.4 rad/s a sway of about a / w^2, so 4.5 is ~15 cm; round 17 a3 had 26-34, ~1 m and 24 m/s mid-span)
  R3.wAmp = D.attached ? lerp(3, 0.8, sm(v.t1, v.t1 + 0.6, t)) : (long ? 4 : 4.5); if (relT !== null) R3.wAmp = 22 * (1 - ret);
  R3.wPh = t * (relT !== null ? 14 : 5.4) + v.i * 1.7; R3.wK = relT !== null ? 11 : 6.5;
  R3.damp = relT !== null ? 0.982 : VB_DAMP; R3.waveN = relT !== null || D.attached ? NF : n;
  // the landing: for a moment after the grab the links behind the tip are dragged (they carry the strike's speed into a tight turn)
  const land = D.attached && relT === null ? 1 - sm(v.t1, v.t1 + 0.25, t) : 0; R3.dK = land > 0 ? NF - 6 : 1e9; R3.dD = lerp(R3.damp, 0.9, land);
  const tipK = n - 1;
  if (!D.attached) { const gy = vbFloor(tip.x, tip.z, true) + R3.rr[tipK] + 0.03; if (tip.y < gy) tip.y = gy; R3.pin[tipK] = lerp(0.3, 1, sm(tS - 0.05, tS + 0.5 * Ts, t)); if (D.taunt) R3.pin[tipK] = Math.max(R3.pin[tipK], 0.62 * D.taunt); setV(R3.tg, tipK, tip); D.tip = tip; }   // (soft while it hunts: the tip trails its line, the body follows through)
  else {
    for (let k = NF; k < n; k++) { const sig = sigTip - (R3.L - R3.s[k]); if (sig < 0) continue;
      // (round 17 b: on the landing 2.5 coil steps (was 0.6): a turn takes hold as its free neighbours arrive, not at once 0.3 m ahead of them;
      //  back to 0.6 once it has landed, or the turns nearest the entry stay half held for good and stretch against each haul)
      const w = clamp(sig / (lerp(2.5, 0.6, sm(v.t1 + 0.15, v.t1 + 0.45, t)) * R3.sc), 0, 1); R3.pin[k] = relT !== null ? Math.min(w, 0.6) * (1 - sm(relT + (v.tear ? 0.06 : 0.14), relT + (v.tear ? 0.18 : 0.26), t)) : (k === tipK ? 1 : w);   // (round 17 b: the cut coil lets go over 0.12 s, not in one frame (14.82, 17.85: 116-135 %))
      helixT(sig, k, _vb.b); setV(R3.tg, k, _vb.b); R3.skipCap[k] = relT !== null ? (t < relT + 0.4 ? 1 : 0) : 1; }   // (round 17 b: a wound turn lies in its dent: it keeps off the rest of her (capsX) but not the limb it grips (a half-held turn was pushed out of it against its held neighbours, 200 %))
    if (sigTip < 1e-4 && relT === null) { R3.pin[tipK] = 1; setV(R3.tg, tipK, E); }
    if (relT !== null && t < relT + 0.4) for (let k = NF; k < n; k++) R3.skipCap[k] = 1;   // (the whole severed coil, its loose end too, lies in its dent while it lets go (17.89: the bite's loose end snagged on her, 330 %))
  }
  if (relT !== null) R3.link[NF - 1] = 0;
  else if (D.attached) { let kw = NF; while (kw < n - 1 && R3.pin[kw] <= 0) kw++; for (let k = Math.max(NF - 2, kw - 2); k < kw; k++) R3.skipCap[k] = 1; }   // (the two nodes into the first wound turn lie in its dent: they do not snag on her against its pin)
  if (D.attached && (relT === null || t < relT + 0.25)) { const rc = E.distanceTo(F.c.clone().addScaledVector(F.ax, F.ax.dot(E.clone().sub(F.c)))), rrC = R3.rr[n - 1];
    const k = sm(v.t1 + 0.05, v.t1 + 0.4, t) * (1 - loosen) * (1 + 0.35 * taut);
    D.dent = { c: F.c.clone().addScaledVector(F.ax, (C.a0 || 0.012) + C.rise * 0.5 * Math.min(1, sigTip / R3.Lcoil + 0.3)), ax: F.ax.clone(), half: C.rise * 0.5 + 1.2 * rrC,
      depth: (v.tgt === "waist" ? 0.016 : 0.011) * k, R: rc + rrC, crease: clamp(k, 0, 1) }; }
  // the analytic shape (a seek): buried nodes on the burrow, the free ones along the path, the wound ones on the coil
  const endP = D.attached ? E : tip; vbPath(v, endP, _vbPath);
  const freeEnd = D.attached ? Math.max(kH + 1, NF + Math.max(0, Math.floor((R3.Lcoil - sigTip) / R3.sc))) : n - 1;
  const pl = polyLen(_vbPath), shape = [];
  for (let k = 0; k < n; k++) {
    if (k <= kH) { shape.push(bur(k, new V())); continue; }
    if (k <= freeEnd) { const f = clamp((R3.s[k] - rootS) / Math.max(1e-3, R3.s[freeEnd] - rootS), 0, 1); let d = f * pl, i = 0; while (i < _vbPath.length - 2 && d > _vbPath[i].distanceTo(_vbPath[i + 1])) { d -= _vbPath[i].distanceTo(_vbPath[i + 1]); i++; }
      const seg = _vbPath[i].distanceTo(_vbPath[i + 1]) || 1; shape.push(_vbPath[i].clone().lerp(_vbPath[i + 1], clamp(d / seg, 0, 1)).addScaledVector(up, 0.12 * Math.sin(Math.PI * f))); continue; }
    shape.push(getV(R3.tg, k, new V()));
  }
  D.shape = shape;
  // the parted coil falls off her: (after its hold) its nodes are free; the analytic shape drops them to the ground
  if (relT !== null && t >= relT + 0.22) for (let k = NF; k < n; k++) { const p = shape[k]; p.y = Math.max(groundH(p.x, p.z) + R3.rr[k], p.y - 0.5 * Math.min(1, t - relT)); }
  return D;
}
/* open20, the taunt (T_TAUNT .. T_TAUNT1): where a feeler holds its tip while it stands over her. Pure in t.
   the wrist feeler (2) is the one that comes for her: it rears, creeps in on her face in a slow weave, draws back a hand's width, darts to within
   reach of her nose and stops, and sways back out of the machete's arc. The waist feeler (3) stands taller behind it and weaves, closing slowly.
   Slow sines only (0.3-0.4 Hz): a weave, never a tremble */
const HACK_F = side.clone().multiplyScalar(-0.756).addScaledVector(away, -0.655), HACK_L = side.clone().multiplyScalar(-0.655).addScaledVector(away, 0.756);   // (open21: from her head to the feeler, and square to that)
function vbTauntPt(v, t, A, dir, lat) {
  const w = t - T_TAUNT, hd = wp(R.head), fw = tauntW(t) - TAUNT_FEINT, p = new V(), mb = missBeat(t);   // (open22: the feint and the whip on the taunt's clock; the slow weave stays on the scene's)
  if (v.i === 2 && HACK21) {   // (open21: it comes at her face from her left, the side she is turned to; after the feint it hangs just inside her reach, and whips back as the blade comes)
    const creep = sm(0.7, 2.0, w), ant = sm(-0.32, -0.06, fw) * (1 - sm(-0.04, 0.05, fw)), dart = sm(-0.03, 0.1, fw) * (1 - sm(0.16, 0.34, fw)), hov = sm(0.16, 0.34, fw), whip = sm(0.37, 0.52, fw), calm = 1 - Math.max(dart, ant, whip);
    const gap = lerp(1.25, 0.6, creep) + 0.16 * ant - 0.38 * dart + 0.35 * hov + 0.4 * whip;
    p.copy(hd).addScaledVector(HACK_F, gap - 0.15 * whip).addScaledVector(HACK_L, 0.18 * Math.sin(w * 2.1 + 0.6) * calm - 0.42 * whip);   // (it whips ASIDE, just ahead of the edge, and stays in the frame: the gap is seen)
    p.y = hd.y + lerp(1.2, 0.3, creep) + 0.1 * ant - 0.22 * dart + 0.22 * whip + 0.05 * Math.sin(w * 2.6) * calm;
    if (mb > 0) { p.addScaledVector(HACK_F, 0.1 * mb).addScaledVector(HACK_L, 0.07 * Math.sin((t - T_MISS) * 5.2) * mb); p.y += 0.16 * mb; }   // (open22, the miss beat: untouched, it rears back up over her in a slow sway while her blade is down)
  } else if (v.i === 2) {
    const creep = sm(0.7, 2.0, w), ant = sm(-0.32, -0.06, fw) * (1 - sm(-0.04, 0.05, fw)), dart = sm(-0.03, 0.1, fw) * (1 - sm(0.3, 0.62, fw)), away2 = sm(0.3, 0.8, fw);
    const gap = lerp(1.25, 0.5, creep) + 0.16 * ant - 0.3 * dart + 0.34 * away2, calm = 1 - Math.max(dart, ant);
    p.copy(hd).addScaledVector(dir, -gap).addScaledVector(lat, (0.2 * Math.sin(w * 2.1 + 0.6) + 0.12 * away2) * calm);
    p.y = hd.y + lerp(1.2, 0.34, creep) + 0.1 * ant - 0.2 * dart + 0.22 * away2 + 0.05 * Math.sin(w * 2.6) * calm;
  } else {
    const close = sm(0.9, OPEN_X, w);
    p.copy(A).addScaledVector(dir, -lerp(1.25, 0.9, close)).addScaledVector(lat, -0.4 + 0.36 * Math.sin(w * 1.7 + 2.4));
    p.y = groundH(p.x, p.z) + lerp(1.55, 1.05, close) + 0.1 * Math.sin(w * 2.3 + 1);
  }
  return p;
}
/* the whip that misses: it rears out of its hole behind the log, lashes over her head onto the log and reels back in (fixed length) */
function vbWhipDrive(t) {
  const R3 = whipVine.userData.rope, n = R3.n, wt = t - (T_WHIP - 0.22), WR = 0.4;   // (round 17 b: it rises out of its hole over WR s before the crack, was 0.1 s (1000 m/s2 for the whole rear))
  const D = { vis: wt > -WR + 0.1 && wt < 1.4 && (escapeAt === null || t < escapeAt) }; if (!D.vis) return D;
  const root = PIT.clone().addScaledVector(away, 1.0).addScaledVector(side, 0.6).setY(-0.5), logPt = LOG.clone().addScaledVector(side, 0.55).setY(0.45);
  if (!whipVine.userData.bdir) { const d = root.clone().sub(PIT).setY(0).normalize(); whipVine.userData.bdir = d.multiplyScalar(0.75).add(new V(0, -0.66, 0)).normalize(); }
  const bdir = whipVine.userData.bdir, cock = sm(-WR + 0.1, 0.1, wt), lash = ((x) => x * x * (2 - x))(clamp((wt - 0.08) / 0.18, 0, 1)), back = ((x) => 0.5 * (x + x * x * (3 - 2 * x)))(clamp((wt - 0.5) / 0.86, 0, 1));   // (round 17 b: it lies across the log a beat, then drags back in, slow and even (half linear, half eased: was a 0.6 s smoothstep yank, 900 m/s2 at its tip))
  const Pc = root.clone().lerp(logPt, 0.25).add(new V(0, 1.5, 0)).addScaledVector(side, -0.3);
  const head = char.position.clone().add(new V(0, 1.2, 0));
  let tip = root.clone().add(new V(0, 0.3, 0)).lerp(Pc, cock);
  if (lash > 0) { const a = 1 - lash, P1 = Pc.clone().lerp(head, 0.6).add(new V(0, 0.9, 0)); tip = Pc.clone().multiplyScalar(a * a).addScaledVector(P1, 2 * a * lash).addScaledVector(logPt, lash * lash); }
  const pathL = root.distanceTo(Pc) + Pc.distanceTo(tip);
  const out = Math.min(R3.L - 0.05, Math.max(0.3, lerp(Math.max(pathL, root.distanceTo(tip) * 1.08), root.distanceTo(logPt) * 1.15, sm(0.5, 0.8, wt)) * (1 - 0.92 * back)));   // (blended: the switch at 0.45 jumped its burrow pins)
  const sH = R3.L - out;
  for (let k = 0; k < n; k++) { R3.pin[k] = 0; R3.link[k] = k < n - 1 ? 1 : 0; R3.skipCap[k] = 0; R3.rr[k] = 0.045 * lerp(1.2, 0.45, k / (n - 1)); }
  let kH = 0; while (kH < n - 1 && R3.s[kH + 1] <= sH) kH++;
  for (let k = 0; k <= kH; k++) { R3.pin[k] = 1; setV(R3.tg, k, _vb.a.copy(root).addScaledVector(bdir, sH - R3.s[k])); }
  R3.pin[0] = 1;
  const hold = 1 - sm(0.36, 0.52, wt); if (hold > 0) { R3.pin[n - 1] = hold; setV(R3.tg, n - 1, tip); }   // (the tip lets go of the log softly)
  // one crack, then the weight: the muscle wave dies out after the lash and the body is damped hard, so it drops and lies instead of buzzing
  const settle = sm(0.24, 0.45, wt); R3.wAmp = lerp(lerp(1.5, 4, sm(-0.05, 0.08, wt)), 0.3, settle); R3.wPh = t * 6; R3.wK = 7; R3.damp = lerp(0.986, 0.95, settle); R3.waveN = n; D.kH = kH; D.sH = sH;
  const pts = [root.clone(), Pc.clone().lerp(root, 0.3), tip.clone()], sh = resample(pts, n - kH);
  D.shape = []; for (let k = 0; k < n; k++) D.shape.push(k < kH ? _vb.a.copy(root).addScaledVector(bdir, sH - R3.s[k]).clone() : sh[k - kH]);
  return D;
}
/* one fixed step: verlet with gravity, the muscle wave, bending; length constraints; the ground, the lip, the funnel wall, the log, her */
function vbStep(R3, a, caps) {
  const n = R3.n, damp = R3.damp || VB_DAMP, h2 = ROPE_H * ROPE_H, gy = -GRAV * h2, P = R3.p, O = R3.o;
  for (let k = 0; k < n; k++) {
    const i = k * 3, w = lerp(R3.pin0[k], R3.pin[k], a);
    if (w >= 1) { O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2]; for (let j = 0; j < 3; j++) P[i + j] = lerp(R3.tg0[i + j], R3.tg[i + j], a); continue; }
    const dm0 = k >= (R3.dK ?? 1e9) ? R3.dD : damp, dm = PHONE.lite ? Math.pow(dm0, ROPE_H * 120) * ropeHr : dm0, vx = (P[i] - O[i]) * dm, vy = (P[i + 1] - O[i + 1]) * dm, vz = (P[i + 2] - O[i + 2]) * dm;
    O[i] = P[i]; O[i + 1] = P[i + 1]; O[i + 2] = P[i + 2];
    P[i] += vx; P[i + 1] += vy + gy; P[i + 2] += vz;
  }
  for (let k = 1; k < n - 1; k++) {
    const i = k * 3, w = lerp(R3.pin0[k], R3.pin[k], a); if (w >= 1) continue;
    if (R3.link[k - 1] && R3.link[k]) {
      // bending: a gentle pull toward the neighbours' midpoint (a muscular limb holds its line), and the muscle wave across it
      const mx = (O[i - 3] + O[i + 3]) * 0.5 - O[i], my = (O[i - 2] + O[i + 4]) * 0.5 - O[i + 1], mz = (O[i - 1] + O[i + 5]) * 0.5 - O[i + 2];
      P[i] += VB_BEND * mx; P[i + 1] += VB_BEND * my; P[i + 2] += VB_BEND * mz;
      if (R3.wAmp && k < (R3.waveN || n)) { const tx = O[i + 3] - O[i - 3], tz = O[i + 5] - O[i - 1], tl = Math.hypot(tx, tz) || 1, u = R3.s[k] / R3.L, q = Math.sin(R3.wPh - u * R3.wK * 6.283) * R3.wAmp * h2;
        P[i] += -tz / tl * q; P[i + 2] += tx / tl * q; P[i + 1] += 0.3 * Math.abs(q); }
    }
  }
  for (let k = 0; k < n; k++) { const i = k * 3, w = lerp(R3.pin0[k], R3.pin[k], a); if (w > 0 && w < 1) for (let j = 0; j < 3; j++) P[i + j] = lerp(P[i + j], lerp(R3.tg0[i + j], R3.tg[i + j], a), w); }
  for (let it = 0; it < VB_IT; it++) {
    if (it % 2 === 0) for (let k = 1; k < n - 1; k++) {                    // the kink limit: no joint folds past ~48 deg
      if (!R3.link[k - 1] || !R3.link[k]) continue; const i = (k - 1) * 3, j = (k + 1) * 3, wa = R3.pin[k - 1] >= 1 ? 0 : 1, wb = R3.pin[k + 1] >= 1 ? 0 : 1; if (wa + wb === 0) continue;
      const m = (R3.rest[k - 1] + R3.rest[k]) * VB_KINK, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6; if (d >= m) continue;
      const f = (d - m) / d / (wa + wb) * 0.5; P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb;
    }
    for (let kk = 0; kk < n - 1; kk++) {                                   // (round 17 b: the sweep alternates direction, so a pinned tip's pull reaches the short coil links behind it in one pass, not twelve: they stretched to 190 % as the strike landed)
      const k = it % 2 ? n - 2 - kk : kk; if (!R3.link[k]) continue;
      const i = k * 3, j = i + 3, wa = R3.pin[k] >= 1 ? 0 : 1 - 0.85 * R3.pin[k], wb = R3.pin[k + 1] >= 1 ? 0 : 1 - 0.85 * R3.pin[k + 1]; if (wa + wb < 1e-4) continue;
      const dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2], d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - R3.rest[k]) / d / (wa + wb);
      P[i] += dx * f * wa; P[i + 1] += dy * f * wa; P[i + 2] += dz * f * wa; P[j] -= dx * f * wb; P[j + 1] -= dy * f * wb; P[j + 2] -= dz * f * wb;
    }
    if (it % 3 === 2 || it === VB_IT - 1) { for (let k = 0; k < n; k++) if (R3.pin[k] < 1) { collidePoint(R3, k, R3.rr[k], caps);
        if (R3.skipCap[k] && R3.capsX) { R3.skipCap[k] = 0; collidePoint(R3, k, R3.rr[k], R3.capsX); R3.skipCap[k] = 1; } }   // (a node let into its dent still keeps off the rest of her: the lead-in to the right ankle's coil lay in her left shin)
      vbGround(R3); }
  }
}
/* the ground as a height field (the clearing and the lip's roll): nodes and the midpoints of their
   segments are lifted onto it, never pushed sideways, so a span that crosses the lip rides up over it instead of wedging in the crease
   between the lip and the wall (collidePoint resolves the lip and the wall one at a time); lifted nodes drag on it (friction) */
function vbFloor(x, z, log) {   // (the clearing, the lip's roll (and the log's top for a target); inside the lip the funnel's steep wall is left to collidePoint's radial rule)
  const r = Math.hypot(x - PIT.x, z - PIT.z), dl = r - LIP_R;
  let h = r >= RIM - 0.02 ? 0 : -9; if (Math.abs(dl) < LIP_TUBE) h = Math.max(h, LIP_Y0 + Math.sqrt(LIP_TUBE * LIP_TUBE - dl * dl));
  if (!log) return h;   // (simulated nodes meet the log as collidePoint's cylinder: its smoothed top as a floor too fights that and shakes them)
  const lt = logTop(x, z); return lt > 0 ? Math.max(h, lt) : h;   // (logTop is 0 off the log, not -inf)
}
/* the log's exact top (its drawn cylinder, as collidePoint has it) for a ball of radius rr at (x, z): a node or a segment that is in the
   log goes up over it, never out through its underside into the ground (dragged across the log, a span tunnelled under it) */
function vbLogTop(x, z, rr) {
  const dx = x - LOG.x, dz = z - LOG.z, l = dx * side.x + dz * side.z; if (Math.abs(l) >= LOG_HALF) return -9;
  const s = dx * away.x + dz * away.z, m = LOG_R + rr; return Math.abs(s) < m ? 0.2 + Math.sqrt(m * m - s * s) : -9;
}
function vbGround(R3) {
  const n = R3.n, P = R3.p, O = R3.o, k0 = (R3.kH || 0) + 1;   // (from the hole out: the burrow is under it by design)
  for (let k = k0; k < n; k++) { if (R3.pin[k] >= 1) continue; const i = k * 3, g = Math.max(vbFloor(P[i], P[i + 2]) + R3.rr[k], vbLogTop(P[i], P[i + 2], R3.rr[k])) - P[i + 1];
    if (g > 0) { P[i + 1] += g; O[i] = lerp(O[i], P[i], 0.3); O[i + 2] = lerp(O[i + 2], P[i + 2], 0.3); } }
  for (let k = k0; k < n - 1; k++) { if (!R3.link[k]) continue; const wa = R3.pin[k] >= 1 ? 0 : 1, wb = R3.pin[k + 1] >= 1 ? 0 : 1; if (!wa && !wb) continue;
    const i = k * 3, j = i + 3, mx = (P[i] + P[j]) * 0.5, my = (P[i + 1] + P[j + 1]) * 0.5, mz = (P[i + 2] + P[j + 2]) * 0.5;
    const rm = 0.5 * (R3.rr[k] + R3.rr[k + 1]), g = Math.max(vbFloor(mx, mz) + rm, vbLogTop(mx, mz, rm)) - my; if (g <= 0) continue;
    const f = g * 2 / (wa + wb); P[i + 1] += f * wa; P[j + 1] += f * wb; }
}
function vbOffHer(R3) {
  if (BP.t === null || !char.visible) return;
  for (let k = 1; k < R3.n; k++) { if (R3.pin[k] >= 1 || R3.skipCap[k]) continue; const o = k * 3; _rc.set(R3.p[o], R3.p[o + 1], R3.p[o + 2]); const x0 = _rc.x, y0 = _rc.y, z0 = _rc.z;
    for (let it = 0; it < 4; it++) { pushOffHer(_rc, R3.rr[k] * 0.75 + 0.002 * it, 1); if (bodySD(_rc.x, _rc.y, _rc.z) >= 0.002) break; }
    const dx = _rc.x - x0, dy = _rc.y - y0, dz = _rc.z - z0; if (dx || dy || dz) { R3.p[o] += dx; R3.p[o + 1] += dy; R3.p[o + 2] += dz; R3.o[o] += dx; R3.o[o + 1] += dy; R3.o[o + 2] += dz; } }
}
/* the tube: from the hole to the tip (the buried part is not drawn), its radius by its own material (thick where it is thick) */
function vbRad(v, R3, i0, i1, t, D) {
  const tk = vineTaut(v, t), wv = vineWave(v, t), sE = R3.s[VB_NF], sw = wv >= 0 ? lerp(D.sH, sE, wv) : -9;
  return (u) => { const x = i0 + u * (i1 - i0), k = Math.min(Math.floor(x), R3.n - 2), s = lerp(R3.s[k], R3.s[k + 1], x - k), dTip = R3.L - s;
    let r = v.r * (0.5 + 0.5 * sm(0, 0.9, dTip)) * (1 + 0.85 * sm(0.9, 3.2, dTip));
    r *= (1 + 0.08 * Math.sin(s * 31 + v.i)) * (1 + 0.06 * Math.pow(Math.abs(Math.sin(s * 57 + v.i)), 3));   // ring segments
    r *= 1 - 0.12 * tk * sm(0.6, 1.2, dTip) + 0.16 * Math.exp(-Math.pow((s - sw) / 0.22, 2));               // taut: drawn thinner; each haul a swelling travels down it to the hole
    if (dTip < 0.05) r *= lerp(0.45, 1, dTip / 0.05);
    return r; };
}
function vbPlaceAlong(v, R3, i0, i1, smp, glBase, glN, shown) {
  // glands and thorns fixed on its material (they come out of the hole with it, not slide along it)
  const map = (s) => { if (s < R3.s[i0] + 0.04) return -1; let k = i0; while (k < i1 - 1 && R3.s[k + 1] < s) k++; return clamp((k - i0 + (s - R3.s[k]) / Math.max(1e-5, R3.s[k + 1] - R3.s[k])) / (i1 - i0), 0, 1); };
  const curve = tubeSampler(smp.c, smp.tg);
  for (let k = 0; k < glN; k++) { const s = R3.L - lerp(1.1, 3.6, (k + 0.5) / glN), u = map(s);
    if (u < 0 || !shown) { vineLeaves.setMatrixAt(glBase + k, _vhide); continue; }
    const p = curve.getPointAt(u), T = curve.getTangentAt(u), a1 = new V().crossVectors(T, _Y); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
    const a2 = new V().crossVectors(T, a1), ang = k * 2.4 + v.i * 7, o = a1.multiplyScalar(Math.cos(ang)).addScaledVector(a2, Math.sin(ang));
    const sw = 1 + 0.45 * Math.pow(Math.max(0, Math.sin(_glandT * 4.2 - k * 0.9 + v.i * 7)), 3), rr = v.r * (1 + 0.85 * sm(0.9, 3.2, R3.L - s));
    _vlq.setFromUnitVectors(_Y, o); const sc = (0.016 + 0.008 * hash(k, v.i * 7)) * sw * rr / 0.05; _vls.set(sc, sc * 0.8, sc);
    vineLeaves.setMatrixAt(glBase + k, _vlm.compose(p.addScaledVector(o, rr * 0.85), _vlq, _vls)); }
  const th = v.thorns; th.visible = shown && S.clutter !== "lean"; if (!th.visible) return;
  for (let k = 0; k < THORN_N; k++) { const s = R3.L - lerp(0.85, 4.2, (k + 0.5) / THORN_N), u = map(s);
    if (u < 0) { th.setMatrixAt(k, _vhide); continue; }
    const p = curve.getPointAt(u), T = curve.getTangentAt(u), a1 = new V().crossVectors(T, _Y); if (a1.lengthSq() < 1e-4) a1.set(1, 0, 0); a1.normalize();
    const a2 = new V().crossVectors(T, a1).normalize(), ang = k * 2.39 + v.i, nn = a1.multiplyScalar(Math.cos(ang)).addScaledVector(a2, Math.sin(ang)).addScaledVector(T, -0.35).normalize();
    const rr = v.r * (1 + 0.85 * sm(0.9, 3.2, R3.L - s)); _vb.q.setFromUnitVectors(_Y, nn); _vls.set(0.8, 0.8, 0.8);
    th.setMatrixAt(k, _vlm.compose(p.addScaledVector(nn, rr + 0.018), _vb.q, _vls)); }
  th.instanceMatrix.needsUpdate = true;
}
let vbT = null, vbAcc = 0, vbKey = "", vbH = 1 / 120;
function updateVinesBold(t, T) {
  _glandT = t;
  const key = escapeAt + branch, dt = vbT === null ? 1 : t - vbT, reset = vbT === null || dt < 0 || dt > 0.25 || key !== vbKey;
  vbT = t; vbKey = key;
  if (char.visible) updateBodyProxy();
  const caps = herCapsules();
  const all = vines.map((v) => [v, v.rope, vbDrive(v, t, T)]); all.push([null, whipVine.userData.rope, vbWhipDrive(t)]);
  vines.forEach((v) => { if (!caps.length || !v.cfg || BP.t === null) { v.rope.capsX = null; return; } const own = new Set(v.cfg.parts.map((p) => BP.part.indexOf(p)));
    const X = caps.filter((c, i) => !own.has(i)); X.box = caps.box; v.rope.capsX = X; });   // (her capsules but the gripped limb's: for the nodes let into its dent)
  let steps = 0;
  let hr0 = 1, hLite = 0;
  if (PHONE.lite) { if (!reset && dt > 0) { steps = Math.min(8, Math.max(1, Math.ceil(dt * 30 - 1e-9))); hLite = clamp(dt / steps, 1 / 240, 1 / 30); hr0 = hLite / vbH; vbH = hLite; } }   // (mob20: see 13_vines ROPE_H)
  else if (!reset) { vbAcc += dt; steps = Math.min(30, Math.floor(vbAcc / ROPE_H)); vbAcc -= steps * ROPE_H; if (vbAcc > ROPE_H) vbAcc = 0; } else vbAcc = 0;
  for (const [v, R3, D] of all) {
    if (!D.vis) { R3.on = false; continue; }
    R3.kH = D.kH || 0;
    for (let k = 0; k < R3.n; k++) if (R3.pin0[k] <= 0 && R3.pin[k] > 0) { const i = k * 3; R3.tg0[i] = R3.tg[i]; R3.tg0[i + 1] = R3.tg[i + 1]; R3.tg0[i + 2] = R3.tg[i + 2]; }   // (a node that takes hold this frame starts from its own target, not one left over from frames ago (17.46: 204 %))
    if (reset || !R3.on) { D.shape.forEach((p, k) => { setV(R3.p, k, p); setV(R3.o, k, p); }); R3.tg0.set(R3.tg); R3.pin0.set(R3.pin); R3.on = true; ROPE_H = 1 / 120; ropeHr = 1; for (let s = 0; s < VB_PRE; s++) vbStep(R3, 1, caps); }
    else { if (hLite) ROPE_H = hLite; for (let s = 0; s < steps; s++) { ropeHr = s === 0 ? hr0 : 1; vbStep(R3, (s + 1) / steps, caps); } }
    if (v) { vbOffHer(R3); for (let k = 0; k < R3.n; k++) if (R3.pin[k] < 1) collidePoint(R3, k, R3.rr[k], null); vbGround(R3); }
    R3.tg0.set(R3.tg); R3.pin0.set(R3.pin);
  }
  ROPE_H = 1 / 120; ropeHr = 1;
  vines.forEach((v, vi) => {
    const D = all[vi][2], R3 = v.rope;
    v.mesh.visible = !!D.rootVis;
    if (D.rootVis) {
      const i0 = Math.max(0, D.kH), i1 = D.relT !== null ? VB_NF - 1 : R3.n - 1, smp = {};
      const rf = vbRad(v, R3, i0, i1, t, D);
      writeTube(v.mesh, R3, i0, i1, rf, smp, FIX18 && BP.t !== null && char.visible ? (c, u) => { const x = i0 + u * (i1 - i0), ka = Math.floor(x), kb = Math.min(ka + 1, R3.n - 1);
        if (R3.pin[ka] > 0 || R3.pin[kb] > 0 || R3.skipCap[ka] || R3.skipCap[kb]) return; const m = rf(u) * 0.75; if (bodySD(c.x, c.y, c.z) < m) offHer(c, m); } : null);   // (fix18: a free span's nodes are 22 cm apart: the curve between two clear of her cut through her forearm, 14.55-14.58 58 mm)
      vbPlaceAlong(v, R3, i0, i1, smp, vi * VLEAF_N, VLEAF_N, true);
    } else { placeThorns(v, null, false); placeVineLeaves(vi * VLEAF_N, null, 0, false, VLEAF_N); }
    v.stub.visible = !!D.stubVis;
    if (D.stubVis) writeTube(v.stub, R3, VB_NF, R3.n - 1, (u) => v.r * (0.95 - 0.3 * u) * (u > 0.9 ? lerp(1, 0.4, (u - 0.9) / 0.1) : 1) * (u < 0.06 ? lerp(0.5, 1, u / 0.06) : 1));
  });
  const WD = all[all.length - 1][2];
  whipVine.visible = !!WD.vis;
  if (WD.vis) { const smp = {}, R3 = whipVine.userData.rope, i0 = Math.max(0, WD.kH); writeTube(whipVine, R3, i0, R3.n - 1, (u) => { const s = lerp(R3.s[i0], R3.L, u); return 0.05 * lerp(0.35, 1.25, sm(0, 2.5, R3.L - s)); }, smp); placeVineLeaves(6 * VLEAF_N, tubeSampler(smp.c, smp.tg), 0.045, true, 5, 0.1, 0.6, 99); }
  else placeVineLeaves(6 * VLEAF_N, null, 0, false, 5);
  vineLeaves.instanceMatrix.needsUpdate = true; vbLeak(t);
  vbDentFrame(all.map((x) => x[2].dent));
  furrows.forEach((f) => { f.m.visible = t > f.at && (escapeAt === null || f.at < escapeAt || !f.lip); });
}
/* the cut ends leak (13_vines updateLeak, off the bold rope's cut end) */
function vbLeak(t) {
  let n = 0;
  for (const v of vines) {
    const relT = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null; if (relT === null || t < relT || t > relT + 2.6 || !v.rope.on) continue;
    const R3 = v.rope, e = (t < relT + 0.5 ? VB_NF - 1 : VB_NF) * 3, ex = R3.p[e], ey = R3.p[e + 1], ez = R3.p[e + 2], age = t - relT, per = Math.floor(LEAK_N / 3);
    for (let k = 0; k < per && n < LEAK_N; k++, n++) {
      const burst = k < 6, h1 = hash(k, v.i * 7 + 1), h2 = hash(k, v.i * 7 + 2), h3 = hash(k, v.i * 7 + 3);
      const a = burst ? age : ((age * 2.4 + k / per) % 1) * 0.42, live = burst ? (age < 0.5 ? 1 : 0) : (a < age ? 1 - sm(1.6, 2.6, age) : 0);
      const vx = (h1 - 0.5) * (burst ? 2.4 : 0.3), vz = (h2 - 0.5) * (burst ? 2.4 : 0.3), vy = burst ? 1 + 1.5 * h3 : -0.1;
      _lk.p.set(ex + vx * a, Math.max(groundH(ex + vx * a, ez + vz * a) + 0.005, ey + vy * a - 4.9 * a * a), ez + vz * a);
      const sc = live * (burst ? 0.02 : 0.012 + 0.008 * h3); _lk.s.set(sc, sc * (burst ? 1 : 1.8), sc);
      leakMesh.setMatrixAt(n, _lk.m.compose(_lk.p, _lk.q, _lk.s));
    }
  }
  leakMesh.visible = n > 0; leakMesh.count = n; if (n) leakMesh.instanceMatrix.needsUpdate = true;
}
/* ---------- her limbs dragged by the pull (pure in t; an applyPose post-pass) ----------
   On the grab the gripped limb is snatched toward the feeler (a sharp kick that rings out), and on each haul (vineTaut) it is drawn
   toward it; the waist feeler moves her hips. The limb's chain is swung about its root joint (hip / shoulder) so the ankle / wrist moves
   by the pull; never down into the ground. Wrists, ankles and the waist only. */
const VB_PULL = { ankleL: 0.075, ankleR: 0.075, wristL: 0.09, waist: 0.05 };
function vbPullAmt(v, t) {
  if (t < v.t1 || (escapeAt !== null && vbT0(v) >= escapeAt)) return 0;
  const relCut = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null, rel = Math.min(relCut ?? 1e9, escapeAt ?? 1e9);
  if (t >= rel + 0.12 || t >= T_SNAP) return 0;
  const x = t - v.t1, snatch = x < 0 ? 0 : (x / 0.07) * Math.exp(1 - x / 0.07) * (1 + 0.25 * Math.sin(x * 38) * Math.exp(-x / 0.12));
  const k = 0.9 * snatch + 0.55 * vineTaut(v, t) * sm(v.t1 + 0.2, v.t1 + 0.45, t);
  return k * (t > rel ? 1 - (t - rel) / 0.12 : 1) * (1 - sm(T_SNAP - 0.2, T_SNAP, t));
}
/* how much a feeler's hold is on at t (0..1): eased in on the grab, out on its release / the escape / the snap (pure in t) */
function vbHeldW(v, t, rampIn) {
  if (!v || t < v.t1 - 0.1 || (escapeAt !== null && vbT0(v) >= escapeAt)) return 0;
  const relCut = v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : null, rel = Math.min(relCut ?? 1e9, escapeAt ?? 1e9);
  return sm(v.t1 - 0.1, v.t1 + rampIn, t) * (1 - sm(rel, rel + 0.3, t)) * (1 - sm(T_SNAP - 0.3, T_SNAP, t));
}
/* swing a limb chain about its root joint so its end moves by `mv` (world); the same rotation vbPull uses */
function vbSwing(B, end, mv) {
  const root = B.getWorldPosition(_vb.b), v1 = _vb.c.copy(end).sub(root), v2 = _vb.d.copy(v1).add(mv);
  _vb.q.setFromUnitVectors(v1.normalize(), v2.normalize());
  const pq = B.parent.getWorldQuaternion(_vb.q2), wq = B.getWorldQuaternion(new THREE.Quaternion());
  B.quaternion.copy(pq.invert().multiply(_vb.q.multiply(wq))); B.updateMatrixWorld(true);
}
/* round 17 b: her other leg kept clear of the right ankle's coil while it holds (her legs lay together and the left shin ran through the
   coil): the shins are parted just enough at the knees that the free one clears the coil's outside (a steady few cm at the ankles, eased
   in and out with the hold; the thighs are left where the pose has them) */
const VB_GAP_MAX = 0.15;
function vbLegGap(t) {
  const v = vines.find((x) => x.tgt === "ankleR"), w = vbHeldW(v, t, 0.35); if (w <= 1e-4) return;
  const rsMax = v.rs ? Math.max(...Array.from(v.rs.subarray(0, 80))) : 2 * v.cfg.rho, iL = BP.part.indexOf("shinL");
  const want = rsMax + 1.7 * v.r + (iL >= 0 ? BP.r[iL] : 0.05) + 0.012;
  let used = 0;
  for (let it = 0; it < 2; it++) {   // (twice: a swing about the knee moves the ankle on an arc, so one pass falls short by ~25 %)
    const aR = R.legR.ankle.getWorldPosition(new V()), kR = R.legR.kn.getWorldPosition(new V()), u = kR.sub(aR).normalize();
    const l = R.legL.hp.getWorldPosition(new V()).sub(R.legR.hp.getWorldPosition(new V())); l.addScaledVector(u, -l.dot(u)); if (l.lengthSq() < 1e-6) return; l.normalize();
    const aL = R.legL.ankle.getWorldPosition(new V()), mL = aL.clone().lerp(R.legL.kn.getWorldPosition(new V()), 0.3);
    const sep = Math.min(aL.sub(aR).dot(l), mL.sub(aR).dot(l)), push = Math.min(clamp(want - sep, 0, VB_GAP_MAX) * w, VB_GAP_MAX - used); if (push < 1e-3) return; used += push;
    // at the knees, not the hips: the thighs stay together (a hip swing pushed her left thigh into the waist feeler's coil); the free shin takes
    // most of it, the held one gives the rest the other way (its coil turns with it); the lower leg's share is smaller if she lies on her side
    const fL = l.y > -0.3 ? 0.65 : 0.25;
    vbSwing(R.legL.kn, R.legL.ankle.getWorldPosition(new V()), l.clone().multiplyScalar(push * fL)); char.updateMatrixWorld(true);
    vbSwing(R.legR.kn, R.legR.ankle.getWorldPosition(new V()), l.clone().multiplyScalar(-push * (1 - fL))); char.updateMatrixWorld(true);
  }
}
/* her tail tucked in fear while the waist feeler holds her (it lay across the coil's band, out from the small of her back), so it leaves
   her below the coil. Round 3: down and out past her right hip, not back toward the lens behind her (round 2's 1 rad tuck about her
   spine's axis swung the tip back at the close 17.4-17.6 angles). The root aims along VB_TUCK_DIR (her pelvis frame: down, lateral +
   toward her left hip, back; the right hip measured best, the film camera never within 0.84 m of the tip), then the tail's middle lays
   its tip along the same line, so its curl does not turn it back out. Held until the snap (the tail is below frame there): easing it
   out over the last 0.3 s put it back through the waist coil. */
const VB_TUCK_DIR = [0.6, -0.85, 0.25];   // (down, her left hip +, back): out past her right hip, clear of her legs
const VB_TUCK_MID = 0.7;
function vbTuckAim(B, base, tip, want, w) {
  const d = tip.clone().sub(base), L = d.length(); if (L < 1e-4) return; d.divideScalar(L);
  const ang = Math.acos(clamp(d.dot(want), -1, 1)) * w; if (ang < 1e-3) return;
  const axr = new V().crossVectors(d, want); if (axr.lengthSq() < 1e-8) return; axr.normalize();
  vbSwing(B, tip, tip.clone().sub(base).applyAxisAngle(axr, ang).add(base).sub(tip));
}
function vbTailTuck(t, fade = 1) {
  // release in two halves: the tail first swings from her flank to the round-2 line (down and back, 1 rad off her spine's axis, which
  // lets go clear of the coil; straight from the flank it swept back through the coil's band), then lets go
  const v = vines.find((x) => x.tgt === "waist"); if (!v || !R.tail || R.tail.length < 4 || t < v.t1 - 0.1 || (escapeAt !== null && vbT0(v) >= escapeAt)) return;
  const rel = Math.min(v.cutAt !== undefined && (escapeAt === null || v.cutAt < escapeAt) ? v.cutAt : 1e9, escapeAt ?? 1e9);
  const out = sm(rel, rel + 0.3, t), back1 = clamp(out * 2, 0, 1), w = sm(v.t1 - 0.1, v.t1 + 0.3, t) * (1 - clamp(out * 2 - 1, 0, 1)) * fade;
  if (w <= 1e-4) return;
  const n = R.tail.length, pc = R.pelvis.getWorldPosition(new V()), ax = R.spine.getWorldPosition(new V()).sub(pc).normalize();
  const lat = R.legL.hp.getWorldPosition(new V()).sub(R.legR.hp.getWorldPosition(new V())); lat.addScaledVector(ax, -lat.dot(ax)); if (lat.lengthSq() < 1e-8) return; lat.normalize();
  const back = new V().crossVectors(lat, ax).normalize();   // (lat x up = her back for a right-handed rig; checked by the tail's own lie below)
  const t0 = R.tail[0].getWorldPosition(new V()); if (t0.clone().sub(pc).dot(back) < 0) back.negate();
  const want = ax.clone().multiplyScalar(-VB_TUCK_DIR[0]).addScaledVector(lat, VB_TUCK_DIR[1]).addScaledVector(back, VB_TUCK_DIR[2]).normalize();
  if (back1 > 0) want.lerp(back.clone().multiplyScalar(Math.cos(1)).addScaledVector(ax, -Math.sin(1)), back1 * back1 * (3 - 2 * back1)).normalize();
  const m = Math.min(3, n - 2);
  vbTuckAim(R.tail[0], t0, R.tail[m].getWorldPosition(new V()), want, w);
  R.tail[0].updateMatrixWorld(true);
  vbTuckAim(R.tail[m], R.tail[m].getWorldPosition(new V()), R.tail[n - 1].getWorldPosition(new V()), want, w * VB_TUCK_MID);
}
function vbPull(t) {
  if (EASE21 && VINES_BOLD && t > T_SNAP && t < T_SNAP + 0.4) { char.updateMatrixWorld(true); vbTailTuck(t, 1 - sm(T_SNAP, T_SNAP + 0.4, t)); return; }   // (open21: the tuck of her tail under the waist coil stopped dead at the snap with its weight at 1: the tail flipped 106 deg in a frame (bone_turn 23.65). It lets go over 0.4 s.)
  if (!VINES_BOLD || t < T_TRIP || t > T_SNAP) return;
  let any = false; const amt = vines.map((v) => { const a = vbPullAmt(v, t); if (a > 1e-4) any = true; return a; });
  char.updateMatrixWorld(true);
  if (any) vines.forEach((v, i) => { const a = amt[i] * VB_PULL[v.tgt]; if (a <= 1e-4) return;
    const h = vbHole(v), chain = { ankleL: [R.legL.hp, R.legL.ankle], ankleR: [R.legR.hp, R.legR.ankle], wristL: [R.armL.sh, R.armL.hand] }[v.tgt];
    const end = chain ? chain[1].getWorldPosition(_vb.a) : R.pelvis.getWorldPosition(_vb.a), toward = vbApproachFrom(v, end).sub(end); if (toward.lengthSq() < 1e-6) return; toward.normalize();
    if (end.y < groundH(end.x, end.z) + 0.25 && toward.y < 0) { toward.y = 0; if (toward.lengthSq() < 1e-6) return; toward.normalize(); }
    void h;
    if (!chain) { char.position.addScaledVector(toward, a); char.updateMatrixWorld(true); return; }
    const root = chain[0].getWorldPosition(_vb.b), v1 = _vb.c.copy(end).sub(root), v2 = _vb.d.copy(v1).addScaledVector(toward, a);
    _vb.q.setFromUnitVectors(v1.normalize(), v2.normalize());
    const B = chain[0], pq = B.parent.getWorldQuaternion(_vb.q2), wq = B.getWorldQuaternion(new THREE.Quaternion());
    B.quaternion.copy(pq.invert().multiply(_vb.q.multiply(wq))); B.updateMatrixWorld(true); });
  char.updateMatrixWorld(true); vbLegGap(t); vbTailTuck(t);   // (after the pulls: the right ankle's pull toward its hole swung it back against the left shin)
}
try { if (VINES_BOLD) { const _applyPose1 = applyPose; applyPose = function (P, t) { _applyPose1(P, t); vbPull(t); }; } }
catch (e) { console.warn("vbPull not hooked", e); }
if (VINES_BOLD) { const _uv0 = updateVines; updateVines = function (t, T) { return updateVinesBold(t, T); }; void _uv0; }
/* ---------- the coil dents her: a band round the gripped limb's axis pressed in under each coil, a little proud either side, its skin
   darker where it is squeezed (a vertex stage on every material of hers, after skinning, world space; chained onto 12a6's hook the same
   way; both model sets). uVbN = 0 outside the grabs. Pure in t (set from the drive each frame). ---------- */
const VB_DN = 5;
const VBU = { uVbN: { value: 0 }, uVbC: { value: Array.from({ length: VB_DN }, () => new V()) }, uVbA: { value: Array.from({ length: VB_DN }, () => new V(0, 1, 0)) },
  uVbP: { value: Array.from({ length: VB_DN }, () => new THREE.Vector4(1, 0, 0, 0)) } };
const VB_GLSL = `
uniform float uVbN; uniform vec3 uVbC[${VB_DN}]; uniform vec3 uVbA[${VB_DN}]; uniform vec4 uVbP[${VB_DN}];
float vbCr = 0.0;
void vbDent(inout vec3 p) {
  for (int i = 0; i < ${VB_DN}; i++) {
    if (float(i) >= uVbN) break;
    vec4 P = uVbP[i]; vec3 q = p - uVbC[i]; float a = dot(q, uVbA[i]); vec3 r = q - a * uVbA[i]; float rl = length(r), x = abs(a) / P.x;
    if (x >= 1.7 || rl > P.z || rl < 1e-4) continue;
    float pr = 1.0 - smoothstep(0.55, 1.0, x), e = (x - 1.2) / 0.22, bg = 0.3 * exp(-e * e), wr = 1.0 - smoothstep(0.78 * P.z, P.z, rl);
    p -= r / rl * min(0.45 * rl, P.y * (pr - bg) * wr);
    vbCr = max(vbCr, P.w * pr * wr);
  }
}
`;
function vbPatch(sh, lit) {
  const SK = "#include <skinning_vertex>"; if (!sh.vertexShader.includes(SK)) return;
  Object.assign(sh.uniforms, VBU);
  const cr = lit && sh.fragmentShader.includes("#include <dithering_fragment>");
  if (cr) sh.fragmentShader = "varying float vVbCr;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", "gl_FragColor.rgb *= 1.0 - 0.34 * clamp(vVbCr, 0.0, 1.0);\n#include <dithering_fragment>");
  sh.vertexShader = (cr ? "varying float vVbCr;\n" : "") + VB_GLSL + sh.vertexShader.replace(SK, SK + `${cr ? "\n  vVbCr = 0.0;" : ""}
  if (uVbN > 0.5) {
    vec3 vbW = (modelMatrix * vec4(transformed, 1.0)).xyz, vbW0 = vbW; vbDent(vbW);${cr ? " vVbCr = vbCr;" : ""}
    mat3 vbM = mat3(modelMatrix); vec3 vbD = vbW - vbW0; transformed += vec3(dot(vbM[0], vbD), dot(vbM[1], vbD), dot(vbM[2], vbD)) / dot(vbM[0], vbM[0]);
  }`);
}
if (VINES_BOLD) {
  const seen = new Set();
  char.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || seen.has(m) || m.isShaderMaterial) continue; seen.add(m);
    const base = m.onBeforeCompile, key0 = m.customProgramCacheKey(), lit = !m.isMeshBasicMaterial;
    m.onBeforeCompile = (sh, r) => { if (base) base.call(m, sh, r); vbPatch(sh, lit); };
    m.customProgramCacheKey = () => key0 + "|vbd"; m.needsUpdate = true; } });
}
function vbDentFrame(list) {
  let n = 0;
  for (const d of list) { if (!d || n >= VB_DN || d.depth < 1e-4) continue; VBU.uVbC.value[n].copy(d.c); VBU.uVbA.value[n].copy(d.ax); VBU.uVbP.value[n].set(d.half, d.depth, d.R, d.crease); n++; }
  VBU.uVbN.value = n;
}
