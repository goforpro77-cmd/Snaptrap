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

## The everter sequence (evseq), first batch

Toggle `snaptrap-evseq`, default on (it needs `snaptrap-evx` on). It adds its own FILM_INSERTS row, "evseq": **20 s**, after ev19's
"evbeat" row (or where it would be) and before "The everter (close)". **The film is 20 s longer with it on.** With it off, the film is
batch 2 exactly. Code: the end of `src/12dz_sprayers.js` (the tracks, her pin drive, the shots) and the mouthparts in `src/12dy_spewheads.js`.

Beats (s from T_EVS0 = 76.48 in mix):

| s | shot | what happens |
|---|---|---|
| 0 | The everter unrolls (close) | A (S1) unrolls out of its sheath in nine lurches, ring by ring, wet and ribbed. From 2.3 s its lips peel back off a ring of hooks; it pulses. |
| 4.0 | Her face: it unrolls at her | Her horror. |
| 5.4 | It comes at her | A slithers in at her face; she backs to the wall (`back`, from 5.3) and her legs give (`slump`, 7.1–7.9). |
| 8.4 | It rears over her | A rears back over her and weaves, slow and wide; at 9.7 its mouthparts work and swell (a fake-out: lips dilate, a swell runs up it). |
| 11.1 | The second one (close) | B (S2) comes out of its own wall on her right and probes in. Its mouth hangs 5–8 cm off her face, trembling slowly (no jitter), drooling, and never touches. She turns away in disgust (12.0–14.3). |
| 14.4 | It spews by her | B draws off. A spews onto the wall by her left shoulder (15.0), B onto the wall by her right hip (16.3): it splashes onto her. She ducks under it (`hit`). |
| 16.9 | The roof lets go | The sphincter head (S4) comes down out of the roof and lets go a deluge over her back and head (17.4, 1.7 s), her forearms over her face. |
| 20 | (The everter (close)) | The film goes on as before. |

- Her pose: lab18's `herPinned` (`back`, `slump`, `disgust`, `hit`, `flinch`), wall point 0.9 m over the acid, right behind where she
  stands (she starts 0.3 m off it). `herPinAt` is registered (chained to any earlier one).
- Exposed: `evSeqW(t)` (0..1 while the beat drives her), `T_EVS0`/`T_EVS1`, and `spwEvertAt(i, t)` → `{ext, lips, pulse}` (A and B,
  pure in t, null outside the beat).
- B's near-brush is measured on the head as drawn every frame: her body's nearest approach to B's proboscis and mouth (surface to
  surface). Where it would come inside 5 cm, B is drawn shorter. Over 11.6–14.3 s it holds at 4.6–11 cm.
- The mouthparts (only while the beat drives them): a ring of 12 hooks that stand up and splay out as the lips peel back, and three
  rows of smaller hooks raked back along the last segments, pulsing.
- Nothing touches her face. The tentacles hold only what they held before (her wrists, ankles and waist).

Gates (this build):
- seek_test OK on detailed and ps1.
- Shader probe: 0 unlinked, 0 errors (mix detailed and ps1, classic). The mix build has one more program with the sequence on (the
  hooks are an instanced mesh of the flesh shader); with it off it has the same set as before.
- still_ab, 8 times: `snaptrap-evseq=off` vs batch 2 0.000% (detailed and ps1); `snaptrap-evx=off` vs v40.82 0.000%; classic vs classic 0.000%.
- clip_check 46–112 (the whole sequence included): 0 steps through her, 0 through the wall.

Clips (real speed): `docs/img/r19/acid_evseq_b1_film.mp4` (the film lens, 76.2–96.6) and `docs/img/r19/acid_evseq_b1_orbit.mp4` (a
fixed lens in front of her, following her, 87.0–95.0: B's near-brush, the spews, the deluge).

Still wrong in this batch:
- "It rears over her" frames A well but cuts her off at the bottom of the frame.
- B's mouth hangs at her brow, a little above her eyes, rather than square in front of her face.
- A thin mucus string (the frill-to-sheath ropes) hangs in mid-air in the close-up: with the long proboscis it snaps and its ends hang
  apart. It reads as a floating thread.
- Her reactions are fear and effort. Her disgust turn reads more as a recoil in the close two-shot.

## Batch 3: qa19 #19 (the everters jumping in the clench), and the direct hit

- **Jumps (c2ff192):** under evx, after every clearance pass (and again after the camera-view pass that bends the last rows), each
  stalk row moves at most 2.6 m per scene second (about 6.5 cm a frame at the film's pace). The head's axis, the tangent over its
  last four rows, turns at most 3.5 rad/s: its mouth had been swinging end for end, 0.66 m in one frame, while the head itself stood
  still. Its roll-out changes by at most 1.2 lengths a second. None of these apply across a cut or a seek. With evx off it is v40.82.
  qa19's metric (stepTo at 30 fps, 69–86.5 s, mouth moves within one shot):

  | | over 50 cm | over 15 cm |
  |---|---|---|
  | evx off | 3 | 90 |
  | batch 2 | 8 | 88 |
  | batch 3 | **0** | **8** |

  With evseq on, over 69–106.5 s (the same clench, 20 s later): 1 and 23. Min gaps are unchanged but for S1–S2, 3 mm at 77.6.
- **The free-camera throw in `profile()`:** I could not reproduce it (free camera in the stomach at 66, 72, 79 and 82, flying, on
  v40.82 and on this build). The index it threw on is now clamped to the table, so a NaN can no longer throw there.
- **The direct hit (the user, via the parent):** A's spew (15.0 s in the beat) now lands square on her left arm and shoulder while her
  forearms are up over her face: 1.15 s, thicker. Her face takes no stream and the chest is never the target. She recoils in pain
  ("pain", then "burning"), with two flinches. Her left sleeve pits and holes (WEAR.sleeves +0.22 over 1 s) and her clothes smoke more
  (WEAR.acid +0.12: 12d's smoke). Nothing changes on the shirt front or the shorts. B's spew and the deluge still splash on and round her.

## Round 20, batch 2a (findings handed to end20, who owns her blending)

Measured in stepped play at 30 fps over 92–116 (default dev, both beats on), per frame: root, head, hands, elbows (m) and shoulder and
elbow rotation (rad). On v40.97 the root is fine (≤ 8 cm), but at each spew her elbows flip 0.3–0.5 m with her hands on target
(shoulders 1.5–2.6 rad a step: 108.175, 109.525, 110.3, 110.6). There are two causes, both in the pose. I wrote fixes for both but don't
push them, under the parent's ruling:

1. **Hand targets folded into her shoulders.** Cornered and curled, her IK targets sit 0.12–0.26 m from her shoulders, so the arm folds
   flat and the reach's direction swings round the shoulder as the target moves a few cm. Fix: a smooth floor keeping each target ≥ 0.32 m
   out along her body's forward-up, only under her guard and while the pin comes in, and only for a target within ~0.5 m of the shoulder.
   With it the spew-time flips went to hands ≤ 6 cm and elbows 10–22 cm a frame (`r20_acid_armReach_for_end20.js`).
2. **The hit hinge lerp.** In `herPinned`, `hn.lerp(hh, hit)` between near-opposite hinges passes through ~0. Opt-in fix (`pin.hintRot`):
   blend the elbows' ways (hinge × reach) and bow the blend down her body (`r20_acid_hintRot_for_end20.patch`). On its own this did
   not cure the flips: (1) did.

What I tried and threw away: an evsKeepOut pass (superseded by end20's gutDepth fix); stretching the pin's ramp-in to 1.2 s (it made
her root step 8–19 cm at 98.8–99.7); blending the hinge in by w (worse).
