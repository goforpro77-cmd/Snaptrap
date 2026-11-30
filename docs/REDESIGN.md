# Snaptrap: the redesign (pre-production)

Status: **groundwork only**. Nothing here changes the shipped scene (`snaptrap.html`, `src/`). The concept test renders live in
`concepts/monsters.html` (standalone, its own copy of a few helpers) and are shot with `node concepts/shoot_concepts.js --out DIR`.

Read with `docs/ARCHITECTURE.md`. The names below (`T_*`, `TNB`, `WEAR`, `FACE`, `herS`, `stoWallAt`, `fleshify`, `vhs80Style`, ...) are the
ones that file defines.

---

## 0. Content guardrails (they apply to every section below)

The register is an R-rated 1980s creature feature. Its horror comes from dread, the animatronic creature, the slime and the struggle.
Allure exists only as subtext, through the lure, the creature design and the gel lighting. The text, the barks and the journal stay horror.

| limit | how the plan keeps it |
|---|---|
| No nudity, no undressing | `WEAR` keeps its rule: tears and stains only. Vulnerability is 0 over the chest, hips and groin on every garment. No monster dissolves or takes clothing. Acid reads on gear, boots and sleeves. |
| No sexualised contact | Restraints touch only the **wrists, ankles and waist**. A tentacle, palp or thread never coils anywhere else. The planned `restraint check` tool (pass 9) fails a build if a coil's rings come within 6 cm of any other body-proxy capsule. |
| The swallow is not erotic | The gut sequence is staged as a trap and a fight: claustrophobia, pressure, her bracing and clawing. No lingering, no slow caressing motion, no soft-focus. Contractions are hard and mechanical. |
| No gore as spectacle | Earlier victims appear only as relics: a hat, a lamp, bones bleached clean, a journal. Nobody is shown being hurt. The ending cuts to black before anything happens to her. |
| The camera stays on her face and struggle | Every shot of her in Acts III to V is framed on her face or hands, or wide on the struggle. There are no body-panning shots, no low angles up her body and no inserts of her body. The camera checks (`cam_lens.js`, face ≥ 0.25) are extended to flag frames where her face is off-screen while her torso fills more than 35 % of the frame. |

---

## 1. Logline and tone

**Logline.** Dusk in a jungle temple. A serval explorer follows a missing expedition's journal into the ruins. She learns too late that
the ruins were built around something that is still alive and still hungry, and that it has been setting out bait for four hundred years.

**Tone.** Suspense first, then shock: about two thirds of the running time is dread, glimpses and false alarms. The creature is
practical-FX tactile, wet, animatronic and lit in gels. She is resourceful and terrified, never helpless until the very end.

| reference | what we take |
|---|---|
| *Alien* (1979) | Patience: the long prowl, the creature half-seen in its own environment, the biomechanical surface that reads as architecture (Giger). The "it was there all along" reveal. Steadicam corridors, practical strobes. |
| *The Thing* (1982) | Mimicry and paranoia: the familiar thing that opens up wrong. Bottin's split-open heads and spider-legs: rigid shapes that unfold into something wet. A cold blue-teal palette, a synth pulse score, and an ambiguous ending. |
| *Lifeforce* (1985) | Allure as the weapon: a glowing, beautiful lure that pulls people forward against their will. Light as the threat. Blue-violet glow, choir-like pads. |
| *Little Shop of Horrors* (1986) | A plant with personality and appetite. Lip-synced menace, an operatic gulp, the dark comedy beat before the horror (Winston's Audrey II). |
| John Carpenter | Widescreen dread, slow push-ins, the simple synth ostinato (already ours, `03_audio.js`), the sting after the credits. |
| Pulp jungle-adventure covers (Doc Savage, the Weird Tales era, '80s VHS boxes) | The poster composition (heroine small, creature huge, torch-lit gold, a tagline), the false-treasure trope and the temple-as-trap. |

---

## 2. Monster bible

Three directions. **A** is the current pit plant evolved. **B** and **C** are genuinely different: B is a mimic that attacks sideways out
of a wall, and C hangs from above and reels its prey **up**. All three use the same timeline skeleton (section 3) and the same interior
machinery (`07b_softbody.js` cages, `12c_tentacles.js` ropes), re-skinned.

Concept renders (lure off on the top row, lure on / attack on the bottom row; 4 angles):
`concepts/monsters.html`, sheets under the scratchpad's `concepts/` folder (see the report). Keys: 1/2/3, L, space.

### A · MOTHER BLOOM: the evolved pit plant

*"It has waited four hundred years. It can wait for you to come closer."*

**Concept.** An older, larger relative of the current maw: a rosette of flytrap-toothed petals round a wet pit. It now has a lure, the
**spadix**, a 2.6 m veined stalk crowned with a swollen bud that weeps lit nectar. The temple's stepped ring is a planter: the builders tended it.

**Lure.** A scent and a glow. At dusk the spadix sweats beads of amber nectar that glow and drip, and a heavy sweet smell (shown as
pollen motes in the gel light, and her ears and nose reacting) draws animals in. To a person the bud looks like a rare orchid, the
"Mother Bloom" of the journal, worth an expedition.

**Life cycle and ecology.** It is a perennial that lives for centuries. Each large meal triggers a flowering, and the seeds are spat out
in sap-glazed pods that root in the temple's cracks, which is why small "daughter" pits pock the courtyards (prologue set dressing).
The ruins exist because of it: a cult fed it and built the stepped ring, the drains and the stone face as a shrine. When the cult died
out, the plant kept the clearing open on its own by poisoning the roots of the trees round it.

**Exterior anatomy.** The petals are cupped blades with 12 or more pairs of hooked edge teeth, pale and veined on the outside and wet
magenta inside. The lip is a ring of muscle with two rows of raked teeth. The spadix stands at the centre, with a fringe of pale
bracts under its crown. Root-tendrils lie out over the petals like roots.

**Attack anatomy.** The root-tendrils whip up at the **ankle** and **wrist** (the current vines, rebuilt as tendrils of the plant
itself). The petals rise to about 60° and form a toothed cage, then slam. The spadix bends over her as the "head", the thing she looks
at while it happens.

**Interior.** This is the current funnel, gullet and stomach almost as they are. It is a re-skin: the stomach becomes a nectary, a
chamber of amber syrup in place of acid, so the pool shader reads golden and viscous and the bubbles are slow. The six tentacles
become stamen-whips with pollen-sac tips, using the same PBD ropes, the same `TN_DIRS` roots and the same wrist / ankle / waist coils.
Cost: low.

**Tells and suspense devices.**
- The petals breathe a few centimetres when nobody is looking. A hard cut back shows they have moved.
- The nectar drips in rhythm with a heartbeat.
- Birds that land on the petals do not fly away (wide shot, the petals twitch, a feather drifts up).
- Her machete leaves a cut on a "vine" that bleeds sap. The vines are its roots.
- The orchid bud turns to follow her lamp.

**Sound.** Wet creaks like a ship's hull, a slow sucking heartbeat, nectar drips pitched like a music box, and on the strike a chorus
of teeth: a dry rattle like castanets. Its roar is a pitched-down hiss through a long reed tube (the Audrey II growl).

**Practical-FX look.** Rob Bottin's and Stan Winston's foam-latex plants (Audrey II), plus the slimy translucence of *The Fly* (1986).
Pale wax-like outsides with blue-purple veins, a methyl-cellulose slime coat inside.

**Engine build.** Reuses `07_maw.js` (petals, lip, teeth, the `fleshify` shader), `07b_softbody.js` (sprung petal chains, funnel
cage) and `13_vines.js` (verlet ropes become tendrils). New: the spadix, a skinned tapered tube on a 6-bone chain with the nectar as
instanced beads and a shader drip, and the nectary pool shader.
Feasibility: **high**. Risks: it is closest to what exists, so it is the least fresh. The spadix makes the maw taller, so the shots
in `14_camera.js` have to be re-cleared round it.

### B · THE IDOL: the stone mimic

*"Some treasures want to be found."*

**Concept.** A temple-sized ambush mimic, an arthropod as old as the ruins. Its carapace grows like coral from the limestone it eats,
and over centuries it has grown into the shape it is worshipped as: the carved stone face. Its folded legs stand either side of the
face as the **flanking pillars**. Its lure is an **esca**, a gold idol on a fleshy stalk set in the face's mouth, like an anglerfish's.

**Lure.** False treasure. The idol is a hardened, gold-mineralised lure organ that mimics the offerings once laid there, and it
glints in the last light. The journal is all about "the Idol of the Mouth". The bait trail is real gold coins and trinkets taken from
earlier prey, spat out along the approach.

**Life cycle and ecology.** It is sessile for decades and digests slowly. The stone grows a millimetre a year. The temple was not
built for it: it was built **round** it. The builders found a face in the hillside and finished it, carving glyphs into its shell.
Every niche in the wall is a joint. It moults once a century, and an old shed face lies broken in the courtyard (prologue: "a second,
identical face, split in half, hollow").

**Exterior anatomy.** Plates of carved, mossy stone over wet pink flesh. The brow, cheeks and nose are rigid plates. The jaw is two
**mandibles** split down the middle and hinged at the outer edges, with stone tusks on the inner edges. The eyes are stone balls in
deep sockets that **roll round** to show amber slit pupils. It has four legs that read as columns, with drums at the joints for capitals.

**Attack anatomy.** The face lifts and tilts and the plates part to show flesh. The mandibles swing out sideways like doors. The legs
unfold forward over her like a spider's raised front legs: a cage, not a grab. Two hooked **palps** at the corners of the mouth take her
**wrist** (the hand that reached for the idol) and her **waist**. The esca snaps back into the throat ahead of her.

**Interior.** The same three soft-body walls re-skinned as arthropod gut:
- the funnel becomes the **pharynx**: horizontal, between the mandibles, with stone tusk rows on the funnel's tooth slots;
- the gullet becomes the **oesophagus**: a ribbed tube with chitin hoops, using the same cage with stiffer rings and a ratchet peristalsis that clicks;
- the stomach becomes the **gizzard**: a muscular sac half full of swallowed stones, gold and old gear, shown as gastroliths (instanced
  rocks on the pool surface that grind in the clench).

The tentacles become **gastric cilia-palps**: shorter, segmented, with hook tips, on the same rope solver with fewer, stiffer links. The
coil targets stay wrists, ankles and waist. The gullet now runs **into the wall**, so `gulletCurve` turns from down to back-and-down.
That is a layout change (`02_layout.js` is frozen), so it needs the user's sign-off.

**Tells and suspense devices.**
- The face's expression is different in every wide shot: the brow plates have moved.
- Dust trickles from the "pillars" when she passes.
- The idol's stalk is visible for one frame as she lifts her lamp, then it is in shadow again.
- A gecko on the wall crawls into a crack, and the crack blinks.
- The trail of coins leads exactly to the mouth.
- The palps twitch at the corners of the mouth: small pink "worms" in the steps (visible in the dormant renders).
- The eyes are stone balls, until a lightning flash shows a wet sheen on them.

**Sound.** Grinding stone, deep and granular, with a sub-bass click train like a stridulating beetle, scaled up. Gravel pouring
inside it. The roar is a dry, layered rasp: stone on stone, a pig squeal pitched down, a lion growl reversed. In the gizzard, stones
grind in time with the clench.

**Practical-FX look.** Bottin's *The Thing* (the split-open head, rigid parts unfolding), Giger's biomechanics (architecture that is
anatomy), and a Ray Harryhausen-style stone idol coming to life. The finish is weathered stone paint over latex with KY-jelly flesh in the gaps.

**Engine build.**
- The plates are rigid meshes parented to a small bone rig of about 14 bones: brow, two cheeks, two mandibles, two eyes, four legs of
  three segments, and two palps. The palps are the existing rope solver (`12c_tentacles.js`, two short ropes).
- The flesh behind is one skinned blob with a breathing wobble.
- The legs are analytic 3-segment IK with planted feet, a much simpler version of `10a_layer.js`.
- The stone reuses the ruins' textures (`04a_env_textures.js`, `PT.glyph`), and the flesh reuses `fleshify`.

Feasibility: **medium**. Risks:
- The re-routed gullet (a layout change).
- Rigid plates against her soft-body proxy: they need their own clamp, simpler than the walls'.
- The big rigid silhouette can look like a "level prop" unless the motion sells weight. That means animating overshoot and settle with
  `sbSpring`.

### C · THE LANTERN: the ceiling angler

*"Don't follow the lights. Don't answer the voice."*

**Concept.** A pale, translucent, bell-bodied thing that hangs in the shaft of a ruined skylight, the "Star Well". It fishes with
dozens of beaded, glowing threads, like cave glow-worm snares scaled up to a cathedral. Its body has a lit core you can see through
its skin, a hem of lantern nodes and an **iris mouth** of nine plates underneath. It reels its prey **up**.

**Lure.** Glow and mimicry. The threads' beads glow like a curtain of stars or fireflies. It also mimics sound: it plays back what it
has heard, so it calls in the voice of the expedition leader from the journal, "Over here... I found it...". It will even use her own
words from earlier in the film. (The *Lifeforce* pull: something beautiful you walk toward.)

**Life cycle and ecology.** It is a colonial organism, a siphonophore-like chain of zooids, that colonised the well shaft. The temple
builders thought the lights were stars and capped the shaft with a ring and four pillars to "keep the stars". Offerings were lowered on
ropes, and its threads still copy the knots. It drops spawn as glowing beads into the well water below, so the well is full of small
ones: the sequel hook.

**Exterior anatomy.** A 3 m bell with a rubbery, wax-translucent skin and a violet core whose glow pulses with its "breath". A neck
stalk up into the dark. A ring of 12 lantern nodes. Thirty or more hanging threads, 3 to 6 m long, each strung with sticky glowing beads.

**Attack anatomy.** The body drops 2 m in one lurch. The threads she touched contract and **three threads take her wrists and waist**
(bead-clusters gum round them like cuffs) and hoist her off her feet. Her feet kick free and the camera stays on her face looking up.
The iris opens below the bell, with a pink glow inside and rows of fine, glassy teeth.

**Interior.** The gut is turned upside down and made translucent:
- the funnel becomes the **iris throat**: the same funnel cage turned over, going up;
- the gullet becomes the **neck stalk**: up into the shaft, re-skinned as translucent tissue so the outside light leaks through
  (a dusk-violet glow through the walls, a strong look and a gel-lighting gift);
- the stomach becomes a **lantern crop**: a translucent sac lit by the core's light. Silhouettes of the earlier victims' **gear** (a
  lamp, a pack, a hat) hang in the walls.

The tentacles become the **feeding threads** that come in through the walls: thin, beaded, sticky ropes on the rope solver with more
points and less bend stiffness. They take the same wrist / ankle / waist targets.

The translucency must not show her body through the walls. The sac is lit from the core, she is lit from the front by gels, and the
walls render opaque where she is behind them (the depth test stays on; the translucency is a fresnel emissive, not alpha).

**Tells and suspense devices.**
- Stars where there should be none: low "stars" in the well shaft that sway.
- A dangling lamp from the earlier expedition hangs **in mid-air**, 4 m up, on a thread you can't see until it glints.
- Moths fly up and stop.
- The partner's voice from the dark repeats a phrase from the journal word for word.
- Her flare lights the shaft for a second and shows the bell. Then it is gone. (*Alien*'s motion-tracker beat, done with light.)
- Bones round the well are clean and arranged, as if dropped from above.

**Sound.** Glassy wind chimes, its "voice": wet clicks plus a granular resynthesis of her own lines (`03_audio.js` already makes barks,
so these are re-pitched and stuttered). A choir-like pad that swells when it is near. On the strike, a heavy rope-creak and a sticky
tearing sound. Inside: a pulse like a slow tide, sound muffled as if under water.

**Practical-FX look.** *Lifeforce*'s glowing, translucent effects; deep-sea creatures (siphonophores, glow-worms) as an '80s
practical puppet would build them: a foam-latex bell with fibre-optic beads (Winston and Bottin both used fibre optics for glints).
Giger's *Alien* derelict colour: bone-white over blue-violet.

**Engine build.**
- The bell is a lathe with a vertex wobble.
- The threads are thin quads with an additive bead sprite on instanced beads, as in the concept page: 420 beads in one InstancedMesh.
- The three grab threads are ropes from `12c_tentacles.js`.
- The hoist is a new pose layer: her pelvis follows a winch curve and her legs kick on the existing spring physics.

Feasibility: **medium-low**:
- The interior runs upward, which re-orients the gullet and stomach frames and every `tubeShot` / `stoCam` lens.
- Translucent sorting in three r128 (keep it opaque plus emissive fresnel; the concept page uses true alpha only for the bell).
- The bead threads cost fill-rate on phones.
- Keeping the camera on her face while she is hoisted needs new lenses.

The most visually novel of the three, and the most expensive.

### Comparison

| | A · Mother Bloom | B · The Idol | C · The Lantern |
|---|---|---|---|
| novelty | low (evolution) | high | very high |
| suspense potential | medium (it's obviously a plant) | **very high** (the room *is* the monster) | high (light and voice) |
| lure clarity | scent + glow | **false treasure**: the pulp trope, instantly read | glow + voice mimicry |
| restraint staging (wrists / ankles / waist) | tendrils, as now | two palps: wrist and waist, naturally limited | three threads: wrists and waist (the hoist) |
| interior reuse | ~95 % (re-skin) | ~75 % (re-skin + re-routed gullet) | ~60 % (inverted, translucent) |
| layout change | none | the gullet goes into the wall | the gut goes up; a new set (the well) |
| new systems | spadix | plate rig, leg IK, gastroliths | hoist layer, bead threads, translucency |
| effort (passes 3 to 8) | ~5 sessions | ~8 sessions | ~10 sessions |

**Recommendation: B, The Idol**, with A's nectar and sap language kept for the plant life round it (daughter pits as set dressing and
false alarms):
- It makes the suspense structure work best. Every wide shot of the temple contains the monster, so the audience scans the frame,
  which is exactly the dread we want.
- Its lure is the clearest pulp image (a hand reaching for gold in a stone mouth: the poster).
- Its anatomy limits restraint naturally to the hand that reached and the waist.
- It reuses the interior systems with a re-skin and one re-routed curve.

C is the strongest "wow" and could be a later chapter or a sequel (the Star Well). A is the safe fallback if the schedule tightens.

---

## 3. Structure: the beat sheet (about 150 s on the game-over path)

The timings are scene seconds, a proposal. The current `T_*` constants are renamed and moved, never edited downstream (see ARCHITECTURE.md).
**[A] [B] [C]** mark per-monster variations. ▶ marks a player-choice window, which keeps the current branch machinery (`escapeAt`, branch time).

### Prologue: the expedition (0 to 48 s). Suspense only; the monster is never fully seen.

| t | beat | notes |
|---|---|---|
| 0 to 6 | **Cold open: the last tape.** Found-footage insert at 4:3 with a tape counter: the earlier expedition's lamp swinging, a man's voice ("...it's beautiful..."), the image tears. Smash cut to black, then the title card (the existing VHS box). | Sound carries it. The image stays abstract: no victim on screen. [A] amber nectar glow. [B] gold glinting in a mouth-shaped dark. [C] a curtain of stars. |
| 6 to 14 | **Arrival at dusk.** A steadicam prowl through ferns, then a crane up to the temple. She checks a compass and her ears swivel. | The existing establishing shot, re-timed. Score: the drone only. |
| 14 to 22 | **The abandoned camp.** A torn tent, an overturned lantern, a mess tin with the food still in it. She finds the **journal**. | Journal inserts (paper texture, handwriting font, about 3 s each): the last three entries, per monster. [A] "The Mother Bloom flowers only after it has fed." [B] "The Idol of the Mouth. Gold, real gold. The face is not where Ruiz drew it yesterday." [C] "Ruiz is calling from the well. Ruiz has been dead two days." |
| 22 to 30 | **Traces of earlier victims.** | [A] a hat glazed in hardened sap, half-swallowed by a root. [B] a trail of coins; the moulted, split face lying hollow in the courtyard. [C] a lamp hanging in mid-air; clean bones in a ring. |
| 30 to 36 | **False alarm 1.** Something moves in the ferns: a smash zoom, the machete up. A howler monkey bursts out screaming. She laughs, shaky. | The classic cat scare, on a stinger in the score. |
| 36 to 42 | **Glimpse 1.** Wide: she walks past it. The audience sees it; she doesn't. | [A] the petals breathe and the bud turns to her lamp. [B] the face's eyes are now open, and they close as she turns. [C] the "stars" in the shaft drift. |
| 42 to 48 | **False alarm 2 + glimpse 2.** A bird lands on [A] a petal / [B] a pillar / [C] a thread and does not leave. A hard cut back shows the perch empty. | Insert, 1 s. A pulse in the score. |

### Act I: the lure (48 to 75 s)

| t | beat | notes |
|---|---|---|
| 48 to 58 | **The lure finds her.** | [A] the scent: her nose twitches, pupils dilate (`FACE.pupil`), motes in the gel light; she follows the drip. [B] the gold: her lamp sweeps and catches the idol in the mouth. [C] the voice: "Over here..." in the dead man's voice; she answers. |
| 58 to 68 | **The approach.** A slow push-in on her face, intercut with the creature's POV (a distorted lens, a lens-tinted grade). She hesitates twice: two false starts. ▶ **Choice 1: Reach / Wait / Back away** (a 3 s window). | Reach: the main path. Wait: a 4 s delay, during which the tell becomes obvious, then the strike comes anyway (a slower trap). Back away: it strikes early from behind, a surprise (Act II starts with her facing away). |
| 68 to 75 | **The last second.** Silence (the score drops out). A close-up of her hand reaching for [A] the bud / [B] the idol / [C] the lamp on the thread. | The "Please" beat of the current film moves here, as a whisper. |

### Act II: the trap (75 to 90 s)

| t | beat | notes |
|---|---|---|
| 75 to 78 | **The strike.** A smash cut to a wide, a 2-frame white flash, the roar. | [A] the tendrils take her ankle and wrist, the petals rise. [B] the face lifts, the mandibles swing, the legs unfold, the palps take her wrist and waist. [C] the threads contract on her wrists and waist and she is lifted off her feet. |
| 78 to 84 | **The reveal.** The first full view of the creature, from behind her shoulder, then a reverse on her face. Slow motion at 48 fps on the reverse (`timeScale` 0.5 for 1.2 s). | The poster frame. |
| 84 to 90 | **The drag.** | [A] across the petals to the lip (the current drag line). [B] toward the mouth across the steps. [C] up, her boots leaving the ground; the lamp falls past the camera. |

### Act III: the struggle (90 to 118 s)

| t | beat | notes |
|---|---|---|
| 90 to 100 | **The fight.** She braces, kicks, and gets the machete out (the current `T_SLASH` staging). | The restraint beats use only wrist, ankle and waist anchors. |
| 100 to 106 | ▶ **Choice 2: Cut / Flare / Brace** (a 3 s window). | **Cut** severs one restraint. [A] the tendril bleeds sap. [B] the palp. [C] a thread snaps and its beads spill like pearls. **Flare**: [A] the petals flinch from heat. [B] the eyes are dazzled. [C] **works best**: the light confuses its lure. **Brace**: buys time, nothing more. |
| 106 to 112 | **The partial escape.** A correct choice frees one limb: she crawls, gains a metre, reaches for the journal or the gun-case. | The audience believes for 4 s. |
| 112 to 118 | ▶ **Choice 3: Run / Fight / Hide** (a 2.5 s window, only if Choice 2 succeeded). | **Run + success**: Ending 1. **Fight + flare**: Ending 3. Anything else, or no input: Ending 2 (the main path). |

### Act IV: the swallow, and Ending 2, the game over (118 to 160 s)

Re-staged from the current Act IV, from `T_IN` to `T_STILL`, at its current lengths (about 20 s). The camera stays on her face, except
the wide shots of the tube taking her.
- [A] As now, the nectary stomach in amber.
- [B] Horizontal into the wall, the ratchet oesophagus, the gizzard with stones grinding.
- [C] Upward, through the translucent neck, into the lantern crop.

The fight continues inside: the brace, the claw back up the tube, the slip. That is the current `herS` clock.

Then **T_BLACK**: a cut to black at the clench. No acid, no damage on screen. The aftermath (`T_BONES` becomes **relics**): her hat and
journal added to the earlier victims' things, wide and still.
- [A] The plant flowers: a new pale bloom opens on the spadix.
- [B] The face settles, a new coin in the trail.
- [C] A new voice in the well: hers.

End card plus the stats.

### Ending 1: Escape (Run, after a successful Cut or Flare)

She sprints for the treeline. A steadicam pull-back, the creature's roar behind her. Dawn on the ridge, and she sits, shaking.
**The sting** (the '80s rule):
- [A] a sap-glazed seed pod clings to her pack strap, splits, and a tiny pale root unfurls;
- [B] a gold coin in her pocket that she didn't pick up;
- [C] she hums a tune, and a moment later, from the jungle behind her, something hums it back.

### Ending 3: Burn it (Fight, with the flare)

Carpenter's pyrrhic ending. She jams the flare into the lure: [A] the spadix, [B] the esca, [C] the core. Fire, then a slow-motion
explosion of sap, stone dust or light. The temple's face collapses and she crawls out. A wide at dawn: the ruins are burned and quiet.
A final push-in on the ashes: [A] the nectar starting to glow again, [B] the eyes in the rubble roll open, [C] the well below the rubble
full of tiny lights.

Endings 1 and 3 stay on her face throughout. Ending 2 cuts to black before anything happens to her.

---

## 4. Shot-language plan

The '80s grammar, per act. Lenses as `shotList` rows in `14_camera.js`. Lighting is added as `vhs80Frame` presets per act (`16b_vhs80.js`).

| act | camera grammar | lighting setup (VHS80 gels) |
|---|---|---|
| Cold open | Locked-off, 4:3 crop, handheld wobble in the insert only. A smash cut to the title. | A single practical lamp, everything else black. A tape-damage flash. |
| Prologue | **Steadicam prowls** (spline-follow at walking pace, 1.2 m high, a slight float). Slow **crane-ups** to reveal the ruins. **Rack-focus** inserts (the journal, the traces; DOF in a simple post). Glimpses in **deep-focus wides**, with the creature placed in the frame's dead corner (the audience finds it). | Dusk amber key, low and raking. A violet sky fill. A magenta rim from behind. Her lamp is a warm practical, a point light that reaches the world but not her skinned meshes (her face light is the gels; see ARCHITECTURE "Gels"). |
| False alarms | **Smash zooms** (a 0.15 s FOV punch, 45° to 25°), a whip-pan. An eye-line cut to the threat, then the reveal of something harmless. | A strobing flash of lightning (2 frames, the existing `flash`) on the cat scare. |
| Act I: lure | **Slow push-ins** on her face (`grabPush` stretched to 6 s). **Creature POV**: a fish-eye barrel distortion in post, a lure-tinted grade (amber / gold / violet), breathing camera bob. A **Dutch angle** that increases 2° a shot as she gets closer. | The lure becomes the key light: [A] amber from the bud, [B] gold bounce up onto her face from the idol, [C] cool violet from above. The gels intensify, and the teal kicker swings to her face side. |
| Act II: trap | **Smash cut** to a wide on the strike. **Slow-mo** reverse (0.5×, 1.2 s) on her face. A crash zoom on the creature's eyes / mouth. Hard shake (the existing `shake`). | A white-flash frame, then the **red emergency** look: the magenta gel to full, the key out. [B] the eyes glow amber. [C] the core flares. |
| Act III: struggle | **Handheld close** on her face and hands (a shake layer at 6 Hz, low amplitude). Inserts only of **hands, wrists, ankles** at the restraint point. Over-the-shoulder from behind the creature, toward her face. The choice windows **hold** on her face with a slow push. | A strobing alternation of magenta / teal, as if from the creature's pulsing glow. A sweat sheen (`WEARU.uSweat`) at maximum. |
| Act IV: swallow | The current tube shots (`tubeShot`), kept and re-pointed. On her face from ahead of her in the tube, "Losing it" as she is taken away. No inserts. | The gut's magenta / acid-teal split. [C] backlit translucent walls in violet. |
| Endings | E1: a **steadicam pull-back** as she runs, then a still dawn wide. E2: a **slow dolly back** from the relics, a still frame, then the card. E3: slow-mo fire, then a dawn wide, then a final **push-in** sting. | Dawn: pale peach key, the gels off. Fire: an orange point light flicker. The sting re-introduces one gel colour in the last 2 s. |

General rules:
- Cuts on action.
- No camera movement that travels along her body. A lens that moves past her moves from face to face or wide to face.
- At most 4 Dutch-angle shots in the film.
- Slow-mo at most three times.
- The creature is seen in full first at the reveal, 78 s in, more than halfway through.

---

## 5. Production plan

Effort is in "sessions" (one focused agent pass of about 1 to 2 hours, including its render checks). Order assumes direction B; A and C
change passes 3 to 7 as noted.

| # | pass | effort | reuse / rebuild |
|---|---|---|---|
| 1 | **Decisions + timeline skeleton.** Lock the direction and the endings. New `T_*` constants for the 150 s structure in `01_core.js`, with placeholder shots and pose holds so the whole film plays end to end as a blockout. | 1 | Rebuild the timeline; reuse every system against new constants. |
| 2 | **Layout + set.** The temple layout for the new path: the camp, the trace stations, the creature's wall / pit / well. Moves `02_layout.js` (needs sign-off). The PS1 + detailed world for the new set pieces. | 2 | Reuse 05z / 06a builders and textures. New: the camp, the moulted face (B), the well (C). |
| 3 | **Creature exterior: model.** B: the plate rig, mandibles, rolling eyes, flesh blob, 4 legs. (A: the spadix, the re-proportioned petals. C: the bell, threads and nodes.) Both sets. | 2 | Reuse `fleshify`, `fleshTex`, teeth builders. Rebuild the silhouette. |
| 4 | **Creature exterior: animation.** Dormant breathing, tells, the wake, the strike, and settle springs (`sbSpring`). Leg IK (B), the hoist winch (C). | 2 | Reuse `07b` springs. New small IK. |
| 5 | **Restraints.** Palps / tendrils / threads on the `12c` rope solver, targets limited to wrists, ankles and waist. A new `tools/restraint_check.js` asserts the coils touch nothing else. | 1.5 | Reuse the `12c` solver and `11b` proxy. New targets and the check. |
| 6 | **Interior re-skin + re-route.** Gullet curve and stomach frame for B (into the wall) or C (up). Re-skinned textures (chitin hoops, gizzard, gastroliths). Tentacles become palps. Re-run `clip_check.js` and `cam_lens.js` until clean. | 2.5 | Reuse 07a/07b/12a/12c wholesale. Rebuild curves, paint, the pool shader. |
| 7 | **Her performance.** New poses for the prologue (journal reading, flinch, reach, the hoist for C), face tracks for suspense (`FACE_TRACK`: wary, startled, entranced by the lure, terror), new barks. `WEAR` re-timed; the content rule stays as it is. | 2 | Reuse the rig, `FACE`, `WEAR`, physics. New keyframes. |
| 8 | **Prologue content.** Journal inserts (a paper canvas, a handwriting font fallback), traces, false alarms (the monkey: a simple PS1-style animal), glimpse staging. | 1.5 | New props in 09; reuse the particles and vines. |
| 9 | **Choices + branches.** Three choice windows, three endings, the HUD prompts (`00_page.html`, minimal), and the branch clock generalised from `escapeAt`. `seek_test.js` across every branch. | 2 | Reuse the branch machinery; generalise it. |
| 10 | **Camera.** The new shot list per section 4: steadicam splines, creature POV (a post barrel + grade), slow-mo `timeScale`, smash zooms. `cam_survey` / `cam_lens` with the new "face visible" rule. | 2 | Reuse `shotList`, `gutSafe`, the tools. |
| 11 | **Sound + score.** The creature signature (section 2), the voice mimic (C), score cues per act, silence beats, the stinger. | 1.5 | Reuse `03_audio.js`'s synth and bed architecture. |
| 12 | **Look + cards.** Per-act VHS80 lighting presets, the cold-open insert treatment, new poster / title / end cards with the chosen tagline. | 1 | Reuse `16b_vhs80.js` and the 15_post style 11. |
| 13 | **Performance + polish.** Budgets below, phone pass, `clip_all.js` over all branches, a reduced-motion audit, a content-limits audit (section 0 checklist), docs. | 1.5 | Tools as they are. |

Total: about **22 to 24 sessions for B**, about 18 for A and about 27 for C.

**Performance budgets.** These are targets; measure with `tools/perf_info.js`, which counts draw calls and triangles for both sets.

| | Detailed set (desktop, mid laptop GPU) | PS1 set (desktop) | phones (PS1 set forced, render scale ½) |
|---|---|---|---|
| frame time | ≤ 16.7 ms (60 fps) | ≤ 8 ms | ≤ 33 ms (30 fps) on a mid 2022 phone |
| draw calls | ≤ 260 | ≤ 90 | ≤ 90 |
| triangles | ≤ 650 k | ≤ 45 k | ≤ 45 k |
| creature exterior | ≤ 120 k tris, ≤ 25 draws | ≤ 6 k tris, ≤ 6 draws, textures ≤ 256² | as PS1 |
| soft body | 3 cages × ~200 nodes (as now), fine grids as now | every 2nd vertex (as now) | as PS1 |
| ropes | ≤ 8 ropes (6 now + 2 palps) | ≤ 8, 5 sides | ≤ 6 |
| C threads | ≤ 600 instanced beads, one draw, no alpha sort | ≤ 300 | ≤ 200, additive sprite off |
| shadows | 1 map at 2048² (key only) | off (blob shadow) | off |
| post | VHS80 at 1/1.75 res (as now) | as now | 1/2.5 res; grain and interlace kept, chroma taps 3 |

The rules from ARCHITECTURE.md stay: no per-frame rebuilds of big meshes (the concept page rebuilds small tubes every frame, which is
fine for a prototype but not for the film), canvas textures ≤ 1024², no external assets.

---

## 6. Open questions for the user

1. **Which direction?** A (safe, ~18 sessions), B (recommended, ~23), or C (most novel, ~27)? Or B with C kept for a later chapter?
2. **Length.** Is ~150 s right for the game-over path, or should the prologue be skippable (a "Skip to the temple" chapter button) so repeat players get to the choices fast?
3. **Choices.** Three timed windows with on-screen prompts, or a subtler design where the "choice" is reading the tell correctly (no prompt; react within the window)? And should a failed run restart at the last choice?
4. **Endings.** Is Ending 3 (burn it) in scope? It needs fire and collapse effects, about 1.5 extra sessions.
5. **Layout.** May `02_layout.js` change (it is frozen today)? B needs the gullet to run into the wall, and C needs the well and an upward gut.
6. **The cold-open victim.** Voice only, as planned, or a fleeting silhouette (still no harm shown)? A recurring partner character (voice on the radio) would make C's mimicry hit harder. Do we want one?
7. **The title.** Keep *Snaptrap* (it fits A best), or retitle per direction (*The Idol of the Mouth*, *Star Well*) with Snaptrap as the series name?
8. **Both model sets for the whole film**, or the prologue in the PS1 set only, to save time?
9. **Rating box and content audit.** Keep the fictional "R" box. Should the content-limits audit (section 0) become an automated check that runs in CI, alongside `clip_all.js`?
