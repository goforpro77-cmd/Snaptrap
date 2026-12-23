# Round 18: the flesh surface pass (phase 1)

The aim is to give all of the film's flesh the look of acid18's spewer concepts (`docs/spewer_concepts.html` on `claude/r18-acid`). That look is built per pixel:

- warped, ridged wrinkles;
- veins;
- warts and papillae;
- maroon, bruise, ochre and grey mottling;
- a wet clearcoat whose highlight breaks up over drier patches;
- translucent thin skin.

Phase 1 changes nothing in `src/`. It delivers the audit below, a lab and a cost estimate. Phase 2 will port the chunk library into the film behind `snaptrap-flesh = detail | classic`, and waits for the go.

**What phase 1 delivered**

- **`docs/flesh_lab.html`**: the lab, self-contained. It needs only the vendor three r128, makes no network requests and uses no storage.
  - One card per surface: the film's current material next to the proposed one, on the same geometry under that shot's light.
  - Sliders for wrinkle depth, vein density, wetness, translucency and mottling.
  - A Detailed / PS1 switch, and a closer look (click a card) with Now / Proposed / Split and a frame timer.
- **`tools/flesh_lab/flesh_chunks.js`**: the shared chunk library. It is the only shading code the lab uses, and it is written to drop into the film unchanged.
- **Other files:**
  - `tools/flesh_lab/src.js`: the lab.
  - `tools/flesh_lab/page.html` and `tools/build_flesh_lab.py`: build the page.
  - `tools/flesh_lab/run.js`: headless check, stills and bench.
  - `tools/flesh_lab/dump_film_tex.js` and `film_tex.json`: the film's own flesh paintings and Phong settings, used by the "Now" swatches.
- **Stills** (`docs/img/r18/flesh/`):
  - `before_<models>_<t>.jpg`: the film as it is, at src 3f88bab, 800×500, colour style, UI hidden.
  - `lab_<models>_<surface>.jpg`: lab pairs, now on the left and proposed on the right.
  - `flesh_sheet_detailed.jpg` and `flesh_sheet_ps1.jpg`: one row per surface showing the film still, the lab's now and the lab's proposed.
  - `lab_page.jpg`.

## The user's picks, and the old ↔ new blend

The user's picks from the lab:

- **Gullet lining and gullet outside:** a blend of the film's current material and the new one. The default is **0.5**.
- **The maw lip:** a blend too, at **0.6**. It keeps some of its old fibrous streaking inside the new wet, veined flesh. Where it meets the palate it is fully new: the lip uses the maw's profile, and a per-vertex edge mask (`aFlE`) takes the blend to 1 there, so there is no step in colour, gloss or detail.
- **Everything else:** new, at **1**.

The defaults are in `FLESH.MIX`. Phase 2 uses them.

**How the blend works.** It blends the inputs, not pixels, so there is no dither and no pattern. The new material keeps the film's own inputs:
- colour × painting × fold-shading vertex colour;
- the bump map;
- Phong shininess, converted to the roughness with the same lobe width.

Every output is then a lerp by `uFlMix`:
- **albedo:** a straight lerp;
- **roughness:** a straight lerp;
- **bump:** the film's bump map is scaled by 1 − mix, the detail's by mix;
- **clearcoat and glow:** scaled by mix.

**In the lab** each card has an Old ↔ New slider, set to these defaults. `docs/img/r18/flesh/blend_lip_gullet.jpg` shows the lip, the gullet lining and the gullet outside at blends of 0, 0.45 and 1.

**In the film,** a surface at blend 1 can leave the film's map and bump map off, so it costs nothing extra.

## Three corrections to the brief

1. **There is no tongue.** The nearest things are the two lure flaps (`lureInMat`, 07_maw.js:671), and they are soil-crusted hide (the painting is dirt and moss), plus the feelers in 07c. The lab shows the lip she hangs on instead, the wettest flesh above ground.
2. **The film runs about 93 s with the default switches**, not 75. The cardia exit, the stomach pacing and the sprayers each add time. The times below are on that timeline.
3. **The default post style is `ps1`, which renders the whole frame 320 px wide** (01_core.js:112, 15_post.js), on both model sets. So in the default view any detail finer than about 1/320 of the frame is invisible. The detail has to be judged at the film's resolution, and its cost is mostly a "colour" (full-resolution) style question.

## How the flesh is built today (all surfaces)

- **Shared pipeline.** Every surface except the tentacles and sprayers is a `MeshPhongMaterial` passed through `fleshify` (07_maw.js:333). That adds a pulsing vein mask, a fresnel rim, a deep glow by world height and the VHS slime coat, all as emissive terms. A chain of later hooks then patches the same programs:
  1. `12d1` gut look: crease crush, mucus film, beam cone, SSS;
  2. `12a5`: oxblood tint on the sphincters;
  3. `12d2`: stomach crests and haze;
  4. `15b`: x-ray discard;
  5. `15_post`: ps1 snap and affine UVs.
- **Detail is painted, not computed.** All fine detail is in canvas paintings in 07_maw.js (cells, veins, cysts, wet beads). Only the gullet, the sphincters and the stomach have bump maps, and only on detailed. There are no normal maps and almost no procedural noise (only the acid has any).
- **The ps1 model set** draws the same materials with textures cut 4-8×, nearest-filtered and dithered, and no bump maps. `16a` caps every Phong highlight. The tentacles and sprayers switch to Lambert.
- **Vertex colour carries fold and crease shading**, rewritten every frame on the gullet, stomach and sphincters, and `12d1`/`12d2` read it back. It is not albedo.
- **Geometry is rewritten on the CPU every frame** for the funnel, gullet, stomach, sphincter rims, sleeve, feelers, tentacles and spewers. UVs are stable on the funnel, gullet, stomach, lip and tentacles, but are regenerated per frame on the sphincter rims and the sleeve.

## The surfaces

Notes on the table:
- "Closest" is the share of the frame and the nearest visible vertex, measured every 0.25 s by an ID render with the cine lens.
- "Still" is the representative time used for the stills.
- The audit's raw output and the probe script are not in the repo; they can be regenerated.

| surface | material (file:function) | closest in the film | still | what the concept detail adds |
|---|---|---|---|---|
| **Maw**: flaps' inner palate, lip, gums | `petalInMat`/`lureInMat`/`lipMat`/`gumMat`, 07_maw.js:468-676 (`fleshify`); feelers/cysts 07c | "Hanging on (her face)" 14.25-15.5: 42% at 0.43 m; "Under the lip" 16.75: 32% at 0.49 m | 14.75 | Skin-scale mottle and forked creases instead of a painted pattern stretched over a flap; warts toward the lip; wet in the folds and drier on the crowns, so the highlight breaks up |
| **Throat** (funnel) | `funnelMat`, 07_maw.js:459 (`fleshify`, vertex colours; soft body 07b) | "Dragged down (one take)" 18.25-21: **90% at 0.42-0.75 m** | 20.5 | Mucosal folds that wander and fork over the ring pleats, thin pale skin on the crests, darker down the throat (the profile's darkening input) |
| **Throat sphincter** | `bulbMat` drawn by `psMesh`, 07d:176/283 (shared with the cardia) | "Dragged under (held)" 25.0: 34% at 0.73 m | 25.0 | Radial pleats with muscle banding; stretched pale skin on the folds, bruising in them. Today it is the gullet's painting stretched round a pucker |
| **Gullet lining** | `gutMat`, 07a_gut.js:34 (`fleshify` breathe, bump map) + 12a1 sleeve + 12d1 look | "Dragged away (held)" 42.25-43: **97% at 0.23 m** (the closest flesh in the film); 45.75-47.5: 89-92% at 0.24 m | 42.75 | Wrinkles between the ring bands at the 2-5 cm scale the lens sees; a wet film broken by drier patches; thin skin glowing in her lamp |
| **Gullet outside** | the back face of `gutMat` (DoubleSide), `slvShell`, 15b caps | "The coil (from its heart)" 33.25-35.25: 40% at 0.72 m; sections 22-32% at 1.2-1.4 m | 33.25 | Its own outer skin (today it is the lining seen from behind): greyer, veined, translucent where she stretches it |
| **Cardia** | `bulbMat` (as the throat ring), 07d:38 | never big: "It toys with her" 63.5-63.75: 13% at 1.16 m; 2-3% in its exit sections | 63.75 | Tighter pleats and more bruise and ochre (acid-stained). A low priority: it is never framed big |
| **Stomach walls and rugae** | `stomachMat`, 07a_gut.js:53 (`fleshify` breathe, bump) + 12d2 `BS_WALL`/`BS_HAZE` | "Bones (her face)" 60.5: 81% at 0.84 m; "It toys with her" 63.25-64: 73% at 0.51 m; "Under" 75-79: 88% at 0.45 m | 60.5 | Rugae that fork and wander instead of painted stripes; deep wet creases; bruised patches and acid-stained ochre low down; coarse veins |
| **Stomach tentacles** | `tnMat`, 12c_tentacles.js:39 (Phong detailed / Lambert ps1; bold canvas from 12d2:108; no `fleshify`, gut look or x-ray) | "Spat back (her face)" 70.25-71: 24% (ps1 33%) at **0.25 m** | 70.75 | The concept's skin, nearly as is: warts, veins, ribs, thin waxy skin where it narrows |
| **Sprayers / nozzles** | `SPW_MAT` (stalk and lip, vertex colour per frame), `SPR_NZM`/`SPR_NDM` instanced, 12dz:91-151; gullet nodules `nodMat`/`tipMat` 15d:63 (plain Phong) | spewer "It toys with her" 63.25-64: 21% at 0.30 m; "At the surface" 73: 32% at 0.16-0.4 m; gullet nozzles never over 1% | 63.25 | A puckered rim with warts and papillae, a wet dark mouth, veins running into it. This is where the concepts came from, so it is the natural first port |

**Possible bug to check (not flesh):** at 74.0-74.75 ("The surface closes (from above)") a spewer stalk sits 6 cm from the lens and fills 95-97% of the frame. This looks like a clip.

**Inconsistencies the port should fix rather than copy:**
- The optional GPU gullet material (12e `GPW.mat`) is missing from 12d1's list, so it gets no gut look.
- The tentacles and sprayer materials get neither `fleshify` nor the gut look.
- The gullet nodules (15d) are bare Phong.
- 04_textures.js's flesh textures are dead code.

### Before and after

These are per surface, film still first:

- detailed: `docs/img/r18/flesh/flesh_sheet_detailed.jpg`
- ps1: `docs/img/r18/flesh/flesh_sheet_ps1.jpg`

The lab pairs are geometry-matched swatches, not the film's meshes.
- "Now" is the film's base material: its painting, bump, Phong settings and fold shading.
- The vein pulse, the 12d1 gut look and the post grade are left out of both sides, so the pair compares the material only.
- Each rig's exposure is set by eye so the swatch sits near its film still.

## The chunk library (`tools/flesh_lab/flesh_chunks.js`)

- **One GLSL function for everything.** `fleshDetail(q, fq, thin, dark, lod)` returns colour, height, roughness, clearcoat and glow.
  - It is acid18's FLESH_COLOR, generalised: the same noise and the same palette.
  - What differs between the maw, a gullet and a nozzle is a **profile**: 16 numbers and two colours, passed as uniforms (`FLESH.PROFILES`).
  - So the film compiles one detailed program per light setup, not nine.
- **Two patches:**
  - `FLESH.detailed(mat, profile, shared, opts)` on a `MeshPhysicalMaterial`: per-pixel colour, roughness, a bump from screen-space derivatives (no tangents needed), clearcoat and emission.
  - `FLESH.ps1(mat, ...)` on a `MeshLambertMaterial`: the same function per vertex.
- **Shared controls.** One set for the whole film: `uFlKnob` (wrinkle depth, vein density, wetness, translucency), `uFlMottle` and `uFlTime`.
- **Coordinates are fixed to the flesh** (`q` is a rest coordinate, never world space), so nothing swims as the walls move.
  - Default: object-space position.
  - `qAttr`: an `aFlQ` rest attribute, for meshes rewritten per frame.
  - `thinAttr`: an `aFlT` = (thin, dark) attribute. This is where today's fold-shading vertex colour goes.
- **The rules, in the code:**
  - **No sparkle.** Every feature fades by its own pixel footprint (`FLAA`).
  - **Thin lines** (creases, veins) widen to a pixel and fade, never go sub-pixel (`flLine`). Sub-pixel lines under a wet coat were the only source of "floating dots" in testing.
  - **Bump slope** is capped per pixel. **Specular anti-aliasing** widens the highlight where the bumped normal turns fast.
  - **Movement** is only the dark fluid inside thin skin, drifting slowly: no jitter and no flashes.
  - **Palette:** maroon, bruise, ochre and grey only.
  - The film's acid up-light is lime under the "wet" gut look; the lab lights with olive instead.
- **Colour space:** colours are used as given, because the film renders with linear output and grades in post. Defining `FL_LINEAR_WORKFLOW` converts sRGB to linear for a renderer with sRGB output.

## Budget

**Per-pixel cost of the detailed path** (value-noise evaluations, each about 8 hashes plus a trilinear mix, roughly 30 GPU instructions):
- LOD 2 (all features): **47 evaluations**, about 1.5k instructions a pixel.
- LOD 1 (far): 35 evaluations. It drops the fine wrinkles, the second crease net, the papillae and the second vein net.

**Lighting.** `MeshPhysicalMaterial` with clearcoat costs about 1.3-1.5× Phong per light. The gut shots have 2-4 lights.

**Measured in the lab** (software GL, 960×600, the swatch filling 60-100% of the frame; relative only):

| surface | now ms | new ms | × |
|---|---|---|---|
| maw | 206 | 927 | 4.5 |
| lip (blend 0.6, with the palate) | 207 | 890 | 4.3 |
| throat | 187 | 868 | 4.6 |
| throat sphincter | 342 | 959 | 2.8 |
| gullet lining (blend 0.5) | 198 | 564 | 2.8 |
| gullet outside (blend 0.5) | 178 | 682 | 3.8 |
| cardia | 349 | 826 | 2.4 |
| stomach | 330 | 1193 | 3.6 |
| tentacle | 65 | 377 | 5.8 |
| sprayer / nozzle | 148 | 719 | 4.8 |

On a GPU, the flesh's share of a frame at the closest shot is coverage × pixels × about 1.5k instructions:

| where | pixels of flesh | mid desktop GPU | integrated / laptop | phone |
|---|---|---|---|---|
| gullet lining, 42.75, colour style 960×600 (97%) | 560k | ~0.3 ms | ~2 ms | ~6 ms |
| stomach, 60.5, colour style (81%) | 470k | ~0.25 ms | ~1.8 ms | ~5 ms |
| throat, 20.5, colour style (90%) | 520k | ~0.3 ms | ~2 ms | ~5.5 ms |
| maw, tentacles, spewers (21-42%) | 120-240k | < 0.15 ms | 0.5-1 ms | 1.5-2.5 ms |
| **any surface, default ps1 post (320×200)** | ≤ 62k | negligible | ~0.25 ms | ~0.7 ms |

These are estimates from instruction counts, not measurements on hardware.
- Only one surface fills the frame at a time, so the worst frame costs about one full-frame flesh pass.
- In the default style the whole flesh pass costs less than the post chain.
- On weak GPUs at full resolution, the film's quality switch should choose LOD 1 beyond about 1 m, and LOD 1 everywhere on the "low" setting.

**ps1 models: the same detail, PS1 style.**
- The function runs **per vertex**, in the vertex shader, at 2 octaves with no fine layers: 17 noise evaluations, about 0.5k instructions a vertex.
- Features are made about 3× larger so the vertices can carry them. Sampled finer than the mesh, per-vertex noise reads as speckle.
- The result is Gouraud colour (blotchy, the PS1 look), quantised to 15-bit, with no bump and no clearcoat. Highlights stay capped, as 16a does now.
- The ps1 meshes are a few thousand to ~20k vertices each, so this is well under 0.05 ms.
- In the lab the proposed ps1 material is **cheaper than today's** (0.5-0.95×), because it has no texture fetch.
- Fine detail stays out of ps1 by design: it is a simplified, low-resolution version of the same skin, not the concept shading.

## Phase 2 plan (waiting for the go after the gullet, cardia and spewer rounds merge)

1. **Add the library as a src file** before the materials that use it. Add the toggle `snaptrap-flesh` = `detail` (default) | `classic`. Classic is the current code path, untouched, so it is pixel-identical by construction.
2. **Defaults:** use the agreed blend from `FLESH.MIX` (gullet inside and out 0.5, lip 0.6, everything else 1).
3. **Detailed:** swap each flesh Phong for a Physical material carrying the same `fleshify` chain, or keep Phong and drive shininess/specular from `gFl`. The choice turns on how the hooks behave:
   - Most hooks anchor on includes that Physical shares: `emissivemap_fragment`, `aomap_fragment`, `dithering_fragment`, `project_vertex`, `fog_fragment`.
   - 12d1 reads `vColor`, `vUv` and the vein uniform.
   - So the port keeps those varyings alive and chains through `chainShader`; it never assigns `onBeforeCompile` directly.
4. **Rest coordinates:**
   - Surfaces with stable UVs (funnel, gullet, stomach, lip, tentacles) derive `q` from UV and rest radius, with no new attribute.
   - The sphincter rims, the sleeve and the spewers get an `aFlQ` attribute written with their positions.
   - Fold shading moves from vertex colour into `aFlT.dark`, and is still written to vertex colour for 12d1 and 12d2.
5. **ps1:** chain `FLESH.ps1` onto the existing ps1 materials (Lambert for the tentacles and sprayers). Leave the snap, affine and fog hooks as they are.
6. **Order of the port:** sprayers and tentacles first (closest to the concept, no gut-look interplay), then the stomach, the gullet, the throat and sphincters, then the maw.
   - Each step gets A/B stills with `tools/still_ab.js`, a check of the classic toggle for pixel identity, and frame-time checks.
