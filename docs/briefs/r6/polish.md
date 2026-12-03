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

# ROUND 6 TASK: visual + motion polish (session "polish6")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw (midpoint ~45 min, final report there). SHORT round (~1.5 h). No new features, no timing/staging changes, keep the landing pose. A parallel session ("contact6") owns 12a1/12a2/12a3 and the gullet/stomach wall hooks — don't touch those.
Area: 14_camera.js (shots, followCam), 06*/09 environment props near the lens, 12b/12d small fixes, 10_pose/10a/11/11b/11a motion fixes listed below.
Fix (from the freeze review, times are scene seconds on v28; verify on consecutive 30 fps directed sheets before and after):
1) 18.37–18.40: a brown flap/petal fills the frame for 2 frames in "POV: the sky closes" — keep the closing-petals idea, but no full-frame single-frame occluder (pull the lens back/aside a little, or let it pass over 4+ frames as a deliberate wipe).
2) 59.47–59.50: the first 2 frames after the cut to "The surface closes (from above)" are filled with flesh (pink + white streak; cam_lens says wall ≥ 0.26 m, so a near object: tentacle/fold/web/strand) — find it and make the first frame clean.
3) ~10.27–10.87: a large translucent grey disc in the lower-left foreground (log end or something near the lens) — find and fix (move the lens or cull/fade near-lens objects).
4) 12.57–12.73: a foliage leaf across the lens — same treatment.
5) 60.10–60.13: a grey wedge near the centre — probably the acid surface's rim collapsing toward the axis (freeze-world change in 12a pool rim) — fix (soft rim, no wedge).
6) 25.13–25.23: washed-out pink frames during "It takes her" — check whether the lens is at/in the wall or a strand/gland is against it; fix.
7) ~23.9–24.5: small green fleck at the left edge in the gullet — find and remove.
8) Follow camera 60.42/60.45 wall flag (only in real-time play: placeCam runs before gutAnim so the lens reads last frame's wall) — fix robustly (e.g. clearance against the current frame's wall after gutAnim, or a conservative margin there), without pulling the lens into her.
9) Motion leftovers: the valve arm sweep (~30.4 / ~31.3: shoulder swung 40–66° in one frame by containment — continuous arm fit like armFit), keyed discontinuities in the throat hold (~21.25 / 21.85 / 23.05 headX/spine) and the cardia chew stepping (headX/elbows/spine every ~0.5 s), gullet tail kinks (up to ~120°/bone), throat legs still swinging frame to frame 19.88–20.07 (herContain; a fit must measure against the funnel wall too), shR twist jump at ~60.08 (choose the IK hint against the arm).
Evidence: before/after sheet crops of each spot, motion_check per window; gates both sets (check_names, seek, clip 0, gut_check, cam_lens directed + --follow, flash_check detailed/vhs80 at least).
Branch: claude/r6-polish.
