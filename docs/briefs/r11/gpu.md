# Snaptrap — shared brief for this round (you are one of several parallel sessions)

## Project
"Snaptrap": a procedural three.js r128 horror game-over cinematic in one HTML page, built from src/ chunks: `python3 tools/build.py` → snaptrap.html. A serval explorer is caught by a buried pit creature, swallowed down a throat and a long gullet, through a cardia sphincter, into a stomach. Read docs/ARCHITECTURE.md first (gut sections, sleeve, pacing, "Sharp edges in the waves"). Core rule: time is the source of truth — pose(t) is pure and every sim must be SEEK-SAFE (seeking to any t gives the same picture as playing to it).
Current times (01_core, v33.2): gullet as before (T_GULP 20.15 … T_FALL 50.95). The stomach has a pace switch (STO_PACE, button "Stomach pace", default slow): stomach anchors go through tsto(T_X, d) / stoC / stoN; slow pace = SPLASH 51.3, POUND 52.25, STAB 54.65, CLENCH 58.25, FLOOD 60.85, RISE 62.45, STILL 65.45, BLACK 66.85. Read 01_core for exact values and the PACE_* tables. Always key timing to T_ constants and the pump clock in 10_pose.js (PUMP_MARKS, pumpX/pumpQ/pumpGrip/pumpPush, ringAt, herM, throatChew, sphChew, chewEnv, reliefSlack, chokeHush, THR_N/CHEW_N), never absolute seconds.
New since round 10: GPU gullet walls behind "Walls: GPU/CPU" (05b_gpu_compute, 12e_gpu_gut; default CPU), live X-ray (15b: X key / button, XR.mode off/flash/section), braids (08eb_braids + 11a braid chains), tail/hair kept inside the stomach (11a), tacky strands (12b RP_TACK). Versions saved in versions/ (VERSIONS.md). Two model sets: "detailed" and "ps1" (localStorage snaptrap-models). The gullet sleeve (12a1) is off unless localStorage snaptrap-sleeve = "on". Stomach seal/curl/ring-hug flags (12a2, 12a3, 10b: STO_SEAL_ON, STO_CURL_ON, STO_RING_HUG_ON) are off. New tools since last round: motion_check, motion_sheets, tent_check, flash_check, frame_profile, strand_check, ring_check, sleeve_check, wave_check. Known clip_check artifact: points in the cardia neck passage (above STO_TOP) are measured against the stomach neck rows and read as deep negative one-frame "stomach" clips (e.g. 47.15 lid, 50.25 PS1 ft) — fix the checker if you touch that area.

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
- Midpoint check-in and final report: send them with the send_message tool to the parent session (the id is in your task). Plain language first, then numbers, gates, sheet descriptions, open items. Budget as given in your task. Honest results; a clear negative result is fine.


# ROUND 11 TASK: GPU walls round 2 (session "gpu11")
Parent: session_01ErMVFdgZHZi4UfqKEdvKdw. Midpoint (~75 min): strips + status via send_message; final report. Budget ~3 h.
Area: 05b_gpu_compute, 12e_gpu_gut, the GPU hooks in 12a/15b/17_game, tools --walls options. Not the CPU wall behaviour (default stays bit-identical with Walls: CPU).
Read docs/ARCHITECTURE.md "Round 10 (gpu10)". Goals, in order:
1) Cost: remove the synchronous read-back stall (async: PBO + fence / readPixels into a buffer one frame late — keep seek-safety: the drawn wall is the stateless GPU solve; anything read back must be identical on seek, or derive what strands/glands need without read-back); skip the CPU fine pass under the GPU wall. Report CPU-side ms; the headless SwiftShader number is not representative of a real GPU — say so.
2) Hug: sealed onto her drawn surface during pulses and the slam: radial gap at her outline <= 15 mm (slam_check o50/g50), per-spoke nearest surface instead of padded samples; leave a little room ahead/behind her as before.
3) Hands/fingers: hard capsule exits for hands so 45.95 hand / fingers at the cardia stretch don't poke through (clip_check --walls gpu 0 bad steps both sets).
4) The labyrinth strand outside the tightened wall at 33 s / 42 s (gut_check --walls gpu).
5) Creasing no worse than CPU (wave_check).
6) If time remains: a plan (not code) for the stomach on GPU.
Default stays CPU unless every gate passes with GPU — then propose switching the default in your report (don't switch it yourself).
Branch: claude/r11-gpu.
