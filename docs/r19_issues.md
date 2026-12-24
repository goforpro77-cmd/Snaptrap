# Round 19: independent review, 19 s to the end (qa19)

**Update 3.** Base: v40.74 (`0329ef5`), detailed models, default settings. No src files changed.

**The short version.** Three things stop this stretch from landing:
1. The everters are hardly ever close *and* out at the same time.
2. She holds one squat, facing the wall, for the whole spewer act.
3. The gullet's cutaway shots remove the wall that should be crushing her.

There is also one breach of the brief's content limits (issue 1).

## How this was checked

- **Playback:** every shot from 19 to 92 s was stepped continuously at the film's own pace (30 steps per real second, `0.75 x slowAt(t)` each), with no seeking inside a segment. The first pass drew every third step. The five clips below draw every step.
- **Angles:** the film lens, plus 3 orbit angles sampled every 0.5 s or so. The orbit views cut away whatever is in front of her. The high angle was often blocked by the roof.
- **Judged from frames and frame strips**, not from watching live video. Sound was not reviewed.
- **Numbers** come from probe scripts that read the live scene (stalk paths, tentacle rings, body capsules).
- **Not covered:** sound, and the PS1 models before 25 s or from other angles.

Clips (film lens, 30 fps, real speed), in `docs/img/r19/qa/`: `clip_shove.mp4` (24.7-28.6), `clip_wave.mp4` (32.0-35.8), `clip_exit.mp4` (55.6-62.6), `clip_evert.mp4` (67.9-75.0), `clip_clench.mp4` (75.0-84.8).

## Ranked issues, worst first

### 1. The "waist" tentacle is wound round her chest (content limit)
- **When:** 78.3-88.5 s, "Spat back (wide)" to "Under (section)". Still: `01_waist_coil_on_chest.jpg`
- **What:** the W coil's centre sits at about 0.70 of the way from her hips to her shoulders (range 0.57-0.76) for ten seconds. In nearly every sample, her chest is the body part nearest to most of the coil. It also arrives as an open hoop: at 78.9-79.5 it hangs round her upper body in mid-air with no visible contact.
- **Why it matters:** the brief allows wrists, ankles and waist only. The hoop also reads as a prop, not a grip.
- **Fix:** bring the coil's centre down to about 0.25-0.35. `12c_tentacles.js:308` spans the grab from the spine bone to the neck bone, which looks like the cause. Close it by sliding along her body from first contact, never as a ring in the air.
- **Owner:** sph18

### 2. The everters are hardly ever out and near her at the same time
- **When:** 68-84 s. Still: `02_everters_never_reach_her.jpg`
- **What:** two separate states, combined only for moments (for example 10-19 cm out at 0.5-0.6 m, around 80.8, 81.3 and 83.0 s):

| | Proboscis out | Sheath tip to the centre of her head |
|---|---|---|
| Teasing and gushing, 69.6-76.8 | up to 30 cm | 0.8 m at the closest |
| Close to her, 77.3-84 | 2 cm or less in 78% of samples, brief peaks of 8-26 cm | mostly 0.3-0.9 m |

- **Why:** `12dz_sprayers.js:647` caps the reach at 0.22 (model units), and cuts it to almost nothing whenever the head is within about 0.3 m plus its own length of her. The nearer it gets, the more it hides. This is the user's "don't evert enough" complaint.
- **Fix:** hold the *sheath* back at 0.7-0.9 m and let the *proboscis* cross the gap. Raise the cap to 0.6-0.8 m of visible length, and stop the lips 5-10 cm from her face instead of 30 cm.
- **Owner:** acid18 (reach), ev19 (use in the beat)

### 3. No pin and no taunt
- **When:** 69.5-71.2 s, "It toys with her" and "Her face: it is choosing"
- **What:** the two shots that promise the taunt run 1.1 s and 1.2 s on screen. In the first the everter stays about 1 m away in the background. In the second it is out of frame. She never looks at it.
- **Why it matters:** this is the user's main complaint, and the build-up to the first gush has no threat in it.
- **Fix:** put the new beat here, before "The first gush", at 6-8 s on screen: she turns, her back hits the wall, she is pinned by waist and wrists, it comes to her face, feints, draws back dripping, returns, then gushes. Use one everter; keep the rest out of frame.
- **Owner:** ev19, with lab18 (pose) and cam19 (framing)

### 4. She holds one squat for the whole spewer act
- **When:** 62.5-76 s. Still: `07_same_squat_62_to_76.jpg`
- **What:** the same deep squat facing the wall. Her hips stay within about 10 cm from 62.5 to 75.6 s. Only her arms and tail change. Her boots rest on top of the liquid as if it were a floor.
- **Why it matters:** she does not flee, slip, turn or fall, so nothing seems to be happening to her. It is the most boring stretch of the film.
- **Fix:** give each beat its own body: scramble back, slip, turn to face it, get knocked down by the gush, cower, get dragged up into the pin. Sink her shins into the pool.
- **Owner:** lab18

### 5. The release is hidden behind a blank wall
- **When:** 57.4-58.2, 59.1-59.7 and 60.4-61.4 s, "The ring on her waist", "The second mouth" and "It lets her go (wide)". Still: `04_release_wide_blocked.jpg`
- **What:** the near stomach wall is not cut away and fills the lower half to two-thirds of the frame. In "It lets her go" her head is cropped at the top and her legs are behind the wall.
- **Why it matters:** this is the payoff of the whole gullet, and it cannot be seen.
- **Fix:** extend the section cut through the stomach's near wall, and lower the aim so she and the pool are both in frame.
- **Owner:** cam19

### 6. The cutaways remove the wall that is squeezing her
- **When:** 27.1-28.5 s "Shoved on (cutaway)" and 36.5-38.4 s "The coil (from its heart)". Still: `05_cutaway_no_wall.jpg`
- **What:** the window opens so wide that she lies in empty earth between two pink rims, with nothing touching her. "Shoved on" also starts with about a second of closed tube and a tiny porthole.
- **Why it matters:** the squeeze is the point, and these two shots show the opposite. It makes the gullet feel floaty even where the physics is right.
- **Fix:** use the lengthwise section that "The wave" uses, so the wall is seen pressing on both sides. Or shrink the window so its rim touches her. Open on her, already visible.
- **Owner:** cam19, with clamp18

### 7. The everters and the sphincter head tangle
- **When:** 68.7-69.3, 72.5-73.7 and 79-82.5 s. Still: `03_crowding_orbit.jpg`
- **What:** in the first two windows the stalks come within 0-3 cm of each other. From 79 to 82.5 s they pass *through* each other by up to 17 cm, and the tentacles come within 4-6 cm or touch. At least three stalks are within 0.6 m of her head in about two thirds of the samples from 79.7 to 82 s, with four tentacles already on her.
- **Why it matters:** it reads as one dark knot. No single creature threatens her.
- **Fix:** one lead at a time. The rest draw back to the wall in their own quarter, at least 0.4 m apart. The sphincter head owns overhead; the everters come in from the sides.
- **Owner:** acid18 (spacing), sph18 (tentacle lanes)

### 8. Ten "(her face)" shots do not show her face
- **When:** 32.1, 38.5, 44.2, 50.1, 50.7, 51.2, 58.2, 62.5, 65.2 and 66.7 s. Still: `06_her_face_not_her_face.jpg`
- **What:** we see the top or back of her head, her back, or a head too small to read. At 32.1 s she is a speck in the tube. 50.1 s starts hidden and shows her face only late in the shot.
- **Why it matters:** her fear is the emotional line, and from 44 to 67 s we rarely see it.
- **Fix:** start with 62.5, 65.2 and 66.7 s: put the lens between her and the wall, or turn her head to it. In the gullet, tip her head back towards the lens.
- **Owner:** cam19 (lens), lab18 (head turn)

### 9. An everter covers her face on the cut to her face
- **When:** 79.70-79.9 s, start of "Spat back (her face)". Still: last frame of `02_everters_never_reach_her.jpg`
- **What:** the shot opens with a thick sheath lying across her face and upper frame.
- **Fix:** keep the line from lens to face clear for the first 0.5 s, then let one come in from the side.
- **Owner:** acid18, with cam19

### 10. The first everter snaps into place
- **When:** 68.56-68.71 s, "It uncoils over her". Still: `08_s1_pop_68_68.jpg`
- **What:** its tip goes from about 2.15 m to 1.16 m from her head in 0.15 s of scene time. Frame to frame, the biggest visible jump is 68.66 to 68.68 s, the largest non-cut change in that clip outside issue 13. Both of my continuous runs show it.
- **Why it matters:** it is the first everter's entrance, and it pops instead of uncoiling.
- **Fix:** find what switches state there (the easing or keep-off step in 12dz is my guess) and limit tip speed. Let it uncoil over 1-1.5 s.
- **Owner:** acid18

### 11. "The drop" barely drops
- **When:** 61.2-61.5 s. Clip: `clip_exit.mp4`
- **What:** her boots are only 0.7-0.8 m above the pool while her arms are still in the ring, so the fall lasts about 0.3 s of scene time. She lands in the same squat as issue 4.
- **Fix:** hold her hanging by the wrists for a beat, then lengthen the fall and give it a real splash, sink and gasp.
- **Owner:** lab18 and cam19

### 12. The waves read as a still diagram
- **When:** 32.5-35.7, 39.1-42.4 and 47.6-50.1 s, the three long sections. Stills: `09_wave_section.jpg`, `10_gullet_gaps.jpg`
- **What:** the best gullet shots, but the cut face is flat, untextured pink, and the framing is nearly identical all three times. Dark gaps show under her body and round her legs (39.4-40.7), so the wall is not hugging her there. At 49.9 s her arm is up and free of her body, against the standing ask for pinned arms.
- **Fix:** give the cut face muscle layers and wet edges. Close the gaps behind the wave. Make each section different: head, hips, then legs, with a push-in on the crush.
- **Owner:** clamp18 (wall), cam19 (framing)

### 13. The gush lands during a whip push-in
- **When:** 74.08-74.41 s, "It hangs over her (side)". Clip: `clip_evert.mp4`
- **What:** the lens rushes in over about 0.4 s just as the stream hits, so the hit and her reaction are lost. The sphincter head and two everters also overlap in the frame.
- **Fix:** finish the push before the ring opens, then hold still for the hit.
- **Owner:** cam19

### 14. Tentacle slabs block "At the surface (her face)"
- **When:** 82.5-83.3 s. Still: last frame of `01_waist_coil_on_chest.jpg`
- **What:** two thick lengths of the W coil lie across the foreground with blunt, cut-looking ends. They hide her struggle and are the biggest thing in frame.
- **Fix:** moving the coil to her waist (issue 1) should clear most of it. Recheck the lens after that.
- **Owner:** sph18, then cam19

### 15. Low rear framing in "Spat back (wide)"
- **When:** 79.3-79.6 s. Still: third frame of `01_waist_coil_on_chest.jpg`
- **What:** the lens ends low behind her with her hips and thighs as the largest thing in frame. Low and rear angles are allowed, but this one centres on her lower body, not the danger.
- **Fix:** raise and pull back the end of the move so her whole body and the everters above are the subject.
- **Owner:** cam19

## Added in update 2

Issue numbers stay fixed so they can be cited. The rank is given on each new issue.

### 16. Her arm snaps and the tentacles thrash in the clench (rank: just after issue 4)
- **When:** worst at 82.62-82.75 s, "At the surface (her face)", and 77-79 s. Still: `13_arm_snap_82_7.jpg`. Clip: `clip_clench.mp4`
- **What:** in 0.13 s of scene time her right arm goes from across her chest to out at her side, with an elbow flip. The coil in front of the lens changes shape from frame to frame.
- **Numbers** (`tent_calm`, 62-85 s, run at 30 fps, not its default 60):
  - 12% of ring samples are drawn more than 1 cm further along in a frame than their simulated position moved, by up to 73 cm.
  - The W tentacle's drawn tip reverses 4.4 times a second.
  - The worst half-seconds are 78, 77, 78.5 and 82.5 s.
- **Numbers** (`motion_check`, 61-85 s, 30 fps): elbow flips at 64.27 and 82.70 s, both beyond its limit.
- **Why it matters:** "no tentacle spazzing" is a standing ask, and this is the climax.
- **Fix:** ease the wall, body and lens guards in over several frames instead of moving rings at once. Blend her arm into tentacle B's grip over 0.3-0.4 s.
- **Owner:** sph18 (guards), lab18 (arm)

### 17. Floating dots are still on screen (rank: just after issue 10)
- **When:** 64.9-65.6 s, "The stab" and "Die, just die (her face)", and 78.6-79.2 s, "Spat back (wide)". Still: `12_floating_dots.jpg`
- **What:** pale blobs, then square yellow-green dots, hang in the air by her hand after the stab. Amber dots fill the air at 78.8 s. Both models show them.
- **Why it matters:** floating dots are banned, and the yellow-green ones are close to the banned lime.
- **Fix:** replace the stab's dots with a few heavy strands that fall, in dark amber. Do the same for the spit-back.
- **Owner:** fix18

### PS1 models
Checked from 25 s to the end, film lens only, every fourth step. Issues 1, 5, 6, 8 and 17 look the same there, so they do not depend on the model. Issue 4 looks the same too, as far as the film lens shows. The aftermath (92.9-95.9 s) showed no problem in that pass.

## Added in update 3

### 18. The stomach clench never squeezes her (rank: just after issue 4, ahead of 16)
- **When:** 76.7-84.7 s, "The walls close in" to "The surface closes". Still: `14_clench_no_contact.jpg`
- **What:** the walls do move, but they stop short of her. In "The walls close in" and "The ring hits (her face)" the film lens shows her in open space with the wall far behind.
- **Numbers** (`stomach_check`, `clip_check`):
  - Only 1% of the sample points on her trunk have the wall within 8 cm, during the squeezes and between them.
  - The nearest wall is on average *further* from her trunk during a squeeze (128 mm) than between squeezes (77 mm). The crush may be out of step with her.
  - At the half-second marks from 78 to 88 s, the wall is 28-61 mm from the nearest part of her body.
  - The gap jumps more than 40 mm within 0.2 s on 115 frames, first at 77.1-77.5 s.
- **Why it matters:** this is the climax of the stomach. It should feel like the gullet's squeeze, but bigger.
- **Fix:** press the folds onto her back, shoulders and legs and hold them there, with her body giving way. Ease the wall in rather than letting the gap jump. Then stage one shot where the wall is seen landing on her.
- **Owner:** sto19 (wall), lab18 (her reaction), cam19 (the contact shot)

### Gate checks on the base build
- **Clipping, 46-88 s, detailed:** none. No step has her or a tentacle more than 1 mm through a wall, or a tentacle more than 1 mm through her.
- **Gullet jitter, 28-36 s** (limits: wall p99 5.2, spine p99 5.5):

| Models | Wall | Spine | Result |
|---|---|---|---|
| Detailed (run twice, same result) | 5.13 | 2.47 | pass, with almost no room |
| PS1 | 5.24 | 2.53 | wall just over |

- **For clamp18:** the wall is rougher after the gate's window. From 34 to 42.9 s it reaches 5.72 (5.59 with cuts left out). Some part of the wall touches her on 88% of rows, and the median gap all round is 17-22 mm, but at the worst tenth of points the gap is over 107 mm (25.6-34 s) and over 139 mm (34-42.9 s), which fits the dark gaps in issue 12.

## Review of lab18's pin demo (`origin/claude/r18-lab` at `c459a02`)
Checked from its three demo clips, not re-rendered. The beats are the right ones for issue 3, but these poses do not sell them yet. Times are seconds into the clip. Still: `15_lab_pin_demo.jpg` (side view left, front view right; 4.8 s top, 7.6 s bottom; brightened to show the wall).

1. **She is not against a wall** (side clip, 3.4 s on). There is open space behind her back, and her tail swings freely in it. Her trunk leans forward, away from the wall. *Fix:* bring her shoulder blades, not only her hips, to the drawn wall. Lean her back into it, let the wall dent round her, and press her tail flat or to one side. The demo may be using a poor wall point, so check the gap to the wall as drawn.
2. **The slump reads as sinking into the pool** (from about 4.4 s). She ends up waist-deep in acid, sitting upright, and her folded legs are mostly hidden. *Fix:* choose a wall point above the waterline, or a fold she can slide down. Keep her back in contact all the way, with her knees in view. *Also ev19,* who picks the wall point.
3. **The shield does not shield** (7.6-9.2 s). Her forearms go up above and behind her head, so her face is open to the spray. At 6.4 and 7.0 s one elbow points straight back, where the wall should be. *Fix:* bring the elbows forward and the forearms across her face. The code already aims her hands in front of her face, so look at the elbow hint (it points back toward the wall) and at the head ducking after the target is set.
4. **The film cameras miss the beat** (film-lens clip). During the near miss, about 5.6-6.8 s, she is at the edge of the frame or out of it, so her disgust is not seen. *Fix:* one held shot with her face, the mouth beside it and the wall behind her. *Owner:* cam19 with ev19.

## What works: keep it
- "Dragged down (one take)", 19-21.2 s: clear, fast and frightening.
- "Dragged under (held)", 24.8-25.2 s: her hands vanishing into the closing ring is the best image in the gullet.
- "The choke (cross-section)", 44.8-46.6 s: the wall really is tight on her.
- "The everter (close)", 75-76.7 s: the best view of the design. Its silhouette is what the taunt should use.
- "The surface closes (from above)", 83.4-84.7 s: her face is clear and the beat reads at once.

## Measurements
- **Everter tip to her head, and length out:** measured every third step, 66-87 s. The length is computed from the head's own formula and its cap, not from the drawn mesh.
- **Coil position:** ring samples projected on her hip-to-shoulder line, every fourth step, 78.3-88.2 s.
- **Stalk clearance:** surface to surface, from the stalk paths. Negative means overlapping.
