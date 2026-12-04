# Round 12 QA: full watch-through of v34.2 (report only)

Build: v34.2 (`aa5711e`, snaptrap.html rebuilt from src/ with `python3 tools/build.py`, no source changes). Stomach pace slow (default), shots "story" (default), walls CPU, sleeve off, X-ray default.

## How it was watched

* **Directed camera, both model sets.** `tools/motion_sheets.js --cams directed --every 2 --nobark on`, 46 windows of 1.5 s each from 0 to 69.85 (T_BLACK = 69.35, +0.5). That's 30 fps of consecutive 60 Hz sim frames, 400x250 per frame. Detailed: 0–69.0 rendered (the 69.0–69.85 window is black, see T3). PS1: 0–69.85.
* **Follow camera, detailed, 19–70.** `--cams follow`, 34 windows of 1.5 s, 30 fps.
* **Captions on, detailed, 0–70.** `--every 12` (5 fps, 320x200), to see where the captions land. Captions were off on every other sheet.
* At most two renders ran at once.
* I looked at every sheet. For each suspect I cropped the frames at full resolution and checked them against the other model set.
* Shot names come from cam_lens's shot table (gut) and from 14_camera's `shotList` start times (surface, marked ≈).
* The full-film sheets are not in git; they were left in the session scratchpad (`sheets/{det,ps1,fol,bark}`). The evidence strips for listed items are in `docs/img/r12/qa/`. They are frames cut from those sheets, labelled with t.

Severity scale:

* **A**: viewer-visible and jarring, or a content-limit risk.
* **B**: noticeable.
* **C**: nitpick.

"Both" means both model sets.

## Counts

| severity | items |
|---|---|
| A (jarring / content risk) | 10 |
| B (noticeable) | 16 |
| C (nitpick) | 16 |
| tool issues | 3 |

Known items from the brief:

| item | verdict |
|---|---|
| feeler jolt 12.83 | **confirmed** (B5) |
| elbow swing 65.17 | **confirmed** in follow; invisible in directed (B8) |
| grey wedge 66.4 | **confirmed** both sets (B7) |
| braid through wall 20.35 / 33.7 | numerically real (clip_check), **not visible** on screen (C15) |
| feeler 13.25 | **not visible** in directed (cleared for directed) |
| whole-body jump 69.77 | **in full black, cleared** |
| cam_lens flagged frame | **located**: 52.85, the arm across the lens (A6) |

## A: jarring / content-limit risks

**A1. 40.30–41.27: she lies outside the gut, then the wall pops round her.** Shot "The choke (cross-section)" (X-ray outside view), both sets.
* For about 0.8–1.0 s the whole of her (legs, tail, body) lies in the black void under the drawn coil section, with no wall around her.
* Then the section appears around her. PS1: one frame, 41.067→41.100. Detailed: it grows in over 41.10–41.30.
* Reads as "she's outside the creature" and then a pop.
* Likely cause: the cut cone of the cross-section, `cone(lens, c, t0)` in 14_camera's STORY_NEW block with the xrCut in 15b, is fixed at the shot's start while she is still being dragged into that run of the coil. Or the coil rings round her are culled or late (15c_cull) until she is inside the cone.
* The follow camera shows nothing wrong here, so it is specific to the X-ray shot.
* Evidence: `01_choke_xsec_outside_ps1.jpg`, `01_choke_xsec_outside_det.jpg` (sheets p/d_directed_39-40.5, 40.5-42).

**A2. 4.30–5.67: a low rear shot centred on her backside (content limit).** Shot ≈"The last camp", both sets.
* The lens sits low behind her while she walks past the camp.
* For 1.4 s the frame is her shorts, hips and tail at frame centre. Her head is out of the top of frame for the whole shot.
* This is the camera lingering on her body, which the limits forbid. It's the first thing a viewer sees after the walk-in.
* Cause: 14_camera "The last camp" looks at `GEAR.lerp(her + 0.4 m, 0.35)` from 0.55 m up, so she crosses the lens at hip height.
* Evidence: `02_rear_low_hips_4.3-5.7_det.jpg` (d_directed_3-4.5, 4.5-6).

**A3. Other lower-body-centred framings (content limit; as one item).** Both sets.
* **53.90–54.57** "The machete": a worm's-eye view from under her. Her pelvis is centre frame and nearest the lens, legs spread toward it. Evidence `03_worm_eye_53.9_det.jpg`.
* **48.90–50.97** "From below: the bulbs": 2.1 s in which only her legs and hips hang out of the cardia slit; the head is never in frame. It is the scripted hips-crush beat, but it is held on her lower body.
* **51.23–51.73** "The drop" (splash): the lens is low and her legs and lower body are toward the lens.
* **15.60–16.57** ≈"Hauling out (inside the throat)": from below in the pit. Her hips and legs are nearest and largest; her face is small at the top.
* **17.37–17.77** ≈"The bite": top-down onto her back and rump with the tail; her face is never shown.
* Each is shorter or more motivated than A2, but together they're a pattern. These lenses aim at `her` (= `P.hip`) or sit under her. Aiming them at her face/upper body, or moving the lens off her lower body, would clear them.

**A4. 46.50–47.27: unreadable cardia shot.** Shot "The second mouth (from the stomach)", both sets.
* 0.8 s of dark teal/black abstract shapes, a translucent pink bulb and a flat brown dotted slab (her boot sole?). She can't be identified.
* cam_lens gives face −0.82 (she faces away).
* In detailed, 47.500 also has a single frame where a pink lobe fills the lens.
* Likely cause: the lens is under the stomach roof looking up into the cardia lobes from behind (14_camera; lobes are 07d).
* Evidence: `04_cardia_unreadable_46.5_ps1.jpg` (p_directed_46.5-48).

**A5. 31.6–32.9 (also 29.30, 33.07, 36.6): a cyan wall patch blinks on and off on single frames.** Shots "The valve: her hips", "Forced through (her face)", "The duct", both sets.
* A speckled cyan patch on the left wall is lit on 31.63, 31.93–32.00, 32.77, 32.87 and 32.93, and dark in between. It reads as flicker.
* It is not a lens move: the rest of the frame is steady.
* Likely cause: something drawn per frame that toggles. Candidates: the glands' glow (12d), a cull flip on a wall chunk (15c), or the X-ray flash (15b XR "flash") bleeding onto in-tube shots.
* flash_check result: see Gates.
* Evidence: `05_wall_flicker_31.6-32.9_det.jpg` (d_directed_31.5-33).

**A6. 52.73, 52.87, 53.20: her forearm snaps across the lens.** Shot "Pounding (her face)", both sets.
* In the face close-up her forearm jumps between frames: up, then across her face filling the lower frame, then up again. These are 1-frame pops.
* **This is the cam_lens flagged frame (52.85, body < 0.10 m), the same in both sets.**
* Cause: the pound/wrestle arm pose (10b) swings faster than a frame, plus the lens is 0.10 m from her proxy.
* Evidence: `06_arm_snap_52.7-53.2_det.jpg` (d_directed_52.5-54).

**A7. Act titles and captions on her face.** Both sets.
* The chapter title (#chapter) sits upper-centre, where her face is in the close-ups:
  * ACT II on "ROAR: her face" 9.17–9.77;
  * ACT III over the whole maw-edge close-up 13.6–15.0;
  * ACT IV over her head and body 19.37–20.83.
* With captions on, the caption box also lands mid-frame on her:
  * "…what's that?" 6.0–6.6;
  * "AH—" 9.2–9.4;
  * "Hold on… HOLD ON—" 14.6–14.8 and "Come ON—" 15.0–15.4 on her face;
  * "I can't— I can't breathe—" 25.2–25.6 over the top of her head;
  * in the stomach close-ups, "LET ME OUT—" 52.6–53.4, "DIE— just DIE—" 54.8–55.4 and "…those are bones…" 57.0–57.6, on her face;
  * in the gullet, 3–4-line boxes over her: 33.2–33.6, 34.8–35.2 and 47.4–47.8.
* At **19.6–20.0** a 4-line caption ("It's warm— what's— what's UNDER me—") is stacked on the ACT IV title, so two overlays sit on top of each other. Again 20.2–20.6 ("NO— NO NO NO—").
* Fix area: #chapter / #bark placement (00_page, 17_game). Push them to the lower third, or keep the title off close-ups.
* Evidence: `07_act_titles_on_face_det.jpg`. Caption sheets are in scratchpad `sheets/bark`.

**A8. Follow camera goes through walls.** Detailed (follow only).
* **19.667–19.700**: a flat pink slab across the bottom third with black void under it. The lens is through the throat wall.
* **20.700–20.767**: a pink sheet over the top half (the throat ring).
* **25.067–25.100**: the lens is buried at the squeeze; only her legs show.
* **51.10–51.73** (the drop into the stomach): extreme close-ups of her boot, then about 0.6 s **inside/under the stomach folds**, with a dark seam band and her behind the folds.
* **67.70→67.73**: a hard lurch into a pale wall, then 67.73–67.97 is only blurred wall facets before the fade.
* **cam_lens --follow reports "lens clear on every frame" (min wall 0.12 m)**, so its wall measure misses these. It measures to the nearest wall *vertex* of the gullet/stomach. The funnel/throat ring, the stomach folds and the faces between vertices aren't covered.
* Evidence: `11_follow_wall_19.67_20.7_25.07.jpg`, `12_follow_drop_51.1-51.7.jpg`, `13_follow_67.7_wall.jpg`.

**A9. 10.133–10.233: a 4-frame shot (0.13 s).** Shot ≈"The whip (from behind)", both sets.
* A rear shot between "The run (toward us)" and "The log", on screen for 4 display frames. It reads as a glitch or flash cut.
* Cause: T_WHIP − 0.08 → T_LOG − 0.25 is only 0.22 s of scene time and the burst is slowed.
* Evidence: `08_flash_cut_10.13_det.jpg`.

**A10. 61.37–65.83: a 4.5 s X-ray stomach shot where nothing reads.** Shot "The acid rises (cross-section)", both sets.
* The longest unreadable stretch in the film. She's a small jumble of orange bits under translucent pink, in a void; the acid rise isn't legible.
* **Her head going under (T_SUB 65.12) happens inside this shot and can't be seen.**
* In PS1 a white tube (the gullet/cardia stub) sticks out of the stomach into the void at lower left and looks like a stray tentacle.
* This is a dead/confusing moment at the climax.

## B: noticeable

**B1. 8.233→8.267: jump cut onto the same angle.** ≈"The poke (from the hole)" → "It twitches (her face)", both sets. Both lenses are `pitPt` a few cm apart, so the cut is just "slightly wider". Just before it, 7.93–8.13, the lantern swings through her face and fills the lens as a huge disc. Evidence `09_jump_cut_8.23_det.jpg`.

**B2. Gullet: same-angle re-cuts and lens jumps inside a shot.** Both sets.
* Lens jumps (framing shifts in one frame, same shot): 32.233→32.267 (head → boots), 33.667→33.700 (the X-ray coil; a teal sliver appears at the left edge), 34.867→34.900, 36.033→36.067, 36.533→36.567, 44.267→44.300.
* Cuts 0.35–0.45 s apart between near-identical tube angles: 37.567, 37.900, 38.300. cam_lens: "The folds: deeper" is 7 steps and her head is out of frame on 2 of them.
* The tube shots are `tubeShot(...)` follows whose anchor (`herS`) steps, so it's choppy.

**B3. 39.300: a fully black frame with impact rays.** "The slam", both sets, and the same frame in follow. It's the post's impact effect (15_post), not a camera problem. A one-frame black hit; fine if intended, but it reads as a dropped frame. Evidence `17_black_frame_39.3_det.jpg`.

**B4. 13.20–13.27: the lens sinks behind the log.** ≈"Wrist vine", both sets. The lens sits at y = 0.25; on the last frames before the cut the log fills two thirds of the frame. Evidence `16_lens_into_log_13.2_det.jpg`.

**B5. 12.833→12.867: the feeler jolt is confirmed.** ≈"The slash" → "Wrist vine", detailed. The feeler lying along the ground vanishes between two frames and the upper one changes shape. 13_vines. The 13.25 jolt is hidden behind the log in the directed cut. Evidence `14_feeler_jolt_12.83_det.jpg`.

**B6. Sphincter lobes pop.**
* 48.767→48.800 (PS1 48.667→48.700): the dark-pink bulb in the lower right vanishes in one frame ("It pulls her down (her face)").
* 50.767→50.800: a large translucent lobe ring appears in one frame ("From below: the bulbs").
* Both sets. 07d / cull. Evidence `18_lobe_pop_48.7_det.jpg`.

**B7. 66.40–66.57: the grey wedge is confirmed.** "The surface closes (from above)", both sets. Flat, untextured light-grey triangles stand up out of the acid by her raised arm; PS1 also has a thin dark straight line across the pool at 66.50–66.53. gut_check reports everything inside, so it's a drawn surface, not an escaped object. Likely the pool mesh or its rim folding through, or a flat-shaded debris piece (12d pool / 07a gutStuff). Evidence `10_grey_wedge_66.4_det.jpg`.

**B8. 65.133–65.233: the elbow swing is confirmed (follow).** Her spotted forearm jumps three times in a row: vertical → bent diagonal → low → upright at mid-frame. In the directed cut it falls inside A10's X-ray shot and can't be seen. 10b struggle under the acid. Evidence `15_elbow_65.13_follow.jpg`.

**B9. Follow camera loses her in the stomach.**
* 52.07–55.0: a tentacle lies across the lens, in front of her, for about 3 s.
* 56.5–65: she is an indistinct jumble behind tentacles.
* 65.5–67.7: **she is never in frame**; the lens stays above the acid looking at the surface and walls.
* cam_lens --follow: head > 1 on 187 frames.
* Evidence `19_tentacle_over_lens_follow.jpg`.

**B10. 20.07–20.67: the lens is jammed against her at the gulp.** "The throat opens (from above)", both sets. Her legs are huge and she is upside down, with impact rays; for about 0.6 s nothing reads.

**B11. 42.40–42.80: she drifts to the top-left edge, mostly out of frame.** "Dragged away (held)", both sets.

**B12. Head cropped off in front/side shots.**
* 10.27–10.87 ≈"The log": her head is out of the top for most of the vault.
* Detailed only: 5.70–6.73 ("Her face: what's that?") and 7.57–8.23 frame her torso with the head cut at the top. PS1 keeps the head in.

**B13. 54.93–58.43: one face close-up for 3.5 s, with a strand through her face.** "Die, just die" → "Bones (her face)", both sets. From 56.47 a pink strand or feeler lies straight through her face/neck for about 2 s (12b sto webs vs her head), which reads as clipping. The long hold is fine as the quiet beat; the strand is not.

**B14. 66.67–66.87 an empty frame, then a cheap slab.** "The surface closes (from above)" ends on acid and big flat white flecks only. "Under" opens at 66.90 with a flat, unlit dark slab in the top-right corner. Both sets.

**B15. 17.80–17.90 and 60.23–61.33: unreadable frames.**
* 17.80–17.90: the maw lip fills the frame and she's a speck.
* 60.23–61.33 "The acid rises (wide)" / coil: a mass of tail, tentacles and the ring web, so it's hard to tell what she's doing.

**B16. 46.50 / 48.90: two dark stomach-side cardia shots in a row.** Together with A4, the cardia passage (46.5–51.0) is about 4 s of dark, low-information frames. Pacing/readability.

## C: nitpicks

1. 5.70–5.93: the shot opens doubled or ghosted (trail/blur), both sets.
2. 14.57–14.83: a flat white untextured forearm in the foreground of the maw-edge shot. 18.43–18.67: a flat white blade fills a third of the POV shot.
3. 18.20–18.67: the POV is mostly empty sky (intended, but sparse).
4. 13.5–14.03 ≈"Wide: toward the lip": she's small and hidden behind the rock and the band of feelers.
5. 12.0–12.73 ≈"The slash": a tangle of limbs; the pose is hard to read.
6. 20.70–25.20: a single top-down shot for 4.5 s. Clean, but monotonous; mostly hair and ears.
7. 30.30–31.0: a large out-of-focus cyan smear fills the left half and her face is turned away. 35.47–36.0 pocket: she's a jumble of blocks.
8. 34.10–34.5 (PS1): a small yellow-green chip floats in the black void outside the gut in the X-ray coil shot.
9. 47.57–48.0 (PS1): spiky yellow hair or ear shards stick out at odd angles.
10. 29.40–29.67: a white drip passes close to the lens.
11. 33.83–33.97: thin white streaks (strands?) across the X-ray section at her chest.
12. 52.43–52.50: her limb sweeps across the lens.
13. 66.90–67.5 "Under": a bright green band along the top edge (the acid from below). Fine, but the corner slab (B14) looks cheap next to it.
14. 1.0–4.2: the opening walk is slow and small in frame (fine for an opening).
15. **Braids 20.35 and 33.7.** clip_check (detailed) measures them: −41.1 mm at 20.35 in the funnel (2 bad steps) and −9.3 mm at 33.7 in the gullet (1 bad step). Neither is visible in the directed or follow sheets at 30 fps: at 20.35 the frame is a smeared close-up of her body; at 33.7 the X-ray coil is too small, and what does show there is B2's lens jump. Fix for the gate, not for the eye.

16. **Tentacles through each other in the stomach** (tent_check: L1 and L2 up to −96 mm on 268 frames, 60.85–69.35; B −45 mm on 20). I did not see it on screen: in the directed cut it falls in A10's X-ray shot and the dark "Under" shot, and the follow lens is cluttered there anyway. Numerically large, so worth fixing before the shots get more readable.

## Tool issues (tools/, not fixed here: report-only round)

* **T1. cam_lens --follow misses wall penetrations** that are plainly visible (A8). It measures to the nearest gullet/stomach wall *vertex*. It should also take the funnel/throat ring and the stomach folds, and use a ray or near-plane test instead of vertex distance.
* **T2. 27.000 renders differently** at the end of window 25.5–27 and the start of window 27–28.5 (detailed X-ray push-in). A probe shows the directed lens position and fov at 27.0 are the same within 1 cm, whether reached from 20, 24.5, 26 or 26.9. So the camera is seek-safe; the difference is in some X-ray/post state that `cine()` resets on re-entry (each window calls it). Worth a look in 15b, but it is not a film problem.
* **T3. motion_sheets exits early.** A multi-window run exited before its last window (69–69.85) both times. Rerun alone (PS1), that window was black, as expected after T_BLACK, but carried a leftover ACT I title from page start.

## Stretches that look fine

* 0–4.2: the opening walk.
* 15.0–15.57: the maw-edge face close-up.
* 21.0–25.2 (directed top-down; clean, just long).
* 25.23–29.3: face close-up, then the X-ray push-in, which reads well.
* 43.0–46.47 in-tube.
* 67.0–69.35: under the acid and the fade.
* Follow: 26.5–51.07 is clean apart from A8's 25.07.

## Gates (v34.2, unchanged build)

All runs on the unchanged v34.2 build.

| gate | detailed | ps1 |
|---|---|---|
| seek_test | **OK** | **OK** |
| clip_check | **3 bad steps (fail)**: funnel −41.1 mm at 20.35 (braid, 2 steps), gullet −9.3 mm at 33.7 (braid, 1 step). Stomach 0. Tentacles: vs her 1.5 mm, vs wall 0.6 mm, 0 steps over 1 mm | **0 bad steps** (ear 35.7 mm *inside* at 19.65; tentacles vs wall 2.0 mm, 0 steps) |
| gut_check | **everything inside** (the round-11 stomach web and the 3 mm pool rim at 56 no longer show) | **everything inside** |
| cam_lens (directed) | **1 flagged frame: 52.85 "Pounding (her face)", body < 0.10 m** (= A6, her forearm at the lens) | the same single frame, 52.85 body |
| cam_lens --follow | "lens clear on every frame" (min body 0.14, tent 0.18, wall 0.12, pool 0.13); **her head out of frame on 187 of 2259 frames**. It **misses** the wall penetrations in A8 (see T1) | (not run) |
| flash_check (0–83.75, 30 fps, 0.75x) | **1 spike: 47.511** "It pulls her down (her face)", −0.064 (= A4's single lobe frame at 47.500). **24 region spikes**, among them 32.386 (A5's flicker), 52.411 / 52.861 (A6), 8.075 (B1's lantern), 14.56 (C2's white forearm), 20.17–20.50 (B10), 66.259 (B7/B14). **2 dark runs**, both scripted: the SNAP 18.95–19.25 and the end 68.98–69.33. The 39.300 black frame (B3) was not flagged (a 0.75x played frame probably steps over it) | (not run) |
| strand_check 19.6–21.5 | 262 frames; 12 snaps, 0 joins; into her: 3 frames > 0, 1 over 3 mm, worst 4.4 mm at 21.42 (throat80); stretch max 3.97 | |
| strand_check 46.5–48 | 120 frames; 2 snaps; into her: 0 frames (worst −1.0 mm); stretch max 3.44 | |
| tent_check surface | feelers 8.5–17.5: worst acceleration at **12.94–12.99 (v2, up to 2142 m/s²)** and **13.24–13.29 (v3, 1510)**, the two known jolts (12.83 is visible, B5; 13.25 is not visible in the directed cut). Nearest point to her 2 mm | |
| tent_check stomach | 51.3–69.35: none into her (min 1 mm). **W through the wall −4 mm on 21 frames.** **L1 and L2 through each other up to −96 mm on 268 frames** (worst 65.96, 68.9; mostly 60.85–69.35, during the rise and under the acid). B −45 mm on 20 frames. Acceleration peaks 60.81 W (waist) 2550 m/s², 61.98 B (wrist) 1740 | |

Not re-run this round: check_names, wave_check, perf (no source change).
