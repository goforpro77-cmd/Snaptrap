# Round 21, open21: the opening (0 s to the gullet)

Taken over from open20 (docs/r20_open.md, read its Handover first). Branch claude/r21-open.
Tools added: `tools/open_strip.js` (a strip of stills from one stepped play-through, film lens or a fixed lens),
`tools/open_hack.js` (the hack in numbers: blade, feeler tip, the gap now and to where the tip was 0.08-0.2 s earlier),
`tools/open_probe_big.js` (open_probe with 960x540 tiles).

## Batch 1: the hack re-posed (toggle `snaptrap-open-hack`, Run setup "The hack re-posed", default on; needs the taunt)

Why it never read: not only the twist. `handLayer` (10a_layer) pins BOTH her hands to the ground by IK from the trip to the hang
(the clawing), so through open20's taunt the keyed arm angles were mostly overridden: the blade arm stayed on the ground.

Now, with the toggle on:
- Her (10_pose, `if (HACK21)` before open20's block): through the taunt she lies on her RIGHT side over the log, propped on her
  right hand (planted by the hand layer, not clawing), chest and face to her left, so the machete arm (left) is the free one on top.
  The blade arm is driven by IK from the pose: guard (blade levelled at the feelers for the whole taunt), wind-up (fist up past her
  ear, elbow leading, torso opening), the cut (a chop down the vertical plane through her shoulder and the spot where the feeler
  hangs, 0.24 s), follow-through to the ground, then the blade comes back up between them, and that raised arm is the one the wrist
  feeler takes (the IK target rides out to where the keyed hauled arm is before it lets go).
- The feeler (13a vbTauntPt, v.i === 2): it comes at her face from her left; after the feint it hangs 0.95 m from her head, inside
  her reach, and whips back and up 0.4-0.65 m as the blade comes (TAUNT_FEINT + 0.37..0.52). It starts gathering later (the taunt
  hold ends at tC - 0.14, was tC - 0.55), so the whip is not swallowed by the gather.
- Lenses (14_camera, the `HACK21 ?` list): the taunt's four shots keep their names and start times and stand on her left now.
  "The hack (it misses)" is closer (1.4 m), at 45 degrees over the feeler's shoulder: her face, the raised blade and the feeler in
  one frame; it settles with her after the miss.
- Face (11c): her eyes go left to it (eyeX), the snarl starts with the wind-up (TAUNT_FEINT + 0.13, was + 0.22).
- Sound and line: untouched (swipe at TAUNT_FEINT + 0.48, "Get BACK-!" at + 0.42; the blade crosses the spot at about + 0.50).

Numbers (ps1): the feeler hangs at (-0.08, -0.70, 1.06) from her pelvis until 16.76 and is at (-0.27, -1.10, 1.59) by 16.88; the
blade passes within 0.20 m of where the tip was 0.08-0.2 s earlier (sampled every 0.04 s; it crosses the spot between samples)
while the tip itself is 0.56 m away, and 1.1 m away a frame later. Joint steps at 60 fps, 14.25-18.2 s (tools/joint_snap.js):
the only steps over 120 mm are the cut itself (seven consecutive frames of 143-189 mm, a swing, 10 m/s at the hand), the yank of
the wrist grab (up to 152 mm) and the old kick at 17.77 (239 mm, her right foot, there before). No single-frame pops (two were
found and fixed on the way: an elbow flip in the wind-up, 207 mm, and a 1 m hand snap at the hand-over to the wrist grab).

Gates: seek_test OK on ps1 and detailed. still_ab with `snaptrap-open-hack=off` against the build before this batch (ps1):
0.000% at 15.5, 17.9, 22, 40; 0.001-0.015% (max step 3-6) at 16.3, 16.6, 16.9, 17.3, 17.6, where the old build against itself
gives 0.003-0.009% (max step 4-6): the same noise. clip_check 12-42 s: ps1 3 bad steps, the same three open20 listed (worst
-20.5 mm, a foot at 22.0); detailed 8 bad steps, worst -48.1 mm (a hand on the lip at 19.45): open20's figures exactly.
Clip: `docs/img/r21/open/b1_hack_ps1.mp4` (14.1-18.1 s), sheet `b1_hack_sheet_ps1.png`, detailed stills `b1_hack_det.jpg`.

Still wrong (blunt):
- For about 0.4 s after the miss (17.0-17.4) she is slumped with her head low at the frame's bottom right before the blade
  comes back up; it is a beat of nothing.
- In "They rise" and "It comes for her" her face is small (the lens is 1.5-2 m off); only the hack's lens is close.
- She hovers: over the log her hips ride at 0.45-0.55 m on a straight prop arm; it reads as shoved up on one arm, but nothing
  shows her weight on the log.
- The blade continues her forearm (the machete's fixed grip), so the chop is a straight-arm chop; no wrist snap.
- On the cut frame (16.91) the blade's tip leaves the left edge of the frame.
