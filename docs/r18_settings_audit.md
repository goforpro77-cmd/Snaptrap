# r18 settings audit (batch 1)

> **REVERTED in dev v40.43:** the user wants nothing removed. Every row and every title-panel toggle is back, and no setting or button is to be removed. This table is kept as a record of what each option does. The "rec." column is void.

**Base:** dev v40.35.

**Scope:**
- the Run setup panel (17z `SETUP_LIST`);
- the old title-panel toggle row (`#knobs` in 00_page);
- every `snaptrap-*` localStorage key.

**Method:**
- Each option was set on its own (`still_ab --lsb snaptrap-k=v`), with everything else at the default.
- It was then compared with the default build at 14, 25, 35, 46, 66 and 76 s, on the detailed model at 320×200.
- Options that came out at 0% were run again at 9 to 10 more times.

**Columns:**
- "% diff" is the share of pixels that differ from the default film.
- A diff of 0% at every time means the option does nothing (the default shadows it).
- The 14 s still (the jungle) is noise up to about 0.4%.
- **Verdicts:** (a) dead, (b) broken or incompatible, (c) working alternative.

## Run setup: 28 rows → 26

| setting | option | verdict | evidence (% diff at 14 / 25 / 35 / 46 / 66 / 76 s) | rec. |
|---|---|---|---|---|
| Models | ps1 | c | its own film | keep |
| Gut look | classic / lamp / biolum / gel | c | 0 / 70–82% from 25 s on, for each of them | keep wet + classic; **cut lamp, biolum, gel** |
| Her face | classic | c | 0.4 / 14 / 6 / 38 / 24 / 39 | cut (the new face has been signed off) |
| Her look | classic | c | 0 / 45 / 34 / 54 / 45 / 66 | cut |
| Opening | classic title | c | 0% in the film; only the start screen changes | cut |
| Feelers | classic | c | 7.2 / 0 / 0 / 0 / 0 / 0 (9–18 s only) | cut |
| Gulp | classic | c | 0 / 70 / 0 / 0 / 0.8 / 0.2 | cut |
| Grip | new / classic | c | 0 / 71 / 0.8 / 28 / 69 / 76. Both also switch off the cardia shot, so the stomach is retimed. | cut both (slam is the default and its lens and shot are tuned to it) |
| Cardia lens tilt | 55° / 74° | c | 0% everywhere except 70% at 50 s (the 'From below: the bulbs' shot) | keep while sph18 is judging it; cut later |
| Cardia side shot | off | c | 0 / 0 / 0 / 0 / 71 / 75 (retimes everything after 48.9 s) | keep while sph18 is judging it |
| **Classic grip style** (`snaptrap-sph`) | classic | **a, REMOVED** | 0.000% at 15 times (14, 19, 21, 23, 25, 35, 40, 42, 44, 46, 50, 54, 56, 66, 76 s). It is only read when Grip = classic. | — |
| Gullet | peri | c | 67–75% from 25 s on, a different gullet | keep (an opt-in alternative) |
| Gullet | bold / classic | c? | 70 / 64 / 67 / 3 / 0.5 for each. The two are nearly identical to each other. At 25 s her head and torso poke through the slam collar. | **cut both** |
| Gullet waves | classic | c | 0 / 48 / 64 / 64 / 4 / 0.5 | cut |
| Gullet squash | off | c | 0 / 52 / 38 / 46 / 0.2 / 0 | cut |
| Gullet acid spray | off | — | not audited: gul18 is working on it | — |
| **Gullet sleeve** (`snaptrap-sleeve`) | on | **a, REMOVED** | 0.000% at every time. It is only read when Gullet waves = classic, and its title button was already hidden. | — |
| Wave shape | lobes / classic | c | 0 / 0 / 7–18 / 0.5–0.8 / 3 / 0.5. The effect is small under wrack. | cut both |
| Pulse | steady | c | 0 / 0.1 / 27 / 60 / 3 / 53 | cut |
| Stomach | classic | c | 0 / 0 / 0 / 0 / 47 / 75. The classic tentacles render under Big size with no errors. | cut |
| Stomach size | classic | c | 0 / 0 / 0 / 0.1 / 63 / 76 | cut |
| Stomach pace | classic | c | 0 / 0 / 0 / 0 / 70 / 77 | cut |
| Stomach waves | classic | c | 0 / 0 / 0 / 0 / 68 / 76 | cut |
| Acid sprayers / Spewer head | all | — | not audited: acid18 is working on them | — |
| Shots | classic | c | 42 / 70 / 71 / 0 / 69 / 73, a different camera | keep as the reference camera, or cut |
| Gut camera | longtake | c | 0 / 0 / 0 / 72 / 9 / 76 | cut |
| Gut camera | handheld | c | 0 / 50 / 73 / 59 / 44 / 59. At 25 s the frame is a lost blur of wall. | cut |
| Gut camera | classic | c | 0 / 0 / 0 / 0 / 0 / 74 | cut |
| X-ray shots | off | c | 0 / 0 / 71 / 0 / 0 / 0 (two shots change) | keep |
| Wall physics | gpu | **b?** | 0 / 2 / 38 / 67 / 0 / 0. Under swiftshader the wall at 35–46 s goes pink and streaky; it does not crash. It needs a check on a real GPU before it is called broken. | cut unless someone uses it |

No option threw a page error.

## Title-panel toggle row: 26 buttons → 6

The following buttons were removed. Each one duplicated a Run setup row and reloaded the page, so Run setup now does that job:
- Sleeve, Sphincters (classic grip style), Grip, Wave, Gullet (waves), Squash, Pulses, Walls;
- Stomach pace, Stomach (waves), Stomach look, Shots, Shot X-rays, Gut look, Title, Cut;
- Gullet (bold-gul), Gulp, Feelers, Face;
- the injected "Her: bold/classic" (16d).

The following buttons were kept:
- **X-ray** (live, key X) and **Gut sound** (live). Neither is in Run setup and neither reloads the page.
- **Sprayers** and **Spewers**: these duplicate Run setup rows, but acid18 is working on them. They should go once that work lands.
- The **Shots / Follow her** camera switch.

## Other localStorage keys

| key | status |
|---|---|
| quality, palette, style, prefs, deaths, gutsound, review-notes | live, written by the player-facing UI. Keep. |
| tentcalm | a toggle in code only, with no UI. Keep until it is signed off. |
| `snaptrap-sph`, `snaptrap-sleeve` | no longer read; a stored value is ignored |

## Gates (default build against v40.35)

- **still_ab** at 5, 14, 22, 35, 46, 55, 66 and 76 s:
  - detailed: 0.000% at all 8 times;
  - ps1: 0.000% at 22 to 76 s. The jungle stills at 5 and 14 s differ by 0.03–1.4%, but v40.35 against itself gives 4.7% at 14 s, so this is harness noise.
- **seek_test:** OK on both models.
- **wrack_check:**
  - the new build matches v40.35 within the tool's run-to-run noise;
  - two runs of v40.35 differ on their own (16090 against 16088 row-frames);
  - the new build gives 16081, with p90 at 57.0 against 57.1%.

## TODO (dead code that stays for now)

- 07d: the plain-collar path for `SPH_LOBES` false. `SPH_LOBES` is now `true`.
- 12a1: the gullet sleeve. `SLV_ON` is now `false`; the whole file is dead under the default gullet.
- Once the (c) cuts above are approved, each one cut lets its classic path be deleted. The largest are classic gullet with gulwave/wave/pulse in 12a and 12a5, the bold/classic gul shots in 14, and classic stomach with pace/stowave in 10b and 12a4.
