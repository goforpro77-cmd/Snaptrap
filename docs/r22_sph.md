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
