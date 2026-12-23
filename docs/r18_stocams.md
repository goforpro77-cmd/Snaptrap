# Round 18: five lenses re-placed under the big stomach

The user's verdict on the camera review: keep #2, #5, #29, #47 and #54, which are unusual angles on purpose. Fix #23, #62, #67, #71 and #75 so that she reads (her face, what she's doing) and nothing blocks her.

All five changes apply only under `snaptrap-stosize` = big. Classic keeps the old lenses and is still pixel-identical to v40.15. Each shot keeps its name, start time and length; "Under" is split as the user allowed.

| # | shot (time) | before | after |
|-|-|-|-|
| 23 | From below: her legs kick (23.34–24.84) | x-ray cone up the shut tube at her boots | **The collar's section lens**, on her at the shot's middle (`herM(t0 + 0.75)`), gullet cut away side-on. Her kicking legs, arms and head all read. |
| 62 | It toys with her (64.96–65.8) | the spewer's mouth alone, she was out of frame | **Three-quarter front on her** (38°, 1.1 m, a little under her eyes), aimed between her head and its mouth. Her face is turned up at it, with the mouth above. |
| 67 | It hangs over her (side) (69.06–70.48) | 1.0 m off the chamber's middle, aimed between her and its root: she sat in the bottom edge under the stalk | **Side-on from her free side** (85°, 1.25 → 1.15 m, head height), aimed just over her head. Her head and shoulders are in frame, with the spewer above. |
| 71 | Spat back (her face) (73.46–74.6) | 0.55 m down the wave axis: her chest filled the frame | **Three-quarter front at 1.1 m** (22°): her face and her gasping, with the chamber round her. |
| 75 | Under (78.46–82.42) | 4 s at 0.74 m on her chest, head at the top edge | **Split.** "Under" holds 1.5 s on her face going under (0.85 m, turned toward the chamber's middle). The clenched, flooded chamber leaves no more room: every lens past ~0.8 m was clamped back. Then **"Under (section)"** (79.96–82.42), which reuses the lens and cut of "The acid rises (cross-section)" and shows her whole body sinking in the acid. |

Times are on dev v40.19: dev's cardia side shot pushes everything after the drop 1.76 s later.

## Two wall steps fixed (src/10_pose.js, big only)

Her hip is held `STO_WX` (about 0.48 m) out toward the wall until the clench.
- **Claw at 63.95 s** (62.2 s before the shift; detailed model only, −5 mm): for about 1.5 s around the pounding, the offset is 0.2 m larger, so she hangs clear of the wall.
- **Fingers at 70.0 s** (−42 mm detailed, −52 mm ps1; this came with dev's timing): her right hand lets go of the handle there, and at the full offset it swings into the wall. The offset now fades T_CLENCH −0.9 … +0.1 s (was −0.35 … +0.15) and is 2 cm smaller.
- The tentacle L1 step at 74.2 s (now 75.95 s) is gone.

## Gates (this build against dev v40.19)

- **still_ab classic** at 23.7, 63.95, 65.4, 69.6, 70.0, 73.9, 79.0 and 80.5 s: 0.000% on both models.
- **seek_test** (big): detailed OK, ps1 OK.
- **clip_check 55–97 s** (big): on both models, only the 81.85–81.95 s tail run is left, and the baseline has it too.
- Still open, **not from this batch**: tentacle B goes through the wall at 75.95 s (−23 mm on detailed). It also shows under classic on dev v40.19 (−32 mm detailed, −40 mm ps1), so it came in with dev.

## Clips

`img/r18/stocams/NN_*_before_after.mp4`: 30 fps, before (dev v40.19) on the left and after on the right, each over its shot's time range under the big stomach.
