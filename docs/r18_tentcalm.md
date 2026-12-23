# Round 18: tentcalm, the stomach's tentacles (12c) calmed

The user said "too much tentacle spazzing around her still!" The toggle is localStorage `snaptrap-tentcalm`, on unless it is "off". Off is pixel-identical to v40.33.

## Measured

`tools/tent_calm.js` plays the stomach section (57–85 s, detailed model, quality high) at a fixed frame rate in real time. For each live tentacle it follows the middle and the tip **as drawn** (after the guards and the settle filter) and **as simulated**. It reports:
- speed and acceleration;
- direction flips: the velocity turning more than 90° between frames while moving faster than 5 cm/s;
- guard snaps: a drawn ring moving more than 1 cm further in a frame than its simulated point.

| fps | before | after |
|-|-|-|
| 60 | tc_b60 | tc_a60 |
| 20 | tc_off_20 | tc_on_20 |
| 10 | tc_off_10 | tc_on_10 |

| fps | point | flips/s off → on | accel p95 (m/s²) off → on | speed p95 (m/s) off → on |
|-|-|-|-|-|
| 60 | mid (mean of 6) | 0.77 → 0.81 | 27 → 30 | 1.87 → 1.36 |
| 60 | tip (mean of 6) | 2.95 → 2.79 | 140 → 130 | 3.07 → 2.48 |
| 60 | guard snaps /s | 232.57 → 202.75 | | |
| 20 | mid (mean of 6) | 0.67 → 0.58 | 30 → 26 | 1.96 → 1.35 |
| 20 | tip (mean of 6) | 1.44 → 1.49 | 81 → 76 | 3.00 → 2.34 |
| 20 | guard snaps /s | 219.61 → 183.29 | | |
| 10 | mid (mean of 6) | 1.10 → 0.52 | 28 → 18 | 2.11 → 1.23 |
| 10 | tip (mean of 6) | 1.60 → 1.26 | 40 → 33 | 2.96 → 2.07 |
| 10 | guard snaps /s | 168.54 → 149.25 | | |

What the numbers show:
- **Most of the jerk is in the tips.** The grabbing tips (A, B, W, L1, L2) are wound on her wrists, ankles and waist, so they move with her when she is heaved and thrown. The worst is W's tip on her waist, at about 7 flips/s at 60 fps, before and after.
- **The guards are the other source.** About 200 ring-frames per second of film move more than 1 cm further than the simulation, by up to a metre: the drawn rings forced out of her, the wall and the lens.
- **Low frame rates are not twitchier.** At 20 and 10 fps there are fewer flips and lower acceleration than at 60 fps (the frames sample less often, and the settle filter's step grows with the frame).
- **The worst half-seconds** (summed tip acceleration) are:
  - "The walls close in" (72.2 s);
  - "Spat back (wide)" (73.4 s);
  - "The acid rises (cross-section)" (76.3 s);
  - "At the surface (her face)" (77.9 s);
  - "Under (section)" (81.7 s).

  The wide and section shots also show 12dz's spewer stalks, which this tool does not measure.

## Changed (on)

- **The sway (tnDrive):** 0.55× the rate and 0.75× the reach.
- **The wander (tnStep):** half the rate, 0.6× the size.
- **Damping:** 0.93 → 0.90 a step.
- **Each free point's step** is capped at 1.3 m/s, and its change at 28 m/s², then pushed out of her and the lens again. Points pinned on her, their neighbours, and the cut end are left alone, so the grabs and their timing are unchanged.
- **The drawn rings:** a softer spring (13–34 → 8–20 rad/s), an acceleration cap of 180 → 60 m/s², and more smoothing along the free span.

Holding a guard's push into the next frame, instead of letting the ring fall back in, was tried. It threw A's middle about (27 → 118 m/s² p95), so it was dropped.

**Result:**
- Peak speeds fall by a quarter to two fifths: mid-points 1.9 → 1.4 m/s, tips 3.1 → 2.5 m/s at 60 fps.
- At 10 fps, flips are halved.
- At 60 fps, flips and acceleration hardly move, because the tips are held on her.

**To calm it more, a decision is needed** (not done here):
- ease her own heaves in the stomach;
- or let the wound tips slip along her limb instead of being held rigidly;
- or let the guards ease rings out over several frames, which would mean briefly showing a tentacle inside her or the wall.

## Clip

`docs/img/r18/tentcalm/tentcalm_72-79.mp4`: 72–79 s at real film speed, 60 fps simulation shown at 30 fps, detailed model. Left is off, right is on.

## Gates

- **still_ab** (v40.33 against on-build with tentcalm off) at 60, 66, 72, 76 and 80 s: 0.000%.
- **seek_test:** OK.
- **wrack_check:** runs; it covers the gullet, which this change does not touch.
