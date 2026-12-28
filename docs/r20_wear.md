# Round 20: wear, pool and steam (wear20)

Branch `claude/r20-wear`, based on dev v40.90. Owner of `src/11d_wear.js`, `src/12d2_bold_sto.js` and the pool parts of `src/12d_gut_fluids.js`.

## 1. Review of what is there today (v40.90, both models, 62.7 s to black at 125.9 s)

How this was reviewed: the code of 11d, the wear shader in 08_character, 12d2 and 12d; the wear levels printed across the stomach; and 19 film-lens
stills per model from 63.6 s to 124.4 s (sheets below). It has NOT yet been watched at real speed: the first clips come with batch 1, before and after.

Timeline used (scene seconds, both beats on): fall 62.7, splash 63.05, stab 66.4, pool creature 76.48-92.98, everter sequence 92.98-112.98
(A spews by her left shoulder at 107.98, B by her right hip at 109.28, the roof deluge at 110.38), clench 114.75, flood 117.35, still 124.45, black 125.85.

| | |
|---|---|
| ![detailed](img/r20/wear/review_detailed_sheet.png) | ![ps1](img/r20/wear/review_ps1_sheet.png) |

Times, left to right, top to bottom: 63.6, 66, 70, 75, 80, 86, 92, 97, 101, 105, 108.4, 109.6, 111, 113, 115.5, 118, 120.5, 122.5, 124.4.

### What 11d does today

- Eleven tracks (shirt, sleeves, shorts, socks, boots, gloves, bandana, grime, stain, wet, acid), each a keyed curve of scene time. The shader in
  08_character opens tears where the amount beats a noise field, and tints grime, sap, wetness and an acid line that climbs from her soles.
- Six small torn flaps hang off bones.

### Findings, worst first

1. **It does not read as digestion, and it does not progress in the stomach.** By the time she lands (63 s) the tracks are already at 0.5-0.8 from
   the jungle and the gullet; across the whole 50 s of the two new beats (76-113 s) they creep by 0.05-0.1. Then everything jumps to 1.0 in the last
   8 s (117-125 s), when she is mostly under the acid and cannot be seen. The 66 s still and the 109.6 s still show the same clothes.
2. **Nothing follows what happens to her.** The acid track is one global "line climbing from the feet". A's spew at her shoulder (107.98), B's
   (109.28) and the roof deluge (110.38) leave no mark of their own: no pitting where it landed, no steam. The acid coat from 12dz is wetness only.
3. **She is lit so bright in the stomach that surface tints vanish.** Rim light, fill and bloom take her to pale gold (120.5 s below): the bleach and
   scorch tints are multiplied into a colour that is then washed out. Wear has to be drawn as contrast that survives the light (dark pits, pale
   tide lines, matte patches that kill the wet gloss), not as a hue shift.
4. **The smoke off her clothes is dead code.** In `12d_gut_fluids.js` line 97 the lines that set `mist.visible` and `smoke.visible` ended up inside
   a `//` comment, so neither is ever shown. (They were additive soft points, which would read as floating dots; they will not be revived as they were.)
5. **Content limit check.** The tear shader's vulnerability is 0 on chest, hips and groin, so nothing opens there, which is right. But the `shorts`
   and `shirt` tracks still run to 1.0 and tint those garments all over, and the old smoke list included `chestL / chestR`. The new work is masked
   by body region in the shader itself (arms, shoulders, upper back, legs below mid-thigh, boots, gloves, pack and straps, hair and fur only), so it
   cannot land on chest, hips or groin whatever the tracks do.
6. **The pool.** The amber bile (BS_AMBER) is a good base: dark, glossy, a collar where she breaks it. What is missing: it does not move like a
   thick fluid (the drifting noise reads as a texture sliding), her legs make only a thin static collar, nothing rings where a spew lands, there is
   no scum line left on her legs, and no steam where it touches her. From above (118 s) it is a flat brown disc with pale flotsam.
7. PS1: the same findings; the wear noise is snapped to 1/128 m, which suits it. No PS1-only fault seen in the stills.

| 66 s | 109.6 s (after A and B have spewed) | 120.5 s |
|---|---|---|
| ![](img/r20/wear/review_det_66.png) | ![](img/r20/wear/review_det_109.6.png) | ![](img/r20/wear/review_det_120.5.png) |

## 2. Plan (toggle `snaptrap-wear20`, default on once it gates; off = pixel-identical)

Everything is a pure function of scene time, on the FILM_INSERTS clock (hit times are `T_EVS0 + EVS.aSpew / bSpew / deluge`, already exposed by 12dz).

- **Batch 1, the hits.** A few "dose" zones in her bind-pose space, each with its own time curve: left shoulder, upper arm and upper back (A's
  spew), right forearm and glove (B's, kept off the hip), then shoulders, upper back, arms, pack and hair (the deluge). In a zone: a wet dark
  splash that fizzes pale for about 3 s, then the sleeve bleaches and pits (small dark pits with pale rims that slowly widen), leather edges on
  straps go ragged and pale, buckles tarnish, fur mats and reddens slightly. A few soft steam wisps (shaded quads, not additive dots) rise from a
  fresh hit and thin out. Region mask in the shader: never chest, hips or groin.
- **Batch 2, the pool on her.** Boots and lower legs: a dose that grows for as long as she stands in it (from the splash on), a scum line at the
  live waterline, the leather's edges eaten, socks bleached below the line. Thin steam where the surface meets her legs.
- **Batch 3, the pool itself.** Thick, slow, heavy: ripples as shading (a moving normal, no new geometry), slow rings from her legs and where
  spews land, translucent depth, scum gathering at her and at the wall. No dots, no lime, no flashes.
- **Batch 4.** Rebalance the old tracks so the stomach's 60 s carry the progression, to the end.

Cost: uniforms and a few dozen shader instructions on her materials and the pool, about a dozen quads for steam. No new passes or render targets.

## 3. Batch 1: the acid's marks where it landed, and steam (toggle `snaptrap-wear20`, default on)

What changed, in plain words: every gush that lands on her (acid18's `SPR_HITS`: when, how much, where) now leaves its own mark on the part of
her it reached. Eight zones (hair, upper back, each shoulder, each upper arm, each forearm and glove) each carry a dose that builds over the
seconds after a hit and never heals. Cloth bleaches and pits (small dark holes with pale frayed rims), leather dulls and is eaten pale, fur and
hair mat into dark clumps and the fur reddens slightly. A fresh hit is dark and wet with a pale froth that dies down, and a few soft wisps of
steam rise from it (16 shaded quads; no points, nothing additive). A's spew marks her left shoulder, upper arm and upper back; B's (which lands
by her right hip) marks only her right forearm and glove; the roof deluge doses every zone.

The limit is built into the shader: marks can only show on vertices skinned to the arm bones, on the upper back, the pack, the legs below
mid-thigh and the hair. Chest, hips and groin are masked to 0 whatever lands; the shorts are excluded outright.

Files: `src/11d_wear.js` (all of it), two one-line hooks in `src/08_character.js` (wearShader calls `wear20Patch`, and the program cache key),
one row in `src/17z_setup.js`.

Gates (v40.90 + this batch):
- seek_test: OK on ps1 and detailed.
- still_ab, toggle off against dev, 11 times from 20 s to 122 s: 0.000% on ps1 and on detailed.
- shader probe (r19_regress: default, detailed, bold-her=classic, sprayers=off, quality=low, style=ps1, style=vhs; 10 times 61-122 s): 0 failing.
- clip_check not run: no geometry or pose is touched.

Clip, real speed, before | after, 106.5-114.5 s (detailed): `img/r20/wear/b1_spews_before_after.mp4`

![after](img/r20/wear/b1_after_frames.png)

Still wrong / next: at the film's distance and under her rim light the marks are modest (clear on her back at 113 s, subtle on the sleeves);
the pool does nothing to her boots and legs yet (batch 2); the pool surface itself is untouched (batch 3).

## 4. Batch 2: the pool on her, and the pool itself (same toggle)

On her:
- Her boots and lower legs take a dose for as long as she has stood in the acid (from the splash, building to the clench, then to the end),
  as high as it has stood on her: boots dull and are eaten pale, their top edge first; socks bleach and pit; leg fur mats and reddens. Legs
  below mid-thigh only.
- Tide lines: thin pale scum lines left on her legs at each level it has stood.
- A collar of scum on her where she breaks the surface now (the live waterline, from the acid's plane in view space), on legs, arms, back and
  hair only.
- Steam at the waterline: 4 of the 16 wisps rise off the collar round her legs until the flood. Nothing steams under the acid.

The pool (12d2, amber path): its shading normal now carries three slow heavy swells and slow rings going out from where she stands in it
(analytic slopes; no sliding texture, no new geometry, no extra pass). The chamber's red and the back light roll over it slowly, there are
darker clear pools between, and rafts of scum gather round her legs and along the wall. No dots, no lime; the highlights are deep amber and slow.

Not done: rings where spews land on the pool. I need the landing points from acid18 (world x, z and time of each stream that reaches the
surface), or an accessor for them.

Files: `src/11d_wear.js`, `src/12d2_bold_sto.js` (the acid's shader variant `BS_ACID20`, and one call to `wear20Pool` in `boldStoFrame`).

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev, 11 times 20-122.5 s: 0.000% on both models; shader probe
(default, detailed, bold-her=classic, bold-sto=classic, sprayers=off, spewhead=classic, quality=low, style=ps1; 10 times): 0 failing.

Clips (real speed): `img/r20/wear/b2_pool_before_after.mp4` (63-69 s, detailed, before | after), `img/r20/wear/b2_spews_ps1.mp4` (106.5-114.5 s, PS1, after).

Before | after at 122.5 s (the flood):

![flood](img/r20/wear/b2_flood_before_after.png)

Still wrong: the pool change is subtle in the early stomach shots, where the lens is far and the pool is a thin sliver; the marks on her legs
are mostly under the surface or out of frame in the film's own shots. The old 11d tracks still do most of their work before the stomach
(batch 4).

## 5. Batch 3: the old tracks climb through the stomach; the old bleach keeps to the same limits (same toggle)

- With the two added beats on, the stomach is a minute long and the old 11d tracks crossed it almost flat, then jumped to 1 in the last 8 s.
  The stomach stretch of `sleeves`, `socks`, `boots`, `gloves` and `acid` is re-keyed to climb through it: by the pool creature's beat, by the
  end of the everter sequence, by the flood, to the end. `shirt`, `shorts` and `bandana` are as they were.
- The old acid tint in 08's WEAR_FRAG (bleach and scorch climbing from her feet) is now multiplied by the same body mask as the new marks, so
  with the toggle on it too stays off her chest, hips and groin (it used to tint everything it reached).

It is a small visible change (sleeve hems go sooner): before | after | difference x4 at 105 s: `img/r20/wear/b3_105_before_after_diff.png`.
No clip for this batch: the change is too small to see at real speed on its own.

Gates: seek_test OK on ps1 and detailed; shader probe (default, detailed, bold-her=classic, sprayers=off, quality=low; 10 times 8-122.5 s) 0 failing;
still_ab toggle off against dev: 0.000% at 17, 20, 45, 63.6, 66, 75, 90, 105, 113, 118, 122.5 s on both models.

One thing found while gating, not caused by the wear code: in the jungle (12-14 s) a toggle-off build differs from dev by 1-14 faint pixels
(max step 3-7) in pale specks on the ground. Controls: dev against a copy of itself is 0.000%; the wear code with the toggle off and WITHOUT
its row in 17z_setup is 0.000% at 12, 14, 17, 20; dev plus ONLY the new setup row shows the difference (0.001%, step 3 at 12 s). So adding
any row to the Run setup table perturbs those specks slightly. Also, still_ab's first sample (and any sample where the letterbox bars change)
can differ by 2-4 rows at the bars' edge, because the bars have a 0.25 s CSS transition in real time; list a throwaway time first.

## 6. Batch 4: marks that read at film distance and on a phone (same toggle; merged with dev v40.96)

Asked by the parent (and qa20 #15): the viewer must SEE her gear being eaten.

- Marks: larger pits (about 2.5x), brown rather than black so a close-up does not read as holes in her, with pale frayed rims that are also
  drawn after the lighting, so they hold against her rim light; stronger bleach; each hit doses more (a clear step per spew).
- Fur and hair: wet strings (long down her, narrow across) that darken between the clumps; her hair goes stringy after the deluge; her tail
  mats from the pool. No pits on fur.
- Gear: anything tagged gear inside the mask (the pack and its straps behind her back) dulls, greys and is eaten pale in patches.
- Steam: denser at a hit, thinning over 3-4 s to a faint smoulder; slightly larger wisps.
- acid18's `evsWear` (sleeves +0.22, acid +0.12 at A's direct hit) and the zone marks agree: both key off the same moment
  (`T_EVS0 + EVS.aSpew`; mine through `SPR_HITS`, part "@A": her left shoulder and sleeve, upper arm, upper back).

qa20 #7 (a flat dark rectangle by her forearm, 96.98-97.9 s): it is there with `snaptrap-wear20=off` too (left column of the strip below, by
her armpit), so it is not one of these marks. Not identified yet.

Wear off | on at 97.4 s and 113 s, detailed then PS1, and 66 s: `img/r20/wear/b4_off_on.png`

Gates (batch 4): seek_test OK on ps1 and detailed; still_ab with the toggle off on both pages against dev (v40.96), 12 samples 20-122.5 s:
0.000% on ps1 and detailed; shader probe (default, detailed, bold-her=classic, sprayers=off, quality=low, style=ps1; 9 times): 0 failing
(default and detailed needed a second run: the first timed out on page load with ten browsers running at once).

Clip, real speed, PS1, wear off | on, 106.5-114.5 s: `img/r20/wear/b4_spews_ps1_off_on.mp4`; frames every 8th: `img/r20/wear/b4_ps1_frames.png`.
The detailed-model clip for this batch did not finish rendering (stopped at the background time limit).

PS1 in motion: the marks read (her back and sleeves go pale and pitted through the spews). The steam reads as thin pale vertical streaks
at PS1's resolution, most of them during the deluge; they are soft and slow but there are a lot of them. Not fixed in this batch.

qa19 #43 (her body breaks into flat patches under the pool, 122.17 s): `img/r20/wear/b4_122.17_off_on_diff.png` (wear off | on | difference).
The flat orange patches are there with the toggle off, so they are not the waterline masks; they are the parts of her that break the
surface (bright, rim-lit fur) against the parts just under it (dimmed by the nearly opaque acid). Holding the shirt and shorts tracks at
their landing values was tried and made no difference, so it was not kept. Also: in still_ab a jump straight from 20 s to 122.17 s gave an
identical frame on both pages; put a neighbouring time first.

## 7. Batch 5: PS1 steam, and the surface round her (same toggle)

- PS1 steam: half as many wisps, each a wide low puff (1.5 x 1.5 of its size instead of 0.5 x 2.2) at about half the opacity. In the clip
  it reads as soft faint puffs by her head and shoulders, no streaks: `img/r20/wear/b5_ps1_steam.mp4` (108-114 s, real speed),
  `img/r20/wear/b5_ps1_frames.png`. The detailed model's wisps are unchanged.
- qa19 #43: her shader now grades her wet and dim over the last 20 cm above the acid's surface and under it, and the pool has a wet
  blend band 15 cm wide round each part of her that breaks it. Result at 122.17 s (`img/r20/wear/b5_122.17_119_before_after.png`, top row,
  before | after): her neck and trunk grade into the acid, but the bright flat orange patches are unchanged. Since her shader's dimming
  does not touch them, they are not her skinned body: they are separate objects lying at the surface. Not identified; not fixed.
- The hat: skipped. I did not find where it is built to tag it.

Gates: seek_test OK on ps1 and detailed; still_ab toggle off on both pages against dev (v40.96), 11 samples 20-122.17 s: 0.000% on both
models; shader probe (default, detailed, bold-her=classic, quality=low; 7 times): 0 failing.

## 8. Batch 6: qa19 #44 (a pillar in the flooded pool) and #43 (a cap on her head in "Under")

Dev v40.98 merged in first; the film is now 146 s and the times below are this build's scene times.

- **#44, the pillar.** Not steam (the steam was already off after T_BLACK). It was the pool's glint from batch 2: in "Later: the
  chamber, flooded" the lens sits low over the acid, and the back light's path on the swells drew as a blurred column standing in the
  pool. With the toggle off it is not there. Fix (12d2): a gain `uBSw20` on the pool's two glint terms, 0 from the cut to the
  epilogue (T_EPI), 1 before it.
- **#43, the cap.** The scum collar (where she breaks the surface) sat on her hair as the surface passed her head, and read as a tan
  cap from under the acid. Fix (11d): the collar is no longer drawn on her hair, and its gain (`uW20P.z`) goes to 0 over
  T_SUB - 1.0 .. T_SUB - 0.2. The large domes above the surface in "Under" are the pool's bubbles; they are there with the toggle
  off and are not changed here.
- **Steam ends with the flood.** The zone wisps fade out over T_FLOOD + 0.5 .. T_SUB - 0.3 and the steam mesh is off from T_SUB (it
  was T_BLACK).

Evidence: `img/r20/wear/b6_pillar_collar_before_after.png` (detailed; left before, right after; top 132.8 s, bottom 126.6 s).

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v40.98, 14 times 20-132.8 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low; 9 times 66-132.8 s) 0 failing. No clip this batch (stills only). Hooks outside
my files: none.

## 9. Batch 7: the bubbles, and her body under the surface (qa19 #43, the rest)

Identified by hiding objects one at a time at 125.8 s ("The surface closes", detailed):

- **The tan caps** are the pool's bubbles (`domes`, 07a/12a): opaque hemispheres up to 7 cm in radius with a white glint. From under
  the acid the lens sits a few centimetres below them, so they filled the frame as domes over her head.
- **The flat patches under the surface** are her own body: they go when she is hidden, and stay when the domes, the pool, the old
  bones, the cut tentacle caps or the vine glands are hidden. Her sunk torso and arms were lit as brightly as above the acid.

Fixes (all behind the toggle):

- Bubbles (12d2): a thin film, not a cap. Clear in the middle (alpha 0.14) rising to 0.85 at the rim, the rim warm and lit, the
  glint smaller and amber. Not drawn when the lens is under the acid. Their size, rise and burst (12a) are unchanged.
- Her body (11d): seen from above the acid she fades into it with depth (1 - exp(-5.5 d)), so the sunk parts are a dark shape, not
  slabs. From under the acid ("Under") there is no fade and she is clear.
- The hat: she does not wear it in the stomach (her head is bare from the fall on), so there is nothing to mark. Skipped.

Evidence: `img/r20/wear/b7_bubbles_depth_before_after.png` (left before, right after; rows: detailed 125.8 s, detailed 126.4 s
"Under", PS1 125.8 s).

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v40.98, 11 times 20-131.3 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low; 9 times 66-131.3 s) 0 failing. Stills only. Hooks outside my files: none (the
domes' material is set in 12d2, as before).

## 10. Batch 8: the bubbles' size, rise and burst; the pool's facets; the orange plates named

- **Bubbles (12a, the domes' loop; behind the toggle).** Smaller: 2 to 8 cm across (they were 4 to 14). Each rises through the
  surface at near full size (it was a disc growing from nothing), sits, swells a touch and flattens in its last 6% and is gone,
  leaving a ring a little over half the old height.
- **The pool's facets (12d2).** The surface's shading normal is now the level surface plus the swells with 15% of the mesh's own
  normal, and the scene lights' specular on it is capped and cut to about a quarter; my own glint is raised to match. The coarse
  mesh lit whole hexagons of faces wherever it was dimpled.
- **The orange plates at the flood (qa19 #43's "flat patches", the bright ones) are not the pool.** With the pool hidden they are
  still there; with the sprayers' drop mesh hidden (`drpMesh`, 12dz, 300 instances of a 7 by 5 sphere) they are gone:
  `img/r20/wear/b8_plates_are_sprayer_drops.png` (125.6 s, detailed; left as it is, right the drops hidden). They are flattened
  drops about 20 cm across lying in the acid. Handed to spew21, who owns the spews' fluid; not changed here.

Evidence: `img/r20/wear/b8_bubbles_before_after.png` (detailed; left batch 7, right batch 8; 121 s and 125.8 s).

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v40.98, 10 times 20-131.3 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low; 8 times 66-131.3 s) 0 failing. Stills only. Outside my first files: 12a, the
domes' loop (given to me by the lead).

## 11. Batch 9: the pillar's last term, the surface from below, spew21's landings

- **#44 again.** In "Later: the chamber, flooded" the batch 6 build still had a glow standing on the pool in the foreground (yellow
  in my stills, pink on qa19's): the scene lights' specular on the acid, 12% of it left. Batch 8 capped it; here it is 0 in the
  epilogue with the rest of the glint. (The thin pale shaft at the right of that shot, from the grey lump up to the roof, is a
  hanging strand, there with the toggle off; not changed.)
- **The black band in "Under" (#43/#42).** It is the pool's own underside: hide the pool and it is gone. From below it was shaded
  near black and 98.5% opaque. Now (12d2, behind the toggle) it is a dim amber ceiling, lighter where the lens looks straight up
  and 78 to 94% opaque, so the chamber's red comes through and the swells show.
- **spew21 (round 21, 12dzs; both guarded by typeof, so nothing changes until its branch is merged).** The marks read
  `spew21HitsAt()` when it is there (SPR_HITS otherwise): B's splash now marks her right shoulder and hair, not her forearm; the
  deluge's bloom starts 0.12 s before its row's time (first contact). The pool (12a) takes `spew21LandAt(t)` as rings:
  amplitude 0.075 m times strength, so the deluge heaves it about 7 cm and the run-offs ring it about 2 cm.
- **Steam, detailed model.** The wisps were tall thin spikes; now about twice as wide, a little shorter and 30% fainter.

Evidence: `img/r20/wear/b9_pillar_underside_steam_before_after.png` (detailed; left before, right after; rows: 131 s flooded
chamber, 126.6 s "Under", 115.5 s the deluge on a scratch merge with spew21's branch).

Gates: seek_test OK on ps1 and detailed, and on the scratch merge with claude/r21-spew (detailed); still_ab toggle off against dev
v40.98, 11 times 20-132.5 s: 0.000% on both models; shader probe (default, detailed, wear20=off, quality=low; 8 times) 0 failing.
Stills only.

## 12. Batch 10: the merged build with spew21; the direct hit as an event; drenched after the deluge

Dev v41.02 merged in (spew21's fluid is in). T_EVS0 is 97.88 s: A's gout lands at about 113.05, B's splash 114.6, the deluge 115.45.

**A bug of mine, found on the merged build and fixed.** Batch 9 took spew21's hit rows *in place of* SPR_HITS whenever they were
there, so with spew21 on every sprayer hit before the everter sequence was dropped: her gear was clean until 113 s. Now spew21's
rows stand in only for SPR_HITS's rows inside T_EVS0 .. T_EVS1.

**Blunt read at the impacts** (`img/r20/wear/b10_impacts_detailed.png`, `b10_impacts_ps1.png`, zoom `b10_hit_drench_zoom.png`:
top detailed, bottom PS1; 112.8 before, 113.6 after the gout, 116.8 under the deluge, 121):
- In step: the marks and steam start with the gout and the deluge; the pool rings under the run-offs and heaves under the deluge.
- The direct hit was not an event before this batch: half a second after it the left upper arm's dose was 0.14. It is now 0.67
  (0.10 before the hit), and the zone goes dark and wet at once.
- At this framing she is 15 to 20% of the frame height and strongly rim-lit; pits on a sleeve are a texture at that size, not a
  shape. What reads is the darkening and the steam. The marks read as marks only in the closer shots.
- From behind at 121 s her shirt back is still a bright halo; the drench shows on her fur, tail and hair more than on the cloth.

Changes (11d, behind the toggle):
- Bloom: 55% of a hit's dose lands in its first 0.5 s (was 30% over 1.2 s), the rest eats in over 7 s.
- The tracks step too: sleeves +0.10, acid +0.08, wet +0.15 over 0.5 s from A's contact (T_EVS0 + aSpew + 0.17).
- Drenched: from the deluge's first contact, for the rest of the film, all of her is darker with an amber cast, her fur slicked into
  strings, slow runs down her. Wetness (a fresh hit, the drench) also darkens after the lighting, so her rim light does not wash
  it out. No change to where pitting and bleaching may appear.

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v41.02, 11 times 20-131.3 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low): no errors or warnings; its one flag, a blank frame at 131.3 s, is the film's
black frame there and is the same on dev. Stills only.

## 13. Batch 11: what floats in the pool

spew21's report: pale capsule shapes and a grey ball in the acid at the flood. Hide tests and a look at the meshes:

- **The pale capsules** are the last camper's bones (07a `gutStuff`: nine cylinders that 12d2 rounds into capsules, five ribs, a
  skull), plain pale Lambert, riding on top of the surface.
- **The grey ball** is the same camper's boot: a box that 12d2 rounds into an ellipsoid (0.12 by 0.18 by 0.12 m).

Now (behind the toggle): each lies half sunk (its centre at the surface) and bobs at a third of the old rate (12a, one line); its
material is stained amber, dark and wet at the line, and what is under the surface is lost in the acid when seen from above (12d2
`w20Flot`, the same fade as her body). Her own skeleton in "Later" is stained the same but not faded: all of it is seen.
The boot still reads as a dark lump, not a boot; reshaping it is a modelling job I have not done.

Evidence: `img/r20/wear/b11_flotsam_before_after.png` (detailed; left before, right after; rows 121 s, 127 s the flood (the left
frame here is mid-batch, bones already stained, the boot not yet), 134 s "Later").

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v41.02, 10 times 20-134 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low; 9 times) 0 failing. Stills only. Outside my first files: one line in 12a (the
flotsam's height).

## 14. Batch 12: the drench up close; qa19 #49 is not the pool

- **qa19 #49, comb lines at the waterline in "Under (section)", 129.3-129.8 s.** Not the pool, the surface or a ripple. It is the
  VHS look's scripted tape tear: `V80_TEARS` in 16b_vhs80.js has `[T_STILL, 0.55, 0.45]` ("going under"), and T_STILL is 129.35 s
  on v41.02, so the tear runs 129.35-129.80. With the colour style the same frames are clean on both models. Not my file; not
  changed. If it should go, drop or soften that one row.
- **Drenched, for the close-up after the deluge (11d, behind the toggle).** Wet cloth now darkens as much as wet fur and more after
  the lighting (her shirt's back was a bright halo in the rim light from behind; it is a dark amber now with a thin rim). Close to
  the lens, small bright beads run down her along the runs (they fade out beyond about 2 m, where they would be noise). After the
  deluge the steam holds at a third of its strength for 7 s and is gone by 14 s, so a close-up in that time has steam off her.

Evidence: `img/r20/wear/b12_drench_closeup_before_after.png` (detailed; left batch 11, right batch 12; top a close-up at 126 s,
bottom from behind at 121 s). face20's new shot is not in dev yet, so I checked on the nearest existing close-up.

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev v41.02, 10 times 20-134 s: 0.000% on both models; shader
probe (default, detailed, wear20=off, quality=low; 8 times) 0 failing. Stills only. No hooks outside my files.

## 15. Batch 13: "Her face: it burns" (face20's close-up)

Checked on a scratch merge with claude/r20-face @ 1fbf1b7 (the shot runs 117.9-119.3 s there). All in 11d, behind the toggle:

- **Runs on her fur.** A second, longer layer of beads on fur only, in patches, running down: her raised forearm and her cheek fur
  now show streaks, not only specks.
- **Drops off her chin.** Three small amber drops form under her chin, hang, fall and fade within 0.3 m; for about 8 s after the
  deluge and only within 2 m of the lens (farther off they would be specks). They share the steam's mesh: no new draw call.
- **Her sleeves smoulder longer.** After the deluge the arm zones steam three times as much as the rest for 14 s.

My blunt read of the stills: the change is modest. The forearm's runs and the chin drops read; the steam is still barely there
in a still at this lens (it may read in motion, I have no clip); the sleeve cuff reads dark and pitted as before. It is not yet
"the best-looking wear in the film".

Evidence: `img/r20/wear/b13_burn_closeup_before_after.png` (detailed, on the scratch merge; left batch 12, right batch 13;
118.6 and 119.1 s).

Gates: seek_test OK on ps1 and detailed, and on the scratch merge (detailed); still_ab toggle off against dev v41.02, 10 times
20-134 s: 0.000% on both models; shader probe 4 variants 0 failing. No hooks outside my files.
Not used yet: acid18's `spwLandings` (claude/r18-acid @ 545e396); that branch conflicts with r20-face in 12dz_sprayers.js.

## 16. Batch 14: the burn close-up, more (on dev head with end20's pose)

All in 11d, behind the toggle, no new draw call:

- **Her arms go on being eaten after the deluge** (`uW20X`: 0.3 at once, to 1 across the close-up's 1.4 s; without that shot, over
  3 s). On cloth and on her gloves' leather: more pitting, and holes that widen, each through to dark matted fur, with a thin pale
  ragged rim that fizzes slowly (on the surface: a mix, not a glow). On her arms' fur: dark matted patches that spread.
- **Steam in sheets.** Three of the wisps become soft wide sheets off her shoulder and forearms for 14 s after the deluge, thinned to
  0.3 where they would cross her head on screen.
- **Chin drops** half again as big, twice as slow, falling slowly.

A correction: she has short sleeves. There is no sleeve on her forearm: it is fur down to the glove's cuff. So "the sleeve at the
forearm" is done as the glove cuff (leather, allowed) and the fur above it.

My blunt read of the clips (`img/r20/wear/b14_burn_detailed.mp4`, `b14_burn_ps1.mp4`, sheets beside them; the film's look, 640x360):
- The steam reads now, clearly, as a pale sheet rising behind her shoulder; it stays off her face.
- The eaten cuff and the holes do NOT read in this shot. With end20's pose her arms are down: the frame holds her face, chest and
  one upper arm; her forearm and glove are at or below the frame's edge. On the earlier pose (arm raised,
  `b14_cuff_holes_old_pose.png`, top left the start, bottom left the end) the cuff visibly worsens over the shot.
- The chin drops are a few pixels at this size and under the VHS look: barely there.
- So the shot shows a wet, steaming, frightened face. It does not yet show cloth being eaten. To get that, the lens or the pose has
  to bring a forearm or the pitted shoulder sleeve into frame (face20 / end20), or the marks must go where the frame is, and that
  is her chest, which is off limits.

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev head (v41.04 build), 9 times 20-136 s: 0.000% on both
models; shader probe 4 variants 0 failing. No hooks outside my files.

## 17. Batch 15: worse by the shot, and the drops

All in 11d, behind the toggle, no new draw call (the steam mesh has one more quad, 20 in all):

- **Her gear goes on being eaten to the flood** (`uW20Y`: from 2.5 s after the deluge to 15 s after it, so about 119 s to 131 s).
  Every marked zone pits further. Leather (gloves, boots' tops, pack and straps) gets the widening holes with pale ragged rims;
  through a boot or the pack a hole is dark, through a glove it is her matted fur. Her shirt's back and shoulders only pit more:
  no holes through cloth on her torso. Nothing on chest, hips or groin, as before (the same mask).
- **Chin drops** twice as big again, and **one long string** every 2.8 s: it stretches 12 cm from her chin, thins in its middle,
  snaps, and its bead falls and fades.

Read of the evidence: in the 960x540 clip (`img/r20/wear/b15_burn_detailed_960.mp4`, frames in `b15_chin_drops_string.png`) the
drops and the string read under her chin. In `b15_progress_119_to_130_detailed.png` / `_ps1.png` (119, 121.5, 124, 126, 128,
130 s) her arms and gloves are plainly worse at 128-130 s than at 119 s: dark matted patches on her arms, holed glove cuffs.
Her back, boots and pack are not on screen in most of those shots, so their progress is built but mostly unseen there.
Risk I see: the dark patches on her arms' fur are large at 130 s; they are meant as matted fur, and if they read as wounds they
should be cut back (one number).

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev head, 10 times 20-136 s: 0.000% on both models; shader
probe 4 variants 0 failing. No hooks outside my files.

## 18. Batch 16: not charred, not amber glass

The parent's two rulings on batch 15's six frames.

**1. The black mottling read as charred flesh.** By variants (each term switched off in turn) it was not her forearms' fur: it was
the pitting on her short sleeves, near black after the light. Now: cloth pits are mid-brown with soft edges and half as dark after
the light; the late progression barely widens them on cloth (it stays strong on leather). Her arms' fur mats mid-brown in soft
patches, about 40% of the old cover, and no longer darkens after the light. Holes are on leather only (gloves, boots, pack, straps).

**2. The amber glass figure.** Two layers, found by switching each off (`img/r20/wear/b16_glass_layers_bold_vs_classic.png`:
columns bold + wear off, classic + wear off, bold + wear on (new), classic + wear on; rows 128 s, 126 s):
- **The amber was mine**: batch 10-12's drench multiplied all of her by an amber cast twice (before and after the light). Now wet
  is a near-neutral darkening of her own colours, and the amber is only in the runs (30% tint there).
- **The pale glassy film is not mine**: it is there with wear20 off. It is `16d_bold_her.js` ("Her: bold", round 16): `uHerWet`
  at full strength from the splash on with a pale film colour (HB.wet 0xffdcd2) and gain 1.4 on the detailed model, plus its
  rim light. With `snaptrap-bold-her=classic` her fur, spots and top keep their colours. I have not changed 16d: not my file.
  A fix there would be to cut the film's gain in the stomach to a third or so, or to tint it less white.

Evidence: `b16_six_frames_before_after_detailed.png`, `_ps1.png` (top six batch 15, bottom six batch 16; 119, 121.5, 124, 126,
128, 130 s). My read: the sleeves now look like stained, pitted cloth; she is paler and less orange, her bandana and spots show
again; but she is still a pale translucent figure in the bold look, for the reason above.

Gates: seek_test OK on ps1 and detailed; still_ab toggle off against dev head, 10 times 20-136 s: 0.000% on both models; shader
probe 4 variants 0 failing. No hooks outside my files.

## 19. Batch 17: her face kept clear; 16d's film cut in the stomach (new toggle `snaptrap-film20`)

- **Face rule (11d, behind wear20).** A mask in bind space over the front of her face (`w20Face`: eyes, brows, nose, mouth and the
  cheeks between; checked painted on both models, `img/r20/wear/b17_face_mask_debug.png`). Inside it: no marks, no fresh-hit
  wash, no drench darkening or tint, no beads. Outside it (temples, jaw, hair) as before; the chin drops stay. Runs down her
  cheeks are NOT drawn yet: the mask takes the cheeks too.
- **`snaptrap-film20`** (default on; a row in the setup, Stomach; off = the film as it was). 16d's wet film under "Her: bold" from
  the fall on: its highlight, sheet and glints at a third, tinted by the surface it lies on (85%), its rim at half, none of it
  inside the face mask. Before the fall nothing changes.
  Hooks outside my files: 16d one line (`if (FILM20) film20Frame(t)` at the end of herBoldFrame); 08 one condition and the
  cache key (`WEAR20 || FILM20`); 17z one row.

Evidence: `b17_film_old_vs_new_detailed.png`, `_ps1.png` (top six film20 off, bottom six on; 119.6, 121.5, 124, 126, 128, 130 s);
`b17_face_wear_off_vs_on_detailed.png`, `_ps1.png` (top wear20 off, bottom on; the burn shot 119.6, 126, 128 s).
My read: her face is clearer and its features show with the wear on, on both models; the white film is thinner and her bandana
and fur colours hold better. She is still not an opaque, plainly-coloured figure: her torso still reads glassy in the detailed
model. A third of the film was not enough, or another term (the fill light, or the stomach's own lights on her material) is also
washing her. I have not found that term yet.

Gates: seek_test OK on ps1 and detailed; still_ab with wear20 and film20 both off against dev head, 10 times 20-136 s: 0.000% on
both models; shader probe 4 variants 0 failing.

## 20. Batch 18: the rim washed her as much as the film

Variants at 128 s, detailed (`img/r20/wear/b18_film_rim_fill_variants_128.png`: batch 17; no film; no film, no rim; no film, no
rim, no fill; the last with wear20 off): taking the film away changes little, taking 16d's cold rim away gives her colours back;
the fill light is not it. So under `snaptrap-film20` the film is now a fifth and the rim a quarter from the fall on.
`b17_film_old_vs_new_*.png` are reshot with these numbers (top six film20 off, bottom six on).

My read: her fur is its own yellow-tan again, her bandana red, her face plain. She still has a glossy, lit-from-inside look on her
torso in the detailed model at 126-128 s; what is left of that is in her base material under the stomach's lamps (it is there
with the film, rim and fill all off and wear20 off), which is not a layer of mine or of 16d.

Gates: seek_test OK on ps1 and detailed after this change. The toggle-off compare (0.000%, batch 17) was run before this change;
this change is two numbers inside film20Frame, which does not run with the toggle off.

## 21. Batch 19: the lantern torso; runs on her outer cheeks

**What it was.** Not alpha: every one of her materials at 128 s is opaque (opacity 1, transparent false, depthWrite true; dumped
from the page). No emissive to speak of. It is light: at 128 s two point lights sit at arm's length from her, the spewers' key
lamps (12dz `spwKeyL` 0xffe0c8 at 1.1 and `spwWallL` 0xd8705a at 2.6, range 1.6-1.7 m; acid18's, toggle `snaptrap-spwlit`), on
top of the chamber's own; her pale cloth and fur clip to near white, which with the film and rim read as glass lit from inside.
Switching the lamps off helps a little (`img/r20/wear/b19_spewer_lamps_off_test.png`), but they are there to light the spewer's
head, so I did not touch them.

**The fix, under `snaptrap-film20`, in her shader only (11d):** a knee on her lit colour from the fall on: above 0.5 her brights
are compressed to 30% slope, hue kept. Her cloth and fur stay under white whatever lamp is near; the walls and the spewers are
not touched.

**Outer cheek runs (wear20).** Thin runs are let back in on the outer cheeks (beyond the eyes' outer corners) and along the jaw
line; nothing over eyes, brows, nose or mouth.

Evidence: `b19_film_old_vs_new_detailed.png`, `_ps1.png` (top six film20 off, bottom six on; 119.6-130 s);
`b19_face_128_detailed_ps1.png` (her face at 128 s, both models). My read: she now reads as lit tan fur and cloth with her own
colours on both models; her face is fully readable. On PS1 the cheek runs are a few coarse brown blocks at this size; if that
reads as dirt, drop them on PS1.

Gates: seek_test OK on ps1 and detailed; still_ab with wear20 and film20 both off against dev head, 10 times 20-136 s: 0.000% on
both models; shader probe 4 variants 0 failing. No new hooks outside my files.

## 22. Batch 20: on dev v41.06; the burn clip again; PS1 cheek runs dropped

- Dev head (v41.06) merged. The burn shot re-rendered on both models, the film's look, 960x540: `img/r20/wear/b20_burn_detailed.mp4`,
  `b20_burn_ps1.mp4`; frames (start, middle, end; top detailed, bottom PS1) in `b20_burn_clip_frames.png`.
- Chin drops cut back to about 60% (at this lens the doubled ones were gold marbles on her bandana); the string's bead smaller.
- PS1: the outer-cheek runs are off (at full size on the burn shot they were coarse brown blocks on her cheek: dirt). Detailed keeps them.

My read of the clip: her face is clear and her own colours; both shoulder sleeves read as eaten, frayed cloth (pale ragged rims
round brown pits) and the steam sheet rises behind her shoulder. The forearm she raises is small in frame, under her chin, and
brown on brown: its matted fur and the glove's holes do NOT read as damage at this size. Nothing reads as a wound or raw.

Progress by eye, 100-135 s (`b20_progress_100_to_135_detailed.png`, `_ps1.png`: 100, 108, 112, 114.5, 117, 119.6, 123.5, 125.5,
128.2, 129.2, 131, 135 s): clean at 112; sleeves and back pitted from the first gouts (117); worse and wet at 119.6; gloves and
sleeves worse again at 128-131. Chest, hips and groin carry no marks in any frame. Her boots, back and pack are rarely on screen
after 120 s, so their late progress is mostly unseen.

Gates: seek_test OK on ps1 and detailed; still_ab with wear20 and film20 both off against dev v41.06, 11 times 19-141 s: 0.000%
on both models; shader probe 4 variants 0 failing. No new hooks outside my files.

## 23. Batch 21: glove cuff and forearm; where her boots, pack and back show; the escapes

- **Glove cuff** (11d): the frayed rim round each hole on a glove is twice as wide and near white; what shows through is darker.
- **Forearm fur**: each matted patch is a darker wet mid-brown with a paler, dried, frayed edge round it. No red, no black.
- **Steam**: two thin wisps rise off her forearms themselves for 14 s after the deluge, beside the sheets.
- In my stills of the burn shot on v41.06 (119.0-120.2 s, `img/r20/wear/b21_burn_stills.png`) no forearm is in frame: what sits
  under her chin is a lock of hair and the chin drops. So these three are built but unseen there until the pose shows the arm.

**Where her back, boots and pack are on screen, 120-132 s** (`b21_wide_shots_121_to_132_detailed.png`, `_ps1.png`: 121.0,
122.4, 123.6, 124.4, 126.9, 129.2, 130.7, 132.3 s):
- "The everter (close)", 120.3-122.0: her back and both sleeves, from behind. Pitted patches read.
- "The walls close in", 122.0-122.8: her back, a sleeve and a glove, side on. Read.
- "Spat back (wide)", 123.2-125.0: her back and tail from behind, small in frame. The marks are there but hard to see at this size.
- "The acid rises (cross-section)", 126.1-127.7: all of her; her boots (lower left) show grey pitting.
- "Under (section)", 131.5-133.9: all of her; boots and gloves pitted.
- Her pack is not clearly in frame in any of them.
(The 130.7 s frame in that sheet is a cold-seek artefact of the still tool, all amber; shot with its neighbours "Under" is right.)

**The escapes** (`b21_escape_endings_clean.png`: escape at 14 s and at 19 s, detailed): she is clean in both: no pits, no wet,
no amber, no steam. The wear starts at the fall into the stomach, which neither ending reaches.

Gates: seek_test OK on ps1 and detailed; still_ab with wear20 and film20 both off against dev v41.06, 11 times 19-141 s: 0.000%
on both models; shader probe 4 variants 0 failing. No new hooks outside my files.

## 24. Batch 22: eaten patches are dark and wet; no pale rims, no lace (QA #59)

QA read the damage as a "pale grey lace pattern, like crochet or lichen". The cause was three things of mine: a fine cell
pattern, a pale ring round every pit and hole (batch 21 made the gloves' near white), and leather bleached to grey.
- Patches are fewer and larger (the cell pattern is about half the frequency, its finest layer almost gone).
- Cloth: a dark soaked centre, a dark-brown rim, and on one side of some patches a hairline of dull tan thread. No pale ring.
- Leather (gloves, boots, straps): pits dark, wet and sunken; worn leather stays brown, duller and darker, not grey.
- Holes: a dark-brown rim; the fizz on it halved. Batch 21's near-white glove rim is gone.
- Forearm fur: darker matted patches with a soft darker edge; the pale edge is gone.
- Cloth bleaching is weaker and warmer.
Before/after (`img/r20/wear/b22_dark_patches_before_after.png`: top dev, middle new detailed, bottom new PS1; 117, 122.4,
128.2 s); sheets `b22_sheet_117_to_132_detailed.png`, `_ps1.png`.
Still there: at 117 s, mid-deluge, a blue-grey speckled patch on her near glove on both models. I have not found its cause.

QA #63 (a lumpy brown shape from her mouth to her chest): in `b22_burn_stills.png` (119.2, 120.1 s, both models) nothing hangs
from her mouth; one small drop and the string sit at her chin over the bandana. On this dev head (af8889a) her forearm is still
not in that frame.

Gates: seek_test OK on ps1 and detailed; still_ab with wear20 and film20 both off against dev af8889a, 11 times 19-141 s:
0.000% on both models; shader probe 4 variants 0 failing. No new hooks outside my files.
