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
| 03_audio.js | procedural audio (one-shot effects, beds driven by her panic and the stomach) | lead |
| 04_textures.js, 04a_env_textures.js, 05_renderer.js, 06_environment.js, 06a_ruins.js, 06b_jungle.js, 06c_vista.js, 15_post.js, 16_sky.js | ground, foliage, temple ruins and stone face, waterfall vista, dusk sky, lights, post | environment |
| 03z_ps1_paint.js, 05z_ps1_world.js, 16a_ps1_finish.js | the PS1 set: palette texture painter (`ps1Tex`, `PT.*`), the low-poly world builders (`ps1Ground/Ruins/Jungle/Vista/Waterfall/Sky`), the scene-wide finish pass + `window.__ps1` tunables | environment |
| 07_maw.js, 07a_gut.js, 07c_maw_gross.js, 07d_sphincters.js, 12_maw_anim.js, 12a_gut_anim.js, 12a1_sleeve.js, 12a3_sto_rings.js, 12b_strands.js, 12d_gut_fluids.js | the pit maw (lip flaps, lip, jaws, teeth, funnel), throat, gullet, stomach, the sphincters' collars and junctions (07d), the maw's growths, crust, debris, veil, feelers and their skin, their soft-body animation, sap strands, the labyrinth's glands / drips / mist / smoke and her wrist lamp (12d) | creature |
| 08_character.js, 08a_char_body.js, 08b_char_head.js, 08c_char_gear.js, 11_apply_pose.js, 11a_char_physics.js | the serval explorer: rig, textures, body, head, gear, spring physics | character |
| 11c_face.js | `FACE`, the facial performance (expressions, blinks, gaze, lip flaps), posing the head's face rig from it | expression |
| 11b_body_proxy.js | her body as capsules (`BP`, `updateBodyProxy()`), the flesh walls' clamp helpers, keeping her inside the gut (`herContain`), the sphincter lobes giving way; API at the top of the file | character / creature |
| 09_props.js, 10_pose.js, 10a_layer.js, 13_vines.js | props, pose keyframes, foot/hand/look layer + leg IK, the grabbing feelers (verlet ropes, still called vines), particles | animation |
| 10b_stomach_pose.js, 12c_tentacles.js | the stomach fight: her body against the tentacles (a post-pass hooked onto `pose`; beats in `TNB`, roots in `TN_DIRS`), and the six tentacles themselves (PBD ropes hooked onto `gutAnim`; `window.__tent` for tests) | animation / creature |
| 14_camera.js, 17_game.js | shots, game loop, HUD | lead |
| 07e_sto_victims.js | round 11: the earlier victims' silhouettes inside the stomach wall (a layer on `stomachMat`: atlas `HZ.tex`, frames `HZ_AT`, the beat `hzAt(t)` / `hzFrame(t)`) | creature / look |
| 16b_vhs80.js | the VHS '80s style's scene side: colour-gel lights, slime switch, sweat, tracking event, the PLAY OSD | look |
| 15b_xray.js | X-ray views (round 9): cutaway cone / bounded section plane on the gut wall materials (uniforms `XRU`, `xrayFrame(t, P)`), the cap shell, the earth backdrop; toggle localStorage `snaptrap-xray` | lead |
| 16c_dread.js | the dread pass: crash-zooms / dutch tilts / handheld drift (`dreadCam`), the veins on the creature's heart, the light dying as the rings close, her lamp's stutter (`dreadLight`), the earlier victims' remains in the side chambers (`dreadRemains`) | lead |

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

Act IV collisions: `node tools/clip_check.js --html build.html [--t0 19.3 --t1 T_BLACK --dt 0.05]` steps the swallow and reports how far any
vertex of her pokes out of the funnel, gullet or stomach walls (and into the sphincter lobes); `--at t1,t2` dumps single steps.
It also reports the stomach's tentacles (every drawn ring as a sphere) against her body proxy and against the stomach wall.
Contact: `node tools/contact_check.js --html build.html [--models ps1] [--rows]` measures the other side of it: how close the gullet and the two
sphincters' lobes come onto her proxy (per ring crossing her: its nearest vertex, all its vertices, the share within 4 cm) over the throat,
the gullet, the valve, the labyrinth and the cardia (zones from the page's T_*), and her trunk against the drawn stomach wall (stomach, clench, held; default window now T_GULP..T_BLACK). The gullet wraps her (12a `gulWrap`, `gulPass`): each spoke of a ring crossing her comes in toward where it
leaves her proxy + `GUL_MG` (9 mm detailed, 18 mm PS1; `BP.wp` pads the ear tips, boots, tail and chest strap), dilated round the ring so a
spoke that misses her (between her legs) falls away from its neighbours gradually; snug at rest (0.92 of the way) and slammed fully home on
each beat. `gulBeat` (10_pose.js) is a blow, ~60 ms attack and ~0.2 s release, and `gulJolt` its impact: her pose is knocked down the tube
and folds on it. The sphincters stay near shut while she is in them (the lobes ride on her: `lobesAvoid` squeezes each one just thin
enough, by bisection, its outer edge on the wall, and also clear of the lens; 07d draws the collar through them). The stomach's dome and neck are kept out of the gullet's lower run (onto its underside),
and the neck no longer goes round the parts of her still lying in the tube.

Whole-film collisions: `node tools/clip_all.js --html build.html [--models ps1] [--dt 0.05] [--esc 13,16.6] [--only ground,log,self,gear,vine,prop,maw] [--at t1,t2]`
steps whole frames over 0..T_END and both escape branches and reports, per category and part, how deep anything goes through: her vertices under
the floor / in the log, forearms / shins / tail / hair through her own body (her CPU-skinned triangles as the surface, the proxy for deep insides;
penetration already present at rest, t = 0.5, is the baseline), skin through garments (noisy: layered clothes read as skin-through), the pack in her
back, the hat brim, vines and props against her / the ground / the log, and teeth / petals (the lip flaps) / lip / gums / funnel vertices inside her (Act II-III).
`pitEdge` (the lip ring and under it) is reported but not counted: the lip is the maw check's, the funnel wall below it `clip_check.js --t0 13.4 --t1 19.35`'s.
The fixes live in the rig post-pass (10a_layer.js, end of `legIKPass`): `selfPass` (legs apart about the hip-ankle line or at the hip, forearms out
of her body), `contactPass` (body lift, then limbs, ears, hair, tail and a held machete swung onto the floor / the log / the lip ring), plus
`uncrossFeet` on the foot targets; `herContain` also keeps her trunk, legs, arms and tail off the funnel wall while she hangs (Act III), and
`lipYield` (12_maw_anim.js) dents the lip and gums where she lies on them.

Camera checks: `node tools/cam_survey.js --html build.html --out DIR --label x [--shots-only] [--sheets] [--follow]` scores the
directed shot (and, without `--shots-only`, a ring of candidate lenses round her) every 0.25 s by her visibility (mask render),
frame fill, head visibility, exposure and free-space clearance, writes a per-shot CSV and per-beat contact sheets.
`node tools/follow_shots.js --html build.html --out DIR --stills "21,24" --strip "20.4,26,12"` checks "Follow her".
Inside the creature `gutClear`/`gutProject` (14_camera.js) describe the space a lens may occupy (funnel, gullet core, chamber above the pool).
`node tools/cam_lens.js --html build.html [--models ps1] [--t0 0 --t1 T_BLACK --dt 0.05] [--rows] [--follow]` is the numeric lens check: it steps the directed
camera one whole frame at a time (`window.__st.stepTo(t)`, so each sample is what the first frame after a cut shows) and reports, per shot, the
lens's distance to her body proxy, the nearest drawn tentacle ring, the nearest gullet / stomach vertex and the pool, plus how much of her face
is toward the lens; `--follow` plays "Follow her" forward instead. Exit code 2 when a frame is under the thresholds.
Round 12: `--follow` (and `--rays` for the directed camera) adds two ray tests against everything drawn except her and the acid (gut walls,
funnel, throat / cardia lobes, folds, tentacles): `sight`, from her head to the lens (flagged `thru:<mesh>` when a wall is in between,
`blockTent` when a tentacle is), and `near`, from the lens through a 0.06 m near box (flagged `near:<mesh>` under `--near`). The old vertex
distance missed the funnel, the lobes and every face between vertices.

**The swallow's timeline** (01_core.js; scene seconds). Act IV: `T_IN` 19.35 inside, `T_GULP` 20.15 the throat parts under her as she reaches it
(no lull): she drops in (`THR_DROP` 0.36 m) and the ring clamps back on her under her ribs, her arms free above it, flailing and bracing on
the funnel's walls. **Stuck in the throat** (`THROAT_X` 3.8): its ring chews at her for eight pumps (`THR_P` 0.6 s; `THR_D` her advance per pump:
caught under the ribs, stuck, heaves herself back up, regripped and hauled to her shoulders, stuck, slips back, worked in past her shoulders,
lurched through), her right hand stretched back up the funnel. Then the gullet in stages: `T_SQUEEZE` 25.35 the ring clamps and holds her (beats every `GUL_BEAT` 0.8 s),
`T_SHOVE` 26.9, `T_BRACE` 28.1 she claws back up, `T_SLIP` 29.2 it takes her back down; then **the labyrinth**: `T_VALVE` 30.4 the valve (a standing
collar of muscle at `VALVE_M`; the clamp holds her shoulders a beat, rides down onto her hips and holds, then she is forced through), `T_DUCT` 32.8
the ridged duct (a lurch on every `DUCT_P` 0.8 s beat, `DUCT_STEP`; the walls clamp on each and open wide between), `T_POCKET` 34.4 her shoulders
come past a side chamber (she flings her right arm into its mouth and hangs on; torn away on `ductBeatT(4)`), `T_FOLDS` 36.2 the folds (mist,
the burn, her clothes start to smoke), **the relief** `T_RELIEF` 37.6 (`RELIEF_X` 1.8: no pumps, the walls go slack (`reliefSlack`), she gasps and
crawls 0.2 m back up the tube in three pulls (`reliefM`), then at `T_SLAM` 39.3 the ring behind her slams down and drives her on), `T_CHOKE` 39.8
the stretch round her shuts completely and holds (`CHOKE_X` 1.0 longer: `chokeHush`, no beats, no breath, her movement stilled, the sound down to her
heart and the flesh creaking), lets go at `T_UNCHOKE` 42.1 and drags her on, `T_CARDIA` 42.9 the last squeeze (shoulders, then hips) into the second
mouth, `T_SPHINCTER` 46.3 it opens on her feet and **chews her through** (`CHEW_X` 3.85: `CHEW_N` 9 pumps, `CHEW_D`: feet through (the ring on
her shins), stuck, slips back, regripped and her legs dragged in to the thighs, stuck, slips back, dragged onto her hips, crushed there, forced
through), `T_FALL` 50.95, `T_SPLASH` 51.3, `T_POUND` 52.25, `T_STAB` 53.85, **the quiet** (`STO_X` 1.5: she takes in where she is), `T_CLENCH` 56.65,
`T_FLOOD` 57.85, `T_RISE` 58.55, `T_STILL` 60.35, `T_BLACK` 61.35, `T_BONES` 62.15, `T_BONES_END` 65.75, `T_AFTER` 66.35, `T_CARD` 69.35, `T_STATS` 71.35,
`T_END` 75.75 (round 4 added 1.8 s at the throat and 1.5 s at the cardia). Each `*_X` is the seconds one beat adds (0 restores the old
pacing of that beat; `LAB_X`, `GUT_X`, `END_X` are the running sums). Every later beat (TNB, CUES, WEAR, shots, FACE_TRACK) is written
against these constants: re-time by moving a constant, never by editing a number downstream. The tools read the constants from the page
(`window.__st.dbg.T`, `dbg.world.T_ALL`) for their default windows.
**The sphincters chewing** (10_pose.js, seek-safe): `throatChew(t)` / `sphChew(t)` (= `chewAt("thr" | "car", t)`) say how hard each ring is working
at her now (a bite on each pump's grip, harder on the pumps that do not move her, a second bite half way through a stuck pump), `chewEnv(r, t)`
the stage, `chewDrag(r, t)` her speed through it (the lip is dragged along). `THR_N` / `CHEW_N` count each ring's bites and `THR_STUCK` /
`CHEW_STUCK` the pumps that do not move her on: the face (11c), the dread (16c) and the cues (17) read them, never a literal count.
**The rings force her** (round 4): while a ring has her, `sphAlign` (10_pose) pulls her trunk onto its axis and through its middle (`SPH_ALIGN`,
let go over the last pump as it lurches / forces her through; the rings are fixed in the world, so the pose stays pure), and the part of her in it is
crushed (`P.sqS` her ribcage, `P.sqP` her hips, up to `SQ_MAX` 15 % (round 5; was 12 %), 0.3 + 0.7 x bite^1.3 of it, so it is the bites that crush; `SQ_THR_M` / `SQ_CAR_M` are her `herM` when each ring is level
with her hips). 11_apply_pose `sqzApply` scales the spine / pelvis bone across her (x, z) and a little longer (y), and scales their children back
(head, arms; legs, tail), so only the trunk is crushed and the shoulders / hips are drawn in; `SQZ` holds this pose's amounts and 11b shrinks the
chest / hip capsules with it (`BP.r0`, `BP.sqI`). 07d `sphUpdate` hands them to the collar (`CW`: the pads bunch up
along her on each bite, the lip is dragged down the tube as she lurches and back as she slips, the creases roll round), and 12a's `thrO` / `carO`
clamp the opening on each bite and let it gape a little between. `window.__st.dbg.pump` exposes them.
**The pump (stick-slip, 10_pose.js PUMP API)**: one clock for her progress and the walls. `PUMP_MARKS` (the gulp's pumps through the throat ring
every `THR_P` 0.6 s from `T_GULP` + 0.5, then `GUL_SEQ`'s beats (a period of 0 is a stretch with no pumps: the relief); an outgoing beat within 0.6 of a period of the next sequence is dropped), `pumpX` /
`pumpQ` / `pumpLen`, `pumpGrip` (the ring AT her clamps: held 0.12 s, released by 0.34 s), `pumpPush` / `pumpPushOff` (the ring BEHIND her,
closing from 1.45 m to 0.85 m above her hips through the surge), `ssWarp(ta, tb, t)` (like `sm` but advancing only in the pumps' surges, q 0.25..0.92),
`ringAt(t, metres)` (the pump's contraction 0..1 along the tube), `cardRing` / `cardOff` / `CARD_OFF` / `CARD_D` (the last squeeze's ring rides
down her one body part per 0.7 s pump: shoulders, chest, waist, hips, thighs). `gulBeatPh` / `gulBeat` / `gulSq` / `gulDrive` and 12a `gulGoals`
read it; `window.__st.dbg.pump` exposes it. `CARDIA_X` (01_core.js, 1.4 s) lengthens the last squeeze by two pumps (included in the times above).
**Her weight in the clench** (10b `stoHeavy`): her trunk is the keyed fight through a causal 2nd-order low-pass (8 rad/s, damping 0.72),
memoised on a 1/60 s grid; the stomach's wave clock (`stoPulse`, `STO_CP` ...) lives in 10b so her effort (shoving out in each hold) reads it.
**The gullet's shape** (07a): down from the throat as before, then one full turn of a descending coil (`GUL_COIL`, radius 1.05 m; it passes ~1.1 m
over its own lower run), then over the stomach's dome to the second mouth: `GUL_LEN` ~10.7 m (the old one was `GUL_L0` 4.26 m; `GUL_XL` is the
ratio, and the shown / fine / cage rows, the rings' spacing, the lumps and the paint's UVs scale with it). Landmarks are in metres down the tube:
`VALVE_M`, `FOLDS_M`, `CHOKE_M`, and the side chambers `GUL_POCKETS` ([metres, bearing round the tube in its own frame (0 = the tube's up,
`gulletUp`; +pi/2 = `tn x gu`), half-width, half-length, depth]): blind sacs bulging out of the wall (`gulF.pok`, never wrapped onto her), darker
inside; `gulPocketPt(i, f)` is a point in one. Don't point a sac on the coil's upper run downward (the lower run is under it) or near the dome.
One clock drives the gullet (10_pose.js): `herM(t)` her distance down the tube in metres (`herS` = `herM / GUL_LEN`, the arc fraction the shots
and walls use), `gulSq(t)` how hard the ring round her clamps, `gulDrive(t)` the ring behind her shoving, `gulBeat` / `gulJolt` the blows of the
current beat sequence (`GUL_SEQ`: the squeeze, the valve, the duct, the choke, the cardia), `gulClampOff(t)` where the clamp sits on her (her
shoulders, ~0.42 m up the tube from her hips, then riding down onto her hips), and the stage weights `valveSh`, `valveHip`, `ductSt`, `chokeSt`,
`cardSh`, `pocketSt`. The pose (her stages in `swallowPose`, the new ones in `gulletStages`: arms pinned to her sides or forced overhead, legs
kicking then folded, dragged with limbs trailing, an arm into the side chamber, a forearm over her face in the folds, folded small in the choke),
the gullet's goals (`gulGoals`, 12a, now in metres: the clamp, waves onto her on each beat, the collar, the duct opening between beats, the choke),
the face track, the audio cues and the churn bed all read it. She lies along the chord through her (±0.45 m), not the tangent, so she follows the
coil's bends. The flesh reads soft: the wrap's dilated silhouette is blurred round each ring (never in past where a spoke leaves her), and on the
detailed set its radius is relaxed once over each vertex's neighbours where it lies on her (GUL_MR / GUL_RHO), so the drape between her
limbs is a rounded bulge, not a tent of creases; the folds and the duct's ribs have rounded crests; the gullet's cage is a little looser and
less damped (w 17, zeta 0.16), so it jiggles and settles after each blow; the sphincter lobes' poles point along their spokes (a pole seen
from above read as a star of pinched paint). The gullet wraps tighter than before (snug at 0.92 of the way, was 0.84; `GUL_MG` stays 12 mm / 30 mm, with `BP.wp` padding the ear tips, the chest, the thighs (the strap tab) and the tail more; fully home on every blow and
through the valve, the choke and the cardia).
**Soft, not spiky** (the despike pass). The lining is painted soft and wet (07_maw.js `wobCells` / `softVeins` / `wetBeads`): rounded mucosa
cells with shallow creases, veins blurred into the flesh, glossy beads; no cilia nap and no drip runs (strokes stretched down the tube read as
needles and fibres). The gullet's tile is square on the wall (`gulletTex.repeat` = `NRG` x `GUL_TILE_V`; the folds round the tube are the
geometry's), the stomach's rugae are rounded folds, the throat's veins wander every way (they ran straight down it: a starburst from above) and
its pleats are rounded and shallow. The sphincter lobes are smooth swollen pads. Where a wall is clamped out past her, `sbSpread` (07b) spreads
the push as rounded domes (`softSpread`, 11b: a (1 - x^2)^2 kernel over a reach that grows with the push (2 cm + 0.9 x the push), past a
plateau of one shown cell on the low-poly walls, over the old max-preserving blur on the detailed ones so its near ring still keeps the chords
off her; `sbMetric` gives each wall its cell size); a push on one spoke used to leave a cone. The PS1 gullet shows its whole fine
grid (`GUL_SUB` 1; the physics grid is unchanged), so its wrap is no longer big facets, and the radius relax (`GUL_RHO`) runs on it too
(twice; once on the detailed set, where a second pass let a chord into her shoulder). The labyrinth's mist is faint and small (it was big additive sprites packed round her: the wall that wrapped her washed out to a
flat near-white sheet with the walls' polygon edges cut into it). The mucus across the two mouths and the labyrinth's webs (12b sections 4
and 4b) are a second material on the strand mesh (dim, half-clear, soft highlight) and sag in short loops. A tooth row the lens is down among
(and those under it; Act IV, a lens in the funnel over the throat) are not drawn (17_game.js): from there their fangs ringed the throat like a starburst of needles.
**The gut is always there** (12a, `GUT_REST`): the gullet, the stomach, its pool and flotsam, both sphincters and the glands exist at every
time, the escape branches and the aftermath included. Whenever a wall is not being simulated it shows its rest shape (`gulRest` / `stoRest`:
the fine pass with the cage at k = 1, nothing of her, the lens far away), written once each time the wall was left deformed (a seek from
mid-swallow to before it never leaves a stale frame; the cage's clock is reset so the next simulated frame pre-rolls). After it has eaten
it rests clenched. At rest the walls breathe in the vertex shader (`fleshify({ breathe })`, `uBreathe`; 0 while simulated). `gutInView()`
hides all of it whenever the lens cannot see under the shut throat (above the ground, or in the funnel over it), so directed shots outside
pay nothing; the gullet, the stomach and the pool are frustum-culled on fixed bounding spheres. `mawLid` is one-sided, facing down.
The pool's rim sits just inside the wall on its own bearing (`POOL_IN`; it stood 3 cm out through it), still at the rim; the flotsam and
her bones are herded so all of each (`stoHerd`: the middle and round it) is inside the wall as it clenches and the acid rises. The
labyrinth's webs are kept inside the tube every frame (12b `hit: 4`, after her, rooted 2.5 cm in from the wall), the glands' domes stand on
the inner face, and a drip is gone wherever it would pass the wall (`gulPastWall`, 12d).
Checks: `node tools/gut_check.js --html build.html [--models ps1] [--times ...]` parks the lens underground and counts, per time, remains
(every vertex, against `stoWallAt`), floating remains, the pool's rim, the labyrinth's strand nodes, glands and drips (against the gullet's
simulated wall on their bearing) and the stomach's webs outside the gut; exit 2 if any. `node tools/freecam_survey.js --html build.html
--out DIR [--models ps1] [--times 5,12,...]` shoots one labelled sheet per time from a ring of free-camera viewpoints (round the pit at 2 m and
6 m, high and low; down into the maw; under the pit looking up and across at the gut; inside the gullet up and down; round the stomach).
**The stomach's peristalsis** (12a `stoGoals`, `stoPulse`, `stoPass`; QA pass "stomach motion"). The crushing waves are heavy and even: each
builds over `STO_BUILD` 0.42 s, holds `STO_HOLD` 0.3 s and lets go over the rest of `STO_CP` 1.15 s (from `STO_C0` = `T_CLENCH` + 0.35 - the build;
17_game's "crush" cues sit at the start of each hold), rolling from the top down; every envelope is a smootherstep (`sst`, 12a) and no goal steps
in time (`bump` replaces `pulse` in the goals; the stab is a recoil and a slow heave, not a 28 rad/s convulsion; no ripple finer than the cage).
The cage is heavier (`w` 9, `zeta` 0.42; it rang at 12 / 0.16). Each wave leans in on HER side (it used to come from a different side each
time). **The wrap** (`stoWrapField`, `stoNodeWrap`, `stoWrapAt`): from the clench on, the wall comes in onto her trunk and thighs (`STO_WRAPS`;
not her arms, shins, tail or head) as a drape: per fine vertex, her far side on its spoke from STO (+ `STO_MG`), dilated min-plus over the
grid at `STO_RISE` 0.9 a metre and rounded; snug between the waves (0.4), fully home in each hold, still clenched round her after `T_STILL`.
It never comes in past any of her (a max-minus keep-out round her limbs, `STO_EA`), nor in front of the lens (`STO_LENS_Q`), and the offset it
asks for eases in (`STO_TAU` 0.14 s) at no more than `STO_VMAX` 0.9 m/s (`STO_OF`; reset on a seek); the cage carries 0.6 of it, just short
of her, through its springs. Her own clamp after it is exact, as before. **The sight line** (`stoEye`): the wall keeps `STO_EYE_M` 0.2 m (soft
over `STO_EYE_S`) off the line from the lens to her face, softly in the goals and along each spoke in the fine pass. Her tail and hair are
soaked in the stomach (11a `SECG.soak`: stiffer, damped), so the wall does not chase a whipping tail. `node tools/stomach_check.js --html build.html
[--models ps1] [--follow] [--what kin,contact,occ,seam,coil] [--rows]` plays the stretch one whole frame at a time and reports the wall's
acceleration (vertices clear of her and the lens; cuts skipped), her trunk's gap to the drawn wall per crushing-wave phase and the longest
stretch of air, how much of her face and chest the walls hide per shot and how much of the frame is wall in front of her, both sphincters'
seams (`--what seam`), and the tentacles' coil gaps and free-span acceleration. contact_check has stomach zones too (stomach, clench, held).
**The sphincters as one piece of flesh** (07d_sphincters.js). The lobes are no longer drawn: each ring's **collar** is (`sphCollar`,
`sphCollarUpdate`): a puckered half-donut whose two edges lie on the wall (a few mm inside the lumen, `COL_EMB`) above and below the ring's
plane, each profile point standing off the wall as it is at its own height (`sphWallR`: the funnel's fine grid round the throat, the gullet's
round the cardia), its lip through the lobes' inner edges, pads at the lobes and shallow creases between, painted with the gullet's lining
mapped flat in the ring's frame. The lobes (still `ring.children`, for `lobesAvoid`, the fangs, the strands and the checks) keep their outer
edge on that wall: `setSphincter` thins them back into the wall to open (it used to slide them out through it: discs round the outside of
the tube), and `lobesAvoid` squeezes a lobe thinner (to `SPH_SX0`; lower and narrower too) before it would slide one out, clear of her capsules
+ `BP.wp` + 3 cm. The collar's lip is a **round muscle** (round 4): per bearing it works out what her trunk, head and legs alone need
(`sphCoreSD`: BP clusters 0, 1, 4, 5, clear by `COL_CORE_MG` 5 mm) and what all of her (and the lens) needs; the core's needs are fitted with a low-order shape
(round, shifted off the axis toward where she lies (`COL_SHIFT`), oval at most `COL_OVAL` 0.4 of the radius, a third harmonic up to `COL_H3` 0.3 x the bite; see round 5 below), raised until no bearing is opened less than it needed, and the lip goes `COL_ROUND` 0.9 (0.7 on a bite) of the way to
it; an arm or the tail in the ring only bulges it where it is (it used to trace her outline: the ring bent politely round her).
`sphUpdate` lays out a collar (and the throat's junction) only while she or the lens is near it. **The cardia** sits across the gullet's mouth,
`CAR_M` 0.16 m short of its end, in the tube's frame (local +y up the tube; it was a level ring on the dome that cut through the tube's end).
The stomach's **neck** (12a `stoNeckCurve`; `stoNeckLive`, `stoNeckPatch` while the stomach rests): every row above `STO_NECK_L0` (lat 0.86)
lies on one curve per column, a cubic from the point of the gullet's end ring as the gullet has it THIS frame (by bearing: the cap's far
side onto the tube's top, its near side onto its underside, across onto across) to the dome's first row below the neck as the wall has it
now; it leaves the ring along the tube's heading (`stoF.HF`: `STO_NECK_H0` of the chord on the elbow's outside, nothing under the tube)
and arrives along the dome's meridian (`STO_NECK_H1`), rows evenly by arc length. That row and its meridian are rounded across the
columns first, and her and the lens push the neck as a smoothed field (largest push within one vertex, [1 2 1] each way), then exactly.
It runs after stoPass's loop and again after `stoFlesh` (the dome's row as its flesh left it). (It used to blend the cap's own upper rows
toward the ring: those lie inside the ring's footprint, so at the elbow's two sides a column went in and out again and rows and columns
both ran down the upright ring: a ~175 deg fold every frame.) All neck rows have `NW` 1 (sewn: no flesh spring, no wrap, no seal). The detailed stomach is three's `SphereGeometry`, whose top pole band
is a fan (one triangle per quad); spread onto the ring, every other triangle of it was a hole (a serrated crown of flesh teeth and gaps round the
second mouth), so 07a adds that band's missing triangles (the PS1 grid from `sbDecimate` has them).
**The throat junction** (`sphJunction`): the
funnel ends, and the gullet starts, on the funnel's own ring at `THR_YJ` -3.55 (the gullet's first `THR_W` rows bend onto it). The funnel's
**teeth** ride the wall (`teethSkin`: each vertex scales with the wall's own stretch where it sits, except within 0.15 m of her, where a tooth keeps
the ring's stretch as before so it is never drawn in onto her; their roots are pressed inside the rest wall at load), the iris fangs fold along the wall and tuck back into their lobes when folded, the throat's glow disc stays inside the tube,
and the mouths' mucus is rooted on the pads' faces just behind the collar's lip as drawn (12b `sphAnchor`, `C.inR`), so it is slack while the ring is shut and draws taut, thins and snaps as it opens (see "The strands").
`gut_check` counts teeth and fangs outside the tube too. `freecam_survey` has views at both sphincters inside and out (`thr_*`, `car_*`) and
`sto_low`. **The stomach's tentacles** (12c): slower, heavier sway; lashes 1.7x as long, same peak; a reach takes 0.5 s, the coil winds on
over ~0.5 s and cinches over ~0.65 s with smootherstep, lets go over 0.4 s; a wrist coil may not run more than 0.105 m off the bone, an ankle
coil 0.15 (they used to loop out round her chest or the other leg); idle, a tentacle keeps 0.36 m off her and lashes stop 0.42 m short; what
is drawn of the free span eases after the rope (`T.ps`, ~70 ms) so the solver's contacts do not make it shiver. Contact only at the wrists,
ankles and waist, as before. Round 4 (`tentAnim` is now in phases): every tentacle is driven, then the ropes step **together** with a
mutual separation pass (`tnApart`: free points of two tentacles kept their radii + 12 mm apart), then each one's rings are projected
(`tnDraw`, as before) and **settled** (`tnSettle`: each ring off her follows its projected place on a critically damped spring,
13..34 rad/s rising with the target's own smoothed speed, so strikes do not lag while the frame-to-frame scatter of the contacts is
filtered; one [1 2 1] pass; rings wound on her, the root's and two points either side of a coil are exact; the radius drops at once and
recovers over ~0.12 s; the tube's midpoints are cleared of her, `tnSegClear`), then all the rings are separated from each other
(`tnRingsApart`; two coils that cannot move are drawn thinner), and a last guard (`tnGuard`) moves a ring centre with no room back out or
folds it onto the ring before it, and thins whatever ring or midpoint is still not clear of her or the wall. Only then are the meshes
built (`tnBuild`). Reach 0.8 s (`TN_REACH`) with a small wind-up toward its root, lashes 2.1x (`TN_SLOW`, same peak), sway 30% slower and
smaller, idle 0.5 m off her, the second ankle coil 10 cm further up her shin (with her shins together the two ankle coils overlapped).
`node tools/tent_check.js --html snaptrap.html [--models ps1] [--win stomach|surface|t0,t1] [--cam follow] [--rows]` measures every frame:
ring acceleration (all off her, and the free span >= 4 rings from a coil), jerk, sharpest bend, coil gap, depth into her / the wall /
each other, nearest to the lens, idle hovering within 0.15 m. Her own rig is stepped wherever the coils hold her: in the clench, bones
read after `applyPose` jump between two poses (~7 cm) in 2-3 frame blocks while `pose(t)` is smooth; the coils follow her exactly, so
that shake shows on them (open, outside 12c).
**The labyrinth's wet** (12d_gut_fluids.js, `gutFluids(t)` at the end of `gutAnim`, all pure functions of t and the walls' fine grid): glands on
the duct's wall (instanced, swelling in a slow wave, pressed flat where she lies on them), drips that bead on the upper wall, stretch, let go and
fall (gone where they land, on her too), a sour mist in the deeper chambers (additive points), faint smoke off her clothes (from `WEAR.acid`,
which now starts in the folds), and the labyrinth's mucus strands (12b set `gut`: webs across the side chambers' mouths and from rib to rib;
`gut80` more under the VHS style). Nothing squirts at her: everything is the walls weeping. **Her lamp**: a small brass lamp on the back of her left
wrist (`herLamp`, a child of `R.armL.hand`, shown only inside); in the tube `gutLight` sits at its lens (kept inside the tube's core), with a short
reach (2.8 m) and a flicker that dips on the walls' blows, so it catches the walls a little at a time. Point lights still do not reach her skinned
meshes: she is lit by the warm hemisphere (16_sky `_gutSky` / `_gutGround`) as before. Down the gullet the tail and the hair are matted and
shoved by the walls (11a `SECG`: kept inside the tube's core, which narrows with `gulSq`; stiffer and damped when wet; knocked up the tube on each blow).
**Shots** (14_camera.js): `shotList(t, P)` rows are `[name, start, () => [lens, look, up?], blend]`; a blend of 0.1 s or less is a hard cut.
`stagedShots` filters by staging (`ESSENTIAL` for "clear", everything but `CLEAR_ONLY` otherwise) and is the one list the director's slate, the
shot buttons and `shotIndex` share. Reaction beats are shot from in front of her (`headW()`, `face()`); `pitPt(a, s, y)` / `stoCam(a, s, y, t)` place a
lens in the pit's / the stomach's own frame (toward her camp, across, up), the stomach ones through `gutSafe`. The stomach lenses sit low,
in the gaps between the tentacle roots (`TN_DIRS`): move a root and re-run cam_lens. `grabPush` adds a brief push-in at each hold.
Down the gullet the shots are `tubeShot(t, along, u, b, lookUp, flip, sAt?)` in the tube's own frame: trailing her, the squeeze, "Her face: the ring
closes" (held), "Shoved on" (from below, feet first), then the staged swallow on her face from up the tube: "Clawing back up (her face)" (her
hands reach for the lens), "Losing it (her face)" (`sAt` holds the lens where she was, so the tube visibly takes her away down it), then the
labyrinth: "The valve: her shoulders", "The valve: her hips", "Forced through (her face)", "The duct (trailing her)", "The side chamber (her face)"
(from across the tube, looking between her face and the chamber), "Torn away" (held at the chamber), "The folds (her face)", "The choke (her face)",
"Dragged on", then "The last squeeze (her face)" and "Her face: the second mouth". The pacing beats have their own: "Stuck in the throat (her face)" and "It takes her (trailing her)" (the throat's chew), "It lets up (her face)" and "The slam (behind her)" (the relief), "It pulls her down (her face)" and "Forced through (from the stomach)" (the cardia's chew), "Bones (her face)" (the quiet before the clench: every wider lens there is behind her, she faces the wall). A tube shot up the tube never comes in closer than what of her
reaches up it plus 0.3 m (`tubeReach`: her proxy projected on the tube's axis), so the lens is never among her raised hands. "Follow her" down the tube never comes in, behind her, past what of her reaches
up it (her hands, clawing at the brace) plus a margin. `gutOpen` keeps the gullet's core counted as free space until `T_FALL` + 0.9, so
a follow lens that came down the tube after her leaves it on the spring instead of being thrown into the chamber's neck in one frame.
Round 12: a tube shot no longer follows this frame's `tubeReach` (her hands swing it 3-20 cm a frame and the lens jumped with them). It keeps
`TUBE_REACH`, the most of her measured up the tube over that shot (both model sets), + 0.38 m. `tubeReach` + 0.2 stays as a safety
(`withReach` in `stagedShots` sets `_tubeR` per shot). Re-measure the table if her gullet poses change a lot.
Inside, "Follow her" is also tested against what is drawn, because `gutClear` is analytic and misses the funnel's chew, the lobes, the folds
and the tentacles. `followWallU` is a vertex loop of about 0.2 ms: drawn vertices within 7 cm of the line from her head to the lens.
`followClearGoal` swings the goal round her to the nearest clear angle. `followWallPull` pulls the lens in, but never nearer than 0.45 m to
her head or 0.2 m to her body. Under the acid after `T_SUB` (`_fUnder`), the follow lens goes under with her.
Outside, "Follow her" never has the crown between it and her: `sightBlock` (the flaps as spheres along their bones, `flapBlock`, and, while she
is down in the pit, its lip) makes the orbit rise over them, then swing round her, then look straight down into the maw.
Inside the creature the follow lens is never held above `groundH` (that is the open ground past the pit's rim: it once threw the lens up
through the flesh to y 0.12 from the cardia on), and it is kept ~2 cm inside free space so the operator sway cannot take it into a wall.
**Frame order** (17_game.js `frameBody`): pose -> `placeCam(P)` (or `followTrial(dt)`: the follow step tried on a copy of its state, which
leaves cam.position where the real step is about to put it) -> `pitAnim` / `gutAnim` (+ tentacles) -> ... -> `placeCam(P)` again (or the
real `followCam(dt)`) -> shake -> render. The walls and tentacles keep clear of `cam.position`, so the lens has to be this frame's before
they run (the follow lens used to be at last frame's place then: round 6. Stepping it for real before the creature pass instead, and only
re-aiming it after, let her settle onto the lens at the gulp: body 0.07 m, 20.13-20.21).

**Audio** (03_audio.js, cues and beds in 17_game.js): one-shots are `FX.*`, fired from `CUES` as scene time crosses them (the stomach fight's come
from `TNB`, the crushing waves from the clench's 1.15 s period); `AU.update(dt, {...})` drives the beds every frame: heart and breath from
`panic` (pose fear / flail, `FACE.tear`, `FACE.pupil`), the stomach's churn from `gutS.clench` / `gutS.crush`, the acid's hiss from the pool,
a tension tone across the stomach section, and a low-pass over everything as she goes under. `window.__st.audio.selfTest()` runs every effect
and returns what threw (`fire()` swallows errors); `.probe()` reads the bed levels.

## The strands (12b_strands.js)

The maw's strands (sets `maw` / `maw80`, outdoors) are the old verlet strands (stepped from scene-time deltas, re-laid and pre-rolled on a
seek). Everything inside is a **rope**: the webs across the throat and the cardia (`throat`, `cardia`, and their `*80`), the labyrinth's
(`gut`, `gut80`) and the stomach ceiling's (`sto`, `sto80`). They share one mesh (one STR_S-sided ring per node, so a snapped segment is just
its two rings at radius 0) and one instanced mesh of beads (a blob on each broken tip, the drips).
* **Seek-safe by construction.** Each group in `RG` (throat, cardia, gut, sto) simulates on the absolute 60 Hz grid (tick k = time k / 60)
  from a reset at its window's start `t0` (every rope laid between its anchors and settled with the inputs held), and reads only pure
  functions of time. The sphincters' lips come from the springs' targets (`thrOpenAt` / `carOpenAt`, 12a), with the spring stepped inside
  the group's state, plus 07d's rule (`rpLips`): the lip opens until every row of the collar's profile is 8 mm clear of her, and the wall
  bulges round what of her is in the ring's plane, with the `COL_SLOPE` envelope. The walls' rest shape is used, with the clench, the pumps and
  the crushing waves. Her body is a TRACK of her proxy capsules at 20 Hz (`BT`, `btEnsure`): she is posed at that moment with
  `applyPoseCore(pose(t), t, true)` (no face, no secondary motion), read, and every object of the rig is put back exactly: position,
  quaternion, scale, local and world matrices AND the Euler `rotation` fields as they were (restoring the quaternion alone re-derives the
  Euler, an equivalent but different triple, which sent a later `rotation.x = lerp(..., rotation.x, ...)` elsewhere: on PS1 the stomach
  wall came 42 mm through her ear at 56.55 s in a full run), and the body proxy `BP` is copied back, not rebuilt. States are
  checkpointed every 0.5 s (`RP_CK`), so a seek re-simulates at most half a second from a checkpoint (or the window once from its reset).
  The frame shows the state interpolated between the ticks either side of t. Measured with `strand_check --seek`: 0.0 m between seeking
  and playing in every simulated node.
* **Physics** (`rpStepRope`): position-based ropes (`RP_N` nodes on the mouths, `RP_N2` on the walls; fewer on PS1) under gravity (0.75 g)
  and viscous damping. Viscoplastic: past `RP_YIELD` of its rest length a segment creeps longer (a slow pull draws a long thread). It is
  drawn at constant volume (radius ~ 1 / sqrt(stretch), clamped 0.16..1.7 r0). It snaps when the whole rope passes its elastic limit
  (`emax`, a fast pull) or one segment its ductile one (`dmax`), at the most stretched segment away from the roots. The halves recoil and
  draw back toward their anchors (rest length to 0.42), each tip sheds a drip, and two tips that come within 7 cm are drawn together and
  stick (a re-join). Collisions: her capsules (friction 0.25 against the capsule's own motion: they drape, catch, slide and peel off), the
  collars' pad faces (`sphFaceY`: 07d's profile inverted; a node pressed between her and the collar is "squeezed" and does not count toward
  a snap).
* **Drawn** (`rpDraw`, not fed back): each end pinned to its anchor as the walls have it this frame (the collar's lip as drawn, the
  gullet's fine grid, `stoWallAt`). The offset is carried along the rope (a broken half moves with its own anchor). Near her, 4 passes
  push the nodes and three points of each segment out of her proxy as it is this frame while the segments keep their simulated lengths.
  Then the walls (`hit` 3 the stomach, 4 the gullet), and where the walls left no room a node is drawn no thicker than its gap to her
  (smeared flat). No web is rooted near the stomach's neck (`STO_NECK`): the neck is sewn to the gullet's end as it is each frame.
* **Cost** (round 4): a rope whose bounding sphere (its anchors' midpoint, half their distance + 0.45 m of sag) is outside the lens's view
  (frustum widened 0.35 m) is not drawn that frame (the simulation still runs: seek-safe); a rope over 2.2 m from the lens gets 2 push
  passes off her, not 4; a hidden rope's mesh is only rewritten when it goes hidden.
* Check: `node tools/strand_check.js --html snaptrap.html [--models ps1] --t0 .. --t1 .. [--seek N]` (per frame: ropes drawn, snapped,
  snaps / joins, penetration into her along every segment, stretch, thinnest, pin offset between the simulated and the drawn anchors,
  cost); `--sheets DIR --views cine,follow,up,down,along,sto --ring thr|car --style color` for consecutive-frame contact sheets.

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

**Her figure** (08a_char_body.js `torsoP` / `legP`, shared by both model sets: the PS1 body lofts the same profiles): a narrow waist over full
hips and thighs, as the refs: an hourglass (waist rx ~0.09 at y .21, hips ~0.186 at y -.04), a full seat and a modest bust (`torsoBump`). The thighs' extra sits on the outside (their centres move out with their radius),
so the inner thighs do not run into each other. Every garment is an offset of the same profile (`torsoRing` / `legRing` + inflate), so the
clothes follow the shape. The body proxy (11b `BP`) is calibrated to it: hips 0.165, thighs 0.138, pouch 0.085, upper arms 0.082, tail root 0.068 (every vertex of her inside its
capsule over the swallow on both sets, bar the same few mm of tail / ears / chest strap as before). A new shape means re-checking that.
The waist vine's coil (09_props.js) is sized to the hips (0.25), and the detailed stomach stands 0.05 off the proxy (`STO_MG`, 12a; 0.035 let a chord through her tail): its
~12 cm rows sag that far between vertices round her thin tail.

**`WEAR`** (owned by the character chunk, 11d_wear.js; `updateWear(t)` each frame): progressive damage to her clothes and gear,
0..1 per item: `shirt, sleeves, shorts, socks, boots, gloves, bandana, stain, acid, wet, grime`. Damage reads as frayed and ripped
edges, torn sleeves and hems, holes in fabric over fabric or fur, scorch and acid stains, a shredded bandana, scuffed boots.
Her clothing stays on and keeps her covered throughout: no progressive undressing, nothing that exposes her body.

## The PS1 look (LOOK.ps1 and the `ps1` style)

Two independent layers. The **`ps1` style** (any model set) is the post side: a 320-wide target, vertex snap, and the console's 24 -> 15 bit
step (5 bits a channel through its 4x4 ordered-dither table). The **PS1 model set** (`LOOK.ps1`) adds what belongs to the geometry and
the materials: affine texture mapping, fog in bands, nearest-filtered small textures, no shadow maps, a blob shadow under her.

* **Shader patch** (`setSnap` / `ps1Shader`, 15_post.js): compiled into every non-`ShaderMaterial` in `scene` and `overlay` each time
  `applyStyle` runs, chained after the material's own `onBeforeCompile` (envMat extras, `chainShader` flesh, wind...). It only touches
  `#include <project_vertex>`, `void main() {` and `#include <fog_fragment>`, so skinning, morph targets and instancing keep working; a
  material whose hook removed those is left alone. Affine mapping works by redefining `vUv` inside `main()`, so custom fragment code
  that reads `vUv` there warps with everything else.
  Opt out per material: `material.userData.noPs1 = true` (no affine mapping, no fog bands, keeps its Phong highlight),
  `material.userData.noSnap = true` (no vertex snap). `ShaderMaterial`s are never patched.
* **Finish pass** (16a_ps1_finish.js, LOOK.ps1 only; runs after every model exists): every `map/alphaMap/emissiveMap/...` goes to
  nearest filtering without mipmaps (`texture.ps1Keep = true` opts a texture out), Phong materials get a broad dim sheen instead of a
  per-pixel highlight, `renderer.shadowMap.enabled = false`, and a blob shadow follows her hips.
* **Tuning**: `window.__ps1.set({ affine: 0..1, snapX, snapY, fogBands, jitter, levels, dither, shadows, blob })`, `window.__ps1.get()`.
  `window.__r` is the renderer; `node tools/perf_info.js --html build.html` prints draw calls and triangles a frame for both sets.
* **World** (05z_ps1_world.js): merged meshes, one per small painted texture (`PT.brick/stone/flag/glyph/column/bark/...`), plants as
  alpha-cut cards from one 256 px atlas (`P1_ATLAS`), vertex colours baked by `p1Bake` (contact AO, moss, shade). Faces are split into
  <= ~2.6 m cells because affine mapping needs small polygons: keep new PS1 geometry under ~2 m a triangle near the action.
  A material shared between an `InstancedMesh` with instance colours and one without breaks in r128 (one program per material):
  give each its own (`foliage` / `foliageM`).
* `tools/shoot.js --models ps1|detailed` and `node tools/seek_test.js build.html three.js ps1` select the set (localStorage `snaptrap-models`).

## The PS1 character and the wear system (character chunks)

* `08_character.js` core (palette, detailed textures, materials, rig, `loft`/`addGeo`, `armIK`, the wear shader) · `08a/08b/08c` the detailed
  body / head / gear (skipped or dropped under `LOOK.ps1`) · `08d_ps1_body.js`, `08e_ps1_head.js` the PS1 set · `08f_char_build.js` turns the
  buffers into meshes for whichever set is active (buffers whose material is not `ps1*` are dropped under `LOOK.ps1`, so a chunk that
  built detailed geometry without checking `LOOK` costs load time only).
* PS1 set: ~2,560 triangles, 7 draw calls, one 512x256 atlas (`P1.tex`, nearest, graded and cut to 15 bit), three materials on it
  (`ps1` opaque, `ps1c` double-sided cut-out, `ps1f` face decals). Kit helpers are `p1cTube / p1cBand / p1cQuad / p1cBox / p1Strip`
  (the world's own `p1Tube / p1Quad / p1Box` live in 05z). Same bones and `R.*` handles; it reuses the head bones 08b makes and
  creates them itself if they are missing. `window.__p1` exposes the atlas canvas and rects.
* PS1 face: `R.faceApply = p1FaceUpdate(FACE, P, t)` (called by `faceStep`) poses the jaw and brow bones and swaps
  the UVs of the eye quads (lid: wide / open / half / squint / closed x pupil x gaze), the mouth quad (rest, smile, frown, A, scream,
  O, U, E, M, F, snarl, clench) and the tear quads. The jaw (`R.mouth`), ears and brows are bone-driven like the detailed head.
* Wear: `WEAR` + `updateWear(t, P)` in `11d_wear.js` (pure function of time; an escape freezes it; `window.__wearT` overrides for
  look-dev). Every skinned vertex carries `wearA = (item id, tear vulnerability, what a tear shows, soiling)`, set with `wtag()` while
  building (`p1Tag()` per triangle in the PS1 kit). The shader (`wearShader`, on every skinned character material) opens tears where
  `WEAR[item] * vulnerability` beats a bind-space noise, and tints grime / sap / wet / acid. Vulnerability is zero over her chest,
  hips and groin on every garment, in both sets: new clothing geometry must keep that.
**Creature soft body** (07b_softbody.js; goals in 12_maw_anim.js / 12a_gut_anim.js). Funnel, gullet and stomach are mass-spring cages
(one radial stretch per node, sprung to story goals, neighbour-coupled, volume pressure, held off her by the body proxy), skinned onto a
fine grid that is clamped out past her per vertex; the lip flaps (`petals`) are sprung torsional chains. Seek-safe (reset + pre-roll). The low-poly build
(`LOOK.ps1`) shows every 2nd vertex of the fine grid and uses small nearest-filtered textures; `GUL_SEG/GUL_RAD/STO_W/STO_H/FUN_SEG`
are the SHOWN resolutions. For anchoring things on the stomach wall: `stoWallAt(dir, t, out)` / `stoWallNormal(dir, t, out)` (dir: unit V
from STO; call after gutAnim; normal points into the chamber); see the top of 07b. `node tools/flesh_strip.js` shoots a stepped frame strip.

## The pit creature: asymmetry, disease, camouflage (07_maw.js, 07c_maw_gross.js, 12_maw_anim.js)

The maw is lopsided and diseased, the same creature on every load (everything is seeded: `fbm`/`rnd`/`hash`, no `Math.random`).
* **One asymmetry field** (07_maw.js, after the shared shapes), in pitGroup azimuth `atan2(z, x)`: `SAG_AZ` (the lip sags, thins, is scarred
  and torn at `TEAR_AZ`; necrotic paint), `SWELL_AZ` (swollen, puffy, inflamed, cysts), weights `sagW` / `swellW` / `tearW`, and `herMask`,
  0 on her side (`herAz` +- ~0.55 rad), which every term is multiplied by: her grip on the lip, the drag line and the Act III hang meet the
  old shape. `funIrr(az, y)` makes the funnel's cross-section out of round (lobed, lumpy; never more than 3 % inside `funnelR`, which
  `herContain` and the strands still use; round again at the throat; damped at the top so the lip covers the ground's edge). The lip and the
  gums are `asymTorus(LIP_SH.lip|gum, ...)`; `ringShape` / `ringPoint(sh, R0, tube, th, ph, off)` give their centre line and surface
  (lip-local: x, y = pitGroup x, z, +z down; ph 0 out, -pi/2 up, +-pi in) for anything that sits on them. The flaps' pivots sit on the lopsided lip.
* **Teeth**: each ring is ONE merged mesh (`mergeGeos`, vertex colours), so variety costs no draw calls (fewer than the old per-variant
  InstancedMeshes). Away from her side the rows wander, some teeth are broken (`TOOTH_B`, jagged dentine, rotten pulp), half erupted through a
  swollen gum (`MOUND_G`), growing wrong (up, along, back into the wall), crowded, or missing with a bare socket (`SOCKET_G`). `ring.userData.tips`
  is still every standing tooth's tip.
* **Disease**: `disease(u, v, fx, fy, seed, out, amt)` is the shared blotch multiplier (bruise-purple, sickly yellow, raw pink); the paint
  helpers `cysts`, `cilia`, `soilCrust` sit next to `mucus`. The funnel carries it as static vertex colour (its paint tiles 3x round), the
  gullet and the stomach as a tint on their per-frame fold shading (`gulF.tint`, `stoF.TI`, 12a) plus static lumps in the fine grids'
  stretch (`gulF.lump`, eased off where the gullet wraps her, so contact_check does not change; `stoF.LU`, not in the cardia's neck). The
  detailed set adds bump maps (`gulletBump`, `stomachBump`: lumps, ring crests, a nap of cilia). Glossy mucus is the materials' specular.
* **Camouflage**: `lipCrust`, `flapCrustOut`, `petalCrust`, `lureCrust` (07_maw.js) paint packed soil, grit, moss, roots and leaf litter over
  what lies in the dirt (the lip's top, the flaps' hide all over, their palates toward the tip and the edges, the lure flaps' palates nearly all
  over); their specular maps double as **wetness**: `FLESH_FRAG` scales the veins' glow, the rim and the VHS slime by `specularStrength`, so the
  crust is dry and dull under every style, gels included. 07c adds roots over the lip into the earth (`M.bark`), moss cushions, leaf litter on
  the lip and drifted round it; the flaps carry leaf cards of their own (skinned, so they go up with them).
* **07c_maw_gross.js**: cysts (`cystMat`, instanced, instance colours) on the lip and gums, debris half absorbed into the lip (a rusted canteen,
  a belt strap and buckle, a thigh bone across the torn side, a rib; one merged mesh), the crust props, and the feelers (`GROSS.feelers`).
  Lip-borne things are children of the lip mesh, so they breathe with it. Nothing is on her side.
* **Motion** (12_maw_anim.js, all pure functions of t): `mawBreath` (a warped clock: stalls, catches, hitches), `mawIdle` (1 while it waits),
  `mawRipple` (a swallow reflex down the throat every 6-11 s, `RIP_T`), `LAG_SAG` (the sag side moves as the rest did 0.45 s before: its funnel
  columns `funS.lagC`, its flaps `PET_LAG`, its lip vertices, its feelers and jaws). The funnel's goals add breath, flexing deep muscle rings and the
  ripple while idle. `lipYield(t)` first writes the lip and gums from their rest shape each frame (seven sections twitching on their own
  clocks, the lagging sag side), then dents them where she lies on them. `feelerAnim` grows the small throat feelers from the wall, flexing and
  groping (faster with hunger); they are drawn back flat into the wall from `T_PRONE` until the aftermath / 2 s after an escape.
* **The silhouette: a buried pit-maw** (07_maw.js `FLAPS`, 07c, 12_maw_anim.js). No flytrap rosette any more: a lopsided crown of nine fleshy,
  earth-crusted **lip flaps** (`FLAPS`: azimuth from `herAz`, length, width, thickness, hood, shrivelled / torn / swollen, rest angle, open
  offset, droop, curl, the lure flaps' yaw). Lopsided on purpose: two tall, broad, hooded ones on the far side (`d` 1.6-2.3) lean in over the
  pit, a broad one beside them; across from them the swollen one slumps flared and low and the one torn half off its root droops out over
  the rim; two narrow shrivelled ones; and the two **lure flaps** either side of her line. No two stand at the same angle. The lip ring sags
  and bulges harder too (`LIP_SH.lip`), and the flaps' roots ride it up and down. Each is
  a skinned four-bone chain (`flapGeo(f)`, bones at `PB_F` of its length; `flapPoint(f, u, v, inner)` is a point on its hide / palate in its
  own frame): thick rolled margins, lopsided scalloped outline, a ridged wet palate with a row of the rings' hooked teeth (`TOOTH_V` /
  `TOOTH_B`) at the root. The `petals` array keeps its name (sbPetals, clip_all and the strands read it); `PETALS` is `FLAPS.length`.
  * **At rest it is the clearing**: the flaps lie folded shut over the hole, hide up (`f.rest` ~0.1-0.36: a low dome of overlapping crusted
    lids), the lure flaps lie open on the ground toward where she kneels (`f.rest` ~3.05, skewed by `f.yaw`; she prods one at `T_POKE`), and a
    **veil** of earth (07c `GROSS.veil`, `veilAnim`) is stretched over the throat under them, so the gaps show dirt. `flapAngle(f, t)`: rest
    (breathing), the poke lifts and shivers the mound, then `mawOpenW(i, t)` peels each flap off the earth in its own turn (`FLAP_ORDER`) onto
    the crown's story angle `mawAngle(t)` + `f.open`; the veil tears back into the lip from the middle at the same time. After it has eaten
    (or after the slam of an escape) they lie back down to rest; the veil grows shut. The hinge's hard stop is `PET_STOP` shut and 3.1 flat out.
  * **Mouths in sequence**: the flaps, then the **jaws** (07c `GROSS.jaws`, one InstancedMesh: big hooked mandibles, a row of small teeth on
    each, rooted in a swollen gum, just under the gums with a gap on her side; `jawFlex` folds them down the wall at rest, snaps them in at the
    roar and clacks them while it hunts, opens them wide as she is hauled in at `T_HANG`, snaps them at the slash, the pop and the bite, clamps at
    the slam), then the **iris** at the throat (`GROSS.iris`: a hooked fang on each of the throat sphincter's lobes, twisted like iris blades;
    `irisAnim` in 12a rakes them in while the throat is shut and folds them down the gullet as it opens, and while she lies on it / goes through).
    The tooth rings, broken teeth, sockets, mounds and gross surfacing are as before.
  * **Feelers, the same animal**: the grabbing ropes (13_vines.js, still `vines`) and the whip are the creature's feelers now: `tentMat` (07c: the
    flaps' crusted hide on one side, wet ridged flesh with sucker pits on the other), glands where the leaves were (`vineLeaves` is an instanced
    gland mesh, `glandMat`, swelling in a wave along each), thick (nearly twice the girth) at the root, tapering, ring-segmented, their old girth where they wrap her (the collision radius
    `v.r` is unchanged; `vineGirth` thickens the drawn tube and its collision alike). Four thick **rim feelers** (heavy at the root, tapering, ring-segmented) (07c `GROSS.rimFeelers`, `rimFeelerAnim`) lie coiled under the lip between the flaps (never
    on her side), rear out of the rim at the roar, grope toward her with a swallowing pulse running up them and their glands swelling, and go back
    down at the slam. They grab **only at the ankles, the wrists and the waist** (`vineTargets()` has no other targets).
  * **Interior**: the funnel's rings wander and swell / fade round it (`funRibW`, `funRibD`; never deeper than the old ribs, so `herContain`
    and the strands still hold), paint and sculpt together.
* **Her fight against it, 9-20 s** (10_pose.js, 12_maw_anim.js, 13_vines.js; all pure functions of t):
  * **Tension**: `vineTaut(v, t)` (0 slack .. 1 taut) hauls each feeler taut on the drag's surges, while the wrist feeler holds her arm out and on
    the pulls in the pit (`VINE_PULLS`), slack between (its rest length follows it); `vineWave` runs a contraction (a swelling) down it from her to
    the root on each haul; taut, it is drawn thinner.
  * **Counter-weight**: between the drag's surges she hauls back against it (`dragGain`: chest up, arms dug in and pulling, the caught leg
    drawn straight; the feeler goes slack), and the next surge snatches her on. (Moving her hips back along the drag line put a thigh in the
    dirt at the slash, so it is effort, not ground gained.)
  * **Slip and re-grip**: `HER_SLIPS` ([time, hand, slide, hold]; `slipAt`): a hand skids down the inside of the lip, she drops and swings toward
    it, the other arm takes her, then the hand finds it again. Read by the pose (IK target) and the flaps.
  * **The flaps take her weight**: `herOnFlaps(t)` (press: her body shoving the two lure flaps apart as she is dragged over between them;
    load: her hands on the lip at their roots, on her pulls and slips) bends their roots in and yaws them apart (`petalTargets`, `pitAnim`).
  * **Cut feelers react**: the slash (and the tear, and the bite) makes the whole thing flinch (`mawMood` quiver; the jaws snap), the root side
    recoils thrashing as it reels into the pit, and it **leaks**: a spurt off the cut, then a stream of drips off the end (`updateLeak`, 13).
  * The chest and neck grabs are gone (five feelers, not six): the bite's feeler hauls her left wrist up at her face (she bites it through; cut
    at `T_BITEHIT` + 0.2).
* **Strands** (12b): the flaps are glued where they lay at rest (the lure flaps' undersides to the earth, the shut flaps' palates to the gums) and the roar tears them free; more mucus off the lopsided lip (lip rim to gums, rim to the first deep tooth row, strings hanging from the tears), and
  every strand necks down further (to ~0.24 of its radius) before it snaps; the drool takes more stretch (snap 2.8-3.4).

## The VHS '80s look (style `vhs80`, the default for first-time visitors)

An R-rated 80s creature-feature pass, **additive**: everything is keyed on the style (`STYLES.vhs80`, id 11), so every other style and both
model sets behave exactly as before. `applyStyle` calls `vhs80Style(on)` (16b) on every style change; `frameBody` calls `vhs80Frame(t, real)`
right after `applySky`.

* **Post** (15_post.js, style 11): `vhsTape()` reads the frame as a deck would: a soft three-tap luma, the chroma (YIQ) smeared over four taps to
  the right (wider on the hits via `shock`), a head-switching skew in the bottom ~7 % of the frame, and a tracking band that crawls up the bottom
  about every 9.7 s for 0.9 s (`trackU` / `trackY`, set in 16b from real time). Then a hard S-curve and saturation, a faint blue-plum black
  floor, warm highlights, 24 Hz grain (more in the shadows), a 6 % interlace on alternate screen rows and a noisy last few lines.
  `vhsMo` = 0 under `prefers-reduced-motion`: the grain freezes, the skew stops stepping and the tracking band never comes. No flashes of its
  own: the existing hit flashes and shock are as for every style. The render target is 1/1.75 of the screen (`pix: 1.75`), so the pass is cheaper
  than "color" (5 colour taps a pixel, no depth / normal reads).
* **Gels** (16b): two extra `DirectionalLight`s, `gelRim` (magenta) and `gelKick` (teal), no shadows, `visible = false` (so not even compiled
  into the programs) under every other style. They are camera-relative round her spine: in the jungle a magenta rim from behind on camera-right
  and a low teal kicker from behind on camera-left, the dusk key (`moon`) pushed amber and the hemisphere violet over a teal ground; inside the
  plant both swing round to her front as a magenta / teal split. **Point lights do not reach her skinned meshes in the gut**: her fill there is
  the hemisphere (applySky's flesh ambient, tinted magenta over teal here) plus these directional gels. `gutLight` / `gutLight2` turn magenta /
  acid-teal on the walls (restored when the style changes away).
* **Slime**: `fleshU.uSlime` (07_maw.js, shared by every `fleshify` material) adds a wet coat in `FLESH_FRAG`: the two gel colours caught at
  grazing angles (camera-relative, like the lights), mucus sheets sliding down in world space, hard glints. The flesh, gum, lip, petal and tooth
  materials get tighter, brighter Phong highlights (PS1 set: a wetter broad sheen). 12b_strands.js has four extra strand sets (`maw80`,
  `throat80`, `cardia80`, `sto80`: ropes of drool off the teeth and petals, more mucus across both mouths, the stomach's ceiling dripping),
  built always and drawn only under the style.
* **Her**: `WEARU.uSweat` (rgb tint, amount) adds a grazing-angle glisten with a sparkle of beads to every wear-shaded character material, fur and
  skin more than cloth, building with the fear (16b). 11c `SQ_BEATS` / `sqGain`: at the big beats every emotional FACE field is pushed up to 35 %
  further from rest for about a second (`vhs80SQ()`); FACE_TRACK itself is unchanged.
* **Score** (03_audio.js): a detuned saw drone on D with a square sub through a slow-swept resonant low-pass, and a 16th-note arpeggio
  (Dm / B-flat / C, square + saw, tape echo) scheduled ~0.12 s ahead on the audio clock. `AU.update(..., { score })` drives it; 17_game.js passes
  0 under other styles or while paused, a quiet bed at the camp, rising through the hunt and the maw, held in the gut, out at the dark, soft under
  the card. `probe()` reports `score` / `scoreGain`.
* **Cards** (00_page.html, all CSS gated on `body[data-style="vhs80"]`, `.v80` blocks hidden otherwise): the title is a VHS box / pulp poster
  (kicker, tagline, chrome-gradient title with `background-clip: text`, an inline-SVG sunset and maw, billing block, a clearly fictional "R"
  rating box; two columns at >= 860 px, one column on phones), the end card the same dress; the `#osd` "PLAY ▶" shows for the first 2 s of the
  tape. Fonts: Kanit italic 900, Bebas Neue, VT323 from Google Fonts, with system fallbacks (the headless tools block the font CDN, so their
  screenshots show the fallbacks).

Camera notes from the same pass (14_camera.js): "Please" comes half the way in to her face; "Pounding" and "Die" sit further round toward her
face (cam_lens face ~0.06 -> ~0.25); "Her face: the ring closes" is further up and round (face 0.72 -> 0.85); "Follow her" is drawn to the
gullet's axis across the drop (`T_FALL` -0.3..+0.9) so it looks down through the cardia, not into its lip; an escape from a lens down in the
throat leaves the pit up its open middle (`outOfPit`, a quadratic through a point over the throat). Still open: "The bite" (17.35..17.8) and
"Her eyes: the light goes" stayed as they were: she faces the funnel wall there, so there is no free space in front of her face; lenses tried
along the wall sit among the teeth. (Round 4: "Her eyes: the light goes" is gone, see "Flashing and the cut at 18 s".)

## Full QA pass (flesh inertia, contact smoothness, free camera)

* **The flesh's inertia** (12a `stoFlesh`, `gulFlesh`, `fleshStep`, `fleshOut`). What `stoPass` works out each frame (cage, wrap, clamp out past
  her and its domes, the neck, the sight line) is now a TARGET; the drawn stomach wall follows it per fine vertex on a critically damped spring
  (`STO_FW` 30 rad/s) whose acceleration is capped (`FLESH_AMAX` 70 m/s²), so a target that jumps (a limb flung against the wall, the neck let
  go as she drops) is crossed in ~0.15 s instead of one frame. The no-clip guarantee is kept: a vertex the clamp or its dome holds off her
  (`PM > 0`) is never left inside that radius, one inside her margin (0.9 `STO_MG`) is pushed only as far as it takes (`fleshOut`, keeping the
  motion as velocity), the lens clamp and the neck's rows sewn to the gullet ring stay exact. The gullet's last 2.6 m (from `GUL_FR0`) carries
  the same spring from `T_SPHINCTER` - 0.3 on (the mouth snapped back as she dropped out of it), exact where its clamp / dome holds it or
  within 0.6 m of the lens. Seek-safe like `STO_OF`: reset to the target on a seek and whenever the rest pass writes the wall.
* **Contact eases on and off.** The stomach's wrap offset (`STO_OF`) eases toward its target every frame (`STO_TAU` 0.08 s, `STO_VMAX` 1.6 m/s: it follows her trunk rather than lagging it and catching up), on
  and off alike (it used to be zeroed in one frame whenever the wrap or the sight line switched off), and between the crushing waves the wall
  stays on her (`stoWrapAt`: it comes in over ~1.2 s from the clench (smootherstep), then 0.96 of the way in between waves, fully home in each hold: a tonic hug, not a spring back to ~12 cm). A limb (where
  the keep-out `STO_EA` stands past her trunk's exit `STO_EX`) gets a wider berth (`STO_EAL` 6 cm / 7 cm PS1) so the eased wall drapes
  round a flailing arm instead of being thrown off it by the clamp. The wrap's field (`stoWrapField`) is worked out on a 20 Hz clock of
  scene time (`stoWrapCached`; the clamp casts its own spokes between) and only over the rows round her.
* **Measuring it.** `stomach_check --what contact` and `contact_check` now print a "contact rate" line per zone: the rate of change of the
  trunk / row gap (mm/s) and of the wrap share (%/s), p95 / max, and "snaps" (the gap moving > 40 mm within 0.2 s).
* **A free lens outside the chamber** (`gutS.lensIn`: within 1.15 of the stomach's ellipsoid) no longer parts the wall or clears its sight
  line: from out in the earth those stood the wall out of the chamber in fins toward the lens.
* **Under the ground** (16_sky `soilDome`, `earthUnder`, `camUnder`): a free lens below the clearing sees packed earth (a strata-shaded
  dome round the lens) and the earth's underside (a downward-facing ring with the pit's mouth cut out), not the sky, the jungle and the
  ruins through the one-sided ground. Never for a directed lens. The overlay particles (spores, dust, birds; no depth test) are hidden while
  the lens is under the ground or down in the shut creature, and no spore drifts in the earth round the pit.
* **Sphincter lobes** (11b `lobesAvoid`): with no room even squeezed to `SPH_SX0`, a lobe shrinks where it is (its outer edge on the wall)
  instead of sliding out through the wall. The shut collar's pads meet in a smooth pucker (07d: the creases close and the lip draws in as it
  shuts; it read from up the gullet as a dark star). Teeth held at the ring's stretch by her are capped inside the wall (`sk.lim`).
* **Webs and slime inside** (12b): thicker, and the VHS sets across the mouths and off the stomach's ceiling use the soft material too
  (`softC`), in a dim colour (with the hard glint they read as bright needles and bars).
* **Shots**: "Shoved on" is from up the tube, off to her face side (it looked up her legs from under her boots); "The last squeeze" is now
  two shots: on her bowed head and the ring from up the tube, aimed at her head, then "(her face)" from `T_CARDIA` + 1.3 as her face comes up.

## Sharp edges in the waves (wave pass)

The user saw sharp edges in the waves ahead of and behind her, frame by frame. `node tools/wave_check.js --html build.html [--models ps1]
[--fps 60|30] [--speed 1|0.75|0.5] [--t0 20.15] [--t1 49.4] [--json out]` steps scene time exactly as play does (`t += 1/fps * speed *
slowAt(t)`, `slowAt` is on `__st.dbg`) and measures EVERY frame over the whole drawn gullet, both collars, the stomach (and `stoB`: the
stomach without its neck rows) and the sleeve: the largest angle between adjacent faces' normals (welded across seams; slivers left out),
the normal Laplacian / curvature, and the acceleration as seen (per display frame), each with where it is (s down the tube, + ahead of /
- behind her hips, ring row, bearing; her and the lens's distance). `--sheets DIR [--views cine,follow,out]` shoots every 2nd frame at
60 Hz from the directed lens, "Follow her", and a lens outside the tube / chamber tracking her, tiled 6 x 5 per sheet.
What made the edges, and what now prevents them:
* **The lens's clearance** (12a `gulLensK`): the rings within 0.45 m of the lens were held open and the next one not at all: wherever a
  wave met the lens (the directed lens rides ~1 m behind her) a 0.4 m ring stood next to a 0.12 m one. Now it eases off over `GUL_LENS_F`
  (0.4 m) past `GUL_LENS_R`; the wrap eases off toward the lens too; `gulGoals`' lens and "between the lens and her" terms are soft.
* **Her wrap's ends**: the dilation round each ring stopped dead 5 spokes from her (spokes past it were not wrapped at all), and the rings
  past her head and feet switched the wrap and the lumps off in one ring. Now each spoke takes the wrap by its distance to one that meets
  her (`GUL_EW`, all within 2.5, none at 6), the lumps fade over 5 rings round her (`GUL_LW`).
* **The slope envelope** (`gulPass`, `GUL_SLOPE` 0.9 down the tube, `GUL_SLOPE_C` 1.1 round it): before her clamp, the radius may rise from
  any point no faster than that (a min-plus envelope, per spoke and per ring), so any step becomes a rounded shoulder, flesh only ever
  brought IN toward a ring that is in; the rings round the lens and the side chambers keep a floor (`GUL_PROT`). Waves (max slope ~0.4)
  are untouched: their depth and speed are as before.
* **The lining's rings / ribs** (`gulF.ring`) were pow-5 crests one fine row wide; band-limited down the tube (two [1 2 1] passes, rescaled
  to the same depth).
* **Display despike** (07b `sbDespike`, on any wall with `W.despike`: the gullet and the stomach): whatever is left that stands off the
  mean of its four neighbours by more than `SB_DS_T` of their spacing is drawn toward it (only the excess, two passes), never into her
  (bodySD < `mg`) nor toward the lens (a point held there lifts its four neighbours to it instead); only the drawn grid (the cage, the
  flesh springs, her clamp's bookkeeping never see it). Only on the rows round her and the lens (`W.despike.r0 / r1`, set by each pass:
  the stomach's rugae elsewhere are folds it should not soften), and on the throat's weld rows (07d `sphJunction`, `sbDespikeGrid`).
* **Left as they are**: (the stomach's neck fold is fixed, see the neck above: per-frame max over its rows now 180 -> median 51-69 deg; it still creases when the whole dome is clenched in to ~0.1 m of the centre, ~56.8 s, and in some frames as she drops through it.) Her clamp and the stomach's wrap / lens sphere (12a `stoPass`) still leave a
  crease near her in some late-clench frames (stoB > 100 deg in ~20% of frames from 46 s, near her or the lens).
* **The collars** (07d): the profile leaves the wall tangent to it and rounds over at the lip ((1 - q^2)^1.5 of its height), it used to
  leave the wall square (a ~90 deg crease round each collar's foot); PS1 has 7 profile points (was 5).

## The contact sleeve (12a1_sleeve.js)

**Off by default** (the page's "Sleeve" button, localStorage `snaptrap-sleeve` = "on"); when on, down the gullet (`T_GULP` + 0.5 ..
`T_FALL` - 0.1). Round 3 (clean muscle rings) is described under "Round 3" below; open items there.

Down the gullet the flesh is vacuum-sealed round her in contracting muscle rings by a separate, finer wall (`slvMesh`, 84 x 48 detailed,
60 x 36 PS1) parametrised in HER body's coordinates: a tube along a smooth axis through her (head, neck, chest, hips, then straight on
between her trunk's line and her thighs': both legs one bundle, folded or kicking legs are lobes of the outline, never a bend of the axis),
not on the gullet's spokes from its centre line. Past her head and feet the axis runs on to the tube's centre line and along it
(`slvGulExt`), so the ends meet the wall square. The axis is a centripetal Catmull-Rom resampled by arc length, curvature-limited to
`SLV_RLIM` (its rings never cross on the inside of a bend); its frame starts at her chest (theta 0 her right side) so a head turn does not
spin it. Each frame (`slvGul`, from `gulPass`'s write pass, before the gullet is shown):
* her drawn mesh is sampled (`slvInit`: per 3.5 cm cell and octant round its bone, the outermost vertex; skinned on the CPU) and projected
  onto the axis (each sample from its last segment); each sample is written into the 4 grid vertices round it, so the sleeve between
  vertices never dips in past one;
* each ring: bridged, closed over +-1 spoke, rounded by lifted blurs (`slvProfile`), the same along her (`slvOutline`); `SLV.HR` keeps a
  tighter, less rounded outline that a gripping ring follows (into the gap between her thighs, round her arms); over time, in her body's
  coordinates, the outline goes out at once and back in over `SLV_TAU` (flesh closing back, not snapping; reset on a seek);
* the gap (`gap` in `slvGul`): muscle rings fixed to the tube every `SLV_LAM` 0.15 m. On each pump a crest runs down her every `SLV_LW`
  0.45 m (`slvBandA`: builds, holds, lets go slowly, on the PUMP clock), so several rings grip her at once at shoulders / chest / hips /
  thighs and the squeeze travels down her; the stage clamps (`ringAt`, `gulSq`, `chokeSt`) grip on the same rings. A gripping ring seals to
  `SLV_GR` (6 mm) and leans a little (`SLV_TWT`, a twist), the membrane beside it is pulled taut (`SLV_GM`), the flesh beyond swells with
  the displaced volume (`SLV_BUL`); tonic `SLV_GT`. Boots get `SLV_FEET` more. Gripping rings are shaded dark, taut membrane paler;
* hood / lens / ends: wherever its presence is < 1 (`slvHood` over her head, `slvLens` round the lens and its line to her face, the flares,
  the tube window `SLV_GA` .. `SLV_GB`) only its RADIUS on its own row and bearing goes over to the wall's there, never nearer her axis
  than her outline: no row or spoke crosses another;
* no sharp edge: the radius may not fall away faster than `SLV_SLOPE` round the ring or along her (it is only ever raised);
* the gullet's own wall from her neck down becomes the sleeve's outer skin (`slvGulSkin`: in her frame each vertex keeps its bearing, its
  radius goes to the sleeve's + a thickness that is thin on a gripping ring and thick on the swollen flesh, so from outside you see her form
  pinched by rings), and is never inside the sleeve.
Her pose reads the same rings (`slvGrip(t, part)`, pure): shoulders crushed in and arms pinned (at her sides, or over her head if they
are there), spine curled by a ring on her chest and arched by one on her hips, legs pressed together, mouth forced open, eyes squeezed;
`slvRelief` a gasp as a ring lets go; `slvSlam` a small jolt of her hips on each pump's slam and (14_camera, `slvShake`) a few millimetres
of tremor in the directed and follow lenses. `slvCover(x, y, z)` says how far a point in the gullet lies within the sleeve's span.
`tools/sleeve_check.js` measures it (older metric); the round-2 per-frame tool lives in the agent's scratch (gframe.js: sleeve and gullet
dihedral every frame with its place, surface gaps, a clip screen, snaps).
A stomach version of the same tube was tried and left out: through the clench her limbs are flung wide by the tentacles, which blew it into
lobes and fins and hid her from every lens. **The clench comes before the flood** (`T_RISE` = `T_FLOOD` + 0.7, 01_core.js): the acid stays
low through the first crushing holds (`poolYAt`), then rises faster to the same level; the flood's captions, face beats, audio cues, pool
rings, her flood pose term and the "Chin up" shot moved with it.

### Round 3: clean muscle rings (12a1)
* **The rings** are plain hoops fixed to the tube (no twist: the per-band lean read as a coil from outside), every `SLV_LAM` = 4 of the
  gullet's fine rows (detailed) / 3 (PS1), both 17.7 cm, so a ring always lands on the skin's own rows (no aliasing). Each has a cos^2
  profile down the tube (`slvRingB`, half-width `SLV_RH` = half a band: between two rings it is all membrane). Per row (`SLV.RW`, the same
  all round her): `shape` how far the outline is the tight one (`SLV_RT` 0.5 of the profile even at rest, so the bands always show; all of
  it at a grip), `ring` the grip x profile (the gap goes to `SLV_GR`), `taut` the membrane's tension (gap `SLV_GT` 18 mm tonic -> `SLV_GM`
  10 mm when a ring grips: sealed onto her), and the outer skin's thickness (`SLV_TKM` 30 mm on the membrane + `SLV_BUL` 35 mm of swell
  beside a gripping ring, `SLV_TKR` 12 mm on a ring): from outside a regular series of waists with the flesh swelling between.
* **Two outlines** (`slvOutline`): `SLV.HR` tight (closed over +-1 spoke, rounded little), what a ring follows; `SLV.H2` the membrane:
  `SLV_HULL` 0.85 of the way to each cross-section's convex hull (`slvHull`, a three-coins scan: the drawstring between her limbs instead of
  a lobe at every arm, leg and tail), closed over +-2 rows and `SLV_SMI` 6 rounds of [1 2 1] along and round, never in past the outline.
  Both relax back in over `SLV_TAU` in her body's coordinates.
* **Shade**: the bands dark (`slvShade`), on the sleeve's vertex colours and on the tube's skin (`SLV_GSH`, per fine gullet vertex; gulPass's
  colours multiply by it).
* **Sampling**: one sample per cell, octant AND bone (the PS1 hip pouch, on its own bone, was outbid by body vertices farther from their
  bones and never sampled: 25-50 mm through the sleeve on almost every PS1 step); each sample padded by `slvBonePad` (tail 14 mm, pouch and
  feet 8 mm, + 4 mm PS1 / 2 mm detailed for the cell size).
* **Cost**: the fit (her samples, the outline, the rings, the skin) runs on a `SLV_HZ` (30) clock of scene time and at once on a seek; on
  the frames between, the radii as laid ride her axis as it is now (`slvPlace`, `slvGulSkinHold`; rows kept at the same arc length from her
  head). gulPass's write pass skips its own per-spoke clamp on rings the sleeve wholly covers (`slvGulFull`, `SLV_SKIP`); a skipped ring
  the sleeve did not lay is pushed off her (`slvSkipOut`). The skin envelopes the sleeve over each skin row's span (no chord cuts it).
  Seek-safety: a held frame is within one 30 Hz tick of its fit, the same as playing to it up to that tick's motion (as the relax history).
* **The skin's map** (`slvGulSkin`): each skin vertex is projected onto HER axis (its nearest point; the axis is curvature-limited) for its
  arc length, bearing and radius, and keeps its bearing; it used to match whole rings to sleeve rows by the tube's metre. Each laid vertex
  is pushed off her proxy; between fits `slvGulSkinHold` re-lays them per vertex.
* **Open (why it is still off by default)**: clip_check with it on, 19.3-48.2: detailed 92 bad steps (sleeve 28, worst -8 mm at the knee;
  gullet 68, worst -153 mm at 25.9, knee), PS1 88 (sleeve 10, worst -11 mm; gullet 81, worst -121 mm at 24.45, hips). With the sleeve off
  both are 0. The per-vertex map did not change them: at 25.9 the skin vertex nearest the clip ends up inside her proxy (-27 mm) after the
  frame although every laid vertex is pushed out, so something after the lay moves it (or the push-out does not converge); not found yet.
  gut_check with it on: a strand (detailed, 10 mm) / a gland (PS1, 12 mm) outside the tightened gullet at 36.5, on top of the known
  t=56 web and pool rim. cam_lens clear; --follow flags only 20.05-20.18 (the same with it off). Cost: gutAnim ~+35-45% (slvGul ~1.3 ms
  avg, a fit ~2.7 ms). A ~0.2 s balloon of the gullet's own wall past her feet near 30.07 s was there before.

### Round 5 (session "contact"): the gullet blocker, found (still off by default)
What moved the laid skin back inside her, and what was the checker's:
* **07b `sbDespikeGrid`, the held branch** (affects every wall with `W.despike`, sleeve or not): a point held because moving it would take
  it into her used to draw its four neighbours up to it unchecked; on a ring pinched in onto her that pulled skin vertices 1-4 cm into her
  after `bodyPushOut`. A neighbour is now left where it is if the move would take it nearer than `mg` to her proxy (and deeper than it
  was), or if `hold` marks it.
* **The skin's bearings** (`slvGulSkin`, two passes over its rings): each skin vertex kept the bearing it had round the TUBE's centre; her
  axis is off that centre, so in her frame the 24 bearings bunched on one side and left 60-90 deg gaps on the other, and a chord across a
  gap cut her tail / knees (-0.1 m). On rings that go all the way round her axis (bearings in order) they go over to evenly spaced ones
  (turned to the ring's mean; by the presence and by `U`, the ring's flag eroded over +-2 rings and blurred, so neighbouring rings do not
  twist against each other), and each skin radius covers the sleeve over the span to its neighbours round the ring (15 samples, over
  cos of half the gap) and along it.
* **Sampling**: her shins and feet (`kn`, `ft` bones) are sampled in cells of `SLV_KNEE_C` (0.5) x `SLV_CELL`: the kneecap, near the
  shin bone's own origin, was outbid in its cell and a gripping ring (the tight outline `SLV.HR`) ran 1-2 cm through it.
* **clip_check's reference** (tools only): the gullet's inside reference was the tube's centre line. With the skin tight round her the centre
  line can lie outside the skin ring (winding number 0: exactly the "bad" rings), and even inside it a ray from it to her knee crossed the
  next, tighter ring. On rings the sleeve lays, the normals' sense is taken from the sleeve's axis and the parity rays start from the
  nearest point on her own bones (proxy capsule axes). It still flags a wall that goes between her bone and her skin; it would not see one
  passing wholly through her (bone and skin both outside it). `--sleeve on|off` on every headless tool; the gullet / sleeve clips print
  where on the skin / sleeve they are (`dbg.gul`, `dbg.slv`).
Measured, clip_check 19.3-48.2 at 0.05 s with the sleeve ON (bad steps; worst): before detailed 158 (gullet 83, -148 mm; sleeve 80,
-16.7 mm knee), PS1 115 (gullet 93, -193 mm; sleeve 24). After: detailed 76 (gullet 55, worst -70.6 mm at 27.2, knee; sleeve 22, worst -4.3 mm, an ear; stomach 1, the known cardia-neck artifact at 47.2); PS1 66 (gullet 58, worst -70.8 mm at 28.7, hips; sleeve 8, worst -5.7 mm, tail). The same (new) checker on the round-4 code, 27-37 s: 67 bad steps; now 37. With the sleeve OFF: gullet 0 on both sets; stomach 3 (detailed) / 2 (PS1) steps, the known cardia-neck checker artifact, identical to the round-4 build (seek_test OK both, gut_check identical, cam_lens clear).
**What still blocks it** (why it stays off): (1) real gullet-skin clips remain, mostly her hips / knees / tail at 26-42 s on rings the
skin wholly lays (the nearest skin vertex 9-16 cm from the clip, every skin vertex outside her proxy): a skin triangle spans across a lobe
of her that the 24-spoke ring does not resolve even with even bearings (her folded legs are lobes 0.2-0.25 m off the axis) - the skin
needs more spokes than the tube has, i.e. the tube should only reach the sleeve's rim and the sleeve itself be the surface over her
(the round-5 design, not done); (2) wave_check with it on is far worse than off (gullet per-frame max dihedral, 25.3-28.8 at 30 Hz: median
~163 deg / >100 deg in ~80 % of frames, the sleeve itself ~146 deg; off: 72 deg / 4 %) - but that was already so in the round-4 build (whole gullet 20.15-49.4 at 30 Hz, sleeve on: 493 frames > 100 deg, median 99; now 447 / 96.5; off 44 / 75); (3) cost: gutAnim median 27-37 s at 0.05 s steps (every step a fresh fit): off 4.1 ms, round-4 sleeve 8.1 ms, now 8.8 ms (in play only every 2nd 60 Hz frame fits).
The stomach half of the shared surface (the sleeve round her in the clench, driven by 12a3's ring clock) was not started this round.

### Round 6 (session "contact6"): the sleeve IS the surface over her (gullet; still off by default)
* **The tube is not drawn under the sleeve** (`slvGulHide`, `SLV_GH`): each gullet skin vertex gets the sleeve's presence at its place
  (`SLV_GPW`, sampled from `SLV.PW` = row presence x hood x lens as laid); any quad of the tube's fine grid with a corner over `SLV_HIDE`
  (0.04) is made degenerate in the gullet's index (the original kept in `SLV_GH.I0`; only the changed span is uploaded, ranges of several
  fits before one upload unioned). The tube is drawn up to the sleeve's rim, where the sleeve has gone over onto its wall. Hidden vertices
  are still laid on the shell as before (strands, glands and the checkers read WS).
* **`slvShow` (off: `SLV_SHOW` 0)**: not drawing the sleeve's quads where it lies on the wall (0.02) hid its folds round the hood and the
  lens (sleeve median dihedral 25.3-28.8: 147 -> 111 deg) but opened holes to the outside round the follow lens (~30 s): the sleeve is laid
  at the wall's radius on ITS bearing round her axis, not on the drawn wall, so "on the wall" is not exact. Kept for the next round (it
  needs the sleeve's rim placed on the drawn wall first).
* **Its outer side** (`slvShell`): the same grid laid out by `SLV.TK` x presence (thin on a gripping ring, thick on the swollen flesh), sharing
  the sleeve's index, uv and colours, gutMat. From outside the tube this is her form ringed by muscle, at the sleeve's 48 / 36 spokes.
* **Pads** (`slvBonePad`): base 6 mm detailed / 8 mm PS1 (was 2 / 4), tail +16, shins +4, ears +4 mm: the chords between the sleeve's
  vertices cut 1-6 mm into ears, spine, elbows, knee and tail.
* **Tools**: clip_check and wave_check read the full index (`SLV_GH.I0`, `slvSI0()`) and skip quads that are not drawn (clip_check also drops
  vertices with no drawn quad round them). `wave_check` lists the shell as `shl`.
* Tried and dropped: moving the sleeve's PLACE (not just its radius) onto the wall's point where it goes over to it, so its rows would not
  cross past her ends: worse (sleeve median dihedral 147 -> 178 deg).
Measured, sleeve ON, full clip_check (19.3 .. T_BLACK, 0.05 s): detailed 0 bad steps (was gullet 55 + sleeve 19), PS1 0 (was gullet 58 +
sleeve 8 / 10). Sleeve OFF: 0 / 0 as before. wave_check 20.15-49.4 at 30 Hz, sleeve on: gullet frames over 100 deg 456 -> 35 (median 97 ->
71 deg; sleeve off: 44 / 75 in round 5); the sleeve itself as before (round-6 base 728 frames, median 121; 577 / 105 with slvShow on). gutAnim median (clip_check steps, every step a fit):
detailed 8.4 ms on vs 5.9 off (+42 %), PS1 5.2 vs 3.4 (+53 %, one run, noisy: 4.7-5.2 across runs); round 5 was 8.2 / 4.7 on.
**Why it is still off**: (1) the sleeve's own dihedral: folds of 150-180 deg remain at full presence over her folded legs (rows ~55-75 of 84
at 28.6 s) and round the hood and the lens where it goes over to the wall, ~3/4 of frames over 100 deg (target < 120 every frame); (2) the grip: sleeve_check's median gap at a pulse
is 26-31 mm on a ring (target <= 10) - the outline is the outermost sample per 3.5 cm cell, binned into 2 x 2 grid vertices, closed and
blurred, then the gap; a tighter ring needs the ring rows to follow her real surface (e.g. per-spoke nearest-surface radius, not a binned
max); (3) cost +40-50 % (target 30 %). **The stomach half was not started** (see the round-5 note: the sleeve round her driven by 12a3's ring
clock, the chamber wall reaching its rim; the open question there is the rim: the chamber wall is ~1 m off her, so the sleeve's ends need
their own flare onto the clamped chamber wall, not the gullet's `slvGulOwn`).

## The stomach's seal (12a2_sto_sleeve.js) and the curl (10b)

**The curl** (10b `stoHoldAt`, `stoCurlAt`; `STO_CURL_ON`, **off by default**: with it on gut_check finds the webs, the pool rim and a piece of flotsam outside the clenched wall at 46.3 / 47.5 and clip_check tentacle A 32 mm through the wall at 46.3): from the roll on, through the clench, the tentacles hold her up in the middle of the chamber
(her hip is anchored so the middle of her curl sits on `STO`, between the ankle tentacles below and the wrist tentacles above) and in each
crushing hold she is folded into a tight ball: knees to her chest, arms pinned in over it (IK targets in her body frame, so the coils go
with her wrists and ankles), back rounded (spine and pitch, through `stoHeavy`'s low-pass), head up enough for the lens to find her face.
Between the holds she is half curled and shoves out at the flesh (the effort block: elbows, knees, chin up for a breath). All of it lets
go over 0.7 s from `T_RISE` as the acid floods in (she uncurls and strains up for air, as before).
**The seal** (`STO_SEAL_ON`, **off by default**): with the chamber's centre inside her ball every spoke of the stomach wall meets her, so
the radial wall can close onto all of her. `stoSealPrep` bins her drawn surface (12a1's skinned samples, `slvSkin`, read-only) and the
rings of the tentacles that hold her (not their roots: a root rides the wall, and the rings at a root pushed the wall out after them, a
runaway) by the stomach's spoke grid, then closes, drapes and rounds that envelope (`STO_SE`); stoPass brings each fine vertex to it +
`stoSealGap` (26 mm tonic, 8 mm at a hold; PS1 34 / 16) by `STO_SW` (in time `stoSealAt`, from the clench to `T_RISE` + 0.7; not the
spokes down to the acid's floor, not the neck, not where she is more than `STO_SL_FAR` out), clamps it at `STO_SE` + `STO_SL_MIN`
instead of her padded proxy + `STO_MG` (applied at once, no dome spread), and skips the flesh spring there (its offset is eased already).
The lens keeps a narrower pocket (`STO_SL_LQ`) and the sight line a narrower window that reaches her face (`STO_SL_EM` / `STO_SL_ES`).
Round 3 (session "stomach"), still **off**: the lens pocket / narrow sight window is one smooth elliptical opening in front of her face
(`STO_SL_W*`: centred on the spoke through a point `STO_SL_WB` short of her face on the line from the lens, `STO_SL_WR` high there, wider
across, a wide sst rim; inside it the seal's weight goes to 0 and the shipped wall's own soft sight line applies); the spokes down to the
acid seal wherever her sealed place on them is clear of the acid (`fl`: only by height over the pool, no elevation cut-off), with the
curl's middle raised to `STO_CURL_Y`; whatever of her or a coil stands out is tented (`STO_SL_FALL` a spoke, max-minus dilation into
`STO_ST`, two passes) before the rounding, so a limb is a tent and not a spike. Measured (detailed, 53.35..55.25 at 60 Hz, directed lens;
gap = wall radius - her outermost drawn radius in that spoke bin, sealed vertices; dihedral over the drawn wall less its pole rows):
without tents the holds were 4 mm p10 / 36 mm median but 170 deg dihedral median (shards); tents at 0.022 a spoke 104 deg (shipped wall
114) but 145 mm median gap; at 0.04 (as left) 5 mm p10 / 64 mm median in holds, 165 mm between, dihedral 121 median, still 179 max.
The radial wall cannot both hug a curled body with limbs and coils out and stay smooth: a sealed surface needs its own parametrisation
round her (as the gullet's sleeve), with the chamber's wall reaching it. Why it is off: from inside, the window's sides and the tentacles' sheaths fold into radial shards (dihedral up to 180 deg away from the
neck); the tentacles are squeezed flat between the seal and her padded proxy (12c's drawing); clip_check found her hips through the floor
at the third hold while the acid rose (now released at `T_RISE`, not re-verified with the seal on). Measuring it: the R&D scripts in the
round's scratch dir (per-frame gap of her outermost drawn vertex per spoke bin to the wall, window bins apart, and whole-wall dihedral).

## The stomach's muscle rings (12a3_sto_rings.js; round 4, session "stomach")

**On**: peristalsis that sweeps the whole chamber. The rings are planes across the chamber's long axis (`away`: from the clench on she lies
along it, head toward -away, feet toward +away) travelling from the -away end to the +away end, `STO_RG_LAM` 0.95 m apart at
`STO_RG_V` = LAM / `STO_CP` (one ring per crushing wave; a ring's middle crosses her chest, `STO_RG_U0`, at the middle of each hold of 10b
`stoPulse`), so the squeeze runs down her from her head to her feet. Profile `stoRingProf`: flat top `STO_RG_W0` either side, smootherstep
shoulder `STO_RG_W1`. Strength `stoRingEnv`: a shallow ripple from the splash, full with the clench, easing after `T_STILL`. All pure in t.
* **The waist** (`stoRingApply`, a post pass at the end of 12a `stoPass`, after her clamp and its bulge, before `stoFlesh`): every fine vertex
  of the stomach under a ring is drawn in toward the chamber's axis by `STO_RG_D` (0.18) of its distance (more in each hold), the ring laid
  by the vertex's REST place along the axis (it rides the grid, not the deformed wall). Not over the dome (`STO_RG_TOP`, faded out from
  lat 0.5 to 0.68: the webs hang from it), not near the acid (`STO_RG_POOLF`, only from 14 cm above the surface, full by 45 cm: the
  flotsam, the pool's rim, the floor and the remains on it stay), faded round the lens (0.3..0.75 m). Near her (within 1.6 m of her
  pelvis) a vertex moves in by at most 0.6 x (its distance to her proxy - 8 cm), so a ring passes round her and never into her (a first
  version gated this on `BP.box` and it never fired from this pass, not investigated; clip_check then found her feet 12 cm through).
* **Shading**: `STO_RGS` (ring x strength) darkens the band on the stomach's vertex colours (12a stoPass, up to 42 %).
* **Her pose** (10b, end of `stomachFight`): each part reads `stoRingOn(t, u)` at its own place along the axis: a ring over her chest lays
  her back down (spine straightened, pitch toward lying, hips 3.5 cm down, roll damped), over her shoulders presses her arms in to her sides
  (and gives the held arm's IK 45 % back toward her: the tentacles keep her wrists), over her knees straightens them; the breath is forced
  out (mouth open, eyes screwed shut). Fear and effort only.
* **The hug** (`STO_RING_HUG_ON`, **off**): where a ring crosses her it closes onto her. The contact has its own parametrisation round her:
  per 3.5 cm slice across the axis (`stoRingPrep`), her drawn surface (12a1 `slvSkin` samples within `STO_RG_SLAB`), as a polar outline
  round the slice's centre (her samples' centroid, smoothed along the axis) at 72 bearings: outermost of her per bearing, closed, 30 % of
  the way to her convex hull, rounded, never in past her; the lens / sight line / held tentacles as tents (`STO_RG_FALL` a bearing);
  slope-limited along the axis. Each vertex is laid by its REST bearing round that centre at outline + `stoRingGap` (15 mm tonic, 5 mm in a
  hold); the displacement is smoothed over the grid and slope-limited (`STO_RG_HSL`); 07b `sbDespike` takes a `hold` array so ring-laid
  vertices are not pulled off her (it moved them 1-6 cm); 12a `stoFlesh` takes them exactly. Measured (detailed, 54.5-55.5, distance
  from ring-held wall vertices to her skinned drawn mesh): p10 9-17 mm, p25 18-37 mm, median 36-65 mm. **Why it is off**: on the chamber's
  own 64 x 42 grid the wall has to travel 0.5-1 m from where stoPass leaves it to her within a ring's shoulder (2-4 rows), and wherever the
  hold is partial (the shoulder, the acid's line, the lens) neighbouring vertices take crossing paths: per-frame dihedral ~180 deg near her
  in most frames of 53.5-57 (baseline 108-142). Things that did not fix it: a convex hull of everything (too far off her, 6-20 cm), the
  current bearing (the clamped wall is not star-shaped round her), the rest bearing + rest axis place (reverses neighbours along the axis),
  min-plus limiting of the displacement's size, smoothing it. What it needs: a separate finer sleeve mesh in her body coordinates (as 12a1
  in the gullet) that the ring's middle draws, with the chamber's wall only reaching its rim.
Measuring it: `window.__stoRing` (G slices, W hold, K switches hug / free / pose / prep for bisecting) and the round's scratch scripts
(per-frame dihedral over the stomach's sim grid; ring-held vertices' gap to her skinned mesh).

## The intensity pass (horror: dread, pressure, panic, claustrophobia)

Everything is keyed to the `T_*` constants and the pump clock and is a pure function of scene time (seek-safe); nothing changes the walls,
the sleeve, the strands or the tentacles, and nothing moves the lens (so the walls' clearance of `cam.position` and cam_lens are untouched).
* **The creature's heart** (`beastBeat(t)`, top of 03_audio.js): a phase tabulated once (the integral of its rate: ~46 bpm hunting, 58 by the
  slam, 66 in the fight, 74 at the clench, 40 once she is still) -> `{ ph, q, pulse }`. The audio fires a wet lub-dub (`FX.beast`) as the phase
  crosses a beat (none on a seek); 16c `dreadLight` throbs the veins (`fleshU.uBeat` / `uHunger`, max'd over 12a's values) and the lights with it.
* **Audio** (03_audio.js, cues in 17_game.js `INT_CUES`): inside the creature everything is dull (`muf` down to ~3 kHz) with a short dark body tail
  (a generated convolver, sent by `update({ inside })`); her voice stifled by the flesh (`FX.cry` kinds 0 cry, 1 whimper, 2 stifled scream, 3 effort;
  `FX.gasp`; fear and effort only); a groan of the ring's muscle on every pump that works her (`PUMP_MARKS`, none in the choke's hold); the slam
  (`FX.slam`: a deep thud, the `stun` low-pass shuts her ears for ~2 s, a ring on `bus.ear` that bypasses the muffle). One-shots are panned:
  a cue's 4th field says where it is (`"her"`, `"sto"`, `"pit"`) and `fireCues` passes `panOf(where)` (that point's side of the lens) to `AU.firePan`.
* **Camera** (16c `dreadCam`, called in 17_game after the shake): `DREAD_PUNCH` [time, zoom, roll, decay] crash-zooms (the lens's fov, directed
  camera only) and dutch tilts on the bites, slams, the fall, the stab, lighter on each throat / cardia chew; a slow push-in through the choke's hold;
  inside, a handheld breathing drift (small pitch / yaw, wider with her fear, flail and `gulSq`; stilled in the choke) on the directed and follow lenses.
  The slam is a hard cut to black for `SLAM_BLACK` 0.035 s of scene time (17_game's fade; it falls in the slam's hit-stop, ~0.5 s on screen) and comes back on a crash-zoom with a tape tear. The vignette closes with the rings.
* **Tape** (15_post `tearU` / `tearY`, 16b `V80_TEARS`): on the worst moments (vhs80 only, none under reduced motion) a band of lines torn
  sideways, darkened, with white dropout streaks.
* **Light** (16c `dreadLight`, after `gutAnim`): `gutLight` x (1 - 0.55 x max(0.75 `gulSq`, `chokeSt`)) in the tube, x the heart's pulse, x her
  lamp's stutter (`lampStutter`: 0.09 s slots drop out, more often as the rings close, at the slam, in the choke and the cardia).
* **Remains** (16c `dreadRemains`): a torn strap, a compass (side chamber 1: what her lamp finds in "The side chamber" shot) and a boot lie in
  the sacs of `GUL_POCKETS` 0, 1, 3, each riding one fine vertex of `gulWall.WS` (the nearest to `gulPocketPt(pocket, depth)`, found once),
  4 mm in from it toward the tube's axis. Drawn whenever the gullet is.
* **Her performance** (10_pose `gulletStages`, the "desperation" block before the choke's hush; not the sleeve block, no pacing windows): hands
  hooked into claws (`P.clawL` / `P.clawR`, 11_apply_pose curls the finger tips hard and shows the claws), an arm up the tube dragged down the
  lining (the elbow straightens behind the trailing hand), short kicks while the ring is not gripping, her back shoved into the wall on each
  held beat. In the flood her claws hook into the wall.
* **The shorts' crotch** (08a): the seat panel ends where the torso does (y -0.125) in a shallow cap (`capLen` 0.32, the fur's 0.25); its old
  round cap (to y -0.176), skinned to the pelvis alone, hung between her thighs and read as a lump once her legs moved apart.

## Flashing and the cut at 18 s (round 4, polish)

* **`tools/flash_check.js`** renders every display frame as play shows it (a fake clock: performance.now advances 1/fps a frame, the page's
  own loop stopped; t += (1/fps) x speed x slowAt(t)), reads the canvas (mean luma + an 8 x 5 region grid), the slate's shot name, and flags
  single / two-frame spikes (whole frame and per region), alternating flicker, flash cuts (a shot under 3 frames) and dark runs.
  `--style`, `--models`, `--cam follow`, `--reduce` (prefers-reduced-motion), `--frames DIR` (every frame as a small JPEG for sheets).
  Region spikes are mostly fast motion (the fang, the machete, a hand at the lens); look at the frames before fixing anything.
* **The cut at 18 s**: in the default ("clear") staging the end of the fight at the lip ran Please -> POV -> "Her eyes: the light goes"
  (T_POV + 0.22, a lens down among the closing petals, ~1 s on screen of petal muddle) -> SNAP. That shot is gone from both stagings:
  her POV holds to the SNAP and the picture darkens over it (17_game: fade 1 -> 0.58 from T_POV + 0.12 to T_SNAP), so the light goes in
  her eyes. "Please" sits a little higher and comes in less (0.18 of the way, was 0.45): coming in to the lip's edge the lip and her face
  swapped frame to frame as she was yanked.
* **Flash cuts removed** (shots on screen under ~0.2 s at 0.75x): "Dragged (clawing at the ground)" (scene 11.81, 6 frames between "Trip"
  and "The slash"; at 0.75x with the slow motion this is the cut at ~18-20 s of wall clock), "The pool" (48.31, 6 frames: "The drop"
  holds) and "Chin up (at the surface)" (56.02, 6 frames: "The acid rises (wide)" holds). Still short but kept: "The whip (from behind)"
  (9 frames), "Her face: the second mouth" (11), "The run (toward us)" and "The folds: deeper" (14).
* **The impact starburst** (`#impact-fx`, a difference-blended overlay outside the canvas, so flash_check cannot see it) was switched fully on
  for each impact's hit-stop (~1.9 s on screen) and then off; it now lands with the blow and fades with it (opacity 0.35 x imp^1.5).
* **Lights**: her lamp's stutter (16c `lampStutter`) is a sputter (a ~40 ms dip easing back over ~0.2 s, 0.3 s slots, a third as deep
  under reduced motion), not 0.09 s hard dropouts; the lamp's waver (12d `LAMP.k`) is slow; the aftermath lantern gutters on slow noise
  (it was |sin(real x 155)|, a strobe at 30 / 60 fps).
* **Shadow-map cadence** (17_game): shadows refreshed every 2nd (medium) / 3rd (low) FRAME, so at 30 fps they stepped at 15 / 10 Hz and the
  lit frame alternated ~1.5 % in luma every frame (flash_check's one alternating-flicker flag, the shadow play at T_POP). They now refresh by
  real time (>= 30 Hz medium, >= ~20 Hz low; every frame on high and on a tool's stepTo).
* Deliberate, kept: the hit flashes and impact punches (17_game / 15_post), the slam's black, the snap's white-out, the VHS tears.

## Her motion: joint limits and the anatomy check (round 4, motion)

`node tools/motion_check.js --html build.html [--models ps1] [--t0 0 --t1 T_END] [--esc 13,16.6|none] [--json out.json]` steps **every** 60 Hz
frame (`__st.stepTo`, the GPU draw stubbed out, so 0..T_END plus both escapes takes a few minutes) and measures, per frame and per window
(walk, hunt, maw, throat*, gullet, labyrinth, cardia*, stomach; * = the sphincters' windows), each joint in its parent's frame: elbow/knee
flexion and their bend off the hinge, hip flexion/abduction/twist, shoulder (behind the body plane, twist), wrist, ankle (pitch, turn,
roll), spine and head, tail bones; knee/elbow flips (the joint's pointing direction turning > 35 deg in a frame); per-bone angular
acceleration and hand/foot/head linear acceleration (pops, snaps); planted feet sliding on the clearing floor. Limits are `LIM` at the top.
`node tools/motion_sheets.js --html build.html --out DIR --win "t0,t1" [--cams directed,follow,side]` renders consecutive 30 fps frames of a
60 Hz run; `side` draws only her (no walls, no post) from a fixed lens beside her, so limbs inside the creature can be read.
Self-intersection, ground and wall penetration stay with `clip_all.js` / `clip_check.js`.

What the check found and what fixed it:
* **Joints are written whole every frame** (11 `applyPoseCore`). The swing passes (contactPass, selfPass, herContain, the IK slerps) turn
  bone quaternions, three re-derives the Euler, and writing one component afterwards (`el.rotation.x = P.lEl`, `pelvis.rotation.y = twist`)
  kept the others: the elbows and the left hand carried the machete / wall swings for the rest of the film (and a seek did not: not
  seek-safe), and with 10b's roll (twist = pi) the pelvis's stale x = z = pi flipped her 180 deg every few frames (55-58 s). Pelvis, neck,
  hands, elbows, hips, knees, feet, spine and tail are now set in full.
* **No chirping oscillators.** `sin(t * rate(x))` races at `t * d(rate)/dt` when x moves (hundreds of rad/s by t ~ 26-50 s): the gullet's
  claw/pedal clocks at the brace and the slip (10_pose: now `rate * t + k * smI(...)`, the integral of the ramp) and the tail / hair / shirt
  flutter's `t * (f + k * flail)` (11: a cross-fade of a slow and a fast oscillator). Never write a time-varying rate inside `sin(t * ...)`.
* **`jointLimits()`** (10a, end of `legIKPass`, and again after `herContain` via the 13_vines hook): knees and elbows hinge-only (bend in
  [-3, 155] / [-3, 150] deg, at most 10 / 12 deg off the hinge), ankle box (pitch -42..55, turn +-28, roll +-25), wrist cone 70 deg, each
  tail bone within 50 deg of the last (not down the gullet, `SECG.on`, where a straightened tail lay differently against the wall and
  sharpened its drape; and not after herContain); all soft (`softLim`, a tanh shoulder). On the clearing floor the soles are re-tipped after it
  (`soleTip`: the ground wins). Leg IK folds at most 155 deg, arm IK (08 `armIK`) 150 deg. Free feet are not cocked up past ~26 deg (11).
* **`funnelFit()`** (10a, in `pose`): the maw-hang kicks were keyed in the open and herContain folded the knees through themselves to fit
  the funnel, on and off frame to frame. The kick is now eased (thigh toward hanging, then knee toward straight) just enough for knee and
  ankle (`fkLeg`) to sit inside `gutDepth`, sampled on a 30 Hz grid of the keyed pose and taken as a Lipschitz envelope
  (`max(u_k - 8 |t - t_k|)`): continuous, seek-safe.
* **`armFit()`** (10a, in `pose`, T_SQUEEZE..T_CARDIA): the same for her arms down the gullet and the labyrinth. herContain only knows
  the tube's core, so an arm keyed out into the side chamber's mouth (T_POCKET) was swung back by a different amount every frame (elbow
  49 -> -3 -> 53 -> 83 deg in 0.2 s, the hand flapping 25 cm, the wall wrapping it: wave_check's worst crests). The reach is eased at the
  elbow (toward ~110 deg, no further) as far as elbow and hand (`fkArm`, straight from P) need to sit in the tube, on a gentler envelope
  (3/s). Folding tighter, or drawing the shoulder in too, put her hand up by her head and the folds' wall pressed an ear out (clip_check
  35.5); a 8/s envelope made the arms themselves pop. Arms under IK are left alone.
* **`rootFit()` / `liftFit()`** (10a, in `pose`; round 5): the maw hang's worst jerk (hips/head 50k-170k m/s^3) was the ROOT, moved per
  frame by two passes that fought: herContain shifted her whole trunk off the funnel wall by whatever the worst capsule asked (0 -> 9 cm in
  a frame, up to 0.4 m), and contactBody's lip lift jumped 0 -> 0.8 m in one frame when a head or knee crossed `CT_SKIP` deep under the lip
  (`surfLift` read it as "under the ground"; 15.80, 17.53), also 0.1-0.27 m pops in the hunt (the log 10.3, the slash 12.55, the slip
  14.0). `surfLift` is now continuous (fades in over 12 cm past `CT_SKIP`; while hanging, `ctHang`, it fades out with the depth under the
  lip: the funnel is herContain's). The root's two corrections are taken from the pure pose instead: `fkTrunk(P)` mirrors 11b's trunk
  capsules; `rootFit` pulls P.hip toward the funnel axis as far as the trunk needs to sit inside `gutDepth` (T_HANG - 0.35 .. T_IN - 0.3),
  `liftFit` lifts it as far as contactBody's points need (up to T_IN - 0.3, not on the escapes). Both: the 30 Hz grid of `poseNoRoot`
  (pose without these two), a Lipschitz envelope (`ROOT_SLOPE` 1.6 m/s; peaks padded by what the kernel shaves, the lift only by
  `LIFT_PAD` 3 cm so she still lies ON the floor) averaged by a 9-tap bump over +-`ROOT_H` 0.12 s: position and velocity continuous,
  seek-safe. herContain's hang shift is now 0 mm; contactBody keeps a residual of <= 5 cm. herContain's hang swings come in over
  T_HANG - 0.2 .. T_HANG + 0.1 (they started in one frame: the right shoulder swung 33 deg). `dbg.ROOTDBG` (cb: contactBody's lift,
  cbi: which point, hc: herContain's shift) is a tool hook. Hang p95 hip jerk 102k -> 11.7k m/s^3; flips 54 -> 34.
* **The arm IK blend** (11 `ikBlend`, freeze round): `slerp(q0, 1 - ik.w)` took the short way from the keyed arm to the grip IK, and
  where the two point the same way ~180 deg apart in twist (the hang's overhead arm, the stomach's arms over her head) the short way
  switched sides mid-ramp: the shoulder flipped 60-145 deg in a frame (14.52, 15.62, 57.6, 57.9, 58.77). It is still a slerp, but the
  hemisphere is chosen by the twist about the keyed arm left after swinging its direction onto the IK's, read in a fixed window per arm
  and act (`IKT_WIN`: before the slash, up to the drop, the stomach; measured over the film), not by the dot's sign; where the short way
  is the window's way it is the old slerp exactly. If a new IK ramp lands near a window's end, re-measure (log d and w in `ikBlend`).
  `ik.tw` (optional, >= w) lets the twist go slower than the swing: the hang's grip pops off at T_POP in 0.07 s, its 180 deg of twist
  now unwinds over 0.4 s. The stab's grab -> stab IK (10_pose) swapped the elbow hint for its exact opposite in a frame and its weight
  dipped to 0.5 (max of a fall and a rise): the hint now comes up and over, the weight is max(grab, stab) (the 53.77 shoulder pop).
* **The throat's floor** (11b `gutDepth`, freeze round): shut until T_GULP - 0.1, it vanished in one frame while the gullet switched in,
  and what herContain swung her legs against changed in a frame (both hips snapped ~60 deg at 20.03-20.05). It now sinks `FLOOR_DROP`
  over `THR_OPEN` (0.2 s, ending at the old moment) while the gullet's tube grows in from nothing. Tried and dropped: a pure leg fit
  (funnelFit pattern, thigh up / knee folded against the floor) - tilting the thighs up drove the knees into the funnel's wall and
  herContain fought it harder (hips 160 deg, kFlips 90-150). Open: herContain still swings the legs per frame there (19.88 kFlip ~44).
* **Her own run of the gullet** (11b `gutDepth`, r12): the gullet term looks for the nearest centre-line point only within `GD_RUN` (45)
  points of her station (`herM(tt)`, cached per tt) from T_GULP - 0.3 to T_FALL + 0.5. Over the whole line, a hand braced ~0.5 m off the axis
  near the coil's last turn was as near the run above it: the push flipped between frames and her arm swung 36 cm in one (48.72). All
  callers are her limbs and proxy, so the window is always about her.
* **VHS gels in the gut** (16b, r12): the teal kicker is off inside the creature; its glints on the lining's bumpy scales blinked frame to
  frame (a cyan patch, 29.3 / 31.6-36.6). The slam's cut (17_game, SLAM_BLACK) is a dim frame (fade 0.45), not black. The stomach's flotsam
  near a lens under the acid rises out of it instead of sinking toward the lens (12a).
* **Planted pins stay put** (10a `uncrossFeet`): a foot on a keyed pose's pin (`ik.pin`) is not pushed to "its side" of the hips as they
  turn over it (the crouch by the pack slid a planted foot ~0.2 m through the dirt).

## Frame-time hitches (round 4, polish)

`node tools/frame_profile.js --html snaptrap.html [--models ps1] [--fps 60] [--speed 0.75] [--win 5]` steps every display frame of the film as
play does (the page's own loop stopped) and times each one on the real clock, with the strands' and the tentacles' share; it prints p50 / p95 /
max per 5 s of scene time and the hitches (a frame over 2.5x the median of its neighbours and 8 ms more). Headless the draw is SwiftShader
(CPU), so compare builds on the same machine. What it found, and what was done:
* **Shader compiles on first appearance** (renderer.info.programs rose on exactly those frames): the roar (T_BURST), the rag (T_SLASH + 0.2),
  12.95 s, the snap (T_SNAP + 0.05) and the pool (48.15 s). 17_game now draws the whole scene once into an 8 x 8 target ~0.6 s after load
  (everything shown and unculled for the call and put back, not the lights, her meshes with and without received shadows): programs, buffers
  and textures are ready before the film needs them. Open: frame_profile still shows one ~100 ms frame at T_SNAP + 0.05, all native time;
  a CPU profile of that same frame (walked from 0 the same way) is 8 ms, so it is not the scene's own work (headless GPU sync?).
* **The rope groups' window resets** (12b `rpReset`: 90 settle steps of every rope) landed on the frame each group first showed (throat
  18.96, labyrinth 27.81, stomach 43.91: 20-35 ms). The reset is pure, so `rpPrewarm` does them between frames after load.

## Round 5: the rings wrack her; the cardia's corkscrew and the drop (session "sphincters")

* **Why the lips stood off her** (mean ~72 mm, 9-17 % of the lip within 30 mm): she is never centred in a ring (at the throat ~9 cm off its
  axis), and the lip's fit was round + oval about the axis, so raised to clear her far side it stood off everywhere else. The fit (07d,
  `sphCollarUpdate`) now has the first harmonic (`COL_SHIFT`: the opening pulled off-centre toward her) and, on a bite, a third
  (`COL_H3` x `sm(0.35, 0.9, CW.bite)`: it wraps her ribs / hips); still raised until clear of her, so it only ever opens. Between bites it
  lets go by `COL_RELAX` 14 mm; on a bite it goes `COL_BITE_IN` further toward her outline. The core is cleared by `COL_CORE_MG` 5 mm (was 8)
  and found to 8 bisection steps (was 6, ~1 mm). Measured by `tools/sph_check.js` (the lip row against her core per bite, the squash, the
  corkscrew and the fall's verticality).
* **The cardia's last two pumps** (`CHEW_D` ... 0.33, 0.15, 0.02): onto her hips, forced on to her waist, then clamped there, stuck, until it
  lets her drop. `carHold` is the stage held right up to `T_FALL` (`chewEnv` fades the bites out over the last 0.3 s; her pose must not),
  `carWaist` the waist clamp. `sphAlign` holds her on the cardia's axis to the end (fully once it has her waist), and as it lets go
  (`carLet`, the last 0.28 s) her weight slips her back to `CAR_LET` past its middle, so the drop starts over the landing spot.
* **The corkscrew** (`corkAt`, `CORK` = pi): on every bite it wrenches her round its axis (`P.twist`, the pelvis, which is at her root:
  about her long axis, which `sphAlign` has on the ring's), `CHEW_S` of the way each. She goes in on her back and hangs from it on her belly,
  so the drop into the (unchanged) landing is a fall, not a flip.
* **Clamped at the waist**: her legs hang out of it into the stomach (hips flexed down, she is on her belly), kicking; she fights up the tube
  hand over hand (one arm reaching, clawing, the other hauling, 0.95 s a cycle); each bite jolts her arms in and her head down.
* **The drop** (`T_FALL`..`T_SPLASH`, the stomach branch of `swallowPose`): `fallStart()` is her pose at `T_FALL` - 1e-4 from the gullet's
  side, worked out once (a constant: seek-safe). Her hips fall straight down (the 2-3 cm the landing spot is off them taken up over the drop;
  y as before, `fall^2`); her whole turn (the corkscrew folded in: root x Ry(twist)) is pivoted the least way onto the line from her hips to
  `CAR_PIV` up the tube (her body sliding out past the lip after her hips, upright once `CAR_BODY` has dropped), then slerped into the
  landing's over the last 40 %; the corkscrew unwinds out of `P.twist` into the root over the drop so the Euler numbers either side of
  `T_FALL` match (10a's `blendJumps` adds Euler deltas: a representation flip there read as a 180 deg jump). Joints ease from the hang into
  the landing's. At `T_SPLASH` and after it is the old landing exactly.
* `cardSh` (the last squeeze's arms pinned) ramps in over 0.45 s from `T_CARDIA` - 0.3 (was 0.2 s): the arms swung down from over her
  head in 0.2 s and the elbows flipped.

## Freeze round (session "freeze-world"): the acid, the debris and the lobes while clenched
* While the stomach is clenched (after T_CLENCH) the muscle rings crush the wall so far that the wall along a bearing from the chamber's
  axis is not monotonic (inside at 0.1 m, outside at 0.2, inside again at 0.3), and round T_RISE..T_STILL even the axis at the waterline
  can be outside it. `poolPass` (12a) therefore lays the rim, per bearing, where the surface FIRST meets the wall going out from the
  axis (a 4 cm scan + bisection, margin POOL_IN + 2.5 cm), down to nothing where the wall has closed over the axis; before T_CLENCH it is
  the old level sample + bisection.
* The flotsam (and the bones after T_BLACK): `stoHerd(p, ext, t, rimA, rimR)` keeps the piece level (on the acid), bisects it in along
  its own bearing, else puts it on the pool's widest bearing, else returns false and the piece is hidden (drawn under). It never moves a
  piece up (the old fallback aimed at a point above the low acid and lifted pieces 0.1 m clear of it). `herdOver` is the test: 15 points
  of the piece's ball, the wall less 5 cm, each on its own bearing (`stoWallAt`).
* The stomach's webs (12b): roots are pulled inside the wall on their OWN bearing (the material point a root rides can lie outside the
  crushed wall measured that way), and the wall clamp wins over her push-out.
* `lobesAvoid` judges clearance in each lobe's unit-sphere frame, which is not exact for the thin squeezed discs: gutAnim runs it twice
  (the second pass sees the squeezed lobe), and the cardia's margin is 5 cm (her gear reaches past her capsules into its discs).
* (Was open: tools/cam_lens --follow flagged 60.42/60.45 in real-time play: the follow lens was placed after gutAnim, against last frame's
  wall. Round 6 tries the step before the creature pass, `followTrial`; see Frame order.)

## Round 6 polish (session "polish6"): what was in front of the lens
Each was found with `tools/lens_probe.js` (per frame, the drawn meshes nearest the lens inside the frustum, skinned meshes skinned on the
CPU, with how much of the frame their near vertices span) and, where the nearest was not the culprit, `tools/hide_test.js` (the frame shot
again with each near mesh hidden). `tools/page_eval.js` runs page-side JS files against a build (window.__st.dbg now also carries poolS,
pool, fernGroups and logMesh).
* POV: the sky closes (18.4): a maw petal swept 3-6 cm past the lens. The lens sits 4 cm over her head and 10 cm aside (to her head's
  right), not 12 cm over: the petals stay >= 12 cm off and close over the frame as a wipe.
* The log (10.3-10.9): the lens looked down the log's axis and its sawn end stood end-on as a big flat disc; it is off the axis and up.
* The slash (12.6): `fernClear(p)` (14_camera) eases a ground lens out of the path ferns' leaves (d -> 0.72 R + 0.28 d inside R = 1.1 m
  of a fern's stem, level).
* SNAP leaves: kicked leaves below y -0.1 are hidden (the SNAP's burst sank through the hole into the throat, by the gullet's lens).
* "It takes her" (25.1-25.2): the throat's additive glow disc (07 `throatGlow`) washed the frame out as the trailing lens passed 0.3 m over
  it: its opacity now fades with the lens's distance (0.3-0.9 m). The ropes (12b `strLensK`) and their beads also thin away within
  0.12-0.45 m of the lens (drawn pass only).
* The surface closes (59.47): the clenched wall stood across the old lens's sight line and gave way over two frames; the new lens
  (stoCam 0.1, 0.1) has the line to her face 0.2 m clear before the cut.
* 60.1 wedge: while clenched, `poolPass` limits the rim's slope round the circle (POOL_SLOPE m a radian, min-plus, so it only ever comes
  in): one bearing a frame was dropping from 1 m to 0.17 m beside full-width ones, a sharp wedge of acid. The flotsam sinks under the
  surface within 0.35-0.75 m of the lens (the herd steps pieces in; the hat brim and the boot rode up as hard slabs by the lens).

## Round 7: rolling-lobe sphincters, grip-and-slip entries (session "sph7")
* **The first slide into each ring is grip-and-slip** (10_pose `slipIn(L, t0, t)`, `slipSpeed`, `slipCatch`; tables `THR_SLIP`,
  `CAR_SLIP`): three lurches, each a smootherstep over the first `slide` share of its time, then caught; the last eases all the way in.
  The throat's `THR_DROP` now goes in over 1.0 s from T_GULP + 0.02 (it was one 0.4 s smoothstep: a 1.38 m/s drop and a whole-body jump);
  the cardia's first two chew pumps (`CHEW_D[0] + CHEW_D[1]`) are one slipIn over 2 x CHEW_P from CHEW_MK[0]. Each catch bites
  (`chewAt` takes `0.9 x slipCatch`), the throat's chew stage starts at T_GULP + 0.06 (was + 0.4) so the catches already crush her,
  and the springs' targets open while she slips (`thrOpenAt` + 0.45 x slipSpeed, `carOpenAt` + 0.3 x slipSpeed).
* **The collar rolls** (07d `sphRoll`, `CW.ph` / `CW.ra`): COL_RB swells each side of the lip bulge the collar's face into the lumen
  (COL_RA, COL_RW) and travel toward the hole on her side (s > 0, up the tube) and away from it on the far side: an everting torus,
  a conveyor round her. Phase = pumpG (the stick-slip clock: they roll as she surges) + 3 x slipIn (one roll per lurch of the first
  slide); they lag round the ring (the lobes swell in sequence) and are zero on the wall edges and at the lip (the lip stays the round
  muscle's fit, so the round-5 grip numbers are untouched). A swell never goes in past the lip + 4 mm, and near her each bulged row is
  tested against bodySD and halved / dropped until clear.
* **Open: the cardia from below** (T_FALL..T_SPLASH). The "lip" is not the collar or the stomach's neck: it is the gullet's own last
  rows. She falls straight down out of a nearly level tube, through its floor between the ring and the end; gulPass's clamp pushes
  each vertex "out past every part of her on its spoke", and the floor's downward spokes cross her whole body, so the tube's floor hangs
  up to 0.74 m below STO_TOP round her (rest ~0.11 m) and springs back over ~0.1 s at 51.3-51.4. Fix needs either a capped / wrapped
  clamp for the rows past the cardia ring during the drop, or the ring's axis turned down at the end so she leaves through the mouth,
  not the floor. Tried and reverted in round 7: parting the last 0.3-0.9 m of the tube sideways (level, square to the tube) instead
  of down. With a tight margin it cut the hood at 50.8-51.0 from ~0.6 to ~0.3 m but put her knee 4-29 mm through the end rings;
  with a 4 cm margin and the neck's sewn end rings left alone it was clip-safe there but no longer reduced the hood (the drawn
  mesh's last two rows hang with her whatever the clamp does: their driver is still to be found) and her ear went 17 mm through
  at 50.65. Also tried: rounding the stomach neck's elbow during the drop (no visible change: it is not the neck).
* Tools: `tools/sph_strips.js` (consecutive-frame strips from lenses fixed to a ring: `cut` = only her and the collars, `below` = in
  the stomach looking up at the cardia, `up` = above the throat), `tools/herm_check.js` (her progress clock per frame: peak speed,
  acceleration and lurches), `tools/sph_check.js --thr0 / --car0` (start a ring's window earlier, e.g. the throat's first slide).

## Round 7 (session "peri7"): the slam lands; the peristalsis as lobed muscle rings
* **The slam** (10_pose `slamSt` / `slamHit` / `slamGrind` / `slamRip`, `SLAM_IN` 0.1, `SLAM_HOLD` 0.5, `SLAM_V` 3.6 m/s): an accelerating
  attack (u^2: fastest on the impact frame, `T_SLAM`), a grinding hold (a fading 9 Hz shudder, then a slow grind), easing out over 0.35 s
  into the choke. It was nothing but the wrap going from half to full: `gulSq` was 0 at the slam and the walls stood ~0.1 m off her. Now
  `gulSq` takes `slamSt` (so the light, the drift, the face and the sound read it), `gulWrap` is fully home, 12a `gulGoals` closes the
  stretch round her (`m - 0.15`, 0.8 m wide) and the ring behind her head (`m - 0.95`), the shock runs out along the tube both ways
  (`slamRip`: a crest and a weaker trough at 3.6 m/s, fading over 0.3 s; the cage rings after it), and the ring between the lens and her
  may close to 0.58 (was held at 0.8: you see it come down). Her pose (`gulletStages`, the slam block): the breath driven out, arms jolted
  and pinned together over her head, head snapped down, back curled, knees forced up, shaking in the hold, trunk crushed (`sqS` / `sqP`
  to `SQ_MAX`); `reliefM`'s drive on down the tube is faster (most of it in the first 0.1 s). 16c `SLAM_BLACK` 0.035 -> 0.008: the cut
  to black was ~0.8 s on screen (the hit-stop) and hid the impact; now a ~0.18 s blink between the walls rushing in and the crush.
* **Contact off her drawn surface** (12a `gulTight` = `slamSt`, `gulTightField`, `GUL_TX`): her capsules stand 3-8 cm off her flanks and
  back (round, on an oval trunk), so a wall on the proxy never looks as if it is on her. While `gulTight` > 0 each ring's spoke exits are
  taken from the sleeve's CPU-skinned samples (12a1 `slvSkin`, with the sleeve off too): per sample its two rows and spokes take
  rho cos(dtheta) / cos(half a spoke) + a pad (trunk, thighs, shins: half the sample's pad + `GUL_TMG` 4 (round 8; was 2) / 9 mm; arms, head, feet,
  gear: the whole pad + 8 mm; the tail + 15 mm, round 8), never past the capsules' own exit; the clamp's push-out to the proxy is skipped on those rows. Only rows
  within 1.3 m of her (the coil's other run passes ~1.1 m away). Measured (tools/slam_check.js, detailed, play-stepped): the radial gap at
  her outline (wall radius less her outermost trunk/leg vertex per ring and spoke) at the hold, median 125 -> ~35 mm, 25th pct 100 -> ~15
  mm, cells within 15 mm 0 -> ~25 %. Not the 5 mm asked: the 24 / 20 spokes cannot follow her outline (a spoke next to an arm or the tail
  is held out with it, and the dilation round each ring falls away at `GUL_DROP` a spoke); a finer wall over her (the sleeve) is the way there.
* **Lobed peristalsis** (12a `gulLobes`, `gulLobeEnv`, `GUL_LA` / `GUL_LS`): rings of `GUL_LN` 6 plump lobes fixed to the tube every
  `GUL_LAM` (= `SLV_LAM`, the sleeve's bands, ~0.2 m), staggered ring to ring. A ring fires as one of the travelling waves reaches it
  (front at `GUL_LV` 0.852 m/s, each wave its own strength, `gulWaveStr`) or as the pump works her through it (`ringAt`: the grip and the
  push ring, so her stick-slip stays in sync), and the slam fires all the rings round her. `gulLobeEnv(tau)`: a swell ahead (displaced
  volume, -0.13), the lobes inflate over 0.2 s, clamp and hold to 0.36 s, sag through rest (-0.14) and settle by 1.5 s; while a ring is in,
  its crest rolls a little down the tube. Applied per fine vertex in `gulPass` (the cage has only 8 columns): ring-wide depth `GUL_LD` (0.06) +
  `GUL_LL` (0.035) x a cosine lobe (deeper - 0.1 + 0.1, or a pow-1.6 lobe - read better from outside but failed wave_check: on 24 / 20
  spokes a lobe is 4 spokes, a polygon), faded out within ~1.1 m of the lens, x the along-tube cos^2 (half-width 0.85 `GUL_LAM`, so neighbouring rings blend); crests lit and creases dark in
  the paint (`GUL_LS`). The goals' smooth travelling Gaussians are now a soft base (0.14 deep, was 0.3).
* `tools/slam_check.js`: per play frame, the outline gap (o25/o50/o75, share within 5 / 15 mm), the old vertex-to-mesh gap, the wall's
  mean radius over her trunk / legs and the least ring behind her and their per-frame change, her `sqS`, her hips' step.
* Measured at the end (final build): clip_check full 0 bad steps on both sets; seek_test OK both; gut_check detailed all inside, PS1 one
  strand 12 mm out at t = 42 (the same in the round-6 build: 12.2 mm); cam_lens directed and --follow clear on both sets. wave_check
  gullet 25.3-42.9 at 30 fps x 0.75: max 116.9 -> 116.5 deg, p95 95.4 -> 97.3, median 76.3 -> 79.9, frames > 100 deg 17 -> 22 (five of
  them the slam's crush, 39.3-39.84). gutAnim median (clip_check, detailed, same load) 8.8 -> 9.1 ms. Slam (slam_check, 39.2-39.75, outline
  gap): detailed median ~100 -> 35-42 mm, 25th pct ~67 -> 15-18 mm; PS1 ~113 -> 56-68 mm, 25th pct ~80 -> 30-34 mm.
* **Open**: (1) the lobes at the depth that passes wave_check (0.06 + 0.035) barely read from outside (docs/img/r7/peri7/wave32_*); the
  deep version (0.13 + 0.17, pow 1.6) read as discrete swelling rings (wave32_out_deeplobes_rejected.jpg) but put ~350 frames over 100 deg:
  readable lobes need more spokes than the tube's 24 / 20 (the sleeve's 48 / 36, or a lobe mesh of their own). (2) The slam's contact is
  ~4 cm from her drawn body at the median, not 5 mm (see above). (3) From the directed lens the crush closes partly over her (it is the
  slam's point, but she is mostly hidden for ~1 s of the hit-stop).
* **The "Wave" button** (00_page `b-wave`, 17_game; localStorage `snaptrap-wave` = "deep" (default since round 8) | "lobes" | "classic", then a reload;
  12a `GUL_LOBES`): classic is the round-6 wave (the goals' smooth travelling Gaussians 0.3 deep, no lobed rings). The slam (stage,
  contact, ripple, pose, blink cut) is the same in both. `clip_check --wave classic|lobes`; seek_test reads env `SNAPTRAP_WAVE`.

## Round 8 (session "gullet8"): a finer gullet; deep lobes are the default; the hood (diagnosed, open)
* **48 spokes detailed / 32 PS1** (07a `GUL_RAD`, was 24 / 20), native in the gullet's grid (no render subdivision): the rows, the cage
  (8 columns) and every `gulWall.colsF` reader (07d's throat weld and cardia `colR`, 12a's stomach neck `stoNeckLive`, 12a1, 12b, 12d)
  are unchanged and adapt to the column count. `GUL_SPF` is the ratio to the old count; per-spoke constants scale by it (`GUL_DROP`, the
  dilation's reach `GUL_DN`, the wrap share `GUL_EW`, the crease blur's passes).
* On its own the finer wall creased MORE (wave_check lobes 22 -> 129 frames > 100 deg): the 24 spokes had hidden two shape faults.
  (1) **The bend cap** (`gulF.bcap`, `GUL_BCS`): a side chamber (6.75 m) bulging to 2x the radius toward the coil's bend centre (~1 m
  radius) folded its rows over each other (138 deg). Each vertex may reach no further out than where its row spacing falls to 40 % of
  the axis's (curvature averaged over +-8 rows, never below 1.4 x the rest radius), soft (tanh) from 0.6 of it. (2) **The lobe rings
  blend**: each row took only its NEAREST ring's contraction and lobe phase, so at every ring boundary the depth and the phase stepped (a
  one-row ridge every 4 rows: the deep lobes' creases, not the spoke count). `GUL_LA` is now per ring; each row sums the three rings round
  it under their overlapping cos^2 windows (with each ring's roll). Lobes fade out near the throat weld and the cardia's mouth
  (`gulLobeEnds`).
* **Wave default = deep** (0.13 + 0.17, pow-1.6 lobe; button cycles deep -> lobes -> classic). wave_check gullet 25.3-42.9, 30 fps x 0.75,
  detailed, frames > 100 deg: before lobes 22 / deep 242; now lobes 23 / deep 23 (max 107.5, p95 97.8). The rest are the slam's crush at
  her (8.4 m) and fixed spots far from her (2.2, 9.2-9.4 m), as before.
* **The slam** (`gulTightField`): each drawn-surface sample now sets the `GUL_TJ` nearest spokes each side (finer spokes than samples left
  spokes on the capsules' exit, 3-8 cm out; with only the nearest two, clip_check had her spine 4 mm through at 39.3), and the trunk's
  margin `GUL_TMG` is 4 mm (2 left her tail 1 mm through at 39.35). Measured and rejected: letting the dilation round each ring fall off
  faster while `gulTight` is on (`GUL_TDROP`) and running fewer crease-blur passes (`GUL_TBLUR`, both 0 now): outline gap median (slam_check,
  detailed, hold 39.3-39.84) 41 -> 34 mm (1, 0.4) -> 26-28 mm (3, 0.75), but the frames > 100 deg at her in the crush rose 11 -> 44 -> ~80:
  the wall can follow her outline only by creasing round it. Result: detailed median gap ~41 mm (unchanged from round 7); PS1 64 -> ~52 mm.
  The 20 mm target is not met; a separate contact surface (the sleeve) remains the way there.
* **The hood** (tools/hood_check.js: per frame, how far the last rows hang below rest, drawn vs simulated): the last rows hang up to 0.70 m
  down (50.8-51.3). The driver is her clamp, not anything after gulPass (drawn = simulated): the row planes are infinite, and her legs
  (hanging straight down from the cardia ring's centre from ~50.78) and then her body (dropping vertically from it) cross the last rows'
  planes below the floor, so each floor spoke is pushed out along itself to her; gulFlesh then holds it ~0.1 s after she has gone. A
  dive of the curve's last ~0.5 m (07a `GUL_DIVE`, off) at 28 deg left it at 0.5-0.7 m; a steeper dive tilts the cardia ring (sph8's) and
  her hang. Open: either her drop leaves along the ring's axis (10_pose), or the last rows ignore parts of her past the mouth's plane.

## Round 8: the sphincter lobes as fat rounded bulbs (session "sph8")
* **What is drawn** (07d `sphBulbUpdate`, `sphBulbMesh`, `bulbMat`), the default (`SPH_LOBES`: localStorage `snaptrap-sph` other than
  "classic"; the page's Sphincters button still switches to "classic"). The collar is laid out as before (the round muscle's fit of the lip,
  its edges on the wall, `C.inR`, the profile rows the strands and checks read) but not drawn. A finer grid on the same profile is drawn
  instead (`BLB_SA` 10 columns a lobe / 4 on PS1, `BLB_NR` 31 rows / 15; the collar's rows Catmull-Rom'd along the profile, linear round
  the ring, `C.rw` the wall's radius at each collar point). It carries rounded volumes: each lobe's swell is an ellipsoid cap
  (1 - rho^2)^0.75 of its footprint (half-width `BLB_W` 0.62 lobe spacings: neighbours overlap, so a crease is a deep U, not a knife fold) (rho in lobe widths round and profile heights along), pushed out along the profile's normal into the
  lumen (on the flat face of a wide ring that is UP out of it: a swell pushed only radially, as round 7's were, left a flat ruffled
  frill). There is one ring of n lobes at the lip (`BLB_LIP` deep, `BLB_HL` tall, one per pad, swelling in sequence while it works,
  +45 % on a bite) and `BLB_RB` 2 rolling rings each side, half a lobe round from the lip's. On her side (s > 0, up the tube) a lobe swells
  up out of the wall and rolls toward the hole until it merges into the lip's. On the far side lobes roll out of the lip and away,
  shrinking: an everting torus. Phase `CW.ph` (pumpG + the first slide's lurches, as round 7), lag `BLB_LAG` (whole turns round the ring, so it is seamless). The union is
  the max, so the creases between bulbs are deep. They are darkened in the vertex colour and recessed toward the wall (`BLB_CR`, deeper
  shut: `BLB_CRS`, shallow while it has her). While shut, the lip's lobes swell up and down out of the pucker. The lining is the gullet's,
  at twice the collar's tile, with a softer bump (smooth wet volumes, not scales).
* **Never past the wall, never into her.** r <= the wall's radius at that point; no lobe crosses the axis. Each vertex in her box (or
  within `LOBE_LENS` of the lens) is tested against `bodySD` (`BLB_MG` 8 mm). If it fails, the swell gives way (bisection on its height).
  If even the face is on her, the face backs off toward the wall, as the collar does.
* **Grip** (tools/sph_check.js now measures the drawn mesh's lip row): the lip's lobes crush onto her. Bite median gap: throat 8.4 mm
  (classic 12.7), cardia 8.4 mm (18.0). cov30: throat 83 % / cardia 90 % (detailed). Full numbers are in the round's report.
* **Known, not this round's:** the cardia's collar (classic and bulbs alike) comes 6-24 mm into her on ~13 frames at 46.57-46.78, and
  ~50-60 mm during the drop (50.8-50.95). The same vertices do it after re-running the creature pass (`tools/sph_probe.js --regut 1`), so it
  is not frame order: the face lies on a wall she is already in. Also: in `sphUpdate` the `CW.dy` / `CW.roll` assignments sit inside a
  `//` comment (since round 7), so the lip's drag and the creases' turn are never applied. Left as is: fixing it changes the grip.
* **Cost**: the collar's profile is Catmull-Rom'd onto the fine rows once per collar column each frame (`B.tab`), the fine columns lerp.
  The test against her skips `bodySD` while a point is within (last measured distance - margin) of the last point measured on that
  column (her distance is 1-Lipschitz). Bulbs ~0.5-0.6 ms a ring idle, 1-2 ms while they grip her (`tools/sph_bulb_perf.js`).
  gutAnim (tools/sph_perf.js, median of 41, headless, noisy) is about +1-3 ms over classic where a ring is laid out: detailed 20.9 s
  10.2 -> 11.8, 23 s 10.3 -> 13.0, 30 s 3.0 -> 5.8, 46.7 s 10.1 -> 8.9, 48 s 14.1 -> 12.4 ms; PS1 20.9 s 4.8 -> 6.9, 46.7 s 4.0 -> 6.1 ms.
  That is over the +15 % budget in places. Next step if needed: skip re-laying an idle ring's bulbs (not working, her and the lens far)
  while its collar has not moved.
* Tools: `sph_strips.js` gains `ax` (a lens down the ring's own axis looking back up it: the cardia from the stomach side; the old `below`
  lens sees only the tube's floor), `dir` / `fol` (the film's directed / follow lens), `--sph`, `--nochar`; `sph_check.js --sph` and the
  drawn mesh's nearest point to her per frame; `sph_probe.js` (per frame, the profile row and depth of the drawn mesh's deepest vertex in
  her); `sph_fold.js` (the sharpest crease of a drawn ring and where); `sph_perf.js` (gutAnim ms at chosen times, builds side by side);
  `sph_bulb_perf.js`; `wave_check` reads the bulbs where they are drawn. `window.__sph.collarUpdate / bulbUpdate` for the tools.

## Round 9: the storyboard and the X-ray views (session "story9")

The shot list is written up beat by beat in docs/STORYBOARD.md.
* **Shots.** `SHOTS_MODE` (localStorage `snaptrap-shots`, page button "Shots") picks the list.
  * `story`, the default: `storyList(t, P)`, which edits the classic list. It drops, splits and inserts shots by name, then sorts by start.
  * `classic`: plays `shotList` exactly.

  New shot names are in `STORY_NEW`, so they survive the "clear" staging filter. The locked-off ones are in `STORY_LOCKED`, and 16c gives
  them no handheld drift. `curShot(t, P)` returns the current entry.
* **A shot's 5th field is its X-ray spec.** It is a function returning `{mode: 1, a, b, r0, r1, open, w}` for a cutaway cone, or
  `{mode: 2, p, n, axis, len, rad, open}` for a section. `shotBase` skips `grabPush` on these shots, because its `gutSafe` would pull an
  earth lens into the gut.
* **15b_xray.js.**
  * `xrHook` wraps the fleshify materials (gullet, stomach, collars, bulbs, feelers) and the pool. It wraps them on top of the chainShader
    getter and keeps the setter, so 15_post's ps1 hook still chains.
  * The fragment test `xrCut` discards fragments inside the cut. A cutaway gets a Bayer-dithered rim, and the lining darkens toward the cut.
  * `xrCaps` are the gullet's and stomach's own geometries, drawn 4.5 cm out along their normals by a ShaderMaterial. They draw only round
    the cut: an annulus on the near side for a cutaway, the inside of the wall for a section.
  * `xrEarth` is a soil backdrop around the lens.
  * In outline styles, 17_game leaves the gut walls out of the normal pass while an X-ray shot is on.
  * Off (localStorage `snaptrap-xray` = "off"): no hooks are compiled in, and the storyboard keeps the classic shots in those windows.
* **X-ray lenses sit in the earth.** They are at least 0.9 m from the tube's axis and outside the chamber, so 12a's lens terms are zero and
  the walls behave as in classic. tools/cam_lens.js mirrors `xrCut` and does not count wall vertices that are not drawn.
* **Tools.** cam_lens, clip_check, flash_check, frame_profile and motion_sheets take `--shots story|classic` and `--xray on|off`.
  seek_test takes the env vars `SNAPTRAP_SHOTS` and `SNAPTRAP_XRAY`.

## Round 9 (session "pulse9"): peristalsis that hits and lingers; hard clenches shove her into the wall
* **The "Pulses" button** (00_page `b-pulse`, 17_game; localStorage `snaptrap-pulse` = "steady" for the round-8 behaviour, anything else
  = "hit", the default; then a reload; 10_pose `PULSE_HIT`). Steady is exactly the old code path (every round-9 term is multiplied by
  `pulseZone`, which is 0 there, or gated on `PULSE_HIT`). `slam_check.js --pulse`, `pulse_check.js --pulse`.
* **The schedule** (10_pose `pulseList` / `pulseAt` / `pulseRing` / `pulseZone`, pure in t, one hit per pump mark: the pump clock and
  herM's stick-slip are untouched). Pulses run over the squeeze, the valve, the duct, the drag after the choke and the last squeeze
  (`pulseZone`: T_SQUEEZE .. T_SPHINCTER, 0 under the slam, the choke and the relief (strands 25 mm out at 39.2 otherwise), which stay the biggest hits; the throat's and the cardia's chew
  and the relief are as before). Every other pump is a hit (a pulse every 1.4-1.6 s), the pumps between are a light ripple (strength
  ~0.35, 0.14 s). Every third hit is hard. Per hit: the ring comes down the tube at her (`PULSE_V` 1.8 m/s, its lobes firing:
  `ringAt` returns the pulse ring in hit mode, so `gulLobes` draws it), slams on over the 0.1 s before the mark, lingers 0.42-0.7 s
  (grinding, a 7 Hz shudder fading) rolling from her shoulders (0.6 m up from her hips) to just past her hips, rolls on past (1.4 m/s)
  and lets go over `PULSE_OUT` 0.26 s.
* **The walls** (12a): `gulGoals` eases the bands that were always round her (the shoulder ring `m - 0.43`, the body ring, the stage's
  `gulSq` ring, the pump's push ring) to a tonic share (x 0.25 / 0.3 / 0) and adds the pulse ring (0.3 deep; 0.42 left a sap strand 5 mm out at 36.5). `gulPass`: the wrap is
  full in hit mode but stops `PULSE_TON` (22 mm) short of her drape (`EY`) and, where the cage is in tighter than that, lifts the wall
  back OFF her to it (tonic: wet, breathing, not clamped). Under the ring (`pRg` = 1.4 x pulseRing) the gap closes and the target goes
  60 % of the way from the drape onto her exits (all the way, -2 cm, put her drawn head 8 cm through at 35.3: it stands past its capsule), and 45 % of the gap closes all over her while it
  holds. The stomach (`stoPass`): the wrap's target is `STO_OVER + STO_TON` (25 mm) further out between the waves (x 1 - stoPulse).
* **The stomach's waves** (10b): in hit mode each crushing wave hits over 0.18 s, lingers 0.5 s, lets go over 0.3 s (`STO_REL`) and
  leaves ~0.17 s of breath; the period (1.15 s) and so every cue on it (12a3's rings, the audio's crush cues) are unchanged.
* **The shove** (her body displacement only): gullet `pulsePose` (10_pose, after `gulletStages`): her hips across the tube along
  gulletUp x tangent (`sx`) by D (hard 8.5-11.5 cm over ~0.3 s, less where she already lies off the centre line that way, `PULSE_ROOM` 15 cm; normal
  hits 2-3 cm), one side then the other, held through the linger, drifting back over PULSE_OUT + PULSE_BACK (0.86 s); rolled onto that
  side, bent away from it, head knocked over, winded (breath driven out, eyes screwed shut, elbows crushed in, forearms braced). The far
  wall gives round her through the clamp (her exits), the near side follows her in (the wrap). Stomach `stoShove` (10b, end of
  `stomachFight`): every third wave from the second, toward -side (toward +side the wall following her came past the pool's rim), `STO_SHOVE` 9 cm (x 0.85-1.15), held through the hold, back over 0.6 s.
* Tools: `slam_check.js` gains `pe` (the pulse's clamp), `bg` / `bu` (the tightest ring on her: its median wall-to-proxy gap, and where,
  m from her hips), `lx` / `ly` (her hips off the tube's centre line, mm) and `--pulse`; `pulse_check.js` (the stomach's wall over her
  trunk per frame, the wave, her hips across the chamber, the shove).

## Round 10 (session "gpu10"): the gullet's wall on the GPU (behind "Walls: GPU / CPU"; default CPU)
* **Toggle**: 00_page `b-walls`, localStorage `snaptrap-walls` = "gpu" (anything else: CPU), then a reload (17_game). No WebGL2 float render
  targets -> CPU by itself (`GPC.why`; the button says so). Every headless tool that loads the page takes `--walls gpu|cpu`
  (clip_check, wave_check, slam_check, gut_check, cam_lens, frame_profile; seek_test: env `SNAPTRAP_WALLS`).
* **05b_gpu_compute.js**: a minimal GPGPU helper (r128 has no importable GPUComputationRenderer): `gpuOK()` (a real float round trip),
  `gpuRT`, `gpuTex`, `gpuPass` (RawShaderMaterial, GLSL ES 1.00 fragment body), `gpuRun` (one full-screen pass; restores the target).
* **12e_gpu_gut.js**: a finer gullet (2 x the CPU's rows and spokes: 485 x 97 detailed, 361 x 65 PS1; one texel a vertex) whose radius per
  vertex along its own spoke is SOLVED on the GPU each frame: setup (the CPU goal radius `GUL_RK` bilinear, her drawn surface `E`), 4 passes
  of a 45-degree dilation of her push (`Ed`), 4 passes smoothing her bound (`GPW_EB`: a normalised blur among the spokes she touches, holes filled, never
  more than `GPW_TOL` 3 mm in past a sample: the stamps were pins the membrane creased over), one pass that starts the solve AT the target
  (from the open goal 12 passes did not converge: 40 mm gaps), 11 Jacobi passes of a metric membrane at strides 4..1 (`rho >= E` always). Targets: the CPU
  goals (rings, lobes, pulses, the slam, the lens, the side chambers, the slope envelope all arrive through `GUL_RK`), pulled onto her by
  the wrap (per row `GPW.row`: weight and the tonic gap, the same clocks as gulPass). `E` is the sleeve's CPU-skinned samples of her drawn
  mesh (12a1 `slvSkin`) splatted onto the spokes round each (as round 7's slam field) + a margin (trunk/legs 0.5 x pad + 4 mm, limbs and
  gear pad + 8 mm, tail + 15 mm, her face + `GPW_FACE` 2 cm). A spoke that meets no sample is free: the membrane drapes it (no further in
  than `GPW_FLOOR` of its goal).
* **Stateless, so seek-safe**: every frame starts from the goal and runs the same passes; the result is a pure function of the frame's inputs
  (as seek-safe as the CPU goals). The wall's inertia and jiggle are still the CPU cage's (in `GUL_RK`).
* **Drawing**: `GPW.mesh`, a child of `gullet` (so every `gullet.visible` switch holds) with the gullet's lining (`fleshify`, sharing
  gutMat's flesh uniforms; colours from the CPU wall's per-vertex shade, bilinear); its vertex shader places each vertex from the solved
  radius and takes its normal from its neighbours. While it is live the CPU gullet is not drawn (`gullet.layers` 0 off) but still computed.
* **Read back** (`gpwBack`): the rows round her (the wrap's span + 14) are read each frame into `gulWall.WS` (every 2nd row and spoke), so the
  strands, glands, drips, collars and the checks that read WS sit on the wall as drawn. Tools: `window.__st.dbg.gpuWall.read()` returns the
  whole solved grid as a mesh (positions, outward normals, index, row centres, `mesh` for ray casts).
* **Measured (detailed, headless)**. Slam hold 39.3-39.6 (slam_check): radial gap at her outline o50 ~30 mm (CPU ~40), wall-to-her-drawn-mesh
  g50 ~26 mm (CPU ~39): tighter, not yet the 15 mm target. wave_check gullet, pulse 32-33 s @60 Hz: median per-frame max dihedral 83 deg,
  1/60 frames > 100 (CPU, outside lens: 74.5 deg, 0); before the bound smoothing 107 deg, 40/62. Seek: the solve has no history of its
  own (play vs one frame after a seek: median 0.9 mm); the large outliers are inherited from the CPU goals, which differ as much on the CPU
  wall alone (WS up to 15-21 cm one frame after a seek). Cost: CPU side +7 ms a frame (the samples' CPU skin + splat), the passes
  themselves are ~0.3 ms to issue; the read-back waits for the GPU (157 ms on SwiftShader: meaningless for a real GPU, where 21 passes
  over 47k texels are well under a millisecond, but it is a synchronous stall). The CPU wall is still fully computed underneath.
* **Open**: (0) clip_check with GPU walls, 19.3-51.6 at 0.05 s: detailed 1 bad step (her hand 57.7 mm through at 45.95), PS1 5 (22.65 pelvis
  2.3 mm; 44.6 / 47.65 / 47.7 fingers ~22 mm; 45.95 hand 52 mm): her hand / fingers in the cardia stretch, where the drawn-surface
  samples do not cover the fingers (the CPU wall's capsules do); (1) gut_check with GPU walls: a labyrinth strand (12b `hit: 4`) 85 mm outside the tightened wall at 33 s and 3 mm at 42 s
  (its node goes out after the tube clamp; not found yet, 12b is not this chunk's); (2) the gap target (her samples' pads + chord
  compensation + membrane between them; next: per-spoke nearest-surface instead of padded samples); (3) cost: drop the CPU wall's fine
  pass under the GPU one, make the read-back async (PBO + fence) or move the strands' clamp onto the GPU result; (4) the stomach.
* **Tools**: `--walls gpu|cpu`; clip_check / wave_check / slam_check read the GPU wall back (`dbg.gpuWall.read()`); `GPW.prof` holds the
  per-frame breakdown (inputs, splat, passes, back).
## Round 11 (session "gpu11"): the GPU wall, round 2 (still behind "Walls: GPU / CPU"; default CPU)
* **Her drawn surface, rasterised** (12e `gpwRaster`, `GPW_RAST`): instead of splatting the sleeve's CPU-skinned samples (6 ms CPU a frame),
  her meshes are drawn a second time, GPU-skinned, with an override material into `GPW.rtH`, a float target laid out as the spoke grid
  supersampled (`GPW_SC` 2 per spoke, `GPW_SR` 4 per row). Per vertex: the row whose plane is just behind it among the rows within
  `GPW_WIN` 1.6 m of herM (every 4th row, then the row; the nearest crossing wins: the coil's other run), its angle round that row's spokes
  (`GPW.tFrm`: centre, tangent, the spoke frame e / b per row), x = angle, y = fractional row, depth = 1 - 2 rho: the depth test keeps her
  OUTERMOST surface per texel. Margin by the capsule nearest the vertex (`gpwCapMargin`: trunk / legs GPW_TMG, limbs and gear + 8 mm, tail
  + 15 mm, face + GPW_FACE). The angle wraps: three draws (cut at 0; cut at pi; that one a turn on) and a fragment whose interpolated
  (cos, sin) disagrees with its column is discarded (a triangle across that draw's cut). Past the gullet's last plane (< 0.4 m, the cardia's
  neck) a vertex takes the last row. A reduce pass (`GPW_RED`) writes `GPW.rtE`: per spoke the most of the texels between its two
  neighbouring spokes and rows (a point anywhere in between lifts both ends of the chord / span), and the hands' and thumbs' capsules as
  hard exits (`GPW_HANDS`, spheres along each within a row of the plane; the last ring also takes them past its end). Setup / EB read E from
  it; `gpwRows` takes the rows she spans from her capsules' ends. **Sharp edge**: three r128 keeps one program per material whatever the
  mesh (no skinning in its needsProgramChange), so the skinned and unskinned meshes need two override materials (`mRast`, `mRastN`): with
  one, half her body was drawn in bind pose. Her meshes are lent to two scratch scenes as their children list (nothing reparented).
* **The wrap's cone** (`GPW_TENT` 6 cm): where she touches, the wrap never draws the wall more than that in under the 45-degree dilation of her
  push, so a limb reaching out gets a dome, not a one-spoke tent.
* **Read-back without the stall**: `gpwBack` issues readPixels into a pixel-pack buffer + a fence right after the passes; `gpwSync` fetches
  it late in the same frame (12a: before the stomach's neck when the rows read reach the gullet's end, else just before the strands; also at
  the next gpwFrame and in gpwRead). Same frame, same solve: WS is what it was, seek-safety unchanged. `GPW.prof.wait` = the fetch's wait.
* **Measured (headless, detailed)**: CPU side of the GPU wall 0.6 ms raster setup + 0.1 passes + 0.2 read issue (was 6.2 ms splat + a
  synchronous read). SwiftShader runs the raster on the CPU (~150 ms for 42k vertices x 3 draws, + the reduce ~15 ms), so the headless
  wait (~300 ms a frame) says nothing about a real GPU. Slam hold 39.3-39.6 (slam_check, medians): o25 / o50 / o75 19.0 / 31.5 / 54.6 mm ->
  8.8 / 16.9 / 34.3; g50 26.7 -> 17.4. Every drawn vertex of hers (detailed 41.8k, PS1 8.8k) at or inside E (tools: GPW.fn.raster / red).
  gut_check --walls gpu 33 / 42: everything inside (the labyrinth strand is gone).
* **Round 11, second pass**: detailed trunk / leg margin 2 mm (`GPW_TRUNK`; PS1 keeps GPW_TMG): slam o25 / o50 / o75 6.9 / 15.2 / 32.8 mm,
  g50 16.2. clip_check: where the coil's other run passes her (its centre line nearer than her own run's), her parity ray starts on her own
  bone; a point past the gullet's end within its end ring is in the cardia's neck passage (excused from the stomach). Full run 19.3-51.6,
  GPU / CPU: gullet bad steps detailed 3 / 272, PS1 8 / 222 (the CPU's are braids); 45.95 is clean; left: detailed 21.25 strapTab 25 mm,
  PS1 44.6 thumb 12 mm (in the other run's lumen: its rest wall passes through her hand), stomach detailed 11 / 7 (neck-passage reads, 49.5
  pouch), PS1 0 / 7.
* **Not done**: the CPU wall's fine pass still runs under the GPU one (its RK targets, the cage's push and 07d's throat junction read it;
  ~2.7 ms all told). See the gpu11 report for the open clip at 45.95 and the stomach plan.
## Round 10 (session "sto10"): the stomach's pace, the wrestle, the peak clench
* **The pace** (01_core `STO_PACE`, localStorage `snaptrap-stopace` = "classic" for round 9's timing, anything else = "slow", the default;
  page button "Stomach pace", a reload). The stomach's anchors keep their classic values as `C_SPLASH .. C_BLACK`; each stretch between two
  anchors is lengthened by its `PACE_PK` factor (slow: pound>stab x1.5, stab>clench x1.29, clench>flood x2.17, flood>rise x2.29,
  rise>still x1.67, still>black x1.4; classic: all 1), giving `T_SPLASH .. T_BLACK` (`PACE_NA`) and `PACE_X` (+5.5 s), which every later
  constant (T_BONES .. T_END) carries through `END_X`.
  **`tsto(T_X, d)`** is the scene time d *classic* seconds after a stomach anchor: `stoC` maps scene time to classic time, `stoN` back,
  piecewise linear through the anchors (identity before T_SPLASH, a shift after T_BLACK). Every `T_X ± d` written from a stomach anchor in
  src (261 of them: captions, beats `TNB`, shots, audio cues, fluids, face, wear, walls) goes through it, so beats inside a stretch spread
  with it; durations written as plain numbers (a kick's 0.12 s, a yank's 0.4 s) do not. **New code keyed in the stomach: write
  `tsto(T_CLENCH, 0.5)`, not `T_CLENCH + 0.5`** (the latter is fine for a duration that should not stretch). With classic, `tsto(T, d)` = T + d.
  Old -> new (slow): SPLASH 51.3 = 51.3, POUND 52.25 = 52.25, STAB 53.85 -> 54.65, CLENCH 56.65 -> 58.25, FLOOD 57.85 -> 60.85,
  RISE 58.55 -> 62.45, STILL 60.35 -> 65.45, BLACK 61.35 -> 66.85, END 75.75 -> 81.25.
* **The waves** (10b): slow: `STO_CP` 1.55 s (was 1.15), each hit builds 0.3 s, lingers 0.72 s, lets go 0.38 s (hit mode); steady mode
  scales the round-8 swell by the period. 12a3's rings (`STO_RG_V` = LAM / STO_CP) and 17_game's crush cues follow the period.
  The acid rises over T_RISE .. T_STILL + 0.2 (07a `poolYAt`), now 3.2 s instead of 2.
* **The wrestle** (slow only; 10b `TNB` overrides, 12c `TN_ACT`): `stoPryPush(t)`: she shoves the waist coil off her twice (T_FLOOD +
  0..0.6, + 0.85..1.45), each push rising over 0.35 s; the coil (12c W: `cinch *= 1 - 0.4 push`) snaps back down over 0.13 s and
  `stoCinchJolt` folds her over it (winded). B takes her right wrist (`wrR`), she hauls it all the way in and tears it free (`wrRfree`,
  the coil giving as she hauls), and B comes back for it (`wrR2`); L1 takes her right ankle (`ank2R`), she draws the knee up and drives the
  heel out (`ank2Rfree`), and it coils on again (`ank3R`). A grab entry `[limb, t0, t1, again]`: `again` lunges without the wind-up (it
  coiled back into its own wall root). Grabs take hold over 0.55 s and cinch over 0.95 s (classic 0.42 / 0.75). Audio cues and her effort
  voice on each (17_game). Classic: `wrRfree / ank2Rfree / wrR2 / ank3R` = 1e9 (never).
* **The peak clench** (slow only): `stoPeakAt(t)` (10b) rises from T_RISE + 0.5 over 1.2 s (so it peaks while her face is still above the acid, with the re-catches), holds to T_STILL + 0.2, eases off by
  T_BLACK - 0.2. 12a: the wrap's field is worked out a second time with her head, muzzle, ears, hair and upper arms in the set
  (`STO_WRAPH` -> `STO_EXH / STO_EYH`, only while the peak is on) and the wall's wrap offset is blended toward it by the peak, so the
  chamber comes down round her head and shoulders; the sight line's window at her face narrows (`STO_EYE_PK`). `stoTremorAt(t)` ->
  [phase, amplitude, strength, Hz]: the strain tremor builds from T_RISE + 0.9 over 1.3 s, up to 4.5 mm, its rate gliding 8 -> 13 Hz
  (the phase is the exact integral of the rate, so pure in t). It is added to the DRAWN wall after `stoFlesh` (the spring would smother
  it), outward only (never into her), weighted toward where the wall is clenched in (`STO_OF`), faded out over the acid, not the neck,
  with a broad phase drift across the wall (a shudder through the muscle, not a rigid pulse). Her pose (end of `stomachFight`): set jaw,
  eyes screwed shut, a matched fine shudder in spine, shoulders, elbows and head. Audio (03): `strain` / `strainHz` drive a low saw
  growl and a narrow creak, amplitude-modulated at the tremor's rate.
* The storyboard's "The surface closes (from above)" lens is at (0.3, 0.3) in the stomach frame in slow pace (it cut in at 0.26 m
  from her back, and the lens pocket put the wall through her spine for that frame).
* Tools: clip_check, motion_sheets, cam_lens, gut_check, wave_check, contact_check, flash_check, frame_profile take `--stopace
  slow|classic`; seek_test the env `SNAPTRAP_STOPACE`. gut_check's default times, pulse_check's and ring_check's default windows were
  moved through the same map (slow pace; pass --times / --t0 --t1 for classic).

## Round 11 (session "horror11"): the earlier victims in the stomach wall

**What it is** (07e_sto_victims.js). Five earlier victims are embedded in the stomach's thin wall: three explorers (the screamer with her hat
hanging off by its cord and a bedroll; the hanged one, upside down, a lantern still in one hand; the curled one with a rope coil and a pick),
a caver (helmet lamp, canteen) reaching out across the wall, and a long-necked frilled grazer twisted round on itself. All original, all
clothed outlines and gear, no anatomy, no gore. They are **not geometry**: `hzPatch` wraps the stomach material's composed hook (the same
pattern as 15b's `xrHook`; the X-ray wraps it in turn) and reads a painted atlas (`HZ.tex`, 5 tiles of 1.2 x 2 m; R = a soft core, G = a
wide scattered halo) through each figure's own tangent frame on the wall's **rest** ellipsoid. The rest point is rebuilt from the mesh's
`uv` (three's SphereGeometry: u = longitude, v = latitude), so a figure is glued to the flesh it is painted on: it rides every wave, the
wrap and the clench exactly, can never clip, and costs nothing on the CPU. `HZ_AT` places them (unit direction from `STO`, size, roll,
mirror); the screamer is where her head's forward axis meets the wall in the quiet.

**Lighting**: unlit they are a faint darker blotch (10-15 % darker diffuse). Lit from behind (`uHzGlow`: the creature's own glow through
the membrane, centred on `uHzSpot` behind the screamer and the caver) the flesh transmits its own colour times `uHzCol` (blood-orange;
veins dark against it, `uVein`), the rest of the diffuse drops 30 %, and the figures block it: dark cores with a soft halo. `hzFrame`
also warms the chamber's light (`gutLight`) toward the glow's red and dims it by up to 30 % while it is up (the colour it found there,
e.g. 16b's VHS gel, is the base). PS1: a 32 px-wide-per-figure atlas, nearest-filtered, hard-edged with a 2x2 Bayer threshold.

**The beat** (`hzAt(t)`, pure in scene time, every anchor through `tsto`):
* hint: two faint glows slide across the wall behind a figure (`HZ_WAVES`: in the pounding, the caver and the screamer; after the stab,
  the hanged one in the dome; each aimed where the directed lens looks then) with a faint moan (03_audio `FX.walls` at g 0.45);
* reveal: `tsto(T_STAB, 0.95 .. 1.5)` the wall lights up from behind and holds to `tsto(T_STAB, 2.45)`; the shot "In the walls"
  (14_camera, new, `tsto(T_STAB, 1.4)`: from the chamber's middle over her shoulder onto the screamer and the caver, creeping in), then
  "Bones (her face)" moved to `tsto(T_STAB, 2.1)` (her reaction); `FX.walls` (a muffled chorus of throats swelling under the flesh and a sub);
* clench: the glow sinks to 45 % and swells with each crushing wave (`stoPulse` x `stoCrushEnv`, 10b, read only); the figures slump up to 3.5 %
  of a tile (~7 cm) as it heaves;
* fade: the glow is gone over `T_RISE .. tsto(T_RISE, 1.4)` and the shapes sink into the dark by `tsto(T_STILL, -0.15)`.
The film's length is unchanged. `window.__st.dbg.hz` = { HZ, hzAt, HZ_AT, HZ_WAVES }.

**Toggle**: the page's "Victims" button (localStorage `snaptrap-victims` = "off", then a reload; on by default; `HZ_ON`, 01_core). Off is
v33.2's stomach exactly: no shader layer (the hook is not installed), no light change, no `FX.walls` cues, no "In the walls" shot,
"Bones (her face)" back at `tsto(T_STAB, 1.4)`, and the bark "…those are bones…" (on: "…there are people in the walls…").
The hint glows peak at 0.9 (`HZ_WAVES`); in the pounding's shot the wall behind her is soft and mostly behind her body, so the first
still reads as a passing glow more than a figure.

## Round 11 (session "char11"): adult proportions and the braids

* **`PROP`** (08_character.js): `head 0.9, torso 1.06, chestW 1.03, shoulder 1.08, arm 1.035, leg 1.05, face 1.08, eye 0.92`. Every body /
  head / gear chunk still builds in the v33 proportions; **08f's proportion pass (`PROPX`)** then retargets the bind pose before the meshes
  are made: each bone gets a bind-space stretch `S_b` (spine: x chestW, y torso; upper arm / forearm: y arm; thigh / shin: y leg), every
  node of the rig is moved by its parent bone's map (the shoulder joints spread by `shoulder`), and every built vertex goes by the blend of
  its bones' maps `T_b(p) = b' + S_b (p - b)` with its own skin weights (a rigid buffer by its target's bone). The head's own bones only
  ride along, except below the eye line, where the face is stretched by `face` (a longer muzzle and jaw; the jaw / nose pivots move with
  it and their `userData.p0` are re-read). The bones stay unscaled, so pose code sees an ordinary rig with longer bones.
  `PROPX.S` (bone → stretch) is public: 11b scales its capsule offsets by it.
* **The head is scaled by `PROP.head` at run time** (`R.head.scale`, set after the bind in 08f): the face rig, ears, hat, hair and braids
  shrink with it, and every literal offset in head space (11c's lids / gaze, 11b's head capsules, 10a's contact points) scales through
  `matrixWorld`. Radii do not: 11b multiplies the head-cluster radii by `PROP.head`. The lost hat keeps the head's scale (11a `placeLost`
  copies the scale of `LOST.hat0`; the anchor resets it to 1 when the hat is put back). Nothing may reset `R.head.scale`.
* `ARM_UP / ARM_LO` are `let` and lengthened by `PROP.arm` in 08f; 10a's `LEG_UP / LEG_LO / LEG_MAX` are scaled by `PROP.leg`. **Standing
  on the clearing floor the hips ride up by the extra leg length** (`legLift` in `poseNoRoot`: all of it upright (hip.y > 0.8), none lying
  or kneeling low (< 0.42), eased out between `RIM + 0.1` and `RIM + 0.45` from the pit), so the knees bend as they were keyed.
* Eyes: 08b's `EW / EH`, iris and pupil, and 08e's eye decal are `x PROP.eye`; 11c's eye-local lid rims, gaze travel and lid ride are scaled
  with them.
* **Braids** (08eb + 11a): 7 bones, ~0.45 m world, radius ~21 mm, rooted low on the nape (±0.046), a darker warm blonde (`BR_LIGHT /
  BR_DARK`), a three-strand plait (`braidPlait`: V lobes alternating across the seam, cut in by `bump` and shaded dark in the crossings;
  PS1: the core zig-zags and the vertex colours carry the lobes), tie near the end. Built `1 / PROP.head` large (they hang off the head).
  11a: out of the walls, a braid point in front of her back plane high on her is accelerated back (`BR_BACK`) and in toward her spine
  (`braidBack`), and the bedroll on the pack is a cylinder obstacle as well as the pack's box, so they drape over the roll, not through it.
* `tools/turnaround.js`: a neutral turnaround (scenery on another layer, plain backdrop) plus the bind-pose proportions (head height chin
  to skull crown, height, heads, shoulder width).
* **Braids inside the creature** (11a, from `T_IN - 0.4`, `BRD.gut`): the walls wrap her body proxy and the braids are not in it, so a
  braid out on the proxy is through the wall. In the gut each braid particle is therefore held inside the proxy's shell (`bodySD` between
  -(r + 0.04) and -(r + 0.004), r the braid's world radius): matted to her. This is also enforced after the length pass, and against THIS
  frame's proxy (`braidPrep` rebuilds it; 11b's own rebuild comes later in the frame, and the gulp moves her metres a second).
  Before that change clip_check had 307 / 244 bad steps (detailed / PS1), every one a braid, up to -422 mm. After it: detailed 3 (braid steps:
  2 in the funnel, worst -41 mm at 20.35, and 1 in the gullet, -9 mm at 33.7), PS1 2 (tail, -6.8 mm, late in the stomach; history-sensitive). With the pack on, each braid is pulled to
  its own side of the pack (spine x ±0.21, below the roll only; over the roll they just get extra gravity) and leaves the pack box sideways only below its top, so they hang down the pack without flaring out at its top corners.
* **The knee in the cardia passage** (11b `KN_SWING`): `herContain` no longer swings the knee from `T_FALL - 1.5` to `T_FALL + 0.3`. Its
  free-axis swing to the rest-shape depth (which flips at the cardia seam) fought the knee hinge, and the left knee flicked 0 <-> 2.5 rad
  every other frame from 49.8 to 49.95 s. That was already in v33.2; with the longer shin the half-folded foot went up through the wall
  (49.9 s, -337 mm, a real clip, not the checker's neck artifact). The hip and foot swings keep her legs in.
  Images: docs/img/r11/char11/cardia_knee_{before,after}_{side,directed}.png.
* **Open (end of round 11):** 3 braid steps in the detailed gullet run (-35 mm at 39.35 s); the braids flick out sideways at the pack top
  in the walk; tools: `window.__brDbg` (11a) exposes the braid chains for scratch checks.

## Round 11 (session "sto11"): thrash against the coils, the struggle under the acid, tentacle strikes

* **Timing** (01_core, slow tables only): a ninth anchor `C_SUB` (= `C_STILL - 0.2`, the moment her head goes under) splits rise>still;
  the slow pace holds sub>still at 2.83 s (round 10: 0.33 s), so the film is 2.5 s longer from there on. Every scene time before `T_SUB`
  is exactly as in round 10; every one after `T_STILL` is 2.5 s later; classic (all `PACE_PK` 1) is unchanged. `stoC` / `stoN` loop over
  the table's length. A `tsto(T_STILL, d)` with -0.2 < d < 0 now lands inside the long under-stretch: key new beats there off `T_SUB`
  (as 10b, the captions, the cues, the low-pass and the two last shots do), not off `T_STILL`.
* **The thrash** (10b `STO_HEAVES`, `stoHeaveAt`): four heaves in the bound stretch. She gathers (0.15 s), surges (0.16 s: hips up and away
  from W's root, arched, twisted, both held arms hauled in, knees drawn up then heels driven out), strains, and the coils snap her back
  down (a jolt). Trunk lines go through the `stoHeavy` low-pass like the rest of the fight; head shake, kicks and face are after it.
  `stoCoilGive(t)` tells 12c: every coil gives (cinch x (1 - 0.3 give), slack to 0) and cinches back taut.
* **Under the acid** (`STO_UHEAVES`, `STO_HB`, `stoHandBreak`, `stoUnderRings`): four weaker heaves and a fading wriggle, her right hand up
  through the surface (≈ 0.12 m above it) and dragged back under by B's coil; ripple rings from each heave and the hand and bursts of small
  bubble rings (12a `poolPass` calls `stoUnderRings`). `limp` (slow) is keyed to `T_STILL`. Shots: "The surface closes (from above)" at
  `T_SUB - 0.27`, "Under" at `T_SUB + 1.75`.
* **Tentacle strikes** (12c `tnDrive`): `TN_REACH` 1.05 s = a wind-up (back toward its root, shorter and thicker, rearing, still and aimed)
  then `TN_STRIKE` 0.2 s accelerating into her; a re-catch lunges in 0.45 s without a wind-up. **Constriction** (`tnBuild`, `D.taut`): the
  wound turns thin 10-16 % as they cinch (a slow squeeze travelling round the coil) and the free span thins up to 20 % toward the coil.
* **PS1 ear at 60.75**: the stomach clamp's spokes (`bodyRayExit`) had no `WALL_PAD` (only `bodyRayExitList` had), so the coarse PS1
  chords cut the ear tip (-6.4 mm). `bodyRayExit(..., from, pad)` takes a pad factor; 12a passes `STO_PAD` (1 on PS1).
* Open: a right-hand snap at `T_STILL + 0.4` (both builds): the IK target is constant, the arm's IK flips its elbow between two answers
  frame to frame (11_apply_pose `ikBlend`).

  in the walk; tools: `window.__st.dbg.braids` exposes the braid chains for scratch checks.

* **The right-hand snap at `T_STILL + 0.4`** (0.37 m in a frame, both builds before): two causes. (1) 11_apply_pose `ikBlend`: in the
  stomach the right arm's twist d wanders right round and crossed the window's end (IKT_WIN) at w ~ 0.75, so the slerp went the other
  way; within `IKT_EDGE` (0.7 rad) of either end the result is now eased onto a swing-twist blend (`S_w Rot(a0, d) q0`), the same arm
  whichever way d is read (`ikBlendWin` is the old function, unchanged). (2) 10b: the held arms' elbow hint lay 96 % along the reach
  under the acid; where |hint . reach| > 0.5 it eases to elbow out and back. 65-70 s: no hand/elbow jump > 5 cm a frame except a 4-frame
  elbow swing at 65.2 (6-8 cm, pre-existing) and the fight's end at `TNB.end` (in the dark).
* **The surface feelers** (13_vines; reworked after v34: "they flash and sproing too much"): v33.2's low arch and slither, no rearing;
  a short low draw-back, then a lunge that brakes into her (`sst^0.7`: no overshoot) at her surface on its own side (`aim`), the tip
  sliding onto its coil over 0.18 s; the rope's free-span rest length blends from the reach's onto the hold's over 0.25 s and each coil
  turn's hold eases on (switched at once, the rope whipped as it took hold); the rope is damped harder (0.975). What is drawn (`R3.d`)
  chases the rope as a first-order lag with its acceleration capped (`VINE_TAU` 0.05, `VINE_AMAX` 300: never past it, never ringing:
  the round-11 capped-acceleration follower sprang past the rope and back), the free span at most `VINE_LAG` behind, no free segment
  longer than `VINE_STR` 1.3 x rest; then pushed off her whole proxy. Its glands have their own steady, dull material (`glandMat` pulses
  with the maw's heartbeat). `__anim.ropes` returns the drawn points, `ropesOn` which are live. tent_check surface: worst 1420-2340 m/s2
  (the wrist / waist feelers 0.1-0.2 s after taking hold; p95 108-300, v4 728), no frame into her (nearest +2 .. +25 mm).

## Round 11 (session "perf11"): where the frame goes; the stomach's world cull; strands round her; the X-ray shaft
- **Profiling.** `tools/cpu_profile.js` runs the V8 sampling profiler per stretch (CDP) while stepping like frame_profile and maps samples
  to `chunk:line` (`--three <unminified three.js>` for three's own names). Headless GL is SwiftShader and GPU-bound (the gpu process sits
  at ~95% of a core, the page thread ~16%): ~70% of the sampled frame in Acts I-III is three's render waiting on the GL command buffer, so
  vertex / draw work, not JS, is the lever there. In the gullet gutAnim is ~45% (the collars' sphUpdate ~20%, gulPass ~15%), render ~40%.
  `frame_profile --quality low|high` now sets the quality. A whole-film frame_profile at 60 fps takes ~30 min here; compare builds at
  `--fps 30`, run side by side so they share the load.
- **World cull (15c_cull.js).** The surface world's merged env meshes (userData.envKey, ~300k triangles) have huge bounding spheres and
  passed frustum culling in every gut frame. While the lens is inside the stomach's chamber (well inside its rest ellipsoid, below the
  cardia), with no X-ray cut and a directed or follow lens, they are taken off layer 0 for the scene passes and put back right after.
  NOT in the gullet: a gullet lens can sit where the walls part round it, and the 48 s shot sees the world through such a gap. NOT hidden
  outright, and `renderer.shadowMap.render` is wrapped to put them back while it draws: three r128 tests a shadow caster's layers against
  the LENS camera (WebGLShadowMap.renderObject), and the world is what shades her from the lantern down there. (So the lantern shadow's
  `layers.set(1)` in 17_game never restricted its casters in r128: its cube draws every caster in range. Left as is: making it work would
  change the picture.) `tools/cull_check.js` draws each played frame's state with and without the world and compares pixels: 0 differing
  in the follow view; in the directed view 1-2 pixels in ~1% of stomach frames (hairline cracks in the wall where the world or the fog
  shows). Tried and dropped: not redrawing the sun's shadow map while the sun is at 0 in the gut (`shadow.autoUpdate`): her shading
  changed (still_ab 20.2 / 33 s), cause not found.
- **Vines (13_vines).** herCapsules hands its capsules a bounding box (BP.box) and collidePoint skips them for a point farther than its
  radius outside it: rope states identical to 9 decimals over 8-19.3 s.
- **Strands vs her (12b rpDraw).** The walls' pass after her pass could leave a segment chording through a limb with both nodes outside
  (strand_check: up to 52 mm at 20.2 s, throat#126 / throat80#193). Now a last her pass on each segment at sixths (`rpHerSeg`, her pass
  wins over the walls there) and the radius clamp also along each segment (a segment still into her is drawn down to its gap, to nothing
  inside her; the tube is straight between node rings, so that is what shows). Drawn pass only: the simulation and its seek safety are
  untouched; the tacky ropes (RP_TACK) go through the same pass. `strand_check --why N` prints the worst frames' worst sample.
- **X-ray from above ground (15b).** The live flashlight cut a hole in the ground and the sky dome's below-horizon haze (flat purple)
  showed through it. With the lens above ground xrEarth is drawn only inside the (widened) beam and below the horizon (uShaft): a dark
  shaft of earth down to the gut. In-gut and storyboard X-ray looks unchanged (still_ab). `xray_live_check.js OUT [models] [html]`.
- **Stills A/B.** `tools/still_ab.js --a before.html --b after.html t...` freezes performance.now in both pages so the sway and flicker
  match and compares the director's stills pixel for pixel (A | B | 4x diff strips).

## Round 12 (session "feel"): the surface feelers' physics (13_vines)

* **The bug behind "atrocious"**: in round 11 a comment was inserted in front of `setV(R3.tg, k, ...)` on the coil loop's line, so after a
  grab the coil and tip targets were never updated again: each coil stayed where it first took hold while she was dragged off (up to 4 m
  away), the drawn follower pulled taut lines to it, and the cuts snapped 10-13k m/s2. Fixed.
* **Drawn = the sim**: the round-11 drawn follower and its 1.3x stretch cap are gone; the tube is the Catmull-Rom spline through the
  rope's own nodes, tapered. The nodes are kept off her whole proxy (`HER_K` 1; `vineOffHer` after each update, moving the last position
  too; coil, tip and slide targets through `offHer`, repeated until clear).
* **Weight and curvature**: at its tautest the free span keeps ~5 % slack (a haul bows it, never pulls it into a wire); a slow muscular
  wave travels root -> tip along the free span (`R3.wAmp`, `R3.lat`), calmer once it holds; coil holds 0.4 -> 0.88; the take is eased
  (tip slide 0.3 s, wind and the free span's rest blend 0.4 s, cinch 0.6 s); a severed rope reels in heavily (`R3.damp` 0.82 -> 0.975,
  `sst` reel) instead of whipping.
* **tent_check** reports the free span's straightness (chord / arc, `__anim.ropesFree`), and `__anim.vineRope(i)` exposes a rope.
  Surface, detailed: worst acceleration 1768 m/s2 (waist feeler 0.2 s after it takes hold; 1556 on the cut stub), p95 508-754; no frame
  into her; chord/arc > 0.98 in 3 / 496 (wrist) and 4 / 78 (bite) frames.

## Round 13 (session "sto13h"): her body under the rolling stomach (waves mode)
The wave itself (`STOWAVE`, `stoAxisS`, `stoWave(t)`, `stoSqueezeAt(t, p)`) lives in `12a4_sto_wave.js` (sto13w's chunk; the shared
interface is in docs/briefs/r13/_wave.md). **Rename:** the old per-latitude crushing-wave envelope in 10b is now `stoPulse(tt, lat)` (it was
also called `stoWave`, which the new interface needs); every caller was renamed and nothing else changed. Everything below is waves mode
only; `snaptrap-stowave = classic` leaves v34.4's stomach exactly (10b's old effort-in-the-hold, the hard-clench shove and the 12a3 ring
press only run in classic).
- **10b `stoWaveTrunk(P, t)`** (before stoHeavy's low-pass, so she is carried like a body): every ring at or past her hips carries her on
  along the axis's gradient (`swGrad`, at most `SW_FWD` 0.22 m), the crush drives her into the shut end (`SW_CRUSH`) and folds her, the
  spit-back throws her back past where she lay (`SW_RETRO` 0.42 m) arched, the churn rolls her (twist and roll from `churnAngle`).
  Before the clench (on her knees at the wall) it is applied at 0.4 (`swPre`).
- **10b `stoWaveLimbs(P, t)`** (last in stomachFight): each part of her reads `stoSqueezeAt` at its own place (feet, knees, hips, chest,
  head), so the press runs over her as the ring does: she braces as a ring comes at her (arms out, knees bent, head down), legs pressed
  together and straight, arms pinned to her sides (the coils keep her wrists: the arm IK gives), head forced down; balled up in the crush;
  flung open in the spit-back; a dragged breath in each gap (chin up). `P.stoW` = { brace, press, crush, retro, gasp, clamp } for 11c.
- **11c** blends alarm / crushed / gritted / scream / gasp from `P.stoW` after the face hits (fear and effort only).
- **12c**: each grab's cinch goes to 1 and its slack toward 0 with the squeeze at her (and the crush): the coils tighten on every wave.
- **14 `swShots`** (storyboard): "The ring rolls over her (section)" (X-ray, the plane holding the wave axis), "The ring hits (her face)",
  "Spat back (wide)"; times found once from the wave (`swTimes`), so they follow the wall's timeline; old shots inside them start after.
  The section follows "The grab: her wrist" (0.6 s kept) in place of "The machete"; the wide covers the crush and the spit-back and holds
  to the acid cross-section (in place of "The acid rises (wide)", whose pushed first frame met a strand); its X-ray pre-hold skips it (`SW_NOPRE`).
## Round 13 (session "sto13w"): the rolling stomach, the wall (12a4_sto_wave.js)
**Toggle** `STOWAVE` (localStorage `snaptrap-stowave` = `waves`, the default, or `classic` = v34.4's stomach exactly; page button
"Stomach: waves/classic", a reload). Tools take `--stowave waves|classic` (seek_test: env `SNAPTRAP_STOWAVE`).
* **Diagnosis (v34.4)**, stills in docs/img/r13/wall/diag_*.png: the stomach was always ONE mesh (the mesh slice, diag_slices.png, is a
  single curve), but from the clench on stoPass's **wrap** (`STO_WRAPS`: trunk and thighs only, a dilated drape field) pulled a pocket of
  wall in round her lower body while the rest of the chamber stayed wide, so the X-ray section showed two rims: the chamber and a sleeve
  round her hips and legs. And every wall vertex moved only along its spoke from the chamber's centre `STO`: it could reach only the side
  of her facing away from the centre (and only trunk and thighs), while 12a3's rings were timed to cross her chest at the middle of every
  hold: the clench always landed on her back / one side.
* **The interface** (shared with session "her"): `STO_AX` (a straight axis from the cardia end, the +away pole, s 0, to the far pyloric
  end, the -away pole, s 1; the neck is at s ~0.48), `stoAxisS(p)`, `stoAxisPt(s, out)`, `stoWave(t)` (rings [{s, width, depth}],
  exitShut, crush, retro, churn, churnAngle, clamp; memoised, pure in t, keyed with tsto), `stoSqueezeAt(t, p)`. The old per-latitude
  crushing-wave envelope of 10b (`stoWave(tt, lat)`) is now `stoPulse(tt, lat)`. Timeline (slow): ring 1 (warning) 51.5-53.1; rings 2, 3
  52.7-55.0; churn 55.4-58.0; ring 4 drives from 58.25, stalls behind her at s 0.62 for the crush 59.3-60.1, retro (spit-back) peak 60.25, rolls on past; ring
  5 60.7-62.3; finale clamp builds 61.6-63.0 and holds through T_SUB / T_STILL, eases to 0.65 by T_BLACK; exitShut from 58.5.
* **The wall** (`stoWaveApply`, called by stoPass in place of 12a3's rings; stoPass's wrap, the cage's node wrap and the cage's
  per-latitude crushing waves are off in waves mode): each fine vertex moves only within its own slice across the axis (its s is kept),
  toward the slice's centre along its bearing, by the squeeze at its s: so every slice stays a closed radial curve round its centre and
  slices never cross: the wall cannot fold through itself however deep a ring closes. The centre of a slice is the middle of her proxy
  there (capsules sampled every 3 cm, smoothed along the axis) blended to the axis by how much of her is there; her outline round it is
  cast at 48 bearings (`bodyRayExit` + `STW_GAP`), tented across bearings (`STW_FALL` a bearing) and along the axis (`STW_SLOPE` a slice),
  so the ring closes onto all of her in that slice (shoulders, back, legs, arms), and where she is not, to `STW_RMIN` (a waist). The far
  pole puckers shut by exitShut. Not below the acid (over the first 10 cm above the surface the squeeze fades in), not the neck rows, never
  within 0.32-0.8 m of the lens. The drawn tentacle rings (roots too) are tented into each slice's outline, so a ring closes over a tentacle
  as a sheath, never through it (the squeeze only brings the wall in, so a root's tent cannot run away). A last bodyPushOut catches a corner the bearings missed; then the flesh's spring (stoFlesh) as before.
  The ring's band darkens the wall (`STO_RGS`). The cage (`stoWaveCage`): the churn grinds two lobes round the axis (by churnAngle; the clamp is the fine pass's alone);
  the rugae's roll phase advances with churnAngle (`STW_ROLL`).
* **Acid** (12d `gushPass`): the spit-back's gush: droplets out of the exit, flung back along the axis toward the cardia on ballistic arcs,
  each with its own launch time in the retro pulse (pure in t).
* **Audio**: `ringroll` (a ring forming), `shut` (the exit), `gush` (the spit-back) in 03; 17_game's CUES in waves mode: per ring a
  ringroll and a crush as it reaches her middle, the shut, the crush, its creak, the gush and splash, the clamp; the old per-period crush
  cues are classic only. The churn bed reads `stowAudio(t)`.

## Round 14 (session "gul14h"): her body under the rolling gullet (waves mode)
The ring timeline (`GULWAVE`, `gulWave(t)`, `gulSqueezeAt(t, m)`, `gulPush(t)`) lives in `12a5_gul_wave.js` (gul14w's chunk; interface in
docs/briefs/r14/_gullet.md). Everything below is waves mode only; `snaptrap-gulwave = classic` leaves v35's gullet exactly.
- **10_pose `herM(t)` = `herMBase(t)` + `gulPush(t)`.** `herMBase` is v35's staged travel (all the anchors); the push is 0 at every anchor
  and under classic. Anything the ring timeline needs of her position reads `herMBase` (never `herM`: that would loop). `gulPush` is gated
  by `_gulReady` (declared in 10_pose, set true at the end of 12a5) because herM is called while the chunks load.
- **10_pose `gulWavePose(P, t, tn, gu)`** (last in the gullet branch of swallowPose, after pulsePose): each part of her reads
  `gulSqueezeAt` at its own arc length (`GWP_PART`: head -0.55 .. feet +0.78 m from her hips; she goes feet first), averaged over 0.11 s
  (`gwpQ`). Brace as a ring's front closes on her head from behind (arms up against it, chin up), arms at her sides pinned flat (arms
  over her head are left alone: pressed in, a hand at the wall in the coil's bend tipped through it and 11b's swingIn swung it 0.9 m),
  sqS / sqP from the squeeze on her chest / hips, spine curled or arched, sway pressed still, head forced down, legs pressed together and
  bent, a jolt as the front lands on her head and shoulders, a fight and a gasp in the slack behind it, breath held under the press.
  Fades out over the choke's hold, the slam, the cardia's chew and hold (`gwpLive`). `P.gulW` = { brace, press, gasp, jolt } for 11c.
- **11c** blends alarm / crushed / gritted / gasp from `P.gulW`; under the press the jaw is held shut and the panting stops.
- **14 `gwShots`** (storyboard, X-ray on): "The ring rolls down her (gullet section)": side-on from the earth (`roomySide`), locked off,
  section plane along the tube at the middle of the take, `GW_TAKE` 2.5 s from just before a strong ring reaches her head. Its time is
  found once from the ring timeline (`gwShotTime`: the drag to the cardia first, else the slip, else the duct).
- Debug: `__st.dbg.gulh` = { herMBase, gulWavePose, gwpLive, GWP_PART, gulWave, gulSqueezeAt, gulPush, GULWAVE }.
  Tools: `motion_sheets --gulwave`, `seek_test` env `SNAPTRAP_GULWAVE`.

## Round 14 (session "gul14w"): the rolling gullet, the wall (12a5_gul_wave.js) and the live section at the throat
**Toggle** `GULWAVE` (localStorage `snaptrap-gulwave` = `waves`, the default, or `classic` = v35's gullet exactly; page button
"Gullet: waves/classic" next to "Wave", a reload). Tools take `--gulwave waves|classic` (seek_test: env `SNAPTRAP_GULWAVE`);
motion_sheets also takes `--live flash|section` (the viewer's own live X-ray on every frame).
* **The interface** (shared with session "her", docs/briefs/r14/_gullet.md): `gulWave(t)` -> `{ rings: [{ m, width, depth }], slack }`
  (m arc length as herM), `gulSqueezeAt(t, m)` 0..1, `gulPush(t)` metres for herM (never calls herM; 0 on every pump mark and where the
  pumps are off), `gulwAudio(t)` (17's crush bed). All pure in t.
* **The rings ride the pump clock** (10_pose PUMP API): one on every other pump mark (~1.5 s apart, slack between), plus one each for the
  shove and the slip (`GULW_XR`, single moves with the pumps off). Each travels with her, relative to `herMBase` (gul14h: herM = herMBase +
  gulPush; reading herM would loop), from `GULW_BACK` behind her hips to `GULW_FWD` past them, linear over ~`GULW_LIFE` s: ~1.6-2 s to roll
  over her body, on her hips through its pump's surge. Strength, width and pace from a hash of its mark; the slam's own crush suppresses
  them. 12a5 ends with `_gulReady = true` (in a try: 10_pose declares it on gul14h's branch).
* **The wall** (12a gulPass, waves only; every new term is 0 in classic, so classic is bit-identical): per row `gq = gulSqueezeAt`
  (faded at the lens, the throat's weld and the cardia's mouth). Where the row crosses her the ring wraps the wall onto her own spoke exits
  (`lerp(drape, EX, gq)` on EVERY spoke under a ring, not only those next to her: her proxy + GUL_MG, the clamp still holds it off her), so
  her shoulders, arms and legs show pressed into it; rows that miss her close to a waist (`0.62 gq`, a little harder on one side: `gulwBias`).
  `gulBulgeAt`: the wall bulges out (+24%, lighter) just outside each ring's shoulders; the ring's band is drawn darker. Between rings the wall eases `GULW_GAP` (5 cm) off her (`slack`). The lining's
  longitudinal folds (`gulwFold`, `GULW_NF` meandering ridges) bunch where it is contracted, are flattened over her (rows that cross her) and
  under the slam (they bit 2-3 cm into her braid at 39.3), and are lit at their crests / the ring's muscle darker in the vertex colour.
* **One wall:** the contact sleeve (12a1) is forced off under waves (`SLV_ON` also needs `snaptrap-gulwave = classic`): no second tube.
* **The live section at the throat (15b xrManual):** the directed lens at the gulp looks straight down the tube, so the plane "holding the
  axis" was edge-on and its normal (the residue of a near-zero vector) flipped frame to frame: a ragged hole that came and went. Now when
  the lens looks along the tube (`|cos| > 0.72`, smoothstep to 0.92) the plane turns into a cut ACROSS the tube at her chest, reaching back
  to the lens; the axis is the gullet's tangent at her, eased to the throat's vertical while herM < 0.25. The throat's funnel (07_maw) now
  takes the section shader and has its own cap (it stood whole round a gullet cut below it), and the throat's additive glow disc is hidden
  in section (it read as a floor). Sheets: docs/img/r14/wall/.
* **Not done:** the GPU wall (Walls: GPU, 12e) does not get the rings.

## Round 14b (session "gul14s"): her silhouette squeezed under each gullet ring (12a6_gul_squash.js)

* **What.** Where a 12a5 ring sits on her, her whole cross-section is squeezed toward the gullet's centre line (up to `GSQ_IN` 50% of her
  distance from it at full depth; v37 shipped 30%), and just outside the band she bulges out (`GSQ_OUT` 8%). Her band is `GSQ_BW` 1.4x the
  wall ring's half-width and the ring's depth is eased toward full, d(2 - d) (so a ring centred on her squeezes at 0.95-1.0), so it reads in
  the directed camera at normal size (round 14b2). It is one radial factor per place along the tube,
  k(s): the same for every part of her there (body, clothes, gear, tail, hair, braids, both model sets). No part of her is shaped on its own.
* **The map** (`gsqRing`, GLSL twin `gsqMap`): per ring, its centre, tangent T and curvature vector K on the centre line (`gsqAt(t)`, memoised).
  For a point p: a = (p - c).T; the arc length past the ring's middle is s = a / (1 - q.K) (q the offset from the quadratic centre line: the coil
  bends at R ~ 1 m); r is the part of p's offset from c(s) across the tangent T + sK; p' = p + (k(s) - 1) r. k uses 12a5's own profile
  (`gulwProf`: flat top, smootherstep shoulders, the leading side longer) and bulge (`gulwBulgeProf`, cut off past 2.3 half-widths), gated as
  12a gulPass gates the wall's ring (not on the throat's weld nor the cardia's mouth), the depth faded by gulPass's `gwF`. Rings apply one after
  another. Normals: the map's Jacobian, n' = T (n.T - k'(n.r)/k) + n_perp / k, so the pinch lights.
* **Where it runs.** A vertex stage after `skinning_vertex` on every material under `char` (cmat's cache), hooked before 15_post's setSnap
  wraps them (it keeps the hook it finds as its base). World space; the displacement goes back through the model matrix's rotation and
  uniform scale. Uniforms `GSQU`, set per frame by `gsqFrame` (17_game, before the scene passes) for `GSQ_T`, the time `applyPose` last
  posed her for.
* **Her proxy follows** (11b `updateBodyProxy` → `gsqCaps`): capsule ends mapped. A capsule no ring touches (k = 1 at every axis sample
  within `GSQ_CW` radii along it) keeps its radius; a touched one gets `gsqCapR`: the farthest of its mapped surface (rings of 10 points
  every half radius along it, and the end poles) from the mapped axis segment, over cos(pi/10), + 2 mm. So the mapped body stays inside,
  and the wall's wrap, the lobes, tentacles and strands see the squeezed shape (`BP.rb` keeps the unsquashed radii; `BP.r0` is still the
  calibrated ones). 12b's body track maps its capsule ends at each sample time.
  Round 14b2: the old radius (base x the largest k of the axis, plus the axis's bow) let fingers through at a deeper squeeze (0.45: detailed
  -6.6 mm at 33.55, PS1 -8.2 at 30.5). The squeeze changes fast along the tube, and a hand far off the centre line is sheared against its
  own capsule axis by k' x (its distance off the centre line) x (its radius), which the axis samples never see. An analytic shear bound
  was far too loose near the cardia (radii +30 cm, the wall then pinned inside: PS1 -93 mm at 46.55); the surface samples are tight.
* **Braids** (11a `braidPrep`): they run against her UNSQUASHED proxy (`GSQ_RAW`), and the map then carries them with the rest of her, as one
  shape. Against the squashed proxy they were squashed twice and ended up in the bulge zone, through the wall (25.8 s, -21 mm). `applyPose`
  rebuilds the squashed proxy after her secondary motion (`BP.raw`).
* **Checks.** `window.__clip.squash(P)` maps CPU-skinned vertices (`gsqWarpArray`); clip_check applies it and its dump shows `p0` / `sdP0`
  (unsquashed). Tools take `--gulsquash on|off` (seek_test: env `SNAPTRAP_GULSQUASH`).
* **Toggle.** localStorage `snaptrap-gulsquash` = on (default) | off, page button "Squash: on/off" (reload). Off under gulwave=classic, outside the
  gullet, and when no ring is on her (k = 1). Pure in t.
* **Outline and shadow (round 14b3).** The outline styles' normal pass draws the scene with one override material (`normalMat`), so while a
  ring is on her `gsqNormalPass` (12a6, called from 17_game) draws it with her hidden, then her meshes alone (a lent children list, no
  reparenting) with `GSQ_NM`, a MeshNormalMaterial carrying the same stage, over the first draw's depth. 15_post's setSnap wraps `GSQ_NM`
  like `normalMat` (vertex snap, no PS1 world look). The lantern's point-light shadow takes `GSQ_DM` (a MeshDistanceMaterial with the stage)
  as each of her meshes' `customDistanceMaterial`. No ring on her: the one-draw normal pass as before.
* **Cost, round 14b2** (0.50, frame_profile win 5, two runs each, headless, noisy): gullet windows 20-50 mean p50 +5%, p95 +3%; whole
  film p50 11.35 vs 10.9 ms (+4%). Before the per-time capsule cache (`GSQ_CC`: applyPose rebuilds the proxy twice a frame, `gsqCapR` is
  0.4-0.7 ms a call) and 8 x one-per-radius sampling it was about +20% in the gullet.
* **Cost** (at 0.30, frame_profile, win 5, two runs each, headless, noisy): whole film p50 14.0 vs 13.5 ms (+4%); gullet windows 20-50 mean p50
  +6%, p95 +3.5%. The worst window is 30-35 (16.7 vs 13.5 ms, one off-run at 12.3 pulls it), where every ring is on her.
## Round 15 (session "pol15a"): the gut's sound, 19-70 s (03_audio.js; cue hooks in 17_game.js)
**Option** `GUTSND` (localStorage `snaptrap-gutsound` = `full`, the default, | `dread` | `heavy` | `synth` | `classic` = v36's sound
exactly; page button "Gut sound", live, no reload: `AU.setMode`). Every option keeps the surface (before T_IN) as v36 except the output
limiter. Pictures are untouched (still_ab: pixel-identical to v36, both model sets).
* **AU is built by `makeAU(opt)`** (`opt.ctx` a context to use, `opt.mode`, `opt.mute` [bus names, for tools]); noise and the body's tail
  come from a seeded generator. `AU.rec` (array or null) logs every `update()` and every scene `cue()` with a real-time stamp.
  `auRenderOffline(rec, { mode, sr })` replays a recording on an OfflineAudioContext (suspended at each recorded frame, so the cues and
  beds land exactly as live); `auStats` / `auWav`. 17_game: cues go through `AU.cue(ct, where, pan, fx, arg)` (the option's per-cue gain,
  `gsCueGain`: her voice, the rings' groans/clamps, the thinned wet detail); `AU.update` also gets `gt` (scene time) and `gin` (taken,
  playing, T_IN-0.3 .. T_BONES+0.5); `__st.tick(ms)` / `__st.manual(on)` drive frames by hand (the display loop stands aside).
* **Pure timelines** (tabulated once at 50 Hz, seek-safe): `gsHer(t)` the squeeze of a ring on her (12a5 gulSqueezeAt at her head/hips/knees;
  12a4 stwSqueezeS across her span on the axis), `gsHold(t)` her breath held (the squeeze on her chest, the choke, the slam). `gsCues()`
  (17 adds them to CUES): per gullet ring (12a5's own placement: every other pump mark plus the shove's and slip's) `g_ron` as it reaches
  her head, `g_rpass` on her hips (its pump's surge), `g_roff` leaving her feet; per stomach ring the same at s 0.3 / 0.62 / 0.97; her
  breath from gsHold's crossings (`g_catch` rising, `g_gasp` falling after a hold > 0.4 s: full if the slack after it is long, a shallow
  snatch if short; skipped within 0.4 s of her own INT_CUES); `g_crush` (STOW_CR full), `g_gush` (the retro), `g_clamp` (the finale),
  `g_still` (T_STILL), `g_black` (the last heartbeat, T_BLACK + 0.32, past the duck).
* **Beds** (`gsUpdate`, not under classic): a body drone (five low partials, two beating) and a blood-rush (dark noise) that swells on each
  `beastBeat` pulse; the creature's heart (`gBeast`, deeper, louder and duller by gsHer); her breath bed times (1 - gsHold) and a trembling
  strained throat hum while held; wet crackle (density by gsHer) and the acid's pops and bloops (by `acid`), Poisson-scheduled ~0.12 s
  ahead from the seeded stream; the silence: the muffle closes from T_STILL, a duck (muffle -> duck -> master) to near silence over
  T_BLACK .. T_BONES. In the gut v36's beds sit lower (38 Hz drone x0.3, churn x0.6, tension x0.7, score drone x0.6, her own heart x0.35)
  and the bus compressor loosens (-9 dB 3:1 knee 10, from -14 dB 6:1) so the mix keeps its dynamics. Output (not classic): master -> 32 Hz
  high-pass -> limiter (-6 dB, 20:1, 1 ms) -> soft clip (linear to 0.7, eased to 0.89 = -1 dBFS) -> out.
* **Options:** `GS_MIX` (bus/layer gains). dread: effects and beds both duck in the slack and swell under the rings, the heart and drone
  forward, wet detail thinned 75%, the VHS score low. heavy: crackle x2.4 density and louder, a peristaltic slurp bed, extra squelch and
  sinew creak on every ring, a second surge in the gush. synth: the 03 score held up through the gut whatever the style, a bass pulse on
  the creature's heartbeat (two notes a beat), a chord stab on each ring's pass, effects at 0.7.
* **Tools:** `tools/audio_render.js` (record a play-through with drawing off, render each option to WAV, peak/RMS report:
  docs/audio/r15/), `tools/audio_sheet.py` (level + spectrogram on scene time, anchors marked); seek_test env `SNAPTRAP_GUTSOUND`.
* **Found:** v36 (classic) clips at the slam (+7.3 dBFS at 38.6 s scene, ~2600 samples at full scale); every new option peaks at -1.5 dBFS.
## Round 15 (session "pol15m"): the gut's look, materials and light (12d1_gut_look.js)
**Toggle** `GUTLOOK` (localStorage `snaptrap-gutlook` = `wet`, the default, | `classic` (v36 exactly: the materials are not patched and
`gutLookFrame` returns at once) | `lamp` | `biolum` | `gel`; page button "Gut look", a reload; it cycles through the five). Tools: motion_sheets /
flash_check / frame_profile take `--gutlook`, seek_test / xray_live_check the env `SNAPTRAP_GUTLOOK`. Debug: `__st.dbg.look` = { GUTLOOK, GLM, GLU, GL_MODES, glDark }.
* **Diagnosis (v36):** the interior was one magenta soup because every fill was magenta and flat. The VHS gel rim, a directional light, lit
  the walls through themselves. The flesh's hemisphere ambient was pink. Her lamp (`gutLight`) was the gel magenta. The pit's orange
  `pitGlow` and the camp lantern (`lampLight`, 9 m reach, up on the surface) lit the throat's funnel through the earth. On top of that, the fleshify rim and slime emissive
  filled the creases, and the VHS post saturates x1.3.
* **The patch** (`glPatch`): it wraps the composed onBeforeCompile of `gutMat`, `stomachMat`, `collarMat`, `bulbMat`, `tentMat` and the funnel
  (as 07e / 15b do; 15b's X-ray and the PS1 snap chain over it; cache key `|gl`). The code goes in just before `<aomap_fragment>` (after
  the lights) and is lerped by `uGLk`. `uGLk` is 0 before T_IN, so the feelers and the funnel seen from outside are unchanged. It does this:
  - scales the old emissive (rim, slime, deep glow) down;
  - darkens the indirect fill and tints it oxblood;
  - deepens the albedo;
  - crushes the creases: a power of the fold-shading vertex colour, so 12a4 / 12a5's darker ring bands read as dense dark muscle for free;
  - breaks up Phong's highlight with the lining's own paint, sampled at another scale;
  - adds a mucus sheen from her lamp: a film lobe plus beaded glints, with fresnel;
  - casts her lamp as a beam (`uGLlampD`, from the lamp's lens axis): `beam` of its diffuse is drawn here through a cone, and Phong's
    point light keeps the rest;
  - adds a red subsurface glow at the terminator and where a wall is lit from behind;
  - with a vein texture, adds the veins' own glow.
* **Per frame** (`gutLookFrame(t, xrMode)`, called by 17_game right after `xrayFrame`), all pure in t; the lights' colours are rebuilt from the
  style's base every frame, and 07e's victim red is re-applied:
  - her lamp warm white, its diffuse held down (`lampK`) while its sheen stays bright (`specK`);
  - the lamp's falloff decay 2;
  - the chamber light a muted red, the acid's up-light bile green;
  - the pool's colour and emissive set per look;
  - the lantern off inside, `pitGlow` cut, the VHS rim gel shifted off magenta and dimmed;
  - `fleshU.uSlime` scaled down;
  - the post's `gutG` / `gutSh` set (15_post `gutGrade`: crushed shadows, magenta pulled to crimson, a per-look tint, colour and VHS styles only).
  
  `glDark(t)` gives the beats of real dark: the choke's hold, the relief, the stomach's quiet (STAB+0.9 to CLENCH) and going under (STILL to BLACK).
  Each ramps over at least 0.35 s, so no 1-frame black. In them the fill drops and the veins' glow rises. In the X-ray views (`xrMode` > 0)
  the fill and the room light come back, so the cutaways from the earth stay readable.
* **The options:**
  - `lamp`: no fill; her lamp follows her into the stomach as its only light.
  - `biolum`: walls near black, cyan-green veins with the heartbeat, a toxic acid.
  - `gel`: an amber key, a green fill, a heavy gloss, green-shadow / amber-top grade.
## Round 15 (session "pol15c"): the edit of 19-70 s, "Cut: tight / longtake / handheld / classic"
* **Switch.** `GUTCUT` (14_camera; localStorage `snaptrap-gutcut`, page button "Cut", a reload; tools take env `SNAPTRAP_GUTCUT`). Storyboard only:
  `storyList` ends in `cutEdit(t, P, out, by, face)` unless `classic` (exactly v36's storyboard). Every time in it is keyed to the T_ anchors, the
  blows (`DREAD_PUNCH`, 16c: the throat's bites every `THR_P`, the cardia's chew every `CHEW_P`, the unchoke, the clench) and the stomach wave's
  own times (`swTimes`), so it follows whatever timeline plays. Film length and every T_ anchor are unchanged; all of it is pure in t.
* **QA-locked shots** (`CUT_LOCK` / `cutLocked`: "From below: the bulbs", "The drop", "The ring rolls over her (section)", anything starting in
  48.85-51.05, at 51.2 or 53.9): `cutEdit` never moves, reframes or drops them, in any option.
* **tight (default).** Cuts land on the blows (a frame before them): the throat's bites (20.63, 21.23, 22.43), the unchoke (42.08: the choke's
  section gives way on it), the cardia's first chew (46.73) and its third (47.73, a new lens across the tube: "Chewed down (trailing her)"), the
  clench (58.23). The dread is held: the throat's grip (22.43-25.23), the sections, "Bones", "Under". "The ring hits (her face)" is
  `ringHitLens`: head and shoulders, her face toward the lens (12 degrees off her face's own line, 0.62 m out). In front of her face is outside
  `clStomach`'s clenched ellipsoid, where `gutSafe` put v36's lens behind her crown, but the drawn wall gives way round the lens (12a), so it is
  only kept inside the chamber at rest and over the acid (`stoInside`). It holds until she turns her face away (hit + 0.45). "Spat back (wide)" then takes the crush and the gush until 61.2, before the clenched wall wipes
  across that lens (61.3), and "Spat back (her face)" (`spatFaceLens`, down the wave's axis, 0.55 m: head and shoulders) holds her until the acid's section. "Under" comes
  at T_SUB + 1.08, before tentacle B's fold crosses the surface lens (66.4). The dark cardia shot from the stomach (46.77, the back of her head) is dropped.
* **longtake.** Slow dread: the gullet's and stomach's intercuts dropped, each kept take creeping in on her (18% of the way to what it looks at
  over its length, `gutSafe` + `bodyPushOut`); the ring hit, the 61.3 wipe (the section takes over at retro + 1.16) and the 66.4 fold fixed as in tight.
* **handheld.** Found footage: the tight edit without the X-ray views (the classic shots they replaced; the choke's section dropped), and in
  16c `dreadCam` a wider, rougher handheld on every lens but the QA-locked ones, jolted by each blow (rotation only: the lens's clearance is untouched).
* **Follow lens at the gulp.** `funnelDrawnClamp` (14_camera): from T_GULP - 0.4 to + 0.8 the follow lens is pulled toward the funnel's axis to
  stand 12 cm inside the funnel as DRAWN on its bearing and height (the throat's chew draws the funnel's bottom in past `clFunnel`'s margin;
  the lens sat 4 cm behind it for 7 frames, 20.23-20.34, and `followWallU`'s vertex test missed it between the decimated rows).
* **Strands on her (12b).** `STR_HER_M` = 7 mm: ropes are thinned to 7 mm short of her proxy, not 1 mm. Her pose settles a few mm more after
  the strands are drawn (later passes rebuild her proxy at the same t), so a rope foot drawn 1 mm clear was 6-9 mm into her by the end of the
  frame. strand_check 19.6-50.9 (30 fps): worst 6.3 mm, 62 frames in her -> 1.8 mm, 4 frames.
* **Open.** The 58.70-58.73 hand / thumb clip (up to 18 mm into the clenching wall, the wave's fit, 12a4) and the 63.5 L1 tentacle step (clip_check
  detailed) are unchanged from v36. clip_check detailed (tight) reads tentacles vs wall 2 steps (v36 1): the new one is a single 0.05 s step of
  tentacle B, one ring 12.5 mm into the wall at 63.75 inside the unchanged acid section. The tentacles yield to the lens (`tnPushLens`), so the new
  lenses at 59-62.35 change their history; it shows only when walked from 19.3, not from 58.
* **Pass 2 (parent's notes):** a grazing-angle sheen from her lamp (`uGLx.x`) so the folds read slick wherever the light grazes them. Deeper
  crease crush (wet `cav` 2.2). Stretches of the tube vary (`gtv`, a slow world-space field): pale and thin vs dark and thick, which drives
  both albedo and the subsurface. She is lit the same way as the walls (VHS style only), with the two gel lights now hers:
  - `gelKick`: a key from up and to the side of the lens, steady (hung on her wrist lamp it swung across her every frame);
  - `gelRim`: the wall's red as a rim from behind her;
  - the hemisphere fill drops to `herFill`, so her side away from the light goes dark.
  The walls take neither gel (their Lambert term is subtracted exactly in the shader: `uGLkeyV/C`, `uGLrimV/C`), and their fill is divided
  back up, so only she changes. The lamp's beam / diffuse / sheen ease in and out of the tube (`tw`) instead of switching at T_GULP / T_FALL.
  detailed) are unchanged from v36. clip_check detailed (tight): her bad steps 3, tentacles vs wall 1, as v36 (the tentacles yield to the
  lens, `tnPushLens`, so their wall steps move with the edit: an earlier version of the ring-hit lens gave a second one, B at 63.75).

## Round 16 (session "b16h"): her readability and the 80s grade inside the gut, 19-70 s (16d_bold_her.js)
**Toggle** `HERBOLD` (08_character.js; localStorage `snaptrap-bold-her` = `bold`, the default, | `classic` = v38.2 exactly: none of the shader
code below is compiled in, the post's `herG` stays 0, 16b's tear list and tracking band and 11c's face are as before). Page button "Her: bold /
classic" (made by 16d next to "Cut"; a reload). `tools/shoot.js --ls snaptrap-bold-her=classic` (any localStorage switch) for A/B stills.
- **Her materials** (`wearShader`, every skinned mesh of hers, both model sets; the cache key gains `|hb`). Uniforms `HERU`, written by
  `herBoldFrame(t)` (16d, called by 17_game right after `gutLookFrame`), a pure function of t:
  - vertex (after project_vertex, after 12a6's squash has fixed `transformedNormal`): `vHer` = (rim, fill, spec, fresnel). The rim is a cold
    steel-blue back light from a FIXED view-space direction (behind her, up, frame left: `uHerRimV`), so it never swings or flickers; the fill is
    her lamp's warm bounce from the lens side. Double-sided cloth uses the normal turned to the viewer.
  - fragment, colour stage (`HER_COAT`): the mucus / saliva coat, sheets long in her bind-pose height sliding slowly down (`uHerWet.y` = 0.05 t),
    coverage grows with the amount; a faint milky lift; and wet cloth darkens less (0.24 / 0.12 in place of 0.4 / 0.18) so she is not mud-brown.
  - fragment, after the lights (`HER_LIGHT`, at aomap_fragment): rim and fill as light on her albedo, plus emissive: the coat's sharp film lobe
    and fresnel sheen, sparse beaded glints at fixed bind-space spots (only inside the spec lobe), and a little of the rim on the wet edge.
  - amounts: rim / fill eased in T_IN-0.25..T_GULP, out by T_AFTER, a third down in 12d1's dark beats, half by T_BLACK; the coat from the lip
    (T_SNAP-0.5) building through the gullet into the stomach (0.3 / 0.65 / 1.0). Escape: 0.
- **Grade** (15_post `herGrade`, `herG` = (amount, cool lift, red-mid press, shadow floor)): after 12d1's `gutGrade`, colour styles and VHS only.
- **Tape** (16b): inside the gut the tears are only the gulp, the slam, the fall, the stab and going under, lighter; the tracking band rides
  scene-time beats (`V80_TRACK_GUT`: after the slam, the fall, the clench) instead of the 9.7 s wall-clock cycle (which was not seek-safe).
- **Face** (11c `herFaceBold`): fear and effort channels pushed 1.35x from `F_BASE` inside the gut (eased in through the swallow, out at the
  black); gaze and pupils untouched. Applied before `__face.force`.
## Round 16 (session "b16s"): the bold stomach, 51-70 s (12c motion, 12d2_bold_sto.js look)
**Toggle** `BOLD_STO` (defined in 10b, which reads it first; localStorage `snaptrap-bold-sto` = `bold`, the default, | `classic` (v38.2 exactly: 12c's
constants and drive are as before, 12d2 patches nothing and `boldStoFrame` returns at once); page button "Stomach look", a reload). Tools take
env `SNAPTRAP_BOLDSTO` (seek_test, clip_check, gut_check, cam_lens, flash_check, xray_live_check, frame_profile, motion_sheets). Debug: `window.__bsu` (the uniforms).
* **Tentacles (12c).** Thicker (`r0` x1.3; W, the waist, x1.1: thicker it crossed the lens's line to her face at 64.9), slower and heavier
  (`TN_REACH` 1.25, `TN_STRIKE` 0.32, lashes `TN_SLOW` 2.8, the idle sway at 0.6 the rate and 0.65 the reach, the swell along it at 0.55 the rate,
  damping 0.8, gravity 4.2). **Fewer on screen:** `tnActive(T, t)` (pure in t) multiplies `D.grow`: a tentacle swells out of its fold over
  `TN_OUT` 1.1 s before each of its lashes / reaches and sinks back over `TN_IN` 1.3 s after; nothing idles (W's periscope and the idle sway of
  the rest before the clench are gone: 54.7-58 s has none). C keeps its cut; its stump sinks away from cut + 1.2 to cut + 3.2 (to 8%, so the
  severed end stays drawn). Grips are unchanged (wrists, ankles, waist only).
* **Their skin (12d2).** A new map (deep maroon back to bruise purple, a paler ribbed underside, small dark suckers), darker colour and
  emissive, a soft wet lobe (specular 0x4a3a3c, 48) and a chained patch (`BS_TENT`): their diffuse halved and their fill cut (the VHS gels and the
  pink hemisphere washed them lilac), a mucus film at grazing angles (`uBStent`). Suckers dark; the pith duller.
* **The acid (12d2, `BS_ACID`, chained onto `pool.material` before 15b's X-ray hook).** It replaces the pool's final colour: a deep murky olive
  (`uBSdeep`, mottled), opaque enough (`uBSa` 0.9 looking in .. 0.98 at grazing) to swallow what is under it; the sickly glow (`uBSglow`) only
  at grazing angles, on the meniscus where it climbs the wall (the grid's outer rings, by uv radius) and in a collar round her where she
  breaks it (`uBSher`: up to 12 circles, each capsule of her proxy cut by the surface, by size), a drifting scum and foam heavier at those
  edges, small glinting bubbles; seen from under it, dark murk only faintly lit through the surface. Its domes (bubbles) murkier, the
  spit-back's gush at half opacity.
* **The chamber (12d2, `BS_WALL` / `BS_HAZE` on `stomachMat`, wrapped after 12d1's wet look).** The creases crushed further (fill x0.35,
  direct x0.6 at the darkest), the rib crests outlined by a dim back rim from the cardia end (`uBSrimV/C`), the folds' undersides over the
  acid catching its glow from below (`uBSacidC`, falling off over ~40 cm), and the far walls falling into a near-black red haze by distance
  from the lens (0.6 .. 2.8 m, 80%). All dimmed in `glDark`'s beats; the haze and most of the rims are off in the X-ray views. The mucus
  strands (12b) are dimmed in the stomach (colour x0.45, emissive x0.3), restored outside.
* **Gates (v38.2 -> bold):** clip_check detailed her 3 bad steps (same) and tentacles vs wall 1 -> 0; PS1 0 / 0. cam_lens directed clear;
  follow 17 -> 12 flagged frames. flash_check 50-70 (vhs80) 17 -> 16 short spikes, the one intended dark (going under). Frame cost 50-70 p50
  12.7 -> 13.1 ms (+3%); one 30 ms frame at 51.75 (a tentacle's first lay, its 40-step pre-roll).
* **Round 3c, no spikes (12c drawing + 12d2, bold only):** `tnSmoothRings` takes each ring's bend/tangent neighbours as the nearest rings
  at least `TN_COINC` (1.5 mm) away (`.pa / .nb`, also used by `tnBuild`), so rings the clearance pass parked on each other (`C[o] = C[o-3]`)
  no longer face different ways and cross the skin into fins; a collapsed run keeps one radius (0 at the tube's end); a pinch (ring under half
  its size) caps the rings either side with a half-circle profile (a fingertip, not a cone); taper <= 1.2 x run. `tnBuild` parallel-transports
  `_tnN` ring to ring (no ribbon twist). Suckers sunk (0.9 r) and flatter (0.3). The wall's crest rim in `BS_WALL` is pow 1.6 x 0.55 (was
  pow 2.2: bright vertical blades at 64.2-64.8). Audit and crops: docs/analysis/r16_sto_tentacles.md, docs/sheets/r16s/r3/spikes/.
* **Round 4 (bold):** close stomach face shots get a per-shot lens offset round her head (`FACE_OFF`/`faceClear`/`fcShot` in 14_camera,
  applied in `shotBase` to the shot's own lens; Pounding, Die just die, the ring hit, At the surface), chosen offline from rendered frames so her
  own shoulder or arm no longer fills the frame from 0.2-0.35 m. tools/cam_lens.js `fill` is now rendered (her non-head pixels nearer the lens
  than min(0.5 m, her head - 8 cm)), not raycast (three r128 raycasts a skinned mesh in its bind pose). 12a `flotOver`: flotsam is checked
  vertex by vertex against the wall after the herd and moved in (or under) when a fold stands through it.
  12b `writeStrand`: bold stomach ropes are drawn through a smoothed copy with a transported frame (no zig-zags). 12d2 at load: the flotsam's
  boot / canteen / bones rounded and the boot and canteen darker; per frame the acid's up-light `gutLight2` at 45% in the stomach.
## Round 16 (session "b16g"): the bold gullet, 25.5-48.85 s ("Gullet: bold / classic")
localStorage `snaptrap-bold-gul` = "bold" (default) | "classic" (exactly v38.2); `BOLD_GUL` is declared in 12a5 (page button "Gullet: bold",
17_game, a reload). Tools take it from the env: `SNAPTRAP_BOLDGUL=classic` (clip_check, seek_test, gut_check, cam_lens, flash_check,
xray_live_check) or `--boldgul classic` (motion_sheets).
* **Shots** (14_camera `boldGulShots`, after `cutEdit`; only with "Cut: tight", the default, and the storyboard). Nothing starting before
  25.5 (b16t's swallow) or from 48.85 (the QA-locked cardia) moves; every time is an existing shot's own. The repeated axial tunnel shots
  become side cross-section holds (`boldSect`: locked off in the earth on `roomySide`, X-ray mode 2 along the tube, lens 0.6 m above the
  tube's station where the maw's teeth would saw into the frame from 0.2): "The valve (section)" (was the valve's two shots), "The folds
  (section)" (was "Torn away" and the folds' two), "Chewed through (section)" (was "Chewed down": the cardia working her legs through, up to
  the locked shot); and "Drawn down (from below)" (was "Losing it": the lens waits 1.6 m down the tube from where she slipped back to and
  backs off to 1.95 m as she is drawn at it feet first; it plays without X-ray too). All four are in STORY_NEW and STORY_LOCKED. The steady
  ring-from-behind takes are "The slam" and "Dragged away (held)"; the face-on-a-hit shots are kept.
* **Ring bands** (12a gulPass colours): under a ring (`GULW_RQ`) the wall goes a further third darker, striated round the tube and shifted
  toward oxblood-purple (green and blue drop more than red); the stretched flesh either side (`GULW_BG`) a shade paler.
* **Her squeeze** (12a6, GSQ constants untouched): the trailing side of each ring's band (s < 0, the part of her it has passed) keeps
  `GSQ_SPRING` 0.42 of the squeeze, easing out over `GSQ_SPRW` 2.6 half-widths: a slow spring-back (in gsqK and its GLSL twin, so the proxy,
  the wall's wrap and clip_check see it). A crease: her lit materials darken by up to `GSQ_CREASE` 0.38 where a ring presses (deepest at the
  band's shoulders, `gsqCrK`), a varying from the vertex stage. One factor per axial position, as the squash.
* **The struggle** (12a5 `gulBrace`, shared): the brace against a ring coming at her head starts 0.75 m out (was 0.45); her pose (10_pose
  gulWavePose) claws at the folds hand by hand and kicks; the wall (`gulBulgeAt`) is pushed out round
  her head and arms by up to `GULB_K` of the bulge before the ring lands (`GULB_AT` -0.65 m from her hips, `GULB_W` 0.5). The brace is released over `GULB_REL`
  0.3 s (a causal max over the last 0.3 s, memoised on t): cut off in ~0.1 s as the ring landed, her arms snapped back and flicked a braid
  through the wall (33.2). A spine curl in the brace, and spreading her arms wider overhead, did the same at 33.2-33.25 over the full run: both
  are left out (clip_check detailed then 3 bad steps, as v38.2).
* **Collars** (12a5, composed over collarMat's and bulbMat's hooks): the throat's lobes and both collars desaturated toward oxblood, darker,
  and shaded down where they turn from the lens, so they read as packed muscle, not a flat red flower under her lamp.
* **Follow-up (the lead's contact and wave measures), all under BOLD_GUL; classic unchanged:**
  * *Struggle* (10_pose `gulStruggle`, after gulWavePose, T_GULP+0.8 to T_SPHINCTER-0.1; with BOLD_GULP on only from T_SQUEEZE-0.6..-0.1, b16t's collar `bgStruggle` having the throat hold): a wandering ~1 Hz cycle of push (shoulder pitch,
    arms against each other), claw (elbows, claws), kick (hips only) and gasps. Its size is the more she is free, never under
    `GST_MIN` 0.45 when pinned, so no 0.6 s window is still (the choke had held her still 1.7 s). Left out because each broke a gate: arm spread
    (a braid swept out of her proxy, PS1 gullet 34.95) and knee bends in the kick (a foot through the wall, 906 m/s2 at 25.9 in a run from the gulp) and a head wrench (a braid through the wall, 45.25).
  * *Flesh over the whole gullet* (12a `GUL_FBOLD`, `GUL_FR0` 2, from T_GULP+0.5; was the last 2.6 m from the second mouth): the rings'
    pops riding her stick-slip travel are capped at FLESH_AMAX. Stiffer (x(1+2·ring squeeze)) under a ring's peak within 1.8 m of her, so it
    still closes on her moving body. Rows 0-1 (the throat weld, 07d) stay exact. Trade-off: the wall's acceleration drops about a third, but the
    dihedral p99 rises by about 10 deg (lagged vertices meeting the exact ones held off her by the clamp).
  * *Eased contact* (12a): `gulSlamW` (the wall's slam closes over `GUL_SLAM_IN` 0.35 s, hands over to the choke over 0.9 s), `gulChokeW`
    (lets go over 0.7 s), `gulSqW` (the squeeze, a 0.36 s triangle average), `gulDriveW` (the drive pulses, 0.15 s average), 12a5 `gwOnW` (the
    pump rings back after the choke over ~0.7 s); 12a1's sleeve reads gulSqW/gulChokeW. Her pose, the thud, the cut and the hit-stop keep
    10_pose's slamSt/chokeSt. A ring's peak also wraps further round her (`ewR`, dropT x(1-0.65 gq)).
  * tools: contact_check reports the wrap under a ring's peak (12a5 squeeze > 0.6, via `window.__gulw`) and wrap jumps per step;
    contact_check and wave_check take env SNAPTRAP_BOLDGUL.
* **Round 3 (the dev head's list), all under BOLD_GUL / GUL_FBOLD; classic unchanged:**
  * *Peak-ring wrap*: the wall under a ring's peak goes to her exits by `min(1, GUL_GQK·gq)` (12a, `GUL_GQK` 1.7), not gq, so the ring closes
    round her at the peak instead of 65% (contact_check wrap 25.3-49: gullet 70%, valve 85%, labyrinth 70%, cardia 76%).
  * *Lag smoothing* (12a `gulFleshSmooth`, end of gulFlesh): the lag field D = FP - exact is smoothed (`GUL_FSM` 2 Laplacian passes, vertices
    the clamp/lens set exactly pinned at 0, seam column wrapped) and shown only on rows within `GUL_FBEH` 0.8 m behind her (faded over 0.6 m):
    the ring rolling off her had folded the lagged rows behind her (26.38, 150 deg). Buffers GUL_FX / GUL_FD0 / GUL_FD1.
  * *Choke snaps* (12a5): the ring wave's slack is `min(1, 3·deepest ring depth)`, not a 0/1 step when any ring existed (a 0.003-deep ring
    stepped the whole labyrinth 35 mm in one frame, 40.1/41.8); her pose was ruled out (a run with every joint frozen kept the jumps).
  * *Braid pokes* (11a, outside 12a but the braid only): in the bold gullet (`BRD.boldGul`) the braid's bone cap is 3.0 rad, not maxAng 1.4
    (the cap held the drawn chain at its rest bend, outside her shell, 31.6/33.9/39.3/45.25), and braidPush runs once more after the length passes.
  * tools: contact_check `CT_DUMP=t0,t1` dumps each step's peak rows (distances off her).

## Round 16 (session "b16t"): the swallow as one continuous pull, 17.6-25.5 s ("Gulp: bold / classic")
`BOLD_GULP` (10_pose.js, localStorage `snaptrap-bold-gulp`; anything but "classic" is bold; the "Gulp" button in 00_page / 17_game reloads).
Classic is v38.2 exactly (her hips and the directed lens compared every 0.1 s over 17.3-26 s: identical). The QA-locked 17.4 shot is untouched.
- **Her haul (10_pose, Act III).** v38.2 teleported her hips from the lip (-0.64 m) to -2.1 m in 0.12 s at T_SNAP, hidden by the SNAP wide, a white flash,
  `char.visible = false` for 0.2 s and a fade to black. Bold: one smoothstep from T_POV + 0.02 to T_IN - 0.3 to -2.1 m (she is below the shut lid,
  hands and all, by T_SNAP), overlapped by a second 0.5 m ease (T_IN - 0.6 .. T_IN + 0.7) so she never stops before swallowPose's slide to the throat
  takes over; she is kept 0.18 m inside the funnel's profile all the way down (the radius clamp goes to -2.4 m, not -1.6). She stays visible.
  The funnel's swallow mode (12_maw_anim: the walls clamp to her proxy and bulge round her) starts at T_POV + 0.1 under bold, not T_IN - 0.5: the
  hanging hug (cling) lagged her 1.4 m haul and closed on her boots (PS1 clip_check 31 mm at 18.75).
  In the throat's hold her legs kick in bursts (afbm-gated, wider) instead of the steady 2 Hz pedal (gulletStages, `thr`).
  Stuck in the collar (the throat's `thr` stage, ~20.45-24.75; it lets go before the squeeze takes her) she never holds a pose: `bgStruggle` (10_pose, applied in swallowPose after
  gulWavePose, whose ring brace put her arms back up) cycles brace / push / claw left / claw right / kick-and-gasp, ~0.34 s a beat on a
  wandering clock, always moving between beats; a hard bite of the collar pulls it toward the brace. The beats keep her arms in the cone
  over her head: herContain swings an arm held out to the sides back inside the collar and funnel, so wider poses never showed.
- **The snap (17_game).** Bold: no white flash, no inverted impact punch at T_SNAP, a smaller kick, no POV roll; the fade holds at the 0.58 the closing
  crown left and rises to 0.9 by T_IN + 0.6 (no black). The tooth rows under the lens are hidden from T_POV - 0.1 (the lens is in the funnel then).
  The jaws (12_maw_anim `jawAnim`): while the directed lens is in the funnel (T_POV - 0.1 .. T_GULP + 0.2), a jaw whose fang passes within
  0.35 m + 0.55 len of the lens is not drawn (scale 0); as they snapped shut one swept through the take's lens as a pale wedge. The rest still snap.
- **The shots (14_camera `boldGulp`, last pass of storyList after cutEdit).** Drops "POV: the sky closes", "SNAP", "Inside: the jaws shut", "The throat
  opens (from above)", "Down the gullet (trailing her)"; adds "Dragged down (one take)" (T_POV .. the 2nd bite: `bgTakeLens`, a pure path beside her in
  profile, sinking with her and over her head as she slides on her back, within 0.36 m of the axis below -1.9 m because the drawn funnel chews in to
  0.52 m there; at the gulp it tips over and dives after her, its up rolled to `away`), then cut on the throat's bites (`bgBite(i)`): "Stuck in the
  throat (her face)" (classic, moved to bite 1, one bite long), "The collar (section)" (bite 2, X-ray mode 2 side-on through the collar,
  in close at 1.15 m so the cut tube fills the frame, not her small against the earth and the funnel's flare; without shot X-rays "It
  takes her" keeps the slot), "From below: her legs kick" (bite 4.5, from the gullet's first bend with an X-ray cutaway cone, mode 1: the tube is shut
  round her legs, without it the lens sees only wall), "Dragged under (held)" (bite 7, tubeShot held where she was: the collar works her down and
  closes over her, 25.14-25.21, the same beat v38.2 had), then "The squeeze (behind her)" at its own time.
* **Follow-up (the lead's contact and wave measures), all under BOLD_GUL; classic unchanged:**
  * *Struggle* (10_pose `gulStruggle`, after gulWavePose, T_GULP+0.8 to T_SPHINCTER-0.1): a wandering ~1 Hz cycle of push (shoulder pitch,
    arms against each other), claw (elbows, claws), kick (hips only), head wrench and gasps. Its size is the more she is free, never under
    `GST_MIN` 0.45 when pinned, so no 0.6 s window is still (the choke had held her still 1.7 s). Left out because each broke a gate: arm spread
    (a braid swept out of her proxy, PS1 gullet 34.95) and knee bends in the kick (a foot through the wall, 906 m/s2 at 25.9 in a run from the gulp).
  * *Flesh over the whole gullet* (12a `GUL_FBOLD`, `GUL_FR0` 2, from T_GULP+0.5; was the last 2.6 m from the second mouth): the rings'
    pops riding her stick-slip travel are capped at FLESH_AMAX. Stiffer (x(1+2·ring squeeze)) under a ring's peak within 1.8 m of her, so it
    still closes on her moving body. Rows 0-1 (the throat weld, 07d) stay exact. Trade-off: the wall's acceleration drops about a third, but the
    dihedral p99 rises by about 10 deg (lagged vertices meeting the exact ones held off her by the clamp).
  * *Eased contact* (12a): `gulSlamW` (the wall's slam closes over `GUL_SLAM_IN` 0.35 s, hands over to the choke over 0.9 s), `gulChokeW`
    (lets go over 0.7 s), `gulSqW` (the squeeze, a 0.36 s triangle average), `gulDriveW` (the drive pulses, 0.15 s average), 12a5 `gwOnW` (the
    pump rings back after the choke over ~0.7 s); 12a1's sleeve reads gulSqW/gulChokeW. Her pose, the thud, the cut and the hit-stop keep
    10_pose's slamSt/chokeSt. A ring's peak also wraps further round her (`ewR`, dropT x(1-0.65 gq)).
  * tools: contact_check reports the wrap under a ring's peak (12a5 squeeze > 0.6, via `window.__gulw`) and wrap jumps per step;
    contact_check and wave_check take env SNAPTRAP_BOLDGUL.

* **Tentacle physics (12c, bold only; analysis and before/after numbers in `docs/analysis/r16_sto_tentacles.md`).**
  - *Mass:* the tip is on a spring (`tipW` x0.3) instead of placed, damping 0.93 per 120 Hz step (was 0.86), so it carries momentum,
    overshoots and settles. The wind-up draws back further (toward the root 0.4, off the wall 0.15, up 0.13) before the strike. `D.K`
    (tnDrive) is a displacement along the span toward her, fed to the rope a little per step (`D.dK`, in tnStep, a half-sine along the
    free span): a follow-through as each coil takes hold, and a haul at each of her heaves (`STO_HEAVES` / `STO_UHEAVES`) that the rope
    and the root pull back. `TN_IT` 8 (was 5); her and the lens are pushed out at iteration `TN_ITC` (5), the wall clamped last (7), so
    each step ends near rest length. The rest scale eases (80 ms) instead of being re-set each frame.
  - *Grip:* the coil is laid in the limb bone's own frame (`follow` 0, a fixed start angle 1.25 rad: the tangent toward a moving root
    turned the whole coil round her limb), tighter (`loose` 0.025) and cinched in 0.36 s. What else of her lies past the limb (the other
    shin, a hand) is taken in by degrees (`tnSoftExit`: weighted by how deep the ray runs in each capsule and fading past the coil's
    reach); one-ray dents are filled. Her limb is jerked toward the root at each take (10b `tnYank`, `STO_YANK` 0.085 m, then held at 45%),
    wrists and ankles only, inside `tnPull` / `tnFoot`.
  - *Contact:* `tnRingsThin` (after `tnRingsApart`): where two tentacles' drawn rings still overlap, both are thinned to meet (radii only,
    never a move). The guard keeps bold rings `TN_WM` 7 mm further off the wall (its fast wall field and the wall's triangles disagree in folds).
  - Classic is bit-identical to v38.2 (tent_check over 52.3-52.8 matches base exactly; every change is behind `BOLD_STO`).
  - *Round 2, length:* `tnLen` after every step (and in a fresh tentacle's pre-roll): 64 alternating, over-relaxed (x1.7) distance sweeps on
    the free span from the root to the first held point. A chord longer than the rope grows the rest lengths to it (taut, never stretched);
    an unheld rope gets an exact follow-the-leader pass. Stretch p95 1.7%, max 14.5% (A's release 54.9, C's first frames 54.72); squash < 1%.
    About +5% frame time over 50-70 s.
  - *Round 2, look (12d2):* tentacles darker (texture back [30,6,8] to belly [88,52,40], diffuse x0.44 / indirect x0.3 in bold) so the warm
    stomach light never lifts them to pink. Acid deep 0x030401 at opacity 0.985-0.995; glow only at the meniscus collar and edges. The pool
    underside is near black, and `BS_HAZE` darkens the stomach wall below the surface toward the bile.
  - motion_sheets waits 700 ms after its pre-roll: a sheet seeked straight into the stomach caught the t=0 Act I chapter card mid-fade
    (`#chapter` fades 0.6 s). Not in the film.
  - *Round 3 (bold):* acid hue to bile olive (deep 0x060502, glow (0.44, 0.38, 0.05)), semi-opaque (alpha 0.9-0.99), and a depth
    falloff under the surface in `BS_HAZE` (1 - exp(-9 depth)). 14_camera: `STO_CLR` 0.36 m keeps the close stomach lenses ("Pounding",
    "The surface closes", the ring hit) off her body. `grabPush` no longer runs `gutSafe` on a stomach lens its shot keeps outside it
    (it threw the ring-hit lens onto her shoulder). The acid's cross-section is framed tighter (1.7 m, aimed between her hips and head).
    tools/cam_lens.js `fill`: how much of the frame her drawn mesh fills within 0.3 m of the lens (the proxy distance missed her shoulder).


## Round 17 (session "f17"): her ears and face, design options and the face lab
`FOPT` (08_character) picks her ear design (`ear`: A serval, B big round, C tall tufted, D classic) and face design (`face`: 1 classic,
2 scream queen, 3 plucky explorer, 4 feline muzzle). It is classic (D, 1) unless `window.__LAB` asks otherwise, and only the face lab sets
that, so the film is unchanged until a design is chosen and wired behind a page button (localStorage `snaptrap-face`, still to do).
Ears: `EARD` / `EARO` / `earW` (08b, read by 08e) give each design's root on the head, its turn, height, half-width, where it is widest,
how broad the base stays, cup and paint; the detailed ear is a lofted cupped shell up that outline (round oval top, black back with the
white bar, pale inner skin warmer at the rim, white tufts); the PS1 ear is the same outline as a fan of flat triangles on the same atlas
tiles. The ear bones move with the design (the springs in 11a, `BP.wp` and the contact pass still assume the classic ear: check them
when a design goes into the film). Faces: 2 scales `PROP.eye` by 1.2 and adds lashes, a bigger iris and catchlight, high arched brows;
3 thick level brows, freckles, a lopsided resting half-grin (a resting FACE bias, in the lab only so far); 4 a fuller muzzle with whisker
pads, a bigger pink-brown nose and whiskers; 2-4 paint the serval's tear marks.
Revision 2 (the user's pick, C + 2, still lab-only): ear C is broader (half-width 0.064 at H 0.17, base width ~75 % of the height),
set higher and closer, cupped more, with a matte tawny rim and a dark edge; designs with an `EARD[..].pose` ({ back, out, twist, fwd })
are posed by their own rule in 11c `faceStep`: fear swings them back, out and twisted so the black backs face out (pinned "airplane"
ears, mostly hidden from the front), alert / curious tips them forward. The film's fear and effort both carry earsBack ~0.9-1: when C
goes in, the effort expressions (strain, gritted, crushed, pain...) want earsBack ~0.5 (the lab does that for "effort"). Face 2's eyes
are PROP.eye x1.1 (was 1.2) with the iris x1.04, so she reads adult.
The lab: `python3 tools/lab/build_face_lab.py` builds `tools/lab/face_lab.html` (the film's chunks + `tools/lab/face_lab_chunk.js`: a
studio scene, turntable, option and expression buttons; options reload the page with URL parameters). `node tools/lab/face_sheet_lab.js`
shoots it headless (see its header). Known: on the PS1 set the bold stomach's tentacle material (12d2 `BS_TENT`) fails to compile its
fragment shader (it reads `normal` / `vViewPosition`, which a Lambert fragment does not have); it shows in the lab's console.
Revision 3 (teeth and hair options, lab-only): `FOPT.teeth` (0 classic, 1 band, 2 hidden, 3 tidy) and `FOPT.hair` (0 classic,
1 refined, 2 shag, 3 tied back) come from `window.__LAB.teeth / .hair` like ear and face. 08b builds T1/T2 as curved enamel bands with
faint divisions plus small canine cones (`band`, `fang`), T3 as a gap-free picket set back; H1-H3 are new strand lists with blunt,
rounded strand ends (`strand(.., blunt)`), a fuller crown, and shorter softer cheek tufts. 08e paints matching mouth tiles (T1/T2
divisions, T2 dark between the rows; canines hang from the lip edge so they show in the scream) and H1-H3 hair spikes (kTip <= 1.2).
Sheets: `docs/img/r17/teeth_options.png` (mouth close-ups), `teeth_options_head.png`, `hair_options.png`. (The BS_TENT error above no
longer shows after v40.0.)
Revision 4 (in the film, "Face: new / classic", localStorage `snaptrap-face`, new = default): `FACE17` (08_character) picks
ear C + face 2 + teeth T2 with the classic hair (H1-H3 stay lab-only); classic is v40.0's (D, 1, 0, 0) and builds the same rig and
meshes. The pinned ear's "white disc" fix: the pale inside of the cup (08b inner shell + tufts; 08e `earIn` fan + tufts) is skinned to a
child bone `ear.userData.cup` ("earCup") that 11c `faceStep` shrinks (scale 1 - pose.cup x the pin) into the shell, and a dark fan behind
the PS1 inside (`earDark`) shows instead; pose is { back 1.2, out 0.5, twist 1.4 }. `earTip(s, t)` (08b) is a point up the chosen ear's
spine in the ear bone's frame, used for the ear springs (11a), the body-proxy ear capsules (11b) and the ear contact point (10a);
classic keeps its old constants. With the new ears, strain / gritted / crushed / pain carry earsBack 0.5 (11c), fear and scream 1.
Edits outside f17's files: 08_character (FACE17 / FOPT), 10a_layer (ear contact point), 11a_char_physics (ear spring tip),
11b_body_proxy (ear capsules), 17_game + 00_page.html (the button).

## Round 17 (session "sph17"): the sphincters as one purse-string muscle that closes ON her ("Grip: new / classic")
Lab first: `tools/lab/sphincter_lab.html` (self-contained, stand-in capsule body pushed through four candidate designs on a loop, time
slider, cross-section, live contact numbers; `node tools/lab/lab_run.js` measures both rings at 30 fps and renders
`docs/img/r17/sph_lab.png`). Purse-string was chosen; it is in the film behind `localStorage snaptrap-sph17` (`new` default, `classic` =
round 8's bulbs exactly as v39.3; button "Grip").
- 07d `psUpdate` (called from `sphCollarUpdate` in place of `sphBulbUpdate`): the collar still computes the profile (edges on the wall, the
  lobes' opening as the design lip `C.raw`, the bite, the drag `CW.dy`) but its old "never on her" clearance and harmonic fit are skipped.
  What is drawn is one grid (PS_NA columns x PS_NR profile rows, `bulbMat`) from the wall above the ring, through the lip, to the wall below.
- HER BAND (`psLocalCaps`, `psHull`, `psRadii`): at PS_BY heights across the rim her proxy capsules are cut by the plane (each a chain of
  spheres no farther apart than its radius: discs), the convex hull of the discs, its area and centroid; per row the rim has its own CENTRE
  (the hull's centroid weighted in by area, at most PS_CMAX of the wall's radius off the ring axis, smoothed across rows), so when she
  hangs off the axis the drawstring still gathers round her. Band radii from that centre on PS_BA bearings: the hull pulled PS_CONC of the
  way into her concavities (round each leg rather than bridging between them), then filleted round the ring. `psBandAt` mixes only the
  samples that have her (a 0 is "no constraint", not a radius).
- THE FIT per column: the profile's inner part is let out as one piece by the least that keeps the lip rows (W >= PS_LET) PS_MG + gap
  off the band, every row then laid on the band with a soft max (PS_SOFT), a fillet along the profile (rows only move out), and a last
  guard: each row inside her box is checked against bodySD itself and walked out along its bearing until clear.
- THE GRIP (`psGrip`, pure in t): gap = PS_GAP (1 - grip); grip = the chew (chewEnv x chewAt) and at least PS_SNUG while she is in the
  ring; taken PS_PEEL s later on the far side of the ring (a peel, never the whole ring in one frame). While gripping, the design lip is
  drawn in toward the axis so the rim always closes onto her.
- THE LOOK: PS_PLEAT radial pleats gathered by how shut it is (dark valleys in the vertex colour), and the ring wrings: inner rows turn by
  up to PS_TW rad on the pump clock (a spiral of pleats). The lip as drawn is written back to `C.inR` (the strands hang from it).
- THE LENS: when the camera comes within 0.85 m of the ring centre (fully by 0.6 m: inside the classic lip's 0.9 m), every row opens
  round it like an iris to the lens's offset from the rim's centre + PS_LENS (never past the wall), so the follow camera passes through the
  open middle after her instead of the shut rim crossing her and the lens (cam_lens --follow 25.07-25.30). Directed shots stay further out.
- Measuring: `tools/contact_check.js` now measures the sphincter AS DRAWN (`throat/cardia as drawn`: 12 sectors' nearest and median gap,
  wrap within 4 cm, wrap jumps; `CT_SPH=1` prints every step). The old "lobes gap" line measures the hidden lobe children (unchanged).
  `tools/wave_check.js` reads the purse-string mesh where it is drawn.
- **Round 17b** (the lead held 17 out of the film for spikes and jitter; rebased on v39.6):
  - THE RELEASE (`psRel(k, t)`, pure in t: throat T_SQUEEZE-0.66..-0.13, cardia T_FALL-0.3..+0.65): as she leaves, the rim stops tracing
    her outline bearing by bearing (her feet's corners pulled it into shards, 25.067) and clears one CIRCLE per row round her widest band
    (at most the wall), the opening goes round (PS_OPEN of the mean wall radius, not of each bearing's: a star), the row centres fade to
    the ring axis, and the guard / band caps drop from PS_WMAX of the wall to the wall itself. After she is clear the rim closes back.
  - THE PUCKER: the pleats fade out toward the centre (`pf` = sm(PS_PF0, PS_PF1, the design radius)) so the closing opening is a soft
    round pucker, never spokes converging to a point; the pleats' up/down wobble is scaled by the distance from the lip, so the upper half
    never crosses into the lower one (the starburst from below, 25.17-25.20, was the two halves crossing in the pleat valleys).
  - Fixed at the source of jitter: one profile height PS_HV round the ring (per-column heights snapped rows in and out, 46.73); a fixed
    disc count per capsule (PS_CSN) sliding in from the axis as it enters the plane; the let-out is a SOFT max over the rows (PS_DSM; the
    hard max jumped the whole lip as her widest row changed); the band falls off at PS_BSL m/rad past her hull's edge (a bearing just
    missing her read 0 and the lip flicked 4 <-> 16 cm, 44.4); the guard walks out in steps of at most 3 cm and never past PS_WMAX of the
    wall (a step of her depth at the drop threw rim points 1.5 m out, acc 11000 m/s2); PS_CMAX 0.5 (grazing chords off-axis).
  - Her tail past its root (tail5-9) is left out of the BAND (its whipping tip, 8-11 cm a frame at 47.6, dragged the rim) but stays in the
    GUARD: leaving it out of both brought the cardia's jitter to ~1180 m/s2 p99 but put the rim 33-37 mm into her tail on the bites.
  - THE DEPTHS (`psVoid(t)`, `psClearTint`, "Grip: new" only, T_SQUEEZE-0.66 .. T_SQUEEZE-0.04): opened round her, the ring shows past
    her into nothing drawn: the renderer's clear colour (the fog's cold purple, graded to a pale blue-lavender ring round her, 24.93-25.10;
    hide-test: no mesh, the clear colour forced green turned it green). 17 clears with `psClearTint(clearCol, t)`: on that clock it goes to
    PS_VOID (dark wet flesh). 12's `throatGlow` (the additive disc inside the throat) is out on the same clock (over the opened ring it read
    as a flat orange blob). Classic unchanged.
  - Measuring: `tools/wave_check.js` is pleat-aware: each frame the rims are redrawn with their pleats at 0 (`window.__sph.psRedo(k, 0)`,
    `psAmp`) and measured again: 'thrA' / 'carA' is the ACCIDENTAL crease; also an 'edge p99' per frame. Numbers, docs/qa/r17b_sph.md.

## Round 17 (session "t17v"): the bold feelers, 9.0-18.75 s (13a_vines_bold.js, "Feelers: bold / classic")
`VINES_BOLD` (13a_vines_bold.js, localStorage `snaptrap-vines`; anything but "classic" is bold; the "Feelers" button `b-vines` in 00_page /
17_game reloads). Classic runs 13_vines exactly as v39.3: the bold chunk only wraps `updateVines` (-> `updateVinesBold`) and `applyPose`
(+ `vbPull`) and patches her materials' vertex stage (the dent) when bold. It reuses 13_vines' vines[] (t0 / t1 / cutAt / tgt / root),
`vineTargets`, `vineTaut`, `collidePoint`, the meshes and the whip. No T_ anchor, film length or camera changed.
* **Rope.** One verlet rope per feeler (`vbMakeRope`, VB_NF 34 free + VB_W 12 wound nodes), fixed material length (`VB_CFG.len`); the part
  still in its burrow is pinned along a path behind the root hole, so `out` (metres outside) is a pure function of t and nothing stretches.
  12 iterations at 1/120 s, damping 0.988, a bend pull and a kink limit (VB_KINK, before the distance pass), collisions each iteration
  (collidePoint, then `vbGround`: nodes and segment midpoints onto an exact clearing / lip-roll / log-cylinder heightfield, with friction).
* **Drive (`vbDrive`).** A hunt anchor in her pelvis frame (`offRef`), rear and cock back along the approach (anticipation), strike along
  the coil's own tangent (`tanRef`), slack 1.14 x path settling to 1.07 x as it reels taut. Short feelers rise `lead` s before their grab
  (`vbT0`; not a T_ anchor) and are routed over the lip, not through the lens.
* **Coil.** A helix in the gripped bone's frame (`VB_CFG.bone`); radius from that limb's own capsules (`VB_CFG.parts`), sampled once per
  grab at rigAt(t1) (`vbRadTab`, cached per escapeAt + branch); arc-length table so the chord matches the step; wound nodes trail the tip
  along the same path. Cinch 1.55 -> `tight` (0.62, waist 0.9) x the rope radius; pulses on each haul.
* **Her.** `vbPull` (applyPose post-pass, pure in t): ankle / wrist chains snatched and hauled toward their feeler, hips by the waist feeler;
  wrists, ankles and waist only. The dent: `VB_GLSL` vertex stage on her materials (both model sets), up to VB_DN 5 bands (`VBU`).
* **Seek.** A time jump re-seeds each rope from its analytic shape and pre-rolls VB_PRE 24 steps (pure in t, like round 12).
* **Tools.** vine_check.js (new: stretch / arc / accel / slide in the gripped bone's frame / her / ground / pops per vine), `--vines` in
  vine_check, motion_sheets (+ `--aim`), clip_all; env `SNAPTRAP_VINES` in seek_test. Debug: `window.__anim.vineRope(i)` (13_vines; the rope each feeler draws, bold or classic) and `__st.dbg.world.vines`.
* Measurements and open items: docs/analysis/r17_vines.md.
* **Round 2 (t17v b).** In the applyPose post-pass after `vbPull`: `vbLegGap` (shins parted at the knees while the right ankle is held,
  so the left shin clears its coil) and `vbTailTuck` (tail root swung toward her legs while the waist is held); both use `vbHeldW` (the
  hold's eased weight) and `vbSwing`. Wound-turn targets (`helixT`) are lifted onto the lip's roll and kept inside the funnel's wall; the
  coil's angle table uses each turn's own gap (`gapS`, from the wrap's progress `sigTip0`, now computed before it). Wound turns skip the
  gripped limb's capsules but collide with the rest of her (`rope.capsX`, rebuilt per frame); the distance pass alternates direction;
  `rope.dK / dD` damp the links behind the tip on the landing. The whip rises over `WR` 0.4 s, settles damped and reels in over 0.86 s.
  vine_check rows carry `strK` / `strPin` (which link stretched, and its pins).
* **Round 3 (t17v c).** `vbTailTuck` aims the tail down and out past her right hip (`VB_TUCK_DIR` = down, side, back in her pelvis
  frame; `vbTuckAim` swings tail[0] so tail[3] lies on that line, then tail[3] so the tip does, at 0.7), instead of about her spine's
  axis (which swung the tip back at the lens in the close 17.4-17.6 angles). It holds to `T_SNAP` (the tail is below frame there; easing
  it out before the snap put it back through the waist coil); on an escape it first swings to the round-2 line, then lets go.

## Round 18 (session "lab18"): the gut lab, `tools/lab/gut_lab.html`
A standalone playground (one file, three r128 from cdnjs with a `../vendor` fallback, no other requests, no localStorage), built on
sph17's sphincter lab. Three tabs on a grey capsule stand-in (optional serval tail): **Sphincter** (Purse-string, Iris of lobes, Lobe
ring, Two-stage + lining, and a new Rolling throat collar; Throat or Stomach entrance), **Gullet** (a 5.2 m tube, rest radius 0.27 m;
waves: several rolling rings as the film, single ring, slow long squeeze, pulsing gulps) and **Stomach** (a chamber with rolling churn
rings, rising acid, the wall turning her). 9-10 plain-English sliders per tab, "Film settings", "Copy settings" (a one-line text of every
value, all tabs, `gutlab1 | tail=1 | sph: type=purse ...`) and "Apply pasted line". Views: side / from below / down the tube / cross-section
(cut open: an outer shell and solid cut faces), drag to orbit, wheel or pinch to zoom; play, scrubber, speed.
- Pure in t and the sliders (seek-safe); only the "shake" readout uses the last four drawn frames.
- One contact operator for all tabs (`rowBand`): her capsules as fixed sphere chains (each sphere grown by half its spacing, so the
  chain covers the capsule cut at any angle), cut by the plane at each height; the hull's support function seen from the tube axis
  gives an outer bound per bearing (never inside her; bearings that miss her when she is off the axis read 0); thin walls are pulled part
  way into her concavities; tented along the tube (a dome over her head and feet). The sphincter band is also widened by its neighbour
  bearing (thin limbs between samples). Walls are laid on it with a soft max. Her squash is one factor per height, about the tube axis.
- Readouts: gap to her (median of the nearest wall per bearing, at the ring), how much of her it wraps (share within 20 mm), shake
  (per-vertex reversal of acceleration between consecutive frames, sqrt(max(0, -a1.a2)), p95 in mm/frame: low < 0.4, high > 1.5).
- Rings are closed solids (lab18b, the lead's notes): per column the inner profile runs back up along the wall as a slight outward
  muscle bulge (`loopGeo`, `bandRows`), iris petals have closed roots, the two-stage is one sleeve (core first, lining after); the cut is
  filled by three.js' clipping-stencil method (back faces +1, front -1, a flesh plane where the count is not 0), tube walls included.
  A one-line description of each type / wave sits under the pickers.
- `node tools/lab/gut_lab_run.js [--shots DIR] [--sheet PNG] [--nosliders] [--nobench]`: errors, external requests, every tab x view,
  every slider/choice changes the picture, frame cost, the whole loop at 60 Hz (shake and the deepest the wall goes into her, film and
  harsh settings), and the preview sheet docs/img/r18/gut_lab_preview.png.
- Round 18, second pass (parent's round-2 notes):
  - Two-stage is now two thick rounded bands with a fold between them. The upper band clamps under her chest first, then the lower one closes; the fold is a shallow creased sag of lining. It uses an asymmetric span (`span` above, `spanLo` below).
  - Iris petals have blunt superelliptic edges.
  - Lobe ring: the bulbs use smooth C1 bumps and are laid on her after the collar is fitted. Film shake p95 went from 2.43 to 0.36 mm/frame (low).
  - Contact smoothing:
    - The radial far hit fades over 4 mm instead of snapping.
    - The iris tip uses a soft max.
    - The collar lands softly.
    - In the sphincter tab her limbs fold in as she drops.
  - Acid: murky olive-brown with a glossy surface. Alpha and darkness follow depth below the level (shader patch, `uLevel`), so it is nearly opaque 15 cm down.
  - `gut_lab_run.js` also writes `docs/img/r18/gut_lab_thick.png` (5 types, side and cross-section).

## Round 18 (session "acid18"): the stomach's acid sprayers, 51 s to the end (12dz_sprayers.js, "Sprayers: on / off")
**Toggle** `SPRAY_ON` (01_core; localStorage `snaptrap-sprayers` = `on`, the default, | `off`, which is v40.2 exactly: the pace tables are
v40.2's, no mesh is added to the scene, her shader is unpatched (its program cache key is unchanged), 12c's tip swell is skipped and no cue is
pushed); page button "Sprayers", a reload. Tools take env `SNAPTRAP_SPRAYERS` (seek_test, clip_check, gut_check, cam_lens, flash_check,
tent_check, xray_live_check, frame_profile, motion_sheets). Debug: `window.__spr` (SPW, NZ, SPR_HITS, SPR_SPIT, SPR_CUES, sprCoat, the
spewers' state, `P(t)`: her IK weights and fear at t).
* **Timing (01_core).** A new pace anchor `C_SPRAY` (classic `C_STAB + 2.45`) between the stab and the clench: the beat from it to the clench
  is `SPRAY_X` (5.0 s) longer (`PACE_PK` gets one more segment, sized so that span plays SPRAY_X longer than before). Every scene time before
  `T_SPRAY` (57.80) is unchanged (51.2 and 53.9 stay QA-locked); every one from `T_CLENCH` on is 5.0 s later (CLENCH 63.25, FLOOD 65.85, RISE
  67.45, SUB 70.12, STILL 72.95, BLACK 74.35, END 88.75). Nothing in 12dz, the shots or the cues is an absolute time: all are offsets from
  T_SPRAY or `tsto(T_X, d)` / `T_X + d` of the stomach's anchors, so they move with them (and with anything inserted before T_FALL). `T_SPRAY` is 1e9 when off. All anchors are found by `PI_(C_X)` in `PACE_CA`, so a
  later anchor (sph18's ~3 s before the stomach) only has to go into the tables. Beats keyed `tsto(T_CLENCH, -d)` for d < 0.35 now stretch
  across the new beat; ramps that end on `T_CLENCH` (her look round the chamber) run 3 s longer.
* **Spewers (`SPW`, 3).** Thick (r0 ~0.08-0.1 m at the root, tapering; a swollen ringed head ~0.2 m across) tentacles with a puckered,
  wrinkled, ringed lip round a dark throat (no teeth), on their own skin (`SPW_MAT`, vertex colours written per frame by `sprWriteTube`'s
  `colf`: bruised maroon and purple, a paler ribbed underside, sickly pale where a bulge stretches it, the murky acid sloshing visibly inside
  a swallow-bulge, dark veins that swell with each pulse; lumpy, knotted skin; a dull wet gloss tinted warm (`SPR_GLINT` with its own tint)
  and a warm fresnel rim (`SPW_RIM`) that lifts its silhouette off the dark roof; ps1: Lambert, the colours x0.55). Detailed: 52 rings x 36 sides and a 9-ring lip sampled smoothly (Catmull-Rom)
  from its profile, so its close lens shows no facets; the lips bruised maroon, dark in the creases of their folds, a strong wet specular. Each coils out of the
  wall (S1 from the roof at `T_SPRAY - 0.35`, S2 at `T_SPRAY + 2.0`, S3 after the clench) and hangs over her, a cubic Bezier from its root
  (along the wall's normal) to a hover point above-behind her (clamped inside the wall and to its length), with a curl that uncoils from the
  root and a slow corkscrew turning along it, a sag; peristaltic bulges travel up and down it and its base throbs (slow, eased: no jitter).
  **Taunting** (`spwPhase` -> taunt): while no gush is coming its head weaves slowly side to side and bobs, its aim wandering over her, as if
  choosing; **fake-outs** (`S.gush` entries with `fake`: S1 x2 before its first gush, S2 x1, S3 x1): the lips dilate, a swell starts up the
  stalk, stalls and sinks back, the mouth closes; after a real gush it lingers, then slowly pulls back and half coils (ret) until it comes in
  for the next. A real gush: the swell runs up, it rears back, the lips part, and a heavy, rope-thick murky olive-brown stream (r0 x0.75 at
  the lips, widening as it falls) runs from the mouth to `sprHerPt(part)` (head, shoulders, back or arms, never the chest, hips or groin) and
  dribbles off; where it lands, sheets run down her (`sprHerRuns`, pushed out of her proxy so they cling). **Mucus** (`spwMucus`): ropes off
  the lip rim that stretch, neck and snap (`sprDrool`), and strings across the mouth as it opens that thin and snap. Hits (`SPR_HITS`):
  61.91 head (S1), 63.11 back (S2), then 66.67, 67.31, 68.11, 68.26, 68.76, 69.31.
* **Drool and spits (the existing tentacles, 12c).** The lowest free ring of each drawn tentacle drools a ropy strand (`sprDrool`: it
  grows, necks, breaks, the lower half falls and the upper snaps back), per tentacle on its own period. Spits (`SPR_SPIT`, 13, 52.4-65.5 s,
  from TN_ACT's wind-ups and lashes): `sprTipSwell(key, t)` swells the tip (12c's `tnRadii` multiplies the last 30% of the radii, bold and
  classic both) and it spits an arc (`sprArcHit`, marched against the pool, her proxy and the wall) that lands near her (not on her) and
  runs down the wall.
* **Nozzles and nodules (`NZ`).** 19 (detailed) / 12 (ps1) from a seeded hash (`rnd(18018)`) in four uneven clusters (7/4/3/2) away from
  the tentacle and spewer roots, latitude -0.32..0.78, random sizes: 26% dormant, lazy ones (4-9 s period), two over-eager ones (1.1-1.9 s),
  each with its own wake time, a little faster after the clench. Each pulses, then squirts (an arc, then a rivulet) or dribbles (a rivulet
  `sprRun`, down the wall by elevation). They sit on `stoWallAt` / `stoWallNormal` each frame, so they ride the wall's deformation.
* **Drawing.** Every stream, rope and rivulet is a tube (`sprWriteTube`, a parallel-transport frame, radii thinned near the lens by
  `sprLensK`) out of one pool (`SPR_POOLN` 36 / 22 tubes); splashes are a few instanced crown cones and a faint additive steam (`gfSoftTex`)
  where acid lands. No droplet clouds, no particles. `SPR_MAT` (Phong 0x241b0a, specular tinted olive-brown by the `SPR_GLINT` patch so the
  VHS green gel does not turn it lime; Lambert on ps1). All four materials are `xrHook`ed (the section cut applies).
* **Her coat (08_character).** `SPRU.uSprCoat` = (coat, run, t, ps1) from `sprCoat(t)` (a base film from `T_SPRAY`, +36% of what is left
  per hit, a run that decays after each). `SPR_COAT` darkens her diffuse toward olive (42% at full) with runs streaking down (by bind
  position); `SPR_GLOSS` adds an olive sheen (`uSprC`) at grazing angles and a few glints. Wetness only: no wear, no damage, uniform over her.
  Program key `wear|spr` (`wear|hb|spr` with b16h).
* **The acid as fluid (round 18b; the user: "doesn't look like fluid well enough, maybe some particle effects and unevenness").** All
  pure in t, all behind the toggle. *Stream* (`spwGush`): its radius is a function of when that bit left the lips (`gushEnv` x `gushGlug`),
  so fat slugs and thin pinches travel down it; a ragged leading blob; a wobbling cross-section (`sprGProf`, 2-, 3- and 5-lobe noise whose
  phase runs along it, so it twists as it falls; hardest at the lips, so it never leaves them as a clean cone; 14-sided tubes; detailed only),
  ragged along its length; widening as it falls; at its end the tail thins to a string that necks
  into 2-4 beads (a Plateau break) that run on down, then a dribble off the lips. Drawn as connected segments: where it pinches off there
  is a gap. *Unevenness*: each real gush its own volume (x0.8-1.25) and length (x0.88-1.18), hashed from the schedule; some sputter first
  (`SPR_SPURT`: 2-3 weak spurts in the last 0.36 s that fall short off the lips, the lips flicking open for each, a small squirt sound;
  always on S1's first real gush, after its fake-outs). *Spray* (`sprSpray`, `drpMesh`, at most 150 / ps1 70 instanced blobs stretched
  along their velocity): off the stream's edges where it glugs, off its leading front, a crown thrown low and out of where it hits her (a
  burst as it arrives, then while it pours), the tail's last beads, a few off each spurt. Each is hashed from its spawn index and follows a
  ballistic arc in its age; it is gone on reaching her, the wall or the pool, or within 0.3-0.6 s (the tail beads 1 s): they always fall,
  never hang. A duller gloss than the stream (`SPR_DRM`: in a close lens the stream's highlight lit them gold). *Bubbles* swell and pop on
  the pool under where it hit her. *Runs* (`sprHerRuns`): a sheet near the hit fingering into 6 (ps1 4) uneven rivulets down her along
  gravity, each its own width, speed, length and wander, beaded where it gathers, a fat drop at its head, a film half sunk in her proxy.
  *Material* (`SPR_FLUID`, Phong): thicker reads darker (the core facing the lens x0.62, the edges x1.45 where you see through it), pale
  foamy flecks carried along it (value noise in its own uv, flowing with time). ps1 (Lambert, lit per vertex): her lamp blew the dark acid
  out to ochre, so its light is soft-clipped and tinted murky olive-brown (`SPR_PS1CLIP`), and it is opaque. The existing crown sheets and
  steam stay.
* **Her reactions (`sprReact`, a pose post-pass wrapped round 10b's `pose` at the end of 12dz).** While it toys with her she watches it,
  chin up, breath shaking (fear); at each fake-out she shrinks back, arm half up. Per hit: her free arm (her right until the clench; the left
  is in a coil) comes up over her brow as the throat swells (her face stays visible under it) and comes down again just after it lands; she
  flinches (head down and away from the side it hit, shoulders in), gasps, squints, and ~1.2 s later drags her wrist across her eyes. Between
  hits, before the clench, her right hand claws at the wall over her. From the clench (both wrists bound) only her head flinches (her
  shoulders dragged B's grip into the shut wall), the gasp and the squint.
* **Shots (14_camera `sprShots`, all in `ESSENTIAL`; offsets from T_SPRAY).** "It uncoils over her" -0.15 (low on her right, up at the roof; from her left a fold of the far wall took the vhs80 green gel as a yellow blob);
  "It toys with her" +1.4 (`sprMonsterLens`: ~0.55 m off its mouth in the line it aims down at her, ~30 deg off it: into the lips and throat,
  its head and some stalk behind, as it weaves and fakes); "Her face, under it" +4.5 (`sprFaceXr`: she faces the near wall there, so a medium three-quarter front at 1.25 m, level with her and a
  hand over her eye line, looking a little down, from out beyond it, through a 15b X-ray cutaway cone to her head (the top of the frame stays
  under ~20 deg, so nothing on the ground ~7 m up comes in; 15b's earth backdrop now writes depth, so nothing past 14 m, the ground and the
  sky, shows through any X-ray cut: it also took the same purple leak out of "The collar (section)" and "The acid rises"); without X-ray `sprFaceLens`); "Her face: it is choosing" +2.25 (`sprFaceLens`: three-quarter front off her head's
  +z, both sides tried and blended toward the one the clamps move least, so it never pops); "The first gush" +3.15 (~1.7 m behind her right, medium:
  her head and shoulders and the mouth over them); "The second spewer (wide)" +5.0. The later gushes play under the existing (shifted) shots.
* **Sound (03_audio, `SPR_CUES` pushed onto 17_game's `CUES`).** New FX `spew` (a wet glut and its pour), `hiss` (where it lands), `squirt`
  (a nozzle or a spit), `squelch` (the mouth parting, at every gush and fake-out); `gurgle` before each gush, `slither` as each spewer comes out.
* **Edits outside 12dz:** 01_core (toggle, anchor, tables), 08_character (coat), 12c (tip swell), 14_camera (shots), 17_game (frame call,
  cues, button), 00_page (button), 03_audio (FX), tools/* (env `SNAPTRAP_SPRAYERS`).
* **Gates (sprayers on vs off).** Off = v40.2 pixel for pixel (`still_ab`, 12 stills 51.5-75 detailed, 6 ps1: max step 0). seek_test OK
  both sets; a stomach probe (40 random seeks 50-75, then 7 times re-reached from different seeks) identical, no console or shader errors,
  both sets. clip_check ps1: her 0 bad steps, tentacles 0 / 0 (same as off); detailed: her 0, tentacles vs her 0, vs the wall 2 steps
  (B, 66.10-66.15, worst 4.6 mm, off 0): B reaching for her wrist (T_RISE + 1.6) where the shut wall is a little tighter after the longer
  beat (her flinch is head-only once she is bound; with it her shoulders dragged B 21 mm in). gut_check: everything inside. cam_lens
  directed detailed: the four new shots clear (bar 1 frame fill 0.06 in "The first gush"); ps1 33 flagged, the rest as before. flash_check
  50-73 vhs80: 17 short region spikes (off 19 over 50-70), no flicker, no flash cuts. xray_live_check: no errors, both sets. Frame cost
  (headless, detailed): p50 at the busiest (all three spewers, 65-70 s) 35 ms vs ~29-30 off over the same beats. Motion sheets
  `docs/img/r18/acid_new_directed_*.png` vs `acid_v402_directed_*.png`. A 30 fps clip of the reveal and the first gush (57.6-63.4, directed, vhs80, 854x480): `docs/img/r18/acid_reveal_gush_30fps.mp4`.

## Round 18 (session "gul18"): the wracking gullet ring ("Gullet: wrack", the new default)
localStorage `snaptrap-bold-gul` = "wrack" (default, also any unknown value) | "bold" (exactly v40.1) | "classic" (exactly v38.2). `GUL_MODE`,
`BOLD_GUL` (true for bold and wrack) and `GUL_WRACK` are declared in 12a5; the page button cycles wrack -> bold -> classic (17_game, a reload).
Tools take env `SNAPTRAP_BOLDGUL=wrack|bold|classic`. It is the user's lab pick (Gullet tab: rolling rings, one at a time, squeeze 0.34, speed 1,
width 0.80 m, stiffness 0.14, thickness 0.06, 8 folds, slipperiness 0.3): "the wave should clearly slide into her slowly and really wrack her
body ... forcing her to conform around it rather than vice versa." Everything else of bold (shots, shading, struggle, flesh) stays on.
* **One big slow ring at a time** (12a5 `gulwWrack`, `WR_*`): half-width `WR_W` 0.8 m; each slides from `WR_BACK` 2.05 m behind her hips (its front
  just behind her raised hands) to `WR_FWD` 1.75 m past them over `WR_LIFE` 5 s (~0.76 m/s over her); on her hips at `WR_TC` (T_SHOVE+0.05,
  +4.3, +8.4, T_UNCHOKE+2.9): the shove's heave rides the first; the relief, the slam and the choke keep their own beats (`wrOn`: off in the
  relief's slack, the choke's hold and before the cardia opens, eased over ~0.5 s; x(1 - gulSlamW)); the last rolls her on to the cardia (and starts "The ring rolls down her (gullet section)": 14_camera gwShotTime, wrack, the first
  t from T_UNCHOKE+1.5 where the squeeze at her head passes 0.5).
  No pump-ring timeline in wrack (the shove/slip rings and the every-other-pump rings are bold's). gulPush (her travel pulses) is unchanged.
* **Slow spring-back** (stiffness 0.14): behind a ring (`wrTail`, `wrProf`) `WR_SPR` 0.86 of its squeeze is held, easing out over `WR_SPRW` 2.6
  half-widths (exp), in the wall's squeeze (gulSqueezeAt), her squash (12a6 gsqK and its GLSL twin) and, at `WR_TAIL` 0.5, her pose.
  Ripples (`gulRipAt`, `WR_RIP` 22 mm, travelling) ride the wall behind it.
* **The ring is round; she conforms** (12a gulPass, 12a6). Under a ring the wall row no longer wraps her outline: every spoke of a row that
  crosses her goes to one radius, `max(GUL_R (1 - WR_C gq) + ripple, her widest exit on the row + WR_GAPW)` (`WR_C` 0.5, `WR_GAPW` 8 mm),
  blended in by min(1, GUL_GQK gq); rows that miss her close round to GUL_R (1 - WR_C gq) (no one-sided bias). Her squash then fits her into
  it: 12a6's per-ring fit table (`GSQ_FIT`, `gsqFitBuild`, rebuilt with every proxy build from her unsquashed capsules, so pure in t):
  per position s along the band her widest point about the tube's axis E(s), and k = (R(s) - GSQ_FG) / E(s) (never under `GSQ_KMIN` 0.55),
  smoothed along the tube, soft-min'd (`GSQ_SMK`) with the ring's own squeeze. Her band is the wall's own ring (`GSQ_WBW` 1.0, not 1.6). One
  factor per position along the tube: uniform across her cross-section, as always. The shader reads the table as `uGsqF` (vec4 x 8 per ring;
  only compiled in wrack: bold and classic GLSL are unchanged).
* **Her body driven by it** (10_pose `gulWrackPose`, after gulWavePose's pins): arms over her head forced together and straight up the tube
  (at her sides they are crushed flat, as bold); legs pressed together; her trunk flexed by the ring on her chest and arched by it on her
  hips (`WRP_FLEX`), writhing a little to the side; a ~3.5 Hz shudder (`WRP_SHUD` 0.018 rad, phase wandering) growing with the pressure; the face
  strained (eyes screwed shut, teeth set, fear). Pinned, her own struggle (gulStruggle) drops to 0.3 (bold GST_MIN 0.45).
* tools: `wrack_check.js` (ring speed over her, radius spread and hug under the ring's peak, her squash peak, the lab's jitter p95);
  `window.__gsq` (12a6). The lab (tools/lab/gut_lab.html) has a "Wrack (user's pick)" button on the Gullet tab and a "Ring force" slider.

- Round 18, third pass (parent's round-3 notes):
  - "Hide controls" in the header (or H) hides the panel, views, readout and transport.
  - Presets are named buttons above the pickers. User picks have an accent border.
    - Sphincter "Slam (user's pick)": a purse-string that slams shut fast and hard, with a jolt through her and one or two heavy, damped wobbles (3-5 Hz, about 0.5 s). It then lets up only partly.
      - New sliders: "Slam speed" (how fast it shuts) and "Release amount" (1 = opens fully; 0.3 = backs off about 30% and never springs open). The floor is set in lip-opening space, so the squash drops from about 28% to 19% rather than to 0.
    - Gullet "Wrack (user's pick)": one long, soft rolling ring.
      - New slider "Ring force: she gives / the wall gives": at 0 the ring keeps its round tight bore and her squash (uniform per height) makes up the rest. Her arms are pinned overhead, legs together and torso flexing.
    - Also "Acid slide" (gullet) and "Acid sprayers" (stomach).
  - New types, each with a one-line description:
    - Sphincter "Ratchet": the rim grips her, hauls her down a notch, eases off a little and grips again, five times, never letting go.
    - Sphincter "Valve flap": a hinged lid of muscle that slams down. Its angle stops at her contact, and a dent pass keeps it out of her; she braces against it. The flap's own vertices give the readout.
    - Gullet "Corkscrew": a helical ring, wrung around her in whole turns per loop.
    - Gullet "Double ring": a pair pinching from her ends toward her middle.
    - Gullet "Inchworm": the tube grips behind her head and shoulders, hauls her a stride, then lets go and grips again.
    - Stomach "Slow kneading": travelling lumps.
    - Stomach "Full-chamber clench": the whole wall closing on her at once.
    - Stomach "Tumble drum": the chamber rolls her in whole turns in the rising acid.
  - "Acid sprayers" (gullet and stomach), redone after the user's direction (tentacles, mouths, nozzles, nodules, nothing symmetrical):
    - Kinds:
      - Nozzle: a fleshy stalk with a puckered tip that swivels toward her and sprays arcs.
      - Nodule: a fat, low lump with a pore that spits short.
      - Tentacle: a long, writhing feeler whose tip drools ropy strands every cycle and spits an arc on some cycles.
      - Mouth: a thick stalk with a lopsided, pursed, toothless lip. A slow swell climbs the stalk, then it gushes a thick stream that fans as it lands.
    - The stomach has 4 tentacles, 2 or 3 mouths, and "Sprayer count" nozzles and nodules. The gullet has nozzles and nodules only (the water slide).
    - Layout and tempo are seeded and uneven (`sprLayout`): clustered placement, random sizes, per-emitter rates, one lazy emitter and one over-eager one. Every emitter fires a whole number of times per loop, so the loop is seamless and the scrubber works.
    - Aiming (`aimPoint`) picks her head, shoulders and arms, her upper back (only when it faces the emitter) or her shins. It never picks her chest, hips or groin.
    - Wet patches are masked off her chest, belly, hips, thighs and tail root (`WET_OFF`). Fluids stay environmental: no damage and no marks there.
    - Streams, drool ropes and sheets are connected tubes, never particles. A rope stretches down until it lands on her or the floor, beaded at its end, and thins away rather than breaking off.
    - Wet trails run down the wall and her, with ambient drips on the walls. Thin steam ribbons curl up off the acid.
    - Stomach "coat (how slick she is)" readout: pulses that have landed so far this loop add to it, so it builds before the pool covers her. Her material gets a uniform wet olive sheen from it (lower roughness, tint).
    - In the gullet, the sprayed stretch is a water slide: she slides faster through it (the warp is tied to spray strength x slipperiness).
    - Sliders: count, strength, rate and aim.
    - Fixed: the stomach's "acid over her" used the wrong sign for height (local +x is up).
  - Flesh: one `MeshPhysicalMaterial` (clearcoat wet sheen, warm emissive, a grazing-light warmth patch) on every wall, with darker folds.
  - Sound ("Sound: off" in the header): WebAudio only, off until pressed. A low rumble follows how hard the wall works, with a soft wet squelch at clench onsets and a hiss while sprayers run.
  - "Compare" splits the view: the left half shows the current type and the right half the one picked under "Compare with".
    - The right half is updated and drawn first, then the left, so the readout stays the left's. Shake is not measured in this mode.
    - Sphincter design meshes are cached per type so both halves can be drawn every frame.
  - `gut_lab_run.js` also sweeps the new types and presets and turns the sprayers on before testing their sliders. It writes `docs/img/r18/gut_lab_r3.png` (each new type, the two user presets and the sprayers).

## Round 18 r6 (session "gul18"): peristalsis ("Gullet: peri", the new default)
localStorage `snaptrap-bold-gul` = "peri" (default, also any unknown value) | "wrack" (exactly v40.13) | "bold" | "classic". 12a5: `GUL_PERI`;
`GUL_WRACK` is true under peri too (it shares the round bore, the 12a6 fit, the proxy pads and the X-ray caps); everything that differs is under
`GUL_PERI`. Button and setup row cycle peri -> wrack -> bold -> classic. Tools: env `SNAPTRAP_BOLDGUL=peri|wrack|bold|classic`. Investigation,
measures, self-review: `docs/r18_peri.md`.
* **Waves in the tube** (12a5 `gulwPeri`): one at a time, crossing her hips at 10_pose `PERI_TC` (T_SHOVE+0.45, then +4.5 s +hash, clamped
  into the valve/duct and the folds, and T_CARDIA+1.7); each moves with her travel smoothed over ±0.3 s (`periMs`) plus 0.33 m/s overtaking
  her (`periRel`, faster once >2 s off her), born above her head, gone past her feet; half-width `PERI_W` 0.32 m. Off by `periOn` (the choke,
  the sphincter) and the slam. No grip sleeve: between waves a 5% drape (12a6 `GSQ_PDRAPE`).
* **Crush** (12a6 `GSQ_IN` 0.5): her drawn body squashed uniformly across each cross-section, ~50% under a wave. 12a `gulPass`: off her, the
  wave's waist closes the lumen to a few cm; over her, the round row closes onto her squashed outline (12a6 `gsqOutline` + `PERI_PAD`), with her
  capsules' floor capped there (`mrCap`). Relaxed it rests on her widest point. The spring-back: `WR_SPR` 0.35 with ripples (`WR_RIP`, `WR_RIPW`).
* **Her** (10_pose `periPinQ`, ±0.24 s averaged; the choke's and slam's holds at t): arms (`a`), legs (`l`), tail (`tl`) pinned and her root
  drawn onto the axis (`c`, 10a `gripCentre`, with a soft nearest axis point) only under a wave; her kicks, arms and flinch and gulSq's grip follow them, not
  the pump clock; pump beats ease in over 0.15 s. Travel (`herMPeri`): PCHIP through herM's anchors, plus a forward surge (≤0.15 m) as each
  wave passes her hips, never backward; every anchor and mark kept. `periHoldSq`: the choke's squash lets go over 0.85 s.
* **Sound** (03_audio `periCueT`): the ring cues and the muscle groans (17_game INT_CUES) at each wave's landing on her head, her hips, leaving her.
* **Camera**: 14_camera `gwShotTime` = PERI_TC[3] - 1.55 (43.05, as wrack). tools/motion_sheets `--cams gsec`: a locked side section of the gullet.

## Round 18 (session "sph18"): "Grip: slam", the user's pick of the purse-string (default; "new" = v40.1's purse, "classic" = round 8)
The user: "I like the purse string one, it should move her through slowly, and really slam into her each time, only letting up slowly and
slightly, low slipperiness but low-medium firmness. she should slip into it slowly." `localStorage snaptrap-sph17`: `slam` (default, any
other value) / `new` (v40.1's purse-string, pixel-identical) / `classic`; the "Grip" button cycles them. 07d `SPH_MODE`, `SPH_SLAM`,
`SPH_SLAM_SQ` (the squash through 12a6 when gulwave and gulsquash are on). No T_ anchor, mark, camera or film length changed.
- THE CLENCH (10_pose `SPS`, pure in t): one per mark of THR_MK (the throat's first THR_N - 1: its last mark is the let-go) / CHEW_MK.
  `spsL0(r, t)` the closure: in over `rise` 0.05 s accelerating into the blow (u^2), held `hold`, then let up slowly and slightly,
  1 - rel (1 - exp(-(s - hold) / tau)) (rel 0.4, tau 0.35: ~27-31% back off by the next clench, never open), minus the quiver
  `qa` x `spsQ` (4 Hz, damped over 0.14 s, eased in over 0.035 s so its speed does not step). `chewAt` returns env x spsL0 in slam
  (the walls' opening, the strands, CW.bite read it); `psGrip` is max(that, PS_SNUG env); the grip's peel round the ring is 0.05 s.
- HER TRAVEL: `THR_SLIP` one slow 2 s sink of THR_DROP 0.22 m (was 1 s, 0.36 m in three slides); THR_D / CHEW_D: the same totals (0.68 m
  through the throat's hold, 0.97 m through the cardia) spread a little on every clench, no slip-backs; `spsAdv` per clench: dragged on by
  the blow (1 - (1 - u)^3 (1 + 3u) over 0.9 of the clench), the cardia's first two with a slow slip under it (her feet going in). The
  throat's last step (the lurch out, 24.85-25.35) and the squeeze keep ssWarp. While a sphincter has her the gullet rings' push
  (gulPush) is faded out (it slid her back 4 cm between clenches).
- THE SQUASH (12a6): `gsqAt` adds a ring per sphincter (centre the ring, tangent its axis, no curvature, half-width GSQ_SPHW 0.16 m,
  depth `spsSq` = SPS.sq 0.7 x the closure through a +-0.05 s triangular window: ~24% of her radius at the blow, ~17% between), flag
  P.w = 1: not gated to the gullet's middle, no spring-back, and only within GSQ_SPHR 0.32 m of its axis (faded out by 0.51 m: in the
  stomach her sprawled legs were pushed out through the gullet wall by its bulge, 50.85). So her whole cross-section is squeezed by one factor per height (body,
  clothes, gear; both model sets; proxy capsules via gsqCaps, so the rim and walls lay on the squeezed shape). sqS / sqP off in slam.
- THE BLOW THROUGH HER (`spsPose`, after gulStruggle): head down, curl, squint, breath out on `spsHit` (exp 0.12 s); arms whip on
  `spsWhip` (3.2 Hz, damped 0.16 s); legs too at the throat (below the ring), only a quarter at the cardia (her legs are IN that ring).
  The squash fades out over T_SQUEEZE - 1.0 .. - 0.45 at the throat (`spsEnv`: it jumped the wrap 88 points at the let-go).
  Her pose's bite terms read `chewPose` (env x (0.3 + 0.7 hit)): she flinches on the blow and settles.
- THE RIM (07d psUpdate): the quiver also shudders the muscle mass, PS_QY 1.8 cm along the tube and PS_QR 1.2 cm in/out.
- CAMERA (14_camera): only the unlocked "Dragged down (one take)" dive point is raised 0.2 m in slam (-2.14, was -2.34): she sinks
  slower, so the lens came within 8 cm of her. No QA-locked shot changed.
- Tools: `tools/slam_measure.js` (closure peak rate, release fraction per clench, her travel per clench, the rim's lip, rim jitter with the
  lens's iris excluded, `--grip`, `--only`, `--set sq=0`); `still_ab.js --lsa/--lsb k=v` (localStorage per page). (The gut lab's
  "Slam" preset is lab18's; sph18's lab edits were dropped in the merge with v40.3.) Run setup (17z) row: slam / new / classic.

### Round 18b (sph18, second pass): the cardia's exit, seen from inside the stomach (slam only), and two shared fixes
The user: "view the second sphincter from inside the stomach, it's still not great when she pops through, and I want her to slide out of
it covered in the saliva/mucus, slowly. with just her butt stuck out at first for a few seconds as she tries to wiggle free so it appears she
may get out!" / "don't replace existing shots, but yeah I don't want you to make it fully center on her butt." / "You can absolutely add
shots and extend stuff."
- TIMELINE (01_core): `EXIT_X` = 3.0 s under slam, 0 under new / classic (they are unchanged). `T_EXIT` = T_FALL - EXIT_X (the old drop,
  50.95); T_FALL = 39.1 + LAB_X + CHEW_X + EXIT_X (53.95 under slam); GUT_X carries EXIT_X, so every stomach anchor, tsto(), the end and the
  run's length move +3.0 s. CAR_SLIP, CHEW_P and cardPumpT keep reading T_EXIT (the chew is where it was).
- THE EXIT (10_pose, pure in t): CHEW_D slam reaches her waist by mark 6 (~49.75). `SPS_CAR_MK` adds three clenches after the chew
  (T_EXIT - 0.2, T_EXIT + 0.5, T_SLIDE). `spsExitU` (her hips along the ring's axis via sphAlign): the hope beat (T_EXIT - 0.12 .. + 0.6:
  she hauls back EXIT_HOPE 7 cm, elbows heaving, head up, `spsHope`), then the next slam drags her EXIT_DRAG 11 cm on. `spsRelax` opens
  the ring 55% from T_SLIDE (= T_FALL - 2.0). `spsSlide` (after spsPose): from her pose at T_SLIDE (slideStart, once) her hips sink
  EXIT_SINK 0.66 m straight down in three little catches (smootherstep of v - 0.75 sin(6 pi v) / 6 pi) while her body lies from her hips
  up through the lip (CAR_PIV up the tube), turning upright as she comes out; at T_FALL she hangs under the ring, her head at the lip, and
  fallStart / the drop take her on from there (no pop). `spsPose`: kicks and a tail lash while stuck; arms trailing, legs hanging sliding.
- MUCUS: 16d her wet coat full from T_EXIT - 0.2 (film and glints x1.5) until after the splash. 12b set `cardiaEx` (cardia rope group):
  11 ropes from the lip's stomach face onto her (`pure.type "ex"`: her capsule `part` at `u`, on the side facing the lip), each laid
  fresh at the lip till it is born (`tb`: hips and thighs while she is stuck, chest and arms as she slides), then drawn out and snapping one
  by one (51.0 .. 54.3); the broken halves hang off the lip after the drop. Only built under slam (every other strand's index is as it was).
- THE RING FROM INSIDE (12a light): gutLight2 (the acid's sickly up-light) under the cardia's lip from T_EXIT - 0.3, sinking back to the
  acid over the drop, so the pleated ring reads from the floor. The drop's tape tear (16b) and dread zoom punch (16c) at T_FALL are off
  under slam (they read as a glitch frame after the slow slide); new / classic keep them.
- SHOTS (14_camera, slam only; all in STORY_NEW: "clear" staging keeps only those and ESSENTIAL). sph18b rule (review of the first
  cut, which looked up from under her hips while she hung, legs apart): every shot of the stuck beat, the slide and the drop is from her
  SIDE or a three-quarter on her face, the lens at her chest's height or above, never under her pelvis looking up; the ring and her whole
  body in frame. With the X-ray, sections: the lens out in the earth, a plane cut (mode 2) through the ring 0.25 m down, normal `side`,
  along `away` (len 1.5, rad 1.25), so the ring is seen gripping her waist, her upper body straining up the tube, her legs in the chamber.
  "The ring on her waist (section)" T_SPHINCTER + 3.6 (takes the second half of "From below: the bulbs", which keeps 49.0-50.0 and
  hides the neck's flat underside sooner), "She might get out (her face)" T_EXIT + 0.02 (three-quarter, ahead of her face at its
  height), "The second mouth (section, wide)" T_EXIT + 0.85, "Sliding out (her face)" T_SLIDE + 0.45, "It lets her go (wide)" T_SLIDE
  + 1.15 (profile at 1.25 m up: the ring above, her whole body hanging). Without the X-ray: up the tube on her (tubeShot). "The drop"
  under slam: T_FALL + 0.28, the lens 1.08 m out to the side and 0.45 m up (from above her hips, tilting down with her), aimed at her
  chest. The exit's shots are NO_HOLD and SW_NOPRE (no X-ray pre-roll or hold among them; they keep their own times). No existing shot
  replaced. `cutLocked` reads a shot after T_EXIT at s[1] - EXIT_X, so the QA-locked 48.9-51.0 / 51.2 / 53.9 shots keep their lock on the
  shifted timeline. Checked per frame at 60 Hz (48.5-56): the lens is at or above her pelvis in every shot from 50.0; only the kept
  "From below: the bulbs" (49.0-50.0) looks up.
- HER LEGS (slam only): `spsLegs` (10_pose, after spsSlide, T_SPHINCTER - 0.5 .. T_FALL + 0.4): the two hips' pitch kept within LEG_SPL
  0.42 rad of each other and the knees' bend within KNEE_SPL 0.45 (softly, tanh): kicks fore and aft, no wide split (feet <= ~0.5 m
  apart, was 0.83). 11b herContain: `KN_SWING` is off from T_EXIT - 1.5 (was T_FALL - 1.5: under slam the knee's swing came back on
  through the chew); `LEG_SWING` turns the hip's and foot's swings off through the chew and the exit (her legs come through the ring at its
  height, 0.55 m outside the passage gutDepth models; the swings could not bring them in, and one frame in a while found a big one: the
  left leg popped 0.6-0.8 m up for a frame at 49.57).
- TENTACLES (12c, slam only in effect): their sway and pulses run on `t - EXIT_X` (the stomach's own clock): under slam the same draw as
  "new", 3 s on (a fresh draw put B 17.5 mm through the wall for a step at 66.85). Identical under new / classic (EXIT_X 0).
- THE CARDIA'S FIRST SLAM (46.72-46.95): `SPS.riseCar` 0.09 s for the cardia (`spsRise`; the throat keeps SPS.rise 0.05): the close over ~5 frames, still accelerating into the blow.
- SHARED FIX (every grip): `stoNeckUnfold` (12a, after the stomach's flesh, while she is at the cardia): the neck's columns under the tube
  folded back up to ~150 deg where they land on the dome (cols 15-21 of 65, rows 5-7, 49-50 s): eased toward their neighbours' midpoint
  (STO_UNF: past 40 deg, 6 passes), then out of her. Now <= ~57 deg. (The flat look of the neck from the locked "From below" lens is the
  neck's elbow seen nearly edge-on plus the dome's first rows stretched round the opening; not fixed here.)
- sph18d (slam only unless said): EXIT_X 3.0 -> 4.0. The extra second (`EXIT_PAD`, 10_pose; `T_HOPE` = T_EXIT + EXIT_PAD) is "The ring on
  her waist (section)", now from T_EXIT + 0.15 (it was at T_SPHINCTER + 3.6 and cut the QA-locked "From below: the bulbs" to 1.0 s): the
  bulbs run 48.90-51.10 as under new; her haul ("She might get out") and the next slam wait EXIT_PAD; everything up to T_EXIT is as it was.
  "The drop" (the 51.2 lock) starts at T_FALL + 0.15 again, its full 0.52 -> 0.65 s, as under new. Its slam lens moved to her front and
  above (side -0.5, away -0.9, up 0.5 - 0.1 sm): from the old side lens (side 1.08, away -0.6) she hangs and falls with her back to it, her
  hips filling the frame (and its first 0.08 s were 1-7 cm under her pelvis, looking up). The 53.9 lock and every later shot: +4.0, lengths
  as under new. Cut list (slam): bulbs 48.90, the ring on her waist 51.10, she might get out 51.98, the second mouth 52.82, sliding out 53.42,
  it lets her go 54.10, the drop 55.10, wide 55.75, ... the ring rolls over her 57.85.
  THE CHAMBER'S CLOCK (10b, 12a): her struggle's noise in the stomach (10b `tS(t)`: every afbm / sin of t) and the chamber's roll and rugae
  ripple (12a) run on t - EXIT_X, as the tentacles' drive already did (12c tq): with EXIT_X 4 the scene-clock draws put tentacle L2 44 mm
  and B 25 mm through the wall (65.4, 67.9). New / classic: EXIT_X 0, unchanged. Timings stay on t.
  clip_check false positive (slam, 55.2, one sample): her tail tip (t2; ps1 a finger) 1.4 m past the gullet's end, inside the chamber,
  read against the far loop of the gullet beyond the chamber's wall (the end's neck-passage excuse reaches 0.4 m; the chamber's parity
  from its centre crossed a fold). A side view with the chamber hidden shows no tube near her.
  THE ACID IN THE SECTIONS (12d2): 12d1 tints the pool lime (`GLM.poolC`) and only the bold acid shader made it murky, from T_FALL - 0.6; the
  exit's sections look down on it 4 s before that. The acid shader now has its own weight `uBSkA` = max(uBSk, slam: from T_EXIT - 0.6), the
  chamber's look still keyed to the drop.
  THE SKY IN THE SECTIONS (15b, every grip): the X-ray earth backdrop (a 14 m sphere round the lens, drawn first) wrote no depth, so from an
  underground lens the pit floor, the hills and the night sky beyond it drew through the cut (a purple band, top right of the exit's sections).
  Fixed on dev by acid18c the same way (the backdrop always writes depth); after merging dev (v40.6) that fix is the one kept.
- THE NECK UNDER THE RING (sph18c, every grip; 12a `stoNeckShape`, end of stoNeckCurve). Why it looked wrong from below: the gullet comes in
  sideways, so the ring stands near upright (normal along `away`, radius 0.31) with its lowest point level with the dome row the neck is
  sewn to (49.6: 0.94 vs 0.95 m over STO). The neck's underside therefore ran flat and level from the ring's bottom to the dome, a slab the
  locked "From below" lens saw face on, with the ring edge on beside it. Now (rows 1 .. iC-1; the ring's row and the dome's row untouched)
  the underside sags into a round lip (STO_NK.sag 0.15 m, weighted by how near the ring's bottom a column starts, ^1.4, and sin(pi i/iC)^0.8
  along it), and the whole neck takes 11 shallow pleats (2.5 cm along its normal) running into the ring. The lip lifts out of her way as
  she drops through it (T_FALL - 0.35 .. - 0.05; under new it lay across her spine at 51.2, -394 mm), pleats and all, and stays up:
  after the drop the neck is the v40.3 one (sagging back, or the pleats alone, put tentacle B 33-52 mm through the wall at 66.7). `stoNeckUnfold` is kept (it only acts past 40 deg). Tried and dropped: an elbow turning the neck down
  into a level mouth under the ring (`STO_NK.mouth`, off): from below it read as a real downward mouth, but her legs leave the ring
  sideways at its height and went through the elbow's wall (49.9). Still there: the ring seen edge on from the locked lens (geometry: her
  path runs along its axis), and the dark far side of the neck. Before / after: docs/img/r18/sph_neck_before_after.png (graded, her in)
  and sph_neck_shape_before_after.png (her hidden, brightened).
- Tools: motion_sheets env `SNAPTRAP_LS=key=value,...` (any toggles) and `--frames DIR` (every shot frame in order, for a clip: ffmpeg
  -framerate 30 -i DIR/%05d.png); clip_check env `SNAPTRAP_LS`, and its gullet check lets off points within 0.6 m of STO (her knees hang
  1.1 m under the cardia as she slides out: inside the stomach, not out of the gullet). Sheets: docs/img/r18/sph_exit_{slam,new,v403}_directed_*.png;
  the 30 fps clip docs/img/r18/sph_exit.mp4 (48.5-56, slam, directed).
- THE CARDIA FROM BELOW, round 7 (sph18, slam only; docs/r18_cardia.md). The ring sits 74 deg off the locked lens, so it is seen edge on.
  The neck's lens side ran back over the gullet 0.2-0.3 m off it (dome row behind the ring's plane): a balloon lobe ending in a straight cut.
  Its rows were dark (no rugae, stretch-darkened): the "black ragged mass". Now: 07d `psPout` pouts the rim's chamber half into a rolled,
  gathered lip (PS_PO) keyed to spsEnv/spsHit "car"; 12a `stoNeckWrap` drapes the neck over the tube's end (e -> e sm(e0, e1, e) off the
  tube); sag x0.25 and 9 gathers at the ring (STO_NK.gn/ga/gs); the neck lit as its gathers, not stretch-darkened (STO_NK.kd/k0/k1).
  Round 7b: the flaps were the gullet's flared tail through the wrapped neck (now wrapped to the tube's own extent per direction, pushed
  out of the flare, faded in at its ends: STO_NK.wf) and the lip's crest edge on (PS_PO.d 0.13 -> 0.08). Still there: a softened edge at
  the ring (the lens), a weak clench from the lens. ON under slam (user's choice): the bulbs lens tilted to 45 deg off the
  ring's axis (14 CLENS_DEF / clensTilt; localStorage "snaptrap-cardialens" deg or "off"), and an added 1.75 s shot after it (01 CSHOT_X,
  folded into EXIT_X, so the film is that much longer; 10 CSHOT_MK clenches in the pause; 14 "The lip on her waist (from the side)": the
  exit's section three-quarter from her torso's side, the rims drawn whole through the cut: 15b uXOff, bulbMat.userData.xrOff, x.whole;
  localStorage "snaptrap-cardiashot" s or "off"). "new"/classic pixel-identical.
Round 18 final (gul18): her head is never squashed below 0.8 in the ring fit (12a6 GSQ_KHEAD). The fit table bins that cover her head cluster (BP.cl 1, plus 0.12 m on each side, softened over one bin) get a floor of 0.8 instead of GSQ_KMIN 0.55, so she is crushed but never cartoon-flat in close shots. It is still one factor per height. Her joint jitter p95 went from 7.70 to 5.03 mm/frame, the squash peak is still 45%, and wave max went from 176 to 137. tools/lab/gut_lab.html is back at the dev head; lab18 owns it and the "Wrack" preset.

Round 18 r2 (gul18 follow-up)
- Her jumps (28.56 and 29.21 s, up to 233 mm in a frame) are fixed. A wrack ring whose depth faded below 1e-3 was dropped from the squash list (12a6 gsqAt) with its whole fit, so the squash on her trunk vanished in one frame and herContain's push jumped 50+ mm. Now the fit fades with the ring's depth (sm(0.001, GSQ_FDF 0.15, d), JS and GLSL). Also, under wrack only (11b herContain) the push's direction blends toward the depth²-weighted mean of every penetrating point's normal, so it no longer flips when the deepest point changes. The blend ramps in after T_IN and out between T_CARDIA and T_SPHINCTER - 0.8, so bold, classic and the stomach's shots are unchanged. Her spine/head jitter p95 is 3.49 mm/frame (bold 4.73), p99 9.9.
- Lens fill: "Forced through (her face)" under wrack has its own reach (14 TUBE_REACH_WR, 1.24 m). Her overhead arms reach 1.11 m up the tube, and the lens sat 0.2 m past her hands. "Clawing back up" is clean after the jitter fix.
- The gullet's cut rim in the X-ray views (wrack only, 15b): the Bayer-dithered 5 cm window edge on the tight ring's grazing flanks read as a comb of red teeth. gutMat (and the GPU wall) take a hard edge (xrHook(mat, hard)). The gullet's cap has its own material (xrCapMatW): both sides of the shell, a solid band of cut flesh with smooth shading and a low-frequency mottle, no fine fibre. The other materials and the bold/classic shader strings are unchanged.
- The acid nozzles, "water slide" (15d_gul_spray.js, toggle snaptrap-gulspray, default on, wrack only; it is also a row in 17z SETUP_LIST): seven small lopsided nodules with tilted nozzles on wall vertices (GSP_LIST). Ten squirts, at the ring's crossings while she is near (scanned once from gulSqueezeAt and herM). Each squirt comes as the ring arrives: one connected 8 mm tube from the nozzle's tip toward her body proxy, sagging, with bulges riding down it. Its tail lets go before the wall clamps. The streams are not X-ray cut, but they hide while their nozzle is cut away (gspCut, the JS twin of xrCut). Off: nothing is built.
- tools/page_eval.js takes --ls "key=value;key=value" for any reload setting. It used to ignore SNAPTRAP_BOLDGUL, so an earlier "same under bold" probe had run wrack twice.

Round 18 r3 (gul18: the gullet acid, bolder; the fluid look matched to acid18's stomach acid, 12dz)
- 15d's stream is now 15-20 mm thick, with glugs riding down it (a 9 cm slug train pulsing with the squeeze), an oval section that wobbles and twists, a fat ragged front and a sagging arc; the tail necks into beads on a thinning thread as it lets go. Murky olive-brown (measured hue ~36 deg in the film's grade, RGB ~115/89/55). Its highlight and diffuse are kept olive-brown under any light (GSP_GLINT, as acid18's SPR_GLINT), and it has a dim olive rim glow so its full width reads against the dark red wall. ps1: Lambert with acid18's light soft-clip.
- Drops (instanced, GSP_DN): peeled off its edges at the glugs, off its front as it shoots out, a crown thrown up where it hits her, and the tail's last beads. Each flies a ballistic arc and dies on her (bodySD), at the wall (the tube's radius at its nozzle) or within 0.6 s; none hangs. Splash: short drooping petals where it lands, a bigger one as it arrives and a smaller one on each of 3 glugs. Runs: 3 thin glossy rivulets per squirt creep down round the part it hit (re-hugged to that capsule's skin each step), beaded at their heads, over 2.6 s.
- Each squirt lands on a fixed part of her (GSP_PART, in gspEvents' order, never her head), chosen from a probe as 0.2-0.45 m from its nozzle. The nearest parts were 5-15 cm away and gave a dab no one could see; squirt #8 has nothing in reach and does not fire. The landing point rides on her.
- New shot, "The nozzle (it spits)" (14 gspShots + 15d gspShotLens; storyboard "tight" cut and spray on only; in STORY_NEW): the last 0.93 s before "Forced through (her face)" (31.15-32.08), taken from the end of "The valve (section)". Nothing is replaced and no anchor moves. A locked-off lens 0.6-0.7 m down the tube from nozzle 3 looks back up past it at her legs coming down at it: it swells and squirts onto her shin, and its tail lets go at the cut to her face.

### Round 18 r4 (gul18): wrack — her arms, legs and tail pinned; the gullet always grips her
- **The grip** (12a5 `gulGripOn`/`gulGripAt`, `WR_GRIP` 0.78, `WR_GSQ` 0.27): from T_SQUEEZE until the rings let go before the cardia the
  whole gullet holds her: the wall over her is a round row (12a gulPass's wrack branch takes `gqE = max(ring, grip)`) at the grip's radius
  GUL_R (1 - WR_C WR_GRIP) ≈ 0.24 m, closed down onto her widest point where she is narrower (`WR_TWMIN`), and as stiff in gulFlesh as under a
  ring (`GULW_GE`). The ring (~45%) is the peak on top: her squash is the deeper of the two (soft-min), not their product.
- **Her squash under the grip** (12a6): three overlapping grip slots along her (`P.w` -2/-1/-3, `gulGripSlotW` cos² windows that sum to 1),
  each with the tube's own centre, tangent and curvature (one straight slot was 0.3 m off the coil's bend at her feet), each with its share of
  her fit into the round bore. ~27% squash along her, uniform. `GULW_MAXR` is 7 under wrack (4 otherwise). Her proxy capsules under the squash
  keep their end caps' reach as a longer axis with the thin radius (`gsqCapR`, `_gsXA/_gsXB`), not as a radius as fat as before the squash.
- **The pin** (10_pose `gulGripPin`, after gulStruggle): arms straight down her sides, legs straight and together, tail flat along the backs
  of her legs (11_apply_pose damps its wag and sway under `gulPinOn`); 12% of her struggle and the shudder left in. 10a armFit no longer folds
  her elbows up to her chest while she is pinned. The row's bore is her pinned outline, so it never widens for an outstretched limb.
- Measures (tools/wrack_check.js, 30 fps, 25.6–42.9): ring rows' spread median 0.0% / p90 1.7% outside the side chamber and the duct
  (31.9–36.9 s, their sacs bulge by design; 72% with them); the grip's squash 27/27/31% (p10/median/p90); jitter (wall / her) p95 3.2 / 6.0
  mm/frame (v40.7 on the same tool: 6.3 / 9.6). Bold and classic unchanged (num.js: 0 of 93 steps differ vs v40.7).
### sph18e: the slam rims close right down onto her

The user said the throat and cardia rims don't close on her. Measured per frame round each ring, as the gap (to her body proxy) from the rim on each of 160 bearings, nearest row (slam):

| | gap p50 | gap p95 | max (frame median) |
|---|---|---|---|
| throat shut 23.83-24.73, before | 25.9 mm | 39.9 mm | 44.0 mm |
| throat shut, after | 3.8 mm | 7.0 mm | 10.6 mm |
| cardia shut 46.23-51.1, before | 16.4 mm | 26.5 mm | 31.2 mm |
| cardia shut, after | 3.0 mm | 3.8 mm | 5.1 mm |

* Main cause: the column let-out's soft max over the rows (PS_DSM 12 mm, `- DSM ln 2`). With every row of a column on her, as a good wrap has, it overshot by `DSM ln(n/2)`, 10-30 mm, standing the whole rim off her. Under slam, DSM is 4 mm, normalised by the rows counted. A row it leaves short is laid on her by its own soft max, and the guard still walks it out of her.
* Clearances under slam (PS_SL, 07d): PS_MG 6 to 1.5 mm and PS_GAP 30 to 4 mm. It eases between the slams by its squash on her, not by standing off her. PS_SOFT 8 to 4 mm, the pleats' radial swell 16 to 4 mm (the y wobble and the dark valleys stay), PS_CONC 0.35 to 1, and the anti-notch pass once, not 4 times.
* Pose (10_pose spsCompact, slam only): while a ring holds her, the throat forces her raised arms together, straight up the tube against her head. The cardia presses her legs together at the hips (their kick together is kept), closes the knees' split, and lays her tail along her legs.
* Left as it is: the throat's let-go from 24.73 (the rim opens off her on purpose as she is dragged out), and the cardia before its first clench (46.0-46.2). Also the throat's armpit/chest hollow beside her raised arms (p95 per frame up to ~15 mm). And her tail past tail5, which the rim deliberately does not grip (it whips too fast to track), so it can poke through the rim (47.43, one frame).
* "new" and classic are pixel-identical (still_ab 0% at 24.3 / 47.4 / 49 / 50.3).
* The braids are history-dependent: her arms forced in at the throat move where they are 25 s later. Full clip_check detailed: the old braid step at 39.45 is gone, and a new one is at 51.65 (-12.9 mm, one 0.05 s step, in "The ring on her waist (section)"). ps1: clean but for the 55.2 false positive. Not chased; a damping of her flail tried for it moved the ps1 braid through instead (51.65, -3.5 mm).

### Round 18 r5 (gul18): wrack — the grip closes on her all round
- **Drawn onto the centre line** (10a `gripCentre`, after rootFit/liftFit in `pose`): under the pin her root moves by GRIP_CTR (0.9) of the
  mean offset of her trunk, head, knees and ankles (fkTrunk / fkLeg from P) from the gullet's centre line (gulletCurve as a 2 cm polyline,
  searched within GRIP_WIN of herM), eased with gulPinOn: pure in t, no pops (her root's peak acceleration over 24.6–26.4 and 45.4–47.0 is
  unchanged from v40.9: 65.4 / 88.4 m/s², both the film's own moves).
- **The head floor stays on her head** (12a6 gsqFitBuild): only head, muzzle and ears mark the floor's bins (the hair down her back spread it
  onto her shoulders), padded GSQ_HPAD 3 cm (was 12) and GSQ_HSPILL a quarter onto the next bin (was half).
- **No air gap**: under wrack the round row lies on her padded outline (WR_GAPW 0; it was 8 mm on top of the wall's own margin).
- wrack_check's hug and contact now measure to her drawn surface (proxy + 11b's wall pad BP.wp: the tail's fur 4 cm, ears, boots, chest strap).
  On that measure (30 fps, 25.6–42.9): the wall touches her on 76% of the rows across her (v40.9: 52%); vertex hug median 8% under the ring,
  6% along the grip (v40.9: 4% / 0%); her jitter p95 2.7 mm/frame (v40.9 6.0). A round bore still meets her non-round cross-section only at
  her widest (her pinned arms, the tail behind her legs).
#### sph18e (2): the throat hugs her (the user: "it should always completely hug her body when clenched, there's a ton of loose space")

| throat, slam | gap p50 | gap p95 | frame max (median / worst) |
|---|---|---|---|
| shut 23.83-24.73, v40.7 | 25.9 mm | 39.9 mm | 44.0 / 51.5 mm |
| shut, sph18e | 1.8 mm | 2.8 mm | 7.0 / 9.5 mm |
| dragged through 24.73-25.2, v40.7 (it opened off her) | 114.9 mm | 172.4 mm | 191 / 233 mm |
| dragged through, sph18e (it stays on her) | 3.1 mm | 41.0 mm (her hands, last through) | 56 / 104 mm |

Cardia shut 46.23-51.1: 1.7 / 2.0 / 2.7 (worst 26.3, her whipping tail tip) mm, v40.7: 16.4 / 26.5 / 31.2 mm.

* Rows hug her (PS_SL.hug): shut, a row that has her to lie on is laid on her own outline, not on the one let-out the column takes for her widest row. On the dome of her chest the rows above it stood 15-20 mm off her.
* The throat no longer opens off her to let her go (psRel 0 for "thr" under slam). That release was the "ton of loose space" in the one shot that sees the throat rim (24.83-25.10, from below). It stays on her round her head, arms and hands as she is dragged through, and shuts behind her (25.2). Her legs are pressed together while she is in it (spsCompact). Her arms stay pressed in only while the ring holds her: held on longer, the rim stood further off her hands (measured).
* Tried and dropped: closing her outline per ray (it stood the rim off her convex edges: p50 6.5 mm), and depth for rays that miss her (no change).
* clip_check ps1: tentacle B 4.2 mm through the stomach wall for one step at 72.55 (it was 0.2 mm). This depends on the whole run's history, like the braids. Not chased.

#### sph18f: the 51.65 braid kept inside the gullet

Under slam, in continuous play (full clip_check, detailed), a braid swung 12.9 mm through the gullet wall at 51.65, in "The ring on her waist (section)". Braids were kept only inside her proxy's shell, and the shell is not the wall. `braidWall` (11a, slam only) now keeps each braid point inside the gullet wall as the simulation has it this frame, using the ring nearest her head (BRD.gi) ±8 and 12d gulPastWall's ring-and-bearing rule. It moves only a point that would otherwise be through the wall, so no other braid changes. Her flail is not damped.

Full clip_check: detailed and ps1 are both clean except the known 55.2 false positive. The ps1 tentacle step at 72.55 is gone too (3.6 mm clear). "new" stills are pixel-identical, and so are slam's seeked stills: a seek resets the braids.

#### sph18g: insurance on tentacle B's wall clearance (slam only)

tnGuard (12c) draws tentacle B's rings TN_WMB = 4 mm further inside the stomach wall under slam (TN_WM0 + 4 mm, for B's rings only). In ps1, B's ring went 4.2 mm through the wall for one step at 72.55 in the sph18e build. It cleared in sph18f only because the run's history changed. "new" and classic are unchanged, and so is every other tentacle. Full clip_check on both models: tentacles clean, B's closest approach 3.6 mm clear at 72.55.

### Round 18c (acid18): the spewer heads in the film (12dy_spewheads.js, 12dz; "Spewer head" / page button "Spewers")
- **Toggle** `snaptrap-spewhead` (01_core `SPW_HEAD`): `mix` (default) | `everter` | `sphincter` | `split` | `lamprey` | `classic`. Classic
  builds none of it (`SPHD` null; every 12dz branch takes its v40.13 path; SPRAY_X stays 5.0): pixel-identical to v40.13 on both models.
- **12dy** is the concept page's head code (tools/spewer_concepts/src.js: NOISE, FLESH_COLOR, ACID_COLOR, Surf, frames, profile, revolve,
  Rope, HEADS) in one IIFE exporting `SPHD = { mk, frame, hide, U, MATS, acidMat, acidTube, mucusMat, ... }`. Materials are Phong patched
  through `chainShader` (xrHook'd in 12dz), ps1 without the bump and darkened x0.55 (flat light lit the flesh candy pink).
- **Driving a head** (12dz `sphC`): each spewer's gush schedule is mapped onto the head's cycle c (0-2 idle, 2-3.9 wind-up, 3.9-5.1 spew,
  5.1-6 recover). Real gush: wind-up over its own 0.9-1.6 s (hashed per spewer and gush) to tg (c = 3.9: the lips part exactly where the
  classic gush starts), spew for its flow, recover 0.9 s. Fake-out: c 2 -> 2.6 -> 2. Between: idle swing with its own period 3.2-5.6 s and
  phase. The everter's lurches (2-4, their spacing and size) are hashed per spewer (`sp.jerks`). Pure in t.
- **Placing it**: the stalk keeps 12dz's path (uncoil, weave, rear, lunge, peristalsis, the swallow-bulge) with no lip; the head is a group
  at the tip, scaled k = the tip's girth / 0.043 (the concept's neck), unrotated (gravity still down). Under the heads the spewers hang
  1.35x further off her and the everter's reach is capped so its mouth stays >= 0.3 m off her (`sp.maxExt`). Their facing comes from her
  torso (`sprBodyFront`), not her head: her flinch on a hit flung them round 0.2 m in a frame.
- **S4** (`over`, not classic): a short cord from the roof just above and in front of her head (`spwHang`: the roof is ~0.55-0.7 m over her
  head here), its tip turned down onto her head; draws up into the roof while S1 toys with her (T_SPRAY+1.0 .. +4.5) and where the clench
  brings the roof down onto her. Gushes: a fake-out in "It uncoils over her", its own in the added shot (head), one as the acid rises (back).
- **Added shot** "It hangs over her (side)" (14 `sprOverLens`, T_SPRAY+5.5, 1.43 s): SPRAY_X is 6.5 under the heads (5.0 classic), so
  everything from T_CLENCH on is 1.5 s later; no shot is shortened or replaced ("The second spewer (wide)" gains 0.14 s).
- **The fluid** (12dz `spwGushH`): the concept's stream on a ballistic arc solved to land on her part in tf = 0.13-0.24 s; glugs, varicose
  swells, necking into gobbets past ~1/3 of the way, whip, lobed twisting section; a thin ragged front (the gel-capsule blob is gone) with
  drops flung ahead; sputters that fall short; the tail necks into beads. Droplets peel off where it breaks up, a crown of drops where it
  hits her, flat spatter spreading on the pool under her. Material: 12dy's ACID_COLOR (amber edges, bile core, scum, gloss). Under the
  heads the classic sprayers' arcs, runs, drops and splash cones (SPR_MAT, SPR_DRM) use the same material.
- **Detail**: S1 (its close lens) and S4 full concept resolution; S2, S3 x0.55 columns; ps1 x0.42 and 7-column streams.
- **Follow-up (lab18's audit), mix only:** `spwLensClear` (12dz) bends each stalk round the lens: a smooth minimum of 0.3 m plus
  1.6x its radius from `cam.position` (set before sprayFrame, so pure in t in the directed lenses). `SPW_AMBER` (01_core) turns the
  acid bile amber where it read lime: 12d1's acid up-light and pool, 12d2's pool glow, acid rim and bubbles, and 12d's spit-back gush.
