# Tentacle concepts (design exploration, not in the film)

Page: `docs/tentacle_concepts.html`. Source: `tools/tentacle_concepts/`; build: `python3 tools/build_tentacle_concepts.py` (it reuses the shared core of `tools/spewer_concepts/src.js`).

Unlike the spewer heads these are simulated: position-based chains at a fixed 240 Hz, pulled toward a muscle pose by damped springs. All state is in one array per creature, with snapshots, so any time can be reached. Playing through and jumping to a time give the same result from the same start. After several cycles of continuous play they can drift apart by a millimetre or so, so a film port should replay from a fixed point.

## 1 · Split jaw + everter

**What makes it read:** shut, it is a smooth eyeless snout with a grin of interlocked teeth. The jaw drops, the chin splits, and the fanged halves swing apart with wet webbing between them. Then an everter lurches out of the throat, well past the teeth. Its tip is a puckered sphincter mouth ringed by 44 hair-thin filaments. They cling to the bone and haul it in, the mouth clenches three times and spews acid, the everter is whipped back in, and the jaws strike.

**What is simulated:** each jaw is a sprung hinge with a flexing tip, so it lags and the teeth clash and bounce. The webs are elastic. The everter and every filament are separate chains that sag and catch on the bone. The acid flies in parcels that burst on the bone, shove it, and splash in the pool. The jaws strike at wherever the bone has swung to, so they can miss.

**In the film:** this could be the main attack: chin split, everter, clench, spew, bite, each one a clear tell for the next. Spew and bite her pack, lamp or gear rather than her, and keep the filaments to near misses.

**Cost:** about 7.4 ms of CPU a frame for physics and mesh together, 111k triangles, 45 draws (measured on a cloud machine, not a phone).

## 2 · Everter alone

**What makes it read:** the same everter without the jaws, coming out of a harmless-looking sheath that dribbles acid. Use it to look closely at the filaments and the sphincter mouth.

**What is simulated:** as above: the proboscis, 44 filaments and the acid. Between spews it oozes in a thin, beading string.

**In the film:** the natural upgrade for the everter pin-and-taunt: hold on the filaments feeling the air near her face, count the clenches, then cut wide for the spew onto her gear.

**Cost:** about 3.8 ms of CPU a frame for physics and mesh together, 53k triangles, 21 draws (measured on a cloud machine, not a phone).

## 3 · Snare

**What makes it read:** no mouth at all, just a long tapering whip with two rows of suckers on its inner side. It slides past, and the curl then runs down it from the point of contact, so you see the trap close before the bone moves.

**What is simulated:** one 34-link chain with contact against the bone and against itself, so the coils stack instead of passing through each other. It squeezes in pulses, wrenches, and peels off from the tip.

**In the film:** good for the restraint beats, and the cheapest of the three. Keep to your rule: wrists, ankles and waist only.

**Cost:** about 1.7 ms of CPU a frame for physics and mesh together, 62k triangles, 16 draws (measured on a cloud machine, not a phone).
