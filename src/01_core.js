"use strict";
const $ = (id) => document.getElementById(id);
const V = THREE.Vector3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sm = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
/* (r19 perf) localStorage snaptrap-perf-sqrt (on unless "off"): the film's busiest Math.hypot call sites use sqrt(a^2 + b^2) instead (V8's hypot is a
   variadic builtin: not inlined, and it allocates its result). Within an ulp of hypot; "off" is the old arithmetic bit for bit */
/* (round 20, mob20: memos of pure functions of scene time. The gullet's clock functions (her travel down the tube herMBase, the squeeze
   gulSq, the wave's rings gulWave, the pin weights periPinQ) are asked 3,000-7,000 times a frame for 100-400 distinct times (every wall
   row, every pose sample and each other). Each keeps a direct-mapped table keyed on the exact time asked: a hit returns the number the
   function gave for that same time before, so nothing changes, to the last bit. The tables empty when the escape branch changes.
   snaptrap-perf-memo = "off": as before. PERF_MEMO_CHK (tools/memo_check.js sets it in a copy of the build): on every hit the function
   is also run afresh and compared with Object.is; window.__memo counts hits and differences.) */
let FRAME_N = 0;   // (mob20: counts frameBody's frames, 17_game; what is built once a frame is keyed on it, 14_camera stagedShots)
const PERF_CULL = (() => { try { return localStorage.getItem("snaptrap-perf-cull") !== "off"; } catch (e) { return true; } })();   // (mob20: work the lens cannot see is skipped where that is exact, 07d sphUpdate)
const PERF_MEMO = (() => { try { return localStorage.getItem("snaptrap-perf-memo") !== "off"; } catch (e) { return true; } })(), PERF_MEMO_CHK = false, MEMO_ST = { hit: 0, bad: 0, log: [] };
function tmNew(bits, w) { const n = 1 << bits; return { m: n - 1, k: new Float64Array(n).fill(NaN), v: new Float64Array(n * (w || 1)), e: null }; }
const _tmF = new Float64Array(1), _tmU = new Uint32Array(_tmF.buffer);   // (the slot from the double's own bits: times an ulp apart, t + 0.06 + 0.12 k summed two ways, take different slots)
function tmI(t, C) { if (C.e !== escapeAt) { C.k.fill(NaN); C.e = escapeAt; } _tmF[0] = t; return (Math.imul(_tmU[0] ^ Math.imul(_tmU[1], 0x85EBCA6B), 0x9E3779B1) >>> 14) & C.m; }
function memoChk(name, t, a, b) { MEMO_ST.hit++; if (!Object.is(a, b)) { MEMO_ST.bad++; if (MEMO_ST.log.length < 30) MEMO_ST.log.push([name, t, a, b]); } }
if (PERF_MEMO_CHK) window.__memo = MEMO_ST;
/* (round 20, mob20: the phone mode. snaptrap-phone: "auto" (default: on for a touch device with a small screen) | "on" | "off" (the film as it was, pixel for pixel).
   PHONE.on is fixed at load (what is built); the measures themselves are listed in docs/r20_mob.md. */
const PHONE = (() => { let pref = "auto"; try { pref = localStorage.getItem("snaptrap-phone") || "auto"; } catch (e) {} if (pref !== "on" && pref !== "off") pref = "auto";
  let touch = false, small = false; try { touch = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches; small = Math.min(screen.width, screen.height) <= 600 || /Mobi|Android|iPhone|iPod/.test(navigator.userAgent); } catch (e) {}
  let lift = true; try { lift = localStorage.getItem("snaptrap-phone-lift") !== "off"; } catch (e) {}
  let lite = true; try { lite = localStorage.getItem("snaptrap-phone-lite") !== "off"; } catch (e) {}
  const on = pref === "on" || (pref === "auto" && touch && small); return { pref, touch, small, lift, on, lite: on && lite }; })();   // (lite: the gut's lighter simulation, 07a / 12a; phone mode only)
/* the picture's box in CSS pixels: the window, or (phone mode, portrait, the film running: body.phband) a 16:9 band across its top. 17_game's resize keeps it. */
const VIEW = { w: innerWidth, h: innerHeight, band: false };
const PERF_SQRT = (() => { try { return localStorage.getItem("snaptrap-perf-sqrt") !== "off"; } catch (e) { return true; } })();
const qh2 = PERF_SQRT ? (a, b) => Math.sqrt(a * a + b * b) : (a, b) => Math.hypot(a, b), qh3 = PERF_SQRT ? (a, b, c) => Math.sqrt(a * a + b * b + c * c) : (a, b, c) => Math.hypot(a, b, c);
const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const easeIn = (u) => Math.pow(clamp(u, 0, 1), 2.4);
const pulse = (t0, len, t) => (t > t0 && t < t0 + len) ? Math.exp(-(t - t0) / len * 4) : 0;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hash = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); };
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- timeline (scene seconds, game-over path) ----------
   Act I  THE CLEARING   walk in, the last camp, the hole, the poke
   Act II THE HUNT       roar, run, whip, log, trip, drag, slash, wrist, waist, the lip
   Act III THE MAW       hang, anchor, pop, haul, yank, fang, bite, lunge, the sky closes
   Act IV  THE SWALLOW   inside, the throat, the gullet, the squeeze, the second mouth, the stomach, the pool, the pounding, the machete, the clench, the dark, aftermath */
/* round 18 (stomach size): localStorage `snaptrap-stosize` = "big" (default) | "classic" (exactly v40.15's chamber). Big: the chamber's
   half-axes 1.55 x 1.05 x 1.3 -> 2.10 x 1.55 x 1.75, its centre 0.5 m lower so its roof (the cardia, the gullet) stays where it was, the acid
   as deep under her as before (she and the pool keep their place against STO), the clench deeper (x0.62 / x0.70 at its peak: about the
   classic chamber relaxed), the ring waves and the tentacles scaled to it, the wall she reaches (the pounding, the machete) as far from her */
const STO_BIG = (() => { try { return localStorage.getItem("snaptrap-stosize") !== "classic"; } catch (e) { return true; } })();   // "Stomach size" (17z)
const STO_PACE = (() => { try { return localStorage.getItem("snaptrap-stopace") !== "classic"; } catch (e) { return true; } })();   // "Stomach pace" button
/* round 18 ("acid18"): the sprayers (12dz_sprayers.js, 10c_spray_pose.js): the stomach's tentacles drool and spit acid, mouthed spewers gush it onto
   her, nozzles in the wall squirt it, and it coats her. localStorage `snaptrap-sprayers` = "on" (default) | "off" (v40.2 exactly); page button
   "Sprayers", a reload. On, the stomach gains a beat: SPRAY_X scene seconds inserted at C_SPRAY (the quiet after the bones, before the clench) */
/* round 21 (ev19): the same picture at t wherever the page was before. Some passes read what the LAST frame left (her braids settled against
   the body proxy of the place she was in, the wrist lamp's flicker a frame late, the gut's red rim light kept on the surface): in play that
   is a frame old, after a seek it is another scene's. On a seek's frame (never in play) they start from this one. snaptrap-seekfix "off": as before */
const SEEKFIX = (() => { try { return localStorage.getItem("snaptrap-seekfix") !== "off"; } catch (e) { return true; } })();
const FIX18 = (() => { try { return localStorage.getItem("snaptrap-fix18") !== "off"; } catch (e) { return true; } })();   // (round 18, fix18: review v40.35 bug fixes; "off" = v40.35 as was)
/* round 20 (end20): the last act's fixes, localStorage `snaptrap-end20` = "on" (default) | "off" (v40.90 as was). Each use says what it mends */
const END20 = (() => { try { return localStorage.getItem("snaptrap-end20") !== "off"; } catch (e) { return true; } })();
const SPRAY_ON = (() => { try { return localStorage.getItem("snaptrap-sprayers") !== "off"; } catch (e) { return true; } })();
/* round 18c ("acid18"): the spewers' heads (12dy_spewheads.js, 12dz): localStorage `snaptrap-spewhead` = "mix" (default: everters, each its own timing,
   and one sphincter hung over her) | "everter" | "sphincter" | "split" | "lamprey" | "classic" (v40.13 exactly); page button "Spewers", a reload */
const SPW_HEAD = (() => { let v = "mix"; try { v = localStorage.getItem("snaptrap-spewhead") || "mix"; } catch (e) {} return ["mix", "everter", "sphincter", "split", "lamprey", "classic"].includes(v) ? v : "mix"; })();
const SPW_AMBER = SPRAY_ON && SPW_HEAD !== "classic";   // (acid18c: under the spewer heads the stomach acid's light and pool are bile amber / olive, not the gut look's lime (lab18's audit); classic keeps v40.13's)
const SPW_EVC = SPRAY_ON && (SPW_HEAD === "mix" || SPW_HEAD === "everter");   // (r18d batch 5: S1 is an everter: its close-up shot, 14_camera "The everter (close)")
/* round 19 ("ev19", 12dx_evbeat.js): the thing in the pool. localStorage `snaptrap-evbeat` = "on" | "off" (default for now; no added time, nothing built or
   drawn). On (the default stomach only), EVB_X scene seconds are inserted at T_EVB0, right before "The everter (close)" */
const EVB_ON = SPW_EVC && STO_BIG && STO_PACE && (() => { try { return localStorage.getItem("snaptrap-evbeat") !== "off"; } catch (e) { return true; } })();
/* round 22 (ev19): THE BLADE FOLLOWED. localStorage `snaptrap-evblade` = "on" (default) | "off": 0.5 s more in the beat: the machete is longer in the air and the lens goes with it
   to where it sticks; "It looks at her" has her in it; "The wall has the blade" from the blade's side, her face to the lens */
const EVB_LONG = EVB_ON && (() => { try { return localStorage.getItem("snaptrap-evblade") !== "off"; } catch (e) { return true; } })();
const EVB_X = EVB_ON ? (EVB_LONG ? 17 : 16.5) : 0, EVB_LEAD = 1.77;   // (EVB_LEAD: from the beat's end to T_CLENCH: "The everter (close)" and what follows it are untouched)
/* round 19 (acid18): the everter sequence, localStorage `snaptrap-evseq` = "on" | "off" (default for now, parent: until batch 2) (then the film is as without it). EVS_X scene
   seconds inserted right after ev19's beat (or where it would be), before "The everter (close)": 12e_evseq. Needs the everters (snaptrap-evx) */
const EVS_ON = SPW_EVC && STO_BIG && STO_PACE && (() => { try { return localStorage.getItem("snaptrap-evseq") !== "off" && localStorage.getItem("snaptrap-evx") !== "off"; } catch (e) { return true; } })();
const SPEW21_LS = EVS_ON && (() => { try { return localStorage.getItem("snaptrap-spew21") !== "off"; } catch (e) { return true; } })();   // (round 21, spew21 12dzs: the three spews' fluid; and A rears back to fire, 12dz EVA)
/* (face20) "Her face: it burns": BURN_X s added at the everter sequence's end, after the deluge's last slug (localStorage `snaptrap-burn`, default on;
   needs snaptrap-face20). The sequence is that much longer (the evseq row of FILM_INSERTS carries it): what is keyed from its start stays, what is keyed from its end comes that much later */
const BURN_X = EVS_ON && (() => { try { return localStorage.getItem("snaptrap-face20") !== "off" && localStorage.getItem("snaptrap-burn") !== "off"; } catch (e) { return true; } })() ? 1.4 : 0;
const EVS_X = EVS_ON ? 20 + BURN_X : 0;   // (EVB_LEAD: from the beat's end to T_CLENCH: "The everter (close)" and what follows it are untouched)
/* round 20 ("open20"): the first act's polish, 0-28 s. localStorage `snaptrap-open20` = "on" (default) | "off" (v40.90 exactly); Run setup row "Opening polish".
   docs/r20_open.md lists what it gates */
const OPEN20 = (() => { try { return localStorage.getItem("snaptrap-open20") !== "off"; } catch (e) { return true; } })();
/* open20 batch 3: THE FEELERS TAUNT HER. localStorage `snaptrap-open-taunt` = "on" (default) | "off"; needs the bold feelers. OPEN_X scene seconds are inserted
   at T_TAUNT (where "Wrist vine" cut in, 12.75 s): she has cut one feeler and twists round to look, two more rise out of the pit and stand over her, one
   creeps in to her face, feints, she hacks at it and it sways back; then the wrist grab plays as before. Every anchor from T_WRIST on is OPEN_X later */
const OPEN_X0 = OPEN20 && (() => { try { return localStorage.getItem("snaptrap-vines") !== "classic" && localStorage.getItem("snaptrap-open-taunt") !== "off"; } catch (e) { return true; } })() ? 3.4 : 0;
/* open22 (parent): THE MISS BEAT. localStorage `snaptrap-open-miss` = "on" (default) | "off"; needs the taunt and open21's hack. MISS_X scene seconds are inserted
   in the taunt at T_MISS (TAUNT_FEINT + 0.66; 0.40 s, not 0.35: at 0.34-0.36 her hand met the funnel wall 1-11 mm at 22.9, phase luck. The chop has gone through where the feeler hung, her blade is down in the dirt): she is held there, blade low, staring
   up at it as it rears back over her, before she hauls the blade up again. The taunt is that much longer (OPEN_X carries it, so every anchor from T_TAUNT1 on comes
   MISS_X later and the open-taunt row of FILM_INSERTS is that much longer). What is keyed inside the taunt (her pose, the feeler, the hack's lens, the late face
   cue) runs on tauntW(t): the taunt's own clock, which settles to a stop over the beat and picks up where it was */
const MISS_X = OPEN_X0 > 0 && (() => { try { return localStorage.getItem("snaptrap-open-hack") !== "off" && localStorage.getItem("snaptrap-open-miss") !== "off"; } catch (e) { return true; } })() ? 0.4 : 0;
const OPEN_X = OPEN_X0 + MISS_X;
/* open20 batch 7: A LOOK AT HER OVER THE BONES. localStorage `snaptrap-open-camp` = "on" (default) | "off". CAMP_X scene seconds are inserted at T_CAMP (5.7 s, the end of
   "The last camp"): an added shot from past the camp, low, her face over the bones and the pack as she reads it. Every anchor from T_SEE on is CAMP_X later
   (OPEN_S = both of this act's inserts, for the anchors after the taunt) */
const CAMP_X = OPEN20 && (() => { try { return localStorage.getItem("snaptrap-open-camp") !== "off"; } catch (e) { return true; } })() ? 1.5 : 0, T_CAMP = 5.7, OPEN_S = OPEN_X + CAMP_X;
/* open21 batch 4: ACTING IN "The last camp (her face)". localStorage `snaptrap-open-campact` = "on" (default) | "off"; needs the camp shot. In its 1.5 s she looks down at the
   skull, swallows, shifts her grip on the machete and her eyes come up (10_pose, 11c_face); her line is split so its second half lands on her face (BARKS) */
/* round 22 (ev19): THE SKULL READS. localStorage `snaptrap-open-skull` = "on" (default) | "off": the camp's skull is turned so both camp shots see its sockets, has a nose and an
   upper jaw, is warm on the lantern's side and dim on the other (in its own colours: no light added); "The last camp (her face)" stays on it a second before it rises to her */
const SKULL22 = CAMP_X > 0 && (() => { try { return localStorage.getItem("snaptrap-open-skull") !== "off"; } catch (e) { return true; } })();
const CAMPACT = CAMP_X > 0 && (() => { try { return localStorage.getItem("snaptrap-open-campact") !== "off"; } catch (e) { return true; } })();
/* open21 batch 1: THE HACK re-posed. localStorage `snaptrap-open-hack` = "on" (default) | "off"; needs the taunt. Through the taunt she lies on her right side, propped on
   that elbow, so the machete arm (the left) is the free one on top; she winds up over her shoulder and cuts a clear arc at the feinting feeler, which whips back out of reach */
const HACK21 = OPEN_X > 0 && (() => { try { return localStorage.getItem("snaptrap-open-hack") !== "off"; } catch (e) { return true; } })();
/* open21 batch 5: THE GULP LOOK. localStorage `snaptrap-open-gulp` = "on" (default) | "off". GULP_X s are held GULP_H s after the gulp (T_GULP): the throat has parted and
   dropped her in to the chest and has just shut on her; before its first bite the film waits a second on her from above, so the funnel's own gulp (12_maw_anim: the ring, the
   cinch, the slack) is seen. Two anchors: T_GULP is the gulp instant (the funnel, the slow-motion, "NO-"); T_THROAT = T_GULP + GULP_X is the throat taking her (every offset of
   GULP_H or more that was written from T_GULP). What straddles the hold runs on gulpW(t): the throat's clock, which slows to a stop, drifts back a little and picks up again
   (after it, gulpW(t) = t - GULP_X). Off: GULP_X = 0, T_THROAT = T_GULP, gulpW(t) = t */
const GULP_X = (() => { try { return localStorage.getItem("snaptrap-open-gulp") !== "off"; } catch (e) { return true; } })() ? 1.0 : 0, GULP_H = 0.3, GULP_D = 0.14;
/* open21 batch 6: POPS EASED in the opening. localStorage `snaptrap-open-ease` = "on" (default) | "off": joints that turned more than 25 deg in a frame mid-shot (tools/bone_turn.js) */
/* (open21) the two escape endings (qa20 E1, E2, E6, E7): she is blended from her LIVE pose into the escape's over ESC_BLEND s (17_game escBlend), the
   act title does not show once she is out, "...not today." is said once. "snaptrap-open-esc" = "off": as before. */
const ESC21 = (() => { try { return localStorage.getItem("snaptrap-open-esc") !== "off"; } catch (e) { return true; } })(), ESC_BLEND = 0.35;
const EASE21 = (() => { try { return localStorage.getItem("snaptrap-open-ease") !== "off"; } catch (e) { return true; } })();
/* open22: SHOT FIXES in the opening. localStorage `snaptrap-open-r22` = "on" (default) | "off" (as before): "It comes for her (her face)" starts 0.4 s
   sooner (it was a 0.4 s shot inside the taunt, qa #37; 0.8 s now, the shot before it 0.9 s), "Please (over the lip)" stands higher and nearer so she
   is in frame from its first frame (it was mostly lip for 0.1 s). Names and every other start time unchanged. */
/* open22 batch 3: NO FLOATING DOTS in the bursts. localStorage `snaptrap-open-streaks` = "on" (default) | "off" (the white 2-pixel grains). Every burst
   (the poke, the roar, footfalls, the slash, the lip, the snap, an escape) threw white square points that hung for 1.4-2.3 s. On: each grain is a
   short streak along its own flight (where it is now back to where it was 0.045 s ago), dirt-coloured, or amber where the creature is what was hit,
   gone 0.3 s after the blow (09_props). */
const STREAK22 = (() => { try { return localStorage.getItem("snaptrap-open-streaks") !== "off"; } catch (e) { return true; } })();
const STUCK22 = (() => { try { return localStorage.getItem("snaptrap-open-stuck") !== "off"; } catch (e) { return true; } })();   // (open22: in "Stuck in the throat (her face)" her head comes up and back for the whole shot, 10_pose bgStruggle)
const HANG22 = (() => { try { return localStorage.getItem("snaptrap-open-hang") !== "off"; } catch (e) { return true; } })();   // (open22: "Hanging on (her face)" from nearer and a little higher: her face a third of the frame or more, the lip only a foreground edge, 14_camera)
const BITE22 = (() => { try { return localStorage.getItem("snaptrap-open-bite") !== "off"; } catch (e) { return true; } })();   // (open22: "The bite" as a section of the funnel wall from out in the earth, X-ray on only: 14_camera biteSect)
const KICK22 = (() => { try { return localStorage.getItem("snaptrap-open-kick") !== "off"; } catch (e) { return true; } })();   // (open22: a real kick in "From below: her legs kick": big alternating scissor, slowing as the collar takes her, 10_pose kick22)
const OPEN22 = (() => { try { return localStorage.getItem("snaptrap-open-r22") !== "off"; } catch (e) { return true; } })(), TAUNT_FACE = OPEN22 ? 0.9 : 1.3;
const T_TAUNT = 12.75 + CAMP_X, T_TAUNT1 = T_TAUNT + OPEN_X, TAUNT_FEINT = T_TAUNT + 2.12;
const T_MISS = TAUNT_FEINT + 0.66;
const tauntW = (t) => { if (!(MISS_X > 0) || t <= T_MISS) return t; const u = (t - T_MISS) / MISS_X; return u >= 1 ? t - MISS_X : T_MISS + MISS_X * u * (1 - u) * (1 - 2 * u); };   // (slope 1 at both ends, within 0.034 s of T_MISS between: what was under way eases to rest, gives a little, goes on)
const tauntI = (x) => (MISS_X > 0 && x > T_MISS ? x + MISS_X : x);   // (a time on the taunt's clock, in scene time)
const missBeat = (t) => { if (!(MISS_X > 0) || t <= T_MISS || t >= T_MISS + MISS_X + 0.12) return 0; const s3 = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; return s3(T_MISS, T_MISS + 0.12, t) * (1 - s3(T_MISS + MISS_X - 0.08, T_MISS + MISS_X + 0.12, t)); };   // (0..1 over the beat: her look up at it, its rearing back)
/* open21 batch 2: HER IDLE MOTION KEEPS ITS TIMING WHEN SHOTS ARE INSERTED. localStorage `snaptrap-open-phase` = "on" (default) | "off". Her kicks, struggle noise and breath
   in the opening (10_pose: poseBase, the slide into the throat, bgStruggle) ran on raw scene time, so each insert moved which frames a kick landed on (clip_check caught a
   different foot each time). openPh(t) is the scene clock with this act's inserts taken out: what t was in the film without them. It steps back at the END of each insert,
   which is a cut in both cases ("Her face: what's that?" at T_CAMP + CAMP_X, "Wrist vine" at T_TAUNT1). With no insert it is t itself */
const PHASE21 = (() => { try { return localStorage.getItem("snaptrap-open-phase") !== "off"; } catch (e) { return true; } })();
const gulpW = (t) => { const u = t - (T_GULP + GULP_H); if (GULP_X <= 0 || u <= 0) return t; const v = GULP_X - u; if (v <= 0) return t - GULP_X; const D = GULP_D, q = (u - D) / (GULP_X - 2 * D);
  return T_GULP + GULP_H + (u < D ? u - u * u / (2 * D) : v < D ? -v + v * v / (2 * D) : D * (0.5 - q * q * (3 - 2 * q))); };
/* (its rate, for what reads a speed off it; never negative) and gulpHold(t): 0..1 across the held second, for what is acted in it */
const gulpWd = (t) => { const u = t - (T_GULP + GULP_H), v = GULP_X - u; return GULP_X <= 0 || u <= 0 || v <= 0 ? 1 : u < GULP_D ? 1 - u / GULP_D : v < GULP_D ? 1 - v / GULP_D : 0; };
const gulpHold = (t) => { if (GULP_X <= 0) return 0; const u = (t - (T_GULP + GULP_H)) / GULP_X; if (u <= 0 || u >= 1) return 0; const a = Math.min(1, u / 0.2), b = Math.min(1, (1 - u) / 0.2); return a * a * (3 - 2 * a) * b * b * (3 - 2 * b); };
/* gPh(t): the scene clock with the gulp look's second taken out, for her sways in the throat and after (10_pose: every `t * rate` from the throat on): it glides over the held
   second with no kink (they stay alive in it), and after it is t - GULP_X, so her idle motion is where it was without the insert. Off (or snaptrap-open-phase off): t */
const gPh = (t) => { if (!PHASE21 || GULP_X <= 0) return t; const u = (t - (T_GULP + GULP_H)) / GULP_X; return u <= 0 ? t : u >= 1 ? t - GULP_X : t - GULP_X * u * u * u * (u * (u * 6 - 15) + 10); };
const openPh = (t) => (PHASE21 ? gPh(t) - (t >= T_TAUNT1 ? OPEN_S : t >= T_CAMP + CAMP_X ? CAMP_X : 0) : t);
/* a layer that runs the whole film (10a lifeLayer: her struggle noise and breath) is on openPh up to T_GULP + 0.45, where her pose passes from the opening's code to the gullet's
   (a keyed join already); it cross-fades to the scene clock over the next 0.3 s: openPhX(t) is that fade, 0 before, 1 after */
const openPhX = (t) => { const x = (t - (T_GULP + 0.45)) / 0.3; return !PHASE21 || x >= 1 ? 1 : x <= 0 ? 0 : x * x * (3 - 2 * x); };
/* round 20 (face20, 11c_face.js): her face is played by what is happening to her: eyes to the nearest threat, flinch-blinks, ears that lead,
   a mouth that makes every sound she makes, disgust, exhaustion. localStorage `snaptrap-face20` = "on" | "off" (off: the face as it was) */
const FACE20 = (() => { try { return localStorage.getItem("snaptrap-face20") !== "off"; } catch (e) { return true; } })();
const HZ_ON = false;   // the earlier victims in the walls (round 11, 07e) are PARKED (v40.2, the user: "the victims in the walls, entirely"). The code stays as an allotment for a better future proposal; see docs/proposals/wall_victims.md
const T_SWIPE1 = 1.3, T_SWIPE2 = 2.6, T_WALK = 4.2, T_GEAR = 4.4, T_SEE = 5.8 + CAMP_X, T_KNEEL = 7.2 + CAMP_X, T_POKE = 8.0 + CAMP_X, T_TWITCH = 8.15 + CAMP_X,
      T_BURST = 9.0 + CAMP_X, T_SCRAMBLE = 9.4 + CAMP_X, T_FLEE = 9.8 + CAMP_X, T_WHIP = 10.2 + CAMP_X, T_LOG = 10.5 + CAMP_X, T_TRIP = 10.9 + CAMP_X, T_PRONE = 11.5 + CAMP_X,
      T_SLASH = 12.3 + CAMP_X, T_WRIST = 12.8 + OPEN_S, T_WAIST = 13.1 + OPEN_S, T_EDGE = 13.6 + OPEN_S, T_HANG = 14.5 + OPEN_S, T_ANCHOR = 14.8 + OPEN_S, T_POP = 15.6 + OPEN_S, T_DEEP = 15.8 + OPEN_S,
      T_HAUL = 16.25 + OPEN_S, T_YANK = 16.5 + OPEN_S, T_TOOTH = 16.9 + OPEN_S, T_BITE = 17.3 + OPEN_S, T_BITEHIT = 17.5 + OPEN_S, T_LUNGE = 17.8 + OPEN_S, T_POV = 18.2 + OPEN_S, T_SNAP = 18.75 + OPEN_S,
      T_BLACK0 = 18.95 + OPEN_S,
      // Act IV THE SWALLOW: inside the shut maw, the throat opens under her and clamps on her before she is through, the gullet works her down in
      // stages (the ring clamps and holds her, she is shoved on, she braces and claws back up and loses it), the valve (a collar of muscle that clamps
      // on her shoulders, then her hips, and forces her through), the labyrinth (a ridged duct that contracts round her and opens, a side chamber,
      // the folds, the choke), the last squeeze into the cardia, the second mouth, the stomach, the pool, the pounding, the machete, the clench, the dark
      T_IN = 19.35 + OPEN_S, T_GULP = 20.15 + OPEN_S, T_THROAT = T_GULP + GULP_X,   // (open21: the gulp instant and the throat's start are two anchors; GULP_X s of film are held between them, see gulpW)
      // the swallow's pacing (each _X is seconds added at one beat; every later constant moves with it; 0 restores the old timing):
      //   THROAT_X  stuck in the throat: its ring chews at her for six more pumps (THR_P; nine in all, 10_pose THR_D): it first bites under her ribs
      //             with her arms free above it, she nearly hauls herself out twice and is regripped, then it works her down past her shoulders
      //   RELIEF_X  false relief in the labyrinth (T_RELIEF, after the folds): the walls go slack, she gasps and crawls back up a little,
      //             then the next ring slams down behind her and drives her on into the choke
      //   CHOKE_X   the choke's one long, total squeeze is held this much longer (the sound drops to her heart and the flesh creaking)
      //   CARDIA_X  the last squeeze into the cardia is two pumps of the gullet (2 x GUL_BEAT2 0.7 s) longer, so the ring rides down her one
      //             body part per pump (shoulders, chest, waist, hips, legs; 10_pose.js PUMP API)
      //   CHEW_X    the cardia chews her through: it opens on her feet, works at her in nine pumps (CHEW_P), her legs hanging through into the
      //             stomach, stuck, slipping back, regripped, dragged in to the thighs, then onto her hips and crushed there, before the rest
      //             of her is forced through and drops (10_pose.js sphChew)
      //   STO_X     the stomach, before the clench: a quiet moment after the stab where she takes in where she is, before the walls move
      //   PERI_BX   (round 18 r6, gul18, "Gullet: peri" only) 3 s inserted at old 32.5 (T_DUCT - 0.3: the valve's last beat is done, the duct's
      //             first not begun) for "The wave (section)": one full crush and release crossing her, side-on
      //   PERI_AX   (the same) 1.5 s inserted at old 36.1 (T_FOLDS - 0.1): "The folds (section)" keeps its start (the duct's 5th beat) and runs
      //             1.5 s longer, so a whole wave crosses her in it. 0 under wrack, bold and classic (v40.13's timing exactly)
      PERI_ON = (() => { try { const v = localStorage.getItem("snaptrap-bold-gul"); return v !== "wrack" && v !== "bold" && v !== "classic"; } catch (e) { return true; } })(),   // (r18 clamp, peri batch 1: peri is the default gullet; wrack, bold and classic are picked)
      //   PERI_FX   (round 19, clamp18, peri only, localStorage snaptrap-peri-folds "early" (default) | "classic") 1.5 s inserted after the duct's
      //             last beat (into T_FOLDS, with everything after it): "The folds (section)" keeps its start (the duct's 5th beat) and runs 1.5 s
      //             longer at its start; the third wave lands on her 1.5 s later in it, so the section opens on the held tube between waves
      PERI_FX = PERI_ON && (() => { try { return localStorage.getItem("snaptrap-peri-folds") !== "classic"; } catch (e) { return true; } })() ? 1.5 : 0,
      PERI_BX = PERI_ON ? 3.0 : 0, PERI_AX = PERI_ON ? 1.5 : 0, PERI_X = PERI_BX + PERI_AX + PERI_FX,
      //   GSF_X     (parent, 15d: a nozzle spits in her face; localStorage snaptrap-gulspray-face, on by default, under the peri / wrack gullet with
      //             its acid spray on) 2.2 s more of the false relief, after her crawl back up: the nozzle over her swells and spits (GSF_T), she
      //             flinches, and then the slam comes (T_SLAM and everything after it carry it). T_SLAM0: when the slam came without it
      GSF_X = (() => { try { const g = localStorage.getItem("snaptrap-bold-gul"); return g !== "bold" && g !== "classic" && localStorage.getItem("snaptrap-gulspray") !== "off" && localStorage.getItem("snaptrap-gulspray-face") !== "off" ? 2.2 : 0; } catch (e) { return 2.2; } })(),
      THROAT_X = 3.8, RELIEF_X = 1.8 + GSF_X, CHOKE_X = 1.0, CARDIA_X = 1.4, CHEW_X = 3.85, STO_X = 1.5,
      T_SQUEEZE = 21.55 + OPEN_S + GULP_X + THROAT_X, T_SHOVE = 23.1 + OPEN_S + GULP_X + THROAT_X, T_BRACE = 24.3 + OPEN_S + GULP_X + THROAT_X, T_SLIP = 25.4 + OPEN_S + GULP_X + THROAT_X,
      T_VALVE = 26.6 + OPEN_S + GULP_X + THROAT_X, T_DUCT = 29.0 + OPEN_S + GULP_X + THROAT_X + PERI_BX, T_POCKET = 30.6 + OPEN_S + GULP_X + THROAT_X + PERI_BX, T_FOLDS = 32.4 + OPEN_S + GULP_X + THROAT_X + PERI_X, T_RELIEF = 33.8 + OPEN_S + GULP_X + THROAT_X + PERI_X,
      T_CHOKE = 34.2 + OPEN_S + GULP_X + THROAT_X + RELIEF_X + PERI_X, T_CARDIA = 36.3 + OPEN_S + GULP_X + THROAT_X + RELIEF_X + CHOKE_X + PERI_X,
      T_SLAM = T_RELIEF + RELIEF_X - 0.1, T_SLAM0 = T_SLAM - GSF_X, GSF_T = T_SLAM0 + 0.3, T_UNCHOKE = T_CHOKE + 1.3 + CHOKE_X,   // the ring that ends the relief slams down behind her; the choke lets go
      // from the second mouth on, everything is 9.0 s later than before the labyrinth (it was 30.1 .. 53.4), plus the pacing above
      LAB_X = THROAT_X + RELIEF_X + CHOKE_X + CARDIA_X + PERI_X + OPEN_S + GULP_X,   // (open20: + OPEN_X, so the second mouth and everything after it carry the opening's insert; LAB_X is only ever a shift)
      //   EXIT_X    (round 18, sph18, "Grip: slam" only) the cardia's exit, inserted at the old drop (T_EXIT): she is wedged at the waist in
      //             it, hauls herself back up once, is slammed down again, then slides slowly out of it (10_pose spsExit); 0 under new / classic
      //             (sph18d: 4.0, was 3.0: the extra second is EXIT_PAD, the section on her waist after the QA-locked bulbs shot, before the haul)
      //   CSHOT_X   (round 18, sph18 round 7b, PAUSED, off by default; localStorage "snaptrap-cardiashot" = seconds 1.5 .. 2): an added shot after
      //             the bulbs, the cardia's lip clamped round her waist from the chamber's side; the exit's pause grows by this much (more
      //             clenches in it, 10_pose SPS_CAR_MK) and everything after T_EXIT is that much later. Slam only
      CSHOT_X = (() => { try { const v = localStorage.getItem("snaptrap-sph17"); if (v === "new" || v === "classic") return 0; const r = localStorage.getItem("snaptrap-cardiashot"); if (r === "off") return 0; const c = r === null || r === "on" ? 1.75 : +r; return c > 0 ? Math.min(2, Math.max(1.5, c)) : 0; } catch (e) { return 1.75; } })(),
      EXIT_X = (() => { try { const v = localStorage.getItem("snaptrap-sph17"); return v === "new" || v === "classic" ? 0 : 4.0 + CSHOT_X; } catch (e) { return 4.0 + CSHOT_X; } })(),
      T_SPHINCTER = 38.3 + LAB_X, T_FALL = 39.1 + LAB_X + CHEW_X + EXIT_X, T_EXIT = T_FALL - EXIT_X, GUT_X = LAB_X + CHEW_X + EXIT_X,
      // the stomach's pace (round 10, "sto10"): each stretch of the stomach is lengthened by its PACE_PK factor (STO_PACE "slow", the
      // default; "classic" = 1 everywhere restores round 9's timing exactly). Every offset written from a stomach anchor goes through
      // tsto(T_X, d) (below), so the beats inside a stretch spread with it; durations written as plain numbers (a kick's 0.12 s, a yank's 0.4 s) do not
      C_SPLASH = 39.45 + GUT_X, C_POUND = 40.4 + GUT_X, C_STAB = 42.0 + GUT_X, C_CLENCH = 43.3 + GUT_X + STO_X,
      C_FLOOD = 44.5 + GUT_X + STO_X, C_RISE = C_FLOOD + 0.7, C_STILL = 47.0 + GUT_X + STO_X, C_BLACK = 48.0 + GUT_X + STO_X,
      // round 11 ("sto11"): C_SUB, the moment her head goes under (0.2 classic s before the stillness), splits rise>still; slow pace holds
      // the stretch after it (sub>still) 2.5 s longer than round 10: she fights on under the acid before she is still (10b stoUnderAt).
      // Everything before T_SUB keeps its round-10 scene time exactly; everything after T_STILL is 2.5 s later; classic is unchanged
      C_SUB = C_STILL - 0.2,
      // round 18 ("acid18", SPRAY_ON): a tenth anchor C_SPRAY (2.45 classic s after the stab: the bones bark is over) splits stab>clench; the
      // stretch after it (spray>clench, 0.35 classic s) is held SPRAY_X s longer: a spewer uncoils over her and gushes the first acid on her.
      // Every scene time before T_SPRAY is unchanged; every one from T_CLENCH on is SPRAY_X later. Off: the table is v40.2's exactly
      // round 18c (12dy, SPW_HEAD not "classic"): 1.5 s more, for one added shot after "The second spewer (wide)": "It hangs over her (side)",
      // the sphincter hung from the roof spewing down onto her head (14_camera sprShots). Classic keeps 5.0 (v40.13 exactly)
      // r18d batch 5 (acid18, SPW_EVC: heads "mix" or "everter"): 1.75 s more, for "The everter (close)" right before "The walls close in"
      SPRAY_X = SPRAY_ON ? (SPW_HEAD === "classic" ? 5.0 : SPW_EVC ? 8.25 : 6.5) : 0, C_SPRAY = C_STAB + 2.45,
      //                 splash>pound  pound>stab  stab>clench  clench>flood  flood>rise  rise>sub  sub>still  still>black
      PACE_PK0 = STO_PACE ? [1, 1.5, 1.2857142857142858, 2.1666666666666665, 2.2857142857142856, 1.6666666666666667, (0.2 * 1.6666666666666667 + 2.5) / 0.2, 1.4] : [1, 1, 1, 1, 1, 1, 1, 1],
      PACE_PK_ = SPRAY_ON ? [PACE_PK0[0], PACE_PK0[1], PACE_PK0[2], ((C_CLENCH - C_SPRAY) * PACE_PK0[2] + SPRAY_X) / (C_CLENCH - C_SPRAY), ...PACE_PK0.slice(3)] : PACE_PK0,
      // round 19 (EVB_ON): two more anchors a hair apart (EVB_DC classic s) hold the beat: every tsto offset outside it maps exactly as before,
      // times before T_EVB0 unchanged, times after it EVB_X later
      EVB_DC = 1e-6, C_EVB0 = C_CLENCH - EVB_LEAD / PACE_PK_[3], C_EVB1 = C_EVB0 + EVB_DC,
      C_EVS0 = C_CLENCH - EVB_LEAD / PACE_PK_[3] + 2 * EVB_DC, C_EVS1 = C_EVS0 + EVB_DC,   // (acid18, EVS_ON: the same, a hair after ev19's pair)
      PACE_PK = EVS_ON ? [...PACE_PK_.slice(0, 4), ...(EVB_ON ? [PACE_PK_[3] + EVB_X / EVB_DC, PACE_PK_[3]] : []), PACE_PK_[3] + EVS_X / EVB_DC, ...PACE_PK_.slice(3)]
        : EVB_ON ? [...PACE_PK_.slice(0, 4), PACE_PK_[3] + EVB_X / EVB_DC, ...PACE_PK_.slice(3)] : PACE_PK_,
      PACE_CA_ = SPRAY_ON ? [C_SPLASH, C_POUND, C_STAB, C_SPRAY, C_CLENCH, C_FLOOD, C_RISE, C_SUB, C_STILL, C_BLACK] : [C_SPLASH, C_POUND, C_STAB, C_CLENCH, C_FLOOD, C_RISE, C_SUB, C_STILL, C_BLACK],
      PACE_CA = EVS_ON ? [...PACE_CA_.slice(0, 4), ...(EVB_ON ? [C_EVB0, C_EVB1] : []), C_EVS0, C_EVS1, ...PACE_CA_.slice(4)]
        : EVB_ON ? [...PACE_CA_.slice(0, 4), C_EVB0, C_EVB1, ...PACE_CA_.slice(4)] : PACE_CA_,
      PACE_NA = PACE_CA.reduce((a, c, i) => (a.push(i ? a[i - 1] + (c - PACE_CA[i - 1]) * PACE_PK[i - 1] : c), a), []),
      PI_ = (c) => PACE_CA.indexOf(c),
      PACE_X = PACE_NA[PI_(C_BLACK)] - C_BLACK,
      T_SPLASH = PACE_NA[0], T_POUND = PACE_NA[1], T_STAB = PACE_NA[2], T_SPRAY = SPRAY_ON ? PACE_NA[3] : 1e9, T_CLENCH = PACE_NA[PI_(C_CLENCH)], END_X = GUT_X + STO_X + PACE_X,
      T_FLOOD = PACE_NA[PI_(C_FLOOD)], T_SUB = PACE_NA[PI_(C_SUB)], T_STILL = PACE_NA[PI_(C_STILL)], T_BLACK = PACE_NA[PI_(C_BLACK)], T_BONES = 48.8 + END_X, T_BONES_END = 52.4 + END_X, T_AFTER = 53.0 + END_X,
      END_HOLD = END20 ? 2.4 : 0,   // end20: the card waits for the maw to close and settle in the last wide shot (it came 1.4 s into that shot, over the flaps still closing); the film is 2.4 s longer
      T_CARD = 56.0 + END_X + END_HOLD, T_STATS = 58.0 + END_X + END_HOLD, T_END = 62.4 + END_X + END_HOLD,
      // the clench comes before the flood: the walls seal onto her while the acid is still low (T_CLENCH .. T_RISE), then it rises
      T_RISE = PACE_NA[PI_(C_RISE)];
/* tsto(T_X, d): the scene time d classic seconds after the stomach anchor T_X (T_SPLASH .. T_BLACK, T_SUB between T_RISE and T_STILL), the stretch between anchors applied:
   piecewise linear through the anchors, identity before T_SPLASH, a plain shift after T_BLACK. tsto(T_X, 0) = T_X. Pure. */
function stoC(t) { const N = PACE_NA, C = PACE_CA; if (t <= N[0]) return t; for (let i = 1; i < N.length; i++) if (t <= N[i]) return C[i - 1] + (t - N[i - 1]) / PACE_PK[i - 1]; return t - PACE_X; }
function stoN(c) { const N = PACE_NA, C = PACE_CA; if (c <= C[0]) return c; for (let i = 1; i < N.length; i++) if (c <= C[i]) return N[i - 1] + (c - C[i - 1]) * PACE_PK[i - 1]; return c + PACE_X; }
/* ---- the film's inserts and its clocks (round 19: one table for every scene second added to the film) ----
   A row: at = where it starts in scene time (earlier inserts included), len = its seconds, on, and clock: true = the clocks below take it out, so
   what runs on them is, after it, exactly where it was without it. clock: false = a shift the T_ anchors already carry and whose sways were let
   slide (listed so the table is whole; nothing reads it as a clock). Rows go in order of `at`. To add time: shift the anchors (or pace table) by
   len, add a row, and put the sways and straddling windows round it on evT / evW. All off: every clock is the identity.
     evT(t)  for sways: glides over an insert with no kink (smootherstep), so they stay alive in it
     evW(t)  for windows and waves: slows to a stop INS_D / 2 s into the insert, drifts back, picks up again: what was under way holds its breath
     evK(T)  a beat's own time on those clocks: a window that straddles an insert is sm(evK(a), evK(b), evW(t))
     evI(T)  a time on those clocks back to the scene's (cues built from evK times) */
const T_EVB1 = EVB_ON ? T_CLENCH - EVB_LEAD - EVS_X : 1e9, T_EVB0 = EVB_ON ? T_EVB1 - EVB_X : 1e9;   // (- EVS_X: acid18's insert comes after it)
const T_EVS1 = EVS_ON ? T_CLENCH - EVB_LEAD : 1e9, T_EVS0 = EVS_ON ? T_EVS1 - EVS_X : 1e9;   // (acid18: the everter sequence, 12e_evseq)
/* (the beat's last third) the chamber turns on her: 0..1, for the walls' squeeze (07b) and the acid's swell (07a) */
const evbTurn = (t) => { if (!EVB_ON || t <= T_EVB0 || t >= T_EVB1) return 0; const s = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, u = t - T_EVB0 - 2.5; return s((u - 9.9) / 1.3) * (1 - s((u - 12.1) / 1.7)); };
const FILM_INSERTS = [
  { name: "open-camp", at: T_CAMP, len: CAMP_X, on: CAMP_X > 0, clock: false },                    // (open20: her face over the bones at the camp; the T_ anchors carry it)
  { name: "open-taunt", at: T_TAUNT, len: OPEN_X, on: OPEN_X > 0, clock: false },                  // (open20: the feelers taunt her, before the wrist grab; the T_ anchors carry it)
  { name: "open-gulp", at: T_GULP + GULP_H, len: GULP_X, on: GULP_X > 0, clock: false },             // (open21: the gulp look, held between T_GULP + GULP_H and the throat's first bite; the T_ anchors carry it, the throat runs on gulpW)
  { name: "peri-folds", at: T_FOLDS - PERI_FX, len: PERI_FX, on: PERI_FX > 0, clock: false },   // (clamp18: before "The folds (section)")
  { name: "evbeat", at: T_EVB0, len: EVB_X, on: EVB_ON, clock: true },                            // (ev19: the added stomach beat)
  { name: "evseq", at: T_EVS0, len: EVS_X, on: EVS_ON, clock: true },                             // (acid18: the everter sequence)
];
const INS_C = FILM_INSERTS.filter((r) => r.on && r.clock && r.len > 0), INS_D = 0.8;
const evT = (t) => { let o = t; for (const r of INS_C) { if (t <= r.at) break; const u = Math.min(1, (t - r.at) / r.len); o -= r.len * u * u * u * (u * (u * 6 - 15) + 10); } return o; };
const evW = (t) => { let o = t; for (const r of INS_C) { if (t <= r.at) break; const u = t - r.at, v = r.len - u; if (v <= 0) { o -= r.len; continue; }
  const D = Math.min(INS_D, r.len / 2), q = (u - D) / Math.max(1e-6, r.len - 2 * D);
  o += (u < D ? u - u * u / (2 * D) : v < D ? -v + v * v / (2 * D) : D * (0.5 - q * q * (3 - 2 * q))) - u; } return o; };
const evK = (T) => { let o = T; for (const r of INS_C) { if (T <= r.at) break; o -= Math.min(r.len, T - r.at); } return o; };
const evI = (T) => { let o = T; for (const r of INS_C) { if (o <= r.at) break; o += r.len; } return o; };
const tsto = (T, d) => d === 0 ? T : stoN(stoC(T) + d);
const CHAPTERS = [[0, "I", "THE CLEARING"], [T_BURST, "II", "THE HUNT"], [T_EDGE, "III", "THE MAW"], [T_IN, "IV", "THE SWALLOW"], [T_BONES + 0.3, "", "LATER"]];
const STYLES = {
  obra:      { id: 0,  fog: 0x000000, filter: "nearest" },
  gameboy:   { id: 6,  fog: 0x000000, filter: "nearest", pixW: 240 },
  color:     { id: 1,  fog: 0x0a0f16, filter: "linear", pix: 1 },
  crt:       { id: 7,  fog: 0x06080c, filter: "linear", pixW: 480 },
  ps1:       { id: 2,  fog: 0x18221e, filter: "nearest", pixW: 320, snap: true },
  comic:     { id: 3,  fog: 0x1c2430, filter: "linear", pix: 1.25 },
  riso:      { id: 8,  fog: 0x101010, filter: "linear", pix: 1.5 },
  noir:      { id: 4,  fog: 0x202020, filter: "linear", pix: 1.5 },
  thermal:   { id: 9,  fog: 0x000000, filter: "linear", pix: 2 },
  blueprint: { id: 10, fog: 0x0a1a3a, filter: "nearest", pix: 2 },
  vhs:       { id: 5,  fog: 0x05080a, filter: "linear", pix: 2 },
  vhs80:     { id: 11, fog: 0x160a1e, filter: "linear", pix: 1.75 },   // VHS '80s: tape post (15_post) + colour gels, slime, OSD, synth score (16b_vhs80.js)
};
const PALETTES = { sepia: ["#2c2117", "#efe2c6"], cyan: ["#333319", "#e5ffff"], mac: ["#1b1b1b", "#f1efe4"], amber: ["#211000", "#ffb21e"], green: ["#06170b", "#46ff74"], blood: ["#1a0606", "#f0d6c8"], bone: ["#0b0b0b", "#e9dfc4"], moss: ["#10190e", "#c9d9a0"] };
const DIFF = { easy: { gain: 0.1, drain: 0.06, deep: 1 }, normal: { gain: 0.07, drain: 0.1, deep: 1 }, hard: { gain: 0.045, drain: 0.16, deep: 1 }, nightmare: { gain: 0.0, drain: 0.3, deep: 0 } };
/* models: "detailed" (smooth, high-poly) or "ps1" (authentic low-poly, small painted textures). Read once at load by every
   chunk that builds geometry; the Settings toggle stores the choice and reloads. */
/* (mob20, phone mode: a phone that could not hold the detailed models (17_game: under 16 fps in the gut) is remembered ("snaptrap-phone-fast"
   = "ps1") and loads the low-poly models from then on, unless the viewer has chosen the models themselves (Run setup / the Models button
   write "snaptrap-models", which always wins) or turned this off ("snaptrap-phone-automodels" = "off"). LOOK.auto: it was this that chose) */
const LOOK = (() => { let m = null, auto = false; try { m = localStorage.getItem("snaptrap-models");
    if (!m && PHONE.on && localStorage.getItem("snaptrap-phone-automodels") !== "off" && localStorage.getItem("snaptrap-phone-fast") === "ps1") { m = "ps1"; auto = true; } } catch (e) {}
  return { ps1: m === "ps1", models: m === "ps1" ? "ps1" : "detailed", auto, chosen: !!m && !auto }; })();
/* performance: "auto" starts at medium and steps down to low if frames run long; low caps at 30 fps */
const Q = { pref: "auto", level: "medium", frameN: 0, acc: 0, n: 0, since: 0, lastDrawn: 0, fps: 0 };   // (fps: a running mean while the film plays, for the Run setup panel)
const PARK_Y = -1e4;                                                     // where unused particles are parked: past the camera's far plane, so they never show as dots under the scene
const S = { staging: "clear", clutter: "lean", impact: true, style: "ps1", sky: "moon", fog: 0.06, exposure: 1.25, pixel: 3, speed: 0.75, cam: "cine", mode: "play", diff: "normal", hand: 1, sound: true, vol: 0.7, lbx: true, hud: true };

/* ---------- branch state: taken | escaped | clawed ---------- */
let escapeAt = null, branch = "taken", meter = 0;
/* fix18: she stays in "Under (section)" until its cut to "Later: the chamber, flooded" (T_BONES): she went at T_BLACK + 0.2, 0.57 s
   before the cut, mid-shot, the frame still drawn. Her pose runs on until the stomach's pose ends (T_BLACK + 0.38: after it the rig is
   parked 0.3 m off), then her last live pose is held. Off: as before */
const T_HER_END = FIX18 ? T_BONES : T_BLACK + 0.2, T_HER_HOLD = T_BLACK + 0.38;
/* fix18: and the epilogue's switches (the pool drained to its low level, the tentacles gone, the walls' slow breath, the remains herded,
   her lamp out) come at that same cut, not inside "Under (section)" at T_BLACK, where the flood drained in one frame. Off: T_BLACK */
const T_EPI = FIX18 ? T_BONES : T_BLACK;
/* round 22 (ev19), "snaptrap-later" (default on, "off": as before): "Later: the chamber, flooded" is days on, but the clench went on pressing in on the place she had been (its slices'
   centres were last set while she was there; after a jump, never set, on the world's origin: the dome stood 4.8 m tall). The wall stands round its own axis there, half let go */
const LATER22 = (() => { try { return localStorage.getItem("snaptrap-later") !== "off"; } catch (e) { return true; } })();
const LATER_CLAMP = 0.3;
/* round 22 (ev19), "snaptrap-sto22" (default on, "off": as before): the stomach's wall side. Its hanging ropes grow out of the wall (their ends stood 5 cm short of it: pink hooks in the
   air), the machete's blade keeps its shape under her key light (it burned out to a flat white), the cut wall in section is one solid band (12b, 12dx, 15b) */
const STO22 = (() => { try { return localStorage.getItem("snaptrap-sto22") !== "off"; } catch (e) { return true; } })();
/* (end20, qa19 53: the gut's look, sky, tape look and her wet look all went over to the clearing's across the last 0.4 s before the cut
   to it, which the old black hid; with the dim dip in its place the jungle's light stood in the stomach. They hold to the cut) */
const afterOut = (t) => END20 ? (t < T_AFTER ? 0 : 1) : sm(T_AFTER - 0.4, T_AFTER, t);
const herT = (t) => FIX18 && escapeAt === null && t > T_HER_HOLD && t < T_BONES ? T_HER_HOLD : t;
const stats = { mash: 0, peak: 0, cuts: 0, slashHit: null, bites: 0 };
const QTE0 = T_TRIP + 0.3, QTE1 = T_SNAP - 0.08;
const snapT = () => (escapeAt !== null ? escapeAt + 0.65 : T_SNAP);
const cardT = () => (escapeAt !== null ? escapeAt + 4.2 : T_CARD);
const statsT = () => cardT() + 2.0;
const endT = () => (escapeAt !== null ? escapeAt + 9.0 : T_END);
const qteActive = (t) => escapeAt === null && t >= QTE0 && t < QTE1;
const tqActive = (t) => escapeAt === null && t >= T_SLASH - 0.55 && t < T_SLASH - 0.02;
const IMPACTS = [T_BURST, T_TRIP + 0.45, T_SLASH, T_POP, T_TOOTH, T_BITEHIT, T_SNAP, T_GULP, T_VALVE, T_SLAM, T_CHOKE, T_STAB];
const impactAt = (t) => { if (!S.impact || reduceMotion) return 0; for (const t0 of IMPACTS) { if (escapeAt !== null && t0 > escapeAt) continue; if (t >= t0 && t < t0 + 0.085) return 1 - (t - t0) / 0.085; } if (escapeAt !== null && t >= escapeAt && t < escapeAt + 0.085) return 1 - (t - escapeAt) / 0.085; return 0; };
/* r18d batch 8 (floating dots are banned): the most scene time a flying drop may live, so it lasts ~0.5 s on screen however slow the
   film runs there (hit-stops and slow motion stretch scene time); dropAge / dropOld: measured over the drop's own life. Pure in t. Used under mix (SPW_NODOTS) by 12c sap, 12d's spit-back
   gush and 12dz's drops */
function dropLife(t) { return 0.5 * S.speed * slowAt(t); }
function dropAge(t, age) { let r = 0; for (let u = Math.max(0, age); u > 1e-6; ) { const h = Math.min(u, 0.01); r += h / (S.speed * slowAt(t - u + h * 0.5)); if (r > 0.6) return r; u -= h; } return r; }   // (real seconds on screen of a drop born `age` ago, through any change of speed; counted to 0.6)
const dropOld = (t, age) => dropAge(t, age) > 0.5;
const SPW_NODOTS = SPW_AMBER && (() => { try { return localStorage.getItem("snaptrap-nodots") !== "off"; } catch (e) { return true; } })();   // (localStorage snaptrap-nodots=off: v40.41's drops)
function slowAt(t) {
  if (impactAt(t) > 0) return 0.06;                                     // hit-stop: the frame holds on the blow
  if (escapeAt !== null) return t >= escapeAt && t < escapeAt + 0.35 ? 0.35 : 1;
  if (t >= T_SNAP - 0.35 && t < T_SNAP + 0.12) return 0.3;
  if (t >= T_GULP && t < T_GULP + 0.22) return 0.4;
  if (t >= T_FALL + 0.15 && t < T_SPLASH) return 0.5;
  if (t >= T_STAB && t < tsto(T_STAB, 0.14)) return 0.3;
  if (t >= T_POV && t < T_POV + 0.3) return 0.45;
  if (t >= T_POP - 0.04 && t < T_POP + 0.2) return 0.3;
  if (t >= T_TOOTH && t < T_TOOTH + 0.12) return 0.18;
  if (t >= T_BITEHIT - 0.02 && t < T_BITEHIT + 0.14) return 0.25;
  if (t >= T_WHIP && t < T_WHIP + 0.14) return 0.3;
  if (t >= T_TRIP + 0.05 && t < T_TRIP + 0.3) return 0.55;
  if (t >= T_BURST && t < T_BURST + 0.15) return 0.4;
  return 1;
}
const BARKS = [
  // (open20: the opening's lines stood on literal seconds and stayed behind when a beat was inserted (qa20 #35: "My arm, let GO" played in the taunt, 3.3 s before
  //  the feeler took her arm). Each is on the anchor of the thing she is reacting to; with no insert the times are the old ones)
  [T_SWIPE1 - 0.4, T_SWIPE1 + 0.6, "…ugh. Everything here has thorns."], [T_WALK - 1.1, T_WALK - 0.5, "Hello?"], [T_GEAR + 0.4, T_GEAR + 1.3, "…somebody camped here."], ...(CAMPACT ? [[T_CAMP + 0.3, T_CAMP + 1.1, "…and left everything."]] : []), [T_SEE + 0.2, T_SEE + 0.9, "…what's that?"],
  [T_KNEEL + 0.3, T_KNEEL + 0.8, "…is that a bone?"], [T_TWITCH + 0.15, T_TWITCH + 0.75, "…it's warm."], [T_BURST + 0.02, T_BURST + 0.5, "AH—"], [T_FLEE, T_FLEE + 0.5, "GO GO GO—"], [T_TRIP + 0.05, T_TRIP + 0.6, "No—!"],
  [T_PRONE + 0.2, T_PRONE + 0.65, "Get— OFF—"], [T_SLASH + 0.02, T_SLASH + 0.4, "HA!"],
  ...(OPEN_X > 0 ? [[T_TAUNT + 0.8, T_TAUNT + 1.4, "*hh—*"], [TAUNT_FEINT + 0.42, TAUNT_FEINT + 0.9, "Get BACK—!"]] : []),   // (the taunt: a held breath as they rise, a snarl on the hack)
  [T_WRIST + 0.05, T_WRIST + 0.5, "My arm— let GO—"], [T_WAIST + 0.3, T_WAIST + 1.0, "No, no, no, no—"], [T_HANG, T_HANG + 0.4, "Hold on… HOLD ON—"],
  [T_ANCHOR + 0.15, T_ANCHOR + 0.7, "Come ON—"], [T_POP + 0.02, T_POP + 0.4, "NO—"], [T_HAUL, T_HAUL + 0.35, "Not like this— not like THIS—"], [T_TOOTH + 0.02, T_TOOTH + 0.35, "I can't— I CAN'T—"],
  [T_BITEHIT + 0.02, T_BITEHIT + 0.28, "*RRGH*"], [T_LUNGE + 0.05, T_LUNGE + 0.4, "Please—"], [T_POV + 0.1, T_POV + 0.52, "…no…"],
  [T_IN + 0.1, T_GULP - 0.12, "It's warm— what's— what's UNDER me—"], [T_GULP + 0.05, T_GULP + 0.55, "NO— NO NO NO—"], ...(GULP_X > 0 ? [[T_GULP + GULP_H + 0.42, T_GULP + GULP_H + 0.92, "…wait— WAIT—"]] : []), [T_THROAT + 0.75, T_THROAT + 1.1, "*hhk—*"],
  [T_THROAT + 1.3, T_THROAT + 1.7, "It won't— let GO of me—"], [T_THROAT + 2.0, T_THROAT + 2.5, "Up— I can— I can reach—"], [T_THROAT + 2.75, T_THROAT + 3.0, "*nngh—*"],
  [T_SQUEEZE - 0.25, T_SQUEEZE + 0.3, "I can't— I can't breathe—"], [T_SHOVE + 0.35, T_SHOVE + 0.9, "…it's moving me. It's MOVING me—"],
  [T_BRACE + 0.2, T_BRACE + 0.75, "Up— get UP— get UP—"], [T_SLIP + 0.02, T_SLIP + 0.5, "No— no no NO—"],
  [T_VALVE + 0.15, T_VALVE + 0.5, "*nngh—*"], [T_VALVE + 1.55, T_VALVE + 1.85, "*hhh—*"], [T_DUCT + 0.35, T_DUCT + 0.95, "Where is it taking me— WHERE—"],
  [T_POCKET + 0.35, T_POCKET + 0.9, "What— what's IN there—"], [T_POCKET + 1.1, T_POCKET + 1.5, "No— hold— HOLD—"], [T_FOLDS + 0.5, T_FOLDS + 1.1, "…it burns… why does it burn…"],
  [T_RELIEF + 0.3, T_RELIEF + 0.65, "*hhah— hhah—*"], [T_RELIEF + 0.8, T_SLAM0 - 0.2, "…it stopped… go— GO—"], ...(GSF_X > 0 ? [[GSF_T + 0.78, GSF_T + 1.7, "AGH— it's in my eyes—"]] : []), [T_SLAM + 0.05, T_SLAM + 0.35, "*hk—*"],
  [T_CHOKE + 0.2, T_CHOKE + 0.5, "*glk—*"], [T_UNCHOKE + 0.05, T_UNCHOKE + 0.5, "*gasp*— let me— let me GO—"],
  [T_CARDIA + 0.75, T_CARDIA + 1.05, "*nnngh—*"], [T_SPHINCTER - 0.4, T_SPHINCTER - 0.22, "*hah—*"],
  [T_SPHINCTER - 0.1, T_SPHINCTER + 0.6, "…oh no. Oh no, what is that—"],
  [T_SPHINCTER + 1.0, T_SPHINCTER + 1.55, "No— it's pulling— it's PULLING me—"], [T_SPHINCTER + 2.05, T_SPHINCTER + 2.35, "*nnngh—*"], [tsto(T_SPLASH, 0.45), tsto(T_SPLASH, 0.95), "*cough* …no. No no no no."],
  [tsto(T_POUND, 0.2), tsto(T_POUND, 0.9), "LET ME OUT— LET ME OUT—"], [tsto(T_POUND, 1), tsto(T_POUND, 1.4), "SOMEBODY—"], [tsto(T_STAB, -0.5), tsto(T_STAB, -0.1), "…my machete—"], [tsto(T_STAB, 0.1), tsto(T_STAB, 0.6), "DIE— just DIE—"], [tsto(T_STAB, 1.7), tsto(T_STAB, 2.35), HZ_ON ? "…there are people in the walls…" : "…those are bones…"],
  [tsto(T_CLENCH, 0.5), tsto(T_CLENCH, 1.4), "…it's getting tighter…"], [T_RISE, tsto(T_RISE, 0.5), "What— it's wet— it's RISING—"], [tsto(T_RISE, 0.55), tsto(T_RISE, 0.9), "It BURNS— it burns, it—"],
  [tsto(T_RISE, 0.92), tsto(T_STILL, -0.67), "*gasp*— please— PLEASE—"], [tsto(T_STILL, -0.65), tsto(T_STILL, -0.25), "…somebody…"], [T_SUB, STO_PACE ? T_SUB + 0.5 : tsto(T_STILL, 0.15), "*glk—*"],
  ...(STO_PACE ? [[T_SUB + 1.05, T_SUB + 1.45, "*mmh— mmhh—*"], [T_SUB + 2.05, T_SUB + 2.4, "*mm…*"]] : []),   // (round 11: muffled, under the acid)
];
const ESC_BARKS = [[0.15, 0.9, "GET OFF!"], [4.0, 5.2, "…not today."], ...(ESC21 ? [] : [[6.4, 7.6, "…not today."]])];   // (open21, qa E7: the second one came up under the card)
const CLAW_BARKS = [[0.1, 0.8, "RRAAGH—"], [1.5, 2.2, "…ha…"], [3.1, 4.3, "…ha. …ha ha…"], [5.5, 7.0, "…I'm keeping the tooth."]];

