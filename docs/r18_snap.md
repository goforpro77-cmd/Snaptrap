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
