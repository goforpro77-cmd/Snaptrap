# Round 18 (sph18): the stomach's tentacles, tentstage batch 1 (contractions)

## The meter

`node tools/tent_move.js --html page.html [--from 57] [--to 85] [--fps 60] [--trace t0,t1] [--json out.json]`

It plays the stomach section at a fixed frame rate in real time, the same way `tools/tent_calm.js` does. Every frame it measures each
drawn ring's move since the last frame, in cm. Rings fall into three classes:
- **wound:** drawn exactly on her (the coil);
- **strike:** the tentacle is reaching, striking or lashing, or it's the take while the coil closes, or C's cut. These moves are
  deliberate and not counted against it;
- **free:** everything else.

`--trace` prints, per frame, the worst ring with its simulated point beside it: where each is and how far each moved.

## Dev v40.34 (tentcalm on), 60 fps, 57-85 s

| class | p95 | p99 | max | ring-frames over 3 cm |
|-|-|-|-|-|
| free | 1.7 cm | 3.7 cm | 110 cm | 1.5% |
| wound | 2.7 cm | 6.5 cm | 76 cm | 4.2% |

The worst half-seconds:
- 60.5-61.1, A's tip just after it lets go of her wrist ("Die, just die (her face)"): ~1 m in a frame.
- 72.5-74.5, the coils on her ankles and waist in the crush and the spit-back ("The ring hits", "Spat back (wide)"): 35-76 cm.
- 76-82, the coils while the acid rises and she is under: 30-40 cm.

## What it is

It isn't the simulation. At those frames the simulated points move 1-6 cm. The drawn ring is up to 1-2 m from its point, and
in the next frame it jumps back or to another place. The guards re-place every drawn ring every frame, with no memory:
- tnFree and tnPushHard push it out of her; tnPushHard's fallback goes straight out of the nearest capsule, up to 48 cm;
- tnClampWall keeps it inside the wall;
- tnPushLens keeps it off the lens;
- tnGuard folds it onto the ring before where there is no room. In a chain, the whole tail goes back onto one ring.

Where a point sits on a boundary, consecutive frames alternate between two placements far apart. Two examples:
- A's tip at 61.0: the point sits at her wrist after the let-go, and the guard flips between a fold 1 m back and the point itself.
- L1's coil at 73.4: her other leg presses into the ankle coil, so the coil's place is genuinely taken by her. tnPushHard puts the
  ring 30-40 cm away, each frame somewhere else.

## Tried: easing the drawn rings after the guards (not shipped)

The patch is `docs/r18_tentstage/ease_attempt.patch`, behind `snaptrap-tentstage`. Each ring keeps its guard offset (drawn minus raw)
and eases toward each new one over about 5 frames, with the change capped. Where the eased place has no room, it tries, in order:
- last frame's place moved at most 3 cm toward the target;
- last frame's place pushed just out of her;
- the first clear point on the line from last frame's place to the guard's;
- a fold onto the ring before;
- only then, the guard's place.

| build | free p99 / max | wound p99 / max | clip_check tentacles |
|-|-|-|-|
| dev | 3.7 / 110 | 6.5 / 76 | clean |
| ease, best moves (c12) | 2.8 / 39 | 4.7 / 60 | **through her by 91 mm** (22 steps) |
| ease plus a last check that puts a tentacle back where the guards put it when any ring or tube middle lacks room (c13) | 3.3 / 117 | 5.4 / 67 | her clean; wall -13 mm (2 steps) |

It doesn't get there. In the crush there is no clear place near where the ring was: the eased places run through her, and once
the last check (which keeps her clean) is added, the jumps come back. Easing after the fact can't fix it. The points themselves
have to stay where there is room, so that the guards rarely have to act.

## Next

The fix belongs in the simulation (tnStep and tnDrive):
- **Free spans:** keep them well inside the chamber, so the wall guard has nothing to do. This is batch 2's staging anyway: the
  spans rise 0.5-0.9 m off the wall into the open chamber.
- **Coils:** when her own limbs close on a coil, let it slide along the limb and loosen, rather than holding its points where she
  now is. The guard then thins the coil where it is instead of throwing it.
- **A's let-go (61.0):** the tip springs off her wrist and back to its home rather than being released at her wrist.
