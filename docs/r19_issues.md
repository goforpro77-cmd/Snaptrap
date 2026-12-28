# Round 19: independent review, 19 s to the end (qa19)

**Update 18: the near-brush fix on dev head `c606e4f`, both models.** Only "The second one (close)", 110-113.3 s, was checked. Stills: `docs/img/r19/qa/dev_c606e4f/`.

# The near-brush on dev head, measured as drawn

**The height is fixed. The distance is not, and the end of the shot has got worse.** Measured every frame with `tools/qa19_brush_gap.js`: B's mouth as drawn to her head as drawn. The hold is 110.6-112.7; times are in real seconds.

| During the hold | Detailed, v41.06 | Detailed, now | PS1, v41.06 | PS1, now |
|---|---|---|---|---|
| Closest to her skin | 8.9 cm | **7.9 cm** (111.75) | 10.4 cm | **9.5 cm** (111.30) |
| Closest, hair included | 7.5 cm | 6.3 cm (111.75) | 10.1 cm | 7.0 cm (111.30) |
| Average distance to her skin | 12.4 cm | 12.7 cm | 13.4 cm | 15.6 cm |
| Middle of the mouth above the base of her head (her cheek is at about 8 cm) | 27 cm | **6 cm** | 30 cm | **11 cm** |

| Whole shot, now | Detailed | PS1 |
|---|---|---|
| Time 5-8 cm from her skin | 0.03 s (one frame) | 0.03 s (one frame, at the end) |
| Time 5-8 cm, hair included | 0.53 s, longest stretch 0.17 s | 0.07 s |
| Closest the drool gets to her head | 8.3 cm (110.48) | 10.4 cm (110.48) |

- **Why the claimed numbers differ:** `EVS_CLR` still reads 6-7 cm for most of the hold while the drawn gap to her skin averages 13-16 cm.
- **It does not hold still.** The mouth's height swings between 12 cm below the base of her head and 20 cm above it, and it flips from side-on to flat at 112.3 and back at 112.7 (14-18 cm in one frame). It fidgets where it should hover.

**The end of the shot, 112.85-113.28 (new issue 66, acid18):**

- At 112.86 the open mouth sweeps across the lens and covers her body and part of her face.
- B then swings behind her and jumps: 50 cm in one frame at 113.05 and 59 cm at 113.25 on detailed, 31 cm at 113.23 on PS1. v41.06 had no jump over 50 cm.
- From 113.2 to the cut its bulb fills the middle of the frame in front of her head.
- **The last frame before the cut (113.275):** 6.3 cm from her hair and 12.8 cm from her skin on detailed; 7.5 cm on PS1. Nothing touches her as drawn. The film's own check reads 2.7 and 2.1 cm there. I did not see the 0.7 cm that acid18 reports.
- **Fix:** let B back away on the side it came from, and hand over after the cut.

**Her mouth at about 112.2 (62, face20):** yes, on detailed it reads as a smile. The corners turn up at 111.96-112.21, with the pale yellow tongue showing. At 111.0 the same mouth reads as a scream and at 111.5 as a grimace, and both are right. PS1 does not smile.

---

**Update 17: v41.06, the everter near-brush measured, flash_check and orbit views.** Dev `19fac2a`, both models. Stills: `docs/img/r19/qa/v106b/`.

# The near-brush, flash_check and orbit views on v41.06

## The near-brush misses its target (new issue 65, acid18)

**The target was B's mouth 5-8 cm from her cheek for about 1.5 s. It never gets that close to her skin, on either model, and it is beside her temple, not her cheek.** I measured every frame of "The second one (close)" from the mouth as drawn to her head as drawn. Times are in real seconds.

| "The second one (close)" | Detailed | PS1 |
|---|---|---|
| Closest to her skin | **8.9 cm**, at 111.68 | **10.4 cm**, at 111.40 |
| Closest to anything on her head, hair included | 7.5 cm, at 111.68 | 10.1 cm, at 111.40 |
| Time within 8 cm of her skin | 0 s | 0 s |
| Time within 8 cm, hair included | 0.27 s | 0 s |
| Longest time within 12 cm of her skin | 1.2 s | 0.8 s |
| Closest the drool gets | 5.2 cm, at 111.05 | 5.1 cm, at 111.05 |

- **Why:** the film's own clearance check (`EVS_CLR`) reads 5.2-5.8 cm for the whole hold, so the code believes it is on target. That check uses simplified shapes for her body and the mouth, not what is drawn.
- **It is also too high.** During the hold the middle of the mouth is about 31 cm above the base of her head; her cheek is at about 8 cm. On screen it hangs up and to the side, so it reads as looking past her.
- **Fix:** bring the mouth down by about 20 cm, level with her cheek, and set the 5-8 cm on the drawn head. `tools/qa19_brush_gap.js` gives the reading.

**A comes closer than B does.** At the start of "It rears over her", 107.4-107.6, A's mouth passes right in front of her face: 3.0 cm from her skin on detailed, 2.5 cm on PS1, and under 5 cm for 0.23 s and 0.13 s at a stretch. It does not touch her. It is quick and it works; keep it.

## 98-114 frame by frame

- The unroll (98.9-102.9) is smooth and is the best part of the sequence.
- "Her face: it unrolls at her": she now turns once, the short way.
- The cone-shaped elbow at 98.0-98.8 is still there (55).
- No jumps, no contact, and nothing passes through her.

## flash_check: no flashes, no flicker, no flash cuts

Four runs, both models, `color` and `vhs80`, 60-142 s, 3351 frames each.

- **Whole-frame flags:** only at 125.08-125.11, detailed, the sprayer crossing the lens (54).
- **Single-region flags:** most are at 70.07-70.6, her arms close to the lens. The one at 128.68 on PS1 is the cut to the next shot. I did not look at the others one by one: 61.95-62.9, 68.9, 76.0, 90.9.
- **Dark:** 132.96-133.13, the scripted fade.

## Orbit views

- No limb through a wall and no holes in the wall, in the frames I viewed.
- The coil sits at her waist from every side.
- **56 is still there:** from the side she sits on air at 106-113. The film lens mostly hides it.

---

**Update 16: review of v41.06, 60 s to the end, both models.** Dev `19fac2a`, played continuously. Stills: `docs/img/r19/qa/v106/`. v41.05 was not reviewed separately.

# Review of v41.06, 60 s to the end

**The best build of this stretch so far.** Four of the ten problems from v41.04 are fixed, including the coil, and the glassy look is mostly gone.

## Fixed

| # | What | Checked how |
|---|---|---|
| **50** | The waist coil now sits on her bare waist, under the hem of her top, on both models | By eye from the front at 124.7-126; once it has settled (from 124.5) its highest ring is at 0.144 in her spine bone's frame, where it was 0.32 |
| **52** | "The roof lets go": she stays in frame through the whole hit | By eye, 115.8-118.8 |
| **53** | No jungle light in the flooded stomach | By eye, 137.3-138.1, both models |
| **61** | The machete can be followed from her hand until it drops towards the wall | By eye, 96.3-96.7 |
| **57, mostly** | Her shirt and fur look solid in nearly every shot. A little of the amber glass is left on her chest at 127.8-131 | By eye |

"Her face: it burns" also works now: brows down, eyes shut and then wide on detailed, a clear wince on PS1. "Die, just die" shows her face.

## Still wrong, worst first

| # | Shot, time | What is wrong | Fix | Owner |
|---|---|---|---|---|
| **62 (new)** | "At the surface", "The surface closes", "Under", 128-130.5, detailed | Her open mouth is filled with the same pale yellow as her face, so her last scream looks like a beak or a plug. PS1 has a dark mouth and reads properly | Dark inside the mouth, with the tongue low and darker than her fur | face20 |
| **59** | Arms and back, 118-131 | The acid damage is now a pale grey lace pattern. It looks like crochet or lichen, still not like a burn | Raw red centre, dark rim, soft edge; no pale lines | wear20 |
| **54** | "Spat back (her face)", 125.0-125.08, detailed | The sprayer still crosses the lens as the shot opens and covers her face | Start it clear of the lens | acid18, cam19 |
| **55** | "The wall has the blade", 98.0-98.8, both | Her near arm still ends in a sharp cone at the elbow, the biggest shape in frame. Only the machete's handle shows | Lower the elbow; turn the lens to show the blade | ev19, cam19 |
| **58** | "The roof lets go", 116.8-117.9 | The streams in "It spews by her" now read as liquid. The roof's splash still breaks into stiff pointed pieces, like corn husks. You already have the deluge down as too faint | Round the ends, and join the pieces into a sheet running down her back | spew21 |
| **60** | "It spews by her", 113.6-114.1 | Her tail still hangs in front of her, between her legs | Swing it out to one side | lab18 |
| **63 (new, small)** | "Burns", 119-120.1, detailed | A lumpy brown shape hangs from her mouth to her chest. I cannot tell if it is a drip or her hand | If a drip, make it thinner and clearer; if her hand, show the fingers | wear20, end20 |
| **64 (new, small)** | "Spat back (wide)", 123.4-123.7, detailed | The pale strands at top right fold into sharp zigzags, like bent wire | Smooth them, or hide them for those frames | sto19 |

The bright pink mouth at 87.8 is on your list already; I see it too.

## Tool checks

- **Limbs:** no new jumps. The large ones are still at the cuts and in the known grab at 71.0-71.6.
- **Her head and the creature mouths:** her head never jumps, and no mouth moves over 0.5 m between frames.
- **Wall:** the body check flags her braid 6-9 mm into the throat wall at 64.7-64.85 on detailed. I could not see it in the film. The larger readings at 61.4-65.9 are at the hand-over into the stomach, the known misreading.
- **Not checked:** flash_check and orbit views on this build, sound, and phones.

**Content:** nothing to flag.

---

**Update 15: review of v41.04, 60 s to the end, both models.** Dev `005cc0e`, played continuously. Stills: `docs/img/r19/qa/v104/`.

# Review of v41.04, 60 s to the end

## The glassy look (new issue 57)

**Yes, it is in most of the stomach shots, on both models, and it is not real transparency.** Every material on her is fully opaque. She looks like glass because of how she is lit and coated. There are two separate causes.

| | Pale and milky | Dark amber |
|---|---|---|
| Clearest in | "The second one (close)", 110-113 | "Her face: it burns", 119-120.3; "Spat back", 123-126; "Under", 130-131.5 |
| Since | Already there in v40.30, the oldest build I tested | "Under" from v41.00; "Spat back" and "At the surface" from v41.03; stronger in v41.04 |
| Cause | The mucus coat (`uHerWet`, `src/16d_bold_her.js`). With it at zero, her shirt is solid cloth again at 110.9 | The acid wear (`snaptrap-wear20`). With it off she goes back to pale in "Spat back" and "Under" |
| Fix | Keep the wet shine to narrow streaks and highlights, not a sheet over the whole shirt | Darken only where acid landed, and leave the rest of the cloth and fur its own colour |

**The burn shot needs light as well.** At 119.5, taking off any one coat changes little, and taking off all five helps only partly. Turning wear20 off makes her paler, but her chest still looks like glass. What is left is a dark front with bright edges, which is how glass looks. It needs a soft light on her face and chest from the lens side. Raising the existing fill colour (`uHerFill`) in my test was not enough. VHS is not the cause: the look is there before that pass (still 10).

## Worst first

| # | Shot, time | What is wrong | Fix | Owner |
|---|---|---|---|---|
| **57 (new)** | Most stomach shots, worst at 119-120.3 | She looks like amber glass; see above | As above | wear20, lab19, face20 |
| **50** | "Spat back (wide)" to "Under", 123.5-131.5 | The old coil is back round her ribs, above the navel, as you said | Lower the coil itself; the binding setting does not move it | sph18 |
| **52** | "The roof lets go", 116.6-118.3 | She folds below the frame for about 1.7 s of film time. We see one arm, her tail and the liquid, so the biggest hit happens to nobody | Lower the lens, or stop her fold at chest height | cam19 |
| **58 (new)** | "It spews by her" and "The roof lets go", 114.1-118 | The liquid now breaks up well in the air, but it looks solid. The drops read as beans, the splash on her shoulder as a bunch of petals, and the roof's sheet at 116.5 as a piece of cloth | Make thin parts see-through, join the splash lobes with a web, and let the edges tear into drops | spew21 |
| **53** | End of "Later: the chamber, flooded", 137.9-138.17 | The jungle's light still comes on in the stomach: yellow pool, teal wall, pale pillar. Weaker on PS1 | Hold the stomach's light until the cut | fix18, cam19 |
| **59 (new)** | Arms, 122-131 | The dark patches do not read as wounds. The black and grey blotches with pale edges look like lichen or camouflage cloth | Red, raw centre, darker rim, soft edge; keep grey for the cloth only | wear20 |
| **54** | "Spat back (her face)", 125.0 | A sprayer still covers her face as the shot opens | Start it clear of the lens | acid18, cam19 |
| **55** | "The wall has the blade", 98.0-98.8 | Her near arm still ends in a sharp cone, and only the handle of the blade shows | Lower the elbow; turn the lens to show the blade in the wall | ev19, cam19 |
| **60 (new)** | "It spews by her", 113.6-114.0 | Before she ducks she stands square to the lens with her tail hanging in front of her, between her legs. It looks like a mistake | Swing the tail out to one side | lab18 |
| **61 (new, small)** | "The stomach turns on her", 96.6-96.75 | The blade is in the air at 96.58 and out of frame by 96.73, so we do not see where it goes | Follow it for a few more frames, or cut on it | ev19 |

## Your other questions

- **The cower in "It spews by her":** it works. From 114.2 she is folded over with her arms round her head, and it reads at once on both models. The change from standing to folded is quick, about a tenth of a second of film time.
- **The machete beat:** the hit is clear from the front. The flight is still short (61).
- **Light after the final fade:** the lantern shot itself comes up cleanly from 138.2. The fault is just before it (53).
- **Her face in the burn shot:** I agree. On detailed only the white glints of her eyes stand out; on PS1 I cannot read an expression.

## Tool checks

- **Limbs jumping:** the only large ones from 71 s are at the cuts or in the known grab at 71.0-71.6.
- **Creature mouths and her head:** no mouth moves over 0.5 m between frames and her head never jumps, on either model.
- **Wall:** no tentacle goes through it or through her. The body check flags only 61.4-63.2, the known misreading at the hand-over into the stomach.
- **Not checked:** flash_check and orbit views on this build (last run on `c63ee21`), sound, and phones.

**Content:** nothing lingers and nothing goes straight onto her face. 60 is a staging fix.

---

**Update 14: orbit views and flash_check on dev head `c63ee21`, 60 s to the end, both models.** This is the build between v41.03 and v41.04, so it is not a full review. Stills: `docs/img/r19/qa/v103b/`.

# Orbit views and flash_check, dev head c63ee21

**Turning the binding off did not move the coil (issue 50, sph18).** `snaptrap-tentbind` is off by default in this build, but the waist coil still sits above her navel, on both models. In the steps I sampled, 123.7-132.8 s, every ring centre is at 0.05-0.32 in her spine bone's frame; the navel is at about 0.02. The setting only changes how the coil is wound. Its position comes from the older code, so that needs the fix too. The orbit views show it round her ribs at 125.4 and 126.6. To check it: `tools/qa19_coil_height.js`.

**flash_check: no real flashes.** Four runs: both models, `color` and `vhs80`, 3351 frames each, no flicker and no flash cuts. I looked at the frames behind the biggest groups of flags.

| Flag | What it is | Fault? |
|---|---|---|
| 70.05-70.6, "Pounding (her face)", all runs | Her arms swinging close to the lens | No |
| 125.0-125.3, "Spat back (her face)", detailed | A sprayer sweeps across the lens as the shot opens and covers her face for three frames, 125.00-125.05 | Yes, small (issue 54) |
| 130.23, "Under", detailed `vhs80` | A small brightness dip; nothing wrong in the frames | No |
| 132.96-133.13, "Under (section)" | The scripted fade to black | No |
| Single flags at 62-63, 68.9, 72.3, 76.0, 90.9, 103.7, 107.5, 118.4, 125.8-125.9 | One small region for one frame. I did not look at these one by one | Not checked |

flash_check does not catch issue 53, because the light comes up slowly. **53 is still there**, at 137.9-138.17: yellow pool, teal wall and the pale pillar just before the jungle.

**What the orbit views and new shots show:**

| Issue | Time | What is wrong | Fix | Owner |
|---|---|---|---|---|
| **54 (new)** Sprayer across the lens | "Spat back (her face)", 125.0 | See above. The shot is named for her face and opens on a dark tube | Start the sprayer clear of the lens | acid18, cam19 |
| **55 (new)** The arm looks cut off | "The wall has the blade", 98.1-98.8 | Her near upper arm points at the lens and ends in a sharp cone, like a broken-off sleeve. It is the biggest thing in the frame | Lower that elbow, or move the lens to her other side | ev19, cam19 |
| **56 (new)** She sits on air | "It comes at her" to "It spews by her", 106-114 | From the side she holds a chair pose with nothing under her hips. The film lens mostly hides it | Low priority: put her weight against the wall or over her feet | lab18 |

**Good in this build:** "Her face: it burns" now shows her face, dripping and steaming, though her hair covers most of it on PS1. The machete is clearly struck away at 96.2-96.6. "It looks at her" gives the creature a proper look, with the gash in view.

**Orbit views, otherwise:** no holes in the stomach wall, and no limb through it, in the frames I viewed. Some oddities come from the test camera, not the film: she turns dark brown when the film lens is on the pool, and her tail looks hollow where the view cuts it.

**Content:** nothing to flag in the film's own shots.

---

**Update 13: review of v41.03, 60 s to the end, both models** (`versions/snaptrap-v41.03.html`, `da1e053`). Continuous play, film lens, every second frame drawn (every frame for 112-122 s, detailed), plus four fixed orbit views at 121.5-131.5 s on detailed. Joint snaps measured on every step from 62 to 132 s. Stills: `docs/img/r19/qa/v103/`.

# Review of v41.03

**Answers to the questions asked**

| Question | Answer |
|---|---|
| Is the coil on her hips to lower waist only? | **No.** Every ring is above her navel for the whole binding, both models. See issue 50 |
| Do the spews read as liquid? | The first does now. The direct hit is better. The deluge still does not |
| Does she react? | Yes: she ducks and guards at the first spew and stays down. It is a big improvement |
| Are the clench presses good? | Her pose is: hand out to the wall, then braced on her forearms. The wall's own press (`snaptrap-sto19-clench`) is **off by default**. I also ran it on, and in the frames I compared I cannot tell the two apart from the film lens. It clips nothing on detailed; I did not run the clip check on PS1 |
| Is her gear marked before 113 s? | **Yes.** Sleeves are pitted by 93.0 ("A breath"), and the whole back of her top by 94.9 ("The stomach turns on her") |
| Are the arm snaps gone at 102.5, 117.2 and 120-121? | **Yes**, by eye and by measurement. No joint turns over 40 degrees in a step between 71 and 124 s |

**Top 10, worst first. Both models unless it says otherwise.**

| Rank | Issue | Shot and time | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **50 (new)** The coil is in the wrong place, and loose | "Spat back" to "Under (section)", 122.6-132 | In her spine bone's frame the navel is at about 0.02. The ring centres sit at 0.08-0.27, over her ribs, and reach 0.33 at 123.0 on detailed, the lower edge of her chest. It also looks like one or two stiff hoops standing off her, like a life ring, not a helix | The band is set as 0.02-0.26 of the spine-neck bone, which starts just below the navel, so it runs up from there (likely cause, not tested). Run it down from the navel along the pelvis, and pull it onto her | sph18 |
| 2 | **38** The reaction shot | "Her face: it unrolls at her", 101.88-103.28 | Now it cuts back and forth: three cuts inside the shot, at 102.28, 102.43 and 102.73. She turns through all of it, and the second lens catches the back of her shoulder. We never settle on her face | One lens, or one cut. Hold her face to the lens for at least half a second | face20, end20 |
| 3 | **51 (new)** "Her face: it burns" has no face | 117.88-119.28 | All 1.4 s is her pitted back and a bare waist, with her head hidden. You said the old pose is known, but the shot should not ship like this | Turn her or move the lens to her face, or leave the shot off until the pose is in | face20, end20 |
| 4 | **52 (new)** She ducks out of the picture | "The roof lets go", 115.55-117.3 | She drops to the bottom edge of the frame, so the deluge lands below the picture. We see the nozzle, not the hit | Tilt the lens down with her, or pull back | cam19 |
| 5 | **48** The deluge | "The roof lets go", 115.35-117.0; leftovers to 120.0 | It breaks into separate slugs now, which is right, but it is still thick gold foil with a hard outline. Stiff loops still hang beside her at 118-120, and a gold spike stands on her hand at 118.4 | Thin, see-through edges and streaks. Let the leftovers slide and fall | spew21 |
| 6 | **53 (new)** Outside light in the stomach | End of "Later: the chamber, flooded", 136.8-137.18 | After the picture fades to black it comes back up, dim, with the jungle's light in the stomach: yellow pool, teal wall. On detailed the pink pillar is back for a moment too | Hold black until the cut, or keep the outside lights off until then | fix18, cam19 |
| 7 | **28** The near miss is gone | "The second one (close)", 110.2-112.2 | On detailed the mouth used to slide across her face. Now it stops up and to one side on both models, and turns away. She cries at nothing close | Bring the mouth to a hand's width from her face | acid18 |
| 8 | **47** Her arm hides her face | "Die, just die (her face)" and "Bones (her face)", 71.6-74.3 | Unchanged | Lower the near arm, or move the lens to her other side | lab18, cam19 |
| 9 | **40** The pose before the first spew | "It spews by her", 112.3-113.05 | She still stands with one hand on her hip while the everter rears back and fires | Start the shot half-guarded | end20 |
| 10 | **41** Her last breath | "At the surface (her face)", 126.8-127.6 | The first 0.3 s is chin and shirt, and her eyes are half shut at 127.1-127.4 | Start the rise sooner; eyes wide, mouth open | face20, cam19 |

**The spews (issue 48):** the first, at 112.95-114.3, is the best it has been. The everter rears back, a thick jet crosses the gap in full view, hits her shoulder and drives her down. Its splash still holds a fan of prongs for about a second. The second, at 114.3-114.7, lands on her raised forearm and breaks over it. It could be thicker at the point of contact.

**Fixed:** **45**, the arm snaps. **37**, the brown patch on the snout. **34**: the blade now reaches the snout, and we see the gash open in the close shot. The machete at 95.4 is now struck from her hand instead of jumping sides. **49** withdrawn: the comb lines are the intended tape tear.

**Small:** on PS1 her foot goes 17 mm through the stomach wall at 119.90-119.95. On PS1 the first everter jumps 50 cm at 127.53. On detailed two steps put a leg tentacle just through the wall, 3.7 mm at 126.5.

**Content:** nothing to flag. The coil is a placement fault: it is off her chest apart from the moment at 123.0, and nothing lingers on it.

**Not covered:** sound and phones (qa20), flash_check, orbit views outside the binding.

---

**Update 12: review of v41.02, 60 s to the end, both models** (`versions/snaptrap-v41.02.html`). Continuous play, film lens only, every second frame drawn (every frame for 112-118.6 s, detailed); joint snaps measured on every frame (30 a second). Times are this build's: +1.5 s on update 11. Stills: `docs/img/r19/qa/v102/`.

# Review of v41.02

**Direct answers on the new fluid.** Does the direct hit read as a heavy gout hitting her? **No.** Does the deluge read as a deluge? **Not yet:** it has the size and the weight, but it looks like gold foil, not liquid.

**Top 10, worst first. Both models unless it says otherwise.**

| Rank | Issue | Shot and time | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **48 (new)** The spews do not read as fluid | "It spews by her", 113.1-114.7; "The roof lets go", 115.2-117.3; "The everter (close)", 117.9-119.6 | See the breakdown below | See below | spew21 |
| 2 | **45** One-frame snaps | See the table below | The head and whole-body snaps are gone, but the arms still jump, and the reaction shot is worse than before | Ease each over 0.15-0.3 s | end20, lab19 |
| 3 | **37** The brown window is back, and bigger | "The cut (close)" and "It goes under", 91.0-91.8 | A large flat brown patch opens across the top of the snout and fills about half of it by 91.4. It looks like a hole in the model | Close the skin there, or keep the lens from looking down on it | ev19 |
| 4 | **38** The reaction shot | "Her face: it unrolls at her", 101.88-103.28 | Much better: the lens no longer goes through her. But she spins from facing us to side-on in 0.15 s (102.45-102.6), we cut at about 102.68, and she spins back. Her face is small in the first lens under the big flat pink wall | Keep her still in the first lens, let the cut do the work, and start closer | face20, end20 |
| 5 | **47** Her arm hides her face | "Die, just die (her face)" and "Bones (her face)", 71.6-74.3 | Unchanged: her forearm crosses her face through most of both shots | Lower the near arm, or move the lens to her other side | lab19, cam19 |
| 6 | **40** She is not braced when it matters | "It spews by her", 112.3-113.05; "The roof lets go", 115.0-115.45 | The first shot opens hand-on-hip and she only covers up as the spew starts. Then she drops her guard, and stands with one arm across her belly as the deluge comes out above her. She covers at 115.5, after it lands | Hold the cower from the first spew to the end of the deluge | end20 |
| 7 | **34** The blade | "She cuts it", 90.3-90.5 | The blade stops at the tip of the snout. The gash is behind it, near the eye | Reach the blade to the gash | ev19 |
| 8 | **28** The near miss | "The second one (close)", 110.4-112.0 | Fixed on detailed: we see her face, then the hooked mouth slides across it. On PS1 the mouth stays off to one side and never threatens her. On detailed the open mouth is a flat plate with a plain yellow band | PS1: bring the mouth in front of her as on detailed. Give the open mouth some depth | acid18 |
| 9 | **49 (new)** Broken strip at the waterline | "Under (section)", 129.3-129.8 | A band of horizontal comb lines at the surface. It looks like a display fault, not water | Soften the ripple or lower its strength | wear20 |
| 10 | **41** Nearly there | "At the surface (her face)", 125.4-126.3 | We finally see her face, from about 125.7. The first 0.3 s is still chin and shirt, and at 126.1 she looks sleepy, not desperate | Start the rise sooner; eyes wide, mouth open for the last breath | cam19, face20 |

**The spews in detail (issue 48):**

| Spew | What works | What does not | Fix |
|---|---|---|---|
| First, 113.1-114.3 | It comes from the mouth and splashes back off something | Thin gold prongs fan out beside her shoulder and hold nearly the same shape for a second. It looks like a wire claw | Fewer, much thicker sheets that fall and break up within 0.3 s |
| Second, the direct hit, 114.3-114.7 | The stream is thick as it leaves the mouth, and it is quick, so nothing lingers | It shrinks to a few ropes at her shoulder. She does not move at all when it hits | Keep the stream thick to the point of contact, burst it wide, and knock her shoulder and head sideways |
| Deluge, 115.2-117.3 | Best of the three: big, heavy, and it covers her | Hard mirror folds and a solid outline make it look like a foil bag. It hardly flows. At 115.5 the splash is a flat disc round her head, like a hat brim. At 117.2 the tail end is a faceted lump | Make it see-through at the edges, with streaks running down it, a ragged outline, and softer highlights. Replace the disc with an uneven crown |
| Leftovers, 117.9-119.6 | Runnels on her arm | Stiff gold loops hang in the air beside her for over a second. At 118.0 a gold cone stands on her head | Leftover ropes should slide down her and drip |

PS1 has the same shapes, but its duller surface hides the foil look, so its deluge is the better of the two.

**One-frame snaps (issue 45), same on both models unless noted:**

| When | Shot | What jumps |
|---|---|---|
| 95.08, 95.43 | The stomach turns on her | Right upper arm 51 degrees, then left 72 degrees with the elbow moving 28 cm. The machete still jumps from one side of her to the other |
| 102.46-102.66 | Her face: it unrolls at her | Left arm 136 and 115 degrees, right arm 102 and 116 degrees. The worst in the range |
| 103.38-103.41 | It comes at her | Both arms, 36-49 degrees |
| 117.21-117.23 | The roof lets go | Left arm 94 degrees, elbow 37 cm on detailed; 57 degrees, 25 cm on PS1 |
| 120.16-120.23 | The walls close in | Right arm, 51-68 degrees |

Arms and legs also move this fast at 121.5-121.9 (Spat back) and 124.0-124.4 (The acid rises). I read those as the fight, not faults. On PS1 the second everter jumps 47 cm at 117.46.

**Fixed or better:** **44**, the pink pillar: gone. **46**: the unroll has its fourth second back and we see the hooks open. **43**: the black band in "Under" is gone; the surface now reads as a ceiling over her. **42**: she fights with both arms, then we see her go still before the dark. **45**: the head turn at "It rears over her" and the whole-body shift under the deluge are gone. **39** holds in the chamber: no steps through the stomach wall after 61 s on either model.

**Check, not a fault I can see:** on PS1 `clip_check` reports her foot up to 36 cm outside the stomach wall in "From below: the bulbs", at a few steps between 60.05 and 60.7. In the frames her feet come cleanly through the opening. The tool may be misreading the hand-over from gullet to stomach (clamp18 to confirm).

**Content:** nothing to flag. The direct hit is brief and on her shoulder.

**Not covered:** sound and phones (qa20), orbit views, flash_check.

---

**Update 11: review of v41.00, 60 s to the end, both models** (`versions/snaptrap-v41.00.html`). Continuous play, film lens only, every second frame drawn; joint snaps measured on every frame (30 a second). Times are this build's: +3.4 s on update 10. Stills: `docs/img/r19/qa/v100/`.

# Review of v41.00

**The big fault is gone: she no longer goes through the stomach wall** (issue 39). Detailed has 0 bad steps over 60-135 s. PS1 has 2, a foot 21 mm at 67.10-67.15; it had 49, worst 337 mm.

**Top 10, worst first. Both models unless it says otherwise.**

| Rank | Issue | Shot and time | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **38** The X-ray lens | "Her face: it unrolls at her", 99.38-102.78 | It starts well: we see her face, small, to 101.0. Then she turns her back and the lens swings round after her. It is behind her head by 101.6, passes through her hair at 102.08, and hits an extreme close-up at 102.18 (on PS1, just chin and chest). This is now the most broken shot in the range | Hold the lens on the side where it starts and cut before she turns, or keep her facing it. Never let it pass through her | face20, cam19 |
| 2 | **45 (new)** One-frame snaps | See the table below | Her head, arm or whole body changes pose between two frames | Ease each over 0.15-0.3 s | lab19, end20, ev19 |
| 3 | **44** Pink pillar, detailed | "Later: the chamber, flooded", 130.3-133.3 | Still there in play. wear20's fix removed a gold glint, not this. **Traced:** hiding the pool, or switching off the pink back light (`0xff2a50`, 0.9), removes it, so it is that light's shine on the pool. Batch 6 still leaves 12% of that shine (`directSpecular * 0.12`, `12d2_bold_sto.js:109`), which is the likely source; I have not tested a fix | Take that last 12% to 0 after `T_EPI`, and check it in continuous play | wear20 |
| 4 | **28** The near miss | "The second one (close)", 109.0-110.7 | Detailed: the everter's neck lies across her face for most of the shot, worse than before. PS1: the mouth stays behind her head | Stop the mouth a hand's width in front of her eyes, neck clear of her face | acid18 |
| 5 | **41** No face | "At the surface (her face)", 123.9-124.8 | Unchanged: shirt, chin and a coil | Raise the lens or tip her head forward | cam19, end20 |
| 6 | **46 (new)** The reveal is cut short | "The everter unrolls (close)", 96.38-99.38 | The shot is 3 s; it was 4 s. The hooked mouth starts to open at 99.28 and we cut at 99.38. In v40.97 we saw it open for almost a second. This also breaks the "never shorten" rule | Give the second back | face20, acid18 |
| 7 | **47 (new number)** Her arm hides her face, clearest on detailed | "Die, just die (her face)" and "Bones (her face)", 70.1-72.8 | Her forearm crosses her face through most of both shots | Lower the near arm, or move the lens to her other side | lab19, cam19 |
| 8 | **43, 42** The flood | "Under", 126.1-127.6 | The tan dome is gone and she moves more. The jagged black band is still there at 126.2, and the struggle is mostly one arm | Light the underside of the surface. Add kicks and a twist | wear20, end20 |
| 9 | **34, 37** The cut | "She cuts it", "The cut (close)", 88.8-89.9 | The blade still stops at the tip of the snout while the gash opens further back. The brown window is still there at 89.8 | Land the blade where the gash is; close the window | ev19 |
| 10 | **40** The casual pose | "It spews by her", 110.8-111.0 | Nearly fixed: the cower now holds through the deluge. The shot still opens on the hand-by-hip pose for about 0.3 s | Start the shot already in the cower | end20 |

**One-frame snaps (issue 45), same on both models:**

| When | Shot | What jumps |
|---|---|---|
| 93.93 | The stomach turns on her | Left upper arm turns 86 degrees, elbow moves 33 cm. The machete appears to jump from one side of her to the other |
| 100.78 | Her face: it unrolls at her | Left arm 102 degrees, right arm 59 degrees |
| 101.03 | Her face: it unrolls at her | Head turns 37 degrees |
| 107.38-107.41 | It rears over her | Head turns 60 degrees |
| 115.71-115.73 | The roof lets go | Left arm, two frames in a row (61 and 63 degrees on detailed) |
| 116.08 | The roof lets go | Whole body shifts; knees move 24 cm |

On PS1 the second everter also jumps 57 cm at 115.96, the only everter move over 50 cm on either model. The fast arm moves at the drop, the grab and the stab (66-70 s) are over the same limits, but I read those as action, not faults.

**Fixed or better:** 39 (above). 33, the brown strap: it now stays at the edge of the frame and is gone by 77.4. 27 and 19 hold, apart from the PS1 jump above.

**Watch:** on the detailed model her face in "Her face: it is in here with her" (84.6-85.8) has lost some fear since v40.97. Her mouth closes and she looks cross by 85.4. On PS1 the fear still reads.

**Content:** nothing to flag.

**Not covered:** sound and phones (qa20), orbit views, flash_check.

---

**Update 10: review of v40.97, 60 s to the end, both models** (dev `6b0e775`). Default film, watched from the film lens only, every third frame. Stills: `docs/img/r19/qa/v97/`.

# Review of v40.97

**Best change:** "Her face: it is in here with her" (81.2-82.4) now sells the fear on both models. Wide eyes, open mouth, nothing in the way. The two everter fixes (19, 27) hold on both models: no mouth move over 50 cm, no head move over 20 cm.

**What is left, worst first:**

| Rank | Issue | When | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **39** She goes through the stomach wall | See the table below | PS1: 49 bad steps, worst 337 mm (her tail). Detailed: 7 bad steps, worst 106 mm (her tail); it was 0 in v40.96 | Contain the tail as well as the trunk, on both bodies, and run clip_check with `--models ps1` before each merge | lab19, end20 |
| 2 | **38** "Her face: it unrolls at her" does not show her face | 97.0-98.4 | Worse than v40.96. She now faces away, so the shot is the back of her head and shoulder on both models. By 98.1 her back fills the frame. This is the reaction the everter's reveal needs | Put the lens on the side she faces. The 81.2 shot is the model to copy | cam19, lab19 |
| 3 | **44 (new)** Pink column in the flooded chamber, detailed | 127.0-130.0 | A wide, blurred pink pillar stands in the middle of the pool for the whole shot. v40.91 had a small broken reflection there; PS1 has none. It spoils the quietest shot in the film | Weaken and break up that reflection | wear20 |
| 4 | **43** The pool closing over her | 122.1-122.9 | Worse at the cut: at 122.71 a large tan dome with white spots covers her head. Her body still breaks into flat patches at 122.18, and the jagged black band is still there | Keep bubbles away from the lens at the cut. Fade her evenly with depth | wear20, end20 |
| 5 | **40** The casual pose in the spews | 107.4-108.2, 110.3-110.5 | The cower now eases in over a few more frames, which is better. She still waits with a hand by her hip, and goes back to that pose at 110.4 | Start her shrinking back, and hold the cower until the roof has finished | lab19, acid18 |
| 6 | **41** "At the surface (her face)" | 120.5-121.4 | Unchanged: shirt and chin, no face | Raise the lens or tip her head forward | cam19, end20 |
| 7 | **33** Brown strap, detailed | 73.4-74.5 | Unchanged. At 73.8 it crosses her face | As in update 7 | cam19 |
| 8 | **42** No struggle in "Under", and the drift can't be seen | 122.9-126.8 | She holds nearly one pose. The picture is already dim at 124.5 and black from 125.4 to 126.8, so the new limp drift is hidden | Add the struggle, and start the fade later | end20 |
| 9 | **34, 37** The cut | 85.4-86.6 | The blade still stops at the tip of the snout while the gash opens further back. The brown window in the snout is still there | As before | ev19 |
| 10 | **28** The near miss, PS1 | 104.4-107.3 | The mouth stays behind her head | As before | acid18 |

**Where she goes through the wall (issue 39):**

| When | Detailed | PS1 |
|---|---|---|
| 84.25-84.60 | tail 9 mm, one step | **tail 337 mm** |
| 84.65-85.25 | clear | shoulder 42 mm, head 17 mm |
| 99.55-100.35 | clear | shoulder 51 mm |
| 102.55-103.15 | **tail 106 mm** | tail 71 mm |
| 106.30-106.75 | clear | **tail 291 mm** |

**Better:** the fade to black before the flooded chamber gives the film a proper breath. The maw now closes on screen before the end card.

**Content:** nothing to flag.

**Not covered:** sound and phones (qa20), orbit views, flash_check.

---

**Update 9: review of v40.96** (dev `d7cb92a`: v40.96 plus the gullet leg-hold default). Default film, both beats on. Pictures: detailed 92.5-126 s, PS1 96-131 s. Stills: `docs/img/r19/qa/v96/`.

# Review of v40.96

**Issue 27, the body flicker, is fixed on both models.** Her head never moves more than 20 cm in a frame between 69 and 123.5 s (it was 10 times). On the detailed model clip_check has 0 bad steps over 60-131 s.

**But on PS1 her shoulder now goes through the stomach wall in the same moment (issue 39, new).** 13-14 bad steps between 99.55 and 100.30, worst 42 mm at 99.95-100.0. The "0 bad steps" result is for the detailed model only. I had not run this check on PS1 before, so I can't say whether the fix caused it.

**Issue 19 is still fixed:** no everter move over 50 cm on either model. Over 15 cm: 9 on detailed, 24 on PS1 (69-123.5 s, one run each).

**Still to fix, in order:**

| Rank | Issue | When | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **39 (new)** Shoulder through the wall, PS1 | 99.55-100.30 | See above | Run the containment check against the PS1 body too | end20, lab19 |
| 2 | **40 (new number; qa20's 2)** Her pose snaps in "It spews by her" | 107.4-108.2, 110.3-110.6 | She now waits with one hand by her hip and the other arm out, which reads as a casual pose with an everter at each side. She then snaps into the cower between two drawn frames (108.12-108.17), and drops out of it and back again at 110.3-110.6 | Start her already shrinking back, and ease the cower in over about 0.3 s. Hold it from the first spew until the roof has finished | lab19, acid18 |
| 3 | **38** Her face is hidden in "Her face: it unrolls at her" | 97.0-98.4 | The cut-off arm look is gone, but her forearm now covers her face for nearly the whole shot, on both models. There is still a flat dark patch on her upper arm at 97.3 | Drop the near arm below her chin | lab19, cam19, wear20 |
| 4 | **41 (new)** "At the surface (her face)" does not show her face | 120.5-121.4 | The lens is low and her head is tipped back, so we see her chin and hair over a wide block of shirt. This is the last breath before the flood and it needs her face | Raise the lens to her eye line, or tip her head forward | cam19, end20 |
| 5 | **42 (new)** The flood has no struggle | 122.7-124.1 | In "Under" one arm drops and the rest of her holds almost the same pose. She looks like a floating doll | Kicks, a twist against the coil, a hand reaching for the surface, bubbles leaving her mouth | end20 |
| 6 | **43 (new)** The pool looks wrong as it closes over her | 122.1-122.8 | At 122.17 her body breaks into flat patches under the surface. At the cut to "Under" a black, jagged band crosses the top of the frame | Fade her evenly with depth, and give the underside of the surface some light | wear20, end20 |
| 7 | **28** The near miss | 104.4-107.3 | As in update 8. On PS1 the mouth stays behind her head | As before | acid18 |

**Better:** "It comes at her" now plays as one continuous retreat to the wall. The pool's slow ripples round her at 116-117 look thick and heavy, as they should. The later chamber (126.6-130.8) is a strong, quiet ending.

**Not rechecked on this build:** 33 to 37 (the brown strap, the creature beat). **Not covered:** sound and phones (qa20 has these), and flash_check.

---

**Update 8: check of the jump fix and the direct hit** (dev `b7c50f2`: v40.93 plus acid18's `ac04971`). Default film, both beats on. Stills: `docs/img/r19/qa/v93/`.

# Check of dev b7c50f2

**Issue 19 (everters jumping in the clench) is fixed.** Mouth moves in the clench, two or three runs each:

| | Over 50 cm | Over 15 cm |
|---|---|---|
| v40.91 | 6, 6 | 85, 87 |
| This build, default | **0, 0, 0** | 4 to 7 |
| This build, both beats off | **0, 0** | 6, 6 |
| Target | 1 | 66 |

The largest move left is S2 at 119.0 (0.40-0.46 m). The limit did not push the everters into the tentacles more often: 50 frames of overlap at 107-124 s, against 55 on v40.91.

**The direct hit is within the limits.** The stream lands on her left upper arm and shoulder, her forearms cover her face, and her chest is not hit. The acid marks sit on her sleeves and back. Nothing to flag. As drama it is still weak (issue 32): the stream is short and thin, and she hardly moves when it lands (108.3-109.2). Her arms also go from her sides to her face in 0.1 s of film, just before it.

**Still to fix, in order:**

| Rank | Issue | When | What is wrong | Owner |
|---|---|---|---|---|
| 1 | **27** Her body jumps | 99.6-100.4 | Unchanged: 10 jumps of about 0.5 m, and her ear goes 89 mm through the wall (clip_check: 5 bad steps). S1 now trails her at up to 0.33 m a frame, and all the remaining S1 jumps in this shot come from this | lab18, acid18 |
| 2 | **38 (new)** Her arm looks cut off | 97.7-98.4 | In "Her face: it unrolls at her", the open end of her raised sleeve faces the lens, with a gap between it and her shoulder. It reads as a severed arm. Cause not traced | lab18, lab19 |
| 3 | **33** Brown strap | 73.4-74.5 | Unchanged on the detailed model. Not visible in the PS1 frames I checked | cam19 |
| 4 | **37 (new number)** Window in the snout | 86.1-86.6 | As its head tips, a large brown patch opens on top of the snout, on both models. It looks like a hole with the pool showing through. Batch 4 is in this build, so it did not cure this | ev19 |
| 5 | **34** The cut has no impact | 85.4-85.6 | Unchanged | ev19 |
| 6 | **28** The near miss | 104.4-107.3 | Better on the detailed model: the mouth now hangs right in front of her face at about 105.2. Then its neck covers her eyes until 106.1. On PS1 it stays behind her head | acid18 |
| 7 | **29, 30, 32, 35, 36** | 82-112 | No clear change | acid18, lab18, ev19 |

**Better:** the camera in "It rears over her" now keeps her head in frame. The pink pool patches are gone from most of the creature beat; some remain at her feet at 92.4-92.9.

**New tool:** `tools/qa19_jumps.js` counts everter and head jumps in stepped playback, as used above. Usage is at the top of the file.

**Not covered:** sound, phones, flash_check, and anything before 73 s. v40.94 and v40.95 came out while I was testing.

---

**Update 7: review of v40.91 as the default film** (dev `04b5547`; it includes v40.90). The pool creature beat and the everter sequence now start on, at the user's request. Stills and clip: `docs/img/r19/qa/v91/`.

# Review of v40.91

Covers 71-133 s: detailed from the film lens throughout, with orbits to 125.5 s, and PS1 every third frame to 125 s. Before 71 s I ran only clip_check (from 46 s).

**Fix issue 27 first. It is now in the default film, and it got worse.** Her body jumps half a metre 10 times between 99.6 and 100.4 s, so she flickers up and down. In v40.89, with the creature beat off, it was 2 jumps. During the jumps her ear goes 89 mm through the stomach wall, so clip_check fails (5 bad steps; it was 0).

**The order works:** the creature, a breath, then the everters. It builds well.

Film times below are for the default film. With both beats on, times after 76.48 are 36.5 s later than in the v40.89 default film. Inside the everter sequence they are 16.5 s later than in update 6.

| Rank | Issue | When | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **27** Her body jumps, 10 times | 99.6-100.4 | See above. S1 swings between her face and her hips with each jump | Limit and ease the push in `herContain` (`11b_body_proxy.js:417-427`) | lab18, acid18 |
| 2 | **33 (new)** A brown strap crosses the shot | 73.4-74.5 | In "Her face, under it" a dark brown band hangs close to the lens and sweeps across her | Not in v40.89, and gone with `snaptrap-cam19` off. Probably batch 5c moving the cut towards the lens, so something that used to be cut away now shows | cam19 |
| 3 | **34 (new to the list)** The cut has no impact | 85.4-85.6 | The blade stops level with the top of the snout and rests there. A gash appears, but nothing looks hit | Drive the blade down into the snout, drag it through, and jolt her arm | ev19 |
| 4 | **28-30, 32** The middle of the everter sequence | 104-112 | Unchanged from update 6 | See update 6 | acid18, lab18 |
| 5 | **35 (new to the list)** "It comes for her" has little threat | 82.4-84.8 | The creature is a low lump in the bottom corner while she holds the machete straight out for over a second | Show its eyes and teeth closing in, and let her arm shake | ev19 |
| 6 | **36 (new to the list)** The roof's acid column | 89.9-92.5 | It reads as thin hanging strings at the edge of the frame, with no splash | Thicken it, break it up, and make the pool jump | ev19 |
| 7 | **19** Everters jump in the clench | 114.8-123 | Over 50 cm: 6 and 6 (v40.89: 17 and 8; target 1). Over 15 cm: 85 and 87 | As before | acid18 |

**Fixed since v40.89:** 25 (the everter is drawn whole) and 26 (the blade now stops in the wall, with a wound).

**Creature beat:** the slow surfacing and the jaws opening at 76.8-80.9 are excellent. It now sinks over about a second instead of vanishing. The pink patches on the pool and the pale, hollow-looking patch on its snout are still in this build. ev19's batch 4 (`b1bdbb5`, not in dev yet) says it fixes both; I have not checked it.

**The ending, 125-133 s:** no new problems seen in the picture. qa20 and end20 cover it in depth.

**Content:** nothing to flag. S1 at her hips comes only from issue 27.

**Not covered:** sound, phones, flash_check and the gullet gate on this build, and 19-71 s by eye (reviewed on v40.89).

---

**Update 6: review of v40.89** (dev `841d5b2`), default film and the everter sequence (`snaptrap-evseq=on`). Stills and clip: `docs/img/r19/qa/v89b/`.

# Review of v40.89

**Default film: no new problems found from 19 to 88 s.** Issues 20, 21, 23 and 24 are fixed. Issue 19 is still open.

**Everter sequence: a good idea with a strong opening, but not ready to turn on.** Her whole body jumps half a metre in one frame (issue 27), and the scares in the middle don't land yet (28-32).

## The everter sequence, ranked
Times are film times with the sequence on (it runs 76.48-96.48).

| Rank | Issue | When | What is wrong | Fix | Owner |
|---|---|---|---|---|---|
| 1 | **27** Her body jumps | 83.16, 83.86 | She pops up 0.52 m in one frame, hangs there 0.7 s, then drops back in one frame. S1 whips round to follow (up to 0.95 m a frame) and ends at her hips instead of her face | Her pose is smooth; the jump comes from `herContain` (`11b_body_proxy.js:417-427`). It goes from one push of 0.17 m to three, adding 0.28 and 0.19 m. Limit the total push and ease it. Then recheck S1 | lab18, acid18 |
| 2 | **28** The near miss misses | 88.6-90.8 | S2's mouth sweeps past her face in about 0.15 s, then turns away and faces the wall. On PS1 it stays behind her head and never comes round | Bring it in slowly, stop it square to her face with the lips opening, and hold. Check PS1 too | acid18 |
| 3 | **29** She doesn't look pinned | 84.2-91.6 | Her head touches the wall and her back is 3-7 cm off it, but she sits bolt upright with her arms hanging, as if on a bench | Press her back and palms into the wall, with her heels slipping and her chest heaving. Let the wall bulge round her | lab18 |
| 4 | **30** She relaxes between hits | 92.6-93.0, 93.75-94.05 | She drops her guard and sits up between spews, then snaps back under cover (her head moves up to 18 cm a frame). Just before the deluge she looks calm | Keep `hit` at about half between spews instead of letting it reach 0 | acid18 |
| 5 | **31** The light pops | 88.63 | The background goes from near black to bright magenta in one frame, with no cut. Cause not traced | Ease it over about 0.4 s | acid18 |
| 6 | **32** The spews are thin | 91.9-95.6 | Threads and one head-sized blob. "The roof lets go" should be the peak, and little seems to fall | A heavier fall that breaks over her back and shoulders and runs off | acid18 |

Smaller points:
- "It rears over her" keeps only her head, in the bottom corner. Include her shoulders, so it towers over someone (acid18 already lists this).
- "Her face: it unrolls at her" shows her face for only about half a second before her arm and her turn hide it.
- The loose mucus threads still hang in mid-air (acid18 already lists this).

**What works:** the slow unroll at 76.5-80.4 is the best everter shot in the film: it is held, wet and easy to read, and the hooks standing up is a real reveal. A's fake-out at 86-87 has menace. The three heads stay apart and are easy to tell from one another.

**Content:** nothing to flag. No stream goes straight onto her face. S1 at her hips (83.26-83.83) is a side effect of issue 27 and should go with it.

## Status of the open issues in the default film

| Issue | Status | Evidence |
|---|---|---|
| 19 Everters jump in the clench | Open | Over 50 cm: 17 and 8 in two runs (last build 8-11, target 1). Over 15 cm: 83 and 76 (last build 84-96, target 66) |
| 20 Loose wall in the gullet sections | **Fixed** | The cut follows her and the next loops stay whole |
| 21 The lip shot | **Fixed** | She reads as gripped, not cut in two |
| 23 Shot opens on blank wall | **Fixed** | She is in frame from the first frame, 83.96 |
| 24 Jagged coil | **Fixed** | Smooth at 81.3-81.8 |
| 7 Tentacles through everters | Better | 19 of 925 frames at 60 fps, worst 79 mm at 83.1. None in the everter sequence |
| 14 Tentacle slabs | Better | One slab along the bottom of the frame at 84.1-84.7, below her chest |
| 25 Everter turns flat pink | Open | Still there at 73.4-73.6 |
| 26 Machete through the wall | Open | Still there at 74.0 and 82.6. Is it meant to pierce the wall? |

## Checks
- clip_check 46-92 s, default film: 0 bad steps for her body, 0 for the tentacles.
- wrack gate 28-36 s, detailed: her spine and head 2.47, pass (unchanged); the wall 5.03, pass.
- flash_check: 18 flags in the default film and 1 in the sequence. I looked at the two largest groups (64.7 and 82.7): both are fast arm movement, not flashes. It did not flag issue 31.
- Not covered: sound, the default film on PS1, the sequence on PS1 between the frames I sampled, clip_check with the sequence on (acid18 reports 0), the creature beat.

---

**Update 5: check of the fix for issue 19**, on dev at `05b928a` (v40.88 plus the acid18, cam19 and ev19 merges; built from source), detailed models. It covers 69-86.5 s only and is not a full review.

# Check of the fix for issue 19 (acid18 batch 2)

**Result: much better, but not fixed.** The biggest jumps in the clench fell from 27 to 8-11, against a target of 1. Issue 10 is fixed.

| Continuous playback, 30 fps, cuts left out | v40.74 | v40.86 | **Now** | Now, `snaptrap-evx=off` | Target |
|---|---|---|---|---|---|
| Clench: mouth moves over 50 cm in a frame | 1, 1 | 27, 27 | **11, 8, 11** | 1, 3 | 1 |
| Clench: over 15 cm | 66, 65 | 126, 129 | **87, 96, 84** | 72, 72 | 66 |
| Before the clench: over 15 cm | 10, 10 | 19, 19 | **11, 11, 11** | 13, 13 | - |
| S1 out over 25 cm and within 35 cm of her head, 70.5-78.3 s | 0% | 42% | **44%** | 0% | about 42% |
| The same for S1 in the clench | 1% | 14-15% | **0%** | 1% | - |

Each number is one run. Identical runs part slightly from "The everter (close)" on, so read the clench counts as a range.

- **Where the jumps are now:** S2 at 82.06 and 82.16 (0.6-0.8 m) and at 83.98-84.01 (up to 1.2 m) in all three runs. S3 jumps several times between 82.3 and 83.2 (up to 0.96 m).
- **Seen on screen:** S1 no longer pops in at 81.80; it slides in. But it now pops out at 81.48: its mouth is beside her head in one frame and gone in the next (0.5 m, all three runs; `v89/03_s1_pops_out_8148.jpg`). S3's jumps show in the cross-section. I could not see S2's jumps at 82.06 and 82.16 in the film's frame.
- **The one at 83.98 goes with issue 23:** the lens itself jumps there. Fix 23 first, then recount.
- **The cost:** S1 no longer reaches her in the clench.
- **Issue 10 is fixed:** S1's entrance now moves at most 13 cm a frame (was 36), and it reads as uncoiling.
- **Next step:** cap how far each mouth and head may move in a frame, after the clearance passes.

## New since v40.86
Causes were found by turning one setting off at a time. Stills: `docs/img/r19/qa/v89/`. Clip: `v89/clip_clench_v89.mp4` (81.1-84.8 s).

| Issue | When | What | Cause | Owner |
|---|---|---|---|---|
| **23** (fix first) Her shot opens on blank wall | 83.96-83.98 | "At the surface (her face)" starts with two frames of wall and purple sky, then pops to her. It reads as a flash | `snaptrap-cam19`: gone with it off. Probably batch 5's 0.25 m lift, eased in from outside the wall | cam19 |
| **24** The waist coil is jagged | 81.3-81.8 | The coil breaks into sharp, folded pieces across her waist | `snaptrap-tentease`: smooth with it off | sph18 |
| **25** An everter turns flat pink | 73.4-73.6 | In "Her face, under it" the cut slices S1's stalk and head and paints them as wall | Gone with either `snaptrap-evx` or `snaptrap-cam19` off, so the two together | cam19, acid18 |
| **26** The machete sticks out through the stomach | 73.9-74.6, 82.5-83.9 | In the cross-sections the bare blade shows in the earth outside the wall. If it is meant to pierce the wall, there is no wound or bulge to say so | The machete is new in the default film (fix18 batch 17) | fix18 |

---

**Update 4: review of dev v40.86** (`0b3089f`), detailed models, default settings, 19-95 s. The first review (v40.74) is kept below it. No src files changed.

# Review of v40.86

**The short version.** This is a clear step up. The everters now reach her, the release can be seen, and the gullet sections show the wall on her. One change made something worse: in the clench the everters now jump up to 1.5 m in a single frame (issue 19). The clench still never touches her (18).

**Times:** everything from "It lets up (her face)" on is 1.5 s later than in v40.74, because "The folds" is longer. Times in this section are v40.86 times.

Stills and clips: `docs/img/r19/qa/v86/`. Clips are film lens, 30 fps, real speed: `clip_everters.mp4` (71-78.3 s), `clip_clench.mp4` (79.4-85 s), `clip_pool_creature.mp4` (82.4-92.1 s on the film with the creature beat on).

## What to fix now, worst first

| Rank | Issue | When (v40.86) | Owner |
|---|---|---|---|
| 1 | **19 (new, worse than v40.74)** Everters jump up to 1.5 m in one frame | 81.2-84.1 | acid18 |
| 2 | **18** The clench never touches her | 78.3-86 | sto19, lab18, cam19 |
| 3 | **3** Still no pin or taunt. Confirmed as still wanted; being built as its own optional sequence (`snaptrap-evseq`), after the creature beat | 71.0-72.7 | acid18 |
| 4 | **4** Same squat, back to the everters, for the whole act | 64-78 | lab18 |
| 5 | **16, 1** Arm snaps, tentacle thrash, and the mid-air hoop | 65.8, 79.8-80.5, 84.2 | sph18, lab18 |
| 6 | **8** Two "(her face)" shots still show her back | 66.7-69.4 | lab18, then cam19 |
| 7 | **20 (new)** Loose bits of wall and holes in the gullet sections | 27.9-28.5, 33.0-33.6, 36.9-38.4 | cam19, clamp18 |
| 8 | **10** The first everter still snaps in | 70.1-70.3 | acid18 |
| 9 | **7** Tentacles pass through everters | 80.8-85.5 | sph18, acid18 |
| 10 | **14** Tentacle slabs across the lens | 84.1-84.8 | sph18, cam19 |
| 11 | **17** Floating dots | 66.4-67.1, 80.2-80.5 | fix18 |
| 12 | **21 (new to the list)** The lip shot looks as if she is cut in two | 57.2-58.8 | sph18, cam19 |
| 13 | **22 (new to the list)** A yellow patch pulls the eye in "The folds" | 41.4-43.9 | cam19 |
| 14 | **11** The drop barely drops | 62.9-63.4 | lab18 |

## New issues

### 19. The everters jump up to 1.5 m in one frame (worse than v40.74)
- **When:** 81.2-84.1 s, "Spat back (her face)", "The acid rises (cross-section)" and the start of "At the surface". Still: `v86/01_everter_pops.jpg`. Clip: `v86/clip_clench.mp4`
- **What:** at 81.80 a whole sheath and proboscis appears top left from one frame to the next. At 83.05 another appears in the cross-section. The worst single step is S3's mouth moving 1.48 m at 83.03. Between 81.7 and 82.2 a gold stream also crosses the frame with no mouth in view, so it looks like a thrown spear.
- **Cause:** `snaptrap-evx`. Counted in continuous playback at 30 fps, leaving out cuts:

| Clench, all four heads | Mouth moves over 50 cm in a frame | Over 15 cm |
|---|---|---|
| v40.74 | 1 | 66 |
| v40.86 | 27 | 126 |
| v40.86, `snaptrap-evx=off` | 1 | 70 |
| v40.86, `snaptrap-tentev=off` | 16 | 115 |

- **Likely reason (not traced):** the clearance pass re-solves each head's place from scratch every frame, so when the chamber shrinks the answer flips between two sides.
- **Fix:** carry each head's side and offset from frame to frame, and cap how fast the head and mouth can move. If a head has no room, draw it back into the wall and leave it there.
- **Owner:** acid18

### 20. Loose bits of wall and holes in the gullet sections
- **When:** "Shoved on" 27.9-28.5, "The wave" 33.0-33.6, "The coil" 36.9-38.4. Still: `v86/02_gullet_sections.jpg`
- **What:** the flat cut also slices the tube's neighbouring loops. That leaves small triangular holes in other parts of the tube, and in "The coil" a slab of wall hanging alone at the right with a pointed flap under her hips. In "Shoved on", her head is behind the cut's rim from about 27.7 to 28.2.
- **Fix:** cut only the stretch of tube she is in, and leave the other loops whole or hide them.
- **Owner:** cam19, clamp18

### 21. "The lip on her waist" looks as if she is cut in two
- **When:** 57.2-58.8 s. Still: last frame of `v86/05_still_open.jpg`. It was there in v40.74 too; I missed it.
- **What:** a flat dark red slab covers her from the waist to the knees, and her boots stick out lower down, out of line with her body.
- **Fix:** cut the lip open too, so her hips can be seen gripped in it, or give the lip clear thickness and folds.
- **Owner:** sph18, cam19

### 22. A bright yellow patch pulls the eye in "The folds (section)"
- **When:** 41.4-43.9 s
- **What:** the stomach's pool shows through its cut wall as a flat mustard shape with white ripple lines, the brightest thing in frame, during the best squeeze in the gullet. It also gives away the stomach early.
- **Fix:** leave the stomach uncut in this shot, or darken the pool.
- **Owner:** cam19

## Status of the first list

| Issue | Status | What I saw |
|---|---|---|
| 1 Mid-air hoop | Open | Still an open ring round her at 79.8-80.5 |
| 2 Everters not out and near | **Fixed before the clench**, partly in it | S1 is out more than 25 cm with its mouth within 35 cm of her head for 42% of 70.5-78.3 s (was 0%). In the clench: S1 14%, S2 and S3 0%. Still: `v86/04_everter_reaches_her.jpg` |
| 3 No pin, no taunt | Open | See the pool creature notes below |
| 4 Same squat | Open | Her boots now dip into the pool, but she still holds the squat with her back to them |
| 5 Release hidden | **Fixed** | Her whole body, the ring and the pool are in frame. She is small in it; a slow push-in would help |
| 6 No wall in the cutaways | **Fixed** | Wall on both sides of her. The leftovers are issue 20 |
| 7 Tangle | Better | From the side angles the heads are spread out. In the clench S1-S2 and S1-S3 still come within 1-5 mm, and tentacle B goes 82 mm through S3 at 81.5 |
| 8 Faces not seen | Partly fixed | "Pounding" is now excellent. "Die, just die" and "Bones" still show her back |
| 9 Everter over her face | **Fixed** | The shot opens on her clear face |
| 10 First everter snaps in | Open | Up to 36 cm a frame for about 7 frames at 70.1-70.3 |
| 11 The drop | Open | Same short fall, by eye |
| 12 Waves read as a diagram | **Mostly fixed** | The lens follows the wave, and at 41.4-42.2 the wall really pinches her waist. The muscle layers barely show at 768 px wide |
| 13 Gush during a whip-in | **Fixed** | The lens holds still through the hit |
| 14 Tentacle slabs | Open | Same two slabs. They cover less of her on PS1 |
| 16 Snaps and thrash | Open | Elbow flips at 65.77 and 84.20. 12% of tentacle ring samples still jump. W's tip reverses 3.6 times a second (was 4.4) |
| 17 Floating dots | Open | Two glowing blobs at 66.4-66.5, then square dots |
| 18 No contact in the clench | Open | Share of her trunk within 8 cm of the wall: 0% (was 1%). The gap is still wider in a squeeze (142 mm) than between squeezes (99 mm). Still: `v86/03_clench_still_no_contact.jpg` |

**What "It toys with her" still needs (3 and 4):** the reach is right now, but every attack lands on the back or top of her head while she looks at the wall. If she turned and saw it coming, the same moves would be far more frightening.

## The pool creature beat (`snaptrap-evbeat`, off by default)
Seen with it on, 76.5-92 s. Still: `v86/06_pool_creature.jpg`. It is the scariest new idea in the film: the slow surfacing and the opening jaws are excellent, and we see her face. It takes the place of ev19's pin beat, which was removed in `9d8fb24`; I could not find the reason in the repo. It has no pin and no everter taunt. The parent confirms the user still wants those, so issue 3 stays open. This beat is ev19's extra, and the user will decide whether to keep it. To fix, worst first (ev19):

1. **It leaves too fast.** At 86.45 it is right in front of her with its jaws open; by 86.55 it is nearly under. Give it about a second to thrash and sink.
2. **The cut is hard to read.** The blade reaches the snout for only a frame or two around 85.42-85.45. Then she holds the blade out stiffly while the head swings back into it at 86.25-86.45. Hold the contact, let the blade drag through, and have her arm take the jolt.
3. **"It comes for her" has little threat** (82.4-84.8). The creature is a low lump at the bottom of the frame while she poses with the machete. Show eyes or teeth moving closer.
4. **The acid column looks solid** (88.6-90.6): a smooth brown pillar with one white highlight, and no splash where it lands. Break it up and make the pool jump.
5. **The machete seems to pass through her** at 76.05, just before the beat, where the blade in the wall crosses her body in the lens.

## Checks on v40.86

| Check | Result |
|---|---|
| Gullet jitter 28-36 s, detailed (limits: wall 5.2, spine 5.5) | Wall 5.13, spine 2.47: passes with almost no room |
| Same, PS1 | Wall 5.24, spine 2.53: wall just over, unchanged |
| Gullet jitter 34-44.4 s (outside the gate) | Wall 5.58, spine 4.16 |
| Clipping 46-92 s, her body | Clean |
| Clipping 46-92 s, tentacles | **One bad step:** B goes 18 mm through the stomach wall at 79.70. sph18 or sto19 to look |
| Stomach wall movement in the clench | Calmer: worst acceleration 176 m/s2 (was 239) |

**PS1**, 25-96 s, film lens, every fourth step: the same picture for the open issues it can show (1, 4, 8, 14, 17, 18, 20, 21, 22).

**Not covered:** sound; PS1 from other angles; the creature beat on PS1. Judged from frames and frame strips, not live video.

---

# First review: v40.74

Base: v40.74 (`0329ef5`), detailed models, default settings. No src files changed.

**The short version.** Three things stop this stretch from landing:
1. The everters are hardly ever close *and* out at the same time.
2. She holds one squat, facing the wall, for the whole spewer act.
3. The gullet's cutaway shots remove the wall that should be crushing her.

*Changed after user feedback:* issue 1 is now only a motion bug, and issue 15 is withdrawn. Passing contact and framing are no longer flagged as content.

## How this was checked

- **Playback:** every shot from 19 to 92 s was stepped continuously at the film's own pace (30 steps per real second, `0.75 x slowAt(t)` each), with no seeking inside a segment. The first pass drew every third step. The five clips below draw every step.
- **Angles:** the film lens, plus 3 orbit angles sampled every 0.5 s or so. The orbit views cut away whatever is in front of her. The high angle was often blocked by the roof.
- **Judged from frames and frame strips**, not from watching live video. Sound was not reviewed.
- **Numbers** come from probe scripts that read the live scene (stalk paths, tentacle rings, body capsules).
- **Not covered:** sound, and the PS1 models before 25 s or from other angles.

Clips (film lens, 30 fps, real speed), in `docs/img/r19/qa/`: `clip_shove.mp4` (24.7-28.6), `clip_wave.mp4` (32.0-35.8), `clip_exit.mp4` (55.6-62.6), `clip_evert.mp4` (67.9-75.0), `clip_clench.mp4` (75.0-84.8).

## Ranked issues, worst first

### 1. The coil arrives as a hoop in mid-air (motion bug; now ranks with 16)
- **When:** 78.9-79.5 s, "Spat back (wide)". Still: `01_waist_coil_on_chest.jpg`
- **What:** the W tentacle hangs round her upper body as an open ring, with no visible contact, before it grips. It reads as a prop, not a grab.
- **Fix:** let it touch her at one point first, then wrap and tighten from there, with her body reacting to the pull.
- **Owner:** sph18

### 2. The everters are hardly ever out and near her at the same time
- **When:** 68-84 s. Still: `02_everters_never_reach_her.jpg`
- **What:** two separate states, combined only for moments (for example 10-19 cm out at 0.5-0.6 m, around 80.8, 81.3 and 83.0 s):

| | Proboscis out | Sheath tip to the centre of her head |
|---|---|---|
| Teasing and gushing, 69.6-76.8 | up to 30 cm | 0.8 m at the closest |
| Close to her, 77.3-84 | 2 cm or less in 78% of samples, brief peaks of 8-26 cm | mostly 0.3-0.9 m |

- **Why:** `12dz_sprayers.js:647` caps the reach at 0.22 (model units), and cuts it to almost nothing whenever the head is within about 0.3 m plus its own length of her. The nearer it gets, the more it hides. This is the user's "don't evert enough" complaint.
- **Fix:** hold the *sheath* back at 0.7-0.9 m and let the *proboscis* cross the gap. Raise the cap to 0.6-0.8 m of visible length, and stop the lips 5-10 cm from her face instead of 30 cm.
- **Owner:** acid18 (reach), ev19 (use in the beat)

### 3. No pin and no taunt
- **When:** 69.5-71.2 s, "It toys with her" and "Her face: it is choosing"
- **What:** the two shots that promise the taunt run 1.1 s and 1.2 s on screen. In the first the everter stays about 1 m away in the background. In the second it is out of frame. She never looks at it.
- **Why it matters:** this is the user's main complaint, and the build-up to the first gush has no threat in it.
- **Fix:** put the new beat here, before "The first gush", at 6-8 s on screen: she turns, her back hits the wall, she is pinned by waist and wrists, it comes to her face, feints, draws back dripping, returns, then gushes. Use one everter; keep the rest out of frame.
- **Owner:** ev19, with lab18 (pose) and cam19 (framing)

### 4. She holds one squat for the whole spewer act
- **When:** 62.5-76 s. Still: `07_same_squat_62_to_76.jpg`
- **What:** the same deep squat facing the wall. Her hips stay within about 10 cm from 62.5 to 75.6 s. Only her arms and tail change. Her boots rest on top of the liquid as if it were a floor.
- **Why it matters:** she does not flee, slip, turn or fall, so nothing seems to be happening to her. It is the most boring stretch of the film.
- **Fix:** give each beat its own body: scramble back, slip, turn to face it, get knocked down by the gush, cower, get dragged up into the pin. Sink her shins into the pool.
- **Owner:** lab18

### 5. The release is hidden behind a blank wall
- **When:** 57.4-58.2, 59.1-59.7 and 60.4-61.4 s, "The ring on her waist", "The second mouth" and "It lets her go (wide)". Still: `04_release_wide_blocked.jpg`
- **What:** the near stomach wall is not cut away and fills the lower half to two-thirds of the frame. In "It lets her go" her head is cropped at the top and her legs are behind the wall.
- **Why it matters:** this is the payoff of the whole gullet, and it cannot be seen.
- **Fix:** extend the section cut through the stomach's near wall, and lower the aim so she and the pool are both in frame.
- **Owner:** cam19

### 6. The cutaways remove the wall that is squeezing her
- **When:** 27.1-28.5 s "Shoved on (cutaway)" and 36.5-38.4 s "The coil (from its heart)". Still: `05_cutaway_no_wall.jpg`
- **What:** the window opens so wide that she lies in empty earth between two pink rims, with nothing touching her. "Shoved on" also starts with about a second of closed tube and a tiny porthole.
- **Why it matters:** the squeeze is the point, and these two shots show the opposite. It makes the gullet feel floaty even where the physics is right.
- **Fix:** use the lengthwise section that "The wave" uses, so the wall is seen pressing on both sides. Or shrink the window so its rim touches her. Open on her, already visible.
- **Owner:** cam19, with clamp18

### 7. The everters and the sphincter head tangle
- **When:** 68.7-69.3, 72.5-73.7 and 79-82.5 s. Still: `03_crowding_orbit.jpg`
- **What:** in the first two windows the stalks come within 0-3 cm of each other. From 79 to 82.5 s they pass *through* each other by up to 17 cm, and the tentacles come within 4-6 cm or touch. At least three stalks are within 0.6 m of her head in about two thirds of the samples from 79.7 to 82 s, with four tentacles already on her.
- **Why it matters:** it reads as one dark knot. No single creature threatens her.
- **Fix:** one lead at a time. The rest draw back to the wall in their own quarter, at least 0.4 m apart. The sphincter head owns overhead; the everters come in from the sides.
- **Owner:** acid18 (spacing), sph18 (tentacle lanes)

### 8. Ten "(her face)" shots do not show her face
- **When:** 32.1, 38.5, 44.2, 50.1, 50.7, 51.2, 58.2, 62.5, 65.2 and 66.7 s. Still: `06_her_face_not_her_face.jpg`
- **What:** we see the top or back of her head, her back, or a head too small to read. At 32.1 s she is a speck in the tube. 50.1 s starts hidden and shows her face only late in the shot.
- **Why it matters:** her fear is the emotional line, and from 44 to 67 s we rarely see it.
- **Fix:** start with 62.5, 65.2 and 66.7 s: put the lens between her and the wall, or turn her head to it. In the gullet, tip her head back towards the lens.
- **Owner:** cam19 (lens), lab18 (head turn)

### 9. An everter covers her face on the cut to her face
- **When:** 79.70-79.9 s, start of "Spat back (her face)". Still: last frame of `02_everters_never_reach_her.jpg`
- **What:** the shot opens with a thick sheath lying across her face and upper frame.
- **Fix:** keep the line from lens to face clear for the first 0.5 s, then let one come in from the side.
- **Owner:** acid18, with cam19

### 10. The first everter snaps into place
- **When:** 68.56-68.71 s, "It uncoils over her". Still: `08_s1_pop_68_68.jpg`
- **What:** its tip goes from about 2.15 m to 1.16 m from her head in 0.15 s of scene time. Frame to frame, the biggest visible jump is 68.66 to 68.68 s, the largest non-cut change in that clip outside issue 13. Both of my continuous runs show it.
- **Why it matters:** it is the first everter's entrance, and it pops instead of uncoiling.
- **Fix:** find what switches state there (the easing or keep-off step in 12dz is my guess) and limit tip speed. Let it uncoil over 1-1.5 s.
- **Owner:** acid18

### 11. "The drop" barely drops
- **When:** 61.2-61.5 s. Clip: `clip_exit.mp4`
- **What:** her boots are only 0.7-0.8 m above the pool while her arms are still in the ring, so the fall lasts about 0.3 s of scene time. She lands in the same squat as issue 4.
- **Fix:** hold her hanging by the wrists for a beat, then lengthen the fall and give it a real splash, sink and gasp.
- **Owner:** lab18 and cam19

### 12. The waves read as a still diagram
- **When:** 32.5-35.7, 39.1-42.4 and 47.6-50.1 s, the three long sections. Stills: `09_wave_section.jpg`, `10_gullet_gaps.jpg`
- **What:** the best gullet shots, but the cut face is flat, untextured pink, and the framing is nearly identical all three times. Dark gaps show under her body and round her legs (39.4-40.7), so the wall is not hugging her there. At 49.9 s her arm is up and free of her body, against the standing ask for pinned arms.
- **Fix:** give the cut face muscle layers and wet edges. Close the gaps behind the wave. Make each section different: head, hips, then legs, with a push-in on the crush.
- **Owner:** clamp18 (wall), cam19 (framing)

### 13. The gush lands during a whip push-in
- **When:** 74.08-74.41 s, "It hangs over her (side)". Clip: `clip_evert.mp4`
- **What:** the lens rushes in over about 0.4 s just as the stream hits, so the hit and her reaction are lost. The sphincter head and two everters also overlap in the frame.
- **Fix:** finish the push before the ring opens, then hold still for the hit.
- **Owner:** cam19

### 14. Tentacle slabs block "At the surface (her face)"
- **When:** 82.5-83.3 s. Still: last frame of `01_waist_coil_on_chest.jpg`
- **What:** two thick lengths of the W coil lie across the foreground with blunt, cut-looking ends. They hide her struggle and are the biggest thing in frame.
- **Fix:** route the tentacle behind her or to the side of the lens in this shot, or shift the lens to clear it.
- **Owner:** sph18, then cam19

### 15. Withdrawn
This was a framing note on "Spat back (wide)". It was not a craft problem.

## Added in update 2

Issue numbers stay fixed so they can be cited. The rank is given on each new issue.

### 16. Her arm snaps and the tentacles thrash in the clench (rank: just after issue 4)
- **When:** worst at 82.62-82.75 s, "At the surface (her face)", and 77-79 s. Still: `13_arm_snap_82_7.jpg`. Clip: `clip_clench.mp4`
- **What:** in 0.13 s of scene time her right arm goes from across her chest to out at her side, with an elbow flip. The coil in front of the lens changes shape from frame to frame.
- **Numbers** (`tent_calm`, 62-85 s, run at 30 fps, not its default 60):
  - 12% of ring samples are drawn more than 1 cm further along in a frame than their simulated position moved, by up to 73 cm.
  - The W tentacle's drawn tip reverses 4.4 times a second.
  - The worst half-seconds are 78, 77, 78.5 and 82.5 s.
- **Numbers** (`motion_check`, 61-85 s, 30 fps): elbow flips at 64.27 and 82.70 s, both beyond its limit.
- **Why it matters:** "no tentacle spazzing" is a standing ask, and this is the climax.
- **Fix:** ease the wall, body and lens guards in over several frames instead of moving rings at once. Blend her arm into tentacle B's grip over 0.3-0.4 s.
- **Owner:** sph18 (guards), lab18 (arm)

### 17. Floating dots are still on screen (rank: just after issue 10)
- **When:** 64.9-65.6 s, "The stab" and "Die, just die (her face)", and 78.6-79.2 s, "Spat back (wide)". Still: `12_floating_dots.jpg`
- **What:** pale blobs, then square yellow-green dots, hang in the air by her hand after the stab. Amber dots fill the air at 78.8 s. Both models show them.
- **Why it matters:** floating dots are banned, and the yellow-green ones are close to the banned lime.
- **Fix:** replace the stab's dots with a few heavy strands that fall, in dark amber. Do the same for the spit-back.
- **Owner:** fix18

### PS1 models
Checked from 25 s to the end, film lens only, every fourth step. Issues 1, 5, 6, 8 and 17 look the same there, so they do not depend on the model. Issue 4 looks the same too, as far as the film lens shows. The aftermath (92.9-95.9 s) showed no problem in that pass.

## Added in update 3

### 18. The stomach clench never squeezes her (rank: just after issue 4, ahead of 16)
- **When:** 76.7-84.7 s, "The walls close in" to "The surface closes". Still: `14_clench_no_contact.jpg`
- **What:** the walls do move, but they stop short of her. In "The walls close in" and "The ring hits (her face)" the film lens shows her in open space with the wall far behind.
- **Numbers** (`stomach_check`, `clip_check`):
  - Only 1% of the sample points on her trunk have the wall within 8 cm, during the squeezes and between them.
  - The nearest wall is on average *further* from her trunk during a squeeze (128 mm) than between squeezes (77 mm). The crush may be out of step with her.
  - At the half-second marks from 78 to 88 s, the wall is 28-61 mm from the nearest part of her body.
  - The gap jumps more than 40 mm within 0.2 s on 115 frames, first at 77.1-77.5 s.
- **Why it matters:** this is the climax of the stomach. It should feel like the gullet's squeeze, but bigger.
- **Fix:** press the folds onto her back, shoulders and legs and hold them there, with her body giving way. Ease the wall in rather than letting the gap jump. Then stage one shot where the wall is seen landing on her.
- **Owner:** sto19 (wall), lab18 (her reaction), cam19 (the contact shot)

### Gate checks on the base build
- **Clipping, 46-88 s, detailed:** none. No step has her or a tentacle more than 1 mm through a wall, or a tentacle more than 1 mm through her.
- **Gullet jitter, 28-36 s** (limits: wall p99 5.2, spine p99 5.5):

| Models | Wall | Spine | Result |
|---|---|---|---|
| Detailed (run twice, same result) | 5.13 | 2.47 | pass, with almost no room |
| PS1 | 5.24 | 2.53 | wall just over |

- **For clamp18:** the wall is rougher after the gate's window. From 34 to 42.9 s it reaches 5.72 (5.59 with cuts left out). Some part of the wall touches her on 88% of rows, and the median gap all round is 17-22 mm, but at the worst tenth of points the gap is over 107 mm (25.6-34 s) and over 139 mm (34-42.9 s), which fits the dark gaps in issue 12.

## Review of lab18's pin demo (`origin/claude/r18-lab` at `c459a02`)
Checked from its three demo clips, not re-rendered. The beats are the right ones for issue 3, but these poses do not sell them yet. Times are seconds into the clip. Still: `15_lab_pin_demo.jpg` (side view left, front view right; 4.8 s top, 7.6 s bottom; brightened to show the wall).

1. **She is not against a wall** (side clip, 3.4 s on). There is open space behind her back, and her tail swings freely in it. Her trunk leans forward, away from the wall. *Fix:* bring her shoulder blades, not only her hips, to the drawn wall. Lean her back into it, let the wall dent round her, and press her tail flat or to one side. The demo may be using a poor wall point, so check the gap to the wall as drawn.
2. **The slump reads as sinking into the pool** (from about 4.4 s). She ends up waist-deep in acid, sitting upright, and her folded legs are mostly hidden. *Fix:* choose a wall point above the waterline, or a fold she can slide down. Keep her back in contact all the way, with her knees in view. *Also ev19,* who picks the wall point.
3. **The shield does not shield** (7.6-9.2 s). Her forearms go up above and behind her head, so her face is open to the spray. At 6.4 and 7.0 s one elbow points straight back, where the wall should be. *Fix:* bring the elbows forward and the forearms across her face. The code already aims her hands in front of her face, so look at the elbow hint (it points back toward the wall) and at the head ducking after the target is set.
4. **The film cameras miss the beat** (film-lens clip). During the near miss, about 5.6-6.8 s, she is at the edge of the frame or out of it, so her disgust is not seen. *Fix:* one held shot with her face, the mouth beside it and the wall behind her. *Owner:* cam19 with ev19.

## What works: keep it
- "Dragged down (one take)", 19-21.2 s: clear, fast and frightening.
- "Dragged under (held)", 24.8-25.2 s: her hands vanishing into the closing ring is the best image in the gullet.
- "The choke (cross-section)", 44.8-46.6 s: the wall really is tight on her.
- "The everter (close)", 75-76.7 s: the best view of the design. Its silhouette is what the taunt should use.
- "The surface closes (from above)", 83.4-84.7 s: her face is clear and the beat reads at once.

## Measurements
- **Everter tip to her head, and length out:** measured every third step, 66-87 s. The length is computed from the head's own formula and its cap, not from the drawn mesh.
- **Coil position:** ring samples projected on her hip-to-shoulder line, every fourth step, 78.3-88.2 s.
- **Stalk clearance:** surface to surface, from the stalk paths. Negative means overlapping.
