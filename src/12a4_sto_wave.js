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
const STOWAVE = (() => { try { return localStorage.getItem("snaptrap-stowave") !== "classic"; } catch (e) { return true; } })();
const STO_AX = (() => { const A = STO.clone().addScaledVector(away, 1.2).add(new V(0, 0.1, 0)), B = STO.clone().addScaledVector(away, -1.3).add(new V(0, -0.18, 0));
  const d = B.clone().sub(A), L = d.length(); d.multiplyScalar(1 / L); return { A, B, d, L }; })();
const stoAxisS = (p) => ((p.x - STO_AX.A.x) * STO_AX.d.x + (p.y - STO_AX.A.y) * STO_AX.d.y + (p.z - STO_AX.A.z) * STO_AX.d.z) / STO_AX.L;
const stoAxisPt = (s, out) => out.copy(STO_AX.A).addScaledVector(STO_AX.d, s * STO_AX.L);
/* the rings: [anchor, d0 (classic s), anchor, d1, depth, half-width (s), stall]: it forms at the cardia end (s STOW_S0) as it starts, rolls
   on to STOW_S1 by its end and dissolves there; `stall` (0..1, or 0 for none) holds it at that s while she is crushed against the exit */
const STOW_S0 = -0.1, STOW_S1 = 1.08, STOW_MAXR = 4;
const STOW_RINGS = [
  [T_SPLASH, 0.15, T_POUND, 0.6, 0.38, 0.11, 0],       // 1: a first slow ring rolls over her: a warning
  [T_POUND, 0.3, T_POUND, 1.35, 0.62, 0.1, 0],         // 2, 3: tighter; the pounding rides on them
  [T_POUND, 0.95, T_STAB, 0.3, 0.8, 0.09, 0],
  [T_CLENCH, -0.1, T_CLENCH, 1.25, 1.0, 0.1, 0.84],    // 4: the big one: drives her into the shut exit, stalls there (the crush), she is spat back through it
  [T_FLOOD, -0.1, T_FLOOD, 0.62, 0.95, 0.09, 0],       // 5: the next one, already coming
];
/* the crush and the spit-back on ring 4: [crush on, full, off] and the retro pulse [start, peak, end], classic s after T_CLENCH */
const STOW_CR = [0.4, 0.58, 0.86], STOW_RE = [0.84, 0.92, 1.12];
const _sw = { t: null, rings: Array.from({ length: STOW_MAXR }, () => ({ s: 0, width: 0.1, depth: 0 })), live: [], exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const STOW_OUT = { rings: _sw.live, exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const _swT = STOW_RINGS.map((r) => [tsto(r[0], r[1]), tsto(r[2], r[3])]);
const stowRise = (t, a, b) => sst((t - a) / Math.max(1e-4, b - a));
/* the churn's envelope and its rate (rad/s), and the exact integral of the rate (sst ramps: their integral in closed form) */
const STOW_CH = [tsto(T_STAB, 0.45), tsto(T_STAB, 0.95), tsto(T_CLENCH, -0.55), tsto(T_CLENCH, -0.1)], STOW_CHW = 1.05;
const sstInt = (u) => { u = clamp(u, 0, 1); return u * u * u * u * (u * (u - 3) + 2.5); };   // the integral of sst from 0 to u (u^6 - 3u^5 + 2.5u^4)
function stowChurnAngle(t) { const [a, b, c, d] = STOW_CH; if (t <= a) return 0;
  let I = (b - a) * sstInt((t - a) / (b - a));                                 // ramp up
  if (t > b) I += Math.min(t, c) - b;                                           // full
  if (t > c) I += (d - c) * ((Math.min(t, d) - c) / (d - c) - sstInt((t - c) / (d - c)));   // ramp down
  return STOW_CHW * I; }
function stoWave(t) {
  if (_sw.t === t) return STOW_OUT; _sw.t = t;
  const O = STOW_OUT, L = _sw.live; L.length = 0;
  O.exitShut = O.crush = O.retro = O.churn = O.churnAngle = O.clamp = 0;
  if (!STOWAVE) return O;
  const c0 = T_CLENCH, cr = stowRise(t, tsto(c0, STOW_CR[0]), tsto(c0, STOW_CR[1])) * (1 - stowRise(t, tsto(c0, STOW_CR[2] - 0.04), tsto(c0, STOW_CR[2] + 0.04)));
  const re = stowRise(t, tsto(c0, STOW_RE[0]), tsto(c0, STOW_RE[1])) * (1 - stowRise(t, tsto(c0, STOW_RE[1]), tsto(c0, STOW_RE[2])));
  O.crush = cr; O.retro = re;
  for (let k = 0; k < STOW_RINGS.length && L.length < STOW_MAXR; k++) { const R = STOW_RINGS[k], [a, b] = _swT[k]; if (t <= a || t >= b) continue;
    const u = (t - a) / (b - a); let depth = R[4] * sst(u / 0.16) * (1 - sst((u - 0.86) / 0.14)), s;
    if (R[6] > 0) {                                                             // the drive: rolls to the stall by the crush, holds, then on past once she is spat back
      const tS = tsto(c0, STOW_CR[1]), tG = tsto(c0, STOW_RE[1]), sA = clamp((t - a) / (tS - a), 0, 1), sB = clamp((t - tG) / (b - tG), 0, 1);
      s = t < tS ? lerp(STOW_S0, R[6], 0.35 * sA + 0.65 * sst(sA)) : t < tG ? R[6] : lerp(R[6], STOW_S1, sst(sB));
      depth *= 1 - 0.55 * re;                                                   // (it gives as the pressure blasts her back through it)
    } else s = lerp(STOW_S0, STOW_S1, 0.6 * u + 0.4 * u * u * (3 - 2 * u));
    if (depth <= 1e-4) continue;
    const g = _sw.rings[L.length]; g.s = s; g.width = R[5]; g.depth = depth; L.push(g); }
  O.exitShut = stowRise(t, tsto(c0, -0.35), tsto(c0, 0.25)) * (1 - 0.4 * stowRise(t, tsto(T_FLOOD, 0.1), tsto(T_FLOOD, 0.4)));
  O.churn = stowRise(t, STOW_CH[0], STOW_CH[1]) * (1 - stowRise(t, STOW_CH[2], STOW_CH[3]));
  O.churnAngle = stowChurnAngle(t);
  O.clamp = stowRise(t, tsto(T_FLOOD, 0.35), tsto(T_RISE, 0.3)) * (1 - 0.35 * stowRise(t, tsto(T_STILL, 0.3), tsto(T_BLACK, -0.1)));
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
