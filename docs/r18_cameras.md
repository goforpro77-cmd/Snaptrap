# Round 18: camera review

The user said: "camera angles all need to be reassessed and the stomach is too cramped".

This is a proposal for the user to react to. It is documents only: nothing in `src/` changed.

- **Film:** dev ce83908 (v40.14) with default switches: story shots, ps1 post.
- **Length:** 79 directed shots over 0–95 s.

## Files

- **Contact sheet:** `img/r18/cams/review_sheet.jpg`. One still per shot, taken at the shot's middle. Each tile shows the shot number and name, its time range, the lens position, the fov, and XR if x-ray is on.
- **Mocks:** `img/r18/cams/mocks_sheet.jpg` puts each current still (left) next to its proposed lens (right). The single mocks are `mock_NN.jpg`.
- **Measurement tool:** `tools/cam_review.js`, a new file. It finds the shot list and measures each shot's lens and framing. Inside the chamber it also measures the room around her head. It can render mocks from a proposed lens, given either as fixed numbers or relative to her.
- **Numbers:** `tools/cam_survey.js` (the existing tool) supplied the occlusion and fill figures.

## 1–2. Every shot, rated

### How to read the table

**Lens columns**
- **pos:** the lens position.
- **target:** the point on the view ray nearest her pelvis.
- **fov:** the shot's fov at its middle. The dread punch-ins change it by a few degrees.

**Ratings** (1–5; 5 is good on every scale)
- **Rd:** readability.
- **Cp:** composition.
- **Bk:** not cut off and not blocked.
- **Rm:** room. 5 = roomy, 1 = cramped.
- **Fr:** framing rules (no lens below her pelvis looking up, nothing centred on her rear, no lingering on one body part). 5 = clean, 1 = clear break.

**Probe flags.** The probe raised these on its own:
- "lens below her pelvis looking up": #5, #9, #23, #47.
- "rear-centred": #2.

I checked every flag by eye. #9 is far enough away to pass.

|#|shot|time|pos|target|fov|Rd|Cp|Bk|Rm|Fr|sum|note|
|-|-|-|-|-|-|-|-|-|-|-|-|-|
|0|Through the ferns|0.00–2.40|6.65,1.52,3.73|5.38,1.31,2.01|55|4|4|4|5|5|**22**|Her back through the ferns; establishes fine, a little busy.|
|1|Wide: the clearing|2.40–4.50|5.74,1.60,3.10|2.89,0.77,1.05|55|4|4|5|5|5|**23**|Clean wide; she reads small against the log but clearly.|
|2|The last camp|4.50–5.80|2.28,0.55,2.23|2.69,0.46,1.10|55|2|1|4|3|1|**11**|Low lens behind her: her rear and tail fill the centre. Rule break.|
|3|Her face: what's that?|5.70–6.80|2.46,1.87,-0.14|2.60,1.48,1.22|55|5|4|5|4|5|**23**|Good face beat; feet cut, fine for a reaction.|
|4|Creeping to the hole|6.75–7.60|1.86,1.30,4.39|1.15,0.68,1.37|55|4|3|5|5|5|**22**|Clear but she is tiny in the far top-right; dead foreground.|
|5|The poke (from the hole)|7.55–8.30|0.73,0.44,0.28|1.80,0.82,1.07|55|3|2|5|3|1|**14**|Seated, lens at knee height looking up between her legs. Rule break.|
|6|It twitches (her face)|8.25–9.10|0.56,0.62,0.05|1.84,0.86,1.14|55|4|3|5|4|4|**20**|Same low seated angle, a bit higher; still crotch-centred.|
|7|ROAR|9.00–9.20|4.00,1.06,1.84|2.37,0.74,0.67|55|2|3|4|5|4|**18**|0.2 s ROAR: she is a backpack at frame left; unreadable.|
|8|ROAR: her face|9.14–9.80|2.22,1.17,1.31|2.26,0.93,1.93|55|4|4|5|4|5|**22**|Strong reaction close-up.|
|9|The run (toward us)|9.78–10.30|4.53,0.45,4.62|2.48,1.48,2.22|55|4|4|5|5|4|**22**|Low but far (3.4 m); she's small in the run. OK.|
|10|The log|10.25–10.90|1.03,0.75,4.33|2.46,0.60,2.40|55|3|3|3|4|5|**18**|Tentacles read; she's cut at the top edge.|
|11|Trip|10.88–12.00|4.47,0.30,4.66|3.15,0.37,3.71|55|3|3|4|4|5|**19**|Trip reads; the backpack dominates the frame.|
|12|The slash|11.95–12.80|4.38,0.49,3.55|2.92,0.23,3.10|55|4|3|4|4|5|**20**|Slash reads; tilted, busy.|
|13|Wrist vine|12.75–13.40|2.18,0.38,3.47|2.47,0.79,2.14|55|4|4|4|4|5|**21**|Wrist vine clear.|
|14|Wide: toward the lip|13.30–14.10|1.93,0.55,2.50|1.15,0.52,-0.08|55|3|3|4|5|5|**20**|She is small, behind the lip prop; the lip doesn't read as a mouth.|
|15|Hanging on (her face)|14.06–15.60|1.17,0.19,0.01|0.54,0.25,-0.94|55|3|2|2|3|5|**15**|A tentacle in the foreground covers half the frame.|
|16|Shadow play: the fight at the lip|15.57–16.60|-0.24,0.01,-3.03|0.48,-0.47,-1.17|55|3|3|3|3|4|**16**|Busy shadow play; her back to us in the centre.|
|17|Under the lip (her face)|16.58–17.40|1.02,-0.32,-1.41|0.52,-0.43,-1.00|52|3|3|4|3|5|**18**|Underlit, teeth everywhere; the face is there.|
|18|The bite|17.35–17.80|-0.43,-0.56,-1.38|0.40,-0.58,-1.41|50|3|3|4|3|4|**17**|Bite: her lower body centred, face off-frame.|
|19|Please (over the lip)|17.79–18.30|1.06,0.53,-0.57|0.27,-0.31,-1.11|54|4|3|4|3|5|**19**|'Please' over the lip reads.|
|20|Dragged down (one take)|18.20–21.30|-0.29,-1.60,-1.79|0.38,-2.49,-1.75|55|4|3|4|3|5|**19**|One take reads; a 3 s hold on her torso and legs.|
|21|Stuck in the throat (her face)|21.23–21.90|0.10,-2.14,-1.94|-0.05,-3.78,-1.95|54|4|4|5|3|5|**21**|Top-down in the throat; reads.|
|22|The collar (section)|21.83–23.40|-1.02,-3.46,-1.48|-0.03,-3.37,-1.96|54 XR|4|4|5|4|5|**22**|Section reads well.|
|23|From below: her legs kick|23.33–24.90|-0.54,-4.97,-2.88|-0.10,-3.97,-2.25|55 XR|2|2|3|2|1|**10**|From below: boots and legs fill the frame, looking up. Rule break.|
|24|Dragged under (held)|24.83–25.30|0.11,-2.69,-1.92|0.06,-4.23,-1.80|54|3|3|4|3|5|**18**|Held: she is a small figure in the ring.|
|25|The squeeze (behind her)|25.23–25.70|0.07,-3.45,-2.08|-0.08,-4.65,-1.98|53|3|3|4|2|4|**16**|Behind her, top of the head only.|
|26|Her face: the ring closes|25.65–26.30|-0.14,-3.95,-2.30|-0.08,-4.91,-2.32|54|2|3|4|2|5|**16**|'Her face' shows the top of her head only (2/7 in frame).|
|27|Shoved on (cutaway)|26.25–28.60|0.04,-4.30,-3.97|-0.66,-5.00,-2.95|54 XR|4|4|5|4|5|**22**|Cutaway reads.|
|28|Clawing back up (her face)|28.54–29.20|-0.36,-4.54,-2.53|-0.39,-4.98,-3.27|55|3|3|4|3|5|**18**|Half her body; face small.|
|29|Drawn down (from below)|29.14–30.30|-2.46,-5.28,-2.40|-1.76,-5.15,-3.27|54|2|2|3|2|2|**11**|From below again: a boot at the lens, legs up the frame.|
|30|The valve (section)|30.28–31.20|-2.52,-4.59,-4.52|-1.57,-5.15,-3.20|55 XR|4|4|5|4|5|**22**|Section reads.|
|31|The nozzle (it spits)|31.15–32.10|-2.18,-5.39,-1.66|-2.55,-5.58,-2.64|55|3|2|4|3|4|**16**|Nozzle: boot and legs poking in from the frame edge.|
|32|Forced through (her face)|32.08–32.80|-1.17,-4.91,-3.31|-2.38,-5.24,-3.26|54|3|3|4|3|5|**18**|Face is small and off-centre in the tube.|
|33|The duct (trailing her)|32.75–33.30|-1.59,-4.98,-3.36|-2.69,-5.32,-2.76|55|3|3|4|3|5|**18**|Duct trailing: fine, small.|
|34|The coil (from its heart)|33.25–35.50|-1.36,-4.83,-2.25|-1.57,-5.62,-1.25|55 XR|4|3|4|4|5|**20**|Coil section reads; a bit crowded.|
|35|The side chamber (her face)|35.44–36.10|-1.49,-5.57,-1.12|-0.44,-6.04,-1.58|55|4|3|4|3|5|**19**|Side chamber face: ok.|
|36|The folds (section)|36.04–37.90|1.21,-5.49,-2.92|-0.33,-6.03,-2.26|55 XR|4|4|5|4|5|**22**|Folds section: good.|
|37|It lets up (her face)|37.90–39.00|-0.55,-5.64,-1.51|-0.02,-6.33,-2.39|55|3|3|4|3|5|**18**|She's small at the right; the wall fills the frame.|
|38|The slam (behind her)|39.00–39.70|-0.73,-5.64,-1.38|-0.06,-6.24,-2.49|45|3|3|4|3|5|**18**|Slam from behind: ok, busy streaks.|
|39|The choke (her face)|39.70–40.30|-0.50,-5.63,-1.59|-0.02,-6.34,-2.40|53|3|3|4|3|5|**18**|Choke: face partly turned.|
|40|The choke (cross-section)|40.30–42.10|0.76,-5.91,-3.60|-0.36,-6.06,-2.68|51 XR|4|4|5|4|5|**22**|Cross-section reads.|
|41|Dragged away (held)|42.08–43.00|-0.47,-5.70,-1.80|-0.66,-6.10,-3.41|54|2|3|4|4|5|**18**|She's tiny far down the tube.|
|42|The ring rolls down her (gullet section)|43.00–45.60|0.26,-5.75,-4.52|-0.88,-5.96,-3.59|55 XR|4|4|5|4|5|**22**|Ring section reads.|
|43|The last squeeze (her face)|45.60–46.20|-0.30,-5.88,-2.60|-1.27,-5.93,-3.80|55|2|3|4|3|5|**17**|'Her face' is a small figure far down the tube.|
|44|Her face: the second mouth|46.20–46.80|-0.42,-6.01,-2.71|-1.15,-5.86,-3.98|54|4|4|5|3|5|**21**|Second mouth: good, readable.|
|45|It pulls her down (her face)|46.73–47.80|-0.42,-5.87,-2.80|-1.34,-5.75,-4.09|54|3|3|4|3|5|**18**|Pulled down: top-down, readable-ish.|
|46|Chewed through (section)|47.73–48.90|-0.16,-5.76,-5.15|-1.35,-5.92,-4.33|53 XR|4|3|4|3|5|**19**|Chewed through: legs and rear toward the lens, centred.|
|47|From below: the bulbs|48.90–51.10|-1.24,-7.36,-4.97|-1.68,-6.10,-4.72|54|1|1|2|2|2|**8**|Bulbs from below: half the frame is a blurred wall, a leg pokes in.|
|48|The ring on her waist (section)|51.10–52.00|0.27,-5.80,-5.63|-1.50,-6.28,-4.69|55 XR|4|3|4|4|5|**20**|Ring on waist: reads.|
|49|She might get out (her face)|51.97–52.80|-0.16,-5.73,-3.90|-1.67,-5.93,-4.49|55 XR|4|3|4|4|5|**20**|Ok.|
|50|The second mouth (section, wide)|52.80–53.40|0.26,-5.80,-5.63|-1.50,-6.27,-4.67|55 XR|4|3|4|4|5|**20**|Ok.|
|51|Sliding out (her face)|53.40–54.10|-0.33,-5.75,-4.16|-1.78,-6.00,-4.59|55 XR|4|3|4|4|5|**20**|Ok.|
|52|It lets her go (wide)|54.10–55.10|0.14,-6.05,-5.74|-1.63,-6.44,-4.71|55 XR|4|3|4|4|5|**20**|Ok.|
|53|The drop|55.10–55.80|-2.49,-6.90,-5.28|-1.40,-7.22,-4.70|51|4|3|4|3|5|**19**|The drop reads; her head big at the left.|
|54|Wide: where she is|55.75–56.30|-0.82,-6.92,-4.27|-1.84,-7.05,-5.28|54|2|2|4|2|1|**11**|Behind and below her: her rear centred, looking up. Rule break.|
|55|Pounding (her face)|56.25–57.30|-1.30,-7.23,-5.73|-1.67,-6.97,-5.60|55|2|2|3|1|3|**11**|'Pounding (her face)': no face; side of her body, 0.75 m away.|
|56|The grab: her wrist|57.24–57.90|-2.45,-7.17,-4.63|-2.21,-6.85,-5.12|55|3|2|3|1|4|**13**|Grab: arm and torso crammed, 0.87 m.|
|57|The ring rolls over her (section)|57.84–58.60|0.19,-7.01,-6.26|-1.91,-7.37,-5.26|55 XR|4|3|4|3|5|**19**|Ring section: she's small, reads.|
|58|The stab: it feels that|58.58–59.00|-2.42,-7.38,-4.49|-2.17,-7.02,-5.19|49|3|2|3|2|4|**14**|Stab: her back and arm, tight.|
|59|Die, just die (her face)|58.93–60.50|-2.64,-7.27,-5.29|-2.23,-7.03,-5.46|54|2|2|3|1|3|**11**|'Her face' from behind her shoulder, 0.77 m; no face.|
|60|Bones (her face)|60.45–61.70|-2.74,-7.40,-4.92|-2.22,-7.05,-5.34|55|3|3|4|2|4|**16**|Bones: face visible, framed low.|
|61|It uncoils over her|61.65–63.20|-1.14,-7.60,-5.38|-1.45,-7.18,-5.23|55|2|2|2|1|3|**10**|Uncoils: her shoulder and a tentacle; head cut.|
|62|It toys with her|63.20–64.10|-1.62,-6.74,-5.51|-1.65,-6.71,-5.49|55|1|1|1|1|5|**9**|She isn't in the frame at all (0/7); a dark tentacle fills it.|
|63|Her face: it is choosing|64.05–65.00|-2.64,-7.14,-5.25|-2.22,-6.97,-5.50|55|3|2|3|1|4|**13**|Face cropped at the top, 0.84 m.|
|64|The first gush|64.95–65.60|-0.44,-7.37,-4.58|-1.60,-6.88,-5.30|55|3|3|3|2|5|**16**|Gush: she's small under the webs, ok.|
|65|Her face, under it|65.55–66.80|-3.16,-6.73,-6.17|-1.73,-6.98,-5.42|55 XR|4|3|4|3|5|**19**|X-ray bubble reads.|
|66|The second spewer (wide)|66.80–67.30|-1.80,-6.98,-4.02|-1.92,-6.97,-5.30|55|3|3|3|3|5|**17**|Second spewer: hard to read.|
|67|It hangs over her (side)|67.30–68.80|-0.91,-6.88,-5.41|-1.67,-6.68,-5.41|55|1|2|1|2|5|**11**|She's a sliver at the bottom; the spewer blocks the rest.|
|68|The walls close in|68.73–69.50|-1.22,-7.37,-5.67|-1.74,-7.11,-5.56|53|3|2|3|1|4|**13**|Walls close in: legs and torso, head cut, 0.77 m.|
|69|The ring hits (her face)|69.47–70.00|-1.23,-7.38,-5.67|-1.73,-7.15,-5.61|54|3|2|3|1|4|**13**|Ring hits: same, head cut.|
|70|Spat back (wide)|69.92–71.70|-1.01,-7.05,-4.13|-1.70,-7.37,-5.08|55|3|2|3|2|4|**14**|Spat back wide: a crouched heap; reads loosely.|
|71|Spat back (her face)|71.70–72.90|-1.47,-6.96,-4.86|-1.82,-7.10,-5.27|55|2|2|3|1|2|**10**|'Her face' sits at the top; chest and legs fill the frame. Lingers 1.2 s.|
|72|The acid rises (cross-section)|72.84–74.50|0.01,-7.18,-5.37|-1.71,-7.41,-5.10|55 XR|3|3|4|3|5|**18**|Acid section: busy but it reads.|
|73|At the surface (her face)|74.44–75.40|-1.14,-7.17,-4.44|-1.52,-6.95,-4.84|55|2|2|2|1|4|**11**|Surface: a tentacle crosses the frame; face hidden.|
|74|The surface closes (from above)|75.35–76.70|-1.46,-6.85,-4.73|-1.83,-7.12,-5.27|55|1|2|1|1|4|**9**|Surface closes: dark tentacles; she isn't readable.|
|75|Under|76.70–80.70|-1.58,-7.16,-4.63|-1.77,-7.21,-5.10|55|2|2|3|1|2|**10**|'Under' holds 4 s on her torso, centred, 0.74 m.|
|76|Later: the chamber, flooded|80.65–84.90|-1.03,-7.43,-4.34|-1.82,-7.68,-5.32|55|3|3|4|3|5|**18**|Flooded chamber: ok.|
|77|Aftermath: the lantern|84.85–86.50|5.30,0.38,4.15|-2.27,-0.99,4.75|55|4|4|5|5|5|**23**|Lantern aftermath: good.|
|78|Aftermath: wide, it waits|86.45–95.00|1.49,2.90,3.61|-2.11,-0.32,-7.36|55|4|4|5|5|5|**23**|End card (over the wide).|

### Patterns

- **The jungle (0–14 s)** is mostly fine. The problems are three low lenses on her: #2, #5 and #6.
- **The lip and the swallow (14–21 s)** read. They are busy, and a foreground tentacle blocks #15.
- **The gullet (21–55 s)** has two kinds of shot:
  - The x-ray sections (#22, #30, #36, #40, #42, #48–52) are the best-reading shots in the film.
  - The "from below" shots (#23, #29, #47) and the "her face" shots taken far down the tube (#26, #41, #43) are the weak ones. From below, you look up her legs. Down the tube, she's tiny or you see only the top of her head.
- **The stomach (55–81 s)** is where the film falls apart. 14 of its 24 shots score Rm 1–2:
  - The lens sits 0.75–0.9 m from her, so heads are cut and bodies fill the frame.
  - In three shots a spewer or tentacle covers her: #62, #67, #74.
  - Shots called "her face" often show no face: #55, #59, #71.
  - Sections 3 and 4 below show this is mostly the chamber's size, not the lens choice.

## 3. The stomach is too cramped

### Today's chamber

- An ellipsoid at `STO` with half-axes `STO_R = (1.55, 1.05, 1.3)`.
- The acid sits at `STO.y − 0.58`, so it is 1.55 m from the acid to the roof.
- When the walls clench, the axes shrink by (×0.8, ×0.88, ×0.8).

### Measured at each stomach shot

These were taken at each shot's middle by ray casts from her head against the drawn wall.

- Her bone height is 1.0–1.34 m. She is mostly crouched or held, about 1.15 m.

| shots | above her head | left / right | fore / aft | acid → roof at her | lens → her pelvis | lens → wall behind it |
|-|-|-|-|-|-|-|
| #53 the drop | 1.03 | 1.36 / 1.37 | 1.60 / 1.00 | 1.52 | 1.30 | 2.54 |
| #54–#69 (in the chamber, before the rise) | **0.27–0.42** | 0.82–1.36 / **0.59–1.09** | 1.6–2.25 / **0.28–0.49** | 1.42–1.58 | **0.77–1.73** | 0.51–2.14 |
| #70–#74 (acid rising) | 0.45–1.06 | 0.59–0.90 / 0.45–0.65 | 0.6–1.9 / 0.26–0.6 | 0.75–2.08 | 0.83–1.78 | 0.91–1.99 |
| #75 Under | 0.45 | 0.70 / 0.64 | 1.46 / 0.24 | 0.25 | 0.74 | 1.09 |

### What that means

- She has 0.3–0.4 m over her head and her back is 0.3 m from the wall behind it. That is about one head's height of free space.
- A medium shot of a 1.15 m crouched figure at fov 55 needs the lens about 1.2–1.4 m from her, plus room to see past the spewers.
- The far side of the chamber gives at most 1.6 m, and only along the long axis.
- So the director's lenses sit 0.75–0.9 m away. Heads are cut, and whatever hangs between the lens and her fills the frame.
- The mocks in section 4 are the proof: no lens I could place at #71, #74 or #75 shows her clearly at today's size.

### Proposal: make the chamber about 1.35× wider and 1.5× taller

| | today | proposed | effect |
|-|-|-|-|
| `STO_R` | 1.55, 1.05, 1.30 | **2.10, 1.55, 1.75** | |
| acid → roof (relaxed) | 1.55 m | ~2.3 m | ~1.0 m over her head (today 0.35) |
| side room at her head | 0.6–1.1 m | ~1.2–1.5 m | |
| lens → her, possible | ≤ 1.6 m | ~2.3 m | medium shots at fov 50–55 become possible |
| clench (x/z, y) | ×0.80, ×0.88 | **×0.62, ×0.70** | fully clenched ≈ (1.30, 1.09, 1.09): about today's relaxed size |

#### How the acid sits

Keep the pool at the same depth under her, not the same fraction of the chamber. One way is `POOL_Y0 = STO.y − STO_R.y·0.55` with her pose re-anchored to it. The extra height then goes above her, not into acid.

#### What it changes

- **The walls clenching.** The clench has to travel further: about 0.8 m of wall motion instead of 0.3 m. That is what makes "the walls close in" read; today it is hard to see. Two other settings scale with the chamber's size:
  - the ring waves in `12a3_sto_rings.js` (`STO_RG_LAM` 0.95 m apart, `STO_RG_UMIN`, `STO_RG_NS`);
  - the sleeve grid in `12a2_sto_sleeve.js`.

  Scale them with `STO_R`, or the wider chamber gets twice as many rings per wave.
- **The roof spewers** (`12dz_sprayers.js` SPW S1–S3: `len` 1.75 / 1.6 / 1.55, roots by `sprAt` direction from STO). They root on the wall, which moves about 0.5 m further up and out, so:
  - Either lengthen them by ~0.5 m (len 2.25 / 2.1 / 2.05), with the same hang point over her.
  - Or keep the lengths, so their mouths hang ~0.5 m higher, and let the gushes fall further. I prefer this: the fall reads better, the spewers stop filling the lens, and their extra drop on screen sells the size.

  Their mouths' targets (head, back, shoulder) are relative to her, so they don't change.
- **Tentacle reach** (`12c_tentacles.js` TN_SPEC: A/B 1.9, C 1.25, W 3.0, L1/L2 2.15 m). Their roots are on the wall and sit about 0.45–0.55 m further from her. Their lengths need about +25%: A/B 2.4, C 1.55, W 3.6, L 2.7. Points per tentacle (`n`) also go up about 25%, so their bends stay as smooth. That costs a little in the softbody step, though less than the 12a3 ring cost. The parked wall clamp at line 163 (`rho = 0.86 / …`) is a ratio of `STO_R`, so it scales on its own.

#### Other things that move

- The cardia and neck: `STO_TOP` rises 0.5 m, so the gullet's last segment either gets longer or bends in lower.
- The creature's body around the stomach. At ×1.35 I saw lenses run into outside meshes, so the outer body may need to grow too, or the x-ray sections will show the stomach poking through it.
- The camera lenses for #53–#76 are mostly placed relative to her and `STO`. They need a pass once the size changes.

#### If ×1.35 / ×1.5 is too much

The minimum I'd accept is (1.85, 1.35, 1.55), giving ~0.7 m over her head. Below that, the medium shots still don't fit.

## 4. The 10 to fix first

### How I picked them

- Lowest sum first, but every framing-rule break is included.
- Shots that only the resize can fix (#61, #73, #74) are folded into the stomach proposal instead.

### Lenses and mocks

- Lens positions are world coordinates at the time shown.
- They were placed relative to her: from her face direction, rotated to the first bearing that has room. The pose comes from the film.

| # | shot | problem | proposed lens (t: pos → target, fov) | mock |
|-|-|-|-|-|
| 2 | The last camp | rear-centred, low behind her | 5.15: (3.29, 1.15, −0.89) → (2.65, 0.96, 0.84), 55. Three-quarter front at head height, 1.8 m; she studies the camp | mock_02 ✓ |
| 5 | The poke | lens at knee height between her legs, looking up | 7.92: (0.29, 1.30, 0.37) → (1.76, 1.08, 1.03), 55. Eye level, 35° off her face, 1.6 m (#6 the same, with 10° more turn) | mock_05 ✓ |
| 23 | From below: her legs kick | looking up her legs | No inside-tube lens works: the tube is 0.5 m wide. Replace it with the section lens used by #22 (x-ray 2, side of the gullet, 1.25 m), held 0.6 s longer, so the kick reads in section. | none (no clean lens in the tube) |
| 29 | Drawn down (from below) | boot in the lens, looking up | 29.72: (−0.57, −4.97, −2.92) → (−1.02, −5.07, −3.35), 65. 0.6 m further up the tube, looking back down at her face | mock_29 ✓ |
| 47 | From below: the bulbs | half the frame is blurred wall, a leg pokes in | 50.0: (−0.72, −5.92, −3.08) → (−1.45, −5.95, −4.30), 55. Facing her at 1.3 m, level; she sits in the ring with the bulbs round her | mock_47 ✓ |
| 54 | Wide: where she is | rear-centred, looking up from below | 56.03: (−2.39, −6.61, −4.66) → (−1.96, −6.92, −5.42), 75. Front three-quarter at 0.9 m. fov 75 is a stopgap: at 1.5× size use 55 from 1.7 m | mock_54 ✓ |
| 62 | It toys with her | she's not in the frame (a tentacle fills it) | 63.65: (−2.73, −6.78, −4.98) → (−2.06, −7.02, −5.58), 70. 0.9 m, over the tentacle | mock_62 ✓ |
| 67 | It hangs over her | she's a sliver; the spewer blocks the rest | 68.05: (−1.17, −6.66, −5.67) → (−2.03, −7.04, −5.55), 70. 0.9 m, 0.3 m above her head, the spewer at the top edge | mock_67 ✓ |
| 71 | Spat back (her face) | no face; chest and legs fill the frame, 1.2 s | Best found: 72.3: (−1.71, −6.67, −4.71) → (−1.84, −7.12, −5.29), 75. Still blocked by a spewer. Needs the resize, then 1.3 m, face height, fov 50 | mock_71 ✗ blocked |
| 75 | Under | 4 s on her torso, centred, 0.74 m | Best found: 77.5, 0.6 m above her, fov 75. The tentacle mass blocks it. Needs the resize. Until then, split the 4 s: 1.5 s face, then the existing x-ray section | mock_75 ✗ blocked |

### Next in line

- **#59 "Die, just die":** mocked at 59.7: (−2.55, −6.84, −5.26) → (−1.95, −6.94, −5.62), fov 75. That gives her head and shoulder, but still not her face.
- **#55, #26, #43, #41:** the "her face" shots show no face.
- **#15:** a foreground tentacle blocks it.

### General rules

These are worth writing into `14_camera.js` as checks, the way `cam_survey`'s penalties already do.

- A shot named "her face" must have her head in the frame and facing within 60° of the lens.
- No lens below her pelvis with the view pitched up more than 15° while her pelvis is in frame. `cam_review.js` already flags this.
- No shot longer than 1.5 s where her pelvis or torso is centred and her head is out of the frame.
- Inside the stomach, the lens should be at least 1.2 m from her. That cannot be met until the chamber grows.
