# Round 20, end20: the last act with both inserted beats on

Branch `claude/r20-end`, base v40.90. Toggle: localStorage `snaptrap-end20` = "on" (default) | "off" (v40.90 as was); a row in Run setup
("Last act fixes (round 20)", Stomach).

Anchors with both beats on (off = each minus 36.5 s): inserts 76.48 .. 112.98 (pool creature beat 76.48 .. 92.98, everter sequence
92.98 .. 112.98), T_CLENCH 114.75, T_FLOOD 117.35, T_SUB 121.62, T_STILL 124.45, T_BLACK 125.85, T_BONES 126.65, T_AFTER 130.85, card 133.85,
stats 135.85, end 140.25.

## How it was measured

- `tools/end_probe.js` + `tools/end_diff.py`: seek-stepped at film pace, beats on (112 .. 140.25) against beats off (75.5 .. 103.75): the shot,
  the lens, her bones, every number of her pose, the pool, per frame.
- `tools/end_play.js`: the page PLAYS (mode play, sound on, `__st.tick` at 30 fps), not seeks: a clip, her bones per frame, the UI, and every
  sound cue and bed parameter (AU.rec). Run from 108 to the end on and 71.5 to the end off, and 74 .. 114 (the inserts) on both models.

## Diagnosis

1. After the inserts (112.98 on) the film IS the off film, 36.5 s later: every shot cuts at its shifted time, the card, the stats and
   "Replay" come at the right times, the film neither ends early nor runs past its content; her pose matches to a few hundredths of a
   radian from 116 on. The literal-time theory is not the cause after the clench.
2. The faults are in the inserts themselves (the end of the film as the user sees it), in real play and in seeks alike:

| t (s) | fault | cause | state |
|---|---|---|---|
| 99.60-99.73, 100.15-100.33 (ps1); 99.63-99.9, 100.18-100.35 (detailed) | ALL of her jumps 0.54 m up and back, twice, for 6-8 frames each ("It comes at her") | 11b gutDepth: the gullet's axis was carried on past the cardia for ever, out over the chamber's roof. Pinned at the wall under it her head (0.3 m outside the rest chamber) read as nearer that tube than the chamber: the trunk push threw her up into it | FIXED (batch 1) |
| 108.15, 109.45, 110.53 | her whole body jolts in two frames on each spew (chest 17 cm, hands 40 cm a frame): sat back, then hunched with her arms over her face | 12dz evsHitEnv: the curl came in over 0.1 s | FIXED (batch 1): 0.24 s, from 0.05 s before the spew lands |
| 85.6-85.9, 89.75, 107.45-107.48, 109.25, 109.4 | her tail flips between hanging under her and up the wall behind her, 0.6-0.9 m in one frame | herContain's tail swing is two-valued while she is backed against the wall (tailBase 1.1-1.6 drives it into the wall) | open |
| 112.98-114.0 | her eyes: squint 0.85 -> 0 -> 0.93 inside a second as "The everter (close)" starts | the sequence's hand-back: her reaction to the earlier spew has run out over the 36.5 s | open (minor) |

3. Sound, for snd20:
   - The stomach wave ring that straddles the inserts fires its cues in the MIDDLE of them, where nothing is squeezing: `g_ron` at 90.95 and
     `crush` 0.8 at 98.70 (off film: 77.66 and 78.62, i.e. 114.16 and 115.12 on). 17_game:193 and 03_audio:96 take `_swT[i].map(evI)` and then
     lerp between the two mapped ends: a ring whose start is before the insert and whose end is after it gets its middle 18 s into the insert.
     The lerp has to be done on the evK clock and the result mapped with evI.
   - `ramp` (17_game, `sm(T_SPLASH, tsto(T_STILL, -0.4), t)`) is linear in scene time across the 36.5 s: heartRate is 9 bpm lower and
     tension 0.27 lower at the clench than in the off film, catching up by T_STILL.
   - After T_CLENCH every other cue matches the off film to the frame (206 cues compared).

## Batch 1

- `11b_body_proxy.js` gutDepth: once she is wholly in the stomach (T_FALL + 0.5) the carried-on axis closes GD_XT = 0.6 m past the cardia
  (its depth falls off 1:1 past that, no step).
- `12dz_sprayers.js` evsHitEnv: the curl under each spew over 0.24 s (minimal hook in acid18's file).
- `01_core.js` END20; `17z_setup.js` row.

Gates (batch 1): seek_test OK on ps1 and detailed. still_ab, `snaptrap-end20=off` against v40.90, ps1, 15 times 60 .. 131: 0.000% each
(136 differs 6%: the letterbox bars under the end card, a CSS transition on real time; v40.90 against itself differs there too, 1.3%).
clip_check 76 .. 126: her through the wall > 1 mm: 5 steps -> 0 (worst was -89.2 mm at 99.6, now +15.1 mm clear); tentacles 0 and 0.
Real play 74 .. 114 (ps1): frames with a snap (a bone > 12 cm a frame, tail > 30 cm): 34 -> 30 before the spew fix; the whole-body jumps
of 0.53 m (99.6, 99.75, 100.15, 100.35) are gone.

Clips (before | after, film lens, real speed): `docs/img/r20/end/b1_teleport_99-100.8_{ps1,detailed}_before-after.mp4`,
`docs/img/r20/end/b1_spewhit_107.8-110.9_{ps1,detailed}_before-after.mp4`.

## Batch 2: the tail's flips, the black that never came, the frozen body

All behind `snaptrap-end20` (off = v40.90, pixel for pixel).

1. **Tail flips in the stomach** (0.6 to 0.9 m in one frame at 85.6, 85.9, 89.75, 107.45, 109.25, 109.4; both models). Cause: in the stomach
   herContain's swing-in for the tail has two answers at the wall and picks either from frame to frame; round 19's tail calm (tailCalm2)
   only ran in the gullet. Fix (11a, minimal hook): the same calm runs in the stomach from T_FALL + 0.5, with the stomach's faster
   constants (0.12 s, 0.05 rad a frame), eased in over 0.4 s.
2. **The film never went black** (17_game). Round 16's bold gulp floor `fade = lerp(0.58, 0.9, ..)` was meant for the snap, but it had no
   end: it held the picture at 0.9 for the rest of the film. So at the end: no fade to black as she goes still (T_BLACK - 1.1 .. T_BLACK),
   "Under (section)" hard-cut to "Later: the chamber, flooded" at full light, "Later" did not fade up to 0.75 and out again, and the
   aftermath did not fade up. The sound already goes quiet for that black (03_audio `dark`), so picture and sound disagreed: a big part
   of "the end falls apart". Fix: the floor ends at T_IN + 0.6, where the gut's own fade line has reached the same 0.9 (no step).
   Now: she goes limp, the light goes with her (124.75 .. 125.85), 0.8 s of black, "Later" fades in and out, black, the clearing fades up.
3. **Frozen pose 124.45 .. 126.65** (10b). After T_STILL her pose did not move at all for 1.8 s (a freeze frame under a moving pool).
   New `stoDrift`: from T_STILL - 0.2 she sinks a little, rolls, her head lolls, jaw slack, knees, arms and tail ease. Slow, no tremble.

Gates (batch 2): seek_test OK on ps1 and detailed. still_ab, `snaptrap-end20=off` against v40.90, ps1, 18 times (60 80 85.9 89.75 95
100.2 107.45 109.4 113 116 120 124 125 125.6 126.3 127 130 131): 0.000% each. clip_check 76 .. 126: v40.90 5 bad steps (worst
-89.2 mm) -> 1 step (the tail's tip, -14.5 mm at 106.9, one 0.05 s step: the calmed tail lags one swing-in; known, small);
tentacles through her 0 steps (worst 1.5 mm), through the wall 0 (9.0 mm). Real play 74 .. 114, frames where a bone moves > 0.25 m:
ps1 34 -> 2 (two hand frames at 109.47, 0.26 m: the spew's hit), detailed 64 -> 0.

Clips: `docs/img/r20/end/b2_ending_121-134_{ps1,detailed}_before-after.mp4` (left v40.90, right end20: the limp drift, the black, "Later", the fade up).

Still open: the GAME OVER card lands 1.4 s into the last wide shot, over the maw closing (next batch: hold the card back, a lengthening);
squint pops at 112.98 .. 114.0 where the everter sequence hands back; sound faults listed above are snd20's.

## Batch 3: the card waits for the maw (the film is 2.4 s longer)

The GAME OVER card came at T_AFTER + 3.0, only 1.4 s into "Aftermath: wide, it waits": it dimmed the picture and covered it while the
flaps were still closing (T_AFTER + 0.6 .. + 4.1) and before the feelers came back (+2.6 .. +4.5). The last image of the film, the trap
shut and waiting again, was never seen clean. `END_HOLD = 2.4` s (01_core, under `snaptrap-end20`) on T_CARD, T_STATS and T_END only:
the card at 136.25 (was 133.85), stats 138.25, end 142.65 (was 140.25). Nothing before the card moves. **Lengthening: +2.4 s.**
The `gameover` cue is on T_CARD + 0.3 and follows; 2.4 s more of crickets and the guttered lantern before it.

Gates (batch 3): seek_test OK on ps1 and detailed. still_ab `snaptrap-end20=off` against v40.90, ps1: 30 76 100 115 122 125.5 128 131.5:
0.000%; 132.8 and 133.5: 0.07% (noise: the lantern gutters on real time; v40.90 against itself differs 1.37% at both).
Real play 129.5 .. end, ps1: card 133.85 -> 136.25, stats 135.85 -> 138.25, last frame 140.25 -> 142.65; Replay button as before.
Clip: `docs/img/r20/end/b3_cardhold_129.5-end_ps1_before-after.mp4` (left v40.90, right end20).

## Batch 2b: the tail through the wall on PS1 (a regression of batch 2, fixed)

On dev v40.97 (batch 2 merged with lab19's and face20's work), `clip_check --models ps1 60 .. 131` gave the tail up to -265.7 mm through
the stomach wall, 37 bad steps (reproduced here: -336 mm at 106.3 .. 106.7, -69.5 mm at 85.95). Cause: batch 2's calm ran after the
tail's swing-in and eased towards it, so when her body is thrown the tail lagged behind and stayed out. My gate had run clip_check on
the default model only. Fix (11b, after tailCalm2; 11a `tailCalm2Keep`): in the stomach the wall has the last word: the tail is swung in
once more from the calmed pose (near last frame's, so the same one of the wall's two answers, no flip), and the calm remembers that pose.

Gates: clip_check 60 .. 131, ps1: tail 37 bad steps -> 0 (what is left on ps1 is qa19 #39, her shoulder at 99.5 .. 100.3, 17 steps,
worst -44.4 mm, there before batch 2); detailed: 0 bad steps. Tentacles 0 / 0 on both. Real play 82 .. 112 ps1, bone steps > 0.25 m: 1
(108.12, the cower's whip, #40). seek_test OK on both models. From now on clip_check runs on both models.

## Batch 4: her last fight under the acid (qa19 #42)

"Under" (122.7 .. 124.1) had no struggle: her held arms hung splayed and her hands moved 0.1 .. 0.2 m/s for the last second before she
goes still. All in 10b, under `snaptrap-end20`:
- both arms wrench at their coils in big strokes (2.1 a second, left and right out of step, up to 11 cm), her trunk twists and her head
  turns with them; the strokes weaken to under half by T_STILL and die into batch 2's limp drift;
- the under-acid heaves move her trunk 1.7x (they were 3 cm and 0.1 rad: nothing on screen), the last two heaves are stronger
  (0.45 -> 0.68, 0.25 -> 0.5; their bubbles and creak cues in 17_game scale with them), full arm hauls on each heave.
Real play, ps1, hand speed per quarter second: 122.5 .. 123.5: 0.2 .. 0.4 -> 1.1 .. 1.7 m/s; 123.5 .. 124.5: 0.12 .. 0.2 -> 0.45 .. 0.8 m/s
(weakening); largest step of any bone 7.4 cm a frame at 30 fps (no snap).

Gates (batch 4): seek_test OK on ps1 and detailed. still_ab `snaptrap-end20=off` both sides against the v40.97 merge, ps1, 10 times
100 .. 128: 0.000% each. clip_check 113 .. 127: ps1 0 bad steps (worst +15.1 mm), detailed 0 (worst +26.7 mm); tentacles through her
0 steps (1.5 mm), through the wall 0 (9.0 mm) on both.
Clips: `docs/img/r20/end/b4_under_121.3-126_ps1_before-after.mp4` (left v40.97, right end20), `b4_under_121.3-126_detailed_after.mp4`.

Still open (from the parent's list): #39 her shoulder through the wall on ps1 at 99.5 .. 100.3; #40 the cower in "It spews by her";
the 112.99 shoulder flip at the hand-back; #41 / #43 (the lens: with cam19); #8 the line; #14 the machete's fall; mob20's 6.4 s frame
at the end card.

## Batch 5: her shoulder through the wall on PS1 (qa19 #39)

clip_check `--models ps1`: her shoulder up to 44 mm through the stomach wall she is pinned to, 99.55 .. 100.3 (15 steps); detailed clean.
Probe: the pinned pose (10b herPinned) puts her shoulders 0.3 .. 0.4 m past the wall's rest surface, and herContain's stomach push
(capped 0.18 m) is used up; the ps1 model's wider shoulders are what is left over. (Adding her shoulders to the push did nothing: the
cap. Dropped.) Fix (10b herPinned, under `snaptrap-end20`, ps1 only, the everter sequence only): she stands 8.5 cm further off the wall.
The deeper cause (the pin's wall point in the narrow top of the stomach) is acid18's choreography; this only clears the model.

Gates: clip_check 60 .. 131 ps1: 17 bad steps -> 3, none hers to the shoulder (left: a finger -1.3 mm at 78.5 and her hand -8 / -16 mm
at 91.5 / 91.55, both in the first beat (ev19's), the hand is on v40.97 too); detailed unchanged (0 bad steps; the change is ps1 only).
Tentacles 0 / 0. seek_test ps1 OK. still_ab `snaptrap-end20=off` both sides, ps1, 80 91.5 96 99.6 100.1 104 110: 0.000% each.
Clip: `docs/img/r20/end/b5_shoulder_99-101_ps1_before-after.mp4`.

## Batch 6: she stays cowered through the spews (qa19 #40)

In "It spews by her" she waited in a casual pose (a hand by her hip, 107.4 .. 108.1), whipped into the cower at 108.12, and stood
upright for a sample at 110.30 between two spews. Cause: `evsHitEnv` (12dz, acid18's; hook) is one window per spew and they do not
overlap: the curl let go in the gaps and there was nothing before the first. Under `snaptrap-end20` a floor of 0.62 runs from 0.75 s
before A spews (eased over 0.6 s) to the deluge's end; each hit still curls her to 1 on top of it.

Gates: real play 105 .. 113.5 ps1, bone steps > 0.12 m a frame after the first frame: 2 (her tail's tip, 0.13 m at 107.42 / 107.47);
the 0.3 .. 0.44 m hand whips at 108.15, 109.45 and 110.55 are gone. clip_check 92 .. 114: ps1 0 bad steps (worst +13.5 mm), detailed 0
(+19.0 mm); tentacles 0 / 0. seek_test OK on both. still_ab `snaptrap-end20=off` both sides, ps1, 105 107.5 108.1 109 110.3 111 112: 0.000%.
Clip: `docs/img/r20/end/b6_cower_106.8-112.6_ps1_before-after.mp4`.

## Batch 7: her body's continuity through the beats (qa20 #31, #6, the first-step flips). Times on the v40.99 clock (+3.4 s)

New tool: `tools/bone_turn.js` (real play at 60 fps; every frame a bone's world rotation turns more than 25 degrees or her root moves
more than 8 cm, marked CUT if it is the first frame of a new shot, POP if not). On v40.99, 79 .. 118: 16 pops, up to 112 degrees.
All the causes were in how the cornered pose (10b `herPinned`) blends in and out, not in the poses lab18 / acid18 / ev19 supply:
1. **Head 61 and 112 degrees in a frame (107.39, 110.78), arms swapping (102.07)**: the side she turns away to and the hand that wards
   were picked by the SIGN of the angle to its mouth; as the mouth crossed in front of her both flipped. Now eased through the crossing.
2. **Both arms 102 / 59 degrees at 100.79, and 99 / 57 at 116.39**: the elbow's hinge (the IK hint) switched to the pin's at once when the
   pin's weight left 0. It now turns from the old hinge to the pin's over the first third of the blend.
3. **Her whole body 30 degrees in a frame at 116.09**: she turns right round to put her back to the wall (about -pi); the blend took the
   short way, which changes sides as the difference crosses pi while the pin eases out. In the everter sequence the turn is now always
   taken the same way round.
4. **Head 45 degrees at 101.04**: as she turns round, its mouth passes behind her, where the angle to it wraps. Behind her she no
   longer turns her head to it.
Also: on ps1 the stand-off of batch 5 is 10 cm (8.5 left one step of 3.8 mm after the merge).

Result, `bone_turn` 79 .. 118 at 60 fps: ps1 16 pops (worst 112 degrees) -> 9 (worst 49.5); detailed 16 -> 10 (worst 49.3).
What is left: 93.91 .. 93.94 her left arm 26 / 49 / 34 degrees: the machete stab itself (ev19's, a fast action by intent); 101.15 (31),
111.59 (26), 115.70 .. 115.73 (30 .. 47 on detailed, 30 on ps1), 115.95 (28): fast arm sweeps in the blends, next batch; 96.39 is on a true
cut (the first beat's pose ends on the frame the sequence's first shot starts: not seen). Root: no step over 8 cm.

Gates: seek_test OK on ps1 and detailed. still_ab `snaptrap-end20=off` both sides against the v40.99 merge, ps1, 9 times 93.9 .. 116.4:
0.000% each. clip_check 63 .. 135: detailed 0 bad steps; ps1 2 (her fingers at 67.10 / 67.15, -27 mm, the landing: not this batch's;
the everter sequence 95 .. 118: 0, worst +7.6 mm). Tentacles 0 / 0 on both.

## Batch 8: she is seen to go still (qa19 #42, second half)

Batch 2's limp drift mostly fell in the black. Under `snaptrap-end20`: the drift comes in over 1.25 s (was 2.4), and the fade to black
starts 0.7 s before T_BLACK (was 1.1): she is lit for a full second of "Under (section)" while her fight dies and she slumps.
Gates: seek_test OK on both; still_ab toggle off, 4 times 127.5 .. 129.3: 0.000%; clip_check 124 .. 131 ps1 0 bad steps, detailed 0.
Clip: `docs/img/r20/end/b8_goes-still_127.2-130_ps1_before-after.mp4`.

## Batch 9: her right arm at the catch again (qa20: 124.21, "At the surface (her face)")

`bone_turn` 117 .. 131: her right shoulder 53.5, 55.8 and 35 degrees in three frames at 124.21 .. 124.24, mid-shot. Probe: 0.2 .. 0.33 s
after tentacle B catches her right wrist again (TNB.wrR2), her hand's target is drawn from her chest out to the coil in a straight
line that passes 0.2 m from her shoulder; fix18's "keep it 0.45 m out" then swings the reach right round in two frames, and lab19's
hinge (reach x a fixed axis) reverses with it. (Two attempts on the hinge alone made it worse: 159 degrees. Dropped.) Fix, 10b under
`snaptrap-end20`: through the draw her hand goes out round her side (up to 0.28 m, a half sine of the catch's grip), so the reach
never nears her shoulder. Result: no frame over 25 degrees at 124.2 on either model; 121 .. 127 has 4 frames left, all 26 .. 30 degrees
(122.54 .. 122.56 her right arm, 122.84 her left: fast hauls, not flips).
Also seen, not fixed: her tail turns 25 .. 55 degrees a frame at 129.46 .. 129.64, in the black (the tail calm lets go at T_BLACK + 0.2): not on screen.

Gates: seek_test OK on both; still_ab toggle off 0.000% at 123.9, 124.2, 124.5; clip_check 119 .. 129: ps1 0 bad steps, detailed 0;
tentacles 0 / 0. Clip: `docs/img/r20/end/b9_recatch_123.6-125_ps1_before-after.mp4`.

## Batch 10 (on dev v41.02): her arms never whip; she takes the spews; no second black

Clock: +1.5 s on batch 9's (T_EVS0 97.88, T_SUB 126.52, T_BLACK 130.75).

1. **Arm rate limit** (11a `armCalm`, called last in 11b herContain; 17_game passes the shot's index). v41.02, ps1, 79 .. 131 at 60 fps:
   26 mid-shot frames over 25 degrees (102.50 both arms 128 / 85, 102.60 right 106, 102.65 left 104: "Her face: it unrolls at her", Q44;
   126.00 right 117: Q45; and 95.08, 95.41, 103.39, 113.09, 117.2, 120.2, 121.57, 122.85, 124.34, 128.1 at 25 .. 50). Every merge moved
   them: each is an IK target passing her shoulder or a hinge reversing in some blend. Now, from T_FALL + 0.5 to T_BLACK, each shoulder
   and elbow turns at most 12 rad/s (11.5 degrees a frame); slower motion is untouched; reset on a cut, a seek or a pause.
   Result: 0 mid-shot frames over 25 degrees on ps1 (the one flag left is her tail at T_BLACK + 0.2, in the black).
2. **The re-catch** (wrR2): with the toggle on, lab18's elbow rework + my round-the-side draw; off, the round 19 hinge exactly as on dev.
3. **She takes the spews** (12dz `evsImpact`, from spew21's impact data): A drives her left shoulder down and back, shoves her 10 cm to
   her right and turns her 26 degrees away, held for the 1.3 s, small shoves on the gobbets; B's splash: a duck to her left; the deluge
   presses her down and forward (7 cm rising to 17 cm, spine and knees folding), sagging through the 1.9 s, then the slugs. Eased
   envelopes only, no pulses.
4. **"It spews by her" no longer opens on the casual pose**: the cower floor starts 1.5 s before A (was 0.75).
5. **Q43, black twice**: the "Later" passage dims and comes up; never black a second time.
6. Fingers at 67.1 on ps1: now 0.7 mm, 0 bad steps.

Gates (merged build): seek_test OK; still_ab toggle off vs dev v41.02 0.000% at 102.5, 113.3, 116.5, 125.6, 126.0, 126.3, 134.6, 135.4, 136.2;
clip_check 64 .. 132 ps1: 0 bad steps, tentacles 0 / 0. Clips: `b10_unrolls_101.8-103.4`, `b10_spews_112-118.6`, `b10_later_134-137.5` (ps1, before-after).

## Batch 11: her face is under the surface when "Under" opens (cam19)

At the cut to "Under" (127.6) her head's centre was 10 cm under the surface, level with the lens: its top in the surface, her face up in
the amber ceiling for about 0.6 s. 10b under `snaptrap-end20`: she is drawn down 16 cm more over the 0.55 s before the cut (26 cm under at
the cut), and the extra eases out by 1.5 s after as her own sinking catches up; her held hands follow by 0.6 of it. The cut's time is
T_SUB + 1.08 as measured on v41.02: if the edit moves that cut, move `c`.
Gates: seek_test OK on both; still_ab toggle off 0.000% at 127.3, 127.7, 128.4; bone_turn ps1 125 .. 131: 0 frames; clip_check 125 .. 131
her body 0 bad steps on both. Clip: `docs/img/r20/end/b11_under-cut_126.9-128.7_ps1_before-after.mp4`.

## Batch 12: the deluge never lands on her upturned face (qa20 Q50, content)

12dz `evsImpact` under `snaptrap-end20` (deluge = T_EVS0 + 17.4 = 115.28): one glance up at the opening bulb (114.83 .. 115.07, over 0.2 s
before any fluid), then she ducks hard: chin to her chest, both forearms crossed over the crown of her head, spine curled; down before
first contact (115.42) and through the whole flow (to 117.32). Measured (head's forward axis, world y; -1 = straight down): -0.35 at the
glance, -0.83 .. -0.99 from 115.2 to 117.3; her hands 0.17 .. 0.25 m above her head's centre through the flow.
Limit: the cornered pose hands back at 117.3 .. 117.6 (the beat's end), so through the four slugs after the flow (117.4 .. 118.8) her
head is at -0.3 (level, looking a little down), not tucked. Never upturned.
Gates: seek_test OK on both; still_ab toggle off 0.000% at 115.0, 115.6, 116.8; bone_turn ps1 112 .. 120: 0 frames; clip_check 108 .. 120:
0 bad steps on both, tentacles 0 / 0. Clip: `docs/img/r20/end/b12_deluge-duck_114.6-118.6_ps1_before-after.mp4`.

## Batch 13: her guard stays up through the after-slugs; the arm net covers the whole film

1. **Guard through the slugs** (the parent's ruling). The glance and duck moved out of `evsImpact` into `evsGuard` (12dz), on its own clock
   and not the pin's weight (the pin lets go from deluge + 1.3; the beat ends at + 2.6): forearms over her head and head low until the
   last slug (deluge + 3.5 = 118.78), a flinch at each (spine, a 3.5 cm dip), lifting from 119.0. Measured head forward axis (world y):
   -0.79 .. -0.99 from 115.2 to 119.1 (limit asked: <= -0.6); -0.69 at 119.4, -0.3 at 119.7.
2. **Press-down halved** (4 .. 9 cm down, 3 cm forward; was 7 .. 17 and 6): under the thick column she dropped nearly out of the bottom of
   the wide. The curl carries the weight.
3. **Arm net for the whole film** (ruling): `armCalm(t, true)` from 17_game after pitAnim, outside T_FALL + 0.5 .. T_BLACK, at 18 rad/s
   (inside: 12). ps1 1 .. 66 at 60 fps, arm turns over 40 degrees in a frame, mid-shot: 9 (1.28, 2.58, 13.77, 14.31 at 115 degrees,
   16.86 and 16.87 at 62 and 96, 19.31, 22.78, 22.79) -> 1 (21.05, 54 degrees, on a cut the tool reads a frame late).
   The hack and the slash read as before (clip); the swing at 16.9 arrives a frame or two later.
   Not arms, not mine, seen in that run: her left hip and knee 155 and 113 degrees at 10.76 and 10.98 ("ROAR: her face"), head 43 at 4.63.

Gates: seek_test OK on both; still_ab toggle off 0.000% at 13.5, 14.3, 16.0, 40, 117.5, 118.5, 119.3; bone_turn ps1 112 .. 122: 0 frames;
clip_check 108 .. 121: 0 bad steps on both, tentacles 0 / 0. Clips: `b13_deluge-slugs_115-120`, `b13_hack-slash_13.9-18.1` (ps1, before-after).

## Batch 14: the "91 frames" at 120 .. 129 on dev head are a measuring fault, not her arms (tool fixed)

Dev head (after lab18 / clamp18 / sph18's squeeze) carries a non-uniform scale on her spine (0.86 / 1.05 / 0.89 at 120.9) and the inverse
on her shoulders. `getWorldQuaternion` of a sheared matrix swings 25 .. 40 degrees a frame with no bone turning: at 120.74 her left elbow's
own turn is 4 degrees, its parent's 0, the "world" reading 39. Limb directions (shoulder to elbow, elbow to hand) never move more than
9 degrees a frame through 120 .. 121.2. `tools/bone_turn.js` now multiplies the chain's own rotations (scale left out).
Re-measured at 60 fps: dev head ps1 118 .. 131: 0 arm frames (her tail at 130.95, in the black); this branch (dev head + b11 .. b13)
ps1 84 .. 131: 0 mid-shot frames. Gates on the merge: seek_test OK; still_ab toggle off vs dev head 0.000% at 14.3, 16.0, 17.0, 116.5,
118.5, 120.7, 127.7. (Dev head against itself differs 2.67% at t = 16.0 when that is the first time sampled: not this branch.)
Detailed 84 .. 131 on the merge: 0 arm frames. The last flag, her tail at T_BLACK + 0.2 (in the black): the tail calm now holds to her
last frame (11a, `SECG.soak` to T_HER_END under the toggle). bone_turn 128 .. 133: 0 on ps1 and detailed; seek_test OK; still_ab toggle off
0.000% at 130.5, 131.0, 131.4; clip_check 127 .. 132 ps1 0 bad steps. So 84 .. 131 has 0 mid-shot frames on both models.

## Batch 15: her pose for face20's "Her face: it burns" (117.88 .. 119.28), guard release retimed

On dev the shot showed her back: she was still ducked under her forearms (the guard held to the last slug), and face20's lens is set from
the way her face points on the shot's first frame; tucked past straight down, that was behind her.
12dz under `snaptrap-end20` (only when the shot is on, BURN_X > 0): the guard comes down from 0.3 s before the cut; `evsBurn`: trunk up
out of the duck's lean (pitch 0.16, spine 0.2), head level then dipping to her forearm from 0.9 s, both arms drawn in and low (under her
collarbone line), her left forearm in front of her, one eased shudder at 1.1 s; hands back over 0.5 s round the sequence's end.
Measured: her face to the lens 0.79 .. 0.83 (cosine) through the shot; was -0.5 (behind her).
OPEN, content, not mine: two slugs of spew21's deluge still fall over her head inside this shot (118.35, 118.95) with her face up.
Gates: seek_test OK on both; still_ab toggle off vs dev 0.000% at 117.0, 117.7, 118.4, 119.0, 119.6; bone_turn 112 .. 124: 0 frames on
ps1 and detailed; clip_check 114 .. 123 ps1: her fingers -16.7 mm at 119.9, 2 bad steps: the same on dev without this batch (-16.8, 2).
Clip: `docs/img/r20/end/b15_it-burns_117.3-119.7_ps1_before-after.mp4`.

## Batch 16: her tail never whips in the gut; her fingers stay inside the wall when she beats at it

1. **Tail** (the parent's whole-film bone_turn on v41.03: tail tip 30 .. 177 degrees a frame, 138 frames, 57.9 .. 62.7). Cause: no easing at
   all between T_SPHINCTER - 0.6 (56.6) and T_FALL + 0.5 (68.1): lab19's calm lets go through the cardia (eased, the swing-in lagged and a
   foot went out) and the stomach's started later, so each frame's wall swing-in was shown raw and it is two-valued. 11a `tailRate`, called
   in 11b herContain after the calm: from T_SNAP - 0.3 to her last frame each tail link turns at most 3.6 rad/s; then the wall swings it in
   once more (that swing held to twice the rate) so the wall keeps the last word. Not reset on cuts (reset there, the tail jumped 50 .. 160
   degrees at every cut). bone_turn ps1 54 .. 70 at 60 fps: 0 tail frames mid-shot and 0 on cuts (left: her head 25 .. 30 degrees every
   0.5 s, 58.6 .. 63.4, and a knee 40 at 58.17: lab18's).
   Not covered: tail0 / tail4 106 / 114 degrees at 23.65: that frame is the snap itself (her whole pose changes there), before herContain's gut pass.
2. **Fingers -16.7 mm at 119.9** (ps1, 2 bad steps; came in with the clench's retime: between the everter sequence and the clench she
   beats at the wall): her hands are reached in 35 mm further there (11b, after armCalm; also whenever the arm limit capped a turn).
   clip_check 117 .. 123: ps1 -0.5 mm, 0 bad steps; detailed 0.
3. Whole-film arm net, the parent's question (35 .. 47 degrees at 19.71, 21.05, 22.65): it runs there; each of shoulder and elbow is held
   to 17 degrees a frame, and the tool reads the chain's sum (shoulder + elbow + her body's own turn).

Gates: seek_test OK on both; still_ab toggle off vs dev 0.000% at 30, 58.5, 60.5, 62.5, 66, 119.9; bone_turn ps1 116 .. 123: 0;
clip_check 25 .. 70 ps1: funnel f2 -11.2 mm 1 step and stomach foot -368 mm 4 steps at 60.6: both the same on dev without this batch
(-11.2, 1; -356, 5): not the tail. Clip: `docs/img/r20/end/b16_tail-gullet_60-63_ps1_before-after.mp4`.

## Batch 17 (on dev with b10 .. b16): she cowers when "It spews by her" opens; the gut's light holds through the "Later" dip; arm net on applyPose

Clock: T_EVS0 98.88 (aSpew 113.88, deluge 116.28), T_CLENCH 121.05.
1. **qa19 40, "It spews by her"**: at herPinned's hit of 0.62 she knelt upright, elbows out, hands at her chest: it read as hands on her
   hips until A fired. 12dz `evsImpact`: over the 0.35 s before the shot's cut (the close-up before it keeps her face) and on to the
   roof's glance she is curled, head down, sunk 4 cm, both forearms up in front of her face, elbows in and down.
2. **qa19 53, the jungle's light in the stomach at the end of "Later"**: the gut's own lights went out over the last 0.5 s of the shot
   (12a), which the old black hid; with the dim dip they hold to the cut and only the exposure dips.
3. **Arm net**: the whole-film call now rides on applyPose (17_game), since her pose is applied again later in the frame and undid a cap
   put on after pitAnim; 12 rad/s from T_EDGE to T_SNAP, 18 elsewhere outside the stomach. ps1 1 .. 25: 21.05 (67 degrees) gone.
   NOT gone: 19.34 (right arm 61), 19.40 .. 19.72 (34 .. 39), 20.56 (39), 22.65 / 22.67 (33 .. 42): something else sets her arms
   after applyPose there; not found yet.
Gates: seek_test OK on both; still_ab toggle off vs dev 0.000% at 20.5, 22, 113.5, 114.5, 137.0, 137.6, 138.2 (the first time sampled
differs on dev against itself too: 8.7% at 20.5); bone_turn ps1 108 .. 124: 0; clip_check 110 .. 122: detailed 0 bad steps; ps1 her braid
-26.5 mm, 2 steps at 118.3 (dev without this batch: -66.7 mm, 8 steps: face20's braid in "Her face: it burns").
Clip: `docs/img/r20/end/b17_spews-by-her_112.2-114.4_ps1_before-after.mp4`.

## Batch 18: the arm net holds at both points in the frame (lip fight); final pass 60 s -> end

1. **Arm net, lip fight (19 .. 23 s)**: batch 17's frames that stayed (19.34: 61 degrees, 19.40 .. 19.72, 20.56, 22.65) were pitAnim's
   containment solving her arms again after applyPose (11b handReachIn). The whole-film net is now called at both points (applyPose and
   after pitAnim) and a second call in a frame is held to the same cap from last frame's final arms (`AC.P`), instead of putting the first
   call's arms back. ps1 1 .. 25: mid-shot arm frames 12 -> 3, all 25.4 .. 25.7 degrees (1.28, 2.58, 13.79: the walk and the trip, at the
   18 rad/s cap); 19 .. 23 s: 0.
   Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 14.3, 19.4, 20.5, 22.7, 113.5 (30 sampled first); clip_check 12 .. 24:
   ps1 funnel hand -44.2 mm, 6 steps at 22.5, identical on dev; detailed f1 -32.0 mm, 5 steps at 22.55 (not from this net: dev's ps1
   figure is the same with the net absent). Clip: `docs/img/r20/end/b18_lip-fight_19.2-21.3_ps1_before-after.mp4`.
2. **Final pass, 60 s -> end, both models** (contact sheets at 4 fps, 60 fps brightness at the two dark samples, bone_turn, clip_check):
   - 100 .. 134 s: 0 frames over 25 degrees or 8 cm on ps1 and on detailed; tentacles through her or the wall: 0 steps on both.
   - STILL WRONG, worst first, none in end20's files:
     a. her head ticks 27 .. 30 degrees in one frame every 0.5 s from 60.14 to 64.39 (9 frames, both models): "The folds: deeper",
        "It lets up (her face)", "The slam (behind her)". Lab18's head code; on her face in close-up it shows.
     b. her braid through the gullet wall 60 .. 67.6 (ps1 -89 mm, 67 steps; detailed -107 mm, 77 steps) and through the stomach wall
        at 64.4 on detailed (-396 mm, 5 steps); ps1 braid -26.5 mm at 118.3. Identical on dev: the braid follower.
     c. the cut into "Pounding (her face)" 72.23 and the cut at 98.88 are true cuts (pose changes on the cut frame): fine.
   - A black frame seen at 122.0 on the 4 fps sheet is the sheet's coarse step: at 60 fps brightness is level (34.4 -> 38.5 across the cut).

## Batch 19: head tick on the slams; "Her face: it burns" pose; the duck earlier; closer to the wall; the stomach's look holds to the "Later" cut

1. **Head tick 60.14 .. 64.39** (27 .. 30 degrees in one frame every 0.5 s, on her face in close-up). Cause: what her pose reads of the
   cardia's slam (10_pose `spsHit`, through `spsPose` and `chewPose`) came on over 30 ms. `spsHitP`: the pose's read comes on over 0.1 s and
   lands on the same mark; the ring still slams. Also the last squeeze's grip (`pumpGrip`, 60 ms) on her head/spine/face eased to 0.16 s.
   bone_turn ps1 50 .. 68: head frames 9 -> 1 (57.86, 25.4 degrees); left: knee 26 .. 31 degrees at 59.12 .. 59.17 (lab18's).
   detailed 56 .. 66: 2 frames. clip_check ps1 56 .. 68.5: braid in the gullet -32 mm, 22 steps (dev -87 mm, 31); two steps read
   "stomach braid -384 mm" at 64.35 / 64.45: the neck false alarm (the gullet's own figure there is -4 .. -13 mm).
2. **"Her face: it burns"** (the parent, from wear20's clip): her LEFT forearm comes up, elbow down, hand 30 cm in front of her face and
   11 cm to its left (tnBodyPt -0.17, 0.5, 0.36); she stares at it 0.5 s (head 0.2 rad toward it, from 0.2 s after the cut), then her
   face flinches away (0.16 rad the other way, chin up 0.14) with one shudder; right arm down at her side. She is up and still ON the cut
   (lift from 0.35 s before it, done at -0.01) so the lens, which reads her head on its first frame, does not depend on frame timing.
   Face to lens (cosine): 0.83 in the stare, 0.67 .. 0.73 after the flinch. On detailed the face and forearm read; on ps1 the coat
   leaves her face without features in this shot (not end20's: the deluge's coat).
3. **The deluge's duck 0.25 s earlier** (qa20): the glance from deluge - 0.7, the duck from deluge - 0.47: head down before the column lands.
4. **qa19 56, 106 .. 114 s, "sits on air"**: the ps1 stand-off from the wall (10 cm, batch 4, for her shoulders at the unroll) is let go once
   she has slumped: hips 35 -> 27 cm from the wall (centre), 11 cm of gap under her seat (was 16 .. 20). No directed lens in 106 .. 114
   shows her seat from the side, so this is by numbers only. clip_check 99 .. 120 ps1: 0 bad steps, shoulders 7.7 mm clear.
5. **qa19 53, the jungle's light in the stomach before the "Later" cut**: shot at 60 fps on both models: five passes (gut look 12d1, bold
   stomach 12d2, the coat 12dz, sky 16, tape look 16b, her wet look 16d) crossed to the clearing's look over the last 0.4 s before the cut
   (the pool went flat pale yellow from 137.85). `afterOut(t)` (01_core): under end20 they hold to the cut. ps1 and detailed: level to
   the cut (detailed luma 19 -> 20 over the last 0.5 s, then 29 on the cut).
Gates: seek_test OK on both; still_ab toggle off vs dev 0.000% at 57.5, 61.1, 62.65, 64.4, 108, 116.1, 118.8, 119.3, 137.9, 138.05, 138.3,
139; bone_turn 104 .. 123: 0 mid-shot frames on ps1 and on detailed; clip_check 104 .. 122: ps1 0 bad steps, detailed braid -31.2 mm, 3 steps
at 118.3 (the braid follower).
Clips: `b19_head-tick_60.9-63.0_ps1`, `b19_it-burns_118.6-120.3_ps1`, `b19_it-burns_118.6-120.3_detailed`, `b19_later-cut_137.55-138.2_ps1`
(all `_before-after.mp4` in docs/img/r20/end/).
Hooks outside end20's files: 10_pose (spsHitP, pgH), 01_core (afterOut), 12d1, 12d2, 16, 16b, 16d (one call each).

## Batch 20 (dev 357be89 merged): one turn at the unroll; ONE smoothing stage for the head's read of ring hits

1. **The turn at the everter's unroll** (face20 / the parent): her head went 70 degrees to look over her shoulder (headY +1.1 by
   EVS.face + 0.4), then her body made its half turn the OTHER way round and took her head 250 degrees through her back (4.45 .. 5.15).
   The body's turn is exactly pi, so neither way is shorter: it is now taken the way her head has already gone (10b: the wrap's seam
   moved from +0.6 to -0.6), over EVS.face + 0.22 .. + 0.8. Head heading: -146 -> -120 -> -89 -> -68 -> -36 -> -4 -> +23 -> +30, no
   reversal, done by EVS.face + 0.78, 8 degrees a frame at most. bone_turn ps1 100 .. 108: 0.
2. **One smoothing stage** (the parent): open21's four-frame mean and end20's eased attack both carried the name spsHitP (merge
   conflict). Now one function (10_pose): end20 on -> end20's stage alone (the read comes on over 0.1 s before the ring's mark, taken from
   the marks themselves so the throat gets it too); end20 off -> open21's mean (dev's path, pixel-identical). lab18's chewPoseH is not in
   dev yet: when it lands it must be guarded with !END20.
   Head, per hit, ps1 at 60 fps (peak degrees in one frame / degrees moved within 0.1 s):
   throat bites 26.4 .. 30.0: dev (open21's mean) 11 / 41 .. 47; this build 13 .. 14 / 53 .. 58.
   cardia slams 60.0 .. 64.0: dev 9 .. 11 / 37 .. 43; this build 9 .. 10 / 44 .. 51. Arms: spsWhip untouched.
   bone_turn ps1 22 .. 70: 5 mid-shot frames (elbow 25.1 at 33.75; head 25.4 at 57.86; knee 26 .. 31 at 59.12 .. 59.17: lab18's);
   detailed 46 .. 70: 2 (the same head and knee). Detailed 22 .. 46 was still running at the commit.
3. **Her tail "through the stomach wall" at the drop** (clip_check, -306 .. -344 mm at 62.1 / 63.3): not a real fault and not the rate
   limit: on those steps the tail is 20 .. 34 mm CLEAR inside the gullet (the same line's `gullet:` figure) and she has not reached the
   stomach; the tool scores a point in the cardia's neck against the stomach's wall as well (the foot's known false alarm, same size).
   Detailed 56 .. 70: tail never under +0.1 mm.
4. **qa19 60, her tail in front of her in the cower: NOT done.** P.tailSide / P.tailBase from the pose do not move it: in the stomach her
   tail is the simulated chain (it hangs, and the wall at her back brings it forward). It needs a side bias inside that simulation (lab18's).
Gates: seek_test OK on both; still_ab toggle off vs dev 357be89 0.000% at 26.6, 27.2, 61.1, 103.3, 103.8, 104.5 (30 first).
Clip: `docs/img/r20/end/b20_unroll-turn_102.6-104.4_ps1_before-after.mp4`.

## Batch 21 (dev 4e5e5c1+ merged): her tail to her flank in the cower (qa19 60)

In the "It spews by her" cower her tail hung in front of her, between her legs (113.6 .. 114.0). Tried first, no effect on the picture:
P.tailSide / P.tailBase, then a pull on the simulated chain's particles (even set straight onto the target): herContain's swing-in places the
tail's bones after the chain. So the bias is on the bones, in herContain after the first swing-in (11a end20TailSide, one call in 11b):
each link is turned toward a line out from the tail's root to her LEFT, then forward along her flank and down by her thigh. The calm and
the rate limit after it ease it; the wall's second swing-in keeps the last word. In over 0.6 s from EVS.aSpew - 0.95, out over 0.5 s
at the sequence's end. Touches lab18's files only by that one call.
Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 113.4, 114.0, 115.2, 118.0, 120.5; bone_turn 110 .. 122: 0 mid-shot on ps1
and detailed; clip_check 110 .. 122: ps1 0 bad steps (worst +3.2 mm), detailed 0 bad steps (worst +20.8 mm), tentacles 0 steps.
The unroll turn at face20's cut (now at EVS.face + 1.4): head settled at +29 degrees from EVS.face + 0.75, 0.65 s before the cut.
Clip: `docs/img/r20/end/b21_tail-to-flank_112.9-115.9_ps1_before-after.mp4`.

## Batch 22: the by-eye pass, 98 .. 138 (ps1 sheets at 5 fps + a 60 fps motion measure): she breathes between her reactions

No pop or wrong-way move found in the pass (bone_turn 102 .. 122: 0 mid-shot on both models). The five worst body-motion moments are all
the same fault: she is a statue between her reactions (mean joint speed, degrees a second, over 10 joints; her reactions run 50 .. 190):
1. 107.0 .. 109.4 (10 .. 17, 4 at 109.0): under the rearing everter.
2. 110.0 .. 112.4 (11 .. 15): the close-up while B's head goes by, 2.5 s.
3. 113.5 and 114.5 (7, 13): the cower's holds.
4. 117.0 .. 117.9 (9, 19): crouched under the deluge.
5. 119.0 .. 119.9 (11, 13): the burn's stare.
Fix (12dz evsBreathe, one call in the sequence's pose wrapper): a breath, 1.4 a second, sharp in and slower out: her chest heaves forward
from the wall 0.07 rad and her head rides it (about 2 cm), with a slow shift of her weight. A heave, not a tremble; pure in t; from
EVS.face + 1.0 to the sequence's end. It is SUBTLE: on the stills it is only just visible; not judged in motion by a person.
Looked at and NOT a fault: her arms in the burn after the clench (122.6 .. 131: forearms 25 .. 38 degrees a frame): by eye the elbow folds
in over 0.3 s, smooth. Not done: the 1.5 s she stands with one arm out at 120.3 .. 121.8, and the still drift under the flood 130 .. 131.4.
Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 105, 108.5, 111, 114.3, 117.5, 119.4; clip_check 103 .. 122 0 bad steps on
ps1 and detailed (tentacles 0). Clip: `docs/img/r20/end/b22_breathing_109.9-112.5_ps1_before-after.mp4`.

## Batch 23 (dev merged again): the burnt forearm against the dark wall; the root step at 98.9

1. **The burn pose's forearm** (wear20 / the parent): from the burn's lens her left forearm lay low across her chest, on the bandana, so
   the damage on its sleeve did not read. The 7 cm left / 4 cm up asked for did not clear her body (the lens sits to that side of her, so
   her chest stays behind the arm); the hand is now raised beside her left cheek (body point -0.31, 0.66, 0.2; was -0.17, 0.5, 0.36): the
   whole forearm stands against the dark wall, her face clear, the hand not across it. A bigger move than asked: 14 cm left, 16 cm up.
2. **The 35.5 cm root step at 98.9** (acid18's root_jump): it is ON THE CUT (shot 85 -> 86 at 98.888, 35.2 cm in that one frame; the
   frames either side move under 2.2 cm). Nothing to ease.
3. The forearm "rolls" at 122.6 .. 130.6: confirmed by eye in batch 22 as the elbow folding in, smooth; no change.
Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 118.9, 119.4, 120.0; bone_turn 116 .. 122: 0 on ps1 and detailed;
clip_check 116 .. 122: 0 bad steps on ps1 and detailed, tentacles 0.
Clip: `docs/img/r20/end/b23_burn-forearm_118.6-120.3_ps1_before-after.mp4`.

## Batch 24: acted beats in the still stretches; breathing x 1.5 at her shoulders and head

12dz evsAct (new, one call in the sequence's pose wrapper, before evsBreathe); each beat eased, pure in t:
- **Breathing** x 1.5, moved to her shoulders and head: the rig has no collar bones, so her trunk rocks back a little on each breath (lifting
  her shoulders), her arms ride up 1.6 cm with it and her head lifts (0.075 rad).
- **107 .. 109.4, under the rearing everter**: she presses back and down by degrees (hips 3.5 cm, knees giving) and her right hand creeps
  16 cm up the wall beside her for purchase. Her head already tracks its mouth.
- **110 .. 112.4, the near-brush: only the flinch is in** (0.15 s as it weaves closest: chin down, back curled, eyes shut). The turn of her
  face 14 degrees further from B, the chin tuck and the far hand coming up were built and TAKEN OUT: that close-up's lens and B's mouth
  both follow her live head. With the turn, B's mouth came down onto her head and then left the frame; with the tuck and the hand alone,
  B's head crossed the lens at 112.9. It needs the shot's owner (acid18) to let her head lead; the code's place is marked in evsAct.
- **The cower**: her arms tighten over her head on each wind-up (A's, then B's).
- **117 .. 117.9, under the deluge**: beaten down a little further by its weight, then one shudder (deluge + 1.25).
- **120.3 .. 121.8**: the arm she held out comes in: both hands to her left forearm, curled over it; let go 0.3 s before the clench,
  whose throw of her arms is as before.
Looked at on the DETAILED model too (4 fps pass, 106.9 .. 122.4): the same beats read; nothing through anything.
Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 108.0, 111.2, 114.0, 117.6, 120.8; bone_turn 104 .. 123: 0 mid-shot on ps1
and detailed; clip_check 104 .. 123: 0 bad steps on ps1 and detailed, tentacles 0.
Clips: `b24_rear-press-back_107.0-110.0_ps1_before-after.mp4`, `b24_deluge-burn-cradle_116.4-122.2_ps1_before-after.mp4`,
`b24_acted-beats_106.9-122.4_detailed_4fps.mp4` (docs/img/r20/end/).

## Batch 25 (dev merged): the cower's and the deluge's beats x 2; the near-brush's acting behind one switch; the flood is not still

- **Cower and deluge beats, judged on 30 fps strips**: at batch 24's strength neither read under the flying acid. Now the deluge beats
  her 4 cm further down with her knees giving and her back curling 0.16 rad, and the shudder is twice as deep; in the cower her arms
  pull in harder and she sinks 2 cm on each wind-up. The deluge's now reads on the strip (she sinks visibly into the pool, more curled).
- **The near-brush**: tried again with the chin tuck and the far hand alone (no turn): still wrong: her head sits lower and to the right
  in the close-up and B is out of frame 111.5 .. 111.8. All three (turn, tuck, hand) are built and held behind ONE switch in 12dz,
  EVS_ACT_NEAR = 0; only the flinch plays. For the trackers: evsActYaw(t) gives the turn she adds; the close lens (evsLook2) and B's
  aim (evsPlace) read headW() and sprHerFront(), which move with her acting.
- **Under the flood, 130 .. 131.4: withdrawn.** At real speed her joints turn 70 .. 160 degrees a second there (the heaves); the 5 fps
  sheet happened to sample alike poses.
Gates: seek_test OK both; still_ab toggle off vs dev 0.000% at 111.5, 114.2, 117.8; bone_turn 108 .. 122: 0 mid-shot on ps1 and detailed;
clip_check 108 .. 122: 0 bad steps on both, tentacles 0. Clip: `docs/img/r20/end/b25_cower-deluge_113.2-118.6_ps1.mp4`.

## Batch 26: she breathes through the whole stomach; the burnt hand open, beside her ear

Clock on this merge: T_FALL 68.60, T_CLENCH 122.55, T_FLOOD 125.15, T_SUB 129.42, T_STILL 132.25, T_BLACK 133.65. Everything below is by anchors.

**The "statue" measure, stomach before the everters and the flood** (real play, 60 fps, ps1; sum of ten joints' turn, degrees a second, per half second):

| where | measured | what is on screen |
|---|---|---|
| 74.5 .. 75.4 | 9 .. 10 | stood hunched, arms folded, a full second of no movement |
| 87.0 .. 88.4 | 5 .. 9 | her face close-up: head and shoulders frozen |
| 93.0 .. 95.0 | 10 .. 17 | |
| 97.0, 100.0 .. 100.9 | 15 | |
| 76.5 .. 85.5 | 19 .. 36 | low but moving |
| 123.5 .. 132.5 (the flood) | 64 .. 188 | never still: nothing to fix there |

**Fix (12dz evsBreathe):** the breathing of batch 22 began at EVS.face + 1; it now begins 3.5 s after T_FALL (eased over 1 s) and runs to the same end. Same rate and depth. No new beats were added here: the acted beats of this stretch are lab18's and ev19's and they read; what was wrong was the dead hold between them.

**The burn's forearm (the parent's ask), in the same commit:** her left hand goes 19 cm further back, beside her ear and behind the plane of her face (body point -0.27, 0.66, 0.01; was -0.31, 0.66, 0.20), and it is open with hooked fingers, not a fist: a new `open` field on a hand's IK target, read in 11_apply_pose (hook, under end20; off = the old grip exactly).
**Not judged from the burn's own lens**, because that lens is broken on dev in real play (reported, face20's): at the shot's first frame it is 10 m from her head, outside the plant, and eases in from behind her over 1.2 s; her face is never seen. Clip `b26_burn-hand_…` shows the wide before it instead.

**The doubled cower of batch 25:** looked at on a 30 fps strip against end20 off (114.6 .. 116.3): no pop, but at this wide lens the difference from off is slight: her arms are already over her head in both, and the extra fold is a few centimetres of a figure a sixth of the frame tall. It does not yet read as a new beat; it needs a bigger change of silhouette (open question for the next batch), not more of the same.

Gates (against the dev head merged for this batch): seek_test OK on both models. still_ab with end20 off: 0.000 % at 75.0, 87.6, 94.0, 115.4, 120.0, 121.0. bone_turn 70 .. 100 and 116 .. 123: 0 frames over 25 degrees outside cuts, both models. clip_check 70 .. 123: 0 bad steps, both models (stomach worst -0.2 mm ps1 at 86.1 against dev's +0.6; +4.6 mm detailed).

Clips: `b26_stomach-breathing_74.4-76.0_ps1_before-after.mp4`, `b26_burn-hand_120.2-122.0_dev-ps1-detailed.mp4`.

Hooks outside my files: 11_apply_pose.js (the `open` hand, two expressions on the finger-curl line).

## Batch 27: every shot's first frames, played (98 .. 150); the burn seen through its fixed lens

Method (the parent's): real play at 60 fps from 96.5, and at each cut the first frames against the tenth: lens travel, lens swing, her head's distance, and each joint's turn per frame. Seeked stills hide all of this.

**Lens:** no shot from 96.5 to 138.65 opens with a fly-in now. Travel in the first ten frames is 0.00 .. 0.04 m on all but three shots that follow her on purpose (123.73: 0.15 m while her head moves 0.25 m; 128.24: 0.12 m; 96.51: 0.23 m). The burn (119.39) is 0.00 m, 0.58 m from her head, her face from its first frame (the parent's fix, on dev). One to name: shot 90 at 110.49 (the near brush's close-up) swings 1.1 degrees a frame for its first ten frames with no travel: acid18's aim easing, small, not a fly-in.
Note: with `snaptrap-end20` off the burn's lens is the old broken one (the fix keys on END20_T): correct by the off-is-old rule, but it means nobody should judge that shot with end20 off.

**Pose, mine, fixed:**
1. 120.79, the wide after the burn: her left arm windmilled at the rate cap (8.6 degrees a frame) for 16+ frames, over 138 degrees. Cause: the burn's pose faded out and the cradle in across the cut, 0.5 s each, and the hand's straight path from beside her ear to her chest ran past her own shoulder. Both now change on the cut. After: 0.3 .. 0.6 degrees a frame.
2. 116.24, the wide under the deluge: her head turned 10 .. 12 degrees a frame through the first five frames (58 degrees). Cause: my glance up before the deluge was 63 degrees up in 0.1 s, held 0.02 s, down in 0.12 s, and the way down fell on the cut. Now up over 0.24 s, down over 0.3 s into the duck, a fifth less far. After: at most 6.5 degrees a frame (her arm), head 5.

**Pose, open:** 113.79 (shot 91): her head turns 11.7 then 9.2 degrees in the first two frames and stops (off: a steady 3). Under 25, not found yet which term. 123.13 and 123.73 (the clench): 8.6 .. 10.5 degrees a frame for 3 .. 8 frames; with end20 off the same move is a 16 degree single frame; this is the throw itself.

**Burn hand through the fixed lens** (played, both models: `b27_burn-played_*.png`): open hand with fingers reading on the detailed model, beside her head and clear of her face, forearm about 8 .. 10 % of the frame's width on the left.

Gates: seek_test OK both. still_ab end20 off 0.000 % at 116.1, 116.3, 120.5, 120.9, 121.5. bone_turn 114 .. 124: 0 off cuts, both. clip_check 114 .. 124: ps1 0 bad steps; detailed 1, her braid -5.7 mm at t = 114.0, the run's first sample: dev alone gives the same step when started at 114, and a run started at 112 gives 0 (braid worst +22.6 mm): the hair's cold start in the tool, not in the film.
Clip: `b27_burn-to-wide_120.5-121.5_ps1_before-after.mp4`.

## Batch 28: her body gives under each wall-only crest in the gullet

The parent: "gullet waves are the user's top complaint"; on each of clamp18's wall-only crests (PERI_VTC, 12a: 36.52, 42.48, 45.16, 50.48, 53.11 on this clock; read from the hook, never typed) she is shoved a step down the tube and her body gives.

**Pose (10_pose end20Crest, called last in the gullet pose, after the leg hold, which flattened it when called earlier):** the crest runs head to feet, about -1.1 .. +1.56 s round its crossing of her hips, and she goes in that order: head ducked as it lands on her crown (chin down 0.42 rad, not further: a face close-up sits on the 45.16 crest and her face stays in it), shoulders hunched and arms folded in as it takes her chest, knees tucked up as it reaches her hips (knee 1.25 rad), legs forced straight as it runs down them. Off in the choke and inside the cardia's ring.

**Travel (herMPeri):** as a crest crosses her hips she is shoved on over 0.6 s, the step taken back out of the 1.5 s either side so every anchor of her path keeps its value. The step is 30 % of what she travels in those 3 s anyway (at most 0.4 m), so the slide round it never runs backward: +0.26 m at 42.48 (peak speed 2.50 m/s, was 1.66), +0.25 m at 45.16 (1.51, was 0.73), +0.16 m at 53.11 (0.99, was 0.57). None at 36.52 (outside the stretches the waves carry her on) nor at 50.48 (she is held there); the pose plays at all five.

Seen in the section at 45.2 (`b28_crest-45.2_section_*.png`): knees up and the wall bulged round them, then drawn straight; dev: a straight plank throughout.

Gates: seek_test OK both models. still_ab end20 off 0.000 % at 36.5, 42.5, 45.2, 50.5, 53.1. bone_turn 34 .. 58: 1 frame off cuts on each model, the head 25.4 (ps1) / 25.2 (detailed) degrees at 57.86, "The last squeeze (her face)": dev alone has the same frame; none from the crests. clip_check 34 .. 58: 0 bad steps both models (gullet worst +12.1 mm ps1, +5.7 mm detailed).

Not looked at yet: the crests at 42.5 and 53.1 by eye, and the detailed model by eye.
Hooks outside my files: none (10_pose is shared: herMPeri one line, the call after gulLegHold).

## Batch 29: the cower before each spew changes her silhouette

The doubled cower of batch 25 did not read (both hands were already over her head). Now, before A's spew and before B's (12dz evsAct): she turns her shoulders and face away from the nozzle about to fire (its side found from the everter's own track, evsTrackA / evsTrackB), throws the arm on its side up and out between it and her head, and pulls the other hand in to her chest. Her face is never turned toward the stream.

Seen (ps1, `b29_cower_old-top_new-bottom_ps1.png`): at 114.45 one arm is up and out where the old pose was a hunched ball: a different outline, modest at the wide's size. In B's close shot (115.55) the raised forearm is large at the frame's right edge (about 15 % of its width) where two crossed forearms were: to be judged by the parent. Detailed model not looked at by eye.

Also looked at, batch 28's crests: 42.5 reads in the section (a knee up at 42.2 .. 42.6); 53.1 shows no give: she is inside the choke's hold there and the reaction is off in it by design; 45.2 on the detailed model reads (knees tucked 45.2 .. 45.5).

Not mine, reported: mid-shot pops at 74.121 and 75.321 (ps1) are identical with end20 off: lab19's lk19Shot (10b) reads last frame's shot (SPW_SHOT) and releases each look as a step one frame after the cut.

Gates: seek_test OK both. still_ab end20 off 0.000 % at 114.4, 115.0, 115.6. bone_turn 112 .. 118: 0 off cuts, both. clip_check 111 .. 118: 0 bad steps, both.
Clip: `b29_cower_113.9-116.4_ps1_before-after.mp4`.

## Batch 30: the two mid-shot pops at 74.1 and 75.3 (lab19's look-backs, fixed here on the parent's word)

Measured per frame in play (ps1): the cut to "Bones (her face)" is at 74.1000 and her head turned 91 degrees (spine 39) at 74.1125; the cut to "It uncoils over her" is at 75.3000 and her head turned 89 degrees (spine 36) at 75.3125: each one frame INTO the new shot. Identical with end20 off.
Cause: 10b lk19Shot keys her look-backs to SPW_SHOT, which 14_camera sets after she is posed, so on a cut's own frame the pose still read the shot before and let its look go as a step on the next frame.
Fix: 14 also records the next shot and its start (SPW_SHOT.n1, t1); from that time on lk19Shot reads the next shot. Both changes now fall on the cut frame (74.1000: 93 degrees, 75.3000: 89), where the cut hides them. Under end20 (off = as before).

Gates: seek_test OK both. bone_turn 70 .. 78: 0 frames off cuts on both models (was 2 on ps1). still_ab end20 off 0.000 % at 74.1, 74.6, 75.35.
Hooks outside my files: 14_camera.js (two fields on SPW_SHOT), 10b_stomach_pose.js lk19Shot (lab19's).

## Batch 31: the near-brush acting is on (EVS_ACT_NEAR = 1)

acid18's track no longer swings with her head (B's placement, aim and the close lens follow evsHeadRef: her head with evsActYaw taken off, lagged). So the three held parts of batch 24 now play: her chin tucks, her face turns from B's mouth, and her far hand comes up between them. The face itself (revulsion: P.disgust, face20's) was already keyed to this beat.

Played, ps1, acting off against on (`b31_near-brush_played_off-top_on-bottom_ps1.png`, 111.0 / 111.6 / 112.2 / 112.8): B's mouth stays in frame in all four and never comes down onto her head; her head sits a little lower and turned at 112.2. Her far hand is not seen in this lens.
Measured in play (ps1, 107.5 .. 114.5): B's mouth to her head's centre at its nearest 0.230 m (off: 0.218); time under 0.30 m 2.16 s (off: 2.71 s): she draws away 6 .. 8 cm over 112.0 .. 112.4 and B follows; frames with B's mouth out of the close-up's frame: 0 (off: 0). acid18 measured the hold itself with qa19's tools on a scratch merge: 2.60 s on both models, least gap 5 .. 6 cm.
qa19_jumps 104 .. 116: mouth moves over 12 cm: 0 on both models; her head over 20 cm: 0.

Gates: seek_test OK both. still_ab end20 off 0.000 % at 111.0, 112.2, 113.0. bone_turn 108 .. 115: 0, both. clip_check 108 .. 115: 0 bad steps, both.
Not looked at by eye: the detailed model in this close-up (the near-smile reported there earlier is face20's).

## Batch 32: B's cower pulled in from its close lens; the 113.79 head step explained

**B's close (115.3 .. 115.6), detailed, played:** the raised forearm of batch 29 was 15 .. 18 % of the frame's width (the parent's limit: 12). For B's spew only, the shielding hand is 9 cm closer in, 4 cm lower and 12 cm further back (behind her head's plane). After: about 9 .. 11 % (`b32_cower-B-close_detailed_played.png`); the stream lands on her raised hand and forearm. The wide before A's spew (114.45, detailed) reads: one arm up and out.
Seen on the way: with `snaptrap-end20` off this close shot's lens sits inside her hair on the detailed model (the frame is filled by it): the old path, not on screen with the defaults.

**113.79, the head's 21 degrees in a shot's first two frames:** her head follows B's mouth as it whips back past her (lab18's pinned look, 10b: the target crosses behind her). With end20 off it is a single-frame flip of the look's sign (headY -0.93 to +1.05 at 113.775); with it on it is a swing of 42 degrees over about 0.12 s that ends two frames after the cut. A fast look, not a pop; left as it is.

Gates: seek_test OK both. still_ab end20 off 0.000 % at 115.3, 115.6. bone_turn 113 .. 117: 0 off cuts, both. clip_check 113 .. 117: 0 bad steps, both.

## Batch 33: her mouth in the near brush is pressed shut, corners down (her face in the last act is mine now)

Played on the detailed model at double size (the parent's finding in v41.10): at 112.8 and 113.2 her mouth was a small open shape with the upper lip lifted, close to a faint smile (the disgust mix: jaw 0.24, mouth wide 0.8, lip lifted, plus two gags that open it further).
Fix (11c end20Mouth, a final clamp after every layer, as burnMouth is; under end20): from 0.3 s before the brush to 0.3 s after B's mouth leaves, lips pressed shut and thin (jaw at most 0.04, no teeth), corners down (at most -0.85), nose wrinkled, brows knit, eyes narrowed. Her wide-mouthed horror as it comes in, before the brush, is left.
After (`b33_near-brush-mouth_detailed_played_dev-top_new-bottom.png`): 112.4, 112.8, 113.2 a thin downturned line on the detailed head; a closed frown on ps1.

Seen, not mine: at 111.8 from this lens B's head and proboscis pass in front of her face and cover it, on dev as well (acid18's placement of the brush against the close lens).
A mistake caught before it was committed: the clamp's table read EVS at load, and EVS is defined in a later file; the page did not start. It is built on first use now; seek_test OK on both models after.

Gates: seek_test OK both. still_ab end20 off 0.000 % at 112.4, 112.8, 113.2. No bones or travel changed.
Hooks outside my files: 11c_face.js (end20Mouth and its call in faceStep).
