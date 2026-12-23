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
