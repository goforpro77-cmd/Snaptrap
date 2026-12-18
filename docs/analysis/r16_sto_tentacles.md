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

Results: see the "after" section below once measured.
