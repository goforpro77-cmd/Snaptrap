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
      return lerp(qh2(WS[o0], WS[o0 + 2]), qh2(WS[o1], WS[o1 + 2]), f); } },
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
  S.collar = { mesh, n, NA, map: Array.from({ length: NA + 1 }, (_, a) => S.cols(a / NA * 2 * Math.PI)), raw: new Float32Array(NA + 1), rP: new Float32Array(NA + 1), rT: new Float32Array(NA + 1), rB: new Float32Array(NA + 1), inR: new Float32Array(NA + 1), hv: new Float32Array(NA + 1), inC: new Float32Array(NA + 1) };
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
  const C = S.collar || sphCollar(S), g = S.ring, n = C.n, NA = C.NA, mesh = C.mesh; mesh.visible = g.visible; if (C.bulb) C.bulb.mesh.visible = false; if (C.ps) C.ps.mesh.visible = false; if (!g.visible) return;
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
    inR = Math.max(inR * (1 - 0.6 * shut), 0.0015); C.raw[a] = inR;
    // the profile, top edge (s 1) through the lip (s 0) to the bottom edge (s -1), even in height; each point stands in from the wall at its own
    // height by (rw - inR) (1 - q^2)^1.5, q its height over the pad's (hv + COL_FIL): it leaves the wall tangent to it and rounds over at the
    // lip (it used to leave the wall square, cos^0.8 of an even angle: a ~90 deg crease all round the collar's foot, more with the creases)
    const hT = hv + COL_FIL, hB = Math.max(0.01, Math.min(hv + COL_FIL, y0 - yB)), colY = (s) => clamp((s > 0 ? y0 + (yT - y0) * s : y0 + (y0 - yB) * s) + CW.dy * Math.pow(Math.max(0, 1 - s * s), 0.75), yB + 0.004, yT - 0.004);   // (CW.dy: the lip dragged along with her as it chews)
    const colB = (y) => { const q = Math.min(1, y >= y0 ? (y - y0) / hT : (y0 - y) / hB); return Math.pow(1 - q * q, 1.5); };                                   // (shut, the pads meet in a smooth pucker: the creases between them read from up the tube as a star round a dark hole)
    if (a === 0) C.open = false; C.inC[a] = inR;
    if (!SPH17 && (near || lensNear)) {                                        // the lip never on her (nor on the lens): out along its bearing until it is clear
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
  if (C.open && !SPH17) { const IR = C.inR, IC = C.inC, hb = sm(0.35, 0.9, CW.bite), H = [0, 0, 0, 0, 0, 0]; let c0 = 0;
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
  C.yT = yT; C.yB = yB;
  if (SPH17) psUpdate(S, C, near, lensNear, open); else if (SPH_LOBES) sphBulbUpdate(S, C, near, lensNear, open);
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

/* -- round 17 (sph17): the PURSE-STRING (SPH17, the default; "classic" = round 8's bulbs above), from the sphincter lab
   (tools/lab/sphincter_lab.html, docs/analysis/r17_sphincters_gut.md proposals A-C). The collar above still sets the profile (its edges on
   the wall, the lobes' opening as the design lip, the bite, the drag) but not its clearance: what is drawn is ONE thick muscle rim,
   continuous with the wall, that closes ON her:
   * her BAND: at PS_BY heights across the rim, rays in from the wall on PS_BA bearings to her proxy (bodySD, squashed with her), and the
     convex hull of the hits: a stretched muscle bridges her concavities, never traces into them, and the hull moves continuously with her;
   * each column of the profile has its inner part let out as one piece (r += d w, w its share of the way in from the wall) by the least that
     keeps every row PS_MG + gap clear of the band, then every row laid on it with a soft max (PS_SOFT: no corner where it meets her), then a
     fillet (rows only ever move out, so the contact stays and the bend onto her rounds);
   * the GRIP: gap = PS_GAP (1 - grip), grip from the chew (chewEnv / chewAt, pure in t) taken PS_PEEL s later on the far side of the ring
     than the near: it takes hold and lets go as a peel round her, never the whole ring in one frame (the wrap pops of v38.3);
   * the drawstring gathers the rim into PS_PLEAT radial pleats (deeper the more it is shut), and the ring WRINGS: its inner rows turn by
     up to PS_TW rad on the pump clock, so the pleats spiral round her. Pure in t (seek-safe). The lip it ends at is written back to the
     collar's inR (the strands' anchors). ---------- */
/* round 18 (sph18): the purse-string has two grips: "slam" (the default, the user's pick: she slips into it slowly, each clench slams shut fast
   and hard, the squash peaks on her and the blow carries through her, then it lets up slowly and only a little, a short heavy quiver in the
   muscle; 10_pose spsL0 / spsHit / spsQv, 12a6 sphincter rings) and "new" (v40.1's purse exactly). "classic" = round 8's bulbs. */
const SPH_MODE = (() => { try { const v = localStorage.getItem("snaptrap-sph17"); return v === "classic" || v === "new" ? v : "slam"; } catch (e) { return "slam"; } })();
const SPH17 = SPH_MODE !== "classic", SPH_SLAM = SPH_MODE === "slam";
const SPH_SLAM_SQ = SPH_SLAM && (() => { try { return localStorage.getItem("snaptrap-gulwave") !== "classic" && localStorage.getItem("snaptrap-gulsquash") !== "off"; } catch (e) { return true; } })();   // (her squash at the rings is 12a6's uniform map when it is on; else her trunk's sqS / sqP)
/* sph18e (slam only): the rim closes RIGHT DOWN onto her: no air gap round her (the parent's target: <= 5 mm all round both rings at every
   clench). Its clearance PS_MG 6 -> 1.5 mm and the grip's gap PS_GAP 30 -> 4 mm (it eases between the slams by its squash on her, not by
   standing off her), the band into her concavities PS_CONC 0.35 -> 0.9 (round each leg, under an arm, not bridging), a soft max half as
   soft, and the drawstring's pleats lie flat where the rim is on her (their radial swell 16 -> 4 mm; the y wobble and the dark valleys stay) */
const PS_SL = { gap: 0.004, mg: 0.0015, soft: 0.004, ar: 0.004, conc: 1.0, nit: 1, dsm: 0.004, hol: 0.04, hug: 1 };   // (dsm: the let-out's soft max over the rows, 12 -> 4 mm and normalised by the rows counted: with every row of
   //  the column on her, as a good wrap has, the soft max of v40.7 stood the whole rim 10-30 mm off her; a row it leaves short is laid on her by the row's own soft max)   // (nit: the anti-notch pass once, not 4 times: four refilled every hollow the band had just gone into)
// (mob20, phone mode's lighter gut (PHONE.lite): the rim's grid and her hull's bands at about two thirds: 4 samples a pleat at least)
const PS_NA = PHONE.lite ? (LOOK.ps1 ? 56 : 112) : LOOK.ps1 ? 72 : 160, PS_NR = PHONE.lite ? (LOOK.ps1 ? 13 : 21) : LOOK.ps1 ? 19 : 31, PS_PLEAT = 14, PS_BA = PHONE.lite ? (LOOK.ps1 ? 64 : 96) : LOOK.ps1 ? 96 : 144, PS_BY = PHONE.lite ? (LOOK.ps1 ? 9 : 17) : LOOK.ps1 ? 13 : 25,
  PS_GAP = SPH_SLAM ? PS_SL.gap : 0.03, PS_PEEL = 0.45, PS_PAZ = 0.6, PS_MG = SPH_SLAM ? PS_SL.mg : 0.006, PS_SOFT = SPH_SLAM ? PS_SL.soft : 0.008, PS_AY = 0.016, PS_AR = SPH_SLAM ? PS_SL.ar : 0.016, PS_TW = 0.22, PS_FIL = 3, PS_LET = 0.8, PS_SNUG = 0.6, PS_CONC = SPH_SLAM ? PS_SL.conc : 0.35, PS_CMAX = 0.5, PS_OPEN = 0.6, PS_CSN = LOOK.ps1 ? 8 : 14, PS_HV = 0.1, PS_DSM = 0.012, PS_BSL = 0.3, PS_WMAX = 1.35, PS_PF0 = 0.03, PS_PF1 = 0.24, PS_LENS = 0.2, PS_END = 0.85, PS_PEEL_S = 0.05, PS_QY = 0.018, PS_QR = 0.012;   // (sph18 slam: it shuts round her nearly at once; the quiver: the muscle mass shudders along the tube / in and out)
/* r18 round 7 (slam only): the cardia POUTS. The gullet comes in sideways and the locked lens is under it, so the rim's flat face was seen
   edge on: a straight vertical cut at her hips, the stomach's neck ballooning out on one side of it and fanned into it on the other (docs/r18_cardia.md).
   While it has her, the rim's stomach half is everted past the mouth into the chamber as a thick ROLLED LIP: from where it holds her it runs
   along her body a little way (rolled onto her), then rolls out and back to the wall; its pleats are cut deep into the lip's face so the folds
   run from the wall in onto her. d: how far the crest stands past the mouth (m), on its envelope and hit more on each clench; u0: the
   share of the profile that lies on her; sp: the crest's fullness; ng / ga: its gathers and their depth (share of d); ov: how far the
   crest rolls back out over the rim; ext: her band reaches this far under the lip (m); sag: the stomach neck's sag lip meanwhile (12a) */
const PS_TF = { k: 2.2, p: 0.6 };   // (batch 2: the throat lip's folds on a slam, 07d psUpdate gk)
const PS_PO = { d: 0.08, hit: 0.3, u0: 0.3, hp: 1.15, sp: 0.75, ng: 9, ga: 0.22, ov: 0.22, ext: 0.2, sag: 0.25 };
/* (parent, the user: "there is still that section of the second sphincter that distends really low! You have to fix that!!"; localStorage
   snaptrap-ring-hold = on (default) | off) the second ring's band of flesh reached PS_PO.ext (20 cm) out into the chamber under its pouted
   lip and followed her down as she hung out of it: in the sections a wedge of flesh from the ring to her hips. It reaches RH_EXT instead.
   (12a gulEndHold: the tube's own lip, which sagged under her, is held to the tube too) */
const RING_HOLD = (() => { try { return localStorage.getItem("snaptrap-ring-hold") !== "off"; } catch (e) { return true; } })(), RH_EXT = 0.05;
function psPout(t, k = "car") { if (!SPH_SLAM) return 0; const e = k === "thr" ? chewEnv("thr", t) : spsEnv("car", t); return e > 0 ? PS_PO.d * e * (1 + PS_PO.hit * spsHit(k, t)) : 0; }   // (batch 1: the throat's too, on the ring's own hold: its lip rolled up onto her, toward the funnel)
const psSmax = (a, b) => 0.5 * (a + b + Math.sqrt((a - b) * (a - b) + PS_SOFT * PS_SOFT));
function psMesh(S, C) {
  const NB = PS_NA, NR = PS_NR, nv = (NB + 1) * NR, geo = new THREE.BufferGeometry(), idx = [];
  for (const k of ["position", "normal", "color"]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
  for (let a = 0; a < NB; a++) for (let k = 0; k < NR - 1; k++) { const q = a * NR + k, r = q + NR; idx.push(q, r, q + 1, q + 1, r, r + 1); }
  geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new V(), 0.95);
  const mesh = new THREE.Mesh(geo, bulbMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.position.copy(C.mesh.position); mesh.quaternion.copy(C.mesh.quaternion); scene.add(mesh);
  if (S === SPHW.thr && typeof xrCapAdd === "function") xrCapAdd(mesh);
  if (typeof xrRingFill === "function") xrRingFill(mesh, NB, NR);   // (parent: the ring's cut face in a section, 15b)   // (batch 2, slam: its section cap, 15b)
  C.ps = { mesh, map: Array.from({ length: NB + 1 }, (_, a) => S.cols(a / NB * 2 * Math.PI)), band: new Float32Array(PS_BY * PS_BA), by: new Float32Array(PS_BY), has: false, rows: Array.from({ length: PS_BY }, () => ({ H: null })), gap: new Float32Array(PS_BA + 1), grip: new Float32Array(PS_BA + 1),
    R: new Float32Array(NR), Y: new Float32Array(NR), W: new Float32Array(NR), A: new Float32Array(NR), RW: new Float32Array(NR), PH: new Float32Array(NR), lip: new Float32Array(NB + 1) };
  S.drawn = mesh; return C.ps;
}
/* her band at local height y (row j): her proxy's capsules cut by the plane (each a chain of spheres along its axis, no farther apart than its
   radius: their discs in the plane), the convex hull of all those discs' outlines, and its radius on each of PS_BA bearings from the ring's
   axis (0 where a bearing misses her). Exact to a few mm and cheap; rays in from the wall missed thin limbs between two bearings */
const _psL = new THREE.Matrix4();
/* (r20 clamp18, snaptrap-sph-skin: the rim closes onto her body as it is DRAWN. Her waist in the ring is squashed by 12a6's map (the ring's own
   squash, spsSq), but the hull was cut from her capsules, which keep the squash's widest scale: the cardia's lip lay 3-9 mm off them and 60-110 mm off
   her drawn body (58-65.5 s, PS1): her hips capsules are round (r 165-190 mm) where her drawn waist is flatter (100-130 mm off their axis, front and
   back). With it on, the hull is cut from her drawn points in each band row instead (psDrawn)) */
const PS_BSM = 0.1, PS_RSM = 0.1, PS_RAS = false;
const PS_SKIN = (() => { try { const v = localStorage.getItem("snaptrap-sph-skin"); return v !== "classic"; } catch (e) { return true; } })();   // (parent, b16: on by default. PS1: the rim moves with her skin (p99 7.8 vs 8.0); detailed, its centre line damped: p99 0.4 mm a frame, classic 5.1; PS1 damped too, parent: 7.8 -> 4.3 for 3-4 mm of hug)
/* her drawn body for the rim: a fixed subsample of her skinned vertices (at most PS_DVN), skinned on the CPU as the GPU does and put through 12a6's
   squash (window.__clip.squash's path), once a frame and only while a ring is near her. Each is a small disc (PS_DVR: about half the mesh's spacing,
   so the band never falls between two of them into her); her tail's free end is left out as before */
const PS_DVN = LOOK.ps1 ? 2400 : 3200, PS_DVR = LOOK.ps1 ? 0.02 : 0.012, PS_DV = { L: null, F: null, skip: null, t: null };
function psDrawn(t) { const D = PS_DV; try { char; } catch (e) { return null; }   // (sphUpdate runs once while the scene is built, before her)
  if (!D.L) { D.L = []; let tot = 0; char.traverse((m) => { if (m.isSkinnedMesh) tot += m.geometry.attributes.position.count; });
    const st = Math.max(1, Math.ceil(tot / PS_DVN)), sk = [];
    char.traverse((m) => { if (!m.isSkinnedMesh) return; const P = m.geometry.attributes.position, SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, B = m.skeleton.bones;
      for (let i = 0; i < P.count; i += st) { let bi = 0, bw = -1; if (SI && SW) { const ws = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], is = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)]; for (let c = 0; c < 4; c++) if (ws[c] > bw) { bw = ws[c]; bi = is[c]; } }
        D.L.push([m, i]); sk.push(B[bi] && /tail[5-9]/i.test(B[bi].name) ? 1 : 0); } });
    D.F = new Float32Array(D.L.length * 3); D.skip = Uint8Array.from(sk); D.hid = new Uint8Array(D.L.length); }
  if (D.t === t) return D; D.t = t; const v = _psDv, F = D.F;   // (her matrices as 11's applyPose left them: a fresh updateMatrixWorld here, mid-frame, threw a line up out of the ring, 63.6)
  for (let k = 0; k < D.L.length; k++) { const [m, i] = D.L[k]; let vis = m.visible; for (let q = m.parent; vis && q; q = q.parent) vis = q.visible;
    D.hid[k] = vis ? 0 : 1; if (!vis) { F[k * 3] = F[k * 3 + 1] = F[k * 3 + 2] = 0; continue; }
    v.fromBufferAttribute(m.geometry.attributes.position, i); m.boneTransform(i, v); v.applyMatrix4(m.matrixWorld); F[k * 3] = v.x; F[k * 3 + 1] = v.y; F[k * 3 + 2] = v.z; }
  if (_gsqReady && GSQ_T !== null) gsqWarpArray(F, GSQ_T);
  return D; }
const _psDv = new V();
/* her drawn points within reach of the rim's rows (local frame), and the rim point's distance to them less a point's disc radius */
function psDrawnSel(P, Y, NR) { let y0 = 1e9, y1 = -1e9; for (let q = 1; q < NR - 1; q++) { if (Y[q] < y0) y0 = Y[q]; if (Y[q] > y1) y1 = Y[q]; } y0 -= 0.06; y1 += 0.06;
  const lv = P.lv, SK = PS_DV.skip, out = P.dsel || (P.dsel = new Float32Array(lv.length)); let n = 0;
  for (let i = 0, k = 0; i < lv.length; i += 3, k++) { if (SK[k] || PS_DV.hid[k]) continue; const y = lv[i + 1]; if (y < y0 || y > y1) continue; out[n++] = lv[i]; out[n++] = y; out[n++] = lv[i + 2]; }
  P.dseln = n; return P; }
function psDrawnSD(P, x, y, z) { const S = P.dsel, n = P.dseln; let m = 1e9;
  for (let i = 0; i < n; i += 3) { const dx = S[i] - x, dy = S[i + 1] - y, dz = S[i + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < m) m = d2; }
  return Math.sqrt(m) - PS_DVR; }
/* r22 sph18 (localStorage `snaptrap-sphmuscle` = on (default) | off), the parent / the user, v41.06: "the sphincter physics really need
   some work for the entrance and how they conform around her". The rim had no state of its own: each frame it was her band (it opened on her
   lead 3-25 cm before she touched it, followed her narrowing and widening at once, shut in one frame behind her). Now it is a muscle: each rim
   point's radius has a state, forced open by her at once (critically damped, PS_MU.wo) and closing on an underdamped spring (PS_MU.wc, zc:
   it snaps shut behind a bulge with a little overshoot and settles); never inside her drawn section at its own height; a row opens only
   once her drawn body reaches its height (contact, not her band's reach up the tube); and the lip is dragged a few cm along with her axial
   speed and slips back (PS_MU.drag, dmax). Off: the rim as before, pixel for pixel */
/* r22c sph18 (localStorage `snaptrap-chewsoft` = off (default) | on), the parent: the chew's slam look stays the default; on, its sweep along the
   tube (the lip's drag and the slam's quiver) travels PS_CHS_K as far while she is in the ring, for the user to compare */
const PS_CHS = (() => { try { return localStorage.getItem("snaptrap-chewsoft") === "on"; } catch (e) { return false; } })(), PS_CHS_K = 0.5;
const PS_MUS = (() => { try { return localStorage.getItem("snaptrap-sphmuscle") !== "off"; } catch (e) { return true; } })();
const PS_MU = { back: 1, ax: 0.03, band: 0.02, thru: 0.01, inc: 0.01, soft: 0.004, vo: 1.6, wo: 40, zo: 1, wc: 19, zc: 0.85, yb: 0.01, drag: 0, dmax: 0.04, dw: 12 };
/* her drawn body by height round the rim, this frame: for 1 cm slices of the rim's height, whether she is in the slice and her outer radius
   on each of NB bearings from the rim's centre there; and the drag (her axial speed at the lip, eased) */
function psMuPrep(P, t, lo, hi, y0, cAt, NB) { const M = P.mu || (P.mu = { has: null, rm: null, lo: 0, n: 0, dy: 0, dv: 0, t: null, prev: null }), yb = PS_MU.yb;
  const n = Math.ceil((hi - lo) / yb) + 1; if (!M.has || M.has.length < n) { M.has = new Uint8Array(n); M.rm = new Float32Array(n * NB); }
  M.has.fill(0); M.rm.fill(0); M.lo = lo; M.n = n; M.NB = NB; const lv = P.lv, dt = M.t === null ? -1 : t - M.t, fresh = !(dt > 0 && dt < 0.1), redo = M.t !== null && dt <= 0 && dt > -0.6;   // (redo: psRedo's replay of the last frame, at its earlier time)
  let vs = 0, vn = 0; M.ytop = -1e9; M.y0 = y0;
  if (lv) { const SK = PS_DV.skip, HD = PS_DV.hid, c = [0, 0], TW = 2 * Math.PI, pv = M.prev && M.prev.length === lv.length ? M.prev : null;
    for (let i = 0, k = 0; i < lv.length; i += 3, k++) { if (SK[k] || HD[k]) continue; const y = lv[i + 1];
      if (pv && !fresh && Math.abs(y - y0) < 0.05) { vs += (y - pv[i + 1]) / dt; vn++; }
      if (y > M.ytop) M.ytop = y;   // (her upstream end: once it is past the lip she is through)
      if (y < lo || y > hi) continue; const j = Math.min(n - 1, Math.round((y - lo) / yb)); cAt(y, c); const dx = lv[i] - c[0], dz = lv[i + 2] - c[1], r = Math.hypot(dx, dz);
      M.has[j] = 1; const an = Math.atan2(dz, dx), sp = r > PS_DVR ? Math.asin(PS_DVR / r) : Math.PI, b0 = Math.floor((an - sp) / TW * NB), b1 = Math.ceil((an + sp) / TW * NB), ro = r + 0.5 * PS_DVR;
      for (let b = b0; b <= b1; b++) { const o = j * NB + ((b % NB) + NB) % NB; if (ro > M.rm[o]) M.rm[o] = ro; } }
    if (!redo) M.prev = Float32Array.from(lv); } else if (!redo) M.prev = null;
  const tg = vn ? clamp(vs / vn * PS_MU.drag, -PS_MU.dmax, PS_MU.dmax) : 0;   // (her axial speed at the lip: the lip carried along with her, slipping back as she slows)
  if (redo) return M; if (fresh) { M.dy = 0; M.dv = 0; } else { const w = PS_MU.dw, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), cc = M.dy - tg, q = (M.dv + w * cc) * dt; M.dv = (M.dv - w * q) * e; M.dy = tg + (cc + q) * e; }
  M.t = t; return M; }
/* one bearing's rim radii through the muscle (after the guard): g = what the rim would draw; pre = the pucker before her band */
// (fr: a seek. psRedo replays the last frame at its own, earlier time: kept, not taken for a seek (that reset every rim point to its target each frame and shook it))
function psMuStep(P, M, a, NB, NR, A, Y, R, RWk, pre, t, W) { const n = (NB + 1) * NR, X = P.mux && P.mux.length === n ? P.mux : (P.mux = new Float32Array(n)), V = P.muv && P.muv.length === n ? P.muv : (P.muv = new Float32Array(n)),
    T = P.mut && P.mut.length === NB + 1 ? P.mut : (P.mut = new Float64Array(NB + 1).fill(-1e9)), dt = t - T[a], fr = !(dt > -0.6 && dt < 0.6), hc = 0.015 + PS_DVR, TW = 2 * Math.PI, MB = M.NB;
  for (let q = 1; q < NR - 1; q++) { const i = a * NR + q; let has = 0, rh = 0, rf = 0; const k0 = Math.max(0, Math.floor((Y[q] - hc - PS_MU.ax - M.lo) / PS_MU.yb)), k1 = Math.min(M.n - 1, Math.ceil((Y[q] + hc + PS_MU.ax - M.lo) / PS_MU.yb)), b = ((Math.round(A[q] / TW * MB) % MB) + MB) % MB;
    if (!(Y[q] < M.y0 && M.ytop < M.y0 + PS_MU.thru)) for (let k = k0; k <= k1; k++) if (M.has[k]) { const v = M.rm[k * MB + b], dy = Math.abs(M.lo + k * PS_MU.yb - Y[q]); has = 1; if (dy <= hc && v > rf) rf = v; if (v > rh) rh = v; }   // (rh: her widest within PS_MU.ax of the row (a row the chew slides along her does not pump with her section); rf: at the row itself, the floor)   // (once she is through the lip, the rows past it close behind her and stay shut: her legs spreading as she drops threw the outlet 40-60 cm open, 68.6-68.85)
    const g = has ? R[q] : Math.min(R[q], pre[q]), fl = rf > 0 ? rf + PS_MG - PS_MU.back : 0.0015,   // (a backstop only, PS_MU.back inside her sparse points at the row: the guard before this keeps the rim off her; a tight floor here flickered with those points and shook the rim, 60-63 detailed)
     _f0 = 0, cap = Math.max(g, RWk[q]);   // (a row she has not reached stays pursed; never inside her at its height)
    if (fr) { X[i] = Math.max(g, fl); V[i] = 0; }
    else if (dt > 0) { const ns = Math.ceil(dt / 0.004), h = dt / ns;   // (substeps: an explicit spring at 40/s is unstable at the 0.1 s steps a seek or a slow frame gives)
      for (let k = 0; k < ns; k++) { const up = g > X[i], w = up ? PS_MU.wo : PS_MU.wc, z = up ? PS_MU.zo : PS_MU.zc; V[i] += (w * w * (g - X[i]) - 2 * z * w * V[i]) * h; if (V[i] > PS_MU.vo) V[i] = PS_MU.vo; X[i] += V[i] * h; } }
    if (X[i] < fl) { const fo = fr ? fl : Math.min(fl, X[i] + PS_MU.vo * Math.max(dt, 0));   // (pushed open by her as fast as PS_MU.vo: her lead's first point reaching a row made it leap 10 cm in a frame)
      X[i] = fo; if (V[i] < 0) V[i] = 0; } if (X[i] > cap) { X[i] = cap; if (V[i] > 0) V[i] = 0; }
    if (Math.abs(V[i]) > 0.002 || Math.abs(X[i] - g) > 0.001) P.muBusy = t;   // (still moving: drawn every frame, not every 0.25 s as a far ring is)
    R[q] = X[i]; }
  if (dt > 0 || fr) T[a] = t; }
const psCaps = () => ({ n: BP.n, a: BP.a, b: BP.b, r: BP.r, p: null });
function psLocalCaps(P, mesh) { const K = P.caps = psCaps(), n = K.n, la = P.la && P.la.length === n * 3 ? P.la : (P.la = new Float32Array(n * 3)), lb = P.lb && P.lb.length === n * 3 ? P.lb : (P.lb = new Float32Array(n * 3));
  const E = _psL.copy(mesh.matrixWorld).invert().elements;
  for (const [W, L] of [[K.a, la], [K.b, lb]]) for (let i = 0; i < n * 3; i += 3) { const x = W[i], y = W[i + 1], z = W[i + 2];
    L[i] = E[0] * x + E[4] * y + E[8] * z + E[12]; L[i + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; L[i + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; }
  P.lv = PS_SKIN ? P.lv : null; const D = PS_SKIN ? psDrawn(CW.t) : null; if (!D) P.lv = null;
  if (D) { const F = D.F, n2 = D.L.length, lv = P.lv && P.lv.length === n2 * 3 ? P.lv : (P.lv = new Float32Array(n2 * 3));
    for (let i = 0; i < n2 * 3; i += 3) { const x = F[i], y = F[i + 1], z = F[i + 2]; lv[i] = E[0] * x + E[4] * y + E[8] * z + E[12]; lv[i + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; lv[i + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; } } }
const PS_C10 = Array.from({ length: 10 }, (_, e) => Math.cos(e / 10 * 2 * Math.PI)), PS_S10 = Array.from({ length: 10 }, (_, e) => Math.sin(e / 10 * 2 * Math.PI));   // (perf: the disc outline's bearings, the same values)
const psCmp = (p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0);   // (r19 perf: the same order as p[0] - q[0] || p[1] - q[1] (sort reads only the sign; NaN and ties fall through alike), but small integers, not a boxed double per comparison)
function psHull(S, P, j, y) {
  const la = P.la, lb = P.lb, pts = P.pts || (P.pts = []), DS = P.ds || (P.ds = []); let n = 0, nd = 0;
  const TS = P.tailSkip || (P.tailSkip = BP.part.map((nm) => /^tail[5-9]/.test(nm)));   // (her tail past its root is not gripped: the rim chased its whipping tip, 8-11 cm a frame, 47.70)
  const K = P.caps || psCaps();
  if (PS_SKIN && P.lv) { const lv = P.lv, SK = PS_DV.skip, hb = P.hb || 0.02, rr = PS_DVR;   // (her drawn points within hb of the row; one entering the band starts at the ring's axis and slides out to its place)
    for (let i = 0, k = 0; i < lv.length; i += 3, k++) { if (SK[k] || PS_DV.hid[k]) continue; const dy = Math.abs(lv[i + 1] - y); if (dy >= hb) continue; const sl = 1 - sm(0, hb, dy), cx = lv[i] * sl, cz = lv[i + 2] * sl;
      if (nd * 3 >= DS.length) DS.push(0, 0, 0); DS[nd * 3] = cx; DS[nd * 3 + 1] = cz; DS[nd * 3 + 2] = rr; nd++;
      for (let e = 0; e < 10; e++) { if (n >= pts.length) pts.push([0, 0]); const pt = pts[n++]; pt[0] = cx + rr * PS_C10[e]; pt[1] = cz + rr * PS_S10[e]; } } }
  else for (let i = 0; i < K.n; i++) { if (TS[K.p ? K.p[i] : i]) continue; const R = K.r[i], q = i * 3, ay = la[q + 1], by = lb[q + 1]; if (Math.min(ay, by) - R > y || Math.max(ay, by) + R < y) continue;
    const dx = lb[q] - la[q], dy = by - ay, dz = lb[q + 2] - la[q + 2], L = Math.hypot(dx, dy, dz), ns = PS_CSN;   // (a fixed count, so the discs slide with her: a count by length re-sampled the whole limb when it crossed a step, her band jumping 7 cm in a frame, 47.72)
    for (let k = 0; k <= ns; k++) { const f = k / ns, cy = ay + dy * f, h = R * R - (cy - y) * (cy - y); if (h <= 0) continue; const rr = Math.sqrt(h); let cx = la[q] + dx * f, cz = la[q + 2] + dz * f;
      // (a disc just entering the plane starts at the ring's axis and slides out to its place as it grows: a limb's tip touching the row
      //  threw the hull out to it in one frame, her band jumping 7 cm, 47.72)
      const sl = sm(0, 0.5 * R, rr); cx *= sl; cz *= sl;
      if (nd * 3 >= DS.length) DS.push(0, 0, 0); DS[nd * 3] = cx; DS[nd * 3 + 1] = cz; DS[nd * 3 + 2] = rr; nd++;
      for (let e = 0; e < 10; e++) { if (n >= pts.length) pts.push([0, 0]); const pt = pts[n++]; pt[0] = cx + rr * PS_C10[e]; pt[1] = cz + rr * PS_S10[e]; } } }
  if (n < 3) { P.rows[j].H = null; return false; }
  const P2 = pts.slice(0, n).sort(psCmp), cr = (O, A, Bq) => (A[0] - O[0]) * (Bq[1] - O[1]) - (A[1] - O[1]) * (Bq[0] - O[0]), lo = [], up = [];
  for (const p of P2) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P2.length - 1; i >= 0; i--) { const p = P2[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1)).map((p) => [p[0], p[1]]), h = H.length; let ar = 0, gx = 0, gz = 0;   // (copies: the points are reused by the next row)
  for (let i = 0; i < h; i++) { const p = H[i], q = H[(i + 1) % h], c = p[0] * q[1] - q[0] * p[1]; ar += c; gx += (p[0] + q[0]) * c; gz += (p[1] + q[1]) * c; }
  const RW_ = P.rows[j]; RW_.H = H; RW_.nd = nd; RW_.D = DS.slice(0, nd * 3); RW_.area = Math.abs(ar) / 2; RW_.cx = Math.abs(ar) > 1e-9 ? gx / (3 * ar) : 0; RW_.cz = Math.abs(ar) > 1e-9 ? gz / (3 * ar) : 0;
  return true;
}
/* row j's band as radii from the rim's centre (cx, cz) (her hull's, pulled in from the ring's axis: the drawstring gathers toward her, so
   when she hangs off the axis it still closes ROUND her instead of beside her) */
function psRadii(P, j, cx, cz) {
  const BA = PS_BA, B = P.band, o = j * BA, RW_ = P.rows[j]; if (!RW_.H) { for (let b = 0; b < BA; b++) B[o + b] = 0; return; }
  const H = RW_.H.map((p) => [p[0] - cx, p[1] - cz]), h = H.length, DS = RW_.D, nd = RW_.nd;
  for (let b = 0; b < BA; b++) { const az = b / BA * 2 * Math.PI, dx = Math.cos(az), dz = Math.sin(az); let best = 0;
    for (let i = 0; i < h; i++) { const p = H[i], q = H[(i + 1) % h], ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue;
      const s = (p[0] * ez - p[1] * ex) / den, u = (p[0] * dz - p[1] * dx) / den; if (s > 0 && u >= -1e-9 && u <= 1 + 1e-9 && s > best) best = s; }
    // her own outline on this bearing (the far side of the farthest disc the ray crosses): the band goes PS_CONC of the way from the hull
    // into her concavities (between her legs, under an arm), so it gathers round each leg instead of bridging the gap
    let rc = 0, ca = 1e9, cp = 0; for (let d = 0; d < nd; d++) { const ex = DS[d * 3] - cx, ez = DS[d * 3 + 1] - cz, rr = DS[d * 3 + 2], pr = ex * dx + ez * dz, pp = ex * dz - ez * dx; if (pr <= 0) continue; if (Math.abs(pp) >= rr) { const g = Math.abs(pp) - rr; if (g < ca) { ca = g; cp = pr; } continue; } const e = pr + Math.sqrt(rr * rr - pp * pp); if (e > rc) rc = e; }
    // (sph18e, slam: a ray through a hollow of hers (beside an arm, between her legs) that misses every disc takes the depth of its closest
    //  approach to her, when that is within PS_SL.hol: the rim goes down into the hollow instead of bridging it; the guard keeps it out of her)
    if (SPH_SLAM && rc === 0 && ca < PS_SL.hol) rc = cp;
    B[o + b] = best > 0 ? Math.max(rc, best - PS_CONC * (best - rc)) : 0; }
  // no cliff at the hull's edge: where the centre is outside her (she is off to one side), a bearing that just misses her hull read 0
  // (the lip shut to the design pucker) and the next one the far side of her (the lip wrapped out round her): as she swayed the lip
  // flicked 4 <-> 16 cm a frame, 44.4-44.5. The band now falls off at PS_BSL metres a radian past her edge (only ever out: still clear)
  { const dk = PS_BSL * 2 * Math.PI / BA; for (let pass = 0; pass < 2; pass++) { for (let b = 1; b < 2 * BA; b++) { const i = o + b % BA, v = B[o + (b - 1) % BA] - dk; if (v > B[i]) B[i] = v; }
    for (let b = 2 * BA - 2; b >= 0; b--) { const i = o + b % BA, v = B[o + (b + 1) % BA] - dk; if (v > B[i]) B[i] = v; } } }
  // no notch where a bearing just misses a leg: 'no lower than the mean of its neighbours', round the ring (it only moves out: still clear of her)
  for (let it = 0; it < (SPH_SLAM ? PS_SL.nit : 4); it++) for (let b = 0; b < BA; b++) { const v = B[o + b]; if (v <= 0) continue; const l = B[o + (b + BA - 1) % BA], r = B[o + (b + 1) % BA]; if (l > 0 && r > 0) { const m = 0.5 * (l + r); if (m > v) B[o + b] = m; } }
}
function psBandAt(P, az, y) { if (!P.has) return 0; const BY = PS_BY, BA = PS_BA, Y = P.by; if (y < Y[0] || y > Y[BY - 1]) return 0;
  const u = (((az / (2 * Math.PI)) % 1) + 1) % 1 * BA, a0 = Math.floor(u) % BA, a1 = (a0 + 1) % BA, fa = u - Math.floor(u), v = (y - Y[0]) / ((Y[BY - 1] - Y[0]) || 1e-6) * (BY - 1), k0 = Math.min(BY - 2, Math.floor(v)), fk = v - k0, B = P.band;
  // (a 0 is no constraint, not a radius: the four samples either side are mixed over the ones that have her, never toward 0, or the band
  //  sagged into her wherever a bearing beside it missed her: 13 mm into her at the cardia, v39.4 dev)
  const w00 = (1 - fa) * (1 - fk), w01 = fa * (1 - fk), w10 = (1 - fa) * fk, w11 = fa * fk, b00 = B[k0 * BA + a0], b01 = B[k0 * BA + a1], b10 = B[(k0 + 1) * BA + a0], b11 = B[(k0 + 1) * BA + a1];
  let sw = 0, sb = 0; if (b00 > 0) { sw += w00; sb += w00 * b00; } if (b01 > 0) { sw += w01; sb += w01 * b01; } if (b10 > 0) { sw += w10; sb += w10 * b10; } if (b11 > 0) { sw += w11; sb += w11 * b11; }
  return sw > 1e-6 ? sb / sw : 0; }
/* the release, 0..1 (pure in t): as she is dragged / dropped out of the ring the rim opens wide off her on the clock and closes behind her
   on the clock, so it never rides her fast-moving body out (round 17b: the rim tracking her yank out of the throat read as shards and a
   starburst at 25.07-25.20 and as jitter, acc p99 1618 / 3611 m/s2). The throat: the bold gulp drags her out of its hold over
   T_SQUEEZE - 0.6 .. - 0.25 (she is clear by T_SQUEEZE - 0.18: the rim shuts behind her feet in the last frames before the cut into the gullet); the cardia drops her at T_FALL (clear by T_FALL + 0.32) */
function psRel(k, t) { if (SPH_SLAM && k === "thr") return 0; if (PS_MUS) return 0;   // (r22 muscle, the parent: the cardia too stays on her and shuts behind her on her passage, not on the release clock, and stays shut)
    // (sph18e, slam: the throat does not open off her to let her go: it stays on her, hugging her, as she is dragged through, and shuts behind her feet; the user: "it should always completely hug her body")
  return k === "thr" ? sm(T_SQUEEZE - 0.66, T_SQUEEZE - 0.46, t) * (1 - sm(T_SQUEEZE - 0.26, T_SQUEEZE - 0.13, t))
  : sm(T_FALL - 0.3, T_FALL - 0.1, t) * (1 - sm(T_FALL + 0.32, T_FALL + 0.65, t)); }
/* the grip at t, 0..1 (pure): the ring has her (chewEnv), harder on each bite */
function psGrip(k, t) { if (escapeAt !== null) return 0;
  if (SPH_SLAM) { const L = chewEnv(k, t) * spsL0(k, t); return Math.max(L, PS_SNUG * chewEnv(k, t)); }   // (sph18: the slam's closure, with its quiver; it never lets up past ~30%)
  const e = chewEnv(k, t), bite = e <= 0 ? 0 : e * (0.55 + 0.45 * sm(0.25, 0.85, chewAt(k, t) / Math.max(e, 1e-3)));
  // and snug on her the whole time she is in it (the gap at most 0.4 PS_GAP): a wrap that wavered round the 4 cm line between the bites read as pops
  const base = PS_SNUG * (k === "thr" ? sm(T_GULP, T_GULP + 0.4, gulpW(t)) * (1 - sm(THR_MK[THR_MK.length - 2] - 0.1, THR_MK[THR_MK.length - 2] + 0.3, t)) : sm(T_CARDIA, T_CARDIA + 0.4, t) * (1 - sm(T_FALL - 0.3, T_FALL, t)));
  return Math.max(bite, base); }
/* round 17b: the throat's depths while the purse-string has let her go. Opened round her, the ring shows down past her into nothing drawn
   (the renderer's clear colour, the fog's cold purple, graded to a pale lavender ring round her, 24.93-25.10; classic's shut rim hid it):
   on the release clock the clear colour goes to dark wet flesh, so the opening reads as the gullet's dark red depth ("Grip: new" only) */
const PS_VOID = new THREE.Color(0x1a0504), _psClr = new THREE.Color();
function psVoid(t) { return SPH17 && escapeAt === null ? sm(T_SQUEEZE - 0.66, T_SQUEEZE - 0.46, t) * (1 - sm(T_SQUEEZE - 0.1, T_SQUEEZE - 0.04, t)) : 0; }   // (the release and on until the rim has shut and the lens is through, 25.23)
function psClearTint(col, t) { const w = psVoid(t); return w > 0 ? _psClr.copy(col).lerp(PS_VOID, w) : col; }
let psAmp = 1;   // the pleats' amplitude: 1 as drawn; tools/wave_check.js redraws the rim at 0 to tell its pleats from accidental folds
/* redraw the rim k as it was last drawn this frame, with its pleats at amplitude amp (0: none; 1: as drawn); pure in what it was given */
function psRedo(k, amp) { const S = SPHW[k], C = S.collar, L = C && C.ps && C.ps.last; if (!L || !C.ps.mesh.visible) return false;
  const cw = Object.assign({}, CW); Object.assign(CW, L[3]); psAmp = amp; try { psUpdate(S, C, L[0], L[1], L[2]); } finally { psAmp = 1; Object.assign(CW, cw); } return true; }
function psUpdate(S, C, near, lensNear, open) {
  const P = C.ps || psMesh(S, C), mesh = P.mesh, g = S.ring; P.last = [near, lensNear, open, Object.assign(P.last ? P.last[3] : {}, CW)];   // (for psRedo)
  mesh.position.copy(C.mesh.position); mesh.quaternion.copy(C.mesh.quaternion); C.mesh.visible = false; mesh.visible = g.visible; if (!g.visible) return;
  mesh.updateMatrixWorld(); const M = mesh.matrixWorld.elements, NA = C.NA, NB = PS_NA, NR = PS_NR, y0 = S.y0, yT = y0 + PS_HV + COL_FIL, yB = Math.max(y0 - PS_HV - COL_FIL, S === SPHW.thr ? THR_YJ - S.ring.position.y + 0.004 : -1e9), t = CW.t, k = CW.k, TW = 2 * Math.PI, lens = cam.position;
  const po = S === SPHW.car ? psPout(t) : psPout(t, "thr"), hs = po > 0 ? (S === SPHW.thr ? 1 : M[4] * (STO.x - M[12]) + M[5] * (STO.y - M[13]) + M[6] * (STO.z - M[14]) > 0 ? 1 : -1) : 0;   // (the throat: +1, its local y up the funnel)   // (round 7: the pout; hs: which half of the profile faces the chamber)
  const pxt = RING_HOLD && S === SPHW.car ? RH_EXT : PS_PO.ext, bB = yB - (hs < 0 ? pxt : 0), bT = yT + (hs > 0 ? pxt : 0);   // (her band reaches out under the pouted lip)
  /* batch 2: the throat's lip on a slam: its gathers bunch into deep folds (gk x the gathers' height and roll) as the blow lands and ease
     back with it, so each slam reads as the muscle bunching on her, not the whole lip jumping. The cardia as before (gk 1) */
  const gk = po > 0 && S === SPHW.thr ? 1 + PS_TF.k * Math.pow(spsHit("thr", t), PS_TF.p) : 1;
  P.has = false; if (near) { P.hb = Math.max(0.045, 2.5 * (bT - bB) / (PS_BY - 1));   // (wide, and a point slides in over the whole of it: narrow, the rim shook 4x)
    psLocalCaps(P, mesh); for (let j = 0; j < PS_BY; j++) { const y = bB + (bT - bB) * j / (PS_BY - 1); P.by[j] = y; if (psHull(S, P, j, y)) P.has = true; } }
  // the rim's centre at each band row: her hull's centroid there (weighted in by its area as she comes into the ring, at most PS_CMAX of the
  // wall's radius off the axis), smoothed across the rows; between rows it is interpolated
  const CX = P.ccx || (P.ccx = new Float32Array(PS_BY)), CZ = P.ccz || (P.ccz = new Float32Array(PS_BY)), TX = P.tcx || (P.tcx = new Float32Array(PS_BY)), TZ = P.tcz || (P.tcz = new Float32Array(PS_BY));
  CX.fill(0); CZ.fill(0);
  const hvM = PS_HV;   // (its own fixed profile height: the lobe layout's height jumped with the old lobes' squash on each bite, 47.70)
  const rel = psRel(k, t), wmx = lerp(PS_WMAX, 1, rel), BM = P.bm || (P.bm = new Float32Array(PS_BY));
  // (the released opening is a circle at PS_OPEN of the wall's mean radius here: per bearing, the wall's own folds made a star-shaped hole)
  let rMean = 0; if (rel > 0) { for (let b = 0; b < 24; b++) rMean += sphWallR(S, b / 24 * 2 * Math.PI, y0); rMean /= 24; }
  if (P.has) { for (let j = 0; j < PS_BY; j++) { const rw = P.rows[j]; if (!rw.H) continue; const w = (1 - rel) * sm(0.003, 0.03, rw.area); let x = rw.cx * w, z = rw.cz * w; const l = Math.hypot(x, z), lim = PS_CMAX * sphWallR(S, Math.atan2(z, x), P.by[j]); if (l > lim) { x *= lim / l; z *= lim / l; } CX[j] = x; CZ[j] = z; }
    for (let it = 0; it < 3; it++) { for (let j = 0; j < PS_BY; j++) { const a0 = Math.max(0, j - 1), a1 = Math.min(PS_BY - 1, j + 1); TX[j] = 0.25 * CX[a0] + 0.5 * CX[j] + 0.25 * CX[a1]; TZ[j] = 0.25 * CZ[a0] + 0.5 * CZ[j] + 0.25 * CZ[a1]; } CX.set(TX); CZ.set(TZ); }
    if (PS_SKIN && P.lv) { const X = P.cdx || (P.cdx = new Float32Array(PS_BY * 2)), V = P.cdv || (P.cdv = new Float32Array(PS_BY * 2)), dt = t - (P.cdt === undefined ? -1e9 : P.cdt), fr = !(dt >= 0 && dt < 0.1);   // (r20 clamp18, detailed
      for (let i = 0; i < PS_BY * 2; i++) { const C_ = i < PS_BY ? CX : CZ, j = i % PS_BY, g = C_[j]; if (fr) { X[i] = g; V[i] = 0; continue; } if (dt > 0) { const w = 2 / PS_RSM, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = X[i] - g, k = (V[i] + w * c) * dt; V[i] = (V[i] - w * k) * e; X[i] = g + (c + k) * e; } C_[j] = X[i]; }   //  sph-skin: the ring's centre line,
      P.cdt = t; }   //  her drawn outline's centroid per row, critically damped ~0.1 s: points crossing the bands moved it, and the whole lower half with it)
    for (let j = 0; j < PS_BY; j++) psRadii(P, j, CX[j], CZ[j]);
    if (PS_SKIN) { const B = P.band, H1 = P.bh1 || (P.bh1 = new Float32Array(B.length)), H2 = P.bh2 || (P.bh2 = new Float32Array(B.length)), fresh = P.bht === undefined || t <= P.bht - 1e-6 || t - P.bht > 0.1;   // (r20 clamp18, sph-skin: her drawn
      if (fresh) { H1.set(B); H2.set(B); } else if (t !== P.bht) for (let i = 0; i < B.length; i++) { const b0 = B[i]; B[i] = b0 > 0 && H1[i] > 0 && H2[i] > 0 ? (b0 + H1[i] + H2[i]) / 3 : b0; H2[i] = H1[i]; H1[i] = b0; }   //  outline, a 3-frame
      if (!LOOK.ps1) { const X = P.bsx || (P.bsx = new Float32Array(B.length)), V = P.bsv || (P.bsv = new Float32Array(B.length)), dt = t - P.bht;   // (detailed: then critically damped toward it,
        for (let i = 0; i < B.length; i++) { const b0 = B[i]; if (fresh || !(b0 > 0) || !(X[i] > 0)) { X[i] = b0; V[i] = 0; continue; } if (dt > 0) { const w = 2 / PS_BSM, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = X[i] - b0, q = (V[i] + w * c) * dt; V[i] = (V[i] - w * q) * e; X[i] = b0 + (c + q) * e; } B[i] = X[i]; } }   //  ~0.1 s: its denser outline shook the rim 2x her skin)
      P.bht = t; } }   //  trailing mean: points crossing a row's band shook the rim, p99 9 mm a frame against her skin's 4 (61-64, detailed); fresh after a seek)
  if (rel > 0 && P.has) for (let j = 0; j < PS_BY; j++) { let m = 0; for (let a = 0; a < PS_BA; a++) m = Math.max(m, P.band[j * PS_BA + a]); BM[j] = m; }   // (her widest band per row)

  const cAt = (y, out) => { if (!P.has) { out[0] = out[1] = 0; return; } const v = clamp((y - P.by[0]) / ((P.by[PS_BY - 1] - P.by[0]) || 1e-6), 0, 1) * (PS_BY - 1), j0 = Math.min(PS_BY - 2, Math.floor(v)), f = v - j0; out[0] = lerp(CX[j0], CX[j0 + 1], f); out[1] = lerp(CZ[j0], CZ[j0 + 1], f); };
  const CQ = P.cq || (P.cq = new Float32Array(PS_NR * 2)), _c = [0, 0];
  const rayW = (cx, cz, dx, dz, rw) => { const pr = cx * dx + cz * dz; return -pr + Math.sqrt(Math.max(0, pr * pr - cx * cx - cz * cz + rw * rw)); };   // (from a centre along a bearing to the wall at radius rw round the axis)
  for (let b = 0; b <= PS_BA; b++) { const az = b / PS_BA * TW, d = Math.abs(((az - PS_PAZ) % TW + 3 * Math.PI) % TW - Math.PI); const gr = psGrip(k, t - (SPH_SLAM ? PS_PEEL_S : PS_PEEL) * d / Math.PI); P.grip[b] = gr; P.gap[b] = PS_GAP * (1 - gr); }
  const gapAt = (az) => { const u = (((az / TW) % 1) + 1) % 1 * PS_BA, a0 = Math.floor(u); return lerp(P.gap[a0], P.gap[a0 + 1], u - a0); }, gripAt = (az) => { const u = (((az / TW) % 1) + 1) % 1 * PS_BA, a0 = Math.floor(u); return lerp(P.grip[a0], P.grip[a0 + 1], u - a0); };
  const qv = SPH_SLAM ? spsQv(k, t) : 0, qR = PS_QR * qv; let qY = PS_QY * qv, cDy = CW.dy;
  if (PS_CHS) { const dt = P.chst === undefined ? -1 : t - P.chst, tg = P.has ? PS_CHS_K : 1; P.chs = !(dt > 0 && dt < 0.6) || P.chs === undefined ? tg : P.chs + (tg - P.chs) * Math.min(1, 4 * dt); if (dt > 0 || P.chst === undefined || dt < -0.6) P.chst = t; qY *= P.chs; cDy *= P.chs; }   // (r22c, snaptrap-chewsoft: the chew's sweep along the tube halved while she is in the ring, eased in and out)   // (sph18: the slam's quiver, one or two slow damped wobbles of the muscle mass)
  const tw = PS_TW * CW.ce * Math.sin(1.1 * pumpX(t)), geo = mesh.geometry, Q = geo.attributes.position.array, COLr = geo.attributes.color.array, UV = geo.attributes.uv.array;
  const R = P.R, Y = P.Y, W = P.W, A = P.A, RWk = P.RW, PH = P.PH, PFq = P.pfq || (P.pfq = new Float32Array(PS_NR));
  // the lens coming through the ring (the follow camera after her): the rim opens round it like an iris, so the camera passes through the
  // open middle instead of the rim crossing the lens and her (cam_lens --follow 25.07-25.30, v39.4 dev); faded in by the lens's distance (0.85 m in to 0.6 m: inside the classic lip's 0.9 m)
  let LX = 0, LY = 0, LZ = 0, LW = 0;
  if (lensNear) { const E = _psL.copy(mesh.matrixWorld).invert().elements, x = lens.x, y = lens.y, z = lens.z;
    LX = E[0] * x + E[4] * y + E[8] * z + E[12]; LY = E[1] * x + E[5] * y + E[9] * z + E[13]; LZ = E[2] * x + E[6] * y + E[10] * z + E[14];
    LW = PS_MUS ? 0 : 1 - sm(0.6, 0.85, Math.hypot(LX, LY - y0, LZ)); }   // (r22 muscle, the parent: the rim stays on her; no iris of the whole ring round the lens (it opened 30-40 cm round nothing at 24.8-25.3 and reopened behind her at 31.2): only the rim points near the lens give way, eased, below)
  // (perf, lab18: the wall's radius at column c, height y, worked out once in this call: the rows' heights are the same on every bearing
  //  and neighbouring bearings share columns. A slot holds the height it was asked at; any other height is worked out afresh: the same values)
  const NS = NR + 3, nC = S.colN || (S.colN = S === SPHW.thr ? funWall.colsF : gulWall.colsF), CRY = S.cry || (S.cry = new Float64Array(nC * NS)), CRV = S.crv || (S.crv = new Float64Array(nC * NS)); CRY.fill(NaN);
  const colRm = (c, y, sl) => { const o = c * NS + sl; if (CRY[o] === y) return CRV[o]; const v = S.colR(c, y); CRY[o] = y; CRV[o] = v; return v; };   // (slot: the row q, or NR / NR+1 / NR+2 for the rim's middle / top / bottom)
  const MU = PS_MUS ? psMuPrep(P, t, bB - 0.03, bT + 0.03, y0, cAt, NB) : null, muDy = MU ? MU.dy : 0;
  for (let a = 0; a <= NB; a++) {
    const az0 = a / NB * TW, dx0 = Math.cos(az0), dz0 = Math.sin(az0); cAt(y0, _c); const cx = _c[0], cz = _c[1], cc2 = cx * cx + cz * cz, th = cc2 > 0 ? Math.atan2(cz + dz0 * 0.3, cx + dx0 * 0.3) : az0, Mc = cc2 > 0 ? S.cols(th) : P.map[a];   // (the wall column this bearing from the centre reaches)
    const ua = (((th / TW) % 1) + 1) % 1 * NA, c0 = Math.min(NA - 1, Math.floor(ua)), fc = ua - c0, inG = lerp(lerp(C.raw[c0], C.raw[c0 + 1], fc), 0.01, sm(0, 0.5, gripAt(az0))), hv = hvM;   // (one profile height round the ring: per column, a bearing changing column snapped rows in and out of the profile, 46.73)
    const wR = (y, sl) => { cAt(y, _c); return rayW(_c[0], _c[1], dx0, dz0, lerp(colRm(Mc[0], y, sl), colRm(Mc[1], y, sl), Mc[2])); }, rP = wR(y0, NR), wYT = wR(yT, NR + 1), wYB = wR(yB, NR + 2), inR = lerp(inG, Math.max(inG, Math.min(PS_OPEN * rMean, 0.9 * rP)), rel), gat = clamp(1 - inR / (0.8 * rP), 0, 1), gp = gapAt(az0);
    const hT = hv + COL_FIL, hB = Math.max(0.01, Math.min(hv + COL_FIL, y0 - yB));
    for (let q = 0; q < NR; q++) { const s = 1 - 2 * q / (NR - 1), as = Math.abs(s), sg = s >= 0 ? 1 : -1;
      let ph = PS_PLEAT * (az0 - 0.9 * tw * (1 - as) * sg); const w = Math.pow(Math.sin(Math.PI * Math.min(1, as * 1.1)), 2);
      let y = clamp((s > 0 ? y0 + (yT - y0) * s : y0 + (y0 - yB) * s) + (cDy + qY + muDy) * Math.pow(Math.max(0, 1 - s * s), 0.75), yB + 0.004, yT - 0.004);
      if (FIX18 && s < 0 && S === SPHW.thr) { const wb = Math.max(cDy + qY, 0.012 - (y0 - yB)); if (wb < 0) y = Math.max(yB + 0.004, y0 + (y0 - yB) * s + wb * Math.min(Math.pow(1 - s * s, 0.75), 1 + s)); }
      // (fix18: the throat's lower half has only the 5 cm down to the junction: a slam's dip pushed its last rows down onto yB, where they
      //  stacked into a flat annulus 3-4 cm wide under the lip, seen from below as a flat disc (21.8-24.8). Its dip now eases off toward the
      //  bottom edge, so the rows keep their order, and its rows run out to the wall evenly down that height (cb): the underside slopes into the wall)
      const qy = Math.min(1, y >= y0 ? (y - y0) / hT : (y0 - y) / hB); let cb = FIX18 && s < 0 && S === SPHW.thr ? 1 - qy : Math.pow(1 - qy * qy, 1.5), rw = (q === 0 ? wYT : q === NR - 1 ? wYB : wR(y, q)) + COL_EMB;
      // (the pleats fade out toward the centre: as the opening shuts they flatten into a soft round pucker instead of converging to a
      //  starburst of spokes; round 17b)
      let R0 = rw - (rw - Math.min(inR, rw)) * cb, pf = sm(PS_PF0, PS_PF1, R0);
      if (po > 0 && sg === hs && as > 0) {   // (round 7: the chamber's half pouts: along her, rolled out past the mouth, back to the wall)
        const yE = hs > 0 ? yT : yB, rE = (hs > 0 ? wYT : wYB) + COL_EMB, h = Math.pow(sm(PS_PO.u0, 1, as), PS_PO.hp), pg = PS_PO.ng * (az0 - 0.9 * tw * (1 - as) * sg), gq = Math.cos(pg), pw = po / PS_PO.d;
        // (gathered: PS_PO.ng broad round gathers round the lip, not the rim's 14 pleats: seen edge on from below, its outline is a row of
        //  round lobes, never a saw edge; they run from the crest in onto her, darker in their valleys; the crest rolls back out over the
        //  rim (PS_PO.ov of the way out again) so its outline, not the rim's straight edge, is what the lens sees round her)
        y = y0 + (yE - y0) * as + hs * po * Math.pow(Math.sin(Math.PI * as), PS_PO.sp) * (1 + PS_PO.ga * gk * gq * sm(0.1, 0.5, as)) + (cDy + qY + muDy) * Math.pow(Math.max(0, 1 - s * s), 0.75);
        rw = rE; cb = 1 - h; R0 = rw - (rw - Math.min(inR, rw)) * cb + pw * PS_PO.ov * (rw - Math.min(inR, rw)) * Math.pow(Math.sin(Math.PI * sm(0.4, 1, as)), 1.5) * (1 + 0.5 * gk * gq); pf = 1;
        ph = pg; cb = Math.max(cb, 0.35 * (1 - sm(0.85, 1, as))); }
      // (the wobble never carries a row across the lip into the other half: the upper half poking through the lower one in the pleat
      //  valleys read as a bright starburst from below, 25.17-25.20)
      const dy0 = Math.abs(y - y0); if (!(po > 0 && sg === hs)) y += psAmp * gat * PS_AY * Math.sin(ph) * w * sg * pf * dy0 / (dy0 + PS_AY); PFq[q] = pf; Y[q] = y; cAt(y, _c); CQ[q * 2] = _c[0]; CQ[q * 2 + 1] = _c[1]; W[q] = cb; RWk[q] = rw; PH[q] = ph; A[q] = az0 + tw * Math.pow(1 - as, 1.5);
      R[q] = q === 0 || q === NR - 1 ? rw : R0 - psAmp * gat * PS_AR * Math.cos(ph) * w * cb * pf - qR * cb * (1 - cb) * 4; }
    if (MU) { const PR = P.mpre || (P.mpre = new Float32Array(PS_NR)); for (let q = 0; q < NR; q++) PR[q] = R[q] - Math.max(0, Math.min(inR, RWk[q]) - PS_MU.inc) * W[q]; }   // (shut: the pucker at the ring's closed opening, not its scripted one: before she touches it, it is pursed)
    if (P.has) { let d = 0;                                                   // let the rim out onto her as one piece, then lay each row on her
      const BQ = P.bq || (P.bq = new Float32Array(PS_NR)); for (let q = 0; q < NR; q++) BQ[q] = psBandAt(P, A[q], Y[q]);   // (her band at each row, once)
      // released: each row clears a circle round her instead of her outline bearing by bearing (her feet's corners pushed it into spikes)
      if (rel > 0) { const wr = sm(0, 0.5, rel); for (let q = 0; q < NR; q++) { const v = clamp((Y[q] - P.by[0]) / ((P.by[PS_BY - 1] - P.by[0]) || 1e-6), 0, 1) * (PS_BY - 1), j0 = Math.min(PS_BY - 2, Math.floor(v)), f = v - j0;
        const bm = f < 0.5 ? (BM[j0] > 0 ? BM[j0] : BM[j0 + 1]) : (BM[j0 + 1] > 0 ? BM[j0 + 1] : BM[j0]); if (bm > 0) BQ[q] = lerp(BQ[q], Math.min(bm, RWk[q]), wr); } }   // (at most PS_WMAX of the wall: her legs spread 1.8 m wide as she drops into the stomach and threw the rim out with them)
      { let dm = 0, se = 0, nse = 0; const DSM = SPH_SLAM ? PS_SL.dsm : PS_DSM; for (let q = 0; q < NR; q++) { if (W[q] < PS_LET) continue; const b = BQ[q]; if (b > 0) dm = Math.max(dm, (b + PS_MG + gp - R[q]) / W[q]); }   // (a SOFT max over the rows: the hard max jumped the whole lip
        if (dm > 0) { for (let q = 0; q < NR; q++) { if (W[q] < PS_LET) continue; const b = BQ[q]; if (b > 0) { se += Math.exp(((b + PS_MG + gp - R[q]) / W[q] - dm) / DSM); nse++; } } d = Math.max(0, dm + DSM * Math.log(Math.max(1, se)) - DSM * (SPH_SLAM ? Math.log(Math.max(2, nse)) : Math.LN2)); } }   //  as the widest row of her changed, 44.4-44.5)
      // rows past her end (above her head, below her feet) do not pucker shut round nothing: no tighter than PS_END of her nearest band row
      // on this bearing (a 180-degree star fold that jerked as she moved through, v39.4 dev)
      const BJ = P.bj || (P.bj = new Float32Array(PS_BY)); for (let j = 0; j < PS_BY; j++) BJ[j] = psBandAt(P, az0, P.by[j]);
      for (let q = 1; q < NR - 1; q++) { if (BQ[q] > 0) continue; const v = clamp((Y[q] - P.by[0]) / ((P.by[PS_BY - 1] - P.by[0]) || 1e-6), 0, 1) * (PS_BY - 1); let best = 0, bd = 1e9;
        for (let j = 0; j < PS_BY; j++) if (BJ[j] > 0 && Math.abs(j - v) < bd) { bd = Math.abs(j - v); best = BJ[j]; }
        if (best > 0) R[q] = Math.max(R[q], Math.min(lerp(best + PS_MG + gp, PS_END * best, sm(1, 2.5, bd)), RWk[q])); }   // (a max over every band row, tapered, held the cardia's lip steadier at 44.4 but held the throat open too long at the exit: acc 820 vs 580)   // (handed over from her band without a step: the floor starts where the band fit left off and tapers to PS_END over 1.5 rows; a flat PS_END floor stepped 3-4 cm in a frame as her end crossed a row, 47.70)
      const hug = SPH_SLAM ? PS_SL.hug * gripAt(az0) : 0;   // (sph18e: shut, a row that has her to lie on hugs her outline, not the one let-out sized by her widest row: on her chest's dome the rows above it stood 15-20 mm off her)
      for (let q = 1; q < NR - 1; q++) { const b = BQ[q]; let r = R[q] + d * W[q] * (b > 0 ? 1 - hug : 1); if (b > 0) { r = psSmax(r, b + PS_MG + gp); R[q] = Math.min(r, Math.max(RWk[q], Math.min(b + PS_MG, wmx * RWk[q]))); } else R[q] = Math.min(r, RWk[q]); }   // (where she presses the tube's wall out past its own radius, the rim stays on her, not inside her)
      if (d > 0) for (let it = 0; it < PS_FIL; it++) { let pv = R[0]; for (let q = 1; q < NR - 1; q++) { const m = 0.5 * (pv + R[q + 1]); pv = R[q]; if (m > R[q]) R[q] = Math.min(m, RWk[q]); } } }
    let lip = 1e9;
    const dsd = PS_SKIN && P.lv ? psDrawnSel(P, Y, NR) : null;   // (r20 clamp18, snaptrap-sph-skin: clear of her drawn points, not her proxy's capsules)
    if (near) { const bx = BP.box; let Lx = 0, Ly = 0, Lz = 0, Ld = -1e9;   // the last guard: every row checked against her proxy itself and walked out along its bearing until clear (the band is
      for (let q = 1; q < NR - 1; q++) { const ca = Math.cos(A[q]), sa = Math.sin(A[q]), y = Y[q];   //  a sampled hull: where she is slanted through the ring, or thin limbs, it can miss her by cm)
        for (let it = 0; it < 14; it++) { const x = CQ[q * 2] + ca * R[q], z = CQ[q * 2 + 1] + sa * R[q], px = M[0] * x + M[4] * y + M[8] * z + M[12], py = M[1] * x + M[5] * y + M[9] * z + M[13], pz = M[2] * x + M[6] * y + M[10] * z + M[14];
          if (px < bx[0] - 0.02 || px > bx[3] + 0.02 || py < bx[1] - 0.02 || py > bx[4] + 0.02 || pz < bx[2] - 0.02 || pz > bx[5] + 0.02) break;
          if (Ld - Math.hypot(px - Lx, py - Ly, pz - Lz) >= PS_MG) break;
          const d = dsd ? psDrawnSD(dsd, x, y, z) : bodySD(px, py, pz); Lx = px; Ly = py; Lz = pz; Ld = d; if (d >= 0.5 * PS_MG) break; const rx = wmx * RWk[q]; if (R[q] >= rx) { R[q] = rx; break; } R[q] = Math.min(rx, R[q] + clamp(PS_MG - d, 0.003, 0.03)); } } }   // (steps of at most 3 cm, never past PS_WMAX of the wall, nor past the wall itself while released (following her out past it read as jitter, acc 3200 m/s2): deep in her at the drop a step of her depth threw rim points 1.5 m out, flickering frame to frame, acc 11000 m/s2)
    if (dsd && !LOOK.ps1) { const n = (NB + 1) * NR, X = P.rdx || (P.rdx = new Float32Array(n)), V = P.rdv || (P.rdv = new Float32Array(n)), RT = P.rdt || (P.rdt = new Float64Array(NB + 1)), dt = t - RT[a], fr = !(dt > 0 && dt < 0.1);   // (detailed, sph-skin: each rim
      for (let q = 1; q < NR - 1; q++) { const i = a * NR + q, g = R[q]; if (fr) { X[i] = g; V[i] = 0; continue; } const w = 2 / PS_RSM, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = X[i] - g, k = (V[i] + w * c) * dt; V[i] = (V[i] - w * k) * e; X[i] = g + (c + k) * e;   //  radius critically damped toward the guard's:
        if (PS_RAS && X[i] < g) { X[i] = g; V[i] = Math.max(0, V[i]); } R[q] = X[i]; }   //  its walk out of her sparse points stepped, the rim shook 2x her skin)
      if (dt !== 0) RT[a] = t; }
    if (MU) psMuStep(P, MU, a, NB, NR, A, Y, R, RWk, P.mpre, t, W);
    if (!MU && LW > 0) for (let q = 1; q < NR - 1; q++) { const w = LW * W[q];
      const need = Math.hypot(LX - CQ[q * 2], LZ - CQ[q * 2 + 1]) + PS_LENS; R[q] = Math.max(R[q], Math.min(RWk[q], lerp(R[q], need, w))); }
    for (let q = 0; q < NR; q++) { let r = Math.max(R[q], 0.0015); const ca = Math.cos(A[q]), sa = Math.sin(A[q]), y = Y[q];
      if (lensNear) { const x = CQ[q * 2] + ca * r, z = CQ[q * 2 + 1] + sa * r, px = M[0] * x + M[4] * y + M[8] * z + M[12], py = M[1] * x + M[5] * y + M[9] * z + M[13], pz = M[2] * x + M[6] * y + M[10] * z + M[14];
        const dl = Math.hypot(px - lens.x, py - lens.y, pz - lens.z); if (MU) r = lerp(r, Math.max(r, RWk[q]), 1 - sm(0.85 * LOBE_LENS, 1.15 * LOBE_LENS, dl)); else if (dl < LOBE_LENS) r = RWk[q]; }   // (r22 muscle: eased by the lens's distance, not flipped: rim points jumped 30-40 cm to the wall and back as the follow lens passed, 31.13-31.55)
      if (r < lip) lip = r;
      const v = a * NR + q, o = v * 3; Q[o] = CQ[q * 2] + ca * r; Q[o + 1] = y; Q[o + 2] = CQ[q * 2 + 1] + sa * r;
      const fold = 0.5 + 0.5 * Math.cos(PH[q]) * gat * W[q] * PFq[q], sh = 0.55 + 0.45 * fold * (0.75 + 0.25 * W[q]), sgc = 0.85 * sh + 0.15 * sh * sh; COLr[o] = sh; COLr[o + 1] = sgc; COLr[o + 2] = sgc;   // (pleat valleys dark)
      UV[v * 2] = (Q[o] + 0.35 * y) * BLB_TU; UV[v * 2 + 1] = (Q[o + 2] - 0.35 * y) * BLB_TV; }
    P.lip[a] = Math.hypot(cx + dx0 * lip, cz + dz0 * lip);
  }
  for (let c = 0; c <= NA; c++) C.inR[c] = P.lip[Math.round(c / NA * NB)];   // (the strands hang from the lip as drawn)
  if (PS_SKIN && near) for (let c = 0; c <= NA; c++) { const az = c / NA * TW, ca = Math.cos(az), sa = Math.sin(az); let r = C.inR[c];   // (r20 clamp18, sph-skin: the rim lies inside her proxy now, on her drawn body;
    for (let it = 0; it < 30; it++) { const x = ca * r, z = sa * r, px = M[0] * x + M[4] * y0 + M[8] * z + M[12], py = M[1] * x + M[5] * y0 + M[9] * z + M[13], pz = M[2] * x + M[6] * y0 + M[10] * z + M[14];   //  the strands, kept clear of
      if (bodySD(px, py, pz) >= 0.006) break; r += 0.01; }   //  her proxy, are hung from where the old rim stood (from inside it they were thrown out across the shot, 63.6)
    C.inR[c] = r; }
  if (!P.nsign) { geo.computeVertexNormals(); const N0 = Float32Array.from(geo.attributes.normal.array); sbGridNormals(Q, geo.attributes.normal.array, NR, NB + 1, 1, NR, 1);
    let d = 0; for (let i = 0; i < N0.length; i++) d += N0[i] * geo.attributes.normal.array[i]; P.nsign = d < 0 ? -1 : 1; }
  sbGridNormals(Q, geo.attributes.normal.array, NR, NB + 1, 1, NR, P.nsign);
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
window.__sph = SPHW; SPHW.psPout = psPout; SPHW.psGrip = psGrip; SPHW.collarUpdate = sphCollarUpdate; SPHW.psRedo = SPH17 ? psRedo : null; SPHW.bulbUpdate = SPH_LOBES ? sphBulbUpdate : null; SPHW.sph17 = SPH17; SPHW.mode = SPH_MODE; SPHW.slam = SPH_SLAM; SPHW.psBand = (S, az, y) => psBandAt(S.collar.ps, az, y); SPHW.iris = GROSS.iris; SPHW.teeth = teethRings; SPHW.stoCols = STO_W + 1; window.__stoDbg = () => ({ OF: STO_OF, EY: STO_EY });                                                           // (tools/stomach_check.js: the collars)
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
  for (let i = 0; i < W.nF; i++) { const o = i * 3, rb = qh2(B[o], B[o + 2]); K[i] = rb > 1e-4 ? qh2(WS[o], WS[o + 2]) / rb : 1; }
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
/* (mob20: and only while the lens can see it. A collar wholly outside the view (a 1.6 m ball round its ring against the lens's frustum,
   widened 0.35 m for the shake that comes after this pass) is not laid out again until it is in view or a quarter second old: the
   layout is a pure function of this frame's inputs, so what is drawn is the same. "snaptrap-perf-cull" = "off": as before) */
const SPH_SEEN = { thr: null, car: null }, _sphFr = new THREE.Frustum(), _sphM = new THREE.Matrix4(), _sphSp = new THREE.Sphere();
function sphUpdate(t) {
  const c = cam.position, her = char.visible && BP.t !== null ? BP.box : null;
  if (PERF_CULL) { cam.updateMatrixWorld(); _sphM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _sphFr.setFromProjectionMatrix(_sphM); for (const pl of _sphFr.planes) pl.constant += 0.35; }
  for (const k of ["thr", "car"]) { const S = SPHW[k], g = S.ring, near = her && !(g.position.y < her[1] - 1 || g.position.y > her[4] + 1), lt = SPH_SEEN[k];
    let seen = true; if (PERF_CULL) { g.getWorldPosition(_sphSp.center); _sphSp.radius = 1.6; seen = _sphFr.intersectsSphere(_sphSp); }
    const mb = PS_MUS && S.collar.ps && S.collar.ps.muBusy !== undefined && Math.abs(t - S.collar.ps.muBusy) < 0.3;   // (r22: the muscle still settling)
    if (((near || c.distanceTo(g.position) < 3.5 || mb) && seen) || lt === null || Math.abs(t - lt) > 0.25) {
      const ce = escapeAt === null ? chewEnv(k, t) : 0; CW.bite = ce > 0 ? chewAt(k, t) : 0;
      CW.lb = SPH_LOBES ? ce : 0; CW.ph = pumpG(t) + (k === "thr" ? 3 * slipIn(THR_SLIP, T_GULP + 0.02, gulpW(t)) : 3 * slipIn(CAR_SLIP, CHEW_MK[0], t));   // (the rolls: one per pump's surge, one per lurch of the first slide)
      CW.t = t; CW.k = k; CW.ce = ce; CW.dy = ce > 0 ? -0.045 * chewDrag(k, t) : 0; CW.roll = ce > 0 ? 0.12 * ce * Math.sin(1.7 * pumpX(t)) : 0;
      sphCollarUpdate(S, k === "thr" ? gutS.thrSpr.x : gutS.carSpr.x); if (k === "thr") { JUNC_PAD = escapeAt === null ? chewEnv("thr", t) : 0; sphJunction(); } SPH_SEEN[k] = t; }
    else { const C = S.collar, D = C.ps || C.bulb; if (D) { D.mesh.visible = g.visible; C.mesh.visible = false; } else C.mesh.visible = g.visible; } }
  teethSkin();                                                                // (every frame: it undoes pitAnim's whole-ring stretch)
}
