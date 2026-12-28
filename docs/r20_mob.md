# Round 20: the film on a phone (mob20)

The user: "It also needs to run better on my phone". They watch the film inside the Claude app (an embedded web view) on a phone.

## How it is measured

`tools/phone_perf.js`: a phone profile (touch, 915x412 or 412x915, device pixel ratio 3) with the main thread throttled 4x (CDP), the whole
film played in real time by hand: each frame's step is what the frame before it took, as on the device, so the film's own automatic quality
and the phone mode react as they would. Per second of film it gives frames drawn, mean and worst ms per frame, frames over 50 / 100 ms, the
real time lost to slow motion (the part of a frame beyond the 0.2 s the film's clock can step at once), draw calls and the JS heap; and the
load time. `--prof K` runs the same under the sampling profiler.

The browser is headless swiftshader. Its rasteriser runs in another process, which is not throttled, so the figures are the JS: the
simulations, three.js's CPU side and the GL command stream. That is what binds on a phone (docs/r19_perf.md).

## Baseline (dev v40.90, quality Auto, which drops itself to Low within 2 s on both models)

| | ps1 | detailed |
|-|-|-|
| load, throttled 4x (unthrottled) | 270 s (69 s) | 281 s (67 s) |
| whole film, mean ms per frame | 40.8 (22 fps) | 76.9 (13 fps) |
| worst second | 164 ms | 268 ms |
| frames over 100 ms | 129 | 448 |
| JS heap, peak | 102 MB | 120 MB |

Mean ms per frame by stretch of film:

| film (s) | where | ps1 | detailed |
|-|-|-|-|
| 0-10 | jungle | 21.9 | 38.5 |
| 10-20 | feelers, gulp | 34.4 | 48.2 |
| 20-30 | throat, gullet | 71.8 | 147.5 |
| 30-40 | gullet | 66.0 | 124.0 |
| 40-50 | gullet | 70.2 | 136.2 |
| 50-60 | cardia, drop | 78.1 | 195.6 |
| 60-70 | stomach | 51.6 | 86.0 |
| 70-80 | stomach | 49.3 | 82.8 |
| 80-110 | pool creature, everters | 35.8-45.0 | 65.9-67.1 |
| 110-120 | clench | 69.1 | 126.8 |
| 120-130 | the end of her | 49.2 | 91.8 |
| 130-141 | aftermath, card | 18.6 | 31.2 (one 6.4 s frame at 140 s) |

## The toggle

`snaptrap-phone`: `auto` (default: on for a touch device with a small screen) | `on` | `off`. Off is the film as it was, pixel for pixel.
It has a row in Run setup ("Phone mode").

## Batch 1: load time

Where the 69 s went (ps1): 52 s in `fleshTex`, and nearly all of that in four gut textures whose veins are stroked under a canvas blur
filter and a shadow blur (`stomachVein` 18 s, `stomachTex2` 10 s, `throatTex` 3.5 s, `gutVeinMask` 2.2 s). Each stroke cost a filter pass
over the whole canvas, and the tiling draws every vein five times, four of them shifted a whole canvas away.

1. **For everyone, pixel-identical:** a tiled copy of a vein that lies wholly off the canvas (64 px to spare; the blurs reach 6 px) is not
   stroked. It painted nothing. The four textures come out the same to the last bit (checked by reading them back), in 11 s instead of 34 s.
2. **Phone mode:** each stroke is also clipped to its own box, so its filter pass covers that box only: 11 s to 0.6 s. A few dozen pixels in
   half a million differ by 1/255 (the filter's rounding), which is why this part is not on when phone mode is off.

| load (unthrottled, this container) | dev | phone off | phone on |
|-|-|-|-|
| ps1 | 69 s | about 46 s | 18 s |
| detailed | 67 s | about 44 s | 37 s |

On detailed the rest is not JS: the page's script takes 6.7 s and its first frame 5.5 s; the other 24 s is the main thread waiting on the
software GPU between the first frames (shader compiles and the first draws), which a phone's GPU does not cost in the same way.

Gates: seek_test OK on both models; still_ab dev against this build with phone off: 0.000% at 22, 30, 46, 55, 60, 72, 80, 90, 100, 110, 118
and 125 s on both models (ps1's jungle stills at 5, 12, 18 and 135 s differ by 0.008-1.3%, and by as much between two copies of dev: the
harness's VHS overlay). No simulation code changed, so clip_check is as dev.

## Batch 2: phone layout, a loading cover, memos of the gullet's clock

### Phone layout (phone mode only: `body.phone`)

What it was (390x844 and 844x390): the control bar covered 40% of a portrait screen and half of a landscape one; in portrait the picture
was a full-height crop of every shot (and 4.7x the pixels of the landscape picture); the end card's CONTINUE / TITLE / NEXT RUN SETUP were
below the fold of a card that could not scroll, under the control bar; buttons were 23 px high.

- **Portrait, film running (`body.phband`):** the picture is a 16:9 band across the top of the screen, the whole frame, nothing cropped. The
  controls, HIDE CONTROLS and REVIEW sit under it; subtitles, the chapter card, the grip meter and the VHS OSD are placed on the band.
  The title screen keeps the full screen.
- **Landscape:** the picture fills the screen and the controls start hidden; SHOW CONTROLS brings them back. Once the button has been
  used it stays as the viewer set it.
- **End card:** CONTINUE / TITLE / NEXT RUN SETUP come before the run report, the card scrolls, and the control bar and the corner buttons
  are off while it shows (the card's buttons are the controls then). No control is removed.
- **Touch:** buttons and selects at least 36 px high (40 on the title and the card), 16 px type in selects (iOS zooms the page on smaller
  ones), bigger slider thumbs and checkboxes, the bar at most 46% of the height and scrolling inside itself.
- **Review mode** opened with the controls hidden still shows its own panel.
- The title's name no longer runs off a 390 px screen when the web fonts do not load.

Hooks outside my files: 17_game (`resize`, `startGame`, `showTitle`, the HIDE CONTROLS click), 15_post `makeTargets` (reads `VIEW`, which
is the window unless the band is on), 01_core (`PHONE`, `VIEW`).

### A loading cover (everyone)

While the script builds the scene the page showed the title in its plain style with dead buttons. Now `#boot` ("SNAPTRAP / LOADING THE
PIT") covers it and the first frame takes it away, however that frame is driven (the display, `__st.tick`, `__st.stepTo`).

### Memos of pure functions of scene time (everyone, pixel-identical; `snaptrap-perf-memo` = `off` for the old path)

In the gullet `herMBase` (her travel down the tube) was asked 6,700 times a frame for 390 distinct times, `gulSq` 6,700 for 400, `gulWave`
2,750 for 96 and `periPinQ` 61 for 25. Each now keeps a direct-mapped table keyed on the exact double asked. A hit on `gulWave` or
`periPinQ` also leaves the shared result objects as a fresh run leaves them.

- `tools/memo_check.js` runs every hit against a fresh computation over the whole film, seeks and both escapes: ps1 13.0 M hits and
  detailed 13.2 M hits, 0 differences.
- Calls into the real functions per frame at 30 s (detailed): `herMBase` 6,695 to about 440, `gulWave` 2,754 to 105.

Interleaved timing (`tools/perf_ab.js`, A = dev v40.90, B = this build, ms per frame, unthrottled, fastest of 3 rounds; repeat runs differ by
about 10%):

| t (s) | ps1 A | ps1 B | | detailed A | detailed B | |
|-|-|-|-|-|-|-|
| 21 | 13.1 | 14.4 | +10% | 22.3 | 22.4 | 0% |
| 26 | 13.6 | 12.3 | -9% | 23.2 | 21.2 | -9% |
| 34 | 13.7 | 11.9 | -13% | 21.2 | 19.2 | -9% |
| 45 | 14.0 | 13.0 | -7% | 24.0 | 23.3 | -3% |
| 55 | 13.9 | 14.4 | +3% | 24.5 | 24.3 | -1% |
| 58 | 14.3 | 13.6 | -5% | 25.9 | 26.3 | +1% |
| 72, 100, 118 (ps1) | 8.9, 8.4, 17.3 | 9.2, 8.3, 17.6 | noise | | | |

So about a tenth off the gullet's frame, and nothing elsewhere. The gullet is still the slow stretch on a phone.

### Load, throttled 4x (phone profile, phone mode on)

| | dev | this build |
|-|-|-|
| ps1 | 270 s | 44 s |
| detailed | 281 s | 59 s |

### Tried and dropped

- **No shadow pass while the sun / moon is at 0 (sealed in the gut).** It halved the gut's draw calls, but it is not exact: three r128's
  Lambert shader multiplies ALL direct light by the shadow mask, so the moon's shadow map darkens her under the gut's own lights even
  with the moon at 0 (detailed, 52-60 s: 0.9-4.3% of pixels changed, all on her). Reverted. It also saved almost no JS time.

### Corrections to the first measurements

- The "6.4 s frame at 140 s" on detailed was the harness: once the film ended the tool kept ticking, and the software GPU's backlog
  blocked the page. ps1 never showed it. The tool now stops at the end of the film. There is no such frame in the film itself.
- The tool's slow-motion figure now counts only real time beyond the 0.2 s the clock can step (the film's own slow motion and hit-stops
  were being counted).

### Gates (this build against dev v40.90, phone off)

- still_ab: ps1 0.000% at 22, 30, 46, 55, 60, 80, 100, 118 and 130 s (and at 22 times from 20 to 130 s for the memo-only build);
  detailed 0.000% at 20, 22, 24, 27, 30, 35, 41, 46, 50, 52, 55, 57, 60, 65, 72, 80, 90, 100, 110, 118, 125 and 130 s.
- clip_check 46-131: the output is the same as dev's line for line (gullet 0 bad steps, tentacles 0 steps through her or the wall;
  the stomach's 5 bad steps, worst -89.2 mm at 99.6 s (an ear), are dev's own).
- seek_test OK on both models.

### Still to do

- The gullet's frame rate (20-60 s): at 4x throttle ps1 holds 13-15 fps and detailed 5-8 fps. The cost is flat across gulPass, the
  sphincter rims, her pose and three.js; no single function is left to cut.
- Touch wording in the prompts; a brightness lift for the darkest shots in phone mode (qa20 #18, #19).

## Batch 3: touch wording, tap target, dark shots (qa20 #18, #19)

- **Touch wording** (phone mode only; `17_game.js`): the title line reads "Tap fast to break free. Tap the ring when the slash
  prompt appears. Drag to look around."; the mash prompt is "TAP! TAP! TAP!", the slash button "SLASH · TAP", skip is
  "SKIP INTRO", and the hide-controls tooltip no longer names the K key. Keys still work.
- **Tap target**: the QTE button is at least 56 px high and 200 px wide in phone mode; the slash label 44 px.
- **Dark shots** (#18): in phone mode the final pass lifts the shadows: `col = mix(col, pow(col, 0.78), 1 - luma)`.
  Black stays black and highlights do not move; the darkest gut shots gain roughly a third in the low mids. Toggle
  `snaptrap-phone-lift` (on | off), a row in Run setup. The line is compiled into the shader only when phone mode is on.
- **Portrait crop** (#12): answered by batch 2's portrait band: the whole 16:9 frame sits at the top of the screen, no centre crop.

Gates: seek_test OK on ps1 and detailed; still_ab phone=off against the batch 2 build 0.000% at 22, 30, 46, 60, 80, 100, 118,
130 s on both models (batch 2 was 0.000% against dev). Phone screenshots in both orientations: no page errors, nothing overflows.

## Batch 4: portrait prompts, compact bar, end card (qa20 #33, #34, #4, #19)

- **#33** In portrait the slash ring is drawn at the centre of the picture band (84 px, so its full sweep stays inside the band) and
  BREAK FREE / CLIMB is one wide tap pad directly under the band (96 px high button, full width), above the other controls.
- **#34** In portrait the bar is one row by default: Pause, Restart, the scrubber, MORE. MORE shows the rest (speed, the toggles,
  chapters, camera) and turns into LESS. Nothing is removed. A toast says once "ROTATE THE PHONE FOR A BIGGER PICTURE".
- **#4** The end card scrolls inside the screen's own height (the limit was a percentage of an auto-sized grid row, so it never
  applied); in landscape its title is smaller and the run report is four columns.
- **#19** In landscape with the controls hidden her line sits at the bottom of the picture, clear of the slash prompt.
  "SLASH · TAP" and "TAP! TAP! TAP!" are batch 3.

Gates: seek_test OK on both models; still_ab phone=off against the batch 3 build 0.000% at 22, 46, 60, 100, 130 s on both models;
phone screenshots at 390x844 and 844x390 (title, setup, play, slash, mash, MORE, review, end card): no page errors, nothing off screen.

In the tree, off by default until gated: `snaptrap-perf-cull` (collar view cull) and `snaptrap-phone-lite` (coarser gullet wall).

## Batch 5: gullet frame rate (collar view cull, lighter gut in phone mode); prompts clear of her lines (qa20 #38, #39)

- **Collar view cull** (everyone, exact; `snaptrap-perf-cull` = off restores the old path; `07d sphUpdate`): a sphincter collar wholly
  outside the lens's view (a 1.6 m ball round its ring against the frustum widened 0.35 m) is not laid out again until it is in view
  or a quarter second old. Before, the throat collar was laid out every frame from 40 to 62 s while almost never in view, and the
  cardia collar from 40 to 130 s while in view about half the time. Proof: 580 frames of continuous playback (44-131 s, detailed,
  every 6th frame, same ticks) against the batch 3 build: none differ; still_ab 0.000%.
- **Lighter gut simulation** (phone mode only; `snaptrap-phone-lite` on | off, a row in Run setup; `07a`): the gullet wall has two
  thirds of the rings and spokes (ps1 48 x 24 a unit length instead of 72 x 32; detailed 64 x 32 instead of 96 x 48). Its CPU passes
  cost by the vertex. Side-by-side stills at phone size (27-60 s): no visible difference. clip_check 46-131 s in phone mode
  (detailed): gullet 0 bad steps, worst 0.4 mm at 51.85 s, the same as with the full wall; the stomach's known ear defect at 99.6 s
  reads -91.9 mm instead of -89.2 mm (bad steps 4 instead of 5).
- **#38 / #39**: in landscape her lines own the bottom 60 px of the picture (the top, when the controls are up); the slash ring is
  96 px and sits 30 px above centre so its sweep and label end above that band; the break-free pad sits at the right edge above it.
  In portrait the pad is full width under the band (batch 4), so the button is no longer cut off.

Frame time, phone profile, 4x CPU throttle, ps1, 20-62 s of film (whole runs, one each):

| build | mean ms | fps | worst second | frames > 50 ms | frames > 100 ms |
|---|---|---|---|---|---|
| phone mode, before | 54.8 | 18.3 | 84.3 ms | 508 of 863 | 11 |
| + collar cull + lighter gut | 42.1 | 23.7 | 64.1 ms | 180 of 1116 | 2 |

Interleaved A/B (perf_ab, unthrottled, ps1, phone mode; before -> after): 22 s 10.7 -> 9.7 ms (-10%), 26 s 10.2 -> 7.9 (-22%),
30 s 9.5 -> 8.2 (-14%), 34 s 10.0 -> 8.1 (-19%), 40 s 9.9 -> 8.1 (-18%), 45 s 10.7 -> 8.2 (-24%), 50 s 11.3 -> 9.4 (-16%),
55 s 10.8 -> 9.7 (-10%), 58 s 12.0 -> 9.7 (-18%).

Tried and dropped: a per-frame cache of the camera's shot list (built several times a frame, about 3 ms of a 4x-throttled frame). It
moved a tracking lens after a seek (still_ab 27% at 60 s): the list's closures carry state a rebuild resets. Removed.

Gates: seek_test OK on ps1 and detailed, phone off and phone forced on; still_ab phone=off against the batch 3 build 0.000% at
22, 30, 46, 55, 60, 80, 100, 118, 130 s (detailed).

## Batch 6: ps1 wall corrected, lighter rims and ropes, portrait composed (qa20 #40)

- **Correction to batch 5's lighter gut on the low-poly set**: 48 rings x 24 spokes let her feet through the wall at 51.65-51.9 s
  (clip_check ps1, phone mode: gullet -3.4 mm, 3 bad steps). The result is sensitive to the grid: 60 x 24 -5.2 mm, 72 x 24 -2.9 mm,
  60 x 28 -22.5 mm (one step), 60 x 32 -14.7 mm (one step); 56 x 32 and 64 x 32 are clean. Now: low-poly 56 x 32 (for 72 x 32),
  detailed 64 x 32 (for 96 x 48). The collar cull alone leaves ps1's clip_check exactly as it was.
- Lighter gut also covers (phone mode only): the sphincter rims' grid and her hull's bands at about two thirds (4 samples a pleat
  at least), and the ropes' constraint passes a tick 6 -> 4 (low-poly), 8 -> 6 (detailed). Stills at 21-59 s: no visible difference.
- **#40**: the portrait band sits in the upper-middle (a fifth of the free height above it, `--pict`), with one row under it (the
  panel's tab, REVIEW, HIDE CONTROLS) and the bar under that; the expanded bar stays inside the screen. The rotate hint comes at 6 s,
  after the act title.

clip_check 46-131 s, phone mode, this build: low-poly: gullet 0 bad steps (worst -0.5 mm; full wall +0.9 mm), stomach only the known
ear defect (6 steps, -37.6 mm; full wall 8 steps, -41.4 mm), tentacles 0 through her, 0 through the wall. Detailed: gullet 0 bad
steps (0.4 mm, as full), stomach the ear defect (4 steps, -91.9 mm; full 5 steps, -89.2 mm), tentacles 0 and 0.

Exactness of what everyone gets (phone off), batch 5 and this build against the batch 3 build: continuous playback 20-131 s, every
6th frame, 740 frames on each model: none differ; still_ab 0.000% on both models; seek_test OK (phone off, and phone forced on, both models).

Timing honesty: batch 5's 23.7 fps (ps1, 4x, 20-62 s) was with the 48 x 24 wall that failed clip_check. A whole run with the rims
and ropes lightened on top of it read 21.7 fps: whole runs differ by 10-15%, so the rims and ropes show no gain a single run can
resolve. The by-section table for this build is still to be measured.

## Batch 7: lighter gut, bolder (phone mode only; parent's ruling: clip rule 5 mm in phone mode)

- **The detailed look on the creature's low-poly grids** (`07_maw.js`: `MAW_LO = LOOK.ps1 || PHONE.lite`): in phone mode's lighter gut
  the detailed models keep her, the world and the materials, and the creature (maw, gullet, stomach, sleeves, fluids, ropes) runs on
  the grids and pass counts the low-poly set already uses. The low-poly stomach needs its pad round her (`STO_PAD = MAW_LO`): without
  it her feet went 349 mm through the stomach wall at 55.5 s (9 steps); with it clip_check reads as the full detailed build does.
- **Ropes at 30 Hz** instead of 60 (the drawn rope is interpolated between ticks either way), per-tick rates restated for the longer
  tick; the constraint passes a tick are back to 6 / 8.
- Tried again and dropped: the shot-list cache kept only within one frame. Still 27% at 60 s: the list is rebuilt after state it reads
  has moved, inside the same frame.

clip_check 46-131 s, phone mode: detailed: gullet 0 bad steps (worst 0.1 mm), stomach only the known ear defect (5 steps, -46.0 mm at
100.35 s; full build 5 steps, -89.2 mm), tentacles 0 / 0. Low-poly: gullet 0 bad steps (-0.5 mm), stomach the ear defect (6 steps,
-37.6 mm), tentacles 0 / 0.

Interleaved A/B (perf_ab, unthrottled, detailed, phone mode; lighter gut off -> on, ms a frame):

| t (s) | 22 | 24 | 30 | 40 | 50 | 55 | 58 | 70 | 90 | 110 | 125 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| off | 22.3 | 21.9 | 18.8 | 19.3 | 26.7 | 23.8 | 26.0 | 14.5 | 14.6 | 19.2 | 27.9 |
| on | 15.5 | 13.8 | 11.4 | 13.6 | 14.5 | 17.9 | 15.8 | 12.2 | 10.5 | 17.6 | 22.1 |
| | -31% | -37% | -39% | -29% | -46% | -25% | -39% | -16% | -28% | -8% | -21% |

Stills, lighter gut on against off, detailed, 13 times from 8 to 125 s at phone size: the same shots; the gullet's folds read a little
flatter at 54 s. Gates: seek_test OK with phone forced on (both models); still_ab phone=off against the batch 3 build 0.000% on both.

## Batch 8: after merging dev (v41.02+): the stomach keeps its own grid under the lighter gut

- On merged dev the lighter gut on the detailed models let her through the low-poly stomach: feet at 60.45-60.7 s (-330 to -359 mm
  by the check) and a shoulder at 104.55-105.0 s (-4.7 to -14.5 mm), 14 steps. The low-poly stomach's fine grid is nearly as large as
  the detailed one (56 x 36 for 64 x 42), so it saved little: the stomach's grid, margins, pad, sleeve, rings and wave constants now
  follow `STO_LO = LOOK.ps1` (the look), not the lighter gut. Detailed, phone mode, clip_check 46-131 s: 0 bad steps anywhere
  (gullet, stomach, lobes, tentacles).
- The "ear defect near 100 s" (-89.2 mm at 99.6 s, 5 steps) was in the dev build this branch started from (v40.90), phone off or on;
  merged dev no longer has it (phone off: 0 steps).
- Low-poly set, 60.45 / 60.65 / 60.7 s: feet read -329 to -356 mm against the stomach wall while 16-32 mm inside the gullet. The same
  three steps with phone off, phone on, lighter gut on or off: it is in dev, not phone mode.
- still_ab at 22 s on the low-poly set differs 1.3-4.7% between two runs of the SAME dev build (and 0.000% at 24 s on): harness noise
  there in merged dev, not a change.

Frame rate by section, phone profile, 4x CPU throttle, whole film, one run each (before = phone mode with the lighter gut and the
collar cull off; after = batch 7; runs differ by 10-15%):

| section (film s) | ps1 before | ps1 after | detailed before | detailed after |
|---|---|---|---|---|
| opening 0-19 | 39.4 fps | 44.8 | 27.6 | 30.3 |
| gulp / throat 19-26 | 13.2 (worst s 137 ms) | 18.9 (82 ms) | 8.6 (164 ms) | 12.4 (107 ms) |
| gullet 26-44 | 17.8 (75) | 20.8 (62) | 11.5 (107) | 15.7 (83) |
| cardia 44-62 | 14.4 (104) | 18.7 (71) | 9.0 (142) | 12.9 (100) |
| stomach 62-100 | 24.6 (88) | 24.0 (94) | 16.4 (140) | 18.5 (92) |
| beats 100-117 | 24.6 (88) | 22.2 (84) | 14.8 (146) | 13.9 (157) |
| 117-122 | 7.8 (162) | 8.6 (137) | 4.6 (254) | 4.4 (335) |
| flood / end 122- | 32.5 (129) | 36.6 (99) | 27.8 (178) | 30.8 (175) |
| whole film | 21.9 | 25.1 | 16.4 | 18.3 |

Not at the target (25 fps mean, no second under 20) in the gut on either model; 117-122 s is the worst stretch by far.

## Batch 9: 117-122 s (phone mode's lighter gut)

What the profile of 117-122 s showed (low-poly set, 4x): costs that are fixed per second of FILM, so a slow frame carries more of
them and gets slower still: the tentacles' steps at 120 Hz with 64 length sweeps each (58 ms of a 235 ms profiled frame), her body
track for the ropes (a whole pose 20 times a film second: 23.5 ms), and the stomach's "heavy trunk" filter, memoised on a 1/60 s grid
where each grid point convolved 18 trunk poses of its own (1080 poses a film second: 15-19 ms).

In phone mode's lighter gut:
- the tentacles step at 60 Hz (damping restated for the longer step), 32 length sweeps;
- her body track for the ropes at 10 Hz;
- the heavy trunk filter on the filter's own 1/30 s grid, each trunk pose made once and shared by its 18 neighbours: 30 poses a film
  second instead of 1080.

Profile, same stretch and conditions, before -> after (ms a profiled frame): whole frame 235 -> 169 (-28%); tentacles 58 -> 33; ropes
30 -> 13 (body track 23.5 -> 8.5); the pose under the sprayers 27.9 -> 11.6; gut pass in all 63 -> 41. What is left there is spread:
render 26, sprayers and spew heads 22, stomach wall pass 16, tentacles 33, her pose and its layers about 22, the shot list 8.6.

clip_check, phone mode: detailed 62-131 s: 0 bad steps (walls); one tentacle step 1.6 mm into her proxy at 124.6 s (inside the 5 mm
rule for phone mode). Low-poly 46-131 s: gullet 0, tentacles 0 / 0, stomach only the known false alarm at 60.45-60.7 s (foot in the
cardia neck). seek_test OK with phone forced on (both models). still_ab phone=off against merged dev 0.000% (detailed, 46-130 s).
Stills of 108-127 s before and after: the same.

Note: the machine these runs are on changed after the pause (load time 46 s for 34 s): absolute fps here are not comparable with
batch 8's table; before/after pairs within a batch are.

## Batch 10: a slow phone is remembered and given the low-poly models

- When the detailed models hold under 16 fps in the gut (after 22 s) in phone mode, once: `snaptrap-phone-fast` = ps1 is stored and a
  line appears for 12 s: "RUNNING SLOW · TAP FOR THE FASTER PS1 MODELS NOW (RELOADS) · NEXT TIME THEY LOAD BY THEMSELVES". Nothing is
  switched under the viewer (the models are built at load: a switch is a reload, 10-40 s on such a phone, and the film would need a
  new tap to start its sound); the film plays on. The next load uses the low-poly models and their style.
- The viewer's own choice always wins: Run setup / the Models button write `snaptrap-models`, and then nothing is stored or switched
  (the line still offers the reload). `snaptrap-phone-automodels` = off (a row in Run setup) turns the remembering off.
- Tested end to end (phone profile, 6x throttle): first load detailed, line shown, stored; second load ps1 models and style.
- Not built: dynamic resolution. The picture is already drawn at pixel ratio 1 into a 320-550 px wide target and scaled up; the
  frame's cost on a slow phone is the simulation on the CPU, which a smaller picture does not touch.

Gates: seek_test OK both models; still_ab phone=off against merged dev 0.000% with no models stored (the default path) and on ps1.

## Batch 11: the landscape end card on a short screen

Two columns in phone landscape: the title, the countdown and the buttons on the left, the run report whole beside them on the right
(it was under them and ran off the bottom); the billing and the rating under both, reached by scrolling the card. Checked at 844x390
and 667x375: the report's box is wholly on screen (y 75-263 and 111-299). CSS only, body.phone.

## Batch 12: the tentacles cost by the rendered frame, not by the film second (phone mode's lighter gut)

The tentacles take ONE step a rendered frame, as long as the frame's own film time (two or more only over 1/15 s; never over 1/15 s a
step), instead of a fixed number a film second (120 Hz, then 60 in batch 9): at 10 fps that was 9, then 4-5, steps a frame, each with
its length sweeps. Damping is per second (damp0 ^ (120 h)), the carried velocity is scaled by the ratio of this step to the last
(Verlet with a varying step), the per-step lay speed is scaled with the step.

clip_check 62-131 s, phone mode (its 0.05 s steps are single 0.05 s tentacle steps, the hard case): detailed and low-poly both 0 steps
through her (worst 1.5 mm clear... as before) and 0 through the wall. Stills of 108-127 s played at 10 fps (100 ms ticks), before
and after: the same poses. seek_test OK (phone forced on); still_ab phone=off against merged dev 0.000%.

In the tree, off by default until its playback proof has run: `snaptrap-perf-shots` = on: the camera's shot list built once a frame
(the earlier attempts failed only because the frame counter was bumped after the frame's first use of the list).

## Batch 13: the vines cost by the rendered frame too (phone mode's lighter gut)

The vines of the opening (0-25 s) stepped 120 times a film second whatever the frame rate: 8 steps a frame at 15 fps, each with its
12 constraint sweeps on every vine. In phone mode's lighter gut they take as many steps as the frame's film time needs at 1/30 s a
step at most (2 at 15 fps, 1 at 30), damping per second, carried velocity scaled by the ratio of this step to the last. The settle
at a cut or a seek stays at 1/120 s. Off: 120 Hz as before.

Stills at 9, 12, 13.5, 15, 17, 19, 21, 23 s played at 15 fps, before and after: the same vines in the same places. seek_test OK both
models (phone forced on); still_ab phone=off against merged dev 0.000% at 10, 15, 20, 24, 60 s.

## Batch 14: the camera's shot list stops asking for her pose four times a frame (everyone, pixel-identical)

The shot list asked for her whole pose at one fixed time (70.49 s, where the section shot starts) on every build of the list, and the
list was built four times a frame: four of a frame's five poses, all film long. Now the hips at that time are kept per time and escape,
and the list is built once a frame (the frame counter is bumped at the very top of the frame; the two earlier attempts bumped it after
the frame's first use of the list). `snaptrap-perf-shots` = off: as before.

Proof: playback at fixed ticks 2-131 s, cache on against off, 860 frames a model: 0 differ on both. seek_test OK both models;
still_ab against merged dev 0.000% at 30, 60, 70.5, 72, 118 s.

## Whole-film table after batch 14 and the dev merge (4x CPU, phone profile, run alone on the machine)

Before = phone mode with the lighter gut, the collar cull and the shot cache off; after = all on. This container is slower than the
one the earlier tables were made on (those are not comparable). fps, and seconds under 20 fps / seconds in the section.

| section | low-poly before | after | detailed before | after |
|---|---|---|---|---|
| opening 0-19 | 27.2 (2/19) | 29.3 (0/19) | 14.7 (19/19) | 18.6 (11/19) |
| gulp/throat 19-26 | 19.3 (5/7) | 23.3 (2/7) | 11.6 (7/7) | 14.1 (7/7) |
| gullet 26-44 | 10.9 (18/18) | 14.1 (18/18) | 5.3 | 9.4 |
| cardia 44-62 | 12.3 (18/18) | 13.4 (18/18) | 5.0 | 7.4 |
| stomach 62-100 | 15.1 (34/38) | 16.4 (32/38) | 8.4 | 10.1 |
| beats 100-117 | 16.7 (14/17) | 17.3 (14/17) | 9.1 | 11.0 |
| 117-122 | 16.3 (5/5) | 14.3 (5/5) | 7.0 | 8.0 |
| flood/end 122- | 23.1 (12/28) | 22.8 (12/28) | 12.1 | 13.0 |
| whole film | 17.2 | 18.6 | 9.4 | 11.7 |

The target (low-poly 25 mean, no second under 20) is not met anywhere in the gut on this machine. Single runs vary by 10-15%: the
117-122 and flood rows are inside that.

## Batch 15: profile of the gut, and a coarser gullet wall for the low-poly models (`snaptrap-phone-lod`)

Profile, low-poly, phone mode, 4x, self ms per frame (frame's script about 84 ms): 26-44 s: gsqFineSD 4.6, gulPass 4.4,
updateMatrixWorld 4.3, bodySD 2.3, psUpdate 2.3, gsqRing 1.5, gulwFold 1.5, sbAdvance 1.4, gulLobeAt 1.3, frameBody 1.2, gsqFitBuild
1.2, multiplyMatrices 1.1, fleshStep 1.0, gulFleshSmooth 1.0, three It 0.9. 44-62 s: gulPass 5.4, gsqFineSD 5.4, updateMatrixWorld
4.0, bodySD 2.7, psUpdate 2.5, bodyPushOut 1.8, sbAdvance 1.6, gulwFold 1.5, gulLobeAt 1.5, gsqRing 1.4, toArray 1.3, sbDespikeGrid
1.2, multiplyMatrices 1.2, fleshStep 1.2, frameBody 1.1. The profile is flat: the wall pass inclusive is 21 of 84 ms, render 17.

The gullet wall 48 x 24 (for 56 x 32) on the low-poly models in phone mode's lighter gut: the fine pass, her clamp and the despike
run on it in the same frame. clip_check 24-70 s against the build before: the same steps (the cardia-neck false alarm and dev's braid
probe; no new ones). Stills at 28-58 s: the wall reads round, the same shapes. The detailed models keep 56 x 32: at 48 x 24 her feet
went up to 22 mm through at 29.9-30.2 s. seek_test OK; phone off against dev 0.000%; detailed phone mode identical to before.

## Batch 16: hidden objects out of the matrix pass, hair in longer steps, the phone's own fps on its end card

- Everyone, pixel-identical (`snaptrap-perf-hidden` = off for the old path): the scene's matrix pass (twice a frame over ~800 objects)
  passes over a hidden object and all under it (the jungle while she is in the gut, and the reverse) and catches it up, forced, when
  it is next met shown. A call on an object itself is never passed over. Measured per frame at 32 s: 2 scene walks of 796 objects, 7
  walks of her 107, 460 single-object world updates. Proof: playback 2-131 s, on against off, 860 frames a model: 0 differ on both.
- Phone mode's lighter gut (`snaptrap-phone-hair`, a Run setup row): her hair, braid and tail step 1/30 s at most (1-3 steps a frame)
  for 1/120 s (9 a frame at 13 fps), damping per second, carried velocity scaled by the step ratio. clip_check 24-131 s low-poly,
  before -> after: braid and tail probe steps 82 -> 57 (those probes fail on dev too); tentacles unchanged. Stills at 10 fps at 7, 12,
  28, 34, 51, 70, 76, 104 s (detailed): the same.
- Phone mode: the run report on the end card has two more rows: "Playback fps" (mean by part: open 0-24, gullet 24-62, stomach
  62-122, end) and "Slowest second" (fps, film time, which models), from frame times gathered while playing. `window.__st.fps()`.

Gates: seek_test OK both models (phone forced on); still_ab phone=off against dev 0.000% at 10, 30, 60, 100, 118 s.

## After batch 16: render breakdown, a lite preset tried, the every-other-frame wall weighed (nothing built)

- Render (low-poly, phone mode): one scene pass into the small target, an overlay pass of 0-1 draws, the post quad. Shadows are off in
  this mode (shadowMap.enabled false), so there is no second pass to drop. 85-137 draws a frame, of which her character is ~44 (27
  Phong + 9 Lambert skinned parts on one 88-bone skeleton, ~8 rigid): different materials, not mergeable without rebuilding her.
  The scene render alone, 4x: 6-11 ms (23 ms at 52 s); the rest of the ~17 ms is uploads of the frame's rewritten geometry.
- A "lite" preset of existing toggles (gullet squash off, classic sphincters, gullet spray, gear wear and round-21 spew fluid off),
  whole film, low-poly, 4x: no gain (gullet 18.0 -> 17.5, cardia 18.0 -> 17.9, stomach 20.2 -> 17.3, beats 21.3 -> 14.3). Singly, on
  26-62 s, each of squash off / "bold" gullet / classic sphincters measured +15-25% against a baseline that itself moved 12.0-14.0
  between runs. The older paths are not cheaper; no tier was built from them.
- The wall pass every other frame: the pass is a loop over rings; about half its cost (her fine-body distance, the ray exits, her
  clamp) is in the rings that touch her, which must run every frame or she clips; the other half is spread over all rings at ~0.1 ms
  a ring. Halving only the far rings is worth at most ~4 ms of an ~80 ms frame and adds a seam where fresh rings meet stale ones.
- The bench moves with the container: after the last restart the same build measures gullet 18.0 / cardia 18.0 / stomach 20.2 /
  whole film 21.7 (low-poly, 4x), against 14.1 / 13.4 / 16.4 / 18.6 before it. The phone's own end-card rows are the measure to trust.

## Batch 17: EXPERIMENT, off by default: the gut pass on every other rendered frame (`snaptrap-phone-half` = on)

Phone mode only, a Run setup row ("half-rate simulation (experimental)"). While playing, the whole gut pass (walls, tentacles, ropes)
runs on every other rendered frame; her pose and the camera run every frame; on the frames between, last frame's buffers stand (no
interpolation), so she is drawn against a wall one frame old. Never across a seek, an escape, or a gap over 0.12 s of film.

Bench, low-poly, 4x, interleaved off/off/on/on: gullet 26-44 s 15.1, 16.9 -> 18.1, 19.0 (+16%); cardia 44-62 s 13.6, 16.0 -> 18.8,
20.6 (+33%); stomach 62-100 s 16.2, 18.0 -> 19.1, 25.9 (+32%). (A first bench was void: the skip did not fire under the bench's clock.)
Stills taken ON skipped frames after 70 ms ticks at 32-110 s, against the same frames with it off: no gap or cut-through seen. Not
checked: motion at real speed (a one-frame-old wall can swim against her in motion, which stills do not show), and clip_check, whose
own stepping never skips. Off: the path is the old one (seek_test OK; phone off against dev 0.000%).

qa20's test of the experiment (every frame, on against off): the inner wall was 25-45% darker on each skipped frame in every shot from
inside the tube. Cause: the lens light is reset to its base before the gut pass on every frame and the gut pass raises it; on a
skipped frame it stayed at its base (0.30 for 0.57). Fix: the lights the gut pass changes keep what it last gave them on skipped
frames (intensity, colour, visibility, place). Compared again frame by frame, on against off: the light 0.54 / 0.57, no other value
of a light or a material differs but the remains' tint, a frame old.
