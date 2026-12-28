# Spewer heads: lab vs film (fix18, on dev after v41.06)

The user, on v41.06: "the quality on the spewers is way lower than the lab you did". The lab is `docs/spewer_concepts.html`
(source `tools/spewer_concepts/src.js`). The film's heads are in `src/12dy_spewheads.js`, placed and lit by `src/12dz_sprayers.js`.

Sheets:
- `docs/qa/r21_spewers_lab_vs_film_default.jpg`: the default film (everters plus the sphincter overhead).
- `docs/qa/r21_spewers_lab_vs_film_split_lamprey.jpg`: the two heads the film doesn't use by default.

Each row is one head, one cycle phase and one model set (detailed, PS1, phone mode). The columns are:
1. **Lab:** stomach light, follow view.
2. **Film, matched lens, with post:** the film at a moment with the same cycle phase (c). The lens is put at the same place relative to
   the head's own frame (T, N, B) as the lab's lens, scaled by the head's size k. The distance is pulled in for the film's
   55° field of view against the lab's 38°.
3. **Film, same lens, no post:** the scene drawn straight to the screen, skipping the VHS/post pass.
4. **Film, the shot it is in:** the film's own lens at that moment.

The everter-spew row's matched lens lands short of the head: the film's proboscis rolls out about twice as far (0.42 against 0.22), so the
same head-frame offset sees its sheath at the top of the frame. The other rows line up.

## What differs, with numbers

| | Lab | Film, detailed | Film, PS1 | Phone mode |
|---|---|---|---|---|
| Material | MeshPhysicalMaterial, roughness 0.45, **clearcoat 0.6** (coat roughness 0.22): a broad wet sheen over the bump | MeshPhong, specular 0x8c6e6e, shininess 60, the specular desaturated to warm (12dy patchCommon): tight hot glints, no coat layer | Phong, shininess 10, specular ×0.3 (16a), flesh colour ×0.55 | as detailed |
| Colour pipeline | sRGB output, **ACES tone mapping**, exposure 1.05 | **linear output, no tone mapping**, while the head shader still converts its colours sRGB→linear (s2l): every flesh tone shows about 2.4× darker in the mid-tones (0.48 → 0.20) | same | same |
| Bump / normal detail | per-pixel bump from the procedural height (veins, warped wrinkles, mottle) | same shader, same bump | **none** (`PS ? '' : perturbN…`) | same as detailed |
| Subsurface / thin skin | uSSS 0.16 (stomach light) | uSSS 0.16 | 0.16, but the flesh is ×0.55 | as detailed |
| Rim | a red point rim light behind the head (1.4) | no rim light; an emissive rim term in the shader (uRimK 2.2 under spwlit) | same term | same |
| Key light | warm-white **spot 3.0** about 1.5–2 m away, aimed at the head; hemisphere 0.55; an under light 0.5 | **one point light 2.6** (spwKeyL), placed 0.2–0.7 m from the nearest head (decay 1.5, range 1.7 m), switched on only within 1.6–2.6 m of the lens: a hot spot on one side, the rest dark. Only the head nearest the lens is keyed | same | same; off for S3 at "The surface closes" (key 0) |
| Surroundings | a brown-grey ruga wall, a dark background (0x050203) | a saturated red/pink wall, lit and glowing behind the heads: a dark head against a bright red field | same, faceted | same |
| Rings × columns, head (S1 everter / S4 sphincter: q = 1) | sheath 34×44, proboscis 40×30, hood 50×52, disc 46×48, stalk 60×30, stream 72×18 | same ring counts; stalk 52 × 30; stream 64×16 | **×0.42**: sheath 34×18, proboscis 74×13, hood 50×22; stalk 18 rings; stream 7 columns | as detailed |
| S2 and S3 everters (q = 0.55) | n/a (one head) | **×0.55 columns**: sheath 34×24, proboscis 74×17, stalk 52×17; stream 40×11 | ×0.23: sheath 34×10, proboscis 74×7 | as detailed |
| Triangles, head + stalk | everter 32.4k (with drops, bubbles and splash parts), sphincter 29.4k, split 31.1k, lamprey 54.6k | S1 20.9k, S2 17.3k, S4 8.9k (the lab's sphincter total includes its particles) | S1 14.1k, S2 13.4k, S4 3.3k | as detailed |
| Teeth / hooks | lamprey 5 rings, 70 teeth + 9 in the throat (288 triangles each); everter hooks | same | lamprey teeth cut to 2 rings | as detailed |
| Strings / drool | 22 mucus ropes per head, ochre-grey, glossy | 14 ropes | 14 | 14 |
| Acid stream | olive-amber, glowing where thin, clearcoat 1 | the same shader, its glow raised for the film (uAcidK); reads yellow-orange against the red | 7 columns, flat | as detailed |
| Post | none | VHS '80s: bloom/haze, vignette, chroma bleed, scanline soft. It lifts the darks to pink and halves the head's local contrast (column 2 against column 3) | PS1 style: dither, snap, fog bands | as detailed |
| Size on screen | n/a | everters at 60–100% of frame height in "The everter unrolls", "It comes at her", "It rears over her", "The second one (close)", "It spews by her", "Spat back (her face)", "The acid rises", "At the surface"; the sphincter 18–42% ("The roof lets go", "The walls close in", "The ring hits", "Spat back (wide)"). S2 (q 0.55) reaches 85–100% | same shots | same shots |
| Motion (head speed, neck radii/s, one cycle) | median 2.77, 95th percentile 10.2; roll −1.06..+1.17 rad; its own weave, bob, rear-back and lunge | S1: median **0.67** (nearly still), p95 20; S2: median 8.1, p95 **50** (jerks); S4: median 8.0, p95 44; roll −0.8..+1.3. The film's stalk path is 12dz's own (SPW_CALM ×0.55 sway), pushed by the lens/her/wall guards, which move with the lens at cuts | same | same |

## The gap, in a sentence

The geometry of the two main heads is the lab's. What the user sees as lower quality is mostly:
1. the colour pipeline: dark, crushed mid-tones;
2. Phong instead of a clearcoat sheen;
3. a near point key that lights one side of one head, against a bright red wall;
4. the VHS post washing the heads pink and soft;
5. on PS1: no bump and 23–42% of the geometry;
6. S2 and S3 at 55% detail although they fill the frame;
7. motion: S1 nearly still, the others jerky.
