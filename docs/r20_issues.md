# Round 20: second review (qa20): the last third, PS1, the phone

**Build:** dev `97d71bd` (v40.90), default settings (pool creature beat and everter sequence on). No src files changed.

**Status: first list (top 10).** The rest follows in the next update: the whole film on PS1, continuity, every cut, the phone with the controls hidden, and a sound render.

## How this was checked

- **Playback:** continuous, at the film's own pace, in play mode, with no seeking inside a run. The page's clock was driven at 60 steps a second; a frame was drawn every 4th step (15 a second).
- **Runs:** detailed and PS1 from 75 s to the end with both beats on; detailed with both beats off (`snaptrap-evbeat=off`, `snaptrap-evseq=off`); PS1 from 0 s.
- **Motion log:** at every step the run logged her hips, head, hands, feet, nine joint rotations, the lens, the shot name, the props, the card and her lines. Snaps below are from that log (one step = 1/60 s), then confirmed on the frames.
- **Phone:** a 390x844 portrait and an 844x390 landscape touch viewport, started with a tap on PLAY, stills at 23 times.
- **Sound:** so far only the cue table (times of every cue, beats on against beats off) and the code. Nothing has been listened to or rendered yet.
- **Limits:** software rendering at 480x300, so fine detail is not judged here. Frame rates on this machine say nothing about a phone.

Stills: `docs/img/r20/qa/`.

## Is the end broken by the insert clock?

**Mostly no.** From "The walls close in" (114.73 s) to the last frame, her pose, the cuts, her lines and the card are the same as with both beats off, exactly 36.5 s later. The card comes up at 133.85 s (97.35 s with the beats off) and the film stops at 140.25 s.

What is broken sits **inside the two new beats** (76.5-113 s): issues 1, 2, 6, 7 and 9. Two sound cues did land in the wrong place because of the insert (issue 10). The sound trouble at the very end is most likely issue 5, which is old but far worse on a slow phone.

## Top 10, worst first

| # | When | Shot | What is wrong | Owner | Severity |
|---|---|---|---|---|---|
| 1 | 99.60-100.38 | It comes at her | Her whole body jumps 54 cm between a crouch and a standing pose, six times in 0.8 s | acid18 | Critical |
| 2 | 107.4-110.6 | It spews by her, The roof lets go | She stands like a doll with her arms down, then snaps into a cower in one frame, three times | acid18, lab18 | Critical |
| 3 | Whole film | Phone, both ways up | The controls panel is open from the start and covers 40% of a portrait screen and about 70% of a landscape one | mob20 | Critical on a phone |
| 4 | 133.85-140 | End card, phone landscape | CONTINUE, TITLE and NEXT RUN SETUP are below the bottom of the screen; the card and the controls panel print over each other | mob20 | High |
| 5 | 117-121 | The clench | Every sound cue due in a frame fires at the same instant. This stretch has 22 to 38 cues a second, so at phone frame rates they stack | snd20 | High (not yet measured) |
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

### 5. Sound cues stack when frames are slow (not yet measured)
- **From the code:** `AU.cue` plays each cue at "now + 10 ms" (`03_audio.js:426`). A frame fires every cue whose time fell inside it, all at once.
- **From the cue table:** cues per second from 114 s: 7, 11, 11, 10, 22, 27, 38, 28, 12. At 10 frames a second that is 3 to 4 cues on the same instant; at 5 it is 7 to 8.
- **Why it matters:** this is the densest stretch of the film and the heaviest to draw, so a phone is slowest exactly here. It would sound like bursts and clipping, which fits "the sound gets really fucked at the end".
- **Fix to try:** give each cue its own delay inside the frame, so they keep their spacing.
- I will render the sound at 60 and at 8 frames a second and report the peaks.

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
- **To check:** whether the stomach wall itself rolls at 90.95 and 98.70, or only the sound.
