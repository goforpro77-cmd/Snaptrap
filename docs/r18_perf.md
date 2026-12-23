# Round 18: performance batch (first pass)

The user: "Have you at all tried to optimize this?" This is the first pass: a profile, the safe fixes, and an fps readout. Every change is pixel-identical.

## Where the time goes

Frames at the same scene time can take very different amounts of real time. `frameBody` caps each frame's step at 0.05 s, so **below 20 fps the film plays in slow motion** (at 10 fps it runs at half speed).

What the profile shows:
- **Almost all of a frame is CPU-side simulation (JavaScript), not drawing.** These are headless runs with swiftshader, and the JS self time adds up to roughly the whole frame. A real GPU would leave the JS as the bottleneck.
- **The detailed models cost about twice what ps1 costs.**
- **Draw counts:**

  | | draw calls | triangles | programs |
  |-|-|-|-|
  | detailed | 230–360 | 0.44–0.78 M | 100 |
  | ps1 | 90–180 | 40–76 k | 77 |

**JS self time per frame, ms, detailed model, by source file (dev v40.24, the sampling profiler):**

| t (s) | top files | three.js |
|-|-|-|
| 3 | 12b_strands 2.3, 07d_sphincters 1.2, 10_pose 0.8, 14_camera 0.7 | 6.4 |
| 10 | 12b_strands 2.0, 13a_vines_bold 1.2, 13_vines 0.8, 07d_sphincters 0.8 | 5.1 |
| 16 | 12b_strands 2.0, 13_vines 1.3, 07d_sphincters 1.2, 13a_vines_bold 1.0 | 5.0 |
| 21 | 07d_sphincters 12.2, 12a_gut_anim 6.7, 11b_body_proxy 5.2, 12b_strands 1.9 | 5.9 |
| 26 | 07d_sphincters 7.7, 11b_body_proxy 7.6, 12a_gut_anim 4.0, 12a6_gul_squash 3.1 | 6.1 |
| 34 | 11b_body_proxy 6.3, 07d_sphincters 5.4, 12a6_gul_squash 3.8, 12a_gut_anim 2.8 | 5.1 |
| 45 | 07d_sphincters 11.5, 12a_gut_anim 5.7, 11b_body_proxy 5.5, 12b_strands 3.6 | 5.4 |
| 55 | 07d_sphincters 20.1, 11b_body_proxy 12.6, 12b_strands 7.9, 12a_gut_anim 6.6 | 8.2 |
| 58 | 12c_tentacles 6.4, 07d_sphincters 3.7, 11b_body_proxy 2.6, 12a_gut_anim 1.9 | 4.4 |
| 63 | 07d_sphincters 3.2, 12dy_spewheads 3.1, 11b_body_proxy 2.5, 12a_gut_anim 1.7 | 5.1 |
| 67 | 07d_sphincters 5.0, 12dy_spewheads 4.1, 12dz_sprayers 3.5, 12a4_sto_wave 2.8 | 9.0 |
| 72 | 12c_tentacles 8.9, 12dz_sprayers 5.5, 11b_body_proxy 4.8, 12dy_spewheads 3.7 | 5.5 |
| 76 | 12c_tentacles 23.5, 11b_body_proxy 11.9, 12dz_sprayers 7.3, 07d_sphincters 4.4 | 6.7 |
| 80 | 12c_tentacles 14.8, 11b_body_proxy 4.8, 07d_sphincters 2.8, 12a_gut_anim 2.0 | 4.8 |

These numbers include the profiler's own overhead, so read them for proportions, not absolute cost. The big systems are:
- the sphincters (07d: the rim's hull of her, its band, the wall columns);
- her body proxy (11b: `bodySD`, and the ray exits the gullet's wall uses);
- the gullet's soft wall (12a);
- the strands (12b);
- the stomach's tentacles (12c);
- the sprayers and spewheads (12dz, 12dy).

## What changed (all pixel-identical)

1. **12c `tnDeepTris` / `tnDeepNear`.** This morning's tentacle B fix lists the wall's deep-folded vertices. After the clench that list fills its 256 cap, and every wall query scanned all of it: 5–8 ms a frame at 72–80 s.
   - The list is now bucketed in 0.3 m cells once per frame, and a query visits only the buckets round it.
   - It visits them in the list's order and tests each wall cell once: the same triangles in the same order.
2. **11b `bodySD`** (the most-called function in the film):
   - The capsule distance is inline, with the same arithmetic in the same order.
   - Each body group is skipped on its squared distance where the decision is certain, and on the exact old test (`hypot - R > m`) in a thin band round the edge.
3. **07d `psHull`:** the disc outline's 10 bearings come from a table built with the same expression, so the values are identical.
4. **07d `psUpdate`:** the wall's radius at each column and row is worked out once per call instead of once per bearing. The rows' heights are the same on every bearing, neighbouring bearings share columns, and each memo slot checks the exact height.
5. **Run setup panel:** a line with the frame rate while the film plays, the quality level, and a warning with the effective speed below 20 fps. It is hidden in clean mode.

## Before / after

`tools/perf_ab.js` opens both builds in one browser, with each page's own display loop stopped. At each time it warms both, then measures them alternately in 3 rounds of 20 frames and keeps the fastest round of each.
- **A** is dev v40.24; **B** is this build.
- Times are ms per whole frame on this container's swiftshader, so they are relative, not what a real GPU machine sees.
- **Repeat runs disagree by ±10–15%:** 76 s on detailed read −23% in a short run and +6% in this one.

| t (s) | where | detailed A | detailed B | Δ | ps1 A | ps1 B | Δ | draws (detailed / ps1, unchanged) |
|-|-|-|-|-|-|-|-|-|
| 3 | jungle | 11.8 | 11.9 | +1% | 8.3 | 7.9 | -5% | 359 / 181 |
| 10 | jungle | 13.3 | 13.9 | +4% | 9.0 | 7.5 | -16% | 354 / 175 |
| 16 | maw | 13.8 | 13.1 | -5% | 8.7 | 9.0 | +4% | 342 / 176 |
| 21 | throat | 38.1 | 29.3 | -23% | 16.3 | 17.0 | +4% | 291 / 131 |
| 26 | gullet | 26.8 | 24.3 | -9% | 15.4 | 14.4 | -6% | 278 / 119 |
| 34 | gullet | 34.6 | 25.3 | -27% | 16.1 | 14.8 | -7% | 267 / 106 |
| 45 | gullet (wrack) | 34.8 | 34.3 | -1% | 21.0 | 18.6 | -11% | 289 / 126 |
| 55 | cardia | 37.6 | 40.5 | +8% | 20.3 | 20.4 | +1% | 257 / 104 |
| 58 | drop / stomach | 20.9 | 20.6 | -2% | 11.7 | 12.3 | +5% | 226 / 88 |
| 63 | stomach, spewers | 19.8 | 19.4 | -2% | 16.2 | 10.8 | -33% | 234 / 89 |
| 67 | stomach, spewers | 22.5 | 21.1 | -6% | 10.4 | 11.2 | +8% | 275 / 128 |
| 72 | stomach, clench | 35.2 | 29.7 | -16% | 15.5 | 15.4 | -0% | 263 / 122 |
| 76 | stomach, under | 46.5 | 49.2 | +6% | 23.0 | 21.6 | -6% | 304 / 153 |
| 80 | stomach, flooded | 37.3 | 30.0 | -19% | 17.1 | 19.1 | +12% | 276 / 127 |

Taken together: a real saving where the fixed code was hot (throat and gullet: −9 to −27%; stomach after the clench: −16 to −19% on detailed), and noise elsewhere. **Draw calls are unchanged** (nothing was merged; that would change pixels or need care).

## Gates

- **still_ab** (dev v40.24 against this build), 0.000% at 5, 12, 18, 22, 27, 35, 46, 55, 60, 65, 72 and 78 s on:
  - detailed, big;
  - ps1, big;
  - detailed, classic.

  The exception is detailed big at 5, 12 and 18 s: ≤0.033%, max step 9. The harness shows the same between two copies of the same build (up to 0.042%, max step 9).
- **seek_test:** OK on both models.

## Next, if we go further (each needs a decision; none is pixel-identical)

- **The slow motion itself.** Let the film keep real time below 20 fps: take more than one simulation step per drawn frame (the walls and tentacles run at a fixed step), or raise the 0.05 s cap where the sims allow it.
- **Auto quality drops to low only after 90 slow frames.** That is 9 s at 10 fps, and 30 s at 3 fps. It could decide in about 1.5 s.
- **A "low" tier for the simulations.** Lower iteration counts for the 07d rim band, the gullet wall (12a), the strands (12b) and the tentacles (12c). These are the top costs; at low quality the change would be visible but small.
- **The 12dz `spwKeepOff`** costs 2–4 ms a frame at 67–76 s. That file is acid18's.
- **Draw calls (230–360 on detailed):** merging static props or instancing would help weak GPUs.

## Tools

- `tools/perf_profile.js`: ms per frame, draw calls, triangles and programs, plus JS self time by source file, top functions and (`--lines`) hottest source lines. `--noprof 1 --reps R` measures timing only.
- `tools/perf_ab.js`: the interleaved A/B above.
- `tools/prof_build.py`: a timed-wrapper build. Its wrappers distort hot small functions; the sampling profiler is better.
