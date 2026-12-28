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
   - **Batch 4:** slow contraction bands roll along the chamber in place of its uniform swell, before the clench.
4. **Fins at the edge of the sight-line window.** The wall is pushed out of the line from the lens to her face along its own spokes from the centre.
   - A spoke grazing that cylinder's side exits at its far end, capped at 0.6 m. Its neighbour, which misses the cylinder, is not pushed at all.
   - Adjacent columns stood 0.5 m against 1.45 m from the centre (77.2: a fin of wall beside the frame).
   - **Batch 2:** the push is capped at 2.5 × how deep the point sits inside the window (`STO19_EYEK`), so it falls to nothing at the window's edge.
5. **The clench doesn't read on the film lens.** In "The walls close in" (76.73) and "The ring hits (her face)" (77.47), the wall is a blurred red backdrop 1 m and more behind her.
   - Ring 4 closes on her body, but those lenses hold close on her back and face.
   - This is partly the wall (it closes to STW_RMIN round the axis, not visibly onto her shoulders in frame) and partly framing (cam19).
   - Next: measure the wall-to-her gap at those lenses and bring the ring's shoulder in where the lens sees it.
6. **Pops left at 79–85 s, traced.** After batch 2, p99.9 was 37–163 mm/frame here.
   - **The flesh copied the clamp's one-frame throws exactly (batch 3).** Where her clamp pushes the target out past her, the flesh took the target as it was.
     - A limb crossing a spoke from the centre threw the target up to 0.3 m out for one frame. The wall went with it, then fell back over ~6 frames (84.5: vertex 2269, A 803 → 1090 mm).
     - Under sto19 it moves only as far out as it takes to clear her drawn surface: her proxy plus the larger of each part's wall pads, BP.wp / BP.sp (`stoSDw`).
     - At 83.6–85.4 the p99 halves (4.64 → 2.42 within shots).
   - **Her tail tip jumps, and the wall follows it correctly (lab18).** The biggest pops left (81.66, 84.61–84.64, 85.0; 250–320 mm) are the wall following her own tail tip.
     - `tail7` moves 272 mm (81.663), 399 mm (84.638) and similar in one frame. The wall wraps it, as it must, so it can't be fixed in the wall.
     - Needs lab18: tail 11a.
7. **The splash and the pounding (61–63 s), traced.**
   - **62.2–62.7: the despike band again, on the neck's rows.** Batch 1 left the neck's rows to the old band, to keep the cardia's pleats. Row 6 dropped in and out of it, 78 mm a frame (62.65).
     - **Batch 5:** the pleats are gone by T_FALL, so from T_FALL + 0.3 the despike covers every row from 2, every frame. 62 s p99 0.94 → 0.72, 63 s 2.17 → 2.06.
   - **61.25–61.4 (the drop through the cardia, p99.9 34–190 mm): the neck's rows wrap her falling hand exactly.** The neck rows are laid round her, not sprung, so they move with her hand at its speed.
     - That is the cardia's neck logic (shared with sph18's pass). Not changed.
8. **Tentacles against the wall:** clip_check's worst tentacle ring is 9.0 mm into the wall (W, 80–85 s). There are 0 steps over its 1 mm threshold, so it is reported but not counted. Not yet looked at in motion.

## Numbers

Wall jitter, mm/frame, near her (within 1.6 m of her pelvis, not within 0.5 m of the lens), 61.2–88.6 at real speed, detailed:

| | p95 | p99 | within shots p95 / p99 | p99.9 at 77 s | p99.9 at 84 s |
|---|---|---|---|---|---|
| base (v40.74) | 0.33 | 3.78 | 0.31 / 3.55 | 107.7 | 134.3 |
| batch 1 | 0.14 | 2.68 | 0.13 / 2.56 | 34.4 | 181.4 |
| batch 2 | 0.15 | 2.65 | 0.15 / 2.53 | 28.3 | 163.3 |
| batch 3 | 0.09 | 1.82 | 0.09 / 1.74 | 26.9 | 139.2 (her tail: item 6) |
| batch 4 (bands) | 0.09 | 1.87 | 0.09 / 1.78 | 20.5 | 139.9 |
| batch 5 | 0.08 | 1.62 | 0.08 / 1.55 | 21.0 | 139.4 |

Per second, p99 (base → batch 3):

| s | 62 | 63 | 77 | 79 | 80 | 81 | 83 | 84 | 85 |
|---|---|---|---|---|---|---|---|---|---|
| p99 | 2.52 → 0.54 | 6.76 → 3.05 | 7.76 → 2.39 | 4.40 → 2.43 | 5.28 → 3.00 | 9.95 → 5.93 | 3.77 → 1.93 | 9.62 → 2.95 | 4.09 → 3.27 |

Gates (batch 5, the same for 3 and 4):
- clip_check 46–92, detailed: 0 bad steps. Stomach worst 0.0 mm; tentacles 0 steps through her or the wall.
- still_ab with sto19 off against v40.74: 0.000% at every time tested.
  - ps1 at 52, 56, 62, 66, 70, 77.2, 81, 84, 87.
  - Detailed at 56, 66, 77.2, 84.
- seek_test ps1 and detailed: OK (batch 2).

Clips (film lens, 30 fps, real speed, before | after):
- `docs/img/r19/sto19_b1_film_76.6-79_before-after.mp4`: the clench lands.
- `docs/img/r19/sto19_b3_film_80.5-87_before-after.mp4`: the flood, the rise and under. It includes the film's cross-section (80.84) and "Under (section)" (86.2), the second angle.

Other angles: the engine's fixed lens inside the gut shows only purple murk, and with the spewers on it throws in 12dz `profile`. Raw renders from an orbit lens didn't take the lens. So the second angle here is the film's own cross-section shots. tools/sto_clip.js has `fix:` and `follow:` modes, but neither works in the gut yet.

## Batch 4: rolling bands (item 3), default on

`snaptrap-sto19-bands` = on (default) | off. It only does anything with sto19 on.
- While she is in the chamber (T_FALL..T_SPLASH in; gone a second before the clench), stoGoals' uniform swelling is replaced by slow contraction bands. They roll from the cardia to the exit, with no net swell.
  - Settings: STO19_BK 1.3 bands a length, STO19_BW 1.25 rad/s (about 0.7 m/s along the chamber), STO19_BA 0.05 deep.
- The first try ran into the clench, and the cage's springs carried the bands into it. A tentacle (B) then went 2.2 mm through the wall at 78.2. They now fade out over T_CLENCH − 1.6 .. − 0.6.
- Gates:
  - clip_check 46–92 with bands on: 0 bad steps.
  - Jitter 0.09 / 1.87 (p95 / p99), the same as batch 3.
  - still_ab with sto19 off: unchanged, 0.000%.
- The effect is subtle: the section's cut rim shifts slowly (64.5–64.7). Clip: `docs/img/r19/sto19_b4_film_63.9-66.6_before-after.mp4`.

## Tools

- `tools/sto_jit.js`: the stomach wall's jitter.
  - Prints p95 / p99, the same within shots, and p95 / p99 / p99.9 per second.
  - `--top 1` lists every pop over 15 mm, with its vertex, its distance off her and its distance from the lens.
- `tools/sto_clip.js`: a real-speed clip, on the film's lens (`--cam director`).
- `tools/sto_probe.js`: chosen drawn vertices traced per frame through the wall's stages.
  - The stages: target A, after the flesh B, drawn D.
  - For each: the distance from the centre and the motion in mm. Also the nearest part of her and its motion, and the despike's row band.
  - It reads `window.__stoCap`, a capture hook in 12a stoPass that does nothing unless that global is set.

## Batch 6 (work in progress, not for merge): #18, the clench closing on her

Behind `snaptrap-sto19-clench` (default **off**; off is pixel-identical to the merge plus the phase fix, still_ab 0.000% at 62, 70, 79.5, 80.8, 83 and 86). Measured on the v40.84 clock (clench 78.25..); dev v40.97 moved it to 114.75.

What it does (12a4):
- **The hold:** from T_CLENCH the chamber's slices close to her outline (RH) where she lies, at STO19_HOFF off between squeezes.
- **Steeper limb tents:** the limb tents fall with their own height (STO19_FK), so a limb doesn't inflate whole bearings.
- **Low-pass:**
  - Per point, the hold's depth is low-passed (STO19_TAU 0.06 s).
  - It closes no faster than 4 m/s and lets out no faster than 0.6 m/s (clamp18's idea).
  - It never goes inside her outline or a tentacle's sheath.
  - The sheath is wider for 0.25 s after a tentacle comes on.
- **The press:**
  - Points are drawn off their slice toward the nearest torso capsule, to 3.5 cm off it, fading from 0.15 m to 0.5 m.
  - The press is low-passed the same way.
  - It never goes into her padded surface (stoSDw) or into the tentacles' rings (a 0.2 m hash).
- **The sight guard:** a hold or press move is refused if it enters the cone from the lens to her trunk and face, or comes nearer the lens inside 1.2 m.

Findings, all on the v40.84 clock. Contact = the share of squeeze frames in which a wall vertex comes within 8 cm of a torso capsule.

| version | contact in squeezes | gates |
|---|---|---|
| no hold | 26% | — |
| hold + press, no tentacle or sight guards (non-film camera) | 72% | 17 stomach steps (braid −287 mm), 73 tentacle steps, jitter p99 9 mm |
| guarded, no sight guard (m23) | 38% (non-film camera); squeezes closer than between, 95 vs 135 mm | clip_check 0 / 0, jitter p95 0.11, p99 2.58 |

- **m23 still fails on the film lens:** at 80.7–81.1 on the film lens the closing wall fills the frame and hides her.
- **The sight guard keeps her in view but takes back the gain:** contact on the director camera falls to 23–26% (no gain), with 1 stomach step (finger −15 mm at 81.5) and 3–4 tentacle steps (L1 at 81.3).
- **Conclusion so far:**
  - On the film lens, the wall between the lens and her can't close without hiding her. The tentacles at her waist block most of the rest.
  - Contact has to come from the far side and the flanks, which needs the tentacles' roots to give way (sph18 and acid18) and cam19's framing.

## Batch 7: merged dev v40.98; the sways on the story clock (round 20)

- **Merge:** dev v40.98 is merged (the feeler-taunt insert 3.4 s, both beats on). Anchors on this build: T_FALL 66.1, T_CLENCH 118.15, T_FLOOD 120.75, T_STILL 127.85, T_BLACK 129.25.
- **`snaptrap-sto19-clock` (default on):** the chamber's sways run on the story clock, evT(t) minus every insert the T_ anchors carry (the feeler taunt and the peri folds):
  - stoGoals' swells;
  - the rugae's roll;
  - the rugae's murmur (gutS.ra).
- They glide over both beats with no kink and land at the clench on the phase the clamp and the tentacles were tuned against.
- **Off check:** with the key off, still_ab against dev v40.98 is 0.000% at 66.5, 75, 105, 118.5, 125 and 128.5.
- **The clench's work stays behind `snaptrap-sto19-clench`, default off (batch 6).**

**Wall jitter, 66–131 at real speed (detailed):**

| build | p95 (mm/frame) | p99 (mm/frame) |
|---|---|---|
| dev | 0.06 | 0.93 |
| this | 0.05 | 0.84 |

Through both beats (76.5–113) there are no wall pops; the worst second's p99 is 2.3.

**seek_test:** ps1 and detailed OK.

**clip_check 49.4–131 (detailed):**
- Stomach: dev has 6 bad steps, this build 8. All of them are her tail in the everter beat (105.2, 107.4–107.65).
- Tentacles: 0 steps through her or the wall.
- The wall itself keeps 0–50 mm off her padded proxy through 105–106 (target, flesh and drawn). Her tail mesh leaves its proxy: the tail-tip jumps reported to lab18. Not the wall's.

## Batch 8: the clench presses from behind and the flanks, never across the lens (opt-in: `snaptrap-sto19-clench=on`)

Merged with dev v41.02. T_CLENCH is 119.65; the squeezes start at T_CLENCH + 0.35 + k·1.55.

What changed since batch 6 (12a4; the flesh's release in 12a):
- **Sight guard, in camera space:** while the clench is on, the hold and press may not move a wall point that is:
  - on screen and nearer the lens than her trunk or face (her centre depth);
  - in the cone from the lens to her, up to 0.3 m short of her;
  - inside half her distance to the lens.

  A point that starts in or within 0.1 m of that zone keeps exactly the old wall's place. The old guard (a cone to 0.35 m around her, no screen test) let the press wrap her lens-facing side and hid her for a whole shot (121.2–122.0).
- **Measured from the old wall:** with the clench on, the outline is tented twice. The default fall is the guard's reference (no-clench position). The steeper fall (STO19_FK) is used only while the hold is on, so nothing changes before the clench. Before this, ps1 had new faults at 82.3, 98.5 and 116.9.
- **Never further out:** the hold never leaves the wall further out than the wall without the clench.
- **Tentacle berths:**
  - A tentacle that has just come on gets a 0.45 m berth for 0.25 s.
  - A lashing tip (faster than 2 m/s) gets 0.12 m on its last third for 0.25 s. W's tip jumps 0.4 m per 0.05 s at 119.65.
  - The press keeps 0.1 m off every ring; the sheaths stand 0.07 m wider in the hold.
- **Flesh near the lens:** with the clench on, the flesh lets go at full speed within 0.8–1.4 m of the lens, so a cut never finds the wall still in front of it.
- **`stoClenchSq(t)`:** 0..1, the squeeze on the wall now (0 with the key off). For sph18's lanes and lab18's pose.

Contact on the film lens (director camera; share of squeeze frames with the wall within 8 cm of a torso capsule):
- v40.99: 8% off, 20% on.
- v41.02, with sph18's 2.25-turn helix: 8% off, 14% on.

The clip shows the walls closing in from the sides and behind; she stays in view throughout: `docs/img/r19/sto19_b8_film_119.5-127.5_clench-off-on.mp4`.

Gates (v41.02):
- still_ab with the key off (the default) against dev: 0.000%.
- clip_check 49.4–132.5:
  - ps1: identical to dev (dev's own foot fault at 60).
  - detailed, key on: stomach 0. Tentacles 1 step through the wall (C −14.6 mm at 120.8) and 1 through her (L2 −16.6 mm at 121.7).
  - detailed, key off: 2 tentacle steps through the wall of its own (L1 at 125.1, dev's helix).
- Wall jitter 66–132.5 with the key on: p95 0.08, p99 1.36 mm/frame (dev 0.06 / 0.93).
- seek_test ps1 and detailed: OK (v40.99).

Not yet the target (50% and 0 clip steps on both models). It needs sph18's lanes off her flanks (in progress), using stoClenchSq.

## Batch 9 (r20, WIP, opt-in): qa's outline measure, and the ray press (`snaptrap-sto19-clench=on`, `snaptrap-sto19-ray`)

qa could not tell the clench on from off on the film lens. Measured with qa's metric: share of her outline whose neighbouring wall is within 3 cm (tools/sto_sil_probe.js, run with tools/sto_pe_render.js; lens side and acid/tentacles excluded).
- **On dev head:** 0% with the clench off and 0% with it on (batch 8).
- **Gap from her outline to the wall behind it:**
  - median 48 cm (off) and 48 cm (on) in the squeezes;
  - p10 19 cm.
- **Why:** batch 8 pressed her flanks and back in 3D, but the lens sits 0.4–0.9 m off her and sees the wall 20–50 cm behind her outline.

**The ray press** (12a4 stwRayShow; 12a calls it between the display despike and sbShow):
- **What moves:** each squeeze brings wall points forward along their own ray from the lens:
  - points just outside her silhouette (her proxy's 35 capsules in camera space) come up to her rim's depth;
  - points behind her come up to just behind her back.
- **Why it can't cover her:** a point moved along its ray keeps its place on screen, so it can never come over her. This holds by construction (the clip confirms she stays in view).
- **Why on the display side:** done in the cage, the despike read the moved points as spikes and pulled their neighbours sideways over her.
- **Motion:** slow, heavy ease (0.22 s in, 0.4 s out), snapped at cuts.
- **Margins:** keeps 1.4 cm off her proxy and off the tentacle rings.

Results (clip `docs/img/r19/sto19_b9_film_122.4-125.6_raypress.mp4`: b8 | tuned | full strength):

| | gap median | gap p10 | within 3 cm |
|---|---|---|---|
| tuned | 28 cm | 14 cm | 0% |
| full strength | 27 cm | 13 cm | 1–8% |

At full strength the lit wall visibly comes up round her; the tuned version is subtle.

**The limit:** the drawn stomach mesh's edges near her are 5–17 cm (median 10 cm). A triangle bridging her rim and the wall behind her can't come within 3 cm of her outline. 60% within 3 cm needs a finer wall there: a local contact skirt or more rows round her. That is a structural decision, put to the parent.

Gates: the default (clench off) is pixel-identical to dev head. seek_test ps1 and detailed: OK. clip_check of the ray press: not yet run.

## Batch 10 (r20, WIP, opt-in): ray press toward the parent's loose target. Not gated

Parent's target: median outline-to-wall gap ≤ 12 cm at the squeeze peaks, ≥ 50% within 10 cm. Plus no pop at cuts, off in X-ray/section shots, and 0 new clip steps.

Changes in this batch:
- **Measure:** acid in front of the wall is excluded too. The acid doesn't write depth, so the probe renders its own depth pass for it.
- **Ray press:**
  - Each point keeps its last full move, and the release eases that out (0.4 s).
  - At a cut the press restarts from 0 and eases in over 0.15 s.
  - Off in X-ray and section modes.
  - Band widened to 0.6 m.
  - Moves are tested along their whole path against her proxy, the tentacle rings, and spheres at her extra rig nodes.
  - A sideways gather toward her outline was tried and removed (the wall folded over).

Results at the squeeze peaks (all frames, including cut frames):

| | median gap | within 10 cm |
|---|---|---|
| clench off | 45 cm | 1% |
| ray press | 20–25 cm | 6–9% |

Per frame within a shot: 60 cm → 15–20 cm (overhead shot 9 cm).

clip_check 119–135 with the press on fails:
- detailed: 22 stomach steps (ears, tail, braid, shoulder) and 30 tentacle steps through the wall;
- ps1: 66 stomach steps.

With it off: 0 / 0.

Cause: her ears, tail, braid, hair and coat stand well outside her capsule proxy. The rig-node spheres sit at group origins and don't cover them. Next (put to the parent): a hash of her real skinned geometry during the squeezes.

## Batch 11 (r20, WIP, opt-in): her real outline for the ray press (parent's option 1). Merged with dev v41.06

- **Outline samples:** built once from her drawn meshes. Each extra bone gets a sphere sized to the vertices it carries, plus up to 3 skinned samples (`boneTransform`). The extra bones are the ears, tail, braids, hair, coat and bandana tails. The hat and pack get 8 farthest-point vertices each. That's 224 spheres on detailed and 152 on ps1. They're updated each frame during the squeezes (half rate on phones) and cover 97–100% of her tail, ear, braid and hair vertices.
- **No frame lag:** the samples taken during the wall pass match her drawn pose exactly.
- **Path tests:** a move is tested exactly against the spheres along its segment, and against the tentacle hash every 3 cm.
- **Screen-space floor:** a point whose ray passes within 12 cm (one wall cell) of an outline sphere or tentacle ring, on screen, stays behind it. Without this, the triangles between moved points covered her tail and ears from the lens and left them outside the wall.
- **Lens inside only:** the press is off unless the lens is inside the chamber. The 126.3–127.5 cutaway's lens is out in the earth, and the press moved the wall through her pelvis there (−28 cm).

clip_check 119–135, press on:
- **detailed:** 3 stomach steps, the nose and jaw at 127.5–127.6. These come from batch 8's hold: they also show with the ray press off, and are new on v41.06. Plus 4 tentacle steps (W at 123.65).
- **ps1:** stomach 0, plus 1 tentacle step.

Film-lens probe at the peaks:

| | median gap | within 10 cm |
|---|---|---|
| clench off | 50 cm | 1% |
| clip-safe press (12 cm pad) | 36 cm | 1% |
| 6 cm pad (clip_check worse: 5/7 stomach steps) | 32 cm | — |
| unsafe press (batch 10) | 20–25 cm | — |

The tentacles bind her flanks 3 cm off her, and the wall must stay behind them, so the safe press can't reach her outline there. The parent's target (≤ 12 cm, ≥ 50% within 10 cm) isn't reachable with 0 clip steps on this mesh.

## Batch 12 (r20, opt-in): clench clip-clean, and safe after a seek

The clench stays opt-in (`snaptrap-sto19-clench=on`). With it off the build is pixel-identical to dev v41.06.

clip_check 119–135, clench on: 0 stomach steps, 0 tentacle steps through the wall and 0 through her, on both detailed and ps1.

What changed:
- **The press is off while the lens is outside the chamber.** Its memory also resets when the lens comes in or goes out. The 126.3–127.5 cutaway's lens is out in the earth, and the press it carried (and kept) had pushed the wall through her crown on detailed: −14.5 mm at 127.55.
- **Her face is sampled.** The head bone and its children get 18 farthest-point samples plus a sphere. The hold and press test every move against her outline samples.
- **The tentacles' drawn radius (sph18):** 1.2·r along the body and 1.7·r over the first two rings at the root. STO19_TPP is 0.08 and the lashing-tip berth STO19_TWL is 0.08. W's lash no longer passes through the wall.
- **Seek fix.** Taken in one go, without its low-pass and rate cap (any frame with no time step: a seek, or still_ab's repeated step), the hold closed up to 1.6 m over the lens at 124.6, and the wall filled the frame for about 0.1 s. It now sits out such frames and closes at its capped rate once play resumes.
- **New tool:** `tools/sto_play_sheet.js` takes stills by playing in 1/30 s steps instead of seeking, because the hold is low-passed. The still sheet is `docs/r20_sto_sheet/clench_off_on.png`.

Contact, measured as the parent asked: the gap from the wall to the union of her and the coils wound on her (`tools/sto_sil_probe_union.js`, film lens, squeeze peaks):

| | median gap | within 10 cm |
|---|---|---|
| off | 49 cm | 2% |
| on | 40 cm | 2% |

The target is ≤ 15 cm with ≥ 40% within 10 cm. It is not met: the clip-safe press is too timid.

## Batch 13 (r20): the churn that never stops (user: "the stomach doesn't seem to have waves at all"). Default on

The toggle is `snaptrap-sto19-peri` = on | off. With it off, the build is pixel-identical (still_ab 0.000% vs dev v41.06).

**What was there:** 5 scripted rings, at 69–72 (three) and 122–125 (two), plus a churn that ends before the clench. Between about 73 and 122 the wall stood still.

**Now:** from the fall to the end, slow waves travel the wall from the cardia end to the far end:
- **Spacing:** 0.42 in axis place apart, about 2.4 on the wall at once.
- **Timing and depth:** a 3.6 s period, 12 cm deep at a crest, a little uneven round the wall.
- **Squeeze underneath:** a slower whole-chamber squeeze and relax (5 cm, every 11 s).
- **Clench:** half as strong again round it.
- **Between crests:** the wall gives outward up to 5 cm (after the fall), so it moves even where it is clamped onto her.
- **Crests shade darker:** the same as a ring's muscle.

It never goes past her outline target, her drawn surface (the ears' and tail's pads), or a tentacle ring. It stays off below the acid, off near the lens, and fades out within 0.6–1.2 m of the cardia mouth. It is pure in t, so it's seek-safe.

**Gates:**
- clip_check 62–135: 0 stomach steps, 0 tentacle steps through the wall and 0 through her, on both detailed and ps1.
- Faults found and fixed along the way:
  - her ear at 124.9: fixed with the stoSDw check;
  - tentacle C at 125.15: fixed with the ring hash;
  - her tail in the throat at 65.85: the outward relax waits for the fall.
- Stomach wall jitter (tools/sto_jit.js, wrack measure) p99, on vs off: 100–106 0.97 vs 0.81; 123–129 3.71 vs 3.56 (bar 5).
- seek_test: ok on ps1 and detailed.

**Measured motion** (drawn wall in view on the film lens, on vs off, ps1, median / p90): 64–66 1 / 4 cm; 70–73 1–3 / 3–10 cm; 100–106 1–5 / 6–11 cm; 115–116 1–2 / 5–9 cm; 123–125 up to 5 / 15 cm. It is about 0 in 74–76, 85–87 and 126–132. There the visible wall already hugs her or the lens is close, and the waves have no room in.

**Not done yet:**
- A stronger read in those shots.
- The pool answering each wave (the acid is acid18's).
- Folds deepening on the crest beyond the shading.
- Phone cost, not measured.

**Files:**
- Strips: `docs/r20_sto_waves/strip_<model>_<70|100|123>.jpg` (6 fps, OFF row over ON row) and `strip6fps_*.mp4`.
- Real-speed clip: `realspeed_ps1_100-106.mp4`.

## Batch 14 (r20): section fill, part 1 (the user: "the fill in the cross sections didn't really work … the gullet sections are still visible as multiple discrete sections")

The toggle is `snaptrap-sec-fill` = on (default) | off. With it off, the build is pixel-identical (still_ab 0.000% at 39.5, 64 and 105).

**BEFORE sheet:** `docs/r20_sec/before_ps1_marked.jpg` (faults circled), plus `before_*_all_sections.jpg` with every section shot.

**Cause of (B), the pale sleeves at 39.5 and 47.0:** the gullet's cap (15b `xrCapMatW`) drew both sides of its shell within 30 cm of the cut. That test includes the section bound's ends, so at each end of the slab 30 cm of the shell's lit outside wrapped the uncut tube: a smooth pale sleeve with a rounded end.

**Cause of (A), the thin ribbon:** the "fill" was the inside of a shell only 4.5 cm out, shaded at its own slant.

**Now:**
- The cap shows only where the section's plane itself cuts, inside its bound, so there are no sleeves.
- The shell stands 10 cm out.
- Its inside is shaded as the flat cut face. The shading is computed at the point where the view ray crosses the plane: a pale coat deepening to a dark core with depth into the cut, with circular muscle rings.
- The outer skin by the cut is shaded as the slab's outer coat.
- The gullet's and stomach's lining is shaded the same way on its outside within the band.
- Only what wins the depth test is filled, so nothing new is covered.

**Not done yet:** where the slab is seen edge-on, the cut shows as two bands with a dark gap between them (47.0). A ray that crosses the cut inside the wall and runs toward the cavity meets the lining's outside, which is drawn as the veined exterior. Next: a closed outer skin over the section, drawn with the gullet's own material and tapering into the wall at the bound's ends, so the lining's outside there is only ever seen through the cut.

**After:** `docs/r20_sec/after_batch1.jpg` (before | after, both models).

## Batch 15 (r20): section fill, part 2

- The lining's outside, seen through the cut face, is now filled as cut flesh. It is filled only where the view ray crosses the plane inside the wall, judged by the ray's distance from the gullet's centre line (46 points from 07a's centres) or from the chamber's centre for the stomach.
- The cap's inside is no longer limited to 35 cm from the plane, so the slab stays solid where it is seen edge-on.

**Sheets:** `docs/r20_sec/after_{ps1,detailed}_all_sections.jpg`, before | after for all 15 section shots. The inside shots (100.0, 115.0) are pixel-identical.

**Gates:**
- With the toggle off, pixel-identical to dev (0.000%).
- seek_test OK on both models.
- No shader errors on either model.
- Render-only change: no geometry moved, so clip_check is unaffected.

**Still open:**
- 73.5 and 79.8: a slate-grey stripe inside the stomach's cut (it was there before, now framed by the slab).
- 39.5: the section's end shows the cut tube as a ring (correct for a cut, but it reads as an end).

## Batch 16 (r20): section fill, part 3 (parent's review of part 1)

- **No cut ring, hole or step where a section ends.** Past the section's own end the cut's plane slides out toward the lens over min(0.5 m, half the section's length) until it misses the tube. The cut closes smoothly into the uncut gullet's own veined skin, at the same width. The shot keeps all of its original cut, because the taper is outside the bound.
- **No hole where the gullet points at the lens (39.5).** Where the gullet's axis turns toward the lens (|t·n| from 0.72 to 0.92), the flat plane would slice across the tube, leaving a ring with a hole. There the cut closes and the tube runs on whole. This applies to the gullet only.
- **No rim round the uncut tube.** The 10 cm cap shell draws only where the wall under it is actually cut, and its inside only where the view ray crosses the cut inside the shell.
- **The cut face is layered everywhere:** a lighter lining edge, a darker outer coat, a dark muscle core, muscle rings 4 cm apart (faded where they would alias), and a slow mottle. The pale flat plates at 47 are gone.

**Gates:**
- With the toggle off, pixel-identical (0.000%).
- seek_test OK on ps1 and detailed.
- No shader errors on either model.
- Inside shots 100 and 115 are pixel-identical.

**Sheets:** `docs/r20_sec/after_{ps1,detailed}_all_sections.jpg`.
