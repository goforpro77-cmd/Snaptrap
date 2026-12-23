# r18 round 7: the cardia from below (sph18)

The user's note: "the second sphincter still distends and glitches out from the bottom too... investigate how the second and first
sphincters interact... real fixes this time, go deep." It is about the locked "From below: the bulbs" lens, 48.9-51.5, under slam. The
lens and the timing stay. Everything below is slam only. "new" and classic are pixel-identical to v40.13: still_ab, 13 times from 20 to 60,
gives 0.000% for both.

Images are in `docs/img/r18/cardia/`:
- `cardia_views_before.png` / `cardia_views_after.png`: 4 times (49, 49.8, 50.6, 51.4) x 5 views:
  - `lens`: the locked lens.
  - `side`: a side section, x-ray off and on.
  - `up`: inside the stomach looking up at the ring, x-ray off and on.
- `lens_before_after.png`: the graded film, v40.13 against round 7, at 49.0, 49.8 and 50.6.
- `cardia_frames_48.9-51.2.png`: every other frame of the shot. `cardia_44-56_30fps.mp4`: the film from 44 to 56.
- `section_balloon.png`: a section through the ring along its axis, with the lens (black dot) up. Green is the stomach neck rows 0-5,
  blue the gullet's last rows, orange the purse-string rim, red her. Left is v40.13, right is after the wrap.
- `throat_23.4-25.8.png`: the throat hand-off seen through the locked lens.

## Geometry at 49.8

- The cardia ring (purse-string, 07d) is static: centre (-1.53, -6.01, -4.63), axis (0.49, 0.18, 0.85), so it lies almost level. The
  gullet comes into it sideways.
- The lens is at (-1.25, -7.35, -4.98). That is 74 deg off the ring's axis (|axis . view| = 0.28): 0.40 m out on the chamber side of the
  ring's plane and 1.36 m off its axis. **From below, the ring is seen nearly edge on.** Nothing about the purse-string's own shape can
  make it read face on from there; the camera is locked.
- The rim on the chamber side: half-length a = 0.131, R = 0.295. Gullet last row (r242): R 0.303. It is sewn to stomach row 0, the ring
  loop RL. The gullet's tail flares to R 0.37 by 50.6 as she pushes through.

## The artefacts, by mesh

ID renders were made with `toneMapped: false`. An earlier attempt without it gave wrong labels.

### A. "Flat straight vertical edge at her hips": stomach rows 0-1 + the purse-string rim's flat face
- Mesh: stomach wall (Mesh#2795), rows 0-1 on the lens side, plus the purse-string rim (Mesh#4991).
- Why: the neck's lens-side surface ended at the ring loop (row 0), and the ring is edge on to the lens. The rim's outer face is a
  cylinder seen side on. Together they make one straight line, a plane "slicing" her.
- Fixed: partly.
  - The rim's chamber half now pouts (see Fixes, 1): 0.13 m past the mouth and rolled onto her.
  - The neck's last rows are gathered into 9 folds (see Fixes, 3).
- **Still seen**: a vertical boundary at 49-50.4 where the neck's near face meets the ring. It is softer and broken by the gathers and the
  lip, but it is still a line. It comes from where the lens sits. Removing it outright needs the ring to face the lens (an elbow mouth,
  `STO_NK.mouth`). That was retried this round and rejected again: her legs leave the ring sideways and go through the elbow's wall, and
  the mouth's inside is a black void.

### B. "Big smooth red balloon to the left": stomach neck rows 1-5, lens-side columns
- Mesh: stomach wall, neck rows 1-5, columns facing the lens.
- Why (`section_balloon.png`, left): the neck is a Bezier per column from the ring loop to the dome row iC. The dome row lies behind the
  ring's plane, because the chamber reaches back under the sideways gullet. So on the lens side the neck left the ring, ran back over the
  gullet 0.2-0.3 m off it, and then turned down. That makes a shelf with an empty pocket under it. Seen from below it is a smooth lobe that
  ends at the edge-on ring in the straight cut of A. The sag lip (STO_NK.sag 0.15 m, sph18c) added to it.
- Fixed:
  - `stoNeckWrap`, 12a: the neck is draped over the tube.
  - The sag is cut to 25% while she is in the cardia.
  - The lobe is gone (`section_balloon.png`, right). The neck now bulges round her only by the tube's own flare (her width) plus 5 cm of
    wall.

### C. "Dark, ragged, swirling mass round her hips": stomach rows 0-4 near the ring, and the chamber's rugae beyond
- Mesh: stomach wall. It is not the gullet, not the braids and not the neck pleats (pleats off: no change).
- Why: vertex colour. The neck has no rugae, so every neck vertex took the creases' dark base (c0). The stretch term 1.6 (1 - KF) darkened
  it further. Probe at 49.8: rows 0-3 near the ring had colour 0.26-0.36 (red channel), against 0.8+ for the wall around them. The streaks
  are the texture smeared along rows that converge on the ring. Without the map and bump they turn smooth but stay dark (`NOMAP` test), so
  the colour, not the UVs, made it read as a black mass.
- Fixed:
  - While she is in the cardia, the neck's rows are not stretch-darkened.
  - They are lit as their gathers: crests light, valleys dark, the same 9 as the geometry.
  - Same probe after the fix: 0.75-0.87.
- **Still seen**: dark radial streaks below and right of the ring at 49.8. ID: these are the chamber's own rugae past the ring, converging
  on it. They read as folds running into the cardia, so I left them.

### D. The rhythm
- The cardia clock (`spsEnv`/`spsHit` "car") already clenches every 0.5 s from 46.3 to 51.1, with L0 cycling 0.92 -> 0.75.
- The pout rides it: each clench pushes the lip 30% further out (`PS_PO.hit`).
- **Still weak**: from the lens the clench reads only as the lip breathing. The squeeze of her shows better in the `up` views.

### E. Pops
At 49.97 and 50.57-50.77, the pouted lip's crest is briefly seen edge on above her as a thin flap.

## Fixes (slam only)

1. **07d `psPout` / psUpdate: the cardia pouts.**
   - The chamber half of the rim's profile (rows on the chamber side, `hs`) is everted past the mouth:
     - It runs along her for the first 30% of its length (u0).
     - Then it rolls out (sin^0.75) as a lip `PS_PO.d` = 0.13 m deep.
     - Then it rolls back to the wall.
   - The lip is gathered into 9 broad round lobes, not the rim's 14 pleats. Deep 14-pleat cuts (tried: fa 0.012) serrated its outline into
     a saw edge.
   - The crest rolls 22% of the way back out over the rim (`ov`), so the lens sees the lip's outline, not the rim's straight edge.
   - Her band is extended 0.2 m under the lip so it fits her (`ext`).
   - The pout is keyed to `spsEnv("car")` x (1 + 0.3 `spsHit`), so it opens with the grip and swells on each clench.
2. **12a `stoNeckWrap` (called after stoNeckShape): the neck wraps the tube's end.**
   - It samples the last 110 gullet fine rows: centre, mean radius, tangent and position along the axis.
   - For every neck vertex (rows 1 .. iC-1) behind the ring, over the tube, it remaps the height off the tube's wall: e -> e sm(0.08, 0.5, e).
     - Close in, the neck lies on the tube.
     - Past 0.5 m (the chamber's own wall turning away) it is left alone.
   - It is weighted in over T_SPHINCTER - 0.8 .. - 0.2 and out over T_FALL + 0.3 .. + 1.0, and fades toward the dome row.
3. **12a stoNeckShape:**
   - The sag lip is 25% while she is in the cardia.
   - The neck's 11 shallow pleats become 9 deeper gathers (4 cm) in the rows next to the ring, matching the lip's 9.
4. **12a stoPass colour:** the neck is not stretch-darkened and is lit as its gathers (see C).

An earlier build had a bug: a comment swallowed the stomach colour clamp and the ring term for **every** mode (still_ab 8.5% at 53.9,
"new"). It is fixed. The note is here because it is easy to repeat: the colour loop is one long line per statement.

## Throat hand-off (23.3-26), reviewed, not changed

See `throat_23.4-25.8.png`.
- 23.4-24.6, x-ray lens:
  - The throat ring reads as a clean ring round her.
  - The ragged wedge "teeth" on its cut edge are the x-ray cut through the folds. They are not a mesh error.
- 24.9-25.2: the iris closes over her as a pleated rosette. It reads well.
- 25.2:
  - The closed throat fills the frame for about 0.15 s with nothing of her but a speck in its centre.
  - It is not a glitch, but a hard empty beat.
- 25.5-25.8:
  - The gullet takes her.
  - The gullet's wall texture beside her is blotchy (left at 25.8).
- Gap meter on the throat (shut 23.83-24.73): p50 1.8 mm, p95 2.8, max 9.5 mm. Unchanged.
- Let-go (24.73-25.2):
  - Max 124 mm, frame median of max 46 mm. Unchanged; it is the ring letting go on purpose.
  - It does not show: the lens is on the iris.
- Not changed this round.

## How the two sphincters interact

- They are two purse-string rims (07d): "thr" at the throat, "car" at the cardia.
- Each runs its own clock (`spsEnv`, `spsHit`, `spsL0`). They share nothing but the gullet between them.
- The gullet's last row is sewn to stomach row 0, so the cardia's look from below is mostly the **stomach neck** (12a stoNeckCurve /
  Shape / Unfold / Wrap), not the purse-string.
- The braid-wall guard (sph18f) and tentacle B's wall limit (sph18g) act on the stomach wall after the neck. Neither changes the neck in
  48.9-51.5.

## Hand-off to gul18's peristalsis ("peri")

- origin/claude/r18-gul (dd74005) exposes no peri hook yet, so the cardia keeps its own clock.
- Proposed: gul18 exposes a pure `gulPeriCardiaT(t)` (time of the wave front's arrival at the cardia, or null). `spsEnv("car")` could
  then open on it, and its first clench could land on it. That is a 2-line change in 07d.
- 12a6 was not touched.

## Gates

| gate | result |
|---|---|
| gap meter, cardia shut 46.23-51.1 | p50 1.7 -> 1.4 mm, p95 2.0 -> 1.9, max 22.5 -> 22.0, deepest -69 -> -49 mm |
| gap meter, throat | unchanged |
| clip_check, detailed | out 0 everywhere but the known 55.2 false positive |
| clip_check, ps1 | out 0 everywhere but the known 55.2 false positive |
| seek_test, detailed and ps1 | OK |
| shader probe, both models | no errors (the usual font ERR_FAILED only) |
| still_ab "new" vs v40.13 (20, 24.3, 30, 46.8, 48, 49, 49.8, 50.6, 51.2, 52, 53.9, 55, 60) | 0.000% |
| still_ab classic vs v40.13 (same times) | 0.000% |

## Self-review: what is still wrong (watched 44-56 at 30 fps)

1. A vertical edge at the ring is still visible at 48.9-50.4 (A). It is softer and lipped, but there.
2. A thin lip flap pops at 49.97 and at 50.57-50.77 above her (E).
3. The clench is weak from the lens (D).
4. Dark radial streaks below and right at 49.8: the chamber's rugae (C). I judge them acceptable.
5. The pouted lip at its peak overlaps her hips by up to 49 mm (gap "deepest"), down from 69 mm before. It is hidden by her from the lens.
