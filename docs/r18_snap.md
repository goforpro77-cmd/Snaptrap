# r18: her pose snaps in the stomach (fix18, lab18)

acid18 reported a pose snap of about 15 cm in one frame at 72.65 s, in the clench shot ("The walls close in").

**Meter:** `tools/joint_snap.js`.
- It plays the film at 60 fps (manual clock, speed 1, no shake).
- For each frame it prints the largest move of any of her joints from the frame before: dbg.R plus every limb joint (R.armR.el, .hand, .ft and so on). It also prints the move relative to her pelvis.
- `--skip 'claws|tail|hat|strap'` leaves out the claw, tail and prop markers.

**72.65 s itself:** v40.42 has no snap there. The largest move is the tail tip swinging 45–49 mm per frame, which is smooth. The real snaps are just after it, in the same clench.

| t (s) | joint | v40.42 | fix18 | cause |
|---|---|---|---|---|
| 71.77 | right hand | 522 mm | < 150 mm (gone from the top list) | the arm IK's twist crossing the end of its window (11_apply_pose ikBlend) |
| 73.13 | right foot | 128 mm | 15–40 mm (smooth) | the feet's drag IK (10b): its ramp starts at yank1 − 0.1, but the `y1` block it sits in only opens at yank1, so it came on at w 0.19 in one frame |
| 73.38 | right elbow | 362 mm | < 150 mm (gone from the top list) | ikBlend: the twist moved 0.7 rad per frame, so it crossed the 0.7 rad edge band in one frame and the swing-twist ease went 0.995 → 0 |
| 74.23 | right hand | 961 mm | 973 mm | **not fixed**: the arm IK's own solution flips about 3 rad in a frame as it lets go (w 0.17). This is a separate issue (armIK target and hint). |

**Fix, behind FIX18 (default on; `snaptrap-fix18=off` gives v40.42):**
- 10b: `drag` ramps from yank1 instead of yank1 − 0.1, so it now ramps over 0.32 s from inside its block.
- 11_apply_pose: `IKT_EDGE` widens from 0.7 to 2.4 rad. At the clench's speed, the swing-twist blend now eases in and out over 3–4 frames on each side of a window crossing.
  - The swing-twist result is the same arm whichever way the twist is read. With the band wider, the arms in the stomach use more of it. Stills differ from v40.42 by 0.5–5% at 60–71.8 s and by 33% (73.38 s) and 62% (76 s) further on.
  - 0.000% up to 55 s.

**Gates:**
- clip_check over 71–75 s:
  - v40.42: 1 bad step, worst −7.2 mm (her tail at 73.4).
  - fix18: 2 bad steps, worst −7.5 mm (same tail, same frame), plus −1.3 mm at 73.35 (the tail again, just over the 1 mm tolerance).
  - Tentacles are unchanged: 1.4 mm into her proxy, 9.0 mm into the wall, 0 steps through.
- seek_test: OK.

**Clip:** `img/r18/snap/snap_72.95-73.65_third_speed.mp4`: v40.42 | fix18, film camera, 60 fps frames played at 20 fps.

## Round 2 (on v40.44): the 74.23 s hand flip, and a sweep of the whole film

**The flip at 74.23 s.** Her right arm was letting go: the IK weight went from 0.7 to 0 over 74.13–74.35 s.
- The IK solution pointed her arm straight up while the keyed arm pointed straight down: a0·a1 reached −0.99 at 74.23 s.
- Near 180° of swing, the twist between the two can't be read, so `ikBlend`'s rotation blend jumped and the hand moved 0.97 m in one frame.
- The IK target and hint were smooth throughout (hint·dir ≈ −0.34). The problem was only in the blend.
- Easing onto another blend near −1 didn't work either, because a0·a1 moves about 0.2 per frame there.

**The fix, under fix18, in the gut up to the acid rise (faded out over T_RISE − 0.4 .. T_RISE).** A part-weighted arm IK is blended in **position**:
- the hand is lerped from the keyed hand to the target by w, then solved by the IK;
- the elbow's side is turned from the keyed elbow's side to the hint by w, at an even rate (`slerpDir`). A plain lerp between two sides 120° apart shrinks and spins.
- This is continuous whichever way the arms point. At w = 0 it gives the keyed arm, and at w = 1 the IK, as before.
- After the rise, the hint itself swings about 25° per frame (78.2 s). There, the old rotation blend spreads the move over more frames, so the fix stops before the rise.

**Also in 10b (curl and crush IK helpers):** taking over an IK that is fading out used `cur.p.lerp(p, cw)` while that IK's weight was above 0, then the raw `p` once it hit 0. That was a jump: the left foot moved 19 cm at 74.15 s. Now `k = cw + (1 − cw)(1 − cur.w)`, so the target eases from cw to 1 as the old IK fades.

**Result, 70–80 s** (60 fps, same warm-up for both builds, claw/tail/prop/eyelid markers skipped):

| | v40.44 | fix18 |
|---|---|---|
| max step | 972 mm | 297 mm |
| steps > 10 cm outside cuts | 34 | 32 |

- 74.23 s: right hand 972 mm → gone.
- 74.15 s: left knee 222 mm → gone. A 201 mm right-elbow step remains in that frame.
- 78.2 s: identical to v40.44.

**clip_check 71–75 s:** worst −6.5 mm (v40.44 −7.5), 2 bad steps.

**Other gates:**
- seek_test: OK on both models.
- Stills: 0.000% up to 55 s; 4–15% different at 64–78 s, where the arms in the gut changed.

**Clip:** `img/r18/snap/snap_74.0-74.5_third_speed.mp4`.

**Whole-film sweep, 18–92 s.** `joint_snap.js --min 100 --skip 'claws|tail|hat|strap'`. Cuts were found from dbg.shotIndex; 62 cuts, and 5 of the > 10 cm steps were on a cut. Steps within 0.12 s of each other are grouped into one event, keyed by its peak.

| peak t (s) | joint | v40.44 peak | frames > 10 cm | shot | fix18 |
|---|---|---|---|---|---|
| 83.76 | right knee | 1054 mm | 1 | Under (section) | same: the pelvis also moves 295 mm that frame, which looks like a pose jump (her root) |
| 74.23 | right hand | 974 mm | 12 | Spat back (wide) | **fixed** (see above) |
| 58.85 | right hand | 735 mm | 7 | Pounding (her face) | same |
| 19.85 | right foot | 652 mm | 10 | Dragged down (one take) | same |
| 56.82 | left hand | 567 mm | 16 | It lets her go (wide) | same |
| 20.89 | left hand | 565 mm | 4 | Dragged down (one take) | same |
| 48.92 | left foot | 524 mm | 5 | From below: the bulbs | same |
| 46.39 | left hand | 495 mm | 3 | Her face: the second mouth | same |
| 58.37 | right hand | 441 mm | 7 | Pounding (her face) | same |
| 56.24 | right hand | 372 mm | 1 | It lets her go (wide) | same |
| 56.44 | left hand | 346 mm | 2 | It lets her go (wide) | same |
| 78.21 | right hand | 301 mm | 4 | At the surface (her face) | same (the hint swings, see above) |
| 60.71 | right hand | 280 mm | 4 | Die, just die (her face) | 218 mm |
| 58.14 | right hand | 252 mm | 5 | Pounding (her face) | same |
| 64.03 | right hand | 247 mm | 5 | It uncoils over her | 209 mm |

*"same" means within the sweep's frame alignment. With equal warm-up, 56–60 s and 78.2 s match v40.44 exactly.*

## Round 3 (on v40.48): her arms in the stomach ("Pounding", "It lets her go"), and 46.39 / 48.92

All behind fix18.

**Cause 1: the containment swing (herContain, 11b).** In the stomach, a hand outside the wall was brought back in by swinging the shoulder, then the elbow, about the deepest point outside.
- As her hand punched round outside the clenched wall, that deepest point and the shortest way to fold changed.
- At 58.85 the elbow went −0.81 → −1.87 → −0.30 rad in two frames: the arm flipped between folded and straight on alternate frames.
- **Fix:** a hand outside is reached back in (`handReachIn`). Its point is moved in along the wall's normal, and the arm is solved to it by the two-bone IK about the posed elbow's own hinge, so a hand just at the wall keeps the posed arm.
- This runs in the stomach, eased in over T_SPHINCTER − 0.6 .. − 0.25 (switching in one frame stepped the elbow 0.3 m). The upper arm and forearm stay inside because the hand is the furthest point (clip_check: 0 steps through).

**Cause 2: gutDepth's gullet tube ended open at the cardia.** A point just past the end was simply not in the tube any more.
- A hand reaching up there at 56.23 read −0.14 → −0.74 m within 2 cm.
- **Fix:** from T_SPHINCTER − 0.6 the last segment carries on past the end (its axis extended). This agrees with the tube at the end and fades into the stomach. It also cleared the foot sweep at 48.92.

**Cause 3: the round-2 arm blend (11_apply_pose).** It passed the elbow's *direction* as armIK's hint, but armIK's hint is the elbow's *hinge axis*. So a partly weighted arm was turned about its own line and was not the keyed arm at w = 0.
- **Fix:** it now puts the elbow on its circle nearest the direction turned from the keyed upper arm to the IK's by w. A target folded up to the shoulder is taken late, because its direction from there swings with every cm.
- At w = 0 it is the keyed arm, and at w = 1 the IK.

**Results, 18–92 s** (joint_snap, 60 fps, same warm-up, claw/tail/prop/eyelid markers skipped):

| | v40.48 | fix18 |
|---|---|---|
| steps > 10 cm outside cuts | 155 | 101 |
| new events > 15 cm | | none |

| event | v40.48 peak | fix18 |
|---|---|---|
| 58.85 right hand, Pounding | 735 mm | 114 mm (left elbow, a normal step) |
| 58.37 right hand, Pounding | 441 mm | 102 mm |
| 58.14 right hand, Pounding | 252 mm | < 100 mm |
| 56.82 left hand, It lets her go | 567 mm | 132 mm at 56.94 (smooth, a fast swing with the body: pelvis 50 mm a frame) |
| 56.24 right hand, It lets her go | 372 mm | < 100 mm |
| 56.44 left hand, It lets her go | 346 mm | < 100 mm |
| 46.39 left hand, the second mouth | 495 mm | < 100 mm |
| 48.92 left foot, the bulbs | 524 mm | < 100 mm |
| 60.71 / 64.03 right hand | 163 / 209 mm | < 100 mm |
| 74.15 elbow | 203 mm | 138 mm |
| 19.85 / 20.89, Dragged down | 652 / 565 mm | same (next) |
| 78.21, 83.76 | | same |

**Other gates:**
- clip_check 44–49.5, 55.5–60.5 and 71–75: 0 steps through anywhere except the known tail −6.7 mm at 73.35.
- seek_test: OK on both models.
- Stills: 0.000% up to 40 s. In the stomach, the arms differ where they were swung.

**One staging change to look at:** `img/r18/snap/still_46.45_v40.48_vs_fix18.png`.
- In v40.48 her arms are flung out wide through the second mouth from 46.39 to about 46.6 s.
- That is where the old swing landed after flipping (the 495 mm snap at 46.39).
- With fix18 they stay in at the ring.

**Clip:** `img/r18/snap/snap_58.6-59.1_third_speed.mp4` (v40.48 | fix18).

## Round 4 (on v40.56): "Dragged down" (19.85, 20.89), and 78.21

All behind fix18.

**19.85, the right foot, 652 mm.** In the gullet, herContain swung the hip, then the knee, about the deepest point of the leg outside. That swing flipped: the hip turned 0.8 rad and the knee went 1.39 → 1.96 rad in one frame, then held the new branch.
- **Fix:** a foot outside is reached back in by `legIK` (`footReachIn`), eased in over T_IN − 0.3 .. T_IN.
- The knee points to the side of the posed leg's own line that the posed knee is on, or the thigh's front where the posed leg is near straight. With the foot just at the wall, it is the posed leg.
- A first version took the knee's side relative to the new target, and that flipped where the posed leg is straight (23.64, 367 mm). Hence the posed line.

**20.89, the arms in the gullet.** The same reach for the hands (`handReachIn`) now starts at T_IN instead of just before the sphincter, with the same side rule for the elbow.
- 565 → 244 mm. What remains (20.84–20.91) is the animated hand's own speed, 23–24 cm a frame, as she grabs.

**78.21.** The arm blend (round 2/3) now runs for the whole gut, not stopping at the acid rise.
- 301 → 218 mm (hand). 76.91 goes from 236 to 128 mm.
- The elbow step left at 78.23 (273 mm) comes from 10b: the right hand's "torn free" target sits about 20 cm from her shoulder, so even at full weight the IK has no steady elbow.

**Full sweep, 18–92 s:**

| | v40.56 | fix18 |
|---|---|---|
| steps > 10 cm outside cuts | 97 | 92 |
| new events > 13 cm | | none |
| largest step | | 273 mm (78.23) |

**Other gates:**
- clip_check 19.3–46.5: 0 steps through.
- clip_check 70–82: same as v40.56 (the known tail −6.7 mm).
- seek_test: OK on both models.

**Stills:**
- The gullet (19.85–35 s) changes where her limbs are reached in instead of swung.
- 78.2 changes because her right arm is now blended there: `img/r18/snap/still_78.2_v40.56_vs_fix18.png`.

**Clip:** `img/r18/snap/snap_19.65-20.15_third_speed.mp4`.

## Round 5 (on v40.66): 78.23 and the tail through the clenching stomach

All behind fix18.

**78.23 and 76.68 (10b).** From her right wrist tearing free (wrRfree, 76.55) to its catch again (wrR2, 78.05), its target came up to about 0.2 m from her shoulder, where the IK has no steady elbow.
- It is now kept at least 0.45 m out, along the same direction, eased in and out. Elsewhere the pose is as it was.
- 78.23: 273 → 234 mm. What remains is a smooth, fast haul (the hand moves 12–17 cm a frame).
- 76.68: 233 → 207 mm.

**Tail, 72.55 (63 mm through, 4 steps in 70–75).** As the stomach clenches it closes onto her trunk, and her tail stood off her through it. Two changes:
- `secStep` presses the tail chain onto her hips and legs under the clench (`secTailPress`, as in the gullet).
- The detailed stomach's clamp now pads her tail's fur (`STO_TPAD`, the 0.04 the gullet wrap already used). Its chords cut the thin tail lying by her at 73.35.
- clip_check 70–75: 0 bad steps; tail worst +17 mm.

**Checks, 46–92 s:**
- clip_check: 10 → 6 bad steps for her. Left, as in v40.66: the tail 303–378 mm out at 50.9, 54.8, 54.85 and 55.15, and a claw 27 mm out at 62.05–62.1.
- Full sweep: 89 → 88 steps over 10 cm, none new.
- seek_test: OK on both models.
- Stills: unchanged up to 70 s.

## Round 6 (on v40.70): the tail out of the stomach at 50.9–55.15, and the claw at 62.05

All behind fix18.

**Tail, 303–378 mm out (50.9–55.15).** Round 3 carried the gullet tube's axis on past the cardia, so a hand reaching past the end didn't jump. That endless sideways tube reaches out past the stomach's roof, and herContain held her tail in it.
- Now only her tail (`GD_NOXT`, set around the two tail swings) sees a round cap at the tube's end.
- A finite tube for all of her, either the cap or a 0.15/0.3 m extension, made her feet jump 35–75 cm at 48.9–49.5, so her arms and legs keep the carried-on tube.

**Claw, 27 mm out (62.05).** Her joints move only about 13 mm a frame there: the wall closes on the claws, which reach past the hand capsules.
- The detailed stomach's clamp pads her hands by 0.03 (`BP.sp`, next to the tail's fur pad from round 5).

**Checks, against v40.70:**
- clip_check 46–92: 0 bad steps (6 before).
- Full sweep 18–92: 88 → 88.
- seek_test: OK on both models.
- Stills: 0% at 22, 46, 60 and 85. 3% at 50.9–55.15 (the tail). 16% at 62.05, 4% at 70 and 47% at 78 (the wall round her hands).

## Round 7 (on v40.72, peri the default gullet)

All behind fix18.

**Foot 39 cm out (54.45 under peri).** This was not round 6's tail change: that change has no time window, and the foot is out with fix18 off too.
- From the sphincter to the fall (`LEG_SWING` 0) nothing holds her legs in. Under peri's longer passage a keyed foot came up through the stomach's roof by the cardia.
- Now `footReachIn` also runs in that span, eased in from 0.95 to 1.1 of the stomach's rest ellipsoid, so only for a foot out past the stomach's chamber. The span is keyed off `T_SPHINCTER` and `T_FALL`.
- Applied to every foot there, the feet dangling in the stomach stepped 10–27 cm (16 new steps).
- Gating by the cardia's end plane missed it: the tube arrives nearly level, and the foot was 0.7 m past that plane.

**Tail 17 mm out (77.25 under peri, the clench).** The press was already full. The detailed stomach's tail pad goes 0.04 → 0.065.

**Checks:**
- clip_check 46–92: 0 bad steps under peri (the default) and under `snaptrap-bold-gul=wrack`.
- Full sweep 18–100 (peri): 98 → 98. A 195 mm foot step at 53.95 is gone; a 115 mm foot step at 56.24 is new.
- seek_test: OK on both models.
