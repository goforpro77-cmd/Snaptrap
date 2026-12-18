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
   The rings ride the pump clock (10_pose PUMP API): one on every other pump mark (so ~1.5 s apart, the wall slack between), plus one each for
   the shove and the slip. A ring travels WITH her (relative to herMBase, never herM: herM = herMBase + gulPush in gul14h's 10_pose) from
   GULW_BACK up the tube behind her hips to GULW_FWD past them, linear in time over its life (~GULW_LIFE s), so it takes ~1.6-2 s to roll over
   her body, on her hips through its pump's surge. Strength, width and pace from a hash of its mark. gulBulgeAt: the flesh shoved ahead of
   it and left behind it. The file ends by setting gul14h's _gulReady. */
const GULWAVE = (() => { try { return localStorage.getItem("snaptrap-gulwave") !== "classic"; } catch (e) { return true; } })();
/* round 16 ("b16g", the bold pass): localStorage `snaptrap-bold-gul` = "bold" (default) | "classic" (exactly v38.2): the gullet's shots
   25.5-48.85 s (14_camera boldGulShots), the ring bands' shading (12a gulPass), her squeeze's crease and spring-back (12a6) and her struggle
   against each ring (10a). Page button "Gullet: bold/classic" (17_game, a reload). */
const BOLD_GUL = (() => { try { return localStorage.getItem("snaptrap-bold-gul") !== "classic"; } catch (e) { return true; } })();
const GULW_MAXR = 4, GULW_BACK = 1.45, GULW_FWD = 1.25, GULW_LIFE = 2.9;   // a ring rolls from GULW_BACK up the tube behind her hips to GULW_FWD past them, over ~GULW_LIFE s (its pace varies)
const gulwHash = (k, s) => { const x = Math.sin(k * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
const _gw = { t: null, rings: Array.from({ length: GULW_MAXR }, () => ({ m: 0, width: 0.3, depth: 0 })) }, GULW_OUT = { rings: [], slack: 0 };
/* her own travel for the timeline: herMBase (gul14h's herM is herMBase + gulPush; reading herM here would loop herM -> gulPush -> gulWave) */
const gwM = (t) => typeof herMBase === "function" ? herMBase(t) : herM(t);
/* the shove (T_SHOVE: 0.9 m in one heave, the pumps off) and the slip (T_SLIP) are single moves: each gets its own ring [on her hips at, strength] */
const GULW_XR = [[T_SHOVE + 0.45, 0.95], [T_SLIP + 0.2, 0.8]];
const gulwOn = (t) => (BOLD_GUL ? gwOnW(t) : pumpOn(t)) * sm(T_GULP + 0.35, T_GULP + 0.75, t);
function gwOnW(t) { let a = 0; for (let k = -3; k <= 3; k++) a += pumpOn(t + k * 0.07) * (4 - Math.abs(k)); return a / 16; }   // (round 16, b16g: the rings come back after the choke over ~0.7 s, not 0.25: the wrap jumped 29 points in 0.05 s at 42.05)
/* one ring's squeeze along the tube: a flat top a third of its half-width, a smootherstep shoulder over the rest; the leading side (down the
   tube) a little longer than the trailing (the muscle ahead of it is already gathering) */
const gulwProf = (m, g) => { const d = m - g.m, a = Math.abs(d) / (g.width * (d > 0 ? 1.15 : 0.9)); return a <= 0.33 ? 1 : a >= 1 ? 0 : 1 - sst((a - 0.33) / 0.67); };
/* the flesh it shoves ahead of it and leaves behind it: a bulge just outside its shoulders (0..1) */
const gulwBulgeProf = (m, g) => { const a = Math.abs(m - g.m) / g.width - 1.3; return Math.exp(-a * a / 0.18); };
/* one ring, travelling with her (relative to herMBase): from GULW_BACK behind her hips to GULW_FWD past them, linear in time so it takes
   ~1.6-2 s over her body (head to feet), on her hips at tc; life D */
function gulwPut(t, tc, D, str, width, on) { const a = tc - D * GULW_BACK / (GULW_BACK + GULW_FWD), u = (t - a) / D; if (u <= 0 || u >= 1) return;
  const depth = on * str * sst(u / 0.2) * (1 - sst((u - 0.8) / 0.2)); if (depth <= 1e-4 || GULW_OUT.rings.length >= GULW_MAXR) return;
  const g = _gw.rings[GULW_OUT.rings.length]; g.m = gwM(t) + lerp(-GULW_BACK, GULW_FWD, u); g.width = width; g.depth = depth; GULW_OUT.rings.push(g); }
function gulWave(t) {
  if (_gw.t === t) return GULW_OUT; _gw.t = t;
  const O = GULW_OUT, L = O.rings; L.length = 0; O.slack = 0;
  if (!GULWAVE) return O;
  if (t < T_GULP + 0.3 || t > T_FALL) return O; const on = gulwOn(t) * (1 - gulSlamW(t));   // (the slam is its own crush: the rings give way to it)
  const M = PUMP_MARKS, i0 = pumpI(t);
  // a ring on every other pump (the even marks): on her hips through the pump's surge; ~1.5 s apart, so the wall goes slack between them
  if (on > 0) for (let i = Math.max(0, (i0 - 6) & ~1); i <= Math.min(M.length - 1, i0 + 4); i += 2) {
    const P = i + 1 < M.length ? M[i + 1] - M[i] : M[i] - M[i - 1], D = GULW_LIFE * (0.88 + 0.24 * gulwHash(i, 2));   // (its own pace: some roll faster than others)
    gulwPut(t, M[i] + 0.6 * P, D, 0.7 + 0.3 * gulwHash(i, 1), 0.27 + 0.1 * gulwHash(i, 3), on); }
  for (const [tc, str] of GULW_XR) gulwPut(t, tc, GULW_LIFE * 0.9, str, 0.34, 1 - gulSlamW(t));   // the big single moves: a ring of their own
  const mh = gwM(t); let q = 0; for (const g of L) { const v = g.depth * Math.max(gulwProf(mh, g), 0.7 * gulwProf(mh - 0.45, g), 0.7 * gulwProf(mh + 0.35, g)); if (v > q) q = v; }   // (anywhere on her: hips, chest, knees)
  let dm = 0; if (BOLD_GUL) for (const g of L) dm = Math.max(dm, g.depth);
  O.slack = Math.max(on, BOLD_GUL ? Math.min(1, dm * 3) : L.length ? 1 : 0) * (1 - Math.min(1, q * 1.4));   // (round 16, b16g: bold, by the rings' depth: a ring of depth 0.003 as the pumps came back made the slack jump 0 -> 1 and the wall let go of her 3 cm in a frame, 40.1 and 41.8)
  return O;
}
function gulSqueezeAt(t, m) { if (!GULWAVE) return 0; const W = gulWave(t); let q = 0;
  for (const g of W.rings) { const v = g.depth * gulwProf(m, g); if (v > q) q = v; }
  return q > 1 ? 1 : q; }
/* the bulge of wall shoved ahead of a ring and left behind it, 0..1 (the wall, 12a gulPass) */
function gulBulgeAt(t, m) { if (!GULWAVE) return 0; const W = gulWave(t); let b = 0;
  for (const g of W.rings) { const v = g.depth * gulwBulgeProf(m, g); if (v > b) b = v; }
  if (BOLD_GUL) { const br = gulBrace(t); if (br > 0) { const d = (m - (gwM(t) + GULB_AT)) / GULB_W; b = Math.max(b, GULB_K * br * Math.exp(-d * d)); } }   // (round 16: her push: the wall round her head and arms bulged out as she braces, before the ring wins)
  return b; }
/* round 16 ("b16g", BOLD_GUL): how hard she braces against the ring coming down the tube at her head, 0..1 (pure in t). It rises as the
   ring's front closes from GULB_GAP m above her head and is gone once it is on her; her pose (10_pose gulWavePose: arms braced out to the
   walls, clawing at the folds, kicking) and the wall (gulBulgeAt: pushed out round her head and arms by up to GULB_K of the bulge) share it */
const GULB_GAP = 0.75, GULB_AT = -0.65, GULB_W = 0.5, GULB_K = 0.65;
function gulBraceRaw(t) { const W = gulWave(t), mHead = gwM(t) - 0.55; let br = 0;
  for (const r of W.rings) { const gap = mHead - (r.m + r.width); br = Math.max(br, Math.min(1, 1.3 * r.depth) * sm(GULB_GAP, 0.1, gap) * (1 - sm(0.05, -0.08, gap))); }
  return br; }
/* released over GULB_REL s, never dropped in a frame (the ring landing cut it off over ~0.1 s: her arms snapped back and flicked a braid
   through the wall, 33.2); memoised on t, and gulWave left at t for the callers after it */
const GULB_REL = 0.3, _gbr = { t: NaN, v: 0 };
function gulBrace(t) { if (!GULWAVE || !BOLD_GUL) return 0; if (_gbr.t === t) return _gbr.v; let br = 0;
  for (let k = 0; k <= 5; k++) { const d = k * GULB_REL / 5; br = Math.max(br, gulBraceRaw(t - d) * (1 - sst(d / GULB_REL))); }
  gulWave(t); _gbr.t = t; _gbr.v = br; return br; }
/* her travel offset: within each pump (pumpQ), ahead as the ring rolls over her middle, back to 0 by the next mark */
function gulPush(t) { if (!GULWAVE) return 0; const on = gulwOn(t); if (on <= 0) return 0;
  const x = pumpX(t), k = Math.floor(x), q = x - k; if (k < 0) return 0;
  return on * (0.035 + 0.035 * gulwHash(k, 1)) * sst((q - 0.28) / 0.32) * (1 - sst((q - 0.62) / 0.36)); }
/* the gullet's muscle bed for the audio (17_game): how hard a ring is on her now */
function gulwAudio(t) { if (!GULWAVE || !gutS.body || t >= T_FALL) return 0; const mh = gwM(t); return Math.min(1, Math.max(gulSqueezeAt(t, mh), gulSqueezeAt(t, mh - 0.45))); }
/* ---------- the wall (12a gulPass, under GULWAVE) ----------
   gulwRow(t, um): the squeeze on a ring of the tube (row) at um, for gulPass. Where a row crosses her, the ring wraps the wall onto her spoke
   exits (her proxy + GUL_MG: never through her, the clamp after holds it off her), tighter than the drape (toward her own exits, so her
   shoulders, arms and legs show pressed into it); where it misses her, the ring closes the tube to a waist. gulwFold: the lining's
   longitudinal mucosal folds, by bearing th (0..2pi) and um: GULW_NF ridges that meander down the tube; they bunch up deep where the wall
   is contracted and flatten where it is stretched (over her). Asymmetry: each ring bites a little harder on one side (gulwBias). */
const GULW_GAP = 0.05, GULW_NF = 9, GULW_RQ = new Float32Array(gulWall.rowsF), GULW_BG = new Float32Array(gulWall.rowsF), GULW_FD = new Float32Array(gulWall.nF);
const gulwFold = (th, um) => { const c = 0.5 + 0.5 * Math.cos(GULW_NF * th + 0.9 * Math.sin(um * 2.3 + 1.1) + 0.5 * Math.sin(th * 2 + um * 0.7)); return c * c * c; };
const gulwBias = (th, um) => 1 + 0.16 * Math.cos(th - 1.3 * um - 0.8);
try { _gulReady = true; } catch (e) {}   // (gul14h's 10_pose declares it: herM may add gulPush from here on; herM is called while the chunks load)
/* round 16 ("b16g", BOLD_GUL): the sphincters' collars (07d collarMat: the throat's and the cardia's) were a flat, saturated red under her
   lamp (a flower of lobes with no form; the lobes are 07d bulbMat, the collar's lip collarMat). Darker and toward oxblood, their lobes shaded down where they turn from the lens (the creases
   between them and the lip's fold go dark), so the collar reads as packed muscle. Composed over its hooks the way 12d1 / 15b wrap them. */
if (BOLD_GUL) for (const m of [collarMat, bulbMat]) {
  const d = Object.getOwnPropertyDescriptor(m, "onBeforeCompile"), k = Object.getOwnPropertyDescriptor(m, "customProgramCacheKey");
  const patch = (sh) => { if (!sh.fragmentShader.includes("#include <dithering_fragment>") || !sh.fragmentShader.includes("vViewPosition")) return;
    sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `{ float bgNv = abs(dot(normalize(normal), normalize(vViewPosition)));
      float bgL = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 bgC = mix(vec3(bgL), gl_FragColor.rgb, 0.62) * vec3(0.95, 0.72, 0.82);
      gl_FragColor.rgb = bgC * (0.68 * mix(0.35, 1.0, smoothstep(0.08, 0.75, bgNv))); }
#include <dithering_fragment>`); };
  if (d && d.get && k && k.get) {
    Object.defineProperty(m, "onBeforeCompile", { configurable: true, get: () => { const f = d.get(); return (sh, r) => { f(sh, r); patch(sh); }; }, set: d.set });
    Object.defineProperty(m, "customProgramCacheKey", { configurable: true, get: () => { const f = k.get(); return () => f() + "|bgc"; }, set: k.set });
    m.needsUpdate = true; }
}
try { window.__gulw = { sq: (t, m) => gulSqueezeAt(t, m), brace: (t) => gulBrace(t), LEN: GUL_LEN }; } catch (e) {}   // (round 16: tools/contact_check.js's peak-ring wrap)
