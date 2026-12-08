/* ---------- round 14 (session "gul14w"): the rolling gullet: the ring timeline and the squeeze it puts on her ----------
   The shared interface between the wall (12a gulGoals, 12a1 sleeve, 15b section, 12b strands, 12d fluids, 03/17 audio; session "wall") and
   her (10a/10 pose, herM's travel pulses, 11c face, 14 camera; session "her"). All of it is a pure function of scene time: seek-safe.
   * GULWAVE: localStorage `snaptrap-gulwave` = "waves" (default) | "classic" (exactly v35's gullet). Page button "Gullet: waves/classic".
   * Arc length m along the gullet, metres from the throat, as herM(t) (0 .. GUL_LEN).
   * gulWave(t): what the gullet wall is doing at scene time t (one shared object, memoised on t; do not keep it across calls or write to it):
       rings   [{ m, width, depth }]: each travelling ring's middle (arc length, m), its half-width (m), its squeeze 0..1; only the live ones
       slack   0..1 how relaxed the wall is between rings (the gasp of slack)
     In classic everything is 0 and rings is empty.
   * gulSqueezeAt(t, m): the squeeze at arc length m, 0 (rest) .. 1 (the ring closed onto her).
   * gulPush(t): her travel offset from the rings (metres, added to herM by the pose code); 0 under classic and 0 at every herM anchor.
   (STUB: the interface only; the timeline lands next.) */
const GULWAVE = (() => { try { return localStorage.getItem("snaptrap-gulwave") !== "classic"; } catch (e) { return true; } })();
const _gw = { t: null }, GULW_OUT = { rings: [], slack: 0 };
function gulWave(t) { if (_gw.t === t) return GULW_OUT; _gw.t = t; GULW_OUT.rings.length = 0; GULW_OUT.slack = 0; return GULW_OUT; }
function gulSqueezeAt(t, m) { if (!GULWAVE) return 0; const W = gulWave(t); let q = 0;
  for (const g of W.rings) { const a = Math.abs(m - g.m) / g.width, v = g.depth * (a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67)); if (v > q) q = v; }
  return q > 1 ? 1 : q; }
function gulPush(t) { return 0; }
