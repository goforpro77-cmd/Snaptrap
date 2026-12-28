# Tentacle concepts (design exploration, not in the film)

Page: `docs/tentacle_concepts.html`. Source: `tools/tentacle_concepts/`; build: `python3 tools/build_tentacle_concepts.py` (it reuses the shared core of `tools/spewer_concepts/src.js`).

Unlike the spewer heads these are simulated: position-based chains at a fixed 240 Hz, pulled toward a muscle pose by damped springs. All state is in one array per creature, with snapshots, so any time can be reached. Playing through and jumping to a time give the same result from the same start. After several cycles of continuous play they can drift apart by a millimetre or so, so a film port should replay from a fixed point.

## Jaw + filaments

**What makes it read:** shut, it is a smooth eyeless snout with a grin of crooked, needle-tipped teeth, no two alike. The jaw drops, the chin splits, and the fanged halves swing apart with wet webbing between them. Then an everter lurches out of the throat, well past the teeth. Its tip is a puckered sphincter mouth ringed by 44 hair-thin filaments. They bind the arm turn after turn, the mouth clenches three times and spews acid, the everter is whipped back in, and the jaws strike.

**What is simulated:** each jaw is a sprung hinge with a flexing tip, so it lags and the teeth clash and bounce. The webs are elastic. The everter and every filament are separate chains. A filament runs straight to where it touches, then winds on from there to its tip. The acid flies in parcels that burst on what they hit.

**In the film:** this could be the main attack: chin split, everter, clench, spew, bite, each a clear tell for the next.

**Cost:** about 9.7 ms of CPU a frame for physics and mesh together, 131k triangles, 45 draws (measured on a cloud machine, not a phone).

## Jaw + bare everter

**What makes it read:** the same jaws, but the everter has no filaments. Its tip is a fat rolled collar around a ridged funnel, with the sphincter sunk at the bottom and slime strung across it.

**What is simulated:** as the filament version, except that the mouth homes in, sucks on like a lamprey, and its collar curls round what it holds.

**In the film:** the plainer, nastier silhouette. It reads better at a distance or in a fast cut, and costs less than the filaments.

**Cost:** about 5.7 ms of CPU a frame for physics and mesh together, 108k triangles, 40 draws (measured on a cloud machine, not a phone).

## Everter + filaments

**What makes it read:** the filament everter without the jaws, out of a harmless-looking sheath that dribbles acid. Best for a close look at the filaments and the mouth.

**What is simulated:** the proboscis, 44 filaments and the acid. Between spews it oozes in a thin, beading string.

**In the film:** an upgrade for the everter pin-and-taunt: hold on the filaments feeling the air, count the clenches, then cut wide for the spew.

**Cost:** about 4.5 ms of CPU a frame for physics and mesh together, 53k triangles, 21 draws (measured on a cloud machine, not a phone).

## Bare everter

**What makes it read:** no filaments: a flared collar, a wet ridged funnel, and the sphincter deep inside it, clenching. It clamps on, clenches three times, then lets go as it spews.

**What is simulated:** the proboscis, the suction hold and the acid. With the muscle or damping turned right down it loses its grip.

**In the film:** the cheapest everter here, and the clearest one to read in silhouette.

**Cost:** about 2.9 ms of CPU a frame for physics and mesh together, 53k triangles, 20 draws (measured on a cloud machine, not a phone).

## Snare

**What makes it read:** no mouth at all, just a long tapering whip with two rows of suckers on its inner side. It slides past, and the curl then runs down it from the point of contact, so you see the trap close before the bone moves. On the explorer it takes three snug turns up her forearm.

**What is simulated:** one 34-link chain with contact against the bone and against itself, so the coils stack instead of passing through each other. It squeezes in pulses, wrenches, and peels off from the tip.

**In the film:** good for the restraint beats, and one of the cheapest here. Keep to your rule: wrists, ankles and waist only.

**Cost:** about 1.8 ms of CPU a frame for physics and mesh together, 62k triangles, 16 draws (measured on a cloud machine, not a phone).

## Zipper

**What makes it read:** at rest it is a smooth, blunt tentacle with a faint seam. The seam unzips from the tip, the tube unrolls into a raw trough edged with two rows of teeth, lies along the limb and zips shut round it. Only the hand or the end of the bone is left showing.

**What is simulated:** twenty sprung clasps along the seam, so the opening travels and the teeth chatter, on one chain that is dragged by what it swallows.

**In the film:** the best slow reveal here: the audience sees the seam before she does.

**Cost:** about 1.5 ms of CPU a frame for physics and mesh together, 79k triangles, 15 draws (measured on a cloud machine, not a phone).

## Glove

**What makes it read:** a clump of blunt stubs peels into five boneless fingers with skin between them. It rises, follows the movement of the hand in front of it, ripples its fingers, then takes the wrist: four fingers over, thumb under.

**What is simulated:** each finger is its own chain that wraps from its root to its tip and pulls. It follows the arm's real movement, not a copy of the animation.

**In the film:** the quiet one. Hold on the copying for longer than is comfortable.

**Cost:** about 1.8 ms of CPU a frame for physics and mesh together, 58k triangles, 23 draws (measured on a cloud machine, not a phone).

## Lure

**What makes it read:** a small glowing bulb sways on a thin rod and drifts up to the hand. It flickers and goes out, and the stump behind it opens: the rod was growing out of the lower lip. The teeth slide out of the gums as it opens, so nothing gives it away before.

**What is simulated:** the rod is a loose chain, so the bulb lags and whips. The jaws are sprung, and what they catch pulls back.

**In the film:** works best in the dark, with the bulb as the only light in the shot.

**Cost:** about 1.7 ms of CPU a frame for physics and mesh together, 67k triangles, 22 draws (measured on a cloud machine, not a phone).

## Spitting hood

**What makes it read:** it hangs its head like a cobra, a hood of wet skin spreads down both sides of its neck, it rattles, and it sprays acid in a sweeping fan, twice. It never takes hold.

**What is simulated:** twelve sprung ribs a side carry the hood, and every droplet flies on its own path and bursts where it lands. With the explorer, one part of the spray goes at her guarding forearm and the rest at the floor by her boots. Anything that gets past her arm drops short of her.

**In the film:** a ranged threat with a clear warning: the rattle is the cue to get behind something.

**Cost:** about 1.6 ms of CPU a frame for physics and mesh together, 58k triangles, 14 draws (measured on a cloud machine, not a phone).

## Nested jaws

**What makes it read:** the jaws open, a second set shoots out of them, snaps twice, and a third set shoots out of that and bites. Then they slide back in, smallest first, and the big jaws snap shut.

**What is simulated:** two sprung extensions on one tongue, so each set overshoots and recoils, and three separately sprung sets of jaws.

**In the film:** good for reach: she thinks she is far enough away, twice.

**Cost:** about 1.4 ms of CPU a frame for physics and mesh together, 62k triangles, 19 draws (measured on a cloud machine, not a phone).

## Braid

**What makes it read:** three thin tentacles plaited into one. It comes undone from the tip, and the strands take a wrist, a boot and the other wrist and wind on. When she has torn them all off they plait themselves back together, and the last one goes in badly.

**What is simulated:** three separate chains and the fighting explorer. Each coil lies on the limb and drags it. How long she is held depends on how hard she hauls and on the blows she lands; less muscle means she is out sooner.

**In the film:** a restraint beat with one creature instead of three.

**Rules:** wrists and boots only, and nothing else comes near the rest of her.

**Cost:** about 2.8 ms of CPU a frame, 151k triangles, 48 draws, explorer included (cloud machine, not a phone).

## Harpoon

**What makes it read:** a muscular barrel swells and fires a barbed dart on a limp cord. The first shot hits the floor and is reeled back. The second sticks in her boot; the cord comes taut and winds her in, hopping, until she kicks the barbs out.

**What is simulated:** the dart's flight, the cord (slack, it lies on the floor; taut, it pulls) and her leg and weight. She slides up to about 30 cm toward it.

**In the film:** it attacks from out of frame. It only ever hits the boot; I left out the backpack shot.

**Rules:** wrists and boots only, and nothing else comes near the rest of her.

**Cost:** about 1.1 ms of CPU a frame, 141k triangles, 42 draws, explorer included (cloud machine, not a phone).

## Tongue carpet

**What makes it read:** 640 small feelers in the floor. They ripple toward each footfall, then take hold of both boots, stretch as she lifts and snap off, until one boot comes free. She puts it down and they have it again.

**What is simulated:** every feeler is its own spring that grips a boot when it is close enough and lets go when it is overstretched. How long the front boot is stuck comes out of that; it is not timed. The back boot is held for show, and pulls free on a timer at the end.

**In the film:** turns the floor itself into the threat. It is the heaviest of the new ones.

**Rules:** boots only.

**Cost:** about 7.6 ms of CPU a frame, 205k triangles, 39 draws, explorer included (cloud machine, not a phone).

## Three jaws bite

**What makes it read:** they circle, then take her one at a time: a wrist, a boot, the other wrist. She heaves back against all three, tears one wrist loose, turns that fist on the jaw that has the other, and kicks at the one on her boot until both are off. **Poke** loosens every grip.

**What is simulated:** three whole creatures and one explorer, pulling on each other. Both arms and the bitten leg have muscle and real joint limits, and her weight goes with the pull. Her escape is not on a timer: each jaw's grip wears down by how hard she hauls and by each blow that lands. Turn the muscle down and they tire early. Turn it right up and they hang on until they let go by themselves.

**In the film:** the restraint beat of the fight. Only the wrists and one ankle are ever held, and nothing else comes near the rest of her.

**Cost:** about 7 ms of CPU a frame, 317k triangles, 116 draws (measured on a cloud machine, not a phone). Source: `tools/tentacle_concepts/pack.js`.

## Takedown

**What makes it read:** one jaw takes her wrist, the other pulls a boot from under her, and she goes down hard. They haul her across the floor toward a smoking pool that two everters are pouring. She claws at the ground, beats the first jaw off her wrist, and it takes her pack instead and drops it in the acid. That is what would have happened to her. Then she kicks the second one off, gets her feet under her and backs away. **Poke** loosens every grip.

**What is simulated:** four whole creatures and her fall. Hips and shoulders are two weights held up by leg and back muscle. Once a jaw has a boot her legs give out, and she lands, slides and is dragged by whatever still has hold. The grips wear down by how hard she hauls and by each punch or kick that lands, so she gets free sooner or later as you move the sliders. The pool spreads by how much has been poured. The pack's sagging and the smoke are animated, not simulated.

**In the film:** the low point of the fight, and a way to show what the acid does without it touching her. Only a wrist and a boot are held. The acid lands on the floor and the pack, and the pool can only ever reach her boots.

**Cost:** about 13 ms of CPU a frame, 359k triangles, 119 draws (measured on a cloud machine, not a phone). Source: `tools/tentacle_concepts/takedown.js`.

## The explorer as the target

She is her film model, standing in the pool with one arm up. Her elbow is a hinge with limits, so it only bends the way an elbow can, and whatever wraps her lies on the measured surface of her arm. The solver drags that arm about, the pull goes into her chest and hips over planted feet, and her hair, braids and tail are springs. Following the rules in docs/REDESIGN.md, only her forearm, wrist or hand is ever held, nothing comes closer than 30 cm in front of her neck, the jaws clash shut short of her, and her clothes are never affected. `node tools/tentacle_clear.js` measures the clearance. Her model comes from `node tools/export_girl.js` (writes `girl.json`); her simulation is `tools/tentacle_concepts/girl.js`.
