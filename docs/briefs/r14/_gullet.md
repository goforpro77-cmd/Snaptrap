# Round 14: the rolling gullet (shared brief for gul14w "wall" and gul14h "her")

Read docs/briefs/r11/_base.md first (project, content limits, tools, gates, git, reporting), then docs/briefs/r13/_wave.md (the
stomach round this one mirrors: 12a4_sto_wave.js is the model to follow). Base: v35 (branch claude/scene-rebuild-physics-animation-d9fr0t).

## What the user asked for
They wanted round 13's rolling-wave treatment in the **throat and gullet**, not only the stomach:
- "I want her to seem more thoroughly crushed by the peristalsis and also have it look a bit more natural."
- "Currently it looks like two meshes that sit within each other and looks a bit odd on the cross section." The gullet wall (12a/07a)
  and the contact sleeve (12a1_sleeve.js, toggle snaptrap-sleeve) read as two nested tubes in the X-ray section.
- "You also can't do a cross section view of the top of the throat sphincter without it breaking." The live X-ray: press X twice
  for "section" (15b_xray.js xrManual) while she is at or just past the throat sphincter (07d), from the gulp (T_GULP 20.15) for a
  few seconds. Reproduce it first, with screenshots of the live section at 19.5-24 s from the directed camera. Suspects: herM(t)
  near 0 / before the gullet's start (tangent and slab wrong), the funnel and the sphincter lobes (07d) not taking the section
  shader, the slab len/rad not covering the throat, the sleeve drawn there.

## Parts
1. **One continuous wall** from the throat sphincter down to the cardia: the sleeve is folded into the drawn gullet wall, or it sits
   exactly on it, so the X-ray section shows a single flesh wall (lining + outer skin, as the stomach does now). No nested tubes.
2. **Rolling peristaltic rings down the gullet.** A thick muscular ring forms behind her and travels down the tube, clamping onto
   her as it passes (feet first or head first, whichever way she is travelling), moulding round her whole body (shoulders, back,
   arms, legs) so her shape shows pressed into the flesh, then rolling on past. Several in sequence, the wall relaxing between them
   so she is carried down in pulses: held tight, pushed, a gasp of slack, the next ring. They must drive her travel (herM), not just
   decorate it: she moves down when a ring pushes her, and stalls in the slack. Keep herM's anchors (the arrival times) unchanged.
3. **More natural.** Not rigid identical bands: rings vary in strength and speed, the wall has longitudinal mucosal folds that
   bunch and flatten as the ring passes, a slight asymmetry, the lining glistens; the motion eases in and out.
4. **The throat-sphincter cross-section fix** above, in every X-ray mode, for the throat, the gullet and the cardia.

## Hard rules
- **Film length and every T_ anchor unchanged** in both paces. Pure in t, so seeking works.
- **The QA-locked shots are untouched** (camera, framing and timing): 4.3-5.67 "The last camp", 15.6, 17.4, 48.9-51.0, 51.2, 53.9
  "The machete". The user reviews these themselves.
- **A toggle:** localStorage `snaptrap-gulwave` = `waves` (default) | `classic` (exactly v35's gullet), as a "Gullet: waves/classic"
  button next to the existing gullet "wave" button in 00_page, with its handler in 17_game (reload). Keep the existing snaptrap-wave
  modes working under classic.
- **Content limits as always:**
  - Horror, not sexual.
  - Fear and effort expressions only.
  - Tentacles grab only at the wrists, ankles and waist.
  - No camera lingering on any one body part; the squeeze moulds round her body as a whole.
  - No nudity; clothing damage never on the chest, hips or groin.
  - No gore. Fluids are environmental.
- **Gates on both model sets:**
  - seek_test (both paces, both gulwave settings);
  - clip_check, no worse than v35: PS1 0; detailed 3 braid steps + the known 58.7 thumb and 63.2-63.5 tentacle steps; gullet 0 new;
  - gut_check (everything inside);
  - strand_check 19-50;
  - cam_lens directed clear;
  - flash_check 19-50;
  - xray_live_check;
  - before/after consecutive-frame sheets (motion_sheets, 30 fps, --nobark on, at most two renders at a time), including the
    live section;
  - perf: gutAnim no more than +15%.

## The shared interface (gul14w owns it)
In a new chunk `src/12a5_gul_wave.js` (after 12a4, before 12b; gul14w pushes it early, as a stub if needed):
```js
const GULWAVE = (() => { try { return localStorage.getItem("snaptrap-gulwave") !== "classic"; } catch (e) { return true; } })();
function gulWave(t)          // shared object: { rings: [{ m, width, depth }], slack }   m = arc length along the gullet (as herM), depth 0..1
function gulSqueezeAt(t, m)  // 0 (rest) .. 1 (ring closed onto her) at arc length m
function gulPush(t)          // her travel offset from the ring (added to herM by gul14h's code, 0 under classic)
```
- **gul14w ("wall"):**
  - the one-wall merge (sleeve into the wall);
  - the ring timeline;
  - the wall closing onto her proxy plus a small margin, never through her (as stoWaveApply does in 12a4);
  - mucosal folds and natural variation;
  - the X-ray section fix;
  - audio cues;
  - strands and fluids that follow the rings.
- **gul14h ("her"):**
  - her pose under the rings (10a_layer / 10_pose in the gullet): pinned and compressed as a ring passes, arms forced to her sides
    or overhead, legs pressed together and bent, struggling in the slack;
  - her travel pulses (gulPush into herM);
  - her face (fear, effort, held breath);
  - the camera in the gullet shots (not the locked ones): the X-ray section aligned with the tube so a ring is seen rolling over her.
  - Until gul14w's interface lands, build against a stub with the same signature.

## Coordination
Both sessions branch from v35:
- gul14w works on claude/r14-wall;
- gul14h works on claude/r14-her and merges claude/r14-wall when gul14w says the interface is pushed.

Report to the parent ("@parent"): gul14w when the interface is pushed (within ~45 min), each session at its midpoint (with one sheet
path) and at its final. Do not change the stomach (12a4) beyond what the merge needs.
