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

# FREEZE TASK: her motion fixes (session "freeze-motion")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw (midpoint check-in at ~45 min, final report there). FREEZE ROUND: no new features, no restaging, no timing changes — only fixes and verification. Budget ~1.5–2 h; ship what's verified. Two sessions run in parallel: freeze-motion and freeze-world. Stay in your area.
Area: her pose and rig: 10_pose.js, 10a_layer.js, 10b_stomach_pose.js, 11_apply_pose.js, 11a_char_physics.js, 11b_body_proxy.js (herContain/gutDepth), 13_vines.js hooks. Not walls, collars, camera, fluids, tentacles.
Fix (all diagnosed in docs/ARCHITECTURE.md / previous reports; use tools/motion_check.js + motion_sheets.js):
1) Throat legs 19.88–20.07: hip flexion swings frame to frame and both hips snap ~60° at 20.03→20.05. Causes: gutDepth's shut-throat floor (THROAT_FLOOR, shut = tt < T_GULP − 0.1) switches off in one frame while the gullet union switches in; and herContain's swingIn picks a different worst capsule each frame. Fix with a pure leg fit (funnelFit/rootFit pattern: 30 Hz grid of the keyed pose, Lipschitz envelope, smoothing kernel) against a floor that fades out over ~0.2 s while the gullet union fades in; against a floor the knee folds / thigh tilts up (not "ease toward hanging").
2) Shoulder flips at 14.52 and 15.62: 11's IK blend slerp(q0, 1−ik.w) between the keyed overhead arm and the grip IK (~175° apart, mostly twist) switches sides when the dot crosses 0 mid-ramp. Fix with a consistent-hemisphere slerp (flip q1 sign to match q0 before slerp) or swing-twist blend, or re-key lSh at T_HANG so they're close.
3) The valve arm sweep (~30.4 / ~31.3): shoulder swung 40–66° in one frame by containment as the clamp drives the arm into the wall — continuous arm fit.
4) Stomach shoulder pops (~53.75, ~57.6; shL/shR ~11000 rad/s²) and arms overhead twisting near 180° (10b).
5) Keyed discontinuities: throat ~21.25 / 21.85 / 23.05 (headX/spine jumps) and the cardia chew's 0.5 s stepping (headX/elbows/spine) — find on the current timeline with motion_check and make them C1-continuous.
6) Tail kinks in the gullet (up to ~120° per bone) — smooth without sharpening the wall drape; escape-branch slides (49 frames at 17.2–17.4).
Do NOT change any timing, staging, or the landing pose. Report motion_check before/after per window (both sets), per-second jerk profile, sheets of each fixed spot; gates both sets.
Branch: claude/f1-motion.
