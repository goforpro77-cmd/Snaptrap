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

# ROUND 8 TASK: a finer gullet so the lobe waves and the slam read cleanly; the hood at the cardia (session "gullet8")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw. Budget ~2.5 h. Midpoint (~60 min): commit 2–3 consecutive-frame strips (30 fps, ~1 s, 480 px JPGs) to docs/img/r8/<session>/ and send_message their paths + a 3-line status. Final report at the end. The user says they can't easily tell variants apart, so the goal is a CLEAR default: whatever version passes the gates and reads best becomes the default (keep the toggles, but don't leave the user to choose). A parallel session runs — stay in your area.
Area: the gullet's mesh and wall: 07a/07b (gullet grid, cage, fine pass, despike), 12a gulPass/gulGoals/gulFlesh/gulLobes and the slam contact, 12a1 sleeve only where its hooks depend on the gullet grid, tools. Not 07d's collar shape (sph8 owns it; keep 07d's reads of gullet rows working — e.g. junction weld rows — and tell the parent if you change row/spoke counts it depends on).
Why: round 7 found the gullet's 24 (detailed) / 20 (PS1) spokes are too coarse: deep lobe rings (GUL_LD 0.13 + GUL_LL 0.17, pow-1.6) read as discrete swelling muscle rings but crease (~350 frames > 100° in wave_check); and the slam's contact can't get under ~4 cm.
Do:
1) Raise the gullet's angular (and if needed axial) resolution for the DRAWN wall — e.g. 48 spokes detailed / 32 PS1 — either natively in the gullet grid or as a smooth render subdivision of the simulated grid (Catmull-Rom/Loop-style per frame, cheap). Keep the sim cost in budget (gutAnim ≤ +20%); seek-safe.
2) With it, make the DEEP lobe wave pass wave_check (frames > 100° no worse than the round-7 "lobes" default) and make deep the default if it does (Wave button: deep / lobes / classic; default deep). If it can't pass, pick the best passing depth and make that the default.
3) The slam: closer contact with the finer wall (target median gap ≤ 20 mm at her outline over trunk/legs at the slam, see tools/slam_check.js).
4) The hood at the cardia: as she falls (T_FALL..T_SPLASH) the gullet's last rows hang up to 0.74 m down into the stomach round her (she drops through the FLOOR of the near-level tube end and the clamp drags it down; the drawn last two rows also follow her by an unknown driver — find it). Fix so the mouth stays in the stomach dome and she leaves through the mouth: e.g. bend the gullet's last ~0.5 m axis to point down into the stomach at the end, or let the floor part round her and close back; no clip, no hole, no pop; check with a lens in the stomach looking up (tools/sph_strips.js below view).
Evidence: wave_check before/after at the current default and deep, slam_check, sheets of a wave (~32, outside tracking + directed), the slam (39.0–40.0), and the drop from below (50.8–51.4); gates both sets in the default mode (and clip/seek in every Wave mode).
Branch: claude/r8-gullet.
