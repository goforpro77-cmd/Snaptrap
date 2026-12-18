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

## Step 2: the bold feelers (src/13a_vines_bold.js, page button "Feelers")
`localStorage snaptrap-vines`: anything but `classic` is bold (the default); `classic` runs 13_vines exactly as v39.3 (the bold chunk wraps
`updateVines` / `applyPose` only when bold). No T_ anchor, no film length, no camera code changed.

### Design (what each cause above became)
* **Muscle, not rubber (causes 1, 2).** Each feeler is a fixed length of material (`VB_CFG.len`, 2.9-7.3 m). The length it needs comes out
  of a burrow behind its root hole: `out` (metres outside the hole) is a pure function of t; the nodes still in the burrow are pinned along
  it, out of sight. Feeding out is the feeler shooting from its hole; a haul is it reeling back in. Rest lengths never change.
* **Weight and bend (cause 5).** 12 solver iterations at 1/120 s, damping 0.988 (was 0.975), a smoothing bend pull and a hard kink limit
  (0.42 rad per node, run before the distance pass) so it moves as a heavy limb, not a string. A slow muscle wave rolls down it.
* **Anticipation, strike, follow-through.** Each grab rears and cocks back first (the tip retreats along the approach direction while the
  length is held, so the body bunches into an S), then strikes; the tip's path runs straight into the wrap along the coil's own tangent,
  so it never stops at contact; the span behind it carries on over its slack (1.14 x path) and settles as it reels taut (1.07 x).
  Long ankle feelers burst out, rear, slither after her, gather and strike. The short feelers (wrist, waist, bite) rise earlier
  (`lead`, 1.15-1.7 s before their grab) and come over the lip on a routed path, not through the lens at 30 m/s.
* **The coil lives in her limb's frame (causes 3, 4).** A helix fixed in the gripped bone's frame (shin, forearm, pelvis); its radius
  comes from that limb's own capsules, sampled once per grab (`vbRadTab`), so it neither slides nor breathes; nodes behind the tip
  follow the same arc-length path (a wound node is wound at helix(sigma_tip - its distance behind)); 0.8 rad steps (0.5 for the waist).
  It cinches from loose (1.55 x the gap) to tight (0.62 x) and pulses tighter on each haul. Her skin is dented under each coil (a vertex
  stage on her materials, both model sets) and darkened where squeezed.
* **Contact friction / ground (cause 7).** Collisions every iteration; nodes and segment midpoints are lifted onto an exact heightfield
  (the clearing, the lip's roll, the log's cylinder) with friction, so no span cuts the lip crease or tunnels under the log.
* **Her limbs are dragged (cause 8).** `vbPull`, an applyPose post-pass, pure in t: on the grab the ankle / wrist chain is snatched
  toward the feeler (a sharp kick that rings out) and drawn toward it on each haul; the waist feeler moves her hips. Ankles, wrist and
  waist only; never pushed into the ground.
* **Cut / torn (cause 6).** The root side reels back into its hole thrashing; the severed coil gives, is let go and falls off her.
* **The whip** keeps its length (41 % worst, was 722 %), starts below the lip and lashes over 0.18 s.
* **Seek (cause 9)** as before: a jump re-seeds each rope from its analytic shape and pre-rolls 24 steps.

### Before / after (tools/vine_check.js, detailed models; before = `--vines classic`, identical to v39.3)
str = worst segment stretch over rest; acc = worst node acceleration m/s2; spk = frames with an acceleration spike; slide / drift =
a gripped node's motion in its bone's frame (mm per frame / mm total, from t1 + 0.6 s); her / gnd = deepest node into her proxy /
the ground (mm; "her" includes the intended dent of 0.38 x the rope radius); pops = worst acceleration around strike / contact / cut.

| feeler | str max | str p95 | acc max | spk | slide max | drift | her | gnd | pops s / c / cut |
|---|---|---|---|---|---|---|---|---|---|
| ankleL before | 566 % | 51 | 748 | 51 | 186 | 232 | -107 | -188 | 117 / 586 / 718 |
| ankleL after | 158 % | 20 | 493 | 1 | 30 | 142 | -94 | -18 | 84 / 493 / 330 |
| ankleR before | 331 % | 47 | 1234 | 164 | 209 | 266 | -103 | -87 | 115 / 679 / - |
| ankleR after | 162 % | 36 | 575 | 9 | 75 | 88 | -95 | -71 (1 frame) | 68 / 446 / - |
| wristL before | 169 % | 31 | 1430 | 44 | 134 | 180 | -104 | -66 | 204 / 1130 / 763 |
| wristL after | 191 % | 16 | 666 | 12 | 21 | 22 | -144 | -16 | 109 / 666 / 102 |
| waist before | 385 % | 277 | 1648 | 54 | 315 | 303 | -144 | -141 | 140 / 1648 / - |
| waist after | 58 % | 24 | 777 | 25 | 86 | 93 | -115 | -178 (8 frames, 14.11) | 213 / 560 / - |
| bite before | 513 % | 75 | 905 | 26 | - | - | -74 | -63 | 113 / 701 / 642 |
| bite after | 122 % | 10 | 871 | 5 | - | - | -115 | 0 | 191 / 754 / 871 |
| whip before | 722 % | 659 | 2277 | 23 | - | - | - | -358 | - |
| whip after | 41 % | 29 | 1432 | 68 | - | - | -30 | 0 | - |

Mean slide after: 0.3-4.7 mm per frame (v39.3 6-9). The remaining stretch maxima are single frames at a cut / contact handover
(ankleL 12.55, ankleR 16.79, wristL 12.84); p95 is 10-36 %.

### Sheets
Before: `docs/sheets/r17v/before/` (Step 1). After: `docs/sheets/r17v/after/a_{side,directed,follow}_*.jpg` (9-19 s, `--vines bold`).

Note: the sheets were shot on the build before the last change (the waist coil's cinch eased from 0.62 to 0.9 x its radius);
every vine_check number above is identical between the two builds except the waist (drift 93 -> 106 mm, slide max 86 -> 90).

### Gates (bold vs classic on the same build; classic = v39.3)
| gate | bold | classic | |
|---|---|---|---|
| seek_test detailed / ps1 / classic | OK / OK / OK | | pure in t |
| QA-locked camera 4.3, 5.0, 5.67, 15.6, 17.4 | identical position, aim, fov | | 14_camera untouched |
| cam_lens 9-18.75 detailed / ps1 | clear / clear | clear / clear | |
| feelers to the directed lens (own probe, 45 Hz) | min 0.36 m, 0 frames < 0.3 m | min 0.21 m, 11 frames < 0.3 m | |
| flash_check 9-18.75 | 8 region spikes, 1 flicker | 9 region spikes, 1 flicker | same shots, same 15.69 flicker |
| frame_profile 9-18.75 (detailed) | p50 7.3 / 7.5, p95 9.9 / 10.7 ms (2 runs) | p50 7.4 / 7.6, p95 10.4 / 10.6 ms | level (gate +10 %) |
| clip_check 17-21 (funnel / gullet) | funnel -72.5 mm at 17.65 (finger f1), 4 bad steps; gullet 22.6 mm, 0 | funnel -65.7 mm at 17.65, 5 bad steps; gullet 22.6 mm, 0 | 7 mm deeper on one step, one bad step fewer |
| clip_all vine, worst (9-19, with escapes) | 121.6 mm | 276.5 mm (whip in the ground) | |
| clip_all vine, part-steps > 5 mm | 1539 | 836 | see below |
| clip_all prop / log / ground / pitEdge | 232.9 / 182.4 / 181.5 / 439.1 | 232.9 / 182.4 / 175.0 / 439.1 | her pose, not the feelers |

clip_all's vine count is up because it measures the drawn tube against her undeformed mesh: the coils are meant to sit 0.38 x their
radius into her (the dent stage presses her skin in on the GPU, which clip_all does not see), and a coil that holds on is there every
step (v39.3's coils slid off and spun away). The waist cinch was eased (0.62 -> 0.9) to cut the deepest of these (94 -> 70 mm).

### Open items
* **Her other leg through the ankleR coil.** Her legs are together while dragged (10_pose), so shinL passes through the coil round shinR
  (clip_all her>vine1@shinL median 27 mm, max 55; vine1>her max 82-108 mm). Pushing the coil round the other shin made the coil slide
  and stretch (p95 36 -> 51 %, waist drift 93 -> 154 mm), so it was reverted. A real fix is in her pose (keep the dragged legs apart
  a little) or wrapping both shins; both are outside this area or change the look.
* **Her tail through the waist coil** (tail1 / tail2, ~40-50 mm, most of 13.4-18.75): the tail moves through the coil's fixed outline.
  The same push trade-off applies.
* **Single-frame stretch peaks** at a cut or contact handover (ankleL 158 % at 12.55, ankleR 162 % at 16.79, wristL 191 % at 12.84);
  p95 stays 10-36 %.
* **The whip's lash** has more acceleration spikes (68 frames vs 23); it is a whip crack by design, but it reads as busy in the sheets.
* **The waist span dips 18 cm into the funnel wall at 14.11 for 8 frames** (vine_check gnd; the funnel wall, not the clearing).
* **clip_check 17.65:** her finger f1 is 7 mm deeper in the funnel than in classic (one step; fewer bad steps overall). Not the bite
  feeler's wrist pull (softening it changed nothing); likely the waist feeler's hip pull shifting her into the wall.
* vine_check's ground test uses the smoothed logTop, so it can flag near the log where the rope sits on the exact cylinder.

## Round 2 (from v39.6, the lead's five items)
All in 13a_vines_bold.js, bold only; classic unchanged. No T_ anchor, film length or camera code changed (the locked shots at 4.3, 5.0,
5.67, 15.6, 17.4 are identical: position, aim, fov).

### What changed
1. **Her left shin through the ankleR coil.** `vbLegGap` (in the applyPose post-pass, after the pulls; pure in t): while the right
   ankle is held, her shins are parted at the knees just enough that the left one clears the coil's outside (wanted: coil outline +
   1.7 x its radius + her shin radius). The left shin takes 65 %, the held right one 35 % the other way, eased in over 0.35 s and out
   with the hold, at most 15 cm at the ankle, in two passes (a knee swing moves the ankle on an arc). Not at the hips: a hip swing
   pushed her thigh into the waist coil. Her thighs are left where the pose has them. Also, the two links into the first wound turn
   (allowed into its dent) now still keep off the rest of her (`capsX`): they lay in her left shin.
2. **Her tail through the waist coil.** `vbTailTuck`: while the waist feeler holds her, the tail's root is swung 1 rad toward her legs
   (tucked in fear), so it leaves her below the coil's band. Eased in over 0.3 s and out with the hold.
3. **The waist span in the funnel wall at 14.11.** It was the coil's tip, pinned under the lip's roll as she was dragged over it.
   Wound-turn targets are now lifted onto the roll's top (eased by depth and toward the roll's sides, so continuous) and kept inside
   the funnel's wall below the clearing.
4. **The whip.** It rises out of its hole over 0.4 s before the crack (was 0.1 s: ~1000 m/s2 for the whole rear); the crack is where it
   was; after it the muscle wave dies out and it is damped hard (0.986 -> 0.95), so it drops onto the log and lies there a beat; the
   tip lets go of the log over 0.16 s; then it drags back in, slow and even (0.86 s, half linear, was a 0.53 s smoothstep yank). The
   switch in its length at 0.45 s that jumped its burrow pins is blended.
5. **Stretch peaks at contact / cut.**
   * The solver's distance pass alternates direction each iteration (a pinned tip's pull reaches the short coil links behind it).
   * The strike lands closer to the coil's own tangent (approach blend 1.5 -> 0.7), eases in a touch less (exponent 1.7 -> 1.4), the
     links behind the tip are dragged (damping 0.9) for 0.25 s after the grab, and a turn takes hold over 2.5 coil steps on the
     landing (back to 0.6 by 0.45 s after it).
   * The coil's angle table is laid with each turn's own gap (thicker turns, further back, lie wider): it was laid at the tip's gap,
     which spaced the turns behind it up to 40 % wider than their links (unseen while they were fully held).
   * A wound turn lies in its dent: it skips the gripped limb's capsules but keeps off the rest of her.
   * A node that takes hold starts from its own target, not one left over from frames ago.
   * Held turns over the lip's roll are lifted onto it, like their free neighbours (16.79).
   * After a cut the root side reels in over 0.8 s (was 0.6), and the severed coil lets go over 0.12 s instead of in one frame.

### Before / after (v39.6 = 259de0a -> round 2)
vine_check, detailed (stretch max %, accel max m/s2, spike frames, waist ground):

| feeler | strMax | str p95 | accMax | spikes | ground min |
|---|---|---|---|---|---|
| ankleL | 158 % @12.55 -> 73 % | 20 -> 9 | 493 -> 438 | 1 -> 1 | -18 -> -18 mm |
| ankleR | 162 % @16.79 -> 51 % | 36 -> 15 | 575 -> 613 | 9 -> 12 | -71 -> -13 mm |
| wristL | 191 % @12.84 -> 82 % @15.01 | 16 -> 22.5 | 666 -> 534 | 12 -> 17 | - |
| waist | 58 -> 63 % | 22 -> 17 | 777 -> 875 | 25 -> 25 | -185 @14.11 -> -17 mm |
| bite | 122 -> 134 % @17.85 | 10 -> 11.5 | 871 -> 919 | 5 -> 6 | - |
| whip | 41 -> 47 % | 29 -> 42 | 1432 -> 1395 | 68 -> 35 | - |

wristL contact pop 666 -> 494 m/s2, cut pop 102 -> 84. Whip spike frames are now the crack itself plus a few in the rise; the settle
has none.

clip_all 11-18.75 (steps > 5 mm): 1164 -> 650; her shinL in ankleR's coil 112 -> 28; tail in the waist coil ~105 -> 0; waist coil in
her 109/94 mm -> 21/65 mm. Full 9-19 with escapes: vine worst 121.6 -> 113.1 mm, steps 1539 -> 889 (classic 276.5 mm / 836).

Frames (left v39.6, right round 2): `docs/sheets/r17v/r2/` whip_crack_10.25, whip_settle_10.7, wrist_contact_12.84, waist_lip_14.11,
legs_15.6, legs_16.79, waist_tail_17.45, bite_cut_17.85.

### Gates
* seek_test OK (detailed, ps1, classic). Locked cameras identical. cam_lens clear on both sets; feelers >= 0.32 m from the lens.
* clip_check 17-21: funnel -72.7 mm / 5 bad steps (v39.6 -72.5 / 4, classic -65.7 / 5): unchanged within noise, not from the feelers.
* flash_check 9-18.75: bold 11 rspike + 1 flicker, classic 9 + 0. Both cluster at 16.909-16.92, where the QTE prompt ("MASH SPACE OR
  TAP") blinks in; frames there show no feeler change. Round 1 measured 8+1 vs 9+1, so the count varies run to run.
* frame_profile 9-18.75: bold p50 7.7 / p95 11.0 / p99 13.6 ms, classic 7.7 / 11.5 / 14.0 (within +10 %).

### Open
* The bite's single-frame peak at its cut (17.85: 134 %, PS1 181 %): the body push widens its targets' spacing (about 1.2x); a
  stronger fix (spacing-aware push) was not tried here.
* Waist drift 106 -> 159 mm: it rides the lip lift.
* Whip str p95 42 % is the slow-motion crack (many frames of one stretch).

## Round 3 (from v39.8 = 18f5e5b): the tail tuck
The lead: in waist_tail_17.45 the tucked tail swung toward the lens (its tip a big out-of-focus blob over her lower back in that close
angle). Now `vbTailTuck` aims the tail down and out past her right hip (down 0.6, side 0.85, back 0.25 in her pelvis frame), the root
first, then the tail's middle lays the tip along the same line (so its curl doesn't turn it back out). Her right hip measured better
than her left (left: the film camera came within 0.75 m of the tip, 155 frames under 0.9 m). It holds until the snap (`T_SNAP`, tail
below frame); round 2's ease-out over the last 0.3 s put the tail back through the waist coil (18.6-18.75, off screen). On an escape it
first swings to round 2's line (down and back), then lets go.

| | v39.8 | round 3 |
|---|---|---|
| tail tip nearest the film camera, 13-18.3 | 0.79 m @17.50 (nearer than her pelvis) | 0.84 m @16.79 (out of frame) |
| close angle at 17.45: tail tip on screen | centre, 0.64 m from the lens | left edge, past her right hip |
| tail into her thighs/shins (deepest) | 117 mm | 18 mm |
| clip_all 11-18.75 tail in a coil | waist 5 steps (18.6-18.75), ankleR 5 (16.5-17.1) | 0 |

Frames: `docs/sheets/r17v/r3/tail_close_17.3-17.6.jpg` (the close angle behind her, as in the round 2 sheet) and
`tail_film_17.3-17.6.jpg` (the film's own camera; top v39.8, bottom round 3).

Gates (on v39.8 + this): seek_test OK (detailed, ps1, classic); locked cameras identical to v39.8 (4.3, 5, 5.67, 15.6, 17.4, 17.6);
cam_lens: feelers clear on both sets, the 8 (detailed) / 11 (ps1) flagged frames are face-fill flags v39.8 and classic flag
identically (13.3, 14.2-14.35, 18.0-18.1), and her nearest point to the lens moved off (bite 0.67 -> 0.71 m, dragged 0.61 -> 0.81 m);
clip_all 9-19 with escapes: no tail rows, vine steps 889 -> 859, worst unchanged 113.1 mm; clip_check 17-21: funnel -72.7 mm / 5
(unchanged); flash_check: bold 11 rspike + 1 flicker vs classic 10 + 1, the only one in the bite at 17.447 (a small tail tip in the
bottom-left corner, amp 0.12; round 2 had none there but its tail filled that corner at 17.5); frame_profile: p95 11.6 vs classic
11.3 ms (+3 %).
