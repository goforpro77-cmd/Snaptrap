# Round 16 (b16s): the stomach tentacles' physics, what is wrong now

Measured with `tools/tent_check.js` (extended this round: strain, rubber, slide, wander), every frame at 60 fps from T_SPLASH (51.30) to
T_BLACK (69.35), directed camera, detailed models. "classic" = v38.2; "bold v1" = this branch's first pass (look, fewer on screen, thicker,
slower), before any physics work. How the rope works is in the header of `src/12c_tentacles.js`: position-based rope (120 Hz, 5 iterations,
distance + bending), root riding the wall, the tip flown to a target, the last points wound on a helix round the limb, then drawn rings
projected clear of her and the wall.

## 1. Mass and inertia: it is a puppet, not a heavy body
* The tip is not pushed, it is **placed**: every step `P[tip] = lerp(P[tip], D.tip, tipW)` with tipW 0.07 idle, up to 0.75 striking. At 120 Hz
  that is a hard position constraint, so the tip has no momentum of its own: no overshoot, no settle, and whatever the target does (an
  fbm sway, the strike curve) is copied exactly. Damping 0.86 per 120 Hz step (0.8 in bold v1) kills any motion the solver gives it in ~0.1 s.
* Idle sway is fbm noise on the target, so it **wanders**: idle tip speed p95 2.0-3.3 m/s, max 4.5-10.5 m/s (classic), 1.9-3.0 / max 11.7 (bold v1).
* The strike: wind-up (draw back toward the root, rear 7 cm) then a 0.2 s ease onto the limb. It arrives exactly and stops dead.
* Accelerations of the free span: per-frame max p95 252 m/s2, max 2890 (classic, L1 at 60.46); bold v1 p95 322, max 3271 (B at 62.10). Worst
  frames are in the clench and the bound stretch (58.25-67.95: p95 870 / 580 m/s2), when coils are re-laid onto a moving limb and the span is
  yanked after them: whip-cracks, not weight.

## 2. Grip: the coil slides round the limb
* The coil's helix is laid in a frame that **follows the direction to the tentacle's root** (`follow` 1 for wrists and ankles), and flips side
  when that direction crosses the bone's reference axis. So as she moves, the whole coil turns about her limb.
* Wound points measured in the limb bone's own frame, frame to frame (coil fully on, W > 0.97): mean 1.9-7.7 mm/frame, p95 53-62 mm,
  max 71-179 mm (classic). 495 of 2174 held frames slide more than 1 cm in one frame. Worst: 60.10 L2 on the right ankle 179 mm, 59.13 L1 left
  ankle 168 mm, 66.23 B right wrist 99 mm, 65.81 W waist 88 mm. That is the "atrocious physics" read: the coil skates.
* Tightness: the coil's skin gap to her proxy averages 8-12 mm, max 82-311 mm (a loose loop standing off her), so it does not read as cinched.
* Her limb is already drawn toward the root (10b `tnPull` / `tnFoot`), but at a constant: there is no yank when the coil takes up slack.

## 3. Stretch and rubber-banding
* Segment length against the rest length the solver is asked for (free segments, root excluded, tentacle out, scale > 0.6): p50 37%,
  p95 74%, p99 309%, worst 469% (W at 60.05 in the crush). 5 iterations of Gauss-Seidel over 26-38 points cannot hold a rope pulled at
  both ends: it stretches like rubber.
* The rest length itself is rescaled every frame to whatever the drive asks (`T.scale` 0.04..2.4): the drawn free length over its natural
  length runs 0.51 (p5) .. 1.09 (p95), changing up to 4-5% per frame (p95). A tentacle visibly grows and shrinks as it reaches.

## 4. Interpenetration
* With each other: ring-to-ring skin overlap is the worst defect by count. classic: L1 / L2 overlap in 320 / 318 frames (worst -92 / -94 mm),
  W in 83, B in 52. bold v1 is the same (L1 / L2 367 frames, W-L1 -104 mm at 59.93). Worst: 59.76 W-L2 -94 mm, 60.06 W-L1 -92, 65.98 L1-L2 -90:
  two coils laid on the same shins (her legs together) or the waist coil and an ankle coil when she is balled up. `tnRingsApart` only thins
  both to 10% and then the guard re-lays rings, so overlaps survive.
* With the wall: clip_check (0.05 s steps) classic 1 step, bold v1 0. tent_check (every frame) classic 26 frames < -2 mm, all while a tentacle is
  scaled below 0.5 (coming out of / going into the wall); bold v1 489 frames, 386 of them retracting (by design, it sinks into the wall), 103 at
  2-11 mm while out (B 52.5-53.9, C 53.5).
* With her: 0 frames through her proxy (> 2 mm) in either.

## 5. She does not fight it, it does not resist
* Her heaves (10b `STO_HEAVES`, four in the bound stretch) only scale the coils' cinch down by 30% (`stoCoilGive`): the tentacle does not
  get hauled toward her, does not resist, and so cannot recover. There is no yank-and-recover.

## The plan (bold only; classic stays v38.2)
1. Tip on a spring with inertia (the target pulls; it overshoots and settles), lighter damping, a real coil-back before each strike and a
   follow-through impulse on impact; idle tentacles retracted (bold v1) so none wander.
2. The coil fixed in the limb bone's frame (no `follow`): no slide. Tighter (less loose, faster cinch). A yank in her pose at each take
   (10b `tnYank`, wrists / ankles / waist only): the limb is jerked toward the root, then held under a steady pull.
3. More solver iterations and the rest scale eased (not re-set each frame), so segments hold their length.
4. A last pass over the drawn rings: where two tentacles' rings still overlap, both are thinned to fit (a dent where coils press together).
5. Each heave of hers hauls the free span toward her (an impulse along the span); the spring and the rope pull it back, overshoot, settle.

## After: what was done, and the numbers

`tools/tent_check.js`, every frame at 60 fps, 51.30-69.35, directed camera, detailed models. Strain is now split: **stretch** = how much
longer than its rest length any free segment is (both ends free, not the segment onto a half-wound point, root excluded, tentacle out,
scale > 0.6); **squash** the same, shorter. Classic (v38.2) is unchanged by this round (bit-identical: tent_check over 52.3-52.8 matches
the v38.2 build exactly), so "before" is v38.2 and bold v1 (the look pass alone).

| | v38.2 | bold v1 | **after (bold)** |
|---|---|---|---|
| **segment stretch, max** | 469% | 484% | **75%** |
| stretch p50 / p95 / p99 | 2.7 / 55 / 265% | 9.8 / 103 / 387% | **0.4 / 39 / 61%** |
| frames with a segment > 10% long | 328 / 1183 | 324 / 654 | **93 / 543** |
| squash p95 / max | 67 / 95% | 80 / 94% | 68 / **78%** |
| coil slide on her limb, per frame (mm): p50 / p95 / max | 2.4 / 55 / 179 | 2.9 / 55 / 177 | **0.2 / 7.8 / 46** |
| held frames sliding > 10 mm | 495 / 2174 | 540 / 2174 | **86 / 2174** |
| tentacle-to-tentacle overlap (frames, worst) | 359, -94 mm | 395, -104 mm | **0** |
| free-span acceleration (per-frame max, m/s2): p95 / p99 / max | 186 / 858 / 1758 | 582 / 1373 / 2405 | **177 / 434 / 895** |
| idle tip speed p95 / max (m/s) | 3.0 / 7.3 | 3.0 / 4.3 | 2.5 / **3.2** |
| drawn length change per frame, p95 | 3.8% | 4.3% | 3.6% |
| through her (frames) | 0 | 0 | 0 |
| clip_check tentacles vs wall, detailed / PS1 (steps) | 1 (L1 -17 mm) / 0 | 0 / 0 | 1 (B -34 mm, 63.7) / 0 |

What changed (bold only, all in 12c unless noted):
1. **Mass and inertia.** The tip is on a spring (30% of the old placement weight) and the rope damps at 0.93 per 120 Hz step (was 0.86), so
   a strike carries through, overshoots and settles instead of stopping dead on a target. The wind-up coils further back (toward the root,
   off the wall, up) before it comes. Accelerations of the free span came *down* (p99 858 -> 434, max 1758 -> 895 m/s2): heavier, not
   whippier, because the spring absorbs what the placement used to snap.
2. **Grip.** The slide had two causes, both fixed: the coil's start angle was the tangent toward the tentacle's root, so every move of hers
   turned the whole coil round her limb (0.6 rad in 0.1 s at 59.25), and the test for "what else of her is under the coil" was
   all-or-nothing, so a ray grazing her other shin or her upper arm flipped a coil point 45-55 mm frame to frame (65.3-65.5, B on her right
   wrist). The coil is now laid in the bone's frame from a fixed angle, and `tnSoftExit` takes in nearby capsules by how deep the ray runs in
   them. The coil cinches in 0.36 s and sits tighter (`loose` 0.025). At each take her wrist / ankle is jerked toward the root (10b
   `tnYank`, 8.5 cm, then held at 45%), and the rope's span gets a follow-through impulse along itself (`D.K`).
3. **No rubber-banding.** 8 iterations (was 5); contacts with her and the lens resolved three iterations before the end and the wall last,
   so the rope ends each step near its length (the drawn rings are still guarded clear of her and the wall after). The rest scale eases
   (80 ms) instead of being re-set every frame.
4. **No interpenetration.** `tnRingsThin` after the rings are separated: where two tentacles' drawn rings still overlap (two coils on her
   shins pressed together, the waist coil against an ankle coil), both are thinned to meet. Radii only, so nothing is pushed into her or
   the wall. 359 -> 0 frames. The guard keeps bold rings 7 mm further off the wall (`TN_WM`).
5. **She fights back.** Each of her heaves (`STO_HEAVES` / `STO_UHEAVES`) hauls the free span toward her (`D.K`, up to 16 cm along the span,
   a half-sine, fed to the rope a step at a time); the rope, the root and the tip spring pull it back, past, and it settles.

Gates on this build (bold, both model sets): seek_test OK (detailed, PS1, classic); clip_check her 3 bad steps (as v38.2), through her 0,
tentacles vs wall detailed 1 step (as v38.2's count, deeper: B at 63.7 sits between her and a fold where the guard's fast wall field and
the wall's triangles disagree by ~45 mm), PS1 0; gut_check everything inside; cam_lens directed clear (detailed and PS1), follow 7 flagged
frames (v38.2 17); flash_check 50-70 vhs80 14 short spikes (v38.2 17), the one intended dark; xray_live_check no errors; frame_profile
50-70 p50 13.3 ms vs 13.8 (v38.2, same run), no new hitch.

Sheets (30 fps, directed, `--nobark on`, half size): `docs/sheets/r16s/physics/before_v38.2_directed_52-60.jpg`, `..._60-68.jpg`,
`after_bold_directed_52-60.jpg`, `..._60-68.jpg`.

Still open: the B wall step at 63.7 (above); squash near the coil entry is still up to 78% (a segment bunching where the rope meets the coil,
under the drawn rings); W's free span has the highest accelerations left (p95 778 m/s2, 60.1-60.2 as L1 unwinds beside it and they are kept
apart instead of passing through each other as before).


## Round 2: bolder look, no stretch, the chapter card

Same harness (tent_check 51.30-69.35, 60 fps, directed, detailed). "Round 1" is c21d901; "round 2" is this commit (on the v38.8 dev head).

| | v38.2 / classic | round 1 | **round 2** |
|---|---|---|---|
| **segment stretch, max** | 469% | 75% | **14.5%** |
| stretch p50 / p95 / p99 | 2.7 / 55 / 265% | 0.4 / 39 / 61% | **0.0 / 1.7 / 4.2%** |
| frames with a segment > 10% long | 328 / 1183 | 93 / 543 | **2 / 550** |
| squash p95 / max | 67 / 95% | 68 / 78% | **0.2 / 0.7%** |
| coil slide (mm): p50 / p95 / max | 2.4 / 55 / 179 | 0.2 / 7.8 / 46 | 0.2 / 7.7 / 46 |
| tentacle-to-tentacle overlap (frames) | 359 | 0 | 0 |
| free-span acceleration p95 / p99 / max (m/s2) | 186 / 858 / 1758 | 177 / 434 / 895 | 189 / 497 / 1153 |
| clip_check tentacles vs wall, detailed / PS1 (steps) | 1 / 0 | 1 (B -34 mm) / 0 | **0 (worst +4.6 mm) / 0** |

**Length (`tnLen`, 12c, bold only).** After each 120 Hz step (and in a fresh tentacle's pre-roll), every tentacle's free span from the root
to the first held point gets 64 alternating sweeps of over-relaxed distance projection (x1.7, the last four plain). If the chord from the root
to the held point is longer than the rope, the rest lengths grow to the chord (+1%) and the drawn scale follows, so the rope is taut, never
stretched. A tentacle with nothing held gets an exact follow-the-leader pass from the root. The 2% target holds at p95 (1.7%). What remains over
it is two moments: A's release at 54.90-54.96 (its tip leaves her wrist at speed) and C's first frames at 54.72 (14.5% at worst, 2 frames over 10%).
Squash is gone. The wall: with the rope at its length, the guard no longer has to pull stretched rings back, and the B step at 63.7 is gone.

**Strikes, grips, her yank** are as in round 1 (tip spring, follow-through, cinch over 0.36 s, the coil in the bone frame, the 10b yank toward
the root at each take, heaves hauling the span). They now read on a rope that keeps its length: the strike's overshoot and settle no longer
stretch the span, and when she heaves, the span gives and comes back instead of lengthening.

**Look (12d2).** Tentacles: wet dark flesh, blood-brown on the back to a muddy rose belly (texture back [30,6,8], belly [88,52,40]); their
diffuse x(0.44,0.38,0.36) and indirect x(0.3,0.22,0.2) in bold, so the stomach's warm light no longer lifts them to pink in the directed
frames (60.5-61.5). Acid: deep 0x030401, opacity 0.985-0.995. The glow is only at the meniscus collar and the surface edges (`edge`), not
across the plane. The underside of the pool is near black, and the stomach wall under the surface is darkened toward the bile (`BS_HAZE`).
The "lit green plane" at 65.5-66.5 was mostly the submerged flesh and wall showing through 7% transmission at the stomach's exposure.

**"ACT I / THE CLEARING" over the stomach (60.5 in the round-1 comparison sheet).** Not in the film: a sheet-tool artifact. The page shows
the Act I card at t=0, and `#chapter` fades out over 0.6 s (`steps(5)`). motion_sheets seeks straight to 60.5, so its first screenshot
caught the card mid-fade. motion_sheets now waits 700 ms after its pre-roll. In the film (played or seeked) the card is gone long before 51 s.

Gates (final build, bold): seek_test OK (detailed, PS1); clip_check detailed 3 bad steps for her (gullet 2 at 39.3 from the v38.8 dev head, and
stomach 1 at 58.7; classic on the same build gives the same 3), through her 0, tentacles vs wall 0 (classic 1, L1 -17 mm). clip_check PS1 all 0.
gut_check everything inside (both sets). cam_lens directed clear (both sets), follow 12 flagged frames. flash_check 50-70 vhs80 21 short spikes
vs 20 for classic on the same build. New in bold: 61.93 and 64.21, on her face at the acid surface (amp 0.12-0.15); three of classic's are gone.
xray_live_check no errors (both sets). frame_profile 50-70 p50 13.5 ms vs 12.8 classic (+5%), p99 28.4 vs 32.8.

Sheets (30 fps, directed, `--nobark on`, half size): `docs/sheets/r16s/physics/r2_before_classic_directed_52-60.jpg`, `..._60-68.jpg`,
`r2_after_bold_directed_52-60.jpg`, `..._60-68.jpg`.

## Round 3: the acid's colour, the close-up blobs, the overhead section

On the v39.0 dev head with round 2 (785e6fc) merged.

**Acid (12d2, bold).** Bile, not lime: deep 0x060502 (olive-brown), glow (0.44, 0.38, 0.05) (bile yellow-olive, was (0.42, 0.56, 0.07)),
foam 0x2a2410, the folds over it (0.15, 0.13, 0.02). The collar glow is at 0.6 (was 0.85). It is semi-opaque: alpha 0.9 head-on to 0.99
at grazing (was 0.985-0.995), so what is under it shows, darkened. A depth falloff on everything under the surface (`BS_HAZE`): just under it
the wall is still there, tinted olive (x(0.3, 0.27, 0.1)), and by ~0.3 m down it is lost in the bile (1 - exp(-9 depth)). Under the surface
("Under") the pool's underside stays near-black murk, so it does not wash the frame. Pixel check at 65.7: the open acid (27, 25, 8) to
(16, 18, 12) olive-brown; only the collar where she breaks the surface is lit.

**"ACT I" card.** In the film the card shows only for 1.4 s after each chapter start (0, T_BURST, T_EDGE, T_IN; "LATER" at 70.45), so never
in 51-70 in playback. Seeking from the title straight to 60.5 (`setT`, the chapter buttons) clears it on the first drawn frame: screenshots
0-450 ms after such a seek show no card, in v39.0 and in this build. The sheet tool was the only place it showed (it stepped the scene without
the page's frame loop running for a while); fixed in round 2 (motion_sheets waits 700 ms).

**Close-up blobs (14_camera, bold only).** Raycasts from the lens: at 52.47-53.17 ("Pounding (her face)") and 59.0-59.23 ("The ring hits
(her face)") the big rounded shape was **her own near shoulder**, 0.16-0.24 m off the lens. cam_lens missed it because it measures the lens
against her body proxy (0.14 m and 0.11 m, above its 0.1 m flag), not against what is drawn. Fixes:
- `STO_CLR` 0.36 m: "Pounding" and "The surface closes (from above)" use `stoCamClr` (`bodyPushOut` 0.36 m, then `gutSafe`); the ring-hit
  lens pushes out 0.36 m (was 0.25).
- The ring-hit lens was then still thrown 0.2 m onto her shoulder by the grab push-in at 58.9-59.2: `grabPush` ran `gutSafe` on it, and
  `gutSafe`'s clenched ellipsoid pulls in a lens that the ring-hit shot keeps outside it on purpose (the drawn wall gives way round it).
  In bold, a stomach lens that was outside gutSafe before the push now keeps to `stoInside` and its own clearance instead.
- tools/cam_lens.js: a `fill` measure: the share of a 9x5 ray grid that hits her drawn mesh within `--filld` (0.3 m), computed when the lens
  is within 0.5 m of her proxy; flagged over `--fill` (0.2). On v39.0 it flags Pounding 52.40 (0.24), the ring hit 59.00-59.20 (0.42-0.51)
  and "The surface closes" 64.85-65.05 (0.24-0.62). On this build: 0 (max 0.20, "Die, just die" at 54.95, at the limit).
- At 59.1 her near shoulder is now 0.37 m off, in a head-and-shoulders frame (the shot's intent).

**The 62.35-63.9 section ("The acid rises (cross-section)", bold).** The lens is 1.7 m off the chamber's middle (was 2.2), lower (0.12, was 0.25)
and aimed between her hips and her head (was 75% of the way to her hips). The cut chamber, the acid and her fill the frame instead of a small
bag in the black earth. Her head stays in frame (head > 1: 0 frames; at 1.5 m it left the frame for 7).

**B wall step at 63.7:** gone since round 2 (detailed tentacles vs wall 0 steps).

Classic (`snaptrap-bold-sto=classic`) is unchanged: every camera and look change is behind `BOLD_STO`.

## Round 3c: zero spikiness in the stomach

On the v39.3 dev head (v39.1's `tnSmoothRings`, 12b's rope changes) with round 3 merged. Priority over the round-3 list.

**Crossed fins at 61.6 (upper right) and 64.2 (lower left), 12c, bold.** Two causes, both in the drawn tube, not the rope:
- *Coincident rings.* The clearance pass parks a ring it cannot place on the ring before it (`C[o] = C[o-3]`): a zero-length segment. Its
  bend was skipped, and its tangent came from a different pair of rings than its twin's, so two rings in one place faced different ways and the
  skin crossed itself. Now every ring's neighbours for the bend limit and the tangent are the nearest rings at least `TN_COINC` (1.5 mm) away
  (`tnSmoothRings.pa / .nb`, shared with `tnBuild`); a collapsed run in the middle of the tube keeps one radius (the run's smallest), and a run
  at the tube's end is radius 0, so the tube closes over the rings before it (at 61.6 about 50 concentric rings of 16-27 mm lay in one plane:
  a flat disc).
- *Squeezes.* A ring squeezed to 0.5 mm (the fit pass) was met by a linear taper 0.55 x run: from a 7-8 cm tube that is a 10-ring cone, a
  blade with a point. A pinch (a ring under half its size) now caps the rings either side with a half-circle profile of their own radius
  (a fingertip, not a cone), then a taper of at most 1.2 x run, then the 1-2-1 blur. All thin-only, so nothing the clearance kept off her or
  the wall is pushed back through it.
- *Frame.* `_tnN` is parallel-transported ring to ring (rotated by the turn between consecutive tangents, a zero tangent keeps the last one),
  so the ring frame never twists the tube into a ribbon.

**Audit, 51-69 at 30 fps (directed, `--nobark on`), everything that read as a spike:**

| time | what | source | now |
|---|---|---|---|
| 53.4-53.8 | a tentacle side-on, its row of suckers standing out of the silhouette as saw teeth | 12c suckers | bold: suckers sunk (0.9 r, was 0.98) and flatter (0.3, was 0.45); a beaded edge |
| 61.6-61.67 | upper-right blade (tentacle 1's end, flat disc + cone) | 12c drawn rings | fixed: rounded end |
| 64.2 | lower-left crossed fins | 12c coincident rings | fixed |
| 64.2-64.8 | bright vertical blades on the wall behind her | 12d2 crest rim (`BS_WALL`, pow 2.2) | softened: pow 1.6 x 0.55, reads as lit folds |
| 59.5-60.0 | thin red zig-zag lines | mucus strands (12b, `strandMesh`) | not mine (12b): open |
| 59.7, 60.9, 65.3-66.0 | pale boxes at the surface | flotsam props (12a, Lambert boxes) | not changed: open |
| 52.2 | a flat "wing" with a point on top (right of her) | tentacle 1 (8 cm tube, 1.7 m off) lit flat; the point is a 12b mucus strand leaving it (not the root flare: tested without it, same) | open (12b strand) |
| 60.2-61.2, 61.9 | dark tentacle bands at the top, one close to the lens | 12c, the tube seen close | round, beaded edge; reads as flesh |
| 63.97-64.03 | dark red frames | the wall over the lens at the cut | 2 frames, a cut |

Crops (left v39.3, right this build): `docs/sheets/r16s/r3/spikes/spike_<t>.jpg`. Sheets (30 fps, every 2nd frame, directed, `--nobark on`, half size):
`docs/sheets/r16s/r3/before_v39.3_directed_51-60.jpg`, `..._60-69.jpg`, `after_r3c_bold_directed_51-60.jpg`, `..._60-69.jpg`.

**Gates (detailed / PS1, final build):** tent_check identical to round 3 (drawing only: the rope is untouched). clip_check detailed 1 bad step
(58.7, as classic), tentacles vs her 0, vs wall 0; PS1 0. seek_test OK (detailed, PS1, classic). gut_check detailed everything inside; PS1 the
known flotsam torus 40 mm at 66.36 (open, see round 3). cam_lens directed: lens clear on every frame (both sets); follow 13 flagged (round 3
16), PS1 follow 19. flash_check 50-70 vhs80: 15 short spikes (classic 16). xray_live_check: no errors (both). Frame cost 50-70 p50 13.8 vs
classic 13.2 ms (+4.5%).

## Round 4: the close-up blobs measured on the rendered frame; the PS1 flotsam

On v39.4 (2774f84: round 3 merged, the PS1 tentacle shader guard, the 63.95 wall-flash fix).

**The measure (tools/cam_lens.js `fill`).** Round 3's fill cast a 9x5 grid of rays at her meshes, but three r128 raycasts a skinned mesh in its
*bind pose*, so her posed arm in front of the lens read 0. Now it is taken from a rendered frame: her meshes only (layer 30), flat white, into a
96x60 target, with the lens's far plane at min(0.5 m, her head - 8 cm) and her head itself (pixels within 0.17 m of its centre) left out: the
share of the frame that is her body nearer the lens than her face. Flagged over 0.05. On v39.4: Pounding 52.25-53.2 up to 0.22, Die, just die
54.95-56.4 0.24, the ring hit 59.0-59.4 0.24, At the surface 63.95-64.8 0.30 (the plain "under 0.5 m" share also counts a head-and-shoulders
frame's own torso, 0.2-0.3 on shots that read well, so it cannot be the gate).

**The fix (14_camera `FACE_OFF`, bold).** A per-shot offset round her head (yaw, lift, at least this far), applied to the shot's own lens
(then `gutSafe`, `stoInside`), so it is continuous through the shot and pure in t. Chosen offline from rendered frames: 112 offsets per
shot (yaw -60..60, lift 0..45, distance own / 0.65 / 0.8 / 0.95 m), each scored over the shot's frames on the near fill, how much of her head
her own body hides, how much less of her face it sees than the shot's own lens, and the wall's push. (A run-time search on her capsule proxy
was tried first and disagreed with the rendered frames: it swung lenses behind her head or put her arm across her face.)
- Pounding (her face): drawn back to 0.95 m on its own line: fill 0.22 -> 0.00.
- Die, just die (her face): 0.95 m: 0.24 -> 0.05.
- The ring hits (her face): 40 deg round and 0.95 m: 0.24 -> 0.10 at its last frames (0 through 59.25). Her face is three-quarter / profile
  here, not full face: no lens inside the chamber sees her full face past her raised shoulder.
- At the surface (her face): 20 deg, 0.8 m: 0.30 -> 0.04.
- Spat back (her face) and The surface closes cleared too when drawn back, but a tentacle then crossed her head / a wall fold filled a third
  of the frame: left as they were (their fill is her arms at the frame's edges, 0.17 / 0.19 for a few frames).

**PS1 flotsam (12a, bold).** `herdOver` tests 15 points of a piece's bounding ball (5 cm margin); at 66.36 a clenched fold stood in between them
through the torus (40 mm out). After the herd, a piece is now checked vertex by vertex against the wall on each vertex's own bearing
(`flotOver`, 1 cm); if any is out, it is bisected in along its bearing until all are inside, or drawn under (hidden) if not even the axis fits.
gut_check PS1 at 57.41, 62.34, 66.36 (the path that showed it): everything inside.

**The other spike sources (area widened by the lead for these), bold only:**
- *Strand zig-zags (12b, 59.5-60.0, 52.2).* A stomach rope has 12 nodes, drawn straight through them: whipping, it kinked into red lightning
  bolts. `writeStrand` now smooths the drawn copy (`s.p`, rebuilt from the simulation each frame; three 1-2-1 passes, ends pinned), so the beads
  ride the drawn thread, and carries the ring frame along it (parallel transport). The simulation is untouched.
- *Pale boxes on the acid (12d2, 59.7, 60.9, 65.3-66.0).* Raycast: the canteen (a flat khaki cylinder: a pale rectangle edge-on) and the boot
  (a box, dark grey but lit pale). At load the boot becomes a rounded lump of its size, the canteen a flat round flask, the bones (six-sided
  cylinders) rounded capsules; boot and canteen darker (x0.45). Same sizes and places.
- *A fan of bright yellow blades on the wall round her (59.5-60.0).* Not the acid underglow, the crest rim or the wet glints (each switched off:
  no change): the acid's yellow up-light (`gutLight2`, 0xd0b860) raking the clenched folds edge-on. In the stomach it is at 45%
  (`boldStoFrame`); the folds' undersides keep their glow from `uBSacidC`.

  A smoothed node that a clenched fold would put through the wall is drawn in toward the chamber's middle until it clears it by the rope's
  radius (gut_check: stomach webs inside on both sets; reverting such a node to the raw rope put the kink back).

**Shader errors.** Checked on both model sets: flash_check (detailed, PS1, classic) prints the page's console errors (a failed shader compile
logs there): none (only the blocked web font).

**Gates (final build, v39.5 + round 4):**
- seek_test: OK (detailed, PS1, classic).
- clip_check:
  - detailed: 1 bad step (58.7, as classic); tentacles vs her 0 and vs the wall 0.
  - PS1: 0.
- gut_check (all 20 times): everything inside on both sets, including the PS1 torus at 66.36.
- cam_lens (the new rendered fill):
  - directed: 34 flagged frames vs v39.5's 107 (PS1 39 vs 105). Left: the QA-locked "The drop" 51.35-51.6 (0.07), "The grab: her wrist"
    (her arm is the subject, 0.07), "Spat back" / "The surface closes" (above).
  - follow: 85 vs 90.
- flash_check 50-70 vhs80: 15 short spikes (detailed), 17 (PS1), classic 19-20.
- xray_live_check: no errors (both sets).
- tent_check: unchanged in kind (the tentacles keep off the lens, so a moved lens moves them a little).
- Frame cost 50-70 p50: 14.8 ms vs classic 13.5 (+9.6%). v39.5 bold measured 14.8 in the same session, so round 4 adds nothing measurable;
  the vertex checks only run on a piece within 10 cm of the wall.

Before/after frames: `docs/sheets/r16s/r4/` (blob_52.5, blob_55.5, blob_59.1, blob_64.0, strands_59.6, strands_59.9,
strands_boxes_59.7, boxes_60.9, boxes_65.6).
