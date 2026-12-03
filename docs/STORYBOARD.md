# Snaptrap: storyboard (round 9, session "story9")

The whole film, 0 to `T_END` (75.75 s of scene time; at the default 0.75x that is ~101 s on screen), shot by shot. **No timing moves**: every
shot starts on a `T_*` constant or the pump clock (10_pose.js), and the film is exactly as long as before. The page's **Shots** button switches
between this list (*storyboard*, the default) and *classic*, which is the round-8 list (`shotList` in 14_camera.js) exactly. The **X-ray**
button turns the four X-ray shots on (default) or off. Without them the storyboard keeps the classic shots they replaced.

How it is built: `storyList(t, P)` (14_camera.js) takes the classic list and replaces, splits or re-times a handful of shots. Everything not
marked **NEW** or **CHANGED** below plays exactly as in classic. Columns:

* **start**: when the shot starts (the cut), relative to the timeline constants.
* **lens**: what kind of lens it is.
  * *locked-off*: the lens stays put and only pans or tilts.
  * *slow push*: it creeps in.
  * *handheld*: the operator's sway (16c).
  * *follow*: it travels with her.
  * *POV*: her point of view.
  * *cutaway*: an X-ray window through the walls between the lens and her.
  * *section*: a clip plane through the tube or the chamber, with a capped cut edge.
* **where / at**: the lens position and what it aims at, in words.
* **why**: what the audience should feel or learn.
* **cut on**: what motivates the cut into this shot.

Camera language (16c `dreadCam`):

* crash-zooms and dutch tilts land on every slam and bite;
* inside the creature the frame breathes like a handheld camera;
* in the storyboard the chase above ground (`T_BURST` to the lunge) is handheld too;
* the locked-off lenses inside (`STORY_LOCKED`) do not drift. They are the still points that make the handheld beats around them read as panic.

Content rules hold throughout:

* Framing favours her face and hands, or her whole body small in a wide.
* No shot lingers on her body.
* The X-ray shots are aimed at her head and chest (`chestAt`: 0.6 of the way from hips to head), and the cross-sections show the whole of her
  in the tube or the chamber.

## Act I: the clearing (0 to `T_BURST`)

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| 0 | Through the ferns | slow follow | low in the ferns behind her shoulder, at her | we are with her: an explorer, alone, at dusk | open |
| 2.4 | Wide: the clearing | locked-off wide | far side of the clearing, high, at the space between her and the pit | scale: the clearing, the ruins, the flat petals she does not notice | her walk begins |
| `T_GEAR`+0.1 | The last camp | locked-off | beside her pack, at her setting down | the last ordinary moment | she drops the pack |
| `T_SEE`−0.1 | Her face: what's that? | slow tilt up | in front of her, at her face | curiosity, the first unease | her head turns |
| `T_SEE`+0.95 | Creeping to the hole | locked-off | high and wide behind her, at the pit | we see what she walks into; she does not | the line is out |
| `T_KNEEL`+0.35 | The poke (from the hole) | locked-off, creeps in | low over the flat petals, from the hole's side, at her face | her face over the thing she prods | she kneels |
| `T_TWITCH`+0.1 | It twitches (her face) | locked-off | a step back and up, the petals lift between us | the first movement: it is alive | the twitch |

## Act II: the chase (`T_BURST` to `T_POP`), handheld in the storyboard

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| `T_BURST` | ROAR | handheld | off her shoulder, at the maw opening | the reveal: the size of it | the burst |
| `T_BURST`+0.14 | ROAR: her face | handheld | close, above her face as she is thrown on her back | terror, readable | her fall |
| `T_SCRAMBLE`+0.05 | Scramble | handheld | side-on, low | effort: she gets up | she rolls |
| `T_FLEE`−0.02 | The run (toward us) | handheld | ahead of her on the path, low, at her | she runs at us; it is behind her | first stride |
| `T_WHIP`−0.08 | The whip (from behind) | handheld | behind her, high, at her | the vine catches her | the whip |
| `T_LOG`−0.25 | The log | handheld | beside the log, at the log | geography of the fall | her foot nears it |
| `T_TRIP`−0.02 | Trip | handheld | ahead on the path, low, at her face | she falls at the lens, face first | the trip |
| `T_SLASH`−0.35 | The slash | handheld | beside the path (clear of the ferns), at her arm | the machete, fighting back | the quick-time slash |
| `T_WRIST`−0.05 | Wrist vine | handheld | low, ahead, at her face | it has her wrist | the grab |
| `T_WAIST`+0.2 | Wide: toward the lip | handheld | low on the drag line ahead of her, at her | she is dragged toward us and the hole | the waist grab |
| `T_EDGE`+0.46 | Hanging on (her face) | handheld | outside the gap she was dragged through, at her face | clinging at the lip | she reaches the edge |
| `T_ANCHOR`+0.1 | The anchor (close) | handheld | at the root she grabs | hope | her hand closes |

## Act III: at the lip (`T_POP` to `T_IN`)

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| `T_POP`−0.03 | Shadow play: the fight at the lip | slow push (one take) | inside the crown across the hole, at her silhouette | every pull reads as a change of silhouette | the pop (clear staging) |
| `T_POP`+0.02 | POP: top-down into the maw | locked-off | high over the hole, at her | the gulf under her | the pop |
| `T_HAUL`−0.05 | Hauling out (inside the throat) | locked-off | down in the throat, at her | she drags herself up | the haul |
| `T_YANK`+0.08 | Under the lip (her face) | handheld | beside her against the wall | the yank | the yank |
| `T_YANK`+0.25 | The fang (close profile) | locked-off | close profile at the fang | the tooth | the tooth |
| `T_BITE`+0.05 | The bite | locked-off | inside the throat, at her | it bites | the bite |
| `T_LUNGE`−0.02 | The lunge / Please (over the lip) | handheld, creeps in | over the lip, her hand out at us | she begs the audience | the lunge |
| `T_POV`−0.25 | Her eyes: the sky closes | locked-off | in the throat at her face | her eyes on the closing sky | |
| `T_POV` | POV: the sky closes | POV | just in front of her eyes, at the sky | the crown closes over us | her look up |
| `T_SNAP`−0.08 | SNAP | locked-off wide | far and high, at the pit | it shuts; the clearing is still | the snap |

## Act IV: swallowed (`T_IN` to `T_FALL`)

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| `T_IN`−0.05 | Inside: the jaws shut | handheld | over her face as she slides down the throat in the dark | the dark, the slope | the fade-up |
| `T_GULP`−0.1 | The throat opens (from above) | locked-off, then dives | straight down on her on the shut ring; dives after her | it opens under her | the gulp |
| `T_GULP`+0.55 | Down the gullet (trailing her) | follow (tube) | up the tube over her head | dropped in | the drop |
| `T_GULP`+1.15 | Stuck in the throat (her face) | follow | up in the funnel over the ring | her hand reaches past us for the way out | first stuck pump |
| **`T_GULP`+2.62** | **NEW From below: the throat ring** | **locked-off, from below** | **in the gullet's first bend (2.05 m down the tube), looking straight up the throat: her legs kicking down at us, the ring at her ribs, the funnel's light above** | **feet first: the tube she is going into is waiting for her; we are where she is headed** | **the ring bites (a throat pump)** |
| **`T_GULP`+4.4** | **CHANGED It takes her (trailing her)** | follow | up the tube over her | the last bite lurches her through | the last pumps (the from-below lens must cut before her boots reach it) |
| `T_SQUEEZE`−0.12 | The squeeze (behind her) | slow push | closer, off the axis | the ring clamps | the clamp |
| `T_SQUEEZE`+0.3 | Her face: the ring closes | follow | over her face | held in it, beat after beat | her reaction |
| **`T_SHOVE`−0.05** | **NEW Shoved on (cutaway)** (X-ray; else classic "Shoved on") | **locked-off, cutaway** | **out in the earth beside the coil's first turn, 1.3 m off the tube's axis; a soft window through the wall onto her head and chest** | **from outside: how tight the tube is round her, and the ring behind her driving her on round the bend, away from us** | **the shove** |
| `T_BRACE`−0.05 | Clawing back up (her face) | follow | up the tube over her head | her hands reach for the lens | she braces |
| `T_SLIP`−0.06 | Losing it (her face) | locked-off (held where she was) | the lens stays; the tube takes her away | carried away from us | the slip |
| `T_VALVE`−0.12 | The valve: her shoulders | follow | close on her face | arms pinned, chin down | the valve clamps |
| `T_VALVE`+0.78 | The valve: her hips | follow, creeps out | up the tube | it rides down her: her face comes up screaming | the ring rides down |
| `T_VALVE`+1.68 | Forced through (her face) | follow | over her face | forced through | the push |
| `T_DUCT`−0.05 | The duct (trailing her) | follow | up the tube | every beat knocks her on | the duct |
| **`T_DUCT`+0.45** | **NEW The coil (from its heart)** (X-ray; else classic "The duct: where it goes") | **locked-off, cutaway** | **in the earth on the coil's axis (the tube winds round this lens 1.05 m out), panning with her; the window opens over 0.55 s** | **scale and geography: the labyrinth winds round us and she is carried round it toward us; a still frame between two handheld ones** | **a duct beat lurches her** |
| `T_POCKET`+0.22 | The side chamber (her face) | follow | across the tube | her lamp finds the chamber | she reaches the pocket |
| `ductBeatT(4)`−0.06 | Torn away | locked-off (held at the chamber) | the lens stays; the duct takes her on down | out of sight round the coil | the beat |
| `T_FOLDS`+0.35 | The folds (her face) | follow | over her face | the burn, the mist | the folds |
| `T_FOLDS`+1.35 | The folds: deeper | follow | past her into the mist | what is ahead | |
| `T_RELIEF`+0.3 | It lets up (her face) | follow | over her face | the walls go slack: she gasps and crawls back up | the slack |
| `T_SLAM`−0.3 | The slam (behind her) | locked-off (held) | where she got to; the ring comes down behind her | the slam lands; she is driven away from us | the slam (hard cut to black) |
| `T_CHOKE`−0.1 | The choke (her face) | follow, slow push (16c) | over her face | it shuts on all of her | the choke |
| **`T_CHOKE`+1.1** | **NEW The choke (cross-section)** (X-ray) | **locked-off, section** | **side-on, out in the earth 1.45 m off the tube on its roomier side (`roomySide`); a clip plane through the tube's axis along her (±1.2 m), the near half gone, the cut wall capped** | **the money shot for "how form-fitting": the whole of her shut in the tube, the wall's thickness pressed round her, nothing moving** | **mid-hold: her struggle stops (`chokeHush`)** |
| **`T_UNCHOKE`−0.02** | **CHANGED Dragged away (held)** (was "Dragged on") | **locked-off (held where she was)** | **up the tube from where the choke let go of her** | **it drags her away from us down toward the second mouth** | **the unchoke** |
| `T_CARDIA`−0.08 | The last squeeze | follow | up the tube, at her bowed head and the ring | the ring on her shoulders | the cardia |
| `T_CARDIA`+2·`GUL_BEAT2`+0.2 | The last squeeze (her face) | follow | her face as it rides onto her hips | | the ring rides down |
| `T_SPHINCTER`−0.1 | Her face: the second mouth | follow | up the tube | the mouth opens on her feet | |
| `T_SPHINCTER`+0.18 | The second mouth (from the stomach) | locked-off, from below | low in the chamber, up through the ring | where she is going | it opens |
| `T_SPHINCTER`+1.0 | It pulls her down (her face) | follow | her face up the tube, braced | the chew | the first chew |
| **`T_SPHINCTER`+2.6** | **NEW From below: the bulbs** (replaces "Forced through (from the stomach)") | **locked-off, from below** | **low in the chamber, 1 m under the second mouth and off to the side, looking up into it: her legs kicking out through the bulbs, then the rest of her** | **feet first into the stomach: we are already where she is going** | **a chew lurches her legs through** |

## Act V: the stomach (`T_FALL` to `T_BLACK`)

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| `T_FALL`+0.15 | The drop | tilt down | in the chamber, tilting down with her into the pool | the fall | she drops |
| `T_POUND`−0.5 | Wide: where she is | locked-off wide | across the chamber | scale: the chamber, the pool | she surfaces |
| `T_POUND` | Pounding (her face) | handheld | low, beside her, her face in profile against the wall | she fights the wall | the pounding |
| `TNB.grabR`−0.06 | The grab: her wrist | handheld | her arm hauled back at us | it has her wrist | the grab |
| `T_STAB`−0.52 | The machete | locked-off | at the machete | the weapon in reach | she sees it |
| `T_STAB`−0.05 | The stab: it feels that | handheld | at her face | she fights back | the stab |
| `T_STAB`+0.22 | Die, just die (her face) | handheld | her face | rage, then fear | |
| `T_STAB`+1.4 | Bones (her face) | slow push | her face as she looks round | the quiet: the bones of earlier victims | the quiet |
| `T_CLENCH`+0.1 | The walls close in | handheld | side-on to the haul | it has her ankles | the clench |
| `T_FLOOD`−0.3 | The acid rises (wide) | handheld, creeps in | three-quarter front | the pool rises round her | the flood |
| **`T_FLOOD`+0.65** | **NEW The acid rises (cross-section)** (X-ray) | **locked-off, section** | **out in the earth 2.9 m from the chamber's middle; a vertical clip plane just in front of her (bounded by a 2 m sphere): the near half of the stomach gone, the cut wall capped** | **the whole trap at once: the clenched walls, the tentacles, the acid rising, her small in the middle of it** | **the acid reaches her chest** |
| `T_STILL`−0.9 | The surface closes (from above) | locked-off | above her face | the last breath | the surface closes |
| `T_STILL`−0.05 | Under | locked-off | under the surface, at her face | still | she goes under |

## Epilogue (`T_BLACK` to `T_END`)

| start | shot | lens | where / at | why | cut on |
|---|---|---|---|---|---|
| `T_BONES` | Later: the chamber, flooded | slow push | over the flooded chamber, at the bones | time has passed | the fade-up |
| `T_AFTER` | Aftermath: the lantern | slow push | at her lantern in the clearing | what is left | the cut back to the surface |
| `T_AFTER`+1.6 | Aftermath: wide, it waits | locked-off wide | far and high, at the pit | it waits for the next one | |

## The X-ray views (15b_xray.js)

* **Cutaway** (mode 1). A cone runs from the lens (radius 0.10–0.12 m) to her head and chest (0.48–0.5 m). Wall fragments inside it are not
  drawn. The last 7 cm of the window's edge is dithered, so the window is soft, and it opens over 0.55 s. Walls beyond her middle (past the
  cone's end) and around her stay solid. The lining darkens toward the cut. A cap shell (the wall's own geometry pushed 4.5 cm out along its
  normals in a vertex shader) draws a ring of raw, fibrous, dark-red cut flesh around the window, so the cut reads as wall thickness, not as
  a hole.
* **Section** (mode 2). A plane through the tube's axis, or through the chamber just in front of her, with the normal toward the lens. Within
  a bound, everything on the lens's side of the plane is gone. The bound is a slab ±1.2 m along the tube and 0.75 m off its axis, or a 2 m
  sphere around the chamber. The cap shell's inside is drawn where the plane opens it, so the cut wall shows its thickness pressed around her.
  The pool and the stomach's tentacles are cut by the same plane.
* **The lens is out in the earth.** It sits at least 0.9 m from the tube's axis and outside the chamber, so none of 12a's lens terms (the
  rings that open for a lens, the stomach's eye-line clearing) are active. The walls' physics and her collision are exactly as in the classic
  shots. A dark backdrop of soil and roots (`xrEarth`) surrounds the lens. Without it, the fog colour showed as a blue void.
* **Outline styles.** The normal pass leaves the gut walls out in an X-ray shot, because the override material knows nothing of the cut.
