/* ---------- round 13: the rolling stomach (the shared interface; sto13w "wall" owns this chunk) ----------
   STUB written by sto13h ("her") on claude/r13-her so her pose, the tentacles, her face and the camera can be built against the
   interface before the real wave timeline lands; sto13w's 12a4 replaces this file wholesale on merge. Same names and signatures:
     STOWAVE              localStorage snaptrap-stowave = "waves" (default) | "classic"
     stoAxisS(p)          the stomach's long axis: 0 at the cardia end .. 1 at the far (pyloric) end
     stoWave(t)           a shared object (no allocation per call): rings [{ s, width, depth }], exitShut, crush, retro, churn,
                          churnAngle, clamp. Pure in t.
     stoSqueezeAt(t, p)   0 (rest) .. 1 (the wall closed onto her) at a world point
   The stub's axis runs along `away` (s = 0 at the +away end, where her feet lie, so a ring takes her feet first). Its timeline follows the
   brief's suggestion, keyed with tsto(T_X, d) so classic pace compresses it. */
const STOWAVE = (() => { try { return localStorage.getItem("snaptrap-stowave") !== "classic"; } catch (e) { return true; } })();
const SW_HALF = 1.45;                                                       // half the chamber's length along the stub's axis (m)
function stoAxisS(p) { return clamp(0.5 - 0.5 * ((p.x - STO.x) * away.x + (p.z - STO.z) * away.z) / SW_HALF, 0, 1); }
/* the rings: [start, classic seconds to cross the chamber (s -0.15 .. 1.15), half-width in s, squeeze] (the start through tsto) */
const SW_RINGS = [[T_SPLASH, 0.25, 1.9, 0.16, 0.45], [T_POUND, 0.1, 1.5, 0.14, 0.65], [T_POUND, 1.0, 1.4, 0.13, 0.8],
  [T_CLENCH, 0.05, 0.75, 0.13, 1], [T_FLOOD, 0.15, 0.9, 0.12, 0.95]];
const _sw = { rings: [], exitShut: 0, crush: 0, retro: 0, churn: 0, churnAngle: 0, clamp: 0 };
const _swPool = SW_RINGS.map(() => ({ s: 0, width: 0, depth: 0 }));
const swBump = (t, a, b, c, d) => sm(a, b, t) * (1 - sm(c, d, t));
function stoWave(t) {
  const o = _sw; o.rings.length = 0;
  for (let i = 0; i < SW_RINGS.length; i++) { const [A, d0, dur, w, q] = SW_RINGS[i], t0 = tsto(A, d0), t1 = tsto(A, d0 + dur);
    if (t < t0 || t > t1) continue; const u = (t - t0) / (t1 - t0), r = _swPool[i];
    r.s = -0.15 + 1.3 * u; r.width = w; r.depth = q * sm(0, 0.12, u) * (1 - sm(0.88, 1, u)); o.rings.push(r); }
  // the big ring drives her into the far end (shut), she is crushed there, then the spit-back (retro)
  o.exitShut = swBump(t, tsto(T_CLENCH, 0), tsto(T_CLENCH, 0.4), tsto(T_CLENCH, 0.95), tsto(T_CLENCH, 1.05)) + sm(tsto(T_FLOOD, 0.8), tsto(T_RISE, 0.2), t);
  o.exitShut = Math.min(1, o.exitShut);
  o.crush = swBump(t, tsto(T_CLENCH, 0.55), tsto(T_CLENCH, 0.75), tsto(T_CLENCH, 0.98), tsto(T_CLENCH, 1.04));
  o.retro = swBump(t, tsto(T_CLENCH, 0.98), tsto(T_CLENCH, 1.03), tsto(T_CLENCH, 1.1), tsto(T_FLOOD, -0.05));
  o.churn = swBump(t, tsto(T_STAB, 0.15), tsto(T_STAB, 0.5), tsto(T_CLENCH, -0.5), tsto(T_CLENCH, -0.1));
  { const a = tsto(T_STAB, 0.15), b = tsto(T_CLENCH, -0.1), u = clamp((t - a) / (b - a), 0, 1); o.churnAngle = 2.4 * Math.PI * u * u * (3 - 2 * u); }
  o.clamp = sm(tsto(T_FLOOD, 0.85), tsto(T_RISE, 0.3), t);
  return o;
}
function stoSqueezeAt(t, p) {
  const W = stoWave(t), s = stoAxisS(p); let q = 0;
  for (const r of W.rings) { const x = (s - r.s) / r.width; if (x > -1 && x < 1) q = Math.max(q, r.depth * (1 - x * x) * (1 - x * x)); }
  return Math.max(q, W.clamp, W.crush * sm(0.55, 0.85, s));
}
