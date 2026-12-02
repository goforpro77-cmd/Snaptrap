# Snaptrap — shared brief for this round (you are one of several parallel sessions)

## Project
"Snaptrap": a procedural three.js r128 horror game-over cinematic in one HTML page, built from src/ chunks: `python3 tools/build.py` → snaptrap.html. A serval explorer is caught by a buried pit creature, swallowed down a throat and a long gullet, through a cardia sphincter, into a stomach. Read docs/ARCHITECTURE.md first (gut sections, sleeve, pacing, "Sharp edges in the waves"). Core rule: time is the source of truth — pose(t) is pure and every sim must be SEEK-SAFE (seeking to any t gives the same picture as playing to it).
Current times (01_core): T_GULP 20.15, T_SQUEEZE 23.55, T_VALVE 28.6, T_DUCT 31.0, T_FOLDS 34.4, T_RELIEF 35.8, T_SLAM 37.5, T_CHOKE 38.0, T_UNCHOKE 40.3, T_CARDIA 41.1, T_SPHINCTER 44.5, T_FALL 47.65, T_SPLASH 48.0, T_POUND 48.95, T_STAB 50.55, T_CLENCH 53.35, T_FLOOD 54.55, T_RISE 55.25, T_STILL 57.05, T_BLACK 58.05, T_END 72.45. Always key timing to T_ constants and the pump clock in 10_pose.js (PUMP_MARKS, pumpX/pumpQ/pumpGrip/pumpPush, ringAt, herM, throatChew, sphChew, chewEnv, reliefSlack, chokeHush), never absolute seconds.
Two model sets: "detailed" and "ps1" (localStorage snaptrap-models). The contact sleeve (src/12a1_sleeve.js) is off unless localStorage snaptrap-sleeve = "on". The stomach seal/curl (src/12a2_sto_sleeve.js, 10b) are behind flags STO_SEAL_ON / STO_CURL_ON, off.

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

# ROUND 4 TASK: flashing, the unnecessary cut, PS1 ear, strand cost (session "polish")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw (send a midpoint check-in at ~60–75 min and a final report there). Other sessions run in parallel this round: tentacles, sphincters, stomach, polish (see docs/briefs/r4/). Stay in your area.
Area: post/VHS (15, 16, 16a, 16b, 16c), camera shot list timing (14_camera shots only, not the follow cam internals), lighting, 12b strands' cost, and whatever causes flashing. Don't change the sphincters, stomach walls, tentacles or pacing.
1) "there is some flashing in many of the scenes": write a per-frame flash detector (render every frame at 30 fps over the whole cinematic 0–72.45 s, both model sets, styles color/vhs80/ps1; per-frame mean luminance and per-region change; flag single-frame spikes/drops and alternating flicker) and find every cause (exposure/light popping, lamp stutter, VHS tears, the slam's black, strands/glands appearing/disappearing, z-fighting, objects visibility toggles, shadow-map pops, the lens near walls). Fix the unintended ones; keep deliberate effects but make them read as intentional (not strobing). Respect reduced-motion.
2) "I still have no idea why there is a cut at like 18 seconds. it feels unnecessary." Identify the cut(s) the user means — check both scene time ~18 s (the lunge / 'Her eyes: the sky closes' / POV / 'Her eyes: the light goes' / SNAP cluster) and wall-clock ~18 s at the default 0.75× speed (scene ~13.5 s). Remove or merge the unmotivated one so the sequence flows (e.g. hold the previous shot through), keep ESSENTIAL beats readable. Report exactly which cut you removed.
3) PS1 ear ~4 cm into the stomach wall at ~56.5 s, 3 steps, appears only in a FULL clip_check run on PS1 and only since the strands merge (de9f3d4; the build before it, f7f57d0, is clean). Short pre-rolls don't reproduce it. Find the cause (likely hidden state touched by 12b's body track btEnsure: it calls pose()/applyPoseCore at other times; or anything else stateful) and fix it properly.
4) Strand cost: gutAnim rose ~33% with the strands. Cut the drawn pass (fewer push iterations, skip ropes far from the lens/off screen, LOD by distance), step gut/sto groups at 30 Hz if seek-safe. Target ≤ +10% over the pre-strands build.
Evidence: flash report before/after with times, before/after of the cut, clip_check full PS1, perf; gates.
Branch: claude/r4-polish.
