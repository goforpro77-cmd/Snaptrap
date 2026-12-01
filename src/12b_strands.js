/* ---------- sap and drool: verlet strands between moving parts of the creature that sag, stretch thin, snap and recoil,
   and join up again when the parts come back together. Stepped at a fixed dt from scene-time deltas; on a seek (|Δt| > 0.25 s,
   or t going backwards) every strand is re-laid analytically (a sagging parabola, or two hanging halves if it is past
   breaking) and pre-rolled so it settles within the frame. One merged mesh, a 4-sided tube per strand.
   The strands collide: none passes through her (the body proxy), the stomach's webs stay inside the simulated stomach wall and
   are rooted on it (stoWallAt), the drool stays inside the throat, the sap stays above the earth. ---------- */
const STR_H = 6, STR_S = MAW_LO ? 3 : 4, STR_DT = 1 / 60, STR_RINGS = 2 * STR_H + 2;
const strands = [];
let strandMesh = null, strandLastT = null, strandNow = 0;
const _sa = new V(), _sb = new V(), _sp = new V();
function addStrand(set, A, B, o = {}) { strands.push({ set, A, B, L0: o.L0 || 0, slack: o.slack || 1.2, snap: o.snap || 1.9, r0: o.r0 || 0.01, col: o.col || [0.95, 0.78, 0.74], always: !!o.always, hit: o.hit || 0, rows: o.rows || null, broken: false,
  p: new Float32Array(STR_H * 6), q: new Float32Array(STR_H * 6), a0: new V(), b0: new V(), a1: new V(), b1: new V(), vis: true, i: strands.length }); }
const petalAnchor = (i, u, v, inner) => { const f = FLAPS[i], z = v * f.len, k = z < PB_F[1] * f.len ? 0 : z < PB_F[2] * f.len ? 1 : z < PB_F[3] * f.len ? 2 : 3, bone = petals[i].userData.bones[k];
  const lp = flapPoint(f, u, v, inner); lp.z -= PB_F[k] * f.len; lp.y += inner ? -0.005 : 0.005; return (out) => out.copy(lp).applyMatrix4(bone.matrixWorld); };
const lobeAnchor = (ring, i) => (out) => { const m = ring.children[i % ring.children.length], r = Math.hypot(m.position.x, m.position.z) || 1e-6, k = Math.max(0.02, r - 0.55 * m.scale.x) / r;   // on the pad near its lip (07d: the lobes' outer edges sit on the wall,
  return out.set(m.position.x * k, -0.03, m.position.z * k).applyMatrix4(ring.matrixWorld); };                                                                                                     //  so 0.7 of the way out stayed whole across the open mouth, a lattice of bars)
const stoAnchor = (lon, lat) => { const ph = 2 * Math.PI * lon, th = Math.PI * (1 - lat), d = new V(-Math.cos(ph) * Math.sin(th) * STO_R.x, Math.cos(th) * STO_R.y, Math.sin(ph) * Math.sin(th) * STO_R.z).normalize();
  return (out) => stoWallAt(d, strandNow, out).lerp(STO, 0.035); };                // rooted on the simulated wall, just inside it
/* keep a strand's free nodes out of what they would pass through. hit: 1 the earth, 2 the throat's wall, 3 the stomach's wall; all: her */
function strandCollide(s) {
  const p = s.p, q = s.q, n = 2 * STR_H, her = char.visible && BP.t === strandNow, b = BP.box;
  for (let k = 1; k < n - 1; k++) {
    const o = k * 3; let x = p[o], y = p[o + 1], z = p[o + 2], moved = false;
    if (s.hit === 1) { if (y < 0.012) { y = 0.012; moved = true; } }
    else if (s.hit === 2) { if (y < 0 && y > -3.6) { const dx = x - PIT.x, dz = z - PIT.z, r = Math.hypot(dx, dz), lim = funnelR(y) * funKAt(y) - 0.07; if (r > lim) { x = PIT.x + dx * lim / r; z = PIT.z + dz * lim / r; moved = true; } } }
    else if (s.hit === 3) { _sp.set(x - STO.x, y - STO.y, z - STO.z); const r = _sp.length(); if (r > 0.05) { stoWallAt(_sp, strandNow, _sc); const lim = _sc.distanceTo(STO) - 0.035; if (r > lim) { const f = lim / r; x = STO.x + _sp.x * f; y = STO.y + _sp.y * f; z = STO.z + _sp.z * f; moved = true; } } }
    if (her && x > b[0] - 0.02 && y > b[1] - 0.02 && z > b[2] - 0.02 && x < b[3] + 0.02 && y < b[4] + 0.02 && z < b[5] + 0.02) { _sp.set(x, y, z); if (bodyPushOut(_sp, 0.012) > 0) { x = _sp.x; y = _sp.y; z = _sp.z; moved = true; } }
    if (s.hit === 4) {                                                       // (after her: the tube wins, a web pressed between her and the wall stays in the tube)                                                  , and the wall's own radius on the node's bearing
      const W = gulWall, C = gulF.C, T = gulF.T, WS = W.WS, cols = W.colsF, ra = Math.max(0, s.rows[0] - 10), rb = Math.min(W.rowsF - 1, s.rows[1] + 10); let bi = ra, bd = 1e9;
      for (let q = ra; q <= rb; q++) { const d = (C[q * 3] - x) ** 2 + (C[q * 3 + 1] - y) ** 2 + (C[q * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = q; } }
      const cx = C[bi * 3], cy = C[bi * 3 + 1], cz = C[bi * 3 + 2], qx = x - cx, qy = y - cy, qz = z - cz, al = qx * T[bi * 3] + qy * T[bi * 3 + 1] + qz * T[bi * 3 + 2];
      const rx = qx - al * T[bi * 3], ry = qy - al * T[bi * 3 + 1], rz = qz - al * T[bi * 3 + 2], rho = Math.hypot(rx, ry, rz);
      if (rho > 1e-4) { let wr = 0, best = -2; for (let j = 0; j < cols - 1; j++) { const o2 = (bi * cols + j) * 3, wx = WS[o2] - cx, wy = WS[o2 + 1] - cy, wz = WS[o2 + 2] - cz, l = Math.hypot(wx, wy, wz) || 1, dt = (wx * rx + wy * ry + wz * rz) / (l * rho); if (dt > best) { best = dt; wr = l * dt; } }
        const lim = wr * 0.94 - 1.6 * s.r0 - 0.012; if (rho > lim) { const f = Math.max(0, lim) / rho; x = cx + al * T[bi * 3] + rx * f; y = cy + al * T[bi * 3 + 1] + ry * f; z = cz + al * T[bi * 3 + 2] + rz * f; moved = true; } }
    }
    if (moved) { p[o] = q[o] = x; p[o + 1] = q[o + 1] = y; p[o + 2] = q[o + 2] = z; }
  }
}
const _sc = new V();
const SETS = {
  maw: (t) => !inGut(t) || t < T_IN - 0.2,
  throat: (t) => inGut(t) && t > T_IN - 0.4 && t < Math.min(T_GULP + THROAT_X + 2, T_SQUEEZE - 0.15),   // (gone by the time a lens follows her down under the ring)
  cardia: (t) => inGut(t) && t > T_CARDIA - 0.8 && t < T_FALL + 1.2,
  sto: (t) => inGut(t) && t > T_SPHINCTER - 0.6,
  gut: (t) => inGut(t) && t > T_VALVE - 0.8 && t < T_FALL + 0.3,          // the labyrinth: webs across the side chambers' mouths, between the duct's ribs, across the folds
  // the VHS '80s style's extra slime (thicker, ropier, more of it): only drawn under that style
  maw80: (t) => S.style === "vhs80" && SETS.maw(t), throat80: (t) => S.style === "vhs80" && SETS.throat(t),
  cardia80: (t) => S.style === "vhs80" && SETS.cardia(t), sto80: (t) => S.style === "vhs80" && SETS.sto(t), gut80: (t) => S.style === "vhs80" && SETS.gut(t),
};
function buildStrands() {
  const sap = [0.5, 0.56, 0.3], drool = [0.95, 0.8, 0.78], mucus = [0.92, 0.86, 0.6];
  // 1. the lip flaps are glued where they lay: the lure flaps' undersides to the earth, the shut flaps' wet palates to the gums under them.
  //    The roar tears them free in strings
  const save = petals.map((p) => [p.rotation.x, ...p.userData.bones.map((b) => b.rotation.x)]);
  petals.forEach((p) => { p.rotation.x = -p.userData.f.rest; p.userData.bones.forEach((b) => (b.rotation.x = 0)); });
  pitGroup.updateMatrixWorld(true);
  const r = rnd(909);
  petals.forEach((p, i) => { const f = p.userData.f;
    if (f.lure) for (const [u, v] of [[-0.45 + 0.2 * r(), 0.55 + 0.1 * r()], [0.35 + 0.2 * r(), 0.8 + 0.08 * r()], [(r() - 0.5) * 0.3, 0.35 + 0.1 * r()]]) {
      const A = petalAnchor(i, u, v, false), g = A(new V()).setY(0.0), gx = g.x, gz = g.z, rr = Math.hypot(gx - PIT.x, gz - PIT.z);
      const G = (out) => { const uu = clamp((rr - RIM) / 2.2, 0, 1); return out.set(gx, 0.012 + (pitGroup.userData.heave || 0) * Math.pow(1 - uu, 2), gz); };
      addStrand("maw", A, G, { slack: 1.12, snap: 1.75, r0: 0.008, col: sap, hit: 1 });
    }
    else for (let k = 0; k < (f.shriv ? 1 : 3); k++) { const u = (r() - 0.5) * 1.3, v = 0.08 + 0.12 * r(), th = f.az + 0.35 * u * f.wid / RIM, ph = -2.2 - 0.4 * r();
      addStrand("maw", petalAnchor(i, u, v, true), (out) => ringPoint(LIP_SH.gum, GUM_R0, GUM_T, th, ph, 0.004, out).applyMatrix4(pitGroup.userData.gum.matrixWorld), { slack: 1.15, snap: 2.2, r0: 0.009, col: k % 2 ? sap : drool }); }
  });
  petals.forEach((p, i) => p.rotation.x = save[i][0]);
  // 2. drool from the lip and the gums to the teeth below, and from the first row to the second
  const tips0 = teethRings[0].userData.tips, tips5 = teethRings[5].userData.tips, far = (a) => Math.abs(Math.atan2(Math.sin(a - herAz), Math.cos(a - herAz))) > 0.55;
  tips0.forEach((tp, k) => { if (k % 2 || !far(tp.a)) return; const a = tp.a + (r() - 0.5) * 0.15, rad = RIM - 0.07;
    addStrand("maw", (out) => { const s = pitGroup.userData.gum.scale.x; return out.set(Math.cos(a) * rad * s, -0.06, Math.sin(a) * rad * s).applyMatrix4(pitGroup.matrixWorld); }, (out) => out.copy(tp.p).applyMatrix4(teethRings[0].matrixWorld), { slack: 1.3 + 0.3 * r(), snap: 3.0, r0: 0.012 + 0.006 * r(), col: drool, hit: 2 }); });
  tips0.forEach((tp, k) => { if (k % 3 || !far(tp.a)) return; let best = null, bd = 9; for (const t5 of tips5) { const d = Math.abs(Math.atan2(Math.sin(t5.a - tp.a), Math.cos(t5.a - tp.a))); if (d < bd) { bd = d; best = t5; } } if (!best) return;
    addStrand("maw", (out) => out.copy(tp.p).applyMatrix4(teethRings[0].matrixWorld), (out) => out.copy(best.p).applyMatrix4(teethRings[5].matrixWorld), { slack: 1.25, snap: 2.8, r0: 0.01, col: drool, hit: 2 }); });
  // 3. from each petal's wet inner face down to the gums
  petals.forEach((p, i) => { const a = p.userData.f.az, s = i % 2 ? 1 : -1;
    addStrand("maw", petalAnchor(i, 0.35 * s, 0.16, true), (out) => out.set(Math.cos(a + s * 0.05) * (RIM - 0.04), -0.02, Math.sin(a + s * 0.05) * (RIM - 0.04)).applyMatrix4(pitGroup.matrixWorld), { slack: 1.15, snap: 2.6, r0: 0.013, col: drool }); });
  // 3b. the lopsided lip's mucus (it is all stretch: the lip and the gums breathe against each other, sections of them twitch, the sag side
  //     lags, so these draw out thin and snap and join up again while it waits): webs from the lip's wet rim to the gums, ropes from the
  //     rim down to the first deep row of teeth, and strings hanging from the torn flaps on the sag side. None on her side of the ring.
  const lipM = pitGroup.userData.lip, gumM = pitGroup.userData.gum, _rp = new V(), tips1 = teethRings[1].userData.tips, lo = MAW_LO;
  const onLip = (th, ph) => (out) => ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, 0.004, out).applyMatrix4(lipM.matrixWorld);
  const onGum = (th, ph) => (out) => ringPoint(LIP_SH.gum, GUM_R0, GUM_T, th, ph, 0.004, out).applyMatrix4(gumM.matrixWorld);
  for (let k = 0; k < (lo ? 10 : 26); k++) { const th = grossAz(r, k % 3 ? null : SWELL_AZ, 0.8, 0.75), d = (r() - 0.5) * 0.12;
    addStrand("maw", onLip(th, -2.75 + 0.3 * r()), onGum(th + d, -1.7 - 0.5 * r()), { slack: 1.1 + 0.25 * r(), snap: 2.6 + 0.8 * r(), r0: 0.006 + 0.008 * r(), col: k % 2 ? drool : mucus, hit: 2 }); }
  for (let k = 0; k < (lo ? 5 : 12); k++) { const th = grossAz(r, null, 0, 0.8); let best = null, bd = 9; for (const tp of tips1) { const dd = Math.abs(angD(tp.a, th)); if (dd < bd) { bd = dd; best = tp; } } if (!best || bd > 0.3) continue;
    addStrand("maw", onLip(th, -2.9), (out) => out.copy(best.p).applyMatrix4(teethRings[1].matrixWorld), { slack: 1.05 + 0.15 * r(), snap: 3.4, r0: 0.007 + 0.006 * r(), col: drool, hit: 2 }); }
  for (const ta of TEAR_AZ) for (let k = 0; k < (lo ? 1 : 3); k++) { const th = ta + (r() - 0.5) * 0.08;
    addStrand("maw", onLip(th, -2.2 - 0.6 * r()), onGum(th + (r() - 0.5) * 0.1, -2.6), { slack: 1.6 + 0.5 * r(), snap: 3.5, r0: 0.007 + 0.006 * r(), col: k % 2 ? drool : sap, always: k === 2, hit: 2 }); }
  // 4. across the throat and the second mouth: they part when it opens
  const softA = strands.length;   // from here to the end of 4b the strands are drawn with the soft wet material (see below)
  for (let i = 0; i < 6; i++) addStrand("throat", lobeAnchor(throatRing, i * 2), lobeAnchor(throatRing, i * 2 + 4 + (i % 2)), { slack: 1.25, snap: 1.8, r0: 0.012, col: mucus });
  for (let i = 0; i < 6; i++) addStrand("cardia", lobeAnchor(cardiaRing, i * 2), lobeAnchor(cardiaRing, i * 2 + 5), { slack: 1.25, snap: 1.8, r0: 0.012, col: mucus });
  // 4b. the labyrinth: mucus webs on the gullet's own wall (its fine grid as the simulation has it), so they stretch thin and snap as the walls
  //     open after each clamp and join up when they close: across the mouths of the side chambers and from rib to rib along the duct,
  //     where the folds hang
  { const W = gulWall, cols = W.colsF, rows = W.rowsF, M = gulF.M, base = W.base, gutGoo = [0.3, 0.15, 0.17], gutGoo2 = [0.36, 0.22, 0.2];   // dim and pinkish: wet, half-clear against the dark (her lamp is an arm's length away)
    const at = (m, ph) => { const i = clamp(Math.round(m / GUL_LEN * (rows - 1)), 0, rows - 1), u = i / (rows - 1), c = gulletCurve.getPointAt(u), tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize();
      let bj = 0, bd = 9; for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3, dx = base[o] - c.x, dy = base[o + 1] - c.y, dz = base[o + 2] - c.z, a = Math.atan2(dx * bn.x + dy * bn.y + dz * bn.z, dx * gu.x + dy * gu.y + dz * gu.z), d = Math.abs(Math.atan2(Math.sin(a - ph), Math.cos(a - ph))); if (d < bd) { bd = d; bj = j; } }
      const vi = i * cols + bj, ci = i * 3;   // on the wall's inner face: the vertex brought in toward the ring's centre by a couple of cm, so the web's root is not out through the wall
      const f = (out) => { const C = gulF.C, x = W.WS[vi * 3], y = W.WS[vi * 3 + 1], z = W.WS[vi * 3 + 2], dx = C[ci] - x, dy = C[ci + 1] - y, dz = C[ci + 2] - z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.5, 0.025 / l);
        return out.set(x + dx * k, y + dy * k, z + dz * k); }; f.row = i; return f; };
    const gutO = (A, B, o) => Object.assign(o, { hit: 4, rows: [Math.min(A.row, B.row), Math.max(A.row, B.row)] });
    // (they sag in soft loops, not long straight threads, and every node is kept inside the tube: hit 4)
    for (const [pm, pa, pw, pl] of GUL_POCKETS) for (let k = 0; k < (MAW_LO ? 2 : 3); k++) { const f = (k + 0.5) / (MAW_LO ? 2 : 3) - 0.5, d1 = (r() - 0.5) * 0.3, A = at(pm - 0.85 * pl, pa + f * 1.6 * pw), B = at(pm + 0.85 * pl, pa + (f + d1) * 1.6 * pw);
      addStrand("gut", A, B, gutO(A, B, { slack: 1.35 + 0.2 * r(), snap: 1.7 + 0.3 * r(), r0: 0.008 + 0.004 * r(), col: k % 2 ? gutGoo : gutGoo2 })); }
    for (let k = 0; k < (MAW_LO ? 6 : 10); k++) { const m = VALVE_M + 0.6 + r() * (GUL_LEN - VALVE_M - 1.6), ph = r() * 6.283, A = at(m, ph), B = at(m + 0.2 + 0.2 * r(), ph + (r() - 0.5) * 0.5);
      addStrand("gut", A, B, gutO(A, B, { slack: 1.3 + 0.2 * r(), snap: 1.7 + 0.3 * r(), r0: 0.007 + 0.0035 * r(), col: k % 3 ? gutGoo : gutGoo2 })); }
    for (let k = 0; k < (MAW_LO ? 4 : 10); k++) { const m = VALVE_M + 0.5 + r() * (GUL_LEN - VALVE_M - 1.3), ph = r() * 6.283, A = at(m, ph), B = at(m + 0.25 + 0.25 * r(), ph + (r() - 0.5) * 0.8);
      addStrand("gut80", A, B, gutO(A, B, { slack: 1.3 + 0.25 * r(), snap: 2.6, r0: 0.012 + 0.006 * r(), col: [0.5, 0.46, 0.34] })); }
  }
  // 5. the stomach's ceiling: webs between the folds, and drips

  for (let k = 0; k < 18; k++) { const lon = r(), lat = 0.62 + 0.22 * r(), dl = (0.025 + 0.03 * r()) * (r() < 0.5 ? 1 : -1), dt = (r() - 0.5) * 0.06;
    addStrand("sto", stoAnchor(lon, lat), stoAnchor(lon + dl, lat + dt), { slack: 1.3 + 0.3 * r(), snap: 1.7, r0: 0.008 + 0.005 * r(), col: [0.56, 0.42, 0.36], always: k % 6 === 5, hit: 3 }); }
  const softB = strands.length;   // (the stomach's webs are soft too)
  // 6. the VHS '80s slime (sets *80, drawn only under that style; built always so the strand list does not depend on the style):
  //    ropes of drool off every other tooth and the petals' inner faces, more mucus across both mouths, the stomach's ceiling dripping
  const goo = [0.86, 0.9, 0.66], slobber = [0.98, 0.84, 0.86];
  tips0.forEach((tp, k) => { if (k % 2 !== 1 || !far(tp.a)) return; const a = tp.a + (r() - 0.5) * 0.2, rad = RIM - 0.05;
    addStrand("maw80", (out) => { const sc = pitGroup.userData.gum.scale.x; return out.set(Math.cos(a) * rad * sc, -0.05, Math.sin(a) * rad * sc).applyMatrix4(pitGroup.matrixWorld); }, (out) => out.copy(tp.p).applyMatrix4(teethRings[0].matrixWorld), { slack: 1.5 + 0.4 * r(), snap: 2.8, r0: 0.016 + 0.008 * r(), col: slobber, hit: 2 }); });
  petals.forEach((p, i) => { const a = p.userData.f.az, sg = i % 2 ? -1 : 1;
    addStrand("maw80", petalAnchor(i, 0.3 * sg, 0.3, true), (out) => out.set(Math.cos(a - sg * 0.08) * (RIM - 0.06), -0.03, Math.sin(a - sg * 0.08) * (RIM - 0.06)).applyMatrix4(pitGroup.matrixWorld), { slack: 1.3, snap: 2.9, r0: 0.017, col: slobber });
    addStrand("maw80", petalAnchor(i, -0.2 * sg, 0.55, true), petalAnchor(i, 0.25 * sg, 0.62, true), { slack: 1.6, snap: 3.2, r0: 0.011, col: slobber, always: i % 3 === 0 }); });
  const softC = strands.length, gooIn = [0.5, 0.46, 0.34];   // (the slime inside, across the mouths and off the stomach's ceiling, is soft too: with the hard glint they read as bright needles)
  for (let i = 0; i < 6; i++) addStrand("throat80", lobeAnchor(throatRing, i * 2 + 1), lobeAnchor(throatRing, i * 2 + 6), { slack: 1.4, snap: 2.0, r0: 0.016, col: gooIn });
  for (let i = 0; i < 6; i++) addStrand("cardia80", lobeAnchor(cardiaRing, i * 2 + 1), lobeAnchor(cardiaRing, i * 2 + 7), { slack: 1.4, snap: 2.0, r0: 0.016, col: gooIn });
  for (let k = 0; k < 16; k++) { const lon = r(), lat = 0.58 + 0.28 * r(), dl = (0.03 + 0.04 * r()) * (r() < 0.5 ? 1 : -1), dt = (r() - 0.5) * 0.08;
    addStrand("sto80", stoAnchor(lon, lat), stoAnchor(lon + dl, lat + dt), { slack: 1.45 + 0.4 * r(), snap: 1.9, r0: 0.01 + 0.006 * r(), col: gooIn, always: k % 3 === 2, hit: 3 }); }
  // geometry: rings of STR_S verts per node, plus two bridge rings that close the gap when the strand is whole
  const n = strands.length, P = new Float32Array(n * STR_RINGS * STR_S * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), I = [];
  for (let s = 0; s < n; s++) {
    const b = s * STR_RINGS * STR_S; for (let k = 0; k < STR_RINGS * STR_S; k++) C.set(strands[s].col, (b + k) * 3);
    const seg = (r0, r1) => { for (let j = 0; j < STR_S; j++) { const a = b + r0 * STR_S + j, bb = b + r0 * STR_S + (j + 1) % STR_S, c = b + r1 * STR_S + j, d = b + r1 * STR_S + (j + 1) % STR_S; I.push(a, c, bb, bb, c, d); } };
    for (let k = 0; k < STR_H - 1; k++) { seg(k, k + 1); seg(STR_H + k, STR_H + k + 1); }
    seg(2 * STR_H, 2 * STR_H + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setIndex(I);
  // the mucus inside (across the two mouths, the labyrinth's webs) is dim, half-clear and softly lit: with the drool's hard white glint, a
  // lamp an arm's length away turned every web into a bright needle across the dark
  const per = (2 * STR_H - 1) * STR_S * 6; g.addGroup(0, softA * per, 0); g.addGroup(softA * per, (softB - softA) * per, 1); g.addGroup(softB * per, (softC - softB) * per, 0); g.addGroup(softC * per, (n - softC) * per, 1);
  strandMesh = new THREE.Mesh(g, [new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x3a2018, specular: 0xffffff, shininess: 150, transparent: true, opacity: 0.88 }),
    new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x140808, specular: 0x3a2626, shininess: 30, transparent: true, opacity: 0.62, depthWrite: false })]);
  strandMesh.frustumCulled = false; scene.add(strandMesh);
  petals.forEach((p, i) => p.userData.bones.forEach((bn, k) => (bn.rotation.x = save[i][k + 1])));
  pitGroup.updateMatrixWorld(true);
  strands.forEach((s) => { s.A(_sa); s.B(_sb); if (!s.L0) s.L0 = _sa.distanceTo(_sb) * s.slack; });
}
// lay a strand out from scratch: a sagging parabola, or two halves hanging from their anchors
function layStrand(s, A, B) {
  const c = A.distanceTo(B), seg = s.L0 / (2 * STR_H - 1);
  s.broken = s.always || c > s.L0 * Math.min(1.4, s.snap * 0.8);
  for (let k = 0; k < 2 * STR_H; k++) {
    if (s.broken) { const fromA = k < STR_H, kk = fromA ? k : 2 * STR_H - 1 - k, o = fromA ? A : B; _sp.copy(o).add(new V(0, -kk * seg * 0.85, 0)); }
    else { const u = k / (2 * STR_H - 1), sag = Math.sqrt(Math.max(0, 3 * c * (s.L0 - c) / 8)); _sp.copy(A).lerp(B, u).y -= sag * 4 * u * (1 - u); }
    s.p[k * 3] = s.q[k * 3] = _sp.x; s.p[k * 3 + 1] = s.q[k * 3 + 1] = _sp.y; s.p[k * 3 + 2] = s.q[k * 3 + 2] = _sp.z;
  }
}
function stepStrand(s, A, B, dt) {
  const p = s.p, q = s.q, n = 2 * STR_H, g = 3.2 * dt * dt, seg = s.L0 / (n - 1);
  for (let k = 1; k < n - 1; k++) { const o = k * 3; for (let c = 0; c < 3; c++) { const v = (p[o + c] - q[o + c]) * 0.965; q[o + c] = p[o + c]; p[o + c] += v; } p[o + 1] -= g; }
  for (let it = 0; it < 4; it++) {
    p[0] = A.x; p[1] = A.y; p[2] = A.z; const e = (n - 1) * 3; p[e] = B.x; p[e + 1] = B.y; p[e + 2] = B.z;
    for (let k = 0; k < n - 1; k++) {
      if (s.broken && k === STR_H - 1) continue;
      const o = k * 3, o2 = o + 3, dx = p[o2] - p[o], dy = p[o2 + 1] - p[o + 1], dz = p[o2 + 2] - p[o + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
      const f = (d - seg) / d * 0.5 * 0.55, wa = k === 0 ? 0 : 1, wb = k + 1 === n - 1 ? 0 : 1, sw = wa + wb || 1;
      p[o] += dx * f * 2 * wa / sw; p[o + 1] += dy * f * 2 * wa / sw; p[o + 2] += dz * f * 2 * wa / sw;
      p[o2] -= dx * f * 2 * wb / sw; p[o2 + 1] -= dy * f * 2 * wb / sw; p[o2 + 2] -= dz * f * 2 * wb / sw;
    }
  }
  const c = A.distanceTo(B);
  if (!s.broken && c > s.L0 * s.snap) s.broken = true;                       // stretched past bearing: it snaps
  else if (s.broken && !s.always && c < s.L0 * 1.02) s.broken = false;      // the parts meet again: it rejoins
}
const _rt = new V(), _rn = new V(), _rb = new V(), _sUp = new V(0, 1, 0), _sX = new V(1, 0, 0);
function writeStrand(s) {
  const P = strandMesh.geometry.attributes.position.array, N = strandMesh.geometry.attributes.normal.array, base = s.i * STR_RINGS * STR_S, n = 2 * STR_H, p = s.p;
  const c = Math.hypot(p[(n - 1) * 3] - p[0], p[(n - 1) * 3 + 1] - p[1], p[(n - 1) * 3 + 2] - p[2]), thin = clamp(Math.pow(s.L0 / Math.max(c, 1e-3), 0.9), 0.24, 1.2);   // stretched, it necks down to a thread before it goes
  const ring = (slot, k, rad) => {
    const o = k * 3, a = Math.max(0, k - 1) * 3, b = Math.min(n - 1, k + 1) * 3;
    _rt.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]); if (_rt.lengthSq() < 1e-10) _rt.set(0, 1, 0); _rt.normalize();
    _rn.crossVectors(_rt, Math.abs(_rt.y) > 0.9 ? _sX : _sUp).normalize(); _rb.crossVectors(_rt, _rn);
    for (let j = 0; j < STR_S; j++) { const ph = (j / STR_S) * Math.PI * 2, cx = Math.cos(ph), cy = Math.sin(ph), vi = (base + slot * STR_S + j) * 3;
      const nx = _rn.x * cx + _rb.x * cy, ny = _rn.y * cx + _rb.y * cy, nz = _rn.z * cx + _rb.z * cy;
      P[vi] = p[o] + nx * rad; P[vi + 1] = p[o + 1] + ny * rad; P[vi + 2] = p[o + 2] + nz * rad; N[vi] = nx; N[vi + 1] = ny; N[vi + 2] = nz; }
  };
  for (let k = 0; k < n; k++) {
    const fromEnd = Math.min(k, n - 1 - k) / (STR_H - 1);                  // 0 at an anchor, 1 at the middle
    let rad = s.r0 * (s.broken ? lerp(1.1, 0.5, Math.pow(fromEnd, 0.7)) + (fromEnd > 0.99 ? 0.25 : 0) : lerp(1.3, 0.55 * thin, Math.pow(fromEnd, 0.6)));
    if (!s.vis) rad = 0;
    ring(k, k, rad);
  }
  if (s.broken || !s.vis) { for (const slot of [n, n + 1]) for (let j = 0; j < STR_S; j++) { const vi = (base + slot * STR_S + j) * 3; P[vi] = p[0]; P[vi + 1] = p[1]; P[vi + 2] = p[2]; } }
  else { ring(n, STR_H - 1, s.r0 * 0.55 * thin); ring(n + 1, STR_H, s.r0 * 0.55 * thin); }
}
function updateStrands(t) {
  strandNow = t; if (!strandMesh) buildStrands();
  pitGroup.updateMatrixWorld(true); throatRing.updateMatrixWorld(true); cardiaRing.updateMatrixWorld(true); stomach.updateMatrixWorld(true);
  const seek = strandLastT === null || t < strandLastT - 1e-6 || t - strandLastT > 0.25, dT = seek ? 0 : t - strandLastT; strandLastT = t;
  const steps = seek ? 0 : Math.min(6, Math.round(dT / STR_DT)), dt = steps ? dT / steps : 0;
  for (const s of strands) {
    let vis = SETS[s.set](t);
    if (vis && s.set.startsWith("gut")) { s.A(_sa); s.B(_sb); const cp = cam.position; if (_sa.distanceTo(cp) < 0.5 || _sb.distanceTo(cp) < 0.5) vis = false; }   // the labyrinth's webs: none across the lens
    const fresh = seek || (vis && !s.vis); s.vis = vis;
    if (!vis) { if (fresh || s.wasVis !== false) writeStrand(s); s.wasVis = false; continue; }
    s.wasVis = true;
    s.A(s.a1); s.B(s.b1);
    if (fresh) { layStrand(s, s.a1, s.b1); for (let k = 0; k < 45; k++) { stepStrand(s, s.a1, s.b1, 1 / 60); if (k % 9 === 8) strandCollide(s); } }
    else for (let k = 1; k <= steps; k++) { const u = k / steps; _sa.copy(s.a0).lerp(s.a1, u); _sb.copy(s.b0).lerp(s.b1, u); stepStrand(s, _sa, _sb, dt); }
    if (steps || fresh) strandCollide(s);
    s.a0.copy(s.a1); s.b0.copy(s.b1);
    writeStrand(s);
  }
  strandMesh.geometry.attributes.position.needsUpdate = true; strandMesh.geometry.attributes.normal.needsUpdate = true;
}
