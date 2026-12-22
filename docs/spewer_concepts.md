# Spewer head concepts (r18, design exploration — not in the film)

Page: `docs/spewer_concepts.html` (self-contained, three r128 inlined, no network, no storage). Source: `tools/spewer_concepts/` (page.html, src.js, notes.json); build: `python3 tools/build_spewer_concepts.py`.

Clips (30 fps, 6 s, stomach-lit, one full idle → wind-up → spew → recover cycle) and close stills: `docs/img/r18/spewer_<name>.mp4`, `docs/img/r18/spewer_<name>_still.jpg` for split, lamprey, sphincter, everter.

Proposed toggle: localStorage `snaptrap-spewhead` = `classic` (default, the film as it is) | `split` | `lamprey` | `sphincter` | `everter`.

## A · Split mouth

**What makes it read:** a plump closed bud with three visible seams. The seams crack first, open a little, close again (a breath), then the three uneven petals peel back on hinges, curling at the tips. Wet strings stretch across the seams and from the petal tips, sag, neck and snap into hanging stubs. The petals are thick at the hinge and thin at the tip, where the skin turns translucent and you can see dark fluid moving under it. The inside is raw, papillated tissue around a dark throat bowl.

**Cost:** about 1.8 ms CPU per frame (stalk, head and stream rebuilt each frame) and about 42k triangles in 12 draw calls (3 petals, throat, stalk, stream, ropes, drops, bubbles).

**In 12dz:** under `snaptrap-spewhead = split`, replace the head part of the 12dz tube (the SPW_LIP rings) with the bowl plus three petal loops. Drive the opening from the existing gush times (SPR_SPIT / gush): crack about 1.8 s before, breath at −0.8 s, peel at −0.05 s. Reuse SPR_MAT for the stream. Strings use the shared rope pool.

## B · Lamprey

**What makes it read:** a flared funnel ending in a round sucker disc, with five concentric rings of hooked teeth (about 70) and a ring of 9 in the throat. The rings counter-rotate and flex in a wave (the rasp), splay outwards as the disc dilates during the wind-up, then rake inwards as it spews. A few mucus strings span the disc. It reads clearly even small, because the teeth catch the light.

**Cost:** about 1.7 ms CPU and about 50k triangles in 8 draws. The teeth are one InstancedMesh, about 80 matrices a frame.

**In 12dz:** `snaptrap-spewhead = lamprey`: build the disc profile from the existing tube rings, and add one InstancedMesh for the teeth per spewer (or a single shared one). Its dilation follows the existing tip swell (sprTipSwell), plus the rasp in idle. The PS1 mode can cut the teeth to 2 rings.

## C · Recessed sphincter

**What makes it read:** a lumpy fleshy hood (longer on top, a cowl) around a recessed, puckered muscle ring with eleven radial folds. In the wind-up it swells, clenches three times (each harder), and a bulge travels up the stalk. When the bulge reaches the head, the ring blows open and spews, then puckers shut and dribbles. It is the most visceral of the four, but the ring is only fully visible from below or in front.

**Cost:** about 1.6 ms CPU and about 44k triangles in 7 draws. This is the cheapest of the three set designs.

**In 12dz:** `snaptrap-spewhead = sphincter`: replace the lip rings with the hood/recess profile. The bulge reuses the tube's per-ring radius (12dz already has a swell), timed so it reaches the tip at each gush. The clenches go on the 1.2 s before.

## D · Everter (my own)

**What makes it read:** a smooth sheath that looks harmless. During the wind-up a ribbed, pale proboscis lurches out of it in three jerks, writhing, then a ragged frill flares at its tip and folds back into the bore as it spews. Afterwards it is pulled back in. The surprise is the length: it nearly doubles its reach.

**Cost:** about 1.2 ms CPU and about 42k triangles in 7 draws. This is the cheapest overall.

**In 12dz:** an extra value, `snaptrap-spewhead = everter`. The proboscis is a second tube in the existing tube writer (sprWriteTube), with its extension added to the reach. It needs the existing wall/her guards (sprInside), because it reaches further.

## All four

Side by side on one wall, same cycle (6 s: idle/taunt 0–2 s, wind-up 2–3.9 s, spew 3.9–5.1 s, recover). Together: about 4.4 ms CPU per frame and 120k triangles in 29 draws. The shared parts: the flesh shader (procedural mottle in maroon, bruise, ochre and grey; warped ridged wrinkles; veins; warts; papillae; a wet clearcoat; translucent thin skin with dark fluid inside), the lobed stream with glugs and a rounded front, the droplets and bubbles, and the mucus ropes. In 12dz the classic head stays the default.
