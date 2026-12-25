# Round 19 brief: the big push (all helpers read this first)

Base: dev branch `claude/scene-rebuild-physics-animation-d9fr0t` at v40.73 or later. Each helper pushes ONLY to its own branch
(`claude/r18-<name>` for the existing helpers, `claude/r19-<name>` for new ones) and messages the parent (`@parent`) when a batch is pushed.
The parent reviews in motion, merges, versions and updates the film.

## What the user said (verbatim, the goal of this round)

> "Some of the recent changes and physics associated with the gullet and stomach really haven't landed well. The everters are awesome but they
> never pin her against the wall and taunt her. they also don't evert quite enough out of their sheath, they crowd out too much and tangle with
> each other and the sphincter tentacle."

Earlier standing asks still in force:
- The gullet is always squeezing her roughly, with her arms and tail forced against her body. Peristalsis (v40.72) is the default: the squeeze
  plus 4 crushing waves.
- The first sphincter completely hugs her body when clenched.
- No tentacle spazzing. Tentacles are staged with room to be seen, and she faces them before they take her.
- The tentacles are awesome. The everters are the favourite spewer, the lab fluid sim is loved, and the sphincter-head spewer sits overhead.

## Content limits (hard, never cross)

- Horror first: 80s pulp shock-horror, R register, not sexual. Vore is subtext only.
- No nudity or undressing. Clothing damage never on chest, hips or groin.
- Tentacles grab mainly her wrists, ankles and waist. A coil passing or grabbing near her chest is fine (the user: "it just can't be
  lingered on"). Don't flag or "fix" transient contact.
- No sexualised framing, and no lingering on any body part. Low, behind and unusual angles are fine, including frames centred on her back.
- Fear and effort expressions only. "Taunt" means menace: hovering at her face, lips working, dripping, a feint, a retreat and a return.
- No gore as spectacle; fluids are environmental. She is an adult. Original designs only.
- Squash is uniform across her cross-section.

## Film rules (hard)

- Never make the film shorter or faster. The user: "definitely no shorter film. if anything it should be longer." Lengthening is WELCOME:
  extend beats and add shots where it helps the horror read (e.g. the everter pin-and-taunt can be its own added beat, and the folds section
  can start 1.5 s earlier by lengthening). Tell the parent what you lengthened, and by how much.
- Never replace existing shots.
- New behaviour goes behind a localStorage A/B toggle (on by default if it is better), with the old version pixel-identical when off
  (still_ab 0.000%).
- NEVER remove settings or buttons.
- Banned on screen: lime colours, floating dots, jitter/trembling, flashes, spiky walls.
- Small batches: push something the parent can show the user within about 60-90 min, then keep going.
- No model names in commits. Use the commit trailer you have been given.

## Gates before every push

```
python3 tools/build.py
node tools/seek_test.js $PWD/snaptrap.html tools/vendor/three-r128.min.js ps1     (and detailed)
node tools/still_ab.js --a <dev build> --b $PWD/snaptrap.html --models ps1 --out <dir> <times>   (toggles off: 0.000%)
node tools/clip_check.js --html $PWD/snaptrap.html --t0 46 --t1 92    (0 bad steps for her and the tentacles)
node tools/wrack_check.js --html $PWD/snaptrap.html --t0 28 --t1 36   (gullet changes: wall p99 <= 5.2, spine p99 <= 5.5)
```

Watch your change IN MOTION at real speed (seek resets the sims, so use continuous playback). Render a before/after clip with the film lens,
and also from one or two other angles. Contact sheets alone are not enough.

## Team and file ownership (edit outside your files only with a minimal hook, and say so in your report)

| helper | branch | owns | this round |
|---|---|---|---|
| qa19 (critic) | claude/r19-qa | docs/r19_issues.md only, no src | Independent review of 19-92 s: every shot at real speed, from the film lens plus 3 orbit angles. Ranked issue list with times, stills and clips. First list within 60 min, then keep going. |
| clamp18 | claude/r18-clamp | 12a5, 12a6, the gullet parts of 12a, 07a, 12_maw_anim funnel | Gullet: what hasn't landed. Audit in motion, fix: the squeeze, the waves, the first sphincter's hug, her pinned limbs, the wall's look. |
| sto19 | claude/r19-sto | 12a4_sto_wave, the stomach wall mesh and clamp (12a stomach parts, 07 stomach build) | Stomach wall physics and look: the clench, the folds, how the wall meets her and the tentacles, no clipping, no jitter. |
| lab18 | claude/r18-lab | 10b, 11a, 11b (her body, pose, IK, tail) | Her body in the stomach: physically convincing reactions to the wall, the tentacles and the everters. Supplies the pinned pose for ev19 (her back to the wall, arms forced, struggling, face turned toward the everter). |
| acid18 | claude/r18-acid | 12dy (head geometry), 12dz head placement and spacing | Everters evert FAR further out of their sheath (a long, glistening inside-out proboscis); spread them so they never crowd or tangle with each other or with the sphincter head. |
| ev19 | claude/r19-ev | new chunk src/12dx_evpin.js; hooks in 12dz motion targets and 10b | NEW BEAT: an everter pins her against the stomach wall (by the waist and/or wrists) and taunts her: it hovers at her face, its lips working, dripping, feints, draws back and comes again, and she recoils. Coordinate the pose with lab18 and the framing with cam19 through the parent. |
| sph18 | claude/r18-sph | 12c (tentacles) | Tentacles never tangle with the everters or the sphincter head (mutual clearance, staging lanes). Finish L1's emerge. No spazzing during the clench. |
| cam19 | claude/r19-cam | 14_camera | Shots for 19-92: framing glitches, lenses that lose the action, the peristalsis waves and the new pin-and-taunt beat staged so they read. Never shorten; lengthening to stage beats is welcome (report it). |
| fix18 | claude/r18-fix | anything else, small edits | Regression sweep after each merge; cross-cutting bugs qa19 finds that no one owns. |
| perf19 | claude/r19-perf | profiling, plus pixel-identical optimisations anywhere in small separate commits | Frame time: measure per system, then cut the costs with no visible change (still_ab 0.000%). |

Routing: qa19's issues go to the owner of the file. When unsure, the parent decides.

## Report format (message to @parent)

The branch and head commit; what changed and why (plain words); the numbers (gates); clip paths (before|after, real speed); what is still
wrong; what you need from another helper.

## Round 20 addendum (v40.90+)

The film now starts with the pool creature beat (snaptrap-evbeat) and the everter sequence (snaptrap-evseq) ON: +36.5 s from 76.48 s. Every time after that is shifted, so compose times with the FILM_INSERTS clock (evT / evW / evK in 01_core), never with literals.

The user, verbatim: "The sound and animations get really fucked at the end. [...] Polish everything that may possibly need to be polished. [...] There's a lot of work that needs to be done here to make this better. But I believe it's promising. It also needs to run better on my phone"

New helpers (round 20) and their files:

| Helper | Branch | Owns |
|---|---|---|
| end20 | claude/r20-end | the last act, from the clench to the final frame: animation and timing with both beats on (10_pose/10b late windows, 17_game ending) |
| snd20 | claude/r20-snd | 03_audio and every sound cue, in sync with the insert clock |
| mob20 | claude/r20-mob | phone performance and phone layout (05_renderer quality, 02_layout, touch) |
| open20 | claude/r20-open | 0-28 s: jungle, feelers, gulp, throat |
| face20 | claude/r20-face | 11c_face, 08b/08e heads: her expressions across the film |
| wear20 | claude/r20-wear | 11d_wear, 12d2: acid on her gear (arms, shoulders, legs, boots, hair only), pool and steam look |
| qa20 | claude/r20-qa | second critic: the last third, PS1, phone viewport (docs/r20_issues.md, no src edits) |

Edits outside your files: minimal hooks only, listed in your report. Everything new behind a localStorage toggle (default on if it gates), old path pixel-identical, a row in 17z_setup. Never remove a setting.
