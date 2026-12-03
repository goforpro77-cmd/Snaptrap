/* ---------- the two sphincters as one piece of flesh with the tubes round them ----------
   They used to be rings of separate gum balls: open, they stood out through the wall (from outside the gut a stack of discs round the
   tube), shut, a slit of air between their outer edges and the dome, and from inside each read as its own glossy piece. Now:
   * the WALL round each ring is sampled where the soft bodies have it this frame (sphWallR: the funnel's fine grid round the throat, the
     stomach's round the cardia; radius from the ring's axis at a height, on a bearing);
   * the LOBES (still the ring's children: lobesAvoid, the iris fangs, the strands and the checks read them) keep their outer edge ON that
     wall: opening thins each one back into the wall instead of sliding it out through it (setSphincter, 07a), and where she is in the ring
     lobesAvoid (11b) squeezes a lobe thinner, its outer edge still on the wall, rather than sliding it out. They are no longer drawn;
   * the COLLAR is what is drawn: one mesh per ring, a puckered half-donut whose two edges lie on the wall (a few mm inside the lumen) above
     and below the ring's plane and whose lip runs through the lobes' inner edges, pads at the lobes and creases between; so the ring is
     continuous with the tube at all times, at full clamp and full open;
   * the THROAT JUNCTION: the funnel's bottom edge and the gullet's first ring are one ring (the funnel's own, where the gullet starts,
     sphJunction): the gullet's first rows bend onto it, the funnel ends on it (it used to end 7 cm lower, a ledge round a tilted tube);
   * the CARDIA'S NECK is sewn to the gullet's end ring as the gullet has it THIS frame (stoNeckLive), not its rest shape. ---------- */
const COL_ROUND = 0.9, COL_OVAL = 0.4, COL_SHIFT = 0.8, COL_H3 = 0.3, COL_RELAX = 0.014, COL_BITE_IN = 0.2, COL_CORE_MG = 0.005, COL_SLOPE = 0.9, COL_SA = LOOK.ps1 ? 3 : 8, COL_NE = LOOK.ps1 ? 7 : 11, COL_NP = COL_NE + 2, COL_EMB = LOOK.ps1 ? -0.01 : -0.005, COL_FIL = 0.035;
const THR_YJ = -3.55, THR_W = 8; let JUNC_PAD = 0;   // (JUNC_PAD: extra room the weld leaves her while the throat chews at her, set by sphUpdate)
                                               // where the funnel ends and the gullet starts; the gullet rows that bend onto it
const SPH_SX0 = 0.012;                                                         // the thinnest a lobe is squeezed (m, its radial semi-axis)
/* wall columns by bearing: a sorted list of each column's bearing, and for a bearing the two columns either side and the share between */
function sphColumns(az) {
  const n = az.length, ord = az.map((a, i) => [((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), i]).sort((p, q) => p[0] - q[0]);
  return (a) => { a = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); let k = 0; while (k < n && ord[k][0] <= a) k++;
    const lo = ord[(k - 1 + n) % n], hi = ord[k % n], span = ((hi[0] - lo[0]) + 2 * Math.PI) % (2 * Math.PI) || 1e-6, f = (((a - lo[0]) + 2 * Math.PI) % (2 * Math.PI)) / span;
    return [lo[1], hi[1], clamp(f, 0, 1)]; };
}
/* each ring in its own frame: local y up the tube (the funnel for the throat), bearings a round it from local x toward local z. colR(c, y)
   is the wall's radius from the ring's axis on wall column c at local height y; out (optional) gets the point's local x, z (throat) */
const CAR_ROW = (GUL_LEN - CAR_M) / GUL_LEN * GUL_SEGF;                         // the cardia ring's place in the gullet's fine rows
const SPHW = {
  thr: { ring: throatRing, y0: 0,
    cols: sphColumns(Array.from({ length: funWall.colsF - 1 }, (_, c) => { const b = funWall.base, o = (c * funWall.rowsF) * 3; return Math.atan2(b[o + 2], b[o]); })),
    colR: (c, yl, out) => { const W = funWall, WS = W.WS, np = W.rowsF, b = c * np, y = throatRing.position.y + yl; let j = 0; while (j < np - 2 && WS[(b + j + 1) * 3 + 1] < y) j++;
      const o0 = (b + j) * 3, o1 = o0 + 3, y0 = WS[o0 + 1], y1 = WS[o1 + 1], f = clamp((y - y0) / ((y1 - y0) || 1e-6), 0, 1);
      if (out) { out[0] = lerp(WS[o0], WS[o1], f); out[1] = lerp(WS[o0 + 2], WS[o1 + 2], f); }
      return lerp(Math.hypot(WS[o0], WS[o0 + 2]), Math.hypot(WS[o1], WS[o1 + 2]), f); } },
  car: { ring: cardiaRing, y0: 0,
    cols: (() => { const W = gulWall, b = W.base, cols = W.colsF, r = Math.round(CAR_ROW), c0 = gulletCurve.getPointAt(r / GUL_SEGF), q = cardiaRing.quaternion.clone().invert(), v = new V();
      return sphColumns(Array.from({ length: cols - 1 }, (_, c) => { const o = (r * cols + c) * 3; v.set(b[o] - c0.x, b[o + 1] - c0.y, b[o + 2] - c0.z).applyQuaternion(q); return Math.atan2(v.z, v.x); })); })(),
    /* the gullet's fine grid round its centre line, between the two rows either side of local height yl (up the tube: rows nearer the throat) */
    colR: (c, yl) => { const W = gulWall, WS = W.WS, cols = W.colsF, GC = gulF.C, x = clamp(CAR_ROW - yl / GUL_LEN * GUL_SEGF, 0, GUL_SEGF), r0 = Math.min(GUL_SEGF - 1, Math.floor(x)), f = x - r0;
      const rad = (r) => { const o = (r * cols + c) * 3; return hyp3(WS[o] - GC[r * 3], WS[o + 1] - GC[r * 3 + 1], WS[o + 2] - GC[r * 3 + 2]); };
      return lerp(rad(r0), rad(r0 + 1), f); } },
};
/* the wall's radius round a ring at height y on bearing a (the ring's own frame: (cos a, 0, sin a)) */
function sphWallR(S, a, y) { const [c0, c1, f] = S.cols(a); return lerp(S.colR(c0, y), S.colR(c1, y), f); }
/* each lobe's wall radius (in the ring's plane), for setSphincter */
function sphLobeWall(g) { const S = g === throatRing ? SPHW.thr : SPHW.car, W = g.userData.wallR || (g.userData.wallR = new Float32Array(g.children.length));
  g.children.forEach((m, i) => { W[i] = sphWallR(S, m.userData.a, S.y0); }); return W; }

/* -- the collar: COL_NP profile rows x (n * COL_SA + 1) columns, in the ring's frame (a child of the scene at the ring's centre) -- */
/* the gullet's own lining (the same paint, tile and veins), mapped flat across the ring in its own frame each frame: a paint wrapped round
   the ring (u round, v across the profile) converged on the shut lip as a starburst of needles */
const collarMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x7c6262, map: gulletTex, bumpMap: gulletBump, bumpScale: 0.012, side: THREE.DoubleSide, specular: 0x1a1010, shininess: 110 }),
  { vein: gutVeinMask, rep: [1 / 3, 2 / GUL_TILE_V], veinCol: 0xb02838, veinBase: 0.03, rimCol: 0x701628, rim: 0.3 });
const COL_TU = 1 / (0.25 * NRG), COL_TV = 1 / (0.25 * GUL_TILE_V);             // (gulletTex repeats NRG x GUL_TILE_V: a ~0.25 m tile, as on the wall)
function sphCollar(S) {
  const g = S.ring, n = g.children.length, NA = n * COL_SA, nv = (NA + 1) * COL_NP, geo = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(nv * 2);
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  for (let a = 0; a <= NA; a++) for (let p = 0; p < COL_NP; p++) { const v = a * COL_NP + p; uv[v * 2] = a / NA * n * 0.5; uv[v * 2 + 1] = p / (COL_NP - 1); }
  for (let a = 0; a < NA; a++) for (let p = 0; p < COL_NP - 1; p++) { const q = a * COL_NP + p, r = q + COL_NP; idx.push(q, r, q + 1, q + 1, r, r + 1); }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new V(), 0.95);
  const mesh = new THREE.Mesh(geo, collarMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.position.copy(g.position); mesh.quaternion.copy(g.quaternion); scene.add(mesh);
  g.children.forEach((m) => { m.visible = false; });                           // (the lobes stay: they are the collar's lip, and what lobesAvoid, the fangs and the checks use)
  S.collar = { mesh, n, NA, map: Array.from({ length: NA + 1 }, (_, a) => S.cols(a / NA * 2 * Math.PI)), rP: new Float32Array(NA + 1), rT: new Float32Array(NA + 1), rB: new Float32Array(NA + 1), inR: new Float32Array(NA + 1), hv: new Float32Array(NA + 1), inC: new Float32Array(NA + 1) };
  return S.collar;
}
const _cv = new V();
/* her body without her arms and tail (BP clusters 0 torso, 1 head, 4 / 5 legs): what the ring closes round as one round muscle; an arm or the
   tail in it only bulges the lip where it is */
function sphCoreSD(x, y, z) { let m = 1e9; const CL = BP.clusters;
  for (let k = 0; k < CL.length; k++) { if (k === 2 || k === 3 || k === 6) continue; const C = CL[k], dc = Math.hypot(x - C.c.x, y - C.c.y, z - C.c.z) - C.R; if (dc > m) continue;
    for (let i = C.i0; i < C.i1; i++) m = Math.min(m, capAxisDist(i, x, y, z) - BP.r[i]); }
  return m; }
/* the ring chewing at her (10_pose throatChew / sphChew / chewDrag, set by sphUpdate): bite bunches the pads up along her, dy drags the lip
   along with her (down the tube as she lurches on, back up as she slips), roll turns the creases round a little with each pump */
const CW = { bite: 0, dy: 0, roll: 0, ph: 0, lb: 0 };
/* (round 7's rolling swells of this collar's face, sphRoll / COL_RB / CW.ra, are gone: round 8 draws the lobes as bulbs, sphBulbUpdate below) */
/* SPH_LOBES: the fat rolling bulbs drawn on the collar ("lobes", the default since round 8) or the round-5/6 collar drawn ("classic"): the
   page's "Sphincters" button (localStorage snaptrap-sph, then a reload, like the sleeve). The grip-and-slip slides and the gullet mouth's
   parting are in both */
const SPH_LOBES = (() => { try { return localStorage.getItem("snaptrap-sph") !== "classic"; } catch (e) { return true; } })();   // (round 8: the fat bulbs are the default)
function sphCollarUpdate(S, open) {
  const C = S.collar || sphCollar(S), g = S.ring, n = C.n, NA = C.NA, mesh = C.mesh; mesh.visible = g.visible; if (C.bulb) C.bulb.mesh.visible = false; if (!g.visible) return;
  mesh.position.copy(g.position); mesh.quaternion.copy(g.quaternion);   // (in the ring's frame as it is now: if the tube's end moves, the ring and what is drawn of it go with it)
  const P = mesh.geometry.attributes.position.array, y0 = S.y0, ch = g.children; g.updateMatrixWorld();
  let HV = 0; for (const m of ch) HV = Math.max(HV, m.scale.y * 1.02);
  const yT = S.y0 + HV + COL_FIL, yB = Math.max(S.y0 - HV - COL_FIL, S === SPHW.thr ? THR_YJ - g.position.y + 0.004 : -1e9),   // (the throat's lower edge no lower than the junction: below it is the gullet)
    body = gutS.body && BP.t !== null, bx = BP.box, gp = g.position;
  const near = body && !(gp.x < bx[0] - 0.6 || gp.x > bx[3] + 0.6 || gp.y < bx[1] - 0.6 || gp.y > bx[4] + 0.6 || gp.z < bx[2] - 0.6 || gp.z > bx[5] + 0.6), lens = cam.position, lensNear = lens.distanceTo(gp) < 0.9;
  for (let a = 0; a <= NA; a++) {
    const az = a / NA * 2 * Math.PI, u = a / NA * n, i0 = Math.floor(u) % n, i1 = (i0 + 1) % n, fr = u - Math.floor(u), cw = 0.5 - 0.5 * Math.cos(Math.PI * fr), crease = Math.pow(Math.sin(Math.PI * (fr + CW.roll)), 2);   // (the creases roll round as it works at her)
    const m0 = ch[i0], m1 = ch[i1], in0 = Math.hypot(m0.position.x, m0.position.z) - 0.96 * m0.scale.x, in1 = Math.hypot(m1.position.x, m1.position.z) - 0.96 * m1.scale.x;
    const Mc = C.map[a], wR = (y) => lerp(S.colR(Mc[0], y), S.colR(Mc[1], y), Mc[2]);   // (the wall columns either side of this bearing, worked out once)
    const rP = a === NA ? C.rP[0] : wR(S.y0), rT = a === NA ? C.rT[0] : wR(yT), rB = a === NA ? C.rB[0] : wR(yB);
    const shut = 1 - sm(0.05, 0.3, open);                                   // (shut, the pads meet in a smooth pucker: the creases between them read from up the tube as a star round a dark hole)
    let inR = Math.min(lerp(in0, in1, cw) + (0.006 * (1 - shut) + 0.03 * open) * crease, rP - 0.02), hv = lerp(m0.scale.y, m1.scale.y, cw) * (1 - 0.22 * (1 - 0.7 * shut) * crease) * (1 + 0.55 * CW.bite);   // (each bite bunches the pads up along her)
    inR = Math.max(inR * (1 - 0.6 * shut), 0.0015);
    // the profile, top edge (s 1) through the lip (s 0) to the bottom edge (s -1), even in height; each point stands in from the wall at its own
    // height by (rw - inR) (1 - q^2)^1.5, q its height over the pad's (hv + COL_FIL): it leaves the wall tangent to it and rounds over at the
    // lip (it used to leave the wall square, cos^0.8 of an even angle: a ~90 deg crease all round the collar's foot, more with the creases)
    const hT = hv + COL_FIL, hB = Math.max(0.01, Math.min(hv + COL_FIL, y0 - yB)), colY = (s) => clamp((s > 0 ? y0 + (yT - y0) * s : y0 + (y0 - yB) * s) + CW.dy * Math.pow(Math.max(0, 1 - s * s), 0.75), yB + 0.004, yT - 0.004);   // (CW.dy: the lip dragged along with her as it chews)
    const colB = (y) => { const q = Math.min(1, y >= y0 ? (y - y0) / hT : (y0 - y) / hB); return Math.pow(1 - q * q, 1.5); };                                   // (shut, the pads meet in a smooth pucker: the creases between them read from up the tube as a star round a dark hole)
    if (a === 0) C.open = false; C.inC[a] = inR;
    if (near || lensNear) {                                                    // the lip never on her (nor on the lens): out along its bearing until it is clear
      const ca = Math.cos(az), sa = Math.sin(az), rp0 = rP + COL_EMB;   // (the lip and the pad either side of it: every point of the profile that can stand off the wall)
      const pt = (r, s) => { const y = colY(s), rw = wR(y) + COL_EMB, rr = rw - (rw - r) * colB(y); return g.localToWorld(_cv.set(ca * rr, y, sa * rr)); };
      const ok = (p) => (!near || p.x < bx[0] - 0.03 || p.x > bx[3] + 0.03 || p.y < bx[1] - 0.03 || p.y > bx[4] + 0.03 || p.z < bx[2] - 0.03 || p.z > bx[5] + 0.03 || bodySD(p.x, p.y, p.z) >= 0.008) && (!lensNear || p.distanceTo(lens) >= LOBE_LENS);   // (her box first: most of the ring is nowhere near her)
      const clear = (r) => { for (let k = 1; k < COL_NP - 1; k++) if (!ok(pt(r, 1 - 2 * k / (COL_NP - 1)))) return false; return true; };   // (every row of the profile, as drawn)
      const inBox = (p) => !(p.x < bx[0] - 0.12 || p.x > bx[3] + 0.12 || p.y < bx[1] - 0.12 || p.y > bx[4] + 0.12 || p.z < bx[2] - 0.12 || p.z > bx[5] + 0.12);
      const skip = !lensNear && !inBox(pt(inR, 0)) && !inBox(pt(rP, 0)) && !inBox(pt(inR, 0.5)) && !inBox(pt(inR, -0.5));   // (this side of the ring is nowhere near her)
      if (near && !skip) {                                                    // what her trunk, head and legs alone need (the round muscle's fit)
        const okC = (p) => p.x < bx[0] - 0.03 || p.x > bx[3] + 0.03 || p.y < bx[1] - 0.03 || p.y > bx[4] + 0.03 || p.z < bx[2] - 0.03 || p.z > bx[5] + 0.03 || sphCoreSD(p.x, p.y, p.z) >= COL_CORE_MG;
        const clearC = (r) => { for (let k = 1; k < COL_NP - 1; k++) if (!okC(pt(r, 1 - 2 * k / (COL_NP - 1)))) return false; return true; };
        if (!clearC(inR)) { C.open = true; let lo = inR, hi = rP - 0.01; if (clearC(hi)) { for (let k = 0; k < 8; k++) { const mid = (lo + hi) / 2; if (clearC(mid)) hi = mid; else lo = mid; } C.inC[a] = hi; } else C.inC[a] = rP + COL_EMB; } }
      if (!skip && C.inC[a] > inR && C.inC[a] < rP + COL_EMB && clear(C.inC[a])) inR = C.inC[a];   // (her arms and tail not in the way here: the core's opening is the answer)
      else if (!skip && !clear(inR)) { C.open = true; let lo = Math.max(inR, Math.min(C.inC[a], rP - 0.011)), hi = rP - 0.01; if (clear(hi)) { for (let k = 0; k < 6; k++) { const mid = (lo + hi) / 2; if (clear(mid)) hi = mid; else lo = mid; } inR = hi; } else inR = rP + COL_EMB; }   // (no room: it lies flat in the wall there)
    }
    C.rP[a] = rP; C.rT[a] = rT; C.rB[a] = rB; C.inR[a] = inR; C.hv[a] = hv;
  }
  // the lip opened for her (or the lens) one bearing at a time stood as a tent round the ring: the bearings either side open with it, no
  // steeper than COL_SLOPE of the way round (a max-minus envelope: the lip only ever opens, so it stays clear of her)
  { const IR = C.inR; for (let it = 0; it < 2; it++) { for (let a = 0; a < NA; a++) { const b = (a + NA - 1) % NA, q = IR[b] - COL_SLOPE * 2 * Math.PI * C.rP[a] / NA; if (q > IR[a]) IR[a] = Math.min(q, C.rP[a] - 0.01); }
      for (let a = NA - 1; a >= 0; a--) { const b = (a + 1) % NA, q = IR[b] - COL_SLOPE * 2 * Math.PI * C.rP[a] / NA; if (q > IR[a]) IR[a] = Math.min(q, C.rP[a] - 0.01); } }
    IR[NA] = IR[0]; C.hv[NA] = C.hv[0]; }
  // a strong round muscle, not a lip that traces her outline: where she (or the lens) holds it open, the lip is a smooth low-order shape
  // that is still clear of her everywhere: a fit of what the lip needs (round, shifted off the ring's axis toward where she lies in it
  // (the first harmonic: she is never quite centred, and a centred circle cleared her far side and stood ~9 cm off her near one), an oval
  // stretch at most COL_OVAL of the radius, and on a bite a third, clover term COL_H3 x bite that wraps her ribs / hips), raised until
  // no bearing is opened less than it needed (it only ever opens: still clear of her); COL_ROUND of the way to it, and between bites it
  // lets go by COL_RELAX. She is crushed to fit it instead (10_pose sqS / sqP, 11_apply_pose)
  if (C.open) { const IR = C.inR, IC = C.inC, hb = sm(0.35, 0.9, CW.bite), H = [0, 0, 0, 0, 0, 0]; let c0 = 0;
    for (let a = 0; a < NA; a++) { const az = a / NA * 2 * Math.PI; c0 += IC[a]; for (let h = 1; h <= 3; h++) { H[2 * h - 2] += IC[a] * Math.cos(h * az); H[2 * h - 1] += IC[a] * Math.sin(h * az); } }
    c0 /= NA; for (let i = 0; i < 6; i++) H[i] *= 2 / NA;
    const e1 = Math.hypot(H[0], H[1]), l1 = COL_SHIFT * c0; if (e1 > l1) { H[0] *= l1 / e1; H[1] *= l1 / e1; }
    const e2 = Math.hypot(H[2], H[3]), l2 = COL_OVAL * c0; if (e2 > l2) { H[2] *= l2 / e2; H[3] *= l2 / e2; }
    const e3 = Math.hypot(H[4], H[5]), l3 = COL_H3 * hb * c0; H[4] *= e3 > l3 ? l3 / e3 : 1; H[5] *= e3 > l3 ? l3 / e3 : 1; if (hb <= 0) H[4] = H[5] = 0;
    const fit = (az) => c0 + H[0] * Math.cos(az) + H[1] * Math.sin(az) + H[2] * Math.cos(2 * az) + H[3] * Math.sin(2 * az) + H[4] * Math.cos(3 * az) + H[5] * Math.sin(3 * az);
    let lift = 0; for (let a = 0; a < NA; a++) lift = Math.max(lift, IC[a] - fit(a / NA * 2 * Math.PI));
    lift += COL_RELAX * (1 - sm(0.3, 0.85, CW.bite));                            // (between bites it lets go of her a little)
    for (let a = 0; a < NA; a++) { const R = Math.min(fit(a / NA * 2 * Math.PI) + lift, C.rP[a] - 0.01); IR[a] = Math.max(IR[a], lerp(IC[a], Math.max(R, IC[a]), COL_ROUND - COL_BITE_IN * hb)); }
    IR[NA] = IR[0]; }
  for (let a = 0; a <= NA; a++) {
    const az = a / NA * 2 * Math.PI, Mc = C.map[a], wR = (y) => lerp(S.colR(Mc[0], y), S.colR(Mc[1], y), Mc[2]), rP = C.rP[a], rT = C.rT[a], rB = C.rB[a], inR = Math.max(C.inR[a], 0.0015), hv = C.hv[a];
    const hT = hv + COL_FIL, hB = Math.max(0.01, Math.min(hv + COL_FIL, y0 - yB)), colY = (s) => clamp((s > 0 ? y0 + (yT - y0) * s : y0 + (y0 - yB) * s) + CW.dy * Math.pow(Math.max(0, 1 - s * s), 0.75), yB + 0.004, yT - 0.004);   // (CW.dy: the lip dragged along with her as it chews)
    const colB = (y) => { const q = Math.min(1, y >= y0 ? (y - y0) / hT : (y0 - y) / hB); return Math.pow(1 - q * q, 1.5); };
    const ca = Math.cos(az), sa = Math.sin(az), base = a * COL_NP * 3;
    const put = (p, r, y) => { const o = base + p * 3; P[o] = ca * r; P[o + 1] = y; P[o + 2] = sa * r; };
    put(0, rT + COL_EMB, yT); const RW = C.rw || (C.rw = new Float32Array((NA + 1) * COL_NP)), rwo = a * COL_NP; RW[rwo] = rT + COL_EMB; RW[rwo + COL_NP - 1] = rB + COL_EMB;   // (C.rw: the wall's radius at each point, for the bulbs)
    for (let k = 1; k < COL_NP - 1; k++) { const sk = 1 - 2 * k / (COL_NP - 1), y = colY(sk), rw = (k === (COL_NP >> 1) ? rP : wR(y)) + COL_EMB; let r = rw - (rw - Math.min(inR, rw)) * colB(y); RW[rwo + k] = rw;   // (each point stands off the wall as it is at its own height)
      put(k, r, y); }
    put(COL_NP - 1, rB + COL_EMB, yB);
  }
  const geo = mesh.geometry, UV = geo.attributes.uv.array;
  for (let v = 0, o = 0; v < UV.length; v += 2, o += 3) { UV[v] = (P[o] + 0.35 * P[o + 1]) * COL_TU; UV[v + 1] = (P[o + 2] - 0.35 * P[o + 1]) * COL_TV; }   // flat in the ring's frame (its faces lean a little into it)
  geo.attributes.uv.needsUpdate = true; geo.attributes.position.needsUpdate = true;
  if (!C.nsign) { geo.computeVertexNormals(); const N0 = Float32Array.from(geo.attributes.normal.array); sbGridNormals(P, geo.attributes.normal.array, COL_NP, NA + 1, 1, COL_NP, 1);   // (the grid's own normals: computeVertexNormals cost
    let d = 0; for (let i = 0; i < N0.length; i++) d += N0[i] * geo.attributes.normal.array[i]; C.nsign = d < 0 ? -1 : 1; }                                                        //  half a millisecond a frame; which way they face is settled once)
  sbGridNormals(P, geo.attributes.normal.array, COL_NP, NA + 1, 1, COL_NP, C.nsign); geo.attributes.normal.needsUpdate = true;
  const N = geo.attributes.normal.array, e = NA * COL_NP * 3; for (let p = 0; p < COL_NP * 3; p++) N[e + p] = N[p];   // the seam column: the same normal (the grid wraps there)
  if (SPH_LOBES) sphBulbUpdate(S, C, near, lensNear, open);
}
/* -- round 8: the lobes as fat rounded BULBS (SPH_LOBES, the default) --
   The collar above stays what it was (the round muscle's fit of the lip, its edges on the wall, everything the strands and checks read)
   but is not drawn; what is drawn is a finer grid on the same profile (BLB_SA columns a lobe, BLB_NR rows) with real rounded volumes on
   it: a ring of n fat lobes at the lip (one per pad, ellipsoid caps meeting in deep creases) and BLB_RB rings each side of it, staggered
   half a lobe (packed between the lip's like bricks), that ROLL: on her side (s > 0, up the tube) each swells up out of the wall and rolls
   toward the hole until it merges into the lip's lobe; on the far side lobes roll out of the lip and away, shrinking (an everting torus,
   a conveyor round her). Phase CW.ph (the pump's surge clock and the first slide's lurches), lagging round the ring so the lobes swell
   in sequence. On a bite the lip's lobes inflate onto her. Each lobe's height above the face is an ellipsoid cap (1 - rho^2)^0.75 of its
   footprint, the union is the max (deep creases between bulbs, darkened in the vertex colour), creases at the lip recess back toward the
   wall (more when shut: a star of creases round a dark hole). Never past the wall (r <= the wall's radius at that point), never into her
   or the lens (each vertex near her is pulled back toward the face, then the wall, until BLB_MG clear) */
const BLB_SA = LOOK.ps1 ? 4 : 10, BLB_NR = LOOK.ps1 ? 15 : 31, BLB_LIP = LOOK.ps1 ? 0.04 : 0.045, BLB_FACE = LOOK.ps1 ? 0.045 : 0.05, BLB_HL = 0.5, BLB_HF = 0.34,
  BLB_RB = 2, BLB_CR = 0.012, BLB_CRS = 0.028, BLB_LAG = 1, BLB_MG = 0.008, BLB_W = 0.62;   // (BLB_LAG: whole turns of the swell sequence round the ring, so it is seamless; BLB_W: a lobe's half-width in lobe spacings, > 0.5: neighbours overlap, the crease between is a deep U, not a knife fold)
const bulbMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x8a6a6a, map: gulletTex, bumpMap: gulletBump, bumpScale: 0.004, side: THREE.DoubleSide, specular: 0x2a1818, shininess: 120, vertexColors: true }),
  { vein: gutVeinMask, rep: [1 / 3, 2 / GUL_TILE_V], veinCol: 0xb02838, veinBase: 0.03, rimCol: 0x701628, rim: 0.3 });
function sphBulbMesh(C) {
  const NB = C.n * BLB_SA, NR = BLB_NR, nv = (NB + 1) * NR, geo = new THREE.BufferGeometry(), idx = [];
  for (const k of ["position", "normal", "color"]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  for (let a = 0; a < NB; a++) for (let k = 0; k < NR - 1; k++) { const q = a * NR + k, r = q + NR; idx.push(q, r, q + 1, q + 1, r, r + 1); }
  geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new V(), 0.95);
  const mesh = new THREE.Mesh(geo, bulbMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.position.copy(C.mesh.position); mesh.quaternion.copy(C.mesh.quaternion); scene.add(mesh);
  C.bulb = { mesh, NB, NR, cr: new Float32Array((C.NA + 1) * COL_NP), cy: new Float32Array((C.NA + 1) * COL_NP) };
  return C.bulb;
}
const _p75 = (x) => { const r = Math.sqrt(x); return r * Math.sqrt(r); };   // x^0.75: each lobe's cap (1 - rho^2)^0.75
const BLB_TU = 0.5 * COL_TU, BLB_TV = 0.5 * COL_TV;          // (the lining's tile twice the collar's: the bulbs read as smooth volumes, not scales)
function sphBulbUpdate(S, C, near, lensNear, open) {
  const B = C.bulb || sphBulbMesh(C), mesh = B.mesh, g = S.ring; mesh.position.copy(C.mesh.position); mesh.quaternion.copy(C.mesh.quaternion); C.mesh.visible = false; mesh.visible = g.visible; if (!g.visible) return;
  const NA = C.NA, NP = COL_NP, n = C.n, NB = B.NB, NR = B.NR, CP = C.mesh.geometry.attributes.position.array, CR = B.cr, CY = B.cy, RW = C.rw;
  for (let i = 0, o = 0; i < CR.length; i++, o += 3) { CR[i] = Math.hypot(CP[o], CP[o + 2]); CY[i] = CP[o + 1]; }
  const geo = mesh.geometry, Q = geo.attributes.position.array, COLr = geo.attributes.color.array, UV = geo.attributes.uv.array;
  const shut = 1 - sm(0.05, 0.3, open), ra = CW.lb || 0, bite = CW.bite, ph = CW.ph, bx = BP.box, lens = cam.position;
  const M = mesh.matrixWorld.elements; mesh.updateMatrixWorld();
  const AL0 = BLB_LIP * (1 + 0.45 * sm(0.3, 0.9, bite)), AF = BLB_FACE * (0.55 + 0.45 * ra), rec = lerp(BLB_CR * (1 - sm(0.2, 0.8, ra)), BLB_CRS, shut);   // (while it has her the creases stay shallow: it grips her all round)
  // the collar's profile on the fine rows, per collar column, once a frame (Catmull-Rom along the profile, its tangent analytic): the fine
  // columns only lerp between two of these
  const T = B.tab || (B.tab = { r: new Float32Array((NA + 1) * NR), y: new Float32Array((NA + 1) * NR), w: new Float32Array((NA + 1) * NR), tr: new Float32Array((NA + 1) * NR), ty: new Float32Array((NA + 1) * NR),
    k0: new Int32Array(NR), km: new Int32Array(NR), kp: new Int32Array(NR), f: new Float32Array(NR), s: new Float32Array(NR), edge: new Float32Array(NR), rw: new Float32Array(NR), sh: new Float32Array(NR) });
  if (!T.ready) { for (let k = 0; k < NR; k++) { const kc = k * (NP - 1) / (NR - 1), k0 = Math.min(NP - 2, Math.floor(kc)); T.k0[k] = k0; T.f[k] = kc - k0; T.km[k] = Math.max(0, k0 - 1); T.kp[k] = Math.min(NP - 1, k0 + 2);
      const s = T.s[k] = 1 - 2 * k / (NR - 1); T.edge[k] = sm(1, 0.8, Math.abs(s)); T.rw[k] = sm(0.9, 0.3, Math.abs(s)); T.sh[k] = sm(0, 0.2, Math.abs(s)) * Math.sign(s); } T.ready = true; }
  for (let c = 0; c <= NA; c++) { const cb = c * NP;
    for (let k = 0; k < NR; k++) { const t = T.f[k], t2 = t * t, t3 = t2 * t, i0 = cb + T.km[k], i1 = cb + T.k0[k], i2 = i1 + 1, i3 = cb + T.kp[k], o = c * NR + k;
      const w0 = -0.5 * t3 + t2 - 0.5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + 0.5 * t, w3 = 0.5 * t3 - 0.5 * t2;   // (Catmull-Rom weights and their derivatives)
      const d0 = -1.5 * t2 + 2 * t - 0.5, d1 = 4.5 * t2 - 5 * t, d2 = -4.5 * t2 + 4 * t + 0.5, d3 = 1.5 * t2 - t;
      T.r[o] = w0 * CR[i0] + w1 * CR[i1] + w2 * CR[i2] + w3 * CR[i3]; T.y[o] = w0 * CY[i0] + w1 * CY[i1] + w2 * CY[i2] + w3 * CY[i3]; T.w[o] = RW[i1] + (RW[i2] - RW[i1]) * t;
      T.tr[o] = d0 * CR[i0] + d1 * CR[i1] + d2 * CR[i2] + d3 * CR[i3]; T.ty[o] = d0 * CY[i0] + d1 * CY[i1] + d2 * CY[i2] + d3 * CY[i3]; } }
  const qF = B.qF || (B.qF = new Float32Array(BLB_RB)), TW = 2 * Math.PI, inBox = near ? (px, py, pz) => !(px < bx[0] - 0.03 || px > bx[3] + 0.03 || py < bx[1] - 0.03 || py > bx[4] + 0.03 || pz < bx[2] - 0.03 || pz > bx[5] + 0.03) : null;
  // (her distance is 1-Lipschitz: a point within (last distance - margin) of the last point measured cannot be on her, so most of the ring
  //  is cleared without a bodySD call; L = the last measured point and its distance, reset each column)
  const L = B.L || (B.L = new Float64Array(4));
  const bad = (ca, sa, r, y) => { const x = ca * r, z = sa * r, px = M[0] * x + M[4] * y + M[8] * z + M[12], py = M[1] * x + M[5] * y + M[9] * z + M[13], pz = M[2] * x + M[6] * y + M[10] * z + M[14];
    if (lensNear && Math.hypot(px - lens.x, py - lens.y, pz - lens.z) < LOBE_LENS) return true;
    if (!inBox || !inBox(px, py, pz)) return false;
    if (L[3] - Math.hypot(px - L[0], py - L[1], pz - L[2]) >= BLB_MG) return false;
    const d = bodySD(px, py, pz); L[0] = px; L[1] = py; L[2] = pz; L[3] = d; return d < BLB_MG; };
  for (let a = 0; a <= NB; a++) {
    const az = a / NB * TW, ca = Math.cos(az), sa = Math.sin(az), u = a / NB * n, uc = a / NB * NA, a0 = Math.min(NA - 1, Math.floor(uc)), fa = uc - a0, ga = 1 - fa, b0 = a0 * NR, b1 = b0 + NR;
    const li = Math.round(u), duL = u - li, AL = AL0 * (0.88 + 0.12 * Math.sin(TW * (ph - BLB_LAG * li / n)) * ra);   // the lip's lobe here (pads at whole u), swelling in sequence while it works
    const uf = u - 0.5, lf = Math.round(uf), duF = uf - lf, uL = (duL / BLB_W) * (duL / BLB_W), uF = (duF / BLB_W) * (duF / BLB_W);   // the rolling lobes, half a lobe round from the lip's
    for (let j = 0; j < BLB_RB; j++) { const f = ph + j / BLB_RB + BLB_LAG * lf / n; qF[j] = f - Math.floor(f); }
    L[3] = -1e9;
    const inR = lerp(C.inR[a0], C.inR[a0 + 1], fa), rMin = 0.002 + 0.25 * Math.max(0, inR - 0.002);   // (no lobe crosses the axis)
    for (let k = 0; k < NR; k++) {
      const s = T.s[k], o0 = b0 + k, o1 = b1 + k, rb = T.r[o0] * ga + T.r[o1] * fa, y = T.y[o0] * ga + T.y[o1] * fa, rw = T.w[o0] * ga + T.w[o1] * fa;
      // the profile's normal into the lumen (in the r, y plane): the bulbs swell along it (on the flat face of a wide ring, up out of it)
      const tr = T.tr[o0] * ga + T.tr[o1] * fa, ty = T.ty[o0] * ga + T.ty[o1] * fa, tl = Math.hypot(tr, ty) || 1; let nr = ty / tl, ny = -tr / tl; if (nr > 0) { nr = -nr; ny = -ny; }   // (never outward, toward the wall)
      if (shut > 0) { ny += 1.5 * shut * T.sh[k]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; }   // (shut, the lip's lobes swell up (and down) out of the pucker: cushions meeting in a star, not a flat disc)
      const qL = uL + (s / BLB_HL) * (s / BLB_HL), cL = qL < 1 ? _p75(1 - qL) : 0; let D = AL * cL, cF = 0;
      for (let j = 0; j < BLB_RB; j++) { const q = qF[j];
        const sc = s > 0 ? 1.04 - 0.82 * q : -(0.22 + 0.82 * q); if ((s > 0) !== (sc > 0)) continue;
        const amp = s > 0 ? sm(0, 0.3, q) * (0.55 + 0.45 * q) * (1 - sm(0.85, 1, q)) : sm(0, 0.15, q) * (1 - 0.45 * q) * (1 - sm(0.75, 1, q)); if (amp <= 0) continue;
        const hs = BLB_HF * (0.8 + 0.2 * amp), qq = uF + ((s - sc) / hs) * ((s - sc) / hs); if (qq >= 1) continue;
        const c = amp * _p75(1 - qq); if (c > cF) cF = c; if (AF * c > D) D = AF * c; }
      const edge = T.edge[k]; D *= edge; const cm = cL > cF ? cL : cF, rc = rec * (1 - cm) * T.rw[k];   // (nothing on the wall edges; the creases recess back toward the wall)
      let r = clamp(rb + nr * D + rc, rMin, rw), yy = y + ny * D;
      if ((near || lensNear) && bad(ca, sa, r, yy)) {                         // near her: the bulb gives way (less swell), then, if even the face is on her, the face backs off toward the wall
        const r0 = clamp(rb + rc, rMin, rw);
        if (!bad(ca, sa, r0, y)) { let lo = 0, hi = 1; for (let it = 0; it < 6; it++) { const md = (lo + hi) / 2; if (bad(ca, sa, clamp(rb + nr * D * md + rc, rMin, rw), y + ny * D * md)) hi = md; else lo = md; } r = clamp(rb + nr * D * lo + rc, rMin, rw); yy = y + ny * D * lo; }
        else { yy = y; let lo = r0, hi = rw; if (!bad(ca, sa, hi, yy)) { for (let it = 0; it < 6; it++) { const md = (lo + hi) / 2; if (bad(ca, sa, md, yy)) lo = md; else hi = md; } } r = hi; } }
      const v = a * NR + k, o = v * 3; Q[o] = ca * r; Q[o + 1] = yy; Q[o + 2] = sa * r;
      const sh = 0.5 + 0.5 * Math.pow(Math.max(cm, 1 - edge), 0.6), sg = 0.85 * sh + 0.15 * sh * sh; COLr[o] = sh; COLr[o + 1] = sg; COLr[o + 2] = sg;   // (creases dark)
      UV[v * 2] = (Q[o] + 0.35 * yy) * BLB_TU; UV[v * 2 + 1] = (Q[o + 2] - 0.35 * yy) * BLB_TV; }
  }
  if (!B.nsign) { geo.computeVertexNormals(); const N0 = Float32Array.from(geo.attributes.normal.array); sbGridNormals(Q, geo.attributes.normal.array, NR, NB + 1, 1, NR, 1);
    let d = 0; for (let i = 0; i < N0.length; i++) d += N0[i] * geo.attributes.normal.array[i]; B.nsign = d < 0 ? -1 : 1; }
  sbGridNormals(Q, geo.attributes.normal.array, NR, NB + 1, 1, NR, B.nsign);
  const N = geo.attributes.normal.array, e = NB * NR * 3; for (let p = 0; p < NR * 3; p++) N[e + p] = N[p];
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.uv.needsUpdate = true;
}


/* -- the throat junction: the funnel's ring at THR_YJ (as it is this frame) is the gullet's first ring and the funnel's last -- */
const THR_J = (() => {
  const W = gulWall, cols = W.colsF, b = W.base, map = [];
  for (let j = 0; j < cols; j++) { const o = j * 3; map.push(SPHW.thr.cols(Math.atan2(b[o + 2] - PIT.z, b[o] - PIT.x))); }
  return { map, J: new Float32Array(cols * 3), q: new Float32Array(2), q2: new Float32Array(2) };
})();
const _jv = new V();
function sphJunction() {
  const Wg = gulWall, cols = Wg.colsF, WS = Wg.WS, J = THR_J.J, q = THR_J.q, q2 = THR_J.q2, S = SPHW.thr;
  for (let j = 0; j < cols; j++) { const [c0, c1, f] = THR_J.map[j]; S.colR(c0, THR_YJ - throatRing.position.y, q); S.colR(c1, THR_YJ - throatRing.position.y, q2); J[j * 3] = PIT.x + lerp(q[0], q2[0], f); J[j * 3 + 1] = THR_YJ; J[j * 3 + 2] = PIT.z + lerp(q[1], q2[1], f); }
  // the gullet's first THR_W rows bend onto it (shown = fine on both sets); never into her
  const gp = gullet.geometry.attributes.position, P = gp.array, near = gutS.body && BP.t !== null && BP.box[1] < THR_YJ + 0.2 && BP.box[4] > THR_YJ - 0.6;
  for (let r = 0; r <= THR_W; r++) { const w = 1 - sst(r / THR_W);
    for (let j = 0; j < cols; j++) { const o = (r * cols + j) * 3, d = j * 3; let x = WS[o] + (J[d] - WS[j * 3]) * w, y = WS[o + 1] + (J[d + 1] - WS[j * 3 + 1]) * w, z = WS[o + 2] + (J[d + 2] - WS[j * 3 + 2]) * w;
      if (near && w > 0) { const d0 = bodySD(WS[o], WS[o + 1], WS[o + 2]); if (d0 < 0.1) { const d1 = bodySD(x, y, z), tight = clamp((0.1 - d0) / 0.05, 0, 1), k = d1 < d0 ? clamp((d1 - GUL_MG - 0.02 * JUNC_PAD) / 0.04, 0, 1) : d1 > d0 + 0.003 ? 1 - tight : 1;
          x = WS[o] + (x - WS[o]) * k; y = WS[o + 1] + (y - WS[o + 1]) * k; z = WS[o + 2] + (z - WS[o + 2]) * k; } }   // where she is in the junction the tube keeps its own wrap round her: the weld takes it neither onto her nor off her
      P[o] = x; P[o + 1] = y; P[o + 2] = z; } }
  if (near) sbDespikeGrid(P, cols, 1, THR_W + 3, cols, GUL_MG * 0.9, 1, THR_W);   // (where the weld lets her keep the tube's own wrap, partly: no creases between)
  { const rows = THR_W + 2, n = rows * cols * 3, N = gullet.geometry.attributes.normal.array, tmp = sphJunction.n || (sphJunction.n = new Float32Array(n));
    sbGridNormals(P.subarray(0, n), tmp, rows, cols, cols, 1, gullet.userData.nsign); N.set(tmp.subarray(0, (THR_W + 1) * cols * 3)); }
  gp.needsUpdate = true; gullet.geometry.attributes.normal.needsUpdate = true;
  // the funnel ends on it: its bottom shown row is the funnel's own ring at THR_YJ (local)
  const fn = pitGroup.userData.funnel, fp = fn.geometry.attributes.position, FP = fp.array, FN = fn.geometry.attributes.normal.array, rows = (funWall.rowsF - 1) / FUN_SUB + 1, fc = FUN_SEG + 1;
  for (let c = 0; c < fc; c++) { const cf = Math.min(c * FUN_SUB, funWall.colsF - 1), o = (c * rows) * 3; S.colR(cf, THR_YJ - throatRing.position.y, q); FP[o] = q[0]; FP[o + 1] = THR_YJ; FP[o + 2] = q[1];
    FN[o] = FN[o + 3]; FN[o + 1] = FN[o + 4]; FN[o + 2] = FN[o + 5]; }
  fp.needsUpdate = true; fn.geometry.attributes.normal.needsUpdate = true;
}
sphCollar(SPHW.thr); sphCollar(SPHW.car);
window.__sph = SPHW; SPHW.collarUpdate = sphCollarUpdate; SPHW.bulbUpdate = SPH_LOBES ? sphBulbUpdate : null; SPHW.iris = GROSS.iris; SPHW.teeth = teethRings; SPHW.stoCols = STO_W + 1; window.__stoDbg = () => ({ OF: STO_OF, EY: STO_EY });                                                           // (tools/stomach_check.js: the collars)
/* the funnel's tooth rings stay inside its wall: a root that stood out past the wall's rest shape on its own bearing and height is pressed
   flat against the inside of it (from under the ground their roots and the backs of the teeth that grow wrong showed through the tube) */
{ const W = funWall, B = W.base, np = W.rowsF, restR = (c, y) => { const b = c * np; let j = 0; while (j < np - 2 && B[(b + j + 1) * 3 + 1] < y) j++;
    const o0 = (b + j) * 3, o1 = o0 + 3, f = clamp((y - B[o0 + 1]) / ((B[o1 + 1] - B[o0 + 1]) || 1e-6), 0, 1); return lerp(Math.hypot(B[o0], B[o0 + 2]), Math.hypot(B[o1], B[o1 + 2]), f); };
  for (const ring of teethRings) for (const m of ring.children) { const P = m.geometry.attributes.position, A = P.array;
    for (let i = 0; i < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2], r = Math.hypot(x, z); if (r < 1e-4 || y > 0.02) continue;
      const [c0, c1, f] = SPHW.thr.cols(Math.atan2(z, x)), lim = lerp(restR(c0, y), restR(c1, y), f) - 0.026; if (r > lim) { A[i] = x * lim / r; A[i + 2] = z * lim / r; } }
    P.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    // and they ride the wall where it is: each vertex keeps its place between the funnel's fine columns and rows, and its radius scales with
    // the wall's own there (a ring scaled as a whole by the mean stretch left teeth out through the wall wherever it closed harder than that)
    const n = A.length / 3, sk = { P, base: Float32Array.from(A), i: new Int32Array(n * 3), f: new Float32Array(n * 3), lim: new Float32Array(n) };
    for (let v = 0; v < n; v++) { const x = A[v * 3], y = A[v * 3 + 1], z = A[v * 3 + 2], [c0, c1, f] = SPHW.thr.cols(Math.atan2(z, x)); let j = 0; while (j < np - 2 && B[(c0 * np + j + 1) * 3 + 1] < y) j++;
      const y0 = B[(c0 * np + j) * 3 + 1], y1 = B[(c0 * np + j + 1) * 3 + 1]; sk.i[v * 3] = c0; sk.i[v * 3 + 1] = c1; sk.i[v * 3 + 2] = j; sk.f[v * 3] = f; sk.f[v * 3 + 1] = clamp((y - y0) / ((y1 - y0) || 1e-6), 0, 1);
      sk.f[v * 3 + 2] = sm(0.1, 0.03, lerp(restR(c0, y), restR(c1, y), f) - Math.hypot(x, z)); const rb = Math.hypot(x, z); sk.lim[v] = rb > 1e-4 ? (lerp(restR(c0, y), restR(c1, y), f) - 0.018) / rb : 1e9; }   // (lim: the most it may be stretched and stay inside the wall, per unit of the wall's own stretch)   // (how much of it is root: the root rides the wall, the tip the ring as before)
    m.userData.skin = sk; } }
const TEETH_K = new Float32Array(funWall.nF);
const TEETH_T = { t: null, near: false };
function teethSkin() {
  const W = funWall, WS = W.WS, B = W.base, K = TEETH_K, np = W.rowsF, herNear = char.visible && BP.t !== null && BP.box[4] > -3.8 && BP.box[1] < 0.3;
  if (W.lastT === TEETH_T.t && !herNear && !TEETH_T.near) { for (const ring of teethRings) ring.scale.set(1, 1, 1); return; } TEETH_T.t = W.lastT; TEETH_T.near = herNear;   // (once more as she leaves: the teeth held off her go back onto the wall)     // (the funnel has not moved and she is not in it: as last frame)
  for (let i = 0; i < W.nF; i++) { const o = i * 3, rb = Math.hypot(B[o], B[o + 2]); K[i] = rb > 1e-4 ? Math.hypot(WS[o], WS[o + 2]) / rb : 1; }
  const hb = BP.t !== null && char.visible ? [BP.box[0] - 0.12, BP.box[1] - 0.12, BP.box[2] - 0.12, BP.box[3] + 0.12, BP.box[4] + 0.12, BP.box[5] + 0.12] : null;
  for (const ring of teethRings) { if (!ring.visible) continue; const km = ring.scale.x; ring.scale.set(1, 1, 1);   // (pitAnim's whole-ring stretch, as the tips had it)
    for (const m of ring.children) { const sk = m.userData.skin; if (!sk) continue; const A = sk.P.array, Bs = sk.base, I = sk.i, F = sk.f;
      for (let v = 0, n = Bs.length / 3; v < n; v++) { const c0 = I[v * 3] * np, c1 = I[v * 3 + 1] * np, j = I[v * 3 + 2], f = F[v * 3], g = F[v * 3 + 1];
        const o = v * 3; let k = (K[c0 + j] * (1 - g) + K[c0 + j + 1] * g) * (1 - f) + (K[c1 + j] * (1 - g) + K[c1 + j + 1] * g) * f;
        const kw = k;
        if (hb && Bs[o] * km + PIT.x > hb[0] && Bs[o] * km + PIT.x < hb[3] && Bs[o + 1] > hb[1] && Bs[o + 1] < hb[4] && Bs[o + 2] * km + PIT.z > hb[2] && Bs[o + 2] * km + PIT.z < hb[5] && bodySD(Bs[o] * km + PIT.x, Bs[o + 1], Bs[o + 2] * km + PIT.z) < 0.15) k = Math.min(km, kw * sk.lim[v]);   // (but never out through the wall: where it closes harder than the ring, the ring's stretch put teeth outside the tube)   // (where the wall closes onto her, a tooth by her keeps the ring's stretch: it is not drawn in onto her)
        A[o] = Bs[o] * k; A[o + 1] = Bs[o + 1]; A[o + 2] = Bs[o + 2] * k; }
      sk.P.needsUpdate = true; } }
}
/* per frame (gutAnim): both collars and the throat's junction, each only where it can matter: she is near it, or the lens is within 3.5 m of
   it, or it has not been laid out since a seek (from farther off nothing of it shows, and the walls round it hardly move) */
const SPH_SEEN = { thr: null, car: null };
function sphUpdate(t) {
  const c = cam.position, her = char.visible && BP.t !== null ? BP.box : null;
  for (const k of ["thr", "car"]) { const S = SPHW[k], g = S.ring, near = her && !(g.position.y < her[1] - 1 || g.position.y > her[4] + 1), lt = SPH_SEEN[k];
    if (near || c.distanceTo(g.position) < 3.5 || lt === null || Math.abs(t - lt) > 0.25) {
      const ce = escapeAt === null ? chewEnv(k, t) : 0; CW.bite = ce > 0 ? chewAt(k, t) : 0;
      CW.lb = SPH_LOBES ? ce : 0; CW.ph = pumpG(t) + (k === "thr" ? 3 * slipIn(THR_SLIP, T_GULP + 0.02, t) : 3 * slipIn(CAR_SLIP, CHEW_MK[0], t));   // (the rolls: one per pump's surge, one per lurch of the first slide)
      CW.dy = ce > 0 ? -0.045 * chewDrag(k, t) : 0; CW.roll = ce > 0 ? 0.12 * ce * Math.sin(1.7 * pumpX(t)) : 0;
      sphCollarUpdate(S, k === "thr" ? gutS.thrSpr.x : gutS.carSpr.x); if (k === "thr") { JUNC_PAD = escapeAt === null ? chewEnv("thr", t) : 0; sphJunction(); } SPH_SEEN[k] = t; }
    else { const C = S.collar; if (C.bulb) { C.bulb.mesh.visible = g.visible; C.mesh.visible = false; } else C.mesh.visible = g.visible; } }
  teethSkin();                                                                // (every frame: it undoes pitAnim's whole-ring stretch)
}
