# Round 13: the rolling stomach (shared brief for sto13w "wall" and sto13h "her")

Read docs/briefs/r11/_base.md first (project, content limits, tools, gates, git, reporting). Base: v34.4 (branch
claude/scene-rebuild-physics-animation-d9fr0t).

## What the user asked for
"It needs to be like a rolling wave that squishes the fuck out of her." They also noticed that the stomach reads as **two independent
sleeves** (see 12a2_sto_sleeve / 12a3_sto_rings and the stomach wall: the X-ray section shows two shells), and that the clench
mostly lands on **one part of her body**. They approved all four parts:

1. **Rolling ring waves (the core).** A thick, tight muscular ring forms at the cardia end and travels the length of the stomach
   to the far (pyloric) end. As it reaches her it clamps down onto her body, feet first, then legs, hips, chest and head, and
   rolls on past, moulding round her so her shape shows pressed into the flesh. Two or three rings in sequence, each tighter.
2. **Crush against the closed exit, then the spit-back.** A ring drives her into the far end, which is clamped shut. She is
   compressed into a ball (knees to chest, arms pinned) with nowhere to go. Then the pressure blasts her back through the ring in
   a gush of acid (retropulsion), and the next ring is already coming.
3. **Churning roll.** Between waves, the wall's folds grind and turn, rolling her over: disorienting filler.
4. **Whole-chamber clamp as the finale.** After the waves, the wall collapses onto her from every side at once and holds. Her
   head goes under the acid in it (T_SUB).

## Hard rules
- **Film length and every T_ anchor stay unchanged** in both paces. Beats are keyed with tsto(T_X, d) or the T_ constants.
  Pure in t: seek-safe.
- **One continuous stomach wall:** a single surface from the cardia neck to the floor. Nothing reads as two shells in the
  X-ray section. If the "sleeve" layer is needed for collision, it must sit exactly on the drawn wall or be folded into it.
- **A toggle:** localStorage `snaptrap-stowave` = `waves` (default) | `classic` (exactly v34.4's stomach), with a
  "Stomach: waves/classic" button after "Stomach pace" in 00_page and its handler in 17_game (reload).
- **Content limits as always:**
  - Horror, not sexual.
  - Fear and effort expressions only.
  - Tentacles grab only at the wrists, ankles and waist.
  - No camera lingering on her body.
  - No nudity; clothing damage never on the chest, hips or groin.
  - No gore. Acid and fluids are environmental.
  - The squeeze is biomechanical: the wall moulds round her body as a whole (shoulders, back, legs, arms), never framed on
    any one body part.
- Gates on both model sets:
  - seek_test (both paces, both stowave settings);
  - clip_check (no worse than v34.4: detailed 3 braid steps, PS1 0; stomach 0; tentacles 0);
  - gut_check (everything inside);
  - cam_lens directed clear;
  - flash_check 50–70;
  - before/after consecutive-frame sheets (motion_sheets, 30 fps, --nobark on, two renders at a time at most);
  - perf: gutAnim not more than +15%.

## The shared interface (the two sessions build against this; sto13w owns it)
In a new chunk `src/12a4_sto_wave.js` (loaded after 12a3 and before 12b; sto13w writes it first and pushes it early, as a stub if
needed):
```js
const STOWAVE = (() => { try { return localStorage.getItem("snaptrap-stowave") !== "classic"; } catch (e) { return true; } })();
// The stomach's long axis: s = 0 at the cardia neck .. 1 at the far (pyloric) end; stoAxisS(p) maps a world point to s.
function stoAxisS(p) { ... }
// Pure in t. What the wall is doing at time t:
function stoWave(t) {   // returns a shared object (no allocation per call)
  return { rings: [{ s, width, depth }],   // each travelling ring: centre position along the axis, half-width (in s), squeeze 0..1
           exitShut,                       // 0..1 how clamped the far end is
           crush,                          // 0..1 how hard she is being compressed against the closed exit
           retro,                          // 0..1 the spit-back pulse (she is blasted back toward the cardia)
           churn,                          // 0..1 the rolling between waves; churnAngle (rad) the roll so far
           churnAngle,
           clamp };                        // 0..1 the whole-chamber finale clamp
}
// The squeeze at a world point: 0 (rest) .. 1 (wall closed onto her). The wall uses it, and so does her pose: a body part at p is pinned as much as this.
function stoSqueezeAt(t, p) { ... }
```
- **sto13w ("wall")**:
  - the continuous wall and removing the two-shell look;
  - the wave timeline (stoWave);
  - the wall's goal radius from it, moulding round her proxy (the wall closes to her bodySD surface plus a small margin, never
    through her);
  - the exit clamp;
  - acid surges for the spit-back (12d fluids);
  - churn of the folds;
  - the finale clamp;
  - audio cues (03_audio / CUES);
  - X-ray readability of the rings.
- **sto13h ("her")**:
  - her pose reacting to stoWave and stoSqueezeAt in 10b_stomach_pose: bracing against the oncoming ring, folded and pinned as
    it passes, compressed to a ball in the crush, thrown back in the retro, rolled by the churn, gasping in the gaps, held in
    the finale;
  - her root/translation along the axis (pushed toward the exit by each ring, blasted back by the retro);
  - the stomach tentacles (12c) tightening with each wave and following her;
  - her face (fear and effort);
  - the camera (14_camera stomach shots): the X-ray section aligned with the wave axis so the ring is seen rolling over her, a
    close face shot as a ring hits, and a wide for the spit-back;
  - keep the existing T_ beats (pound, stab, clench, flood, rise, sub, still) meaningful.
  - Until sto13w's real stoWave lands, build against a stub with the same signature (write it in your own branch, then take
    sto13w's).

## Timeline suggestion (slow pace; adapt it, but keep the anchors)
- T_SPLASH..T_POUND: settling, a first slow ring rolls over her (a warning).
- T_POUND..T_STAB: rings 2–3, tighter; the pounding hits ride on them.
- T_STAB..T_CLENCH: churn between rings (she rolls).
- T_CLENCH..T_FLOOD: the big ring drives her to the closed exit, then the crush, then the retro spit-back with an acid gush.
- T_FLOOD..T_RISE: another ring, then the chamber clamp builds.
- T_RISE..T_SUB..T_STILL: the finale clamp holds while the acid rises; her head goes under at T_SUB.
- Classic pace: the same beats, compressed by tsto.

## Coordination
Both sessions branch from v34.4:
- sto13w works on claude/r13-wall;
- sto13h works on claude/r13-her and merges claude/r13-wall in when sto13w says its interface is pushed.

sto13w should push the 12a4 interface (even as an early version) within ~45 min and tell the parent session; the parent forwards
it. Each session sends a midpoint (with one sheet path) and a final to the parent ("@parent").
