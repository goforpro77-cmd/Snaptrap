# Round 21, open21: the opening (0 s to the gullet)

Taken over from open20 (docs/r20_open.md, read its Handover first). Branch claude/r21-open.
Tools added: `tools/open_strip.js` (a strip of stills from one stepped play-through, film lens or a fixed lens),
`tools/open_hack.js` (the hack in numbers: blade, feeler tip, the gap now and to where the tip was 0.08-0.2 s earlier),
`tools/open_probe_big.js` (open_probe with 960x540 tiles).

## Batch 1: the hack re-posed (toggle `snaptrap-open-hack`, Run setup "The hack re-posed", default on; needs the taunt)

Why it never read: not only the twist. `handLayer` (10a_layer) pins BOTH her hands to the ground by IK from the trip to the hang
(the clawing), so through open20's taunt the keyed arm angles were mostly overridden: the blade arm stayed on the ground.

Now, with the toggle on:
- Her (10_pose, `if (HACK21)` before open20's block): through the taunt she lies on her RIGHT side over the log, propped on her
  right hand (planted by the hand layer, not clawing), chest and face to her left, so the machete arm (left) is the free one on top.
  The blade arm is driven by IK from the pose: guard (blade levelled at the feelers for the whole taunt), wind-up (fist up past her
  ear, elbow leading, torso opening), the cut (a chop down the vertical plane through her shoulder and the spot where the feeler
  hangs, 0.24 s), follow-through to the ground, then the blade comes back up between them, and that raised arm is the one the wrist
  feeler takes (the IK target rides out to where the keyed hauled arm is before it lets go).
- The feeler (13a vbTauntPt, v.i === 2): it comes at her face from her left; after the feint it hangs 0.95 m from her head, inside
  her reach, and whips back and up 0.4-0.65 m as the blade comes (TAUNT_FEINT + 0.37..0.52). It starts gathering later (the taunt
  hold ends at tC - 0.14, was tC - 0.55), so the whip is not swallowed by the gather.
- Lenses (14_camera, the `HACK21 ?` list): the taunt's four shots keep their names and start times and stand on her left now.
  "The hack (it misses)" is closer (1.4 m), at 45 degrees over the feeler's shoulder: her face, the raised blade and the feeler in
  one frame; it settles with her after the miss.
- Face (11c): her eyes go left to it (eyeX), the snarl starts with the wind-up (TAUNT_FEINT + 0.13, was + 0.22).
- Sound and line: untouched (swipe at TAUNT_FEINT + 0.48, "Get BACK-!" at + 0.42; the blade crosses the spot at about + 0.50).

Numbers (ps1): the feeler hangs at (-0.08, -0.70, 1.06) from her pelvis until 16.76 and is at (-0.27, -1.10, 1.59) by 16.88; the
blade passes within 0.20 m of where the tip was 0.08-0.2 s earlier (sampled every 0.04 s; it crosses the spot between samples)
while the tip itself is 0.56 m away, and 1.1 m away a frame later. Joint steps at 60 fps, 14.25-18.2 s (tools/joint_snap.js):
the only steps over 120 mm are the cut itself (seven consecutive frames of 143-189 mm, a swing, 10 m/s at the hand), the yank of
the wrist grab (up to 152 mm) and the old kick at 17.77 (239 mm, her right foot, there before). No single-frame pops (two were
found and fixed on the way: an elbow flip in the wind-up, 207 mm, and a 1 m hand snap at the hand-over to the wrist grab).

Gates: seek_test OK on ps1 and detailed. still_ab with `snaptrap-open-hack=off` against the build before this batch (ps1):
0.000% at 15.5, 17.9, 22, 40; 0.001-0.015% (max step 3-6) at 16.3, 16.6, 16.9, 17.3, 17.6, where the old build against itself
gives 0.003-0.009% (max step 4-6): the same noise. clip_check 12-42 s: ps1 3 bad steps, the same three open20 listed (worst
-20.5 mm, a foot at 22.0); detailed 8 bad steps, worst -48.1 mm (a hand on the lip at 19.45): open20's figures exactly.
Clip: `docs/img/r21/open/b1_hack_ps1.mp4` (14.1-18.1 s), sheet `b1_hack_sheet_ps1.png`, detailed stills `b1_hack_det.jpg`.

Still wrong (blunt):
- For about 0.4 s after the miss (17.0-17.4) she is slumped with her head low at the frame's bottom right before the blade
  comes back up; it is a beat of nothing.
- In "They rise" and "It comes for her" her face is small (the lens is 1.5-2 m off); only the hack's lens is close.
- She hovers: over the log her hips ride at 0.45-0.55 m on a straight prop arm; it reads as shoved up on one arm, but nothing
  shows her weight on the log.
- The blade continues her forearm (the machete's fixed grip), so the chop is a straight-arm chop; no wrist snap.
- On the cut frame (16.91) the blade's tip leaves the left edge of the frame.

## Batch 2: her idle motion keeps its timing when shots are inserted (toggle `snaptrap-open-phase`, Run setup, default on)

`openPh(t)` (01_core) is the scene clock with this act's inserts taken out. It steps back at the END of each insert, which is a
cut in both cases ("Her face: what's that?" at T_CAMP + CAMP_X, "Wrist vine" at T_TAUNT1). With no insert it is t.
On it now: every raw-time sine and noise in 10_pose poseBase (kicks, pedalling, swing, drag noise: 28 lines), the slide into the
throat (swallowPose's first block, to T_GULP + 0.45), bgStruggle, the feelers' sways (13 / 13a, four places), the clawing cycle
after the taunt (10a clawHand: its phase and where each plant was), and 10a lifeLayer (struggle noise and breath) up to
T_GULP + 0.45, with a 0.3 s cross-fade of the two noises there (no jump, no speed-up).
NOT on it: from T_GULP + 0.45 her pose is the gullet's code (swallowPose's second block, gulletStages), on the scene clock as
before; the sways of coat, hair and tail (11_apply_pose, one clock for the whole film); the maw's own breath and quiver
(12_maw_anim); breath and noise after the throat.

Check (new tool `tools/open_phase.js`: joints at t with the inserts off against t + 4.9 with them on, stepped play, every 1/40 s):
before, hands and feet differed by 30-500 mm through the whole hang (12.9-21.6); now under 8 mm everywhere from 13.4 to 20.5
except two steps at 17.75-17.775 (her right hand, 300 mm: a transient in the bite I did not trace), plus the first 0.4 s after
the taunt (the hack's arm being hauled out: new behaviour) and from 20.6 on (the gullet's code).

Gates: seek_test OK on ps1 and detailed. still_ab (ps1) with the toggle off against batch 1: 0.000% at 20, 22.5, 24, 26, 40;
0.024% at 18.3; 1.3-2.7% at 9, 13 and the first sample (the spark/dust times open20 lists). With the toggle ON and both inserts
off against batch 1 with both off: 0.000% at 8, 15, 17.6, 19, 21, 35; 0.013-0.033% at 4, 10.5, 13.4 (dust).
clip_check 12-42 s with the inserts on is now the no-insert film's result moved 4.9 s, and that is WORSE than the lucky phase
before: ps1 7 bad steps (was 3): a hand -44.6 mm at 19.30 (going over the lip), her hands -28..-44 mm at 22.45-22.60 (the bite),
a foot -1.8 mm at 21.80, a finger -11.2 mm at 26.20. Detailed 12 (was 8): the arms on the lip 19.3-19.7 (worst -52.0), a foot
-9.1 at 21.95, fingers -16..-34 at 22.45-22.55. These pokes were always in the film without inserts (clip_check with both
inserts off: 9 bad steps, worst -58.5 mm at 17.65); they are now the same frames whatever is inserted, so a fix will hold.
Not fixed in this batch.

## Batch 3: the hack's five follow-ups (same toggle, `snaptrap-open-hack`)

- The slump after the miss: the blade starts back up at TAUNT_FEINT + 0.62 (was + 0.78) and she rolls down less (twist -0.7, was
  -0.45); the snarl holds until + 1.02 (terror was at + 0.75). About 0.2 s low now (17.0-17.2), was 0.4.
- Her face in the first two taunt shots: "They rise (past her)" stands 1.5 m off (was 1.9), "It comes for her" 1.1 m (was 1.45).
- The prop arm: her hand is planted nearer and wider (0.6 ahead, 0.26 out; was 0.8, 0.1), so the elbow is bent; she shoves up
  3.5 cm off it into the swing.
- The wrist: the blade lags her fist 0.6 rad through the wind-up and snaps 0.45 rad past it as the cut lands
  (10_pose hackWrist, applied to the machete about her fist in 13_vines macheteAt).
- The cut frame: the hack's lens stands a little wider to the side and looks further toward the feeler.
Gates: seek_test OK on both models. still_ab with the toggle off on both sides against batch 2 (ps1): 0.000% at 14.6, 15.5,
16.2, 16.6, 16.9, 17.3, 17.8, 22, 40. joint_snap 14.25-18.2: only the cut (4 frames 173-187 mm) and the old kick at 17.77
exceed 125 mm. clip_check ps1 12-42: the same 7 steps as batch 2 (the hand at 19.30 is -25.6 mm now).
Note: the toggle ON against OFF differs later too (4.6% at 22 s, 0.45% at 40 s): the wrist feeler keeps the length it had out
at the grab, and its tip is somewhere else at the grab now. Not checked further.
Clip: `b3_hack_ps1.mp4` (14.2-17.9 s), sheets `b3_hack_sheet1_ps1.png`, `b3_hack_sheet2_ps1.png`.
Still wrong: she still dips for 0.2 s after the miss; the prop arm's bend is modest and nothing presses into the log; the
wrist snap is on the machete only (her hand does not turn); not re-rendered on the detailed model after these changes.

## Batch 4: acting in "The last camp (her face)" (toggle `snaptrap-open-campact`, Run setup, default on; needs the camp shot)

- Her (10_pose, the camp block): in the shot's 1.5 s her head sinks to the skull and stills (0-0.45 s), a swallow (a small
  chin dip at 0.55-0.95), her machete hand draws in and tightens (0.7-0.95), her head and ears come up (1.0-1.4), into the
  existing double take.
- Face (11c, FACE20 cue form): eyes down on the skull with a sad brow, lids lower and the mouth pressed on the swallow, a blink
  at T_CAMP + 0.64, then "uneasy" with her eyes up at T_CAMP + 0.98.
- The line is split: "...somebody camped here." stays where it was (in the shot before); a new second half "...and left
  everything." is on her face, T_CAMP + 0.3 .. + 1.1 (BARKS; snd20 told).
- The lens (14_camera, the same shot, same name and time): at the old distance (3.5 m) under her hat brim nothing could be
  read. With the toggle on it stands half way in (1.7 m), low (0.3 m) and 0.55 m to her right: her face three-quarter under
  the brim, the machete hand in frame. The bones are no longer the foreground (the lantern is): a loss.
Gates: seek_test OK on both models. still_ab with the toggle off against batch 3 (ps1): 0.000% at 5.75, 6.3, 6.9, 7.15, 7.5,
22, 40 (1.333% at 16.5, the spark figure). joint_snap 5.6-7.4: largest step 44 mm.
Clip: `b4_camp_det.mp4` (5.0-7.5 s, detailed), stills `b4_camp_det.jpg` (top row is the lens used).
Still wrong: the swallow is a chin dip and a mouth press, there is no throat to move; on PS1 her face is a few texels at this
distance (not looked at); the skull is out of frame, so "looks at the skull" is carried by her eyes only.

## Batch 5: the gulp look (toggle `snaptrap-open-gulp`, Run setup, default on; 1.0 s longer)

Two anchors, as the brief asked: `T_GULP` is the gulp instant (the funnel's ring, cinch and slack, the slow-motion, "NO-", the
gulp sound and sting, the lens kick); `T_THROAT = T_GULP + GULP_X` is the throat taking her. Every offset of 0.3 s or more that
was written from T_GULP is written from T_THROAT now (pumps, bites, THR_MK, barks, face cues, sounds, shots; 14 files).
FILM_INSERTS has the row `open-gulp` at `T_GULP + GULP_H` (0.3). T_SQUEEZE and everything after carry GULP_X.

- What is held: 0.3 s after the gulp the throat has parted, dropped her in to the chest and shut on her. The film waits one
  second there, before the first bite. What straddles that instant (her slide `slipIn`, the throat ring's opening, the
  gullet's hug and wrap, the gulp blend of her pose, the tube's light and sky) runs on `gulpW(t)` (01_core): the throat's
  clock slows to a stop over 0.14 s, drifts back 0.14 s of itself over the middle, picks up again. After it `gulpW = t - 1`.
- No new cut: the lens is still "Dragged down (one take)" (its dive runs on gulpW, so it waits above her; it eases 20% in on
  her face through the second). The shot list is the old one, every later start exactly 1.0 s later.
- Her (10_pose, the swallow's first block): caught at the chest she slaps both hands out onto the funnel's wall, shoves up
  against it (elbows straighten, back arches), head back, then her arms fly up as it takes her. Face: choking as it shuts,
  pleading eyes straight up, strain on the shove. A new line in the hold: "...wait- WAIT-" (T_GULP + 0.72 .. + 1.22).
- Her idle sways from the throat on (`t * rate` in 10_pose from bgStruggle to the end of swallowPose, 10a lifeLayer) are on
  `gPh(t)`: the scene clock with the held second taken out (gliding over it). So after the hold her motion is the old film's.
- Found on the way: 14_camera had literal windows `31.5 + OPEN_S` etc. (gspShots, boldGulShots, cutLocked) that did not know
  a later insert; "The nozzle (it spits)" vanished. They carry `OPEN_S + GULP_X` now.

Gates:
- Toggle off against the build before this batch: still_ab 0.000% at 16 times on ps1 (6 .. 95 s) and 6 on detailed.
- seek_test OK on both models.
- Insert check: open_shots lists identical with later starts shifted by exactly 1.0 (empty diff). open_shift (seek; lens,
  pelvis, head, hands, fov at t off against t + 1 on, 25.4 .. 96 s, 202 times): 1 differs, the fov at 25.40 (the gulp's lens
  kick is still decaying there in the old film: it belongs to the gulp instant). Before the sways were moved to gPh: hands
  0.3-0.4 m off at 7 times.
- open_phase (stepped play, all joints, 25.4-47): right after the hold 120 mm (her feet: the wall's state differs), then
  10-25 mm at hands and feet for the rest. Not zero.
- clip_check 12-43 with the toggle on: ps1 6 bad steps, detailed 5, all in the funnel near 22.5 s (the known ones; before
  this batch 7 and 12). None in the held second, none in the gullet. Narrow run 24.8-27.6: 0 on both.
- wrack_check (ps1, T_SQUEEZE - 4.6 .. + 12.6): off / on: ring speed over her 0.64 / 0.62 m/s, wall jitter p95 1.08 / 1.12,
  her spine and head jitter p95 0.45 / 0.54 (p99 2.21 / 2.44), squash peak 51 / 51 %, rows touching 85 / 85 %.
- joint_snap 24.9-27.4: largest steps 125 mm (a foot, at the gulp, as before) and 97 mm (her hands slapping out, and flying
  up at the end). The 211 mm eyelid step at the first bite is in the old film too (223 mm).

Clips: `b5_gulp_ps1.mp4`, `b5_gulp_det.mp4` (24.3-27.8 s), sheet `b5_gulp_sheet_ps1.png`.

Still wrong:
- The funnel's first ring is not what the second shows: it runs down past the lens during the drop (the take is beside
  her then). What is seen from above is the throat's mouth shut on her, the cinch round it and the walls going slack.
- Her spine and head jitter figure is a fifth higher with the toggle on (0.54 against 0.45 mm/frame, "low" is under 0.4).
- Her hands land on the wall by pose only (no IK onto the surface); clip_check finds no poke, but they are not planted.
- The clock's small drift back lets the throat's ring reopen a few percent in the middle of the hold. Not seen at film
  speed in the clips, but it is there.
- The other 1 s in the sound: the bed runs on; only the line is new. snd20 has the anchors.
- A stray file `/shots_off.txt` was written at the container's root by a mistyped check (outside the repository).

## Batch 6: the chop as one arc, pops eased (toggle `snaptrap-open-ease`, default on, for what is outside the hack)

From the parent's list (qa20 Q49, end20's whole-film run). Gate: `tools/bone_turn.js --from 1 --to 30`.
- The chop (under `snaptrap-open-hack`): 0.27 s, an arc of 2.75 rad at 0.6 m (inside her reach: the target used to jump to
  1.3 m in 0.1 s and the arm snapped straight). The elbow's IK hint lay IN the chop's plane, so the arm passed along it twice
  and spun round it in one step (52 deg at the cut, 47 deg on the recovery, 61 deg as the IK blended in at 14.58, 39 deg at
  14.31): it points out of the plane now (HACK_AX, to the side). With end20's net OFF there is no arm step over 18 deg from
  14.1 to 17.66 on either model. A lost line (her head turn over her shoulder sat inside a comment since batch 3) is back.
- The landing: the feeler whips ASIDE (0.42 m) instead of up and out of frame; the hack's lens looks 70% toward the point
  between her fist and the feeler's tip from the cut to 0.85 s after the feint. Blade and feelers share the frame.
- "ROAR: her face" 10.75-11.08: her left leg turned 110-121 deg in a frame, three ways at once: the scrambling foot's target
  came within 0.09 m of her hip joint at its own height, and the knee hint (forward, fixed) lay along the leg. Now the foot
  swings out to its side, her hips ride up over a foot drawn in under them, and the hint is computed across the leg.
- "The last camp" 4.63: head 43 deg a frame, twice: the look at the pack began while she was still turning and the pack
  passed behind her. The look begins 0.35 s later, when it is in front of her.
Gates: bone_turn 1-30 (default toggles): ps1 31 -> 22 frames, detailed 24. seek_test OK both. still_ab with hack and ease off
against the build before (hack off): 0.000% at 12 of 13 times; 1.333% at 14.6 (see below).
Not fixed (bone_turn, ps1): the trip (13.79 elbow 26 deg, 14.05 root 9.9 cm, tail 33 deg); the drag's yanks 17.77-17.79 and
18.47-18.50 (root 8-9.5 cm a frame: by design, they are yanks); 19.71 right shoulder 35 deg; 21.05 left shoulder 47 deg;
22.65 both arms 30-42 deg; 23.65 tail 106 deg; the head at each throat bite (26.5, 27.1, 28.3, 28.9: 40-43 deg, the gullet's);
the hand-over to the wrist feeler at 17.84 is 28-30 deg with the net off (the keyed arm itself whips there).
The "1.333% / 2.667% at the first time sampled" (the parent: dev differs from itself at 16.0): it is the letterbox. The
difference image is two 4-pixel rows, the bars' edges at top and bottom; it comes and goes with machine load, at whatever
time is sampled first after start, and never on a later sample. The bars ease in on the wall clock. Not film state.
Clip: `b6_hack_ps1.mp4` (16.2-18.0 s).

## Batch 7: the skull in "The last camp (her face)" (under `snaptrap-open-campact`)

Her face is 2.4 m from the skull and the film's lens does not zoom, so "skull large in the near foreground, her face
three-quarter above it" cannot be one still frame. The shot opens 0.5 m behind the skull, 13 cm off the ground (the skull
bottom-left, a rib beside it, her whole figure beyond, eyes going down to it), and eases 0.8 m over it toward her through the
1.5 s, ending on her face and the machete hand (the swallow, the grip, eyes up). Same shot name and times.
Gates: seek_test OK (ps1); still_ab campact+hack+ease off against the build before: 0.000% at 3, 5.8, 6.4, 7.1, 9.
Clip `b7_camp_ps1.mp4` (5.0-7.5 s), stills `b7_camp_det.jpg`.
Still wrong: the skull is in frame only for the first ~0.6 s; at the very end her head has turned away into the double take
(as before); the lantern's light does not catch the skull (it is lit by the scene only).

## Batch 8: the hand through the lip, the one-frame arm jumps, the letterbox (under `snaptrap-open-ease`, except the bars)

- 19.30 "the hand over the lip" (clip_check: 25.6 mm ps1, 8.6 mm detailed): between the last claw letting go (T_HANG - 0.1)
  and the grip on the lip taking hold (T_HANG) her right hand fell back to its keyed pose and passed THROUGH the lip, low.
  The claw layer now carries it up over the lip (16 cm) and down onto the grip's own point (hangGripR, read once from the
  pose at T_HANG + 0.03). clip_check 17.4-20: 0 bad steps on both models (was 1 each).
- 19.71 right shoulder 35 deg, 21.05 left shoulder 47 deg, 22.65 both arms 30-42 deg: one fault. `rigAt` (13_vines: the
  lazy samples "where is her hand at time X" for the anchored machete, the tooth, the feelers' entries) poses her at another
  time and then puts her back with the BARE pose, losing what the frame had already done to her after the pose: her arms
  jumped for the one frame each sample first ran in. It now puts every bone back exactly as it was. All three gone.
- The letterbox bars had a CSS `transition: height .25s linear` on top of a height that is already eased on the film clock:
  the first frame sampled after a seek depended on the wall clock (the "1.333% / 2.667% at the first time sampled"). The
  transition is removed (not behind a toggle: it was never a function of film time). 3 parallel first samples at 16.0: 0.000%.
Gates: bone_turn 1-30 ps1: 22 -> 17 frames. still_ab ease off against the build before: 0.000% at 12.5, 19.3, 19.72, 21.06,
22.66, 26. Left: the trip (14.05-14.10: root 9.9 cm, tail 26-34 deg), the two drag yanks (17.77, 18.47: deliberate),
23.65 tail 106 deg, the head at each throat bite (26.55, 27.15, 28.35, 28.95: 40-43 deg).

## Batch 9: the head at each throat bite, the tail at the snap (under `snaptrap-open-ease`)

- 26.55, 27.15, 28.35, 28.95 head 40-43 deg: the ring's hit goes 0 to 1 in 0.03 s (spsHit) and her head went down with it
  in that one frame (spsPose +0.3, the struggle's throw toward its brace beat with bite^4, the throat stage's own terms).
  Her BODY's reading of the blow (`spsHitP`, used by chewPose and spsPose) is the mean of four trailing frames: the head
  follows the blow over four frames. The ring itself is not slowed (spsHit is untouched for the wall).
- 23.65 tail 106 deg: the tuck of her tail under the waist coil (vbTailTuck) stopped dead at T_SNAP with its weight at 1.
  It lets go over 0.4 s.
Gates: bone_turn 1-30: ps1 17 -> 8 frames (detailed the same list). What is left: 13.785 left elbow 25.7 deg (the slash's
strike, 0.7 deg over), 14.047 root 9.8 cm and 14.072 tail 33 deg (the drag's surge after the slash: DRAG_SURGES[2], a third
deliberate yank; the tail on the ground follows it), and the two named yanks (17.77-17.79, 18.47-18.50).
still_ab ease off against the build before: 0.000% at 23.7, 23.9, 26.55, 27.2, 28.95, 33, 40, 60. seek_test OK both models.
wrack_check (T_SQUEEZE -4.6..12.6) ease on / off: squash 51 / 51%, touch 89 / 89%, wall jitter p95 0.65 / 0.66,
her spine+head jitter p95 0.51 / 0.51 (p99 2.38 / 2.34).
clip_check 12-43: ps1 7 bad steps (5 = the funnel hand at 22.45-22.6, clamp18's; 2 = "gullet braid" 31.3, 42.95);
detailed 30, of which 22 are "braid" (her new braid in the funnel 24.9-26.85 and the gullet): not from this branch (the
build before these batches gives the same), and they depend on where the run starts (24.8-27 alone: 1 step, 15 mm).

## Batch 10: by eye, the two worst frames of the opening (two lenses, under `snaptrap-open-ease`)

Contact sheets of 0.5-24 s at 0.5 s on both models, then the weak places at 640x360.
- "The bite" (22.25-22.69): this is HER bite (jaws wide, head down on the feeler round her wrist, shaking it) and the lens was
  above and behind her: the back of her hat and her pack for 0.44 s, the film's one moment of her fighting back unseen.
  The lens is beside her now, below her face, on the side her wrist comes up, held off the funnel's wall like "Under the lip":
  her profile, her jaws, the feeler arcing over into her mouth. Three positions tried (the first two sat in the feeler's own
  path: it filled the frame for 3-4 frames).
- "Wide: toward the lip" (18.20-18.96): from 3.6 m she was a sixth of the frame's width, half the frame bare ground. From
  2.4 m and lower (0.38 m), looking 10% toward the pit: she is about 40% of the width, the feelers hauling her, the tooth and
  the maw's lip to her left where she is going.
Gates: still_ab ease off against the build before: 0.000% at 18.3, 18.6, 18.9, 22.3, 22.5, 22.66, 23. seek_test OK both.
Shot names and times unchanged. Stills `b10_bite_det.jpg`, `b10_wide_ps1.jpg`; clip `b10_wide_bite_ps1.mp4` (18.0-23.2 s).
Still wrong: in "The bite" her face is half behind her own shoulder from 22.54 on (her head is bowed INTO the wall: only a
lens between her and the wall would see it whole); the picture is canted about 40 deg (the lens looks up). In the wide the
tooth is still a column a fifth of the frame wide. A third weak place NOT touched: the first frames of "Please (over the
lip)" at 22.7-22.8 are mostly the lip. Seen, not mine to change without a say: the feelers' buds are yellow-green balls,
large in the new close frames (the rule against lime, and dots).

## Batch 11: the clawed-out ending (qa20 E1, E2, E6, E7; toggle `snaptrap-open-esc`, default on)

Tool: `tools/bone_turn.js --escape T` (new option: triggers the escape on the first frame at or after T and plays on).
Before (ps1): pressed at 21.0: root 49.2 cm in the frame of the escape, tail 60 deg, four root steps of 8-9 cm at +0.17 s,
arms 36-54 deg and 149 deg at +0.78..0.84 s (11 frames). At 19.0: root 14.9 cm, arms 43-107 deg (10 frames).
What was wrong, in order of finding:
1. The escape's pose starts from the KEYED pose at the escape instant with every layer that had hold of her let go at once
   (the feelers' pulls, hands, the hang). Now `escBlend` (17_game, after applyPose): her whole rig as the swallowed film has
   her at that instant is posed once (escape set aside; cached on escapeAt, so a pure function of it); every bone turns from
   there to the escape's pose over 0.35 s, always the same way round (three's slerp takes the shorter way EACH frame: between
   an arm up the lip and an arm reaching ahead the shorter way changed sides frame to frame, 114-159 deg). Her root is not
   blended to a frozen point: the gap between where she was and where the escape starts her is carried along and let go
   over 0.6 s.
2. Her hands went to the lip's grips in 0.15 s from wherever they were and stayed there while her hips went 0.45 m past
   them: the arms ended pointing back at the pit and flipped as the IK let go. Now the keyed arms reach up and ahead as
   before and from +0.25 s her hands are planted 0.95 m ahead of the lip, one each side; she hauls herself onto them. The
   targets do not move; elbow hints out and up.
3. easeOut on top of a smoothstep started the heave at full speed (8-12 cm a frame from the bottom of the hang): plain
   smoothstep, and no faster than 2.2 m/s on average (0.8 to 1.3 s by depth).
4. The hang's discount of the ground lift (10a ctHang) went to 0 in the frame of the escape, and the lift then took her as
   each part crossed the lip's edge (root steps of 8-12 cm): it lets go over +0.55..1.15 s.
E6: the act title is not shown from the escape on. E7: "...not today." once (the second came up under the card).
Gates (bone_turn, 60 fps, 25 deg / 8 cm): clawed at 19.0: 0 frames (ps1 and detailed); at 21.0: 0 (ps1 and detailed);
at 20.0: 1 (ps1: tail 38 deg at +0.42 s as it comes over the lip). The swallowed film is untouched: still_ab against the
build before, default toggles: 0.000% at 12.5, 16.5, 19, 21, 22.5, 30, 60. seek_test OK both models.
Stills `b11_clawed_at21_ps1.jpg` (+0.02 .. +3.5 s).
NOT fixed: the break-free ending ("escaped", before 18.5 s) has pops of its own, not from the escape instant:
pressed at 13.5: left leg 28-55 deg at +0.34, +0.78, +0.84 s, tail 37 deg at +1.66; at 16.0: left shoulder 34 deg at +0.3,
tail 37 deg and left elbow 30 deg at +1.67..1.74; at 18.2: root 11 and 8.5 cm at +1.53 and +1.64 s, 11 frames in all.
The first frame after the escape is an orange wash (the impact frame; not looked into). E3-E5 are cam19's and snd20's.

## Batch 12: the bite's lens, less canted

BITE_CAM [0.78, 0, -0.3] -> [0.8, 0.1, -0.12] (beside her, 12 cm below her face instead of 30): the lip's ring slopes about
20 deg in frame instead of 40, her profile is clear at 22.30 (jaws wide) and from 22.54 her face stays above her shoulder.
Still wrong: not within 10 deg; at 22.46 the feeler crosses the lower half of the frame over her face for a frame or two.
Stills `b12_bite_det.jpg`, `b12_bite_ps1.jpg` (ps1 not looked at after this change). seek_test OK (ps1).

## Left for whoever takes this on (not started)
- The break-free ending's own pops (batch 11, "NOT fixed"): gate with `bone_turn --escape 13.5 / 16.0 / 18.2`.
- "Please (over the lip)" first frames mostly lip (a higher lens was tried in batch 10 and was no better: reverted).
- qa #37: "It comes for her (her face)" is 0.4 s inside the taunt: merge or give it 0.8 s.
- "From below: her legs kick" in the throat hold shows no kick (cam19 has the lens).
- bone_turn 1-30 leftovers: 13.785 slash elbow 25.7 deg; 14.047 root 9.8 cm + tail 33 deg (the surge after the slash).
- face20 asked for a 10-15 deg head turn at T_CAMP + 0.8; their keys are off while campact is on, so it was not added.
- A stray file /shots_off.txt at the container root (written by a mistyped check in batch 5) could not be removed here.
