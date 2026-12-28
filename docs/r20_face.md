# Round 20: her face (face20)

Audit of v40.90 (dev `3126c36`), both beats on. Method: the whole film played continuously at its own speed through the film lens
(`tools/face_clip.js`, 15 frames per film second, 960x540), with FACE, the shot name, the subtitle and her head's place on screen logged
per frame; `tools/face_clip_sheet.py stats` gives the per-shot numbers (`docs/img/r20/face/audit_stats_ps1.txt`), `sheet` / `clip` / `ab`
the stills and clips. "read" = her head is at least 12 px in radius, on screen and turned to the lens. Times are film seconds.

Stills: `docs/img/r20/face/audit_evs_ps1.jpg` (the everter sequence, film frame over face crop), `audit_evs_frames_ps1.jpg` (97.3, 97.9,
105, 106, 107, 111 s), `audit_frozen_pool_ps1.jpg` (rows: 55-62 s, 71-74.5 s, 81-93 s).

## Ranked issues (worst first)

| # | where | what is wrong | evidence |
|---|---|---|---|
| 1 | 104.1-107.4 "The second one (close)": the everter's mouth 5 cm off her face | The most important face in the film is a frozen gape. Terror with the jaw hung open and the lids pinned wide for 3.3 s: no disgust at all (there is no disgust expression in the face system: herPinned's `disgust` turns her head and sets P.squint / P.mouth, which the face never reads). She looks straight past it at the lens. | jaw 0.76-0.93, lid 0-0.01, squint <= 0.04, nose <= 0.30, the largest change between frames 0.04; gaze mean (-0.12, 0.0) |
| 2 | 97.0-98.4 "Her face: it unrolls at her" | The reaction shot shows no face: her own raised forearm is across the lens for the whole shot (both models). The expression under it is a generic alarm -> terror. | `audit_evs_frames_ps1.jpg`, first two frames |
| 3 | 93-113 the whole everter sequence | Not one blink in 20 s, and no flinch-blink on the feint (9.7), the two spews (15.0, 16.3) or the deluge (17.4). Eyes wander on a random lattice instead of holding on A's mouth, snapping to B when it comes out of the wall on her right, and back. | blinks 0 in every shot 97-113; darts are the idle lattice |
| 4 | 81.2-92.9 the pool creature ("Her face: it is in here with her", "It comes for her", "A breath", "The stomach turns on her") | No blinks in 12 s. "A breath" is the same wide gape as the fright before it (jaw 0.70-0.86): no spent, heaving exhaustion after the cut. Eyes do not track the head as it comes. | blinks 0; jaw / lid ranges in the stats |
| 5 | 54.9-61.8 "From below: the bulbs" .. "She might get out (her face)", "Sliding out (her face)" | Seven seconds of one held face: teeth gritted, eyes up, nothing moving. Two of these are face shots. | jaw 0-0.04, squint 1.0, lid 0.47-0.58, gaze y 0.86-0.96, ears 0.68 flat, 0 blinks, 0 darts, largest step 0.10 |
| 6 | 71.0-74.5 "It toys with her", "Her face: it is choosing", "Her face, under it" | One expression held through three shots while a tentacle weaves in front of her face; her eyes never follow it (0 darts), and the first gush (72.7) gets no flinch. | jaw 0.41-0.63, lid 0.35-0.55, gaze fixed (-0.03, -0.29) |
| 7 | 62-126 the stomach as a whole | No exhaustion arc. Her face at 115-121 has the same energy as at 64: brows, lids and jaw never tire, the blinks never slow, the breath never gets heavier. | compare "Pounding" 64 s with "Spat back" 118 s in the stats |
| 8 | everywhere in the gut | Ears are dead. `earsBack` sits at 1.0 for nearly all of 62-118 s and the twitch is multiplied by (1 - earsBack), so they never move; they never swivel toward a hiss, a slither or a squelch before she looks. A serval's ears lead her eyes. | earsB (1, 1) in most stomach shots |
| 9 | every wordless sound she makes | Her mouth follows the subtitled lines only. The cries, gasps, groans and sobs in the cue list ("cry" 0-3, "gasp", "groan", the gut-sound's g_gasp / g_catch) do not move her mouth: e.g. the gasp at EVS.face + 0.1 and at EVS.brush + 0.4, the cry on every stomach heave. | 17_game CUES with "her"; 11c reads BARKS only |
| 10 | 45.7-48.2, 62.8, 118.3 | Pops: a whole-face change inside one frame at "The choke (her face)" (45.78), "It lets her go" (62.76), "Dragged away" (48.16), "Spat back" (118.31). | pop 1.00 @ 45.78, 0.93 @ 62.76, 0.83 @ 48.16, 0.73 @ 118.31 (at 15 fps; to be re-measured at 60) |
| 11 | PS1 head | The painted face cannot show disgust or a hard squint with open eyes: mouth tiles are rest / frown / A / O / U / E / scream / snarl / clench, and there is no nose-wrinkle. Gaze tiles switch at +-0.33, so small darts are invisible. At film resolution her face is about 20 px across: only big shapes read (eye whites, the mouth's dark, the ears). | 08e p1FaceUpdate |
| 12 | 107.4-113 "It spews by her", "The roof lets go" | Under the spray her face is behind her arms (right), but before each gout there is no anticipation (eyes going to the head that swells) and after it no settle. | strain keys only |
| 13 | 118.9-121.3 "The acid rises", "At the surface (her face)" | Held squint 1.0 with lids 0.52-0.61: frozen again in a face shot. | stats |
| 14 | hair and braids | To do: braid / lock across her face in "The second one (close)"; stiffness in the pinned pose. Body-side physics is lab18's; the braid geometry is mine. | `audit_evs_frames_ps1.jpg` 105-107 |
| 15 | outside the allowed set | The main line has a grin at the slash ("defiant", mouthSmile 0.55 at "HA!") and the two escape branches end on relief, a laugh and a wry smile. The brief allows fear, horror, disgust, effort, pain and exhaustion only. I will take the grin out behind the toggle; the branch endings need a decision from the parent (exhausted relief with no smile is my proposal). | EXPR defiant / grimRelief / softRelief / laughing / wry |

## Plan (behind `snaptrap-face20`, default on, off = pixel-identical)

1. A threat-driven layer on top of the keyed track: gaze (saccades to the nearest threat, with glances away and back), lids and pupils,
   flinch-blinks on spews and impacts, a jaw that works with effort and with every sound she makes, ears that lead (swivel, then flatten).
2. Disgust as its own expression (nose wrinkled, upper lip lifted off the teeth on one side, mouth shut tight and pulled down, one eye
   narrower, head already turned by herPinned, eyes dragged back to it), with a PS1 mouth tile and eye tile to carry it.
3. The two everter reaction shots, driven by acid18's pin fields (disgust, flinch, hit) and windows (evSeqW, T_EVS0, T_EVS1).
4. Exhaustion that grows from the splash to the end.
5. The frozen stretches (5, 6, 13), the pops (10), the sounds (9).

## Batch 1 (the pool creature and the everter sequence): what changed

Toggle `snaptrap-face20` (Run setup > Her; default on; off = the face as it was, still_ab 0.000 %).

- **A threat-driven layer** in `11c_face.js` (`face20`), over the keyed track, pure in scene time:
  - *Gaze*: her eyes hold the real mouth of what is at her (A, then B when it comes out of the wall, then the roof head; the pool creature's
    head; in the spray section the spewer about to fire), in held fixations with 50 ms saccades, a few glances away and back.
  - *Flinch-blinks* on every spew that lands (SPR_HITS), every feint, the lunge, the wall at her back, the brush, the two spews and the
    deluge: lids slam, the face winces, then the eyes come back wider and settle. Before a spew she watches it swell (anticipation).
    A new threat (B out of the wall, the roof groaning) flies her eyes open with no blink.
  - *Blinks* ride about a third of the saccades (the sequence had none in 20 s).
  - *Ears*: half back and working while she watches, one pricks toward each wet sound (squelch, hiss, slither, creak) before the other,
    both slam flat on a fright, in disgust and under the spray. A prick now lifts that ear off flat.
  - *Voice*: every cry, whimper, scream, sob, gasp and groan in the cue list shapes her mouth for as long as it sounds.
- **Disgust** (new `EXPR.disgust`): nose wrinkled, upper lip lifted off gum and teeth on one side, the mouth dragged wide and down, both
  eyes screwed shut; when she has to look, the far eye flies open on it and shuts again; two gags she clamps down on; it starts a beat
  before herPinned turns her head and lingers 1.5 s after B draws off. Before it, as B comes: `horrorWatch` (eyes pinned on it, mouth
  dragged wide). Under the spray: `sprayed` (everything shut, lips sealed). After the cut and after B: `heaving` (exhaustion).
  Driven by acid18's clock and fields: T_EVS0 / T_EVS1, EVS.*, the pin's `hit`, the same windows as its `disgust` and `flinch`.
- **PS1 head** (`08e`): two new mouth tiles, `disgust` (the lopsided bared grimace) and `sealed`, mirrored to the side she sneers on.
- Hooks outside my files (all gated by FACE20): the toggle const in `01_core`; its row in `17z_setup`; two tile names in `08d` P1_MOUTHS;
  `12dz` evsShots "Her face: it unrolls at her" uses `f20UnrollLens` (a higher lens, her forearm was across the stock one).

Clips (before over after, film frame beside the face crop, at the film's own speed): `docs/img/r20/face/b1_everters_ps1.mp4`,
`b1_everters_detailed.mp4` (96.9-113.2 s), `b1_pool_ps1.mp4`, `b1_pool_detailed.mp4` (81.1-93 s). Stills: `b1_second_one_ps1.jpg`,
`b1_second_one_detailed.jpg` (104.2-107.3 s).

Numbers, PS1 (before -> after): "The second one (close)" lids 0-0.01 -> 0-1, nose <= 0.30 -> 0.26-1, eyes shut 0 % -> 78 % of the shot with
6 looks, gaze mean (-0.12, 0.0) -> (-0.81, 0.43) (on B); blinks in 97-113 s: 0 -> 9; ears moving in every shot.
Gates: seek_test ps1 OK, detailed OK; still_ab (toggle off vs dev) 0.000 % at 25.9 60 72.3 81.8 90 97.6 103 106 110 115.7 121 (ps1) and
at 25.9 72.3 81.8 97.6 106 110 118.2 (detailed). (9.4 s differs 0.02 % between two runs of the dev build itself: not this change.)

Still wrong after batch 1:
- "Her face: it unrolls at her": the new lens shows her face for the first half of the shot; from 97.7 s her warding forearms cross her face
  from every front angle (lab18's ward / push targets in herPinned sit at face height). Needs her hands kept under her chin until the cut
  at EVS.come + 0.2, or a different staging of the shot.
- At film size on PS1, in "The second one (close)" her head is turned three-quarters away (the pin's disgust turn), so the mouth is nearly
  edge-on; the eyes and the ears carry it. A lens a little further round to her face side would show the grimace.
- Items 5-10, 13-15 of the list (frozen stretches, exhaustion arc, pops, tile chatter) are the next batches.

## Batch 2 (her lines, exhaustion, the frozen stretches, pops, tile flicker): what changed

Rulings from the parent applied: the escape endings keep relief, the laugh and the wry smile; the grin at the slash is now a fierce
bared-teeth snarl (no smile); she never shows pleasure at what the creature does to her.

- **Her lines for the two beats** (`f20Lines`, 11c; subtitles and mouth shapes like every other line; on the insert clocks):
  pool beat: EVB.seen + 0.15 "…something's in here with me—", EVB.come + 0.35 "Stay back— stay BACK—", EVB.cut - 0.08 "BACK—!",
  EVB.breath + 0.1 "*hhah—* …it bleeds…"; everters: EVS.face + 0.45 "…what IS that—", EVS.come + 0.3 "No— get back— BACK—",
  EVS.bIn + 0.55 "…there's another one—", EVS.brush - 0.4 "Get it AWAY— get it AWAY—", EVS.bOut + 0.45 "…oh god…",
  EVS.deluge + 0.3 "*aagh—* It BURNS—". "What— it's wet— it's RISING—" becomes "It's rising— it's RISING—".
- **Exhaustion** (`f20Tired`: a little by the end of the gullet, growing from the splash to going under): between frights her lids hang,
  her brows sag, her jaw hangs and the breath is slower and deeper, her eyes move less, her ears droop off flat, and her blinks get more
  frequent and longer (0.1 s early, 0.4 s by the end). A threat in front of her still pins her eyes wide.
- **Frozen stretches**: the cardia's exit (57.1-62.9: air dragged between clenches with a look down, a flinch on each clench and on the slam
  that ends her haul, then her eyes fly open; sliding out: eyes up the tube, one look down, a blink each way); the spewers choosing
  (71-76: wide-eyed dread held on the mouth that is about to fire, flinches, everything shut when a gout takes her in the face); the acid
  rising (T_FLOOD .. T_RISE + 0.6: eyes on the surface and the spewers, the burn in surges).
- **Pops**: no key of the track moves the whole face in under 0.12 s (the fastest were 0.06-0.1 s), flinch onsets are lids-first then face
  (0.12 s), two overlapping voice sounds share the mouth instead of switching, the disgust's eye-side no longer mirrors for two frames at a
  cut (107.41), the hand-back at 114.0 eases. Half the face tremble.
- **PS1 tile flicker** (`08e`): every tile threshold has a hold, and a tile stays at least 0.07 s (lids shutting / opening excepted).
- Hooks outside my files: one line at the end of `12dz` (`if (FACE20) f20Lines();`). `tools/face_clip.js` now also logs the PS1 tiles.

Numbers (PS1, 24-127 s, played at 60 fps; before = toggle off): frames where the face jumps (sum of 10 channels > 1.0 in one frame, away
from cuts) 29 -> 9, worst 2.14 -> 1.14; eye tiles shown for 3 frames or less 171 -> 36 (what is left is lids passing through half-shut in a
blink), mouth tiles 115 -> 0.
Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev (v40.97, its toggle off too) 0.000 % at 25.9 46 57.5 60.2 61.5 72.3 81.8
86 90 97.6 103 106 110 114.05 115.7 119.5 121.5 123 (ps1) and 25.9 46 60.2 72.3 81.8 90 97.6 106 110 114.05 118.2 121.5 (detailed).
(12.4 / 12.6 s differ by the impact shake's frame offset only: the picture is the same, shifted 6 px; a timing of the shake, not the face.)
Clips: `b2_toying_ps1.mp4` (70.9-76.4, before over after), `b2_ending_ps1.mp4` (113-124.2), `b2_lines_ps1.mp4` (81-113, after, with the
subtitles in the read-out), stills `b2_toying_ps1.jpg`, `b2_ending_ps1.jpg`. Detailed model: `b2_ending_detailed.mp4` (117.5-123.4, before over after).

Still wrong after batch 2:
- "She might get out (her face)" and "Sliding out (her face)" (59.9-62.0) are not face shots on screen: the lens looks down the tube onto
  the crown of her head, her face is a sliver under her fringe (both models). What her face does there cannot be seen. Needs the lens in
  front of and below her face (cam / sph: the shots are in 14_camera, STORY_NEW).
- "The acid rises (cross-section)" and "At the surface (her face)" (118.9-121.3): her head is seen from behind or fills the frame; only
  "The surface closes (from above)" (121.4) shows her face.
- At film size on PS1 a face is about 20 px: brows and small mouth changes do not read; eye tile, mouth tile and ears carry everything.
- The lines are subtitles and mouth shapes; they have no voiced cue of their own yet (snd20).
- Hair and braids: not audited yet.

## Batch 3 ("Her face: it unrolls at her": the lens), on dev v40.98

qa19 on v40.97: the shot showed the back of her head on both models. Measured (her head's world forward against the lens and against the
everter's mouth, per frame): through the first 1.05 s of the 1.4 s shot she is at the wall with her back to the everter, her face a hand
from the flesh (the wall is 0.1 m along her face's line); the pin then turns her head to it in about 0.15 s. No lens inside the chamber
can see her face before the turn: the stock lens and round 20's first one were both pushed round behind her head (with the toggle off
the shot is a black frame, then the inside of her own shoulder).

- The lens is now an X-ray lens out beyond the wall, on the line of her face (her head's own forward, followed slowly), a little to the
  side away from the everter; the near wall is cut away in a flat section just in front of her face (`f20UnrollXr`, `f20UnrollCut` in 11c,
  the same kind of cut as "Her face, under it"). Her face is square to the lens (0.68-0.86) for the first 1.05 s; then she spins to the
  everter and the shot ends on the back of her head for its last 0.35 s, the everter coming in over her.
- From the first sound of it to the second everter her eyes are wide and fixed on it (they were the squint of the key under it).
- Hook: the shot's line in `12dz` evsShots (under FACE20 and the X-ray it pushes the lens and the cut; otherwise the stock line).

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev v40.98 (its toggle off) 0.000 % at 17 times (ps1) and 9 (detailed),
including 100.3 / 100.9 / 101.5 in this shot. (Its clips are replaced by batch 4's.)

Still wrong: her head snaps about 150 degrees in 0.15 s at about EVS.face + 1.05 (the pin's head yaw crossing over as her body turns:
10b herPinned, lab18's). The last 0.35 s of the shot is the back of her head: a lens cannot follow that snap; if the turn were eased over
0.5 s and started at EVS.face + 0.5, a second lens (or a cut on the turn) could keep her face. I tried a second shot for the turn; the
edit did not take it, and it is acid18's shot list, so I left it out.

## Batch 4 (two faults in batch 3, qa19 #46 and #38, on dev v41.00)

- **#46, "The everter unrolls (close)" was 1 s short.** Cause: a shot that carries an X-ray cut in slot 4 gets the edit's X-ray hold
  (14_camera: up to 1 s more at either end, taken from its neighbours), so my reaction shot started 1 s early and ended 1 s late. The cut
  now rides in slot 5, which the hold does not see. Hooks: 15b xrayFrame reads slot 5 when slot 4 is empty; 14_camera's "no grab push
  for an X-ray lens" test reads it too. Insert check (the whole film played with the toggle on and off, every shot's name and start
  compared): 103 shots both ways, the same end (147.55 s), every start equal; five shots between 7.2 and 10.5 s read one sampling step
  (0.025 s) apart and re-align, the same with any two runs.
- **#38, the lens swung round after her and through her head.** The lens no longer follows her at all. Lens 1 (X-ray, beyond the wall)
  keeps the line her face had when the shot began. When her face has come round to the everter (her forward against the bearing of its
  head: no memory, so a seek lands on the same lens) the shot cuts to lens 2, fixed inside the chamber over the everter's shoulder,
  looking back at her face. Minimum distance 0.6 m for both; measured 0.98 m at the nearest (both models). cam19's 0.25 s ease on this
  shot is dropped while my lens is in use (it is what dragged the lens through her head across the cut).
  Her face to the lens: 0.71-0.85 before the turn, two frames of her turning (0.35, -0.19), then 0.73-0.92 to the shot's end.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev v41.00 (its toggle off) 0.000 % at 12 times (ps1) and 6 (detailed).
Clips: `b4_unroll_ps1.mp4` (toggle off over on), `b4_unroll_detailed.mp4`; stills `b4_unroll_ps1.jpg`, `b4_unroll_detailed.jpg`.
Still wrong: lens 2 looks at her against the dark far wall, so her face is dimmer there than in lens 1. When lab18's slower turn lands,
the cut will fall where her face passes the everter's bearing by 0.2 (about the middle of the turn); to be looked at again then.

## Batch 5 (on dev v41.02): the reaction lens's fill; disgust beside B's mouth

- **Re-check of the two-lens reaction shot on v41.02** (with end20's blending and cam19's changes): unchanged. Lens 1 holds, hard cut at her
  turn, lens 2 at 1.08-1.12 m, her face 0.84-0.87 to it. No swing.
- **Fill on her in lens 2.** While lens 2 is on screen (cut to cut, so nothing fades or flashes) her hemisphere fill is raised most of the way
  back (F20.fill 0.8) and her key by half; the walls are untouched (their fill is compensated as before). Hook: two terms in 12d1 gutLookFrame.
- **"The second one (close)"** (cam19's orbit now shows her face beside B's mouth). Was: one eye shut, the other a slit, for the whole shot;
  mouth wandering between tiles. Now: both eyes screwed shut as it touches her; twice they snap wide open on it (brush+0.6 and +1.5, 0.3 s
  each, pinprick pupils, brows up) and screw shut again; between her words and the two gags her lips are pressed shut (the sealed and
  disgust mouths); her head is drawn back and further off it, with a fresh wrench at contact and after the first look (a small turn added
  on top of lab18's, in faceStep). No blink inside a snap.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev v41.02 0.000 % at 11 times (ps1) and 4 (detailed).
Clips: `b5_second_ps1.mp4` (before over after), `b5_second_detailed.mp4`, `b5_unroll_fill_ps1.mp4`; still `b5_second_ps1.jpg`.
Still wrong: on the detailed model the pressed lips are weak (her jaw hangs between the gags); the insert check was not re-run for this
batch (no shot was touched).

## Batch 6 (dev v41.02): her face under the direct hit and the deluge

Timed on 12dzs `spew21Impacts()` (A 113.05-114.35, B 114.58-115.38 at 0.4, the roof 115.58-117.48; a fallback on the EVS table if it is off).
For each: a cry as it lands (mouth wide, eyes shut hard), cut off after 0.2 s as it runs over her face; while it runs, everything shut and her
lips sealed (the sealed mouth on PS1), no widening for the next fright, and a groan or gasp cue that falls inside it stays behind her teeth; when
it stops she drags one breath in with her eyes still shut. Her own line ("*aagh-* It BURNS-") wins over the seal.
PS1 tiles, before: scream / A / frown / snarl wandering, eyes half open at 113.75-114.25 and 114.9-115.35 under the flow.
After: scream 113.1, sealed 113.3-114.4, breath 114.55, scream 115.45, her line, sealed 116.35-117.55, breath 117.65; eyes shut throughout the flows.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev v41.02 0.000 % at 9 times (ps1) and 3 (detailed).
Clips: `b6_spew_ps1.mp4` (before over after), `b6_spew_detailed.mp4`; still `b6_spew_ps1.jpg`.
**Not visible on screen:** neither shot shows her face. "It spews by her" (112.3-114.75) is a wide with her head 26 px across and the stream
across it; "The roof lets go" (114.75-117.9) looks down on the crown of her curled head. The performance is there for any lens that can see it.

## Batch 7 (dev v41.02): "The last camp (her face)"

She held one face (eyes open, centred, mouth at rest, two blinks) for the whole 1.5 s close-up. Four keys now (only when the camp insert is
on): eyes down on the bones as the shot opens, across to the pack, a look round the clearing with her ears up, back down with her mouth set
into the double take that follows. Unease only. PS1 eye tiles: down 5.75, (two blinks), down 6.4, side 6.5, centre, other side 6.75-7.05,
blink, down + frown 7.2, wide 7.4.
Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev v41.02 0.000 % at 8 times (ps1), 2 (detailed).
Clips: `b7_camp_ps1.mp4` (before over after), `b7_camp_detailed.mp4`.
Still wrong: two blinks close together at 6.0 and 6.25 (the old blink list) make the first half second read as fluttering; her head does not
move with her eyes (open21's body).

## Hair and braids audit (dev v41.02 + batch 7; measured, PS1 set, whole film at 60 fps)

Measured from the braids' bone chains (`tools/face_clip.js` now logs them as `br`), not from pictures: in most shots the braids are behind
her or under the hat and pack, and my two attempts at frame strips were too tight to judge. So this is a list of what the numbers say, for
whoever owns the swing (11a `secChain`, lab18); the plait's shape and colour (08eb, mine) were not changed.

1. **The braids fold back on themselves.** A bend of more than 120 degrees between two successive 6.6 cm links (a zigzag, not a curve) is
   present in 29 % of all frames: 39 % of the opening, 35 % of the fight, 37 % of the swallow, 54 % of the everter sequence (97-119 s),
   4 % after it. Worst shots by frames: "Dragged down (one take)", "The everter unrolls (close)", "The stomach turns on her", "It comes
   at her", "The roof lets go", "The slash". In the camp close-up the left braid's last three links zigzag while she stands still
   (it is lying on the pack: the push-out seems to fold the tip). Likely cause: the proxy / pack push-out acting per bone with nothing
   keeping the chain straight (the links' stiffness is 0.01-0.03 at the tip).
2. **Pops** (the tip jumps more than 3 cm in one frame against its own motion, relative to her head, inside one shot): 473 frames. Worst:
   32.50 and 32.62 "Shoved on (cutaway)" 28 and 19 cm; 25.36, 25.55 "Dragged down (one take)" 28 and 22 cm; 23.87 same shot 22 cm;
   26.16 "Stuck in the throat (her face)" 16 cm; 29.15 "From below: her legs kick" 15 cm; 12.86 "Trip" 15 cm; 14.21 "The slash" 14 cm;
   7.66 "Her face: what's that?" 13 cm; 61.66 "From below: the bulbs" 12 cm.
3. **Chatter** (the tip reversing direction six or more times in a second: the banned jitter if it shows): seconds 14-17 (40 reversals
   in second 16, "It comes for her (her face)" / "The feint (side)"), 20-23, 32, 50, 125-129 ("At the surface (her face)").
4. Not measured: the braids passing through her trunk (the tool's trunk bones were not found, the test was void); her head hair and
   fringe (no bones to read; they are rigid with the head, so they neither pop nor swing, and they do not react to the acid or the wet).
5. Seen, not measured: in every frame I looked at for the face work the fringe and the hat hide her brows on PS1, which is why the eyes
   and mouth carry the whole performance there.

## Batch 8 (dev v41.03+): "Her face: it burns", an added shot after the deluge

- **Added time, 1.4 s** (`snaptrap-burn`, default on, needs snaptrap-face20; a row in the settings). The everter sequence is 1.4 s longer
  (EVS_X = 20 + BURN_X; the evseq row of FILM_INSERTS carries it). Everything in the sequence that was keyed from its end is now keyed from
  EVS_E = EVS_X - BURN_X (12dz, 7 places), so the sequence itself ends exactly where it did and the new shot comes after it.
  Insert check (burn on vs off, whole film): 105 shots vs 104, the one new shot 117.88-119.28, every other shot the same length, later
  shots 1.4 s later, the film ends 148.95 vs 147.55.
- **Lens**: one fixed lens on the line her face has when the shot begins, 32 degrees to her left-arm side, 0.82 m (never under 0.7 m; measured
  0.72-0.80), a little under eye height, aimed at her face; an X-ray section if the wall is in the way; the soft fill of the reaction shot.
- **Face**: sealed and screwed shut as the shot opens; one dragged breath (0.22-0.78 s); her eyes open at 0.75 s (pain and horror, pinprick
  pupils, brows drawn up); at 0.95 s they go down to her own left forearm and stay. No stock blink across the opening.
  PS1 tiles: closed + sealed 117.9, breath 118.3, open 118.65, wide 118.75, down 118.85 to the cut.
- **Not good yet (seen in both models' frames):** her body here is the stock pose under the sequence (she is beating at the wall), so her
  fist and forearm swing across her face for most of the shot and the face reads only in gaps; she is not hunched with her arms in. That
  pose is end20's. The drench and steam in close-up are wear20's. Nothing voiced yet (snd20 has the times).

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 12 times (ps1), 3 (detailed).
Clips: `b8_burns_ps1.mp4`, `b8_burns_detailed.mp4`; still `b8_burns_detailed.jpg`.
Also in this merge: open21's camp acting keys replace mine when its toggle is on (mine remain as the fallback).

## Batch 9: the braids (a hook in 11a behind snaptrap-face20)

lab18's chain simulation runs as it did. Under the toggle the DRAWN braid follows it instead of copying it (`f20bFollow`, 11a):
1. a target chain is laid from the simulated links, pushed out of her body bead by bead down the chain (the beads below build on the pushed
   one, so a push bends the chain instead of kinking one bead), with no link bent more than 52 degrees from the one above;
2. each drawn link's direction follows its target on a critically damped spring, with its acceleration and turn rate capped;
3. a seek or reset starts it on the target, at rest; wet after the deluge it is 45 % slower (it clings).
secSolve aims the braid bones at this chain and no longer caps their angle from the rest pose for it.

Measured with the same tool, whole film, 60 fps (before -> after):

| | PS1 before | PS1 after | detailed after |
|---|---|---|---|
| frames with a fold over 120 degrees | 29 % | 0 | 0 |
| frames with any bend over 72 degrees | 19749 link-frames | 0 | 0 |
| tip jumps over 3 cm a frame, against her head | 473 (worst 28 cm) | 103 (worst 11 cm) | 86 (worst 9 cm) |
| the same against the braid's own root | not measured | 18, all in 50.24-50.42 | not measured |
| seconds with 6 or more reversals | 15 | 2 (47, 50) | see below |

Targets not met: pops are not 0 and two seconds still chatter. What is left is not the braid's own motion as far as I can tell: against
the braid's own root only 18 frames remain, all inside the hit-stop of "The slam (behind her)" (scene time advances 1 ms a frame there and
the body squash moves the bones); the rest are her head turning or snapping in one frame (25.56, 26.16, 27.36, 27.96, 29.16: every 0.6 s
in the gullet), which moves the root against the head point the tool measures from. Those are pose pops, not hair.
Not done: I could not judge the picture by eye (the braids are behind her in almost every shot; two behind-her stills showed nothing
wrong and nothing clearly better). A lagging braid can pass through her for a few frames (the push-out is eased by the spring); not measured.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 9 times (ps1), 3 (detailed).

## Batch 10: the camp close-up's blink flutter

With open21's camp acting keys (eyes on the skull, the swallow, eyes up) the old idle blink pair at 6.0 / 6.25 fell just before the swallow.
Under the toggle no idle blink falls inside the camp close-up; the acted ones stay. PS1 eye tiles now: open 5.3, down 5.95, the swallow
(half 6.3, closed 6.35, half 6.5), open 6.8, wide 6.95, the acted blink 7.1, wide into the double take.
Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 6 times (ps1).

## Batch 11: the braid follower kept inside the walls; "Her face: it burns" on end20's pose

- **Braids through the walls (parent's clip_check on the merged build: detailed -405.9 mm at 63.15, PS1 gullet -90.6 mm at 60.65).** The capped
  spring let the drawn braid lag far behind when she fell. Now a drawn bead may trail its simulated bead by at most 4 cm a link outside her
  gut and 1.2 mm a link inside it (none through the drop), and the walls (the gullet's, the stomach's, her shell) are applied to the drawn
  chain last. clip_check 56-68: detailed 0 bad steps (toggle off: 0); PS1 gullet 0 braid steps, stomach 8 bad steps against 7 with the
  toggle off (the worst, -328.4 mm at 61.5, is her foot and is there with the toggle off; I did not identify the eighth step).
  Cost: inside her gut the braid is again nearly the simulated chain, so the smoothing there is mostly gone (the bend limit stays).
  The braid numbers of batch 9 were NOT re-measured after this change.
- **"Her face: it burns" on end20's pose** (arms low, head level then down to her forearm): the lens is 0.76 m out, 22 cm under her eye
  line looking up under her fringe, and aimed above her face so the picture's foot is near her collarbone. Measured 0.68-0.71 m at the
  nearest, her face 0.78-0.81 to it for the whole shot on both models. Eyes: unchanged timing (open at 0.75 s, down to her arm at 0.95 s,
  as her head dips at 0.9 s).
  **Still wrong:** on PS1 her face is hard to read under wear20's drench (with snaptrap-wear20 off her eyes and mouth show; with it on the
  face is a dull amber patch). Her chest is still in the lower part of the frame (the lens has one field of view; closer than 0.7 m is not allowed).

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 5 times (ps1).
Clips: `b11_burns_ps1.mp4`, `b11_burns_detailed.mp4`, frames `b11_burns_frames.jpg` (PS1 above, detailed below).

## Batch 12: qa19 #38 (cuts inside the unroll reaction) and #41 (sleepy at the surface)

- **#38 "Her face: it unrolls at her".** My lens test read her head's bearing, and she now turns in two stages (70 degrees one way by
  0.4 s, then a whip of about 250 degrees the other way round to the everter between 0.6 and 1.05 s), so the test crossed three times.
  Now ONE cut, by the clock: lens 1 (swung 38 degrees toward the side she first turns to) holds her face 0.64-0.86 for the first 0.6 s;
  the cut; lens 2 is fixed on the everter's side and she turns into it, face 0.63-0.72 from 0.95 s to the cut out (0.45 s).
  Not met: "hold her face 0.6 s after the turn" - the shot is 1.4 s and her turn ends at 1.05 s; the first 0.35 s after the cut is her
  head coming round. The whip the long way round (through her back, head thrown up) is the pose's, not the lens's.
- **#41 "At the surface (her face)".** The burn's shut-eyed surges, the exhaustion's heavy lids and long blinks, flinch-blinks and spray
  hits all closed her eyes there. For the last 1.2 s above the surface they are all held off: eyes wide, brows up, small pupils.
  PS1 eye tile: wide for the whole shot (was closed for 0.6 s of its 0.9 s).

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 4 times (ps1).
Clips: `b12_unroll_ps1.mp4`, `b12_unroll_detailed.mp4`, `b12_surface_ps1.mp4`, `b12_surface_detailed.mp4`.

## Batch 13: "Her face: it burns" reframed and un-blown; braid follower default on, walls last from the maw down

- **"Her face: it burns".** Lens now 0.58 m out (floor 0.55), 22 degrees to her left-arm side, 5 cm under her eye line, aimed at her face
  a little toward that arm: her head is about 30 % of the frame height, left of centre. The shot's fill is OFF (it and the far, low lens
  were what blew her to a pale ball). Stills at 119.1 / 119.6 / 120.1, `b13_burns_stills.jpg` (rows: PS1, PS1 with wear20 off, detailed,
  detailed with wear20 off). Looked at: detailed reads with wear20 on (eyes, brows, open mouth); PS1 reads ONLY with wear20 off (eyes shut,
  open, down to her arm); with wear20 on the PS1 face is still buried under its film and beads. That is wear20's layer, not the lens.
  Her raised left forearm (end20) is not in dev yet; the frame has room for it on the left.
- **Braid follower** (`snaptrap-face20-braids`, default on again, Run setup row added). clip_check 12-43 with it on: PS1 0 bad steps,
  detailed 0 bad steps (the walls-last step already runs from T_IN - 0.4, so the funnel and throat are covered). 56-68 as batch 11.
- **Not done: +0.3 s inside "Her face: it unrolls at her".** A mid-sequence insert moves every clock after EVS.face; the everter's tracks
  and about 45 readers of the sequence clock in six owners' files key on literal sequence times. Her turn is `sm(EVS.face + 0.45,
  EVS.face + 1.15)` (10b line 603): finished by +0.8 as asked of end20, the settled hold is 0.6 s inside today's 1.4 s with no insert.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 4 times (ps1).

## Batch 14: the gulp look; ev19's two new shots

- **The gulp look** (open21's hold, T_GULP + 0.3, 1 s, "...wait- WAIT-", lens straight down the pit): open21's keys went to strain and clenched
  teeth mid-line and her eyes squinted. Now for the whole hold: terror and pleading, eyes wide and straight up at the lens, no blink; her
  mouth shuts between "wait" and "WAIT" and at the end (the two t's), so the line has two shapes. PS1 tiles: eyes wide-up 25.4-26.3; mouth
  U, open, shut, open (loud), shut. Looked at (`b14_gulp_sheet.jpg`): reads.
- **"It looks at her"**: frozen, eyes held on the everter, mouth shut, no blink. **She is not in this shot** (it frames the everter), so
  this only shows if ev19 cuts to her.
- **"The wall has the blade"**: bared teeth and narrowed eyes for 0.5 s, then the despair shape (open sad eyes, slack mouth). Looked at
  (`b14_blade_sheet.jpg`): she is small in frame and turned mostly away (face 0.25-0.66 to the lens, 0.85 m): the face does NOT read
  there. The lens is ev19's.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 4 times (ps1). PS1 only looked at.

## Batch 15: whole-film pass over every shot named for her face (v41.04 + batches 11-14, both models)

Measured on a whole-film play (7.6 frames a second): "face" = how squarely her face is to the lens (1 = square on, 0 = profile, below 0 =
back of her head), mean over the shot; "dist" = lens to her head. Sheets `b15_table_0..2.jpg`: each shot's middle frame, PS1 left, detailed
right. Verdict from the numbers and those frames. "Lens" owner = whoever owns that shot's lens (cam19 unless named); I did not confirm each.

| # | shot | at | face | dist m | verdict | owner |
|---|------|----|------|--------|---------|-------|
| 1 | The last camp (her face) | 5.7 | 0.69 | 1.52 | reads, small under the hat brim | open21 lens |
| 2 | Her face: what's that? | 7.2 | 0.68 | 1.01 | reads | - |
| 3 | It twitches (her face) | 9.75 | 0.86 | 1.69 | full-body shot: face too small to carry it | lens |
| 4 | ROAR: her face | 10.7 | 0.83 | 0.72 | reads | - |
| 5 | It comes for her (her face) | 15.66 | 0.64 | 0.93 | 0.15 s long, she is upside down: nothing can read | edit / lens |
| 6 | Hanging on (her face) | 18.96 | 0.87 | 0.83 | reads, low in frame behind the lip | - |
| 7 | Under the lip (her face) | 21.6 | 0.32 | 0.76 | profile, eyes shut 11 of 14 samples: reads as a shape only | lens; eyes mine |
| 8 | Stuck in the throat (her face) | 27.2 | 0.26 (to -0.26) | 0.99 | FAILS: her face is not to the lens | lens |
| 9 | Her face: the ring closes | 31.6 | 0.48 | 0.64 | marginal: seen from above, brow and fringe | lens |
| 10 | Clawing back up (her face) | 34.6 | 0.68 | 0.90 | reads | - |
| 11 | Forced through (her face) | 38.0 | 0.84 | 0.80 | reads (0.3 s) | - |
| 12 | The side chamber (her face) | 44.5 | -0.40 | 0.98 | FAILS: back of her head | lens |
| 13 | It lets up (her face) | 49.9 | 0.71 | 1.01 | reads, small at the tube's end | - |
| 14 | The choke (her face) | 51.7 | 0.49 | 0.83 | marginal, small | lens |
| 15 | The last squeeze (her face) | 57.6 | 0.71 | 0.82 | reads | - |
| 16 | Her face: the second mouth | 58.2 | 0.31 | 0.79 | FAILS: top of her head | lens |
| 17 | It pulls her down (her face) | 58.8 | -0.13 | 0.95 | FAILS: she is turned away | lens |
| 18 | She might get out (her face) | 65.7 | 0.45 | 1.06 | marginal: body shot, face small and half turned | lens |
| 19 | Sliding out (her face) | 67.2 | 0.51 | 1.09 | marginal, same | lens |
| 20 | Pounding (her face) | 70.0 | 0.84 | 0.79 | reads | - |
| 21 | Die, just die (her face) | 72.7 | 0.66 (to -0.51) | 1.23 | marginal: small, turns away inside the shot | lens (cam19 noted it) |
| 22 | Bones (her face) | 74.2 | 0.38 (to -0.58) | 1.33 | FAILS: a body shot from behind | lens (cam19 noted it) |
| 23 | Her face: it is choosing | 77.8 | 0.75 | 1.20 | reads, small | - |
| 24 | Her face, under it | 79.3 | 0.62 | 1.16 | reads, small; eyes shut half the shot | eyes mine |
| 25 | Her face: it is in here with her | 87.2 | 0.80 | 0.52 | reads: the best face shot in the film | - |
| 26 | Her face: it unrolls at her | 103.0 | 0.49 (to -0.50) | 1.11 | first 0.6 s and last 0.45 s read; the middle is her whip-round | pose end20; lens mine |
| 27 | Her face: it burns | 119.0 | 0.80 | 0.52 | detailed reads; PS1 buried under the wet film | wear20 |
| 28 | The ring hits (her face) | 122.8 | 0.74 | 0.82 | 0.3 s, she is flung across frame: does not read | edit / lens |
| 29 | Spat back (her face) | 125.0 | 0.70 | 0.95 | PS1 buried under the wet film; detailed marginal | wear20 |
| 30 | At the surface (her face) | 127.9 | 0.72 | 0.58 | eyes wide now; PS1 features faint under the wet film | wear20 |

Not judged: lighting was judged only by eye on the sheets; shots 5, 11 and 28 have two or three samples each.

## Batch 16 (urgent): no tongue past her teeth, no slack open mouth under half lids

- Detailed head: with my toggle on her tongue is smaller and lies down and back behind her lower teeth (08b, one gated line).
- "Her face: it burns": the open-mouthed gasp is gone. Eyes squeezed shut and teeth clenched and bared until 0.75 s, then eyes wide
  (lids fully open) with the bared-teeth grimace, down to her arm. Stills, detailed, 119.1 / 119.35 / 119.5 / 119.7 / 120.1:
  `b16_burns_detailed.jpg` (looked at: mouth shut on bared teeth throughout, no tongue).
- Film-wide guard from the splash on (11c output stage): wherever an open jaw (> 0.3) meets half-shut lids outside a spoken word, the
  mouth becomes a grimace (teeth bared, lips back and down, jaw half as far). The sweep of the detailed whole-film pass before the fix
  found that combination in 117 of 652 samples after 60 s (31 shots, mostly lids passing through half on a blink or flinch).
  NOT re-swept after the fix, and those shots were not looked at one by one.

Gates: seek_test ps1 OK, detailed OK (detailed again after merging dev); still_ab toggle off vs dev 0.000 % at 4 times (detailed).

## Batch 17: a soft lens-side key in the stomach's face close-ups (qa19)

- `snaptrap-face20-key` (default on, Run setup row). In every shot named for her face from the splash on, the existing warm key on her
  comes round toward the lens and up by a third, and her fill rises a little; eased in over the shot's first 0.3 s. Measured on
  "Her face: it is in here with her": the largest pixel change against the toggle off is 17/255 at 0.03 s, 23 at 0.08 s, 31 at 0.3 s
  (31/255 = 0.12), so no step at the cut. Off/on stills at 87.8 and 128.3: `b17_key_off_on.jpg` (looked at: a modest lift, face clearer).
- NOT covered: shots drawn as an X-ray section ("Her face: it burns" when its lens is at the wall, lens 1 of the unroll reaction): the
  gel lights are off in X-ray, so the key does nothing there. The burn shot's lens is now held at 0.55 m or more after its ease.
- Checked, not changed: "Under the lip (her face)" (eyes shut about 0.25 s of 0.5 s on "I CAN'T"; the 11 of 14 in the table was
  slow-motion sampling) and "Her face, under it" (shut 0.5 s under the gush, then wide).

Gates: seek_test ps1 OK, detailed OK; still_ab face20 off vs dev 0.000 % at 3 times; key off vs the build before it 0.000 % at 5 times (ps1).

## Batch 18: the open mouth reads dark on the detailed head; the guard on spoken lines

- **Cause of the bright pink open mouth** (parent, "it is in here with her" 87.8): not the tongue. The mouth's lining material (0x2a0a08,
  no vertex colours) lit up to a saturated pink-red under a key. With my toggle on it is near black (0x0d0405; one gated token in
  08_character's material table). The tongue is now in that same dark material, smaller, lower and further back.
- **Seeing it in the pool with her** (EVB.seen to EVB.come + 1.3): mouth corners pulled down and back, upper teeth showing, brows up in the
  middle, so the open mouth does not read as a pant.
- **Guard on spoken or gasped lines**: there the mouth keeps the word's shape and her lids open instead ("A breath" was open mouth under
  half lids on a gasped line). Re-sweep, detailed, from the splash on: 5 of 588 samples still meet the test, all on a spoken line in wide
  or section shots (Spat back (wide), The acid rises, Under). Open scream with wide eyes is kept: 50 samples.
- Sheets (detailed, looked at): `b18_mouths_her_face_shots_detailed.jpg` (each of the 30 face shots at its widest jaw),
  `b18_guard_shots_detailed.jpg` (the swept shots), `b18_screams_detailed.jpg` (21-23, 48-51, 91, 123).
  **Still there:** in open cries seen from the front or above (Hanging on, Clawing back up, Forced through, The last squeeze, The second
  one (close), At the surface) a pale ivory shape sits in the dark mouth. I believe it is her lower teeth row; I did not confirm it.
- NOT done: the X-ray light path for the lens-side key; the key was looked at on detailed at 87.8 and 128.3 only.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % at 4 times (detailed) and 2 (ps1).
Hooks outside my files: 08_character (mouth material colour, gated), 08b is mine.

## Batch 19: the pale oval in open cries; the fear mouth's shape

- **The pale oval** was her TEETH, both rows: each was a strip 0.10-0.11 head-units deep behind the lip, so an open cry seen from the front
  or below showed the whole plate (found by hiding the lining in a probe: the oval sat in front of it at the top). With my toggle on both
  rows are a thin edge (0.03) along the lip, dark behind. Stills, detailed, 19.11 / 57.86 / 110.92 / 127.87: `b19_open_cries_detailed.jpg`
  (looked at: dark mouths; at 127.87 a narrow pale mark remains at the top centre, the upper teeth's edge).
- **Open mouth shape, film-wide from the snap** (output stage): an open mouth that is not bared teeth is narrower and taller, corners down
  and back (mouthSmile to -0.85), upper lip lifted; a full scream keeps some width.
- **"It is in here with her"**: jaw capped at about half open, corners down, brows up in the middle. The pink shape under her mouth was
  her red neckerchief under a dropped chin, not her tongue; with the jaw half open the two separate. Stills 87.37 / 87.6 / 87.8:
  `b19_first_sighting_detailed.jpg` (looked at: a small dark mouth, no pink shape at it; the top edge of the opening is still straight -
  that is the lip cut of the head mesh).
- NOT done: the key's 179/255 pixel at 128.3; the X-ray light hook; "Pounding" 70.6 and "Die, just die" 73.1 were stilled but she is
  too small in those frames for me to judge the shape.

Gates: seek_test ps1 OK, detailed OK; still_ab toggle off vs dev 0.000 % (4 times detailed, 2 ps1).

## Batch 20: the lens-side key in X-ray face sections; the key's large pixel on detailed

- **X-ray hook** (12d1, one condition): in a face close-up drawn as an X-ray section her gel lights now stay on while the key toggle is
  on, so the key reaches her in "Her face: it burns" and lens 1 of the unroll reaction. Off/on stills 119.9 and 103.3 (PS1):
  `b20_xray_key_off_on.jpg` (looked at: her face clearer in the burn shot, a small lift in the unroll shot).
  **Cost, measured:** this is NOT eased. Against the toggle off the burn shot differs in 41 % of pixels, largest step 90/255, from its
  first frame, and the walls change too (they brighten and redden a little), because the whole gel look switches on, not only the key.
  It is constant through the shot, so nothing pops inside it; the change sits on the cut.
- **The 179/255 pixel at 128.3 on detailed**: about a thousand small pixels on her glove and arm where the wet beads' highlights move
  with the light's direction. Not a blown-out area.

Gates: seek_test ps1 OK, detailed OK; still_ab face20 off vs dev 0.000 % at 2 times; key off vs the build before 0.000 % at 3 times (ps1).
