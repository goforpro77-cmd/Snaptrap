# Victims in the walls: parked (v40.2)

The user asked for the round 11 wall victims to be removed entirely (v40.2). The skull and ribs among the stomach's remains (07a_gut) stay.

## What is parked

- `src/07e_sto_victims.js`: painted silhouettes in the stomach wall, back-lit by the creature's glow.
- The camera shot "In the walls" (14_camera).
- The "walls" sound cue (17_game).
- The alternative subtitle line (01_core).

All of it is gated by `HZ_ON`, which is now the constant `false` in `src/01_core.js`. The "Victims" button is removed. The code stays as an allotment for a future proposal.

## What the user disliked

The flat painted figures read as cave paintings rather than something that is really there.

## Ideas for a better future proposal (not started; do not build without the user's go-ahead)

- Real relief in the wall's geometry, not a painted decal: a shape that presses outward and moves with the wall.
- Only ever half-seen: one outline glimpsed for a moment in a back-lit pulse, never held as a shot.
- Belongings, not bodies: a hat brim, a lantern, a boot sole against the membrane. This is horror by implication, and stays within the content limits.
- Show it in the gut lab first, so the user can judge it before it goes in the film.
