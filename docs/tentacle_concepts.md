# Tentacle concepts (design exploration, not in the film)

Page: `docs/tentacle_concepts.html`. Source: `tools/tentacle_concepts/`; build: `python3 tools/build_tentacle_concepts.py` (it reuses the shared core of `tools/spewer_concepts/src.js`).

Unlike the spewer heads these are simulated: position-based chains at a fixed 240 Hz, pulled toward a muscle pose by damped springs. All state is in one array per creature, with snapshots, so any time can be reached. Playing through and jumping to a time give the same result from the same start. After several cycles of continuous play they can drift apart by a millimetre or so, so a film port should replay from a fixed point.

## Jaw + filaments

**What makes it read:** shut, it is a smooth eyeless snout with a grin of crooked, needle-tipped teeth, no two alike. The jaw drops, the chin splits, and the fanged halves swing apart with wet webbing between them. Then an everter lurches out of the throat, well past the teeth. Its tip is a puckered sphincter mouth ringed by 44 hair-thin filaments. They bind the arm turn after turn, the mouth clenches three times and spews acid, the everter is whipped back in, and the jaws strike.

**What is simulated:** each jaw is a sprung hinge with a flexing tip, so it lags and the teeth clash and bounce. The webs are elastic. The everter and every filament are separate chains. A filament runs straight to where it touches, then winds on from there to its tip. The acid flies in parcels that burst on what they hit.

**In the film:** this could be the main attack: chin split, everter, clench, spew, bite, each a clear tell for the next.

**Cost:** about 12 ms of CPU a frame for physics and mesh together, 131k triangles, 45 draws (measured on a cloud machine, not a phone).

## Jaw + bare everter

**What makes it read:** the same jaws, but the everter has no filaments. Its tip is a fat rolled collar around a ridged funnel, with the sphincter sunk at the bottom and slime strung across it.

**What is simulated:** as the filament version, except that the mouth homes in, sucks on like a lamprey, and its collar curls round what it holds.

**In the film:** the plainer, nastier silhouette. It reads better at a distance or in a fast cut, and costs less than the filaments.

**Cost:** about 6.1 ms of CPU a frame for physics and mesh together, 108k triangles, 40 draws (measured on a cloud machine, not a phone).

## Everter + filaments

**What makes it read:** the filament everter without the jaws, out of a harmless-looking sheath that dribbles acid. Best for a close look at the filaments and the mouth.

**What is simulated:** the proboscis, 44 filaments and the acid. Between spews it oozes in a thin, beading string.

**In the film:** an upgrade for the everter pin-and-taunt: hold on the filaments feeling the air, count the clenches, then cut wide for the spew.

**Cost:** about 4.4 ms of CPU a frame for physics and mesh together, 53k triangles, 21 draws (measured on a cloud machine, not a phone).

## Bare everter

**What makes it read:** no filaments: a flared collar, a wet ridged funnel, and the sphincter deep inside it, clenching. It clamps on, clenches three times, then lets go as it spews.

**What is simulated:** the proboscis, the suction hold and the acid. With the muscle or damping turned right down it loses its grip.

**In the film:** the cheapest everter here, and the clearest one to read in silhouette.

**Cost:** about 4 ms of CPU a frame for physics and mesh together, 53k triangles, 20 draws (measured on a cloud machine, not a phone).

## Snare

**What makes it read:** no mouth at all, just a long tapering whip with two rows of suckers on its inner side. It slides past, and the curl then runs down it from the point of contact, so you see the trap close before the bone moves. On the explorer it takes three snug turns up her forearm.

**What is simulated:** one 34-link chain with contact against the bone and against itself, so the coils stack instead of passing through each other. It squeezes in pulses, wrenches, and peels off from the tip.

**In the film:** good for the restraint beats, and one of the cheapest here. Keep to your rule: wrists, ankles and waist only.

**Cost:** about 2.3 ms of CPU a frame for physics and mesh together, 62k triangles, 16 draws (measured on a cloud machine, not a phone).

## Three jaws bite

**What makes it read:** they circle, then take her one at a time: a wrist, a boot, the other wrist. She heaves back against all three, tears one wrist loose, turns that fist on the jaw that has the other, and kicks at the one on her boot until both are off. **Poke** loosens every grip.

**What is simulated:** three whole creatures and one explorer, pulling on each other. Both arms and the bitten leg have muscle and real joint limits, and her weight goes with the pull. Her escape is not on a timer: each jaw's grip wears down by how hard she hauls and by each blow that lands. Turn the muscle down and they tire early. Turn it right up and they hang on until they let go by themselves.

**In the film:** the restraint beat of the fight. Only the wrists and one ankle are ever held, and nothing else comes near the rest of her.

**Cost:** about 7 ms of CPU a frame, 317k triangles, 116 draws (measured on a cloud machine, not a phone). Source: `tools/tentacle_concepts/pack.js`.

## The explorer as the target

She is her film model, standing in the pool with one arm up. Her elbow is a hinge with limits, so it only bends the way an elbow can, and whatever wraps her lies on the measured surface of her arm. The solver drags that arm about, the pull goes into her chest and hips over planted feet, and her hair, braids and tail are springs. Following the rules in docs/REDESIGN.md, only her forearm, wrist or hand is ever held, nothing comes closer than 30 cm in front of her neck, the jaws clash shut short of her, and her clothes are never affected. `node tools/tentacle_clear.js` measures the clearance. Her model comes from `node tools/export_girl.js` (writes `girl.json`); her simulation is `tools/tentacle_concepts/girl.js`.
