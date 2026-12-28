# Round 20: second review (qa20): the last third, PS1, the phone

**Build:** dev `97d71bd` (v40.90), default settings (pool creature beat and everter sequence on). No src files changed.

**Status: full list (update 2).** Issues 1 to 10 are the first list; 5 and 10 are corrected below after the sound was rendered. Issues 11 to 27 are new. The ranked order of all of them is in "All issues, worst first".

## How this was checked

- **Playback:** continuous, at the film's own pace, in play mode, with no seeking inside a run. The page's clock was driven at 60 steps a second; a frame was drawn every 4th step (15 a second).
- **Runs:** detailed and PS1 from 75 s to the end with both beats on; detailed with both beats off (`snaptrap-evbeat=off`, `snaptrap-evseq=off`); PS1 from 0 s.
- **Motion log:** at every step the run logged her hips, head, hands, feet, nine joint rotations, the lens, the shot name, the props, the card and her lines. Snaps below are from that log (one step = 1/60 s), then confirmed on the frames.
- **Phone:** a 390x844 portrait and an 844x390 landscape touch viewport, started with a tap on PLAY, stills at 23 times.
- **Sound:** the cue table (times of every cue, beats on against beats off); the film's own offline render of 108-128 s at 60, 10 and 5 frames a second, and of the whole last third; and a count of every sound source the page starts, per second, over 19-140 s. Levels are measured, not listened to.
- **Cuts:** the first four frames after every cut, 0-134 s, on PS1, plus the lens angle and her size in frame on each side of each cut.
- **Continuity:** the position of the hat, pack and machete at every step, and her wear values every 0.25 s.
- **Limits:** software rendering at 480x300, so fine detail is not judged here. Frame rates on this machine say nothing about a phone.

Stills: `docs/img/r20/qa/`.

## Is the end broken by the insert clock?

**Mostly no.** From "The walls close in" (114.73 s) to the last frame, her pose, the cuts, her lines and the card are the same as with both beats off, exactly 36.5 s later. The card comes up at 133.85 s (97.35 s with the beats off) and the film stops at 140.25 s.

What is broken sits **inside the two new beats** (76.5-113 s): issues 1, 2, 6, 7 and 9. Two sound cues did land in the wrong place because of the insert (issue 10). The sound trouble at the very end is old too: the clench starts about six times as many sounds a second as any other part of the film (issue 5), and it does so with or without the new beats. Still of the clench with the beats on and off: `00_clench_beats_on_vs_off_detailed.jpg`.

## Top 10, worst first

| # | When | Shot | What is wrong | Owner | Severity |
|---|---|---|---|---|---|
| 1 | 99.60-100.38 | It comes at her | Her whole body jumps 54 cm between a crouch and a standing pose, six times in 0.8 s | acid18 | Critical |
| 2 | 107.4-110.6 | It spews by her, The roof lets go | She stands like a doll with her arms down, then snaps into a cower in one frame, three times | acid18, lab18 | Critical |
| 3 | Whole film | Phone, both ways up | The controls panel is open from the start and covers 40% of a portrait screen and about 70% of a landscape one | mob20 | Critical on a phone |
| 4 | 133.85-140 | End card, phone landscape | CONTINUE, TITLE and NEXT RUN SETUP are below the bottom of the screen; the card and the controls panel print over each other | mob20 | High |
| 5 | 113-126.6 | The clench | The film starts 293 sounds a second here (441 at worst), with about 350 to 500 playing at once; no earlier part goes above 50 a second on average. The level also sits on the limiter for 7 s | snd20 | High |
| 6 | 81.2-81.6, 92.64, 97.39, 107.41 | Her face: it is in here with her, and three more | One-frame arm and head flips of 77 to 113 degrees; the 81.2 shot opens on a T-pose | ev19, acid18 | High |
| 7 | 96.98-97.9 | Her face: it unrolls at her | Her raised arm fills the frame and hides her face; a flat dark rectangle sits on her forearm | cam19, wear20 | Medium |
| 8 | 76.5-113, 118.95 | Both new beats | She has no line for 36.5 s, then says "What, it's wet, it's RISING" after 40 s standing in the pool | face20, end20 | Medium |
| 9 | 83.2-84.7, 86.6-89.1 | It comes for her, It goes under, A breath | The machete arm is a rigid pole; in "It goes under" the blade hangs flat and still across the frame with no arm | ev19 | Medium |
| 10 | 90.95, 98.70 | The stomach turns on her, It comes at her | Two ring sounds that belong just before the clench play in the middle of the new beats instead | snd20 | Medium |

### 1. She jumps 54 cm, six times
- **When:** 99.60, 99.75, 100.13, 100.35, 100.36, 100.38 s, "It comes at her". Both models.
- **Measured:** her hips move 52 to 55 cm in one 1/60 s step, up and back again (y -7.83 to -7.30 and back). Her head goes with them.
- **Seen:** she is crouched, then standing with her arms out for about 0.15 s, then crouched again. Stills: `01_teleport_99.6_detailed.jpg`, `01_teleport_99.6_ps1.jpg`.
- **Not in the film with the beats off** (that shot does not exist there). This is the everter sequence's own pose, not the insert clock.
- **Likely cause (not traced):** two poses fighting during the back-to-the-wall move (`P.back`, 98.3-99.9 s in `12dz_sprayers.js`), with something switching between them frame by frame.

### 2. A doll pose, then a snap into a cower
- **When:** she stands stiff from 107.40 to 108.14, then snaps at 108.14-108.19. The same snap comes again at 109.44-109.49 and 110.53-110.56.
- **Measured:** shoulders turn up to 88 degrees in one step, elbows 78, hands move 25 cm, hips 10 cm.
- **Seen:** arms straight down at her sides, facing the lens, while two everters hang over her; the next frame her arms are over her head. Still: `02_doll_pose_then_snap_107.4-108.4_ps1.jpg`.
- **Also:** the light steps up in one frame at 108.00 as the spew starts.

### 3. On a phone the controls cover the film
- **Measured after tapping PLAY:** portrait: the panel is 384x334 px at the bottom of a 390x844 screen. Landscape: 738x214 px on an 844x390 screen, across the middle of the picture.
- **The way out is hard to find:** HIDE CONTROLS is 116x25 px with 10 px type, at the top right, faint.
- **Also:** the tap prompt (MASH SPACE OR TAP) prints over the panel's buttons, and names keys (SPACE, E) a phone does not have.
- **Fix:** start with the controls closed on a small or touch screen.
- Stills: `03_phone_portrait_controls.jpg`, `03_phone_landscape_controls.jpg`.

### 4. The end card on a phone
- **Landscape:** the run report ends at y 413 and the three buttons sit at y 423 on a 390 px high screen. They cannot be reached without hiding the report.
- **Both ways up:** the controls panel stays on under the card, and the two sets of text print over each other.
- Stills: `04_phone_landscape_endcard.jpg`, `04_phone_portrait_endcard.jpg`.

### 5. The clench overloads the sound (corrected)
**My first guess was wrong.** I said cues stack when frames are slow and would clip. Rendered at 60, 10 and 5 frames a second, 108-128 s comes out the same: peak -2.0 dBFS each time, no full-scale samples, RMS within 0.5 dB, even with 8 cues on one frame. The limiter holds. Slow frames do not make it clip.

**What is measured instead:**

| Part of the film | Sounds started per second (avg / worst) | Playing at once (avg / worst) | Sound nodes built per second (avg / worst) |
|---|---|---|---|
| 19-76.5 (surface to stomach) | 41-50 / 113 | 53-62 / 147 | 96-123 / 287 |
| 76.5-113 (the two new beats) | 31-40 / 67 | 39-48 / 83 | 73-88 / 166 |
| 113-117 (walls close in) | 113 / 173 | 137 / 209 | 306 / 498 |
| **117-121.5 (acid rises)** | **293 / 441** | **348 / 502** | **769 / 1071** |
| 121.5-126.6 (under) | 158 / 205 | 181 / 235 | 371 / 474 |
| 126.6-140 (aftermath, card) | 5 / 13 | 6 / 15 | 14 / 48 |

- A phone mixes sound on one small thread. 350 to 500 sources at once, with 1000 new nodes a second, is the most likely reason the sound breaks up at the end. I cannot reproduce a phone's sound thread here, so this is the strongest candidate, not a proof.
- The same load is there with both beats off. It is old.
- **Level:** the two new beats sit flat at -15 to -16 dB RMS for 36.5 s with no build. Then the clench jumps to -10.3 dB and stays against the limiter for about 7 s (its quietest quarter second is -12.4 dB). It reads as a wall of noise, not as events.
- **Fix to try:** cap the number of sounds alive at once (say 48), drop or merge the repeated squirt and hiss cues in 117-122 s, and reuse nodes.

### 6. One-frame arm and head flips in the new beats
| When | Shot | What |
|---|---|---|
| 80.84 | Something in the pool (close) | Left shoulder 113 degrees in one step. She is out of frame, so it is not seen |
| 81.20-81.63 | Her face: it is in here with her | The shot opens on a T-pose, arms straight out. The right shoulder flips at 81.26, the left arm snaps across her chest at 81.61 (91 degrees) |
| 92.64 | The stomach turns on her | Both shoulders flip (77 and 53 degrees), head 26 |
| 97.39 | Her face: it unrolls at her | Left shoulder 109 degrees; the lens jumps 8 degrees in the same step |
| 107.41 | It spews by her | Her head turns 107 degrees in the second step after the cut |
- Still: `06_tpose_then_arm_snap_81.2-82.0_detailed.jpg`. Both models.

### 7. "Her face: it unrolls at her" hides her face
- Her forearm and elbow fill the left and middle of the frame for the first 0.8 s. Her face is behind them.
- A flat dark rectangle on the forearm reads as a hole in the model. Both models. Still: `07_face_hidden_97.0.jpg`.

### 8. Her lines
- No line between "It hangs over her" and 115.84 ("...it's getting tighter..."): 36.5 s of new film in silence from her.
- At 118.95 she says "What, it's wet, it's RISING". By then she has stood in the pool, fought the creature and been spewed on. The line was written for a film without those beats.

### 9. The machete arm
- 83.2-84.7: she holds the blade out at arm's length without moving (qa19 saw this too).
- 86.6-88.0, "It goes under": the blade hangs flat and still across the left of the frame, with a dark stub at the edge and no arm.
- 88.0-89.1, "A breath": her arm runs out of the left edge of the frame as a straight pole. Still: `09_stiff_machete.jpg`.

### 10. Two ring sounds in the wrong place
- With the beats off, `g_ron` plays at 77.66 and `crush` at 78.62. With them on they should be at 114.16 and 115.12.
- They play at **90.95** and **98.70** instead, and nothing plays at 114.16 or 115.12.
- Every other cue after the inserts is exactly 36.5 s later (a few squirts differ by up to 0.3 s).
- **Checked:** the wall does not roll at those times (the crush bed is at 0 at both). They are sounds with nothing on screen to match, and the clench at 114-115 loses its two opening sounds.

## Issues 11 to 27 (update 2)

| # | When | Shot | What is wrong | Owner | Severity |
|---|---|---|---|---|---|
| 11 | 122.70-122.72 | Under | The shot opens with the lens inside the pool surface: flat slabs and black holes across the top half for 3 steps | cam19 | High |
| 12 | Whole film | Phone portrait, controls hidden | The picture is a centre crop of the wide frame; in about a third of sampled shots she is cut off or out of frame | mob20, cam19 | High on a phone |
| 13 | 90.7-92 | The stomach turns on her | The machete leaves her hand in mid swing and glides 1.5 m back to the same hole in the wall | ev19 | High |
| 14 | 18.5-64 | Surface to stomach | The machete lies at the rim until about 62 s, then is in the stomach 10 m below; the fall is never shown | open20, sto19 | Medium |
| 15 | 76.5-113 | Both new beats | Her acid damage rises only 0.35 to 0.44 through two spews and a deluge, then 0.44 to 0.84 in the next 7 s | wear20 | Medium |
| 16 | 132.45-133.85 | Aftermath: wide, it waits | The last shot gets 1.4 s before the card covers it; the film then runs 6.4 s unseen under the card | end20 | Medium |
| 17 | 126.6-134 | Aftermath | Sound drops from -12.6 dB to -27.6 dB at once, and 132-134 s is near silence (-39 to -46 dB) before the card sting | snd20 | Medium |
| 18 | Many | Phone | The darkest shots average 6 to 10% brightness; on a phone outdoors they are black | mob20, cam19 | Medium |
| 19 | 12, and each prompt | Phone | The tap prompt names keys (SPACE, E); in landscape her line prints over the slash ring | mob20 | Medium |
| 20 | 45.01, 45.71, 52.21, 52.74, 71.81 | See list | Cuts between two lens positions 6 to 24 cm and 6 to 15 degrees apart: they read as a jolt, not a cut | cam19 | Medium |
| 21 | 96.99 | Her face: it unrolls at her | She jumps across the frame at the cut (and see 7) | cam19 | Medium |
| 22 | 64.47, 115.47 | Pounding (her face), The ring hits (her face) | PS1: a forearm or the torso fills the face shot | cam19, face20 | Medium |
| 23 | 73.0 | The first gush | PS1: nearly black (6% brightness), and she is cut off at the bottom edge | cam19 | Medium |
| 24 | 78.25-81 | Something in the pool (close) | Her tail pokes into the top right of the creature's close-up | cam19 | Low |
| 25 | 17.79, 24.83, 25.23, 32.09 | Please, Dragged under, The squeeze, Forced through | Shots of 0.53 to 0.57 s: too short to read on a small screen | cam19, open20 | Low |
| 26 | 116-118 | The clench | The machete in the wall drifts 0.2 to 0.6 m as the walls close | ev19 | Low |
| 27 | 9.25-9.51 | ROAR: her face | Left hip turns 110 degrees in one step and the foot moves 69 cm; likely out of frame | open20 | Low |

### 11. "Under" opens inside the pool surface
- The first three steps (122.70, 122.71, 122.72) show the surface mesh edge-on through the lens. It settles by 122.74. Still: `11_under_opens_broken_122.70_ps1.jpg`.
- This is the only flash-like frame found at any cut in the film.

### 12. Portrait crops the film
- With the controls hidden, portrait shows the middle of the wide frame with bars above and below.
- Sampled times where she is lost or cut: 33, 41, 58 (only her middle), 86, 95, 104, 116 (parts of her).
- Landscape with the controls hidden reads well. Stills: `12_phone_portrait_controls_hidden.jpg`, `12_phone_landscape_controls_hidden.jpg`.
- **Fix to try:** ask for landscape on a portrait phone, or fit the full width and accept a small picture.

### 13. The machete goes home by itself
- She draws it from the wall at 82.4-83.3 (this part is good and continuous) and holds it in her left hand to 90.7.
- At 90.7-90.8 it leaves the hand while she is swinging. It moves in steps of up to 8 cm to the hole it was pulled from and is there by about 92.
- No frame shows it knocked away or dropped. Still: `13_machete_out_82.4_and_gone_90.7_ps1.jpg`.

### 14. How the machete gets to the stomach
- Position log: at the rim (0.79, 0.16, -0.57) from 18.5 s to about 62 s; in the stomach by 63-64 s; her line "...my machete" at 66.1; the stab at 66.5.
- One shot of it falling past her, or in her hand as she goes in, would close this.

### 15. The new beats leave no mark on her
- Wear never goes down anywhere in the film: that part passes.
- But acid damage is 0.351 at 76.5 s and 0.44 at 113 s. The spews at 107-110 and the deluge at 110.4 barely show on her.

### 16 and 17. The ending
- Lantern shot 1.6 s, final wide 1.4 s, card at 133.85, report at 135.85, stop at 140.25. Still: `14_aftermath_and_card_ps1.jpg`.
- The drop to quiet after the clench is right. But two seconds of near silence, then a card over a shot that has just started, feels like the film was cut off. Hold the wide 3 to 4 s and keep a low bed under it.
- Timing is the same as with the beats off (+36.5 s), so the film does not end early or late against its own plan.

### 18. Darkness
PS1 mean brightness (0 to 1) of the darkest shots: The first gush 0.062; The duct 0.094; It comes for her 0.094; The slam 0.098; The stomach turns on her 0.100; The second spewer 0.101; The everter unrolls 0.101; Bones 0.102.

### 20. Every cut
98 shots, 97 cuts. No black frames, no brightness spikes, no cut with a brightness jump above 0.18 (those are on the surface). Stills of the first frames after each cut, 91-134 s: `22_first_frames_after_cuts_91-134_ps1.jpg`.

| Kind | Where |
|---|---|
| Lens barely moves (jolt) | 45.01 It lets up > The slam (6 cm, 10 deg); 45.71 The slam > The choke (24 cm, 13 deg); 52.21 (17 cm, 9 deg); 52.74 (15 cm, 6 deg); 71.81 It toys > Her face: it is choosing (11 cm, 15 deg) |
| Same size, small angle | 25.66 The squeeze > Her face: the ring closes; 68.21 Die > Bones (47 cm, 9 deg); 86.59 (55 cm, 14 deg); 104.09; 132.45 |
| Reverse angle, 150 to 179 degrees | 6.75, 9.00, 15.57, 17.79, 18.20, 23.33, 32.51, 43.91, 46.31. All are in fast action and she stays on the same side of frame in the ones I checked; 17.79 and 18.20 come 0.4 s apart and are the hardest to follow |
| Broken first frames | 122.70 (issue 11); 81.20 opens on a T-pose (issue 6); 96.99 (issue 21) |
| Name changes with no cut | 2.40, 4.50, 8.25, 21.23: fine |
| Her position jumps while hidden | 126.65, 30 cm: not seen, fine |

qa19's issue 23 ("At the surface" opening on a blank wall, now at 120.44) did not show on PS1: the first frame has her in it.

### PS1 notes
- Issues 1, 2, 6, 7 and 9 are identical on PS1 (same times, same sizes).
- qa19's issues 8 (face shots that show her back: "Die, just die" 67.2, "Bones" 68.7), 22 (yellow patch in "The folds", 41-43.6) and 26 (machete line in "Her face, under it", 74) are all there on PS1 too.
- "It uncoils over her" (69.6): she is in the bottom right corner of the frame.
- Stills: `15_ps1_faces_hidden.jpg`; every second of the film: `21_ps1_0-77_every_second.jpg`, `20_last_third_ps1_every_second.jpg`, `20_last_third_detailed_every_second.jpg`.

## All issues, worst first

1, 2, 5, 3, 11, 13, 4, 12, 6, 16, 17, 10, 7, 8, 9, 15, 14, 20, 18, 19, 21, 22, 23, 24, 25, 26, 27.

## What passed

- No page errors in any run. The film ends at its planned time on both models.
- From 114.73 s to the end, pose, cuts and lines match the beats-off film +36.5 s.
- No frozen or repeated poses in the last third (the held pose under the surface is by design, and she still moves a little).
- Hat (off at 11.24) and pack (off at 13.84) stay where they land for the rest of the film.
- Wear and wetness never go backwards.
- The machete draw at 82.4-83.3 is continuous.
- No flashes, no black frames, no clipping in the sound render at any frame rate.
- No content breaches seen.

## Clips

`clip_last_third_detailed.mp4`, `clip_last_third_ps1.mp4` (76 s to the end, 15 frames a second, no sound), `clip_01_teleport_detailed.mp4`, `clip_02_doll_snap_ps1.mp4`, `clip_06_tpose_detailed.mp4`.

## Re-review: v40.96

**Build:** `versions/snaptrap-v40.96.html` from dev. Same method: continuous play from 75 s to the end on PS1 and detailed, the sound render of 108-128 s, the sound-source count over 105-140 s, and dev's `tools/root_jump.js` over 76-134 s. The phone and the first 75 s were not re-run on this build.

| # | Result | What was measured |
|---|---|---|
| 1 | **Fixed** | No hip step over 8 cm in "It comes at her" on either model (was 54 cm, six times). `root_jump.js`: two steps over 8 cm in 76-134 s: 8.6 cm at 110.32, and 30 cm at 126.65 where she is hidden. Still: `v96_01_fixed_99.4-100.6_ps1.jpg` |
| 2 | **Better, not done** | The snaps are now spread over 5 or 6 steps: worst shoulder step 51 degrees (was 88), worst hand step 14 cm (was 25). But the whole move still takes about 0.1 s, and she still sits bolt upright with her arms down from 107.40 to 108.10 before it. At 110.30 she pops upright, face up, for one sample between two cowers (hips 7.7 cm in a step). Stills: `v96_02_still_stiff_then_fast_107.3-108.5_ps1.jpg`, `v96_02_pop_110.2-110.4_ps1.jpg` |
| 5 | **Not improved** | Sounds started per second in 117-121.5 s: 282 on average, 391 at worst (was 293, 441). Playing at once: 331, 443 at worst (was 348, 502). 121.5-126.6 s is heavier than before: 213 a second (was 158). Render: peak -2.0 dBFS, RMS -13.0, no full-scale samples, same as before |
| 10 | **Fixed** | `g_ron` plays at 114.16 and `crush` at 115.12; nothing stray at 90.95 or 98.70 |

Also seen on this build:
- **11, still there:** "Under" opens broken at 122.70 and the slabs are still across the top at 122.75. Still: `v96_11_under_still_broken_122.7_ps1.jpg`.
- **13, still there:** the machete is in her hand at 90.60 and back in the wall at 90.75. Still: `v96_13_machete_gone_90.75_ps1.jpg`.
- **6, still there:** the same one-step flips at 81.26-81.63, 92.64, 97.39 and 107.41. A new one at 112.99, the first step of "The everter (close)" (left shoulder 80 degrees).
- **8, 16, still there:** same lines at the same times; card at 133.85, 1.4 s into the last shot.
- No page errors. End timing unchanged (stop at 140.25).

### Top 10 of what is left, worst first

| Rank | # | When | What | Owner |
|---|---|---|---|---|
| 1 | 5 | 113-126.6 | The clench starts 280 to 390 sounds a second, 330 to 440 at once | snd20 |
| 2 | 2 | 107.4-110.6 | Stiff sitting pose for 0.7 s, then a 0.1 s whip into the cower; one-sample pop upright at 110.30 | end20, acid18 |
| 3 | 3 | Whole film | Phone: controls open over the picture from the start (not re-run on v40.96) | mob20 |
| 4 | 11 | 122.70-122.75 | "Under" opens with the lens in the pool surface | cam19 |
| 5 | 13 | 90.60-90.75 | The machete leaves her hand in mid swing and is back in the wall | ev19 |
| 6 | 4 | 133.85-140 | Phone landscape: end card buttons off the bottom of the screen (not re-run) | mob20 |
| 7 | 12 | Whole film | Phone portrait crops her out of about a third of sampled shots (not re-run) | mob20, cam19 |
| 8 | 6 | 81.2-81.6, 92.64, 97.39, 107.41, 112.99 | One-step arm and head flips; 81.2 opens on a T-pose | ev19, acid18 |
| 9 | 16, 17 | 132-134 | Last shot gets 1.4 s; near silence before the card | end20, snd20 |
| 10 | 8 | 76.5-113, 118.95 | No line from her for 36.5 s; "it's wet, it's RISING" after 40 s in the pool | face20, end20 |

## Re-review: v40.97

**Build:** `versions/snaptrap-v40.97.html`. Runs: sound-source count over 19-140 s; sound render of 108-128 s; continuous play 0-62 s on PS1 (motion log, every cut, a still each second); continuous play 75 s to the end on PS1. The detailed model and the phone were not re-run on this build. No page errors.

### 1. Sound load with the governor (issue 5): better, still 4 times the rest of the film

| Part | Started per second, avg / worst | Playing at once, avg / worst | Nodes built per second, avg / worst |
|---|---|---|---|
| 19-113 s | 42-66 / 111 | 54-82 / 139 | 105-154 / 397 |
| 113-117 s | 115 / 175 | 139 / 207 | 356 / 507 |
| **117-121.5 s** | **209 / 236** (v40.96: 282 / 391) | **249 / 282** (was 331 / 443) | **611 / 715** (was 741 / 1023) |
| 121.5-126.6 s | 154 / 199 (was 213 / 251) | 176 / 228 | 360 / 474 |

- The worst second is down 40% and the peak is now flat, so the governor works. The average is down only 26%, and about 250 sounds still play at once for 4.5 s.
- The rest of the film went up by about a third (19-28 s: 66 a second, was 50), from the new beat sounds.
- Level: the clench is now -16 to -17 dB RMS (was -11 to -12), peak -2.1 dBFS, no full-scale samples. It no longer sits on the limiter. Against 108-113 s at -20 dB it is still a 3 to 4 dB step up, which is right.
- **Still to do:** a hard cap near 64 live sounds. I can't say from here what a phone can carry; 250 is still far above anything else in the film.

### 2. The gullet, 28-61 s, with the leg hold

- **Motion is clean.** No hip step over 9 cm and no arm or head flips in 28-51.6 s. The only snaps are in "The last squeeze (her face)" at 51.97-52.12 (right knee 52 to 55 degrees in a step, foot 29 cm), and the knees are out of frame there.
- **New issue 28 (clamp18, Medium): her legs do not move for 23.6 s.** From 28.0 to 51.6 s, across 17 shots, her knees stay between 19 and 28 degrees and her feet stay exactly 18 cm apart (15 cm at the tightest). In the section shots (30.3-31.2, 32.5-35.8, 39-43.9, 46.3-48.1, 49.1-51.6) she reads as a plank with arms. Her arms do move (50 to 120 degrees a second).
- The thing holding her feet is not in frame in most of those shots: her feet run off the edge or into the wall, so the stillness has no visible cause. Show the clamp on her shins in at least the first section shot, and let the knees work against it (even 10 to 15 degrees).
- Stills: `v97_28_legs_plank_30-36_ps1.jpg`, `v97_28_legs_plank_46-52_ps1.jpg`.
- Cuts in 28-61 s are unchanged from v40.90 (the jolt cuts at 45.01, 45.71, 52.21 and 52.74 are still there, issue 20).
- Face shots in the gullet (36.0, 44-46, 48-49, 51.6-53.7): at 480x300 her head is a blown-out yellow shape and the face does not read. This may be the small render; worth a look at full size by face20.

### 3. 0-28 s

- No broken frames at any cut. Cut list unchanged.
- **New issue 29 (open20, cam19, Medium): "The last camp", 4.5-5.7 s.** The lens is so close behind her that the frame is her pack, tail and legs for 1.2 s; her head is out of frame. The camp (the thing the line is about) is a small skull at the right edge. Still: `v97_31_last_camp_4.4-6.9_ps1.jpg`.
- **Issue 30 (open20, Low): the same machete swing three times.** 1.23-1.27, 2.52-2.58 and 12.22-12.27 s are the same move step for step (hand 23, 26, 26, 19, 35 cm). The third is the fight; it should not look like trail clearing.
- Issue 27 (hip flip at 9.48 in "ROAR: her face") is still in the log and still out of frame.
- 12.55-13.60: hip steps of 8 to 11 cm as the vine yanks her. They read as yanks. Fine.
- The title and PLAY print over the first second of the film in play mode.

### 4. The last third on v40.97 (PS1)

| # | Result |
|---|---|
| 2 | **Worse in the log, different on screen.** She now stands with a hand at her hip from 107.40 to 108.10 (was sitting), still without moving. The whip into the cower is back to one step: right shoulder 108 degrees at 108.16 (v40.96: 51). At 110.30 and 110.56 the same shoulder goes 102 and 108 degrees in a step, and she pops cower, upright, sprawled, upright within 0.3 s. Stills: `v97_02_statue_then_whip_107.3-108.5_ps1.jpg`, `v97_02_pops_110.1-110.6_ps1.jpg` |
| 6 | Still there (80.84, 81.60 now 151 degrees, 92.64, 97.39, 107.41, 112.99). New at 98.70-98.72 (right shoulder 73 degrees) |
| 11 | Still there, unchanged. Still: `v97_11_under_still_broken_ps1.jpg` |
| 13 | Still there: in her hand at 90.60, in the wall at 90.80 |
| 8 | Still no line from her between 76 and 115.84 |
| 16 | The fade to black at about 130.5 works. The card still comes at 133.85, 1.4 s into the last shot. Still: `v97_end_130-140_ps1.jpg` |

**New on this build:**
- **Issue 31 (face20 or lab18, High): her head snaps 55 to 81 degrees in one step and stays there.** At 83.81, 84.63, 86.74, 87.30, 88.53, 91.34 and 104.01. None of these were in v40.96. It looks like a look target switching with no ease.
- **Issue 32 (ev19, Low): the machete in the wall jumps 70 cm** at 107.36 and back at 108.26.
- At 480x300 the end card's line "In the jungle, something is always hungry" is cut off at the bottom. Check at phone sizes with issue 4.

### Top 10 of what is left on v40.97, worst first

| Rank | # | When | What | Owner |
|---|---|---|---|---|
| 1 | 2 | 107.4-110.6 | Statue pose 0.7 s, one-step whip (108 degrees), three pops in 110.25-110.56 | end20, acid18, lab18 |
| 2 | 31 | 83.8-91.3, 104.0 | Head snaps 55 to 81 degrees in one step, seven times (new) | face20, lab18 |
| 3 | 5 | 117-121.5 | About 250 sounds at once, 4 times the rest of the film | snd20 |
| 4 | 3 | Whole film | Phone: controls open over the picture (not re-run) | mob20 |
| 5 | 11 | 122.70-122.75 | "Under" opens with the lens in the pool surface | cam19 |
| 6 | 13 | 90.60-90.80 | Machete leaves her hand and is back in the wall | ev19 |
| 7 | 28 | 28.0-51.6 | Legs rigid for 23.6 s in the gullet; the hold is mostly out of frame | clamp18 |
| 8 | 4, 12 | Phone | End card buttons off screen in landscape; portrait crop (not re-run) | mob20 |
| 9 | 6 | 81.60, 92.64, 97.39, 98.71, 112.99 | One-step arm flips | ev19, acid18 |
| 10 | 16, 29 | 133.85; 4.5-5.7 | Card 1.4 s into the last shot; "The last camp" shows her back, not the camp | end20, open20 |

## Re-review: v40.98

**Build:** `versions/snaptrap-v40.98.html`. Runs: the phone passes (390x844 portrait and 844x390 landscape, touch, started with a tap, default state, 26 times each); continuous play 75 s to the end on PS1. The gullet, the opening and the sound count were done on v40.97 (section above) and not repeated. No page errors.

### Phone

| # | Result | What was seen |
|---|---|---|
| 3 | **Fixed** | Portrait: the picture is a 390x219 band at the top, nothing over it. Landscape: controls hidden, the picture fills the screen, SHOW CONTROLS at the top right |
| 12 | **Fixed** | Portrait shows the whole wide frame; nothing is cropped |
| 4 | **Mostly fixed** | Landscape: CONTINUE, TITLE and NEXT RUN SETUP are on screen (y about 210). The run report under them still runs off the bottom (y 280 to 463 on a 390 px screen); only its first three lines show. Portrait card is clean |
| 19 | **Not fixed** | Prompts still say "SLASH · E" and "MASH SPACE OR TAP". Landscape: the slash label still prints over her line at 12 s |
| 18 | Not re-measured | The portrait picture is now 219 px high, so the dark shots are smaller as well as dark |

**New on the phone:**
- **Issue 33 (mob20, High): in portrait the tap prompts are not on the picture.** The slash ring is drawn at the middle of the screen (about y 400), which is now over the controls, and BREAK FREE / MASH sits at y 661 over the buttons. The ring should mark a spot on her in the picture band.
- **Issue 34 (mob20, Medium): portrait gives 26% of the screen to the film and the rest to debug controls.** The panel is 478 px high and scrolls on to y 1430. A viewer does not need Sphincters, Walls: CPU and the rest; start portrait with the panel closed too and centre the picture, or show only Pause, Restart and the scrub bar.
- The load took 70 to 74 s here (130 s before). Software rendering, so only the ratio means anything.
- Stills: `v98_phone_portrait.jpg`, `v98_phone_landscape.jpg`, `v98_phone_landscape_endcard.jpg`.

### The last third (PS1)

| # | Result |
|---|---|
| 16 | **Fixed.** Card at 136.25, so the last shot holds 3.8 s. End at 142.65 |
| 31 | **Mostly fixed.** The head snaps at 83.8 to 91.3 are gone. One left: 104.01, 61 degrees in a step ("It rears over her") |
| 6 | **Partly fixed.** 80.84, 81.60 and 92.64 are gone. Left: 92.99 (new, left shoulder 147 degrees on the first step of "The everter unrolls (close)"), 97.39 (98 degrees), 107.41 (head 114), 112.99 (91) |
| 13 | **Changed.** The machete now stays within 6 to 17 cm of her hand to 92.0, by which time she is at the wall and it is back in its hole. Not checked on the frames; it needs one visible beat of her losing or planting it |
| 2 | **Not fixed** (same as v40.97): right shoulder 108 degrees in one step at 108.16, 102 at 110.30, 108 at 110.56 |
| 32 | **More of it.** The machete in the wall jumps 70 cm four times: 100.06, 100.80, 107.36, 108.26 |
| 11 | **Not fixed.** Still: `v98_11_under_still_broken_ps1.jpg` |
| 8 | Not fixed: still no line from her between 76 and 115.84 |

### Top 10 of what is left on v40.98, worst first

| Rank | # | When | What | Owner |
|---|---|---|---|---|
| 1 | 2 | 107.4-110.6 | Statue pose, then one-step whips of 102 to 108 degrees at 108.16, 110.30, 110.56 | end20, acid18, lab18 |
| 2 | 5 | 117-121.5 | About 250 sounds at once (v40.97 count) | snd20 |
| 3 | 33 | Phone portrait | Tap prompts drawn over the controls, not on the picture | mob20 |
| 4 | 11 | 122.70-122.75 | "Under" opens with the lens in the pool surface | cam19 |
| 5 | 6 | 92.99, 97.39, 107.41, 112.99 | One-step arm and head flips of 91 to 147 degrees | ev19, acid18 |
| 6 | 28 | 28.0-51.6 | Legs rigid for 23.6 s in the gullet (v40.97 run) | clamp18 |
| 7 | 34 | Phone portrait | Film in a quarter of the screen, debug controls in the rest | mob20 |
| 8 | 19, 4 | Phone | Prompts name keys; landscape run report cut off | mob20 |
| 9 | 32, 13 | 90.6-92; 100-108 | Machete: no visible loss; then four 70 cm jumps in the wall | ev19 |
| 10 | 8, 29 | 76-115.8; 4.5-5.7 | No line from her for 36.5 s; "The last camp" shows her back | face20, open20 |

## Corrections

- **Issue 29 is withdrawn.** The low, from-behind framing of "The last camp" is an approved shot. Low, behind and back-centred framing is not a fault and will not be flagged again. Read rank 10 in the v40.97 and v40.98 lists without it.
- From the build after v40.98, a 3.4 s insert at 12.75 s moves every later time by +3.4 s. Later reviews will give the shot name with each time.

## Re-review: v40.99

**Build:** `versions/snaptrap-v40.99.html`. Times are this build's (+3.4 s after 12.75 s against v40.98); shot names are given with each. Runs: continuous play 0-33 s on PS1 and detailed (detailed reached 24 s when this was written); 78 s to the end on PS1; phone passes both ways up, 18 times each. Sound count not run (waiting for the voice budget). No page errors.

### The opening with the taunt, 0-32 s

- No broken frames at any cut on either model. No new snaps: the only hip steps over 8 cm are the vine yanks in "The slash" (12.55), "Wrist vine" (16.27) and "Wide: toward the lip" (16.97-17.00).
- **Issue 35 (open20, face20, High): her lines in the taunt belong to later shots.**

| Time | Shot | Line | Problem |
|---|---|---|---|
| 12.86 | They rise (past her) | "My arm, let GO" | Nothing has her arm; the vine takes it at 16.16 ("Wrist vine") |
| 14.51 | The feint (side) | "Hold on... HOLD ON" | She is lying on the ground; she hangs from the lip at 17.46 |
| 14.96 | The feint (side) | "Come ON" | Same |

  The lines kept their old times when the 3.4 s went in. Six lines in 3.4 s (12.86 to 16.26) is also too many: one runs into the next.
- **Issue 36 (open20, cam19, Medium): the taunt does not show much taunting.** In "They rise (past her)" (12.76-14.06) the feelers are small pink shapes behind her at the frame edge. In "The feint (side)" (14.46-16.16) a large leaf covers the right third of the frame, where they are. She moves little (hips 9 cm net in each shot), which is right for a held beat, but then the feelers must carry it. The taller feelers due in the next build may answer this; re-check then.
- **Issue 37 (cam19, Low): "It comes for her (her face)" lasts 0.39 s** (14.06-14.46) between two shots from nearly the same place (3 degrees, then 21). It reads as a stutter in one shot, not as a face shot.
- Issue 27 (hip flip at 9.48, "ROAR: her face") and issue 30 (the same swing three times) unchanged.
- Stills: `v99_35_taunt_12-17_ps1.jpg`, `v99_35_taunt_12-17_detailed.jpg`.

### Phone prompts

| # | Result |
|---|---|
| 19 | **Wording fixed:** "SLASH · TAP" and "TAP! TAP! TAP!". No key names left |
| 33 | **Not fixed.** Portrait: the slash ring is still at mid-screen over the controls, and BREAK FREE / HOLD ON sit over the buttons at y 657 |
| New 38 (mob20, Medium) | Portrait: "TAP! TAP! TAP!" is cut off at the right edge (the box runs from x 222 to 422 on a 390 px screen) |
| New 39 (mob20, Medium) | Landscape: the slash label prints over her line at 12 s ("Get OFF" is unreadable), and at 16.5 s the long line "Not like this, not like THIS" runs under the BREAK FREE box |
| 4 | Landscape run report still cut off at the bottom. Portrait card is clean and shows the whole report |
| 34 | Unchanged: the film has 26% of a portrait screen |

Stills: `v99_phone_portrait.jpg`, `v99_phone_landscape.jpg`.

### The last third (PS1), seen in passing

| # | Result |
|---|---|
| 8 | **Fixed.** She now speaks through both beats: "...something's in here with me" (84.74), "Stay back" (86.14), "BACK!" (88.73), "it bleeds" (91.59), "what IS that" (100.84), "there's another one" (107.54), "oh god" (111.04), "It BURNS" (114.09) |
| 11 | **Not fixed, and longer.** "Under" (126.10) now opens above the surface and sinks through it; black wedges and slabs cross the frame from 126.10 to about 126.40 (was 0.05 s). Still: `v99_11_under_126.1_ps1.jpg` |
| 2 | **Not fixed.** "It spews by her" 111.56: right shoulder 86 degrees in a step. "The roof lets go" 113.70 and 113.96: 105 and 110 degrees; she pops upright and back. Still: `v99_02_pops_113.7-114_ps1.jpg` |
| 6 | Left: 96.39 "The everter unrolls (close)" 142 degrees on the first step; 100.79 "Her face: it unrolls at her" 102; 110.78 "The second one (close)" head 118; 116.39 "The everter (close)" 99. 107.39 "It rears over her" head 61 |
| 32 | **Fixed.** No machete jumps |
| End | Card at 139.65, end at 146.05. The last shot holds 3.8 s |

### Top 10 of what is left on v40.99, worst first

| Rank | # | When, shot | What | Owner |
|---|---|---|---|---|
| 1 | 2 | 111.56 It spews by her; 113.70, 113.96 The roof lets go | One-step whips of 86 to 110 degrees; pops upright and back | end20, acid18, lab18 |
| 2 | 5 | 120.4-125, The acid rises | Sound load (not re-counted; waiting for the voice budget) | snd20 |
| 3 | 11 | 126.10-126.40, Under | Lens passes through the pool surface: black wedges for 0.3 s | cam19 |
| 4 | 35 | 12.86-14.96, They rise, The feint | Three lines that belong to later shots | open20, face20 |
| 5 | 33 | Phone portrait | Tap prompts over the controls, not on the picture | mob20 |
| 6 | 6 | 96.39, 100.79, 110.78, 116.39 | One-step flips of 99 to 142 degrees on the first step of four shots | ev19, acid18 |
| 7 | 28 | Gullet (31.4-55 in this build's times) | Legs rigid (v40.97 run; glints not re-checked) | clamp18 |
| 8 | 36 | 12.76-16.16, They rise, The feint | Feelers small or hidden behind a leaf | open20, cam19 |
| 9 | 38, 39, 4 | Phone | Prompt cut off in portrait; prompts over her lines and report cut off in landscape | mob20 |
| 10 | 34, 37 | Phone portrait; 14.06 | Film in a quarter of the screen; a 0.39 s face shot | mob20, cam19 |

## Re-review: v41.00

**Build:** `versions/snaptrap-v41.00.html`. Times are this build's, with shot names. Runs: sound-source count and sound render over the finale; continuous play 0-33 s and 78 s to the end on PS1; phone passes both ways up. Detailed model not re-run. No page errors.

**How pose pops are measured from here on:** continuous play (never a seek), starting at least 2 s before the stretch, 60 steps a second. A change on the step of a cut is not counted, because the cut hides it. A change within one step of a cut is treated the same.

### A correction to issue 6

end20 was right. Three flips I listed as "the first step of the shot" are on the cut itself and cannot be seen:
- 96.39 "The everter unrolls (close)" (was 92.99 before the taunt went in),
- 116.39 "The everter (close)" (was 112.99),
- 110.78, the cut from "The second one (close)" to "It spews by her" (was 107.41).

They are withdrawn. My earlier lists did not separate cut steps from mid-shot steps; the hip jumps of issue 1 and the whips of issue 2 were mid-shot and stand.

### Results

| # | Result | What was measured |
|---|---|---|
| 5 | **Fixed** | "The acid rises" to "Under" (120.4-124.9): 46 sounds started a second, 60 at worst (v40.97: 209, 236; v40.90: 293, 441). Playing at once: 63, 81 at worst (was 249, then 348). That is now in line with the rest of the film. Level is kept: -16 to -17 dB RMS in the clench against -19.8 dB before it, peak -2.1 dBFS, no full-scale samples |
| 2 | **Fixed** | No shoulder step over 50 degrees in "It spews by her" or "The roof lets go". On the frames she raises her hands, cowers by 111.7 and holds the cower to 113.2. Still: `v100_02_cower_holds_110.8-114.4_ps1.jpg` |
| 33, 34, 38 | **Fixed** | Portrait: the slash ring is on the picture; BREAK FREE and HOLD ON have their own box under it, full width, nothing cut off; the controls are one bar at the bottom with MORE |
| 39 | **Fixed** | Landscape: her lines sit at the bottom of the picture, clear of the prompts |
| 4 | **Fixed** | Landscape end card: buttons and the whole run report fit (two columns) |
| 36 | **Better** | The feelers are taller and stand in clear view behind her in "They rise (past her)" and "The feint (side)"; the new shot "The hack (it misses)" (15.2-16.2) gives the beat an action |
| 35 | Not fixed (assigned) | "My arm, let GO" 12.86, "Hold on" 14.51, "Come ON" 14.96 are still in the taunt |
| 11 | Not fixed (assigned) | "Under" 126.10-126.40 still passes through the surface. Still: `v100_11_under_126.1_ps1.jpg` |

### What is left, worst first

| Rank | # | When, shot | What | Owner |
|---|---|---|---|---|
| 1 | 11 | 126.10-126.40, Under | Lens passes through the pool surface: black wedges for 0.3 s | cam19 |
| 2 | 35 | 12.86-14.96, They rise, The feint | Three lines that belong to later shots | open20, face20 |
| 3 | 6 | 100.79, Her face: it unrolls at her | Mid-shot (112 steps after the cut): left shoulder 102 degrees and right 59 in one step; her raised arm drops to a forward reach between two frames | ev19, acid18 |
| 4 | 28 | Gullet | Legs rigid for 23.6 s (v40.97 run; not re-checked since the glints) | clamp18 |
| 5 | 6 | 124.21-124.22, At the surface (her face) | Right shoulder 53 then 55 degrees in two steps, 30 steps after the cut | end20 |
| 6 | 6 | 107.39, It rears over her | Head turns 61 degrees in one step, 5 steps before the cut; only the top of her head is in frame | ev19 |
| 7 | 40 (new) | 0-1.5 s, phone portrait | "ROTATE FOR A BIGGER PICTURE" prints over the act title "THE CLEARING" | mob20 |
| 8 | 34 | Phone portrait | Two thirds of the screen is now empty black between the picture and the bar. Clean, but the picture could sit in the middle | mob20 |
| 9 | 27, 20.31 | 9.48 ROAR: her face; 20.31 Under the lip (her face) | Left hip 110 degrees in a step (out of frame); right elbow 86 degrees in a step, 40 steps after the cut (not checked on frames) | open20 |
| 10 | 37 | 14.06-14.46, It comes for her (her face) | A 0.39 s shot | cam19 |

Not re-checked on this build: the darkness of the darkest shots (issue 18), the machete's path (13, 14), the wear carry-over (15), the detailed model.

Stills: `v100_phone_portrait.jpg`, `v100_phone_landscape.jpg`, `v100_taunt_12-17.3_ps1.jpg`, `v100_06_remaining_flips_ps1.jpg`.

## v41.00, part 2: the detailed model, darkness, the machete, wear

**Runs:** the detailed model, whole film, continuous play in three overlapping parts (0-50, 48-100, 98 to the end; each part's first 2 s not used), 60 steps a second, a frame every 4th step. Pops by the method above. Clipping and faces by eye on a frame every half second (`v100_detailed_half_seconds_1.jpg` to `_6.jpg`), then closer where something looked wrong. PS1 rows for the machete, PS1 frames for brightness. No page errors.

### Pops on the detailed model (mid-shot only)

The same list as PS1, to the step. Nothing is special to the detailed model.

| When | Shot | Steps after the cut | What |
|---|---|---|---|
| 9.48, 9.50 | ROAR: her face | 28, 30 | Left hip 110 then 54 degrees. Out of frame |
| 20.31 | Under the lip (her face) | 40 | Right elbow 85 degrees |
| 21.25 | Please (over the lip) | 5 | Left shoulder 53 degrees |
| 69.15, 69.17 | The ring rolls over her (section) | 13, 14 | Left shoulder 59 then 57 degrees (the reach for the machete) |
| 100.79 | Her face: it unrolls at her | 112 | Left shoulder 102, right 59 degrees |
| 107.39 | It rears over her | 208 (5 before the next cut) | Head 61 degrees |
| 124.21, 124.22 | At the surface (her face) | 30, 31 | Right shoulder 53 then 55 degrees |

Hip steps over 8 cm: only the vine yanks (12.55, 16.27-16.29, 16.97-17.00) and one of 8 cm at 58.14 in "Chewed through (section)".

### Clipping, by eye

- **New issue 41 (cam19, face20, High): the lens goes through her head.** In "Her face: it unrolls at her", from 102.00 to 102.25, the lens flies from behind her to in front of her and passes 19 cm from the centre of her head (measured: 0.50 m at 102.03, 0.19 m at 102.18, 0.35 m at 102.25). For about 0.15 s the frame is the inside of her hair and head: large pale flat planes. Both models. Stills: `v100_41_lens_through_head_102.0-102.4_detailed.jpg`, `..._ps1.jpg`. Cut from the back view to the front view, or take the lens round her.
- 101.95: one near-black frame at the start of the same move.
- Issue 11 ("Under", 126.10-126.40, lens through the pool surface) is the same on the detailed model.
- "Her face: it is choosing" (75.5-76.1): the machete's handle sticks out of the wall into frame at head height, pointing at her face, with her hand over it. It reads as a rod across her face (qa19's issue 26, still there).
- Nothing else found at half-second sampling: no limbs through walls that read at this size, no lens inside a wall.

### Shots named for her face where the face is not seen (detailed)

| When | Shot | What is in frame |
|---|---|---|
| 35.5-36.0 | Forced through (her face) | A dot at the far end of the tube. Her face is not visible at any size |
| 32.0-33.0 | Clawing back up (her face) | The top and back of her head |
| 55.0-56.0 | The last squeeze (her face) | The top of her head, small and dark |
| 70.5-71.6 | Die, just die (her face) | Her back and raised arm |
| 72.0-72.6 | Bones (her face) | Her back and arm |
| 75.5-76.1 | Her face: it is choosing | Profile; her hand and the machete handle cover the eyes and mouth |
| 100.0-101.9 | Her face: it unrolls at her | A wide shot from behind until the lens move at 102.0 |

If from-behind framing is the intended look for 70.5-72.6, drop those two rows; I list them because the shot names promise a face. Still: `v100_42_face_shots_from_behind_70-73_detailed.jpg`.

Face shots that read well on the detailed model: "Her face: what's that?" (6.0), "ROAR: her face" (9.5), "Hanging on" (17.5-18.5), "Stuck in the throat" (25.0), "Pounding" (67.5-68.0), "Her face: it is in here with her" (85.0-85.6), "A breath" (91.5-92.1), "Spat back (her face)" (121.6), "At the surface" (124.0-124.5).

### Darkness (issue 18): not lifted in the film itself

PS1 mean brightness, 0 to 1, darkest shots on v41.00 (v40.90 in brackets):

| Shot | When | Brightness |
|---|---|---|
| Under (section) | 127.6 | 0.024 (0.148): now fades to black, see below |
| The first gush | 76.1 | 0.066 (0.062) |
| The choke (her face) | 49.1 | 0.081 (0.120) |
| The last squeeze (her face) | 55.0 | 0.085 (0.111) |
| Forced through (her face) | 35.5 | 0.088 (0.103) |
| It comes for her | 85.8 | 0.090 (0.094) |
| The nozzle (it spits) | 34.6 | 0.094 (0.109) |
| It goes under | 90.0 | 0.096 (0.106) |
| The second spewer (wide) | 78.0 | 0.098 (0.101) |
| The slam (behind her) | 48.4 | 0.100 (0.098) |

- The gullet face shots are darker than in v40.90, not lighter. If mob20's dark lift is only applied on a phone, I did not measure it there; say so and I will measure it on the phone passes.
- **Two fades to black in 5 s:** "Under (section)" is black from about 128.8 to 130.05, "Later: the chamber, flooded" comes up and is black again from 133.5 to 134.25. The first is right. The second makes the ending blink; a straight cut or a dissolve to the lantern would hold better.

### The machete (issues 13, 14, 26)

| When | Shot | Where it is |
|---|---|---|
| 0-19.03 | to Shadow play: the fight at the lip | In her hand |
| 19.09-20.03 | Shadow play, Under the lip | Falls; a blade is seen dropping past her at 19.8-19.9. **Issue 14 is fixed** |
| 20.03-69.13 | | On the stomach floor at (-1.46, -8.36, -5.34), still |
| 69.13-69.92 | The ring rolls over her, The stab | In her hand, then in the wall |
| 70-84 | | In the wall |
| 84.11-93.9 | Something in the pool to The stomach turns on her | In her hand |
| 93.85-94.35 | The stomach turns on her | **Issue 13, still there:** in her hand at 93.85, a sliver to her left at 94.10, gone at 94.35, and in its hole in the wall from then on. Nothing knocks it away. Still: `v100_13_machete_gone_93.6-96.6_ps1.jpg` |
| 118.4-121.3 | The walls close in to Spat back | Issue 26, still there: it slides 0.9 m while "in the wall" |

No jumps of the blade in the wall (issue 32 stays fixed).

### Wear (issue 15)

- Nothing goes backwards anywhere in the film (all 11 values, every 0.25 s).
- Acid damage across the two new beats: 0.36 at 79.75, 0.42 at 96.5, 0.50 at 116.5 (v40.90: 0.35 to 0.44). Then 0.56 at 118, 0.85 at 124, 1.0 by 130.
- It is a smooth ramp: the spew at 111 and the roof at 113.5-114 add 0.005 each. The direct hit does not show as a step. Better than before, still gentle. Low.

### Top 10 on v41.00 after part 2, worst first

| Rank | # | When, shot | What | Owner |
|---|---|---|---|---|
| 1 | 41 | 102.00-102.25, Her face: it unrolls at her | Lens flies through her head | cam19, face20 |
| 2 | 11 | 126.10-126.40, Under | Lens through the pool surface | cam19 |
| 3 | 35 | 12.86-14.96 | Lines in the taunt that belong to later shots | open20, face20 |
| 4 | 13 | 93.85-94.35, The stomach turns on her | Machete vanishes from her hand | ev19 |
| 5 | 42 | 35.5, 32.0, 55.0 (and 70.5-72.6 if not intended) | Face shots with no face | cam19, face20 |
| 6 | 6 | 100.79, Her face: it unrolls at her | Mid-shot arm flip of 102 degrees | ev19, acid18 |
| 7 | 28 | Gullet | Legs rigid (not re-checked) | clamp18 |
| 8 | 18 | Gullet face shots, The first gush | Brightness 0.07 to 0.09, darker than v40.90 | cam19, mob20 |
| 9 | 43 | 133.5-134.25 | Second fade to black makes the ending blink | end20 |
| 10 | 26, 6 | 118.4-121.3; 124.21; 107.39; 20.31 | Machete slides in the wall; smaller mid-shot flips | ev19, end20, open20 |

## Re-review: v41.01

**Build:** `versions/snaptrap-v41.01.html`. Times are this build's (+1.5 s after 5.71 against v41.00), with shot names. Runs: PS1, continuous play, 0-70 s and 68 s to the end (first 2 s of each unused); the whole film's sound recorded at 60 steps a second and rendered offline three ways (full mix; her lines only; no cues at all). Phone and detailed model not re-run. No page errors. Numbers Q41 and up are this review's own.

### The opening lines (issue 35): fixed

| Time | Shot | Line |
|---|---|---|
| 15.06 | They rise (past her) | "*hh*" |
| 16.80 | The hack (it misses) | "Get BACK!" |
| 17.76 | Wrist vine | "My arm, let GO" |
| 18.31 | Wide: toward the lip | "No, no, no, no" |
| 19.41, 19.86 | Hanging on (her face) | "Hold on... HOLD ON", "Come ON" |
| 20.52, 21.15 | Shadow play: the fight at the lip | "NO", "Not like this, not like THIS" |

Every line now sits in the shot it describes. The taunt has two lines in 3.4 s, which is right.

### The line voice: count and level

- **Count:** 73 lines on screen, 73 voice cues, one each. No line without a voice, no voice without a line.
- **Level (estimate):** the voice alone cannot be rendered by itself, because the beds still play with every cue removed. The figures below are the power of "lines only" minus "no cues", over each line's length. Treat them as good to about 3 dB.

| Part | Voice level, dB RMS | Full mix in the same window | Voice under the mix by |
|---|---|---|---|
| Surface, quiet (0.8-9.7 s, 6 lines) | -37 to -46 | -28 to -36 | 5 to 15 dB |
| Surface, chase and vines (10.5-18.2, 9 lines) | -35 to -42 | -14 to -22 | 16 to 24 dB |
| Hanging on to the bite (19.3-23.2, 8 lines) | about -20 | -17 to -19 | 2 to 3 dB (see note) |
| Throat and gullet (24.3-59.2, 26 lines) | -26 to -31 (one at -39) | -12 to -26 | 5 to 17 dB |
| Stomach (68.3-73.4, 6 lines) | -28 to -31 | -13 to -20 | 8 to 17 dB |
| The two new beats (86.1-115.5, 10 lines) | -24 to -27 | -15 to -20 | 5 to 10 dB |
| The clench and under (120.6-128.5, 8 lines) | -24 to -26 | -13 to -17 | 8 to 11 dB |

- **Q46 (snd20, Medium): in the chase the voice is 16 to 24 dB under the mix** ("AH", "GO GO GO", "No!", "Get OFF", "HA!", "Get BACK!", "My arm"). At that gap it will not be heard. Everywhere inside the creature it sits 5 to 17 dB under, which suits "a voice through a wall".
- Note on 19.3-23.2: eight lines in a row measure the same -20 dB, 15 to 20 dB above the lines either side. That is too even to be the voice alone; something else in the mix (a duck or a bed) changes when a line plays there. Worth a look by snd20 with the probe tool.

### Does a line's voice overlap another of her voiced cues?

Her other voiced cues are `cry` (40), `gasp` (19), `g_gasp` (17), `pant` (12), `tail` (7), `ev_ugh` (3). **22 of the 73 lines have one of these starting while the line is sounding**, so she has two voices at once:

| Line (time, shot) | Other cue of hers, time |
|---|---|
| "Get BACK!" 16.69, The hack (it misses) | cry 16.74 |
| "*hhk*" 26.25, Dragged down (one take) | cry 26.35 |
| "Up, get UP" 33.10, Shoved on (cutaway) | cry 33.30 |
| "No, no no NO" 34.02, Drawn down (from below) | cry 34.12 |
| "*hhh*" 36.75, The nozzle (it spits) | cry 36.95 |
| "What's IN there" 42.55, The coil | cry 42.95 |
| "it burns... why does it burn" 47.50, The folds | cry 47.60 |
| "*hhah hhah*" 49.20, It lets up (her face) | gasp 49.45 |
| "*glk*" 50.80, The choke (her face) | cry 50.85 |
| "let me GO" 52.95, Dragged away (held) | gasp 52.94 |
| "*cough* no. No no no no." 68.30, Wide: where she is | gasp 68.65 |
| "LET ME OUT" 69.10, Pounding (her face) | cry 69.25 |
| "DIE, just DIE" 71.40, The stab / Die, just die | cry 71.42 |
| "something's in here with me" 86.13 | gasp 86.23 |
| "Stay back" 87.53, It comes for her | cry 87.60 |
| "BACK!" 90.12, She cuts it | cry 90.10 |
| "*hhah* it bleeds" 92.98, A breath | gasp 93.18 |
| "Get it AWAY" 109.58, The second one (close) | ev_ugh 110.10 |
| "it's getting tighter" 120.63, The ring hits (her face) | cry 120.63, g_gasp 121.46 |
| "It BURNS, it burns" 124.67, The acid rises | cry 124.72 |
| "please, PLEASE" 125.67, At the surface (her face) | cry 125.63, cry 125.95 |
| "*mmh mmhh*" 127.47, Under | cry 127.58 |

**Q47 (snd20, Medium):** where a line and a `cry` start within 0.1 s of each other (13 of the rows above), drop the cry or let the line stand in for it. A `gasp` 0.2 to 0.35 s into a line (49.45, 68.65, 86.23, 93.18) may be meant as the breath inside the line; if so, leave those.

### The camp face shot

- "The last camp (her face)", 5.71-7.21: a front view from 2.0 m, lens nearly still (14 cm of travel). She is centred and her face reads, small. Still: `v101_camp_face_shot_4.4-8.6_ps1.jpg`.
- **Q48 (open20, face20, Low):** nothing happens in it. Her line "...somebody camped here" is spoken at 4.81 in the shot before and is off screen by 5.9; the face shot then runs 1.3 s with no line, her hips still, and the next line ("what's that?") comes at 7.51 in the next shot. Move the camp line onto this shot, or give her a look down at the bones.

### The gullet glides (issue 20): fixed

The four jolt cuts are now one moving lens each: 49.91 "It lets up" to "The slam", 50.61 "The slam" to "The choke", 57.11 "The last squeeze" to "Her face: the second mouth", 57.64 to "It pulls her down". No lens step at any of them.

### The rim under her arms

"Hanging on (her face)", 18.96-20.47: the rim is a solid dark band across the bottom of the frame with her forearms over it and her chest behind it. She reads as hanging from it. No arm through the rim at 0.25 s sampling. Still: `v101_rim_18.6-21.4_ps1.jpg`.

### Seen in passing on v41.01

| # | Result |
|---|---|
| Q41 | **Fixed.** The lens now goes round her head (nearest 0.49 m at 103.67, was 0.19 m). No inside-of-head frames. Still: `v101_41_lens_round_head_103.4-103.8_ps1.jpg` |
| Q44 (lab18, ev19, High), new | **"Her face: it unrolls at her", 102.28-102.66: five pops in 0.4 s**, mid-shot (112 to 142 steps after the cut): both shoulders 137 and 128 degrees at 102.28, right shoulder 60, 58 and 99 at 102.48-102.61, left 137 at 102.66. On the frames her raised arm drops, then at 102.58-102.63 she turns from facing the lens to her back in one sample. v41.00 had one pop here (issue 6 at 100.79); the new hands made it five. Still: `v101_44_unroll_pops_102.2-102.7_ps1.jpg` |
| Q45 (end20, Medium), worse | **"At the surface (her face)", 126.00: right shoulder 112 degrees in one step**, 52 steps after the cut (v41.00: 53 and 55). Her right arm is up beside her head for one sample at 125.98 and gone at 126.03. Still: `v101_45_surface_arm_pop_125.98_ps1.jpg` |
| Others | 108.92 "It rears over her" head 61 degrees (unchanged). 19.31 "Hanging on (her face)" right shoulder 60; 22.78 "Please (over the lip)" left shoulder 64; 10.76-11.00 "ROAR: her face" left hip up to 157 (out of frame). 128.11 "Under" right shoulder 52 |
| Hidden on cuts, not counted | 97.88, 112.25, 117.88 |

### Top 10 on v41.01, worst first

| Rank | # | When, shot | What | Owner |
|---|---|---|---|---|
| 1 | Q44 | 102.28-102.66, Her face: it unrolls at her | Five pops in 0.4 s; she flips from front to back in one sample | lab18, ev19 |
| 2 | 11 | Under (127.6 in this build) | Lens through the pool surface (assigned; not re-checked) | cam19 |
| 3 | Q45 | 126.00, At the surface (her face) | One-sample arm pop, 112 degrees | end20 |
| 4 | Q47 | 22 lines | A line and a cry of hers at once | snd20 |
| 5 | Q46 | 10.5-18.2 | Line voice 16 to 24 dB under the mix in the chase | snd20 |
| 6 | 13 | The stomach turns on her | Machete vanishes from her hand (not re-checked) | ev19 |
| 7 | Q42 | Forced through, Clawing back up, The last squeeze | Face shots with no face (not re-checked) | cam19, face20 |
| 8 | 28 | Gullet | Legs rigid (not re-checked) | clamp18 |
| 9 | Q48 | 5.71-7.21, The last camp (her face) | 1.3 s with no line and no action | open20, face20 |
| 10 | Q43, 18 | Ending; gullet face shots | Second fade to black; dark shots (not re-checked) | end20, cam19 |

## Re-review: v41.02

**Build:** `versions/snaptrap-v41.02.html`. Times are this build's (same clock as v41.01: card 141.16, end 147.55), with shot names. Runs: whole film in continuous play on both models (PS1 in two parts, detailed in three; the first 2 s of each part unused; the detailed run stopped at 46.9 s in its first part, so 46.9-48 is PS1 only). Phone: portrait 390x844 and landscape 844x390, phone mode, 26 stills each. No page errors. Sound not re-run on this build.

### What you asked about

**The hack in the taunt, "The hack (it misses)" 16.56-17.76 (open21).** By eye: the wind-up reads, the chop and the miss do not.
- 16.61-16.81: she is on her back, the machete arm goes up and back, and three feelers reach in from the left. The aim is clear: she is looking at them.
- 16.86-16.87: the arm comes down in two steps (left shoulder 55 then 99 degrees a step, both models). At 16.91 the arm is already flat on the ground. The chop itself is on screen for about 0.03 s, so there is no swing to see.
- 16.91-17.41: the blade is at the bottom-left edge of the frame, mostly out of it, and the feelers have pulled back to the left edge. You cannot see where the blade landed or that the feeler dodged it.
- **Q49 (open21, Medium):** give the chop 0.15 to 0.2 s, and hold the blade and the nearest feeler in frame at the landing so the gap between them shows. Still: `v102_49_hack_16.6-17.4_ps1.jpg`.

**Leg strain in the gullet (#28, lab18).** She barely fights; it is not too loose.
- 31-57 s: knee bend, middle value 24 degrees (v41.01: 23); the top 5% now reach 36 degrees (v41.01: 25). Leg joints move 41 degrees a second on average (v41.01: 40).
- Feet stay 16 to 21 cm apart in every gullet shot (v41.01: 18 flat).
- Strain shows in four shots only: "Shoved on (cutaway)", "The wave (section)", "The folds (section)", "Dragged away (held)", knees to 38-41 degrees. In the other eleven gullet shots the knees stay within 5 degrees.
- On the section frames her legs still read as one straight pair. Nothing goes through the wall. There is room for two to three times this. Stills: `v102_28_wave_section_37.5-40.5_ps1.jpg`, `v102_28_folds_section_44-48.5_ps1.jpg`. **#28 stays open, Medium.**

**The spews (spew21).**
- **Q50, content flag (spew21, High): "The roof lets go", 115.4-117.2.** A continuous thick column now pours from the bulb straight down onto her head for 1.8 s, in close framing, on both models. In v41.01 the same shot dropped separate blobs. This is a held stream onto her head, not a near-brush or a single hit; it breaks the lingering limit and, with her head tipped up at 115.2, the face limit. Stills: `v102_50_roof_stream_115.0-117.6_ps1.jpg`, `v102_50_roof_v101_for_comparison.jpg`, `v102_roof_and_hack_detailed.jpg`.
- "It spews by her", 112.4-114.8: two streams cross beside her head while she covers her face. Near-brush, not flagged.

**Phone mode, the lighter gut (mob20).** No visible coarseness. At 33, 36, 39 and 46 s the gullet tube edges are smooth at phone size in both orientations; the only steps are the picture's own pixel style. Stills: `v102_phone_portrait_gullet_2x.jpg`, `v102_phone_landscape_gullet.jpg`.

**Portrait layout.** Good. Picture 390x219 at the top third, controls under it, the break-free pad under the picture, lines inside the picture, the end card fits with all three buttons. Nothing overlaps.

**The rotate hint (#40): fixed.** It now sits in the black band above the picture and clear of the act title. Still: `v102_phone_portrait.jpg`.

**Landscape.** Unchanged and clean: picture full width, the break-free pad at the right edge, end card fits. Still: `v102_phone_landscape.jpg`.

### Pose pops, continuous play, both models

| Time, shot | PS1 | Detailed | Note |
|---|---|---|---|
| 102.50-102.66, Her face: it unrolls at her | shoulders 105, 54, 107, 104 | 127 and 89, 111, 109 | **Q44 still open.** Four pops in 0.16 s, 49 to 62 steps after the cut. She turns from front to side-on in two samples. Was five in v41.01. Still: `v102_44_unroll_pops_102.4-102.7_ps1.jpg` |
| 16.86-16.87, The hack (it misses) | 55, 99 | 55, 99 | New; it is the chop (Q49) |
| 14.31, They rise (past her) | left shoulder 115 | same | New, 4 steps after the cut |
| 117.21, The roof lets go | none | left shoulder 68 | New, detailed only |
| 121.58, Spat back (wide) | none | left shoulder 55 | New, detailed only |
| 71.26, The stab: it feels that | none | elbow 65, 1 step after cut | Minor |
| 19.31 Hanging on; 22.78 Please; 10.76-11.00 ROAR | 60; 64; to 157 (out of frame) | same | Unchanged |
| **Fixed:** 126.00 At the surface (Q45), 108.92 It rears over her, 112.25 The second one, 128.11 Under | gone | gone | end20's work holds on both models |

### Other items re-checked

| # | Result |
|---|---|
| 11 | **Fixed.** "Under", 127.63 on: the lens starts below the surface and stays there; no frame cut by the surface. Still: `v102_11_under_127.5-128.2_ps1.jpg` |
| Q41 | Still fixed; the lens stays 1.0 m or more from her head through the unroll shot |
| Q42 | Better. "Clawing back up (her face)" 33.6 now shows her face. "Forced through (her face)" 37.0-37.4 is a head 20 pixels wide down a tube, and "The last squeeze (her face)" 56.5-57.1 is the top of her head. Still: `v102_42_gullet_face_shots_ps1.jpg` |
| Q43 | Not fixed. Two full blacks: 130.6-131.8 before "Later", and 135.0-135.8 before "Aftermath: the lantern". Still: `v102_43_ending_127-142_ps1.jpg` |
| 13, 26, 18, Q46, Q47, Q48 | Not re-checked on this build |

### Top 10 on v41.02, worst first

| Rank | # | When, shot | What | Owner | Severity |
|---|---|---|---|---|---|
| 1 | Q50 | 115.4-117.2, The roof lets go | Held stream onto her head for 1.8 s (content limit) | spew21 | High |
| 2 | Q44 | 102.50-102.66, Her face: it unrolls at her | Four pops in 0.16 s, both models | lab18, ev19 | High |
| 3 | Q49 | 16.86-17.41, The hack (it misses) | The chop takes 0.03 s and lands out of frame; the miss does not read | open21 | Medium |
| 4 | 28 | 31-57, gullet | Legs still a straight pair in 11 of 15 shots | lab18 | Medium |
| 5 | Q47 | 22 lines | A line and a cry of hers at once (v41.01 finding, not re-run) | snd20 | Medium |
| 6 | Q46 | 10.5-18.2 | Line voice 16 to 24 dB under the mix (v41.01 finding, not re-run) | snd20 | Medium |
| 7 | Q43 | 130.6-131.8 and 135.0-135.8 | Two fades to full black in 5 s | end20 | Medium |
| 8 | Q42 | 37.0 Forced through; 56.5 The last squeeze | Face shots that show no face | cam19, face20 | Low |
| 9 | new | 14.31 They rise; 117.21 The roof lets go; 121.58 Spat back (wide) | Single pops, the last two on the detailed model only | open21, end20 | Low |
| 10 | Q48 | 5.71-7.21, The last camp (her face) | 1.3 s with no line and no action (not re-checked) | open20, face20 | Low |

## The two escape endings (dev head c63ee21)

**Build:** `snaptrap.html` at dev head. Both branches triggered by real key presses during continuous play (run-in 3 s), normal difficulty, and again through the test hook; both give the same result. PS1 and detailed. Sound: each ending's whole run rendered offline. No page errors. Shot names in the recorder are the swallowed film's and mean nothing after an escape, so times only below.

How they are reached: mashing fills the meter; before 18.5 s (the lip) she breaks free and runs ("escaped"); from 18.5 s to the bite she claws out over the lip ("clawed"). The card "YOU ESCAPED" comes 4.2 s after the escape, the report 6.2 s, the end 9.0 s.

| # | Ending, when | What | Measured | Owner | Severity |
|---|---|---|---|---|---|
| E1 | Clawed, at the escape (tried at 21.0) | **She jumps 51 cm in one step** at the instant of the escape, mid-shot, then three 8-9 cm steps at +0.17 s and arm pops of 68 and 150 degrees at +0.8 s | Both models, key presses and hook alike | open20, end20 | High |
| E2 | Clawed, tried at 19.0 | Same fault, smaller: hip 16 cm at the escape, then arm pops 96 and 110 degrees at +0.1 s and 107 and 60 at +0.8 s | PS1 | open20, end20 | Medium |
| E3 | Clawed late (21.0), +0.5 to +2.3 s | **The lens keeps the swallowed film's cameras.** One frame block is a teal petal filling the frame (21.5), one is a vine filling the frame (22.4), and at 22.7-23.3 she is out of frame but for her tail. From 23.6 the framing is good | Still `esc_clawed_at21.0_20.6-30_ps1.jpg` | cam19 | Medium |
| E4 | Both | **The win sound is late and too quiet.** It is cued 6.0 film s after the escape: 1.8 s after the card is up. In the mix it lifts the level by under 2 dB after "clawed" (-28 dB RMS before and after) and is one short bump after "escaped" | Offline render, 0.25 s windows | snd20 | Medium |
| E5 | Escaped (16.0), +3.0 to +4.2 s | The last picture before the card is a leaf across the lower half of the frame with her small behind it; the card then sits over the leaf | Still `esc_escaped_at16.0_15.6-25_ps1.jpg` | cam19 | Low |
| E6 | Clawed at 19.0 | The act title "ACT III THE MAW" is on screen while she climbs out | Same still set | open20 | Low |
| E7 | Escaped | "...not today." shows twice (+4.0 and +6.4 s), the second time under the card | Lines log | face20 | Low |

**What works.** Escaped: no pops at all after the escape on either model; the run reads; the creature's roar follows her (+0.5 s). Clawed at 19.0: she drags herself clear, lies flat, laughs ("...ha. ...ha ha..."), "I'm keeping the tooth" lands; framing from +2.5 s is good. Sound at the escape: shriek, rip and the maw shutting, loudest 3.7 s of the ending (about -18 dB RMS, peak -2.1), then a drop to about -28 and a fade from +10.9 film s. One voice of hers at a time after the escape in both.

## v41.03 (skipped at the parent's word; three things measured before the stop)

- **Deluge (Q50):** her forearms are on her head at first contact (115.37), but her head only drops between 115.46 and 115.61, 0.1 to 0.2 s after the column reaches her. Once ducked she sinks out of the bottom of the frame for 115.6-117.0, so the lens shows the stream and nothing it lands on. The stream swings in surges; no hold on one spot seen. Still `v103_50_deluge_115.2-117.2_ps1.jpg`.
- **Helix binding:** measured along her spine-to-neck bone (0 = waist, 1 = neck; the design band is 0.02-0.26). Wound turns reached 0.73 at 122.6 and stayed between 0.39 and 0.59 for most of 122.6-129.8. Known; off by default since.
- **Wear before 113 s:** the acid level on her rises from 50 s (0.06), jumps at the first gush (0.36 at 79.75) and is 0.49 at 112. By number she is marked well before 113.

## Re-review: v41.04

**Build:** `versions/snaptrap-v41.04.html` (dev 005cc0e). Card 143.56, end 149.95. Times are this build's, with shot names. Runs: PS1 whole film in continuous play (two parts, first 2 s of each unused); detailed model 76 s to the end and 0-25 s (the detailed run crawls from 25 s in this headless setup, so 25-76 s is PS1 only); the whole film's sound rendered offline three ways; phone mode portrait 390x844 and landscape 844x390, 28 stills each. No page errors.

### Pose pops: nearly clean

| Model | Mid-shot pops left |
|---|---|
| PS1, whole film | Hip steps only: 14.05 "The slash" 10 cm; 17.77-17.79 "Wrist vine" 8-10 cm; 18.47-18.50 "Wide: toward the lip" 8 cm x3; 59.14 "It pulls her down (her face)" 8 cm |
| Detailed, 0-25 and 76-end | The same three opening ones; nothing after 76 s |

Every arm and head pop from v41.02 is gone on both models: the ROAR hip (10.76-11.00), the hack, 14.31, 19.31, 22.78, the four in "Her face: it unrolls at her" (Q44), 117.21, 121.58. Two changes sit on cuts and are hidden (72.23, 98.88). **Q44 and Q45 closed.**

### Your six questions

**(1) Amber glass in the stomach.** Yes, and it is a little worse than v41.02 from about 87 s on.
- She keeps her own colours (orange coat, spots, red bandana) through the gullet to about 58 s.
- From "Chewed through (section)" 59.6 and the drop at 68.8 she is a pale cream figure; spots still show on her arms in close shots (70.9, 73.5). That is the same as v41.02.
- From "Her face: it is in here with her" 87.1 her face is washed to one pale tone: eyes and mouth are hard to find on PS1, where v41.02 at the same shot still showed them. Same at "A breath" 94.0.
- From the deluge (116.5) on she is dark amber-brown, and in "Her face: it burns" 118.9-120.2 and "At the surface (her face)" 127.75-128.6 the face cannot be read at all. v41.02 showed eyes and mouth in "At the surface".
- **Q51 (wear20, High):** her face must survive the wear: hold the eyes, brows and mouth at full contrast, or cap the pale and amber layers on the head. Still: `v104_amber_v102_above_v104_below.jpg`, `v104_last_act_122-144_ps1.jpg`.

**(2) The opening.** Good. The hack now takes 0.25 s (16.62-16.85, never over 13 degrees a step), the feelers stay in frame on the left through the whole shot, and the blade shows among them at 17.3 and 17.6. The aim reads. The miss reads less: nothing marks the moment the blade lands short. **Q49 down to Low.** Still: `v104_hack_16.3-17.7_ps1.jpg`.

**(3) The throat hold, 27.13-31.13.** Picture: "Stuck in the throat (her face)", then "The collar (section)" 27.73-29.23 shows her held upright in the tube with the jungle above. "From below: her legs kick" 29.23-30.73 shows the same section view as the collar shot; on the frames it does not look like a view from below, and no kick shows at 0.4 s sampling. **Q52 (cam19, Medium).** Sound: a steady squelch and clamp every 0.6 s (27.01 to 30.61), scrabble at 27.85 and 28.20, a gasp at 28.55 and a gulp at 28.90, four lines. Level -22 dB RMS, 5 dB under the dragged-down shot before it. It reads as a hold. Still: `v104_throat_22.3-31_ps1.jpg`.

**(4) The gullet: squeezed in every shot?** No. In the cutaways the wall hugs her at "The valve (section)" 36.2, "The choke (cross-section)" 52.2-54.0 and "The ring rolls down her" 55-57.5. It stands clear of her, with dark space above or around her, in "Shoved on (cutaway)" 32.4-34.2, "The wave (section)" 38.4-39.6 and most of "The folds (section)" 45-49. Her legs are as in v41.02 by number: knee bend middle value 24 degrees, top 5% 36, feet 14-18 cm apart, 41 degrees a second. **#28 stays open (lab18, Medium).** Funnel hands: at 22.7-23.5 ("Please (over the lip)" into "Dragged down") her hands and arms stay inside the funnel wall on PS1 frames; no poke-through seen at 0.4 s sampling. Still: `v104_gullet_31-60_ps1.jpg`.

**(5) The X-ray face shots.** Three work well: "Clawing back up (her face)" 34.45, "Forced through (her face)" 37.99 and "The last squeeze (her face)" 57.51 are now front cutaways with her whole face in the tube, mouth open, readable. That closes Q42 for those. I could not tell which shot is the fourth: "The side chamber (her face)" 44.35 shows her lying sideways with no face, and "The choke (her face)" 51.61 is a head about 25 pixels wide down the tube. Still: `v104_gullet_face_shots_ps1.jpg`.

**(6) Phone mode on the new shots.** Fine both ways up at 25.5, 27, 36, 58, 116, 119, 129 s: nothing coarse, lines inside the picture, layouts as in v41.02. Stills: `v104_phone_portrait_new_shots.jpg`, `v104_phone_landscape_new_shots.jpg`, `v104_phone_portrait_layout.jpg`.

### Sound

| Check | Result |
|---|---|
| Lines and voices | 75 lines, 75 voice cues |
| One throat (Q47) | **Fixed.** No line has another voiced cue of hers starting inside it (was 22 of 73). Cries are down from 40 to 17 |
| Chase voice (Q46) | **Better.** 10.5-18.2: voice about 8 dB under the mix (was 16 to 24) |
| 19-23.3 | Mix -20.5 dB RMS; lines-only render -23.0; with every cue removed the beds are silent there (they play elsewhere), so the odd even level in v41.01 was the beds dropping out |
| Last act shape | 113-122 (deluge) -17.5, the loudest stretch; 122-133 -19.9; 133-143 -31.2; card and after -29.3. Peak -1.74 |

### Other

| # | Result |
|---|---|
| Q50 deluge | **Fixed by the tests set.** Her head drops at 116.40-116.55, before the column reaches her (116.8 on the frames); she stays ducked to 118.0 and lifts her head at 118.8 after the flow. The stream swings; no hold on one spot seen. She sits at the bottom edge of the frame through it, still in shot. Still: `v104_deluge_113-122_ps1.jpg` |
| Q43 | Better. One full black, 133.0-134.0, before "Later"; the second is now a dim-down into the cut to the lantern |
| Wear before 113 s | By number: acid on her 0.36 after the first gush, 0.50 at 118. Not checked by eye beyond the stills above |
| Not re-checked | #13, #26, Q48 |

### Top 10 on v41.04, worst first

| Rank | # | When, shot | What | Owner | Severity |
|---|---|---|---|---|---|
| 1 | Q51 | 87 s on; worst 118.9-120.2 and 127.75-128.6 | Her face is lost under the pale and amber layers on PS1 | wear20, face20 | High |
| 2 | 28 | 32-49, three cutaways | The wall stands clear of her; legs unchanged | lab18, clamp18 | Medium |
| 3 | Q52 | 29.23-30.73, From below: her legs kick | Same view as the shot before; no kick seen | cam19 | Medium |
| 4 | E1-E4 | Escape endings | Jump at the claw-out, blocked lens, late quiet win sound (dev head finding, not re-run here) | open21, cam19, snd20 | Medium |
| 5 | Q42 | 44.35 The side chamber; 51.61 The choke | "Her face" shots with no face | cam19 | Low |
| 6 | hips | 14.05, 17.77, 18.47, 59.14 | 8-10 cm hip steps mid-shot | open21, lab18 | Low |
| 7 | Q49 | 16.85-17.6, The hack (it misses) | The miss has no beat of its own | open21 | Low |
| 8 | Q43 | 133.0-134.0 | One second of full black before "Later" | end20 | Low |
| 9 | Q48 | The last camp (her face) | Not re-checked | open20 | Low |
| 10 | 13, 26 | Stomach | Machete items, not re-checked | ev19 | Low |

### v41.04, follow-up: the fourth X-ray shot and the machete (PS1, the same continuous run)

| # | Result |
|---|---|
| "Her face: it is choosing", 77.71-78.61 | The view through the wall works and the spewer above her reads. She is small at the lower left, about 25 pixels of head, turned up and away toward the spewer, so no face shows. As a "her face" shot it does not deliver one; as a wide of her under the thing it is fine. Low. Still `v104_choosing_77.6-78.6_ps1.jpg` |
| 13 | **Fixed.** No vanish: the machete stays visible in every sample from 76 s to the end with no jump over 0.3 m. It leaves her hand at 96.6-96.9 in "The stomach turns on her", and "The wall has the blade" 98.0-98.9 shows her pulling at the handle. The blade itself is hidden in the wall in that shot; the handle is what tells it. Stills `v104_13_machete_94.8-99_ps1.jpg`, `v104_13_wall_has_the_blade_98_ps1.jpg` |
| 26 | Still there, smaller in effect. The machete moves 0.86 m in 3 s at 122-125 ("The ring hits (her face)" into "Spat back"), carried with the clench, and is otherwise near still (under 0.1 m a second) from 98 to 122 and after 126. Low |

## Re-review: v41.06

**Build:** `versions/snaptrap-v41.06.html` (dev 19fac2a). Card 143.56, end 149.95; the clock is v41.04's. v41.05 was not reviewed (superseded). Runs: PS1 whole film in continuous play (two parts, first 2 s of each unused); detailed 76 s to the end; sound rendered offline; phone mode both ways up, 21 stills each; escape endings by real key presses at 16.0, 19.0 and 21.0 (PS1 all three, detailed 16.0; detailed 19.0 and 21.0 still running when this was written). No page errors. Detailed 0-76 s not run on this build.

### Fixed since v41.04

| # | Result |
|---|---|
| Q51, her face under the wear | **Fixed on PS1.** Eyes, brows and mouth read in "Her face: it is in here with her" 87.8, "A breath" 94.3, "The second one (close)" 111.5, "Her face: it burns" 118.9-120.2 (now a front view with a pained face) and "At the surface (her face)" 128.1-128.6. Her body is still amber from the deluge on, which suits it. Still `v106_face_v104_above_v106_below.jpg` |
| E1, E2 (clawed ending jump and pops) | **Fixed.** No hip step over 8 cm and no arm pop over 50 degrees a step after the escape at 19.0 or 21.0 (PS1) |
| E3 (blocked lens after a late claw-out) | **Fixed.** From 21.6 the lens is outside on her as she drags clear; nothing fills the frame. Still `v106_esc_clawed_at21_ps1.jpg` |
| Break-free ending (16.0) | No pop over the thresholds on either model after the escape in my runs |
| 59.14 hip step | Gone |
| Deluge framing | She is in frame, crouched, for the whole of "The roof lets go"; head down from 116.6 to 118.0, forearms over it |
| Phone | Both ways up clean. The end card with the new fps rows fits in portrait (390 wide) and landscape. Stills `v106_phone_portrait.jpg`, `v106_phone_landscape.jpg` |

### Pose pops (continuous play)

PS1 whole film: only the three opening hip steps are left mid-shot (14.05 "The slash" 10 cm; 17.77-17.79 "Wrist vine" 8-10 cm; 18.47-18.50 "Wide: toward the lip" 8 cm). Detailed 76-end: none. Thirteen elbow or shoulder changes sit exactly on cuts and are hidden.

### Sound

75 lines, 75 voices, no line with another voiced cue of hers inside it. Peak -1.74. Levels by stretch (dB RMS): opening quiet -35; chase -21.4; lip -20.5; throat hold -22.2; gullet -23.5; stomach 76-113 -23.0; "It spews by her" 113-115.7 **-15.9**; "The roof lets go" 115.7-118.9 **-16.6**; 118.9-122 -23.4; clench and under -20.0; after "Later" -31. So by level the deluge is the loudest thing in the film; if it is too faint, it is the picture that is faint. Win sound: still cued 6.0 film s after the escape in both endings (E4 timing unchanged; level not re-measured).

### Open

| # | When, shot | What | Measured | Owner | Severity |
|---|---|---|---|---|---|
| Q53 | 114.3-115.3, It spews by her | One stream lands on the same place, her left side at hip and elbow height, for about 0.85 s; your limit was about 0.4 s. Her head is down and turned away throughout (it drops at 114.0-114.2), so it is not on her face. At 115.4-115.7 she straightens while a second stream from the right crosses at head height | Frames every 0.14 s, PS1. Still `v106_53_spew_114.0-115.7_ps1.jpg` | spew21 | Medium |
| 28 | 32-49 | Unchanged: the wall stands clear of her in "Shoved on (cutaway)", "The wave (section)" and most of "The folds (section)" | Stills, PS1. `v106_throat_gullet_27-60_ps1.jpg` | lab18, clamp18 | Medium |
| Q52 | 29.23-30.73, From below: her legs kick | Still the same section view as "The collar (section)"; no kick shows | Same sheet | cam19 | Medium |
| E4 | Both escape endings | Win sound 1.8 s after the card | Cue log | snd20 | Medium |
| Q42 | 44.35 The side chamber; 51.61 The choke; 77.71 it is choosing | "Her face" shots where no face shows | Stills | cam19 | Low |
| hips | 14.05, 17.77, 18.47 | 8-10 cm hip steps | pops, PS1 | open22 | Low |
| Q43 | 133.0-134.0 | One second of full black before "Later" | Still `v106_last_act_122-144_ps1.jpg` | end20 | Low |
| E6 | Clawed at 19.0 | "ACT III THE MAW" title still shows as she climbs out | Still `v106_esc_clawed_at19_ps1.jpg` | open21 | Low |
| 26 | 122-125 | Not re-checked | | ev19 | Low |

## The phone half-rate experiment (branch claude/r20-mob, 4c94449): do not offer it yet

**What was run.** That branch's `snaptrap.html`, built here. Phone mode on, PS1, continuous play from 24 s, one rendered frame per 1/60 s, a screenshot of every frame: portrait 390x844 for 26-100 s and landscape 844x390 for 26-76 s (the landscape pair was stopped there), each with `snaptrap-phone-half` on and off. The two runs share a clock, so frame N on is compared with frame N off, pixel by pixel. No page errors.

**Verdict: not in this state.** One fault, large and easy to see:

| What | Measured |
|---|---|
| **In every shot filmed from inside the tube the wall goes dark on every other frame**, a 30-a-second flicker of the whole wall | Picture brightness, on / off, consecutive frames at 30.9 s "Dragged under (held)": 50/50, 40/53, 54/55, 38/55, 54/54, 34/52. At 60.9 s "From below: the bulbs": 21/38, 39/40, 22/41, 42/42. So the skipped frames are 25 to 45% darker |
| How much of the frame | On skipped frames 10 to 32% of pixels differ by more than 40 levels on average in those shots, up to 54% (portrait) and 46% (landscape). On the frames where the gut does run, under 0.5% |
| Shots hit (portrait, mean % of pixels changed on skipped frames) | Drawn down (from below) 32; From below: the bulbs 30; It pulls her down (her face) 28; Dragged under (held) 22; Her face: the second mouth 17; Her face: the ring closes 13; Dragged away (held) 12; The duct 11; It lets up 11; The side chamber 11; Dragged down (one take) 10; Stuck in the throat 10; The nozzle 8 |
| Shots not hit | Every cutaway and section shot (under 1% on skipped frames), and the whole stomach from 68 s (under 0.6%) |

Still: `mob_half_rate_off_on_difference_portrait.jpg` (off, on, difference x3).

**The things you asked me to look for.** They are small next to the flicker. A one-frame-old wall shows only as a thin fringe at her outline on the skipped frames (see the first difference row). In the section shots, where the flicker is absent, the ring's bite and the coils on her differ by under 1% of pixels between on and off, and I saw no gap open and no coil slide at that level. The stomach tentacles likewise.

**Likely cause, for mob20.** Something that lights or shades the inner wall is set inside the gut pass each frame and is left stale or reset on the skipped frame (a light, a uniform or a visibility flag tied to the inside-view lens), since geometry alone would not darken the whole wall. If that one value is carried over on skipped frames, the experiment may well pass; it needs this same test again.
