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

# FREEZE TASK: world fixes + full verification (session "freeze-world")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw (midpoint check-in at ~45 min, final report there). FREEZE ROUND: no new features, no restaging, no timing changes — only fixes and verification. Budget ~1.5–2 h; ship what's verified. Two sessions run in parallel: freeze-motion and freeze-world. Stay in your area.
Area: walls/collars/fluids/camera/tools: 07*, 12a (incl. 12a1/12a2/12a3), 12b, 12c, 12d, 14_camera.js, 15/16* post, 17_game, tools/. Not her pose/rig (freeze-motion owns 10*, 11*, 13_vines).
Fix:
1) gut_check at 58.5: 3 flotsam pieces outside the stomach (torus 133 mm), 3 floating above the acid, pool rim 48 mm out, 3 stomach webs out — around T_RISE as the acid rises after the clench (stoHerd/rimAt/poolYAt vs the clenched/ringed wall). Make debris always sit on the acid inside the wall, webs inside. Check every 0.1 s over 50–62, not just the default times.
2) Hidden cardia lobes: her hips inside a lobe up to −2.4 mm in 5 steps at ~49.9 (lobes not drawn, collar is) — keep the lobes' hidden state consistent (shrink in place) so clip_check's lobe count is 0.
3) clip_check artifact: points in the cardia neck passage above STO_TOP measured against the stomach neck rows read as deep one-frame "stomach" clips. Make the checker classify the neck passage correctly (it may already be clean on v27; verify with --at around 47.15/50.25 and full runs).
4) Follow camera: 2 flagged frames at 60.42/60.45 (wall 5 cm as the surface closes) and any flags at the relief ~38.9 — fix in followCam (keep clearance ≥ 0.1 m smoothly).
5) FULL VERIFICATION on the final merged state of this branch (both sets, sleeve OFF): check_names; seek_test; clip_check full; gut_check (dense times); cam_lens directed + --follow; wave_check gullet + stomach (60 Hz); flash_check all six combos (detailed/ps1 × color/vhs80/ps1); frame_profile (p95/max per 5 s); console errors. Then render consecutive-frame contact sheets (30 fps, directed camera) of the ENTIRE film in chunks and actually look through them for anything wrong (pops, flashes, clipping, objects in odd places, cuts) — list every issue with a time; fix what's in your area, report the rest.
Report a final table of every gate (both sets) and the visual-review issue list with times.
Branch: claude/f1-world.
