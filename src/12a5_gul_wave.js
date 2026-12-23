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
/* round 18 ("gul18"): a third value, "wrack" (the new default): the user's lab pick (Gullet tab: rolling rings, one on her at a time, squeeze
   0.34, wave speed 1, width 0.80 m, stiffness 0.14, thickness 0.06, 8 folds, slipperiness 0.3). "bold" stays exactly v40.1. GUL_WRACK is
   bold plus: one big slow ring at a time (WR_*, gulwWrack), a round ring that SHE is fitted into (12a6's fit, 12a's round row), a slow
   spring-back with ripples behind it, and her body driven by it (10_pose). BOLD_GUL is true for both "bold" and "wrack". */
/* round 18 r6 ("gul18", "peri", the new default): real peristalsis. Each wave is a contraction ring IN THE TUBE'S FRAME: born in the tube
   above her head, it travels down the tube at its own fixed speed (faster than she moves: it overtakes her head to feet in ~4 s), crushes
   her as it passes (uniform squash to ~50%, the lumen shut to a waist where she is not), springs open behind her in ~0.6-1 s with ripples,
   and runs on down the tube ahead of her and fades. One on her at a time (PERI_TC, 10_pose: her hips' crossings, 4.5-5.5 s apart from a
   hash; the shove is the first, the cardia's last squeeze the last). Between waves the wall lies loosely on her (a light drape, ~5% squash)
   and she fights it; each wave carries her a few cm as it passes her hips (10_pose herMBase). GUL_WRACK stays true under "peri" (the round
   bore, her fit, the proxy pads, the section caps are shared); everything that differs is under GUL_PERI. "wrack" is exactly v40.13. */
const GUL_MODE = (() => { try { const v = localStorage.getItem("snaptrap-bold-gul"); return v === "classic" ? "classic" : v === "bold" ? "bold" : v === "wrack" ? "wrack" : "peri"; } catch (e) { return "peri"; } })();
const BOLD_GUL = GUL_MODE !== "classic", GUL_PERI = GUL_MODE === "peri", GUL_WRACK = GUL_MODE === "wrack" || GUL_PERI;
/* the wrack rings: half-width WR_W (m); each slides from WR_BACK m behind her hips (its front just behind her raised hands) to WR_FWD past
   them (its back clear of her feet) over WR_LIFE s (0.76 m/s over her); on her hips at each WR_TC (one ring at a time: each is gone before
   the next is in; the shove's heave rides the first, the relief and the slam/choke stay their own beats, the last rolls her on to the cardia).
   Behind each ring the squeeze is let go slowly (WR_SPR of it held, easing out over WR_SPRW half-widths: stiffness 0.14) with ripples
   (WR_RIP m, gulRipAt). WR_C: how far the ring closes the tube (share of GUL_R) at full squeeze. */
const WR_W = 0.8, WR_BACK = 2.05, WR_FWD = 1.75, WR_LIFE = 5.0, WR_SPR = GUL_PERI ? 0.35 : 0.86, WR_SPRW = GUL_PERI ? 0.45 : 2.6, WR_RIP = GUL_PERI ? 0.03 : 0.022, WR_RIPW = GUL_PERI ? 1.6 : 2.2, WR_C = GUL_PERI ? 0.84 : 0.5, WR_TAIL = 0.5;   // (peri: the spring-back WR_SPR held, e-folding over 0.6 half-widths: ~0.6-1 s at the waves' speeds; the waist shuts to 0.16 of the bore)
const WR_TC = [T_SHOVE + 0.05, T_SHOVE + 4.3, T_SHOVE + 8.4, T_UNCHOKE + 2.9];
/* round 18 r4 (gul18, wrack): the GRIP. The whole gullet holds her all the time: a firm, uniform, round squeeze along the whole of her (her
   station herM + WR_GRIPC, flat over +-WR_GRIPW m, easing off over WR_GRIPS m past it), as a squeeze of WR_GRIP (the wall's radius
   GUL_R (1 - WR_C WR_GRIP), 12a gulPass; her own squash WR_GSQ, 12a6), from the squeeze (T_SQUEEZE) until the rings let go before the
   cardia. The ring is the peak on top of it; behind the ring the wall springs back to the grip, never loose. Pure in t. */
const WR_GRIP = 0.78, WR_GSQ = GUL_PERI ? 0.04 : 0.27, WR_GRIPC = 0.1, WR_GRIPW = 0.95, WR_GRIPS = 0.35;
function gulGripOn(t) { return GUL_WRACK ? sm(T_SQUEEZE - 0.5, T_SQUEEZE + 0.3, t) * (1 - sm(T_SPHINCTER - 0.6, T_SPHINCTER - 0.15, t)) : 0; }
function gulGripProf(s) { const a = Math.abs(s) - WR_GRIPW; return a <= 0 ? 1 : 1 - sst(a / WR_GRIPS); }
/* (12a6) the grip on her body goes in three overlapping slots along her (head side, middle, feet side: P.w = -2, -1, -3, centred
   WR_GSLOT m apart), each with the tube's own centre, tangent and curvature where it sits (one straight slot was 0.3 m off the coil's bend at
   her feet); cos^2 windows that sum to 1, the end slots flat out past her ends. s: past the slot's centre (m) */
const WR_GSLOT = 0.6;
function gulGripSlotW(ty, s) { const d = s / WR_GSLOT; if ((ty === -2 && d <= 0) || (ty === -3 && d >= 0)) return 1; return Math.abs(d) < 1 ? Math.cos(d * Math.PI / 2) ** 2 : 0; }
const gulGripSlotO = (ty) => ty === -2 ? -WR_GSLOT : ty === -3 ? WR_GSLOT : 0;
function gulGripAt(t, m) { const on = gulGripOn(t); return on > 0 ? WR_GRIP * on * gulGripProf(m - herM(t) - WR_GRIPC) : 0; }
const GULW_MAXR = GUL_WRACK ? (GUL_PERI ? 8 : 7) : 4, GULW_BACK = 1.45, GULW_FWD = 1.25, GULW_LIFE = 2.9;   // a ring rolls from GULW_BACK up the tube behind her hips to GULW_FWD past them, over ~GULW_LIFE s (its pace varies)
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
/* (wrack) the same with the slow spring-back behind it (d < 0: the part of her it has passed); tk weights the tail (the pose reads half of it) */
const wrTail = (m, g) => { const dd = (g.m - m) / g.width; return dd <= 0.33 ? 0 : WR_SPR * Math.exp(-(dd - 0.33) / WR_SPRW) * sm(0.33, 0.9, dd); };
const wrProf = (m, g, tk) => Math.max(gulwProf(m, g), tk * wrTail(m, g));
/* the flesh it shoves ahead of it and leaves behind it: a bulge just outside its shoulders (0..1) */
const gulwBulgeProf = (m, g) => { const a = Math.abs(m - g.m) / g.width - 1.3; return GUL_PERI && m < g.m ? 0.45 * Math.exp(-a * a / 0.18) : Math.exp(-a * a / 0.18); };   // (peri: the flesh is shoved on ahead of the wave; little is left behind it)
/* one ring, travelling with her (relative to herMBase): from GULW_BACK behind her hips to GULW_FWD past them, linear in time so it takes
   ~1.6-2 s over her body (head to feet), on her hips at tc; life D */
function gulwPut(t, tc, D, str, width, on, bk = GULW_BACK, fw = GULW_FWD) { const a = tc - D * bk / (bk + fw), u = (t - a) / D; if (u <= 0 || u >= 1) return;
  const depth = on * str * sst(u / 0.2) * (1 - sst((u - 0.8) / 0.2)); if (depth <= 1e-4 || GULW_OUT.rings.length >= GULW_MAXR) return;
  const g = _gw.rings[GULW_OUT.rings.length]; g.m = gwM(t) + lerp(-bk, fw, u); g.width = width; g.depth = depth; GULW_OUT.rings.push(g); }
/* (wrack) when its rings may be in: not in the relief's slack, the slam (its own crush) or the choke's hold, gone before the cardia opens;
   eased over ~0.5 s (a causal-free average, pure in t) */
const wrOnRaw = (t) => sm(T_GULP + 0.35, T_GULP + 0.75, t) * (1 - chokeSt(t)) * (1 - reliefSlack(t)) * (1 - sm(T_SPHINCTER - 0.6, T_SPHINCTER - 0.15, t));
function wrOn(t) { let a = 0; for (let k = -3; k <= 3; k++) a += wrOnRaw(t + k * 0.08) * (4 - Math.abs(k)); return a / 16; }
function gulwWrack(t, O) {
  const on = wrOn(t) * (1 - gulSlamW(t)); if (on <= 0) return;
  for (const tc of WR_TC) gulwPut(t, tc, WR_LIFE, 1, WR_W, on, WR_BACK, WR_FWD);
  const mh = gwM(t); let q = 0, dm = 0; for (const g of O.rings) { dm = Math.max(dm, g.depth); const v = g.depth * Math.max(gulwProf(mh, g), 0.7 * gulwProf(mh - 0.45, g), 0.7 * gulwProf(mh + 0.35, g)); if (v > q) q = v; }
  O.slack = Math.max(wrOn(t), Math.min(1, dm * 3)) * (1 - Math.min(1, q * 1.4));
}
/* (peri) the waves: PERI_TC (10_pose) her hips' crossing times. A wave moves down the TUBE, not with her: its station is her travel smoothed
   over +-1.5 s (periMs: none of her jolts, surges or the slam reach it) plus a steady overtake PERI_VR m/s past her (faster once clear of
   her, PERI_VX), so it comes down from well above her head (PERI_BORN m), overtakes her head to feet in ~4 s and runs on down the tube
   ahead of her (to PERI_GONE m past her hips) and fades. Its speed in the tube is never under PERI_VR - her smoothed back-crawl. */
const PERI_W = 0.32, PERI_BORN = 1.9, PERI_GONE = 2.6, PERI_VR = 0.5, PERI_VX = 0.25;
function periMs(t) { let a = 0, w = 0; for (let k = -6; k <= 6; k++) { const c = 7 - Math.abs(k); a += c * gwM(t + 0.05 * k); w += c; } return a / w; }   // (her travel over +-0.3 s: over +-1.5 s the wave lagged the duct's surge and sat on her knees for a second, 33.4-34.0)
const periRel = (u) => PERI_VR * u * (1 + PERI_VX * Math.max(0, Math.abs(u) - 2) ** 2 / Math.max(1e-6, Math.abs(u) - 1.0));   // (u = t - tc: 0 at her hips; past +-2 s it speeds up, so it never lingers far off her)
const periOn = (t) => sm(T_SQUEEZE - 1.2, T_SQUEEZE - 0.6, t) * (1 - chokeSt(t)) * (1 - sm(T_SPHINCTER - 0.45, T_SPHINCTER - 0.05, t));   // (r6 review: W4 hands her to the cardia as it leaves her feet)
/* round 18 r6 hook for sph18 (07d, the cardia): seconds since the last wave's middle crossed her hips (PERI_TC[3], 44.60 s), pure in t; negative
   before it. From then the wave drives her on into the cardia: her hips are crushed ~50% to ~+0.5, easing to ~30% by +1.2, and it is gone by
   ~+1.4 (46.0 s: it fades out over T_SPHINCTER - 0.6 .. -0.15, periOn). null when the gullet is not "peri" (keep the cardia's own timing then) */
function gulPeriCardiaT(t) { return GUL_PERI ? t - PERI_TC[3] : null; }
function gulwPeri(t, O) {
  const on = periOn(t) * (1 - gulSlamW(t)); if (on <= 0) return; let ms = NaN;
  for (let k = 0; k < PERI_TC.length; k++) { const u = t - PERI_TC[k]; if (u < -12 || u > 12 || O.rings.length >= GULW_MAXR) continue; const r = periRel(u); if (r <= -PERI_BORN || r >= PERI_GONE) continue;
    const depth = on * sst((r + PERI_BORN) / 0.4) * (1 - sst((r - PERI_GONE + 0.6) / 0.6)); if (depth <= 1e-4) continue;
    if (ms !== ms) ms = periMs(t); const g = _gw.rings[O.rings.length]; g.m = ms + r; g.width = PERI_W * (0.94 + 0.12 * gulwHash(k, 3)); g.depth = depth; O.rings.push(g); }
  const mh = gwM(t); let q = 0; for (const g of O.rings) { const v = g.depth * Math.max(gulwProf(mh, g), gulwProf(mh - 0.45, g), gulwProf(mh + 0.4, g)); if (v > q) q = v; }
  O.slack = on * (1 - Math.min(1, q * 1.4));
}
function gulWave(t) {
  if (_gw.t === t) return GULW_OUT; _gw.t = t;
  const O = GULW_OUT, L = O.rings; L.length = 0; O.slack = 0;
  if (!GULWAVE) return O;
  if (GUL_PERI) { if (t >= T_GULP + 0.3 && t <= T_FALL) gulwPeri(t, O); return O; }
  if (GUL_WRACK) { if (t >= T_GULP + 0.3 && t <= T_FALL) gulwWrack(t, O); return O; }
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
function gulSqueezeAt(t, m, tk = 1) { if (!GULWAVE) return 0; const W = gulWave(t); let q = 0;
  if (GUL_WRACK) { for (const g of W.rings) { const v = g.depth * wrProf(m, g, tk); if (v > q) q = v; } return q > 1 ? 1 : q; }
  for (const g of W.rings) { const v = g.depth * gulwProf(m, g); if (v > q) q = v; }
  return q > 1 ? 1 : q; }
/* (wrack) the ripples the slow spring-back leaves in the wall behind a ring (m, radial; + out): pure in t */
function gulRipAt(t, m) { if (!GUL_WRACK) return 0; const W = gulWave(t); let r = 0;
  for (const g of W.rings) { const dd = (g.m - m) / g.width; if (dd <= 0.33) continue; r += WR_RIP * g.depth * Math.exp(-(dd - 0.33) / WR_RIPW) * sm(0.33, 1.2, dd) * Math.sin(16 * m - 7 * t); }
  return r; }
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
/* her travel offset: within each pump (pumpQ), ahead as the ring rolls over her middle, back to 0 by the next mark (peri: none; her surges are in herMBase itself, forward only) */
function gulPush(t) { if (!GULWAVE || GUL_PERI) return 0; const on = gulwOn(t); if (on <= 0) return 0;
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
const GULW_GAP = 0.05, GULW_NF = 9, GULW_RQ = new Float32Array(gulWall.rowsF), GULW_GE = new Float32Array(gulWall.rowsF), GULW_BG = new Float32Array(gulWall.rowsF), GULW_FD = new Float32Array(gulWall.nF);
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
try { window.__gulw = { cue: () => periCueT(), rk: (t, m) => gsqRowK(t, m), raw: () => GSQ_RAWC, fine: (t) => gsqFine(t), kr: () => PERI_KR, cap2: (i) => { const C = GSQ_RAWC, o = i * 3, ax = C.A[o], ay = C.A[o + 1], az = C.A[o + 2], bx = C.B[o], by = C.B[o + 1], bz = C.B[o + 2], r = C.R[i]; gsqWarp(ax, ay, az, _gsE); gsqWarp(bx, by, bz, _gsF); let hit = false; for (let ri = 0; ri < GSQ.n && !hit; ri++) for (let f = 0; f <= 4 && !hit; f++) { const u = f / 4; gsqRing(ri, ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u, _gsM); const s = _gsS; for (let e = -2; e <= 2; e++) if (gsqK(ri, s + e * 0.5 * GSQ_CW * r) !== 1) { hit = true; break; } } _gsXA = _gsXB = 0; const R = hit ? gsqCapR(ax, ay, az, bx, by, bz, r) : r; return { hit, R: +R.toFixed(4), XA: +_gsXA.toFixed(4), XB: +_gsXB.toFixed(4), L: +Math.hypot(bx - ax, by - ay, bz - az).toFixed(3), E: Array.from(_gsE).map((x, k) => +((x - [ax, ay, az][k]) * 1000).toFixed(1)) }; }, kq: (x, y, z) => { const r = []; _gsKG = 1; const o = [0, 0, 0]; for (let i = 0; i < GSQ.n; i++) { const k = gsqRing(i, x, y, z, o); r.push([GSQ.P[i * 4 + 3], +_gsS.toFixed(3), +k.toFixed(4), +gsqK(i, _gsS).toFixed(4), GSQ_FIT.n === GSQ.n ? +gsqFitAt(i, _gsS / GSQ.P[i * 4 + 1]).toFixed(4) : -1]); } return r; }, cap: (t, i) => { gsqAt(t); const C = GSQ_RAWC, o = i * 3, A = [C.A[o], C.A[o + 1], C.A[o + 2]], B = [C.B[o], C.B[o + 1], C.B[o + 2]], RR = [0]; GSQ_CC.t = NaN; gsqCaps(t, A, B, RR, [C.R[i]], 1); return { A, B, R: RR[0], XA: _gsXA, XB: _gsXB, raw: [C.A[o], C.A[o + 1], C.A[o + 2]] }; }, gsq: (t) => { const G = gsqAt(t); return { n: G.n, P: Array.from(G.P.slice(0, G.n * 4)), C: Array.from(G.C.slice(0, G.n * 3)), K: Array.from(G.K.slice(0, G.n * 3)) }; }, fsd: (x, y, z, tx, ty, tz) => (GSQ_FSN = -1, gsqFineSD(x, y, z, tx, ty, tz)), warp: (x, y, z) => gsqWarp(x, y, z, [0, 0, 0]), pin: (t) => Object.assign({}, periPinQ(t)), sq: (t, m) => gulSqueezeAt(t, m), grip: (t, m) => gulGripAt(t, m), brace: (t) => gulBrace(t), LEN: GUL_LEN }; } catch (e) {}   // (round 16: tools/contact_check.js's peak-ring wrap)
