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

## Round 7b: the flap pops, and two prepared options for the edge-on line

### The pops at 49.97 and 50.57-50.77 (fixed)
ID renders at 49.967 and 50.633 show two separate causes.

1. **The gullet's tail through the neck** (most of it; the large sheet). `stoNeckWrap` laid the neck at the tube's *mean* radius + 5 cm.
   Her legs flare the tube unevenly (R up to 0.37 on one side), so the flared side came through the neck as a sheet. Measured as gullet
   pixels in the lens crop at 50.633: 1993.
   - Fix: the wrap now uses the tube's own extent toward each neck vertex (the support of its section along that direction, interpolated
     between sampled rings) plus 5 cm.
   - Neck vertices that were inside the flare are pushed out onto it.
   - The wrap fades in over 15 cm from the tube's end and from its last sample (`STO_NK.wf`). A hard stop there left a step.
   - Gullet pixels at 50.633: 1993 -> 487. The rest is the ring's own sewn row, the purse-string's band.
2. **The pouted lip's crest seen edge on** (the thin sheet left of her at 50.6). The pout is cut from 0.13 to 0.08 m (`PS_PO.d`), so the
   crest no longer stands proud of the neck as a flap.

Check: every frame 48.9-51.2 at 60 Hz (139 frames) was looked at, against v40.13 (`popcheck_48.9-51.2_60hz_frames.png`, `popcheck_48.9-51.2_60fps.mp4`;
`cardia_44-56_30fps.mp4` above is from before this fix). No flaps or pops remain. The frame-to-frame change in
the ring region matches v40.13 within 0.01 everywhere (the big step at 51.100 is the cut).

The pale vertical band at 49.92-50.0, upper left of the ring, is in v40.13 too (the chamber's light). It is not new.

### Option (a): the locked lens tilted (prepared, OFF)
- Toggle: `localStorage "snaptrap-cardialens"` = the angle in degrees between the line of sight and the ring's axis (now 74).
- The lens swings round the cardia's centre at the same distance, toward the chamber's end of the axis. The look target is unchanged.
- Stills at 55, 45 and 38 deg (49.0 / 49.8 / 50.6): `docs/img/r18/cardia/optA_lens_tilt_55_45_38.png`.
- **55 deg is the smallest tilt where the pucker reads.** The ring is a round mouth with the lip all round her hips, and the straight
  edge is gone.
- At 45 and 38 deg, by 50.6 her legs and boots come at the lens from below. That is closer to framing rule 1, so I don't recommend them.
- Note: at any angle this is still the from-below lens (it is the QA-locked shot, so it was already allowed). Tilting it does not change
  that.

### Option (b): an added shot (prepared, OFF)
- Toggle: `localStorage "snaptrap-cardiashot"` = seconds, 1.5 .. 2. Slam only.
- **Timing:**
  - `CSHOT_X` is added to `EXIT_X`, so the exit's pause after the bulbs is that much longer. Everything from T_EXIT on is that much later.
    The film is longer; nothing is cut or sped up.
  - The new shot "The lip on her waist (from the side)" runs T_EXIT + 0.15 .. + 0.15 + CSHOT_X, between "From below: the bulbs" and
    "The ring on her waist (section)". Every other shot keeps its length.
- **Clenches:**
  - In the added time the cardia clenches on about every 0.55 s: `CSHOT_N` = 3 for 1.75 s (extra markers in `SPS_CAR_MK`).
  - The clenches are pure clench and squeeze; they don't move her. Only the haul's slam drags her on, as before.
  - Each one has a "clamp" sound.
- **Lens (`CSHOT` in 14_camera; tries in `docs/img/r18/cardia/optB_lens_tries.png`):**
  - Inside the chamber: there's no room. The wall-safe projection pushed the lens onto her hip (close-up, her hip filling the frame).
  - Out in the earth with a slab cut, like the exit's sections: the slab slices the gullet, and its flat cap hides the ring.
  - Out in the earth with a **window** cut: a tube of radius 0.5 m along the line of sight, from 0.45 m off the ring's centre out to the
    lens. This opens the near wall and leaves the ring, the gullet and her whole. Kept settings: 2.2 m out, 35 deg off the cardia's axis on
    the chamber side, 0.35 m above the ring's centre, framed 0.45 m toward the tube.
  - Without the X-ray it falls back to the exit's tube shot.
- **It does not pass the brief yet, and I don't think a chamber-side lens can.**
  - The pouted lip is on the ring's chamber face, and from the chamber that face holds her hips and legs.
  - Any three-quarter on it looks at her lower body from behind. On the other side (c9) it is her rear, outright. That is rejected.
  - At a wide/medium size the lip is too small to read as a pucker.
- **What would work:** a three-quarter from her torso's side (up the tube, her face and arms), with the ring clamped round her waist.
  That needs the purse-string's gullet half to pout as well (today only the chamber half does). It is a design call for the parent.
- 30 fps clip of the kept settings, for reference only: `docs/img/r18/cardia/optB_added_shot_30fps.mp4` (50.6-53.4, toggle on, 1.75 s).
- Toggles off: pixel-identical to the build with these fixes (still_ab, 9 times, 0.000%).


## Round 7b, applied: both options ON under slam (the user chose both)

- **(a)** The bulbs lens is tilted to **45 deg** off the ring's axis (`CLENS_DEF`, 14_camera). The parent asked for 35-45. 55 already
  reads; 45 is the gentlest within the range. Timing and length are unchanged. localStorage "snaptrap-cardialens" = degrees, or "off".
- **(b)** The added shot is **1.75 s** (`CSHOT_X`, 01_core). localStorage "snaptrap-cardiashot" = 1.5-2, or "off".
  - The film is 1.75 s longer from T_EXIT on. Every later shot keeps its length.
  - The QA-lock test (`cutLocked`) already takes the whole EXIT_X back out, so the locks follow.
  - **Lens:** the exit's own section (the cut through the ring's middle) seen three-quarter from her **torso's** side. It is out in the
    earth, 1.5 m off, 35 deg round from square-on toward her head's end of the axis, 0.35 m above the ring (her chest's height), framed
    0.1 m up the tube.
  - The cut draws the sphincters' rims **whole** (`x.whole` -> `bulbMat.userData.xrOff`, a new per-material uniform `uXOff` in 15b's
    X-ray patch; 0 everywhere else, so every other shot is unchanged). The ring stands round her waist, pleated and clenching (3 clenches
    in the shot), with the walls sectioned round it, her face and arms up the tube and her legs into the chamber.
  - Not centred on her rear; side-on; medium.
  - The earlier tries (chamber-side window, torso-side window) are in `optB_lens_tries.png`.
- **The film's clock after the added shot.** The chamber's beats (T_*, tsto) moved 1.75 s with the shot, but several sways read the raw
  scene clock: the struggle noise on her whole body (10a lifeLayer), the stomach branch's sines (10_pose), the coat, hair and tail sways
  (11 applyPoseCore) and the stomach wall's swells (12a stoGoals). Each swing landed on a different beat than the one validated before,
  and clip_check caught it: her thumb 35.7 mm through the stomach wall at 69.45, and in ps1 tentacle C 52 mm through her at 69.9.
  - Fix: those sways run CSHOT_X s behind after the cut into the added shot (`tq`/`tw`, a jump hidden by that cut).
  - So under slam, everything after the shot is pose-for-pose the film from before the shot was added (checked: every pose field equal
    at 63/66/69.45 against 61.25/64.25/67.7 with the shot off). 69.45 is back to its +13.6 mm.
  - new/classic: CSHOT_X = 0, so nothing changes.

### Gates (applied build)
- clip_check detailed: no failing steps (the old 55.2 false positive is gone too). Worst: gullet 8.1 mm, stomach 0.0 mm at 53.05;
  tentacles 1.3 mm vs her body, 1.9 mm vs the wall.
- clip_check ps1: no failing steps. Tentacles 1.5 mm vs her body, 9.0 mm vs the wall.
- seek_test detailed and ps1: OK. Shader probe, both models: clean.
- still_ab against v40.13, at 20, 24.3, 30, 46.8, 48, 49.8, 50.6, 51.2, 53.9, 60, 66 and 72 s: "new" 0.000%, classic 0.000%.
- Clip: `cardia_applied_47-56.75_30fps.mp4` and `cardia_applied_47-56.75_sheet.png` (30 fps, 47 to 55 + CSHOT_X).

### Self-review (watched at 30 fps)
- **(a) at 45 deg.** The ring's lip reads as a rim round her legs, not a flat disc. But at this tilt her boots come down at the lens by
  50.5-50.9 (from below, the soles fill the bottom of frame). The bulbs shot is a locked low lens, and the tilt makes her legs the
  subject for about 0.4 s. This is the concern from round 7b. 55 deg (the least tilt that read in 7b's stills) is one key away:
  localStorage "snaptrap-cardialens" = 55, or CLENS_DEF.
- **(b) "The lip on her waist (from the side)", 51.25-53.0.**
  - Side-on, three-quarter, at about her chest's height, medium. The frame is centred on her head and torso.
  - The dark ring stands round her waist, clenching three times. Her face (fear) and arms are up the tube; her legs show small,
    lower right, into the chamber.
  - It holds steady, with no pops, and cuts cleanly into the section at 53.0.
  - Weak point: the pleats are dark on dark, so the clench reads as a pulse of the collar rather than as folds.
- Nothing after the shot moves differently from the film before the shot was added (see "the film's clock" above).

### Round 7b, revised after the parent's later messages
- **(a)** is now **55 deg** by default (CLENS_DEF). There is a setup row, "Cardia lens tilt (slam)": 55 (the pucker reads) or 74
  (the original lens).
- **(b)** is **PAUSED** and off by default (localStorage "snaptrap-cardiashot" = 1.5..2 turns it on). The shot and the sway-clock
  fix stay in the code. With CSHOT_X = 0 they change nothing; against round 7, slam is 0.000% at 24.3, 46.8, 48.5, 51.2, 53.9, 60
  and 72.
- Gates for this push: "new" and classic 0.000% against v40.13 at 9 times; seek_test OK on both models.

## Does the cardia's wall touch her? (sph18, measured on v40.25, nothing changed)
- **Meter.** `tools/throat_gap.cjs` now also counts any wall no deeper than 10 cm behind her edge (so it works on lenses that are not
  sections), and reports the rows the cardia's band covers on screen. At 640x360, from the film lens, 17 samples over 46.55-55.8.
- **Results.**
  - Median gap is 0 px in every shot.
  - The sections (47.75, 52.9, 54.6) and the side shot (51.15) have p90 3-5 px.
  - Two places show daylight (cyan in `docs/img/r18/cardia/cardia_gap_46.55_50.05.png`):
    - The from-above face shots (46.3-47.55): p90 7-8 px. The cardia's hole is wider than her head and shoulders as they enter it.
    - "From below: the bulbs" (49.05-51.05, QA-locked): p90 7-8 px. A dark hollow round her calves just inside the ring.

## Batch 4: the cardia's clamp (slam only)
- **A meter for the ring itself.** `node tools/ring_gap.cjs page.html t1,... car|thr` measures from the film lens at 640x360.
  - Daylight: pixels outside her silhouette whose line of sight passes through the ring's opening and on past its band, i.e. seeing past
    her through the ring.
  - Section shots: per screen row within 15 cm of the ring's plane, px from her silhouette to the first cut face.
  - `throat_gap.cjs` stays as it was. On lenses looking along the tube (from above, from below) it counts the wall lower down the tube
    beside her (deeper than her edge, even where it lies on her), and the stomach chamber her legs hang into. That was the 7-8 px
    "daylight" reported above.
- **Dev (v40.25) already passes at the ring.** 21 samples over 46.3-55.8: 0 daylight px through the ring in every shot, and 0 px at
  her waist in the three sections (53.05, 53.55, 54.8). The band itself hugs her.
- **What stood off her was the gullet's last stretch** in the from-above shots and "Chewed through (section)" (46.3-47.8).
  - Fix: while the cardia has her (chewEnv "car"), the gullet's last 1.5 m clamps her like the throat (12a gulCarClamp).
  - It eases off over the last 0.4 s of "Chewed through (section)" (48.5-48.9), before the cut to the locked bulbs shot. The band
    already lies on her there and after. Laid on her head, the gullet's cut band covered her face in the locked "She might get out
    (her face)" (53.9): a 33% change, now 0.5%.
  - The drape, lens and end-row changes below apply only under this clamp. The throat (batch 3) is unchanged: 0.000% at 22.5.
  - The lens keeps only its own 0.45 m clear (its floor no longer fades out over 0.25 m past that).
  - The drape falls away 4x faster from limbs that stand out (her flung arms, gul18's; not fought), so it dips onto her trunk between
    them.
  - The wrap reaches 2 rows from the tube's end at the ring, not 6.
  - Measured in 3D (wall vs her body capsules, per spoke that meets her, rows m 8.4-10.7): median 2.3-3.3 cm -> 1.1-1.9 cm, p90
    13-16 cm -> 8-14 cm. The p90 left is the drape beside her flung arms.
- **Gates.**
  - Slam vs v40.25: 0.000% at 17.4, 22.5 and 49.8 (locked); the change is at 46.55 (3%) and 47.8 (15%); 0.06-0.5% at 51.2,
    53.9 and 60 (the softbody settling).
  - clip_check 45.5-57, both models: four failing steps, all on dev v40.25 too with the same numbers: her feet through the gullet at
    53.0-54.1 (-56 mm), through the stomach at 54.5 (-287 mm). Pre-existing, not from this change.
- **Files.** `docs/img/r18/cardia/cardia_clamp_before_after_45.8-51.2_30fps.mp4`, `cardia_clamp_frames.jpg`.

## Batch 5: her boots through the walls under the cardia (slam only)
- **What clip_check flagged** (dev v40.29, 45.5-57): her boots through the gullet at 53.0-53.08 and 54.02-54.13 (to -74 mm at 1/60),
  and on ps1 through the stomach at 54.5 (-287 mm).
- **Cause: her kicks while she hangs from the ring.** Both ends of one swing, in spsLegs (10_pose):
  - Forward: her thighs flexed up to -1.78 rad (53.03, 54.05) and the boots rose into the gullet's lip, the 16 cm of tube that hangs
    below the ring. The soft wall lags a 2-4 frame kick.
  - Back: the thighs swung back to -0.5 rad with the knees bent to 1.48 (54.45). With her body level this lifts the boots up behind
    her, through the stomach's wall under the cardia. Ray parity confirms it: on ps1 the boot bones are outside the stomach mesh by
    up to 22 cm at 54.4-54.5. The detailed model's boots come within 1 cm at the same frames.
- **Fix: soft floors on the kick**, same shape as the legs' spread limits there (tanh, untouched inside the range).
  - Hip flex: untouched above -1.52 rad, never past -1.58 (SPS_HIPF, SPS_HIPL). Over the whole hang.
  - Knee bend: untouched below 1.0 rad, never past 1.08 (SPS_KNF, SPS_KNL), only from 54.1. The knees also pass 1.0 at 50.9 and
    52.5, inside the locked shots, and the boots clear the walls there.
- **Gates.**
  - clip_check 45.5-57, both models: clean. Also ps1 at 1/60 over 45.5-55.2: clean.
  - Slam vs v40.29 (still_ab, deterministic: the same build twice is 0.000%): 49.8 0.000% (locked); 51.2 0.4%; 53.0 7.4% and 54.45
    5.4%, the fix itself. 53.9 5.9%: her legs and hips in the locked face shot (53.75-54.6), the shot where her boots went through
    at 54.05 and 54.5, so it can't stay identical with those fixed. The lens and timing are unchanged.
  - "new" and classic 0.000%; seek_test OK on both models; shader probe clean.
- **Files.** `docs/img/r18/cardia/kick_before_after_52-56_30fps.mp4`, `kick_frames.jpg`.
