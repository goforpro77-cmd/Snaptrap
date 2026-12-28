# Round 21: the fluid of the three spews (spew21)

Branch `claude/r21-spew`. New file `src/12dzs_spewfluid.js`, toggle `snaptrap-spew21` (default on; off = the film as before, pixel for pixel).
Hooks outside it: three one-line guards in `src/12dz_sprayers.js` (its own thin stream, crown and film runs are skipped for the three gushes
of the everter sequence), one call in `src/17_game.js`, one row in `src/17z_setup.js`. Stills tool: `tools/spew_stills.js`.

## Batch 1

What is drawn now (all meshes, 12dy's acid material, pure in t):
- A's direct hit: a rope 7.5 cm across from its mouth onto the top and back of her left shoulder (a point fixed to her body), 1.3 s, surge,
  sputtering tail, gobbets; a low collar and a crown of thick drooping ropes where it lands, streaks, runnels down her arm and back, drips.
- B: a rope 6 cm across onto the wall beside her head on B's side, a crown on the wall, a fan of streaks onto her right shoulder and hair,
  runs down the wall, short runnels on that shoulder.
- The deluge: a column 27 cm across onto her upper back by the wall, a collar, a skirt of thick ropes thrown out to the pool, sheets down
  the wall, runnels over her shoulders and arms, heavy slugs after.
- Low crowns on the pool where run-off lands; `spew21LandAt(t)` for wear20's rings.

Accessors: `spew21LandAt(t)`, `spew21HitsAt()`, `spew21Impacts()`, `spew21Aim(key)`, debug `window.__spew21`.

Gates: build; seek_test OK on ps1 and detailed; still_ab with `snaptrap-spew21=off` against the build before, 10 times 100 .. 119 s, 0.000% on
both models; clip_check 95 .. 125 on both models, 0 steps through her or the wall. Cost (headless, software GL machine): detailed 0.3 .. 1.0 ms
a frame (the deluge is the 1.0), PS1 0.2 .. 0.7 ms.

Clip (real speed, detailed, 112.4 .. 118.2 s): `img/r21/spew/b1_spews_detailed.mp4`. Frames: `img/r21/spew/b1_frames_detailed.jpg`, PS1 stills `img/r21/spew/b1_stills_ps1.jpg`.

Still wrong:
- A's rope cannot be seen on the detailed model: the everter's mouth is 10 .. 15 cm from her shoulder when it spews, so there is no arc, only
  the splash. It needs the mouth held about half a metre back (acid18).
- The splash ropes off A's hit are thin at the film's distance and fan out like straws; not yet a crown.
- The deluge column passes over the back of her head as seen from the lens; its ropes are few and regular.
- No mist yet; the pool does not heave (wear20's surface); her reaction is unchanged (end20).
- The deluge costs 1.0 ms on the detailed model: at the budget, to be trimmed.

## Batch 2

- The splash ropes off each hit are thicker, shorter, drooping, and beaded (they neck and swell with what feeds them) instead of thin straight straws; the streaks are fatter and shorter.
- Half of A's runnels now follow her upper arm to the elbow; runnels sit 14 mm off her proxy so they show over the mesh.
- The deluge lands nearer the wall (behind her head); fewer runnels and wall sheets under it (cost).
- `spew21Aim(key)` for acid18.

Gates: seek_test OK on both; still_ab toggle off, 7 times 105 .. 118 s, 0.000% on both; clip_check 95 .. 125 on both, 0 bad steps.
Cost (headless): detailed 0.6 .. 0.9 ms, PS1 0.2 .. 0.6 ms.

Clip: `img/r21/spew/b2_spews_detailed.mp4`; frames `img/r21/spew/b2_frames_detailed.jpg`; close crops `img/r21/spew/b2_close_detailed.jpg`.

Still wrong: A's rope is still short (the mouth is too close: waiting on acid18); the runnels on her arm are hard to make out from the front
lens; no mist; the pool's heave and her reaction are with wear20 and end20; PS1 has had stills only, no clip watched yet.

## Batch 3: A rears back to fire

Behind the same toggle (`SPEW21_LS` in 01_core, so 12dz's tracks can read it at load): two keys added to A's track in 12dz (EVA) and one
factor in `spwEvertAt`. From aSpew - 0.62 its head draws off up and to her left and its proboscis draws most of the way in; it recoils a
little as it fires and stays back through the flow; then acid18's own key takes it on. The gout now crosses about half a metre in view.

Gates: seek_test OK on both; still_ab toggle off against the pre-spew21 build, 8 times 105 .. 118 s, 0.000% on both; clip_check 95 .. 125
on both, 0 bad steps; everter_clear 111.5 .. 115.5: least gaps A-B 135 mm (as before), A-S4 256 mm (was 71 mm), B-S4 268 mm (as before),
largest head moves per step unchanged; tent_ev 111 .. 116: unchanged (least 148 mm).

Clips (real speed, 111.8 .. 118.2 s): `img/r21/spew/b3_spews_detailed.mp4`, `img/r21/spew/b3_spews_ps1.mp4`; frames `b3_frames_detailed.jpg`, `b3_frames_ps1.jpg`.

Still wrong: A's head sits in the dim top-left corner of "It spews by her" while it fires (the lens could widen or pan a little: cam19);
no mist; runnels on her arm hard to see from the front; the old drop mesh's plates at the flood (12dz drpMesh) not yet restyled.

## Batch 4: the old drop mesh's plates at the flood

wear20's finding (qa19 #43): the bright flat orange plates lying on the acid at the flood were 12dz's pool spatter under a gush (spwGushH: drops
flattened to 0.16 of their height, up to 20 cm across). Behind the toggle they are now beads of at most 12 mm that sink and are gone in 0.7 s.
Off | on at 126 s and 127 s: `img/r21/spew/b4_plates_off_on.jpg`.

Gates: seek_test OK on both; still_ab toggle off against dev v41.02 (off), 7 times 113 .. 128 s, 0.000% on both models.

## Batch 5: mist, runnels, phones

- Mist: up to 7 large faint soft quads (shaded, normal blending, at most 14% opacity, faded near the lens) rise and spread off where the deluge
  lands, 2 small ones off A's hit.
- A's runnels along her upper arm are wider and sit prouder, so one or two read from the front lens.
- Under PHONE.on the splash ropes and streaks are halved again.

Gates: seek_test OK on both; still_ab toggle off against dev v41.02 (off), 6 times 112.6 .. 118 s, 0.000% on both; phone mode renders with no
page errors. Cost (headless): detailed 0.6 .. 1.0 ms (the deluge is the 1.0), PS1 0.3 .. 0.5 ms.

Clip: `img/r21/spew/b5_spews_detailed.mp4`; close crops `img/r21/spew/b5_close_detailed.jpg`.

Still wrong: the mist is very faint in stills (not yet judged in motion on PS1); the deluge is at the 1 ms budget on the detailed model;
the deluge column still crosses behind her head from the lens (it lands on her upper back by the wall); A's head is in the dim corner of the
frame while it fires (cam19).

## Batch 6: the deluge is a mass that breaks (qa20 Q50)

- Its centre is aimed at her hunched shoulders and upper back, at least 19 cm behind her crown, by the wall; never at her head.
- The flow is a first heavy slug (0.35 s), then two more surges, thin between them (`surgeD`); each surge lands on another side of her
  shoulders (`dSide`: centre, 12 cm to one side, 12 cm to the other), so nothing is held on one spot for more than about 0.4 s.
- The ropes thrown off it go mostly out to both sides (curtains off her shoulders) and follow the surges.

Gates: seek_test OK on both; still_ab toggle off against dev v41.02 (off), 6 times, 0.000% on both; clip_check 95 .. 125 on both, 0 bad steps.
Stills from the film lens at deluge + 0.2, + 0.8, + 1.5 s on both models: `img/r21/spew/q50/` (and `sheet.jpg`: detailed above, PS1 below, + 0.2 .. + 1.8).

Still wrong: from this low, close lens the column is still seen in front of the wall right beside and behind her head; her pose is end20's.

## Batch 7: the fluid stops holding a shape (qa19 #48) and the after-slugs

What changed (all in `src/12dzs_spewfluid.js`, behind `snaptrap-spew21`):

- Own material for every bank instead of the shared acid material: translucent amber, soft view-angle edge (alpha 0.12 at the rim to 0.74 face-on),
  specular cut and broadened, no mirror highlight. The gold-foil look on the detailed model is gone.
- The column ends at its own width: the flared foot (the "hat brim" disc and the cone on her head) is removed.
- The rope "tongues" off each hit are now short pulsed gobbets, each thrown at its own angle and speed and gone within its own flight; nothing
  is fed from a fixed ring any more, so the wire-claw prongs are gone.
- Crowns are uneven cups rather than closed shells.
- Runnels drain: every ribbon on her thins from the top and is gone 1.1 s after its feed stops; the whole fluid group fades over the last
  0.3 s before `T_EVS1` and is off after it. Nothing of mine is on screen in "The everter (close)" (the stiff loops and the cone at
  117.9 .. 119.6 are gone on both models).
- After-slugs: two, at deluge + 0.16 and + 0.36 of its flow, both before `T_EVS1`, aimed as the deluge is (mid-shoulders, at least 19 cm
  behind the crown, from her live shoulder and head positions). The brief asked for four out to 118.8; I did not add any after `T_EVS1`
  because that is another shot with S4 out of frame and they would come from nowhere.

Gates: build OK; seek_test OK on both; still_ab toggle off against dev v41.02 (off) at 113.3, 114.5, 115.5, 117.2, 118.0, 119.4: 0.000% on
both; clip_check 95 .. 125 on both, 0 steps through her or the wall. Cost: detailed 0.5 .. 1.0 ms (1.0 at 116.2), ps1 0.2 .. 0.5.

Still wrong, by eye from the clips:

- The deluge is still one tan column held between S4's mouth and her shoulders for about a second. It surges and shifts but it does not
  neck and break; in stills it reads as a soft bag. This is the biggest remaining fault.
- A's and B's streams are smooth tubes of even width: no necking into drops along the flight.
- The hits do not burst wide. Mass is kept to the impact (no thinning) but the crown is small and leaf-shaped, not a sheet thrown outward.
- The new material is matte and a little flat: it lost the foil but also most of the wet look. PS1 reads as flat caramel.
- The streak drops still read as a scatter of small dashes around the hits.
- Her reaction (end20's duck) is not merged into this branch; A's head stays in the dim frame corner (lens, cam19).

Before / after at qa19's times, both models: `img/r21/spew/b7_before.jpg`, `img/r21/spew/b7_after.jpg`; close crops
`img/r21/spew/b7_close_detailed.jpg`. Clips (real speed, 111.8 .. 119.6 s): `img/r21/spew/b7_spews_detailed.mp4`,
`img/r21/spew/b7_spews_ps1.mp4`; frames `b7_frames_detailed.jpg`, `b7_frames_ps1.jpg`.

After merging dev (which adds "Her face: it burns", 1.4 s after the deluge, and end20's duck): my fluid now ends at the sequence's own end
(`T_EVS1 - BURN_X`), so the added face shot carries none of it. Gates re-run on the merged build: seek_test OK on both; still_ab toggle off
against the new dev (off), 7 times 113.3 .. 119.4, 0.000% on both; clip_check 95 .. 125 on both, 0 bad steps; cost detailed 0.5 .. 0.9 ms.
The clips and frame sheets above are from the merged build; `b7_before.jpg` / `b7_after.jpg` are from before the merge (same lens both sides).

## Batch 8: streams that neck and break, thrown sheets, the wet look, teardrop drops

- Streams and the deluge neck in flight: a wave carried with the fluid grows with distance from the mouth until it pinches the rope into
  separate rounded lobes with air between them before the hit (A/B about 4 lobes in flight, the deluge 2 .. 3). The deluge is thinner
  (radius 0.105, was 0.135) and no longer a held column.
- Each hit throws a sheet: with every pulse a crown opens to full width (A 0.105, B 0.085, deluge 0.2 leaning away behind her) in 0.12 s,
  thins, its lip tears into lobes as it sags, gone in 0.34 s. Two in the air at most.
- Material: opaque-ish body with a soft outermost fade, a bright thin rim, a narrow highlight streak that moves with the flow, darker core.
  PS1: two-tone (amber body, pale edge band), no highlight.
- Drops: under half as many, about 1.7 x the size, teardrop geometry (round head leading, tapered tail).
- After-slugs moved earlier (deluge flow + 0.1 and + 0.23); the pool landing list ends with the second one. Nothing falls after the
  sequence's own end.

Gates (before merging dev head): seek_test OK on both; still_ab toggle off vs dev c0477d2 (off), 7 times, 0.000% on both; clip_check
95 .. 125 on both, 0 bad steps; cost detailed 0.4 .. 1.0 ms, ps1 0.3 .. 0.5.

Still wrong: the lobes of A's stream are large and egg-like in close crops (they read as a string of beads more than a torn stream);
the deluge's first slug leaves the mouth with a blunt flat top; the thrown sheets are short-lived and small on screen at the film's lens
and I cannot say they read as a sheet at real speed; the highlight streak is faint; in "The roof lets go" she ducks to the frame's bottom
edge so most of the deluge's landing is out of picture (cam19 is reframing).

Clips (112.2 .. 119.4): `img/r21/spew/b8_spews_detailed.mp4`, `b8_spews_ps1.mp4`; frames `b8_frames_detailed.jpg`, `b8_frames_ps1.jpg`;
close crops `b8_close_detailed.jpg`.

## Batch 9: a torn stream, bigger sheets, rounded slug heads, cost

- The necking is uneven: the wave's phase and the pinch threshold are both warped by slow noise, so lobes come in different lengths (long
  ropes, short gaps) and a ragged thin thread still joins some of them.
- Thrown sheets about double the width (A 0.2, B 0.16, deluge 0.3), 0.5 s each, leaning 0.7 the way the stream was going (the deluge's
  away behind her head).
- Every lobe starts and ends with a rounded cap (two extra rings), and its leading end is drawn out.
- Highlight streak broader and about 1.8 x stronger.
- Cost: the old probe sampled fixed seconds and missed the peaks; a sweep every 0.4 s from A's first fluid showed batch 8 peaking at 1.6 ms
  on detailed. Trimmed rings, runnel points and counts: now 0.1 .. 0.9 ms on detailed, 0.1 .. 0.6 on ps1 (min of 14 samples, software GL).

Gates on the merged build (dev head): seek_test OK on both; still_ab toggle off vs dev head (off), 7 times across the sequence, 0.000% on
both; clip_check 95 .. 125 on both, 0 steps through her or the wall.

Still wrong: A's sheet is thrown again with every pulse, so over the 1.3 s of flow it reads as one standing gold fan off her shoulder,
close to a cloak; it should be one big burst then smaller ones. The deluge still starts as a thick blob close under the mouth (the fall
is only about 0.4 m). On PS1 the sheets are flat yellow shapes. Most of the deluge's landing is at the frame's bottom edge.

Clips (merged build, from 113.4): `img/r21/spew/b9_spews_detailed.mp4`, `b9_spews_ps1.mp4`; frames `b9_frames_*.jpg`; stills
`b9_stills_detailed.jpg`.

## Batch 10: bursts not a fan, the deluge's neck, torn sheets, PS1 tones

- Sheets are thrown on a schedule per hit: one big burst at first contact, then two to five smaller uneven ones (A at +0.34, +0.61, +1.02 s;
  the deluge's follow its surges). Each lives 0.4 .. 0.57 s. No standing fan.
- Sheets tear: holes open toward the lip (a discard pattern in the fragment shader, both models).
- The deluge leaves the mouth as a neck (0.42 of its width) and widens as it falls; necking into lobes starts later in the fall.
- PS1: three tones (dark core, amber body, pale edge band) and a broken edge; no flat yellow block.

Gates on the merged build (dev head, v41.04): seek_test OK on both; still_ab toggle off vs dev head (off), 7 times, 0.000% on both;
clip_check 95 .. 125 on both, 0 bad steps; cost detailed 0.0 .. 1.0 ms (one sample at 1.0), ps1 0.1 .. 0.6.

Still wrong: at the film's lens the smaller bursts are hard to tell from the gobbets; the deluge's landing is still mostly at the frame's
bottom edge (lens); the hole pattern is regular if you look at one sheet in a still.

Clips (merged build, from 113.6): `img/r21/spew/b10_spews_detailed.mp4`, `b10_spews_ps1.mp4`; frames `b10_frames_*.jpg`.

## Batch 11: irregular holes, amber strings, a survey of the other fluids, and a problem with the new close lens

- Sheet holes: three sizes, both coordinates warped, so no regular pattern.
- The heads' own mucus strings and drool (12dy `mucusMat`, ochre-grey with a mirror highlight: read as pale threads) are amber with a soft
  highlight while `snaptrap-spew21` is on. Their motion (hang, stretch, neck, snap, a drop off the end) is 12dy's and unchanged.
- Sheets shrink to 0.3 of their size when the camera is within 0.3 m of the hit (full size from 1 m).
- `window.__spew21.T`: the anchors (gulp, splash, rise, flood, sub, still, evs0, evs1) for tools.

PROBLEM (not fixed): dev head has a new close lens on A's hit (about 114.5 .. 115.2 s). It sits about 0.3 m from her, under and in
front of her torso. Through it my fluid is see-through blades and planes crossing the frame, and the frame is her chest and belly from
below with fluid across it. Stills: `img/r21/spew/b11_close_lens_114.5_115.1_detailed.jpg`. My fluid was built for a lens 2 m or more
away; the lens needs to come back out or go behind her shoulder.

Survey of the other fluids (stills `img/r21/spew/b11_survey_detailed.jpg`; a first look, not a review):
- (a) everter strings: exist (12dy Rope / stringRope); were pale; now amber. Thin (2.4 .. 5 mm), hard to see at the film's lens.
- (b) pool surface: exists (12d2, wear20): rings at landings are there; at about 122 s it reads olive-yellow under her, close to the
  banned green; no visible meniscus at her or the wall.
- (c) flood rise: exists; in the stills from 125 to 130 s I could not see a clear climbing surface or a wet line on her.
- (d) gulp strings: 12b strands; not visible in my stills at 24.6 .. 26.4 s.
Worst two by this look: (c) the flood rise and (b) the pool's colour and meniscus. Not started.

Gates on the merged build: seek_test OK on both; still_ab toggle off vs dev head (off), 6 times 108 .. 127, 0.000% on both; clip_check
95 .. 125 on both, 0 bad steps. No new clip this batch.

## Batch 12: it reads as liquid (qa19 #58), near-lens fade, no opaque mass

- Density from thickness: alpha = 1 - exp(-(radius x how square-on it is seen) / 22 mm). A thick core is dense and dark; a string, a
  sheet and every edge are nearly clear with a bright rim. Sheets carry their real thickness (thin toward the lip).
- A wide mass never goes opaque: alpha is capped from 0.9 (thin bodies) down to 0.56 (radius 11 cm and up), so she is seen through it.
- Near-lens fade: all fluid fades out between 0.42 m and 0.1 m from the camera.
- Drops use the fluid's own material (see-through, rimmed) with a longer tapered tail (no more beans).
- Webs: a thin thread stays stretched between more of the lobes, thinning and breaking before the hit.

Gates on the merged build (dev head): seek_test OK on both; still_ab toggle off vs dev head (off), 6 times 108 .. 127, 0.000% on both;
clip_check 95 .. 125 on both, 0 bad steps; cost detailed 0.2 .. 1.2 ms (one sample at 1.2, one at 1.0; software GL, noisy), ps1 0 .. 0.7.

Still wrong: it is now faint. At the film's lens the thrown sheets and the deluge are hard to see against the bright wall and against
her own orange; the deluge has lost its weight. The close shot still frames her torso from below. The detailed cost has one sample over
the 1.0 ms budget.

Clips (merged build, from 113.8): `img/r21/spew/b12_spews_detailed.mp4`, `b12_spews_ps1.mp4`; frames `b12_frames_*.jpg`; stills
`b12_stills_both.jpg`.

## Batch 13: no pale fluid at any lens, a denser core, the pool warm amber-brown with a meniscus

- Colour cap: after lighting and fog, every fluid pixel is clamped per channel to a deep amber-gold (0.80, 0.50, 0.13, lower when dark),
  so the rim, the highlight, bright lights or stacked layers cannot take it to cream or white. Both models, any lens distance.
- Density: thickness scale 22 mm -> 13 mm and the wide-mass cap 0.56 -> 0.68: the core and the deluge have weight again; edges stay clear.
- Pool (07a's mesh, coloured by 12d1; olive-yellow): each frame after 12d1 its colour and glow are turned to a warm amber-brown of the
  same brightness (ratio 1 : 0.42 : 0.08), its highlight warm. Its texture and wear20's rings are untouched.
- Meniscus: a low lip (12 mm) drawn up her wherever a part of her proxy stands in the surface, from T_SPLASH on, up to 5 (3 on phones).
  Not at the wall yet.

Gates on the merged build: seek_test OK on both; still_ab toggle off vs dev head (off), 6 times 80 .. 128, 0.000% on both; clip_check
95 .. 125 on both, 0 bad steps; cost detailed 0.2 .. 1.0 ms (one sample at 1.0), ps1 0.1 .. 0.6. The pool tint and meniscus run all
through the stomach, outside that cost probe: not measured separately.

Still wrong: I could not see the meniscus in any still at the film's lens (12 mm high, same colour as the pool): unverified. The pool
still leans yellow where its texture is bright. No new clip this batch; stills only. Flood rise and gulp strings not started.

Stills: `img/r21/spew/b13_stills_both.jpg`, `b13_pool_off_on_and_fluid.jpg`.

## Batch 14: the deluge as the biggest fluid event; a dark edge line

- Deluge column: radius 10.5 -> 12.5 cm (11.5 on phones), no thin neck at the mouth (0.8 of full, full width by 45% of its length),
  fewer and shallower pinches, so it is about 25 cm across at her shoulders while it pours.
- Its crown, tongues and thrown drops now leave from where the column really lands (her forearms or shoulders when they are in the way),
  not the aim point; crown wider and taller; thrown drops 38 -> 52 (18 -> 22 on phones), thrown further; runoff ribbons on her wider.
- Shader: a thin dark line at the silhouette of anything with body (reads on the bright wall and on her gear); wide-mass alpha cap 0.8.

Gates on the merged build (dev 807fcff): seek_test OK both; still_ab toggle off vs dev head, 6 times 80 .. 128, 0.000% both; clip_check
95 .. 125 both, 0 bad steps; cost detailed 0.1 .. 1.0 ms (one sample at 1.0), ps1 <= 0.6.

Still wrong: stills only, no real-speed clip this batch. The mouth sits so close above her that the column is short: the event reads
as splash more than as a pour. Several thrown sheets are flat angular plates, close to the banned spiky look, worse on ps1. The dark
edge line is hard to make out at film size. Meniscus still unverified; flood rise and gulp strings not started.

Stills: `img/r21/spew/b14_deluge_detailed.jpg`, `b14_deluge_ps1.jpg` (116.4 .. 117.4 every 0.2 s).

## Batch 15: thrown sheets rounded; the meniscus removed

- Crown sheets: slow round lobes (2, 3 and 5 around, no fingers), a thick rounded rim at the lip instead of a knife edge, they thin less
  as they age, droop and sag less (no bell falling over her), fewer and larger round holes, and a sheet is a film: alpha 0.62 falling to
  0.3 at its lip, so she is seen through it. PS1: no broken-edge cut on sheets.
- Gobbets: round ropes (0.9 x 1.2 of their radius) instead of flat blades.
- Meniscus removed: wear20's collar on her does that job. The pool re-tint stays.

Gates on the merged build (dev 807fcff): seek_test OK both; still_ab toggle off vs dev head, 6 times 80 .. 128, 0.000% both; clip_check
95 .. 125 both, 0 bad steps; cost detailed 0.2 .. 0.9 ms, ps1 <= 0.6.

Still wrong: stills only, no real-speed clip. On ps1 a few thrown pieces are still faceted wedges (8-10 segments round). The long
thrown teardrops read as pointed streaks in a still. Column length waits on the head rearing up. Flood rise and gulp strings not started.

Stills: `img/r21/spew/b15_deluge_detailed.jpg`, `b15_deluge_ps1.jpg` (116.6 .. 117.6 every 0.2 s).

## Batch 16 (qa Q53): A is on her shoulder 0.45 s at most then walks up the wall; B lands low, clear of her head

- A: its target is her left shoulder for 0.42 s after it lands, then moves in 0.3 s to the wall behind her on A's side (0.75 m from her
  head, 0.37 m above it) and stays there. The crown, gobbets, streaks, runnels' feed and mist on her end with the dwell; a small crown
  and three gobbets come off the wall where it walks.
- B: lands on the wall at wallAt(0.5, -0.16) (was 0.36, +0.12): 0.57 m from her head, below head height. The part of its fan that was
  thrown at her hair now goes to her near shoulder and upper back.

Gates on the merged build (dev 807fcff): seek_test OK both; still_ab toggle off vs dev head, 6 times 80 .. 128, 0.000% both; clip_check
95 .. 125 both, 0 bad steps; cost detailed 0.1 .. 0.9 ms, ps1 <= 0.5.

Still wrong: ps1 stills only (114.1 .. 115.8), not seen on detailed, no real-speed clip. B's stream still passes her raised right
forearm on its way; its clearance from her head along the path is not measured, only its landing. The everter A's body does not
visibly sweep with the stream (acid18's motion); wear20's marks on her still assume the old 1.3 s dwell.

Stills: `img/r21/spew/b16_AB_ps1.jpg`.

## Batch 17: the live landing point exported; B's clearance measured

- `spew21Aim("A")` now returns where A's stream is landing this frame (her shoulder, then its walk to the wall); `spew21Aim("Ah")` is
  the spot on her shoulder as before. Values are from the last drawn frame.
- B's stream, sampled along its whole path at 115.2 .. 116.0 every 0.1 s: never closer than 0.49 m to her head on detailed, 0.50 m on
  ps1 (`__spew21.dbg().B.clr`). Sampled times, not every frame.
- Looked at A and B on detailed (114.2 .. 116.0): `img/r21/spew/b17_AB_detailed.jpg`.

Gates: seek_test OK both; still_ab toggle off vs dev head, ps1 only, 6/6 0.000%. clip_check, cost and detailed still_ab not re-run
(no drawn geometry changed since batch 16).

## Batch 18: flood survey (no visual change)

- `__spew21.dbg().pool` reports the pool material's colour, glow and visibility. It is amber-brown (7a3309) at 122, 124.8 and 129.6 s.
- Survey of 123.5 .. 129.6 on detailed (`img/r21/spew/b18_flood_survey_detailed.jpg`): the acid still reads mustard at 123.5 and 124.8 s
  (pixels 148,105,28 and 173,128,72; green/red 0.71) although the pool's own colour is amber. Holding 12d2's glow and up-light to amber
  changed no pixel there (reverted). Lead, not verified: 12d2's BS_HAZE tints whatever lies under the surface by (0.3, 0.27, 0.1), an
  olive, and that shows through the pool. At 129.6 s the surface reads amber-brown.
- The flood rise is not built. 126 .. 128 s are cutaway and face shots where no surface line is in frame.

Gate: seek_test detailed OK. Nothing else re-run (debug text only).

## Batch 19: the acid surface held to amber-brown on screen (123 .. 130 s)

- Cause of the mustard at 123.5 / 124.8 s: 12d2's acid shader writes an amber of green/red 0.48 in linear light; the display encoding
  lifts that to 0.71 on screen. (Two earlier guesses, the glow and the under-surface tint, were wrong and are reverted; a late shader
  hook on the pool broke 12d2's own chain and is reverted too.)
- Fix, one line in `src/12d2_bold_sto.js` at the acid block's output, compiled only when `snaptrap-spew21` is on: the surface's green is
  held to 0.3 of its red and its blue to 0.08 (linear). On screen, pool pixels at 123.5, 124.8 and 129.6 s: green/red 0.35 .. 0.57 on
  both models (was 0.71). `img/r21/spew/b19_pool_amber_both.jpg`.

Gates on the merged build (dev 2bcf837, v41.08): seek_test OK both; still_ab toggle off vs dev head at 80, 108, 116.8, 123.5, 124.8,
129.6: 0.000% both. clip_check and cost not re-run (no geometry changed). The spews were not re-looked-at on the v41.08 merge.

Not built: the wall wet line, a moving rising surface (the swells and rings on it are wear20's), gulp strings.
