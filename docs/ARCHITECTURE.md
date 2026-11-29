# Snaptrap source layout

`snaptrap.html` is the shipped page: one self-contained file, three.js r128 from cdnjs, everything else procedural.
It is **generated**: edit `src/`, then run `python3 tools/build.py`.

All `src/NN*.js` chunks are concatenated in filename order into ONE closure (`(() => { ... })()`), so a
top-level `const` in one chunk is visible to every later chunk. New chunks may be added with a letter
suffix to slot between existing ones (e.g. `08a_physics.js` runs after `08_character.js`).

| chunk | what | area |
|---|---|---|
| 00_page.html | markup, CSS, UI panels | shared, minimal edits only (say what you changed) |
| 01_core.js | helpers, timeline `T_*`, styles, barks, branch state | frozen |
| 02_layout.js | world layout: PIT, LOG, ANCHOR, path, `side`/`away` | frozen (positions drive every pose and shot) |
| 03_audio.js | procedural audio | frozen |
| 04_textures.js, 04a_env_textures.js, 05_renderer.js, 06_environment.js, 06a_ruins.js, 06b_jungle.js, 06c_vista.js, 15_post.js, 16_sky.js | ground, foliage, temple ruins and stone face, waterfall vista, dusk sky, lights, post | environment |
| 07_maw.js, 07a_gut.js, 12_maw_anim.js, 12a_gut_anim.js, 12b_strands.js | the pit maw, throat, gullet, stomach, their soft-body animation, sap strands | creature |
| 08_character.js, 08a_char_body.js, 08b_char_head.js, 08c_char_gear.js, 11_apply_pose.js, 11a_char_physics.js | the serval explorer: rig, textures, body, head, gear, spring physics | character |
| 11c_face.js | `FACE`, the facial performance (expressions, blinks, gaze, lip flaps), posing the head's face rig from it | expression |
| 11b_body_proxy.js | her body as capsules (`BP`, `updateBodyProxy()`), the flesh walls' clamp helpers, keeping her inside the gut (`herContain`), the sphincter lobes giving way; API at the top of the file | character / creature |
| 09_props.js, 10_pose.js, 10a_layer.js, 13_vines.js | props, pose keyframes, foot/hand/look layer + leg IK, verlet vines, particles | animation |
| 14_camera.js, 17_game.js | shots, game loop, HUD | lead |

## Rules that keep the pieces fitting

* **Time is the source of truth.** `pose(t)` and every `*Anim(t)` are pure functions of scene time so the
  timeline can be scrubbed, restarted and stepped by chapter. Anything simulated (springs, verlet ropes,
  particles) must (a) step with a fixed dt from the frame's real/scene delta, and (b) on a seek
  (|Δt| > 0.25 s or t went backwards) reset and pre-roll from the analytic pose so it settles within one frame.
* **The rig is an interface.** Other chunks read `R.pelvis R.spine R.neck R.head R.armL/R.armR {sh,el,hand}
  R.legL/R.legR {hp,kn,ft,ankle} R.tail[] R.hair[] R.ears[] R.pupils R.lids R.mouth R.claws R.coatF R.coatB R.rag R.bandana`,
  and the pose object `P` fields listed in `11_apply_pose.js`. Keep those names and their meaning
  (bone lengths `ARM_UP`/`ARM_LO`, leg 0.42/0.42, hip height) unless you update every caller.
* **Layout is frozen.** Nothing new may sit on her path from the camp to the pit, on the drag line, in the
  pit, or between the camera and her in the named shots (`14_camera.js`).
* **Budget.** It must still run smoothly on a mid laptop GPU: prefer InstancedMesh / merged geometry,
  canvas textures ≤ 1024², no per-frame geometry rebuilds of big meshes (update attributes or use vertex shaders).
* **No external assets.** Everything is generated in code. Only three r128 from cdnjs.

## Testing the look

```
python3 tools/build.py --out /path/to/scratch/build.html
node tools/shoot.js --html /path/to/scratch/build.html --out /path/to/scratch/shots --prefix x --style color --sheet 2 6 11 15 17.5 22 27
```
`--cam "x,y,z:lx,ly,lz"` fixes the camera; `--style` is any key of `STYLES` (color, ps1, obra, …); `--sky` any sky mode.
The page exposes `window.__st` (setT, start, style, sky, camAt, cine, escapeNow, …) for scripted checks.
Headless rendering is SwiftShader: slow (single-digit fps) but pixel-correct.

Act IV collisions: `node tools/clip_check.js --html build.html [--t0 19.3 --t1 34 --dt 0.05]` steps the swallow and reports how far any
vertex of her pokes out of the funnel, gullet or stomach walls (and into the sphincter lobes); `--at t1,t2` dumps single steps.

Camera checks: `node tools/cam_survey.js --html build.html --out DIR --label x [--shots-only] [--sheets] [--follow]` scores the
directed shot (and, without `--shots-only`, a ring of candidate lenses round her) every 0.25 s by her visibility (mask render),
frame fill, head visibility, exposure and free-space clearance, writes a per-shot CSV and per-beat contact sheets.
`node tools/follow_shots.js --html build.html --out DIR --stills "21,24" --strip "20.4,26,12"` checks "Follow her".
Inside the creature `gutClear`/`gutProject` (14_camera.js) describe the space a lens may occupy (funnel, gullet core, chamber above the pool).

## Gotcha: one shared closure

Two chunks declaring the same top-level name is a SyntaxError that kills the whole page. Run
`node tools/check_names.js src` (needs `npm i acorn`) after adding helpers.

## Shared contracts for the PS1 / soft-body / expression wave

**`LOOK`** (01_core.js): `LOOK.ps1` is true when the authentic low-poly model set is chosen. It is read once at load; every chunk that
builds geometry or paints textures builds ONLY the chosen variant. Switching (Settings → Models) reloads the page. Both variants
must keep the same rig, names, scene-graph handles and timings, so poses, shots, the body proxy and the clip check work on both.

**`FACE`** (owned by the expression chunk, 11c_face.js; written every frame by `updateFace(P, t)` just before applyPose's face step).
Every model reads it to pose its face. All values 0..1 unless noted:
`browL, browR` (raise) · `browKnit` (angry/worried pinch) · `browSad` (inner ends up) · `lidL, lidR` (upper lid close) · `squint` (lower lid up) ·
`eyeX, eyeY` (-1..1 gaze in head space) · `pupil` (dilation) · `blink` · `jaw` (open) · `mouthWide` (corners out) · `mouthSmile` (-1 frown..1 smile) ·
`snarl` (upper lip up, teeth) · `teeth` (clench, teeth shown) · `cheek` (cheek raise) · `nose` (scrunch) · `earsBack` · `earsUp` · `tear` (wet eyes) ·
`viseme` ("rest"|"A"|"E"|"O"|"U"|"M"|"F") for dialogue flaps. The detailed head maps these to its bones/morphs; the PS1 head may map
them to bones plus swapped painted eye/mouth textures (very PS1).
Conventions (11c_face.js has the full note): `browL/R` rest at 0.25 (0 pressed low, 1 right up); `lidL/R` 0 = flung wide with white over the
iris, 0.28 = resting, 1 = shut (`blink` closes both on top of that); `pupil` 0 slit, 0.3 resting, 1 blown; `eyeX` + is toward +x of the head.
Optional extras any head may ignore: `pucker` (lips rounded, O/U), `pout`, `asym` (-1..1, which side of the mouth works harder),
`speak` / `loud` (0..1 while a line is said / how hard it is shouted), `earL` / `earR` (-1..1 twitch on top of the ear fields).
`faceAt(t, P)` returns the same fields for any time without touching `FACE`. The performance is a track of named expressions (`EXPR`,
`FACE_TRACK`, plus the two escape tracks on branch time) sprung from one to the next, with flinches, blinks on the beats, saccades,
breath in the mouth and lip flaps generated from each bark's text. A head that poses itself sets `R.faceApply = (FACE, P, t) => {}`;
otherwise `faceStep` drives the detailed head (`R.face` morph table + `R.gaze / R.lids / R.lidsLo / R.brows / R.nose / R.tears`) or, failing
that, the legacy bones. `window.__face = { FACE, faceAt, EXPR, fExpr, force }`: set `force` to an object (or `t => object`) to pin fields.

Face checks: `node tools/face_sheet.js --html build.html --out DIR --prefix f [--esc 15.2] [--fill 0.5] [--yaw 0.3 --dist 0.4] t1 t2 …` shoots
close-ups from a lens fixed in front of her head; `--expr shock,pleading,…` holds named expressions; `--body ox,oy,oz[,ly]` tracks her whole
body instead (animation strips, with `--strip a,b,n`); `--dump` prints `FACE`.

**`WEAR`** (owned by the character chunk, 11d_wear.js; `updateWear(t)` each frame): progressive damage to her clothes and gear,
0..1 per item: `shirt, sleeves, shorts, socks, boots, gloves, bandana, stain, acid, wet, grime`. Damage reads as frayed and ripped
edges, torn sleeves and hems, holes in fabric over fabric or fur, scorch and acid stains, a shredded bandana, scuffed boots.
Her clothing stays on and keeps her covered throughout: no progressive undressing, nothing that exposes her body.
