/* ---------- round 13 (session "sto13w"): the rolling stomach: the wave timeline and the squeeze it puts on her ----------
   The shared interface between the wall (12a stoPass, 12d acid, 03/17 audio; session "wall") and her (10b pose, 12c tentacles, 14
   camera; session "her"). All of it is a pure function of scene time: seek-safe.
   * STOWAVE: localStorage `snaptrap-stowave` = "waves" (default) | "classic" (exactly v34.4's stomach). Page button "Stomach: waves/classic".
   * The chamber's long axis: a straight line through the chamber from its cardia end (STO_AX.A, s = 0: the +away pole, the fundus beside
     the second mouth; the neck itself, top centre, sits at s ~ 0.48) to its far, pyloric end (STO_AX.B, s = 1: the -away pole, where her
     head lies from the clench on). Rings are planes across it, so a ring at s rolls from +away to -away: over her feet, legs, hips, chest
     and head in that order when she lies feet toward +away. stoAxisS(p) maps a world point to s (unclamped: < 0 / > 1 past the poles);
     stoAxisPt(s, out) the point on the axis at s; STO_AX.d the unit direction A -> B, STO_AX.L its length (m).
   * stoWave(t): what the wall is doing at scene time t (one shared object, memoised on t; do not keep it across calls or write to it):
       rings      [{ s, width, depth }]: each travelling ring's middle along the axis, its half-width (in s), its squeeze 0..1; only
                  the live ones (depth > 0), at most STOW_MAXR, ordered from the oldest
       exitShut   0..1 how clamped the far (pyloric) end is
       crush      0..1 how hard she is being compressed against the closed exit
       retro      0..1 the spit-back pulse (she is blasted back toward the cardia)
       churn      0..1 the rolling between the waves; churnAngle (rad) the roll so far (its exact integral: pure in t)
       clamp      0..1 the whole-chamber finale clamp
     In classic (STOWAVE false) everything is 0 and rings is empty.
   * stoSqueezeAt(t, p): the squeeze at a world point, 0 (rest) .. 1 (the wall closed onto her). The wall closes by it, and her pose pins a
     body part at p by it. Rings (by s), the crush (toward the far end), the clamp (everywhere); the churn adds a little.
   Times: every beat is keyed with tsto(T_X, d) (d in classic seconds), so both paces keep the same order; slow pace stretches it. */
/* r19 (sto19): localStorage `snaptrap-sto19` = on (default) | off (exactly v40.74's stomach wall). On: the display despike covers the whole
   chamber below the neck every frame (it ran only on a band of rows round her clamp and the lens, re-picked each frame: a row dropping in
   or out of it moved its vertex up to 0.45 m in one frame, 77.2-77.3, 84); no strain tremor on the wall at the peak of the clench (a
   13 Hz shiver: trembling is banned); the flesh lets go slowly (a muscle relaxing, STO19_WOUT) though it still closes at STO_FW; its
   slow swells roll along the chamber as bands of contraction (STO19_BK bands a length, STO19_BW rad/s, STO19_BA deep) in place of the
   whole chamber breathing in and out. */
const STO19 = (() => { try { return localStorage.getItem("snaptrap-sto19") !== "off"; } catch (e) { return true; } })();
const STO19_CL = (() => { try { return localStorage.getItem("snaptrap-sto19-clench") === "on"; } catch (e) { return false; } })();   // (sto19, #18, opt-in until it gates: the clench's hold and press: the wall closes on her from behind and the flanks, never across the lens)
const STO19_BANDS = (() => { try { return localStorage.getItem("snaptrap-sto19-bands") !== "off"; } catch (e) { return true; } })();   // (localStorage snaptrap-sto19-bands = on (default) | off: the rolling bands alone, under sto19)
const STO19_CK = STO19 && (() => { try { return localStorage.getItem("snaptrap-sto19-clock") !== "off"; } catch (e) { return true; } })();   // (sto19: the chamber's sways on the story clock)
const STO19_PX = STO19_CK ? FILM_INSERTS.reduce((m, r) => m + (r.on && !r.clock && r.len > 0 ? r.len : 0), 0) : 0;   // (every insert the T_ anchors carry: the feeler taunt, the peri folds)
const sto19T = (t) => STO19_CK ? evT(t) - STO19_PX : t;   // (the story clock for the chamber's sways: the beats glided over, the anchor-carried inserts out)
const STO19_LP = (() => { try { return localStorage.getItem("snaptrap-sto19-lp") !== "off"; } catch (e) { return true; } })(), STO19_TAU = 0.06, STO19_VO = 0.6, STO19_VC = 4, STO19_TSH = 0.05, STO19_TW = 0.45, STO19_TAGE = 0.25, STO19_TVS = 2, STO19_TWL = 0.08, STO19_SR0 = 0.12, STO19_SR1 = 0.3, STO19_SRE = 0.3, STO19_SRD = 3.5, STO19_LK = 1.2, STO19_LKF = 0.5, STO19_SGM = 0.1, STO19_HR = 0.22, STO19_TPB = 0.15, STO19_TPP = 0.08;   // (the press is off on a bearing where a tentacle's sheath comes within STO19_TPB of the wall)
const STO19_PK = (() => { try { return localStorage.getItem("snaptrap-sto19-press") === "off" ? 0 : 1; } catch (e) { return 1; } })(), STO19_PM = 0.035, STO19_PN = 0.15, STO19_PF = 0.5;   // (closing no faster than STO19_VC: heavy muscle, and a tentacle that comes into view is sheathed before the wall reaches it)
/* (sto19, issue 18) the clench's hold: from the clench to the dark, every slice of the chamber she lies in closes onto her outline (her
   proxy + STW_GAP, the tentacles on her tented over as ever) in each squeeze of the crushing waves her pose curls to (10b stoPulse at
   her middle), and stands only STO19_HOFF further off between them: it never lets her go. Only rings and a
   0.46 s crush ever reached her before: the wall stood 128 mm off her trunk in a squeeze, 77 mm between */
const STO19_HOFF = 0.06, STO19_FK = 0.45, _s19h = [0, 0];
function sto19Hold(t) { if (!STO19 || !STOWAVE || !STO19_CL) return 0;   // the hold's weight 0..1 (sto19HoldP: in each squeeze 1, between 0)
  return sst((t - tsto(T_CLENCH, 0.05)) / Math.max(0.2, tsto(T_CLENCH, 0.75) - tsto(T_CLENCH, 0.05))) * (1 - sst((t - T_STILL) / Math.max(0.3, T_BLACK - T_STILL))); }
const sto19HoldP = (t) => stoPulse(t, 0.5);
/* (sto19, for 12c and the pose) the clench's squeeze on the wall now, 0..1: the hold's weight times the squeeze it is in (0 between squeezes, before
   the clench, after the dark, and with snaptrap-sto19-clench off). Read it rather than copying the timing, so a retime stays in step */
function stoClenchSq(t) { const h = sto19Hold(t); return h > 0 ? h * sto19HoldP(t) : 0; }
const STO19_WOUT = 13, STO19_EYEK = 2.5, STO19_BK = 1.3, STO19_BW = 1.25, STO19_BA = 0.05;
const STOWAVE = (() => { try { return localStorage.getItem("snaptrap-stowave") !== "classic"; } catch (e) { return true; } })();
const STO_AX = (() => { const ky = STO_R.y / 1.05, A = STO.clone().addScaledVector(away, 1.2 * STO_KH).add(new V(0, 0.1 * ky, 0)), B = STO.clone().addScaledVector(away, -1.3 * STO_KH).add(new V(0, -0.18 * ky, 0));   // (scaled with the chamber: 01 STO_BIG)
  const d = B.clone().sub(A), L = d.length(); d.multiplyScalar(1 / L); return { A, B, d, L }; })();
const stoAxisS = (p) => ((p.x - STO_AX.A.x) * STO_AX.d.x + (p.y - STO_AX.A.y) * STO_AX.d.y + (p.z - STO_AX.A.z) * STO_AX.d.z) / STO_AX.L;
const stoAxisPt = (s, out) => out.copy(STO_AX.A).addScaledVector(STO_AX.d, s * STO_AX.L);
/* the rings: [anchor, d0 (classic s), anchor, d1, depth, half-width (s), stall]: it forms at the cardia end (s STOW_S0) as it starts, rolls
   on to STOW_S1 by its end and dissolves there; `stall` (0..1, or 0 for none) holds it at that s while she is crushed against the exit */
const STOW_S0 = -0.1, STOW_S1 = 1.08, STOW_MAXR = 4;
const STOW_RINGS = [
  [T_SPLASH, 0.15, T_POUND, 0.6, 0.5, 0.13, 0],       // 1: a first slow ring rolls over her: a warning
  [T_POUND, 0.3, T_POUND, 1.35, 0.7, 0.12, 0],         // 2, 3: tighter; the pounding rides on them
  [T_POUND, 0.95, T_STAB, 0.3, 0.85, 0.11, 0],
  [T_CLENCH, -0.1, T_CLENCH, 1.25, 1.0, 0.12, 0.62],    // 4: the big one: drives her into the shut exit, stalls there (the crush), she is spat back through it
  [T_FLOOD, -0.1, T_FLOOD, 0.62, 0.95, 0.12, 0],       // 5: the next one, already coming
];
/* the crush and the spit-back on ring 4: [crush on, full, off] and the retro pulse [start, peak, end], classic s after T_CLENCH */
const STOW_CR = [0.4, 0.58, 0.86], STOW_RE = [0.84, 0.92, 1.12];
const _sw = { t: null, rings: Array.from({ length: STOW_MAXR }, () => ({ s: 0, width: 0.1, depth: 0 })), live: [], exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const STOW_OUT = { rings: _sw.live, exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const stowT = (T, d) => evK(tsto(T, d));   // (round 19: the wave runs on evW, its beats with the added beats taken out: ring 4 straddles it)
const _swT = STOW_RINGS.map((r) => [stowT(r[0], r[1]), stowT(r[2], r[3])]);
const stowRise = (t, a, b) => sst((t - a) / Math.max(1e-4, b - a));
/* the churn's envelope and its rate (rad/s), and the exact integral of the rate (sst ramps: their integral in closed form) */
const STOW_CH = [stowT(T_STAB, 0.45), stowT(T_STAB, 0.95), stowT(T_CLENCH, -0.55), stowT(T_CLENCH, -0.1)], STOW_CHW = 1.05;
const sstInt = (u) => { u = clamp(u, 0, 1); return u * u * u * u * (u * (u - 3) + 2.5); };   // the integral of sst from 0 to u (u^6 - 3u^5 + 2.5u^4)
function stowChurnAngle(t) { const [a, b, c, d] = STOW_CH; if (t <= a) return 0;
  let I = (b - a) * sstInt((t - a) / (b - a));                                 // ramp up
  if (t > b) I += Math.min(t, c) - b;                                           // full
  if (t > c) I += (d - c) * ((Math.min(t, d) - c) / (d - c) - sstInt((t - c) / (d - c)));   // ramp down
  return STOW_CHW * I; }
function stoWave(t) {
  if (_sw.t === t) return STOW_OUT; _sw.t = t; t = evW(t);
  const O = STOW_OUT, L = _sw.live; L.length = 0;
  O.exitShut = O.crush = O.retro = O.churn = O.churnAngle = O.clamp = 0;
  if (!STOWAVE) return O;
  const c0 = T_CLENCH, cr = stowRise(t, stowT(c0, STOW_CR[0]), stowT(c0, STOW_CR[1])) * (1 - stowRise(t, stowT(c0, STOW_CR[2] - 0.04), stowT(c0, STOW_CR[2] + 0.04)));
  const re = stowRise(t, stowT(c0, STOW_RE[0]), stowT(c0, STOW_RE[1])) * (1 - stowRise(t, stowT(c0, STOW_RE[1]), stowT(c0, STOW_RE[2])));
  O.crush = cr; O.retro = re;
  for (let k = 0; k < STOW_RINGS.length && L.length < STOW_MAXR; k++) { const R = STOW_RINGS[k], [a, b] = _swT[k]; if (t <= a || t >= b) continue;
    const u = (t - a) / (b - a); let depth = R[4] * sst(u / 0.16) * (1 - sst((u - 0.86) / 0.14)), s;
    if (R[6] > 0) {                                                             // the drive: rolls to the stall by the crush, holds, then on past once she is spat back
      const tS = stowT(c0, STOW_CR[1]), tG = stowT(c0, STOW_RE[1]), sA = clamp((t - a) / (tS - a), 0, 1), sB = clamp((t - tG) / (b - tG), 0, 1);
      s = t < tS ? lerp(STOW_S0, R[6], 0.35 * sA + 0.65 * sst(sA)) : t < tG ? R[6] : lerp(R[6], STOW_S1, sst(sB));
      depth *= 1 - 0.55 * re;                                                   // (it gives as the pressure blasts her back through it)
    } else s = lerp(STOW_S0, STOW_S1, 0.6 * u + 0.4 * u * u * (3 - 2 * u));
    if (depth <= 1e-4) continue;
    const g = _sw.rings[L.length]; g.s = s; g.width = R[5]; g.depth = depth; L.push(g); }
  O.exitShut = stowRise(t, stowT(c0, -0.35), stowT(c0, 0.25)) * (1 - 0.4 * stowRise(t, stowT(T_FLOOD, 0.1), stowT(T_FLOOD, 0.4)));
  O.churn = stowRise(t, STOW_CH[0], STOW_CH[1]) * (1 - stowRise(t, STOW_CH[2], STOW_CH[3]));
  O.churnAngle = stowChurnAngle(t);
  O.clamp = stowRise(t, stowT(T_FLOOD, 0.35), stowT(T_RISE, 0.3)) * (1 - 0.35 * stowRise(t, stowT(T_STILL, 0.3), stowT(T_BLACK, -0.1)));
  if (LATER22 && _sw.t >= T_EPI) O.clamp *= LATER_CLAMP;
  O.exitShut = Math.max(O.exitShut, O.clamp);
  return O;
}
/* one ring's squeeze at axis place s: a flat top a third of its half-width, a smootherstep shoulder over the rest */
const stowRingProf = (s, g) => { const a = Math.abs(s - g.s) / g.width; return a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67); };
function stoSqueezeAt(t, p) {
  if (!STOWAVE) return 0;
  const W = stoWave(t), s = stoAxisS(p); let q = 0;
  for (const g of W.rings) { const v = g.depth * stowRingProf(s, g); if (v > q) q = v; }
  q = Math.max(q, W.crush * sst((s - 0.35) / 0.4), W.clamp, 0.18 * W.churn);
  return q > 1 ? 1 : q;
}
/* ---------- the wall (12a stoPass calls stoWaveApply in place of 12a3's rings when STOWAVE) ----------
   One continuous wall: stoPass's wrap (a separate drape round her trunk and thighs, which read as a second shell in the X-ray section) is
   off; the squeeze comes only from here, on the wall as stoPass left it, before the flesh's spring. Each wall point moves only within its
   own slice across the axis (its s is kept), in toward the slice's centre along its own bearing: per slice the wall stays a closed curve
   round the centre (a radial graph), and slices never cross, so however deep a ring closes, the wall cannot fold through itself.
   Where she is in a slice its centre is on her (her proxy's middle there) and the target is her outline as seen from it (bodyRayExit, +
   STW_GAP), tented across bearings and along the axis so a limb is a tent, never a spike: the ring closes onto her all round, whatever
   part of her it is over. Elsewhere a ring closes to STW_RMIN round the axis: a waist. The exit (the far pole) puckers shut by exitShut.
   Not below the acid (the floor and the pool's rim stay), not the neck's rows, never across the lens. */
/* (sto19 r20, user: "the stomach doesn't seem to have waves at all") the churn that never stops: from the fall to the end, slow muscular
   waves travel the wall from the cardia end to the far end (STO19_PWL in s apart: 2-3 on the wall at once, STO19_PT s each, STO19_PA deep at
   a crest, a little uneven round the wall), over a slower whole-chamber squeeze and relax (STO19_PSQ every STO19_PST s), half as strong
   again round the clench. Inward only, never past her outline or a tentacle's sheath (the wall's own target, tg), not below the acid, never
   near the lens. Pure in t: seek-safe. localStorage `snaptrap-sto19-peri` = on (default) | off (exactly the wall before it) */
const STO19_PERI = (() => { try { return localStorage.getItem("snaptrap-sto19-peri") !== "off"; } catch (e) { return true; } })() && STO19;
const STO19_PWL = 0.42, STO19_PT = 3.6, STO19_PA = 0.12, STO19_PSQ = 0.05, STO19_PST = 11, STO19_POUT = 0.3, STO19_POM = 0.05;   // (POUT: between crests the wall gives outward, up to STO19_POM: it moves even where it is clamped onto her)
function stoPeriEnv(t) { if (!STO19_PERI || !STOWAVE) return 0; return sm(T_FALL - 7, T_FALL - 3, t) * (1 + 0.5 * sm(T_CLENCH - 2, T_CLENCH, t) * (1 - sm(T_STILL, T_BLACK, t))); }
/* the crest at axis place s (0..1) and the depth in (m) at s and bearing ang: smooth in both, low-frequency in t (no jitter) */
const stoPeriCrest = (t, s) => { const c = 0.5 + 0.5 * Math.cos(2 * Math.PI * (s / STO19_PWL - t / STO19_PT)); return c * c * sm(-0.12, 0.08, s) * (1 - sm(0.95, 1.12, s)); };
function stoPeriAt(t, s, ang) { const e = stoPeriEnv(t); if (e <= 0) return 0;
  return e * (STO19_PA * (stoPeriCrest(t, s) - STO19_POUT * sm(-0.12, 0.08, s) * (1 - sm(0.95, 1.12, s))) * (0.72 + 0.28 * Math.cos(ang - 0.35 * t)) + STO19_PSQ * (0.5 - 0.5 * Math.cos(2 * Math.PI * t / STO19_PST)) * sm(-0.1, 0.15, s) * (1 - sm(0.9, 1.1, s))); }
const STW_DS = 0.025, STW_SA = -0.2, STW_NS = Math.round(1.45 / STW_DS) + 1, STW_NA = 48, STW_GAP = STO_LO ? 0.06 : 0.05, STW_RMIN = 0.2, STW_FALL = 0.055, STW_SLOPE = 0.045, STW_ROLL = 2.4;
const STW_RH = new Float32Array(STW_NS * STW_NA), STW_TMP = new Float32Array(STW_NS * STW_NA), STW_C = new Float32Array(STW_NS * 3), STW_CW = new Float32Array(STW_NS * 4), STW_Q = new Float32Array(STW_NS), STW_PR = new Float32Array(STW_NS);
const STW_E1 = new V(0, 1, 0).addScaledVector(STO_AX.d, -STO_AX.d.y).normalize(), STW_E2 = new V().crossVectors(STO_AX.d, STW_E1).normalize();
const STW = { t: null, her: false, n: 0, tl: null, dt: 0, ry: 0, pH: 0, same: false, lin: null, lp: null };
const STW_RT = new Float32Array(STW_NS * STW_NA), STW_RAW = new Float32Array(STW_NS * STW_NA), STW_RH0 = new Float32Array(STW_NS * STW_NA);   // (sto19: the tentacles' sheaths alone, per slice and bearing: the hold's low-passed depth never goes inside one)
let STW_HD = null, STW_PD = null; const STW_TON = new Map(), STW_TIP = new Map(), STW_LASH = new Map(), STW_RPV = new Map();   // (sto19: when each tentacle came on: one just come into view is given a wide berth, STO19_TW for STO19_TAGE s)                                   // (sto19: the hold's low-passed depth in, per wall point; -1 none yet)
/* (sto19) the tentacles' rings as last drawn, as spheres (radius + STO19_TPB, wider for one just come on), hashed on a 0.2 m grid: the press keeps out of them */
const stwTS = { n: 0, P: new Float32Array(4 * 4096), G: new Map(), H: 0.2,
  clear() { this.n = 0; this.G.clear(); },
  key(i, j, k) { return ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512); },
  add(x, y, z, r) { if (this.n >= 4096) return; const o = this.n * 4; this.P[o] = x; this.P[o + 1] = y; this.P[o + 2] = z; this.P[o + 3] = r;
    const H = this.H, i0 = Math.floor((x - r) / H), i1 = Math.floor((x + r) / H), j0 = Math.floor((y - r) / H), j1 = Math.floor((y + r) / H), k0 = Math.floor((z - r) / H), k1 = Math.floor((z + r) / H);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const K = this.key(i, j, k); let L = this.G.get(K); if (!L) this.G.set(K, L = []); L.push(this.n); }
    this.n++; },
  hit(x, y, z) { const L = this.G.get(this.key(Math.floor(x / this.H), Math.floor(y / this.H), Math.floor(z / this.H))); if (!L) return false;
    for (const q of L) { const o = q * 4, dx = x - this.P[o], dy = y - this.P[o + 1], dz = z - this.P[o + 2], r = this.P[o + 3]; if (dx * dx + dy * dy + dz * dz < r * r) return true; } return false; } };
/* (sto19) the sight lines from the lens (cam) to her trunk and to her face, as cones STO19_SR0 wide at the lens to STO19_SR1 at her:
   stwSightPen is how far a point is inside either, or inside STO19_LK of the lens (> 0 inside); the hold and the press may not take the wall further into them */
const _s19S = { c: new V(), a: [new V(), new V()], d: [new V(), new V()], L: [1, 1], lk: 1, r: new V(), u: new V(), f: new V(), tx: 1, ty: 1, zh: 0 };
function stwSightSet() { const S = _s19S; S.c.copy(cam.position); let w = 0; S.a[0].set(0, 0, 0);
  for (let i = 0; i < 5; i++) { const o = i * 3, r2 = BP.r[i] * BP.r[i]; S.a[0].x += (BP.a[o] + BP.b[o]) * 0.5 * r2; S.a[0].y += (BP.a[o + 1] + BP.b[o + 1]) * 0.5 * r2; S.a[0].z += (BP.a[o + 2] + BP.b[o + 2]) * 0.5 * r2; w += r2; }
  S.a[0].multiplyScalar(1 / w); R.head.getWorldPosition(S.a[1]);
  for (let k = 0; k < 2; k++) { S.d[k].copy(S.a[k]).sub(S.c); S.L[k] = S.d[k].length() || 1e-6; S.d[k].multiplyScalar(1 / S.L[k]); } S.lk = Math.min(STO19_LK, STO19_LKF * S.L[0]);
  cam.updateMatrixWorld(); const e = cam.matrixWorld.elements; S.r.set(e[0], e[1], e[2]).normalize(); S.u.set(e[4], e[5], e[6]).normalize(); S.f.set(-e[8], -e[9], -e[10]).normalize();
  const ty = Math.tan((cam.fov || 60) * Math.PI / 360) * 1.1; S.ty = ty; S.tx = ty * (cam.aspect || 1.6);
  S.zh = Math.max(0, Math.min(S.d[0].dot(S.f) * S.L[0], S.d[1].dot(S.f) * S.L[1])); return true; }
/* (sto19, #18 round 20) the ray press: qa could not tell the clench on from off on the film lens, because the wall it pressed lay 20-50 cm
   BEHIND her outline as the lens sees it (her rim, seen from a lens 0.4-0.9 m off, is her flanks and back). So in each squeeze a wall point just
   outside her silhouette slides along its own ray from the lens, forward to her rim's depth: the wall wraps up round her outline. Along its ray a
   point keeps its place on screen, so it can never come over her (by construction, not by a guard). Her silhouette is her proxy's 35 capsules
   seen from the lens (camera space, once a frame); a point that sees one of them (inside a silhouette) never moves */
const STO19_RAY = (() => { try { return localStorage.getItem("snaptrap-sto19-ray") !== "off"; } catch (e) { return true; } })();
const STO19_RB = 0.6, STO19_RZ = 0.012, STO19_RZB = 0.03, STO19_RS0 = 0.015, STO19_RG = 0, STO19_RCT = 0.15, STO19_RXM = 0.02, STO19_RLP = 0.12, STO19_RTC = 0.22, STO19_RTO = 0.4, STO19_RBD = 0.014;
const _s19C = { ax: new Float32Array(64), ay: new Float32Array(64), az: new Float32Array(64), bx: new Float32Array(64), by: new Float32Array(64), bz: new Float32Array(64), cut: true, tc: -1e9, pc: new V(), pf: new V() };
let STW_RY = null, STW_RD = null; const _s19T = new V();
/* her parts outside her proxy (ears, tail, braids, hair, coat and bandana tails; the hat and the pack), as a fixed small set of spheres picked once
   from her drawn meshes: per bone of those chains a sphere at the bone as wide as the vertices it carries reach, and up to 3 of those vertices
   (spread out) skinned each frame (SkinnedMesh.boneTransform: ~100 points, no skinning of her whole mesh); for the hat and the pack 8 vertices each.
   The ray press keeps off them along its whole path (it slid the wall through her ears and tail: clip_check) */
const _s19O = { built: false, n: 0, src: [], p: new Float32Array(3 * 320), r: new Float32Array(320), box: new Float32Array(6), fr: 0 }, _s19Q = new V(), _s19Q2 = new V();
function stwOutlineBuild() { const O = _s19O; O.built = true; if (typeof R === "undefined" || !R.meshes) return;
  const set = new Set(), addB = (o) => { if (!o) return; if (Array.isArray(o)) { o.forEach(addB); return; } if (o.isObject3D) o.traverse((b) => { if (b.isBone) set.add(b); }); };
  addB(R.ears); addB(R.tail); addB(R.braids); addB(R.hair); addB(R.coatF); addB(R.coatB); addB(R.bandanaTails);
  const KB = new Map(); if (R.head && R.head.isBone) { R.head.traverse((b) => { if (b.isBone && !set.has(b)) { set.add(b); KB.set(b, b === R.head ? 18 : 6); } }); }   // (her face: nose, jaw, chin and brows stand off her head capsule: 18 samples, spread)
  const per = new Map(), bpos = new Map();
  for (const m of R.meshes) { if (!m.isSkinnedMesh || !m.skeleton) continue; const g = m.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight; if (!SI || !SW) continue;
    const B = m.skeleton.bones, BI = m.skeleton.boneInverses;
    for (let v = 0; v < P.count; v++) { let jb = 0, wb = -1; for (let c = 0; c < 4; c++) { const w = SW.array[v * 4 + c]; if (w > wb) { wb = w; jb = SI.array[v * 4 + c]; } }
      const bone = B[jb]; if (!bone || !set.has(bone) || wb < 0.5) continue;
      _s19Q.fromBufferAttribute(P, v).applyMatrix4(m.bindMatrix); let bp = bpos.get(BI[jb]); if (!bp) bpos.set(BI[jb], (bp = new V().setFromMatrixPosition(new THREE.Matrix4().copy(BI[jb]).invert()))); _s19Q2.copy(bp);
      const d = _s19Q.distanceTo(_s19Q2); let e = per.get(bone); if (!e) per.set(bone, (e = { r: 0, c: [] })); if (d > e.r) e.r = d; e.c.push([d, m, v, _s19Q.x, _s19Q.y, _s19Q.z]); } }
  for (const [bone, e] of per) { if (O.src.length >= 300) break; O.src.push({ b: bone, r: bone === R.head ? 0.8 * e.r : Math.min(0.14, e.r + 0.01) });   // (her head: a sphere most of its reach, the samples for her nose and chin)
    e.c.sort((a, b) => b[0] - a[0]); const K = KB.get(bone) || 3, pick = [];
    if (K <= 3) { for (const c of e.c) { if (pick.length >= K) break; if (pick.every((q) => Math.hypot(q[3] - c[3], q[4] - c[4], q[5] - c[5]) > 0.025)) pick.push(c); } }
    else { const far = e.c.slice(0, Math.max(K, (e.c.length * 0.35) | 0)); pick.push(far[0]);   // (farthest-point over the outer third: spread over her face)
      while (pick.length < K) { let bc = null, bd = -1; for (const c of far) { let dm = 1e9; for (const q of pick) dm = Math.min(dm, Math.hypot(q[3] - c[3], q[4] - c[4], q[5] - c[5])); if (dm > bd) { bd = dm; bc = c; } } if (!bc || bd < 0.01) break; pick.push(bc); } }
    for (const c of pick) O.src.push({ m: c[1], v: c[2], r: 0.03 }); }
  const rig = (o) => { if (!o) return; o.traverse((m) => { if (!m.isMesh || m.isSkinnedMesh) return; const P = m.geometry.attributes.position; if (!P || !P.count) return; const pk = [0];
    for (let k = 1; k < 8 && k < P.count; k++) { let bv = 0, bd = -1; for (let v = 0; v < P.count; v += Math.max(1, (P.count / 400) | 0)) { _s19Q.fromBufferAttribute(P, v); let dm = 1e9; for (const q of pk) dm = Math.min(dm, _s19Q.distanceToSquared(_s19Q2.fromBufferAttribute(P, q))); if (dm > bd) { bd = dm; bv = v; } } pk.push(bv); }
    for (const v of pk) if (O.src.length < 320) O.src.push({ m, v, r: 0.04, rigid: true }); }); };
  rig(R.hat); rig(R.pack); }
function stwOutlineSet() { const O = _s19O; if (!O.built) stwOutlineBuild(); if (PHONE.lite && (O.fr++ & 1) && O.n) return;   // (on a phone every other frame)
  if (typeof char !== "undefined") char.updateMatrixWorld(true); const bx = O.box; bx[0] = bx[1] = bx[2] = 1e9; bx[3] = bx[4] = bx[5] = -1e9; let n = 0;
  for (const e of O.src) { if (e.b) _s19Q.setFromMatrixPosition(e.b.matrixWorld); else if (e.rigid) { if (!e.m.visible) continue; _s19Q.fromBufferAttribute(e.m.geometry.attributes.position, e.v).applyMatrix4(e.m.matrixWorld); }
    else { e.m.boneTransform(e.v, _s19Q); _s19Q.applyMatrix4(e.m.matrixWorld); }
    O.p[n * 3] = _s19Q.x; O.p[n * 3 + 1] = _s19Q.y; O.p[n * 3 + 2] = _s19Q.z; O.r[n] = e.r; n++;
    bx[0] = Math.min(bx[0], _s19Q.x - e.r); bx[1] = Math.min(bx[1], _s19Q.y - e.r); bx[2] = Math.min(bx[2], _s19Q.z - e.r); bx[3] = Math.max(bx[3], _s19Q.x + e.r); bx[4] = Math.max(bx[4], _s19Q.y + e.r); bx[5] = Math.max(bx[5], _s19Q.z + e.r); }
  O.n = n; }
function stwExtraHit(x, y, z) { const O = _s19O, b = O.box, m = STO19_RXM; if (x < b[0] - m || y < b[1] - m || z < b[2] - m || x > b[3] + m || y > b[4] + m || z > b[5] + m) return false;
  for (let k = 0; k < O.n; k++) { const dx = x - O.p[k * 3], dy = y - O.p[k * 3 + 1], dz = z - O.p[k * 3 + 2], r = O.r[k] + m; if (dx * dx + dy * dy + dz * dz < r * r) return true; } return false; }
function stwExtraSeg(x, y, z, ex, ey, ez) { const O = _s19O, b = O.box, m = STO19_RXM;   // (the move's segment against her outline spheres, exactly)
  if (Math.max(x, x + ex) < b[0] - m || Math.max(y, y + ey) < b[1] - m || Math.max(z, z + ez) < b[2] - m || Math.min(x, x + ex) > b[3] + m || Math.min(y, y + ey) > b[4] + m || Math.min(z, z + ez) > b[5] + m) return false;
  const ll = ex * ex + ey * ey + ez * ez;
  for (let k = 0; k < O.n; k++) { const px = O.p[k * 3] - x, py = O.p[k * 3 + 1] - y, pz = O.p[k * 3 + 2] - z; let h = ll > 1e-12 ? (px * ex + py * ey + pz * ez) / ll : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const dx = px - ex * h, dy = py - ey * h, dz = pz - ez * h, r = O.r[k] + m; if (dx * dx + dy * dy + dz * dz < r * r) return true; } return false; }
function stwRayOk(x, y, z, ex, ey, ez, f) { const ax = x + ex * f, ay = y + ey * f, az = z + ez * f;
  if (bodySD(ax, ay, az) < STO19_RBD) return false;   // (her proxy: where it ends (the ray's path, outside her silhouette or up to behind her back, never crosses it))
  if (stwExtraSeg(x, y, z, ex * f, ey * f, ez * f)) return false;
  const L = Math.sqrt(ex * ex + ey * ey + ez * ez) * f, ns = Math.max(1, Math.ceil(L / 0.03));   // (the tentacles: every 3 cm along it)
  for (let q = 1; q <= ns; q++) { const g = f * q / ns; if (stwTS.hit(x + ex * g, y + ey * g, z + ez * g)) return false; } return true; }
function stwRaySet() { const S = _s19S, C = _s19C, n = Math.min(64, BP.n);
  for (let i = 0; i < n; i++) { const o = i * 3; for (let e = 0; e < 2; e++) { const P = e ? BP.b : BP.a, dx = P[o] - S.c.x, dy = P[o + 1] - S.c.y, dz = P[o + 2] - S.c.z;
    const z = dx * S.f.x + dy * S.f.y + dz * S.f.z, x = dx * S.r.x + dy * S.r.y + dz * S.r.z, y = dx * S.u.x + dy * S.u.y + dz * S.u.z;
    if (e) { C.bx[i] = x; C.by[i] = y; C.bz[i] = z; } else { C.ax[i] = x; C.ay[i] = y; C.az[i] = z; } } }
  C.cut = C.pc.distanceTo(S.c) > 0.25 || C.pf.dot(S.f) < 0.95; C.pc.copy(S.c); C.pf.copy(S.f); }
/* (sto19) what may not be covered: her outline spheres and the tentacles' rings, in camera space once a frame. A wall point whose ray passes within
   STO19_RLP (a cell of the drawn wall) of one, on screen, may not come in front of it: its triangles to the points beside it would cover it from
   the lens and leave it outside the wall (clip_check: her tail and ears behind her, the tentacles' spans) */
const _s19K = { n: 0, x: new Float32Array(8192), y: new Float32Array(8192), z: new Float32Array(8192), r: new Float32Array(8192) };
function stwOccSet() { const S = _s19S, K = _s19K, O = _s19O, P = stwTS.P; K.n = 0;
  const put = (x, y, z, r) => { if (K.n >= 8192) return; const dx = x - S.c.x, dy = y - S.c.y, dz = z - S.c.z, pz = dx * S.f.x + dy * S.f.y + dz * S.f.z; if (pz < 0.05) return;
    const k = K.n++; K.x[k] = (dx * S.r.x + dy * S.r.y + dz * S.r.z) / pz; K.y[k] = (dx * S.u.x + dy * S.u.y + dz * S.u.z) / pz; K.z[k] = pz; K.r[k] = r; };
  for (let k = 0; k < O.n; k++) put(O.p[k * 3], O.p[k * 3 + 1], O.p[k * 3 + 2], O.r[k] + STO19_RXM);
  for (let k = 0; k < stwTS.n; k++) put(P[k * 4], P[k * 4 + 1], P[k * 4 + 2], P[k * 4 + 3]); }
function stwOccFloor(px, py) { const K = _s19K; let zf = 0;
  for (let k = 0; k < K.n; k++) { const z = K.z[k], dx = (px - K.x[k]) * z, dy = (py - K.y[k]) * z, rr = K.r[k] + STO19_RLP; if (dx * dx + dy * dy < rr * rr) { const f = z + K.r[k] + 0.02; if (f > zf) zf = f; } }
  return zf; }
function stwRayTarget(x, y, z) {   // (-> 0..1, the press's weight here; its full target in _s19T (world))
  const S = _s19S, C = _s19C, dx = x - S.c.x, dy = y - S.c.y, dz = z - S.c.z, pz = dx * S.f.x + dy * S.f.y + dz * S.f.z;
  if (pz < 0.1) return 0; const px = (dx * S.r.x + dy * S.r.y + dz * S.r.z) / pz, py = (dx * S.u.x + dy * S.u.y + dz * S.u.z) / pz;
  if (Math.abs(px) > S.tx || Math.abs(py) > S.ty) return 0;
  let best = 1e9, zc = 0, zb = -1, sx = 0, sy = 0; const n = Math.min(64, BP.n);
  for (let i = 0; i < n; i++) { const za = C.az[i], zb2 = C.bz[i]; if (za < 0.05 || zb2 < 0.05) continue;
    const ux = C.ax[i] / za, uy = C.ay[i] / za, vx = C.bx[i] / zb2 - ux, vy = C.by[i] / zb2 - uy, vv = vx * vx + vy * vy;
    let h = vv > 1e-12 ? ((px - ux) * vx + (py - uy) * vy) / vv : 0; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const zi = za + (zb2 - za) * h, li = Math.hypot(px - ux - vx * h, py - uy - vy * h) * zi, si = li - BP.r[i]; if (si < best) { best = si; zc = zi; sx = ux + vx * h; sy = uy + vy * h; }
    if (si < 0) zb = Math.max(zb, zi + Math.sqrt(BP.r[i] * BP.r[i] - li * li)); }   // (behind her: the deepest back of the capsules this ray passes through)
  let tz, tpx = px, tpy = py, w = 1;
  if (zb > 0) { tz = zb + STO19_RZB; if (pz <= tz) return 0; }   // (the far wall comes up to her back, still behind her)
  else { if (best >= STO19_RB) return 0;
    w = 1 - sm(0.45 * STO19_RB, STO19_RB, best);
    const s2 = Math.max(STO19_RS0, best * (1 - STO19_RG)), dl = Math.hypot(px - sx, py - sy) || 1e-6, kk = (s2 / best);   // (and in across the screen toward her outline, never onto it)
    const rr = (dl * zc - best) / zc;   // (her capsule's radius on screen)
    tpx = sx + (px - sx) / dl * (rr + (dl - rr) * kk); tpy = sy + (py - sy) / dl * (rr + (dl - rr) * kk);
    tz = Math.min(pz, zc + STO19_RZ + 0.5 * best * best / STO19_RB); }
  { const zf = stwOccFloor(px, py); if (zf > tz) { tz = zf; if (pz <= tz) return 0; } }   // (never in front of her tail, ears, hat, nor a tentacle near its ray)
  const X = tpx * tz, Y = tpy * tz;
  _s19T.set(S.c.x + S.r.x * X + S.u.x * Y + S.f.x * tz, S.c.y + S.r.y * X + S.u.y * Y + S.f.y * tz, S.c.z + S.r.z * X + S.u.z * Y + S.f.z * tz);
  return w; }
function stwSightPen(x, y, z) { const S = _s19S; let m = -1e9;
  for (let k = 0; k < 2; k++) { const px = x - S.c.x, py = y - S.c.y, pz = z - S.c.z, al = px * S.d[k].x + py * S.d[k].y + pz * S.d[k].z; if (al <= 0 || al >= S.L[k] - STO19_SRE) continue;   // (only in front of her: her flanks and back are the press's)
    const u = al / S.L[k], rc = STO19_SR0 + (STO19_SR1 - STO19_SR0) * u, q = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - al * al)); m = Math.max(m, rc - q); }
  const px = x - S.c.x, py = y - S.c.y, pz = z - S.c.z, zf = px * S.f.x + py * S.f.y + pz * S.f.z;   // (on screen and in front of her: never; the frame is hers)
  if (zf > 0.02 && zf < S.zh) { const sx = (px * S.r.x + py * S.r.y + pz * S.r.z) / zf, sy = (px * S.u.x + py * S.u.y + pz * S.u.z) / zf; if (Math.abs(sx) < S.tx && Math.abs(sy) < S.ty) m = Math.max(m, S.zh - zf); }
  return Math.max(m, S.lk - hyp3(px, py, pz)); }   // (and no nearer the lens, inside STO19_LK: the wall filled the frame at 80.7-81.1)
function stwTentAt(j0, j1, f, vx, vy, vz) { const RT = STW_RT; const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, fa = ((Math.atan2(w, u) / (2 * Math.PI) + 1) % 1) * STW_NA, a0 = Math.floor(fa) % STW_NA, a1 = (a0 + 1) % STW_NA, NA = STW_NA;
  return Math.max(RT[j0 * NA + a0], RT[j0 * NA + a1], RT[j1 * NA + a0], RT[j1 * NA + a1]); }
const _stwA = new V(), _stwP = new V();
/* the squeeze along the axis alone (no point): the rings, the crush toward the exit, the clamp, a little of the churn (as stoSqueezeAt) */
function stwSqueezeS(W, s) { let q = 0; for (const g of W.rings) { const v = g.depth * stowRingProf(s, g); if (v > q) q = v; }
  return Math.min(1, Math.max(q, W.crush * sst((s - 0.35) / 0.4), W.clamp, 0.18 * W.churn)); }
/* the cage's own share (12a stoGoals, k is the radius factor of a node of rest bearing b): the churn grinds lobes round the axis; the
   clamp shrinks the whole chamber a little (the fine pass brings it the rest of the way onto her) */
function stoWaveCage(t, bx, by, bz, lat) { const W = stoWave(t); if (W.churn <= 0) return 0;
  const u = bx * STW_E1.x + by * STW_E1.y + bz * STW_E1.z, v = bx * STW_E2.x + by * STW_E2.y + bz * STW_E2.z, ph = Math.atan2(v, u), a = bx * STO_AX.d.x + bz * STO_AX.d.z;
  return 0.075 * W.churn * Math.pow(0.5 + 0.5 * Math.sin(2 * ph + 1.3 * W.churnAngle + 2.5 * a), 2) ; }   // (the clamp is the fine pass's alone: a cage shrink knew nothing of the tentacles and drove the wall through them)
/* her per slice: the middle of her proxy there (sampled along every capsule) and her outline round it, for the slices any squeeze is on */
function stwPrep(t, W) {
  const NS = STW_NS, NA = STW_NA, C = STW_C, CW = STW_CW, PR = STW_PR, RH = STW_RH, Q = STW_Q;
  CW.fill(0); RH.fill(0); if (STO19) STW_RT.fill(0); STW.her = gutS.body && BP.t !== null; STW.t = t;
  for (let i = 0; i < NS; i++) { const si = STW_SA + i * STW_DS; Q[i] = Math.max(stwSqueezeS(W, si), W.exitShut * sst((si - 0.88) / 0.1)); }   // (the exit's pucker too: her hand at the exit holds it off)
  if (!STW.her) { PR.fill(0); if (LATER22) for (let j = 0; j < NS; j++) { stoAxisPt(STW_SA + j * STW_DS, _stwA); C[j * 3] = _stwA.x; C[j * 3 + 1] = _stwA.y; C[j * 3 + 2] = _stwA.z; } return; }   // (ev19: round the chamber's own axis, not where she last was: 01_core LATER22)
  const A = BP.a, B = BP.b;
  for (let i = 0, o = 0; i < BP.n; i++, o += 3) { const ax = A[o], ay = A[o + 1], az = A[o + 2], bx = B[o] - ax, by = B[o + 1] - ay, bz = B[o + 2] - az, L = hyp3(bx, by, bz), m = Math.max(1, Math.ceil(L / 0.03)), w = BP.r[i] * BP.r[i];
    for (let k = 0; k <= m; k++) { const f = k / m; _stwP.set(ax + bx * f, ay + by * f, az + bz * f); const fi = (stoAxisS(_stwP) - STW_SA) / STW_DS, j = Math.round(fi); if (j < 0 || j >= NS) continue;
      CW[j * 4] += _stwP.x * w; CW[j * 4 + 1] += _stwP.y * w; CW[j * 4 + 2] += _stwP.z * w; CW[j * 4 + 3] += w; } }
  // presence and the middle, smoothed along the axis ([1 2 1] three times), so the centre glides from slice to slice
  for (let it = 0; it < 3; it++) { STW_TMP.set(CW.subarray(0, NS * 4)); for (let j = 0; j < NS; j++) for (let c = 0; c < 4; c++) { const l = j > 0 ? STW_TMP[(j - 1) * 4 + c] : 0, r = j < NS - 1 ? STW_TMP[(j + 1) * 4 + c] : 0; CW[j * 4 + c] = 0.25 * l + 0.5 * STW_TMP[j * 4 + c] + 0.25 * r; } }
  let wmax = 0; for (let j = 0; j < NS; j++) wmax = Math.max(wmax, CW[j * 4 + 3]);
  for (let j = 0; j < NS; j++) { const w = CW[j * 4 + 3], p = wmax > 0 ? sst(w / (0.15 * wmax)) : 0; PR[j] = p; stoAxisPt(STW_SA + j * STW_DS, _stwA);
    if (w > 1e-9) { _stwP.set(CW[j * 4] / w, CW[j * 4 + 1] / w, CW[j * 4 + 2] / w); _stwP.addScaledVector(STO_AX.d, -(_stwP.clone().sub(_stwA).dot(STO_AX.d))); _stwA.lerp(_stwP, p); }
    C[j * 3] = _stwA.x; C[j * 3 + 1] = _stwA.y; C[j * 3 + 2] = _stwA.z; }
  { const qh = sto19Hold(t); if (qh > 0) for (let j = 0; j < NS; j++) { const v = qh * PR[j]; if (v > Q[j]) Q[j] = v; } }   // (sto19: the hold, where she is)
  // her outline round each centre where a squeeze is on and she is there
  for (let j = 0; j < NS; j++) { if (Q[j] <= 0.002) continue; const cx = C[j * 3], cy = C[j * 3 + 1], cz = C[j * 3 + 2];   // (wherever a squeeze is on: a hand alone in a slice still holds the wall off)
    for (let a = 0; a < NA; a++) { const th = 2 * Math.PI * a / NA, c = Math.cos(th), s = Math.sin(th), dx = STW_E1.x * c + STW_E2.x * s, dy = STW_E1.y * c + STW_E2.y * s, dz = STW_E1.z * c + STW_E2.z * s;
      RH[j * NA + a] = bodyRayExit(cx, cy, cz, dx, dy, dz, STW_GAP, 3, 0, STO_PAD, STO_TPAD); } }
  // the tentacles (every drawn ring, as last drawn, roots too: the squeeze only ever brings the wall in, so a root's tent holds it where it is and cannot run away): the
  // ring closes over them as a sheath, never through, in every slice a squeeze is on
  const qh19 = sto19Hold(t), pt19 = qh19 > 0 || stoPeriEnv(t) > 0; stwTS.clear();   // (pt19: and for the churn's waves, r20)   // (sto19: in the hold the sheaths stand STO19_TSH wider: the rings are last frame's, and the hold is where the wall stays on them)
  if (typeof tents !== "undefined" && tnGroup.visible) for (const T of tents) { if (STO19) { if (!T.on || !T.mesh.visible) { STW_TON.delete(T); STW_TIP.delete(T); } else { if (!STW_TON.has(T) || STW_TON.get(T) > t) STW_TON.set(T, t);
      const R1 = T.rings; if (R1 && R1.n) { const o = (R1.n - 1) * 3, p = STW_TIP.get(T); if (p && t > p[3] && t - p[3] < 0.2 && hyp3(R1.c[o] - p[0], R1.c[o + 1] - p[1], R1.c[o + 2] - p[2]) > STO19_TVS * (t - p[3])) STW_LASH.set(T, t);   // (a lashing tip is given the same berth, its last third)
        STW_TIP.set(T, [R1.c[o], R1.c[o + 1], R1.c[o + 2], t]); } } }
    if (!T.on || !T.mesh.visible) continue; const tw0 = STO19 && qh19 > 0 && t - STW_TON.get(T) < STO19_TAGE ? STO19_TW : 0, twL = STO19 && qh19 > 0 && STW_LASH.has(T) && t - STW_LASH.get(T) < STO19_TAGE ? STO19_TWL : 0;
    for (const RG of [T.rings, T.mesh2 && T.mesh2.visible ? T.rings2 : null]) { if (!RG) continue;
      let pv = qh19 > 0 && STO19_CL ? STW_RPV.get(RG) : null; if (qh19 > 0 && STO19_CL && (!pv || pv.length < RG.n * 3)) { pv = null; STW_RPV.set(RG, new Float32Array(RG.c.length)); }
      for (let q = 0; q < RG.n; q++) { const tw19 = Math.max(tw0, q > 0.66 * RG.n ? twL : 0);
        if (pt19) { const rd = STO19_CL ? RG.r[q] * (q < 2 ? 1.7 : 1.2) : RG.r[q];   // (sto19 clench: as drawn (sph18: up to 1.16 r along it, 1.7 r at the root), and where it will be: these are last frame's rings)
          stwTS.add(RG.c[q * 3], RG.c[q * 3 + 1], RG.c[q * 3 + 2], rd + STO19_TPP + tw19);
          if (pv) { const vx = RG.c[q * 3] - pv[q * 3], vy = RG.c[q * 3 + 1] - pv[q * 3 + 1], vz = RG.c[q * 3 + 2] - pv[q * 3 + 2]; if (vx * vx + vy * vy + vz * vz > 1e-4 && vx * vx + vy * vy + vz * vz < 0.09) stwTS.add(RG.c[q * 3] + vx, RG.c[q * 3 + 1] + vy, RG.c[q * 3 + 2] + vz, rd + STO19_TPP + tw19); } }
        _stwP.set(RG.c[q * 3], RG.c[q * 3 + 1], RG.c[q * 3 + 2]); const rr = RG.r[q] + STW_GAP * 1.2 + STO19_TSH * qh19, sq = stoAxisS(_stwP), jc = (sq - STW_SA) / STW_DS, dj = Math.ceil((rr + tw19) / (STW_DS * STO_AX.L));
        for (let j = Math.max(0, Math.floor(jc) - dj); j <= Math.min(NS - 1, Math.ceil(jc) + dj); j++) { if (Q[j] <= 0.002) continue;
          const vx = _stwP.x - C[j * 3], vy = _stwP.y - C[j * 3 + 1], vz = _stwP.z - C[j * 3 + 2], al = vx * STO_AX.d.x + vy * STO_AX.d.y + vz * STO_AX.d.z, ra = Math.sqrt(Math.max(0, rr * rr - al * al)); if (ra <= 0 && !(tw19 > 0)) continue;
          const px = vx - STO_AX.d.x * al, py = vy - STO_AX.d.y * al, pz = vz - STO_AX.d.z * al, d = hyp3(px, py, pz), u = px * STW_E1.x + py * STW_E1.y + pz * STW_E1.z, w = px * STW_E2.x + py * STW_E2.y + pz * STW_E2.z;
          const th = Math.atan2(w, u), hw = d > ra ? Math.asin(ra / d) : Math.PI, n = Math.min(NA >> 1, Math.ceil(hw / (2 * Math.PI / NA)) + 1), a0 = Math.round(th / (2 * Math.PI) * NA);
          if (ra > 0) for (let k = -n; k <= n; k++) { const a = ((a0 + k) % NA + NA) % NA; if (d + ra > RH[j * NA + a]) RH[j * NA + a] = d + ra; if (STO19 && d + ra > STW_RT[j * NA + a]) STW_RT[j * NA + a] = d + ra; }
          if (tw19 > 0) { const rr2 = rr + tw19, rw = Math.sqrt(Math.max(0, rr2 * rr2 - al * al)); if (rw > 0) { const hw2 = d > rw ? Math.asin(rw / d) : Math.PI, n2 = Math.min(NA >> 1, Math.ceil(hw2 / (2 * Math.PI / NA)) + 1); for (let k = -n2; k <= n2; k++) { const a = ((a0 + k) % NA + NA) % NA; if (d + rw > STW_RT[j * NA + a]) STW_RT[j * NA + a] = d + rw; } } } } } } }
  // tented across the bearings (max-minus: a limb stands out as a tent) and along the axis (her ends as a shoulder, never a step)
  // (sto19: with the clench on, the outline is tented twice: the default fall into STW_RH0 (where the wall goes without the clench: its sight
  //  guard's reference) and a fall that steepens with the outline (STO19_FK: a limb no longer inflates whole bearings) into RH)
  const SR = STO19 && STO19_CL && qh19 > 0 ? (STW_RAW.set(RH), STW_RAW) : RH;
  const tent = (fk) => {
  for (let j = 0; j < NS; j++) { const b = j * NA; for (let a = 0; a < NA; a++) { let m = SR[b + a]; for (let d = 1; d <= 8; d++) { const r1 = SR[b + (a + d) % NA], r2 = SR[b + (a - d + NA) % NA]; m = Math.max(m, r1 - (STW_FALL + fk * r1) * d, r2 - (STW_FALL + fk * r2) * d); } STW_TMP[b + a] = m; } }
  for (let j = 0; j < NS; j++) for (let a = 0; a < NA; a++) { let m = STW_TMP[j * NA + a]; for (let d = 1; d <= 5; d++) { if (j + d < NS) m = Math.max(m, STW_TMP[(j + d) * NA + a] - STW_SLOPE * d); if (j - d >= 0) m = Math.max(m, STW_TMP[(j - d) * NA + a] - STW_SLOPE * d); } RH[j * NA + a] = m; }
  };
  if (SR !== RH) { tent(0); STW_RH0.set(RH); tent(STO19_FK); } else tent(0);
  if (STO19_CL && qh19 > 0) for (const [RG, pv] of STW_RPV) if (pv.length >= RG.c.length) pv.set(RG.c);   // (this frame's rings, for next frame's step ahead)
}
function stoWaveApply(t, near) {
  const Wv = stoWave(t), Wl = stoWall, WS = Wl.WS, NW = stoF.NW, n = Wl.nF, NS = STW_NS, NA = STW_NA, C = STW_C, RH = STW_RH;
  STO_RGW.fill(0); STO_RGS.fill(0); STO_RGM.fill(0);
  const qH = sto19Hold(t), pH = qH > 0 ? sto19HoldP(t) : 0;
  if (STO19_LP) { if (!STW_HD || STW_HD.length !== n) STW_HD = new Float32Array(n).fill(-1); if (STO19_PK > 0 && (!STW_PD || STW_PD.length !== n * 3)) STW_PD = new Float32Array(n * 3); const dt = STW.tl === null ? 0 : t - STW.tl; STW.dt = dt > 0 && dt < 0.1 ? dt : 0; STW.same = STW.tl === t; STW.tl = t;
    const lp19 = GUT_REST.lens || cam.position, lj19 = STW.lp ? hyp3(lp19.x - STW.lp.x, lp19.y - STW.lp.y, lp19.z - STW.lp.z) > 0.3 : true; (STW.lp || (STW.lp = new V())).copy(lp19);
    if (!(qH > 0) || !STW.dt || gutS.lensIn !== STW.lin || lj19) { STW_HD.fill(-1); if (STW_PD) STW_PD.fill(0); } STW.lin = gutS.lensIn; }   // (and when the lens comes in or goes out (the cutaway), or jumps: a seek's one frame used the lens it came from, and the hold it closed over the new lens was let out at STO19_VO, 0.1 s of wall over the lens)   // (and when the lens comes in or goes out: the cutaway)
  const sc19 = qH > 0 && STW.her ? stwSightSet() : false;
  const ol19 = sc19 && STO19_CL; if (ol19) stwOutlineSet();
  STW.ry = sc19 && STO19_RAY ? qH : 0; STW.pH = pH;   // (sto19: the ray press, on what is drawn: stwRayShow)
  const pe19 = stoPeriEnv(t);
  if (!(Wv.rings.length || Wv.crush > 0 || Wv.clamp > 0 || Wv.churn > 0 || Wv.exitShut > 0 || qH > 0 || pe19 > 0)) { STW.n = 0; return; }
  stwPrep(t, Wv);
  const py = poolYAt(t), cp = GUT_REST.lens || cam.position, lens = gutS.lensIn || !!GUT_REST.lens, dX = STO_AX.d.x, dY = STO_AX.d.y, dZ = STO_AX.d.z, aX = STO_AX.A.x, aY = STO_AX.A.y, aZ = STO_AX.A.z, L = STO_AX.L;
  let moved = 0;
  for (let vi = 0; vi < n; vi++) { if (NW[vi] > 0) continue;
    const o = vi * 3, x = WS[o], y = WS[o + 1], z = WS[o + 2], s = ((x - aX) * dX + (y - aY) * dY + (z - aZ) * dZ) / L;
    let rq = 0; for (const g of Wv.rings) { const v = g.depth * stowRingProf(s, g); if (v > rq) rq = v; }
    let q = Math.min(1, Math.max(rq, Wv.crush * sst((s - 0.35) / 0.4), Wv.clamp, 0.18 * Wv.churn));
    let wH = 0; if (qH > 0 && STW.her && (STW.dt > 0 || !STO19_LP)) {   // (not on a frame with no time step (a seek, a re-step): taken at once, without its low-pass and rate cap, the hold closed 1.6 m over the lens at 124.6 (still_ab); after a seek it closes at its capped rate once play resumes)
      const fh = clamp((s - STW_SA) / STW_DS, 0, NS - 1.001), jh = Math.floor(fh); wH = qH * (STW_PR[jh] + (STW_PR[jh + 1] - STW_PR[jh]) * (fh - jh)); }   // (sto19: the clench's hold, where she lies)
    const qx = Wv.exitShut * sst((s - 0.88) / 0.1);                            // the exit: the far pole puckers shut round the axis
    if (q <= 0 && qx <= 0 && wH <= 0 && pe19 <= 0) continue;
    const wet = sm(py - 0.01, py + 0.1, y); q *= wet;                         // (not below the acid: the floor and the pool's rim stay; in over the first 10 cm above it)
    if (lens) { const dl = hyp3(x - cp.x, y - cp.y, z - cp.z); if (dl < 0.8) q *= sst((dl - 0.32) / 0.48); }   // (never closing over the lens)
    STO_RGS[vi] = Math.min(1, rq * wet * 1.1);                                 // (a ring's muscle shows dark: 12a's shading)
    const fi = clamp((s - STW_SA) / STW_DS, 0, NS - 1.001), j0 = Math.floor(fi), f = fi - j0, j1 = j0 + 1;
    const cx = C[j0 * 3] + (C[j1 * 3] - C[j0 * 3]) * f, cy = C[j0 * 3 + 1] + (C[j1 * 3 + 1] - C[j0 * 3 + 1]) * f, cz = C[j0 * 3 + 2] + (C[j1 * 3 + 2] - C[j0 * 3 + 2]) * f;
    let vx = x - cx, vy = y - cy, vz = z - cz; const al = vx * dX + vy * dY + vz * dZ; vx -= dX * al; vy -= dY * al; vz -= dZ * al;   // (in its own slice)
    const r = hyp3(vx, vy, vz); if (r < 1e-4) continue;
    let tg = STW_RMIN, hh = 0, hh0 = 0;
    if (STW.her) { const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w2 = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, fa = ((Math.atan2(w2, u) / (2 * Math.PI) + 1) % 1) * NA, a0 = Math.floor(fa) % NA, a1 = (a0 + 1) % NA, g = fa - Math.floor(fa);
      const h = (RH[j0 * NA + a0] * (1 - g) + RH[j0 * NA + a1] * g) * (1 - f) + (RH[j1 * NA + a0] * (1 - g) + RH[j1 * NA + a1] * g) * f; hh = h; if (h > tg) tg = h; if (qH > 0) { const R0 = STW_RH0; hh0 = (R0[j0 * NA + a0] * (1 - g) + R0[j0 * NA + a1] * g) * (1 - f) + (R0[j1 * NA + a0] * (1 - g) + R0[j1 * NA + a1] * g) * f; } }
    let rn = r - q * Math.max(0, r - tg);
    if (wH > 0) { const lw = lens ? sst((hyp3(x - cp.x, y - cp.y, z - cp.z) - 0.32) / 0.48) : 1; rn = Math.min(rn, r - wH * wet * lw * Math.max(0, r - (tg + STO19_HOFF * (1 - pH)))); }   // (sto19: the hold: onto her in a squeeze, STO19_HOFF off between)
    if (qx > 0) rn = Math.min(rn, r - qx * Math.max(0, r - Math.max(0.03, hh)));   // (shut, but never through her)
    if (window.__stoCap) { const D = window.__stoCap.W || (window.__stoCap.W = new Float32Array(n * 6)); D.set([r, tg, rn, wet, q, wH], vi * 6); }
    const tg0 = Math.max(STW_RMIN, hh0), rn0 = Math.min(r, r - q * Math.max(0, r - tg0), qx > 0 ? r - qx * Math.max(0, r - Math.max(0.03, hh0)) : r);   // (sto19: where the wall goes without the hold: the sight guard holds back only what the hold adds)
    if (wH > 0 && STO19_LP) {   // (sto19, issue 18: the hold's depth in, per point, low-passed (STO19_TAU) and let out no faster than STO19_VO,
      //  as clamp18's: her outline's frame-to-frame noise never reaches the wall; never inside a tentacle's sheath nor her outline (hh): she opens it at once, only its own letting go is capped)
      const dn = r - rn, o2 = vi; let ds = STW_HD[o2];
      if (!(STW.dt > 0) || ds < 0) ds = dn; else { ds += (dn - ds) * (1 - Math.exp(-STW.dt / STO19_TAU)); if (ds < STW_HD[o2] - STO19_VO * STW.dt) ds = STW_HD[o2] - STO19_VO * STW.dt; if (ds > STW_HD[o2] + STO19_VC * STW.dt) ds = STW_HD[o2] + STO19_VC * STW.dt; }
      ds = Math.max(0, Math.min(ds, r - Math.max(STW_RMIN * 0.5, stwTentAt(j0, j1, f, vx, vy, vz), STW.her ? hh : 0))); STW_HD[o2] = ds; rn = Math.min(r - ds, rn0); }   // (never further out than the wall without the clench)
    else if (STO19_LP) STW_HD[vi] = -1;
    if (pe19 > 0) { const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w2 = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, lw = lens ? sst((hyp3(x - cp.x, y - cp.y, z - cp.z) - 0.4) / 0.5) : 1;
      const dP0 = stoPeriAt(t, s, Math.atan2(w2, u)) * wet * lw, dP = Math.min(dP0, Math.max(0, r - tg - 0.02));
      if (dP0 < 0 && rn >= r - 1e-5 && t > T_FALL) rn = r + Math.min(STO19_POM, -dP0) * sm(T_FALL, T_FALL + 1, t) * sm(0.6, 1.2, hyp3(x - STO_TOP.x, y - STO_TOP.y, z - STO_TOP.z));   // (between crests: out, where nothing else holds it in; not before she is down in it: out round the neck while her tail was still in the throat, 65.85)
      const ct = hyp3(x - STO_TOP.x, y - STO_TOP.y, z - STO_TOP.z);   // (not round the cardia's mouth: she comes through it (66.0, her tail))
      let dQ = Math.min(dP * sm(0.6, 1.2, ct), Math.max(0, r - stwTentAt(j0, j1, f, vx, vy, vz) - 0.02));
      if (dQ > 1e-4 && dQ > r - rn) for (let it = 0; it < 4; it++) { const kq = (r - dQ) / r, ux = cx + dX * al + vx * kq, uy = cy + dY * al + vy * kq, uz = cz + dZ * al + vz * kq;
        if ((BP.t === null || stoSDw(ux, uy, uz) >= 0.06) && !stwTS.hit(ux, uy, uz)) break; dQ = it === 3 ? 0 : dQ * 0.5; }   // (never onto her drawn surface (her ears' and tail's pads, 124.9) nor into a tentacle (125.15))   // (never onto her drawn surface: her ears' and tail's pads stand outside her outline (124.9, -58 mm))
      if (dQ > 1e-4) { rn = Math.min(rn, r - dQ); STO_RGS[vi] = Math.max(STO_RGS[vi], Math.min(1, 0.85 * stoPeriCrest(t, s) * wet * Math.min(1, pe19))); } }   // (sto19 r20: the churn that never stops; its crest's muscle shows dark)
    const pw = wH > 0 && STO19_PK > 0 && gutS.lensIn ? STO19_PK * wH * pH * wet * (lens ? sst((hyp3(x - cp.x, y - cp.y, z - cp.z) - 0.32) / 0.48) : 1) * (sc19 ? sm(0.4, 0.6, hyp3(x - _s19S.a[1].x, y - _s19S.a[1].y, z - _s19S.a[1].z)) : 1) : 0;   // (not round her head: it pressed through her crown, 127.55)
    if (rn >= r - 1e-5 && rn <= r + 1e-5 && pw <= 0 && !(STW_PD && (STW_PD[vi * 3] || STW_PD[vi * 3 + 1] || STW_PD[vi * 3 + 2]))) continue;
    const k = rn > r ? rn / r : Math.min(1, rn / r); let nx = cx + dX * al + vx * k, ny = cy + dY * al + vy * k, nz = cz + dZ * al + vz * k;
    if (STO19_PK > 0 && STW_PD) {   // (sto19, issue 18: the squeeze presses onto her trunk: drawn toward the nearest of her torso's capsules to STO19_PM off it,
      //  in full within STO19_PN and fading out by STO19_PF (monotone in the distance: the sheet never folds); low-passed and rate-capped as the
      //  hold; never into a tentacle's rings (stwTS), and never into her drawn surface, the tail's fur and her braid included (stoSDw))
      const o3 = vi * 3; let tx = 0, ty = 0, tz = 0;
      if (pw > 0) {
        let bd = 1e9, bi = -1; for (let i = 0; i < 6; i++) { const d = capAxisDist(i, nx, ny, nz) - BP.r[i]; if (d < bd) { bd = d; bi = i; } }
        if (bi >= 0 && bd > STO19_PM && bd < STO19_PF) { capAxisDist(bi, nx, ny, nz); const qx = _bpq.x, qy = _bpq.y, qz = _bpq.z, dd = bd + BP.r[bi];
          const w = pw * (1 - sst((bd - STO19_PN) / (STO19_PF - STO19_PN))), k2 = w * (bd - STO19_PM) / dd; tx = (qx - nx) * k2; ty = (qy - ny) * k2; tz = (qz - nz) * k2; } }
      let ex = STW_PD[o3], ey = STW_PD[o3 + 1], ez = STW_PD[o3 + 2];
      if (STW.dt > 0) { const a2 = 1 - Math.exp(-STW.dt / STO19_TAU); let mx = (tx - ex) * a2, my = (ty - ey) * a2, mz = (tz - ez) * a2; const ml = hyp3(mx, my, mz), cap = 2 * STO19_VC * STW.dt; if (ml > cap) { mx *= cap / ml; my *= cap / ml; mz *= cap / ml; } ex += mx; ey += my; ez += mz; }
      else { ex = tx; ey = ty; ez = tz; }
      for (let it = 0; it < 4 && (ex || ey || ez); it++) { if (stoSDw(nx + ex, ny + ey, nz + ez) >= STO19_PM && !stwTS.hit(nx + ex, ny + ey, nz + ez)) break; ex *= 0.5; ey *= 0.5; ez *= 0.5; if (it === 3) ex = ey = ez = 0; }
      STW_PD[o3] = ex; STW_PD[o3 + 1] = ey; STW_PD[o3 + 2] = ez; nx += ex; ny += ey; nz += ez; }
    if (Math.abs(nx - x) + Math.abs(ny - y) + Math.abs(nz - z) < 1e-6) continue;
    if (lens) { const d1 = hyp3(nx - cp.x, ny - cp.y, nz - cp.z); if (d1 < 0.45 && d1 < hyp3(x - cp.x, y - cp.y, z - cp.z)) continue; }   // (never in toward the lens: it closed to 4 cm of it in the finale)
    if (sc19) { const k0 = rn0 / r, bx = cx + dX * al + vx * k0, by = cy + dY * al + vy * k0, bz = cz + dZ * al + vz * k0, p0 = stwSightPen(bx, by, bz); let f2 = 1;
      if (stwSightPen(nx, ny, nz) > Math.max(0, p0) + 0.005 || stwSightPen(x, y, z) > -STO19_SGM) f2 = 0;
      { const H = _s19S.a[1], dn = hyp3(nx - H.x, ny - H.y, nz - H.z); if (dn < STO19_HR && dn < hyp3(bx - H.x, by - H.y, bz - H.z)) f2 = 0; }   // (and no nearer her head than the old wall, inside STO19_HR: her ears and hair stand outside her proxy)   // (a point that starts in or near the guard keeps the old wall's place, exactly)
      if (f2 < 1) { nx = bx + (nx - bx) * f2; ny = by + (ny - by) * f2; nz = bz + (nz - bz) * f2; if (f2 > 0 && (stoSDw(nx, ny, nz) < STO19_PM || stwTS.hit(nx, ny, nz))) { nx = bx; ny = by; nz = bz; }
        if (Math.abs(nx - x) + Math.abs(ny - y) + Math.abs(nz - z) < 1e-6) continue; } }   // (sto19: the hold and the press never come between the lens and her, nor nearer the lens: her trunk and face stay in sight)
    if (ol19 && (nx !== x || ny !== y || nz !== z) && stwExtraHit(nx, ny, nz)) { let f4 = 1; for (let it = 0; it < 5 && f4 > 0; it++) { f4 *= 0.5; if (!stwExtraHit(x + (nx - x) * f4, y + (ny - y) * f4, z + (nz - z) * f4)) break; if (it === 4) f4 = 0; }
      nx = x + (nx - x) * f4; ny = y + (ny - y) * f4; nz = z + (nz - z) * f4; if (f4 === 0) continue; }   // (sto19: the hold and press keep off her face, ears and tail too: her outline samples)
    WS[o] = nx; WS[o + 1] = ny; WS[o + 2] = nz; moved++;
    if (STW.her) { _stwP.set(WS[o], WS[o + 1], WS[o + 2]); if (bodySD(_stwP.x, _stwP.y, _stwP.z) < STW_GAP * 0.9) { bodyPushOut(_stwP, STW_GAP * 0.9); WS[o] = _stwP.x; WS[o + 1] = _stwP.y; WS[o + 2] = _stwP.z; } }   // (a corner of her the bearings missed)
  }
  STW.n = moved;
}
/* (sto19) the ray press on what is drawn (12a calls it between the display despike and sbShow, only while STW.ry > 0): the despike would read
   a point brought 20-50 cm forward along its ray as a spike and pull its neighbours sideways after it, over her. Here nothing moves after it */
function stwRayShow(t) {
  const W = stoWall, WS = W.WS, n = W.nF, NW = stoF.NW, S = _s19S, NS = STW_NS, py = poolYAt(t), dX = STO_AX.d.x, dY = STO_AX.d.y, dZ = STO_AX.d.z, aX = STO_AX.A.x, aY = STO_AX.A.y, aZ = STO_AX.A.z, L = STO_AX.L;
  if (!STW_RY || STW_RY.length !== n) { STW_RY = new Float32Array(n).fill(-1); STW_RD = new Float32Array(n * 3); }
  if ((typeof XR !== "undefined" && XR.mode !== "off") || !gutS.lensIn) { STW_RY.fill(0); _s19C.cut = true; _s19C.tc = t; return 0; }   // (only with the lens inside the chamber: not in an X-ray or a section, nor from a lens out in the earth (126.3-127.5: the cutaway), whose rays come in through the wall)   // (not in an X-ray or a section: the cut shows the wall's true place)
  stwRaySet(); stwOutlineSet(); stwOccSet(); if (!STW.dt) STW_RY.fill(-1); else if (_s19C.cut) { STW_RY.fill(0); _s19C.tc = t; }   // (on a cut mid-squeeze the press starts from nothing and eases in over STO19_RCT: no pop on the new lens)
  const qH = STW.ry, pH = STW.pH, ce = t - _s19C.tc < STO19_RCT * 2 ? sst((t - _s19C.tc) / STO19_RCT) : 1; let moved = 0;
  for (let vi = 0; vi < n; vi++) { if (NW[vi] > 0) continue;
    const o = vi * 3, x = WS[o], y = WS[o + 1], z = WS[o + 2], s = ((x - aX) * dX + (y - aY) * dY + (z - aZ) * dZ) / L;
    const fh = clamp((s - STW_SA) / STW_DS, 0, NS - 1.001), jh = Math.floor(fh), wH = qH * (STW_PR[jh] + (STW_PR[jh + 1] - STW_PR[jh]) * (fh - jh));
    const k = qH * pH * sm(py - 0.01, py + 0.1, y), tg = k > 0 ? k * stwRayTarget(x, y, z) : 0; let cur = STW_RY[vi];
    if (cur < 0) cur = tg; else if (ce < 1) cur = Math.min(tg, tg * ce); else { const a3 = 1 - Math.exp(-STW.dt / (tg > cur ? STO19_RTC : STO19_RTO)); cur += (tg - cur) * a3; }   // (slow and heavy in, slower out)
    const o3 = vi * 3; if (tg > 0) { STW_RD[o3] = _s19T.x - x; STW_RD[o3 + 1] = _s19T.y - y; STW_RD[o3 + 2] = _s19T.z - z; }   // (the full move here; the release eases the last one out)
    if (cur > 1e-4) { const ex = STW_RD[o3], ey = STW_RD[o3 + 1], ez = STW_RD[o3 + 2]; let f3 = cur; for (let it = 0; it < 5; it++) {
        if (stwRayOk(x, y, z, ex, ey, ez, f3)) break; f3 *= 0.5; if (it === 4) f3 = 0; }
      if (f3 > 0) { WS[o] = x + ex * f3; WS[o + 1] = y + ey * f3; WS[o + 2] = z + ez * f3; moved++; } }
    else cur = Math.max(0, cur);
    STW_RY[vi] = cur; }
  return moved; }
/* (v35) a point (arr at o) that moves after the wall was fitted this frame (the tentacles, 12c: their wall test looks for triangles by
   bearing from STO, and the rings move the wall's vertices along their slices, so the nearest triangle can sit in a cell it never looks at):
   in its slice, no further from the slice's centre than the fitted outline there (RH: her proxy + STW_GAP, and the tentacles' own tents)
   less m, as far as a squeeze is on there. Returns true if it moved */
function stwClampIn(arr, o, m) {
  if (!STOWAVE || !STW.her || STW.n === 0) return false;
  _stwP.set(arr[o], arr[o + 1], arr[o + 2]); const s = stoAxisS(_stwP), fi = (s - STW_SA) / STW_DS; if (fi < 0 || fi > STW_NS - 1.001) return false;
  const j0 = Math.floor(fi), f = fi - j0, j1 = j0 + 1, q = STW_Q[j0] * (1 - f) + STW_Q[j1] * f; if (q <= 0.05) return false;
  const C = STW_C, NA = STW_NA, RH = STW_RH, dX = STO_AX.d.x, dY = STO_AX.d.y, dZ = STO_AX.d.z;
  const cx = C[j0 * 3] + (C[j1 * 3] - C[j0 * 3]) * f, cy = C[j0 * 3 + 1] + (C[j1 * 3 + 1] - C[j0 * 3 + 1]) * f, cz = C[j0 * 3 + 2] + (C[j1 * 3 + 2] - C[j0 * 3 + 2]) * f;
  let vx = arr[o] - cx, vy = arr[o + 1] - cy, vz = arr[o + 2] - cz; const al = vx * dX + vy * dY + vz * dZ; vx -= dX * al; vy -= dY * al; vz -= dZ * al;
  const r = hyp3(vx, vy, vz); if (r < 1e-4) return false;
  const u = vx * STW_E1.x + vy * STW_E1.y + vz * STW_E1.z, w2 = vx * STW_E2.x + vy * STW_E2.y + vz * STW_E2.z, fa = ((Math.atan2(w2, u) / (2 * Math.PI) + 1) % 1) * NA, a0 = Math.floor(fa) % NA, a1 = (a0 + 1) % NA, g = fa - Math.floor(fa);
  const h = (RH[j0 * NA + a0] * (1 - g) + RH[j0 * NA + a1] * g) * (1 - f) + (RH[j1 * NA + a0] * (1 - g) + RH[j1 * NA + a1] * g) * f, lim = Math.max(0.03, Math.max(h, STW_RMIN) - m);
  if (r <= lim) return false; const k = 1 - Math.min(1, q * 1.5) * (1 - lim / r);
  arr[o] = cx + dX * al + vx * k; arr[o + 1] = cy + dY * al + vy * k; arr[o + 2] = cz + dZ * al + vz * k; return true;
}
/* the stomach's churn bed (03 update, 17_game): how hard it works her now: the rings at her middle, the crush, the clamp, the churn */
const _swH = new V();
function stowAudio(t) { if (!STOWAVE || !gutS.body) return 0; const W = stoWave(t); R.pelvis.getWorldPosition(_swH); return Math.min(1, Math.max(stoSqueezeAt(t, _swH) * 0.85, W.crush, 0.6 * W.churn, 0.7 * W.clamp, W.retro)); }
window.__sto19 = { ray: () => STW_RY, sight: _s19S, pulse: stoPulse, hold: (t) => sto19Hold(t), STW, PR: STW_PR, Q: STW_Q, RH: STW_RH, C: STW_C, NS: STW_NS, NA: STW_NA, wave: (t) => stoWave(t) };   // (r19 sto19: tools)
