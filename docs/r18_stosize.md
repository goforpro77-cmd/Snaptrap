# Round 18: the bigger stomach (snaptrap-stosize)

The user approved the resize from the camera review (`docs/r18_cameras.md`, section 3). No lenses changed.

## The toggle

- The switch is localStorage `snaptrap-stosize`, set to `big` (the default) or `classic`.
- It has a row in Setup, under Stomach: "Stomach size: Big / Classic". The flag is `STO_BIG` in `01_core.js`.
- Classic is pixel-identical to v40.15. still_ab compares base v40.15 against this build with `snaptrap-stosize=classic`: 0.000% on both models at every time tested.
  - Times tested: 12, 30, 55.5, 57.6, 58.2, 63.6, 66.2, 69.2, 72.3, 73.7, 74.9, 78.7 and 82.8 s.
  - At 5 and 12 s, ps1 shows 2.7–6% differences, but base against base shows the same, so that is harness noise.

## What big changes

| | classic | big |
|-|-|-|
| `STO_R` (half-axes) | 1.55, 1.05, 1.30 | **2.10, 1.55, 1.75** |
| `STO.y` | −7.3 | **−7.8** |
| `STO_TOP` (cardia, gullet end) | −6.33 | −6.33 (unchanged: the gullet, cardia and neck are untouched) |
| `POOL_Y0` | `STO.y − 0.58` | same expression: she and the acid keep their place relative to `STO`; the basin under the acid is 0.5 m deeper |
| acid → roof at her | ~1.55 m | ~2.13 m (~0.85 m over her head; it was ~0.35) |
| clench (x/z, y) at its peak | ×0.80, ×0.88 | **×0.62, ×0.70** (`STO_CX`, `STO_CY`): fully clenched ≈ 1.30 × 1.09 × 1.09, about today's relaxed size |

### Where those constants are used

- **The clench:** every place that closed the chamber with `0.2 * c` / `0.12 * c` now reads `STO_CX` / `STO_CY`:
  - 07b `stoWallAt` (×2);
  - 10b `tnRootAt`;
  - 11b (the body proxy's chamber);
  - 12a (the stomach's scale, ×2);
  - 12b (the strands);
  - 12c (the tentacle wall clamp);
  - 14 `stoShape`.
- **Ring waves (12a3):** `STO_RG_LAM`, `STO_RG_UMIN` and the slice count are ×`STO_KH` (the width ratio, 1.355). The rolling-wave axis (12a4 `STO_AX` A/B) is scaled with the chamber.
- **The wall she reaches (07a, 10):** `STAB_PT` (the machete in the wall) and the crawl and pound position (`wallP`) are `STO_WX` (~0.48 m, the extra wall distance along −away) further out. The clench takes her off the wall over T_CLENCH −0.35 .. +0.15 s; later than that, the deeper clench and the big ring closed on her hand there.
- **Tentacles (12c):** `TN_SPEC` n and len are ×1.25 (A/B 2.375 m, C 1.56, W 3.75, L 2.69). The wrap count is unchanged.
- **Spewers (12dz):** untouched. Same lengths, so their mouths hang higher off the higher wall.
- **X-ray sections of the chamber (14):** the two stomach sections' bounds (`rad` 2.0, `len` 1.6 / 1.8) scale with the chamber. Lenses are unchanged.
- **Outer body:** nothing to grow. The cutaways and sections draw the stomach wall and its cap shell alone, so there is no outer creature mesh around the chamber to poke through.
- **Pool:** the bounding sphere scales with the chamber.

## Gates (big unless noted)

- **seek_test:** detailed OK, ps1 OK.
- **Shader probe:** a page script steps 55–82 s every 0.25 s and checks every program's link status.
  - Big detailed: 99 programs, 0 unlinked.
  - Big ps1: 76 programs, 0 unlinked.
  - Classic detailed: 99 programs, 0 unlinked.
  - No page errors on any run. The only console items are the blocked font request and swiftshader ReadPixels performance notes.
- **clip_check 55–95 s** (big against the v40.15 baseline on the same harness):

| | her body vs wall: bad steps | tentacles vs wall |
|-|-|-|
| big, ps1 | 18, all inside 80.10–80.95 s | worst +9.0 mm, 0 steps through |
| baseline, ps1 | 19 (the same 80.1–80.95 run, plus 55.2 gullet) | 0 steps through |
| big, detailed | 19: the 80.1–80.95 run plus 62.2 s (claw −5.0 mm, 1 step) | L1 −1.6 mm at 74.2 s (1 step) |
| baseline, detailed | 19 (80.1–80.95, plus 55.2 gullet) | 0 steps through |

  The 80.1–80.95 s run (about −0.3 to −0.4 m, after the flood) is in the baseline too.
- **still_ab classic:** 0.000%, as above.

## Media

- `img/r18/stosize/stomach_big_53-82.mp4`: 30 fps, the existing lenses, 53–82 s.
- `img/r18/stosize/before_after_1.jpg` and `before_after_2.jpg`: one still per stomach shot (#53–#76), classic left, big right, at each shot's middle.

## Known and open

- **Detailed only:** a claw −5 mm at 62.2 s and tentacle L1 −1.6 mm against the wall at 74.2 s, one step each.
- **Lenses (on hold):** they were not touched. Most follow her, so they frame about as before; the chamber now reads deeper behind her.
- **#57 "The ring rolls over her (section)":** its lens sits 2.3 m off the chamber's middle. That is now closer to the wall, but it is still outside.
