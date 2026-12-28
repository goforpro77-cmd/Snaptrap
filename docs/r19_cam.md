# Round 19: cam19, batch 1 (framing glitches, 19 s to the end)

Toggle: `snaptrap-cam19` (default on; `off` = v40.74 lenses, still_ab 0.000%). Only `src/14_camera.js`. Nothing shortened, nothing replaced, no shot re-timed.

How found: `jump_probe` (scratch tool) stepped the film lens continuously at 20 fps over 19-96 s and logged the lens per frame; a jump is a
lens move > 0.06 m or > 3.5 deg in one frame inside a shot.

| shot (time on v40.74, ps1) | before | fix | after |
|-|-|-|-|
| Her face, under it (71.85-73.05) | round X-ray porthole, spewer heads tiny at its top; side flip at 72.20: lens 0.32 m / 14 deg in one frame | side latched for the shot; lens 1.2 m, aimed up between her head and the spewer mouths and across toward the chamber's middle; the cut is a flat section (as the chamber's other X-ray shots), not a cone | 0.08 m max step; spewer head big over her |
| It hangs over her (side) (73.55-75.0) | the two-sided face lens blended across her as the clamps changed: 1.5 m sweep in 0.3 s (0.39 m/frame), a bright close-up in the middle of the shot | side latched (sprFaceLens) + eased 0.22 s | 0.017 m max step |
| The ring hits (her face) (77.47-77.95) | 0.10 m / 4.6 deg at its end (head-tracking) | eased 0.14 s | 0.05 m |
| Spat back (her face) (79.7-80.85) | 0.15 m / 13 deg at 80.2 (side) and a fast pull 80.5-80.65 | side latched, eased 0.4 s | side jump gone; the 80.5 pull is softened but still there (her head whips; see open items) |
| The surface closes (from above) (83.35-84.7) | whip to her hand in the shot's last 0.4 s (the cut to "Under" comes before the hand clears) | a slow drift toward her hand over the shot's second half (weight 0.3, not 0.65); eased 0.2 s | 2.6 deg max step (was 5.3) |
| Under (84.7-86.2) | 4 deg/frame shake (head-tracking) | eased 0.22 s | 1.1 deg |

Clips (before | after, 30 fps, real speed, film lens, ps1): `docs/img/r19/cam/0N_*_before_after.mp4`.

Compatibility: the latch keys are per shot name, so clamp18's longer "The folds (section)" and ev19's added shot don't interact. If ev19's new
shot uses `sprFaceLens`, it gets the side latch automatically; add its name to `CAM19_EASE` for easing.

Open (next batches): "The drop" 61.45 tilts 17 deg/frame following her fall; "The ring on her waist (section)", "The second mouth (section, wide)"
and "It lets her go (wide)" have her head out of frame (head in frame 0-11% of the shot); peristalsis waves staging check.

## Batch 2 (qa19's list)

| item | shot (time) | fix | clip |
|-|-|-|-|
| #5 the release hidden | The ring on her waist (section) 57.4, The second mouth (section, wide) 59.1, It lets her go (wide) 60.4 | the section also cuts the chamber's near wall (plane 0.6 m lower, reach 2.4 m), and the lens is framed from what must be in the shot: her head, hips, feet, the ring and the pool under her (c19Wide, eased 0.35 s, 1.6-4.4 m). Her whole body hangs from the ring over the pool | `06_release_wides_before_after.mp4` |
| #8 face shots | Pounding (her face) 62.5 | three-quarter front, 40 deg, 0.8 m (sprFaceLens, side latched, eased): her face and her fists on the wall, not her back | `07_pounding_face_before_after.mp4` |
| #8 | Die, just die 65.2, Bones 66.7 | **not fixed**: she faces the wall ~0.5 m off; every lens tried (18-80 deg, 0.6-1.05 m) gets clamped round behind her head. Needs lab18's head turn (or an X-ray beat-in) | - |
| #13 whip push-in at 74.1 | It hangs over her (side) | fixed in batch 1 (the side sweep) | `02_*` |

Gates: still_ab off vs dev (ps1) 57.8 59.4 60.9 62.9 65.8 72.5: 0.000%. seek_test ps1 OK, detailed OK.

## Batch 3 (on v40.77: times from here are ~1.5 s later than batch 1's)

| item | shot (time) | fix | clip |
|-|-|-|-|
| qa19 #6 cutaways with no wall | Shoved on (cutaway) 26.3-28.6, The coil (from its heart) 36.3-38.4 | the cone (which opened so wide she floated in empty earth, and started on ~1 s of shut tube) is now the lengthwise section the other gullet sections use, through the tube's axis at her, open from the first frame: the wall's thickness presses on her from both sides | `08_shoved_on_cutaway`, `09_coil_cutaway` |
| 80.5 pull (now 82.0-82.3) | Spat back (her face) | sprFaceLens follows her face's line slowly (0.5 s ease of the direction) instead of every head whip; applies to every cam19-keyed sprFaceLens shot | `11_spat_back_face_v77` (0.144 -> 0.066 m/frame) |
| 61.45 tilt (now 62.95) | The drop | tried easing the aim (0.1-0.15 s): it lets her head drop out of the frame's bottom for 2-3 frames, worse than the tilt. Left as is: the tilt follows a 0.3 s fall; lengthening the fall (qa19 #11) is lab18's | - |

Gates: still_ab off vs v40.77 (ps1) 27.0 37.2 59.0 63.0 81.8 85.0: 0.000%. seek_test ps1 OK, detailed OK.

## Batch 4: the three wave sections (qa19 #12)

"The wave (section)" 32.5-35.8, "The folds (section)" 39.0-43.9 (clamp18's longer one), "The ring rolls down her (gullet section)" 47.5-51.6
(peri gullet, X-ray, toggle on): each follows its wave down her body (PERI_TC: the wave's middle on her hips, head to feet over -1.1 .. +1.56 s)
with the aim sliding a little onto the wave and a push-in on the crush (1.6 -> 1.35, 1.7 -> 1.45, 1.55 -> 1.3 m), each from its own height
(level with her; from well above; on the tube's line). Eased 0.3 s. The cut is unchanged. A modest variation, not a re-stage: the difference
reads in motion more than in stills. The ring section's feet sit at the frame's right edge before and after. Clips `12_wave_section`,
`13_folds_section`, `14_ring_rolls_section`.

Gates: still_ab off vs v40.77 (ps1) 33.6 41.4 50.2: 0.000%. seek_test ps1 OK, detailed OK.

## Batch 5 (on v40.87; qa19 v86 list)

| item | shot (time on v40.87) | fix | clip |
|-|-|-|-|
| #20 loose wall and holes | Shoved on 26.25, The wave 32.5, The coil 36.25 (and the other two wave sections) | the cutaways' cut follows her own body (head to feet), 0.58 m round it and 0.15 m past her ends: only the stretch of tube she is in; the wave sections' cut 0.6 m round, not 0.75. The coil's next loops are left whole; the triangular hole in "The wave" is gone. The tube past her head stays whole in "The coil" | `15_coil_cut_v87`, `18_shoved_wave_cut_v87` |
| #21 cut in two | The lip on her waist (from the side) 57.1 | the lip is cut by the section like the rest (no longer drawn whole through it): her hips and legs read gripped in it, no flat slab | `16_lip_on_waist` |
| #14 tentacle slabs | At the surface (her face) 83.94 | lens 0.25 m higher, looking down over the W coil: the slabs leave the foreground | `17_at_the_surface` |
| #8 Bones | Bones (her face) 68.2 | **not changed**. Lens 0.2 m up or 0.22 m down: her raised machete arm still hides her face (the lens barely moves under the chamber clamp). A three-quarter face lens shows her face but orbits from her back to a close-up and out within ~1 s as she turns: worse. Needs her arm lowered or her turn earlier in the shot (lab18) | - |

Gates: still_ab off vs v40.87 off (ps1) 28.0 33.3 37.5 58.2 68.8 84.4: 0.000% (note: v40.87 contains cam19 batches 3-4, so compare with the toggle off on both). seek_test ps1 OK, detailed OK.

## Batch 5b (urgent, qa19 #23)

"At the surface (her face)" (83.94) opened on 2-3 frames of blank wall and purple sky after the cut (a flash). Cause: batch 5's 0.25 m lift
(#14) put the lens inside the drawn wall from the cut's first frame, until the wall's give-way caught up. Clamping the lifted lens inside
gutSafe's clenched bound still flashed (the drawn wall there is closer in). The lift is removed: the shot is dev's lens again (verified frame
by frame at 60 fps, 83.88-84.08: `19_at_the_surface_cut_60fps.mp4`, no flash). #14 (the tentacle slabs in that shot) is open again.

Gates: still_ab off vs HEAD-without-this (off) 73.5 84.0 84.4: 0.000%. seek_test ps1 OK.

## Batch 5c (qa19 #25)

"Her face, under it" (73.3): the everters' flesh takes the X-ray cut (12dz xrHooks SPHD.MATS), so S1's head, on the lens side of the
section, was cut to a hollow pink cup. Fix in 14_camera only: under cam19 the SPHD materials get 15b's per-material "draw whole" uniform
(userData.xrOff, as bulbMat's `whole`), switched on only while that shot is on screen (shotBase). The section plane also now sits just
inside the near wall (it was 0.3 m off her face; at this time the wall is that close anyway). S1's head is whole, dark and glossy.
Clip `20_her_face_under_it_everter_whole_before_after.mp4`.

Gates: still_ab off vs HEAD (off) 73.5 82.8: 0.000%; on vs HEAD (on) at 75.5 77.0 82.8 (other everter / X-ray shots): 0.000%. seek_test ps1 OK.

## Batch 6: the two everter beats (v40.90, evbeat + evseq on, 76.5-113 s)

Lens probe at 20 fps over 76.4-113.2 s: every shot steady (< 0.05 m, < 1.6 deg a frame) but the two face shots. Sheet of one still per
new shot: `v90_everter_beats_sheet.jpg`.

| shot (v40.90) | before | fix | clip |
|-|-|-|-|
| Her face: it is in here with her 81.18 | the face lens orbited with her look-round, 6 deg / 0.09 m a frame (81.55-81.85) | its face-line ease 1.1 s (CAM19_FTAU; default 0.5) | `21_face_in_here` (3.5 deg max) |
| Her face: it unrolls at her 96.98 | 7.7 deg / 0.12 m a frame (97.4-97.75) | the same, plus eased 0.25 s | `22_face_unrolls` (3.3 deg max) |
| It rears over her 101.38 | her head out of frame the whole shot (a sliver in the bottom corner) | the aim turned toward her head just as far as keeps it inside the bars (c19KeepHead), eased 0.3 s | `23_rears_over_her` (head in frame 100%) |

Notes for acid18: "The second one (close)" (105.7) frames her head under the stalk, so her disgust is half hidden; "It comes at her" is being
fixed by acid18 (lens inside her). Gates: still_ab off vs v40.90-head build (off) 81.6 97.5 102.7: 0.000%; on vs it at 79.0 100.0: 0.000%
(before batch 6's rears change). seek_test ps1 OK, detailed OK.

## Batch 7 (dev v40.97; qa20 #11 / qa19 #43, qa19 #33)

| Shot | Before | After |
|---|---|---|
| Under 122.70 | the lens opened 0.7 cm under the pool's surface and the rising acid crossed it by 122.73: the surface mesh edge-on through the lens (a jagged dark band) for 3 steps | the lens kept 10 cm under the surface from the first frame (a soft min after the ease, so there is no kink when the rising acid lets it go); the first frame shows the underside of the acid, smooth, over her face. Probe: lens 0.100 m under the surface at 122.70-122.80, steady (<0.012 m a frame). Clip `24_under_lens_out_of_surface_before_after.mp4` |
| Her face, under it 73.3 | since 5c a dark brown line (the acid tube, drawn whole through the cut) hung near the lens and swept across her | only the everters' flesh, acid and mucus are drawn whole; the acid tube and film take the cut again. The everters stay whole (#25 holds). Clip `25_her_face_under_it_no_band_before_after.mp4` |

Gates: still_ab off vs a v40.97-head build (off) at 45.3 73.9 98.0 122.72 123.5: 0.000%; on vs it at 60.0 98.0: 0.000%. seek_test default, ps1 and detailed: OK.

## Batch 8 (qa20 #20 jolt cuts, qa19 #41 "At the surface (her face)")

| Shot | Before | After |
|---|---|---|
| It lets up > The slam 45.00; The slam > The choke 45.70; The last squeeze > Her face: the second mouth 52.20; > It pulls her down 52.73 | hard cuts down the gullet with the lens 6-24 cm and 6-13 deg off the last: the same framing twice, a jump cut (45.70: the same axis, pushed in) | short glides into the next framing (0.4 s; 0.45 s into the choke), ending on the cut's frame. The cut times and every shot's length are unchanged. Probe at 60 fps: no step over 0.055 m or 1 deg a frame. Clips `26_gullet_glides_45s_before_after.mp4`, `27_gullet_glides_52s_before_after.mp4` |
| It toys > Her face: it is choosing 71.80 | listed by qa20 (11 cm, 15 deg) | left: it reframes her (wide, side on > close on her head) and reads as a cut |
| At the surface (her face) 120.45 | the lens under her chest looked up at her chin and shirt as she tips her head back for the last breath | the shot opens on its old lens, aimed at her head, and over 0.5 s rises onto a face lens 0.7 m out and 0.35 m up (sprFaceLens, eased 0.2 s): from 120.7 her face, gasping, fills the frame. The face lens straight from the cut opened behind a slab of wall (as #23's lift), hence the rise. Head in frame 100%, under 3 deg a frame. Clip `28_at_the_surface_her_face_before_after.mp4` |

Not mine, flagged: the first 2 frames of "At the surface (her face)" (120.45-120.47, detailed models) show a fold of the wall and the purple sky across the
right half, with cam19 off too: the cage parting round the new lens (12a fix18) is late at this cut. qa20 saw no flash on PS1.

Gates: still_ab off vs a v40.97-head build (off) at 44.8 44.9 45.5 52.0 52.1 52.6 120.47 120.8 121.2: 0.000%. seek_test ps1 and detailed: OK.

## Batch 9 ("The second one (close)", "Her face: it unrolls at her" after face20)

| Shot | Before | After |
|---|---|---|
| The second one (close) 104.08 | behind her shoulder: the back of her head for the whole shot as the second everter comes down on her | the lens orbits 25 deg round her head toward her face (about the vertical; the side kept for the shot; kept in the chamber and off her). Her face, in alarm, reads at 104.1-105.0, beside its mouth at 105.8 and again at 107.1; the mouth passes over her head at 105.2 and 106.5, which is the beat. Under 1.8 deg a frame, head in 100%. Clip `29_second_one_close_orbit_before_after.mp4` |
| Her face: it unrolls at her 96.98 | face20's new lens (f20UnrollLens) calls sprFaceLens, so cam19's side latch and slow face line took it over: the side chosen at the cut was clamped into her shoulder at 97.9-98.3 (a lens inside flesh) | cam19 leaves this shot to face20's lens (CAM19_RAW, only while face20 is on): frame for frame identical to cam19 off |

For face20: with its lens, 97.0-97.5 still shows the back of her head and her shoulder at ~0.3 m, then the lens swings to her front at ~97.6.

Gates: still_ab off vs a v40.97-head build (off) at 97.4 104.5 106.0 120.6: 0.000%; the 96.6-98.6 clip on vs off: identical. seek_test ps1 and detailed: OK.

## Batch 10 (dev v41.02; qa20 #11 again)

qa20's v40.99 / v41.00 reports of "Under" sinking through the surface were on builds without batch 7 (`function c19Sub` first appears in
versions/snaptrap-v41.01.html). On v41.02 the surface also carries vertex ripples (her struggle under it, splash and bubble rings, 12a), up to
~6 cm over poolYAt near the lens, and wear20's dim amber underside. The margin is now 15 cm under poolYAt (soft min, after the ease).
Measured against the pool mesh's actual vertex heights within 0.35 m of the lens, every frame of the shot at 60 fps: clearance 0.18 m at
worst (ps1), 0.21 m (detailed); first frame 0.20 / 0.21 m. Lens steady (< 0.018 m, < 0.9 deg a frame). Clips (both models)
`30_under_clear_of_real_surface_detailed_before_after.mp4`, `30_under_clear_of_real_surface_ps1_before_after.mp4`.

For end20: in the first ~0.6 s of "Under" her head is still at the surface, so from below her face is up in the amber ceiling.

Gates: still_ab off vs a v41.02-head build (off) at 60.0 127.65 128.5: 0.000%. seek_test ps1 and detailed: OK.

## Batch 11 (dev v41.02; face shots that showed no face)

Rule (parent / qa20): a shot named for her face holds her face at 15%+ of the frame's height, lit, for most of it. With the X-ray on, the
same slots (name, start, blend: nothing replaced or re-timed) take X-ray face lenses (c19FaceSects, applied over stagedShots):

| Shot | Before | After |
|---|---|---|
| Clawing back up (her face) 33.44 | down the tube onto the top and back of her head | she lies along the tube on her back, face up: a lens 0.78 m above her face (her head's line, mostly square to the tube, eased 0.5 s), up the frame along her body to her head, through a plane cut of the tube at her head facing the lens (0.6 x 0.5 m). Her face ~20% of the height, front on. Clip `31_clawing_back_up_face_before_after.mp4` |
| Forced through (her face) 36.98 | a dot 1.6 m down the tube (her arms overhead keep the tube lens back) | the same at 0.75 m: her face ~25% of the height for all but the last 0.05 s (her head drops). Clip `32_forced_through_face_before_after.mp4` |
| The last squeeze (her face) 56.50 | the dark crown of her head | the same, the cut reaching 1.1 m round her (at the cardia the stomach's bulk stands by the tube and buried the lens): her face from 56.8 to the end (the first 0.3 s she looks down). Clip `33_last_squeeze_face_before_after.mp4` |
| Her face: it is choosing 76.70 | her hand and the machete's handle over her face: she faces the near wall, every face lens was clamped round behind her (tried 15-55 deg, lifts -0.1 .. 0.35: all from behind) | the X-ray face lens of "Her face, under it" (c19FaceXr: beyond the wall, 34 deg off her face's line, through a plane cut of the near wall): front on, her face ~17% of the height; her hand comes up to her face as she shrinks back (pose). The other side lands outside the chamber's cut. Clip `34_it_is_choosing_face_before_after.mp4` |

All steady (< 0.045 m, < 0.8 deg a frame), head in frame 100%. Without the X-ray (snaptrap-xray off) they play exactly as before (still_ab 0.000%).

Gates: still_ab off vs a v41.02-head build (off) at 33.7 37.2 56.8 77.0: 0.000%; X-ray off, on vs base at 33.7 37.2 56.8: 0.000%. seek_test ps1 and detailed: OK.

## Batch 12 (dev v41.03: the direct hit; "Die, just die")

| Shot | Before | After |
|---|---|---|
| It spews by her 113.28 (A fires at 113.88) | A's head in the dim top-left corner, 30 deg off the frame's middle; she ducks to the bottom edge | with spew21's fluid on: the lens pulled back 0.35 m and aimed between A's mouth and her head (2:1 toward her, 0.1 m low), eased 0.3 s: mouth, the gout across the gap and her (ducked) in frame |
| ADDED: It eats at her (close) 114.38-115.28 (0.5 s after the gout lands, 0.9 s) | (none) | close on her left shoulder and upper arm from behind-left, 0.55 m, a little under the shoulder, aimed 42% of the way to her head: the acid sheeting down her sleeve and arm, her face at the top edge; never on her chest. Then "It spews by her" again on its own lens for B's spew (115.28). Nothing re-timed. Clip `36_direct_hit_fire_and_close_before_after.mp4` |
| Die, just die (her face) 72.58 | her forearm over her face (she faces the near wall, every face lens clamped round behind her) | the X-ray face lens (c19FaceXr) through the near wall, following her face's line (1.2 s) and head (0.45 s) slowly as she thrashes: three-quarter, profile, then front on; < 0.026 m, 1.2 deg a frame. Clip `35_die_just_die_face_xray_before_after.mp4` |
| Bones (her face) | | tried the same: the cut missed the wall slab over her head and then her face turns from it: left as it was (a back view, as the parent allows) |

c19FaceXr's ease and side latch are now keyed per shot (Bones glided on from Die's lens); "Her face, under it" is unchanged (still_ab on vs base 0.000% at 79.5 80.2).

Gates: still_ab off vs a v41.03-head build (off) at 72.8 74.5 79.5 113.6 114.6: 0.000%; X-ray and spew21 off, on vs base at 72.8 74.5 114.6: 0.000%. seek_test ps1 and detailed: OK. Lens probe: It spews by her < 0.010 m a frame, It eats at her < 0.001 m.

## Batch 13 (qa19 #52 "The roof lets go", #41 "At the surface (her face)")

| Shot | Before | After |
|---|---|---|
| The roof lets go 115.73 | she ducks to the frame's bottom edge (end20's duck and press) and the deluge lands out of picture | aimed between S4's mouth and her head (3:2 toward her, 0.12 m low), pulled back 0.3 m and dropped 0.08 m, eased 0.3 s: the bulb's mouth, the falling mass and her ducked under her forearms in frame for the whole flow, both models. Clips `37_roof_lets_go_{detailed,ps1}_before_after.mp4` |
| At the surface (her face) 127.74 | the first 0.3 s on her chin (the rise onto the face lens took 0.5 s) | the rise 0.22 s: her face reads from ~0.2 s into the 0.9 s shot. Faster opened behind the wall slab (batch 8). Clip `38_at_the_surface_shorter_rise_before_after.mp4` |

Gates: still_ab off vs a v41.03-head build (off) at 116.5 127.9: 0.000%. seek_test ps1 and detailed: OK.

## Batch 14 (merged dev v41.06: the parent's three blocking shots and the seek fault)

| Shot | Before | After |
|---|---|---|
| It eats at her (close) (opt-in, snaptrap-cam19-eat = on) | ~0.3 m from her, under and in front of her torso: spew21's thrown sheet across two thirds of the frame | behind her LEFT shoulder, 1 m back from it (away from A's mouth) and 0.22 m up, looking past it up the stream: A's mouth and neck upper frame, the thin amber stream falling onto her crossed forearms, her pitted upper arm and shoulder in the foreground; from +0.75 s after the gout lands (the sheet has fallen) to B's spew. Clips `39_eats_at_her_close_behind_her_shoulder_{detailed,ps1}_before_after.mp4` (on: the cut-in key on) |
| The roof lets go | (b13) the lens 0.08 m low: the landing mass a block at the frame's foot at ~116.9 | the lens 0.15 m up: the bulb at the top, her ducked figure in the middle, the landing in frame, both models. Clips `40_roof_lets_go_she_under_it_*` |
| Spat back (her face) 125.00 | a sprayer's head across the lens for 5 frames (qa19 #54); by director stepTo at 125.5 an empty wall (the lens on the far side) | opens with the lens at 60% of its distance from her (inside the sprayer's reach) and dollies out to its framing by 0.35 s: her face from the first frame. Clips `41_spat_back_face_open_*` |

The seek fault: cam19's eases and side latches were fed by look-ahead lens calls (mob20's staging, the clear-staging filter) at other times, made before her pose is set for them (her head's forward the default (0,0,1)): after a seek, the first real frame eased onto that false face line (the empty frame at 125.5). Every cam19 ease and latch now runs only on the scene's own time (c19Ease, c19Latch); a seek starts them fresh. "The everter (close)" ~122.0 by seek (an empty red frame) is NOT a lens fault: the frames 121.99-122.02 render empty after a seek whatever the lens (three different lenses gave the same picture; cam19 off and v41.03 the same), and play renders them correctly: flagged for acid18/the parent.

Gates: still_ab off vs a v41.06-head build (off) at 72.8 114.9 116.9 121.0 125.05 125.5 127.9: 0.000%. seek_test ps1 and detailed: OK.

## Batch 15 (v41.06: face20's batch 15 table: the failing face shots in the tube; "The ring hits")

| Shot | Before | After |
|---|---|---|
| Stuck in the throat (her face) 27.13 | her face turned from the lens (0.26 to -0.26) | the X-ray face section (as batch 11): her face to the lens the whole 0.6 s, arms up. Clips `42_*` |
| The side chamber (her face) 44.34 | the back of her head | the face section (cut reach 0.9 m): her face, three-quarter, the whole shot. Clips `43_*` |
| The choke (her face) 51.60 | marginal, half turned | the face section: her face, eyes and mouth, the whole shot. Clips `44_*` |
| Her face: the second mouth 58.10 | the top of her head | the face section (reach 1.1 m): front on, the whole shot. Clips `45_*` |
| It pulls her down (her face) 58.63 | -0.13 | the face section: her face until ~58.8, then her forearms cross over it and her head bows down the tube (her pose; a lens from below sees only the forearms): told face20 |
| The ring hits (her face) | 0.45 s | 0.6 s: it opens 0.15 s sooner, on her face before the ring strikes, out of "The walls close in" (0.74 s, now 0.59); "Spat back (wide)" untouched. Clips `46_*` |

With X-ray off these shots are as before (still_ab on vs base, X-ray off, at 27.4 44.6 51.8 58.3: 0.000%).

Gates: still_ab off vs a v41.06-head build (off) at 27.4 44.6 51.8 58.3 59.0 122.7: 0.000%. seek_test ps1 and detailed: OK.

## Batch 16 (v41.06: face20's table, the marginal face shots)

| Shot | Before | After |
|---|---|---|
| Under the lip (her face) 21.48 | a profile | the lens 30 deg round her head toward her face (side latched, eased 0.25 s): three-quarter on her face. Clips `47_*` |
| She might get out (her face) 65.62 | a whole-body section: the top of her head to the lens as she looks down | the X-ray face section (reach 1.1 m): her face front on. Clips `48_*` |
| Sliding out (her face) 67.05 | the same | the face section: her face front on, arms up. Clips `49_*` |

"Her face: the ring closes" (31.55): her face reads, front on, down the tube (smaller than 15% only in its first frames): left. With X-ray off these are as before, but for "Under the lip".

Gates: still_ab off vs a v41.06-head build (off) at 21.6 21.95 65.8 66.2 67.3 113.2: 0.000%; X-ray off, on vs base, 65.8 67.3: 0.000%. seek_test ps1 and detailed: OK. Lens probe: < 0.03 m, 2.9 deg a frame.

## Batch 17 (v41.06: qa20 Q52 legs kick; the escape endings E3, E5)

| Shot | Before | After |
|---|---|---|
| From below: her legs kick 29.23 (X-ray) | the collar's own section lens and aim (her chest and head): the same picture as "The collar (section)", her legs below the frame | its own lens: the same side of the cut, moved down her by as much as the aim drops, aimed 55% of the way from her knees to her boots: her shins and boots in the cut tube fill the frame (the kick itself is small: told the parent/open21). Clips `50_*` |
| E3, clawed, pressed late (21.0) | for 2.3 s the lens left the throat for the pit's rim: a wall, a slab, then only her tail | a cut 0.1 s after the escape to her from the side, 1.6 m out, 1.2 m back and 1.3 m up (over the bedroll and stones), eased 0.25 s, held as she claws out; the ending's rise from +5 s as before. Clip `51_escape_clawed_late_E3_detailed_before_after.mp4` |
| E5, escaped | the last picture before the card a fern leaf across the lower half, her small behind it | a cut at +2.0 s to her from behind, 2 m back along her run (from her hip's motion) and 1.3 m up, aimed ahead of her: she runs clear into the trees, the ferns at the frame's edges, to the card (pressed at 13.0 and 16.6). Clip `52_escape_escaped_E5_detailed_before_after.mp4` |

Gates: still_ab off vs a v41.06-head build (off) at 29.5 30.3 21.6 65.8: 0.000%; X-ray off, on vs base, 29.5 30.3: 0.000%. seek_test ps1 and detailed: OK. The escape branches can't be compared by pixels (two runs of the same build differ: the escape is not frame-exact under stepTo); both changes are inside `if (CAM19 ...)`.

## Batch 18 (v41.07: "The roof lets go" with acid18's reared S4)

acid18 now rears S4 0.7-0.8 m over her before the deluge: the bulb left the frame's top. The lens is now framed from what must be in it: S4's mouth (+0.12 m) to her hips, aimed at their middle, at the distance that fits that span in the frame (inside the bars), along the shot's own direction, 0.1 m low, eased 0.3 s: S4's mouth at the top, the whole falling mass, her ducked figure whole at the bottom, both models. Clips `53_roof_lets_go_reared_{detailed,ps1}_before_after.mp4`.

Gates: still_ab off vs a v41.07-head build (off) at 116.5 117.1: 0.000%. seek_test ps1 and detailed: OK.

## Batch 19 ("Bones (her face)" on her face's side)

The parent did not allow the back view. With lab18's head direction (her head's +z, chin up ~24 deg): the lens out along her face's line, 0.85 m, 0.15 m to her right (away from the arm gripping the machete) and 0.08 m under her eyes, aimed at her head; her face's line eased 0.6 s, the lens and aim 0.3 s. Her face front on and lit, mouth open, the grip below her chin, from the first frame to the last, both models; < 0.013 m, 0.9 deg a frame. Clips `54_bones_face_side_{detailed,ps1}_before_after.mp4`.

Gates: still_ab off vs a v41.07-head build (off) at 74.4 74.9: 0.000%. seek_test ps1 and detailed: OK.

## Batch 20 ("It twitches (her face)", 9.75)

face20's table: her whole figure at 1.7 m. The shot's own line, in to 0.95 m from her head, aimed at her face (eased 0.25 s; the 0.45 s glide from "The poke" kept): her head and shoulders, three-quarter, as she looks down at what she holds, the trees behind, both models; < 0.02 m, 0.8 deg a frame. Clips `55_it_twitches_her_face_{detailed,ps1}_before_after.mp4`.

Gates: still_ab off vs a v41.07-head build (off) at 9.9 10.3: 0.000%. seek_test ps1 and detailed: OK.

## Batch 21 (v41.08: the throat ring's lip: the lens never passes through it)

Measured every frame 23.1-32.2 against throatRing's plane: "Dragged down (one take)" stays 1.6-1.9 m above the ring at 24.8-25.3 (the "follow 25.07-25.30" in sph18's note is the free follow camera, not the film). The film lens passed the lip only in "The squeeze (behind her)" (2-13 cm over the plane, 10 cm off its axis, crossing at 31.533) and "Her face: the ring closes" (crossing at 31.567 and 31.617). Both now keep the lens 0.22 m below the plane: the lens reaches the far side only on the cuts at 30.733 and 31.133, never through the lip, so sph18's ring can stay shut on her. "The squeeze" still shows her below the ring (a little nearer). Clips `56_throat_ring_lens_stays_off_the_lip_{detailed,ps1}_before_after.mp4`.

Tried and left out: a waterline cutaway in "The acid rises (cross-section)". Neither a level lens at the waterline (the surface edge-on is a line) nor one 0.35 m over it near her (her body over a dark pool) shows a climbing waterline: the pool surface has no line where it meets the wall or her yet. It wants spew21's wet band (not built yet); the lens will be made when it lands.

Gates: still_ab off vs a v41.08-head build (off) at 31.3 31.9: 0.000%. seek_test ps1 and detailed: OK.
