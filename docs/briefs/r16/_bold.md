# Round 16: the bold pass (shared brief for b16s, b16g, b16t, b16h)

Read docs/briefs/r11/_base.md (project, content limits, tools, gates, git, reporting), docs/briefs/r13/_wave.md,
docs/briefs/r14/_gullet.md, docs/briefs/r14/_squash.md and docs/briefs/r15/_polish.md. Base: v38.2 (666cbfd on
claude/scene-rebuild-physics-animation-d9fr0t).

## The ask (user, verbatim in spirit)
"Be bold. Make it more of the things I liked and less of the things I didn't. Create versions so I can jump back and forth."
Be BOLD: a real step up a viewer notices in one watch, not a slider nudge. Every change sits behind a page button
(localStorage key below) whose default is your bold version and which keeps `classic` = v38.2 exactly.

## What the user has loved (do more of this)
- The muscle rings WRACKING her; tighter, form-hugging squeeze; the rolling wave that "squishes the fuck out of her".
- Getting stuck: the sphincters struggling to "chew" her through, her dangling, legs kicking, trying to climb up.
- The side / cross-section X-ray holds where you can see the squeeze on her whole body.
- Steady storyboard shots (seeing her come round a corner / disappear; from below; feet first) over pure follow-cams.
- Her landing pose in the stomach; her struggle and thrashing; tension that lasts; slow, heavy stomach pacing.
- Saliva sticking to her; the opening tentacle grab ("crazy"); the 80s practical-effects, scream-queen pulp register.
- The Halo-flood idea of shapes inside thin walls (but the victims read as cave paintings: they stay off).

## What the user has disliked (do less of this)
- Jitter, shake, colour-flash overload; spiky / sharp-edged wall waves; snapping between hugging and not hugging.
- Two meshes inside each other; a squash that reads as an optical illusion instead of skin giving.
- "Wily" floaty tentacles; atrocious tentacle physics; toy-like bits; floating dots or bones outside the gut.
- An unnecessary cut around 18 s; a break between slipping into the maw and entering the gullet.
- The film getting shorter or faster. NEVER shorten. Every T_ anchor and the film length stay.

## The lead's review of v38.2 (full-film sheets, every 0.25 s)
1. Stomach 51-68 s is the weakest stretch: bright candy-pink tentacles read as toys and clutter every frame; the acid is
   a flat neon-green plane with no depth; the chamber is red noise with no shape; she reads muddy brown against it.
2. Gullet 25-36 s: many near-identical down-the-axis tunnel shots with her small and murky in the centre; the side X-ray
   holds (33.5-35.25) are the strongest images in the film and there are too few of them.
3. 18.25-19.5 s: a sky cutaway (blue sky, stars), a white flash, then black: the swallow breaks exactly where the user
   asked for continuity.
4. 20-25 s: a 5 s top-down hold of the throat collar with near-identical framing; the collar glows a flat bright red.
5. Inside the gut she loses readability (brown clothes in red light). No rim or separation light.

## Workstreams (one per session)
- **b16s: the stomach, 51-70 s (look and tentacles).** Key `snaptrap-bold-sto` (`bold` default / `classic`).
  - Tentacles: wet dark flesh (deep maroon to bruise-purple, paler ribbed undersides, a mucus sheen), NOT candy pink.
    Fewer on screen at once, thicker, slower and heavier, gripping tight (wrists, ankles, waist only).
  - Acid: a deep translucent bile with depth (murky toward the bottom, a sickly glow only at its surface and edges),
    a moving surface with foam, bubbles and a meniscus where it meets her and the walls; it creeps up her, never a flat plane.
  - The chamber: shape and depth (dark folds, rim light carving the ribs of the wall, haze), so the wave reads as a mass.
  - No changes to the QA-locked shots' camera (48.9-51.0, 51.2, 53.9); look changes are fine everywhere.
- **b16g: the gullet's shots and squeeze, 20-49 s.** Key `snaptrap-bold-gul`.
  - Replace most repeated axial tunnel shots with: more side cross-section X-ray holds on the squeeze; a steady shot
    as a ring rolls in from behind and over her; one from-below shot of her being drawn up/along; a face shot when a ring hits.
  - Her struggle against each ring: arms braced and clawing at the folds, her push visibly bulging the wall outward
    a little before the ring wins (one factor per axial position for her squash: nothing per body part).
  - The squeezed band reads as skin giving: a darker crease of shading at the ring and a slow spring-back after it.
  - Ring bands darker and denser than the wall between; the throat collar not flat bright red under her lamp.
  - Do not touch 12a6's GSQ constants (the lead just tuned them); the crease and spring-back are shading and timing.
- **b16t: the swallow transition, 17.6-25.5 s.** Key `snaptrap-bold-gulp`.
  - One continuous, terrifying pull from the maw down into the throat: no sky cutaway, no white flash, no black gap.
    Keep the 17.4 locked shot. A held moment where she is stuck at the throat collar, legs kicking, clawing upward,
    then dragged under. Break up the 20-25 s top-down hold with 2-3 shots of different scale (from below, her face,
    the collar from outside), same total length.
- **b16h: her readability and the 80s grade, 19-70 s.** Key `snaptrap-bold-her`.
  - A cool rim / separation light on her inside the gut (her lamp's bounce, a cold back light) so she pops off the red.
  - Calm the VHS tearing and flashes to where they hit a beat; no 1-frame blacks.
  - Wet sheen on her (saliva and mucus sticking, environmental, on hands, face, hair and clothes alike), building as she goes deeper.
  - Fear and effort expressions read at normal framing in the face shots.

## Hard rules
- Content limits as always: horror, not sexual; fear and effort only; no lingering on one body part; no nudity; clothing
  damage never on chest, hips or groin; tentacles grab only wrists, ankles, waist; no gore, fluids environmental.
  Uniform squash across her whole cross-section only.
- Film length and every T_ anchor unchanged; pure in t (seek works). Never shorten.
- Stay in your area; coordinate file ownership: b16s 12c tentacles / stomach shading / acid; b16g 12a5/12a4 shading and
  14_camera 20-49; b16t 14_camera 17.6-25.5 and the gulp; b16h her materials, 15_post grade, saliva on her.
  If you must touch another area's file, keep the diff small and say so in your report.
- Gates on both model sets: seek_test, clip_check (no worse than v38.2: detailed 3 bad steps + tentacles vs wall 1;
  PS1 0), gut_check, cam_lens, flash_check, xray_live_check, perf (no more than +10%). Off/on sheets at 30 fps,
  --nobark on, at most two renders at once. Report to @parent with send_message: commit, gates, sheet paths, open items.
