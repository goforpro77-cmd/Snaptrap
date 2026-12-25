# Round 20, open20: the first act (0-28 s)

Base: v40.90 (`claude/scene-rebuild-physics-animation-d9fr0t` at 3126c36). Reviewed as real-speed film-lens clips
(`tools/open_clip.js`, 30 fps, 0.75x play speed with the film's own slow motion; every frame stamped with its true scene time),
then as contact sheets from the same frames (`tools/open_sheet.py`). Sheets of the whole act: `docs/img/r20/open/base_ps1_*.jpg`.

Status of this list: PS1 reviewed frame by frame. Detailed model, the second angle and the measured checks (joint snaps, clipping,
foot slide) are still rendering; rows marked (to measure) are suspicions from the sheets, not yet confirmed numbers.

## Ranked issues

| # | t (s) | Shot | What is wrong | Still | Plan |
|---|---|---|---|---|---|
| 1 | 11.1-11.3 | Trip (low, looking up) | She turns green: her whole body and face go olive / teal for the slow-motion trip. Reads as a colour bug, and it is close to the banned lime. | issues_a_ps1.jpg (11.20, 11.26) | Find the light or grade that does it and keep her in her own colours. |
| 2 | 13.25-13.45 | blend into "Wide: toward the lip" | The lens travels through the feelers and her pack: for about 0.2 s the frame is a feeler and the pack's end filling it. | issues_a_ps1.jpg (13.34) | Route the blend round her (or a hard cut at the same time). |
| 3 | 17.8-18.0 | Under the lip (her face) | The shot opens on the outside of two petals; her face is not in frame for the first 0.2 s. | issues_b_ps1.jpg (17.82) | Start the lens where it can see her. |
| 4 | 4.4-5.7 | The last camp | 1.3 s held on her back and tail from knee height. The camp she is looking at is hidden behind her, her face is never seen, and it lingers on her rear, which the limits forbid. | issues_a_ps1.jpg (5.00) | Lens to her side: her face and the bones both in frame. |
| 5 | 2.6-4.2 | Wide: the clearing | She stands almost frozen for 1.6 s (3.0-3.8 s are near-identical frames). No weight shift, no look round. | base_ps1_00-04.jpg | Idle acting: weight on one hip, head scans the ruins, ears and tail alive, a breath before she walks on. |
| 6 | 21.85-24.8 | The section in the throat | Three seconds where her pose barely changes (22.1-22.5 and 23.9-24.6 near-identical). She is held but not fighting. | base_ps1_22-28.jpg | Struggle: shoulders work, head turns, hands claw, timed to the ring's beats. |
| 7 | 17.5-17.65, 18.8-18.85, 20.18-20.22 | slow-motion hits | A horizontal tear band crosses the frame through her head in each slow-motion hit. Reads as jitter (banned). | issues_b_ps1.jpg (17.53) | Find the source (VHS tracking on impacts); calm it in this act. |
| 8 | 15.6-16.5 | Inside the maw (wide) | The maw's inside is a pale, washed-out pink bowl: flat light, no depth, no wetness. The first sight of the mouth should be the scariest. | issues_b_ps1.jpg (15.91) | Darker throat, wet highlights, a gradient down into the hole. |
| 9 | 7.6-8.0 | The poke (from the hole) | The lantern swings across the lens and hides her for 0.4 s. | base_ps1_04-08.jpg | Lens a little to the side of the lantern arm. |
| 10 | 10.2-12.8 | The feelers come | They are out and on her at once: no creep, no taunt before the first strike. | base_ps1_10-12.jpg | Lengthen: feelers rise at the rim and sway toward her before the first grab (FILM_INSERTS). |
| 11 | 19.3-20.5 | The gulp | The swallow is quick and dry: no heave of the throat, no slack-then-clamp. | base_ps1_19-22.jpg | Anticipation (the throat opens, a held breath), a heavy clamp, wet strands. |
| 12 | 11.35-11.45 | The fall (slow motion) | Her prone pose is hard to read: limbs splayed square, head hidden under the pack. | base_ps1_10-12.jpg | Check from a second angle before touching. |
| 13 | 0-2.4 | Through the ferns | (to measure) foot slide and arm swing on the walk; her steps look alike every 0.2 s. | base_ps1_00-04.jpg | Side-on measurement, then fix what the numbers show. |
| 14 | 16.9 | The fang | The machete crosses the lens as a white blade the width of the frame for 1-2 frames (a flash). | base_ps1_14-17.jpg | Keep the blade's arc off the lens. |

Banned-content check so far: lime (issue 1, close to it), jitter (issue 7), flash (issue 14). No floating dots or spiky walls seen
in 0-28 s on PS1.

## Batch 1 (toggle `snaptrap-open20`, Run setup "Opening polish (round 20)", default on)

| Issue | Fix | Files |
|---|---|---|
| 1 green in "Trip" | For that one shot the teal kicker becomes a warm bounce from the lens's side and below: her fur and her scream read in her own colours. Both ends are cuts. | 16b_vhs80 |
| 2 lens in her path | "Wide: toward the lip" stands 2.4 m to the side of the drag and eases in: a clean profile of her hauled to the petals. | 14_camera |
| 4 "The last camp" | Withdrawn: the shot is restored exactly as it was (lens and 0.5 s blend); existing shots are not replaced. | - |

Gates: seek_test OK on ps1 and detailed. still_ab with the toggle off: 0.000% at 17, 20, 24, 27, 40 s; at 1-14 s it differs by
0.02-1.3%, which is the base build's own run-to-run noise there (base against itself: 0.03-2.0%, the random dust), not the toggle.
Clips (before | after, real speed): `b1_camp_ps1.mp4`, `b1_trip_drag_ps1.mp4`; sheets `b1_*_ab_ps1.jpg` (before over after).

Corrections to the list after measuring:
- Issue 3 is not a fault: "Please (over the lip)" opens on the empty lip and her hand bursts into it 0.15 s later. Left as is.
- Issue 5: she is not frozen, she is slowing to a stop (walk ends at 4.0 s) with a head scan; from that far it does not read. Lower priority.
- Issue 7: the tear bands are the VHS style's scripted tape tears on the bite, the snap and the gulp (16b_vhs80 V80_TEARS). Left.
- New, detailed model only: 15.6-18.8 s the maw's inside is covered in blown-out white patches (worst at 18.6-18.8). Next batch.
- New: joint snaps measured (tools/joint_snap.js): the machete hacks at 1.25 and 2.55 s cross 1 m in 3 frames; a knee snap at 9.49 s
  is off screen in the story cut.

## Batch 2: the maw's inside burned white (detailed model, 15.6-18.8 s)

Cause: the funnel's wet highlight (Phong specular 0x5a3a46, shininess 120) under the pit lights a metre from the wall, plus the pit's
orange glow sitting right beside the lens on the plunge. With `snaptrap-open20` on, the funnel's highlight is 0x0a0708 (16b_vhs80,
VHS style only) and the pit glow is eased down by 62% from the pop to the gulp (12_maw_anim). The flesh keeps its pink streaks and
its wet beads; the white sheets are gone. Clips: `b2_maw_det.mp4`, `b2_maw_ps1.mp4`, sheet `b2_maw_ab_det.jpg` (those were rendered
at the first, weaker setting; `b3_maw_det.jpg` shows the final level).

## Batch 3: the feelers taunt her before the grab (new beat, +3.4 s)

Before: slash at 12.3, a feeler has her wrist at 12.8: half a second, no dread. Now a 3.4 s beat is inserted at 12.75 s
(`OPEN_X`, 01_core; listed in FILM_INSERTS as "open-taunt"; every anchor from T_WRIST on carries the shift, so nothing after it
changes except its time). Own toggle `snaptrap-open-taunt` (Run setup, "Feelers taunt her before the grab", default on; needs
`snaptrap-open20` on and the bold feelers).

- Feelers (13a): the wrist feeler and the waist feeler rise out of the pit behind her, sway, and creep in over her back. The wrist
  feeler stops half a metre from her face, pulls back a hand's width (anticipation), darts at her (a feint, 14.87 s) and withdraws;
  then both gather and strike as before.
- Her (10_pose): on her front, she twists to look back over her shoulder, props on her right arm, breath fast; she flinches from the
  feint and hacks at the feeler with the machete, and misses.
- Face (11c): uneasy, dread, a wince at the feint, a second of defiance on the hack, terror as they gather.
- Camera (14): three new shots: "They rise (past her)" (her face in front, the feelers rising behind her), "It comes for her
  (her face)", "The feint (side)" (three-quarter view, the feelers arched over her).
- Sound (17_game cues): two coil creaks and a swipe; the sound owner may want a proper bed for this beat.

Hooks outside my files: 01_core (OPEN20, OPEN_X, T_TAUNT, anchors + OPEN_X, FILM_INSERTS row), 10_pose (the taunt block),
11c_face (cues, blink times + OPEN_X), 14_camera lines 565/566/577/1078 (literal time windows + OPEN_X), 16b_vhs80, 17_game (cues),
17z_setup (two rows), tools/still_ab.js (`--shiftb`).

Gates for batches 2 and 3 (one build): seek_test OK on ps1 and detailed. still_ab against v40.90 with `snaptrap-open20=off`: ps1
0.000% at 13, 16.4, 17.56, 18.7, 22, 27, 40, 90 s (0.001% at 6, 0.030% at 14; 6.0% at 12.5, where v40.90 against itself gives 7.3%:
the slash's random sparks); detailed 0.000% at 13, 16.4, 17.56, 18.7, 22. Insert check: with the taunt on, the staged shot list at
seven times across the film is the old list plus the three new shots, every later start exactly 3.4 s later (this found and fixed
two literal time windows in 14_camera: the gullet's bold shots and "The nozzle (it spits)"). Poses and lenses at t against t + 3.4
agree to within the idle noise that runs on absolute time (breath, struggle, eased lenses).
Clips: `b3_taunt_before_ps1.mp4`, `b3_taunt_after_ps1.mp4`, `b3_taunt_after_det.mp4`.

Still wrong after batch 3: the feelers read small in the first taunt shot; her hack is hard to read in the three-quarter view; the
beat has only placeholder sound; the gulp (issue 11) and her near-frozen struggle at 21.9-24.8 (now 25.3-28.2) are untouched.

## Batch 4: taller feelers, the hack shown, the machete falls in

- The feelers stand taller in the taunt (the wrist feeler starts 1.2 m over her head, the waist feeler 1.55 m up and nearer), and
  "They rise (past her)" is lower and closer, tilting up at them.
- New shot "The hack (it misses)" (from the feint + 0.1 s to the grab): over her shoulder from above, her whole body, the blade
  going up at the feeler over her back, the feeler swaying out of reach. Added inside the taunt beat; no old shot touched.
- qa20 #14, the machete: its physics track came to rest on the lip and it was simply in the stomach later. With
  `snaptrap-open20` on, when her grip pops it hops, tips in over the lip and drops down the funnel, turning; it passes her waist
  in the existing plunge shot about half a second after the pop (13_vines macheteAt). Below the funnel the stomach's own code has it,
  as before. No shot was added for it: it is on screen in the shot that was already there.

Gates for batch 4: seek_test OK on ps1 and detailed. still_ab with `snaptrap-open20=off` against the merged build before this
batch (ps1): 0.000% at 16.2, 16.6, 22, 40, 70 s; 0.002% at 6; 3.3% at 13 and 2.7% at 15.8, where that build against itself gives
1.3% at both (random sparks at the slash and the pop). With only `snaptrap-open-taunt=off`: 0.000% at 16.4, 22, 40; 2.7% at 13
(same noise). Clip: `b4_taunt_machete_ps1.mp4` (12.6-20.4 s, the taunt, the grab, the drag and the machete's fall).
Not done: the added over-the-bones face shot at the camp (it needs a second time insert at 5 s, which moves every anchor in the
film; held until the taunt insert has settled in dev); the gulp's wall motion is asked of clamp18.

## Batch 5: her feet through the funnel wall (clip_check 12-24 s)

clip_check found her kicked feet 52 mm through the funnel wall at 18.45 s (and 18.61-18.69 at a finer step), a toe at 20.15 and a
hand 45 mm through at 21.05. herContain's swing-in tests one point per capsule with the capsule's radius, and her boots and hands are
wider than that. With `snaptrap-open20` on it runs a second pass with extra clearance (legs 50 mm; hands 60 mm and arms 20 mm once
her grip has popped). 11b_body_proxy (a hook: `pad` argument on swingIn, one block in herContain).

| clip_check 17.6-21.6 s | before | after |
|---|---|---|
| ps1 | worst -51.8 mm (feet), 11 bad steps | worst -11.4 mm (a hand, one step at 21.05), 3 bad steps (the others 1.3-1.6 mm) |
| detailed | worst -51.0 mm, 15 bad steps (as reported) | feet -3.7 mm; worst -46.3 mm is her elbows on the lip while she hangs, 17.9-18.25 s, 9 steps |

Not fixed: her elbows and forearms sink up to 46 mm into the lip on the detailed model while she hangs from it (17.9-18.25): that is
her arms hooked over soft flesh under IK; when I gave the arms clearance before the pop, PS1 gained new hand pokes of up to 13 mm at 17.95-18.15, so the arm clearance starts after the pop.
The stomach reading at 58.85 with the taunt on (-311 mm, a foot): at a 0.01 s step it is 6 steps between 58.77 and 58.90, and none
with the taunt off. At those steps the same foot is 26-33 mm INSIDE the gullet, so it is in the cardia's neck, which the checker
excuses by a radius test; her kick runs on absolute time, so the taunt's 3.4 s moves which frames land outside that radius. I found
no unshifted anchor (the shot lists match, and my searches for literal scene times and re-summed inserts in src found none there), but this is an inference, not a proof. Note tools/clip_check.js
line 302 has a literal `tt < 22.0` (the funnel is measured only until then): with the taunt on that should be 25.4.
Gates: seek_test OK on ps1 and detailed; still_ab with the toggle off against the previous build (ps1): 0.000% at 15.5, 17, 17.7,
22, 40; 1.3% at 15 (the same figure the build gives against itself at 13 and 15.8; not separately confirmed at 15).

## Batch 6: the taunt's first shot and the hack

- The two feelers start rising 0.85 s earlier (during the slash), so they are in frame from the first frame of "They rise (past
  her)" and stand tall by 13.15 s; that shot tilts up less (less sky).
- The hack is a swing: a quarter-second wind-up with the blade back and her torso turned with it, the cut 0.48 s after the feint,
  and a follow-through across her body with the torso unwinding. The swipe sound cue moved to match.
Gates: seek_test OK on ps1 and detailed. still_ab with `snaptrap-open-taunt=off` against the previous build (ps1): 0.000% at 12.6,
13.2, 16.4, 22, 40; 2.7% at 12 (the slash's sparks; earlier the base gave 7.3% against itself at 12.5; not separately confirmed at 12).
Clip: `b6_taunt_ps1.mp4` (12.2-16.4 s).
Still weak: in the over-the-shoulder shot the blade is small and low in frame and the feelers are over her legs, so the swing does
not read as aimed at the feeler that feinted. It wants the feint's feeler brought round to her machete side, or a closer lens.

## Batch 7: her face over the bones at the camp (added shot, +1.5 s)

A second insert, `CAMP_X` = 1.5 s at T_CAMP = 5.7 s (the end of "The last camp", which is untouched), with its own toggle
`snaptrap-open-camp` (Run setup, default on; needs `snaptrap-open20` on) and its own FILM_INSERTS row "open-camp". The added shot
"The last camp (her face)" is from past the camp, low: the pack, the bones and the skull in the foreground, her standing over
them facing us. Every anchor from T_SEE on carries CAMP_X (01_core; anchors after the taunt carry OPEN_S = OPEN_X + CAMP_X).
She holds still for the beat; she has no new acting in it yet.

NOT added: the 1 s look at the funnel right after T_GULP. Time cannot simply be inserted there: between T_GULP and T_SQUEEZE the
throat's ring works through a counted table of pumps and bites (10_pose PUMP_SEQ, THR_MK indexes, THR_D's nine depths), and about
twenty places hang off T_GULP + a constant. An extra second there adds pumps the tables do not have. It needs the gulp instant and
the throat's start split into two anchors first, which is a careful job of its own.

Gates for batch 7 (after merging dev v40.99): seek_test OK on ps1 and detailed. Insert check: with the camp shot on, the staged
shot list at seven times across the film is the old list plus "The last camp (her face)", every later start exactly 1.5 s later;
poses and lenses at t against t + 1.5 (354 times, 5.8-172 s) differ only by idle noise (hands up to 0.56 m in the struggles, one
eased lens). still_ab with `snaptrap-open20=off` against the merged tree without this batch (ps1): 0.000% at 22 and 40, 0.001% at
13.2, 0.023% at 5.75 (dust).
clip_check 12-40 s, both inserts on: ps1 3 bad steps (a hand -18.8 mm at 19.45 on the lip, a foot -20.5 mm at 22.0, a finger
-8.4 mm at 26.2); detailed 8 bad steps (her arms and hands on the lip while she hangs, 19.3-19.7, worst -48.1 mm; a foot -7.0 mm
at 22.0). Gullet and stomach clean on both. The foot at 22.0 is a new single step: her kick runs on absolute time, so each insert
moves which frames the 0.05 s grid lands on.

## Batch 8: her lines and the lightning on anchors (qa20 #35), the leaf in the feint (#36)

- The opening's 21 subtitle lines (BARKS, 01_core, 0.9-18.72 s) stood on literal seconds, so with the taunt on they played 3.4 s
  early ("My arm, let GO" in the taunt, before the feeler has her arm). Each is now on the anchor of what she reacts to. With no
  insert the 21 start and end times are the old ones (checked numerically, all equal). snd20's line voice follows BARKS.
- The taunt has two short lines of its own: a held breath as they rise (T_TAUNT + 0.8) and "Get BACK-!" on the hack.
- The storm sky's lightning times (16_sky STRIKES, a hook) were literal too: now on T_SEE, T_BURST, T_SLASH, T_POP, T_BITEHIT, T_SNAP.
- "The feint (side)": lens moved (0.25 m nearer the pit side, 0.33 m higher): a clean profile, no leaf across the right of frame.
Gates: seek_test OK on ps1 and detailed. still_ab with `snaptrap-open20=off` against the previous build (ps1): 0.000% at 13, 16,
18.6, 22, 40; 0.001-0.003% at 6 and 9.1; 1.3% at 12.4 (the slash's sparks).

The hack, second pass: NOT fixed, and I now know why it reads badly. Twisted round on her elbow, her machete arm is the one
under her, so the swing goes forward along the ground, not up at the feeler; the arm that rises is her empty one. Mirroring the
twist did not cure it (tried, reverted). It needs the beat re-posed: she rolls onto her back or up on her knees so the blade arm
is free, with the lenses restaged to match.
