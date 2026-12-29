# Round 22: the sphincters' entrance dynamics (sph18)

## As it is now (dev b419285 + clamp18 f61dc9f, sph-skin on)

Measured per frame in continuous playback (tools/sph22_passage.js): the lip's radius from the ring's axis on each bearing against her drawn points within 2 cm of the ring's plane (24 bearings), how far she is through (her drawn points' extent along the axis), and the rim's change per frame (p99 over bearings).

Chart: r22_sph/r22_passage_now.png. Strips at 6 fps from the film lens: r22_sph/strip_now_{ps1,detailed}_{24.4-26.4, 30.4-31.6, 55-58, 67.2-69}.png.

The passages:
- Throat: she goes down it feet first. The lip opens at 24.2, she reaches the plane at 24.6, spans it until 31.0, and is gone by 31.1.
- Cardia: the lip opens at 55.2, she reaches the plane at 56.7, spans it until 68.3, and drops at 68.6.

Faults:

1. **It opens before she touches it.** Throat: 24.2–24.6, to 6–10 cm while her feet are still 3–25 cm above the plane. Cardia: 55.2–56.7, to 5–8 cm (20 cm max) while she is 4–19 cm upstream. Cause: the band rows reach 4.5 cm or more up the tube (more with the pout's 20 cm), so the rim opens on her lead before she reaches the lip.
2. **It opens far off her.** Throat, 24.8–25.3: lip mean 35–42 cm, max 70, gap to her 30–43 cm (p90 43 cm, ps1). Cause: the iris that opens round the follow lens (cam_lens --follow 25.07–25.30) and the gulp's drag.
3. **It does not close behind her.** Throat: it shuts in one frame at 31.05 (243 mm a frame), then reopens to 25–33 cm with her gone (the lens iris again, the camera following her through). Cardia: it stays 16–18 cm open after she leaves (68.3–69), on the release clock (psRel: open wide at T_FALL − 0.3, shut by T_FALL + 0.65), not on her passage.
4. **It is not a muscle.** The lip's radius is her band each frame with no state of its own: no forced dilation, no snap-close or overshoot behind a bulge, no drag. Where she narrows it follows at once; where she widens it opens at once.
5. **Jitter.** The rim's change p99 over each phase, in mm a frame (budget 5):

| | throat ps1 | throat detailed | cardia ps1 | cardia detailed |
|---|---|---|---|---|
| entry | 89 | 32 | 52 | 16 |
| hold | 29 | 27 | 49 | 13 |
| exit | 243 | 224 | 78 | 35 |

6. **It sits inside her drawn body** on some frames. Of the frames where she is in the plane, the lip is more than 1 cm inside her drawn points on some bearing in 25–49% (ps1) and 47–95% (detailed). This measure is coarse (her points within ±2 cm, on 15° bearings). It still needs clip_check's vertex test.

Per-phase numbers: see below (lip mean max / gap median, p90).

    ps1      thr pre-contact            frames   71  lip mean max  10.4 cm  gap median  -1.3 cm (p90   0.1)  frames with lip >1 cm inside her drawn body 2 (66%)  rim p99 101 mm/f, max 101
    ps1      thr entry 24.6-26.5        frames  270  lip mean max  42.0 cm  gap median   9.1 cm (p90  43.3)  frames with lip >1 cm inside her drawn body 111 (41%)  rim p99 89 mm/f, max 112
    ps1      thr hold 26.5-30.9         frames  352  lip mean max  14.8 cm  gap median   3.4 cm (p90   6.3)  frames with lip >1 cm inside her drawn body 142 (40%)  rim p99 29 mm/f, max 44
    ps1      thr exit/after 30.9-31.6   frames   56  lip mean max  32.9 cm  gap median   2.3 cm (p90   5.7)  frames with lip >1 cm inside her drawn body 6 (54%)  rim p99 243 mm/f, max 243
    ps1      car pre-contact            frames  199  lip mean max  20.1 cm  gap median   5.3 cm (p90   5.6)  frames with lip >1 cm inside her drawn body 0 (0%)  rim p99 38 mm/f, max 42
    ps1      car entry 56.7-58.5        frames  144  lip mean max  22.0 cm  gap median   5.0 cm (p90  12.3)  frames with lip >1 cm inside her drawn body 70 (49%)  rim p99 52 mm/f, max 64
    ps1      car hold 58.5-67.3         frames  704  lip mean max  17.6 cm  gap median   1.8 cm (p90   3.6)  frames with lip >1 cm inside her drawn body 176 (25%)  rim p99 49 mm/f, max 62
    ps1      car exit/after 67.3-69     frames  152  lip mean max  25.7 cm  gap median   2.6 cm (p90   8.7)  frames with lip >1 cm inside her drawn body 71 (81%)  rim p99 78 mm/f, max 87
    detailed thr pre-contact            frames   72  lip mean max   6.4 cm  gap median -14.2 cm (p90 -10.2)  frames with lip >1 cm inside her drawn body 3 (100%)  rim p99 11 mm/f, max 11
    detailed thr entry 24.6-26.5        frames  270  lip mean max  34.2 cm  gap median   7.9 cm (p90  15.8)  frames with lip >1 cm inside her drawn body 128 (47%)  rim p99 32 mm/f, max 36
    detailed thr hold 26.5-30.9         frames  352  lip mean max  12.8 cm  gap median   1.0 cm (p90   3.5)  frames with lip >1 cm inside her drawn body 288 (81%)  rim p99 27 mm/f, max 70
    detailed thr exit/after 30.9-31.6   frames   56  lip mean max  31.5 cm  gap median  -3.1 cm (p90  -2.1)  frames with lip >1 cm inside her drawn body 11 (100%)  rim p99 224 mm/f, max 224
    detailed car pre-contact            frames  200  lip mean max  17.3 cm  gap median   0.8 cm (p90   2.6)  frames with lip >1 cm inside her drawn body 3 (100%)  rim p99 22 mm/f, max 26
    detailed car entry 56.7-58.5        frames  144  lip mean max  20.6 cm  gap median   3.3 cm (p90  10.1)  frames with lip >1 cm inside her drawn body 71 (49%)  rim p99 16 mm/f, max 16
    detailed car hold 58.5-67.3         frames  704  lip mean max  12.8 cm  gap median  -0.6 cm (p90   0.9)  frames with lip >1 cm inside her drawn body 673 (95%)  rim p99 13 mm/f, max 20
    detailed car exit/after 67.3-69     frames  152  lip mean max  20.4 cm  gap median   0.5 cm (p90   3.4)  frames with lip >1 cm inside her drawn body 80 (100%)  rim p99 35 mm/f, max 41

## The fix: the rim as a muscle (localStorage `snaptrap-sphmuscle`, default on; Run setup: "The rings as muscle")

Built after clamp18's sph-skin band and guard (src/07d_sphincters.js psMuPrep / psMuStep); psHull, psDrawn and the guard are unchanged.
- Each rim point's radius has its own state. Her drawn body pushes it open, as fast as 1.6 m/s, and it never sits inside her drawn points at its own height once open. It closes on an underdamped spring (19/s, damping 0.5), so it snaps shut behind a bulge with a slight overshoot and settles in about 0.3 s. Substepped, so a seek or a slow frame cannot make it blow up.
- Contact only: a row opens only once her drawn body reaches its height. Rows she has not reached stay pursed at the closed opening, not the scripted one.
- Closing behind her follows her passage. Once her upstream end is past the lip, the rows beyond it close and stay shut. The cardia's release clock (open around T_FALL) is gone under the toggle.
- The rim stays on her. There is no iris of the whole ring round the follow lens. Only rim points close to the lens give way, eased by their distance from it, so a local notch opens where the camera actually passes through (throat 31.2-31.5, lens 11 cm off the axis).
- Drag: the lip is carried along with her speed at the lip (0.08 s of it, at most 4 cm), easing back.
- A ring that is still settling is drawn every frame, not every 0.25 s as a far ring is (only while the camera has it in view).

Before vs now: r22_sph/r22_passage_muscle.png; strips r22_sph/strip_muscle_{ps1,detailed}_*.png (the same windows as strip_now_*).

Gates (build 234b9bb):
- still_ab ps1 with snaptrap-sphmuscle off: 0.000% at 24.3, 24.9, 25.2, 26, 28, 30.9, 31.2, 31.6, 55.5, 56.8, 58, 62, 66, 68.3, 68.6, 68.8, 69.5.
- seek_test OK on ps1 and detailed.
- clip_check 23.5-32: 1 step, the funnel and her braid at 23.55 (-7.9 mm), the same on dev. 54.4-70: 0 steps.

Per phase, before (basev) vs now (m7). "lip p99" is the change of the lip's radius per bearing; "VERTEX" is the rim mesh's vertex movement, ring-local, mm per frame:

    ps1      thr pre-contact basev lip max  10.5  gap med  -1.3 p90   0.1  in>1cm  66%  lip p99  99.1  VERTEX p99  93.2 p95  64.8
    ps1      thr pre-contact m7    lip max   8.7  gap med  -9.3 p90  -7.1  in>1cm 100%  lip p99  43.3  VERTEX p99  41.5 p95  40.8
    ps1      thr entry       basev lip max  42.0  gap med  11.5 p90  43.3  in>1cm  40%  lip p99  89.2  VERTEX p99  92.0 p95  53.0
    ps1      thr entry       m7    lip max  41.3  gap med  18.2 p90  26.7  in>1cm  34%  lip p99  54.4  VERTEX p99  53.3 p95  46.0
    ps1      thr hold        basev lip max  14.9  gap med   3.4 p90   6.3  in>1cm  40%  lip p99  29.1  VERTEX p99  64.9 p95  45.6
    ps1      thr hold        m7    lip max  15.4  gap med   4.3 p90   7.7  in>1cm  31%  lip p99  29.3  VERTEX p99  55.9 p95  38.3
    ps1      thr exit        basev lip max  32.9  gap med   2.3 p90   5.7  in>1cm  54%  lip p99 243.1  VERTEX p99 281.2 p95 207.9
    ps1      thr exit        m7    lip max  19.4  gap med   2.8 p90   5.1  in>1cm  36%  lip p99 271.2  VERTEX p99 340.1 p95 124.3
    ps1      car pre-contact basev lip max  10.5  gap med   5.3 p90   5.6  in>1cm   0%  lip p99  37.6  VERTEX p99  30.0 p95  23.3
    ps1      car pre-contact m7    lip max   3.7  gap med  -6.5 p90  -5.9  in>1cm 100%  lip p99   9.7  VERTEX p99  27.0 p95  25.0
    ps1      car entry       basev lip max  22.0  gap med   5.0 p90  12.3  in>1cm  49%  lip p99  52.0  VERTEX p99  52.7 p95  36.6
    ps1      car entry       m7    lip max  22.3  gap med   5.5 p90  13.8  in>1cm  35%  lip p99  30.9  VERTEX p99  31.6 p95  26.5
    ps1      car hold        basev lip max  17.6  gap med   1.8 p90   3.6  in>1cm  25%  lip p99  48.9  VERTEX p99 106.9 p95  62.5
    ps1      car hold        m7    lip max  18.4  gap med   2.0 p90   3.9  in>1cm  19%  lip p99  39.1  VERTEX p99  59.4 p95  46.1
    ps1      car exit        basev lip max  25.7  gap med   2.6 p90   8.7  in>1cm  81%  lip p99  78.3  VERTEX p99 189.5 p95 112.9
    ps1      car exit        m7    lip max  37.3  gap med   4.3 p90  13.3  in>1cm  68%  lip p99 104.3  VERTEX p99 241.5 p95  87.7
    detailed thr pre-contact basev lip max   6.4  gap med -14.2 p90 -10.2  in>1cm 100%  lip p99  11.4  VERTEX p99  20.8 p95  16.3
    detailed thr pre-contact m7    lip max   5.0  gap med -14.9 p90  -9.9  in>1cm 100%  lip p99  40.0  VERTEX p99  34.0 p95  33.4
    detailed thr entry       basev lip max  34.2  gap med   8.3 p90  15.9  in>1cm  45%  lip p99  31.6  VERTEX p99  40.3 p95  27.2
    detailed thr entry       m7    lip max  32.8  gap med   8.1 p90  13.8  in>1cm  41%  lip p99  44.8  VERTEX p99  42.4 p95  37.7
    detailed thr hold        basev lip max  12.8  gap med   1.0 p90   3.4  in>1cm  81%  lip p99  26.8  VERTEX p99  40.8 p95  28.3
    detailed thr hold        m7    lip max  13.6  gap med   2.1 p90   4.8  in>1cm  53%  lip p99  31.7  VERTEX p99  45.5 p95  31.3
    detailed thr exit        basev lip max  31.5  gap med  -3.1 p90  -2.3  in>1cm 100%  lip p99 224.4  VERTEX p99 259.2 p95 107.4
    detailed thr exit        m7    lip max  17.1  gap med  -1.4 p90   0.1  in>1cm 100%  lip p99 245.9  VERTEX p99 338.3 p95 190.7
    detailed car pre-contact basev lip max   6.3  gap med   0.8 p90   2.6  in>1cm 100%  lip p99  21.5  VERTEX p99  12.4 p95  10.2
    detailed car pre-contact m7    lip max   2.4  gap med  -5.7 p90  -5.7  in>1cm 100%  lip p99   8.5  VERTEX p99  24.7 p95  23.7
    detailed car entry       basev lip max  20.6  gap med   3.3 p90  10.1  in>1cm  49%  lip p99  15.7  VERTEX p99  17.0 p95  16.1
    detailed car entry       m7    lip max  21.3  gap med   4.2 p90  10.8  in>1cm  36%  lip p99  28.7  VERTEX p99  25.2 p95  24.5
    detailed car hold        basev lip max  12.8  gap med  -0.6 p90   0.8  in>1cm  93%  lip p99   9.2  VERTEX p99  53.9 p95  31.0
    detailed car hold        m7    lip max  14.3  gap med   0.2 p90   1.7  in>1cm  83%  lip p99  22.9  VERTEX p99  43.4 p95  29.7
    detailed car exit        basev lip max  25.7  gap med   1.4 p90  13.4  in>1cm  87%  lip p99  33.5  VERTEX p99  59.0 p95  53.0
    detailed car exit        m7    lip max  38.0  gap med   0.9 p90   4.8  in>1cm  86%  lip p99 102.4  VERTEX p99 130.1 p95  54.3

Still wrong:
- The 5 mm/frame budget is not met: vertex p99 is 25-60 mm/frame in most phases (before: 12-107). The throat's exit (340) is her own pose jumping 18 cm at 31.13 (on dev too), the camera passing through the ring, and a refresh while the ring is culled at 31.56.
- The cardia at 68.45-68.85: as she drops, her upstream end comes back up 7-16 cm above the lip with her limbs spread, and the rim (no longer released) opens round her to 37 cm mean (before: 26, cleared by the release).
- Not done: flesh piling up on the upstream side, folds deepening with closure, and tuning the drag.

## Round 22b: the envelope (not applied; muscle_envelope_wip.patch)

Asked: drive the rim from an envelope of her outline (held over a short window, smoothed round the ring), press her limbs, tail and braid in to her trunk + 3 cm, and latch the cardia shut once her trunk is through. Built and measured (patch against a73e75c: per-point bone class in psDrawn, a peak-hold envelope let go at 0.5 m/s, limbs capped at the trunk + 3 cm within ±4 cm of height, a tapered end cap, and rows near the wall kept with it). Not applied: it does not reach the target and on detailed it is worse.

Rim vertex movement p99 (p95), mm/frame, camera-cut frames excluded (jitter_nocut.txt): basev = dev, m7 = the merged muscle, m11 = the envelope.

The decomposition (tools/sph22_passage.js now also gives the radial / axial parts):
- In the throat hold, the rim's rows move 36.7 mm/frame p99 ALONG the tube axis, the same on dev and with the muscle: that is the slam chew's axial sweep (CW.dy and the bites), not her. Any rim row swept 3-4 cm a frame across her changing section must change its radius by cm a frame too.
- The muscle's own state, at points on her: median 1 mm/frame; its p99 (about 40) is the opening rate (1.6 m/s) at frames where her section at a row grows, which it must follow to stay out of her.
- Camera cuts at 30.737, 31.137, 31.562 and 68.75 (the follow lens jumps 0.7-4.2 m): the throat-exit spikes, and her pose jumping 18 cm at 31.13, are at a cut.
- The cardia at 68.45-68.85: her trunk comes back up through the lip (her upstream end +7 to +16 cm), so the latch (trunk through) does not hold; the rim stays round her trunk.

## Round 22c: shake (reversals), the fix, and the softer chew (toggle)

The parent: speed isn't jitter (the chew's sweep is intended); measure SHAKE: per rim vertex, the radial second difference and the flips of its radial velocity per second, camera cuts left out (tools/sph22_shake.js). Target in hold: reversal p99 ≤ 6 mm, ≤ 4 flips/s.

Found: the muscle's "never inside her" floor shook it. It took her widest point over a ±2.7 cm slice of her sparse drawn points, called the guarded rim inside her where it was not, and flickered with those points, kicking the rim out each frame (instrumented: most reversals > 8 mm had the floor active). With the muscle passing its target straight through, the shake was dev's. Fix: no floor (clamp18's guard before the muscle keeps the rim off her); a row counts as touching her within ±3 cm of its height (a row the chew slides along her does not flip between hugging her and pursing); the closing spring damped 0.85; the lens zone narrowed to 0.85-1.15 x LOBE_LENS.

Reversal p99 (mm) and flips/s p50/p95, dev / merged muscle / now (shake_r22c.txt):
- detailed hold: throat 4.9 / 17.1 / 5.2, cardia 4.8 / 18.9 / 4.6; flips 3.7 / 4.8 / 3.2 and 3.5 / 5.3 / 3.0 (met)
- ps1 hold: throat 20.6 / 18.3 / 8.0, cardia 25.9 / 19.1 / 7.8; flips 7.8 / 5.8 / 4.6 and 7.1 / 5.3 / 4.1 (better than dev, over 6 mm)
- exits stay high (throat 64-70: camera cuts the tool does not catch at 31.13; cardia 130: her drop, routed to lab18)

Softer chew (localStorage `snaptrap-chewsoft`, default off; Run setup row): the lip's drag and the slam's quiver along the tube travel half as far while she is in the ring, eased in and out. Clip for the user: r22_sph/r22c_chewsoft_throat_24.4_31.4.mp4 (film lens, real speed, slam | softer).

Gates (build of this commit): still_ab ps1 with snaptrap-sphmuscle off (chewsoft default off) 0.000% at 24.3, 25.2, 28, 30.9, 31.2, 55.5, 58, 62, 66, 68.6, 69.5; seek_test OK both models; clip_check 54.4-70 0 steps, 23.5-32 the dev funnel/braid step at 23.55 only.
