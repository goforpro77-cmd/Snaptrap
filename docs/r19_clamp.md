# Round 19, clamp18: the gullet

## Batch 1

**Proposal A (approved): the folds section starts 1.5 s earlier, and the film is 1.5 s longer.**
- `PERI_FX` (01_core): 1.5 s inserted after the duct's 5th beat, into `T_FOLDS` and everything after it. Peri only. localStorage
  `snaptrap-peri-folds` is "early" (default) or "classic" (v40.74's timing). The setting is in the page's Throat and gullet section.
- "The folds (section)" keeps its start at 39.04 and now runs to 43.90 (it was 39.04–42.40). The third wave (10_pose `PERI_TC[2]`) lands
  on her 1.5 s later in it, so the section opens on the held tube and then shows the whole crush and release. Every later shot is 1.5 s
  later. Nothing is shorter.
- Peri's film is now 6.0 s longer than wrack / bold / classic (it was 4.5 s).

**Audit, in motion (film lens 24–52, and orbit lenses from above-ahead and below-behind, real speed), ranked:**
1. The section cut read as a flat pink cut-out: one shade, no form, no weight, no wet. This is most of the gullet's screen time (the wave,
   the folds, the ring rolls down her, the coil). **Fixed in this batch** (below).
2. 46–51 ("Dragged away", "The ring rolls down her"): the tube stands wide open above her, so the squeeze stops reading just before the cardia.
   Next batch.
3. Around 30.5 (the duct): the wall hangs off her bent legs. Next batch.
4. The lining from inside (the tunnel shots) is low on sheen for a wet organ. Next batch.

**The wet, lit section flesh** (15b `xrCapMatW`, gullet only; peri + clamp; localStorage `snaptrap-gul-look` is "wet" (default) or "flat"):
- The cut flesh is shaded from the shell's own normals under a soft key from over the lens (half-Lambert), so the necks, swells and folds model.
- Folds go into deep shadow, and a broad slick sheen sits on top. The sheen is broad so that it never twinkles on the moving wall.
- The flesh is darker and redder deep inside the cut, with a faint raw edge where the knife went through.
- The walls and her do not move: wrack_check is unchanged.

**Gates**
- still_ab vs v40.74 with both toggles off, at 20, 30, 34, 40, 42, 45, 50, 60, 75 and 90: 0.000%. Wrack, bold and classic at 30, 34, 40, 41, 45, 60: 0.000%.
- seek_test ps1 and detailed: OK.
- wrack_check 28–36: wall p99 5.13, spine 2.47 (within shots: wall 4.25).
- clip_check 46–92: tentacles 0 steps through her or the wall. Gullet 0 bad steps. **Stomach: 1 bad step** at 78.95: her tail 16 mm through
  the stomach wall for one 0.05 s step. Her pose matches v40.74's shifted by 1.5 s there (0.0 mm, 61–79 s). The stomach wall's own wobble
  runs on the absolute clock, so the insert changes its phase.
- Brightness steps (YDIF) within the shots stay at v40.74's level. The one peak, at the folds section's opening frames, is in v40.74 too.

Clips (docs/img/r19/clamp/):
- b1_folds_section_v4074_vs_now.mp4: real speed, v40.74 on the left (it ends at 42.4, then holds), now on the right.
- b1_wave_section_v4073_vs_now.mp4
- b1_orbit_above_26-36_flat_vs_wet.mp4: an orbit lens above-ahead of her.
- b1_section_flat_vs_wet_33.9.png

## Batch 2: the gullet cutaways keep the squeezing wall on her (qa19 #6)

- **Cause.** "Shoved on (cutaway)" (27.05–28.55) and "The coil (from its heart)" (36.25–38.44) cut a cone from the lens. The cone ended at
  her chest *as it was when the shot began*, and it was 0.5 m wide there. As she moved on, it cut the whole tube round her, the wall behind
  her included, and she floated in the earth between two rims. It was not the cap's depth.
- **Fix** (a minimal hook in 14_camera, `coneG`; peri + the gullet clamp; localStorage `snaptrap-gul-cutaway` is "hug" (default) or
  "classic"). Both shots now use the lengthwise section that "The wave" uses:
  - The plane holds the tube's axis at her, live, and faces the shot's lens. The near half of the wall is cut away along her.
  - The half behind her stays pressed on her, and the wall's cut thickness lies on her on both sides.
  - The section is open from the first frame, so she is seen at once (qa19 also flagged the closed-tube opening).
  - The lenses, framing and timing are the shots' own.
  - I tried a porthole cut to her chest first. It kept the wall on her but hid her head and feet.
- **Known:** in "Shoved on" a neighbouring organ near the throat turns smooth pink in the section (left of frame). It does so in any lengthwise
  section, whatever the cut's size.
- **Gates.** still_ab vs v40.77 with the toggle "classic" (27.5, 28.2, 37, 38, 40, 60) and under wrack: 0.000%. seek_test ps1 and detailed:
  OK. The camera only changed, so the walls and her are untouched.
- Clips: b2_shoved_on_cutaway_v4077_vs_now.mp4, b2_coil_cutaway_v4077_vs_now.mp4 (real speed, v40.77 on the left), b2_cutaways_v4077.png /
  b2_cutaways_now.png.
