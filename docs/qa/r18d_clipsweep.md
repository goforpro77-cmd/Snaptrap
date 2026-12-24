# Round 18d batch 1 (acid18): clipping sweep of the stomach, 61–90 s, mix, both models

## Method
`tools/spew_clip_sweep.page.js` (with `tools/page_eval.js`) steps the film every 0.05 s, which is every 2 film frames at the 0.025 s/frame
pace, from 56 s for warm-up, and records what the film lens can see interpenetrating. Every event is checked to be on screen.
Episodes are ranked by on-screen depth in pixels × duration (`tools/spew_clip_rank.py`).

- **Covered:**
  - stalks through her (the body proxy), through each other, through the tentacles, or near the lens;
  - heads and streams inside her;
  - tentacles through her.
- **Not covered:**
  - **Tentacles and her limbs against the walls.** These are measured by clip_check: her against the stomach wall at worst 0.0 mm; tentacles clean except for one L2 step at 73.75.
  - **"stalk-wall".** It uses 12c's wall estimate, which over-reports here, so those episodes were checked by eye.
- **Not visible:** occlusion is not modelled. A head deep inside her head is counted even where her head hides it.

## Ranked list (before; detailed; 61–90 s, without "stalk-wall"; crops: docs/img/r18d/sweep_top12_before.jpg)
| # | what | when | depth | on screen |
|---|---|---|---|---|
| 1 | S1 and S2 stalks through each other | 74.25–75.80 | 164 mm | 200 px |
| 2 | S2 stalk into her head/face ("The surface closes") | 74.10–75.90 | 147 mm | 192 px |
| 3 | S3 stalk into her chest/arm ("At the surface") | 73.85–75.55 | 168 mm | 187 px |
| 4 | S1 stalk into her face | 73.65–75.80 | 158 mm | 163 px |
| 5 | S1 / S3 heads inside her head ("Spat back (her face)"; mostly hidden by her head) | 72.05–73.25 | 123 mm | 150 px |
| 6 | S1 stalk into her head | 72.10–73.00 | 125 mm | 146 px |
| 7 | S2 head into her | 74.65–76.00 | 127 mm | 136 px |
| 8 | S1 stream through her | 72.05–72.70 | 113 mm | 119 px |
| 9 | S2 stream through her | 74.30–75.30 | 125 mm | 98 px |
| 10 | S1 stalk through tentacle W | 74.00–74.45 | 86 mm | 87 px |

These also came from looking at the frames:
- **Camera outside the stomach wall** for 2 frames (74.45, 74.475) at the cut into "At the surface (her face)": blue sky behind the wall.
  Classic has it for 1 frame. It comes from continuous playback: the clenched wall does not part in time for the lens's jump.
- **The lens inside a stalk** at 74.5 (the frame after).

ps1 has the same pattern and depths (S2 stalk into her 158 mm at 75.40, etc.).

## Fixes (mix only; classic still_ab vs v40.13 0.000% at 30, 61.9, 65.8, 69, 72, 73, 74, 76)
1. **Off her and off each other** (12dz `spwKeepOff`):
   - each stalk's path is pushed out of her body proxy to its radius + 12 mm, and its last 3 rings to the head's size;
   - it is also pushed off the stalks already placed this frame;
   - the push is smoothed along the path, and the root stays in the wall.
   (Rows 1–7.)
2. **Lens start for "At the surface (her face)"** (14_camera): `lerp(her, 0.42)` instead of 0.3 under mix, inside the clenched wall. The
   out-of-the-wall frames are gone in continuous playback.

## After (71.5–76.5, event counts = frames × spewer, and worst depth)
| | head in her | stalk in her | stalk through stalk | stalk through tentacle | stream through her |
|---|---|---|---|---|---|
| detailed before | 202 / 131 mm | 154 / 204 mm | 122 / 187 mm | 83 / 128 mm | 77 / 125 mm |
| detailed after | 66 / 117 mm | 73 / 134 mm | 60 / 130 mm | 144 / 122 mm | 67 / 99 mm |
| ps1 before | 207 / 143 mm | 149 / 205 mm | 126 / 170 mm | 60 / 117 mm | 82 / 139 mm |
| ps1 after | 90 / 123 mm | 79 / 129 mm | 63 / 96 mm | 84 / 108 mm | 76 / 130 mm |

Clip: `docs/img/r18d/clip_batch1_before_after.mp4` (71.9–76.0, 30 fps, before left, after right; continuous playback).

## Not fixed yet / side effects (for steering)
- **Stalks crowd the lens in "At the surface".** Pushed off her, the stalks bunch up between her and the lens, so most of her is hidden
  behind stalks (74.5–75.3). The stalks lunge at her in this beat in the original design; they would need to draw back or come in
  from the sides here.
- **Stalks through tentacles went up** (83 → 144 events): stalks pushed off her run into the tentacles round her. A stalk-vs-tentacle
  push needs the tentacle sim to know about the stalks (12c), or stalks to keep off the tentacles' last positions.
- **Some deep cases remain** (up to 12–13 cm) where a stalk is pinned between her and a wall or tentacle and can't get out.
- **Streams still pass through her.** They aim at a point on her and carry on 10 cm into her; they should stop at her surface.
- **The tentacle L2 wall step at 73.75** (clip_check, detailed) is not addressed in this batch.

# Batch 2 (the user: "lunge, then draw back" in "At the surface (her face)"; streams stop at her surface), mix only
- **Strike, then recoil** (12dz `spwRecoil`, keyed to that shot's start `T_SURF = tsto(T_FLOOD, 0.65) + 1.6`, the same expression as
  14_camera's):
  - the stalks strike in at the cut, with their reach ×1.12 (spwKeepOff still holds them off her);
  - they recoil smoothly to half their reach over 0.38 s (T_SURF + 0.12 to + 0.5);
  - they come back over 0.55 s into "The surface closes";
  - the path is scaled about its root, so each stalk draws back into the wall it grew from.

  Her face is clear from about 74.9 to the cut at 75.33.
- **Streams stop at her surface** (12dz `spwGushH`): the stream's surface ends at the first ring that reaches her, as drawn, whip
  included. Ending the surface there, instead of collapsing the rest to a point, leaves no hidden geometry inside her.
- **Heads keep further off her** (spwKeepOff): the last 5 rings are held off her at up to the head's size (0.15 × the head scale).

Sweep, detailed, 71.5–76.5 (events / worst depth):
| | head in her | stalk in her | stalk through stalk | stalk through tentacle | stream through her |
|---|---|---|---|---|---|
| v40.15 | 202 / 131 mm | 154 / 204 mm | 122 / 187 mm | 83 / 128 mm | 77 / 125 mm |
| batch 1 | 66 / 117 mm | 73 / 134 mm | 60 / 130 mm | 144 / 122 mm | 67 / 99 mm |
| batch 2 | 7 / 73 mm | 58 / 134 mm | 55 / 130 mm | 121 / 122 mm | 43 / 122 mm (one frame; mostly < 50 mm) |

Gates:
- seek_test (mix): OK on detailed and on ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1) and on classic.
- Classic vs v40.13 still_ab (72, 73, 73.4, 74): 0.000% on both models.

Clip: `docs/img/r18d/clip_batch2_before_after.mp4` (73.5–76.5, 30 fps; v40.15 on the left, batches 1 + 2 on the right).

# Batch 3 (on v40.18: the big stomach, and +1.75 s from the cardia side shot), mix only
- **Sight line in "The surface closes (from above)"** (77.10–78.45; times from 14_camera's own expressions, `T_CLS0` / `T_CLS1`):
  - the stalks keep off the line from the lens to her head, to their radius + 9 cm;
  - this is eased off over the last 0.25 s before "Under";
  - before, a fat stalk crossed the centre of frame over her face at 77.6–78.1; after, her face stays visible, with the stalks bent to
    either side.
- **Stalk vs tentacle**: spwKeepOff now also pushes each stalk off the tentacles' rings as they are this frame (12c runs in gutAnim,
  before sprayFrame, so this stays pure in t). The last two of its 5 passes push off her body only, so her body wins where a
  tentacle or the sight line would push a stalk back into her.

Sweep under big, detailed, 72.5–79 (events / worst depth):
| | head in her | stalk in her | stalk through stalk | stalk through tentacle | stream through her |
|---|---|---|---|---|---|
| v40.18 | 18 / 122 mm | 65 / 148 mm | 61 / 134 mm | 102 / 143 mm | 48 / 107 mm |
| batch 3 | 13 / 123 mm | 37 / 112 mm | 75 / 134 mm | 35 / 112 mm | 51 / 123 mm |

Gates:
- seek_test (mix): OK on detailed and on ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1) and on classic.
- Classic spewhead, this build vs v40.18 (74, 76.5, 77.6, 78): 0.000% on both models.

Clip: `docs/img/r18d/clip_batch3_before_after.mp4` (75.7–78.45, 30 fps; v40.18 on the left, batch 3 on the right).

# Batch 4 (on v40.21): she reads whole in "The surface closes"; stalk-through-stalk back down. Mix only
- **A cone, not a line**: the stalks keep off a cone from the lens to her upper body, aimed at her neck + 5 cm. The cone's radius grows
  from 6 cm at the lens to 34 cm at her, plus each stalk's radius.
- **Pushed to one side**: v40.21 pushed each ring straight out from the line. Neighbouring rings could go to opposite sides, and the
  stretch of tube between them then crossed the line. That was the fat stalk at 77.8–78.05 (S3). Now each stalk is pushed only to the
  side its root is on, and the midpoints between rings are tested as well as the rings.
- **A final pass**: `spwConeFinal` runs after the lens clearance, so nothing later in the frame can push a stalk back into the cone.
- **The head as drawn**: after placing the head, rays from the lens to her head, neck, crown, chest and both shoulders are cast against
  it. If one hits, the last rows are bent away and the head is placed again (up to 3 times, and only in this shot).
- **S4 draws up into the roof** (`spwConeAway`) while its root is in the cone. It uses the same draw-up it already uses to clear S1's
  lens, and is smooth in time and in the root's clearance.
- **Stalk through stalk**: each stalk's stored path is now recorded after the lens clearance, as drawn, so later stalks avoid the real
  path. The last two keep-off passes push off her body and off the other stalks.
- **Sweep tool**: the stalk-vs-stalk test now skips the first 3 rows of each stalk (roots buried in the wall), as the other tests already
  did.

Sweep under big, detailed, 72.5–79, with the fixed tool (events / worst depth):
| | head in her | stalk in her | stalk through stalk | stalk through tentacle | stream through her |
|---|---|---|---|---|---|
| v40.18 | 18 / 122 mm | 65 / 148 mm | 21 / 78 mm | 102 / 143 mm | 48 / 107 mm |
| v40.21 | 12 / 124 mm | 38 / 141 mm | 42 / 109 mm | 38 / 102 mm | 49 / 116 mm |
| batch 4 | 12 / 124 mm | 43 / 141 mm | 19 / 54 mm | 37 / 102 mm | 49 / 116 mm |

Rays from the lens to her head, neck and both shoulders (film mode) at 77.7, 77.85 and 78.0 reach her with no stalk in front.

Gates:
- seek_test (mix): OK on detailed and on ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1) and on classic.
- Classic spewhead vs v40.21 (74, 76.5, 77.6, 78): 0.000% on both models.

Clip: `docs/img/r18d/clip_batch4_before_after.mp4` (76.6–78.45, 30 fps; v40.21 on the left, batch 4 on the right).

# Batch 5 (the user: "the acid looks bad and you don't get to see the everters well"). Mix only (the everter shot also under "everter")
## The everter close-up: "The everter (close)", 70.48–72.23
- **New time, so nothing else gets shorter:** `SPRAY_X` goes 6.5 → 8.25 under `SPW_EVC` (heads "mix" or "everter"; 01_core). The new
  shot starts at the old cut into "The walls close in" (`T_EVC = T_CLENCH − 1.77`). "It hangs over her (side)" keeps all its 1.43 s, and
  every time from "The walls close in" on is 1.75 s later under mix.
- **S1 gets its own gush there** (12dz): wind-up from T_EVC + 0.1, gush from T_EVC + 0.9 for 0.7 s, onto her head. The lips roll out
  and the ribbed proboscis everts and writhes, then the throat pushes and the gush runs down onto her.
- **The lens** (14_camera `everterLens`): side-on to S1's head, about 0.66 m off its base and a little ahead of it, aimed between its
  head and hers. S1 fills the upper left; she is lower right, about 1 m off; there is a slow push in.
- **The others keep clear:** the sight-cone keep-off from batch 4 is aimed at S1's head in this shot, for every spewer but S1
  (`spwConeAim`). S4 draws up into the roof if its root is in that cone.
- **The film model's detail:** at this distance the sheath's wrinkles and gloss and the proboscis's ribs read in the film's light. No
  model change was needed.
## The acid: the concept page's fluid (thick, glossy, bile amber), mix only
- **Pool** (12d2 `BS_AMBER`): a bile-amber body whose thickness varies in slow drifting pools, a broken glossy glint, the red chamber in
  its fresnel, and a soft amber meniscus. The bubble specks, scum flecks and olive foam are gone.
- **Her coat** (08_character `SPR_COAT` / `SPR_GLOSS`, 12dz `uSprC`): amber instead of olive, and no sparkle dots.
- **Runs on her** (12dz `sprHerRuns`): 4 instead of 6, 1.9× wider, with clumps and necks and a fat drop gathering at each head. Thin
  runs read as hair.
- **Tentacle sap** (12c `tnSap`): amber points instead of lime.
- The streams themselves were already the concept page's recipe (12dy acidTube).

Gates:
- seek_test (mix): OK on detailed and on ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Classic vs v40.21 (64, 67, 70.5, 72, 74, 77.6): 0.000% on both models.
- The clip sweep was not re-run for this batch.

Edits outside 12dz: 01_core (`SPW_EVC`, `SPRAY_X`), 14_camera (the shot and its lens), 12d2 (the pool under `BS_AMBER`),
08_character (her coat under `SPW_AMBER`), 12c (the sap's colour under `SPW_AMBER`).

Clip: `docs/img/r18d/clip_batch5_before_after.mp4`: the whole spewer stretch, 63.3–80.35, real speed, 30 fps. v40.21 is on the left,
aligned by scene time; during the new shot the left side holds its last frame.

# Batch 6 (the parent's review of v40.26). Mix only
- **Runs on her read as straps:** her runs now draw in their own material, `acidFilm` (12dy): see-through where they face the lens, fading
  to soft edges, still glossy. They are thinner (×0.75), shorter, a film from the hit that fattens to a drop at the tip (12dz `sprHerRuns`,
  `sprEmitFilm`, a pool of 12).
- **The everter's detail:** the proboscis (12dy FLESH_COLOR, region 4) gets ring ribs in the shader (dark grooves, pale glossy crests),
  stronger veins, a wetter sheen and 1.8× the bump. The geometric ribs are deeper (0.3 → 0.45), and the rolled lip carries a ring of
  papillae (small points round the rim).
- **Its framing:** the lens sits further off (0.66 → 0.9 m) and is aimed nearer the head, so the whole bulb and the everting lip stay in
  frame, with her below. The stalk still runs out of the top.
- **The white glow blob (68.8–71.6):** it was 12dz's `sprSteam`, soft additive puffs off where a gush lands. It is off under mix.

Gates:
- seek_test (mix): OK on detailed and on ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1) and on classic.
- Classic vs v40.26 at 64, 67, 70.5, 72, 74 and 77.6: 0.000% on both models.

Edits outside 12dz: 12dy (`acidFilm`, the proboscis shader and geometry; 12dy is built only for the non-classic heads) and 14_camera
(the lens of "The everter (close)").

Clip: `docs/img/r18d/clip_batch6_before_after.mp4`: 63.3–80.35, real speed, v40.26 on the left. No timing change.

# Batch 7 (the user: "too much tentacle spazzing around her"; "do the spewers not look a bit worse than your preview?"). Mix only, two toggles
- **Toggles:** `snaptrap-spwcalm=off` and `snaptrap-spwlit=off` (localStorage) each bring back v40.35's version of their items. With both
  off, mix is pixel-identical to v40.35 (64, 67, 70.9, 72.6, 74, 76.5 and 78.2; detailed and ps1). Classic is identical too.
## 1. Calm stalks (`SPW_CALM`)
- **Measured first** (scratchpad `motion.js`: film mode, per stalk, its rows at s = 0.5, 0.75 and 1). Direction flips per second count
  successive velocities more than 90° apart, both above 3 cm/s; acceleration is real-time m/s².
- **Cause:** the raw path was smooth (1–8 cm a frame), but the drawn one jumped 20–200 cm, and in places metres. spwKeepOff summed every
  push from every tentacle ring and from every row of the stalks already placed, five passes over, so it could push a stalk metres. Where
  the lunge drove a stalk into her, the push-out side flipped on a tick's difference. Her pose also snaps 15 cm in one frame at 72.65,
  in her animation, not 12dz.
- **Fixes:**
  - `spwReach`: before the keep-off, the stalk's reach is cut (the path scaled about its root, the tip most) to the longest that keeps
    every row clear of her and of the sight cone. That reach is eased (in over 0.06 s, out over 0.3 s).
  - `spwEase`: the keep-off's push is eased per row (in over 0.07 s, out over 0.3 s). A body-only check after it keeps her body winning.
  - The keep-off moves a row at most 5 cm a pass.
  - `spwVEase`: the stalk's aim at her and its hang point follow her eased (0.12 s).
  - The idle sway runs on a slower clock (×0.55) and is 25% smaller; the lunge and its draw-back keep their times.
  - The eased states are kept per distinct time, so drawing one time twice gives the same frame; a seek resets them.
## 2. Her face kept clear ("At the surface (her face)", 77.94–78.85)
- The sight cone from batch 4 is now aimed at her face over this shot too, and S4 draws up if its root is in that cone. The reach cut
  stops the lunge short of the cone, rather than having it pushed out to one side.
## 3. The heads lit (`SPW_LIT`), like the concept's stomach-lit mode
- **Key:** a warm point light (`spwKeyL`, 2.6, 1.7 m) on the lens side of the head nearest the middle of the frame.
- **Wall:** a dim warm light (`spwWallL`, 2.6, 1.6 m) placed against the chamber wall behind that head, seen past it from the lens.
- **Rim:** the flesh rim is ×2.2 (12dy `uRimK`).
- **Framing:** "The everter (close)" is framed from what must be in it: the whole bulb (stalk end to lip, plus its girth) and her head
  and shoulders. The lens distance comes from the field of view, with a slow 6% push in.
- The wall's own texture is dark, so the wall reads only a little lighter. Making it lighter still would mean the wall material (07a /
  12a), which isn't mine.
## 4. Cost
- spwKeepOff gets bounding-box rejects for each tentacle's rings and each placed stalk's path, and an axis test before each square root.
  The output is identical (0.000%), and frames are 11–16% cheaper than without them.
- Against v40.35 (perf_ab, detailed), the frame is −5% at 72, −10% at 76 and 0% at 78, with the two lights and the reach step included.
## Results (scratchpad motion.js; worst stalk per shot; v40.35 → batch 7)

At 30 fps:

| Shot | Flips/s | p95 accel (m/s²) |
|---|---|---|
| The walls close in | 1.38 → 0.00 | 434 → 52 |
| Spat back (wide) | 7.18 → 1.83 | 1291 → 69 |
| The acid rises | 11.90 → 3.65 | 2080 → 114 |
| At the surface (her face) | 11.94 → 4.17 | 2881 → 182 |

At 60 fps:

| Shot | Flips/s | p95 accel (m/s²) |
|---|---|---|
| The walls close in | 1.02 → 0.34 | 107 → 44 |
| Spat back (wide) | 8.17 → 1.55 | 2777 → 68 |
| The acid rises | 18.90 → 4.25 | 7638 → 231 |
| At the surface (her face) | 16.67 → 4.17 | 5681 → 408 |

- "Under (section)": no spewer stalk is on there; its motion is 12c's tentacles.
- **Determinism:** in the face beat, a run started 4 ms later differs per stalk by up to 52 / 102 / 436 cm before, and 4.8 / 12.3 /
  25.2 cm after.

Gates:
- seek_test (mix): OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Mix with both toggles off vs v40.35: 0.000% on both models (7 times).
- Classic vs v40.35: 0.000% on both models.

Clip: `docs/img/r18d/clip_batch7_before_after.mp4`: 63.3–83.2, real speed, v40.35 on the left.

Edits outside 12dz: 12dy (`uRimK`) and 14_camera (the everter lens, under `SPW_LIT`).

## Batch 8: no floating dots; the spewer heads whole in frame

Mix only, behind toggles. `snaptrap-nodots=off` brings back v40.41's drops, and `snaptrap-spwlit=off` (batch 7's toggle) brings back the
lenses. Classic is untouched.

**(a) Floating dots.**
- **60.52 "The stab":** the gold column was 12c's tentacle sap. Each drop lived 0.75 s of scene time, which the stab's slow motion
  stretched to 2.5 s on screen. Each drop now dies after 0.5 s on screen (`dropAge`, which counts the drop's own life through any
  change of speed), on reaching the acid, or on reaching her.
- **74.4 "Spat back (wide)":** the gold specks were 12d's spit-back gush. Drops that reached the acid were parked on its surface until
  they faded, up to 1.5 s. They now die on landing or on reaching her, and fade out by 0.5 s on screen.
- **74.4 / 79.59, pale dots:** these were 12a's pool fizz, 90 fixed points that bob on the surface round her and never fly. It is off
  under mix.
- **12dz's own drops:** capped at 0.5 s on screen (`dropLife`).

Longest life of any one drop on screen (real seconds), v40.41 → batch 8:

| Window | Sap (12c) | Gush (12d) | Fizz (12a) |
|---|---|---|---|
| 60.2–61.6 | 2.47 → 0.57 | — | — |
| 73.42–75.2 | — | 1.50 → 0.50 | 2.40 (still for up to 0.97) → off |
| 78.85–80.2 | — | — | 1.80 (still for up to 0.60) → off |

**(b) Heads in frame and lit.** `spwFit` (14_camera) runs after the shot's lens, and after `faceClear`, in "It uncoils over her", "The
first gush" and "It hangs over her (side)":
- It tilts the aim up until every spewer head across the frame's width is inside the picture. A head here means its swollen stalk end,
  the bulb, its mouth, and a 7 cm pad for the bulb's width. The film's bars hide 9% of the frame at the top and at the bottom, so the
  fit uses 0.7 of the half-height.
- It tilts only as far as her head and chest stay in frame, and pulls back up to 1 m for whatever the tilt can't fit.

The lighting is batch 7's key, wall and rim lights, which are not in v40.41. They are what turns 64.25's dark dumbbell into a lit head.

Clip: `docs/img/r18d/clip_batch8_before_after.mp4`. Real speed, v40.41 on the left, in six parts: 60.2–61.3, 63.4–64.9, 66.7–67.3,
69.05–70.4, 73.42–75.2 and 78.85–80.2.

Gates:
- seek_test (mix): OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Mix with all three toggles off vs v40.41: 0.000% on both models (8 times).
- Classic vs v40.41: 0.000% on both models (8 times).

Edits outside 12dz, all gated by `SPW_NODOTS` (mix and the toggle) or `SPW_LIT`:
- 01_core: `SPW_NODOTS`, `dropLife`, `dropAge` / `dropOld`.
- 12c_tentacles: the sap's life and contact tests.
- 12d_gut_fluids: the gush's life, contact tests and fade.
- 12a_gut_anim: `bubbles.visible`.
- 14_camera: `spwFit`, `SPW_FIT`, `fcShot`.

## Batch 9: the wall behind the lit head; the everter's spit; the face beat

Mix only, under `SPW_LIT` (`snaptrap-spwlit=off` brings back v40.50). Classic is untouched.

**(1) The wall behind the lit head.** A soft warm glow lights the stomach wall round the point behind the lit head, seen past it from
the lens, so the bulb reads dark against a lighter patch.
- It is 07a's `stomachMat`, chained onto its own hooks (07_maw's `chainShader`: fleshify, then PS1's snap) from 12dz, with its own
  program key. 07a's source is unchanged.
- It lifts the wall's own colour, so the folds and veins still show, with a radius of about 0.45 m.
- It follows batch 7's key light, onto the head nearest the frame's centre, and fades with it.

**(2) The everter's beat (70.48–72.2).**
- In v40.50 the close-up's lens took its side vector from the mouth's line. That line swings through the bite, and the side flipped
  sign twice (70.75, 70.85), throwing the lens 2 m across her: three jumps in 0.4 s. The side now comes from the stalk's end to her
  head, kept on the side it was on last frame, and the lens and its aim are eased (0.18 s).
- Its vertical fit now allows for the film's bars (0.78 of the half-height).
- The gush itself starts at 71.38 (the swell runs 70.58–71.38). In the close-up the stream is now 1.6× thicker, and lit amber through
  a new glow gain on the acid shader (12dy `uAcidK`, 0 = as before).

**(3) The face beat ("At the surface (her face)", 77.94).**
- Gush streams aimed at her head passed between the lens and her face as long amber needles. In this beat a stream is cut where it
  lies within 22 cm of the line from the lens to her face, up to 75% of the way there; where it meets her face it stays. The same goes
  for 12dz's drops.
- Batch 7's key light, a hand's width from her face here, washed her face out white. It is dimmed to 0.2 within 35 cm of her head and
  is at full strength from 90 cm, in this beat only.
- **Not mine, reported:** the cut frame (77.94) shows a fold of the wall and the sky beyond it for one frame, in v40.50 too. The lens
  is inside the stomach on that frame (0.51 m from the centre, with the wall at 0.86 m), so it is the wall mesh lagging the cut by one
  frame (culling or level of detail).

Clip: `docs/img/r18d/clip_batch9_before_after.mp4`. Real speed, v40.50 on the left, in four parts: 63.6–64.9, 69.1–72.2 and
77.6–78.5.

Gates:
- seek_test (mix): OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Mix with the toggles off (spwcalm, spwlit, nodots) on both sides vs v40.50: 0.000% on both models (8 times).
- Classic vs v40.50: 0.000% on both models (8 times).

Edits outside 12dz:
- 12dy: `U.uAcidK`, its uniform and one line of `ACID_COLOR`.
- 14_camera: `everterLens` (side vector, ease, bars).
- 07a's material is patched from 12dz; no 07a source change.

## Batch 10: the everter's gush as a rope; the glow on far heads

Mix only, under `SPW_LIT` (`snaptrap-spwlit=off` brings back v40.57). Classic is untouched.

**The gush (71.38 on), in "The everter (close)".** v40.57's stream was already thicker and lit (batch 9), but it pulsed into amber
blobs and pinched shut between them. In this close-up it is now one thick rope:
- Its breakup, necking and pinched tail are off.
- Its 'glug' pulses are cut to 20%, the 13 Hz ripple near the mouth to 15%, the whip to 30%, and the lobing of its section to half.
- It still runs as an arc to her head and ends at her surface.
- The splash where it lands (the crown of cones) is twice as big; the crown of drops was already 1.6× through the thicker stream.

**The glow on far heads (67.03).** Batch 9's wall glow faded out with the key light by 2.6 m from the lens, so at 67.03, where the
heads are about 2 m off, it barely showed. It now fades from 2.4 m to 3.6 m, and it grows up to 1.45× wider from 1.3 m to 2.6 m.
Heads nearer than 1.3 m (64.25, 69.84) are as in batch 9.

Clip: `docs/img/r18d/clip_batch10_before_after.mp4`. Real speed, v40.57 on the left: 66.7–67.3 and 71.2–72.25.

Gates:
- seek_test (mix): OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Mix with the toggles off on both sides vs v40.57: 0.000% on both models (7 times).
- Classic vs v40.57: 0.000% on both models (7 times).

Edits outside 12dz: none.

## Batch 11: a round rope; a sweep of the spewer shots (63–80.6)

Mix only, under `SPW_LIT`. Classic is untouched.

**The rope, round.** On the detailed models the everter's close-up now draws its gush on a 28-sided stream surface built in 12dz (12dy's
`Surf`, the same material and parent). 12dy's own stream has 16 sides, or 11 on a far head, and its silhouette and its glow, which
depends on the viewing angle, showed the facets. ps1 keeps 12dy's 7-sided stream.

**The sweep.** I rendered 63.0–80.6 from the film lens at real speed (704 frames, 640×360) and went through contact sheets, frame-to-frame
change (cuts excluded) and per-drop lifetimes.

Fixed:
- **"The second spewer (wide)" (68.55):** the heads were cut by the top of the frame. It is now in `spwFit`'s set (`SPW_FIT`) and both
  heads are fully in frame.
- **"It hangs over her (side)" (69.575, 69.775):** two jumps, from the lens under the fit (`sprOverLens`, the same with spwlit off) and
  from the fit's pull-back stepping as heads crossed the frame's edge. The fitted lens is now eased (0.3 s), so this is one quick
  swing; the shot's own lens still has the turn in it.
- **"Spat back (her face)" (75.2–76.34):** the spewer stalks crossed the lens in front of her face. Batch 7's keep-clear of her face
  now covers this shot too: 14_camera hands 12dz the shot on screen (`SPW_SHOT`), and her face is clear from about 75.9.

Seen, not mine (14_camera's shot lenses, the stomach mesh, 12c's tentacles):
- **77.94, the cut into "At the surface (her face)":** a fold of the wall and the sky beyond it for one frame (see batch 9).
- **79.4, "The surface closes":** a quick change of framing inside the shot.
- **"Her face, under it" (67.3–68.55):** a round porthole framing; the spewer heads are tiny at its top.
- **"Spat back (her face)":** 12c's tentacles (dark, with suckers) also sweep near the lens.

Checked and fine:
- Heads lit and in frame in "It uncoils over her", "The first gush", "The second spewer (wide)", "It hangs over her (side)" and "The
  everter (close)".
- The everter's lens holds steady through the bite.
- Floating dots, 63.0–80.6: the only on-screen drops are the gush's (at most 0.5 s). The one long-lived set (70 points, a shader
  material) changed no pixels when hidden, so it is not on screen.

Gates:
- seek_test (mix): OK on detailed and ps1.
- Shader probe: 0 unlinked programs and 0 errors on mix (detailed and ps1), classic and everter.
- Mix with the toggles off on both sides vs v40.61: 0.000% on both models (7 times).
- Classic vs v40.61: 0.000% on both models (7 times).

Clip: `docs/img/r18d/clip_batch11_before_after.mp4`. Real speed, v40.61 on the left: 68.5–70.5, 71.4–72.2 and 75.1–76.4.

Edits outside 12dz: 14_camera (`SPW_FIT` gains "The second spewer (wide)"; `fcShot` eases the fit and sets `SPW_SHOT`).
