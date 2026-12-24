# Round 18 r6 (gul18): peristalsis ("peri")

## The problem, as the user put it

> "currently it views as a segment of the throat is just constantly wrapped around her and pulling her instead of waves that completely
> crush then release her as she slowly slides down"

Under "wrack" (v40.13) two things ride ON her, not in the tube:
- the grip (12a5 `gulGripAt`): a round band, WR_GRIP 0.78, centred on herM, from T_SQUEEZE to the cardia: one sleeve round her the whole way;
- the WR_TC rings: placed relative to her (`gulwPut` from `gwM(t)`), so they slide over her at her own pace plus a little.

So on screen one sleeve of gullet sits round her and travels with her. Nothing moves down the tube past her, and nothing lets go.

## Investigation: what each shot from 25.6 to 47 shows (v40.13, wrack)

Shot list from `stagedShots` (detailed; `[X]` = X-ray section):

| from | shot | what wrack shows | a wave crossing her? |
|---|---|---|---|
| 25.25 | The squeeze (behind her) | grip closing on her | the squeeze landing |
| 25.65 | Her face: the ring closes | face, close | no (too close to see the tube) |
| 26.25–28.55 | Shoved on (cutaway) [X] | the shove's heave, the grip band round her | the first ring sliding with her |
| 28.55 | Clawing back up (her face) | face | no |
| 29.15 | Drawn down (from below) | up the tube at her boots | no |
| 30.30–31.15 | The valve (section) [X] | the collar, her shoulders | partly |
| 31.15 | The nozzle (it spits) | acid nozzle | no |
| 32.10 | Forced through (her face) | face | no |
| 32.75 | The duct (trailing her) | behind her head down the tube | a wave would show from behind |
| 33.25–35.45 | The coil (from its heart) [X] | the coil, her travelling through it | yes |
| 35.45 | The side chamber (her face) | face | no |
| 36.05–37.95 | The folds (section) [X] | her in the folds | yes |
| 37.95 | It lets up (her face) | the relief | no (relief: slack) |
| 39.05 | The slam (behind her) | the slam | the slam is its own crush |
| 39.75–42.10 | The choke (her face) / (cross-section) [X] | the choke's hold | no (its own hold) |
| 42.10 | Dragged away (held) | the drag on to the cardia | the wave coming |
| 43.05–45.65 | The ring rolls down her (gullet section) [X] | the last ring head to feet | yes, the full pass |
| 45.65 | The last squeeze (her face) | face | no |
| 46.25 | Her face: the second mouth | — | — |

## Where peri puts the waves (measured on the final build)

Each wave: half-width 0.32 m (±6% by hash), born 1.9 s of overtaking above her hips (above her head), gone 2.6 s past them; in the tube it moves with
her travel smoothed over ±0.3 s plus a steady 0.33 m/s overtake (relative to her, see below), faster once well off her so it never lingers.
Why not a fixed 0.4–0.5 m/s tube speed: by the anchors her own travel is ~0.8 m/s through the duct, so a fixed-speed wave stalls on her or she
outruns it. The fixed rate is relative to her instead: 0.33 m/s, head to feet (1.33 m) in ~4 s, as asked.

| wave | lands on her head | on her hips (PERI_TC) | leaves her feet | seen in |
|---|---|---|---|---|
| W1 (rides the shove) | 24.92 | 27.35 | 30.13 | the squeeze, her face, Shoved on (from inside the lumen: it does not read), Clawing back up |
| W2 | 29.80 | 32.14 | 34.92 | Drawn down, The valve [X] (on her head and chest), The nozzle, Forced through, The duct, The coil [X] (over her legs, then the release) |
| W3 | 34.66 | 37.00 | 39.25 | The coil's end [X] (arriving at her head), her face, The folds [X] (over hips and legs) |
| (the relief, the slam, the choke) | | | | their own beats; the slam and the choke crush her ~39% |
| W4 (the last squeeze) | 42.17 | 44.60 | (still on her hips as she goes into the cardia, 46.0) | The ring rolls down her [X] 43.05–45.65: head to hips |

Crush at her hips over time (12a6's squash of her drawn body, %, every 0.2 s from 25.6):
`6 6 6 6 25 44 50 50 51 51 50 50 46 39 33 26 20 13 6 6 6 6 6 6 6 6 6 6 36 49 50 50 51 51 50 49 44 37 31 25 21 15 9 6 6 6 6 6 6 6 6 6 23 45 50 50 51 51 50 50 46 38 30 24 22 16 9 6 8 39 39 … (choke) … 39 37 7 6 6 6 6 6 6 30 46 50 50 51 51 50 50 43 38 34 28 1 0`
(peaks 50–51%, troughs 6% between waves; the choke's release now eases over 0.85 s). Wave speed relative to her hips, fitted
over each pass: 0.33 / 0.33 / 0.33 / 0.33 m/s; per frame (±0.3 s smoothing) p10 0.13–0.26 m/s, never stalled on her.

## Where the camera misses it, and proposals (not applied)

- **The full cycle (crush, release, relaxed) on one shot happens only in the cardia's section (43.05–45.65).** The folds section
  (36.05–37.95, 1.9 s) shows half a wave (hips to feet) and the release behind. The coil (33.25–35.45) shows W2 leaving her feet, then
  the relaxed wall, then W3 arriving at her head at its very end.
- Proposal A: **lengthen "The folds (section)" by 1.5 s at its start** (begin 34.55 instead of 36.05, taking the end of "The side chamber
  (her face)" — that face shot would move, not shrink, if the film is lengthened by 1.5 s there instead). It would then show W3 from her
  head to her feet and the spring-back behind it: one full crush-and-release in one locked section.
- Proposal B: **add a 3 s locked side section at ~31.4** (after "The nozzle", lengthening the film by 3 s at that point), showing W2
  arrive at her head, crush her, and pass her hips, with the relaxed wall ahead of it.
- Nothing was applied: every shot keeps its time.

## Measures (final build)

| measure | peri | v40.13 (wrack) |
|---|---|---|
| crush at her hips: peaks / troughs | 50–51% / 6% | grip 27% constant, ring peak 45% |
| wave speed relative to her (per pass) | 0.33 m/s each pass (p10 per frame 0.13–0.26) | 0.76 m/s (p10 0.50) |
| her root acceleration, max per window 24.6–26.4 / –29 / –33 / –37 / –42 / –45.4 / –47 (m/s²) | 44 / 9 / 48 / 57 / 115 / 47 / 88 | 65 / 29 / 97 / 119 / 161 / 86 / 88 |
| her travel (herM) acceleration max, same windows | 27 / 8 / 11 / 7 / 61 / 10 / 7 | 27 / 8 / 16 / 32 / 61 / 16 / 12 |
| wrack_check rows on her the wall touches (detailed / ps1) | 76% / 48% | 74% / — |
| wrack_check roundness under the peak (spread median / p90) | 8.8% / 90.8% | 1.1% / 69.9% |
| jitter p95 / p99 mm/frame, wall near her | 2.74 / 11.93 | 1.24 / 6.18 |
| jitter p95 / p99 mm/frame, her spine and head | 1.56 / 13.85 | 0.57 / 6.14 |
| clip_check 24.5–47 detailed | 1 bad step: elbow −2.5 mm at 25.75 | 0 |
| clip_check 24.5–47 ps1 | 0 bad steps (worst clearance 11.4 mm, 27.1) | — |
| seek_test detailed / ps1 | OK / OK | |
| shader / page errors (9 combos: 4 modes × 2 model sets + spray off) | none (only the blocked web-font fetch) | |
| wrack, bold, classic vs v40.13 | numerically identical (93/93 steps each); still_ab 0.000% at 26, 28, 31, 34.4, 37, 41, 44, 46.5 | |

Pops found and fixed on the way (all peri-only):
- The centring weight stepped as a wave crossed her knees in 0.1 s (118 m/s² at 28.83): the pins are averaged over ±0.24 s.
- The pump's 60 ms beat ("stick") folded her freed legs in a frame (179 m/s² at 36.90; wrack hid it by pinning her legs). Her kick, arms and flinch now follow the wave pins, and each beat eases in over 0.15 s.
- The slam's hold rocked the centring weight through the averaging: the holds apply at t.
- A ±1.5 s smoothing of her travel left W2 sitting on her knees for a second in the duct: now ±0.3 s.

Sound: the ring cues (lands / hips / leaves) and the muscle groans come from each wave's own crush (03_audio periCueT): 24.92 / 27.35 / 30.13, 29.80 / 32.14 / 34.92,
34.66 / 37.00 / 39.25, 42.17 / 44.60 / 45.23. The rumble and her breath (catch, gasp) were already driven by the squeeze at her.

Clips (30 fps): `docs/img/r18/peri_film_25.6-47_30fps.mp4` (directed, 854x480), `docs/img/r18/peri_section_30-38.8_30fps.mp4` (a locked side
section following her, X-ray cut, brightened: W2 and W3 over her), key frames `docs/img/r18/peri_film_keys.jpg`.

## Self-review (defects I see)

1. **The travelling crush reads mainly through her body, not the tube.** Over her, the wall closes onto her squashed outline, and the waist off
   her body closes to 1–6 cm. In the film's sections the cut rim narrows at the wave, but from outside the outer tube's constriction over her is modest.
   In the locked side section (30–38.8) the wave over her is only faintly readable at this scale.
2. **"Shoved on" (26.25–28.55) is shot from inside the lumen at her boots**, so W1 crossing her does not read there. This is a camera issue (see proposals).
3. **Jitter is higher than wrack** (table above). Partly by design: between waves she struggles, where wrack held her pinned all the way. The wall near her
   moves more because it opens and closes now. p99 wall 12 mm/frame.
4. **clip_check detailed: one step, her elbow 2.5 mm through the wall at 25.75**, as W1 lands with her arms raised. It is not from the
   squashed-outline cap or the pad; not found.
5. **W4 never leaves her feet**: it is on her hips when she goes into the cardia (46.0), and its crush there drops in ~0.2 s as the wave fades for the
   sphincter.
6. The choke and the slam now squash her ~39% too (their own hold, x10 the drape). The choke's release eases over 0.85 s, but the wall
   springs off at once, so for ~0.5 s her body is still smaller than the bore.
7. Roundness under the peak: spread p90 91%. At the wave's waist the rows next to her (one side on her, one side shut) are uneven.

## Addendum: the acid nozzles under peri, and the cardia hook

- 15d under peri: each squirt follows the wave over its nozzle (`GSP_PERI_LAG` 1.25 s after the wave's middle passes it), into the relaxed wall just
  behind the wave: the stream runs from 0.2 s to 1.2 s after. None runs into the slam's or the choke's clamp. 12 squirts. Where each lands was
  measured again (`GSP_PART_PERI`: a part of her 0.2-0.45 m from the nozzle; never her head, chest or pouch). The one "The nozzle (it spits)"
  watches (nozzle 3) is held to 32.30, so its stream fills the shot: out at 31.25, on her shin from ~31.5 to the cut at 32.10. Wrack's timing is unchanged.
- 12a5 `gulPeriCardiaT(t)` for sph18 (07d): seconds since the last wave's middle crossed her hips (44.60 s), pure in t; null unless peri.

## r18 clamp, peri batch 1: peri under the gullet clamp, and the default

Peri is now the default gullet (`snaptrap-bold-gul` unset = "peri"; the Run setup row lists it first, without "in progress"). Wrack, Bold and
Classic are still in the row and on the Gullet button. With `snaptrap-gulclamp` = off, peri is exactly v40.71's peri. Every change below is
gated on peri and the clamp both being on. still_ab vs v40.71 at 22, 26, 30.5, 34, 40, 45 (and 48 for peri with the clamp off) is 0.000% for
wrack, bold, classic and peri with the clamp off.

What changed:
- **The wall takes the clamp's path under peri** (12a `GUL_PERI_DR` = peri && !clamp). The clamp holds her between the waves. At a wave, the
  ring branch crushes the row onto her outline, and past her the tube necks round (WR_C). Peri's final safety pass off her fine squashed
  body still runs last.
- **The target's radius may open no faster than `GUL_RKUP` 0.6 m/s** (divided by the clamp's weight, so the hold hands back as the clamp
  lets go). Closing is immediate, and the lens floor still opens at once. At her ends, a capsule's end crossing a row's plane switched the row
  off her and back, one frame at a time. Its radius sawtoothed 126 / 336 / 171 / 348 mm (row 70, 34.25–34.39). This was most of the jitter.
- **The held exits fall with the wave.** The fall rate is `GUL_CLFALL` × (`GUL_CLFP` 2 + `GUL_CLFW` 20 × the wave's depth on the row).
  Held at 80 mm/s, they stood the crush 30–130 mm off her squashed body (39.8 s).
- **Her arms stay down at her sides under the clamp** (10_pose `periClW`: periArmUp, and the 12% strain left of her raised arms, × (1 − clamp)).
  Raised, they led her into the rows and sawtoothed the targets there (rows 53–64, 33.5–34.5).
- **W4 leaves her feet before the sphincter.** `PERI_TC[3]` = T_SPHINCTER − 2.45 (was −1.95). periOn's fade is over T_SPHINCTER − 0.95 .. −0.05
  (was −0.45). Her squash eases from 50% to 1% over ~0.9 s as W4 rolls off her legs; it no longer drops off her mid-crush.
- **Her boots get 12 mm more room** in the final safety pass (12a6 `GSQ_FTPAD`): their toes and soles stand 30–43 mm past their capsules
  (clip_check: 5–8 mm through at 28.6 and 34.95–35.0 before; 1.6–4.3 mm clear after).

Numbers (wrack_check in motion, detailed, the default build):

| window | wall jitter p95 / p99 (no cut in window) | spine+head p99 | rows touching her (outside the sacs) | closest gap median / p90 |
|---|---|---|---|---|
| 28–36 | 1.15 / 5.13 (4.26) | 2.47 | 89% (92%) | 3.9 / 26.6 mm |
| 36–46 | 0.94 / 3.95 (3.82) | 3.96 | 88% (91%) | 4.9 / 26.9 mm |
| 46–50.5 | 1.27 / 6.72 (5.31) | 3.08 | 89% (84%) | 4.0 / 27.3 mm |

Before the boot pad, contact was 98% / 95% / 99%. The rows that only cross her boots now show 20–30 mm, but that gap is to the boot's
proxy capsule; the wall is 2–4 mm off the boot's drawn mesh.

Known, not fixed:
- **The funnel, 21.85–21.95: her shin 4–9.5 mm through, 3 steps.** This happens under peri only, before the clamp period, and v40.71's
  peri has it exactly. These are not its cause: the soft limb swing, the soft trunk containment, peri's nearer-segment gullet depth (each tried).
- 46–50.5 wall p99 is 6.72 (5.31 without the frames around a cut).

Tools: wrack_check now also prints jitter with the frames around a cut left out (the lens rows reshape at a cut; nothing moves on screen).
It also prints contact outside the side chambers' sacs, and with `WC_DUMP` contact by time (`WC_NT` lists the rows off her).
`window.__gulcl` adds `rq`, `ge`, `pok`, and `dbg` (per row: nL, gqE, thR, gcR, wrE, wr, dc, wMx).

## r18 clamp, peri batch 2: the funnel, and the wave read from outside

- **The funnel, 21.85–21.95: fixed** (clip_check 19.3–54 under peri: 0 bad steps on every wall; funnel worst +4.9 mm clear). The vertex was
  her raised upper arm, not her shin: clip_check's "sh" is the shoulder bone, and the arm's skin stands 44 mm past its capsule. Peri's
  smoothed throat beats (10_pose `periBump`, by design) carry it there, and the funnel stood only 30 mm off her proxy. Under peri (with the
  clamp set) the funnel now stands 15 mm further off her (12_maw_anim `FUN_MGE`). Peri's soft containment, soft swing and gullet-depth
  lookup are not the cause: with all three made wrack's, she still diverged from wrack at 20.6 s through her pose.
- **The wave from outside.** Under the clamp the lining lies on her all the way, so a wave could only show as her squash. Now the
  section cap (the flesh between the lining and the outer skin, 15b `xrCapMatW`) takes its thickness per vertex from a new gullet attribute,
  `aTh` (07a; 1 except under peri + clamp). Under a wave's ring the flesh thins to 15% (`PERI_TKN` 0.85): the outer skin is drawn in, and the
  tube visibly necks round her. Either side of the ring it swells by up to 80% × the bulge (`PERI_TKB`): the flesh is shoved ahead and left
  behind. The taut ring's cut flesh is darker (× 0.62 at the thinnest). Nothing moves the wall or her: wrack_check is unchanged
  (28–36 wall p99 5.13, 36–46 3.95).
- still_ab vs v40.72 at 20, 21.9, 30.5, 34, 40, 45 (and 48 with the clamp off): 0.000% for wrack, bold, classic and peri with the clamp off.
  seek_test ps1 and detailed: OK.
