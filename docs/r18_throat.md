# r18 sph18, batch 1: the throat sphincter "hovers around her instead of squeezing her" (slam)

## What was wrong
- **Her squash at the ring had no bite.** Under slam, 12a6 squashed her at the throat by 17-22% of her radius, nearly constant: a
  slam added only about 6 mm, too little to see.
- **It let her go too early.** spsEnv eased the squash off from 24.35 s, half a second before the ring let go of her (about 25.25).
  So in the from-above shot at 24.83-25.1 the ring sat round an unsquashed body.
- **The ring itself read as a flat annulus spanning the bore.** It was a thin shelf in the section view and a flat frilled disc from
  above, so it read as hovering whatever her body did. (The gap meter's 2 mm was true: the inner rim touched her, but nothing showed
  it gripping.)

## Fix (slam only; "new" and classic untouched)
- **10_pose spsSq, throat only.** The held closure carries less (SPS_TQ.l 0.7), and each slam's blow bites on top of it (SPS_TQ.h 0.6,
  the decay slowed by ^0.6), up to full depth. Her squash now swings from about 15% to 34% of her radius on every slam (0.44 to 0.98
  depth). It stays on her until the ring lets her go (chewEnv, out by 25.65, while she is hauled through). Her proxy is squashed with
  her (11b gsqCaps), so the rim closes onto her squashed body and digs in.
- **07d psPout for the throat.** The cardia's pout (round 7) now runs at the throat too, on the ring's own hold, with its lip rolled up
  onto her toward the funnel. In the section view it is a thick collar rising onto her chest with her waist pinched under it; from
  above the lip closes onto her shoulders instead of standing off her as a disc.

## Gates
- clip_check 19.3-27 s, detailed and ps1: no failing steps (gullet worst 21.7 / 26.5 mm, funnel 5.6 / 44.7 mm).
- still_ab "new" and classic against v40.13 at 21.65, 22.5, 23.9 and 24.97: 0.000%.

## Self-review (30 fps clip from the film lens, 21.5-26.5)
- The section shots (21.9-23.3) now show the ring as a collar that jumps up onto her on each slam, her ribcage pinched in it.
- From above (24.83-25.1) the lip closes on her as she is dragged down: the strongest change.
- From below (23.4-24.7) the ring is mostly behind her legs, so little changes there; it is a framing matter, not the ring's.
- The cut caps in the section are flat pink blocks: they read as the ring's thickness, but plainly.

Files: `docs/img/r18/throat/throat_before_after_21.5-26.5_30fps.mp4` (left before, right after), `throat_after_21.5-26.5_sheet.png`,
`throat_before_after_stills.png`.

## Batch 2: the section's cut faces, and folds on each slam (slam only)
- **Why the cut faces looked plain.** In "The collar (section)" the funnel's cut used the one-sided cap: round the throat's collar
  (where the funnel folds) it left hollow pink frames. The ring's own band had no cap at all: the section cut it clean away, so the
  sphincter vanished there. The gullet sections (under wrack) use a solid two-sided cap band that darkens smoothly into the wall.
- **Fix.**
  - The funnel's cap now uses the gullet's section shading (15b xrCapMatF, sharing XR_CAPW_FRAG with xrCapMatW).
  - The throat's purse-string band gets the same cap (15b xrCapAdd, called from 07d psMesh), so where the section slices the ring its
    cut shows as a solid slab of flesh round her pinched waist.
  - Tried and dropped: drawing the ring whole in the section. Its band spans the bore, so it read as a dark drum hiding her.
- **Folds on the slam.** On each throat slam the pouted lip's gathers bunch: their height and roll go up to 3.2x with the blow
  (07d PS_TF, gk), then ease back. The lip now bunches rather than jumping as one piece.
  - Honest limit: from these lenses the folds read only faintly. The section sees the lip edge-on, and the from-above shots barely
    overlap a slam (the last one lands at 24.25).
- **Gates.**
  - clip_check 19.3-27, both models: no failing steps.
  - Against dev (v40.19): slam 0.000% outside the throat (20, 46.8, 49.8, 53.9, 60); "new" and classic 0.000% at 22.5, 24.97, 49.8
    and 53.9.
  - seek_test OK on both models; shader probe clean.
- **Files.** `docs/img/r18/throat/throat_b2_before_after_21.5-26.5_30fps.mp4` (left v40.19, right after),
  `throat_b2_section_cut_before_after.png`, `throat_b2_slam_frames.jpg`.

## Batch 3: the throat clamps her (slam only)
- **Why it didn't touch her.** In "The collar (section)" the tube was about twice her width.
  - Under the wave rings, gul18's round-ring rule set every row at her widest exit. Her arms were thrown up, so each narrower spoke
    stood 10-30 cm off her.
  - The funnel's bottom, round her head and shoulders, was never brought in at all.
  - The batch 1 gap meter measured the sphincter rim, not the wall the viewer sees.
- **Fix.** From the gulp (T_GULP + 0.4 .. + 0.9) until gul18's grip takes over at the squeeze:
  - Her arms are pinned against her body (gul18's own pin, 10_pose gulPinOn, started early).
  - Every gullet row round her is laid on her body capsules: wrapped all the way, no tonic gap, and under a wave ring each spoke goes
    onto her rather than round at her widest exit (12a gulThrClamp).
  - The funnel rows her body spans are laid on her the same way, dilated round the row (12_maw_anim funPass).
  - Tried and dropped: her drawn surface (gulTightField, as the stomach slam uses). The chords between spokes cut 9 mm into her elbows
    (clip_check failed at 21.0-24.35).
- **Measured what the viewer sees.** `node tools/throat_gap.cjs page.html t1,t2,...`: from the film lens at 640x360, per screen row
  through her, the pixels from her silhouette's edge to the first cut-wall pixel.
  - At 22.6, 23.0, 23.4, 23.8 and 24.2, the median gap went from 25-38 px to 0 px, and the p90 from 84-102 px to 9-32 px.
  - What is left is the rows just above her head top, where the funnel opens out, and the back wall's inner face beside her arm.
  - From above (21.0-21.5, 24.83-25.1) she now fills a tight hole instead of reaching across a wide ring.
- **Real speed.** The after clip was rendered at sim dt 1/60 and at 1/30. They match, and the largest frame-to-frame changes are the
  existing cuts.
- **Files.** `docs/img/r18/throat/throat_b3_clamp_before_after_19-27_30fps.mp4` (before v40.22 | after dt 1/60 | after dt 1/30),
  `throat_b3_clamp_frames.jpg`.
