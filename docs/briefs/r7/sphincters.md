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

# ROUND 7 TASK: rolling-lobe sphincters; smooth first slide; the cardia lip from below (session "sph7")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw. Budget ~2.5 h. MIDPOINT (~60 min): commit and push 2–3 consecutive-frame strips (30 fps, ~1 s each, 480 px wide JPGs) to docs/img/r7/<your-session>/ showing your key beat(s) before/after, and send_message their repo paths + a 3-line status; the user will steer from them. Final report at the end. Another session runs in parallel (peristalsis vs sphincters) — stay in your area.
Area: 07d_sphincters.js, the sphincter parts of 12a (thrOpenAt/carOpenAt, collar/lobe drive), 10_pose herM/pump/chew windows and her pose in T_GULP..T_SQUEEZE and T_CARDIA..T_SPLASH (keep the landing pose and the corkscrew/drop), 11_apply_pose sqzApply only. The peristalsis session owns the gullet wave (gulGoals/gulPass), 07b and the slam.
User: "the initial slipping through either sphincter ... is currently a bit rough"; "the sphincter entering the stomach from below still has a weird lip as she falls"; earlier: rings must absolutely wrack her and force her to conform to their motion. Inspiration the user shared: a ring of plump inflated lobes whose swelling waves roll inward toward the hole like an everting torus — design our own.
Do:
1) Rebuild each sphincter as concentric rings of fat wet lobes round the opening that swell in sequence and ROLL INWARD, dragging her through like a conveyor (her body carried by the rolling: small surges with each roll, the lobes' surface sliding along her the way she moves), still crushing at bites (keep the round-5 grip: bite gap ≤ ~15 mm, ≥ 80% of the ring within 30 mm), never serrated, no hard lip edge.
2) The first slide into each sphincter (throat ~20.15–21.5; cardia ~46.3–47.5): grip-and-slip — the lobes first catch what arrives (hands/head at the throat, feet at the cardia), she slips and catches, the lip stretches and rolls along her, her body eases into the squeeze instead of snapping.
3) The cardia seen from below as she falls (T_FALL..T_SPLASH): no separate-looking lip — the lobes part and roll open round her as she drops through and close back, flesh continuous with the stomach neck.
Clip 0 (incl. hidden lobes), seek-safe, motion_check no worse in your windows, perf within +15%.
Evidence: per-frame grip numbers (tools/sph_check.js), before/after strips (directed, follow, outside; for the cardia also a lens in the stomach looking up) of the throat entry 20.1–21.3, the cardia entry 46.2–47.4 and the drop 50.8–51.4; gates both sets.
Branch: claude/r7-sph.
