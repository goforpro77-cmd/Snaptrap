# r20 insert-clock audit (fix18), dev v40.92, both beats on (the default)

With both beats on, the inserts run from **76.48 to 112.98 s** (evbeat 16.5 s, then evseq 20 s). Values after them are shifted through the PACE map:
T_CLENCH 114.75, T_FLOOD 117.35, T_RISE 118.95, T_STILL 124.45, T_BLACK 125.85, T_BONES 126.65, T_END 140.25.

**How it was done:**
1. Every `T_X ± n` and `tsto(T_X, d)` in src/*.js was extracted with its file and line (1862 expressions, 73 constants). Every `sm/win(a, b, …)` whose ends name a T_ constant was also extracted (559).
2. Each was evaluated in the live page at default settings.
3. These were flagged:
   - (A) a pre-insert anchor that lands in or after the insert;
   - (B) a post-insert anchor that lands before it;
   - (C) a ramp whose two ends sit on opposite sides of the insert.
4. Literal times of 60 s or more, and wall-clock reads, were grepped as well.
5. Lines that already go through evT/evW/evK/evI are marked OK.

## B. `tsto(T_CLENCH, -d)` jumps back across the insert (the worst class)
The stomach clock spends about 1e-6 s in each insert, and only EVB_LEAD = 1.77 scene seconds separate the insert's end from T_CLENCH. So **any negative tsto offset from T_CLENCH maps to before the insert**:
- tsto(T_CLENCH, -0.1) = 75.76
- tsto(T_CLENCH, -0.5) = 69.36
- tsto(T_CLENCH, -1.1) = 68.59

| file:line | expr | lands at | was meant | status |
|---|---|---|---|---|
| src/03_audio.js:7 | `sm(tsto(T_CLENCH, -0.5), tsto(T_CLENCH, 1), t)`: the beast's heartbeat bpm ramp | 69.36 -> 116.92 | 113.6 -> 116.9 | **BUG (snd20)**: the +8 bpm ramp takes 47 s, not 3 s, and the heart races through both beats |
| src/17_game.js:195 | `[tsto(T_CLENCH, -1.1), "slither", 1]`: a sound cue | 68.59 | about 113.0 | **BUG (snd20)**: the slither plays 45 s early, during the sprays |
| src/11c_face.js:209 | `[tsto(T_CLENCH, -0.35), "breaking", 0.4, 0.7, {jaw, eyeY}]`: a face key | 69.55 | about 114.4 | **BUG (end20/face20)**: her "breaking" face fires at 69.55, before the beats, and not before the clench |
| src/10_pose.js:1194 | `sm(evK(tsto(T_CLENCH, -0.35)), evK(…), evW(t))` | | | OK (on ev clocks) |
| src/12a3_sto_rings.js:41 | `sm(evK(tsto(T_CLENCH, -0.4)), evK(…), evW(t))` | | | OK |
| src/12c_tentacles.js:422, 423, 442 | `evK(tsto(T_CLENCH, -0.2 / -0.1))` | | | OK |

Fix pattern: `T_CLENCH - d * k`, a scene-seconds offset (it stays after the insert while d·k < 1.77), or the evK/evW form used in 10_pose:1194.

## C. Ramps whose two ends straddle the insert (they now run 36.5 s slower, or stay half-done through the beats)
| file:line | ramp | ends | note |
|---|---|---|---|
| src/03_audio.js:7 | see B | 69.36 / 116.92 | snd20 |
| src/12dz_sprayers.js:76 | `0.08 * sm(T_SPRAY, T_RISE, t)` (her coat's acid film) | 69.55 / 118.95 | creeps over 49 s, not 12.5 s: wear20 / end20 |
| src/17_game.js:430 | `ramp = sm(T_SPLASH, tsto(T_STILL, -0.4), t)` (the stomach mix, the audio "inside" ramp) | 63.05 / 121.28 | about 40 % of the way through both beats: snd20 |
| src/12d1_gut_look.js:108 | `win(tsto(T_STAB, 0.9), T_CLENCH + 0.2, 0.9, 0.8)` (a look window) | 67.56 / 114.95 | held on through both beats: probably intended; end20 to check |

## A. Pre-insert anchors that land at the insert
| file:line | expr | value | note |
|---|---|---|---|
| src/14_camera.js:392, 407 | `sm(T_SPRAY + 5.5, T_SPRAY + 6.9, t)` | 75.05 -> 76.45 | finishes 0.03 s before the insert; k = 1 through both beats. Check that this lens is not still in use there (cam19/end20) |

## D. Windows that stay open through the insert (pre-insert start, post-insert end; on/off or key tables)
These are not stretched ramps, but whatever they drive is on for the full 36.5 s of the beats. Owners should confirm each one is meant to be.
- **12dz_sprayers.js**:
  - 28, 32, 38: the heads' `out: [T_SPRAY - x, T_SUB - y]`, out through both beats;
  - 33, 39: gush lists;
  - 98: nozzle wake times;
  - 109, 119: cue filters;
  - 997, 1080: the pass's on window;
  - 1087: `free = (1 - sm(T_CLENCH - 0.7, …)) * sm(T_SPRAY - 0.5, T_SPRAY, t)`;
  - 1091: `watch`, on through the beats;
  - 1102: the cycle `ph = (t - T_SPRAY) / 1.35`, which keeps cycling.
- **11c_face.js:253, 277**: key tables that mix pre- and post-insert times. :209's 69.55 is now out of order among them, after T_STAB: check the face interpolation (face20).
- **11d_wear.js:16-26**: wear key tables. Each segment from T_STAB/T_POUND to T_CLENCH/T_FLOOD now ramps over about 48 s (wear20).
- **11d_wear.js:197**, 11a_char_physics.js:96, 12d1_gut_look.js:149 and 171, 12d2_bold_sto.js:153 and 156, 16d_bold_her.js:24, 07e_sto_victims.js:157 and 162: in-stomach on/off windows (fine).
- **12a_gut_anim.js:791, 794, 1217**:
  - 794: `bw = sm(T_FALL, T_SPLASH) * (1 - sm(T_CLENCH - 1.6, T_CLENCH - 0.6))`, sto19's rolling bands, on through the beats (sto19);
  - 1217: bubbles `t > T_CLENCH`, OK.
- **16b_vhs80.js:42, 45, 49** and 16c_dread.js:14: event lists (discrete, fine).
- **17_game.js:179, 195, 203, 220**: audio cue lists (discrete). Only 195's `tsto(T_CLENCH, -1.1)` is wrong (B).
- **17_game.js:365**: camera kicks list; 438, 439: mix envelopes.
  - 439: `sm(tsto(T_RISE, -0.2), T_STILL)` is fine;
  - 430: see C.
- **03_audio.js:51**: `t >= T_SPLASH && t < T_BLACK && STOWAVE`, the stomach-wave sound driven by stoWave(t), on through the beats: snd20 to check that stoWave is quiet in the inserts.

## E. Ages from a pre-insert anchor
- 12dz_sprayers.js:1102: `(t - T_SPRAY) / 1.35` cycles on through the beats. The rest are pre-insert only (10_pose.js:485, 553, 1160; 12a_gut_anim.js:1128; 13_vines.js:405).

## F. Literal times
None in code: every literal of 60 or more is in a comment, or is an audio frequency or a hash constant (03_audio.js:185, 197, 204, 390; 10_pose.js:635; 15_post.js:137).

## G. Wall-clock reads
- performance.now: profiling only (06, 11b, 12b, 12c, 12dz, 12e), free-camera drag timers (14_camera.js:936-1060), the x-ray UI fade (15b_xray.js:168, 175), and the frame loop and quality timer (17_game.js:3, 243, 282, 496).
- The audio scheduler's `ctx.currentTime` (03_audio.js:123, 433): snd20 should check that cues scheduled ahead are re-anchored after a seek or a pause.
- None of these drives film time.
