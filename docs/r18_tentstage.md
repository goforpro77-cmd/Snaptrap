# Round 18 (sph18): the stomach's tentacles, tentstage batch 1 (contractions)

## The meter

`node tools/tent_move.js --html page.html [--from 57] [--to 85] [--fps 60] [--trace t0,t1] [--json out.json]`

It plays the stomach section at a fixed frame rate in real time, the same way `tools/tent_calm.js` does. Every frame it measures each
drawn ring's move since the last frame, in cm. Rings fall into three classes:
- **wound:** drawn exactly on her (the coil);
- **strike:** the tentacle is reaching, striking or lashing, or it's the take while the coil closes, or C's cut. These moves are
  deliberate and not counted against it;
- **free:** everything else.

`--trace` prints, per frame, the worst ring with its simulated point beside it: where each is and how far each moved.

## Dev v40.34 (tentcalm on), 60 fps, 57-85 s

| class | p95 | p99 | max | ring-frames over 3 cm |
|-|-|-|-|-|
| free | 1.7 cm | 3.7 cm | 110 cm | 1.5% |
| wound | 2.7 cm | 6.5 cm | 76 cm | 4.2% |

The worst half-seconds:
- 60.5-61.1, A's tip just after it lets go of her wrist ("Die, just die (her face)"): ~1 m in a frame.
- 72.5-74.5, the coils on her ankles and waist in the crush and the spit-back ("The ring hits", "Spat back (wide)"): 35-76 cm.
- 76-82, the coils while the acid rises and she is under: 30-40 cm.

## What it is

It isn't the simulation. At those frames the simulated points move 1-6 cm. The drawn ring is up to 1-2 m from its point, and
in the next frame it jumps back or to another place. The guards re-place every drawn ring every frame, with no memory:
- tnFree and tnPushHard push it out of her; tnPushHard's fallback goes straight out of the nearest capsule, up to 48 cm;
- tnClampWall keeps it inside the wall;
- tnPushLens keeps it off the lens;
- tnGuard folds it onto the ring before where there is no room. In a chain, the whole tail goes back onto one ring.

Where a point sits on a boundary, consecutive frames alternate between two placements far apart. Two examples:
- A's tip at 61.0: the point sits at her wrist after the let-go, and the guard flips between a fold 1 m back and the point itself.
- L1's coil at 73.4: her other leg presses into the ankle coil, so the coil's place is genuinely taken by her. tnPushHard puts the
  ring 30-40 cm away, each frame somewhere else.

## Tried: easing the drawn rings after the guards (not shipped)

The patch is `docs/r18_tentstage/ease_attempt.patch`, behind `snaptrap-tentstage`. Each ring keeps its guard offset (drawn minus raw)
and eases toward each new one over about 5 frames, with the change capped. Where the eased place has no room, it tries, in order:
- last frame's place moved at most 3 cm toward the target;
- last frame's place pushed just out of her;
- the first clear point on the line from last frame's place to the guard's;
- a fold onto the ring before;
- only then, the guard's place.

| build | free p99 / max | wound p99 / max | clip_check tentacles |
|-|-|-|-|
| dev | 3.7 / 110 | 6.5 / 76 | clean |
| ease, best moves (c12) | 2.8 / 39 | 4.7 / 60 | **through her by 91 mm** (22 steps) |
| ease plus a last check that puts a tentacle back where the guards put it when any ring or tube middle lacks room (c13) | 3.3 / 117 | 5.4 / 67 | her clean; wall -13 mm (2 steps) |

It doesn't get there. In the crush there is no clear place near where the ring was: the eased places run through her, and once
the last check (which keeps her clean) is added, the jumps come back. Easing after the fact can't fix it. The points themselves
have to stay where there is room, so that the guards rarely have to act.

## Next

The fix belongs in the simulation (tnStep and tnDrive):
- **Free spans:** keep them well inside the chamber, so the wall guard has nothing to do. This is batch 2's staging anyway: the
  spans rise 0.5-0.9 m off the wall into the open chamber.
- **Coils:** when her own limbs close on a coil, let it slide along the limb and loosen, rather than holding its points where she
  now is. The guard then thins the coil where it is instead of throwing it.
- **A's let-go (61.0):** the tip springs off her wrist and back to its home rather than being released at her wrist.

## Batch 1: (a) + (c), behind `snaptrap-tentstage` (default on; "off" = dev v40.36 pixel for pixel)

What changed (src/12c_tentacles.js, all under TN_STAGE):
- (a) soft margins in tnStep: a free point drifting within 12 cm of the wall or 6 cm of her is eased back 20% a step, so the hard guards fire less.
- (c) A's let-go: for 1.4 s after letGo the tip springs back toward a point 0.35·length off its anchor (out of the lens), and the writhe is damped.
- The fix that did the work: the drawn rings' acceleration limit (tnSettle) had no damping. A ring thrown once swung round its target by up to 80 cm a frame
  (A's tail at 60.5-61.6, traced per stage: tnSettle was moving it, every other stage held). With tentstage on, a ring can't be pulled more than 4 cm from
  where it's going in a frame (TN_DGAP), and its velocity is what it actually moved.

Meter (tools/tent_move.js, 57-85 s at 60 fps, cm a frame):

| | free p95 | free p99 | free max | wound p99 | wound max |
|---|---|---|---|---|---|
| dev v40.36 | 1.68 | 3.73 | 109.7 | 6.48 | 76.4 |
| batch 1 | 1.64 | 3.63 | 48.8 | 6.41 | 76.4 |

- A at 60.5 / 61.0 / 61.5: 95 / 110 / 13 → 24 / 10 / 2. Also 75.0 (23 → 2), 76.0 (22 → 4), 78.0 (14 → 5).
- Still over 15: L1's emerge at 57.0 (49, the same as dev), A's strike tail at 60.0 (15 → 27), and the 73-83 s coils (free 16-24, wound 20-76).
- The coil jumps are her other leg pressing into a coil wound on one leg: tnFree pushes the ring out the nearest way, which flips between her legs
  frame to frame. Pushing it out along the coil's own normal instead made it worse (wound max 84). That's (b): the coil has to slide/loosen, not be pushed.

Gates: still_ab with tentstage off 0.000% at 57.5, 60.9, 66, 73.4, 76, 80, 84. seek_test OK, both models. wrack_check the same as dev.
clip_check 57-85, both models: tentacles 1.5 mm worst on her, 9 mm on the wall, 0 bad steps (the same as dev); the ear -377 mm at 83.85 is dev's own.

Clips (left dev, right batch 1, real speed): docs/r18_tentstage/b1_60_61.5.mp4, docs/r18_tentstage/b1_72.5_75.mp4.

## Batch 2: (b) the coils, step 1 (behind `snaptrap-tentstage`, on v40.39)

Cause, traced per stage: when she balls up in the crush, a shin coil's targets sit 10-12 cm inside her thigh (and the other shin). Every ring is
then shoved out of her the nearest way, which flips between her body parts frame to frame. Where the push failed, the fold guards folded the
ring onto the one before it, and that cascaded down the coil (a waist coil's rings all thrown 70 cm onto one ring at 78.05).

What changed (src/12c_tentacles.js, all under TN_STAGE):
- tnSlide: the whole coil slides along the limb to where the least of it is in her (up to 14 cm), at up to 1 m/s and back at 0.3 m/s.
- tnLoosen: what is still in her loosens out round it (up to 15 cm), at up to 1.5 m/s and back at 0.35 m/s.
- The fold guards (tnDraw's fold pass and tnGuard) draw a ring only as far toward the ring before it as they have to, not all the way onto it.

Meter, 57-85 s (cm a frame), dev v40.39 → batch 2: wound p99 6.41 → 6.05, wound max 76.4 → 55.9; free unchanged (p99 3.63 → 3.60, max 48.8).
By half-second: 72.5: 36 → 8, 73.0: 76 → 56, 73.5: 44 → 25, 74.0: 47 → 32, 82.0: 35 → 25; worse at 75.0 (20 → 26), 77.5 (14 → 26),
82.5 (28 → 40). The share of wound ring moves over 3 cm went up a little (4.16% → 4.41%).
Still over 15 cm: L1/L2 at 73.4 (the ring hits; the coil is still partly inside her thigh and the slide can't clear it in time),
the waist coil at 74-77, and L2's tail against the wall at 81.7-82.6 (her pressed to the wall, no room; it flips between two places).

Gates: still_ab with tentstage off on both sides 0.000% at 60.9, 73.4, 76, 78, 82. seek_test OK, both models. wrack_check the same as dev.
clip_check 57-85, both models: tentacles 1.5 mm worst on her, 9 mm on the wall, 0 bad steps (the same as dev).
Clips (left dev, right batch 2): docs/r18_tentstage/b2_72.5_75.mp4, docs/r18_tentstage/b2_76.5_78.5.mp4.

## Batch 3: staging and facing, A's first take (behind `snaptrap-tentstage`, on v40.46)

The beat: A emerges at 57.15 and takes her right wrist at 59.05 (grabR) while she pounds at the wall, back to the lens. L1's own first take
is 72.47, inside the crush; A's is the first whole beat after the emerge, so it went first.
- Staging (12c): A no longer lashes at her straight out of the water. It rises into the open chamber and hangs there, beside her and a
  little ahead of her (tnStagePt, 10b: 0.7 m from her, 69° off where she faces, at shoulder height, on its own root's side), drifting
  slowly, then dead still for 0.3 s, aimed. Then the fast lunge (TN_STRIKE, 0.32 s) and the take as before. TN_HANG = 1.9 s from the take.
- Facing (10b, stoFaceTent, a layer on the pose, nothing rewritten): from 1.15 s before the take her head comes round to it (and her
  shoulders a little: spine yaw up to 0.6), wide-eyed, mouth open; as it goes still she shrinks back from it with a start. The take's own
  look-round (her face to the lens) takes over at the take.
- Fix: the coil slide / loosen from batch 2 no longer moves a coil toward the wall (it drew L2's lead-in 12-13 mm through a fold of the
  wall at 77.0 on v40.46: clip_check 1-3 bad steps). Back to 9.0 mm clear, 0 steps.

Numbers: clip_check 57-85 detailed and PS1: tentacles 1.5 mm worst on her, 9.0 mm on the wall, 0 bad steps (dev v40.46: -11.6 mm, 1 step).
joint_snap 57.2-59.4 (her head, neck, spine, pelvis; claws, tail, hat, straps, arms, legs left out): max 57.3 mm a frame (dev 57.7), no snap
on the turn. (Her right hand's pounding is 335 mm a frame at most, dev 633.) Meter 57-85: wound max 76 → 47 cm, free unchanged (the
49 cm at 57.0 is L1's emerge, not yet touched). still_ab with tentstage off on both sides: 0.000% at 57.5, 58.5, 60.9, 73.4, 77, 82.
seek_test OK both models, wrack_check the same as dev.
Clips (left dev, right this, real speed): docs/r18_tentstage/b3_film_57_59.6.mp4 (the film lens), docs/r18_tentstage/b3_side_57.6_59.6.mp4.

## Batch 4: A's hang moved into the frame, a 0.6 s hold, the wall sign in folds (on v40.51)

- A's hang (tnStagePt): higher, at her head (hip + 1.0 m, 0.6 m out). From the film lens the tip now sits on the frame's left third (x ≈ 285 of 960,
  y ≈ 230-265), a dark silhouette against the lit red wall, not at the edge. Farther out or nearer the middle there is no room here: the wall is
  under 5 cm away there, or behind it (grid of hang points, scratch grid.js).
- It goes dead still and aimed 0.92 s before the take and holds for 0.6 s (was 0.3), then the 0.32 s lunge. Her shoulders come further round
  (spine yaw up to 0.9, was 0.6), and the start she gives is timed to when it goes still.
- The 77 s wall poke (v40.51: L2 13.2 mm through at 77.15, 1 step; it was there with the toggle off too, from the merged builds, so not the
  slide): in a fold the wall test took inside or outside from the nearest face's own side, and there that is wrong (11 mm "inside" when it was 11
  mm through). Now, within 3 cm of the wall, the side comes from the crossings on the ray from the centre to the point (as clip_check takes it),
  over the cells round its bearing and the wall drawn in deep (tnRayIn, behind the toggle). Not counted outward from the point: past a fold the
  wall crosses that ray again.

Numbers: clip_check 57-85 detailed and PS1: tentacles 1.5 mm worst on her, 9.0 mm on the wall, 0 bad steps. joint_snap 57.2-59.4 (head, neck,
spine, pelvis): max 60.9 mm a frame (dev 57.3). Meter: free p95 1.62 cm, coils max 53 cm (v40.46 + batch 3: 47). still_ab with the toggle off on
both sides: 0.000% at 57.5, 58.5, 60.9, 73.4, 77.2, 82. seek_test OK both models, wrack_check as dev.
Clips: docs/r18_tentstage/b4_film_57_59.6.mp4, b4_side_57.6_59.6.mp4 (left dev v40.51, right this, real speed).

## Batch 5: B staged before its take of her right wrist (75.85), her head past profile at A's first take (on v40.56)

- B at wrR: the same beat as A's: from 1.9 s before the take it leaves its wall, hangs in the open beside her head on its own side, drifts, goes
  dead still and aimed for 0.6 s, then the lunge. In the film lens here (the crush, the lens before her) it hangs at the right of the frame,
  its mouth toward her, and she turns her head and shoulders to it, afraid, and starts back as it goes still.
- Her facing in the crush: from the clench on the crush poses her head after the early layer ran, so the takes after T_CLENCH are faced at
  the end of stomachFight (and in the trunk-only pass, so the filter sees the same trunk).
- A's first take (lens behind her): her head now goes past profile, about 100 deg round (head and shoulders together), chin to shoulder,
  so the edge of her face shows to the lens (TN_PAST).
- A at wrL (76.8) is not staged yet: 0.95 s after B's take, her turn to it took her face away from the lens in the cutaway at 76.4, and at
  76.2 the floating contents drifted over her face. Left as dev; it needs a hang on the lens side, next.

Numbers: clip_check 57-85 (before dropping wrL) and 72-85 (after), detailed and PS1: tentacles 1.5 mm worst on her, 9.0 mm on the wall, 0 bad
steps. joint_snap 74-77.2 (head, neck, spine, pelvis): max 57.3 mm a frame (dev 59.0); 57.2-59.4: 70.4 (dev 60.9: the faster, wider turn).
still_ab with the toggle off on both sides: 0.000% (57.5, 58.5, 73.4, 75.3, 75.35, 76.2, 76.4, 82). seek_test OK both models, wrack_check
as dev (its wall jitter is 2.11 / 11.24 on v40.56 itself).
Clips (left dev v40.56, right this, real speed, the film lens): docs/r18_tentstage/b5_film_73.8_77.2.mp4, b5_film_57_59.6.mp4.

## Batch 6: A staged before its take of her left wrist (76.8), her face kept clear (on v40.62)

- A at wrL: the staged beat (hang, 0.6 s aimed hold, lunge). The lens here is round on her far side from A's wall. Hung on the lens side
  (tried first) its body lay across her face from the lens for 0.6 s; hung on its own side at 69 deg her turn took her face from the lens.
  So it hangs on its own side swung round toward the lens (TN_STG_ANG2 = 2.2 rad, TN_FLIP lists the takes that do this): she turns to it
  and her face stays toward the lens.
- Her face kept clear: as she faced A (and B before it), the sprayers' stalks drifted over her face (76.1-76.3). 12dz already keeps its
  stalks off the lens-to-her-face line in three shots (spwConeAim); while she faces a tentacle in the crush (from 1.45 s before each faced
  take to 0.4 s after, eased in and out over 0.3 s) that line is kept clear too (tnFaceCone, behind the toggle).

Numbers: clip_check 57-85 detailed and PS1: tentacles 1.5 mm worst on her, 9.0 mm on the wall, 0 bad steps; her body vs the stomach the same as
dev v40.62 (-52.2 mm at 72.55, her tail, 6 steps: on dev too, before any of this). joint_snap 74-77.2 (head, neck, spine, pelvis): 57.3 mm a
frame max, as dev. Meter: free p95 1.61 cm, coils max 52.6 cm. still_ab with the toggle off on both sides: 0.000% (58.5, 74.6, 75.3, 75.95,
76.2, 76.4, 82). seek_test OK both models. wrack_check jitter 0.61 / 4.64 (wall), 0.56 / 5.46 (her).
Clip (left dev v40.62, right this, the film lens, real speed): docs/r18_tentstage/b6_film_73.8_77.2.mp4.

## Round 19, batch 1: the tentacles kept off the everters and the sphincter head (`snaptrap-tentev`, on v40.74)

New meter, tools/tent_ev.js: continuous playback at 60 fps; every frame, the least (centre distance - both radii) between any drawn tentacle
ring and any row of a stalk's drawn path (12dz SPW_PATH: the everters' and the sphincter head's necks and heads as drawn), plus (--heads on)
each head mesh's bounding sphere at 0.8 of its radius (coarse: it over-counts round a long head). It flags rings held on her ("[held ring]":
wound on her wrist / ankle / waist, which cannot move).

12c (behind `snaptrap-tentev`, default on): 12dz places its stalks after 12c each frame and already keeps them off the drawn tentacles; this
is the other half. The stalks as last drawn (a frame old here) are obstacles: the rope's free points are pushed off them every step, the
drawn free rings again before and after the guard (a push that would put a ring into her or the wall is undone), and each tentacle's tip
target keeps a 14 cm lane round each stalk.

Numbers, 76-85 s (where the stalks and tentacles share the chamber), necks and paths only (--heads off): dev 36 frames through, worst 71 mm
(B through S3 at 79.28); this 24 frames, worst 51 mm. With the heads' spheres: 62 -> 43 frames. What is left: (a) rings held on her that the
everter heads come down onto (B's coil on her wrist vs S2 at 81.15, L2's on her ankle vs S1's head at 84): only the everter can give way
there (12dz, acid18 / ev19); (b) the stalks' own move into a tentacle within the frame (19 of 541 frames were already through the stalks as
12c saw them a frame earlier, by up to 79 mm with the heads, mostly the heads lunging).
Gates: clip_check 46-92: her 1.5 mm, wall 9.0 mm, 0 bad steps (a first cut pushed L1 10.9 mm into her at 82.05: fixed by undoing such pushes).
still_ab (PS1) with `snaptrap-tentev=off` vs dev: 0.000% (58.5, 79.3, 81.2, 82.1). seek_test OK both models.
Clips (left dev, right this, real speed): docs/r18_tentstage/r19b1_film_78.8_82.4.mp4 (film lens), r19b1_side_78.8_82.4.mp4 (the overhead cross-section).

## Round 19, batch 2: guard easing (qa19 issue 16), `snaptrap-tentease` (default on)

What it does (src/12c_tentacles.js only):
- tnDraw keeps the rope's own ring (RG.raw) from before the guards run (lens, her body, the wall, other tentacles, the everters).
- **tnCalm**: the guards' offset (drawn minus the rope's ring) may change by at most 0.6 cm a frame at 60 fps (scaled by the frame time). It applies to every ring, wound rings included.
- A ring eased this way is kept only if it, and the tube's middle either side of it, still clears her body. Past the root it must also keep the guard's own wall gap, or at least its radius plus 4 cm. The wall field reads up to 4 cm too generous in folds; at 79.65 s it gave 3.6 cm where the mesh is 2 mm outside. Otherwise the guard's answer stands.
- **tnFinalThin**: a ring the guard itself left too close to her (L2, 80.5 s) is drawn thinner for that frame. It is never moved.
- With the toggle off the film is pixel-identical to dev.

Measured on 62–85 s (tent_calm, fps 30; dev → this build):
- guard snaps (a ring drawn >1 cm further in a frame than the sim moved it): 4836 (210/s), max 68.3 cm → 4325 (188/s), max 59.9 cm, i.e. −11%.
- tent_move, drawn ring move per frame (fps 60):
  - free rings: p99 4.08 → 3.54 cm, max 55.5 → 42.8 cm, share over 3 cm 1.89% → 1.40%.
  - wound rings: p99 8.45 → 8.05 cm, max 56.9 → 56.9 cm.

Tried and dropped:
- A hard cap on how far the eased sim (T.ps) may catch up as a ring is pinned: no measurable gain.
- Waist-coil rays that found nothing kept at her girth, for the 79.5 hoop: put the coil 5–9 cm inside her, because the body proxy is thicker than the limb capsules there.

Still wrong:
- Most of the remaining snaps are in the rope sim itself (the raw ring moves 30–60 cm in a frame as a coil is pinned at 79.4–79.8 s and 78.6 s), not in the guards. A fix there means changing how a coil is laid onto her (tnWind / pin ramp), which is the next batch.
- The 79.5 hoop is unchanged.
- The wall poke at 79.65–79.7 (B, −10.5 mm, one step) is on dev too (−10.8 mm). It comes from the wall field disagreeing with the mesh.

Clips (left dev, right this build, real speed): r18_tentstage/r19b2_film_76.5_80.5.mp4 (film lens), r19b2_xsec_76.5_80.5.mp4 (overhead cross-section).

Everter clearance (tent_ev 76–85, dev → this build): frames through 32 → 30. Worst −73 mm (L1/S1 83.30) → −85 mm (L1 coil on her vs the S1 head, 83.25): the easing slows how fast a held ring is pushed off a lunging head.

Gates: clip_check 46–92: body 1.5 mm, 0 steps; wall −10.5 mm at 79.65, 1 step (dev −10.8 mm, 1 step, the same poke). still_ab ps1 with tentease=off vs dev: 0.000% at 58.5/75.3/78.7/79.75/82.6. seek_test ps1 and detailed OK.

## Round 19, batch 3: coils laid on from the tip (`snaptrap-tentlay`, default on)

Diagnosis, 62–85 s: about 90% of a wound coil's target jumps over 3 cm in a frame were the target itself moving, not points snapping onto it.
- In BOLD_STO a coil is laid from its free end at a fixed angle. As it winds on (about 1.2 points a frame), every point already on her slides one segment round her: 17 cm a frame on the 35 cm waist coil at 79.7 s.
- The rest are her limb bone itself turning 0.3–1.1 rad and moving 10–19 cm in a frame (B's coil at 82.64 and 84.32 s). That is the limb snap, lab18's area.

Fix (src/12c_tentacles.js, tnWind and tnStep):
- **Tip anchor:** the coil keeps the angle and height its tip took when it caught her, and the turns go on from the free side. The tip touches first, then the wrap travels round her.
- **Speed limit on the wrap:** its contact point travels round her at no more than 1.2 m/s (TN_LAYU). Any excess slides the turns on as before.
- **Catch-in:** a newly caught point goes to its place on the coil at no more than 1.5 cm per sim step, plus its place's own move. Before, it jumped 23–35 cm in one frame. Once there it follows exactly.
- A new catch, another limb or a seek starts it over. With the toggle off the film is pixel-identical to dev.

Measured, 62–85 s (dev → this build):
- Wound targets turning round her limb by more than 3 cm in a frame: 1561 → 66.
- tent_calm guard snaps (fps 30): 4452, max 59.6 cm → 4500, max 49.0 cm.
- tent_move max drawn ring move per frame: free 42.7 → 47.9 cm; wound 56.9 → 48.8 cm.
- tent_move share over 3 cm a frame: free 1.41% → 2.53%; wound 10.3% → 14.2%. There is more steady motion: the wrap now travels instead of teleporting.

Gates:
- clip_check 46–92: body 1.5 mm, 0 steps; wall 1.5 mm, 0 steps. Dev has one wall step at 79.7, which this build no longer has.
- still_ab ps1 with tentlay=off vs dev: 0.000% at 58.5 / 75.3 / 78.7 / 79.75 / 82.6 / 84.3.
- seek_test OK on ps1 and detailed.

Still wrong:
- The waist hoop still stands off her at 79.6–80.5: its rays reach their cap at 35 cm, and the tip anchor does not change that.
- Limb-driven jumps (82.6, 84.3) remain.

Clips (left dev, right this build, real speed): r18_tentstage/r19b3_film_78.8_81.mp4 (film lens), r19b3_xsec_78.8_81.mp4 (overhead cross-section).

## Round 19, batch 3b: qa19 #24 fixed (waist coil broken into folded pieces at 81.3–81.8 under tentease)

Cause: batch 2 eased each ring separately, and any ring that failed the clearance check fell back to the guard's position. Neighbouring rings then disagreed by up to the whole guard offset, and the tube folded between them.

Fix (tnCalm rewritten):
- The offsets are eased, then smoothed along the tube (3 passes of 1-2-1).
- Rings wound on her are drawn exactly, as before batch 2.
- The easing is ramped out over 4 rings either side of anything it must not touch.
- If the tube still fails after 3 rounds, the guard's own tube is used whole.

W's sharpest bend per frame, 81.0–82.0 s, continuous playback:

| build | mean of the per-frame worst | bends over 90° | worst |
|---|---|---|---|
| batch 2 | 166° | 785 | 179° |
| fixed | 132° | 115 | 178° (81.95) |
| tentease off | 137° | 148 | 178° (81.94) |

The near-180° fold at the coil's end at 81.9 is there with the easing off too.

Gates (this build, batch 3 included):
- clip_check 46–92: body 1.5 mm, 0 steps; wall 6.3 mm, 0 steps.
- still_ab ps1, both toggles off vs dev with tentease off: 0.000% at 58.5 / 75.3 / 79.75 / 81.6 / 84.3.
- seek_test OK on ps1 and detailed.
- tent_calm 62–85: 4537 snaps, max 50.0 cm (dev 4452, max 59.6).
- tent_move: free max 47.9 cm, wound max 48.8 cm.

Clip: r18_tentstage/r19b3b_film_80.8_82.mp4 (batch 2 | fixed | tentease off, 60 fps, real speed).

## Round 19, batch 4: the waist hoop, partly (`snaptrap-tenthoop`, default on)

Diagnosis: W's waist coil, sampled 79.7–80.4 s, measured as each point's distance off her body proxy (mm).
- The raw rays put it close to her: −70 to +70 mm.
- tnLoosen then took it out 5–16 cm. It goes out round an arm or a leg at 1.5 m/s but came back in at only 0.35 m/s, so it stood off her for about a second after the limb had moved: the hoop.
- A cut-off on each ray by body proxy changed almost nothing (2 of 4283 rays), so it is not in this batch.

Fix: with `snaptrap-tenthoop` on, the waist coil comes back in at 0.7 m/s (TN_LDNW). Other limbs are unchanged.

W's wound rings, 79.4–80.8 s:

| in-rate (m/s) | worst move per frame (cm) | mean gap to her (mm) | worst gap (mm) |
|---|---|---|---|
| 0.35 (before) | 46.3 | 27 | 163 |
| 0.7 (shipped) | 42.3 | 18 | 137 |
| 1.0 | 52.1 | 16 | 180 |
| 1.5 | 68.3 (a hop at 80.16) | 16 | 102 |

Gates:
- clip_check 46–92: body 1.5 mm, 0 steps; wall 6.1 mm, 0 steps.
- still_ab ps1 with tenthoop=off vs the build before: 0.000% at 58.5 / 79.75 / 80.2 / 82.6.
- seek_test OK on ps1 and detailed.
- tent_move 62–85 (before → after): wound max 48.8 → 48.8 cm; free max 47.9 → 56.3 cm (worse); free share over 3 cm 2.30% → 2.22%.

Still wrong: the ring that stands up above her at 79.6–79.8, while the coil is still arriving (W at 0.45–0.95), is unchanged. It is the free span's arrival loop, not the wound coil.

Clip: r18_tentstage/r19b4_film_79.2_81.mp4 (before | this build, film lens, real speed).

## Round 20, batch a: tangles with the everters (qa19 #7), thin-only, `snaptrap-tentev`

Inserts on (evbeat + evseq, +36.5 s from 76.48): the clench is at 114.75 and the old 78–89 s window is now 115–126.
- 66–75 s (the old #7 windows 68.7–69.3 and 72.5–73.7): no tangle is left on v40.97. Only the severed C stub is drawn there, at least 31 cm from any everter.
- 113–127 s: 43 frames with a tentacle through an everter, worst −46 mm. Most are coils wound on her with a head come down on them: W / S3 head 121.8, L2 / S1 120.3, B / S3 head 120.85.

Fix: **tnEvThin** (12c, behind the existing `snaptrap-tentev` toggle). After the pushes, a ring still inside an everter's stalk or head sphere is drawn thinner there, down to 35% of its radius. It is a dent where the head presses, never a move: wound on her, it has nowhere to go.

tent_ev 113–127 (dev → this build):

| measured against | frames through | worst |
|---|---|---|
| the stalks as 12c saw them | 31 → 5 | −52 → −37 mm |
| the live stalks | 43 → 38 | −46 → −44 mm |

Most of the live remainder is the frame lag: 12dz places its stalks after 12c in each frame, so a lunging head is a frame ahead of what the tentacles avoided. Clearing that needs the 12dz side (acid18): keep the heads off coils wound on her, or place the stalks before 12c.

Gates:
- clip_check 46–127 (detailed): body 1.5 mm, 0 steps; wall 9.0 mm, 0 steps.
- clip_check 100–127 (ps1): 0 steps through her or the wall.
- still_ab ps1 with tentev=off on both builds: 0.000% at 58.5 / 79.75 / 116.3 / 120.85.
- seek_test OK on ps1 and detailed.

L1 through the wall at 103.6 (acid18's gate): not reproduced on v40.97. It is clean in clip_check runs from 46, 92 and 100 s, on detailed and ps1. L1 is not drawn there; only C is, inside the everter sequence.

Clip: r18_tentstage/r20a_film_119.3_122.3.mp4 (dev | this build, film lens, real speed).

## Round 20, batch b: the waist coil binds her bundle (`snaptrap-tentbind`, default on)

v40.98 timings: clench 118.15; W takes her waist at 119.34; the arrival loop is at 119.5–120.0.

Diagnosis: she is balled up when W takes her waist. Its wound points sit against chestL/R, thighL/R, shinL/R and upperArmR, so the coil goes round her whole bundle, 4–15 cm off it. The drawn rings matched their targets within 1–3 cm, so the loop was in the placement itself. The parent chose option B: bind the bundle tight.

Fix (tnBind, waist coil only):
- Each wound point is drawn inward along its ray until its tube surface is a set gap off her capsules.
- The gap closes from 5 cm to 1.2 cm as the coil cinches, so the binding visibly tightens.
- Points move in at no more than 1.5 m/s (out at once: never into her).
- The neighbour ramps then run again, so no point steps off its neighbours.

Drawn surface gap of W's wound points (mm), dev → this build:
- 119.7: tip end 63–122 → 42–84
- 120.3 and 120.8: every point 4–20 (on dev, the coil only came close as she moved)

On the film lens the change is small: the ring round her balled-up body still reads as a ring round her outline from that high angle. Either it lies against her back and shins on the far side, or her capsules are fatter than her drawn mesh there.

Gates:
- clip_check 46–130: body 1.5 mm, 0 steps; wall 5.2 mm, 0 steps.
- still_ab ps1 with tentbind=off vs dev: 0.000% at 58.5 / 119.7 / 120.3.
- seek_test OK on ps1 and detailed.
- tent_move 117–128: free max 41.8 cm, wound max 55.5 cm.

Not done:
- Keeping the ring at shin/forearm/collar level rather than mid-chest. The ray heights come from the waist bone and her crouch; changing them is next if wanted.
- The slide to her waist when she uncurls.

Clip: r18_tentstage/r20b_film_119_120.3.mp4 (dev | this build).

## Round 20, batch c: the waist coil is a helix (under `snaptrap-tentbind`)

Parent: a single ring always reads as a ring; make it read as binding by its shape. Now the waist coil winds 2.25 turns over half of her spine-to-neck bone (TN_HELT, TN_HELH 0.5). It is caught at the top (collar height; the tip stays there, batch 3) and laps down toward her shins as it winds. The batch b cinch still draws every turn in onto her.

What it looks like (r20c clips): at 120.3–120.8 two turns are clearly stacked round her upper body from the film lens. They cross her mostly level, not steeply diagonal.

Gates:
- clip_check 46–130: body 1.5 mm, 0 steps; wall 5.2 mm, 0 steps.
- still_ab ps1 with tentbind=off: 0.000% (58.5 / 119.7 / 120.3).
- seek_test OK on ps1 and detailed.
- tent_move 117–128: free max 56.5 cm (41.8 in batch b); wound max 49.8 (55.5).

Not done:
- The slack end whipping through.
- Her tuck and gasp (asked lab18).
- The per-part proxy-to-mesh inset.
- The slide to her waist.

## Round 20, batch d: the helix stays on her waist band (under `snaptrap-tentbind`)

Problem: batch c's helix spanned 0.1–0.6 of her spine-to-neck bone. Once she uncurls (dev df304b4: W catches at 120.94, she is upright from about 123), its upper turns lay across the middle of her chest, which breaks the brief (wrists, ankles and waist only).

Fix: the band is now 0.02–0.26 of the bone (TN_HEL0 0.02, TN_HELH 0.24), hips to lower waist. While she is balled up, the rays from that band still meet her shins and thighs pressed to her belly. Upright, it is a waist binding.

Gates (dev df304b4):
- clip_check 46–130 ps1: body 0 steps; wall 1 step (L1 −7.0 mm at 125.2).
- clip_check 110–130 detailed: wall 2 steps (L1 −11.0 mm at 125.1). The same steps are on dev itself (−11.0 mm at 125.1), so they are not from this change; that is the parent's item 3, next on my list.
- still_ab ps1, tentbind off on both: 0.000% (58.5 / 120.3 / 122.4).
- seek_test OK on ps1 and detailed.

Clip: r18_tentstage/r20d_film_120.5_124.5.mp4 (dev | this build, film lens, continuous).

## Round 20, batch e: free spans lie on her in the clench's squeezes (`snaptrap-tentclay`, default on); `tnBindSq(t)` for lab18

qa #18 with sto19: sto19's clench wall keeps a sheath round every drawn ring, so a free span standing off her flank or back held the wall off her.

Fix (tnClenchLay, after the guards):
- Driven by sto19's `stoClenchSq(t)` (12a4, claude/r19-sto). There is nothing without it, so on dev this batch is pixel-identical with the toggle on.
- In a squeeze, each free ring 1–18 cm off her is drawn down along her field's slope to 3 cm off her.
- Its root end stays on the wall (ramped in over 6 rings), at no more than 0.5 m/s.
- Then the thin-only last word (tnFinalThin) runs again. Without that re-run, the first cut stepped through her and the wall 13 times each.
- 3 cm, not 1.2: she still moves after 12c in the frame, and at 1.2 cm B stepped 10.7 mm into her at 128.3.

Effect, tested on claude/r19-sto dbefba6 + this 12c, clench forced on. Free rings within 30 cm of her, over 499 frames with stoClenchSq > 0.5:
- lying on her (within 4 cm): 34% → 60%
- standing off 4–18 cm: 48% → 22%

On the film lens it is subtle: rings move a few cm in, mostly on her far side.

`tnBindSq(t)`: the waist coil's cinch, 0..1, as last laid (0 with tentbind off or once W has not wound her for 0.1 s). lab18 drives her tuck and gasp from it.

Gates:
- dev df304b4 + this: still_ab ps1 0.000% with the toggle ON (58.5 / 121 / 122.5 / 125.5); seek_test OK on ps1 and detailed; clip_check 46–130 ps1: body 0 steps, wall 1 step (L1 −7.0 mm at 125.2, also on dev).
- sto19 + this, clench on: clip_check 110–130 on ps1 and detailed: body 0 steps (worst 0.9 mm), wall 0 steps.

Clip: r18_tentstage/r20e_film_121.5_125.5.mp4 (clench on: tentclay off | on, film lens, continuous). No second angle yet: the cross-section camera is too far out at this time.

## Round 20, batch f: the helix moved to her hips (under `snaptrap-tentbind`, still default OFF); Run setup rows

v41.03 review (qa19): the band sat above her navel; the spine bone starts at her navel.

Measured every frame, the band never held, for three reasons:
1. tnSlide slid the whole coil up to 14 cm up her body.
2. The waist limb's 0.2 m reach cap put points inside her balled-up knees, and the guards threw those rings up to 38 cm up her back (1.07 of the spine bone at 122.96).
3. The band was measured up the spine bone.

Now, under tentbind:
- An axis from 4 cm below the pelvis bone; the band in metres up it, centres 2 cm below to 7 cm above the pelvis.
- 2 turns, each tilted ±2.2 cm round her, so it crosses her diagonally.
- The coil only slides down.
- The reach is 0.42 m, so it goes round her bundle.
- tnBindKeep: a wound ring the guards move over 6 cm keeps its own height (straight out of her from the axis) or is drawn onto its neighbour.
- The bind closes to 1.2 cm.

Per-frame assertion, 119–137 (W wound from 123.35 on this dev). Top edge vs her navel − 2 cm, with the navel at 0.02 of the spine bone:
- ps1: 28 frames over, worst +20 cm at 124.05.
- detailed: 107 over, worst +4 cm at 126.08.
- 123.0–124.0 is clean (4–7 cm under, gap ~1.5 cm).
- Median gap to her 4–5 cm: at thigh level the turns' rays run through the gap between her legs.

It does not pass, so the default stays OFF. Next: lay the hips coil on her pelvis and thigh capsules' own surface instead of on rays from an axis.

Run setup rows added in 17z_setup (Stomach group): tentstage, tentev, tentease, tentlay, tenthoop, tentclay, tentbind (Off first), and lab18's tentcalm.

Gates (dev f194529 + this, defaults):
- still_ab ps1 0.000% (58.5 / 123.8 / 126.2).
- seek_test OK on ps1 and detailed.
- clip_check 46–137 ps1: body 0 steps, wall 0 steps.

## Round 20, batch g: L1's wall step, #14, the pith cap

L1's wall step (125.1 on dev df304b4): it does not reproduce on dev f194529. clip_check 110–137 detailed: wall 0 steps, worst +3.0 mm; 46–137 ps1: 0 steps. No change made.

#14 (`snaptrap-tentsurf`, default on): "At the surface (her face)" runs 127.74–128.65 on this dev. Its lens is low and close, looking up at her face, and the coil round her waist lay across the bottom of the frame as a slab 36–41 cm off the lens. That coil is on her, so it can't be routed off her. Instead, its wound rings that are in view and within 0.7 m of the lens are drawn thinner (to 0.45 at 0.3 m). The thinning starts on the cut, so it is unseen, and eases back over 0.3 s after the shot. The band reads about half as thick.

The pith cap (`snaptrap-tentpith`, default on): the severed tentacle's cut faces were placed on the rope's own points while the tube is drawn through the guarded rings, so the cap could sit apart from the stump. They were also pale khaki: 12d2_bold_sto recoloured them to 0xb8a874, and that line is now guarded by the toggle. Now each cap sits on its drawn tube's last ring (1 mm off, at the drawn radius, along the last segment) and is dark wet flesh (Phong, 0x5a1a1c). The disc seen apart from the stump just after the cut is the cap on the severed piece as it falls; it stays on that piece's end.

Run setup rows added for both toggles.

Gates (dev f194529 + this):
- still_ab ps1 with tentsurf=off and tentpith=off: 0.000% (58.5 / 72.7 / 127.8).
- seek_test OK on ps1 and detailed.
- clip_check 46–137 ps1: body 0 steps, wall 0 steps.
- clip_check 120–137 detailed (tentsurf build): 0 / 0.

Clips: r18_tentstage/r20g_surf_127.7_128.7.mp4 and r20g_pith_72.2_73.6.mp4 (dev | this, film lens, continuous).

## Round 20, batch h: the default waist coil capped at her waist (`snaptrap-tentwcap`, default on)

qa19: with tentbind off, the old waist coil reached her chest's lower edge. Measured in qa19_coil_height's frame (R.spine local y, m; navel ~0.02).

Now no ring's top edge passes 0.22 m:
- the lay height is capped (centre ≤ 0.22 − tube radius − 1 cm);
- the coil only slides down (tnSlide);
- tnWaistCap: a wound ring drawn above the cap is moved down onto it (out of her straight from her spine if that puts it in her), or onto the ring before it where there is no room.

Asserted every frame, 112–137, continuous playback (tools/sph18_wcap_check.js):

| | ps1 | detailed |
|---|---|---|
| dev, frames over 0.22 | 688 of 848 (worst 0.374) | 665 of 849 (worst 0.519) |
| this, frames over 0.22 | 0 (worst 0.219) | 0 (worst 0.219) |

Gates (dev f194529 + batch g + this):
- still_ab ps1 with tentwcap=off: 0.000% (58.5 / 124.5 / 127.8).
- seek_test OK on ps1 and detailed.
- clip_check 46–137 ps1 and 110–137 detailed: body 0 steps, wall 0 steps.

Clip: r18_tentstage/r20h_wcap_123.5_127.5.mp4 (dev | this, film lens, continuous). Run setup row added.

## Round 22: the waist helix, laid on her hips (`snaptrap-tentbind`, now default on)

On dev af8889a. Off gives the old coil, capped at her waist by tentwcap.

Why it failed before (4ae61ab):
- It was set to 2 full turns over the coil's ~15 rope points. Laid round her balled-up bundle (hull radius 0.25–0.42 m) that needs about 4 m of rope, so consecutive rings were 20–50 cm apart.
- The tube between them cut through her, and the guards (tnSegClear) thinned 53% of its rings to nothing. Measured that way, its "gap" was 4–5 cm.
- tnSlide and tnLoosen moved it up to 10 cm into her or 24 cm off her.

Now:
- Each point is laid in from outside her (from 0.6 m) onto her outermost surface along its ray, 12 mm off it, so it goes round the whole bundle and never inside it.
- Each step round her is taken at the radius the last point lay at, so the rope is never stretched; it makes as many turns as it has length for (about one).
- It still rises and is tilted ±2.2 cm round her (diagonal), on an axis from 4 cm below her pelvis bone. No slide, no loosen.
- The no-steps ramps allow a steeper step (2.5 × the rest length) so it lies into the dips between her thighs and belly.
- tnBind's draw-in is not used for it: run after the ramps, it pulled lifted points back into the dips (W 3.8 mm into her, 124.4). Its tightening beat is the coil's own constriction as it cinches (tnBuild's taut thinning).
- tnBindSq (lab18's tuck and gasp, 10b) is rate-limited to 0.6/s: her knees draw in after this lay in the frame, and at full rate they came into the coil (B 4.7 mm, 128.0).

Asserted every frame, 112–137, continuous playback (tools/sph18_helix_check.js):

| | ps1 | detailed |
|---|---|---|
| frames with top edge above navel − 2 cm | 0 of 848 | 0 of 849 |
| highest top edge | 3.5 cm below navel − 2 cm | 3.5 cm below |
| gap to her, median of frame medians | 13 mm | 13 mm |
| rings still thinned | 6% | 8% |

Front sheet (docs/r18_tentstage/r20e_front_sheet.png): front and both front-quarters, free camera at 1.6 m, lit, with set geometry hidden, both models. Highest top edge vs navel − 2 cm:

| time | ps1 | detailed |
|---|---|---|
| 121 | not wound yet | not wound yet |
| 124 | −1.8 cm | −2.0 cm |
| 127 | −5.1 cm | −3.9 cm |
| 130 | −8.8 cm | −8.9 cm |
| 135 | −43 cm | −43 cm |

At 135 she is not drawn (hidden from 134 on), so that row is empty.

Gates (dev af8889a + this):
- still_ab ps1 with tentbind=off: 0.000% (58.5 / 124.5 / 127.8).
- seek_test OK on ps1 and detailed.
- clip_check 46–137 ps1: body 0 steps, wall 0 steps.
- clip_check 110–137 detailed: body 0 steps (worst +1.5 mm), wall 0 steps.

Clips: r18_tentstage/r22_helix_film_119.5_127.5.mp4 and r22_helix_xsec_119.5_127.5.mp4 (dev | this, continuous).
