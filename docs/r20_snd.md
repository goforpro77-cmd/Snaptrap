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
