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

## Batch 2: the mix pass (faults 7-10)

- **The crunch at the slam was a bug, not a level**: the ear-ring's gain node sat at its default 1 until its envelope began 50 ms after its
  two oscillators started: two full-scale 3.7 kHz tones straight to the master for 50 ms (+5.9 dBFS at the limiter, 422 samples
  flat-topped). Found by re-rendering one recording with parts removed. They start with the envelope now; the ring is 2.85 kHz, a third of
  the level, slower in. The stun is a crossfade to a fixed 240 Hz low-pass (it swept one biquad 20 kHz > 240 Hz in 40 ms).
- **The cue governor** (17 `CUE_DET`, pure, from the cue list): detail cues (squirt, hiss, gurgle, squelch, creak, lash, wetslap, spew ...)
  are dropped inside a per-name gap and turned down by the crowd round them ((7 / n)^0.6); story beats and her voice are never touched.
  The finale's detail runs at x0.36-0.5.
- **The spectrum**: rumble cut at 45 Hz, -4 dB shelf under 80 Hz, the reverb send high-passed at 95 Hz; a "body" layer (what is under
  150 Hz, rectified, kept to 200-900 Hz) so the drone, hearts and groans exist on a phone speaker. The 250-2000 Hz band is up 5-7 dB in
  the gut while the full-band RMS is down 3.
- **Her voice** (cries, gasps, her disgust) on its own bus, the other one-shots dipped 4 dB under it for its length, +1.2 dB.
- **Levels**: the opening's wind, crickets and footfalls up (x2.2, x1.7, x1.7); "Later" drone x0.4.

| section (scene s) | RMS dBFS v40.90 > now | limiter-input peak | limiter-input samples > 0.7 per s | 250-2000 Hz band |
|---|---|---|---|---|
| opening 0-8 | -35.6 > -33.5 | -14.6 > -7.8 | 0 > 0 | -42.6 > -35.0 |
| hunt 9-18.7 | -17.0 > -19.4 | -2.9 > -1.4 | 0 > 2 | -30.2 > -25.1 |
| gullet 20-62 | -15.1 > -19.3 | +5.9 > -1.9 | 24 > 1 | -28.9 > -24.9 |
| stomach 63-76 | -14.4 > -18.2 | -1.3 > -1.9 | 8 > 2 | -27.2 > -23.5 |
| pool creature 76.5-93 | -16.0 > -18.3 | -1.9 > -1.1 | 1 > 1 | -27.7 > -23.7 |
| everters 93-113 | -15.5 > -18.7 | -4.8 > -2.9 | 0 > 0 | -29.9 > -24.7 |
| finale 114.7-124 | -11.0 > -15.7 | -1.3 > -4.4 | 40 > 0 | -24.6 > -21.9 |
| later 127-130 | -19.6 > -29.6 | -12.5 > -18.2 | 0 > 0 | -44.0 > -36.8 |
| card 133-140 | -29.2 > -29.6 | -13.9 > -12.5 | 0 > 0 | -36.1 > -31.3 |

Whole film: limiter-input peak +5.9 > -1.1 dBFS; samples over 1.0 there 422 > 0, over 0.7 2259 > 203; output peak -1.9 dBFS; same-cue
doubles within 60 ms 14 > 0; most voices at once 64 > 45. (`tools/audio_probe_sections.py A.json B.json` prints this table.)
The full-band level is lower because the sub is gone; the band a phone plays is 3-7 dB up everywhere.

## Batch 3: the two beats' own sound (fault 11)

New one-shots in 03 (`ev_*`, dark noise and low thumps, no bright tones), cued from 17 `evCues20` on the beats' own clocks (EVB / EVS):

- **The everter unrolling**: `ev_ratchet` on each of its nine rings (12dz: a lurch, a hold; cued at EVS.unroll + 0.2 + k * 3.1 / 9): the
  sheath's lip slipping, cartilage ticks closing up, the ring seating, each a little higher; `ev_unroll` under them (a long slick stretch).
- **It hangs at her face / the near-brush**: `ev_breath` (a slow wet in-breath, a longer fluttering breath out, a chest rumble; louder as
  it nears), `ev_drool` (a string letting go, two to four heavy drops), `ev_lips` (slack wet smacks). The bed stands back by half while a
  mouth is at her face (`evNear`).
- **The spews** beside her: `ev_spew` (the retch up the tube, the glut, a heavy pour, the spatter) over 12dz's own spew cues.
- **The deluge**: `ev_deluge` (a sub thump, a long dark roar of liquid left and right, slaps and bloops for two seconds, soft fizz).
- **The pool creature** (adds to ev19's cues): bubbles as it rises, `ev_jaws` (gristle parting, falling in pitch), its breath over the
  water, `ev_lunge` at the lunge and its dive, the roof's column (`ev_deluge` 0.75), stings at "she sees it" and "the stomach turns".
- **Her voice in the beats** (fear, disgust, effort, pain only), on her acting's keys: breath catching as she sees it and at the fake-out;
  effort at the machete (pull, stab) and as her back hits the wall; a whimper as it rears; `ev_ugh` (a short retch behind closed teeth,
  her disgust) at the brush and again; a cry on each spew's flinch and a stifled scream at the deluge; gasps after.
- Cues in the beats: 86 > 151. Voices started per second: 52 > 68 and 54 > 69.
- Gates: build OK; seek_test ps1 OK, detailed OK (run on the batch's last DSP build; the one later change is a gain constant).

## Batch 4: what it costs (phone), the finale's source count, the clock leftovers, the ending, her breath

Rebased on dev (v40.97 + end20's longer ending: the film is 142.65 s).

**Sources started** (every oscillator and buffer source made; `tools/audio_cost.js` and the probe count them):

- The finale (FLOOD - 0.5 .. SUB + 0.5, about 7 s real): 946 sources before this batch > 338 (about 105 > 40 a second; qa20 counted 280+ a
  second on v40.96). Whole film: 9155 > see the table below.
- Where they were: the scheduled textures (crackle, pops, bloops: one voice a grain, 50-60 a second) > **three looped grain beds**
  (`grainBeds`: the same grains written once into 3.7 / 4.3 / 5.3 s buffers, gain ~ sqrt of the density the scheduler had; 3 sources for
  the film). The score's arpeggio (two oscillators a note, 14 a second) > two standing voices taking the notes in turn. One-shots in a
  crowd: a cue the governor has turned down starts at most 2-3 sources (its body; `CUEN`), 1-2 under the light load. The voice budget is
  40 (24 light); ten past it nothing but her voice starts.
- Not touched: the heartbeats (about 11 sources a second in the finale, each one a beat).

**Sound load** row (`snaptrap-snd-lite` auto / on / off; auto = a touch device): a 0.7 s mono reverb for 1.6 s stereo, centred one-shots
skip their panner, the tighter caps above. Offline render cost of scene 100-126 on this machine, before the grain beds
(`tools/audio_cost.js`): v40.90 engine 17.3 % of real time, round 20 full 21.0 %, light 14.6 %; after: see below.

**Clock leftovers** (fix18's audit): `tsto(T_CLENCH, -d)` lands before the inserts (the stomach clock barely moves in them). `tstoA` (03)
falls back to scene seconds when an insert lies between: the beast's heart ramp (it sped up through both beats; now over the last 0.5 s
before the clench as in the reference film), the `slither` before the clench (it played at 68.6 s), the `shut`. `squelch` swept its
filter to -120 Hz (invalid): 200 Hz.

**The ending**: 132.5-135.6 s sat at -37 dBFS before the card. `ev_settle` twice in the last wide shot (the maw settling: a long breath
out, gristle ticking down, a soft swallow) and the night comes up 1.8x after AFTER.

**Her voice against her face** (`tools/voice_sync.js`: every voice cue with the jaw at the cue, and every wide jaw with no voice):
73 cues, 2 efforts on a nearly shut jaw (31.15, 82.80: grunts through her teeth, left). In the two beats her mouth opened on a breath
11 times with no sound: soft breaths added on those keys, a whimper as she slides down the wall (jaw wide, EVS.wall + 0.68). From the
parent's list: the two retches (EVS.brush + 1.0, + 2.05), the direct hit (a full cry, a sizzle and fizz on cloth, a gasp after), the
deluge heavier (a body thud under it, x1.4). The offsets are literal beat seconds: rerun the tool when the face keys move.
Left: 14 open-mouth moments before the beats with no voice (19.55 .. 68.75; most are the tail of a scream already sounding).

**Batch 4 numbers** (ps1, both beats on, whole film 142.65 s; v40.90 > batch 4 full / light). Measured with the output gain 0.5 dB
(full) and 1.4 dB (light) above what shipped (`gs.pre` 1.06 > 1 / 0.9 after the run: the light load had 23 limiter-input samples over
1.0, the full 2; the limiter caught them, output peak -1.6 / -1.8 dBFS).

| | v40.90 | batch 4 full | batch 4 light |
|---|---|---|---|
| sources started, whole film | 9000+ (batch 3: 9155) | 4088 | 3844 |
| most one-shot voices at once | 64 | 33 | 24 |
| finale: voices started a second (probe count) | 178 | 57 | - |
| limiter-input peak, dBFS | +5.9 | +0.1 | +1.4 |
| output samples at full scale | 0 | 0 | 0 |
| same-cue doubles | 14 | 0 | 0 |
| render cost of the whole film, share of real time (with the probe tap) | - | 20.2 % | 13.2 % |
| finale RMS, dBFS | -11.0 | -14.7 | - |
| last wide shot before the card, RMS | -37 | -23 .. -28 | - |

8 fps, scene 110-124: cue timing 0 ms late (150 cues), 0 doubles, 31 voices at most. No silence of 2 s or more anywhere in the film.
Gates: build OK; seek_test ps1 OK, detailed OK (on the build before the last gain constant). Timeline and spectrogram sheets:
`docs/audio/r20/snd20_b4_*`. still_ab / clip_check / wrack_check not run.

## Batch 5: the opening's taunt, the first gulp, the machete's fall (on dev v40.98)

- **The taunt** (open20's beat at T_TAUNT, 3.4 s): its first placeholder `coil` gives way to `taunt_rise` (a creak climbing as the
  feelers rise, a low tone under it, seven gristle ticks), her breath catching at + 1.25 (`g_catch`), `taunt_dart` at the feint (the
  dart's whoosh and its stop), her effort on the hack (cry 3 at TAUNT_FEINT + 0.36, over open20's `swipe`).
- **The first swallow**: `ev_gulp` under `gulp` at T_GULP (a heavier, wetter body: a 96 > 30 Hz drop, a dark wet close, two bloops).
- **The machete** when her grip pops: `ev_clatter` at T_POP + 0.12 (nine ticks down the funnel wall, each lower and quieter).
- The light sound load also follows 01_core's phone mode (`PHONE.on`) when its own row is on auto.
- Her new spoken lines in the beats (face20's table) stay as the film's other lines are: subtitle and mouth shapes, no voiced cue; the
  engine has no speech, and a cry laid over a line would drive the mouth twice. Her breaths and cries sit between the lines.
- Numbers (ps1, both beats on, film 146.05 s on v40.98): sources started 4161, most one-shot voices at once 36, same-cue doubles 0,
  no silence of 2 s or more, output peak -1.6 dBFS, never at full scale. The burst's roar put the limiter's input 1 dB over (19 samples
  in one second at 9 s); its cue is now x0.85: scene 6-12 re-measured at -0.5 dBFS, 0 over. Timeline: `docs/audio/r20/snd20_b5_timeline.txt`
  (made before that trim). Gates: build OK; seek_test ps1 OK, detailed OK; ps1 OK again after the trim.

## Batch 6: her lines get a voice (wordless), scream tails, her breath

- **`say`**: one cue a subtitle line (all of BARKS, face20's new lines with them), from 17 `saySpec`: a vowel group is a syllable, CAPITALS
  are stressed (pitch rising 12 > 34 % and held longer: "stay BACK", "it BURNS"), "…" and "—" are pauses, "?" rises at the end, a line
  that opens on "…" is softer and lower; `*nnngh*` / `*mmh*` / `*RRGH*` a closed hum, `*hhk*` / `*gasp*` / `*glk*` breath alone. The
  sound (03 `say`): one saw voice at about 232 Hz with a 6-8 Hz tremor through two vowel formants and a 1.5 kHz low-pass, a breath of
  noise on each syllable; on her bus, without the dip of the rest; three sources a line. Muffled, under the subtitle: not speech.
  The face ignores `say` (not in 11c's F20_VOICE list): the line's own mouth shapes carry it.
- A breath of this round's that fell inside a line moves to the line's nearer edge (17, after the `say` cues).
- **`tail`** (a scream's tail: the voice falling into breath) where her jaw is still wide after a cry: T_POP + 0.45 / + 1.1 / + 1.9,
  T_SQUEEZE + 4.8, T_DUCT + 4.25, T_STAB + 1.0, T_CLENCH + 0.4. **`pant`** (a breath in, out) where she pants open-mouthed in the two
  beats (12 keys). Neither drives the face.
- `tools/voice_sync.js` (now counting lines, tails and pants as voice; anchors printed as NAME + s): 85 voice cues, 1 effort on a near-shut
  jaw (VALVE + 0.75, a grunt through her teeth); her jaw wide with no voice: 31 > 3 (jaw 0.51-0.63, mid-breath).
  The tail and pant times are literal offsets from their anchors: rerun the tool when face keys move.
- Numbers (ps1, both beats on, 146.05 s): 747 cues (90 more: lines, tails, pants), sources started 4354, most one-shot voices at once 39,
  limiter-input peak -0.1 dBFS with 0 samples over 1.0, output peak -1.7, doubles 0, no silence of 2 s or more. The line voice was then
  raised about 10 dB (it moved the opening's RMS by 0.1-0.4 dB: not there); now a line lifts the quiet opening by 0.5-2.6 dB
  (scene 0-8 re-measured: limiter-input peak -7.2 dBFS). In the gut it sits under the bed. Gates: build OK; seek_test ps1 OK, detailed OK;
  ps1 OK again after the level change. Timeline (before the level change): `docs/audio/r20/snd20_b6_timeline.txt`.
- After open20 moved the hack: the creak starts with the feelers (T_TAUNT - 0.6, through the slash), her effort lands on the cut (TAUNT_FEINT + 0.46). seek_test ps1 OK.

## Batch 7: one throat, the line voice follows the mix, the spews' landing, the branch lines (on dev v41.02)

- **One throat** (qa20 Q47: 22 of 73 lines had another voiced cue of hers starting inside): 17 `oneThroat`. A breath (gasp, catch, pant)
  inside a line moves to 0.24 s before it (first half) or just after it; a cry, a retch or a tail inside a line is muted (it stays in
  the list for the face and the ring cues, its mix gain is 0). `tools/say_level.js` prints the count left (should be 0).
- **Level** (Q46: 16-24 dB under the mix in the chase). `sayGain`: x1.3 before the burst, x3.4 from the burst to the clench, x4.4 in the
  finale, x1.5 after; and the one-shots stand back 3 dB under a line (the cue duck, 0.7). Measured with `tools/say_level.js`
  (voice with the duck / mix without, over each line): chase 10.5-27 s before -33..-43 against -17..-22; after about 2-9 dB under at
  x4, then trimmed to x3.4 (about 1.4 dB less); stomach 68-74 s 7-12 dB under; finale 120-129 s 5-13 dB under.
- **The eight lines at 19.3-23.2 "all at -20 dB"**: not reproduced. With and without the `say` cues those lines add -33..-40 dBFS like
  their neighbours (v41.01 + this branch, before the level change); nothing else in the mix keys off a line. The cries that started with
  those lines (now muted) are the likely source of the reading.
- `squelch`'s -120 Hz sweep was fixed in batch 4 (200 Hz under snd20); no negative sweep is left with the engine on.
- **spew21**: `ev_pour` on each of `spew21Impacts()` (the gout landing: a heavy wet slap; the rope pouring for its length; slaps as it
  breaks, bloops as the run-off reaches the pool), over the spew and deluge cues that were there.
- **The taunt's hack**: her effort now sits 0.02 s before whatever `swipe` cue lies between the feint and the beat's end.
- **The branch lines** (escape, claw): the same wordless voice (`ESC_SAY`), fired with the branch cues.
- Not done: ev19's machete struck away (no such moment in dev v41.02 yet: send the anchor); open21's re-posed hack beyond following its
  swipe cue.
- Numbers (ps1, both beats on, 147.55 s on v41.02): 722 cues, sources started 4284, most one-shot voices at once 37, limiter-input peak
  -0.3 dBFS with 0 samples over 1.0, output peak -1.7, doubles 0, no silence of 2 s or more, render cost 14.3 % of real time with the tap.
  One throat: 1 of 73 left by the tool's count, a gasp at 124.683 on the very end of the line before it (a rounding edge: it starts as
  that line stops). Gates: build OK; seek_test ps1 OK, detailed OK; ps1 OK again after the mute-order fix (the mute was tested after the
  opening's x1.7 rule, so an opening cue inside a line was not muted). Timeline: `docs/audio/r20/snd20_b7_timeline.txt`.

## Batch 8: the shout, a softer voice

- **Shout** (`A.sh`, 17 `saySpec`: half or more of the line's letters are capitals, or it ends in "!"; "LET ME OUT", "DIE- just DIE",
  "please- PLEASE", "No-!", "GET OFF!", "I can't- I CAN'T"): the cry itself, articulated. The cry's pitch range (500 falling to 430 Hz
  over the line, stressed syllables rising to 600), its 7.5-9.5 Hz shake, its low-pass and its level (peak gain 0.24, 0.32 on a stressed
  syllable; the cry's was 0.22-0.42), the open throat beside wide formants, the one-shots dipped as under a cry (0.63). So a shouted line
  is not weaker than the cry that started with it (muted by the one-throat rule).
- **Quiet lines**: the saw now goes through a 950 Hz low-pass before the formants (a glottal pulse; the raw saw read as a buzz on paper),
  no tremor oscillator (the pitch drifts along each syllable), a slower onset, breath noise up about 3.5x. Two sources a line (three for
  a shout).
- Measured in the film (`tools/say_level.js 66 76`, what the line adds / the mix without it): the shouts "LET ME OUT" -18.7 / -14.8,
  "SOMEBODY" -17.3 / -13.9, "DIE- just DIE" -21.3 / -11.8 (the stab and the roar are under it); the quiet lines beside them -27.3 / -18.4
  and -29.7 / -20.5 (9 dB under).
- Numbers (ps1, both beats on, 147.55 s): 722 cues, sources started 4230, most one-shot voices at once 36, limiter-input peak -0.3 dBFS
  with 0 samples over 1.0, output peak -1.7, doubles 0, no silence of 2 s or more, render cost 13.3 % of real time with the tap.
  Gates: build OK; seek_test ps1 OK, detailed OK. Timeline: `docs/audio/r20/snd20_b8_timeline.txt`.

## Batch 9: the two endings outside (she breaks free)

- The branch cues (`ESC_CUES`, and the shriek / rip / shut of the break itself) now go through `AU.cue` under snd20: on the voice buses
  (a seek cuts them), on the audio clock (the `shut` was a `setTimeout` of 600 ms), and recorded, so the probe hears them.
  `tools/audio_probe.js --escape <t>` breaks her free at scene t and lets the ending play.
- Their own sound (`ESC_CUES20`, between the lines): **escaped**: her breath as she runs (five pants), the thing's roar behind her at
  1.15 s, the maw settling at 2.9; **clawed**: her breath (five pants), a scrabble and a drag as she pulls herself clear, the maw
  settling at 1.6. The night (crickets, wind) comes up 2.2x over 0.8-3 s after the break (`esc` to the beds).
- The branch lines have their voice (batch 7); "GET OFF!" and "RRAAGH-" are shouts (batch 8).
- Numbers (ps1; escaped: break at 14.5 s, probed 12-23; clawed: break at 19.5 s, probed 15-28): limiter-input peak -1.4 / -1.7 dBFS,
  0 samples over 1.0, at most 11 one-shot voices, doubles 0 / 1 (a film `rip` and the break's own within 60 ms at the moment I chose).
  The ending's tail (from 4 s after the break): escaped -33..-38 > -29..-32 dBFS RMS; clawed -30..-38 > -28..-32. The main film was
  not re-probed for this batch (its cue list and beds are untouched when she does not break free).
  Gates: build OK; seek_test ps1 OK, detailed OK (both run the two branches).

## Batch 10: the win, the film's dynamics, the last act

- **The win** (both endings outside): the square-wave arpeggio is gone under snd20. In its place one low warm tone (G: 98 / 196 Hz and
  its fifth, 0.9 s in, 3.6 s out), a bird far off (three soft falling notes near 1.5 kHz), her breath slowing (three pants further apart);
  the night is already coming up in the beds (batch 9).
- **open21's swallow** over the bones: `ev_swallow` at T_CAMP + 0.6 (only once T_CAMP exists: not in dev v41.02; untested here).
- **Dynamics** (17 `dynAt`, a gain ahead of the limiter): the mix sits at 0.72; from 0.5 s before the gulp, the stomach landing, the
  direct hit and the deluge it sinks to 0.42, and at the moment it is at 1.2 / 1.4 / 1.55 / 1.3 for 0.9 s, back by 1.4 s. The landing
  had no sound of its own in its second (-22 dBFS): `ev_land` (a body thump, the pool thrown up, slaps, bloops); the direct hit gets a
  smaller one under the spew. The stab's and the cut's roars and the later gulps are x0.78; the everter ratchets x1.35 (were 1.7).
- **Result**, RMS by real second (`docs/audio/r20/snd20_b10_rms.txt`, the four marked). Before: gulp -13.9, landing -22.4, direct hit
  -16.1, deluge -14.5, and thirteen other seconds at -12.5 .. -13.8. After, the loudest seconds of the film in order: gulp -12.0,
  direct hit -12.7, deluge -13.0, landing -13.2, gulp (its first second) -13.8, then the stab at -14.0. The second before each:
  -28.8 (gulp), -26.9 (landing), -22.3 (hit), -16.3 (deluge: the second spew is in it). The margin over the rest is 1-2 dB: the
  limiter flattens more than that would need; a wider gap means turning the whole gut down further.
- **The last act, honestly** (118-147 s; table below, after this batch). Before it: 122-125.5 s held 14-20 cues a real second, each at
  x0.36-0.5, 57-77 voices started a second: squirts (4-5 a second), spews, hisses, creaks, lashes, slaps and thuds on top of one
  another over the clench's bed, her lines and cries in the middle of it; nothing in it was readable as an event. 126-129 was calmer
  (4-7 cues). 130.5-141 is the black, the bones and the last wide shot at -30 .. -38; the card's sting at -24.
  Thinned: from the clench to the stillness the detail cues keep three times their usual distance (`FIN_GAP`) and are turned down by
  the crowd that is left (so the ones that stay come up). Now 8-13 cues a second there, 46-68 voices started; 688 cues in the film
  (were 724). What still overlaps: the stomach beds (crackle, acid, heart, drone) are untouched, and 122-124 still has 11-13 cues a second.
- Numbers (ps1, both beats on, 147.55 s; with the direct hit's thump at 0.8, shipped 0.5): sources started 4154, most one-shot voices
  at once 29, doubles 0, output peak -1.7 dBFS, never at full scale; limiter-input peak +1.7 dBFS, 84 samples over 1.0 (82 of them in
  the direct hit's second: the reason for the 0.5).

| scene s | RMS dBFS | peak | voices started | cues | what plays |
|---|---|---|---|---|---|
| 118.52 | -19.1 | -6.5 | 32 | 6 | squelch*0.81 spew*0.81 hiss*0.76 g_ron*0.86 squirt*0.86 squirt*0.76 |
| 119.27 | -15.5 | -2.4 | 35 | 8 | hiss*0.72 clench sting lash*0.86 wetslap*0.92 tail crush squirt*0.81 |
| 120.02 | -15.8 | -2.3 | 50 | 8 | g_gasp slither*0.69 creak*0.72 thud*0.81 squirt*0.81 say lash*0.81 wetslap*0.76 |
| 120.77 | -15.3 | -2.4 | 66 | 6 | g_crush crush drag g_gush splash gush |
| 121.52 | -15.7 | -2.4 | 58 | 3 | ringroll squirt gurgle*0.92 |
| 122.27 | -16.5 | -4.1 | 65 | 13 | squelch*0.63 creak*0.61 g_ron*0.66 squirt*0.61 cry g_catch hiss*0.61 crush*0.59 thud*0.59 gasp spew*0.59 g_rpa |
| 123.02 | -17.7 | -4.6 | 55 | 11 | lash*0.63 squirt*0.63 wetslap*0.59 groan*0.63 g_roff*0.66 creak*0.63 thud*0.61 squirt*0.59 gasp fizz*0.59 say |
| 123.77 | -16.0 | -2.7 | 68 | 11 | drag*0.59 slither*0.61 crush lash*0.59 gurgle*0.59 wetslap*0.55 squelch*0.57 hiss*0.59 squirt*0.59 spew*0.57 s |
| 124.52 | -17.0 | -3.3 | 48 | 8 | gasp wetslap*0.72 squirt*0.86 say creak*0.92 thud*0.63 lash*0.72 squirt*0.72 |
| 125.27 | -18.5 | -4.3 | 46 | 13 | say squelch*0.69 wetslap*0.69 hiss*0.69 splash*0.69 spew*0.69 creak*0.61 say lash*0.63 wetslap*0.72 thud*0.86  |
| 126.02 | -17.2 | -3.2 | 28 | 3 | say under squirt |
| 126.77 | -18.4 | -5.0 | 44 | 4 | cry creak bubbles say |
| 127.52 | -17.6 | -5.3 | 25 | 2 | splash wetslap |
| 128.27 | -18.3 | -4.2 | 35 | 3 | creak bubbles say |
| 129.02 | -17.9 | -4.5 | 25 | 4 | sting g_still gurgle creak |
| 129.77 | -22.6 | -8.7 | 41 | 1 | bubbles |
| 130.52 | -31.9 | -12.7 | 23 | 3 | fizz bubbles g_black |
| 131.27 | -40.0 | -20.7 | 14 | 1 | fizz |
| 132.02 | -31.1 | -16.1 | 11 | 0 |  |
| 132.77 | -31.8 | -19.8 | 10 | 1 | gurgle |
| 133.52 | -31.9 | -19.8 | 7 | 0 |  |
| 134.27 | -30.7 | -16.1 | 4 | 1 | fizz |
| 135.02 | -31.8 | -19.6 | 8 | 0 |  |
| 135.77 | -33.7 | -20.4 | 8 | 1 | settle |
| 136.52 | -37.2 | -23.3 | 6 | 1 | gutter |
| 137.27 | -37.2 | -21.2 | 3 | 1 | ev_settle |
| 138.02 | -25.1 | -10.6 | 5 | 0 |  |
| 138.77 | -31.5 | -12.1 | 6 | 0 |  |
| 139.52 | -29.1 | -15.4 | 4 | 1 | ev_settle |
| 140.27 | -32.6 | -19.3 | 6 | 0 |  |
| 141.02 | -31.2 | -15.6 | 6 | 1 | gameover |
| 141.77 | -27.7 | -12.6 | 4 | 0 |  |
| 142.52 | -24.6 | -10.7 | 2 | 0 |  |
| 143.27 | -33.3 | -19.4 | 1 | 0 |  |
| 144.02 | -35.3 | -21.8 | 1 | 0 |  |
| 144.77 | -33.9 | -22.0 | 0 | 0 |  |
| 145.52 | -33.4 | -22.2 | 0 | 0 |  |
| 146.27 | -32.7 | -20.0 | 0 | 0 |  |
| 147.02 | -33.2 | -20.7 | 0 | 0 |  |

With the hit's thump at 0.5 (scene 108-117 re-measured): the direct hit's seconds -14.7 / -13.5, the deluge -12.9; limiter-input peak
+0.2 dBFS, 9 samples over 1.0 (the limiter takes them; output peak -1.8). Gates: build OK; seek_test ps1 OK, detailed OK; ps1 OK again
after the 0.5. Timeline: `docs/audio/r20/snd20_b10_timeline.txt`.

## Batch 11: the last act given a shape, the margin widened, the machete struck away

- **Crowd > muffled > still.** (a) The clench (119.65): one deep groan of the walls (`ev_wallgroan`), the gut beds 6 dB down for 1.2 s
  under it. (b) From the clench to the stillness each real second keeps ONE detail cue in front, chosen by the shot on screen
  (17 `FIN_FG`: "The walls close in"/"The ring hits" > creak, groan, ring; "Spat back (wide)" > splash, gurgle; "Spat back (her face)" >
  gurgle, slap; "The acid rises" > fizz, bubbles, hiss; "At the surface"/"The surface closes" > splash, bubbles; "Under" > bubbles,
  gurgle, creak). Every other detail cue goes to a background layer: x0.15 through a 650 Hz low-pass (`bbus`). Her breaths, cries and
  lines, and the story beats (the big crush, the gush, the stings, "under") are untouched. (c) From the flood (122.25) the whole mix
  goes under with her: the master low-pass sweeps 3 kHz > 500 Hz by T_SUB (126.52), then the existing closing-in to 240 Hz by the
  black. Her heart already slowed to 44 and faded before the black (unchanged). Then the black at -35 .. -43, then the bones.
- **Margin.** Inside her the mix base is 0.5 (was 0.72: 3 dB down), the hush before each of the four 0.3. Best second of each:
  gulp -12.0, deluge -13.1, landing -13.3, direct hit -13.6. The loudest second that is not one of them: -16.4 (a shouted line in the
  chase, 10.5 s) and -16.5 (the stab, 71.3 s). So the four stand 2.8-4.4 dB over everything else (were 1-2); the seconds before
  them: -30.5, -30.7, -25.7, -16.6 (deluge: the second spew). Not the full 4-5 dB for the hit and the landing.
- **ev19's pool beat**: the tail breaks the surface (`ev_lunge`, quiet) at EVB.hit - 0.52, cracks across her wrist (`ev_whack`) with her
  cry at EVB.hit, the machete thunks into the wall and judders for ~1 s (`ev_thunk`) at EVB.land, the tail goes under at hit + 0.72.
  ev19's placeholder splash/cut at those two times are dropped under snd20; my old cry at the stab is gone (it no longer lands).
- Numbers, full film re-probed after all trims (ps1, both beats on, 147.55 s): limiter-input peak +0.8 dBFS, 33 samples over 1.0
  (32 in the direct hit's first second, 1 in the deluge's), output peak -1.8 dBFS, never at full scale; sources started 4155, most
  one-shot voices at once 29, 693 cues, doubles 0, no silences. seek_test ps1 OK, detailed OK. Curve: `docs/audio/r20/snd20_b11_rms.txt`.
- Not done: nothing listened to; the background layer's level and the 500 Hz floor are guesses. 122-125.5 still fires 8-13 cues a
  second, but all except one (plus her voice and story beats) are now in the background. Dev merged to its head; T_CAMP's swallow is live.

| scene s | RMS dBFS | voices started | cues | what plays (x-0.15 = background layer) |
|---|---|---|---|---|
| 119.27 | -18.2 | 37 | 9 | hiss*0.69 clench sting ev_wallgroan*1.2 lash*0.9 wetslap*-0.15 tail crush squirt*-0.15 |
| 120.02 | -18.6 | 54 | 8 | g_gasp slither*-0.15 creak*0.9 thud*-0.15 squirt*-0.15 say lash*-0.15 wetslap*-0.15 |
| 120.77 | -18.4 | 69 | 6 | g_crush crush drag*-0.15 g_gush splash*0.9 gush |
| 121.52 | -19.4 | 57 | 3 | ringroll*-0.15 squirt*-0.15 gurgle*0.9 |
| 122.27 | -24.1 | 60 | 13 | squelch*-0.15 creak*-0.15 g_ron*-0.15 squirt*-0.15 cry g_catch hiss*-0.15 crush*-0.15 thud*-0.15 gasp spew*-0.15 g_rpass*-0.15 g_c |
| 123.02 | -21.2 | 55 | 11 | lash*-0.15 squirt*-0.15 wetslap*0.9 groan*-0.15 g_roff*-0.15 creak*-0.15 thud*-0.15 squirt*-0.15 gasp fizz*0.9 say |
| 123.77 | -19.4 | 70 | 11 | drag*-0.15 slither*-0.15 crush lash*-0.15 gurgle*-0.15 wetslap*-0.15 squelch*-0.15 hiss*0.9 squirt*-0.15 spew*-0.15 splash*-0.15 |
| 124.52 | -20.3 | 47 | 8 | gasp wetslap*-0.15 squirt*-0.15 say creak*-0.15 thud*-0.15 lash*-0.15 squirt*-0.15 |
| 125.27 | -21.8 | 48 | 13 | say squelch*-0.15 wetslap*-0.15 hiss*0.9 splash*-0.15 spew*-0.15 creak*0.9 say lash*-0.15 wetslap*-0.15 thud*-0.15 squirt*-0.15 sl |
| 126.02 | -21.1 | 28 | 3 | say under squirt*0.9 |
| 126.77 | -21.8 | 31 | 4 | cry creak*-0.15 bubbles*-0.15 say |
| 127.52 | -21.3 | 21 | 2 | splash*0.9 wetslap*-0.15 |
| 128.27 | -21.9 | 21 | 3 | creak*-0.15 bubbles*0.9 say |
| 129.02 | -21.1 | 24 | 4 | sting g_still gurgle creak |
| 129.77 | -25.9 | 41 | 1 | bubbles |
| 130.52 | -35.2 | 23 | 3 | fizz bubbles g_black |
| 131.27 | -43.2 | 14 | 1 | fizz |

## Batch 12: "Her face: it burns" (face20's 1.4 s shot, film now 148.95 s)

- On b = t - (T_EVS1 - BURN_X): `ev_sizzle` through the whole shot (a thin high hiss with crackle ticks, dying away), `ev_drag` at
  b 0.24 (one breath in, in five shaking steps, to b ~0.75), `ev_whimper` at b 1.02 (two short high hums behind shut lips, on her
  bus). The gut beds are 60 % down for the shot. The pant I had at the sequence's last 0.18 s is dropped when the shot is on.
- Full film (ps1, 148.95 s): limiter-input peak +0.7 dBFS, 31 samples over 1.0, output peak -1.7, never at full scale; sources 4193,
  most voices at once 30, 696 cues, doubles 0, no silences. seek_test ps1 OK, detailed OK.
- Not wired: open21's T_THROAT (not in dev yet); cam19's shoulder cut-in (no anchor yet); ev19's three new cues use existing names
  and need nothing from me until they land.

## Batch 13: the throat's held second, the two trims, a probe of dev head (v41.03+, 149.95 s)

- **open21's hold** (T_GULP + 0.3 .. T_THROAT, only when GULP_X > 0): `ev_hold` at T_GULP + 0.27 (a wet creak that does not let go and a
  strain tone climbing 62 > 98 Hz under it, 1.5 real s, stopping at the release), her hands on the wall (two `wetslap` at +0.40 / +0.46,
  a `scrabble` at +0.62 for the shove), the release into the first bite (`ev_gulp` x0.7 at T_THROAT + 0.3). The gulp's own cues and
  the loud peak stay on T_GULP.
- **Trims** (17 `DYN_TRIM`, 1.5 dB each): the chase's first shout (T_BURST .. +0.5) -16.4 > about -17.4; the stab -16.5 > -17.9.
- **Probe of dev head** (ps1, beats on, burn and hold on, 149.95 s, 228.4 real s; measured before the shout's trim was moved onto it):
  limiter-input peak +0.6 dBFS, 13 samples over 1.0; output peak -1.7 dBFS, never at full scale; sources 4269, most voices at once
  30, 704 cues, doubles 0, no silences, cue timing p95 0 ms late.
  The four, best second each: direct hit -11.6, landing -11.9, gulp -12.0, deluge -12.8. Loudest second that is none of them (nor a
  second next to one): the pound after the landing -15.8 (69.8 s), the chase shout -16.4 (now ~-17.4), the clench's crush -16.7
  (122.3 s). Margins over -15.8: hit 4.2, landing 3.9, gulp 3.8, deluge 3.0 dB.
  Cues per real second, clench to the end (count incl. the background layer; RMS): 120.8: 6, 8, 7, 6, 5, 13, 8, 14, 8, 11, 5, 3, 3, 3,
  3, 2 (to 132.0, -17 .. -23 dBFS), then 0-3 a second at -33 .. -40 to the card (140.3, -25) and the end. The dense seconds
  (124.5-127.5: 13, 8, 14, 8, 11) keep one detail cue in front each; the rest are x0.15 behind the low-pass.
  Lines overlapped by another of her voiced cues (cry, gasp, groan, catch, tail, pant, whimper): 0 of 75.
- ev19's longer flight (EVB.land 14.36) is picked up by the constants. cam19's shoulder cut-in: no anchor in dev yet.
- Gates: build OK; seek_test ps1 OK, detailed OK; ps1 OK again after the trim's move. Timeline: `docs/audio/r20/snd20_b13_timeline.txt`.

## Batch 14: the win as a release on the card (qa20 E4); ev19's pool-beat details

- **Win.** It was cued at the card's time already (4.2 scene s after the press = `cardT()`), but its tones swelled over 0.9 s and
  peaked a second or two after the card, and it lifted the mix under 2 dB. Now the cue reads `cardT() - escapeAt` (it follows the card
  if the card moves), and the sound is a chord struck in 50 ms and held (G: 98 / 196 / 247 / 294 / 392 Hz; the envelopes only decay,
  so the hold is two slower layers), the thing's roar far and low under it (a 150 Hz rumble falling away), a bird, then her breath:
  one pant, four quick shaky breaths (a laugh without voice), two slower pants.
- Measured, both endings at three press times each (escaped: 13.2, 14.0, 14.9; clawed: 15.3, 15.6, 15.95): from the card -17 ..
  -20 dBFS for about three real seconds, then -27, -29 (the bed before and after is -28 .. -31): 9-12 dB over the bed. Limiter-input
  peak -1.3 .. -1.5 dBFS in every run, 0 samples over, most voices at once 26. The probe's rows are one second long, so the onset is
  placed by the cue (0 ms late in the cue-timing check), not read off the curve.
- **Pool beat** (ev19's listen-list): a soft turning whoosh while the blade is in the air (`ev_whoosh`, EVB.hit + 0.05 to EVB.land),
  a short drag after the blade bites (EVB.cut + 0.1), a quiet splash as the thing sinks (EVB.look + 1.15); ev19's second placeholder
  splash just before the hit is dropped too, so the hit is the wet crack alone. 81-100 s: limiter-input peak -7 dBFS, doubles 0.
- Gates: build OK; seek_test ps1 OK, detailed OK.

## Batch 15: cam19's cut-in "It eats at her (close)" (0.9 s on her shoulder, 0.5 s after the first gout lands)

- Wired only when the shot is in the list (the shot's name is read at T_EVS0 + EVS.aSpew + 0.6): `ev_sizzle` x2.2 through the shot
  (the close hiss and crackle, in front), `ev_cutcry` at +0.12 (a cry that starts and is shut off in 0.13 s, on her bus; not one of
  the names face20's jaw reader takes), the gut beds 60 % down for the shot.
- Scene 112-121 (ps1, dev v41.04): limiter-input peak -0.4 dBFS, 0 samples over 1.0, doubles 0, most voices at once 30; the hit's
  second -15.7, the cut-in's second -14.7 (it lies inside the direct hit's raised second, so it is loud, not a hush), the deluge -13.2.
- Gates: build OK; seek_test ps1 OK, detailed OK. Full film not re-probed after batches 14-15.

## Batch 16: the cut-in as a hush; full re-probe; a listening list

- **Cut-in.** The direct hit's lift now lasts 0.45 s (was 0.9) when the cut-in is on; through the cut-in the mix is 45 % down and the
  gut beds 85 % down, the sizzle (x3.6) and her shut-off cry (x2.4) on top. One-second RMS: hit -15.7, then -18.3 and -25.0 through
  the cut-in, -16.5 as the second spew comes in.
- **Full film** (ps1, dev v41.04 + this branch, 149.95 s, 228.7 real s): limiter-input peak -0.4 dBFS, 0 samples over 1.0; output
  peak -1.9 dBFS, never at full scale; sources 4278, most voices at once 29, 709 cues, doubles 0, no silences.
  Best second of each of the four: gulp -11.4, landing -12.0, deluge -13.5, direct hit -13.7. Loudest second that is none of them
  nor next to one: -16.2 (the clench's crush, 122.1). Margins: gulp 4.8, landing 4.2, deluge 2.7, hit 2.5 dB: the hit gave up
  1.7 dB of its margin for the hush after it. Timeline: `docs/audio/r20/snd20_b16_timeline.txt`.
- **Correction to batch 14**: T_EDGE is 18.5 on this clock, so all six press times there were the "escaped" ending. The "clawed"
  ending measured now at presses 19.0 / 20.5 / 22.5: bed -28 .. -29 before the card, -15 .. -17 on it, -18 .. -21 the next two
  seconds (11-13 dB over), back to -26 .. -30; limiter-input peak -2.8 .. -4.9 dBFS, at most 28 voices.
- Gates: build OK; seek_test ps1 OK, detailed OK.

### For the ear: the ten moments I am least sure of (scene seconds, v41.04 clock, default toggles)

Nothing here has been heard by anyone; these are where a number cannot tell me if it works.

1. **25.05-25.3, "NO- NO NO NO-" at the gulp.** The loudest second of the film is her shouted line voice (a wordless formant voice).
   Does it sound like a person, or like a synth vowel? Same question at 10.5 (the first shout).
2. **24.4-25.05, the half second before the gulp** (and 68.3-68.95 before the landing). The mix drops to under half. A held
   breath, or an audible pumping?
3. **25.3-26.05, the throat's held second.** A creak that does not let go with a tone rising 62 > 98 Hz under it. Strain, or a siren?
4. **68.95, the stomach landing.** A new body-into-pool thump, x1.7. Heavy and wet, or a kick drum?
5. **96.24-97.6, the machete struck away.** Wet crack on her wrist, soft whoosh, thunk with eight juddering ticks. Do the ticks read
   as a blade shivering in flesh, or as clicks?
6. **114.05-115.4, the direct hit and the shoulder cut-in.** Loud hit, then a hush with a close sizzle and a 0.13 s shut-off cry.
   Is the sizzle close enough, is the cry too clipped to read?
7. **119.0-120.3, "Her face: it burns".** The dragged breath (five shaking steps) and the two closed-mouth hums at 119.9. The hums are
   the sound most at risk of reading wrong: they must be pain, small and broken. If in doubt, cut them (one cue).
8. **122.05-129, the last act.** One sound in front each second, the rest x0.15 behind a 650 Hz low-pass. Clear, or thin? Is the
   background audible at all on a phone speaker?
9. **124.65-133.2, going under.** The whole mix sweeps down to 500 Hz by 128.9, then to 240 Hz by the black. Underwater, or just
   a dull patch that sounds like a fault?
10. **An escape, on the card (press + 4.2 s).** The held G chord at 9-13 dB over the bed, then four quick voiceless breaths meant as a
    shaky laugh. Release, or a jingle again? Does the laugh read as a laugh?

## Batch 17: no closed-mouth hums (the parent's ruling on listening-list item 7)

- **"It burns"**: the two closed-mouth hums (`ev_whimper`) are cut; the cue is no longer placed (the FX entry is replaced). Now, fitted
  to face20's mouth: b 0.22 a short voiced "ah-" of pain breaking off as her mouth opens (`ev_ah`, 0.16 s), b 0.36 the dragged breath,
  b 1.0 a sharp hiss in through clenched teeth as she sees her arm (`ev_teeth`; her teeth show there). The ruling's order was hiss,
  "ah-", breath; I put the hiss last because her lips are sealed until b 0.2 and her teeth only show from b 0.95.
- **Sweep of the film for closed-mouth / hum- or moan-like sounds of hers** (scene s, v41.04 clock):
  1. `ev_whimper`, 119.9: cut (above).
  2. Line voice, "hum" syllables (*RRGH*, *nngh-*, *nnngh-*): 22.42, 28.80, 36.45, 55.55, 60.25. Were a closed hum (formants 280 /
     900 Hz, pitch held, louder than a word). Now a strained grunt through shut teeth: pitch dropping by a quarter, twice the
     breath noise, a more open throat (430 / 1150 Hz), 30 % quieter. Effort.
  3. Line voice under the surface, "*mmh- mmhh-*" 129.97 and "*mm...*" 130.97: were the same hum. Now a shout held in: shout pitch
     (400-500 Hz falling), tremor, rough, through the underwater low-pass, with bubbles of air escaping at each.
  4. The held-breath strain bed (a quiet trembling throat hum while she holds her breath in the choke, 51.7-54): off under snd20.
  5. Not hums, listed for completeness: `cry` kind 1 (the old engine's "whimper": an open-mouth voiced cry falling 560 > 430 Hz,
     0.32 s; 11 uses, e.g. 48.7, 50.85, 91.2, 123.1) and kind 3 (effort, 14 uses): open mouth, drive face20's jaw, pain/effort; left.
     `tail` (a scream's tail) and `ev_ugh` (a retch): left. The "groan" cues marked "her" are the ring's muscle at her position
     (39 Hz), not her voice. The `walls` sound has a comment "a moan that sags": it is the chorus of shapes in the wall, not hers; left.
- 117-134 s re-measured: limiter-input peak -4.6 dBFS, 0 over, doubles 0. Gates: build OK; seek_test ps1 OK, detailed OK (ps1 again
  after the strain bed went off). Full film not re-probed after this batch.

## Batch 18: v41.06 probed; the last 30 s and the escape endings searched for faults

- **Full film on v41.06** (dev 19fac2a + this branch, ps1, 149.95 s, 228.4 real s; before this batch's three small changes):
  limiter-input peak 0.0 dBFS, 0 samples over 1.0; output peak -1.7 dBFS, never at full scale; sources 4280, most voices at once 30,
  708 cues, doubles 0, no silences. The four: landing -11.9, gulp -12.0, direct hit -12.3, deluge -12.7; the loudest other second
  -15.8 (the pound). Timeline: `docs/audio/r20/snd20_b18_timeline.txt`.
- **The cut-in off by default** (`snaptrap-cam19-eat`): EAT_T0 is -1, no `ev_cutcry` and no cut-in sizzle are in the cue list (the
  only `ev_sizzle` is the burn shot's), the hit's lift is back to 0.9 s.
- **Method for the tail** (new: the rendered film's samples, scene 119.5 to the end, and one escape of each kind): clicks = a
  sample-to-sample step over 0.04 of full scale and over 4x the local 20 ms level; level jumps = 50 ms windows over 10 dB apart;
  the level 200 ms either side of every cut; the cues within 0.12 s of every cut.
- **Found**
  1. Clicks: none, in the last 30 s or in either escape ending.
  2. Level at the 14 cuts from "Her face: it burns" to "Aftermath: wide": within 6 dB either side at every cut but one. The one:
     the cut to the bones (133.95) goes from -37 to -60 dBFS. It is the older engine's "silence beat": from the black (133.15) the
     mix is ducked to 1.5 % under a 240 Hz low-pass, so the output is at -74 .. -86 dBFS (digital silence) for 0.4 real s, one
     heartbeat thump at 133.47 (-24), then -50 .. -60 until the bones fade in over half a second. It is designed, and it is the
     "near silence" of the arc; but on a phone 1.3 s that near to nothing can read as the sound cutting out. NOT changed; it is
     the first thing I would have the user listen to.
  3. Jumps over 10 dB in 50 ms: 9, all onsets of single events: the creature's heartbeat under the surface (127.5, 129.0, 131.6:
     the loudest thing down there at -15 .. -18 peak, every 0.8 s, slowing), the thump in the black, the card. One was a fall: my
     teeth hiss in "it burns" stood 10 dB over its bed and dropped away. Turned down (x1.6 > x1.15).
  4. The GAME OVER card played four descending square-wave notes (220 / 174 / 146 / 110 Hz, the old arcade jingle, -22 .. -24 over a
     -35 bed) after everything before it had gone quiet and organic. Replaced under snd20, as the win was: one deep tone (55 Hz with
     its fifth) struck and left to die, a dull thump, and the thing below once, low. The card's second: -21.6, then the bed.
  5. Cues outlasting their shot: the burn shot's sizzle starts 0.16 s BEFORE its shot (the shot now begins at 119.05, my cue at
     T_EVS1 - BURN_X = 118.89) and ends with it; the wall groan (1.5 s) runs across "The walls close in" and "The ring hits" on
     purpose; lines run across cuts as speech does. Nothing else found hanging over a cut.
  6. Escape endings (escaped at 15.0, clawed at 20.5): no clicks, no silences, limiter-input peak -1.3 / -2.7 dBFS. The only jumps
     are the roar 1.15 s after the escape (-31 > -14) and the win on the card. The probe reported a doubled "rip" in the clawed
     ending: false, it compared the film's own rip 1.6 s earlier (scene 19.5) with the escape's (logged at scene 0); the probe's
     test now needs both the scene and the real time to be close. In the game the escape's rip is now skipped if the film's own
     rip sounded within the last 0.3 s.
- Gates after the changes: build OK; seek_test ps1 OK, detailed OK; 117-124 s and the clawed ending re-measured, doubles 0,
  limiter-input peak -3.9 / -4.0 dBFS. The full film not re-probed after the three small changes.

## Batch 19: a floor under the black; the burn sizzle's start checked

- **The black** (133.15 to the bones' fade-in): `g_floor` from T_BLACK - 0.25, past the duck on the late bus as the heartbeat
  thump is: the creature's gut far off (noise under 240 Hz, a 62 > 55 Hz tone; nothing a phone speaker cannot carry is relied
  on). Output through the 1.3 s: -46 .. -53 dBFS (was -74 .. -86, then -50 .. -60); the thump at 133.45 unchanged (-25).
- **The burn sizzle**: now placed on the shot's own first frame (the shot name is read forward from T_EVS1 - BURN_X). It finds the
  shot AT T_EVS1 - BURN_X (118.89): the 0.16 s lead I reported in batch 18 was my listing's fault (its scan began at 119.05), not
  the cue's. Nothing moved; the code now follows the shot if it ever does.
- **Full film** (v41.06 + this branch, ps1, 149.95 s): limiter-input peak -0.4 dBFS, 0 samples over 1.0; output peak -1.9 dBFS,
  never at full scale; sources 4286, most voices at once 29, 709 cues, doubles 0, no silences. The four: gulp -11.4, landing
  -12.0, direct hit -12.8, deluge -13.4; loudest other second -16.2. Timeline: `docs/audio/r20/snd20_b19_timeline.txt`.
- Gates: build OK; seek_test ps1 OK, detailed OK.

### E4 again (the win against the card), measured at 50 ms

Already done in batch 14 (the cue is `cardT() - escapeAt`, the same `cardT()` the card's own show test uses). Now measured on the
rendered samples: escaped (press 15.0, card 19.2): -28 .. -30 dBFS up to 30 ms before the card, -18 at +10 ms, -14 at +50 ms, held
at -14 .. -17 for the next half second. Clawed (press 20.5, card 24.7): -29 before, -23 at 0 ms, -15 at +40 ms, -13 held. The
1.8 s lateness qa20 heard was the old sound's 0.9 s swell; it is not in this build.

### Pool beat lengthened by ev19 (EVB_X 17, not in dev yet)

Her three late breaths in the beat were literal beat seconds (15.27, 15.62, 15.97); they are now EVB.look + 0.55, EVB.haul and
EVB.haul + 0.35 (the same times today; they move with the beat). The earlier literal ones (0.82 .. 10.77) lie before the change at
13.86. Nothing of mine after the beat is on a literal film time: the everter sequence's cues are on T_EVS0 / T_EVS1, the rest on
named anchors. seek_test ps1 OK, detailed OK; 95-100 s: doubles 0.
