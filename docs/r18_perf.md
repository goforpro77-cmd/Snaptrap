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

# Second pass: real time at any frame rate, and auto quality in 1.5 s

The parent approved (a), (b) and (d). (c) and (e) are on hold.

## (a) The film keeps real time down to 5 fps

**Before**, each drawn frame moved the film on by at most 0.05 s, so below 20 fps it played in slow motion. Measured on dev v40.26, from 64 s, 3 s of real time:

| fps | 30 | 20 | 15 | 10 | 5 |
|-|-|-|-|-|-|
| film speed, before | 100% | 100% | 75% | 50% | 25% |
| film speed, now | 100% | 100% | 100% | 100% | 100% |

**What changed** (17_game.js `frameBody`, plus three step limits):
- The scene's step is now the real time since the last frame, up to `SCENE_DT_MAX` = 0.2 s. Below 5 fps it slows down again.
- At 20 fps and up the scene step is worked out exactly as before. The camera's and the sound's own step keeps its 0.05 s limit.
- A longer frame integrates the film's own slow motion and hit-stops at 1/60 s through the frame. A 0.1 s frame no longer steps over a hit-stop (one lasts 0.085 s of film at 6% speed).
- Every simulation already sub-steps its own clock. Three were held to less than 0.2 s and now reach it:
  - strands (12b): 6 → 12 steps of 1/60 s;
  - tentacles (12c): 8 → 24 steps of 1/120 s;
  - the lantern (13): 30 → 48 steps of 1/240 s.

  The rest already covered 0.2 s, and every one reads a jump over 0.25 s as a seek. Those limits only bind on frames longer than 0.05 s, so 20 fps and up is unchanged.
- A long frame doesn't cost much more: on ps1 at 5 fps a frame took 11–28 ms of JS against 13–26 ms at 60 fps.

**Drift table.** `tools/fps_drift.js` plays from each time for 3 s of real time, with the display driven by hand at a fixed frame rate and quality pinned to high. It then plays again at 60 fps, with the last tick cut short so it stops at exactly the same scene time, and compares the two frames:

| from (s) | fps | scene time in 3 s real | drift | joints vs 60 fps | camera vs 60 fps | pixels > 16/255 vs 60 fps (ps1 / detailed) |
|-|-|-|-|-|-|-|
| 22 | 60 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.01% / 0.00% |
| 22 | 30 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.37% / 0.24% |
| 22 | 20 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.86% / 0.44% |
| 22 | 15 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.03% / 0.49% |
| 22 | 10 | +3.000 s (100%) | 0 s | 0.2 / 0.2 mm | 0.0 / 0.0 mm | 1.53% / 0.82% |
| 22 | 5 | +3.000 s (100%) | 0 s | 0.3 / 0.3 mm | 0.0 / 0.0 mm | 2.73% / 1.57% |
| 44 | 60 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.73% / 1.42% |
| 44 | 30 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.95% / 2.37% |
| 44 | 20 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 2.44% / 2.89% |
| 44 | 15 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 2.85% / 3.77% |
| 44 | 10 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 3.97% / 9.14% |
| 44 | 5 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 5.50% / 12.59% |
| 64 | 60 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.06% / 0.07% |
| 64 | 30 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.79% / 0.61% |
| 64 | 20 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 0.82% / 1.02% |
| 64 | 15 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.12% / 1.33% |
| 64 | 10 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.25% / 2.18% |
| 64 | 5 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 1.82% / 2.98% |
| 73 | 60 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 8.30% / 23.27% |
| 73 | 30 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 7.99% / 26.27% |
| 73 | 20 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 31.74% / 42.42% |
| 73 | 15 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 24.71% / 36.23% |
| 73 | 10 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 27.79% / 42.21% |
| 73 | 5 | +3.000 s (100%) | 0 s | 0.0 / 0.0 mm | 0.0 / 0.0 mm | 30.48% / 38.57% |

How to read it:
- **Drift is 0 everywhere**, and her joints and the camera are within 0.3 mm of 60 fps.
- **The picture differences are the simulations** (wall shading, strands, the stomach's stalks), which take frames of a different size:
  - 22, 44 and 64 s: by eye the same frame; wall shading shifts slightly.
  - **73–76 s:** a stalk passes across her face. The stalk's contact with her is sensitive enough that two 60 fps runs ending on a differently sized last tick already differ by 8% (ps1) or 23% (detailed).
  - **At 20 fps and below, the stalk tends to pass behind her head instead of across her face.** This was already true at 20 fps before this change (that frame rate's code path is unchanged).
  - **Worth knowing:** at 60 and 30 fps (how stills and clips are made), the stalk is across her face around 76.0 s.

## (b) Auto quality decides in about 1.5 s

- **Before:** auto quality decided after 90 frames, and only frames under 250 ms counted. That was 30 s at 3 fps, and below 4 fps it never decided at all.
- **Now:** it decides after 1.5 s of play, with at least 6 frames, counting frames up to 1 s.
- The threshold is unchanged: an average over 26 ms, about 38 fps, drops it to low.
- Checked in the browser:
  - 60 fps stays medium;
  - 30 and 10 fps drop to low at 1.5 s;
  - 3 fps drops at 2 s (its sixth frame).

## Gates

- **still_ab** against dev v40.26 at 5, 22, 35, 46, 55, 65, 72, 76 and 80 s: 0.000% on both models, except the 5 s jungle (≤0.038%, the harness's known noise). The stills step frames at 1/30 s, inside the old limits.
- **seek_test:** OK.
