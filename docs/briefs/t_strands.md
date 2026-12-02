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

# YOUR TASK: strands & slime with real physics (session "strands")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw (send a midpoint check-in at ~60–75 min and a final report there).
Area: src/12b_strands.js, src/12d_gut_fluids.js (mucus/drips), and the strands' anchors on the sphincter lips (read 07d's collar points; minimal additive edits there only).
User's words: "when she slides through the saliva strands and stuff they should actually have physics"; "the strands at both sphincters look stupid because it looks like she's sliding through something solid and they don't move or go slack/taut when the sphincters open."
Build:
- Strands as ropes (verlet/PBD chains) and a few thin sheets/webs across openings, anchored to the moving wall/lip points (both sphincters, the throat mouth, gullet folds, stomach ceiling).
- They sag under gravity as wet catenaries, stretch and thin as anchors part (radius ~ 1/sqrt(stretch)), go slack as the ring closes and taut as it opens, wobble on each pump.
- They collide with her body (use the body proxy / bodySD) so they drape over her, catch on her shoulders, slide along her and peel off as she passes; past a strain threshold they snap with recoil, the ends curl back to their anchors and shed a drip or two; they re-form later from the wall.
- Seek-safe: e.g. simulate on a fixed 60 Hz grid deterministically from a reset at a known T_ before each window and cache states (recompute the cache when needed), interpolating on playback; seeking anywhere gives the same picture as playing. Keep cost small (a few ms max on detailed; fewer segments on PS1).
- Remove/replace any strand that reads as a static solid bar. They must never pass through her or the walls visibly.
Evidence: consecutive-frame sheets at the throat junction (~20–24 s), the gullet, the cardia chew (44.5–47.65) and the stomach, close-up from inside and outside; per-frame metrics (strand-vs-her penetration, max strand stretch, snaps count), gates.
Branch: you're on claude/st-strands (push there).
