# Round 18c (acid18): the spewer heads in the film — gates and self-review

Build: branch `claude/r18-acid`, dev (v40.13) merged. Toggle `snaptrap-spewhead` (page button "Spewers", setup row "Spewer head", group
Stomach): `mix` (default) | `everter` | `sphincter` | `split` | `lamprey` | `classic`.

## Clips (30 fps, real-time pace: scene t advances 0.75 x slowAt(t) per 1/30 s, as the page plays it)
`docs/img/r18c/det_NN_<shot>.mp4` (detailed) and `docs/img/r18c/ps1_NN_<shot>.mp4` (ps1), one per stomach shot from "It uncoils over
her" to "The surface closes (from above)", under mix; `det_all.mp4` / `ps1_all.mp4` are the whole stretch 61.5-76.6 in one.

## Gates (final build)
- **Classic = v40.13** (tools/still_ab.js, base = v40.13 build, `--lsb snaptrap-spewhead=classic`, 20 times: 5 30 45 56 61.9 63 64.5 65.8
  66.5 67.2 68 69 70 71 72 73 74.2 76 80 90):
  - detailed: all 0.000% except t=5 and t=90 (0.001%, max step 3). v40.13 vs itself: 0.001%/3 and 0.004%/6, i.e. run noise.
  - ps1: all 0.000% except t=5 (0.035%, max 11; v40.13 vs itself 0.040%/9) and t=90 (0.667%/74 in a run made under load;
    re-run alone: 0.000%/2, and 89.5 / 90.5 0.000%/2, 0.001%/4).
- **seek_test**: mix detailed OK, mix ps1 OK, classic detailed OK, classic ps1 OK.
- **Shader probe** (no tool of that name exists; a page script renders 61.5-76.6 every 0.25 s and checks every compiled program's link
  status, plus page/console errors): mix, everter, sphincter, split, lamprey, classic (detailed), and mix + lamprey (ps1): 0 unlinked
  programs, 0 errors, 0 shader warnings; the heads' programs (sphflesh / sphacid) compile in every non-classic mode.
- **clip_check, full run (t0 default), mix**:
  - detailed: her body vs walls clean except the known 55.2 false positive (gullet). Tentacles vs her: worst 1.4 mm, 0 steps.
    Tentacles vs the stomach wall: one step, L2 8.0 mm through at 73.75. From t0 60 the same step is clear (-0.3 mm), and it is unmoved
    by drawing every tentacle 4 mm further off the wall, so it is the tentacles' history over the 1.5 s-longer beat, not a margin. Not
    chased (12c is not my area); v40.13 from t0 60: clear.
  - ps1: clean except the known 55.2 false positive. Tentacles: 0 steps through her or the wall.
- **Content**: no lime in anything I added (stream, drops, spatter, heads); amber/bile throughout. The lime dots and the lime-green
  pool in "Spat back (wide)" were v40.13's own; under mix they are now amber (follow-up below). No flashes; no spiky walls added.

## Per-frame cost (61.4-76.6, every 0.1 s; spray pass = 12dz sprayFrame incl. heads and stream; tris = head + stalk + stream drawn)
| model | mode | spray ms mean / p50 / p95 / max | head tris mean / p95 / max |
|---|---|---|---|
| detailed | classic | 2.81 / 2.9 / 5.3 / 7.5 | 0 |
| detailed | mix | 4.04 / 3.9 / 6.0 / 12.1 | 20.5k / 28.4k / 30.8k |
| ps1 | classic | 1.11 / 1.1 / 1.9 / 6.5 | 0 |
| ps1 | mix | 1.77 / 1.7 / 2.9 / 4.8 | 7.3k / 10.1k / 11.4k |
Mix costs +1.2 ms a frame on detailed and +0.7 ms on ps1 (headless swiftshader timings, so the ratio is what matters). Level of detail:
S1 (the close lens) and S4 at full concept resolution; S2/S3 at 0.55 of the columns; ps1 0.42 of that and 7-sided streams.


## Follow-up (parent: lab18's flesh audit)
- **A stalk in the lens.** In "The surface closes (from above)" a stalk passed 2-6 cm from the lens (classic 73.85-74.85, matching lab18's
  74.0-74.75; mix 75.35-76.4). Fixed under mix: 12dz `spwLensClear` pushes each stalk's path out from the camera to a smooth minimum of
  0.3 m plus 1.6x its radius, so it bends round the lens and the head rides on the tip. Probe (every 0.05 s, 73-77, nearest stalk or
  head vertex to the lens): mix had 25 steps under 0.25 m (min 1.5 cm); now 0. Classic is unchanged: it was there in v40.13.
- **"Lime" acid.** It was pre-existing, not a regression: 12d1's gut look ("wet") lights the acid with 0xa6e02a and colours the pool
  0x6f9a14 / 0x2c4a04, 12d2's pool glow is yellow-green, and 12d's spit-back gush (the floating dots in "Spat back") was additive
  lime (0.55, 0.75, 0.12). Under mix (01_core `SPW_AMBER`) all four are now bile amber / olive: up-light 0xd8962e, pool 0x7a5c18 /
  0x2e1e06, glow and acid rim less green, the bubbles (domes) brown, the gush (0.72, 0.46, 0.1). Classic keeps v40.13: still_ab classic
  vs v40.13 at 12 times (30-80) is 0.000% / max 0 on both models after this change.

## Self-review (both clips watched at full speed, then sampled every 0.1-0.2 s)
**Works**
- "It uncoils over her": S4's fake-out at the roof reads as a pucker that tightens and relaxes, with nothing fired.
- "It toys with her": S1's everter is clean and full detail: the sheath, the ribbed proboscis lurching out in uneven jerks, the frill.
- "The first gush" / "Her face, under it": every everter pours a real amber column onto her head. It glugs and necks into gobbets,
  with beads coming off it and a crown where it lands. No more gel-capsule front: the front is a thin ragged tongue with drops ahead of it.
- "It hangs over her (side)" (the added shot, 67.30-68.72): S4 hangs from the roof just above her head. Its hood peels back, the ring
  pushes out and the stream comes down onto her head and shoulders, with runs down her back. It is a medium side lens at her head height.
- The everters are visibly out of sync: different idle sways, wind-up lengths and lurch counts. No two fire together.
- ps1 reads as the same design: the same silhouettes, a flatter, darker flesh and a 7-sided stream.

**Weaker / open**
- Under the heads the stalks use the concept's flesh. They are darker and browner than classic's pink, so in the close lenses where
  stalks fill the frame ("At the surface (her face)", 74.45-75.33) they read as dark wrinkled tubes rather than pink muscle. The
  framing is the same as classic's.
- "Spat back (her face)" (71.70-72.83): as in classic, a spewer lunges across the lens in front of her face. Under mix it is the
  dark sheath, so it briefly covers her face (about 72.3-72.5).
- "The second spewer (wide)" is 0.48 s. S2's gush lands in it, but it is quick.
- S2/S3 at the lighter level of detail are only ever seen at mid distance, so I could not see the cut in detail.
- The lime dots and the lime-green pool in "Spat back (wide)" are pre-existing (v40.13); under mix they are now amber (see the follow-up).
- The detailed clip was recorded in two runs (the worker restarted). The splice is at the cut into "The acid rises (cross-section)"
  (72.85), so no shot mixes the two runs.

## Edits outside 12dy/12dz
01_core (SPW_HEAD; SPRAY_X 6.5 under the heads), 17z_setup (the "Spewer head" row), 00_page (the "Spewers" button), 17_game (its
handler), 14_camera (the "It hangs over her (side)" shot, sprOverLens, ESSENTIAL list), tools/seek_test.js (env SNAPTRAP_SPEWHEAD),
docs/ARCHITECTURE.md (the section). Nothing in 12a5, 12a6 or 07d.

