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
/* (gul14h's DEV STUB of the timeline, on claude/r14-her only until gul14w's lands: rings born behind her head every ~2.6-3.4 s from the
   squeeze to the last squeeze (not through the choke's hold or the relief), rolling down past her feet at 0.8-1.2 m/s; the push a surge
   while the ring is on her hips, given back over the slack. It reads herMBase, never herM) */
const GULW_DEV = (() => { const L = []; let tb = T_SQUEEZE + 0.35, k = 0;
  while (tb < T_CARDIA - 0.4) { const h1 = hash(k, 901), h2 = hash(k, 902), h3 = hash(k, 903);
    if (!(tb > T_CHOKE - 1.2 && tb < T_UNCHOKE + 0.2) && !(tb > T_RELIEF - 0.3 && tb < T_SLAM)) L.push({ t0: tb, v: 0.8 + 0.4 * h1, w: 0.26 + 0.12 * h2, d: 0.65 + 0.35 * h3, push: 0.1 + 0.08 * h3 });
    tb += 2.6 + 0.8 * h2; k++; }
  return L; })();
const _gw = { t: null }, GULW_OUT = { rings: [], slack: 0 }, _gwPool = [];
function gulWave(t) { if (_gw.t === t) return GULW_OUT; _gw.t = t; GULW_OUT.rings.length = 0; GULW_OUT.slack = 0; if (!GULWAVE || t < T_GULP || t > T_FALL) return GULW_OUT;
  let busy = 0;
  for (let i = 0; i < GULW_DEV.length; i++) { const R = GULW_DEV[i], x = t - R.t0; if (x < 0 || x > 4.2) continue;
    const m = herMBase(t) - 0.95 + R.v * x + 0.12 * x * x, dep = R.d * sst(x / 0.45) * (1 - sst((x - 2.9) / 1.2));
    if (dep <= 0.002) continue; const g = _gwPool[i] || (_gwPool[i] = { m: 0, width: 0, depth: 0 }); g.m = m; g.width = R.w; g.depth = dep; GULW_OUT.rings.push(g); busy = Math.max(busy, dep); }
  GULW_OUT.slack = 1 - busy; return GULW_OUT; }
function gulSqueezeAt(t, m) { if (!GULWAVE) return 0; const W = gulWave(t); let q = 0;
  for (const g of W.rings) { const a = Math.abs(m - g.m) / g.width, v = g.depth * (a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67)); if (v > q) q = v; }
  return q > 1 ? 1 : q; }
function gulPush(t) { if (!GULWAVE) return 0; let p = 0;
  for (const R of GULW_DEV) { const x = t - R.t0; if (x < 0 || x > 6) continue; const go = sst((x - 0.7) / 1.1), back = sst((x - 2.2) / 2.4); p += R.push * R.d * (go - back); }
  return p; }
_gulReady = true;
