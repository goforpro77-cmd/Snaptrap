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

## The gut lab: gullets, sphincters, stomachs

**Fight back** (or F): half a second of everything she has. The wall flinches and she wins 20 to 30 cm in a tube; it costs a third of her strength, so each one is worth less. **Whole way down** plays this gullet, then a sphincter, then a stomach. **Cuts** edits between the cameras on a fixed shot list. **Headlamp** leaves only the light on her brow. **Sound** is made live from the pressure, the wall's movement, her sliding and her heart; no voice. The **graph** draws squeeze and depth over the cycle, with the previous run dim behind it, so one change can be compared with the last. **Keep this one**, change anything, then **Swap with kept** flips between the two. **Hide controls** (or H) leaves only the picture, for recording. **Her body** has sliders for her height, torso, legs, arms, shoulders, build, head, hands and feet, ears and tail, and **Looseness**, which is how freely her neck, back, wrists, ankles, legs, ears, braids and tail get thrown about (0 is the old stiff body; her back bends along its whole length). **Flesh** is how much she gives: squeezed out of one place it swells in the next, and slams ripple through it.

Gullets only: **Reactive**: every patch of muscle feels her. About a tenth of a second after she holds it open, shoves it or drops past it, the muscle above that clenches and the muscle below goes slack. Pushed too far, a patch goes into spasm and can set off its neighbours; then it needs a second or two before it can fire again. Patches differ in strength, tire, and run late, hurry or hang. The wall also takes hold of her, stretches with her and tears loose, so she goes down in lurches. **Reflex** sets how touchy it is. All of it is drawn from the **take** number: each time round is a new take, **Hold this take** repeats one, and typing a number brings one back. **Clockwork** is the old muscle on its fixed rhythm; the times and distances in these notes were measured on it. The biggest difference from real swallowing was that these stood open like pipes with one ring running down. A real gullet is shut when nothing is in it, so now they are too: **Rests shut** is how tightly it closes above and below her. **Unrest** is how much it squirms in between: slow clenches wander up and down it all the time, and each time it feels her a pair of ripples runs off both ways. **Lumps** is how misshapen it is: every design has its own growths, pits and crooked folds. (Unrest and Lumps work in the sphincters and stomachs too.)

Test pieces for choosing from; none of it is in the film. Source: `tools/tentacle_concepts/gut.js`; checks: `node tools/gut_lab_check.js [design ...]`.

Her hips and shoulders are two weights on a rod; the wall is a lattice of springy muscle that presses on her, and that pressure holds, pushes and turns her. Her hands and boots really grip the wall and tire. How far she gets is not on a timer. In the gullets and sphincters her body gives way under it. The wall is wrapped on her actual outline and cut open on the camera's side. She has no hat in the tubes, so her face can be seen from above.

**Wall stiffness** and **Her weight** are sliders too: a heavier her goes further down, a lighter one can mostly hold on near the top, except where the wall itself carries her (Hand over hand, Feeler carpet).

**Empty** runs a design without her. **Inside** puts the lens in there with her. **Copy settings** gives one line that says exactly what is on screen.

**Flatten** sets how far she gives. At 0 the wall bulges around her; at 1 whatever part of her the muscle is on is pressed flat: legs straight and together, arms folded tight to her chest, shoulders rolled in, ears pushed together, to about half her width. **Squeeze** adds to it. Her skull gives least. While her arms or legs are pressed she loses her grip, so **Her strength** counts for much less than it did. Gullets and sphincters only. A thin wave squeezed hard mostly holds her where she is; a wide one has a real hold on her and hauls her down with it. The acid never comes above her shins.

### Wave gullet

**What makes it read:** rings of muscle travel down the tube, broad enough to close on about a third of her. When one crosses her it closes her up: legs straight and together, arms flat to her chest, ears pressed together. Between rings she gets her knees and hands out again. At the bottom by about 7 s.

**Try:** squeeze 1.8 for the hardest crush. Wave width 3: one long squeeze over all of her; 0.3 with squeeze 1.5: a thin ring that shoots her down in 5 s. Squeeze harder and she is crushed further, so she slips through more than she sticks; slime 0.5 is what slows her.

**For the film:** the closest to a real swallow, and the easiest to cut to a heartbeat.

**Cost:** about 13.4 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Barbed gullet

**What makes it read:** horny barbs all point down, like a sea turtle's throat. They lie flat while she slides and stand up when she climbs, so ground she loses stays lost. The closing ring takes her to the bottom in about 6 s.

**Try:** the Inside view: this one is built for it. Hardly any setting stops her.

**For the film:** it says 'one way only' without a word. The barbs catch and scrape; they never pierce.

**Cost:** about 11.8 ms of CPU a frame for physics and mesh, 186k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Corkscrew gullet

**What makes it read:** one thick fold winds down the tube and turns while a ring closes over it, so she is pressed flat and walked down like a screw. At the bottom by about 12 s.

**Try:** squeeze 0.6 to let her slip past the fold: down in 4 s. Wave width 3 for a fold with no way round it.

**For the film:** the most alien of the three, and it gives a reason for her to face the lens and then turn away.

**Cost:** about 11.8 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Purse-string

**What makes it read:** a pleated ring that clenches hard, gapes for under half a second, and clenches again. It cinches her legs, then waist, chest and neck. About 11 s.

**Try:** opening 0.8: a tighter fit, about 14 s. Slime 2: through in about three seconds.

**For the film:** closest to the rings the film has now, so it is the fair comparison.

**Cost:** about 13 ms of CPU a frame for physics and mesh, 109k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Iris

**What makes it read:** six thick flaps that slide over each other and twist shut like a camera iris. They bend down round her and press her flat as she passes. About 10 s.

**Try:** Empty and Inside together, to watch the flaps close. Opening 0.8 and she stays stuck.

**For the film:** the cleanest silhouette from above, and the least like an animal. Good for a door that shuts behind her.

**Cost:** about 12.6 ms of CPU a frame for physics and mesh, 112k triangles, 35 draws, explorer included (cloud machine, not a phone).

### Toothed ring

**What makes it read:** three uneven rows of hooked teeth that snap about once a second and point the way she is going. They fold flat against the wall where she is, then stand up again behind her. About 12 s.

**Try:** Slime 2: through in about three seconds. Tempo 1.6 for a chewing gate.

**For the film:** the most violent. The teeth grip and scrape; they do not cut her.

**Cost:** about 12.1 ms of CPU a frame for physics and mesh, 120k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Double gate

**What makes it read:** two rings that take turns. When the first opens the second is shut, so she drops into the gap, the first closes over her head, and then the second takes her boots. About 12 s for both.

**Try:** squeeze 1.5 for a harder crush at each ring. It no longer stops her.

**For the film:** the only one with a beat in the middle where she thinks she is through.

**Cost:** about 12 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Churning stomach

**What makes it read:** heavy folds. One side swings in and shoves her, then the other side answers, and she steps, braces and pushes back with whichever hand can reach.

**Try:** squeeze 1.5 for a real crush. Opening 1.25 and it can barely reach her.

**For the film:** the most like a real stomach. It throws her about, so it needs a wide shot.

**Cost:** about 13.6 ms of CPU a frame for physics and mesh, 114k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Gizzard

**What makes it read:** two ridged plates close from the sides and grind up and down. She holds them off with her arms until she has to turn sideways to fit.

**Try:** watch the gap in the corner reading while you change her strength.

**For the film:** the clearest threat of the three, and one she could jam with something.

**Cost:** about 9.2 ms of CPU a frame for physics and mesh, 114k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Honeycomb stomach

**What makes it read:** deep cells, like tripe. The whole chamber breathes slowly in and then closes on her from every side at once, for about a second.

**Try:** folds 0 against folds 2, to see how much the lining does on its own.

**For the film:** the best lining. It could be used on either of the other two.

**Cost:** about 11.3 ms of CPU a frame for physics and mesh, 114k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Hand over hand

**What makes it read:** clamps take turns like two hands on a rope. One shuts and folds up whatever part of her it has, carries her down, lets go and goes back for more. At the bottom by about 11 s.

**What moves her:** the wall itself travels while it grips, so her handholds go down with it. Climbing hard barely helps.

**Try:** tempo 0.5: slow and very deliberate. Slime makes almost no difference here, unlike the others.

**For the film:** the most purposeful swallow of them all. It looks like something that has done this before.

**Cost:** about 11.5 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Feeler carpet

**What makes it read:** the whole lining is soft feelers that stroke down fast and bend back slowly, with a closing ring behind them. She rides down at a steady pace, at the bottom by about 7 s.

**What moves her:** a constant drift of the wall under her, plus the ring.

**Try:** folds 2 for long feelers, 0 for stubble. Inside is the view for this one.

**For the film:** good for a slow scene: there is just no way to stay put. It is the heaviest to draw.

**Cost:** about 13.6 ms of CPU a frame for physics and mesh, 198k triangles, 32 draws, explorer included (cloud machine, not a phone).

### Suction

**What makes it read:** the tube snaps thin and pleats round her, flattens her, and yanks her down in gasps about every two seconds. About 2.3 m in 15 s.

**What moves her:** a pull that only works while her body seals the tube, so a tighter fit pulls harder and also holds harder.

**Try:** squeeze 1.5: slower, about 1.8 m in 15 s. Weight 0.5: she stays near the top.

**For the film:** jerks make strong cuts, and it needs a sound: a wet gulp of air.

**Cost:** about 12.1 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Stretch sock

**What makes it read:** thin wet skin far too small for her. She is pressed flat the whole way, arms folded in and ears together, and slides down evenly. At the bottom by about 9 s.

**What moves her:** the skin is weak but always stretched, so it has all of her at once. Nothing to push off.

**Try:** slime 0.5: she creeps, about a metre in 15 s. Flatten 0 against 1 shows the difference most clearly here.

**For the film:** the best outside view. Seen from outside the creature this is the bulge travelling down its neck.

**Cost:** about 13 ms of CPU a frame for physics and mesh, 109k triangles, 28 draws, explorer included (cloud machine, not a phone).

### Gristle hoops

**What makes it read:** stiff rings every 27 cm with soft wall between. Each one cinches the part of her it is on, then lets it through. At the bottom by about 7 s.

**What moves her:** the rings are hard edges she can hold on to between squeezes.

**Try:** squeeze 1.5 or opening 0.8: she takes twice as long.

**For the film:** a ladder she could plausibly climb. Good if you want her to nearly get out.

**Cost:** about 12 ms of CPU a frame for physics and mesh, 109k triangles, 28 draws, explorer included (cloud machine, not a phone).

### Slime chute

**What makes it read:** a slick tube with gentle bulges and a light closing ring. The smoothest and nearly the fastest way down, at the bottom by about 6 s.

**What moves her:** gravity and slime, with a light ring to keep her folded.

**Try:** opening 0.8: a tight fit, and more than twice as slow.

**For the film:** the calm one: use it between two harder shots.

**Cost:** about 12.4 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Pouches

**What makes it read:** a string of chambers with a tight neck between each. She has room to move, then the neck below opens and she is fed into the next. At the bottom by about 12 s.

**What moves her:** necks opening on their own clocks; she waits in the pouch until one lets her through.

**Try:** wave width 3 for long necks and hardly any pouch; 0.3 for thin pinches and room between.

**For the film:** gives you pauses for acting. The pouch closing over her head is a shot.

**Cost:** about 11.3 ms of CPU a frame for physics and mesh, 109k triangles, 28 draws, explorer included (cloud machine, not a phone).

### Flat press

**What makes it read:** the tube is a flat slit that slowly twists on the way down and presses from two sides, with a ring closing over that. At the bottom by about 8 s.

**What moves her:** front-and-back pressure with open space at the sides, plus the twist.

**Try:** squeeze 1.5 or opening 0.8: nearly twice as slow.

**For the film:** reads as claustrophobic straight away, and the wide side leaves her face and hands clear to the camera.

**Cost:** about 12.3 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Knuckles

**What makes it read:** blunt lumps of muscle punch in and out all over, each on its own clock, so she is knocked side to side on the way. At the bottom by about 11 s.

**What moves her:** many small uneven shoves, with a ring closing over them.

**Try:** tempo 1.7 for a beating. Wave width 0.3 leaves mostly the knocks.

**For the film:** the roughest ride. Good for a creature that is angry, or chewing with its throat.

**Cost:** about 15.9 ms of CPU a frame for physics and mesh, 109k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Gag reflex

**What makes it read:** it swallows her, chokes on her, and heaves her back up, over and over. She is flattened going down and again coming up. She reaches the bottom by about 6 s, and later heaves lift her only a little.

**What moves her:** the swallow runs backwards for about a second and a half in every five and a half.

**Try:** opening 0.8: the heaves show more, and she is slower to go down.

**For the film:** the only one that sends her back up. It pairs with her fighting, or jamming something in it.

**Cost:** about 12.5 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Wringer

**What makes it read:** spiral folds twist one way and then the other like a wrung cloth, flattening her at each end of the twist. About 2 m in 15 s.

**What moves her:** the twist flattens and turns her, then lets go in the middle, and that is when she drops.

**Try:** squeeze 1.5: slower, and wrung harder.

**For the film:** an ugly, muscular motion nobody will have seen. Better in short shots.

**Cost:** about 12.5 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Writhing gullet

**What makes it read:** the whole tube snakes from side to side with a ring closing down it, and she is bent and pressed along with it. At the bottom by about 5 s.

**What moves her:** the middle of the tube moves, so her hips and shoulders are shoved in different directions.

**Try:** tempo 0.5 for a heavy creature, 1.6 for a panicking one.

**For the film:** says the creature is moving too. Match it to a shot of the outside thrashing.

**Cost:** about 12.5 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Constrictor

**What makes it read:** one thick coil that tightens a notch every time she lets a breath go and never gives any back, until it lets go all at once and she drops about a third of a metre. About 1.5 m in 15 s.

**What moves her:** the coil's hold, then her own weight in the moment it opens.

**Try:** squeeze 1.6: about half the distance, crushed most of the way. Fight back just after it lets go.

**For the film:** the audience can learn the rhythm: breathe out, lose a notch.

**Cost:** about 12 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Slammer

**What makes it read:** hard bands that slam shut one after another, hold for a second, and drop open. About 2.5 m in 15 s.

**What moves her:** friction while the bands are shut; gravity in the gaps.

**Try:** tempo 1.6 for a hammering; the Top view to see the doors go one behind another.

**For the film:** the most mechanical one: closer to a machine than a throat.

**Cost:** about 14 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Staggered slabs

**What makes it read:** thick slabs that shove in from alternating sides, so the tube turns into a zigzag. At the bottom by about 11 s.

**What moves her:** sideways shoves, with a ring closing over them.

**Try:** squeeze 1.6: slower, and bent harder. Empty shows the zigzag best.

**For the film:** reads clearly from the side, even in silhouette.

**Cost:** about 15 ms of CPU a frame for physics and mesh, 109k triangles, 29 draws, explorer included (cloud machine, not a phone).

### Rib cage

**What makes it read:** half hoops of bone from either side that close past each other like the fingers of two hands, hold her, and open. About 2 m in 15 s.

**What moves her:** the clench holds her; she slides each time it opens.

**Try:** wall stiffness 2.5; Headlamp and Inside.

**For the film:** bone instead of muscle. It would suit something that has eaten explorers before.

**Cost:** about 13 ms of CPU a frame for physics and mesh, 109k triangles, 31 draws, explorer included (cloud machine, not a phone).

### Gauntlet

**What makes it read:** three rings, one after another, out of step, so there is always one shutting on some part of her. About 2.6 m in 15 s, with the third still on her.

**What moves her:** each ring passes her on in its short gape.

**Try:** tempo 1.5; the Top view.

**For the film:** a set piece: three chances to get out and three failures.

**Cost:** about 16 ms of CPU a frame for physics and mesh, 109k triangles, 27 draws, explorer included (cloud machine, not a phone).

### Turning slot

**What makes it read:** a slit instead of a ring. It gapes, clamps flat, and turns a quarter before the next one. Through by about 9 s.

**What moves her:** she drops when it gapes.

**Try:** squeeze 1.6; the Top view, where the turn shows.

**For the film:** unlike any other mouth in here, and simple enough to read in one shot.

**Cost:** about 14 ms of CPU a frame for physics and mesh, 109k triangles, 30 draws, explorer included (cloud machine, not a phone).

### Battering

**What makes it read:** fists of muscle that punch in from a new side about every two thirds of a second. She is knocked about and shoves them off.

**What moves her:** the blows on her hips and shoulders; her hands push the wall back.

**Try:** tempo 1.6 for a beating, 0.5 for single heavy blows.

**For the film:** a fight she can see coming, in a space where she still has her feet.

**Cost:** about 14 ms of CPU a frame for physics and mesh, 114k triangles, 30 draws, explorer included (cloud machine, not a phone).
