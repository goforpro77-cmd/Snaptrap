# Snaptrap — shared brief for this round (you are one of several parallel sessions)

## Project
"Snaptrap": a procedural three.js r128 horror game-over cinematic in one HTML page, built from src/ chunks: `python3 tools/build.py` → snaptrap.html. A serval explorer is caught by a buried pit creature, swallowed down a throat and a long gullet, through a cardia sphincter, into a stomach. Read docs/ARCHITECTURE.md first (gut sections, sleeve, pacing, "Sharp edges in the waves"). Core rule: time is the source of truth — pose(t) is pure and every sim must be SEEK-SAFE (seeking to any t gives the same picture as playing to it).
Current times (01_core, v26): T_GULP 20.15, T_SQUEEZE 25.35, T_VALVE 30.4, T_DUCT 32.8, T_FOLDS 36.2, T_RELIEF 37.6, T_SLAM 39.3, T_CHOKE 39.8, T_UNCHOKE 42.1, T_CARDIA 42.9, T_SPHINCTER 46.3, T_FALL 50.95, T_SPLASH 51.3, T_POUND 52.25, T_STAB 53.85, T_CLENCH 56.65, T_FLOOD 57.85, T_RISE 58.55, T_STILL 60.35, T_BLACK 61.35, T_END 75.75. Always key timing to T_ constants and the pump clock in 10_pose.js (PUMP_MARKS, pumpX/pumpQ/pumpGrip/pumpPush, ringAt, herM, throatChew, sphChew, chewEnv, reliefSlack, chokeHush, THR_N/CHEW_N), never absolute seconds.
Two model sets: "detailed" and "ps1" (localStorage snaptrap-models). The gullet sleeve (12a1) is off unless localStorage snaptrap-sleeve = "on". Stomach seal/curl/ring-hug flags (12a2, 12a3, 10b: STO_SEAL_ON, STO_CURL_ON, STO_RING_HUG_ON) are off. New tools since last round: motion_check, motion_sheets, tent_check, flash_check, frame_profile, strand_check, ring_check, sleeve_check, wave_check. Known clip_check artifact: points in the cardia neck passage (above STO_TOP) are measured against the stomach neck rows and read as deep negative one-frame "stomach" clips (e.g. 47.15 lid, 50.25 PS1 ft) — fix the checker if you touch that area.

## Content limits (hard)
Horror first, 80s R-rated pulp register. No nudity or undressing; clothing damage never on chest, hips or groin; WEAR coverage tags stay intact. Tentacles/feelers grab only wrists, ankles and waist. No sexualised framing or contact, no camera lingering on her body, expressions are fear and effort only, no pleasure/arousal reactions, no gore as spectacle. Fluids are environmental/biomechanical. Original designs only. Intensity comes from dread, pressure, claustrophobia, struggle, sound and camera — never from sexualising her.

## Environment setup (fresh container)
- `mkdir -p /tmp/nm && cd /tmp/nm && npm init -y >/dev/null && npm install acorn >/dev/null` then run check_names as `NODE_PATH=/tmp/nm/node_modules node tools/check_names.js src`.
- Chromium + Playwright are preinstalled (require('playwright') works from the repo's tools dir). cdnjs is blocked: route three.js to the vendored copy in every headless script: `p.route(/three(\.min)?\.js$/, r=>r.fulfill({path:'<repo>/tools/vendor/three-r128.min.js',contentType:'text/javascript'}))`. Use page.goto(..., {waitUntil:'domcontentloaded', timeout: 240000}). Call `window.__st.start()` before interacting (the title overlay eats pointer events). Hooks: window.__st.setT, S, setFree, start, follow, stepTo, dbg (cam, FC, pump, T, gut, ...).
- Tools: seek_test (`node tools/seek_test.js snaptrap.html tools/vendor/three-r128.min.js [ps1]`), clip_check (`--html snaptrap.html [--models ps1] [--quiet] [--at t --pre t0]`), gut_check, cam_lens (`[--follow]`), contact_check, stomach_check, ring_check, sleeve_check, wave_check (per-frame dihedral/curvature at any fps/speed, `--sheets DIR`). Read each tool's header.

## Evidence (mandatory)
Per-frame analysis (every frame, 60 Hz sim; visual sheets of CONSECUTIVE frames at 30 fps) over every window you change, from directed, follow and an outside camera. Look at your sheets critically — the user judges by eye. Before/after numbers.

## Gates at the end (both model sets)
check_names OK; seek_test OK; clip_check 0 bad steps; gut_check (currently only a stomach web + 3 mm pool rim at t=56 — don't make it worse); cam_lens clear (and --follow no new flags); wave_check no worse in the gullet; gutAnim perf within +15% unless agreed; no console errors.

## Working rules
- Work on the branch you were started on; commit small logical commits with trailers:
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01ErMVFdgZHZi4UfqKEdvKdw
  No model names elsewhere. Rebuild snaptrap.html before your final commit. PUSH your branch when done (and at the midpoint, so work can't be lost). Do not touch other branches; do not open PRs.
- Keep PARK_Y = -1e4 and S.speed 0.75. Update docs/ARCHITECTURE.md for anything structural.
- Stay in your area (listed in your task) to keep merges clean; list any edit outside it.
- Midpoint check-in and final report: send them with the send_message tool to the parent session (the id is in your task). Plain language first, then numbers, gates, sheet descriptions, open items. Budget ~2.5–3.5 h. Honest results; a clear negative result is fine.

# ROUND 9 TASK: peristalsis that hits and lingers instead of a constant band; hard clenches shove her into the wall (session "pulse9")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw. Budget ~3 h. Midpoint (~60–75 min): commit 2–3 consecutive-frame strips (30 fps, ~1 s, 480 px JPGs) to docs/img/r9/<session>/ and send_message their paths + a 3-line status. Final report at the end. The user can't easily tell variants apart: make whatever reads best and passes gates the DEFAULT, and keep the old behaviour behind a page toggle (like the Sleeve/Sphincters/Wave buttons: localStorage key, reload). Current state notes: the Wave button now defaults to deep (deep/lobes/classic); Sphincters default = fat-lobe bulbs (lobes/classic); gullet has 48 spokes (detailed) / 32 (PS1). A parallel session runs — stay in your area.
Area: the gullet and stomach wall waves: 12a gulGoals/gulPass/gulLobes/gulSq/gulDrive/the slam stage, 12a3 stomach rings, 07b; her reaction/push in 10_pose (gullet beats) and 10b (stomach) — her body displacement only, keep the landing pose and the sphincter chew/corkscrew timing; 11b only if her containment needs to allow the push. Not the camera/post (story9 owns those).
User: "The only thing I don't like is that there's always a band of muscle tightened around her constantly, while I'd rather the rolling waves hit her and linger, with her getting regularly wracked by tight pulses, so that the hard clench literally pushes her into the wall a bit."
Do:
1) Remove the constant tight band round her: between pulses the wall relaxes to tonic (~15–30 mm off her, wet, breathing), not clamped.
2) Rolling waves travel down the tube (and across the stomach) toward her, HIT her (the ring arrives, tightens hard over her body), LINGER (~0.4–0.8 s grinding hold that rolls slowly along her), then roll on past and let her breathe; regular rhythm with variation; occasional harder pulses.
3) Hard clenches displace her: the clench is asymmetric (one side contracts harder), shoving her body sideways/against the opposite wall by ~5–12 cm so she is pressed into the flesh (the far wall yields/dents round her), then she's released and drifts back; her pose reacts (winded, braced, limbs pinned against the wall). Keep her stick–slip progress (herM) and the pump clock in sync; keep the slam as the biggest hit.
4) Toggle: "Pulses: hit / steady" (steady = current behaviour). Default hit if it reads well and passes.
Clip 0 (both sets, both modes), seek-safe, wave_check gullet no worse than now (deep default), motion_check no worse, perf ≤ +15%.
Evidence: per-frame gap-to-her over time (showing tonic vs hit vs linger), her lateral displacement at clenches; strips (directed + outside tracking + a fixed outside lens) of 2–3 pulses in the gullet (~30–34) and one in the stomach clench (~57); gates.
Branch: claude/r9-pulse.
