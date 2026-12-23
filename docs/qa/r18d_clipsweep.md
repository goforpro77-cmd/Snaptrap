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
