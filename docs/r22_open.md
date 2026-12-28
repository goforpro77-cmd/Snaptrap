# Round 22, open22: the opening (0-31 s) and the two escape endings

Taken over from open21 (docs/r21_open.md). Branch claude/r22-open (r21-open @ 43ee122 and dev @ 19fac2a merged in).
Tools added: `tools/esc_strip.js` (stills + mean luma from ONE real played escape: `node tools/esc_strip.js html models out.jpg cols escT a1 a2 ...`,
a = film seconds after the press, or `fN` = the N-th played frame after it).

## Batch 1: the break-free ending's pops, the orange frame (toggle `snaptrap-open-esc`, open21's)

Four causes, each fixed where it was:
- Left leg 28-55 deg (pressed 13.5 / 18.2): `legIKPass` (10a) clamps a foot that dips under the dirt by re-solving the leg with a fixed knee hint
  (forward). Prone, her knee bends in another plane: the frame a foot first touched, the whole leg turned about its own line. In an escape the hint
  is the thigh's own knee-forward axis as posed.
- Root 8-11 cm and tail 35 deg at +1.6 s: `escRunHip` (10_pose) put her at 3 m/s in the frame after she stood up at a standstill. Her planted foot
  held her hips down (hipReach), then they rose 18 cm in four frames. She gets up to speed over `ESC_RUN_IN` = 0.45 s.
- Left shoulder 34 deg at +0.3 s (pressed 16.0): `escBlend` (17_game) wrote each bone's rotation on the side of the escape's FIRST frame; an arm the
  escape's own motion took past 90 deg changed sign mid-blend and the slerp went the other way round. The sign now follows the previous frame in
  play (the first-frame rule only on the first frame or after a seek). A "carry the gap" blend was tried first and was worse: it shows the escape
  pose's own first-frame steps that the slerp hides.
- Clawed at 20.0, tail 38 deg at +0.42 s (open21's leftover): a tail bone hanging plumb turns 26 deg for the first centimetre of ground lift.
  In that ending the lift asked of a tail joint starts soft (n^2 / (n + 3 cm)), in `contactPass`.
- The "orange wash": not the impact frame. `shotAt` started the escape's lens from `shotBase(escapeAt, poseBase(escapeAt))`: the BARE keyed pose, 0.5 m
  from where the film had her at 21.0, so the lens was inside the lip, and the hit-stop (0.06 speed for 0.085 s) held that frame for about 30
  displayed frames. `escSnap` now also caches the film's own lens at that instant and `shotAt` starts from it. Luma step at the press: 0.014.
  (`escBlend` takes the snapshot on the first frame after the escape whatever tau is, so a seek past the blend has the lens too.)

Gates: `bone_turn --escape`, 8.5 s of each ending, escaped 13.5 / 16.0 / 18.2 and clawed 19.0 / 20.0 / 21.0: 0 POP frames on ps1 and detailed.
still_ab against dev head (ps1): 0.000% at 3, 12.5, 14, 16.5, 18.3, 19, 21, 22.5, 26, 30, 60; with the toggle off 0.000% at 3, 14, 19, 21, 30;
detailed 0.000% at 3, 14, 19, 21, 30. seek_test OK on both models.
Stills: `docs/img/r22/open/b1_wash_before_ps1.jpg` (the wash, frame by frame), `b1_clawed_at21_ps1.jpg` (after).

## Batch 2: three shots (new toggle `snaptrap-open-r22`, Run setup "Opening shot fixes (round 22)", default on)

- qa #37: "It comes for her (her face)" starts at `T_TAUNT + TAUNT_FACE` (0.9, was 1.3): 0.8 s. "They rise" before it is 0.9 s.
- "Please (over the lip)": `pitPt(1.85, 0.25, 0.9).lerp(head, 0.4)`, held. She is in frame between the petals from the first frame. Five other
  positions were tried (higher, nearer the rim, from the side): the petals block all of them.
- "The last camp (her face)": the lens waits 0.5 s on the skull (in frame about 0.9 s); `campRim` (09_props), a small warm light on the lantern's side
  of the skull for that shot only; a 12 deg head turn at T_CAMP + 0.8 (`CAMP_TURN`).

Gates: seek_test OK both models. still_ab with `snaptrap-open-r22=off` against batch 1: 0.000% at 3, 5.8, 6.5, 7.1, 15.3, 15.7, 22.75, 23, 30, 60
(ps1) and 3, 6.5, 15.7, 22.75 (detailed). clip_check 12-31: 0 bad steps on both models, before and after. bone_turn 1-30 ps1: 11 POP frames
(12 before), all the three deliberate drag surges (14.05-14.07, 17.77, 18.47).
Stills: `b2_taunt_please_ps1.jpg`, `b2_taunt_please_det.jpg`, `b2_camp_det.jpg`.

## Not done, and why

- "The bite" (item 4): at the bite her head is bowed face-down 28 cm from the funnel wall, her right shoulder between her face and any lens beside
  her. Turning her head and shoulders to the open side was tried in both directions at three strengths (`bite_turn_tried_det.jpg`): the wrist
  feeler follows her wrist across the lens and her face is still hidden. open21's batch 12 lens stands (ring about 20 deg). What would work: a
  section cut of the funnel wall with the lens in it, or a re-posed bite (wrist drawn back to her shoulder, away from the wall).
- "From below: her legs kick" (item 7): the pose asks for a pedal (10_pose, kamp >= 0.2) but the shut tube holds her legs: knees fixed, feet drift
  together 3 cm a frame at most, and they are below the section cut. Needs the tube to give round her legs (or bulge with them) and the cut moved
  about 0.5 m down.
- The hack's miss beat (item 9): on screen now: chop 16.88, blade low 16.94-17.12, back up from 17.2, wrist taken 17.45. A real 0.3-0.4 s beat is a
  third time insert (a FILM_INSERTS row, every anchor after the taunt).
- "Stuck in the throat (her face)" 27.13-27.73: the top of her head and her arms in the lower half of the frame, no face (her head is down with each
  bite). A nearer, re-aimed lens was tried: her head leaves the frame at 27.25.
- By eye (sheets `eye_0.5.jpg`, `eye_10.5.jpg`, `eye_20.5.jpg`, ps1, every 0.25 s), worst five left: the section picture held unchanged 27.75-30.5;
  "Stuck in the throat" as above; "Hanging on (her face)" 19.0-20.25 with the lip and petals over 40% of the frame; "The bite"; "The last camp"
  4.5-5.5 is her legs and back from behind.
- The burst particles (the escape, the lip at 22.8) are white floating dots; film-wide, not touched.

## Batch 3: burst dots become streaks (`snaptrap-open-streaks`, default on)

- Every burst in the film (ground burst, footfalls, claw scrapes, slash, anchor, lip pop, tooth, bite, lunge, and the escape burst) used white 2 px round dots on the overlay. With the toggle on the dots are parked and each grain is a small sliver in the main scene: dirt brown for earth bursts, dark amber for sap bursts (`sap: 1` on the burst). Life at most 0.3 s (was 1.4 to 2.3 s), narrowing and shortening to nothing; nothing drawn in the first 0.045 s so they never fan from one point; near the lens they shrink so they are never fat wedges. Hidden behind ground and lip by the same test the dots used.
- Why not lines, why not the overlay: the overlay is a mask (the post draws anything on it cream, whatever its colour), and a 1 px line 2 cm long is lost in the low-res frame.
- Camp light: `campRim` is not made when ev19's `snaptrap-open-skull` is on (no double warmth). With the skull toggle off the batch 2 light is back, pixel-identical.
- Gates on dev head merged in: seek test OK ps1 and detailed. still_ab with `snaptrap-open-streaks=off` vs dev head: 0.000% at 3, 10.56, 13.5, 15.7, 22.86, 30, 60 (ps1) and 3, 10.56, 22.86 (detailed). 6.5 differs only because the light is dropped under the skull; with the skull off on both sides 6.5 and 7.0 are 0.000%.
- Stills: `img/r22/open/b3_streaks_ps1.jpg`, `b3_streaks_escape_detailed.jpg`, `b3_camp_skull_both.jpg`.
- Still wrong: the streaks are subtle, in most bursts you barely see them at film size. The radial white dashes in the mouth at 22.8 are wall dressing, not particles, and not touched.

## Batch 4: "Stuck in the throat (her face)": head up and back (`snaptrap-open-stuck`, default on)

- Before: her face was up for 0.3 s, then the brace beat and the collar's bite dropped her chin and the shot ended on the top of her head. Now for the shot's 0.6 s (from `T_THROAT + 0.5 + THR_P - 0.02`) her head is held up and back (`STUCK_HEAD` -0.9 rad, a small push further in the middle), mouth wide, head sway cut to 40%. Eases in over 0.16 s before the cut and out over 0.2 s after it. In `bgStruggle` (10_pose).
- Tried and removed: arching her spine with it. On detailed that sent something of her 0.2 m further up the tube, the shot's safety margin pushed the lens up into the collar and a red slab covered the frame at 27.6 to 27.7.
- Gates: seek test OK both models. still_ab `snaptrap-open-stuck=off` vs batch 3: 0.000% at 3, 26.8, 27.2, 27.5, 27.9, 60 (ps1), 27.2, 27.5 (detailed). bone_turn 26.5 to 28.5: 0 POP frames on ps1 and detailed.
- Still: `img/r22/open/b4_stuck_both.jpg` (ps1 top, detailed bottom).
- Still wrong: on detailed her mouth at 27.71 reads close to a smile shape (face system, not the pose). The film after the cut (27.9) differs by 3% for 0.2 s while her head eases back down.

## Batch 5: "Hanging on (her face)" from nearer (`snaptrap-open-hang`, default on)

- Shot 18.96 to 20.47. Before: lens on the ground 2.3 m out, her face about a fifth of the frame behind a wide band of lip. Now 0.52 m past her head (never nearer the pit than 1.78 m), 0.28 m up (was 0.2): her face is a third to a half of the frame, the lip a thin edge at the bottom.
- The ask was lower and nearer. Lower does not work: at 0.08 m the lip hides her whole face from 19.4 on (tried, looked at). So nearer and 8 cm higher.
- Gates: seek test OK both models. still_ab `snaptrap-open-hang=off` vs batch 4: 0.000% at 3, 18.9, 19.1, 19.6, 20.2, 20.4, 60 (ps1), 19.1, 19.6 (detailed). With it on, 18.9 and 20.6 onward are 0.000% (shots either side untouched).
- Still: `img/r22/open/b5_hang_both.jpg` (ps1 top, detailed bottom).
- Still wrong: at 19.6 a feeler's mouth crosses the lower left of the frame in front of her shoulder; at 19.9 her head dips and you see hair, not face, for about 0.15 s (her pose, as before).

## Batch 6: "The bite" through a section cut of the funnel wall (`snaptrap-open-bite`, default on, X-ray on only)

- Shot 22.25 to 22.69. Before: the lens was inside the funnel beside her and the feeler on her wrist swept across it (22.42: feeler fills the frame, she is hidden). Now the lens is out in the earth on the same side (her wrist's side), 0.95 m from the point between her head and her wrist, level; the funnel wall on the lens's side of a plane 0.3 m short of her is cut away with 15b's section (mode 2, the funnel's own cap as the cut face, dark earth round it). The cut rides in the shot's slot 5 (no longer hold either side). `biteSect` / `biteSectOn` in 14_camera.
- With X-ray off, or the toggle off, the old lens plays.
- Gates: seek test OK both models. still_ab `snaptrap-open-bite=off` vs batch 5: 0.000% at 3, 22.2, 22.3, 22.5, 22.66, 22.75, 60 (ps1), 22.3, 22.5 (detailed). Toggle on: 22.2, 22.72, 23.0 at 0.000% (neighbours untouched). X-ray off both sides: 22.3, 22.5 at 0.000%.
- Still: `img/r22/open/b6_bite_section_both.jpg` (ps1 top, detailed bottom).
- Still wrong: the cut face is the funnel's pink-red cap, not dark; only the earth outside it is dark. The frame is pink on pink and busy. At 22.45 the feeler still crosses her chest and her face is turned from the lens for ~0.1 s. She is about a third of the frame height, not more.

## Batch 7: a real kick in "From below: her legs kick" (`snaptrap-open-kick`, default on)

- Shot 29.23 to 30.73 (cam19's own lens for it, dev head bf95cc4 merged in first; the cut is not moved). Her legs hung nearly still there under lab18's leg hold. Now for the shot's 1.5 s she kicks: 3.5 alternating scissor strokes, a knee driven up (to ~60 deg) as the other leg stamps down straight, thighs swinging +-24 deg, each stroke slower than the last (the last takes twice the first's time) and smaller (down to 30%), ending back in the hold's pose. Eased in from 0.18 s before the cut so the shot opens mid-kick. `kick22` in 10_pose, called right after `gulLegHold` (it overrides the hold in this shot only; before and after, the hold is as it was).
- Gates: seek test OK both models. still_ab `snaptrap-open-kick=off` vs dev head: 0.000% at 3, 29.0, 29.4, 29.9, 30.5, 31.0, 60 (ps1), 29.4, 29.9 (detailed). Toggle on: 29.0, 31.0, 31.3 at 0.000%. bone_turn 28.5 to 31.5: 0 POP frames on ps1 and detailed (0 before). clip_check 28.5 to 31.5: 0 bad steps on both, worst depth unchanged (26.7 mm ps1, 19.0 mm detailed, her spine at 30.15, not the legs).
- Still: `img/r22/open/b7_kick_both.jpg` (ps1 top, detailed bottom; 12 frames across the shot).
- Still wrong: the boots come near the wall but do not visibly scrape or dent it; the kick is hips and knees only, her feet do not flex.

## Batch 8: the miss beat, a 0.40 s time insert (`snaptrap-open-miss`, default on; needs the taunt and open21's hack)

- The film is 0.40 s longer. The beat sits in the taunt at `T_MISS` = `TAUNT_FEINT + 0.66` (17.03 to 17.43): her chop has gone through where the feeler hung, the blade is down in the dirt. She is held there, chin coming up at it, mouth open, while the untouched feeler rears back up over her in a slow sway; then she hauls the blade up as before. "The hack (it misses)" is 1.53 s (was 1.18). "Wrist vine" and everything after start exactly 0.40 s later.
- How: `MISS_X` is added to `OPEN_X` (01_core), so `T_TAUNT1`, `OPEN_S`, every later T_ anchor, the open-taunt row of FILM_INSERTS, `openPh` and LAB_X carry it with no other edit. What is keyed INSIDE the taunt runs on `tauntW(t)`, the taunt's own clock (eases to rest at T_MISS, gives 0.04 s, goes on; slope 1 at both ends) and the old length `OPEN_X0`: her pose and blade IK (10_pose HACK21 branch, `hackWrist`), the IK hand-over weight (10a), the feeler's feint and whip (13a `vbTauntPt`; its slow weave stays on the scene clock), the hack lens's two windows (14_camera), the late "terror" face cue via `tauntI` plus a new "dread" cue at T_MISS (11c). `missBeat(t)` is the beat's 0..1 envelope.
- Sound: no cue moved by hand. Cues before T_MISS (swipe at TAUNT_FEINT + 0.48, her cry, taunt_dart) are where they were; cues keyed from T_WRIST on come 0.40 s later by their anchors. There is no sound IN the beat (snd20 told).
- Why 0.40 and not the 0.35 asked: at 0.34, 0.35 and 0.36 her hand met the funnel wall at 22.9 on ps1 (1 to 11 mm, 1 to 4 bad steps; the wall's own motion is on the raw clock, so a shift changes its phase against her). At 0.40: none.
- Gates: seek test OK both models. still_ab `snaptrap-open-miss=off` vs batch 7: 0.000% at 3, 16.6, 17.0, 17.3, 17.7, 22.5, 30, 60, 95 (ps1), 17.0, 17.3, 30 (detailed). open_shots before/after: same 770 lines, same names, every start after the hack exactly +0.40, nothing else moved. bone_turn 14 to 19.5: 7 POP frames on both models, the same three drag surges as before (now at 14.05, 18.17, 18.87); none in the hack. clip_check 12 to 31.9: 0 bad steps on ps1 and detailed.
- Still: `img/r22/open/b8_miss_both.jpg` (16.9 to 17.65; ps1 top, detailed bottom).
- Still wrong: the beat is quiet and small in frame: at this lens the blade in the dirt and her raised chin are a few pixels; the feeler's rearing reads better than she does. No sound marks it.
