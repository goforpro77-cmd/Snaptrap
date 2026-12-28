# Tentacle concepts (design exploration, not in the film)

Page: `docs/tentacle_concepts.html`. Source: `tools/tentacle_concepts/`; build: `python3 tools/build_tentacle_concepts.py` (it reuses the shared core of `tools/spewer_concepts/src.js`).

Unlike the spewer heads these are simulated: position-based chains at a fixed 240 Hz, pulled toward a muscle pose by damped springs. All state is in one array per creature, with snapshots, so any time can be reached. Playing through and jumping to a time give the same result from the same start. After several cycles of continuous play they can drift apart by a millimetre or so, so a film port should replay from a fixed point.

## 1 · Split jaw

**What makes it read:** shut, it is a smooth eyeless snout with a grin of interlocked teeth. The lower jaw drops as one piece, and then the chin splits and the two halves swing apart, with wet webbing stretched between them. About 60 edge fangs all hook inward and back toward the throat, with a smaller raking row inside.

**What is simulated:** each jaw is a sprung hinge with a flexing tip, so the jaws lag when the head whips and bounce when the teeth clash. The webs are elastic lattices, and the tongue is a loose chain kept inside the mouth. It snaps when the bone is actually inside its mouth, so it can miss: turn the damping right down and it sometimes does.

**In the film:** a strong fit for the direct-attack beats: the three-stage opening gives you a tell, a second tell and the strike. Use it on her pack, lamp or a sleeve rather than a limb.

**Cost:** about 3.1 ms of CPU a frame for physics and mesh together, 84k triangles, 32 draws (measured on a cloud machine, not a phone).

## 2 · Crowned everter

**What makes it read:** it starts as the harmless sheath you already have. The ribbed proboscis lurches out in three jerks, its tip swells into a bud, and seven smaller proboscises turn themselves inside out of it in staggered pairs of lurches, each with its own ribs and ragged little mouth.

**What is simulated:** the main proboscis and all seven small ones are separate chains that lag, sag and collide with each other and with the bone. They splay and grope, wind round the bone from alternate sides, stick at first touch, haul it in, then get sucked back one at a time.

**In the film:** the natural upgrade for the everter pin-and-taunt: hold on the open crown near her face, then let it take her lamp. It needs the everters' existing clearance guards, because the open crown is about 0.5 m across.

**Cost:** about 2.4 ms of CPU a frame for physics and mesh together, 50k triangles, 16 draws (measured on a cloud machine, not a phone).

## 3 · Snare

**What makes it read:** no mouth at all, just a long tapering whip with two rows of suckers on its inner side. It slides past, and the curl then runs down it from the point of contact, so you see the trap close before the bone moves.

**What is simulated:** one 34-link chain with contact against the bone and against itself, so the coils stack instead of passing through each other. It squeezes in pulses, wrenches, and peels off from the tip.

**In the film:** good for the restraint beats, and the cheapest of the three. Keep to your rule: wrists, ankles and waist only.

**Cost:** about 2.2 ms of CPU a frame for physics and mesh together, 62k triangles, 16 draws (measured on a cloud machine, not a phone).
