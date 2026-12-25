# Round 19 (sto19): the stomach wall, 50 s to the end

Toggle: localStorage `snaptrap-sto19` = `on` (default) | `off` (v40.74's stomach wall exactly). The flag is `STO19`, at the top of
`src/12a4_sto_wave.js`. There is no Setup row yet: the parent may add one.

## The audit, ranked (base v40.74, in motion at real speed)

How it was measured:
- Film lens, 61.2–88.6 s at real speed (S.speed 0.75 × slowAt, one whole `stepTo` a frame).
- `tools/sto_jit.js`: per stomach vertex within 1.6 m of her pelvis, the reversal of acceleration between frames (wrack_check's jitter measure), binned by second.
- Single pops traced through the wall's stages with `tools/sto_probe.js`:
  - A: the target, before the flesh;
  - B: after the flesh spring;
  - D: as drawn.

1. **The wall pops: whole vertices jump up to 0.45 m in one frame and back.** Worst at 77.2–77.3 (the clench lands), then 79–85.
   Base jitter p99.9 is 108 mm/frame in 77 s and 134 mm in 84 s.
   - Cause: the stomach's display despike (07b `sbDespike`, the last pass before drawing) ran only on a band of rows round her clamp and the lens (12a `W.despike.r0..r1`).
   - That band was re-picked every frame (77.20: rows 9–25, 77.21: 9–24, 77.26: none, 77.28: 17–26).
   - A row dropping in or out of the band switched its vertex between "despiked" and "raw". At row 25 that was 924 → 528 → 1008 mm from the chamber's centre on consecutive frames.
   - On screen it reads as flaps of wall slapping in and out at the edges of the frame.
   - **Fixed (batch 1).**
2. **The strain tremor: an 8–13 Hz shiver over the whole wall from T_RISE + 0.9 to the dark (≈82–88 s).** This is 10b `stoTremorAt`, applied in 12a after the flesh.
   - It is trembling, which is banned on screen.
   - It was most of the 2–10 mm p99 jitter in 81–86 s.
   - **Removed under sto19 (batch 1).**
3. **The wall moves like a balloon, not heavy muscle.** The drawn wall follows its target on one critically damped spring (STO_FW 30 rad/s, ~33 ms), the same in and out.
   - So it springs back off her as fast as it clamps on, and the whole chamber breathes uniformly: stoGoals' global swell terms and the scale.
   - Muscle clenches hard and lets go slowly and heavily.
   - **Batch 1:** the flesh lets go at 13 rad/s and still closes at 30. Near her (bodySD < 0.1–0.35 m) it follows her push as before, because her tail's fur stood 17 mm through it at 77.25.
   - **Still to do:** the uniform breathing. The proposal is to replace the global swell with slow travelling contraction bands.
4. **Fins at the edge of the sight-line window.** The wall is pushed out of the line from the lens to her face along its own spokes from the centre.
   - A spoke grazing that cylinder's side exits at its far end, capped at 0.6 m. Its neighbour, which misses the cylinder, is not pushed at all.
   - Adjacent columns stood 0.5 m against 1.45 m from the centre (77.2: a fin of wall beside the frame).
   - **Batch 2:** the push is capped at 2.5 × how deep the point sits inside the window (`STO19_EYEK`), so it falls to nothing at the window's edge.
5. **The clench doesn't read on the film lens.** In "The walls close in" (76.73) and "The ring hits (her face)" (77.47), the wall is a blurred red backdrop 1 m and more behind her.
   - Ring 4 closes on her body, but those lenses hold close on her back and face.
   - This is partly the wall (it closes to STW_RMIN round the axis, not visibly onto her shoulders in frame) and partly framing (cam19).
   - Next: measure the wall-to-her gap at those lenses and bring the ring's shoulder in where the lens sees it.
6. **Pops still left at 79–85 s** (p99.9 37–163 mm/frame after batch 2), in the flood and rise, while the clamp closes the chamber.
   - These are not the despike band. They are next to trace with sto_probe. Likely sources:
     - the lens's binary "never in toward the lens" skip in stoWaveApply;
     - the 0.28 m lens sphere (STO_SN snaps);
     - the tentacles' tents in stwPrep.
7. **The splash and the pounding (61–63 s):** p99 5–7 mm, p99.9 25–35 mm, unchanged by batches 1–2. Not traced yet.
8. **Tentacles against the wall:** clip_check's worst tentacle ring is 9.0 mm into the wall (W, 80–85 s). There are 0 steps over its 1 mm threshold, so it is reported but not counted. Not yet looked at in motion.

## Numbers

Wall jitter, mm/frame, near her (within 1.6 m of her pelvis, not within 0.5 m of the lens), 61.2–88.6 at real speed, detailed:

| | p95 | p99 | within shots p95 / p99 | p99.9 at 77 s | p99.9 at 84 s |
|---|---|---|---|---|---|
| base (v40.74) | 0.33 | 3.78 | 0.31 / 3.55 | 107.7 | 134.3 |
| batch 1 | 0.14 | 2.68 | 0.13 / 2.56 | 34.4 | 181.4 |
| batch 2 | 0.15 | 2.65 | 0.15 / 2.53 | 28.3 | 163.3 |

Per second, p99 (base → batch 2):

| s | 77 | 79 | 80 | 81 | 84 | 85 |
|---|---|---|---|---|---|---|
| p99 | 7.76 → 2.46 | 4.40 → 3.80 | 5.28 → 5.20 | 9.95 → 6.15 | 9.62 → 6.94 | 4.09 → 3.58 |

Gates (batch 2):
- clip_check 46–92, detailed: 0 bad steps. Stomach worst 0.0 mm; tentacles 0 steps through her or the wall.
  - Batch 1 alone had 1 bad step (tail, 77.25); batch 2 fixes it.
- still_ab with sto19 off against v40.74: 0.000%.
  - ps1 at 52, 62, 64, 70, 77.2, 79, 81, 84, 87 and 62, 70, 77.2, 81, 84, 87.
  - Detailed at 62, 70, 77.2, 81, 84.
- seek_test ps1 and detailed: OK.

Clips: `docs/img/r19/sto19_b1_film_76.6-79_before-after.mp4` (film lens, 30 fps, real speed, before | after).

## Tools

- `tools/sto_jit.js`: the stomach wall's jitter.
  - Prints p95 / p99, the same within shots, and p95 / p99 / p99.9 per second.
  - `--top 1` lists every pop over 15 mm, with its vertex, its distance off her and its distance from the lens.
- `tools/sto_clip.js`: a real-speed clip.
  - `--cam director`, or `orbit:AZ:EL:DIST` round her pelvis (held inside the chamber), or `fix:...`.
- `tools/sto_probe.js`: chosen drawn vertices traced per frame through the wall's stages: target A, after the flesh B, drawn D.
  - Also prints the despike's row band.
  - It reads `window.__stoCap`, a capture hook in 12a stoPass that does nothing unless that global is set.
