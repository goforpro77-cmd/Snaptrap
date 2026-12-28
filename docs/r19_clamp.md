# Round 19, clamp18: the gullet

## Batch 1

**Proposal A (approved): the folds section starts 1.5 s earlier, and the film is 1.5 s longer.**
- `PERI_FX` (01_core): 1.5 s inserted after the duct's 5th beat, into `T_FOLDS` and everything after it. Peri only. localStorage
  `snaptrap-peri-folds` is "early" (default) or "classic" (v40.74's timing). The setting is in the page's Throat and gullet section.
- "The folds (section)" keeps its start at 39.04 and now runs to 43.90 (it was 39.04–42.40). The third wave (10_pose `PERI_TC[2]`) lands
  on her 1.5 s later in it, so the section opens on the held tube and then shows the whole crush and release. Every later shot is 1.5 s
  later. Nothing is shorter.
- Peri's film is now 6.0 s longer than wrack / bold / classic (it was 4.5 s).

**Audit, in motion (film lens 24–52, and orbit lenses from above-ahead and below-behind, real speed), ranked:**
1. The section cut read as a flat pink cut-out: one shade, no form, no weight, no wet. This is most of the gullet's screen time (the wave,
   the folds, the ring rolls down her, the coil). **Fixed in this batch** (below).
2. 46–51 ("Dragged away", "The ring rolls down her"): the tube stands wide open above her, so the squeeze stops reading just before the cardia.
   Next batch.
3. Around 30.5 (the duct): the wall hangs off her bent legs. Next batch.
4. The lining from inside (the tunnel shots) is low on sheen for a wet organ. Next batch.

**The wet, lit section flesh** (15b `xrCapMatW`, gullet only; peri + clamp; localStorage `snaptrap-gul-look` is "wet" (default) or "flat"):
- The cut flesh is shaded from the shell's own normals under a soft key from over the lens (half-Lambert), so the necks, swells and folds model.
- Folds go into deep shadow, and a broad slick sheen sits on top. The sheen is broad so that it never twinkles on the moving wall.
- The flesh is darker and redder deep inside the cut, with a faint raw edge where the knife went through.
- The walls and her do not move: wrack_check is unchanged.

**Gates**
- still_ab vs v40.74 with both toggles off, at 20, 30, 34, 40, 42, 45, 50, 60, 75 and 90: 0.000%. Wrack, bold and classic at 30, 34, 40, 41, 45, 60: 0.000%.
- seek_test ps1 and detailed: OK.
- wrack_check 28–36: wall p99 5.13, spine 2.47 (within shots: wall 4.25).
- clip_check 46–92: tentacles 0 steps through her or the wall. Gullet 0 bad steps. **Stomach: 1 bad step** at 78.95: her tail 16 mm through
  the stomach wall for one 0.05 s step. Her pose matches v40.74's shifted by 1.5 s there (0.0 mm, 61–79 s). The stomach wall's own wobble
  runs on the absolute clock, so the insert changes its phase.
- Brightness steps (YDIF) within the shots stay at v40.74's level. The one peak, at the folds section's opening frames, is in v40.74 too.

Clips (docs/img/r19/clamp/):
- b1_folds_section_v4074_vs_now.mp4: real speed, v40.74 on the left (it ends at 42.4, then holds), now on the right.
- b1_wave_section_v4073_vs_now.mp4
- b1_orbit_above_26-36_flat_vs_wet.mp4: an orbit lens above-ahead of her.
- b1_section_flat_vs_wet_33.9.png

## Batch 3: qa19 #12 (the gullet sections), my side

- **The hand at 51.3 / the arm at 49.9 is not a bug.** Measured in continuous playback, both hands stay 0.28–0.30 m from her pelvis, at her
  sides, until the clamp lets go at 51.9 (by design, into the cardia). From the section lens, her hand resting at her hip read as raised.
- **The cut face's muscle layers** (15b `XR_MUSCLE`; localStorage `snaptrap-gul-look` is "muscle" (default), "wet" (v40.81) or "flat"):
  - Laid out by depth into the cut: a pale wet serosa edge, then a deep red outer coat with fibres running along the tube, then the thick
    circular muscle in fine rings round it (2.5 cm), darker into the wall.
  - The fibres fade out where they would be finer than ~1.5 px (`fwidth`), so they never shimmer. In motion at 1280×720, frame-to-frame
    change has median 1.97 vs 1.85 and max 2.77 vs 2.75, the same as v40.81.
- **The folds' side chambers drawn shut on her** (12a `GUL_PKFLAT`; localStorage `snaptrap-gul-sacs` is "shut" (default) or "open"):
  - From the folds section's first frame, a sac she lies across is drawn shut to 10% of its depth by the clamp's own hold on her rows.
  - The side chamber shot before it (38.44) keeps its sac open.
- **Not changed (a question for the parent):** most of the dark gaps round her legs at 39.4–40.7 are not sacs. The clamp's hold leaves out her
  shins, feet and tail (`GUL_CLX`; "shins stay loose", batch 1). At 40.5 the rows over her shins and feet have the clamp at 0, and the wall
  stands 18–36 cm off them.

**Gates**
- still_ab vs v40.81 with look "wet" and sacs "open" (20, 30, 34, 40, 41, 45, 50, 60, 75, 90), and under wrack (34, 41): 0.000%.
- seek_test ps1 and detailed: OK.
- wrack_check 28–36: wall p99 5.13, spine 2.47 (unchanged). 36–46: wall p99 4.71 (v40.81: 4.64), spine 4.12 (4.12), contact 87% (87%).
- clip_check 36–46: 0 bad steps.

Clips (docs/img/r19/clamp/):
- b3_wave_section_hd_v4081_top_now_bottom.mp4: 1280×720, real speed.
- b3_folds_section_v4081_vs_now.mp4
- b3_cut_face_muscle_33.95_v4081_top_now_bottom.png
- b3_folds_40.5_v4081_vs_now.png

## Batch 4: the clamp's hold on her shins and feet (snaptrap-gul-legs, OFF by default for now)

- **What it does.** "held": the clamp's span reaches over her shins and feet, which the clamp has always left out (`GUL_CLX`). At 40.5 the
  rows over her shins and feet get the full hold. The far side of the wall comes in from 18–36 cm off them to 11–17 cm; what is left is mostly
  the room between her two legs. Contact on her rows, 28–36: 94% (v40.83: 89%). clip_check 21–54 with it on: 0 bad steps on every wall.
- **Why it is off.** The wall then lies 4 mm off her feet and her tail, and copies their own shake.
  - wrack_check with "held": 28–36 wall p99 7.73 (v40.83 5.13); 36–46 wall p99 6.50 (4.64). The limit is 5.2. Her spine is unchanged.
  - The extra jitter sits 0.6–1.2 m down the tube from her hip, over her shins, feet and tail.
  - Her own joints in continuous playback (30–32 s, v40.83 as well): tail.7 p99 39 mm/frame, tail.6 34, tail.5 24, her feet 6.2, ankles 5.7.
  - I tried a rise limit on the held wall past her knees (no help: 7.95). A partial hold that passes the gate (0.3 of it: 5.22) leaves the
    gap as it was.
  - Leaving her tail out of the span makes no difference; the span already ends at her feet.
- **To turn it on:** once lab18 calms her tail tip and feet in the gullet, flip the default to "held" and rerun wrack_check.
- Default (loose) with batch 3's settings off: still_ab 0.000% vs v40.83 (20, 30, 34, 40, 45, 50, 60, 90). seek_test ps1 and detailed: OK.

## Batch 5: no drips in the gullet (snaptrap-gul-drips, "none" by default)

- In the inside-the-tube shots a drip hanging off the upper wall read as a bright dot against the far wall as the lens moved. "Forced through
  (her face)" 32.1–32.3: one down the middle of the frame for six frames. 44.4, 45.9, 51.9: at the frame's edges. They were already the bold
  gullet's clear beads (`BOLD_GUL` is every mode but classic); their white glint is what shows. Now there are none in the gullet; the glands
  (flat blisters on the wall) stay. "drips" brings them back.
- I found it by hiding the scene's objects one at a time at 32.1 and diffing (only the drip mesh removes the dot).
- "drips": still_ab 0.000% vs v40.86 (20, 30, 32.2, 34, 40, 44.4, 45.9, 50, 51.9, 60, 90). seek_test ps1 and detailed: OK.
  The wall is untouched (wrack_check and clip_check do not see drips).
- Still there: a few small white drops near her at 44.4–45.9 that come from a stateful effect (they show stepped from 42.5, not from 44.4).
  Not 12d's drips or glands; probably r18d's sap/gush drops (they die on contact or after 0.5 s on screen).
- Clips: b5_forced_through_32_v4086_top_now_bottom.mp4, b5_lets_up_44-46_v4086_top_now_bottom.mp4, b5_drip_32.1_v4086_top_now_bottom.png.

## Batch 6: the leg hold ON by default (snaptrap-gul-legs "held")

- The held wall's jitter was not her legs. With lab18's held pose (7acf1b2: her legs tucked, no IK re-aim in the gullet) her legs were rigid on
  her pelvis, and the held wall still flicked (wall p99 8.44 at 28–36). I tried variants on the leg rows: the clamp's wrap weight is what
  copies the jumps (her legs' capsule edges crossing the wrap's spokes). Taking it off the leg rows passes but gives the gap back.
- Fix: past her knees (0.25–0.4 m below her hip, held rows only) the wall's radius follows its target with a 0.1 s time constant, both
  ways (`GUL_LEGTAU`, inside the existing radius latch, reset on a seek like it). Her clamp, after it, still holds the wall off her.
- Numbers (my branch alone; lab18's pass isn't needed):
  - wrack_check wall p99: 28–36 4.99 (limit 5.2), 36–46 4.52. Spine 2.47 / 4.12, unchanged. Contact 95% / 93%.
  - Far gap at her shins and feet at 40.5: 120–250 mm (loose: up to 365).
  - clip_check 21–54: 0 bad steps. seek_test ps1 and detailed: OK.
  - "loose": still_ab 0.000% vs v40.90 (20, 30, 34, 40, 45, 50, 60, 90).
- Clips: b6_folds_section_v4090_top_now_bottom.mp4, b6_folds_40.5_v4090_left_now_right.png.

## Batch 7: the clamp lets go after the cut (snaptrap-gul-release "late" by default)

- Found in the 28–61 polish pass, by a pop detector run on the film-lens clip (blocks of the frame that change and change back). At 52.12–52.13, the
  last 0.3 s of "The last squeeze (her face)", a fold of wall swung across the lens for two frames, on both models. It came as the clamp let go:
  her limbs' pins (10_pose, 11a, driven by gulGulClamp) came off and her body shifted. Moving only the wall's release did not remove it.
- Now the clamp (the wall's and her pins) lets go over T_SPHINCTER − 0.05 to + 0.25, after the cut to "Her face: the second mouth"
  (T_SPHINCTER − 0.1). She stays squeezed 0.4 s longer; what she does after the cut looks the same as before.
- Pop detector on 52.0–52.6 at 60 fps: 10 blocks before, 0 now (ps1). Detailed 51.6–52.6: 0.
- "classic": still_ab 0.000% vs batch 6 (20, 30, 40, 50, 51.9, 52.1, 52.3, 53, 60, 90). seek_test ps1 and detailed: OK. clip_check 46–58: 0 bad steps.
- Clips: b7_last_squeeze_52.0-52.25_60fps_v4090_top_now_bottom.mp4, b7_flap_52.12_v4090_frames.png, b7_no_flap_52.0-52.6_now_frames.png.

## Batch 8: the lining's glints soft (snaptrap-gul-glint "soft" by default)

- Under the 80s look (16b vhs80Style) the gullet lining took specular 0x6a4652. Near her wrist lamp every scale's facet flared into a white
  shard: a wall of spikes (45.7 "It lets up", 32.2 along the upper wall). Soft: the lining's own specular 0x1a1010 (its value without the 80s
  look), with the same tightness. Half of the old value (0x35232a) still read as shards under the film's bloom. The scales still read as wet ridges.
- Files: 07a (the toggle) and a one-value hook in 16b's material list (not my file).
- Lining flicker (YDIF over the lit lining, 44–46.4): median 5.82 → 4.28, p90 12.67 → 7.72.
- "sharp": still_ab 0.000% vs v40.97 (20, 30, 32.2, 40, 45.7, 50, 60, 90). seek_test ps1 and detailed: OK.
- The "white drop at 45.73" (qa) is her own gloved hand and wrist lamp sliding into frame along the wall across a cut, not a drop.
- Clips: b8_lets_up_44-46.4_v4097_top_now_bottom.mp4, b8_lining_45.73_v4097_left_now_right.png, b8_32.2_51.9_36.5_v4097_left_now_right.png.

## Batch 9: the heavy gulp (snaptrap-fun-gulp "heavy" by default), for open20

- Asked by open20 and the parent: the gulp heavier and wetter. In 12_maw_anim's funnel goals:
  - The ring that runs down behind her is thicker (0.75 m) and deeper, with a second ring 0.18 s behind it.
  - The throat's mouth at the funnel's bottom cinches shut behind her hands as the ring reaches it (T_GULP + 0.25..0.55), and lets go slowly by T_GULP + 2.3.
  - Then the funnel goes slack: a slow sag out that settles over about a second.
  - Her body still holds the wall off her (funPass).
- Frames that change: 23.8 39%, 24.3 25%, 25.0 11%, 25.4 2%. "classic": still_ab 0.000% vs v40.98 (20, 23.5, 23.8, 24.3, 25.0, 25.4, 30, 40).
  seek_test ps1 and detailed: OK. clip_check 21–30: the funnel's one bad step (−2.8 mm, f1, 21.05) is in v40.98 too (open20's range).
- The lens is inside the throat through most of the gulp, so the funnel's motion reads mainly in the cutaway from 25.2. open20 directs the camera.
- Clips: b9_gulp_23.0-25.6_v4098_top_now_bottom.mp4, b9_gulp_24.2_25.2_25.6_v4098_top_now_bottom.png.

## Batch 10: the rim gives under her arms (snaptrap-fun-arms "on" by default), for open20

- clip_check (detailed): while she hangs from the lip (T_HANG..T_ANCHOR + 0.05) her elbows, forearms and hands were up to 44 mm into the rim,
  9 steps. Before the swallow the funnel holds off her body's spheres (07 HER_BODY), which give each arm only an elbow and a hand. But the main
  cause is that at the rim the funnel's vertices stand about 14 cm apart, so the triangle between two of them cut through her forearm however
  the vertices clung.
- Fix, in the funnel's copy of her spheres (12_maw_anim, my file; 07's HER_BODY is untouched):
  - two spheres on each upper arm and three on each forearm;
  - while she hangs (T_HANG − 0.3..T_ANCHOR + 0.5) the rim's top 0.4 m sags out and down under her arms by up to 6 cm, smoothly (a Gaussian
    0.22 m wide). Bigger spheres instead tented the lit rim into a spike (middle still).
- clip_check 16.5–19.5, hang window: detailed 9 bad steps → 0; ps1 1 → 0. The remaining funnel steps (hip 17.3 detailed; feet 18.45
  −51 mm and 18.65, both models) are in v40.99 too.
- "off": still_ab 0.000% vs v40.99 (17.5, 17.9, 18.0, 18.2, 18.6, 20, 30). seek_test ps1 and detailed: OK. Pop scan 17.7–18.4: the same as v40.99.
- Clips: b10_rim_17.7-18.4_v4099_top_now_bottom.mp4, b10_rim_18.0_v4099_spheredent_now.png (v40.99 | bigger spheres | now).

## Batch 11: wrack_check follows the anchors; the wall's sawtooth as a ring closes (snaptrap-gul-steady "steady" by default)

- tools/wrack_check.js:
  - `--anchor T_NAME` makes --t0 / --t1 offsets from that anchor (window.__st.dbg.T), so the window follows the inserts.
  - `--bysec 0.5` prints wall jitter within shots, by time bin.
  - `--ls key=value,...` sets localStorage.
  - A lens jump over 0.3 m in one frame now counts as a cut. "The side chamber (her face)" cuts inside itself at 43.35, which gave a
    112 mm/frame spike.
- Two sources found and eased (12a_gut_anim):
  - The row-to-row slope limit on the wall's radius was a hard min. A closing wave ring's steep front handed rows over to it one after
    another, so the ring closed in a sawtooth: steps of −19 −28 −22 −23 −25 −17 −23 −15 mm at 44.0, 1.2 m behind her, where the flesh lag
    is not shown. The limit now eases in over 4 cm. It is C1 and never passes the hard limit. Now −22 −24 −22 −22 −23 −20 −20 −15.
  - The clamp's span along her (her head to her feet's tips) followed lab18's surging feet in jumps, so the wall's hold on her jumped
    30–40 mm a frame where her feet lead. Its two ends now ease over 0.08 s (reset on a seek).
- wrack_check, anchored on T_SQUEEZE, dev v41.02 vs now (wall near her, p95 / p99 mm/frame; within shots in brackets):
  - +6.05..+14.05 (36.3–44.3): 1.82 / 7.42 (6.06) → 1.64 / 7.07 (5.71).
  - −1..+6.05 (29.25–36.3): 1.36 / 7.55 (6.20) → 1.29 / 7.55 (6.10).
  - Spine unchanged (2.99, 2.76).
  - Still over 5.2. Of the vertices over 5.2 within shots: free wall 43%, by the lens 11%, the rest on her (ears and feet most).
- Camp insert on vs off at the same anchored window: 7.10 vs 6.00. herM carries a raw-time tremble (10_pose herMBase0,
  0.008 sin 9t + 0.005 sin 23t). It is too slow to make jitter itself, but it reshuffles which frames are worst. Not changed.
- "classic": still_ab 0.000% vs v41.02 (7/7). seek_test ps1 and detailed: OK. clip_check 29–60: the same as v41.02 (0 bad steps).
- Batch 11b, the main lever: batch 6's radius filter on her held legs' rows now steadies every clamped row, opening over 0.1 s and
  closing onto her over 35 ms (her legs' rows both ways over 0.1 s, as before). The clamp's wrap had copied her outline's jumps (a
  spoke's exit flicking off a limb) onto the wall.
  - A filter both ways on every row reached 5.02, but the hug under a ring's peak fell from 85% to 56%: the wall lagged off her.
    Rejected.
  - Opening only: 5.49, the hug kept.
  - Now, at T_SQUEEZE +6.05..+14.05 (36.3–44.3): wall p99 7.42 → 6.44, within shots 6.06 → **5.08** (under 5.2). Spine 2.99. Contact
    93% (unchanged). Hug median 85% → 75%, p90 100%.
  - At −1..+6.05 (29.25–36.3): within shots 6.20 → about 5.87, still over. Its p99 sits at the squeeze's start (29.5–30.5), mostly
    on her. Next.
  - At +14.05..+22 (44.3–52.25): 2.96 within shots, hug 83%.
- Gates: "classic" still_ab 0.000% vs v41.02 (7/7). seek_test ps1 and detailed OK. clip_check 22–60: 0 bad steps (gullet worst 2.5 mm
  clear). Pop scan 39.4–41.4: none, the same as v41.02.
- Clip: b11_steady_39.4-41.4_v4102_top_now_bottom.mp4.

## Batch 12 (the parent's rulings: within shots over the whole gullet; anchor her tremble; ease her ends)

- 10_pose herMBase0: her tremble in the gullet's grip runs on t − OPEN_S (the gullet's clock with the opening's inserts taken out)
  under gul-steady. With no insert it is identical.
- 12a: the steadying covers her ends too. From 0.15 m inside each end of the clamp's span to about 0.4 m past it (her ear tips, her
  toes), it opens over 0.1 s and closes over 70 ms, whatever the clamp's share there. It also covers the throat clamp's hold (exT):
  as that let go at T_SQUEEZE − 0.45, the wall on her thigh had jumped +37 / −53 mm a frame.
- wrack_check `--bysec 1` now means 1-s bins (it read "1" as the old on/off flag).
- Whole gullet, T_SQUEEZE −1..+26.5 (29.25–56.75), dev d1e841a (batch 11 in) vs now. Wall near her, p99 within shots
  (hug median; contact):
  - −1..6: 6.09 (71%; 90%) → 3.70 (58%; 91%).
  - 6..13: 5.48 (88%; 94%) → 2.93 (79%; 94%).
  - 13..20: 4.17 (88%; 92%) → 2.62 (83%; 91%).
  - 20..26.5: 3.36 (96%; 94%) → 1.94 (92%; 94%). (The last three windows were measured before the exT change, which only acts
    before 30.25.)
- Half-second bins still over 5.2:
  - 29.5 (14.2, was 23.2) and 30.0 (12.1): the top rows 0–5, where her raised arms are. There the drawn skin differs from every wall
    stage after the spring. It is most likely 12a1's contact sleeve following her arms (not proven yet).
  - 32.0 (6.45), 41.0 (7.48), 43.0 (6.29), 55.5 (6.54).
- Gates: "classic" still_ab 0.000% vs dev d1e841a (8/8, classic on both). seek_test ps1 and detailed OK. clip_check 22–60, gullet:
  0 bad steps. The funnel's steps at 22.5–22.55 (hand −42.8 mm ps1, −30.6 mm detailed) are in dev too.

## Batch 13 (the parent's rulings: the hug back, the 29.5–30 bins)

- The hug: under a wave ring's peak (its squeeze 0.3..0.7) the eased close is not eased at all, so the ring shuts onto her as it rolls
  over her. A ring's own close has been smooth since the soft slope limit.
  - Tried and rejected: capping the eased close's lag at 8 mm (hug back, but jitter 6.21 / 5.18); 15 mm (5.96, hug 65%); resting the
    wall 6 mm into her margin (it built up frame on frame through the latch: broken).
- Her ends: the head end's zone reaches about 0.8 m past the span (her raised hands), under either clamp. Her left hand swept the wall
  at 30.0 and it had snapped back 50 mm a frame.
- The 29.5–30 bins are not 12a1's sleeve. The drawn mesh is the wall plus the display despike, and switching the despike off changed
  nothing. They are the gullet's top rows 0–5, where it joins the throat, as her chest (29.1) and left arm (30.0) slide past under
  the throat clamp's release.
- Whole gullet, T_SQUEEZE −1..+26.5. Wall p99 within shots (hug median; contact), dev → now:
  - −1..6: 6.09 (71%; 90%) → 3.59 (73%; 91%). "classic" here: 6.18, 71%.
  - 6..13: 5.48 (88%; 94%) → 3.08 (88%; 95%).
  - 13..20: 4.17 (88%; 92%) → 2.68 (88%; 91%).
  - 20..26.5: 3.36 (96%; 94%) → 1.85 (96%; 94%).
- 1-s bins still over 5.2: 29 (10.8), 30 (7.5), 41 (8.1), 43 (6.3).
- Gates: "classic" still_ab 0.000% vs dev (8/8). seek_test ps1 and detailed OK. clip_check 24–60, gullet: 0 bad steps on both models.

## Batch 14: the funnel gives outward over her hands and boots (snaptrap-fun-arms "on")

- clip_check 12–27, dev c63ee21, inserts on: her hand and fingers 22.45–22.60 (PS1 −44 mm, 6 steps; detailed f1 −32 mm, 5) and her boot
  at 21.95 (detailed −9 mm).
- Cause: before the swallow the funnel clings to her spheres, pushing each wall point out of a sphere by the nearest way. Where her hand
  stood past the wall, the points on the axis side of it were pushed inward, under her hand. Adding finger spheres changed nothing, and
  neither did spreading the spokes' exits (the rays aren't on until the swallow).
- Fix (12_maw_anim, under snaptrap-fun-arms):
  - Where any of her spheres (her body's, plus the funnel's own copies of her forearms, fingers, claws, thumbs, and the proxy's boot
    capsules toe to heel) stands past the wall's radius, the wall gives outward over it by the overshoot plus 3 cm, spread smoothly
    0.22 m wide (no tent).
- Now, inserts on: detailed 0 bad steps; PS1 1 (her hand over the lip at 19.30, −7.4 mm: open21 is taking it from her pose side). The
  PS1 foot at 22.0 hasn't come back.
- Inserts off (taunt, camp and gulp off): PS1 hand 14.4 / 17.65 (−7 / −10 mm), f2 21.2 (−30 mm, after the swallow). Her braid 19.6–20.6
  in the funnel and 25.2–25.55 in the throat (to −105 mm) are in dev too. Not yet done.
- "off": still_ab 0.000% vs dev (7/7). seek_test ps1 and detailed OK.
- Clips: b14_funnel_hand_22.3-22.7_dev_top_now_bottom.mp4, b14_funnel_hand_22.5_dev_left_now_right_detailed_top_ps1_bottom.png.

### The weld rows (old bins 29–30), checked by eye

- The gulp insert added 1.0 s, so the old 28.8–30.6 is now 29.8–31.6 (T_SQUEEZE 31.25).
- Rendered from the film lens on both models, at real speed and half speed: b14_weld_29.8-31.6_{real,half}speed_detailed_left_ps1_right.mp4,
  plus b14_weld_8frames_halfspeed_detailed.png (8 consecutive frames).
- In the cutaway, the throat's cut edge is shoved out by her chest and raised arm and closes back behind them, smoothly from frame to
  frame. After the cut into the tube, the folds round her head drift slowly.
- A sign-flip (buzz) count on the frames of the weld region doesn't rise above the film's own grain floor (about 5% of pixels in either
  shot).
- Verdict: reads as flesh pushed aside and following back. No buzz or flicker seen. Exempt, per the parent's ruling.

### Bins 42 and 43 (the old 41 and 43): her right leg's kick

- wrack_check by second, whole gullet: bin 42 (detailed p99 14.8, PS1 9.0) and bin 43 (PS1 5.7). The rest is ≤ 5.2 apart from the weld (30–31).
- Worst vertices: rows 127–155, 0.15–0.25 m from her right foot and shin, as she kicks it up into the tube where it is shut to 0.12 m
  ahead of her. For example, row 145 goes 0.37 → 0.56 m from the centre line in two steps at 42.74.
- The chain, traced stage by stage:
  - It isn't the cage spring, the floor (GUL_MR), the slopes, the flesh, the hold or the sleeve. It's the push spread (sbSpread), fed by
    her exits on the next spokes of the row.
  - Those exits jump with her proxy. Her foot capsules move 3–6 cm a step (a 2.6 m/s kick), and their radii from the squash fit
    (12a6 gsqCaps) swing 39 → 63 → 97 mm frame to frame.
  - Tried and reverted, since none removed the motion: easing the row's nL switch on the wrap; resetting stale held exits when a row's nL
    comes back on; spreading need and push-outs along the tube; rate-limiting the proxy's radii.
- By eye at half speed (b14_kick_42.4-43.2_halfspeed_detailed_left_ps1_right.mp4): the flesh over her legs lifts with the kick and
  follows it from frame to frame. No pop and no buzz. Same character as the weld rows.

## Batch 15: the gullet wall against her drawn body (snaptrap-gul-skin, default classic)

The parent's lead, measured. On the section cuts (33, 34, 39, 40.5, 46, 48 s) the wall stood 10-45 mm off her collision proxy, but 70-105 mm (PS1
median) off her body as drawn. Measured as point-to-triangle distance to her skinned mesh, after 12a6's squash (`window.__clip.squash`, the shader's twin).
Two causes:
- **The squash.** The shader moves her vertices up to 14 cm toward the gullet's axis (p90 63 mm). 12a6's `gsqCapR` gives each capsule the squash's
  *widest* local scale along it, which is right for keeping her contained. But at 34 s the wall lay 11-13 mm from her unsquashed thigh and 80-100 mm
  from the squashed one.
- **The proxy is fat for her own collisions.** Her tail, thighs and feet stood 25-45 mm proxy-plus-pad off her drawn extent, and her hands and chest 15-25 mm.

The toggle: the gullet's exits (12a `bodyRayExitList`, the rows under nL) come off a tight proxy, 12a6 `gsqTight`. Each capsule is cut into 5 pieces,
their ends mapped through the squash, and their radius is the map's own radial scale there (`gsqRing`'s factor). The radii are clipped first to her drawn
extent per part plus 5 mm (`BP_SKFIT`, about p97 of the two models). The tight proxy encloses her squashed body: her vertices' p99 is 0 mm outside it.

| | dev | on |
|---|---|---|
| hug under the ring's peak, PS1 | 63 % | 94 % |
| hug under the ring's peak, detailed | 90 % | 98 % |
| grip hug median, PS1 / detailed | 34 / 52 % | 59 / 67 % |
| cut gap to her drawn body, PS1 median (6 times) | 88-104 mm | 70-85 mm |
| cut gap to her drawn body, detailed median | 72-88 mm | 62-82 mm |
| clip_check 30-68, gullet bad steps | 0 / 0 | 0 / 0 |
| jitter within shots p99 (wall near her), PS1 / detailed | 3.03 / 3.08 | 5.77 / 5.88 |

It fails the jitter gate, so it is **off by default**; Run setup has the row. Lying closer, the wall copies her limbs' own motion; jtop puts the worst
vertices by her chest, arms, hands and feet. These did not change the jitter: a fixed piece count, the map's own scale in place of a finite difference,
and a 3-frame trailing mean of the radii. Without the drawn-extent clip (pieces only) it is hug 91 % / grip 50 % / p99 4.29.

The rest of the gap is the wall's design, not the proxy. Per spoke, after the exits: at 34 s the push and spread add 74 mm median (`sbSpread`, the bulge
round where she presses) and the relax 13 mm. At 39 and 46 s the row target adds 7-14 mm, the push 7-13 mm and the relax 6-10 mm. The hold
(GUL_EXF) adds 0-30 mm at p75. The dilation across spokes (GUL_DROP) and the tonic gap (GULW_GAP) changed nothing. Pushing off the tight proxy as well
(a swap of BP's arrays round `sbSpread`) moved only 34 s, so it was dropped. The PS1 target (cut median <= 15 mm) is not reachable with a ring-based
wall on a concave cut of her (between her legs, round her tail).

Off path: still_ab classic vs dev 10/10 0.000 %, default vs dev 5/5 0.000 %; seek OK on both models.
Stills and clip: `img/r19/clamp/b15_skin_39_classic_left_on_right_ps1_top.png`, `img/r19/clamp/b15_skin_wave_38.4-41.6_ps1_classic_left_on_right.mp4`.

## Batch 16: both sphincters on her drawn body (snaptrap-sph-skin, default classic)

Measured: the gap from the purse-string's inner lip (on each bearing, the row closest to the ring's axis) to her body, by point-to-triangle distance
to her skinned, squashed mesh.
- **36-41 s:** no ring mesh is near her (throat 2.2 m+, cardia 1.3 m+). The "valve" in those shots is the gullet clamp's own rows (thR / gcR hold
  ~33 rows on her from 32 to 58 s), so its gap is batch 15's (snaptrap-gul-skin).
- **Cardia (58-65.5) and throat at the gulp (29.5-31):** the lip lay ON her proxy (1-9 mm, no pass-through) but 50-110 mm off her body as drawn. Her
  hips capsules are round (r 165-190 mm) where her drawn waist is flatter (100-130 mm off their axis front and back), and 12a6 squashes her further.

The toggle (07d):
- psDrawn: a fixed subsample of her skinned vertices (≤ 2400 PS1 / 3200 detailed), skinned on the CPU and put through 12a6's squash, once a frame,
  only while a ring is near.
- psHull: cut from those points (discs r 20 / 12 mm) instead of her capsules. Each point slides in from the axis over a wide band (≥ 4.5 cm).
- The band (her outline): a 3-frame trailing mean, fresh after a seek.
- The last guard: clears her drawn points, not her proxy.
- The strands' anchor (C.inR): walked out to clear her proxy. Hung from inside it, they were thrown out across the shot.
- No `updateMatrixWorld` mid-frame: one threw a line up out of the ring.

Lip to her drawn body, median mm (classic → on):

| | detailed | PS1 |
|---|---|---|
| throat 29.5-30.5 | 51-68 → 11-18 | 69-80 → 22-28 |
| cardia 60.8-65.5 | 51-100 → 4-15 | 69-109 → 10-31 |

Gates with it on: seek OK on both models; clip_check 30-68 identical to dev on both; wrack within shots identical (5 bins, p99 3.03 / 3.08).
**But the rim moves:** velocity reversal of its vertices over 61-64 s is p95 / p99 0 / 4.2 mm a frame classic vs 0.4 / 8.5 on (detailed), 0.5 / 7.8
(PS1). Her own skin within 25 cm of the ring is 0 / 4.0 (detailed) and 0.6 / 8.0 (PS1), so on PS1 it moves with her, while on detailed it moves about
twice as much as she does. Off by default for a review by eye.

Off path: still_ab default vs dev 6/6 0.000 %, classic vs dev 8/8 0.000 %.

**Parent, after the stills: on by default for PS1** (row value `auto`), where the rim moves with her skin. Detailed stays classic until its rim p99 is <= 5 mm a frame. Checked: detailed default vs dev 3/3 0.000 %, PS1 classic vs dev 3/3 0.000 %; seek OK on both models.
Clips: `img/r19/clamp/b16_cardia_60.8-66.4_{ps1,detailed}_classic_left_on_right.mp4`, `img/r19/clamp/b16_throat_29.3-31.2_{ps1,detailed}_classic_left_on_right.mp4`;
stills `img/r19/clamp/b16_rings_classic_left_on_right_ps1_top4_detailed_bottom4.png`.

### Batch 16b: on for detailed too (the rim's shake found)

The extra shake on detailed was in the ring's lower rows, and its wall-edge row moved 11 mm a frame against 3.7 classic. Damping the outline or
the radii changed nothing. The cause was the ring's **centre line**: per band row, the centroid of her outline, which moved as drawn points crossed
the bands, and the whole lower half moved with it. That centre line is now critically damped (~0.1 s) on detailed. The outline mean and the radius
damping stay (cheap, harmless).

Rim velocity reversal p99, mm/frame (classic → on):
- detailed cardia 58-66.4: 5.1 → **0.4**
- detailed throat 29-31.2: 18 → **0.5**
- detailed 61-64: 4.2 → 1.3

Lip to her drawn body, median, detailed 62-64 s: 7-14 mm.

PS1 is unchanged: its p99 is 7.8, the same as her skin. The same damping on PS1 halves it (4.3) but loosens the lip (median 13-35 mm vs 10-31),
so I left it out. It's available if wanted.

Default now on for both models. Gates:
- PS1 default vs the b16 PS1 build: 3/3 0.000 %
- classic vs dev, both models: 3/3 0.000 %
- clip_check 30-68 identical to dev on both models
- wrack identical (5 bins, p99 3.03 / 3.08)
- seek OK on both models

Clips: `img/r19/clamp/b16b_{cardia_60.8-66.4,throat_29.3-31.2}_detailed_classic_left_on_right.mp4`.

**PS1 damped too (parent's call):** the centre-line damping now runs on PS1 as well, p99 7.8 → 4.3 mm/frame, for 3-4 mm of hug. PS1 classic vs dev 3/3 0.000 %, detailed unchanged 3/3 0.000 %, clip / wrack identical to dev, seek OK on both models.

## Batch 17: the gullet's waves made to read (snaptrap-peri-vis, default on)

User: "the gullet doesn't seem to have waves at all". Measured on v41.06 with default settings:
- **Is peristalsis on?** Yes: PERI_ON, the `snaptrap-bold-gul` row defaults to "peri". Phone mode keeps it on (the same picture, the wall ~10-20 mm
  looser on her).
- **How many waves?** Four in the whole passage: PERI_TC 33.25, 39.80, 47.84, 55.75 s, ~8 s apart. Each travels at ~0.5 m/s relative to her and
  presses on her (squeeze at her hips > 0.1) for only ~±0.5 s.
- **What eats it:** on her, the crest's wall stands 130-190 mm off the axis, but the wall already lies on her there (her stretch's min 125-165).
  So the crest adds no visible pinch, and its "bulge" either side is mostly her own outline (ahead / behind max 200-290 = her head and legs).
  The clamp / hold / RK envelope keep the wall on her body everywhere, so a ring crossing her changes little. The ring only visibly shuts
  (36-50 mm) once it is off her, where the shots mostly don't look.
- **Between waves:** where no wave or clamp holds her (the coil, 43-45 s) the wall stands 300-330 mm off the axis: off her.

The toggle (12a_gut_anim.js periVis, run after the hold, before the sleeve), on the wall alone. gulWave's rings are unchanged, so the pose, audio,
spray and shot timing read exactly what they did:
- **Extra crests** between the four (PERI_VTC ≈ 36.53, 42.48, 45.16, 50.48, 53.11 s on her hips), so one crosses her every ~2.6-3.3 s. Each
  travels by the same law (periMs + periRel) and fades by the same periOn · (1 − slam).
- **At each extra crest the wall pinches her:** marched in along each spoke from where it lies, it stops at the first contact with her drawn,
  squashed body (+12 mm), never past 0.6 of its radius. Each vertex's contact is critically damped ~0.12 s and never goes in past this frame's.
- **Round every crest** (the four and the extra), the flesh shoved ahead and left behind bulges out 7 cm, ±0.3 m from it, along her stretch only.

Gates:
- clip_check 30-60: gullet 0 bad steps on both models
- seek OK on both models
- classic vs batch 16: 4/4 0.000 %
- wrack within shots p99: 3.03 → 3.24 (PS1), 3.08 → 3.31 (detailed); the limit is 5.2
- one new over-limit bin per model, where the 42.48 crest crosses her legs in the coil shot: PS1 43-44 s (8.6 / 5.7 vs dev 5.9 / -), detailed
  43 s (6.9)

Not in this batch:
- her stepping down with each crest (the pose: lab18 / end20 told, hooks PERI_VTC / periVisCrests)
- the wall lying on her between crests where no clamp holds it (the coil)

Strips (6 fps, off top / on bottom): `img/r19/clamp/b17_peri_{in,se,fa}_{ps1,detailed}_6fps_off_top_on_bottom.png`.
The shots: in = "The coil (from its heart)" 42.2-44.3, se = "The folds (section)" 45.0-49.75, fa = "It lets up (her face)" 49.85-50.85.
Real speed: `img/r19/clamp/b17_peri_{section_45.0-49.75,inside_42.2-44.3}_{ps1,detailed}_off_left_on_right.mp4`.

## Batch 18: "bold" waves, the new default (snaptrap-peri-vis = bold | on (b17) | classic)

Parent, on b17: "barely visible ... must be UNMISSABLE at film size". Why b17 barely showed: the section's outer skin is the wall plus a shader
thickness (aTh, 4.5 cm × k), and k read only the four waves' squeeze (GULW_RQ / GULW_BG), so the outline never saw the new crests.

Bold (12a periVis):
- **Every crest runs the whole tube** (±7.5 m about her hips, faded at the welds), at her pace (0.5 m/s relative; periRel's speed-up away from
  her swept the empty tube shut and open in 3 frames). One more crest each end: before the first wave and after the last.
- **Every crest necks the tube:** onto her where she is (the marched, damped contact, as b17), and shut to 5 cm off the axis where the tube is
  empty, faded in with distance from her: no switch.
- **The bulge either side** is 12 cm (±0.34 m, σ 0.15) along the whole tube.
- **Between crests on her stretch** the wall eases 4 cm out (the wall, not her limbs), by the envelope.
- **The crests go into GULW_RQ / GULW_BG after the pass**, which the shading and the section's thickness read: the outer skin necks (k 0.15) and
  swells (+0.8), with a dark dense band at the neck and a pale swell either side.
- **The envelope** is periOn averaged over 0.8 s: the choke's 0.25 s edge brought everything in at once at 53.9.

Gates:
- wrack within shots p99: PS1 3.30, detailed 3.42 (dev 3.03 / 3.08; the limit is 5.2)
- clip_check 30-60: 0 gullet bad steps on both models
- seek OK on both models
- classic vs batch 16: 4/4 0.000 %

Not yet: the coil shot's wall onto her (it stays 30 cm out there; the bulges and necks run in it), the folds bunching at the neck, her body
answering (lab18 / end20 hooks).

Strips, 6 fps, off top / bold bottom: `img/r19/clamp/b18_peri_bold_{wv,se,in}_{ps1,detailed}_6fps_off_top_bold_bottom.png`.
The shots: wv = "The wave (section)" 38.45-41.6, se = "The folds (section)" 45.0-49.75, in = the coil 42.2-44.3.
Real speed: `img/r19/clamp/b18_peri_bold_{wv,se,in}_{ps1,detailed}_off_left_bold_right.mp4`.
