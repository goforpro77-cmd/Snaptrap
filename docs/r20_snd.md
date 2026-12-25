# Round 20: sound (snd20)

Branch `claude/r20-snd`. Owner of `src/03_audio.js` and every cue. Everything new is behind `localStorage snaptrap-snd20` ("on" default,
"off" = v40.90's sound path; row "Sound engine" in Run setup).

## The tools: hear by seeing

```
node tools/audio_probe.js --models ps1 --out docs/audio/r20 --tag on_                                      # the film, both beats on
node tools/audio_probe.js --models ps1 --ls snaptrap-evbeat=off,snaptrap-evseq=off --out ... --tag ref_    # the reference film
node tools/audio_probe_diff.js on_probe.json ref_probe.json                                                # A against B shifted by the inserts
```

`audio_probe.js` plays the film headless (frames driven by hand, `--fps 8` = a slow phone), records every bed update and every cue, renders
that through the film's own audio graph on an OfflineAudioContext (4 channels: what is heard, and the mix as it enters the limiter), and
writes `<tag>timeline.txt` (per real second: scene time, peak, RMS, limiter-input peak, samples over the soft clip's knee and over full
scale there, voices, cues by name), `<tag>probe.json` (plus every cue, a 10 Hz trace of the 16 bed parameters, cue-timing error), `<tag>film.wav`
and, through `audio_probe_sheet.py`, `<tag>sheetN.png` (level curves over a log spectrogram, anchors marked), per-second band levels and
narrow-tone flags (a line in 1.5-9 kHz standing 18 dB proud for 0.25 s: a piercing tone). `--seek "117>40"` and `--pause "41.5:3"` test
scrubbing and pausing. `audio_probe_diff.js` lays the beats-on film over the beats-off one moved 36.5 s: cues missing / stray / moved, and
every bed parameter that differs.

## Diagnosis (v40.90, PS1, both beats on; scene seconds)

| # | Fault | Where | Evidence |
|---|---|---|---|
| 1 | Two big cues fire inside the new beats instead of at the clench: the drive ring's onset (`g_ron` 1.0) at 90.95 (should be 114.16) and its crush (`crush` 0.8) at 98.70 (should be 115.12). The ring straddles both inserts and its crossing times were walked on scene time. | 03 `gsCues`, 17 `CUES` | diff: "only in B: g_ron@114.16 crush@115.12" |
| 2 | The stomach's rise (`ramp`: tension tone, her heart's level and rate, the creature's heart, the score) ran from the splash to the stillness on scene time, so 36.5 s longer: the fight before the beats lost it (tension 0.13 where the reference has 0.65 at 76 s), and it was still climbing at the clench. | 17 `AU.update` | diff, 10 Hz traces |
| 3 | Pausing makes it louder: the in-gut trim was tied to `playing`, so paused in the gut the pit drone jumps x3 and holds at -17.2 dBFS RMS. | 17 / 03 | probe `--pause` |
| 4 | Cues are fired on the frame that crosses them. At 60 fps up to 17 ms late; at 8 fps up to 125 ms late and clumped on frame edges (flams, a rhythm quantised to the frame rate). | 17 `fireCues` | probe `--fps 8` |
| 5 | A seek leaves the old scene's voices ringing (tails up to 3 s) over the new one. | 03 | probe `--seek` |
| 6 | Phone: no `resume()` anywhere (iOS leaves the context suspended / interrupted after a tab switch or lock: a silent film), nothing on `visibilitychange` (the beds drone on behind another tab), the ringer switch mutes WebAudio. | 03 / 17 | code |
| 7 | The finale (clench to stillness, 114-124 s) is a pile-up: 20-29 cues and 200-260 new voices per real second, RMS -9 to -10 dBFS against -17 in the hunt and -16 in the beats, limiter input at -1.3 dBFS, 200+ samples a second in the soft clip. Predates the inserts (the same in the reference at 78-88 s). | cues, mix | timeline |
| 8 | The slam (45.1 s) enters the limiter at +5.9 dBFS: 422 samples over full scale before the clip (a crunch). Its ear-ring is the one piercing tone found: 3.7 kHz for 1.8 s. | 03 `slam` | timeline, tones |
| 9 | Most of the energy is under 100 Hz (drone, hearts, groans): a phone's speaker plays none of it, but it drives the limiter. | mix | sheets, bands |
| 10 | Levels between sections: the opening -42 dBFS RMS, the finale -9.5: 32 dB apart. "Later" (bones to after) is a flat -19.5 saw drone. | mix | timeline |
| 11 | The two beats are thin (1-3 cues a second for 36.5 s) and have no sound of their own for the unroll, the brush, the spews, the deluge. | 12dx, 12dz cues | timeline |
| 12 | Cost: 32 always-on bed sources, a 1.6 s stereo convolver, up to 55 pop voices a second. | 03 | voices |

Not faults: no cue fires twice at an old and a shifted time; no bed ends at the old film length (the tables run to T_END + 20 s); after the
fixes below the beats-on film equals the reference shifted, bar four nozzle squirts whose schedule the sprayers own.

## Batch 1: the engine (faults 1-6)

- **Cues on the audio clock** (17 `fireCues20`, 03 `AU.cue(..., when)`): each frame every cue within 0.14 real seconds ahead is scheduled
  with its lead (the film's speed, slow motion and hit-stops integrated), so it sounds at its own scene time whatever the frame rate.
  Cue timing error: 60 fps mean 8.4 ms / max 16.1 -> 0 / 0; 8 fps up to 125 ms and clumped -> 0 / 0 (probe `--fps 8`, 201 cues, 108-126 s).
- **The voice bus** (03 `newVoices`, `cut`): every one-shot plays through one bus per "epoch"; a seek (`setT`), a pause and the tab's return
  fade it in 40 ms and open a new one. Nothing rings over the new scene; what was scheduled ahead dies with it; the stun filter resets.
- **Pause** (and the end of the film): the mix sinks to a quiet bed (x0.2) and comes back in a breath; the in-gut mix no longer depends
  on `playing`. Paused in the gut: -17.2 dBFS RMS (louder than play) -> -42.
- **The insert clock**: the straddling ring's cues walked on the wave's own clock (evK) and put back (evI); `ramp` on evK / evW (it holds
  through the two beats). `audio_probe_diff` beats-on against the reference shifted: bed parameters 0 differences (was tension, heartAmt,
  heartRate, beast, score over 68-76 s and 113-116 s); cues: only four nozzle squirts differ (the sprayers' own schedule).
- **The phone**: `AudioContext` resumed on every pointerdown / touchend / keydown / click, on pageshow and focus (iOS "interrupted");
  suspended while the tab is hidden and resumed (voices cut) on return; `navigator.audioSession.type = "playback"` where it exists (the
  ringer switch); `latencyHint: "balanced"` (bigger buffers: fewer underruns under load).
- Off (`snaptrap-snd20=off`): the old path, cue for cue (613 = 613 cues, no level row differs in the film).
- Hooks outside 03: 17_game (the cue scheduler, `setT`, the pause edge, `AU.update`'s `gin` / `paused` / `rdt` / `ramp`, the listeners,
  `__st.audio.info`), 17z_setup (the row). No picture change, on or off.
- Gates: build OK; seek_test ps1 OK, detailed OK.
