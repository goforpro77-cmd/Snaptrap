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

# ROUND 10 TASK: GPU flesh — rebuild the gut walls as a GPU soft-body sim, starting with the gullet (session "gpu10")
Parent session id for send_message: session_01ErMVFdgZHZi4UfqKEdvKdw. Midpoint (~60–75 min): commit 2–3 consecutive-frame strips (30 fps, ~1 s, 480 px JPGs) to docs/img/r10/<session>/ and send_message their paths + a 3-line status. Final report at the end. Defaults: whatever reads best and passes gates; keep the old behaviour behind a page toggle (localStorage + reload, like the other buttons: Sleeve/Sphincters/Wave/Pulses/Shots/X-ray). A parallel session runs — stay in your area.
Budget ~3.5 h; this is the first round of several. Area: NEW chunks (e.g. 05b_gpu_compute.js, 07e_gpu_flesh.js, 12e_gpu_gut.js), hooks in 12a gulPass / 17_game behind a toggle "Walls: GPU / CPU" (localStorage snaptrap-walls; default CPU this round unless the GPU path clearly passes everything), tools (clip_check/wave_check/slam_check need to read back the GPU positions: add a readback path for tools only). Not the stomach (the parallel session is changing the stomach clench/pacing this round on the CPU walls), not the camera, not her pose.
Why: every round has hit the same limit — the CPU wall (a coarse cage + 48-spoke fine pass + clamps) can't hug her within a few mm, creases when pushed, and costs a lot. The user's goals for the walls: vacuum-seal hug at contractions (≈5–15 mm off her drawn body, a little room at her face), rings that hit/linger/roll on (keep the current pulse clock: pulseAt/pulseRing/ringAt/pumpX, the slam stage, the deep lobe rings), her struggle denting the flesh, no spikes, no snapping, seek-safe.
Design (adapt as needed):
- three.js r128 + WebGL2: a GPGPU ping-pong of float RGBA textures (inline a small GPUComputationRenderer-style helper; r128 has no addon import here). One texel per wall vertex of a FINE gullet mesh (e.g. 96 around × rows every ~2 cm over the gullet length; PS1 a coarser grid).
- Integrator: position-based dynamics / XPBD on the GPU: stretch (along/around), bending, area/volume-ish preservation of the wall shell (thickness), damping; targets from the existing goals (rest shape, rings, pulses, slam, lobes) as a pull toward goal positions computed on the GPU from uniforms (pulse/ring phases, her progress herM).
- Collision with her: her body proxy capsules (11b BP: ~N capsules → uniform arrays, A/B endpoints + radii, updated per frame) plus a narrow face window; push wall texels out of the capsules (+ margin); optionally a tighter fit from the sleeve's skinned samples. Also keep the wall inside the earth/tube envelope and away from the lens.
- Rendering: the wall mesh's vertex shader reads positions from the sim texture (and normals computed in a pass), using the existing gut material/lining (wet sheen ok).
- Seek-safety: GPU state is history-dependent — on a seek, re-simulate from the nearest checkpoint (store a few CPU-side snapshots via readPixels at fixed times, or re-run from the window start at fast steps). Same result as playing (within ~1 mm).
- Fallback: if WebGL2/float textures are unavailable, fall back to CPU walls automatically.
Deliver this round: the gullet on the GPU behind the toggle, rings/pulses/slam driving it, her collision, rendering, seek; measured gap at grips (target ≤ 15 mm median over her trunk), wave_check-style crease metric on the read-back mesh, perf (frame time, GPU+CPU) vs CPU walls, clip 0. Report honestly what works and what remains (stomach next round).
Evidence: strips GPU vs CPU of a pulse (~31–34, outside tracking + directed) and the slam (39.0–40.0); numbers; gates both sets with the toggle on and off.
Branch: claude/r10-gpu.
