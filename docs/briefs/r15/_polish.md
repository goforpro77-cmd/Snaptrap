# Round 15: polish the gullet and the stomach (shared brief for pol15m, pol15a, pol15c)

Read docs/briefs/r11/_base.md (project, content limits, tools, gates, git, reporting), docs/briefs/r13/_wave.md (the rolling stomach)
and docs/briefs/r14/_gullet.md (the rolling gullet). Base: v36 (branch claude/scene-rebuild-physics-animation-d9fr0t). A parallel
session (gul14s, branch claude/r14-squash) squashes her silhouette under each gullet ring. It owns 12a6_gul_squash.js, her materials'
vertex stage and 11b's proxy squash: do not touch those.

## The ask
"Keep iterating on the stomach and gullet; give me many different options as a secondary concern, but try to polish it as much as
possible first."
1. **First: polish.** Make the default as good as it can be: premium, 80s practical-effects horror.
2. **Second: options.** Build 2-4 distinct alternatives of your area behind a page button (localStorage key below), for the user
   to compare. Each option should be a real creative choice, not a slider step. The default is your best polish.

## Areas (one per session)
- **pol15m: look (materials and light), 19-70 s.** The interior reads as one magenta soup.
  - Polish:
    - contrast: darker, wetter shadows deep in the folds;
    - a view-dependent wet sheen (mucus, not plastic) with spec breakup;
    - subsurface-ish translucency where the wall is thin or backlit;
    - acid clearly its own sickly colour (it is not flesh);
    - occasional real darkness, with light from her headlamp or the wall's own glow carving the space;
    - ring bands (12a4/12a5) reading as darker, denser muscle.
  - Keep the X-ray modes readable.
  - Options (`snaptrap-gutlook`):
    - `wet` (default);
    - `classic` (v36);
    - plus e.g. a near-black "only her lamp" look, a bioluminescent look, and a sickly 80s green/amber practical-gel look.
- **pol15a: sound, 19-70 s.** 03_audio is thin next to the visuals.
  - Polish: layered, synthesised (no samples):
    - wet squelch and creak keyed to each ring (gulWave / stoWave: onset, pass, release);
    - a deep muffled heartbeat that rises in the clamp;
    - her breath catching and held under a ring and gasping in the slack (non-verbal, fear and effort only);
    - the acid's fizz and gurgle;
    - the crush and spit-back gush;
    - a low drone bed;
    - a final muffled silence beat at T_STILL / T_BLACK.
  - Mix headroom; no clipping.
  - Options (`snaptrap-gutsound`):
    - `full` (default);
    - `classic` (v36);
    - plus e.g. a sparse dread mix, a heavy body-horror mix, and an 80s synth-score mix.
- **pol15c: camera, edit and rough edges, 19-70 s.** Do not touch the QA-locked shots (4.3-5.67, 15.6, 17.4, 48.9-51.0, 51.2, 53.9).
  - Polish:
    - rhythm: tighter cuts on impacts, holds only on dread;
    - "The ring hits (her face)" reframed so the hit lands, framed on her head and shoulders;
    - "Spat back (wide)" trimmed (59.6-62.35 is long);
    - the 61.3 s wall wiping across the directed lens;
    - the grey wedge at 66.4 (tentacle B hairpin);
    - the 58.7 thumb frame and the 63.5 tentacle step (detailed clip_check);
    - the strand ends grazing her in the gullet (v36 strand_check worst 8.8 mm vs v35 7.0);
    - the follow camera at the gulp (20.2);
    - the lip pop at 50.77 and the dark cardia shot (only if outside the locked windows).
  - Options (`snaptrap-gutcut`):
    - `tight` (default);
    - `classic` (v36);
    - plus e.g. a long-take slow-dread edit and a handheld "found footage" edit.

## Hard rules
- **Film length and every T_ anchor unchanged.** Pure in t, so seeking works.
- **Content limits as always:**
  - Horror, not sexual.
  - Fear and effort only.
  - No camera lingering on any one body part.
  - No nudity; clothing damage never on the chest, hips or groin.
  - Tentacles grab only at the wrists, ankles and waist.
  - No gore. Fluids are environmental.
- **Stay in your area;** keep diffs out of the other sessions' files where you can. pol15m: 04/05/12a*/12d shading and 15_post.
  pol15a: 03_audio, plus cue hooks in 17_game. pol15c: 14_camera, plus fixes where the bug lives.
- **Gates on both model sets:**
  - seek_test (both paces, your option settings at default and classic);
  - clip_check (no worse than v36: detailed 3 bad steps, tentacles vs wall 1; PS1 0);
  - gut_check;
  - cam_lens;
  - flash_check 19-70 (pol15m: no new flicker; darkness is intended, but no 1-frame black);
  - xray_live_check;
  - perf (no more than +10% frame cost);
  - consecutive-frame sheets before/after, 30 fps, --nobark on, at most two renders at a time.
  - pol15a: also an offline render of the audio (OfflineAudioContext) for 19-70 s to WAV in docs/audio/r15/, with a peak/RMS report
    per option.

## Reporting
Branches:
- pol15m: claude/r15-look;
- pol15a: claude/r15-sound;
- pol15c: claude/r15-cut.

Send "@parent" a midpoint (with one sheet or WAV path) and a final (gate results, sheets, the options and what each is for, open
items).
