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
