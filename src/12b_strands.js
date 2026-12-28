/* ---------- sap, drool and mucus: strands that hang, stretch, thin, snap, recoil and join up again ----------
   Two kinds share one merged mesh (a STR_S-sided tube per strand, one ring per node) and one bead mesh (the blobs at broken tips and the
   drips they shed):
   * the MAW's strands (sets maw / maw80: the flaps glued to the earth and gums, drool to the teeth) are the old verlet strands: stepped at
     a fixed dt from scene-time deltas, re-laid analytically and pre-rolled on a seek.
   * the ROPES inside (throat / cardia across the two mouths, gut: the labyrinth's webs, sto: the stomach's ceiling, and their *80 sets) are
     a seek-safe simulation. Each group (RG) steps on the absolute 60 Hz grid (tick k <-> time k / 60) from a reset at its window's start,
     and everything it reads is a pure function of time: its anchors (the sphincters' lips from the springs' own targets thrOpenAt /
     carOpenAt (12a), stepped as a spring inside the group's state; the walls' rest shape with the clench and the pumps), and her body as a
     TRACK of her proxy capsules sampled at 20 Hz from pose(t) (btEnsure: she is posed at that moment, read, and put back exactly). States
     are checkpointed every 0.5 s, so a seek re-simulates at most half a second from a checkpoint (or the window from its start, once) and
     lands on exactly what playing gets; the frame shows the state interpolated between the two ticks either side of t.
     Physics: position-based ropes (RP_N nodes) under gravity and viscous damping; viscoplastic: past RP_YIELD of its rest length a
     segment creeps longer (a slow pull draws a long thread, a fast one snaps), drawn at constant volume (radius ~ 1/sqrt(stretch));
     past its elastic or ductile limit it snaps there with the stored stretch as recoil, both halves draw back toward their anchors
     (surface tension shortens them into blobs) and shed a drip from each tip; two hanging tips that touch (the ring shutting again, the
     walls coming back) stick and the strand is whole again. They collide with her (friction against the moving capsules: they drape
     over her, catch on her shoulders, slide along her and peel off) and with the sphincters' collars (the pads' faces either side of
     the lip).
     Then, per frame, the DRAWN pass (not fed back): each end is pinned to its anchor as the walls have it this frame (the collar's lip as
     drawn, the gullet's / the stomach's simulated wall), the offset carried along the rope, and the nodes are pushed out of her proxy as
     it is this frame and kept inside the walls (12b hit: 3 the stomach, 4 the gullet), so none is drawn through her or a wall.
   window.__strands (stats, the groups) is for tools/strand_check.js. ---------- */
const STR_H = 6, STR_S = MAW_LO ? (FIX18 ? 5 : 3) : 7, STR_DT = 1 / 60;   // (round 17: 7 sides on the detailed set: at 4 the ropes hanging in the stomach read as square slats, spikes; fix18: 5 on the ps1 set, whose 3-sided ropes drew as flat pale ribbons, zig-zags along the gullet wall)
const RP_N = MAW_LO ? 10 : 16, RP_N2 = MAW_LO ? 8 : 12, RP_HZ = PHONE.lite ? 30 : 60, RP_DT = 1 / RP_HZ, RP_IT = MAW_LO ? 6 : 8, RP_CK = 30, RP_DAMP = PHONE.lite ? 0.972 * 0.972 : 0.972, RP_G = 9.81 * 0.75, RP_YIELD = 1.2, RP_CREEP = PHONE.lite ? 0.19 : 0.1, RP_REL = PHONE.lite ? 0.154 : 0.08, RP_JOIN = PHONE.lite ? 9 : 18;
/* (mob20, phone mode's lighter gut: the ropes tick at 30 Hz instead of 60 (the drawn rope is interpolated between ticks either way), with the
   per-tick rates (damping, creep, a broken half's draw-back, the wait before tips rejoin) restated for the longer tick) */
const BT_HZ = PHONE.lite ? 10 : 20;   // (mob20, phone mode's lighter gut: her body track for the ropes at 10 Hz: each sample is a whole pose)
const strands = [];
let strandMesh = null, beadMesh = null, strandLastT = null, strandNow = 0;
const _sa = new V(), _sb = new V(), _sp = new V(), _sc = new V();
const _anA = new V(), _anC = new V();   // (the stomach roots' own: stoAnchor)
function addStrand(set, A, B, o = {}) {
  const rope = !set.startsWith("maw"), n = rope ? (o.pure && o.pure.type === "sph" ? RP_N : RP_N2) : 2 * STR_H;
  const s = { set, A, B, rope, n, L0: o.L0 || 0, slack: o.slack || 1.2, snap: o.snap || 1.9, r0: o.r0 || 0.01, col: o.col || [0.95, 0.78, 0.74], always: !!o.always, hit: o.hit || 0, rows: o.rows || null,
    broken: false, kb: -1, p: new Float32Array(n * 3), rad: new Float32Array(n), vis: true, i: strands.length, soft: false, pure: o.pure || null };
  if (!rope) Object.assign(s, { q: new Float32Array(n * 3), a0: new V(), b0: new V(), a1: new V(), b1: new V() });
  else Object.assign(s, { sp: new Float64Array(n * 3), sq: new Float64Array(n * 3), sl: new Float64Array(n - 1), st: new Float64Array(2), dr: new Float64Array(14), pa: new Float64Array(6), l0: 0, emax: 0, dmax: 0 });
  strands.push(s); return s;
}
const petalAnchor = (i, u, v, inner) => { const f = FLAPS[i], z = v * f.len, k = z < PB_F[1] * f.len ? 0 : z < PB_F[2] * f.len ? 1 : z < PB_F[3] * f.len ? 2 : 3, bone = petals[i].userData.bones[k];
  const lp = flapPoint(f, u, v, inner); lp.z -= PB_F[k] * f.len; lp.y += inner ? -0.005 : 0.005; return (out) => out.copy(lp).applyMatrix4(bone.matrixWorld); };
/* the two mouths: a strand's end sits on the pad's face just behind the lip, on the side `face` (+1 up the tube, -1 down it). Drawn: the
   collar's lip as it is this frame (07d C.inR at the lobe's column); simulated: rpLip (below) */
const SPH_AOFF = 0.014;
/* the collar's face (07d's profile, inverted): at radius r from the ring's axis, past the lip (inR) and inside the wall (rw), the pad's surface
   stands hT * sqrt(1 - ((rw - r) / (rw - inR))^(2/3)) off the ring's plane, hT its half-height (lobe height + COL_FIL) */
const sphFaceY = (r, inR, rw, hT) => { const x = clamp((rw - r) / Math.max(1e-4, rw - inR), 0, 1); return hT * Math.sqrt(Math.max(0, 1 - Math.pow(x, 2 / 3))); };
const sphHT = (bulb, open) => 0.6 * bulb * lerp(1, 0.8, open) + COL_FIL;
const sphRingOf = (k) => (k === "thr" ? SPHW.thr : SPHW.car);
function sphLipNow(k, i) { const S = sphRingOf(k), g = S.ring, C = S.collar; if (C && C.inR) return C.inR[i * COL_SA];
  const m = g.children[i]; return Math.max(0.0015, Math.hypot(m.position.x, m.position.z) - 0.96 * m.scale.x); }
const sphAnchor = (k, i, face) => (out) => { const g = sphRingOf(k).ring, m = g.children[i], a = m.userData.a, lip = sphLipNow(k, i), r = lip + SPH_AOFF, rw = Math.hypot(m.position.x, m.position.z) + 1.06 * m.scale.x;
  return out.set(Math.cos(a) * r, face * (sphFaceY(r, lip, Math.max(rw, r + 0.01), m.scale.y * 1.02 + COL_FIL) + 0.002), Math.sin(a) * r).applyMatrix4(g.matrixWorld); };
const STO_NECK = cardiaRing.position.clone().sub(STO).normalize();   // (the neck is sewn to the gullet's end as it is each frame: no web is rooted near it)
const stoAnchor = (lon, lat) => { lat = Math.min(lat, 0.8); const dd = (l) => { const ph = 2 * Math.PI * l, th = Math.PI * (1 - lat); return new V(-Math.cos(ph) * Math.sin(th) * STO_R.x, Math.cos(th) * STO_R.y, Math.sin(ph) * Math.sin(th) * STO_R.z).normalize(); };
  let d = dd(lon); if (d.dot(STO_NECK) > 0.55) d = dd(lon + 0.5);
  const f = (out) => { stoWallAt(d, strandNow, out).lerp(STO, 0.035);   // rooted on the simulated wall, just inside it; and inside the wall on its OWN bearing (clenched, the
    _anA.subVectors(out, STO); const r = _anA.length(); if (r > 0.05) { stoWallAt(_anA.divideScalar(r), strandNow, _anC); const lim = _anC.distanceTo(STO) - 0.05; if (r > lim) out.copy(STO).addScaledVector(_anA, Math.max(0.05, lim)); }   // rings crush the wall past the material point the root rides: up to 10 webs stood out of it 59.5-60.2)
    return out; }; f.dir = d; return f; };
/* keep nodes from..to of a drawn strand out of what they would pass through. hit: 1 the earth, 2 the throat's wall, 3 the stomach's wall,
   4 the gullet's; all: her (margin: each node's own radius) */
function strandCollide(s, P, k0, k1, sync, herOnly) {
  const her = char.visible && BP.t === strandNow, b = BP.box, q = sync ? s.q : null;
  for (let k = k0; k <= k1; k++) {
    const o = k * 3; let x = P[o], y = P[o + 1], z = P[o + 2], moved = false;
    if (herOnly) { if (her && x > b[0] - 0.05 && y > b[1] - 0.05 && z > b[2] - 0.05 && x < b[3] + 0.05 && y < b[4] + 0.05 && z < b[5] + 0.05) { _sp.set(x, y, z); if (bodyPushOut(_sp, Math.max(0.004, s.rad[k]) + 0.004) > 0) { P[o] = _sp.x; P[o + 1] = _sp.y; P[o + 2] = _sp.z; } } continue; }
    if (s.hit === 1) { if (y < 0.012) { y = 0.012; moved = true; } }
    else if (s.hit === 2) { if (y < 0 && y > -3.6) { const dx = x - PIT.x, dz = z - PIT.z, r = Math.hypot(dx, dz), lim = funnelR(y) * funKAt(y) - 0.07; if (r > lim) { x = PIT.x + dx * lim / r; z = PIT.z + dz * lim / r; moved = true; } } }
    else if (s.hit === 3) { _sp.set(x - STO.x, y - STO.y, z - STO.z); const r = _sp.length(); if (r > 0.05) { stoWallAt(_sp, strandNow, _sc); const lim = _sc.distanceTo(STO) - 0.035; if (r > lim) { const f = lim / r; x = STO.x + _sp.x * f; y = STO.y + _sp.y * f; z = STO.z + _sp.z * f; moved = true; } } }
    const m = s.rope ? Math.max(0.004, s.rad[k]) + 0.004 : 0.012;
    if (her && x > b[0] - 0.05 && y > b[1] - 0.05 && z > b[2] - 0.05 && x < b[3] + 0.05 && y < b[4] + 0.05 && z < b[5] + 0.05) { _sp.set(x, y, z); if (bodyPushOut(_sp, m) > 0) { x = _sp.x; y = _sp.y; z = _sp.z; moved = true; } }
    if (s.hit === 3 && moved) { _sp.set(x - STO.x, y - STO.y, z - STO.z); const r = _sp.length(); if (r > 0.05) { stoWallAt(_sp, strandNow, _sc); const lim = _sc.distanceTo(STO) - 0.035 - s.r0; if (r > lim) { const f = lim / r; x = STO.x + _sp.x * f; y = STO.y + _sp.y * f; z = STO.z + _sp.z * f; } } }   // (after her too: the wall wins, a web pressed between her and the clenched wall stays in the chamber)
    if (s.hit === 4) {                                                       // (after her: the tube wins, a web pressed between her and the wall stays in the tube) and the wall's own radius on the node's bearing
      const W = gulWall, C = gulF.C, T = gulF.T, WS = W.WS, cols = W.colsF, ra = Math.max(0, s.rows[0] - 30), rb = Math.min(W.rowsF - 1, s.rows[1] + 30); let bi = ra, bd = 1e9;
      for (let qq = ra; qq <= rb; qq++) { const d = (C[qq * 3] - x) ** 2 + (C[qq * 3 + 1] - y) ** 2 + (C[qq * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = qq; } }
      if ((bi === ra && ra > 0) || (bi === rb && rb < W.rowsF - 1)) for (let qq = 0; qq < W.rowsF; qq++) { const d = (C[qq * 3] - x) ** 2 + (C[qq * 3 + 1] - y) ** 2 + (C[qq * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = qq; } }   // (carried far along the tube: the whole of it)
      const cx = C[bi * 3], cy = C[bi * 3 + 1], cz = C[bi * 3 + 2], qx = x - cx, qy = y - cy, qz = z - cz, al = qx * T[bi * 3] + qy * T[bi * 3 + 1] + qz * T[bi * 3 + 2];
      const rx = qx - al * T[bi * 3], ry = qy - al * T[bi * 3 + 1], rz = qz - al * T[bi * 3 + 2], rho = Math.hypot(rx, ry, rz);
      if (rho > 1e-4) { let wr = 0, best = -2; for (let j = 0; j < cols - 1; j++) { const o2 = (bi * cols + j) * 3, wx = WS[o2] - cx, wy = WS[o2 + 1] - cy, wz = WS[o2 + 2] - cz, l = qh3(wx, wy, wz) || 1, dt = (wx * rx + wy * ry + wz * rz) / (l * rho); if (dt > best) { best = dt; wr = l * dt; } }
        const lim = wr * 0.94 - 1.6 * s.r0 - 0.012; if (rho > lim) { const f = Math.max(0, lim) / rho; x = cx + al * T[bi * 3] + rx * f; y = cy + al * T[bi * 3 + 1] + ry * f; z = cz + al * T[bi * 3 + 2] + rz * f; moved = true; } }
    }
    if (moved) { P[o] = x; P[o + 1] = y; P[o + 2] = z; if (q) { q[o] = x; q[o + 1] = y; q[o + 2] = z; } }
  }
}
const SETS = {
  maw: (t) => !inGut(t) || t < T_IN - 0.2,
  throat: (t) => inGut(t) && t > T_IN - 0.4 && t < Math.min(T_THROAT + THROAT_X + 2, T_SQUEEZE - 0.15),   // (gone by the time a lens follows her down under the ring)
  cardia: (t) => inGut(t) && t > T_CARDIA - 0.8 && t < T_FALL + 1.2,
  cardiaEx: (t) => EXIT_X > 0 && inGut(t) && t > T_EXIT - 0.25 && t < T_FALL + 1.2,   // (sph18, slam: the exit's ropes, lip to her)
  sto: (t) => inGut(t) && t > T_SPHINCTER - 0.6,
  gut: (t) => inGut(t) && t > T_VALVE - 0.8 && t < T_FALL + 0.3,          // the labyrinth: webs across the side chambers' mouths, between the duct's ribs, across the folds
  // the VHS '80s style's extra slime (thicker, ropier, more of it): only drawn under that style
  maw80: (t) => S.style === "vhs80" && SETS.maw(t), throat80: (t) => S.style === "vhs80" && SETS.throat(t),
  cardia80: (t) => S.style === "vhs80" && SETS.cardia(t), sto80: (t) => S.style === "vhs80" && SETS.sto(t), gut80: (t) => S.style === "vhs80" && SETS.gut(t),
};
/* the rope groups: the sets each simulates and its window (pure constants: the reset is at t0) */
const RG = [
  { name: "throat", sets: ["throat", "throat80"], t0: T_IN - 0.45, t1: Math.min(T_THROAT + THROAT_X + 2, T_SQUEEZE - 0.15) + 0.05, ring: "thr" },
  { name: "cardia", sets: ["cardia", "cardia80", "cardiaEx"], t0: T_CARDIA - 0.85, t1: T_FALL + 1.25, ring: "car" },
  { name: "gut", sets: ["gut", "gut80"], t0: T_VALVE - 0.85, t1: T_FALL + 0.35 },
  { name: "sto", sets: ["sto", "sto80"], t0: T_SPHINCTER - 0.65, t1: T_AFTER + 0.05 },
];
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
  const lipM = pitGroup.userData.lip, gumM = pitGroup.userData.gum, tips1 = teethRings[1].userData.tips, lo = MAW_LO;
  const onLip = (th, ph) => (out) => ringPoint(LIP_SH.lip, LIP_R0, LIP_T, th, ph, 0.004, out).applyMatrix4(lipM.matrixWorld);
  const onGum = (th, ph) => (out) => ringPoint(LIP_SH.gum, GUM_R0, GUM_T, th, ph, 0.004, out).applyMatrix4(gumM.matrixWorld);
  for (let k = 0; k < (lo ? 10 : 26); k++) { const th = grossAz(r, k % 3 ? null : SWELL_AZ, 0.8, 0.75), d = (r() - 0.5) * 0.12;
    addStrand("maw", onLip(th, -2.75 + 0.3 * r()), onGum(th + d, -1.7 - 0.5 * r()), { slack: 1.1 + 0.25 * r(), snap: 2.6 + 0.8 * r(), r0: 0.006 + 0.008 * r(), col: k % 2 ? drool : mucus, hit: 2 }); }
  for (let k = 0; k < (lo ? 5 : 12); k++) { const th = grossAz(r, null, 0, 0.8); let best = null, bd = 9; for (const tp of tips1) { const dd = Math.abs(angD(tp.a, th)); if (dd < bd) { bd = dd; best = tp; } } if (!best || bd > 0.3) continue;
    addStrand("maw", onLip(th, -2.9), (out) => out.copy(best.p).applyMatrix4(teethRings[1].matrixWorld), { slack: 1.05 + 0.15 * r(), snap: 3.4, r0: 0.007 + 0.006 * r(), col: drool, hit: 2 }); }
  for (const ta of TEAR_AZ) for (let k = 0; k < (lo ? 1 : 3); k++) { const th = ta + (r() - 0.5) * 0.08;
    addStrand("maw", onLip(th, -2.2 - 0.6 * r()), onGum(th + (r() - 0.5) * 0.1, -2.6), { slack: 1.6 + 0.5 * r(), snap: 3.5, r0: 0.007 + 0.006 * r(), col: k % 2 ? drool : sap, always: k === 2, hit: 2 }); }
  // 4. across the throat and the second mouth: webs from pad to pad over the lip. Their length is set for a ring that is a little open
  //    (lip at SPH_REL), so shut they hang in loops on the pucker, opened they draw taut and thin and snap, and the halves join up again
  //    when it shuts. The throat's lie on its upper face (she comes down onto them), the cardia's on both faces (the gullet's side and the stomach's).
  const sphGoo = [0.66, 0.52, 0.46], softA = strands.length;   // (dim, half-clear: the bright mucus read as solid bars across the mouths) from here to the end of 5 the strands are drawn with the soft wet material (see below)
  const sphS = (set, k, ia, ib, face, o) => { const n = sphRingOf(k).ring.children.length; ia %= n; ib %= n;
    return addStrand(set, sphAnchor(k, ia, face), sphAnchor(k, ib, face), Object.assign(o, { pure: { type: "sph", k, ia, ib, face } })); };
  for (let i = 0; i < 6; i++) sphS("throat", "thr", i * 2, i * 2 + 4 + (i % 2), 1, { slack: 1.3 + 0.15 * r(), snap: 1.8 + 0.25 * r(), r0: 0.0065 + 0.002 * r(), col: sphGoo });
  for (let i = 0; i < 6; i++) sphS("cardia", "car", i * 2, i * 2 + 5, i % 2 ? -1 : 1, { slack: 1.3 + 0.15 * r(), snap: 1.8 + 0.25 * r(), r0: 0.0065 + 0.002 * r(), col: sphGoo });
  // 4b. the labyrinth: mucus webs on the gullet's own wall (its fine grid as the simulation has it), so they stretch thin and snap as the walls
  //     open after each clamp and as she is pushed through them, and join up when they close: across the mouths of the side chambers and
  //     from rib to rib along the duct, where the folds hang
  { const W = gulWall, cols = W.colsF, rows = W.rowsF, M = gulF.M, base = W.base, gutGoo = [0.3, 0.15, 0.17], gutGoo2 = [0.36, 0.22, 0.2];   // dim and pinkish: wet, half-clear against the dark (her lamp is an arm's length away)
    const at = (m, ph) => { const i = clamp(Math.round(m / GUL_LEN * (rows - 1)), 0, rows - 1), u = i / (rows - 1), c = gulletCurve.getPointAt(u), tn = gulletCurve.getTangentAt(u), gu = gulletUp(u), bn = new V().crossVectors(tn, gu).normalize();
      let bj = 0, bd = 9; for (let j = 0; j < cols - 1; j++) { const o = (i * cols + j) * 3, dx = base[o] - c.x, dy = base[o + 1] - c.y, dz = base[o + 2] - c.z, a = Math.atan2(dx * bn.x + dy * bn.y + dz * bn.z, dx * gu.x + dy * gu.y + dz * gu.z), d = Math.abs(Math.atan2(Math.sin(a - ph), Math.cos(a - ph))); if (d < bd) { bd = d; bj = j; } }
      const vi = i * cols + bj, ci = i * 3;   // on the wall's inner face: the vertex brought in toward the ring's centre by a couple of cm, so the web's root is not out through the wall
      const f = (out) => { const C = gulF.C, x = W.WS[vi * 3], y = W.WS[vi * 3 + 1], z = W.WS[vi * 3 + 2], dx = C[ci] - x, dy = C[ci + 1] - y, dz = C[ci + 2] - z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.5, 0.025 / l);
        return out.set(x + dx * k, y + dy * k, z + dz * k); };
      { const x = base[vi * 3], y = base[vi * 3 + 1], z = base[vi * 3 + 2], dx = c.x - x, dy = c.y - y, dz = c.z - z, l = Math.hypot(dx, dy, dz) || 1, k = Math.min(0.5, 0.025 / l);
        f.rest = new V(x + dx * k, y + dy * k, z + dz * k); f.c = c.clone(); f.m = m; }
      f.row = i; return f; };
    const gutO = (A, B, o) => Object.assign(o, { hit: 4, rows: [Math.min(A.row, B.row), Math.max(A.row, B.row)], pure: { type: "gul", A, B } });
    // (they sag in soft loops, not long straight threads, and every node is kept inside the tube: hit 4)
    for (const [pm, pa, pw, pl] of GUL_POCKETS) for (let k = 0; k < (MAW_LO ? 2 : 3); k++) { const f = (k + 0.5) / (MAW_LO ? 2 : 3) - 0.5, d1 = (r() - 0.5) * 0.3, A = at(pm - 0.85 * pl, pa + f * 1.6 * pw), B = at(pm + 0.85 * pl, pa + (f + d1) * 1.6 * pw);
      addStrand("gut", A, B, gutO(A, B, { slack: 1.35 + 0.2 * r(), snap: 1.7 + 0.3 * r(), r0: 0.008 + 0.004 * r(), col: k % 2 ? gutGoo : gutGoo2 })); }
    for (let k = 0; k < (MAW_LO ? 6 : 10); k++) { const m = VALVE_M + 0.6 + r() * (GUL_LEN - VALVE_M - 1.6), ph = r() * 6.283, A = at(m, ph), B = at(m + 0.2 + 0.2 * r(), ph + (r() - 0.5) * 0.5);
      addStrand("gut", A, B, gutO(A, B, { slack: 1.3 + 0.2 * r(), snap: 1.7 + 0.3 * r(), r0: 0.007 + 0.0035 * r(), col: k % 3 ? gutGoo : gutGoo2 })); }
    for (let k = 0; k < (MAW_LO ? 4 : 10); k++) { const m = VALVE_M + 0.5 + r() * (GUL_LEN - VALVE_M - 1.3), ph = r() * 6.283, A = at(m, ph), B = at(m + 0.25 + 0.25 * r(), ph + (r() - 0.5) * 0.8);
      addStrand("gut80", A, B, gutO(A, B, { slack: 1.3 + 0.25 * r(), snap: 2.6, r0: 0.012 + 0.006 * r(), col: [0.5, 0.46, 0.34] })); }
  }
  // 5. the stomach's ceiling: webs between the folds
  const stoRA = (f) => { const d = f.dir; if (!GUT_REST.sto) return null; return f(new V()); };   // (the rest wall, neck and all, as it is at build: the gut rests then)
  const stoS = (set, A, B, o) => addStrand(set, A, B, Object.assign(o, { pure: { type: "sto", A: A.dir, B: B.dir, RA: stoRA(A), RB: stoRA(B) } }));
  for (let k = 0; k < 18; k++) { const lon = r(), lat = 0.62 + 0.22 * r(), dl = (0.025 + 0.03 * r()) * (r() < 0.5 ? 1 : -1), dt = (r() - 0.5) * 0.06;
    stoS("sto", stoAnchor(lon, lat), stoAnchor(lon + dl, lat + dt), { slack: 1.3 + 0.3 * r(), snap: 1.7, r0: 0.008 + 0.005 * r(), col: [0.56, 0.42, 0.36], always: k % 6 === 5, hit: 3 }); }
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
  for (let i = 0; i < 6; i++) sphS("throat80", "thr", i * 2 + 1, i * 2 + 6, 1, { slack: 1.45, snap: 2.0 + 0.2 * r(), r0: 0.0095, col: gooIn });
  for (let i = 0; i < 6; i++) sphS("cardia80", "car", i * 2 + 1, i * 2 + 7, i % 2 ? 1 : -1, { slack: 1.45, snap: 2.0 + 0.2 * r(), r0: 0.0095, col: gooIn });
  for (let k = 0; k < 16; k++) { const lon = r(), lat = 0.58 + 0.28 * r(), dl = (0.03 + 0.04 * r()) * (r() < 0.5 ? 1 : -1), dt = (r() - 0.5) * 0.08;
    stoS("sto80", stoAnchor(lon, lat), stoAnchor(lon + dl, lat + dt), { slack: 1.45 + 0.4 * r(), snap: 1.9, r0: 0.01 + 0.006 * r(), col: gooIn, always: k % 3 === 2, hit: 3 }); }
  // 7. (sph18, "Grip: slam") the cardia's exit: mucus ropes from the lip's stomach face onto her, each born short as that part of her comes
  //    to the lip (her hips and thighs while she is stuck at the waist, her chest and arms as she slides), drawn out long and thin as she
  //    slides and snapping one by one. Only under slam (the strand list, and every other strand's index, is as it was otherwise); pure in t
  if (EXIT_X > 0) [["hipsL", 0.35, 0], ["hipsR", 0.35, 0.06], ["thighL", 0.12, 0.12], ["thighR", 0.12, 0.2], ["hipsL", 0.85, 0.3], ["hipsR", 0.85, 0.38], ["pouch", 0.5, 0.45],
    ["chestL", 0.3, T_FALL - T_EXIT - 1.1], ["chestR", 0.3, T_FALL - T_EXIT - 1.0], ["upperArmL", 0.5, T_FALL - T_EXIT - 0.55], ["upperArmR", 0.5, T_FALL - T_EXIT - 0.45]].forEach(([part, u, dt], q) => {
    const ia = (q * 7 + 3) % 24, A = sphAnchor("car", ia % sphRingOf("car").ring.children.length, -1);
    addStrand("cardiaEx", A, A, { slack: 1, snap: 3.0 + 0.8 * hash(q, 71), r0: 0.006 + 0.004 * hash(q, 72), col: sphGoo, pure: { type: "ex", ia, part, u, c: -1, face: -1, tb: T_EXIT - 0.2 + dt, L: 0.05 + 0.03 * hash(q, 73) } }); });
  strands.forEach((s, i) => { s.soft = (i >= softA && i < softB) || i >= softC; });
  if (BOLD_STO) strands.forEach((s) => { if (s.set === "sto" || s.set === "sto80") { s.stoCap = s.r0 * 0.55; s.col = [0.74, 0.62, 0.55]; } });   // (bold: thin, pale wet mucus threads, not flesh)
  /* fix18: the stomach's ropes were 34 thin red threads, most of them snapping into U-loops and hanging halves with a bead on each tip, wire
     squiggles and floating dots all over the chamber (57-87 s). A third of the whole ones are kept, thicker, and never snap or creep (each
     hangs in a sag from wall to wall; not the one 4.75 m rope, whose sag ran a straight red line down through her, 71-73 s); the rest, and every always-broken one, are not drawn (still simulated: the groups' state is as it was) */
  if (FIX18) { const cnt = {}; strands.forEach((s) => { if (s.set !== "sto" && s.set !== "sto80") return; const j = s.always ? 1 : (cnt[s.set] = (cnt[s.set] || 0) + 1) - 1;
    if (!s.always && j % 3 === 0) s.f18keep = true; else s.f18hide = true; }); }
  if (FIX18) strands.forEach((s) => { if (s.rope && !s.always && (s.set.startsWith("cardia") || s.set.startsWith("throat"))) s.f18cut = true; });   // (and no beads off them: the specks round her at the cardia; and the throat's too: their snapped halves stood out of the cut wall as pale stubs, 21.8-24.8)   // (the long one is let go, and the kept thickened, in rpBuild, once L0 is known)
  strands.sort((a, b) => (a.soft - b.soft) || (a.i - b.i)); strands.forEach((s, i) => (s.i = i));   // (one draw group per material)
  // geometry: a ring of STR_S verts per node; segment k joins ring k to ring k + 1 (a broken segment has both its rings at radius 0)
  let nv = 0; for (const s of strands) { s.v0 = nv; nv += s.n * STR_S; }
  const P = new Float32Array(nv * 3), N = new Float32Array(P.length), C = new Float32Array(P.length), I = []; let hardI = 0;
  for (const s of strands) {
    for (let k = 0; k < s.n * STR_S; k++) C.set(s.col, (s.v0 + k) * 3);
    if (STO22 && s.stoCap) for (let k = 0; k < s.n; k++) { const e = Math.min(1, Math.min(k, s.n - 1 - k) / (0.3 * s.n)), w = [0.4, 0.12, 0.13], m = [0.6, 0.38, 0.36]; for (let j = 0; j < STR_S; j++) for (let c = 0; c < 3; c++) C[(s.v0 + k * STR_S + j) * 3 + c] = w[c] + (m[c] - w[c]) * e * e; }   // (ev19: the wall's own red at their roots)
    for (let k = 0; k < s.n - 1; k++) for (let j = 0; j < STR_S; j++) { const a = s.v0 + k * STR_S + j, bb = s.v0 + k * STR_S + (j + 1) % STR_S, c = a + STR_S, d = bb + STR_S; I.push(a, c, bb, bb, c, d); }
    if (!s.soft) hardI = I.length;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setIndex(I);
  // the mucus inside (across the two mouths, the labyrinth's webs) is dim, half-clear and softly lit: with the drool's hard white glint, a
  // lamp an arm's length away turned every web into a bright needle across the dark
  g.addGroup(0, hardI, 0); g.addGroup(hardI, I.length - hardI, 1);
  const mats = [new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x3a2018, specular: 0xffffff, shininess: 150, transparent: true, opacity: 0.88 }),
    new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x140808, specular: 0x3a2626, shininess: 30, transparent: true, opacity: 0.62, depthWrite: false })];
  strandMesh = new THREE.Mesh(g, mats); strandMesh.frustumCulled = false; scene.add(strandMesh);
  // the beads: a blob on each broken tip (it swells, then lets go as a drip), and the drips falling (two per rope, one per maw strand)
  const nb = strands.reduce((m, s) => m + (s.rope ? 4 : 2), 0);
  beadMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, MAW_LO ? 0 : 1), new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x140808, specular: 0x3a2626, shininess: 40, transparent: true, opacity: 0.7, depthWrite: false }), nb);
  beadMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3), 3); beadMesh.frustumCulled = false; beadMesh.count = 0; scene.add(beadMesh);
  if (FIX18) { mats.forEach((m) => xrHook(m)); xrHook(beadMesh.material); }   // (fix18: a section cuts the ropes as it cuts the walls: the throat's webs drawn whole stood out of the cut tube as white sticks, 21.8-24.8)
  petals.forEach((p, i) => p.userData.bones.forEach((bn, k) => (bn.rotation.x = save[i][k + 1])));
  pitGroup.updateMatrixWorld(true);
  strands.forEach((s) => { if (!s.rope) { s.A(_sa); s.B(_sb); if (!s.L0) s.L0 = _sa.distanceTo(_sb) * s.slack; } });
  rpBuild();
}
/* ===== the maw's strands (the old verlet strands) ===== */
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
      const o = k * 3, o2 = o + 3, dx = p[o2] - p[o], dy = p[o2 + 1] - p[o + 1], dz = p[o2 + 2] - p[o + 2], d = qh3(dx, dy, dz) || 1e-6;
      const f = (d - seg) / d * 0.5 * 0.55, wa = k === 0 ? 0 : 1, wb = k + 1 === n - 1 ? 0 : 1, sw = wa + wb || 1;
      p[o] += dx * f * 2 * wa / sw; p[o + 1] += dy * f * 2 * wa / sw; p[o + 2] += dz * f * 2 * wa / sw;
      p[o2] -= dx * f * 2 * wb / sw; p[o2 + 1] -= dy * f * 2 * wb / sw; p[o2 + 2] -= dz * f * 2 * wb / sw;
    }
  }
  const c = A.distanceTo(B);
  if (!s.broken && c > s.L0 * s.snap) s.broken = true;                       // stretched past bearing: it snaps
  else if (s.broken && !s.always && c < s.L0 * 1.02) s.broken = false;      // the parts meet again: it rejoins
}
function mawRadii(s) {
  const p = s.p, n = s.n, c = Math.hypot(p[(n - 1) * 3] - p[0], p[(n - 1) * 3 + 1] - p[1], p[(n - 1) * 3 + 2] - p[2]), thin = clamp(Math.pow(s.L0 / Math.max(c, 1e-3), 0.9), 0.24, 1.2);   // stretched, it necks down to a thread before it goes
  s.kb = s.broken ? STR_H - 1 : -1;
  for (let k = 0; k < n; k++) { const fromEnd = Math.min(k, n - 1 - k) / (STR_H - 1);   // 0 at an anchor, 1 at the middle
    s.rad[k] = s.r0 * (s.broken ? (fromEnd > 0.99 ? 0 : lerp(1.1, 0.6, Math.pow(fromEnd, 0.7))) : lerp(1.3, 0.55 * thin, Math.pow(fromEnd, 0.6))); }
}
function updateMawStrand(s, t, seek, steps, dt) {
  const fresh = seek || !s.wasVis;
  s.A(s.a1); s.B(s.b1);
  if (fresh) { layStrand(s, s.a1, s.b1); for (let k = 0; k < 45; k++) { stepStrand(s, s.a1, s.b1, 1 / 60); if (k % 9 === 8) strandCollide(s, s.p, 1, s.n - 2, true); } }
  else for (let k = 1; k <= steps; k++) { const u = k / steps; _sa.copy(s.a0).lerp(s.a1, u); _sb.copy(s.b0).lerp(s.b1, u); stepStrand(s, _sa, _sb, dt); }
  if (steps || fresh) strandCollide(s, s.p, 1, s.n - 2, true);
  s.a0.copy(s.a1); s.b0.copy(s.b1);
  mawRadii(s);
}

/* ===== her body track: her proxy capsules at 20 Hz, from the pure pose (no face, no secondary motion: tail and hair analytic) ===== */
const BT = { S: new Map(), objs: null, save: null };
const btOn = (tt) => escapeAt === null && tt >= T_SNAP + 0.3 && tt < T_BLACK + 0.2;
function btEnsure(ta, tb) {
  const j0 = Math.floor(ta * BT_HZ), j1 = Math.ceil(tb * BT_HZ); let need = false;
  for (let j = j0; j <= j1; j++) if (!BT.S.has(j)) { need = true; break; }
  if (!need || escapeAt !== null) return;
  if (!BT.objs) { BT.objs = []; char.traverse((o) => BT.objs.push(o)); BT.save = new Float64Array(BT.objs.length * 45); BT.ord = []; }
  // (everything she is in this frame is put back EXACTLY afterwards: each object's transform (its Euler too), local and world matrices as they stand (the
  //  world ones are not recomputed: a pass may have moved a bone since the last updateMatrixWorld), its visibility, and the body proxy as it
  //  stands (it is not rebuilt from her: rebuilding it here handed every later pass of the frame (the tentacles, the next frame's walls) a
  //  different proxy than the build without the strands did; on PS1 the stomach wall then came in through her ear at ~56.5 s))
  const O = BT.objs, SV = BT.save, vis = O.map((o) => o.visible);
  O.forEach((o, i) => { const b = i * 45, r = o.rotation; o.position.toArray(SV, b); o.quaternion.toArray(SV, b + 3); o.scale.toArray(SV, b + 7); o.matrix.toArray(SV, b + 10); o.matrixWorld.toArray(SV, b + 26);
    SV[b + 42] = r._x; SV[b + 43] = r._y; SV[b + 44] = r._z; BT.ord[i] = r._order; });
  const bpS = { a: BP.a.slice(), b: BP.b.slice(), box: BP.box.slice(), cc: BP.cc.slice(), m: BP.m.slice(), cl: BP.clusters.map((C) => [C.c.clone(), C.R]), t: BP.t };
  const rwS = GUL_PERI ? { t: GSQ_RAWC.t, n: GSQ_RAWC.n, A: GSQ_RAWC.A.slice(), B: GSQ_RAWC.B.slice(), R: GSQ_RAWC.R.slice() } : null;   // (round 18 r6 review, peri: her unsquashed capsules too, 12a6: the gullet's drape reads them)
  const n = BP.n, D = BP.defs;
  for (let j = j0; j <= j1; j++) { if (BT.S.has(j)) continue; const tt = j / BT_HZ;
    if (!btOn(tt)) { BT.S.set(j, null); continue; }
    applyPoseCore(pose(tt), tt, true); char.updateMatrixWorld(true);
    const A = new Float32Array(n * 3), B = new Float32Array(n * 3);
    D.forEach((d, i) => { const o = i * 3;
      for (const [arr, x, y, z, bn] of [[A, d[1], d[2], d[3], d[0]], [B, d[4], d[5], d[6], d[10]]]) { const e = bn.matrixWorld.elements;
        arr[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; arr[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; arr[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } });
    if (_gsqReady) gsqCaps(tt, A, B, null, null, n);   // (round 14b, 12a6: the ring's squeeze on her capsules at that moment)
    BT.S.set(j, { A, B });
  }
  O.forEach((o, i) => { const b = i * 45, r = o.rotation; o.position.fromArray(SV, b); o.quaternion.fromArray(SV, b + 3); o.scale.fromArray(SV, b + 7); o.matrix.fromArray(SV, b + 10); o.matrixWorld.fromArray(SV, b + 26); o.visible = vis[i];
    r._x = SV[b + 42]; r._y = SV[b + 43]; r._z = SV[b + 44]; r._order = BT.ord[i]; });   // (the Euler as it was, not re-derived from the quaternion: an equivalent but different triple (x -> pi - x, y and z flipped) sent every later 'rotation.x +=' somewhere else)
  BP.a.set(bpS.a); BP.b.set(bpS.b); for (let i = 0; i < 6; i++) BP.box[i] = bpS.box[i]; BP.cc.set(bpS.cc); BP.m.set(bpS.m); if (rwS) { GSQ_RAWC.t = rwS.t; GSQ_RAWC.n = rwS.n; GSQ_RAWC.A.set(rwS.A); GSQ_RAWC.B.set(rwS.B); GSQ_RAWC.R.set(rwS.R); } BP.clusters.forEach((C, k) => { C.c.copy(bpS.cl[k][0]); C.R = bpS.cl[k][1]; }); BP.t = bpS.t;
}
/* her capsules at time tt into A, B (lerped between the samples); box gets their bounds + radius. false: she is not there */
function btAt(tt, A, B, box) {
  const x = tt * BT_HZ, j = Math.floor(x), f = x - j, s0 = BT.S.get(j), s1 = BT.S.get(j + 1);
  if (!s0 || !s1) return false;
  box[0] = box[1] = box[2] = 1e9; box[3] = box[4] = box[5] = -1e9;
  for (let i = 0; i < A.length; i++) { A[i] = s0.A[i] + (s1.A[i] - s0.A[i]) * f; B[i] = s0.B[i] + (s1.B[i] - s0.B[i]) * f; }
  for (let i = 0; i < BP.n; i++) { const r = BP.r[i], o = i * 3; for (let c = 0; c < 3; c++) { const lo = Math.min(A[o + c], B[o + c]) - r, hi = Math.max(A[o + c], B[o + c]) + r; if (lo < box[c]) box[c] = lo; if (hi > box[c + 3]) box[c + 3] = hi; } }
  return true;
}

/* ===== the ropes ===== */
const RPS = { snaps: 0, joins: 0, steps: 0, resims: 0, ms: 0, simMs: 0 };
function rpBuild() {
  for (const G of RG) {
    G.list = strands.filter((s) => s.rope && G.sets.includes(s.set)); G.k0 = Math.ceil(G.t0 * RP_HZ); G.k1 = Math.floor(G.t1 * RP_HZ);
    G.ck = new Map(); G.tick = -1; G.prevTick = -1; G.spr = new Float64Array(2);
    const nb = BP.n; G.bA = new Float32Array(nb * 3); G.bB = new Float32Array(nb * 3); G.pA = new Float32Array(nb * 3); G.pB = new Float32Array(nb * 3); G.box = new Float64Array(6); G.her = false; G.herP = false;
    if (G.ring) { const S = sphRingOf(G.ring), g = S.ring; g.updateMatrixWorld(true); G.M = g.matrixWorld.clone(); G.Mi = G.M.clone().invert(); G.nl = g.children.length;
      G.az = g.children.map((m) => m.userData.a); G.rW = Float64Array.from(sphLobeWall(g)); G.lip = new Float64Array(G.nl); G.wall = new Float64Array(G.nl); G.lA = new Float32Array(nb * 3); G.lB = new Float32Array(nb * 3); }
    for (const s of G.list) {
      const n = s.n;
      if (s.pure.type === "sph") { const rel = 0.075 + SPH_AOFF, da = Math.abs(angD(G.az[s.pure.ia], G.az[s.pure.ib])); s.L0 = 2 * rel * Math.sin(da / 2) * s.slack; }
      else if (s.pure.type === "ex") { s.pure.ia %= G.nl; s.pure.c = BP.defs.findIndex((d) => d[8] === s.pure.part); s.L0 = s.pure.L; }
      else { rpAnchorsAt(G, s, (G.k0) / RP_HZ, null); s.L0 = Math.hypot(s.pa[3] - s.pa[0], s.pa[4] - s.pa[1], s.pa[5] - s.pa[2]) * s.slack; }
      s.l0 = s.L0 / (n - 1);
      if (s.f18keep) { if (s.L0 > 1.5) { s.f18keep = false; s.f18hide = true; } else { s.r0 *= 1.6; if (s.stoCap) s.stoCap = s.r0 * 0.9; } }   // (fix18: see buildStrands)
      const h = hash(s.i, 311); s.emax = 2.1 + 0.5 * h + 0.4 * (s.snap - 1.7); s.dmax = 2.4 * s.snap + 0.8 * hash(s.i, 312);   // (each its own limits: they do not all go at once)
    }
    let sz = 2; for (const s of G.list) { s.off = sz; sz += 6 * s.n + (s.n - 1) + 2 + 14 + 6; } G.sz = sz; G.prev = new Float64Array(sz); G.tmp = new Float64Array(sz);
  }
}
function rpPack(G, out) { out[0] = G.spr[0]; out[1] = G.spr[1]; for (const s of G.list) { let o = s.off; out.set(s.sp, o); o += s.sp.length; out.set(s.sq, o); o += s.sq.length; out.set(s.sl, o); o += s.sl.length; out.set(s.st, o); o += 2; out.set(s.dr, o); o += 14; out.set(s.pa, o); } return out; }
function rpUnpack(G, a) { G.spr[0] = a[0]; G.spr[1] = a[1]; for (const s of G.list) { let o = s.off; s.sp.set(a.subarray(o, o + s.sp.length)); o += s.sp.length; s.sq.set(a.subarray(o, o + s.sq.length)); o += s.sq.length; s.sl.set(a.subarray(o, o + s.sl.length)); o += s.sl.length;
  s.st.set(a.subarray(o, o + 2)); o += 2; s.dr.set(a.subarray(o, o + 14)); o += 14; s.pa.set(a.subarray(o, o + 6)); } }
/* the lip of a ring at time tt on each lobe's bearing (pure): what setSphincter makes of the spring, opened further where her capsules
   cross the ring's plane (lobesAvoid's job when drawn) */
function rpLips(G, tt) {
  const open = G.spr[0], shut = 1 - sm(0.05, 0.3, open), n = G.nl, A = G.lA, B = G.lB, nb = BP.n; G.hT = sphHT(G.ring === "thr" ? 0.19 : 0.2, open);
  for (let i = 0; i < n; i++) { const rW = G.rW[i], sx = lerp((rW - 0.008) / 2.02, 0.03, open), rr = rW - 1.06 * sx, inR = rr - 0.96 * sx; G.lip[i] = Math.max(inR * (1 - 0.6 * shut), 0.0015); G.wall[i] = rW; }
  if (!G.her) return;
  const e = G.Mi.elements;
  for (let i = 0; i < nb * 3; i += 3) { for (const [src, dst] of [[G.bA, A], [G.bB, B]]) { const x = src[i], y = src[i + 1], z = src[i + 2]; dst[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; dst[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; dst[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
  // her capsules near the ring (their bounds within the pads' height): the wall bulges out round what of her is in the ring's plane, and the lip
  // opens (07d sphCollarUpdate's rule) until every row of the collar's profile is 8 mm clear of her
  const hT = G.hT, near = G.near || (G.near = []); near.length = 0;
  for (let c = 0; c < nb; c++) { const o = c * 3, r = BP.r[c]; if (Math.min(A[o + 1], B[o + 1]) > hT + r + 0.02 || Math.max(A[o + 1], B[o + 1]) < -hT - r - 0.02) continue;
    if (Math.min(Math.hypot(A[o], A[o + 2]), Math.hypot(B[o], B[o + 2])) > 0.8 + r) continue; near.push(c); }
  if (!near.length) return;
  const sd = (x, y, z) => { let m = 1e9; for (const c of near) { const o = c * 3, ax = A[o], ay = A[o + 1], az = A[o + 2], ex = B[o] - ax, ey = B[o + 1] - ay, ez = B[o + 2] - az, px = x - ax, py = y - ay, pz = z - az, ee = ex * ex + ey * ey + ez * ez;
    let h = ee > 1e-12 ? (px * ex + py * ey + pz * ez) / ee : 0; h = h < 0 ? 0 : h > 1 ? 1 : h; const d = qh3(px - ex * h, py - ey * h, pz - ez * h) - BP.r[c]; if (d < m) m = d; } return m; };
  const NP = COL_NP;
  for (let i = 0; i < n; i++) { const ux = Math.cos(G.az[i]), uz = Math.sin(G.az[i]); let ext = 0;
    for (const c of near) { const o = c * 3, r = BP.r[c] + 0.02; for (let q = 0; q <= 6; q++) { const u = q / 6, y = lerp(A[o + 1], B[o + 1], u); if (Math.abs(y) > 0.06 + r) continue;
      const x = lerp(A[o], B[o], u), z = lerp(A[o + 2], B[o + 2], u), pp = Math.abs(x * uz - z * ux); if (pp >= r) continue; const e = x * ux + z * uz + Math.sqrt(r * r - pp * pp); if (e > ext) ext = e; } }
    const rw = G.wall[i] = Math.max(G.rW[i], Math.min(ext + 0.03, G.rW[i] + 0.25));
    const clear = (r0) => { for (let k = 1; k < NP - 1; k++) { const sk = 1 - 2 * k / (NP - 1), y = sk * hT, q = Math.abs(sk), rr = rw - (rw - r0) * Math.pow(1 - q * q, 1.5); if (sd(ux * rr, y, uz * rr) < 0.008) return false; } return true; };
    let lip = G.lip[i];
    if (!clear(lip)) { let lo = lip, hi = rw - 0.01; if (clear(hi)) { for (let k = 0; k < 6; k++) { const md = (lo + hi) / 2; if (clear(md)) hi = md; else lo = md; } lip = hi; } else lip = rw - 0.005; }
    G.lip[i] = Math.min(lip, rw - 0.005); }
  // the lip opened on one bearing opens its neighbours no steeper than COL_SLOPE of the way round (07d's envelope)
  for (let it = 0; it < 2; it++) for (const dir of [1, -1]) for (let q = 0; q < n; q++) { const i = dir > 0 ? q : n - 1 - q, j = (i - dir + n) % n, d = COL_SLOPE * 2 * Math.PI * G.wall[i] / n;
    if (G.lip[j] - d > G.lip[i]) { G.lip[i] = Math.min(G.lip[j] - d, G.wall[i] - 0.01); } }
}
const _rpv = new V();
/* a rope's two anchors at time tt (pure) into s.pa */
function rpAnchorsAt(G, s, tt, k) {
  const P = s.pure, pa = s.pa;
  if (P.type === "sph") { const e = G.M.elements, beat = G.ring === "thr" ? 0.6 * throatChew(tt) + 0.4 * gulBeat(tt) : 0.5 * sphChew(tt) + 0.6 * gulBeat(tt), wob = 0.012 * beat;
    for (const [i, o, ph] of [[P.ia, 0, 0], [P.ib, 3, 1.7]]) { const a = G.az[i], rr = G.lip[i] + SPH_AOFF + 0.004 * Math.sin(9 * tt + ph + s.i) * beat, x = Math.cos(a) * rr, y = P.face * (sphFaceY(rr, G.lip[i], Math.max(G.wall[i], rr + 0.01), G.hT) + 0.002 + wob), z = Math.sin(a) * rr;
      pa[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pa[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pa[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
  else if (P.type === "ex") { const e = G.M.elements, i = P.ia, a = G.az[i], rr = G.lip[i] + SPH_AOFF, x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = -(sphFaceY(rr, G.lip[i], Math.max(G.wall[i], rr + 0.01), G.hT) + 0.002);
    pa[0] = pa[3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pa[1] = pa[4] = e[1] * x + e[5] * y + e[9] * z + e[13]; pa[2] = pa[5] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const born = P.c >= 0 && G.her ? sm(P.tb, P.tb + 0.25, tt) : 0;   // (born at the lip, then out onto her: her surface on that capsule, at u along it, on the side facing the lip)
    if (born > 0) { const c = P.c * 3, A = G.bA, B = G.bB, qx = lerp(A[c], B[c], P.u), qy = lerp(A[c + 1], B[c + 1], P.u), qz = lerp(A[c + 2], B[c + 2], P.u);
      let dx = pa[0] - qx, dy = pa[1] - qy, dz = pa[2] - qz; const dl = Math.hypot(dx, dy, dz) || 1, rr2 = BP.r[P.c] + 0.004; dx /= dl; dy /= dl; dz /= dl;
      pa[3] = lerp(pa[0], qx + dx * rr2, born); pa[4] = lerp(pa[1], qy + dy * rr2, born); pa[5] = lerp(pa[2], qz + dz * rr2, born); } }
  else if (P.type === "gul") { for (const [f, o] of [[P.A, 0], [P.B, 3]]) { const sq = 1 - 0.05 * gulBeat(tt) * Math.exp(-Math.abs(f.m - herM(tt))), c = f.c, R = f.rest;   // (each pump draws the wall in a little near her)
      pa[o] = c.x + (R.x - c.x) * sq; pa[o + 1] = c.y + (R.y - c.y) * sq; pa[o + 2] = c.z + (R.z - c.z) * sq; } }
  else { const cl = stoClenchAt(tt), ax = STO_R.x * (1 - STO_CX * cl), ay = STO_R.y * (1 - STO_CY * cl), az = STO_R.z * (1 - STO_CX * cl), wv = 1 - 0.035 - 0.03 * stoPulse(tt, 0.6) * stoCrushEnv(tt);
    for (const [d, o, RA] of [[P.A, 0, P.RA], [P.B, 3, P.RB]]) {
      if (RA) { const k = wv / 0.965; pa[o] = STO.x + (RA.x - STO.x) * (1 - STO_CX * cl) * k; pa[o + 1] = STO.y + (RA.y - STO.y) * (1 - STO_CY * cl) * k; pa[o + 2] = STO.z + (RA.z - STO.z) * (1 - STO_CX * cl) * k; continue; }
      const f = wv / (Math.sqrt((d.x / ax) ** 2 + (d.y / ay) ** 2 + (d.z / az) ** 2) || 1); pa[o] = STO.x + d.x * f; pa[o + 1] = STO.y + d.y * f; pa[o + 2] = STO.z + d.z * f; } }
}
/* lay a rope between its anchors: a sagging arc, or two halves hanging from them */
function rpLay(s) {
  const n = s.n, pa = s.pa, c = Math.hypot(pa[3] - pa[0], pa[4] - pa[1], pa[5] - pa[2]), sag = Math.sqrt(Math.max(0, 3 * c * (s.L0 - c) / 8));
  s.st[0] = s.always ? (n >> 1) - 1 : -1; s.st[1] = -1e9; s.sl.fill(s.l0); s.dr.fill(0); s.dr[6] = s.dr[13] = -1;
  const sag2 = s.pure.type === "sph" ? 0 : sag;
  for (let k = 0; k < n; k++) { const u = k / (n - 1), o = k * 3; let x, y, z;
    if (s.always) { const fromA = k <= s.st[0], kk = fromA ? k : n - 1 - k, b = fromA ? 0 : 3; x = pa[b]; y = pa[b + 1] - kk * s.l0 * 0.8; z = pa[b + 2]; }
    else { x = lerp(pa[0], pa[3], u); y = lerp(pa[1], pa[4], u) - sag2 * 4 * u * (1 - u); z = lerp(pa[2], pa[5], u); }
    s.sp[o] = s.sq[o] = x; s.sp[o + 1] = s.sq[o + 1] = y; s.sp[o + 2] = s.sq[o + 2] = z; }
}
/* the sphincter's collar (pure, in the ring's frame): a node past the lip lies on a pad's face (it cannot go through the ring's flesh), and
   inside the wall */
function rpCollar(G, s, k) {
  const e = G.Mi.elements, M = G.M.elements, P = s.sp, Q = s.sq, o = k * 3, x = P[o], y = P[o + 1], z = P[o + 2];
  let lx = e[0] * x + e[4] * y + e[8] * z + e[12], ly = e[1] * x + e[5] * y + e[9] * z + e[13], lz = e[2] * x + e[6] * y + e[10] * z + e[14];
  const r = Math.hypot(lx, lz); if (r < 1e-5) return false;
  const a = Math.atan2(lz, lx), u = ((a / (2 * Math.PI)) * G.nl + G.nl) % G.nl, i0 = Math.floor(u) % G.nl, i1 = (i0 + 1) % G.nl, f = u - Math.floor(u);
  const lip = lerp(G.lip[i0], G.lip[i1], f), rw = lerp(G.wall[i0], G.wall[i1], f), wall = rw - 0.012; let moved = false;
  if (r > lip) { const h = sphFaceY(r, lip, rw, G.hT) + 0.5 * s.r0; if (Math.abs(ly) < h) {
    const qx = Q[o], qy = Q[o + 1], qz = Q[o + 2], qly = e[1] * qx + e[5] * qy + e[9] * qz + e[13], sd = Math.abs(qly) > 1e-4 ? Math.sign(qly) : s.pure.face; ly = sd * h; moved = true; } }
  if (r > wall) { const ff = wall / r; lx *= ff; lz *= ff; moved = true; }
  if (moved) { P[o] = M[0] * lx + M[4] * ly + M[8] * lz + M[12]; P[o + 1] = M[1] * lx + M[5] * ly + M[9] * lz + M[13]; P[o + 2] = M[2] * lx + M[6] * ly + M[10] * lz + M[14]; }
  return moved;
}
/* her capsules (this tick's track) push a node out, with friction against the capsule's own motion since the last tick */
const RP_TACK = 0.014;   // (v33.1: every third rope is tacky: within this of her it is drawn onto her and dragged along, so it stretches off her and snaps)
function rpBody(G, s, k, m) {
  const P = s.sp, Q = s.sq, o = k * 3, bx = G.box, tack = s.i % 3 === 0; let x = P[o], y = P[o + 1], z = P[o + 2];
  if (tack) m += RP_TACK;
  if (x < bx[0] - m || y < bx[1] - m || z < bx[2] - m || x > bx[3] + m || y > bx[4] + m || z > bx[5] + m) return false;
  const A = G.bA, B = G.bB, nb = BP.n; let hit = false;
  for (let i = 0; i < nb; i++) { const c = i * 3, ax = A[c], ay = A[c + 1], az = A[c + 2], ex = B[c] - ax, ey = B[c + 1] - ay, ez = B[c + 2] - az, R0 = BP.r[i] + m;
    const px = x - ax, py = y - ay, pz = z - az, ee = ex * ex + ey * ey + ez * ez; let h = ee > 1e-12 ? (px * ex + py * ey + pz * ez) / ee : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const qx = ax + ex * h, qy = ay + ey * h, qz = az + ez * h, dx = x - qx, dy = y - qy, dz = z - qz, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= R0 * R0) continue;
    const d = Math.sqrt(d2) || 1e-6, nx = d > 1e-5 ? dx / d : 0, ny = d > 1e-5 ? dy / d : 1, nz = d > 1e-5 ? dz / d : 0, Rs = tack ? R0 - RP_TACK : R0;
    if (d < Rs) { x = qx + nx * Rs; y = qy + ny * Rs; z = qz + nz * Rs; } else if (tack) { const k2 = 0.35; x -= nx * (d - Rs) * k2; y -= ny * (d - Rs) * k2; z -= nz * (d - Rs) * k2; }   // (tacky: drawn onto her)
    hit = true;
    if (G.herP) {   // friction: the node's motion this step against the surface's (wet: it slides, but it is dragged along)
      const sx = lerp(G.bA[c] - G.pA[c], G.bB[c] - G.pB[c], h), sy = lerp(G.bA[c + 1] - G.pA[c + 1], G.bB[c + 1] - G.pB[c + 1], h), sz = lerp(G.bA[c + 2] - G.pA[c + 2], G.bB[c + 2] - G.pB[c + 2], h);
      const vx = x - Q[o] - sx, vy = y - Q[o + 1] - sy, vz = z - Q[o + 2] - sz, vn = vx * nx + vy * ny + vz * nz, tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz, mu = tack ? 0.8 : 0.25;
      Q[o] += tx * mu; Q[o + 1] += ty * mu; Q[o + 2] += tz * mu; x -= tx * mu * 0.5; y -= ty * mu * 0.5; z -= tz * mu * 0.5; }
  }
  if (hit) { P[o] = x; P[o + 1] = y; P[o + 2] = z; }
  return hit;
}
/* one 60 Hz step of a group to tick k (its inputs are those of time k / 60) */
function rpStep(G, k) {
  const tt = k / RP_HZ, dt = RP_DT;
  G.pA.set(G.bA); G.pB.set(G.bB); const was = G.her;
  G.her = btAt(tt, G.bA, G.bB, G.box); G.herP = G.her && was;
  if (G.ring) { const tg = G.ring === "thr" ? thrOpenAt(tt) : carOpenAt(tt), w = G.ring === "thr" ? 15 : 13, z = G.ring === "thr" ? 0.3 : 0.28;   // (the spring as gutS's: same weight and damping)
    G.spr[1] = (G.spr[1] + w * w * (tg - G.spr[0]) * dt) * Math.exp(-2 * z * w * dt); G.spr[0] += G.spr[1] * dt; rpLips(G, tt); }
  for (const s of G.list) rpStepRope(G, s, k, tt, dt);
  RPS.steps++;
}
function rpStepRope(G, s, k, tt, dt) {
  const n = s.n, P = s.sp, Q = s.sq, L = s.sl, st = s.st, g = RP_G * dt * dt;
  rpAnchorsAt(G, s, tt, k); const pa = s.pa;
  if (s.pure.type === "ex" && tt < s.pure.tb) { rpLay(s); return; }   // (an exit rope is not there till it is born: laid fresh at the lip each tick)
  let kb = st[0];
  for (let j = 1; j < n - 1; j++) { const o = j * 3; for (let c = 0; c < 3; c++) { const v = (P[o + c] - Q[o + c]) * RP_DAMP; Q[o + c] = P[o + c]; P[o + c] += v; } P[o + 1] -= g; }
  const e = (n - 1) * 3;
  for (let it = 0; it < RP_IT; it++) {
    P[0] = pa[0]; P[1] = pa[1]; P[2] = pa[2]; P[e] = pa[3]; P[e + 1] = pa[4]; P[e + 2] = pa[5];
    for (let j = 0; j < n - 1; j++) { if (j === kb) continue;
      const o = j * 3, o2 = o + 3, dx = P[o2] - P[o], dy = P[o2 + 1] - P[o + 1], dz = P[o2 + 2] - P[o + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      const wa = j === 0 ? 0 : 1, wb = j + 1 === n - 1 ? 0 : 1, sw = wa + wb; if (!sw) continue;
      const f = (d - L[j]) / (d * sw) * 0.9;
      P[o] += dx * f * wa; P[o + 1] += dy * f * wa; P[o + 2] += dz * f * wa; P[o2] -= dx * f * wb; P[o2 + 1] -= dy * f * wb; P[o2 + 2] -= dz * f * wb; }
  }
  // two hanging tips that come near each other are drawn together (the surface tension of the wet), and stick when they touch
  if (kb >= 0 && !s.always && k - st[1] > RP_JOIN) { const a = kb * 3, b = a + 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 0.07) { const f = 0.12 * (1 - d / 0.07); P[a] += dx * f; P[a + 1] += dy * f; P[a + 2] += dz * f; P[b] -= dx * f; P[b + 1] -= dy * f; P[b + 2] -= dz * f; }
    if (d < 0.006 + 1.5 * s.r0) { kb = st[0] = -1; RPS.joins++; } }
  const m = s.r0 * 0.5 + 0.003, SQ = s.sqz || (s.sqz = new Uint8Array(n));   // (SQ: a node pressed between her and the collar this step: it is squeezed, not pulled)
  for (let j = 1; j < n - 1; j++) { const hb = G.her && rpBody(G, s, j, m), hc = G.ring && rpCollar(G, s, j); SQ[j] = hb && hc ? 1 : 0; }
  // the wet's own give: past RP_YIELD a segment creeps longer (thins at constant volume); a broken half draws back toward its anchor;
  // a whole one that was drawn out shortens again, slowly; then the breaking point: too fast a pull (elastic) or drawn too thin (ductile)
  let worst = -1, wq = 0, ws = 0, tl = 0, tL = 0;
  for (let j = 0; j < n - 1; j++) { const o = j * 3, d = Math.hypot(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]);
    if (j === kb) continue;
    if (kb >= 0) { L[j] += (0.42 * s.l0 - L[j]) * RP_REL; continue; }
    if (d > L[j] * RP_YIELD && !s.f18keep) L[j] += (d - L[j] * RP_YIELD) * RP_CREEP; else if (L[j] > s.l0) L[j] = Math.max(s.l0, L[j] - 0.12 * s.l0 * dt);
    tl += d; tL += L[j]; if (SQ[j] || SQ[j + 1]) continue;
    const q = d / s.l0 / s.dmax, w = d / L[j] * (j === 0 || j === n - 2 ? 0.8 : 1); if (q > wq) wq = q; if (w > ws) { ws = w; worst = j; } }   // (it necks and goes in the span, not at a root)
  if (kb < 0) wq = Math.max(wq, tl / Math.max(1e-6, tL) / s.emax);   // too fast a pull: the rope as a whole past its elastic limit
  if (kb < 0 && wq > 1 && !s.always && !s.f18keep && worst >= 0) { kb = st[0] = worst; st[1] = k; RPS.snaps++;
    for (const [j, b] of [[worst, 0], [worst + 1, 7]]) { const o = j * 3, D = s.dr; D[b] = P[o]; D[b + 1] = P[o + 1]; D[b + 2] = P[o + 2]; D[b + 3] = (P[o] - Q[o]) / dt; D[b + 4] = (P[o + 1] - Q[o + 1]) / dt; D[b + 5] = (P[o + 2] - Q[o + 2]) / dt; D[b + 6] = 0; } }
  // the drips: fall, and are gone on whatever they land on (her) or after a second and a half
  for (const b of [0, 7]) { const D = s.dr; if (D[b + 6] < 0) continue; D[b + 4] -= 9.81 * dt; D[b] += D[b + 3] * dt; D[b + 1] += D[b + 4] * dt; D[b + 2] += D[b + 5] * dt; D[b + 6] += dt;
    if (D[b + 6] > 1.5) D[b + 6] = -1;
    else if (G.her) { const x = D[b], y = D[b + 1], z = D[b + 2], bx = G.box; if (x > bx[0] && y > bx[1] && z > bx[2] && x < bx[3] && y < bx[4] && z < bx[5]) { const A = G.bA, B = G.bB;
      for (let i = 0; i < BP.n; i++) { const c = i * 3; _sa.set(A[c], A[c + 1], A[c + 2]); _sb.set(B[c], B[c + 1], B[c + 2]); _sp.set(x, y, z); const l = _sb.sub(_sa), h = clamp(_sp.clone().sub(_sa).dot(l) / Math.max(1e-9, l.lengthSq()), 0, 1);
        if (_sp.distanceTo(_sa.addScaledVector(l, h)) < BP.r[i]) { D[b + 6] = -1; break; } } } } }
}
/* bring a group to tick kB (and keep tick kB - 1 in G.prev): from where it is, else from its last checkpoint at or before, else from its reset */
function rpAdvance(G, kB) {
  kB = clamp(kB, G.k0, G.k1); const kA = Math.max(G.k0, kB - 1);
  if (G.tick === kB && G.prevTick === kA) return;
  btEnsure((kA - RP_CK - 2) / RP_HZ, (kB + 2) / RP_HZ);
  let c = -1; for (const key of G.ck.keys()) if (key <= kA && key > c) c = key;
  if (!(G.tick >= G.k0 && G.tick <= kA) || c > G.tick) {
    if (c >= 0) { rpUnpack(G, G.ck.get(c)); G.tick = c; btAt((c - 1) / RP_HZ, G.bA, G.bB, G.box); G.her = btAt(c / RP_HZ, G.bA, G.bB, G.box); }
    else rpReset(G);
    RPS.resims++;
  }
  btEnsure(G.tick / RP_HZ, (kB + 2) / RP_HZ);
  while (G.tick < kB) { if (G.tick === kA) { rpPack(G, G.prev); G.prevTick = kA; } rpStep(G, ++G.tick); if ((G.tick - G.k0) % RP_CK === 0 && !G.ck.has(G.tick)) G.ck.set(G.tick, rpPack(G, new Float64Array(G.sz))); }
  if (kA === kB) { rpPack(G, G.prev); G.prevTick = kA; }
}
/* the window's reset: every rope laid between its anchors at t0 and settled against them (inputs held), the same every time */
function rpReset(G) {
  const k = G.k0, tt = k / RP_HZ; btEnsure(tt - 0.1, tt + 0.1);
  G.her = btAt(tt, G.bA, G.bB, G.box); G.pA.set(G.bA); G.pB.set(G.bB);
  if (G.ring) { G.spr[0] = G.ring === "thr" ? thrOpenAt(tt) : carOpenAt(tt); G.spr[1] = 0; rpLips(G, tt); }
  for (const s of G.list) { rpAnchorsAt(G, s, tt, k); rpLay(s); }
  const her = G.her; G.her = false; G.herP = false;
  for (let i = 0; i < 90; i++) for (const s of G.list) rpStepRope(G, s, k, tt, RP_DT);
  G.her = her;
  for (const s of G.list) { s.dr[6] = s.dr[13] = -1; s.st[1] = -1e9; }
  G.tick = k; G.ck.set(k, rpPack(G, new Float64Array(G.sz)));
}
/* each group's window reset (90 settle steps of every rope, her track round t0) cost one frame 20-35 ms where the group first showed (the
   throat at T_IN - 0.4, the labyrinth at T_VALVE - 0.8, the stomach at T_SPHINCTER - 0.6): a hitch. The reset is pure (the same every
   time), so it is done ahead, between frames after load, one group at a time; a group that already has a state is left alone. */
function rpPrewarm() {
  const G = RG.find((g) => g.tick < 0 && g.list.length); if (!G || escapeAt !== null) return;
  rpReset(G); setTimeout(rpPrewarm, 150);
}
/* the drawn rope at time t: interpolated between its two ticks, pinned to its anchors as the walls are this frame, kept out of her and in the walls */
const _rpA = new V(), _rpB = new V(), SEG_U = [0.25, 0.5, 0.75], SEG_U6 = [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6];
/* each segment moved so that points of it (at the fractions U) are out of her by its radius + 4 mm (the roots stay on their anchors) */
function rpHerSeg(P, R, n, kb, hb, U) {
  for (let j = 0; j < n - 1; j++) { if (j === kb) continue; const o = j * 3;
    for (const u of U) { const mx = P[o] + (P[o + 3] - P[o]) * u, my = P[o + 1] + (P[o + 4] - P[o + 1]) * u, mz = P[o + 2] + (P[o + 5] - P[o + 2]) * u;
      if (mx < hb[0] - 0.05 || my < hb[1] - 0.05 || mz < hb[2] - 0.05 || mx > hb[3] + 0.05 || my > hb[4] + 0.05 || mz > hb[5] + 0.05) continue;
      _sp.set(mx, my, mz); if (bodyPushOut(_sp, Math.max(R[j], R[j + 1]) + 0.004) <= 0) continue; const dx = _sp.x - mx, dy = _sp.y - my, dz = _sp.z - mz;   // (the segment moves so that this point of it is out)
      const wa = j > 0 ? 1 - u : 0, wb = j + 1 < n - 1 ? u : 0, ww = wa * wa + wb * wb; if (ww < 1e-6) continue; const ka = wa / ww, kb2 = wb / ww;
      P[o] += dx * ka; P[o + 1] += dy * ka; P[o + 2] += dz * ka; P[o + 3] += dx * kb2; P[o + 4] += dy * kb2; P[o + 5] += dz * kb2; } }
}
/* round 15 ("pol15c"): the gap a rope is thinned to against her. Her pose settles a few mm more after the strands are drawn (the same
   frame's later passes rebuild her proxy at the same t): a rope foot drawn 1 mm clear of her here was 6-9 mm into her by the end of the
   frame (strand_check: throat#125 at 21.63, cardia80#201 at 50.54). 7 mm covers that settle; the ropes only read a hair thinner on her */
const STR_HER_M = 0.007;
function rpDraw(G, s, f, t) {
  const n = s.n, P = s.p, pv = G.prev, o0 = s.off, o1 = o0 + 3 * n, kbP = pv[o0 + 6 * n + (n - 1)], kb = f < 0.5 ? kbP : s.st[0], pa = s.pa, paP = o0 + 6 * n + (n - 1) + 2 + 14;
  for (let i = 0; i < 3 * n; i++) P[i] = pv[o0 + i] + (s.sp[i] - pv[o0 + i]) * f;
  const DL = s.dl || (s.dl = new Float32Array(n - 1)); for (let j = 0; j < n - 1; j++) { const o = j * 3; DL[j] = Math.hypot(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]); }   // (the simulated shape's segment lengths)
  // where the pure anchors were vs where the walls have them now
  const ax = pv[paP] + (pa[0] - pv[paP]) * f, ay = pv[paP + 1] + (pa[1] - pv[paP + 1]) * f, az = pv[paP + 2] + (pa[2] - pv[paP + 2]) * f;
  const bx = pv[paP + 3] + (pa[3] - pv[paP + 3]) * f, by = pv[paP + 4] + (pa[4] - pv[paP + 4]) * f, bz = pv[paP + 5] + (pa[5] - pv[paP + 5]) * f;
  s.A(_rpA); s.B(_rpB); const dax = _rpA.x - ax, day = _rpA.y - ay, daz = _rpA.z - az, dbx = _rpB.x - bx, dby = _rpB.y - by, dbz = _rpB.z - bz;
  for (let k = 0; k < n; k++) { const u = kb >= 0 ? (k <= kb ? 0 : 1) : k / (n - 1), o = k * 3; P[o] += dax + (dbx - dax) * u; P[o + 1] += day + (dby - day) * u; P[o + 2] += daz + (dbz - daz) * u; }
  if (s.pure.type === "sph" && char.visible && BP.t === strandNow) for (const A of [_rpA, _rpB]) bodyPushOut(A, 0.003);   // (a root on a pad she lies against: off her. Not the walls' webs: their roots stay in the wall)
  P[0] = _rpA.x; P[1] = _rpA.y; P[2] = _rpA.z; P[(n - 1) * 3] = _rpB.x; P[(n - 1) * 3 + 1] = _rpB.y; P[(n - 1) * 3 + 2] = _rpB.z;
  s.kb = kb; s.broken = kb >= 0; s.pin = Math.max(Math.hypot(dax, day, daz), Math.hypot(dbx, dby, dbz));
  // radii: constant volume per segment (a segment drawn out to x times its length is 1 / sqrt(x) as thick); a foot where it meets the flesh;
  // a broken tip comes to a point inside its bead
  const R = s.rad, l0 = s.l0;
  for (let k = 0; k < n; k++) { let a = 0, c = 0;
    for (const j of [k - 1, k]) { if (j < 0 || j >= n - 1 || j === kb) continue; const o = j * 3, d = Math.hypot(P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]); a += clamp(Math.sqrt(l0 / Math.max(d, 1e-4)), 0.16, 1.7); c++; }
    R[k] = c ? s.r0 * a / c : 0; }
  R[0] *= 1.35; R[n - 1] *= 1.35; if (n > 3) { R[1] *= 1.12; R[n - 2] *= 1.12; }
  // pushed out of her (nodes and the middles of segments) and kept in the walls, while the segments keep their simulated lengths: a rope
  // carried by its anchors onto her slides round her instead of being pushed out node by node to either side of a limb
  const her = char.visible && BP.t === strandNow, hb = BP.box;
  const near = her && !(Math.min(_rpA.x, _rpB.x) > hb[3] + 0.6 || Math.max(_rpA.x, _rpB.x) < hb[0] - 0.6 || Math.min(_rpA.y, _rpB.y) > hb[4] + 0.6 || Math.max(_rpA.y, _rpB.y) < hb[1] - 0.6 || Math.min(_rpA.z, _rpB.z) > hb[5] + 0.6 || Math.max(_rpA.z, _rpB.z) < hb[2] - 0.6);
  for (let it = 0; it < (near ? (s.lod ? 2 : 4) : 0); it++) {   // (2 passes for a rope over 2.2 m from the lens: a mm there is not a pixel)
    strandCollide(s, P, 1, n - 2, false, true);
    if (her) rpHerSeg(P, R, n, kb, hb, SEG_U);
    for (let j = 0; j < n - 1; j++) { if (j === kb) continue; const o = j * 3, dx = P[o + 3] - P[o], dy = P[o + 4] - P[o + 1], dz = P[o + 5] - P[o + 2], d = Math.hypot(dx, dy, dz) || 1e-9;
      if (d <= DL[j] * 1.02) continue; const wa = j === 0 ? 0 : 1, wb = j + 1 === n - 1 ? 0 : 1, sw = wa + wb; if (!sw) continue; const ff = (d - DL[j] * 1.02) / (d * sw) * 0.8;
      P[o] += dx * ff * wa; P[o + 1] += dy * ff * wa; P[o + 2] += dz * ff * wa; P[o + 3] -= dx * ff * wb; P[o + 4] -= dy * ff * wb; P[o + 5] -= dz * ff * wb; }
  }
  strandCollide(s, P, 1, n - 2, false);
  // (round 11) the walls' pass above can put a segment back across her (both its nodes outside, its middle through a limb: up to 5 cm deep
  // at the throat, 20.2 s): once more out of her along the whole segment, finer; her pass wins over the walls' here
  if (near && her) { rpHerSeg(P, R, n, kb, hb, SEG_U6); strandCollide(s, P, 1, n - 2, false); }   // (v34: then the walls once more, so the walls win: her pass alone pushed ropes up to 26 cm out of the gut at 42-49 s; what's left in her is thinned below)
  // where the walls left no room (a web pressed between her and the gullet's wall stays in the tube), it is smeared flat on her: no thicker
  // than its gap, at the nodes and (round 11) along each segment (the drawn tube is straight between its node rings: where a segment still
  // passes into her, its two rings are drawn down to the gap; inside her, to nothing)
  if (near) { for (let k = 0; k < n; k++) { const o = k * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (x < hb[0] - 0.03 || y < hb[1] - 0.03 || z < hb[2] - 0.03 || x > hb[3] + 0.03 || y > hb[4] + 0.03 || z > hb[5] + 0.03) continue;
      const g = bodySD(x, y, z) - STR_HER_M; if (g < R[k]) R[k] = Math.max(0, g); }
    for (let j = 0; j < n - 1; j++) { if (j === kb || (R[j] <= 0 && R[j + 1] <= 0)) continue; const o = j * 3;
      for (const u of SEG_U6) { const x = P[o] + (P[o + 3] - P[o]) * u, y = P[o + 1] + (P[o + 4] - P[o + 1]) * u, z = P[o + 2] + (P[o + 5] - P[o + 2]) * u;
        if (x < hb[0] - 0.03 || y < hb[1] - 0.03 || z < hb[2] - 0.03 || x > hb[3] + 0.03 || y > hb[4] + 0.03 || z > hb[5] + 0.03) continue;
        const g = bodySD(x, y, z) - STR_HER_M; if (g < R[j] + (R[j + 1] - R[j]) * u) { const c = Math.max(0, g); if (R[j] > c) R[j] = c; if (R[j + 1] > c) R[j + 1] = c; } } } }
  if (kb >= 0) { R[kb] = 0; R[kb + 1] = 0; }
}
/* the beads of a rope: on each broken tip (it swells for a moment after the snap, the tip's own blob) and its two drips */
const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bs = new V(), _bY = new V(0, 1, 0);
function rpBeads(s, t, f, list) {
  const n = s.n, P = s.p, kb = s.kb;
  if (kb >= 0) for (const j of [kb, kb + 1]) { if (j <= 0 || j >= n - 1) continue; const r = s.r0 * 0.95; list.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], r, r * 1.3, 0, 1, 0, ...s.col); }
  const D = s.dr, pv = G_DRAW.prev, o = s.off + 6 * n + (n - 1) + 2;
  for (const b of [0, 7]) { if (D[b + 6] < 0 || pv[o + b + 6] < 0) continue; const x = pv[o + b] + (D[b] - pv[o + b]) * f, y = pv[o + b + 1] + (D[b + 1] - pv[o + b + 1]) * f, z = pv[o + b + 2] + (D[b + 2] - pv[o + b + 2]) * f;
    const vx = D[b + 3], vy = D[b + 4], vz = D[b + 5], sp = Math.hypot(vx, vy, vz) || 1, r = s.r0 * 0.8; list.push(x, y, z, r, r * (1 + Math.min(2.5, 0.25 * sp)), vx / sp, vy / sp, vz / sp, ...s.col); }
}
const G_DRAW = { prev: null };
const _strFr = new THREE.Frustum(), _strM = new THREE.Matrix4(), _strSph = new THREE.Sphere();
const _rr = { t: new V(), n: new V(), b: new V() }, _sUp = new V(0, 1, 0), _sX = new V(1, 0, 0);
/* a rope thins away to nothing as the lens comes up to it (drawn only: the simulation is untouched). A lens trailing her down through the
   throat's ring went through its threads and beads at 5-30 cm: the frame washed out pale pink for four frames (25.1-25.2) */
const STR_LENS0 = 0.12, STR_LENS1 = 0.45;
const strLensK = (dx, dy, dz) => sm(STR_LENS0, STR_LENS1, Math.sqrt(dx * dx + dy * dy + dz * dz));
const _sSP = new Float32Array(256), _sSQ = new Float32Array(256), _sTp = new V(), _sRq = new THREE.Quaternion();
/* (round 16 b16s, bold stomach) a 12-node rope drawn straight through its nodes kinked into red zig-zags, lightning across the frame as it
   whipped (59.5-60.0): drawn smoothed (three passes of the 1-2-1 average on the drawn copy s.p, its ends where they are; the simulation untouched),
   its ring frame carried along it (parallel transport) */
const _sOD = new V(), _sOW = new V();
const strOut = (x, y, z) => { _sOD.set(x - STO.x, y - STO.y, z - STO.z); const l = _sOD.length(); if (l < 1e-5) return -1; stoWallAt(_sOD.divideScalar(l), strandNow, _sOW); return l - _sOW.distanceTo(STO); };   // > 0: out past the stomach wall
function strandSmooth(p, n) {
  for (let i = 0; i < n * 3; i++) _sSP[i] = p[i];
  for (let it = 0; it < 3; it++) { for (let i = 0; i < n * 3; i++) _sSQ[i] = _sSP[i];
    for (let k = 1; k < n - 1; k++) for (let c = 0; c < 3; c++) { const o = k * 3 + c; _sSP[o] = 0.25 * _sSQ[o - 3] + 0.5 * _sSQ[o] + 0.25 * _sSQ[o + 3]; } }
  return _sSP;
}
const _f18p = new V();
function writeStrand(s) {
  const Pg = strandMesh.geometry.attributes.position.array, Ng = strandMesh.geometry.attributes.normal.array, n = s.n, R = s.rad, cp = cam.position, thin = s.rope && s.vis;
  let sm3 = !!((s.stoCap || (FIX18 && s.set.startsWith("gut"))) && s.rope && s.vis && n <= 80), p = s.p;   // (fix18: the gullet's webs too: drawn straight through their 8 nodes, with the ring frame turning at each, they read as flat pale zig-zags along the wall, 35-41 s; a smoothed node inside the tube moves toward the chord, off the wall)
  if (sm3 && !s.stoCap && char.visible && BP.t === strandNow) { const q = strandSmooth(p, n);   // (fix18, the gullet's webs: a rope any of whose smoothed nodes would come within 2 cm of her is drawn as the drawn pass left it)
    for (let k = 1; k < n - 1; k++) if (bodySD(q[k * 3], q[k * 3 + 1], q[k * 3 + 2]) - STR_HER_M < R[k] + 0.02) { sm3 = false; break; } }
  if (sm3) { const q = strandSmooth(p, n);   // (a smoothed node that a clenched fold would put through the wall is drawn in toward the chamber's middle, the rope's radius inside it)
    for (let k = 0; k < n; k++) { const o = k * 3; if (s.stoCap && k > 0 && k < n - 1) { const qo = strOut(q[o], q[o + 1], q[o + 2]), mg = s.r0 + 0.004; if (qo > -mg) { const l = Math.hypot(q[o] - STO.x, q[o + 1] - STO.y, q[o + 2] - STO.z), f = Math.max(0, l - qo - mg) / l; q[o] = STO.x + (q[o] - STO.x) * f; q[o + 1] = STO.y + (q[o + 1] - STO.y) * f; q[o + 2] = STO.z + (q[o + 2] - STO.z) * f; } } p[o] = q[o]; p[o + 1] = q[o + 1]; p[o + 2] = q[o + 2]; }
    if (STO22 && s.stoCap) for (const [k, w] of [[0, 1], [n - 1, 1], [1, 0.3], [n - 2, 0.3]]) { const o = k * 3, x = p[o] - STO.x, y = p[o + 1] - STO.y, z = p[o + 2] - STO.z, qo = strOut(p[o], p[o + 1], p[o + 2]);   // (ev19: its roots go on into the wall)
      if (qo < 0.04 && qo > -0.3) { const l = Math.hypot(x, y, z), f = 1 + w * (0.04 - qo) / l; p[o] = STO.x + x * f; p[o + 1] = STO.y + y * f; p[o + 2] = STO.z + z * f; } } }   // (s.p is the drawn copy, rebuilt from the simulation each frame: the beads ride the smoothed thread)
  if (s.f18keep && s.vis && char.visible && BP.t === strandNow) for (let k = 1; k < n - 1; k++) { const o = k * 3; _f18p.set(p[o], p[o + 1], p[o + 2]);   // (fix18: a kept stomach rope does not snap off her
      if (bodyPushOut(_f18p, Math.min(R[k], s.stoCap || R[k]) + STR_HER_M + 0.018)) { p[o] = _f18p.x; p[o + 1] = _f18p.y; p[o + 2] = _f18p.z; } }   //  as it did: where she presses into one, its drawn nodes are set out on her skin)
  for (let k = 0; k < n; k++) {
    const o = k * 3, a = Math.max(0, k - 1) * 3, b = Math.min(n - 1, k + 1) * 3;
    let rad = s.vis ? R[k] * (thin ? strLensK(p[o] - cp.x, p[o + 1] - cp.y, p[o + 2] - cp.z) : 1) : 0;
    if (s.stoCap && rad > s.stoCap) rad = s.stoCap;
    if (STO22 && s.stoCap && sm3) { const e = Math.min(k, n - 1 - k); if (e < 3) rad *= [2.6, 1.7, 1.2][e]; }   // (ev19: and flare where they leave it)
    if (s.f18cut && s.kb >= 0) rad *= 1 - sm(0.05, 0.45, strandNow - s.st[1] / RP_HZ);   // (fix18: a cardia rope she snaps melts back into the lip over 0.4 s: its halves stood out of the wall round her as pale sticks, 52-55.5)
    if (FIX18 && MAW_LO && s.i === 127 && s.set === "gut80") rad *= 1 - sm(39.55, 39.85, strandNow) * (1 - sm(41.93, 42.23, strandNow));   // (fix18: the choke shots (39.7-42.08): this web hangs across the lens beside her face as a pale bar; faded out over 0.3 s about each cut)   // (round 17, bold stomach: slack ropes thickened at constant volume into fat flesh-red pillars round her, a forest of spikes: kept threads)
    _rr.t.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]); if (_rr.t.lengthSq() < 1e-12) _rr.t.set(0, 1, 0); _rr.t.normalize();
    if (sm3 && k > 0) { _rr.n.applyQuaternion(_sRq.setFromUnitVectors(_sTp, _rr.t)).addScaledVector(_rr.t, -_rr.n.dot(_rr.t)); if (_rr.n.lengthSq() < 1e-8) _rr.n.crossVectors(_rr.t, Math.abs(_rr.t.y) > 0.9 ? _sX : _sUp); _rr.n.normalize(); }
    else _rr.n.crossVectors(_rr.t, Math.abs(_rr.t.y) > 0.9 ? _sX : _sUp).normalize();
    _rr.b.crossVectors(_rr.t, _rr.n); _sTp.copy(_rr.t);
    for (let j = 0; j < STR_S; j++) { const ph = (j / STR_S) * Math.PI * 2, cx = Math.cos(ph), cy = Math.sin(ph), vi = (s.v0 + k * STR_S + j) * 3;
      const nx = _rr.n.x * cx + _rr.b.x * cy, ny = _rr.n.y * cx + _rr.b.y * cy, nz = _rr.n.z * cx + _rr.b.z * cy;
      Pg[vi] = p[o] + nx * rad; Pg[vi + 1] = p[o + 1] + ny * rad; Pg[vi + 2] = p[o + 2] + nz * rad; Ng[vi] = nx; Ng[vi + 1] = ny; Ng[vi + 2] = nz; }
  }
}
function updateStrands(t) {
  strandNow = t; if (!strandMesh) { buildStrands(); setTimeout(rpPrewarm, 400); }
  const t0 = performance.now();
  pitGroup.updateMatrixWorld(true); throatRing.updateMatrixWorld(true); cardiaRing.updateMatrixWorld(true); stomach.updateMatrixWorld(true);
  const seek = strandLastT === null || t < strandLastT - 1e-6 || t - strandLastT > 0.25, dT = seek ? 0 : t - strandLastT; strandLastT = t;
  const steps = seek ? 0 : Math.min(12, Math.round(dT / STR_DT)), dt = steps ? dT / steps : 0;
  const beads = [];
  // the maw's strands
  for (const s of strands) { if (s.rope) continue;
    const vis = SETS[s.set](t);
    if (!vis) { if (s.vis || seek) { s.vis = false; writeStrand(s); } s.wasVis = false; continue; }
    s.vis = true; updateMawStrand(s, t, seek, steps, dt); s.wasVis = true; writeStrand(s);
    if (s.broken) for (const j of [STR_H - 1, STR_H]) { const r = s.r0 * 1.1; beads.push(s.p[j * 3], s.p[j * 3 + 1], s.p[j * 3 + 2], r, r * 1.3, 0, 1, 0, ...s.col); }
  }
  // the ropes, group by group (the lens's view as it is now, a little wider: what it cannot see is not drawn)
  cam.updateMatrixWorld(); _strM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _strFr.setFromProjectionMatrix(_strM);
  for (const pl of _strFr.planes) pl.constant += 0.35;
  const x = t * RP_HZ, kA = Math.floor(x + 1e-9), f = x - kA; let simMs = 0;
  for (const G of RG) {
    const on = G.list.some((s) => SETS[s.set](t)) && t >= G.t0 && t <= G.t1;
    if (!on) { for (const s of G.list) if (s.vis || seek) { s.vis = false; writeStrand(s); } continue; }
    const ts = performance.now(); rpAdvance(G, kA + 1); simMs += performance.now() - ts; G_DRAW.prev = G.prev; const ff = kA + 1 > G.k1 || kA < G.k0 ? 1 : f;
    for (const s of G.list) {
      let vis = SETS[s.set](t);
      if (vis) { s.A(_sa); s.B(_sb); const cp = cam.position;
        if (s.f18hide) vis = false;   // (fix18: see buildStrands)
        else if (s.set.startsWith("gut") && (_sa.distanceTo(cp) < 0.5 || _sb.distanceTo(cp) < 0.5)) vis = false;   // the labyrinth's webs: none across the lens
        // (the drawn pass is the strands' main cost: a rope the lens cannot see (outside the view, with a margin for its sag and the shake
        //  that comes after this pass) is not drawn this frame. The simulation above is untouched, so this is seek-safe)
        else { _sp.copy(_sa).add(_sb).multiplyScalar(0.5); _strSph.center.copy(_sp); _strSph.radius = 0.5 * _sa.distanceTo(_sb) + 0.45; if (!_strFr.intersectsSphere(_strSph)) vis = false;
          s.lod = _sp.distanceTo(cp) > 2.2 ? 1 : 0; } }
      if (!vis) { if (s.vis || seek) { s.vis = false; writeStrand(s); } continue; }
      s.vis = true; rpDraw(G, s, ff, t); writeStrand(s); if (!s.f18keep && !s.f18cut) rpBeads(s, t, ff, beads);
    }
  }
  strandMesh.geometry.attributes.position.needsUpdate = true; strandMesh.geometry.attributes.normal.needsUpdate = true;
  const nb = Math.min(beadMesh.instanceMatrix.count, beads.length / 11);
  { const cp = cam.position; for (let o = 0; o < beads.length; o += 11) { const k = strLensK(beads[o] - cp.x, beads[o + 1] - cp.y, beads[o + 2] - cp.z); beads[o + 3] *= k; beads[o + 4] *= k; } }   // (the beads thin with their ropes near the lens)
  for (let i = 0; i < nb; i++) { const o = i * 11; beadMesh.instanceColor.setXYZ(i, beads[o + 8], beads[o + 9], beads[o + 10]); _bq.setFromUnitVectors(_bY, _sp.set(beads[o + 5], beads[o + 6], beads[o + 7])); _bm.compose(_sa.set(beads[o], beads[o + 1], beads[o + 2]), _bq, _bs.set(beads[o + 3], beads[o + 4], beads[o + 3])); beadMesh.setMatrixAt(i, _bm); }
  beadMesh.count = nb; beadMesh.instanceMatrix.needsUpdate = true; beadMesh.instanceColor.needsUpdate = true;
  RPS.ms = performance.now() - t0; RPS.simMs = simMs;
}
window.__strands = { RG, RPS, BT, strands };
