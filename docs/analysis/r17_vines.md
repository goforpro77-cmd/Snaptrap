# Round 17 (t17v): the opening feelers, 9.0-18.75 s (13_vines.js)

Base: v39.3 (3978063). Tool: `tools/vine_check.js` (new): every display frame at 60 Hz as playback steps it (scene dt = 1/60 x S.speed x
slowAt), per vine, from the rope's own nodes (drawn = sim: the tube is a Catmull-Rom spline through them). Only what is drawn is measured
(the root side while `v.mesh` shows, the severed coil while `v.stub` shows). Accelerations per display frame (like tent_check).

Sheets (30 fps, consecutive frames, --nobark on): `docs/sheets/r17v/before/b_{directed,follow,side}_<s>-<s+1>.jpg` for every second 9-19
(side = a fixed lens 3.2 m off her left side with the whole scene drawn: `motion_sheets --cams side --bare off --dist 3.2`).

## Step 1: what is wrong (v39.3, detailed models)

| vine (target, grab) | stretch max (solver) | arc range while held | acc max (m/s2) | frames > 400 m/s2 | coil slide max (mm/frame) | coil drift from grip | into her (min) | under ground / wall |
|---|---|---|---|---|---|---|---|---|
| v0 ankleL (10.95, cut 12.3) | 566 % @11.37 | 3.89 .. 5.85 m | 748 @14.00 | 51 | 186 @12.05 | 235 mm | -107 mm @11.40 (319 fr) | -188 mm @12.36 (228 fr) |
| v1 ankleR (11.02, holds) | 331 % @17.51 | **0.82 .. 6.03 m** | 1234 @17.73 | 164 | 209 @13.80 | 274 mm | -103 mm @15.81 (1341 fr) | -87 mm @12.40 (133 fr) |
| v2 wristL (12.8, torn 14.6) | 169 % @14.24 | 1.52 .. 5.36 m | 1430 @12.64 | 44 | 151 @13.31 | 214 mm | -104 mm @12.84 (282 fr) | -66 mm @13.31 |
| v3 waist (13.1, holds) | **1158 % @18.47** | **0.36 .. 3.84 m** | 1648 @13.35 | 54 | 315 @14.16 | 301 mm | -144 mm @13.32 (968 fr) | -141 mm @18.12 (543 fr) |
| v4 wristL bite (17.3, cut 17.7) | 513 % @17.08 | 1.35 .. 1.69 m | 905 @17.16 | 26 | - | - | -74 mm @17.68 | -63 mm @17.08 |
| whip (10.0-11.1) | 722 % @11.08 | 1.15 .. 5.20 m | 2277 @10.06 | 23 | - | - | clear | -358 mm @10.04 |

Pops at the transitions (max node acceleration in the window, m/s2): strike start 113-204 (fine); **contact 586-1648** (ankleL 586 @11.23,
ankleR 679 @11.30, wristL 1130 @12.76, waist 1648 @13.35, bite 701 @17.40); cut 642-763.

### Causes, read from the code and the frames

1. **Rubber, not muscle.** Every frame the rope's rest lengths are re-derived from the distance to its target (`segL = spanLen * slack / cut`,
   and during the reach `spanLen * 1.12`), so the rope is exactly as long as the gap: the ankleR feeler is 0.82 m long at one moment and
   6.03 m at another, the waist feeler 0.36-3.84 m. It never pulls her: it shortens to fit. This is the "stretchy/floaty" read.
2. **The solver cannot keep up.** The free span's last segments run between a fully pinned coil node and nodes the rest length has just
   shrunk under: 159-1158 % strain (waist 14.25-18.5 s whole seconds above 150 %, the bite feeler 513 % in its first frames at 17.08).
3. **The coil slides and spins on her.** The coil's targets are a helix built every frame round `ax x up` (a world-up reference, not her
   limb's own frame) and pinned at 0.4-0.88 weight, then pushed off her proxy point by point: when the limb turns the helix's phase turns
   with world up, and the 0.88 blend lags. Wound nodes move 6-9 mm per frame on average in the bone's own frame, up to 15-31 cm in a frame
   (a wrap snapping round to the other side: ankleR 13.80, waist 14.16 / 16.25 / 17.50), and drift 21-30 cm from where they first took hold.
   Sheets: `b_follow_11-12` 11.43-11.6 (the ankle coils jump into zig-zag loops at her boots), `b_side_13-14` 13.3-13.5 (the waist coil).
4. **The coil is a coarse polygon, so the drawn spline cuts into her.** Helix step 1.15 rad, then each point pushed out to her proxy, gives
   coil chords of 10-22 cm round a ~9 cm limb (about 130 deg a node): the Catmull-Rom through them cuts up to 10 cm into her
   (probe at 15.81: node 28-29 chord 225 mm, its midpoint 99 mm inside). The nodes themselves sit on her skin (bodySD = rr).
5. **No anticipation, no follow-through.** The reach is a 5 cm draw-back along the ground then `pow(sst, 0.7)`: the tip leaves at full
   speed and brakes into her. Tip speeds 21-27 m/s (wrist, bite) over 0.35-0.4 s. At contact the rest length switches from the reach's to the
   hold's over 0.4 s, which is the 586-1648 m/s2 contact pop, then the span sags (`slack` 1.22 -> 1.1). The damping (0.975 per 1/120 s:
   e^-3 a second) eats any follow-through: the "floaty" read.
6. **The severed root side never reels in.** In `vineDrive` the reel line was swallowed by a comment (round 12 again):
   `// (round 12: eased out too ...) for (let k = 0; k < cut - 1; k++) R3.rest[k] *= reel;` is all comment, so after a cut / tear the root
   side keeps its length, flops under gravity (v0: 18.8 cm into the ground at 12.36) and is simply hidden at relT + 0.45.
7. **Through the ground / funnel wall.** Collisions run every third solver iteration only, then the rest-length changes and offHer moves
   push nodes back through: v0 -188 mm 12.36, the waist span -141 mm 18.12 (in the funnel wall as she hangs), the whip's root half
   -358 mm at 10.04 (it starts underground at y -0.5 and the first frames are drawn there).
8. **Her limbs are never pulled.** The only reaction is authored in 10_pose (hip shoves at T_WRIST / T_WAIST and the drag surges); the
   feelers themselves move nothing of hers, the ankles and wrist hang where the pose puts them while the rope "hauls".
9. **Seek.** A seek re-seeds each rope from its analytic shape and pre-rolls 12 steps (0.1 s): pure in t as the round-12 design intends.

### What it looks like (sheets)
* 9.0-10 (`b_directed_9-10`, `b_side_9-10`): the burst; the ankle feelers slither out low; reads fine at this scale.
* 10.0-11 (`b_side_10-11`): the whip is a thin dark line; the ankle feelers lie on the ground as two long, evenly curved strings.
* 11.0-12 (`b_follow_11-12`): the trip; the ankle coils go into zig-zag loops and kinks at her boots each frame (cause 3/4).
* 12.77-13.27 (`b_directed_12-13`, `b_directed_13-14`): the wrist and waist strikes come over the lip as big, fast, looping pink hoops
  crossing the lens; no gathering beat before them, and after contact they wobble like rubber hoses (causes 1, 5). This is "wily".
* 13.3-14 (`b_side_13-14`): the waist feeler takes her and she is dragged, but nothing at the coil reads as a pull.

## Step 2: the bold feelers (see below, filled in after the fix)
