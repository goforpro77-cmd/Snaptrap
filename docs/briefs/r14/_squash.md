# Round 14b: her silhouette deforms under each gullet ring (brief for gul14s)

Read docs/briefs/r11/_base.md (project, content limits, tools, gates, git, reporting) and docs/briefs/r14/_gullet.md (round 14: the
rolling gullet, 12a5_gul_wave.js: gulWave / gulSqueezeAt / gulBulgeAt / gulPush; her pose layer in 10_pose, P.gulW). Base: v36 (branch
claude/scene-rebuild-physics-animation-d9fr0t).

## What the user asked for
"Deform her silhouette with each ring." v36's rings wrap the wall onto her outline, but her body keeps its shape, so the crush reads
mostly through her pose. Now the ring must visibly compress her: where a ring sits on her, her whole cross-section (body, clothes,
gear, tail, hair, braids, both model sets) is squeezed in toward the tube's axis, and the flesh of the wall follows it in.

## Design (adapt as needed)
- **A vertex-stage squash on every material of hers** (onBeforeCompile, after skinning, in world space; both the detailed and the PS1
  materials, and the X-ray variants of them). Uniforms: up to 4 rings, each with a centre on the gullet's centre line, the tube's
  tangent there, a half-width along the tube, and a depth.
  - **Squeeze:** a vertex inside a ring's band is pulled toward the centre line, radially, by up to ~30% of its distance at full depth.
    The band's profile is smooth (a bell or smoothstep); never a crease.
  - **Bulge:** just outside the band she bulges out slightly (~8%), so it reads as squeezed flesh and cloth, not shrunk.
  - Computed from the same ring data the wall uses: export what 12a5 needs (centre point, tangent, width, depth per ring at time t).
  - Off entirely when no ring is on her, under gulwave=classic, and outside the gullet. Pure in t, so seeking works.
- **The proxy follows.** Shrink her proxy capsules (11b) by the same squeeze, so the wall's wrap closes onto the squeezed outline and
  her outline shows pressed into the flesh. Tentacles, strands and lobes that test against the proxy see the same shape.
  - Keep clip_check honest: it reads her skinned vertices on the CPU, so apply the same squash there (a JS twin of the shader
    function, used by clip_check, gut_check and strand_check through window.__clip, or an exported helper).
- **Normals:** approximate (scale the normal's radial part inversely) so the lighting reads the pinch.

## Hard rules
- **Content limits:** the squash acts on her whole cross-section evenly, round the tube's axis: the same factor for every part of
  her in that band. Never a per-body-part shaping: no extra squash or bulge on the chest, hips or groin, no change to her body's
  proportions outside the ring. Clothing coverage stays intact (11d WEAR tags) and nothing shows through. Camera unchanged; no shot
  frames any one body part.
- **Film length and every T_ anchor unchanged.** The QA-locked shots are untouched: 4.3-5.67, 15.6, 17.4, 48.9-51.0, 51.2, 53.9.
- **Toggle:** it rides on snaptrap-gulwave (waves on, classic off). Add `snaptrap-gulsquash` = on (default) | off, for A/B.
- **Gates on both model sets:**
  - seek_test (both paces, both gulwave settings);
  - clip_check, no worse than v36: detailed 3 bad steps (funnel braid x2, 58.7 thumb), tentacles vs wall 1; PS1 0;
  - gut_check (everything inside);
  - strand_check 19-50, no worse than v36;
  - cam_lens;
  - flash_check 19-50;
  - xray_live_check (the live section must show the squeezed outline);
  - perf: no more than +10% frame cost;
  - before/after consecutive-frame sheets at 30 fps, --nobark on, at most two renders at a time: directed, bare side, and the
    gullet section shot (43-45.6), plus one live-section sheet.

## Reporting
Work on claude/r14-squash. Send "@parent" a midpoint (with one sheet path) and a final (gate results, sheet paths, open items).
