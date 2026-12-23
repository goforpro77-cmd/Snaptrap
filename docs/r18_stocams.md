# Round 18: five lenses re-placed under the big stomach

The user's verdict on the camera review: keep #2, #5, #29, #47 and #54, which are unusual angles on purpose. Fix #23, #62, #67, #71 and #75 so that she reads (her face, what she's doing) and nothing blocks her.

All five changes apply only under `snaptrap-stosize` = big. Classic keeps the old lenses and is still pixel-identical to v40.15. Each shot keeps its name, start time and length; "Under" is split as the user allowed.

| # | shot (time) | before | after |
|-|-|-|-|
| 23 | From below: her legs kick (23.34–24.84) | x-ray cone up the shut tube at her boots | **The collar's section lens**, on her at the shot's middle (`herM(t0 + 0.75)`), gullet cut away side-on. Her kicking legs, arms and head all read. |
| 62 | It toys with her (63.2–64.06) | the spewer's mouth alone, she was out of frame | **Three-quarter front on her** (38°, 1.1 m, a little under her eyes), aimed between her head and its mouth. Her face is turned up at it, with the mouth above. |
| 67 | It hangs over her (side) (67.3–68.74) | 1.0 m off the chamber's middle, aimed between her and its root: she sat in the bottom edge under the stalk | **Side-on from her free side** (85°, 1.25 → 1.15 m, head height), aimed just over her head. Her head and shoulders are in frame, with the spewer above. |
| 71 | Spat back (her face) (71.7–72.84) | 0.55 m down the wave axis: her chest filled the frame | **Three-quarter front at 1.1 m** (22°): her face and her gasping, with the chamber round her. |
| 75 | Under (76.7–80.66) | 4 s at 0.74 m on her chest, head at the top edge | **Split.** "Under" holds 1.5 s on her face going under (0.85 m, turned toward the chamber's middle). The clenched, flooded chamber leaves no more room: every lens past ~0.8 m was clamped back. Then **"Under (section)"** (78.2–80.66), which reuses the lens and cut of "The acid rises (cross-section)" and shows her whole body sinking in the acid. |

## Gates

- **still_ab classic** (base v40.15 against this build with stosize=classic) at 23.7, 24.4, 63.6, 67.6, 72.2, 77.5 and 79.2 s: 0.000% on both models.
- **seek_test** (big): detailed OK, ps1 OK.
- **clip_check 55–95 s** (big):
  - ps1: 18 bad steps, all in the 80.1–80.95 s run that the baseline has too. Tentacles: 0 steps through the wall.
  - detailed: the same run plus the 62.2 s claw (−5 mm, 1 step). Tentacles: 0 steps through the wall; the L1 step at 74.2 s is gone.

## Clips

`img/r18/stocams/NN_*_before_after.mp4`: 30 fps, before on the left and after on the right, each over its shot's time range under the big stomach.
