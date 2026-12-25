# Round 20, end20: the last act with both inserted beats on

Branch `claude/r20-end`, base v40.90. Toggle: localStorage `snaptrap-end20` = "on" (default) | "off" (v40.90 as was); a row in Run setup
("Last act fixes (round 20)", Stomach).

Anchors with both beats on (off = each minus 36.5 s): inserts 76.48 .. 112.98 (pool creature beat 76.48 .. 92.98, everter sequence
92.98 .. 112.98), T_CLENCH 114.75, T_FLOOD 117.35, T_SUB 121.62, T_STILL 124.45, T_BLACK 125.85, T_BONES 126.65, T_AFTER 130.85, card 133.85,
stats 135.85, end 140.25.

## How it was measured

- `tools/end_probe.js` + `tools/end_diff.py`: seek-stepped at film pace, beats on (112 .. 140.25) against beats off (75.5 .. 103.75): the shot,
  the lens, her bones, every number of her pose, the pool, per frame.
- `tools/end_play.js`: the page PLAYS (mode play, sound on, `__st.tick` at 30 fps), not seeks: a clip, her bones per frame, the UI, and every
  sound cue and bed parameter (AU.rec). Run from 108 to the end on and 71.5 to the end off, and 74 .. 114 (the inserts) on both models.

## Diagnosis

1. After the inserts (112.98 on) the film IS the off film, 36.5 s later: every shot cuts at its shifted time, the card, the stats and
   "Replay" come at the right times, the film neither ends early nor runs past its content; her pose matches to a few hundredths of a
   radian from 116 on. The literal-time theory is not the cause after the clench.
2. The faults are in the inserts themselves (the end of the film as the user sees it), in real play and in seeks alike:

| t (s) | fault | cause | state |
|---|---|---|---|
| 99.60-99.73, 100.15-100.33 (ps1); 99.63-99.9, 100.18-100.35 (detailed) | ALL of her jumps 0.54 m up and back, twice, for 6-8 frames each ("It comes at her") | 11b gutDepth: the gullet's axis was carried on past the cardia for ever, out over the chamber's roof. Pinned at the wall under it her head (0.3 m outside the rest chamber) read as nearer that tube than the chamber: the trunk push threw her up into it | FIXED (batch 1) |
| 108.15, 109.45, 110.53 | her whole body jolts in two frames on each spew (chest 17 cm, hands 40 cm a frame): sat back, then hunched with her arms over her face | 12dz evsHitEnv: the curl came in over 0.1 s | FIXED (batch 1): 0.24 s, from 0.05 s before the spew lands |
| 85.6-85.9, 89.75, 107.45-107.48, 109.25, 109.4 | her tail flips between hanging under her and up the wall behind her, 0.6-0.9 m in one frame | herContain's tail swing is two-valued while she is backed against the wall (tailBase 1.1-1.6 drives it into the wall) | open |
| 112.98-114.0 | her eyes: squint 0.85 -> 0 -> 0.93 inside a second as "The everter (close)" starts | the sequence's hand-back: her reaction to the earlier spew has run out over the 36.5 s | open (minor) |

3. Sound, for snd20:
   - The stomach wave ring that straddles the inserts fires its cues in the MIDDLE of them, where nothing is squeezing: `g_ron` at 90.95 and
     `crush` 0.8 at 98.70 (off film: 77.66 and 78.62, i.e. 114.16 and 115.12 on). 17_game:193 and 03_audio:96 take `_swT[i].map(evI)` and then
     lerp between the two mapped ends: a ring whose start is before the insert and whose end is after it gets its middle 18 s into the insert.
     The lerp has to be done on the evK clock and the result mapped with evI.
   - `ramp` (17_game, `sm(T_SPLASH, tsto(T_STILL, -0.4), t)`) is linear in scene time across the 36.5 s: heartRate is 9 bpm lower and
     tension 0.27 lower at the clench than in the off film, catching up by T_STILL.
   - After T_CLENCH every other cue matches the off film to the frame (206 cues compared).

## Batch 1

- `11b_body_proxy.js` gutDepth: once she is wholly in the stomach (T_FALL + 0.5) the carried-on axis closes GD_XT = 0.6 m past the cardia
  (its depth falls off 1:1 past that, no step).
- `12dz_sprayers.js` evsHitEnv: the curl under each spew over 0.24 s (minimal hook in acid18's file).
- `01_core.js` END20; `17z_setup.js` row.

Gates (batch 1): seek_test OK on ps1 and detailed. still_ab, `snaptrap-end20=off` against v40.90, ps1, 15 times 60 .. 131: 0.000% each
(136 differs 6%: the letterbox bars under the end card, a CSS transition on real time; v40.90 against itself differs there too, 1.3%).
clip_check 76 .. 126: her through the wall > 1 mm: 5 steps -> 0 (worst was -89.2 mm at 99.6, now +15.1 mm clear); tentacles 0 and 0.
Real play 74 .. 114 (ps1): frames with a snap (a bone > 12 cm a frame, tail > 30 cm): 34 -> 30 before the spew fix; the whole-body jumps
of 0.53 m (99.6, 99.75, 100.15, 100.35) are gone.

Clips (before | after, film lens, real speed): `docs/img/r20/end/b1_teleport_99-100.8_{ps1,detailed}_before-after.mp4`,
`docs/img/r20/end/b1_spewhit_107.8-110.9_{ps1,detailed}_before-after.mp4`.
