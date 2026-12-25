# Round 19, acid18: the everters

Toggle: localStorage `snaptrap-evx`, on by default. `off` is v40.74 exactly: still_ab gives 0.000% on detailed and ps1 at 8 times.
Mix and everter heads only.

## Batch 1 (ea4efcb)

- **Further out of the sheath (12dy):** the proboscis rolls out to 0.42, against 0.22 before (in the head's own units, about 0.55 m on S1).
  Its rings stay fixed at the root, so the tip is seen to roll out. It sags with its weight, about 8 cm at full length, and dips and
  settles after each lurch. It is thicker for its length, with a collar at the rolling tip. It has 64 rings instead of 30, so the ribs
  don't alias, and a wetter finish (region 5 in the flesh shader). It is drawn back in a little slower.
- **Spread out (12dz):** each everter has its own lane round her head, measured in the stomach's frame: S1 back-left (−40°), S2 right
  (+45°), S3 further right (+100°). S3's root moves round the wall to +100°, between S2 and tentacle B; it used to grow from S1's side
  and hang under it. The nozzles still avoid its old root, so they stay where they were.
- **Clearance (12dz):** each head is pushed clear of everything placed before it this frame (stalks, heads and proboscises) and of
  the sphincter head's column. Each roll-out stops short of those, allowing for its writhe. A last pass, after the camera-view
  clearing, keeps each stalk and sheath at least 5 cm off those placed before it. The reach is eased, so the tip doesn't jitter.

Clearance check: `tools/everter_clear.js` (drawn meshes, every 0.05 s, 66–86 s), summarised by `tools/everter_clear_sum.py`.

| pair | v40.74 min gap | batch 1 min gap |
|---|---|---|
| S1–S4 (the sphincter head) | 0 mm at 73.4 | 42 mm |
| S2–S4 | 57 mm | 106 mm |
| S3–S4 | 15 mm | 81 mm |
| S1–S3 | 1 mm | 148 mm |
| S2–S3 | 1 mm | 13 mm (79.65, in the clench) |
| S1–S2 | 2 mm | 4 mm (80.95, in the clench: S2's head against S1's stalk) |

Head-base moves over 15 cm per 0.05 s: 67 in v40.74, 50 now. v40.74 already has 0.3–0.5 m jumps at shot changes and as the spewers
come out.

Gates:
- seek_test OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- `snaptrap-evx=off` vs v40.74, and classic vs classic: 0.000% on detailed and ps1.
- clip_check 46–92: 0 tentacle steps through her or the wall.

Clip: `docs/img/r19/acid_b1_before_after.mp4`. Real speed, v40.74 on the left: the film lens 74.9–77.2 (the everter close-up) and
79.3–82.3 (all four in the clench), and a fixed orbit lens 79.3–82.3.

Still wrong: in the clench (79.5–82.5) the chamber is too small for the lanes, and S1–S2 and S2–S3 still come within 1–2 cm. Next:
the heads draw back toward their roots, which are far apart, and reach with the proboscis.

## Batch 2 (bc35487, on dev v40.82)

All of this is under `snaptrap-evx` (default on). With it off, the film is v40.82 exactly.

- **qa19 #10, the snap as S1 first comes out (now at 70.1):** the stalk uncoiled from its wall in 1.6 s with an S-shaped ramp, so its
  tip crossed 1.4 m in 0.25 s. It now uncoils over 2.2 s on an even ramp. The jump is gone from the motion list.
- **qa19 #2, hardly ever out near her:** between gushes each everter now hangs about a third out, slowly breathing in and out. Over
  68–88 s the proboscis is drawn more than 10 cm out 65% of the time on S1 and 73% on S2. The reach cap is 15 cm short of her (it
  was 30 cm).
- **qa19 #7 and sph18, tentacles:** every tentacle ring this frame (its full radius + 1 cm) is now a hard obstacle in the head push,
  the roll-out march and the last spacing pass, so a head or proboscis stops short of a coil on her wrist, ankle or waist.
- **qa19 #9, a cut to her face with an everter across it:** every shot whose name has "her face" keeps the everters out of the line
  from the lens to her face, from the cut's first frame (the camera runs before the spewers each frame, so the shot is current).
- **The clench:** the heads draw back toward their roots (which are far apart) by up to 80%, and reach 22 cm less.

| pair | v40.82 (evx off) | batch 1 | batch 2 |
|---|---|---|---|
| S1–S4 | 1 mm | 75 mm | 48 mm |
| S2–S4 | 4 mm | 58 mm | 58 mm |
| S3–S4 | 3 mm | 354 mm | 389 mm |
| S1–S3 | 2 mm | 90 mm | 155 mm |
| S1–S2 | 1 mm | 6 mm | 7 mm (83.0, in the clench) |
| S2–S3 | 1 mm | 9 mm | 7 mm (83.1, in the clench) |

Head moves over 0.3 m per 0.05 s: 16 with evx off, 9 in batch 1, 6 now.

Clip: `docs/img/r19/acid_b2_before_after.mp4`, real speed, v40.82 on the left: the film lens 69.6–71.4 (S1 coming out), the film
lens 81.2–84.2 (the clench), and a fixed orbit lens 81.2–84.2.

Still wrong: in the clench, S1–S2 and S2–S3 still come within 7 mm (stalk against stalk, where the chamber is smallest).
