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
