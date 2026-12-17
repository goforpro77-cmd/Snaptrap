# Round 17: sphincters and gut, measured (v38.3)

Data: contact_check 20.15-51.2 every 0.05 s (wall-to-her gap, "wrap" = share of a ring's vertices within 4 cm of her,
sphincter lobe gaps), wave_check at 30 fps (crease angle between neighbouring faces, curvature, vertex acceleration),
30 fps follow-cam sheets with the live cross-section X-ray through each sphincter, and her body-only pose sheets.
Raw: scratchpad an/contact.txt, an/wave.txt; sheets L1 (21.0-23.4), L2 (46.3-48.7), S1/S2/G side views.

## What works
- The gullet and labyrinth walls never pass through her (clip_check), and stay 22-34 mm off her on average.
- The cardia (sphincter 2) closes harder than the throat: its nearest lobe sits a median 11 mm off her.
- Spine of the sequence is right: collar -> gullet -> valve -> labyrinth -> cardia -> drop, and the landing pose.

## What does not work (numbers)
1. **Sphincter 1 (the throat collar, 20.2-25.4 s) does not grip her.** While she is "stuck" in it, the collar's lobes stand a
   median 58 mm off her body; the nearest is 22 mm. It reads as a loose crown around her, not a muscle wringing her.
   The user asked for it to pinch her under the chest with her arms flailing above. It does not.
2. **Sphincter 2 (the cardia, 42.9-51 s)**: nearest lobe 11 mm, but the median lobe is 47 mm off. One side touches, the rest float.
   In the section view it reads as stacked concentric pink rings (donuts), not one muscular purse-string.
3. **Snapping between hugging and not hugging**: whole-ring wrap jumps by 25-70 points inside one 0.05 s step at
   20.60 (52% -> 7%), 20.85, 22.00, 39.30 (8% -> 74%), 39.90 and 42.05 (55% -> 5%). These are the pops the user sees.
4. **The gullet only hugs a third of her**: mean wrap 32% in the gullet proper (25.4-30.4), 35% in the labyrinth, 52% in the throat.
   A ring that "wracks" her should wrap 70-90% of her circumference at peak and then let go smoothly.
5. **Creased / knife-edge geometry**: both sphincter meshes have a fold of ~175 deg between neighbouring faces in every
   frame (median 175 deg throat, 177 deg cardia; curvature up to 140-190 /m). That is the "serrated ring" / "weird lip".
   The gullet mouth creases at 179 deg during the gulp (20.15-20.23) and its tail at 176 deg as she drops (51.1-51.2).
6. **Pops**: wall vertices accelerate at 950 m/s^2 at 27.3 s, 785 at 49.45, 580 at 27.05, 515-520 at 51.1-51.2.
7. **A membrane flashes in for single frames** in the collar's section view (21.37-21.40, 21.93, 23.10).
8. **Her performance is stiff**: in the collar (20.8-23.2 s) she stands with both arms straight up for 2.4 s with
   almost no movement; through the gullet (26-30 s) she glides in one "superman" pose. No kicking, no clawing, no bracing.
9. **Readability**: the throat collar's pale lobes read as white spikes/teeth around her head from above; in the cardia
   section her hands render as flat white blocks; the acid surface reads as a flat purple floor in the section view.

## Proposals (each behind a toggle, classic = v38.3)
A. **Wringing collar**: the throat collar becomes a thick muscular purse-string that closes ON her (target nearest lobe
   0-5 mm, median <= 15 mm, wrap >= 75% at peak) under her chest, in 3 clenches that each squeeze, hold and twist;
   her arms flail above it, legs kick below; she claws at the lip and is wrenched down a few cm each clench.
B. **One purse-string cardia**: replace the concentric rings with one continuous radial-fold muscle (like a drawstring bag)
   that gathers round her waist, dangles her legs through, chews twice, then drops her; same contact targets.
C. **No pops**: every contact change eased over >= 4 frames (wrap may not change more than 8 points per 1/30 s), and the
   creases smoothed (max crease angle 60 deg off the deliberate fold lines; acc p99 < 150 m/s^2).
D. **Her performance**: per-clench struggle cycle (brace, push, claw, kick, gasp), never a held static pose > 0.6 s.
