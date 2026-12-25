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
