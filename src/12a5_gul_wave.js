/* ---------- round 14 (session "gul14w"): the rolling gullet: the ring timeline and the squeeze it puts on her ----------
   The shared interface between the wall (12a gulPass, 12a1 sleeve, 15b section, 03/17 audio; session "wall") and her (10a/10 pose, herM's
   travel pulses, 11c face, 14 camera; session "her"). All of it is a pure function of scene time: seek-safe.
   * GULWAVE: localStorage `snaptrap-gulwave` = "waves" (default) | "classic" (exactly v35's gullet). Page button "Gullet: waves/classic".
   * Arc length m along the gullet, metres from the throat, as herM(t) (0 .. GUL_LEN; she travels toward larger m, feet first, so "behind
     her" is smaller m: her head's end).
   * gulWave(t): what the gullet wall is doing at scene time t (one shared object, memoised on t; do not keep it across calls or write to it):
       rings   [{ m, width, depth }]: each travelling ring's middle (arc length, m), its half-width (m), its squeeze 0..1; only the live ones
               (depth > 0), at most GULW_MAXR, oldest first
       slack   0..1 how relaxed the wall round her is between rings (the gasp of slack: 1 when no ring is on her and the pumps are working)
     In classic everything is 0 and rings is empty.
   * gulSqueezeAt(t, m): the squeeze at arc length m, 0 (rest) .. 1 (the ring closed onto her). The wall closes by it (12a gulPass), her
     pose pins a body part at m by it.
   * gulPush(t): her travel offset from the rings (metres, added to herM by the pose code): carried on ahead as the ring rolls over her,
     settling back a little in the slack after it. 0 under classic and 0 on every pump's mark (every herM anchor that is a mark: T_SQUEEZE,
     T_VALVE, T_DUCT + 0.1, T_SLAM, T_CHOKE, T_CARDIA, T_SPHINCTER - 0.05) and wherever the pumps are off (pumpOn 0: the shove, the brace,
     the relief, the choke's hold, after the fall). It never calls herM (herM calls it).
   The rings are the pump clock's own (10_pose PUMP API): one ring per pump mark. It forms up the tube behind her head (her position at its
   mark less GULW_BACK), rolls down over her (her hips as the pump's surge begins, her feet as it ends: the surge, ssAdv, is what moves her)
   and on past her feet (her position at its end plus GULW_FWD), and dissolves. Each ring has its own strength, width and pace (a hash of its
   mark's index), so no two are alike; the next forms while the last is still on her legs, and between them the wall round her relaxes. */
const GULWAVE = (() => { try { return localStorage.getItem("snaptrap-gulwave") !== "classic"; } catch (e) { return true; } })();
const GULW_MAXR = 4, GULW_BACK = 1.15, GULW_FWD = 1.0, GULW_PRE = 0.55, GULW_POST = 1.2;   // a ring's life: from GULW_PRE pumps before its mark to GULW_POST after
const gulwHash = (k, s) => { const x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const _gw = { t: null, rings: Array.from({ length: GULW_MAXR }, () => ({ m: 0, width: 0.3, depth: 0 })) }, GULW_OUT = { rings: [], slack: 0 };
/* the shove (T_SHOVE: 0.9 m in one heave, the pumps off) and the slip (T_SLIP) are single moves: each gets its own ring [start, end, strength] */
const GULW_XR = [[T_SHOVE - 0.45, T_SHOVE + 1.35, 0.95], [T_SLIP - 0.35, T_SLIP + 0.75, 0.8]];
const gulwOn = (t) => pumpOn(t) * sm(T_GULP + 0.35, T_GULP + 0.75, t);
/* one ring's squeeze along the tube: a flat top a third of its half-width, a smootherstep shoulder over the rest; the leading side (down the
   tube) a little longer than the trailing (the muscle ahead of it is already gathering) */
const gulwProf = (m, g) => { const d = m - g.m, a = Math.abs(d) / (g.width * (d > 0 ? 1.15 : 0.9)); return a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67); };
function gulWave(t) {
  if (_gw.t === t) return GULW_OUT; _gw.t = t;
  const O = GULW_OUT, L = O.rings; L.length = 0; O.slack = 0;
  if (!GULWAVE) return O;
  if (t < T_GULP + 0.3 || t > T_FALL) return O; const on = gulwOn(t);
  const M = PUMP_MARKS, i0 = pumpI(t);
  for (let i = Math.max(0, i0 - 1); i <= Math.min(M.length - 1, i0 + 1) && L.length < GULW_MAXR && on > 0; i++) {
    const P = i + 1 < M.length ? M[i + 1] - M[i] : M[i] - M[i - 1], pace = 0.88 + 0.24 * gulwHash(i, 2);   // (its own pace: some roll faster than others)
    const a = M[i] - GULW_PRE * P * pace, b = M[i] + GULW_POST * P * pace; if (t <= a || t >= b) continue;
    const u = (t - a) / (b - a), mA = herM(Math.max(T_GULP, a)), mB = herM(b);
    const depth = on * (0.62 + 0.38 * gulwHash(i, 1)) * sst(u / 0.22) * (1 - sst((u - 0.78) / 0.22));      // (eases in as it gathers, out as it dissolves)
    if (depth <= 1e-4) continue;
    const g = _gw.rings[L.length]; g.m = lerp(mA - GULW_BACK, mB + GULW_FWD, 0.3 * u + 0.7 * u * u * (3 - 2 * u)); g.width = 0.26 + 0.12 * gulwHash(i, 3); g.depth = depth; L.push(g); }
  for (let k = 0; k < GULW_XR.length && L.length < GULW_MAXR; k++) { const [a, b, str] = GULW_XR[k]; if (t <= a || t >= b) continue;   // the big single moves (the shove, the slip): a ring of their own
    const u = (t - a) / (b - a), mA = herM(a), mB = herM(b), depth = str * sst(u / 0.25) * (1 - sst((u - 0.75) / 0.25)); if (depth <= 1e-4) continue;
    const g = _gw.rings[L.length]; g.m = lerp(mA - GULW_BACK, mB + GULW_FWD, 0.3 * u + 0.7 * u * u * (3 - 2 * u)); g.width = 0.34; g.depth = depth; L.push(g); }
  const mh = herM(t); let q = 0; for (const g of L) { const v = g.depth * Math.max(gulwProf(mh, g), 0.7 * gulwProf(mh - 0.45, g), 0.7 * gulwProf(mh + 0.35, g)); if (v > q) q = v; }   // (anywhere on her: hips, chest, knees)
  O.slack = Math.max(on, L.length ? 1 : 0) * (1 - Math.min(1, q * 1.4));
  return O;
}
function gulSqueezeAt(t, m) { if (!GULWAVE) return 0; const W = gulWave(t); let q = 0;
  for (const g of W.rings) { const v = g.depth * gulwProf(m, g); if (v > q) q = v; }
  return q > 1 ? 1 : q; }
/* her travel offset: within each pump (pumpQ), ahead as the ring rolls over her middle, back to 0 by the next mark */
function gulPush(t) { if (!GULWAVE) return 0; const on = gulwOn(t); if (on <= 0) return 0;
  const x = pumpX(t), k = Math.floor(x), q = x - k; if (k < 0) return 0;
  return on * (0.035 + 0.035 * gulwHash(k, 1)) * sst((q - 0.28) / 0.32) * (1 - sst((q - 0.62) / 0.36)); }
/* the gullet's muscle bed for the audio (17_game): how hard a ring is on her now */
function gulwAudio(t) { if (!GULWAVE || !gutS.body || t >= T_FALL) return 0; const mh = herM(t); return Math.min(1, Math.max(gulSqueezeAt(t, mh), gulSqueezeAt(t, mh - 0.45))); }
/* ---------- the wall (12a gulPass, under GULWAVE) ----------
   gulwRow(t, um): the squeeze on a ring of the tube (row) at um, for gulPass. Where a row crosses her, the ring wraps the wall onto her spoke
   exits (her proxy + GUL_MG: never through her, the clamp after holds it off her), tighter than the drape (toward her own exits, so her
   shoulders, arms and legs show pressed into it); where it misses her, the ring closes the tube to a waist. gulwFold: the lining's
   longitudinal mucosal folds, by bearing th (0..2pi) and um: GULW_NF ridges that meander down the tube; they bunch up deep where the wall
   is contracted and flatten where it is stretched (over her). Asymmetry: each ring bites a little harder on one side (gulwBias). */
const GULW_GAP = 0.05, GULW_NF = 9, GULW_RQ = new Float32Array(gulWall.rowsF), GULW_FD = new Float32Array(gulWall.nF);
const gulwFold = (th, um) => { const c = 0.5 + 0.5 * Math.cos(GULW_NF * th + 0.9 * Math.sin(um * 2.3 + 1.1) + 0.5 * Math.sin(th * 2 + um * 0.7)); return c * c * c; };
const gulwBias = (th, um) => 1 + 0.16 * Math.cos(th - 1.3 * um - 0.8);
_gulReady = true;   // (round 14 "her": herM may add gulPush from here on; 10_pose declares it: herM is called while the chunks load)
