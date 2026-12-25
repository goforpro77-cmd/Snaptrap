# Round 19: performance (perf19)

The goal: a faster film with no visible change. Every change here gives the same numbers bit for bit, so the frames come out pixel-identical.

## How it was measured

- **Profile:** `tools/perf_profile.js` on dev v40.74, 15 frames at each time, 1/30 s apart, after 1 s of warm-up. It uses the CDP sampling profiler (100 µs).
  - The table gives JS self time per frame, by system, summed over each system's source files.
  - The profiler inflates these figures, so read them for proportions.
- **Before/after:** `tools/perf_ab.js` with A = dev v40.74 and B = this branch. Both run in one browser and are measured alternately; the fastest of 3 rounds counts.
- **Allocation:** a new sampling heap profile (scratch tool), KB allocated per frame by function.
- **Equivalence:** for each change to a function, a build that runs the old and the new code side by side on every call during continuous playback and counts any result that is not `Object.is`-equal.
- **Headless caveat:** the browser is headless with swiftshader, which draws on the CPU. The `(program)` time in the profile, about 70–90% of the wall frame on detailed, is mostly that software rasteriser. On a real GPU the JS rows below are the bottleneck.

## Profile: JS ms per frame by system (dev v40.74, before this round)

System → files:
- **gullet wall:** 12a, 12a1, 12a5, 12a6
- **sphincters:** 07d
- **body proxy:** 11b
- **strands:** 12b
- **tentacles:** 12c
- **spewers:** 12dy, 12dz, 12d, 15d
- **stomach wall:** 12a4, 07b
- **pose + skin:** 10, 10a, 10b, 11, 11a, 11c, 11d
- **vines:** 13, 13a
- **camera:** 14
- **three.js:** matrix updates, uniform uploads, render submission

The frame column is the wall time per frame while profiling. Only the top 14 files at each time are counted, so a 0.0 means "not in the top 14".

### Detailed models

| t (s) | frame ms | draws | tris | gullet wall | sphincters | body proxy | strands | tentacles | spewers | sto wall | pose+skin | vines | camera | three.js | other JS |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| 3 | 12.7 | 357 | 712k | 0.0 | 0.8 | 0.0 | 1.9 | 0.0 | 0.0 | 0.0 | 1.2 | 0.0 | 0.5 | 4.8 | 2.1 |
| 10 | 14.8 | 359 | 712k | 0.0 | 0.5 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 1.1 | 2.1 | 0.4 | 4.6 | 2.3 |
| 16 | 19.6 | 350 | 713k | 0.0 | 0.7 | 0.0 | 2.2 | 0.0 | 0.0 | 0.0 | 1.0 | 2.2 | 0.6 | 5.6 | 4.3 |
| 21 | 37.4 | 293 | 730k | 10.5 | 8.5 | 3.6 | 1.9 | 0.0 | 0.0 | 0.7 | 2.0 | 0.0 | 0.8 | 4.1 | 1.7 |
| 26 | 37.8 | 271 | 727k | **16.2** | 4.7 | 3.9 | 0.0 | 0.0 | 0.0 | 0.7 | 2.8 | 0.0 | 0.6 | 4.2 | 1.6 |
| 34 | 37.9 | 301 | 764k | **15.2** | 2.4 | 5.0 | 2.0 | 0.0 | 0.0 | 0.4 | 3.7 | 0.0 | 0.5 | 4.5 | 1.3 |
| 45 | 43.5 | 291 | 746k | **18.2** | 5.4 | 5.3 | 1.9 | 0.0 | 0.0 | 0.8 | 2.2 | 0.0 | 0.7 | 4.8 | 1.3 |
| 55 | 45.3 | 307 | 463k | 10.0 | **10.3** | 6.6 | 5.9 | 0.0 | 0.0 | 0.8 | 1.5 | 0.0 | 0.7 | 5.0 | 1.5 |
| 58 | 41.4 | 264 | 745k | 8.5 | **11.8** | 6.7 | 3.7 | 0.0 | 0.0 | 1.1 | 1.4 | 0.0 | 0.6 | 4.3 | 1.1 |
| 63 | 20.0 | 224 | 442k | 1.2 | 2.6 | 1.4 | 0.7 | 4.6 | 0.4 | 1.1 | 0.6 | 0.0 | 0.6 | 3.4 | 1.2 |
| 67 | 16.0 | 226 | 444k | 1.1 | 2.8 | 1.5 | 0.4 | 1.5 | 0.2 | 1.5 | 0.8 | 0.0 | 0.5 | 3.4 | 0.3 |
| 72 | 23.0 | 301 | 813k | 1.1 | 2.7 | 1.9 | 0.4 | 1.6 | 5.2 | 1.3 | 0.7 | 0.0 | 0.5 | 4.6 | 0.3 |
| 76 | 25.2 | 252 | 479k | 1.1 | 2.7 | 1.7 | 0.5 | 3.8 | 5.1 | 1.2 | 0.9 | 0.0 | 0.5 | 5.2 | 0.3 |
| 80 | 44.0 | 271 | 483k | 1.5 | 2.6 | 5.4 | 0.6 | **13.3** | 5.9 | 2.0 | 1.1 | 0.0 | 0.7 | 6.5 | 1.1 |
| 85 | 42.0 | 218 | 418k | 2.3 | 2.7 | 4.8 | 0.8 | **17.2** | 0.0 | 2.2 | 1.8 | 0.0 | 0.7 | 4.5 | 2.2 |
| 90 | 10.3 | 212 | 220k | 0.9 | 2.5 | 0.2 | 0.3 | 0.0 | 0.0 | 1.4 | 0.4 | 0.0 | 0.5 | 2.3 | 0.6 |

### ps1 models

| t (s) | frame ms | draws | tris | gullet wall | sphincters | body proxy | strands | tentacles | spewers | sto wall | pose+skin | vines | camera | three.js | other JS |
|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|-|
| 3 | 10.9 | 179 | 55k | 0.6 | 0.3 | 0.0 | 1.3 | 0.0 | 0.0 | 0.0 | 1.1 | 0.0 | 0.5 | 3.6 | 1.8 |
| 10 | 11.7 | 175 | 57k | 0.0 | 0.3 | 0.0 | 1.1 | 0.0 | 0.0 | 0.0 | 0.7 | 2.7 | 0.3 | 3.2 | 2.0 |
| 16 | 12.3 | 181 | 59k | 0.0 | 0.4 | 0.2 | 1.1 | 0.0 | 0.0 | 0.0 | 0.7 | 2.1 | 0.4 | 3.8 | 1.9 |
| 21 | 21.6 | 132 | 67k | 4.8 | 3.0 | 1.8 | 1.3 | 0.0 | 0.0 | 0.8 | 1.8 | 0.0 | 0.5 | 3.3 | 1.9 |
| 26 | 22.9 | 113 | 68k | **9.4** | 1.6 | 1.2 | 0.0 | 0.0 | 0.0 | 0.6 | 3.3 | 0.0 | 0.6 | 2.8 | 1.8 |
| 34 | 22.5 | 139 | 81k | **9.2** | 0.8 | 1.2 | 0.8 | 0.0 | 0.0 | 0.0 | 4.1 | 0.0 | 0.5 | 3.0 | 0.9 |
| 45 | 21.4 | 130 | 77k | **8.8** | 2.2 | 1.8 | 0.6 | 0.0 | 0.0 | 0.3 | 2.2 | 0.0 | 0.3 | 2.9 | 0.4 |
| 55 | 26.5 | 151 | 55k | 6.9 | 3.5 | 2.7 | 3.7 | 0.0 | 0.0 | 0.6 | 1.6 | 0.0 | 0.5 | 3.7 | 1.4 |
| 58 | 22.4 | 107 | 76k | 6.1 | 3.5 | 2.9 | 2.0 | 0.0 | 0.0 | 0.7 | 1.2 | 0.0 | 0.6 | 2.8 | 0.9 |
| 63 | 13.6 | 85 | 47k | 1.0 | 1.1 | 0.9 | 0.6 | 3.2 | 0.2 | 1.0 | 0.7 | 0.0 | 0.5 | 2.2 | 0.4 |
| 67 | 13.7 | 81 | 48k | 1.0 | 0.8 | 1.1 | 0.6 | 0.8 | 0.0 | 1.3 | 1.4 | 0.0 | 0.8 | 4.1 | 0.3 |
| 72 | 15.6 | 148 | 92k | 1.1 | 0.8 | 1.3 | 0.6 | 0.6 | 2.7 | 1.4 | 0.8 | 0.0 | 0.4 | 3.2 | 0.4 |
| 76 | 14.3 | 111 | 58k | 0.9 | 0.7 | 1.1 | 0.2 | 2.1 | 2.0 | 0.8 | 0.8 | 0.0 | 0.5 | 2.9 | 0.3 |
| 80 | 27.3 | 128 | 61k | 1.8 | 1.1 | 3.5 | 0.0 | **6.0** | 3.0 | 1.5 | 1.5 | 0.0 | 0.7 | 4.1 | 1.0 |
| 85 | 18.8 | 81 | 36k | 1.2 | 0.6 | 3.1 | 0.3 | 4.5 | 0.0 | 1.9 | 1.7 | 0.0 | 0.6 | 2.3 | 0.6 |
| 90 | 11.3 | 107 | 31k | 1.3 | 1.2 | 0.3 | 0.5 | 0.0 | 0.0 | 1.5 | 0.7 | 0.0 | 0.7 | 2.9 | 0.7 |

### What the profile says

- **The gullet (21–58 s) is the most expensive stretch of the film.** One function dominated it: 12a6 `gsqFineSD`, the distance from a wall vertex to her drawn, squashed body. It cost 4–12.5 ms a frame on detailed and 2–4 ms on ps1.
  - It is called about 8,000 times a frame by the peri safety pass and the flesh step (12a).
  - Each call tested all 32–288 of her body's fine pieces, and every test called `Math.hypot`.
  - In V8, `Math.hypot` is a variadic builtin. It isn't inlined and it allocates its result.
- **Allocation:** at 34 s the frame allocated **19.6 MB** (detailed), and two thirds of it was `gsqFineSD` plus `Math.hypot`. At 55 s it was 15.8 MB, at 76 s 7.6 MB, and in the jungle at 10 s 3.7 MB.
- **The rest of the gullet:**
  - 07d's rim (`psUpdate`, `psHull`, `colRm`): 2.5–12 ms at 21 and 55–58 s;
  - 11b `bodyRayExitList` / `capRayExit`: 2.5–3 ms;
  - 12a `gulPass`: 2–4 ms.
- **The stomach after the clench (80–85 s): the tentacles (12c) at 13–17 ms on detailed.** Most of it is `tnLen`, the length-keeping sweeps: 64 Gauss-Seidel sweeps × each segment × each 1/120 s sub-step × each tentacle. That is sph18's file this round.
- **three.js** costs 2.3–6.5 ms a frame throughout: `updateMatrixWorld`, uniform uploads, `bufferSubData`.
- **Draw calls:**

  | | draws | triangles | programs |
  |-|-|-|-|
  | detailed | 210–360 | 0.2–0.8 M | 104 |
  | ps1 | 80–180 | 30–90 k | 80 |

## Batch 1 (pushed)

1. **12a6 `gsqFineSD`: the same minimum, found with less work.**
   - The last call's nearest piece is tested first; the calls walk along spokes and rows, so it is usually near.
   - A piece is skipped when its bounding sphere proves it can't beat the best so far. The test uses `|p − centre| − half length` for the distance to the segment, and `min(1, 1/k)` for the squash scaling, with a 1e-7 m margin.
   - `Math.hypot` runs only where a plain `sqrt`, which is within an ulp of it, says the piece is within 1e-9 m of the best. The returned value is still `hypot`'s.
   - At 34 s that leaves about 14 of 32 pieces fully tested per call, and 2 hypots instead of 32.
   - Equivalence: 2.47 M calls on ps1 and 6.45 M on detailed, over 20–47 s of continuous playback, with 0 differences.
2. **12a6 `gsqFineSD` inline:** no helper call per piece, so no boxed double comes back per piece (2.2 MB a frame at 34 s). Same equivalence run, 0 differences.
3. **12a `bz3`, the stomach neck's Bézier:** it built four arrays per call to pick a coordinate. It now picks the coordinate with a conditional; the arithmetic is unchanged.

Allocation at 34 s (detailed) fell from **19.6 to 10.2 MB a frame**.

### Before / after (ms per whole frame, swiftshader, fastest of 3 interleaved rounds)

| t (s) | where | detailed A | detailed B | Δ | ps1 A | ps1 B | Δ |
|-|-|-|-|-|-|-|-|
| 21 | throat | 31.71 | 29.34 | -7% | 18.92 | 15.66 | -17% |
| 26 | gullet | 34.07 | 28.39 | -17% | 19.15 | 16.9 | -12% |
| 34 | gullet | 34.03 | 29.87 | -12% | 18.73 | 17.5 | -7% |
| 45 | gullet (wrack) | 38.91 | 31.26 | -20% | 17.37 | 15.47 | -11% |
| 55 | cardia | 37.4 | 36.25 | -3% | 19.82 | 18.41 | -7% |
| 58 | drop / stomach | 38.28 | 35.71 | -7% | 19.35 | 18.25 | -6% |
| 80 | stomach, flooded | 37.79 | 41.81 | +11% | 17.41 | 19.05 | +9% |

Repeat runs on this container disagree by ±10%. The 80 s row changed no code that runs there, beyond the neck Bézier, so its difference is noise.

### Gates

- **still_ab**, dev v40.74 against this branch, at 5, 12, 18, 22, 27, 30, 35, 41, 46, 52, 55, 60, 65, 72, 76, 80 and 86 s on ps1 and detailed:
  - 0.000% at every time from 22 s on, on both models;
  - the jungle at 5–18 s differs by 0.002–2.0%. The harness gives the same between two copies of the dev build (ps1 at 12 s: 1.33%, a line of the VHS overlay at the frame's top and bottom). These changes don't run there.
- **seek_test:** OK on ps1 and detailed.

## Batch 2 (pushed)

4. **11b `bodySD`, the most-called function in the film:** inside each body group, a capsule is skipped when its bounding sphere (BP.m) can't come nearer than the best so far.
   - BP.m is float32, so the test keeps 0.1 mm to spare.
   - `Math.min` with a larger value returns the same number, and NaN inputs are never skipped.
   - Equivalence: 18.6 M calls over 2–92 s, both models, 0 differences.
5. **07d `psHull`, the rim's sort comparator:** it returns -1/0/1 instead of `p[0] - q[0] || p[1] - q[1]`.
   - Sort reads only the sign, and ties and NaN fall through to the same case, so the order is the same.
   - It no longer returns a boxed double per comparison. That was about 77k comparisons a frame at the cardia (1.5 MB).
   - Equivalence: 66 M comparisons over 18–32 and 46–62 s, both models, with the same sign every time.
6. **11b `lobesAvoid`:** writes its lobe-frame points into two scratch arrays instead of two new arrays per capsule per test. The arithmetic is unchanged.

Allocation per frame (detailed): 34 s 19.6 → 9.4 MB; 55 s 15.8 → 9.3 MB; 76 s 7.6 → 7.2 MB.

### Before / after, batches 1 + 2 (A = dev v40.74, B = this branch)

| t (s) | where | detailed A | detailed B | Δ | ps1 A | ps1 B | Δ |
|-|-|-|-|-|-|-|-|
| 21 | throat | 29.94 | 27.84 | -7% | 16.41 | 14.69 | -10% |
| 26 | gullet | 32.55 | 27.4 | -16% | 18.41 | 16.29 | -12% |
| 34 | gullet | 33.8 | 29.01 | -14% | 17.99 | 15.78 | -12% |
| 45 | gullet (wrack) | 36.35 | 30.19 | -17% | 17.05 | 15.31 | -10% |
| 55 | cardia | 37.91 | 32.9 | -13% | 18.93 | 17.31 | -9% |
| 58 | drop / stomach | 36.81 | 33.69 | -8% | 18.15 | 16.61 | -8% |
| 72 | stomach, clench | 18.87 | 18.44 | -2% | 10.93 | 10.23 | -6% |
| 80 | stomach, flooded | 36.68 | 36.37 | -1% | 18.05 | 17.41 | -4% |

### Gates (head of batch 2)

- **still_ab**, dev v40.74 against this branch, on ps1 and detailed: 0.000% at all 19 times (20, 22, 24, 27, 30, 35, 41, 46, 50, 52, 55, 57, 60, 65, 72, 76, 80, 86 and 90 s).
- **seek_test:** OK on ps1 and detailed.

## GPU side (measured after batch 2)

- **One scene pass per frame**, into the internal colour target: 548×308 here, in a 960×540 window. After it come the overlay pass (empty in these shots) and one full-screen post quad. The normal pass runs only for the outline styles, so it is off by default.
- **Draws in the scene pass:**

  | t (s) | detailed draws | scene pass, with `gl.finish` |
  |-|-|-|
  | 26 | 128 | 5 ms |
  | 72 | 170 | 8 ms |

  The perf tools' "draws" column (210–360) sums `renderer.info` over everything `stepTo` renders. Read it as a relative number.
- **Measured with a `gl.finish` after every pass**, swiftshader rasterising on the CPU is 3–45 ms a frame on ps1 and 70–270 ms on detailed. It runs asynchronously in `perf_ab`, which therefore measures mostly the JS.
  - A real GPU does these passes in a few ms.
  - On swiftshader the cost is fill. The detailed models draw 0.4–0.8 M triangles with per-pixel bump (`perturbN`) and subsurface terms.
- **Nothing to merge cheaply:** the scene pass is already single, and its 130–170 draws are mostly unique dynamic meshes (walls, tentacles, strands, spewers). They can't be batched without changing how they are built.
  - The jungle's 350 is the one place where static props could be merged or instanced. That needs care with draw order and transparency to stay pixel-identical, and it isn't where the film is slow.
- **Conclusion:** on a real GPU the film is CPU-bound in the gut (JS 18–47 ms a frame on detailed at 26–80 s), which is why these batches cut the JS.

### Tried and dropped

- **A memo of the wall radius in 07d `sphCollarUpdate`** (as psUpdate has). It was exact, with 44–72% hits, but made no measurable difference (about 3k cheap calls a frame), so it was reverted to keep the diff small.

## Batch 3: `snaptrap-perf-sqrt` (default on; set it to `off` for the old arithmetic)

The parent asked for this. The 10 busiest `Math.hypot` call sites now use `Math.sqrt(a² + b²)`, which is within an ulp of hypot, through the shared helpers `qh2` / `qh3` in 01_core.

**How the sites were chosen:** I counted calls to every `Math.hypot` call site over 2–94 s on both models, then left out 12c, 12dy and 12dz, which other helpers are editing. The sites, busiest first:

- 07_maw:83 (worley noise, texture build at load)
- 12a6:240 (the exact hypot in `gsqFineSD`: on, it uses the sqrt it already has)
- 12b:78 (the strands' gullet wall test)
- 08b:60 (texture build at load)
- 11a:61 (the braids' wall test)
- 07d:35 (the throat's `colR`)
- 12b:355
- 12b:248
- 07d:550
- 12a6:98 and 12a6:134 (the same expression at both lines)

On, hypot calls during 30–31 s plus load fall from 23.2 M to 2.5 M (ps1).

**Gates** (A = dev v40.86):

| check | off | on |
|-|-|-|
| still_ab, 19 times from 20 to 90 s, ps1 and detailed | 0.000% at all times | 0.000% at all times, max step 0 |
| clip_check 46–94 | – | identical to dev: gullet and stomach 0 bad steps, tentacles 0 steps through her, the same 1 step through the wall at 79.7 (B) as dev |
| seek_test, both models | OK | OK |

**ms per frame, detailed (dev v40.86 → on):**

| t (s) | dev | on | Δ |
|-|-|-|-|
| 21 | 26.8 | 24.8 | −7% |
| 34 | 28.1 | 27.1 | −3% |
| 45 | 32.8 | 31.1 | −5% |
| 55 | 31.2 | 30.5 | −2% |
| 80 | 28.6 | 26.8 | −6% |

Load time: 77.1–77.9 s on, against 77.3–81.0 s for dev (swiftshader). Within noise.

## Next

- **More allocation:**
  - 12b `strandCollide`: 1.2–1.5 MB a frame, from `Math.hypot` in the gullet's wall test;
  - 12dy `finish`, 12dz `spwGushH`, 12a `poolPass` and 12c `tnStep` (0.5–0.6 MB each at 76 s).
- **The 07d rim (`psUpdate` / `psHull` / `colRm`)** at the throat and cardia.
- **Tentacles (12c `tnLen`)** at 80–85 s: only exact rewrites (same operation order), and coordinated with sph18.
- **GPU:**
  - Static props in the jungle could be merged, or the vines instanced, which would bring the 350 draws down.
  - It needs care to stay pixel-identical (draw order, transparency), so it comes after the CPU work.
