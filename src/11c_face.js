/* ---------- the face: FACE (the shared contract), her emotional performance, and the detailed head's mapping ----------
   updateFace(P, t) writes FACE from scene time alone (a pure function: scrubbing, restarts and the escape branches never pop), then
   faceStep(P, t) (called from applyPoseCore) poses whatever face rig is present: the detailed head's bones + blend shapes (R.face), or,
   for a head that only has the legacy bones (R.mouth / R.pupils / R.lids / R.brows / R.ears), a plain mapping onto those.
   A head that wants to pose itself sets R.faceApply = (FACE, P, t) => { ... }: it is then called every time, right after FACE is written
   (the ears, which every head shares, are already posed from FACE.earsBack / earsUp by then).

   FACE, all 0..1 unless noted (docs/ARCHITECTURE.md):
     browL browR   raise (0.25 is her resting brow, 0 pressed low, 1 right up)      browKnit  angry / worried pinch      browSad  inner ends up
     lidL lidR     upper lid close (0 = flung wide, whites above the iris; 0.28 = resting; 1 = shut)      squint  lower lid up      blink
     eyeX eyeY     gaze in head space, -1..1 (+x her right, +y up)                  pupil  dilation (0 slit, 0.3 resting, 1 blown)
     jaw  open     mouthWide  corners out      mouthSmile  -1 frown .. 1 smile     snarl  upper lip up     teeth  clench, teeth shown
     cheek  raise  nose  scrunch      earsBack  earsUp      tear  wet eyes         viseme  "rest"|"A"|"E"|"O"|"U"|"M"|"F"
   Extras (optional; any head may ignore them):
     pucker  lips rounded forward (O / U)    pout  chin and lower lip pushed up    asym  -1..1, which side of the mouth works harder (+ her right)
     speak  0..1 while a line is being said  loud  0..1 how hard she is shouting it earL earR  -1..1 a twitch on top of earsBack / earsUp
     disgust  0..1 (round 20): revulsion, for a head with its own shapes for it (the PS1 head's mouth tiles); the fields above already carry it */
const FACE = { browL: 0.25, browR: 0.25, browKnit: 0, browSad: 0, lidL: 0.28, lidR: 0.28, squint: 0, eyeX: 0, eyeY: 0, pupil: 0.3, blink: 0, jaw: 0, mouthWide: 0, mouthSmile: 0,
  snarl: 0, teeth: 0, cheek: 0, nose: 0, earsBack: 0, earsUp: 0, tear: 0, viseme: "rest", pucker: 0, pout: 0, asym: 0, speak: 0, loud: 0, earL: 0, earR: 0, disgust: 0 };

/* ---- expressions: named poses of the whole face. Fields not given fall back to F_BASE. Performance-only fields:
   pant (breath in the mouth) · tremble (quiver in brows and lips) · dart (how hard the eyes flick about) · noBlink (suppress idle blinks) ---- */
const F_BASE = { browL: 0.25, browR: 0.25, browKnit: 0.1, browSad: 0, lidL: 0.28, lidR: 0.28, squint: 0, eyeX: 0, eyeY: 0, pupil: 0.3, jaw: 0, mouthWide: 0, mouthSmile: 0, snarl: 0, teeth: 0, cheek: 0, nose: 0,
  earsBack: 0, earsUp: 0.2, tear: 0, pucker: 0, pout: 0, asym: 0, pant: 0, tremble: 0, dart: 0.1, noBlink: 0 };
const F_KEYS = Object.keys(F_BASE);
const EXPR = {
  neutral:   {},
  // Act I
  irritated: { browL: 0.08, browR: 0.14, browKnit: 0.8, lidL: 0.42, lidR: 0.38, squint: 0.4, mouthSmile: -0.55, nose: 0.35, snarl: 0.18, asym: -0.5, earsBack: 0.4, earsUp: 0, jaw: 0.04, eyeY: -0.15 },
  hack:      { browL: 0.02, browR: 0.05, browKnit: 1, lidL: 0.5, lidR: 0.5, squint: 0.7, teeth: 0.75, snarl: 0.5, nose: 0.6, mouthWide: 0.5, earsBack: 0.6, earsUp: 0, cheek: 0.5, eyeX: -0.3, eyeY: -0.3 },
  calling:   { browL: 0.7, browR: 0.78, browKnit: 0.05, lidL: 0.16, lidR: 0.16, earsUp: 1, pupil: 0.4, jaw: 0.06, dart: 0.25, eyeY: 0.15 },
  curious:   { browL: 0.85, browR: 0.3, browKnit: 0.15, lidL: 0.14, lidR: 0.3, earsUp: 1, pupil: 0.45, jaw: 0.08, mouthSmile: 0.1, asym: 0.3, eyeY: -0.35, dart: 0.2 },
  pensive:   { browL: 0.4, browR: 0.3, browKnit: 0.45, browSad: 0.35, lidL: 0.32, lidR: 0.34, earsUp: 0.6, earsBack: 0.15, mouthSmile: -0.3, pout: 0.3, eyeY: -0.45, pupil: 0.4 },
  wary:      { browL: 0.5, browR: 0.36, browKnit: 0.55, browSad: 0.3, lidL: 0.18, lidR: 0.24, squint: 0.25, earsUp: 0.9, earsBack: 0.1, mouthSmile: -0.3, jaw: 0.05, pupil: 0.55, eyeY: -0.25, dart: 0.15, noBlink: 0.6 },
  peering:   { browL: 0.12, browR: 0.3, browKnit: 0.7, lidL: 0.4, lidR: 0.3, squint: 0.55, nose: 0.25, earsUp: 1, jaw: 0.1, mouthSmile: -0.15, pupil: 0.5, eyeY: -0.5, asym: 0.3, noBlink: 0.8 },
  uneasy:    { browL: 0.8, browR: 0.72, browKnit: 0.35, browSad: 0.6, lidL: 0.08, lidR: 0.1, earsUp: 0.3, earsBack: 0.5, jaw: 0.16, mouthSmile: -0.35, mouthWide: 0.2, pupil: 0.7, eyeY: -0.45, tremble: 0.3, noBlink: 1 },
  // Act II
  shock:     { browL: 1, browR: 1, browKnit: 0.2, browSad: 0.5, lidL: 0, lidR: 0, pupil: 0.05, jaw: 1, mouthWide: 0.45, snarl: 0.3, earsBack: 1, earsUp: 0, eyeY: 0.35, noBlink: 1, dart: 0 },
  terror:    { browL: 0.9, browR: 0.82, browKnit: 0.45, browSad: 0.85, lidL: 0.02, lidR: 0.02, pupil: 0.95, jaw: 0.5, mouthWide: 0.7, mouthSmile: -0.4, snarl: 0.2, earsBack: 1, earsUp: 0, tear: 0.25, pant: 1, dart: 0.8, tremble: 0.4, noBlink: 1 },
  scream:    { browL: 0.95, browR: 0.9, browKnit: 0.5, browSad: 0.8, lidL: 0.05, lidR: 0.05, squint: 0.2, pupil: 0.9, jaw: 1, mouthWide: 0.6, snarl: 0.45, cheek: 0.4, earsBack: 1, earsUp: 0, tear: 0.35, noBlink: 1, dart: 0.3, tremble: 0.3 },
  wince:     { browL: 0.1, browR: 0.1, browKnit: 1, browSad: 0.3, lidL: 0.95, lidR: 0.95, squint: 1, teeth: 0.9, snarl: 0.5, nose: 0.7, cheek: 0.9, mouthWide: 0.6, earsBack: 1, earsUp: 0 },
  anger:     { browL: 0.04, browR: 0.1, browKnit: 1, lidL: 0.32, lidR: 0.3, squint: 0.5, snarl: 0.75, teeth: 0.55, nose: 0.7, mouthWide: 0.4, mouthSmile: -0.3, asym: 0.4, pupil: 0.35, earsBack: 0.85, earsUp: 0, cheek: 0.3, eyeX: 0, eyeY: -0.2, noBlink: 1, pant: 0.4 },
  defiant:   { browL: 0, browR: 0.14, browKnit: 1, lidL: 0.34, lidR: 0.26, squint: 0.55, snarl: 0.95, teeth: 0.85, nose: 0.8, mouthWide: 0.75, mouthSmile: 0.3, asym: 0.5, pupil: 0.25, earsBack: 0.6, earsUp: 0.2, cheek: 0.7, noBlink: 1 },
  pain:      { browL: 0.3, browR: 0.2, browKnit: 0.95, browSad: 0.65, lidL: 0.6, lidR: 0.75, squint: 0.85, teeth: 0.8, snarl: 0.45, nose: 0.6, cheek: 0.8, mouthWide: 0.7, mouthSmile: -0.4, earsBack: 1, earsUp: 0, tear: 0.4, asym: -0.4, tremble: 0.6 },
  panic:     { browL: 0.95, browR: 0.88, browKnit: 0.6, browSad: 1, lidL: 0.04, lidR: 0.06, pupil: 1, jaw: 0.35, mouthWide: 0.5, mouthSmile: -0.7, earsBack: 1, earsUp: 0, tear: 0.5, pant: 1, dart: 1, tremble: 0.7, noBlink: 0.7 },
  // Act III
  strain:    { browL: 0.1, browR: 0.06, browKnit: 1, browSad: 0.3, lidL: 0.55, lidR: 0.62, squint: 0.9, teeth: 1, snarl: 0.6, nose: 0.6, cheek: 0.9, mouthWide: 0.8, mouthSmile: -0.2, earsBack: 0.9, earsUp: 0, tear: 0.3, tremble: 1, pupil: 0.4, eyeY: 0.5, noBlink: 1 },
  reaching:  { browL: 0.7, browR: 0.6, browKnit: 0.7, browSad: 0.6, lidL: 0.1, lidR: 0.12, squint: 0.3, teeth: 0.5, jaw: 0.2, mouthWide: 0.5, earsBack: 0.8, earsUp: 0, tear: 0.35, pupil: 0.7, eyeY: 0.75, tremble: 0.6, noBlink: 1, pant: 0.6 },
  despair:   { browL: 0.75, browR: 0.7, browKnit: 0.7, browSad: 1, lidL: 0.2, lidR: 0.24, squint: 0.4, jaw: 0.4, mouthWide: 0.45, mouthSmile: -1, pout: 0.6, cheek: 0.4, earsBack: 1, earsUp: 0, tear: 0.75, pupil: 0.8, tremble: 0.9, pant: 0.7, dart: 0.5, eyeY: 0.3 },
  feral:     { browL: 0, browR: 0, browKnit: 1, lidL: 0.4, lidR: 0.4, squint: 0.75, snarl: 1, teeth: 1, nose: 1, cheek: 0.8, mouthWide: 0.7, pupil: 0, earsBack: 1, earsUp: 0, tear: 0.4, noBlink: 1, tremble: 0.5, eyeY: -0.4 },
  pleading:  { browL: 1, browR: 0.95, browKnit: 0.55, browSad: 1, lidL: 0.06, lidR: 0.08, squint: 0.15, jaw: 0.25, mouthSmile: -0.85, mouthWide: 0.25, pout: 0.9, earsBack: 1, earsUp: 0, tear: 1, pupil: 0.9, eyeY: 0.85, tremble: 1, noBlink: 0.8, pant: 0.5 },
  hopeless:  { browL: 0.7, browR: 0.66, browKnit: 0.4, browSad: 1, lidL: 0.34, lidR: 0.36, jaw: 0.14, mouthSmile: -1, pout: 0.8, earsBack: 1, earsUp: 0, tear: 1, pupil: 0.85, eyeY: 0.6, tremble: 0.8, noBlink: 0.6 },
  // Act IV
  darkFear:  { browL: 0.85, browR: 0.8, browKnit: 0.5, browSad: 0.9, lidL: 0.03, lidR: 0.03, pupil: 1, jaw: 0.18, mouthSmile: -0.6, mouthWide: 0.2, earsBack: 0.8, earsUp: 0.2, tear: 0.6, pant: 0.8, dart: 1, tremble: 0.8, noBlink: 0.8 },
  crushed:   { browL: 0.15, browR: 0.2, browKnit: 1, browSad: 0.7, lidL: 0.9, lidR: 0.85, squint: 1, teeth: 0.9, snarl: 0.4, nose: 0.7, cheek: 1, mouthWide: 0.65, mouthSmile: -0.5, earsBack: 1, earsUp: 0, tear: 0.7, tremble: 1, asym: 0.3 },
  gritted:   { browL: 0.12, browR: 0.08, browKnit: 1, browSad: 0.55, lidL: 0.42, lidR: 0.5, squint: 0.8, teeth: 1, jaw: 0, snarl: 0.7, nose: 0.75, cheek: 0.85, mouthWide: 0.9, mouthSmile: -0.35, earsBack: 1, earsUp: 0, tear: 0.75, tremble: 1, asym: -0.3, pupil: 0.5, noBlink: 0.6 },
  gasp:      { browL: 1, browR: 0.95, browKnit: 0.35, browSad: 0.8, lidL: 0.02, lidR: 0.04, pupil: 0.95, jaw: 0.85, mouthWide: 0.3, pucker: 0.45, mouthSmile: -0.3, cheek: 0.2, earsBack: 0.9, earsUp: 0, tear: 0.85, pant: 1, tremble: 0.6, eyeY: 0.6, noBlink: 1 },
  choking:   { browL: 0.9, browR: 0.8, browKnit: 0.8, browSad: 0.9, lidL: 0, lidR: 0, pupil: 0.15, squint: 0.2, jaw: 0.3, teeth: 0.3, mouthWide: 0.5, mouthSmile: -0.5, cheek: 0.9, earsBack: 1, earsUp: 0, tear: 0.8, tremble: 1, noBlink: 1 },
  horror:    { browL: 0.8, browR: 0.7, browKnit: 0.85, browSad: 0.85, lidL: 0.05, lidR: 0.08, pupil: 0.85, jaw: 0.3, snarl: 0.55, nose: 0.85, mouthSmile: -0.8, mouthWide: 0.4, earsBack: 1, earsUp: 0, tear: 0.7, dart: 0.9, tremble: 0.8, pant: 0.9, noBlink: 0.8, eyeY: -0.5 },
  dread:     { browL: 0.95, browR: 0.9, browKnit: 0.5, browSad: 1, lidL: 0, lidR: 0.02, pupil: 1, jaw: 0.28, mouthSmile: -0.7, mouthWide: 0.3, earsBack: 1, earsUp: 0, tear: 0.75, eyeY: -0.85, tremble: 0.9, noBlink: 1, pant: 0.6 },
  retch:     { browL: 0.2, browR: 0.25, browKnit: 0.9, browSad: 0.6, lidL: 0.88, lidR: 0.92, squint: 0.9, jaw: 0.5, nose: 0.9, snarl: 0.4, mouthSmile: -0.8, cheek: 0.7, earsBack: 1, earsUp: 0, tear: 0.8, tremble: 0.6, pant: 0.6 },
  denial:    { browL: 0.7, browR: 0.75, browKnit: 0.6, browSad: 1, lidL: 0.3, lidR: 0.28, squint: 0.35, jaw: 0.12, mouthSmile: -0.9, pout: 0.7, earsBack: 1, earsUp: 0, tear: 0.9, tremble: 1, dart: 0.7, pant: 0.7, eyeY: -0.3 },
  fury:      { browL: 0, browR: 0.05, browKnit: 1, browSad: 0.15, lidL: 0.22, lidR: 0.25, squint: 0.55, snarl: 0.9, teeth: 0.5, nose: 0.9, jaw: 0.35, mouthWide: 0.7, cheek: 0.6, pupil: 0.2, earsBack: 1, earsUp: 0, tear: 0.85, noBlink: 1, tremble: 0.5, pant: 0.8, eyeY: 0.2 },
  breaking:  { browL: 0.6, browR: 0.5, browKnit: 0.9, browSad: 0.95, lidL: 0.3, lidR: 0.36, squint: 0.6, jaw: 0.45, mouthWide: 0.6, mouthSmile: -0.9, snarl: 0.3, cheek: 0.6, earsBack: 1, earsUp: 0, tear: 1, tremble: 1, pant: 0.9, eyeY: 0.45 },
  spotted:   { browL: 0.9, browR: 0.8, browKnit: 0.3, browSad: 0.3, lidL: 0.05, lidR: 0.05, pupil: 0.6, jaw: 0.12, earsBack: 0.5, earsUp: 0.6, tear: 0.7, eyeX: -0.9, eyeY: -0.5, noBlink: 1, pant: 0.4 },
  killing:   { browL: 0, browR: 0, browKnit: 1, lidL: 0.3, lidR: 0.38, squint: 0.7, snarl: 1, teeth: 0.9, nose: 1, cheek: 0.8, mouthWide: 0.85, jaw: 0.25, pupil: 0.05, earsBack: 1, earsUp: 0, tear: 0.8, asym: 0.4, noBlink: 1, tremble: 0.6 },
  spent:     { browL: 0.5, browR: 0.42, browKnit: 0.35, browSad: 1, lidL: 0.6, lidR: 0.66, squint: 0.2, jaw: 0.24, mouthSmile: -0.75, pout: 0.5, earsBack: 0.75, earsUp: 0, tear: 0.9, pupil: 0.75, eyeX: 0.15, eyeY: -0.5, pant: 0.9, tremble: 0.5, dart: 0.15 },
  alarm:     { browL: 0.95, browR: 0.9, browKnit: 0.55, browSad: 0.85, lidL: 0.02, lidR: 0.02, pupil: 0.95, jaw: 0.4, mouthWide: 0.5, mouthSmile: -0.6, earsBack: 1, earsUp: 0, tear: 0.9, eyeY: -0.9, dart: 0.9, tremble: 0.8, noBlink: 1, pant: 1 },
  burning:   { browL: 0.25, browR: 0.15, browKnit: 1, browSad: 0.8, lidL: 0.85, lidR: 0.95, squint: 1, teeth: 0.7, jaw: 0.55, snarl: 0.6, nose: 0.9, cheek: 1, mouthWide: 0.8, mouthSmile: -0.6, earsBack: 1, earsUp: 0, tear: 1, tremble: 1, asym: -0.4 },
  lastPlea:  { browL: 1, browR: 1, browKnit: 0.6, browSad: 1, lidL: 0.1, lidR: 0.14, squint: 0.3, jaw: 0.5, mouthSmile: -0.9, mouthWide: 0.35, pout: 0.8, earsBack: 1, earsUp: 0, tear: 1, pupil: 1, eyeY: 1, tremble: 1, pant: 1, noBlink: 0.8 },
  fading:    { browL: 0.55, browR: 0.5, browKnit: 0.25, browSad: 1, lidL: 0.72, lidR: 0.78, jaw: 0.14, mouthSmile: -0.6, pout: 0.4, earsBack: 0.7, earsUp: 0, tear: 1, pupil: 0.9, eyeY: 0.35, tremble: 0.3, pant: 0.3 },
  under:     { browL: 0.3, browR: 0.3, browKnit: 0.9, browSad: 0.7, lidL: 1, lidR: 1, squint: 1, cheek: 1, pucker: 0.7, jaw: 0.02, nose: 0.6, earsBack: 1, earsUp: 0, tear: 0.6, tremble: 0.7 },
  gone:      { browL: 0.32, browR: 0.3, browKnit: 0.05, browSad: 0.45, lidL: 0.8, lidR: 0.86, jaw: 0.2, mouthSmile: -0.15, earsBack: 0.55, earsUp: 0, tear: 0.4, pupil: 1, eyeY: -0.2, dart: 0 },
  // the escape branches
  roar:      { browL: 0, browR: 0.05, browKnit: 1, lidL: 0.3, lidR: 0.3, squint: 0.6, snarl: 1, jaw: 0.9, mouthWide: 0.8, nose: 1, cheek: 0.7, pupil: 0.15, earsBack: 1, earsUp: 0, tear: 0.5, noBlink: 1, tremble: 0.5 },
  gasping:   { browL: 0.7, browR: 0.62, browKnit: 0.5, browSad: 0.75, lidL: 0.12, lidR: 0.16, pupil: 0.8, jaw: 0.45, mouthWide: 0.35, mouthSmile: -0.3, earsBack: 0.8, earsUp: 0, tear: 0.6, pant: 1, dart: 0.6, tremble: 0.5, eyeY: 0.1 },
  disbelief: { browL: 0.9, browR: 0.7, browKnit: 0.3, browSad: 0.6, lidL: 0.1, lidR: 0.14, pupil: 0.6, jaw: 0.3, mouthSmile: 0.05, earsBack: 0.4, earsUp: 0.5, tear: 0.6, pant: 1, dart: 0.4, tremble: 0.4 },
  grimRelief:{ browL: 0.18, browR: 0.5, browKnit: 0.55, browSad: 0.25, lidL: 0.42, lidR: 0.32, squint: 0.4, jaw: 0.12, mouthSmile: 0.45, mouthWide: 0.3, asym: 0.7, cheek: 0.4, earsBack: 0.25, earsUp: 0.7, tear: 0.45, pant: 0.8, pupil: 0.4, tremble: 0.2 },
  softRelief:{ browL: 0.5, browR: 0.55, browKnit: 0.15, browSad: 0.5, lidL: 0.4, lidR: 0.38, squint: 0.5, jaw: 0.14, mouthSmile: 0.65, mouthWide: 0.35, asym: 0.3, cheek: 0.7, earsBack: 0.1, earsUp: 0.8, tear: 0.55, pant: 0.6, pupil: 0.45 },
  laughing:  { browL: 0.75, browR: 0.7, browKnit: 0.35, browSad: 0.9, lidL: 0.82, lidR: 0.88, squint: 1, jaw: 0.4, mouthSmile: 1, mouthWide: 0.75, cheek: 1, snarl: 0.3, earsBack: 0.5, earsUp: 0.3, tear: 1, pant: 0.9, tremble: 0.6 },
  wry:       { browL: 0.9, browR: 0.2, browKnit: 0.3, browSad: 0.2, lidL: 0.3, lidR: 0.46, squint: 0.45, jaw: 0.1, mouthSmile: 0.8, mouthWide: 0.4, asym: 0.8, cheek: 0.6, snarl: 0.25, earsBack: 0.1, earsUp: 0.9, tear: 0.6, pant: 0.5, pupil: 0.45, eyeX: 0.25, eyeY: 0.55 },
};
if (FACE20) Object.assign(EXPR, {   // (round 20, face20: fear, horror, disgust, effort, pain and exhaustion only)
  // revulsion: nose wrinkled hard, the upper lip lifted off gum and teeth on one side, the mouth dragged wide and down, both eyes screwed shut (face20 opens the far one wide when she has to look)
  disgust:   { browL: 0, browR: 0.06, browKnit: 1, browSad: 0.15, lidL: 1, lidR: 1, squint: 1, nose: 1, snarl: 1, teeth: 0.55, jaw: 0.24, mouthWide: 0.8, mouthSmile: -1, pout: 0.2, cheek: 1, asym: 0.8, earsBack: 1, earsUp: 0, tear: 0.7, pupil: 0.35, tremble: 0.15, noBlink: 1, dart: 0 },
  // she cannot look away from it as it comes: eyes pinned wide on it, brows up and knotted, the mouth dragged wide and down off her teeth, the nose starting to wrinkle
  horrorWatch: { browL: 1, browR: 0.94, browKnit: 0.75, browSad: 0.9, lidL: 0, lidR: 0, pupil: 0.95, jaw: 0.5, teeth: 0.35, mouthWide: 0.95, mouthSmile: -0.85, snarl: 0.45, nose: 0.55, cheek: 0.3, earsBack: 0.85, earsUp: 0, tear: 0.8, tremble: 0.2, noBlink: 1, dart: 0 },
  // under the spray: everything shut, lips sealed against it
  sprayed:   { browL: 0.08, browR: 0.1, browKnit: 1, browSad: 0.5, lidL: 1, lidR: 1, squint: 1, nose: 0.85, snarl: 0.3, jaw: 0, mouthWide: 0.3, mouthSmile: -0.8, pout: 0.85, cheek: 1, earsBack: 1, earsUp: 0, tear: 0.6, noBlink: 1, dart: 0 },
  // spent: heaving for air with nothing left, lids heavy, brows slack and sad, the jaw hung, ears drooped
  heaving:   { browL: 0.42, browR: 0.36, browKnit: 0.45, browSad: 1, lidL: 0.52, lidR: 0.58, squint: 0.25, jaw: 0.42, mouthWide: 0.2, mouthSmile: -0.7, pout: 0.2, cheek: 0.1, earsBack: 0.7, earsUp: 0, tear: 0.8, pupil: 0.7, eyeY: -0.3, pant: 1, tremble: 0.2, dart: 0.05, noBlink: 0 },
});
if (FOPT.ear !== "D") for (const k of ["strain", "gritted", "crushed", "pain"]) EXPR[k] = Object.assign({}, EXPR[k], { earsBack: 0.5 });   // (round 17: effort lays the new ears halfway back; fear and the scream pin them flat)
if (FACE20) EXPR.defiant = Object.assign({}, EXPR.defiant, { mouthSmile: -0.3, snarl: 1, teeth: 1 });   // (round 20: no grin at the slash: a fierce bared-teeth snarl of effort and defiance)
const fExpr = (name, over) => Object.assign({}, F_BASE, EXPR[name], over || null);
/* ---- the performance: [time, expression, how long the face takes to get there, spring damping (lower = snappier, with overshoot), overrides].
   Each key springs the whole face toward its expression; later keys take over from wherever the face has got to. ---- */
const FACE_TRACK = [
  [-1, "irritated", 0.3, 0.8],
  [T_SWIPE1 + 0.3, "irritated", 0.3, 0.7, { eyeX: 0.3 }],
  [2.95, "calling", 0.28, 0.6, { eyeX: -0.5 }],                           // "Hello?": ears up, brows up, looking about
  [3.45, "calling", 0.3, 0.7, { eyeX: 0.6, jaw: 0.1 }],
  [3.9, "wary", 0.4, 0.75, { eyeY: 0, eyeX: 0.2 }],
  [T_GEAR - 0.05, "curious", 0.4, 0.6],                                    // the camp: one brow cocked, reading the pack
  [5.05, "pensive", 0.5, 0.8],                                             // "…somebody camped here." and they are not here now
  // (face20 batch 7; when open21's camp acting (CAMPACT) is on, its keys below are used instead: its head sink, swallow and hand tell the story) "The last camp (her face)": she was one held face for 1.5 s. She reads it: down at the bones, across to the
  // pack, a look round the clearing with her ears up (whoever it was is not here), back down with her mouth set. Unease only, no fear yet
  ...(FACE20 && CAMP_X > 0 && !CAMPACT ? [
    [T_CAMP - 0.12, "pensive", 0.22, 0.7, { eyeY: -0.6, eyeX: -0.35, browKnit: 0.5 }],
    [T_CAMP + 0.5, "curious", 0.16, 0.6, { eyeY: -0.45, eyeX: 0.55, browKnit: 0.35 }],
    [T_CAMP + 0.86, "wary", 0.2, 0.7, { eyeY: 0.15, eyeX: -0.7, earsUp: 1, earsBack: 0, browL: 0.55, browR: 0.5 }],
    [T_CAMP + 1.2, "uneasy", 0.24, 0.75, { eyeY: -0.5, eyeX: 0.1, jaw: 0, browSad: 0.4 }]] : []),
  ...(CAMPACT ? [[T_CAMP + 0.12, "pensive", 0.3, 0.6, { eyeY: -0.75, browSad: 0.6 }], [T_CAMP + 0.56, "pensive", 0.14, 0.5, { eyeY: -0.75, browSad: 0.6, lidL: 0.55, lidR: 0.55, mouthSmile: -0.5, jaw: 0 }],   // (open21: eyes on the skull; the swallow)
    [T_CAMP + 0.98, "uneasy", 0.3, 0.6, { eyeY: 0.3 }]] : []),                                          // her eyes come up
  [T_SEE - 0.12, "wary", 0.22, 0.5, { eyeX: 0.7, eyeY: 0.1, lidL: 0.08, lidR: 0.1, browL: 0.7, browR: 0.6 }],   // the double take
  [T_SEE + 0.45, "wary", 0.4, 0.75],
  [T_KNEEL - 0.1, "peering", 0.45, 0.7],                                   // "…is that a bone?"
  [T_POKE + 0.05, "peering", 0.2, 0.7, { browL: 0.4, browR: 0.5, jaw: 0.14 }],
  [T_TWITCH, "uneasy", 0.14, 0.4],                                         // it twitched. "…it's warm."
  [T_BURST - 0.22, "uneasy", 0.15, 0.6, { eyeY: 0.1, lidL: 0.02, lidR: 0.02, browKnit: 0.6, jaw: 0.22 }],   // she hears it coming a beat before it comes
  // Act II
  [T_BURST, "shock", 0.07, 0.35],
  [T_BURST + 0.28, "scream", 0.2, 0.55, { pupil: 0.6 }],
  [T_SCRAMBLE + 0.05, "terror", 0.25, 0.6, { teeth: 0.5, jaw: 0.15, squint: 0.3 }],   // scrambling up: effort through the fear
  [T_FLEE - 0.05, "terror", 0.2, 0.6, { eyeX: -0.2 }],
  [T_FLEE + 0.08, "terror", 0.1, 0.6, { eyeX: 0.9, eyeY: -0.1 }],          // the glance back
  [T_FLEE + 0.3, "terror", 0.12, 0.6],
  [T_WHIP - 0.1, "wince", 0.1, 0.5, { lidL: 0.7, lidR: 0.8, jaw: 0.3, teeth: 0.4 }],   // ducking the whip
  [T_WHIP + 0.14, "terror", 0.15, 0.55],
  [T_LOG - 0.16, "terror", 0.12, 0.6, { teeth: 0.7, jaw: 0.1, browKnit: 0.9, squint: 0.4, eyeY: -0.5 }],   // the vault: jaw set, eyes on the log
  [T_LOG + 0.12, "terror", 0.15, 0.6],
  [T_TRIP, "shock", 0.08, 0.4, { pupil: 0.8, eyeY: -0.2 }],                // "No—!"
  [T_TRIP + 0.33, "wince", 0.1, 0.5],                                      // the ground
  [T_PRONE + 0.02, "panic", 0.22, 0.55, { eyeX: 0.5 }],
  [T_PRONE + 0.15, "anger", 0.25, 0.55, { browSad: 0.4, tear: 0.3 }],      // "Get— OFF—": the fear turns
  [T_SLASH - 0.42, "defiant", 0.22, 0.5, { jaw: 0.05, eyeX: -0.6, eyeY: -0.3 }],   // winding up: eyes on the vine, teeth bared
  [T_SLASH + 0.02, "defiant", 0.1, 0.4, { jaw: 0.5, mouthSmile: FACE20 ? -0.2 : 0.55, teeth: 0.4 }],   // "HA!"
  // (open20, the taunt: the grin goes as she hears them, she watches them stand up over her, flinches from the feint, hacks at it, and knows)
  ...(OPEN_X > 0 ? [[T_TAUNT + 0.15, "uneasy", 0.25, 0.5, { eyeY: 0.3 }], [T_TAUNT + 0.75, "dread", 0.3, 0.6, { eyeY: 0.65 }], [TAUNT_FEINT - 0.02, "wince", 0.07, 0.4],
    [TAUNT_FEINT + (HACK21 ? 0.13 : 0.22), "defiant", 0.12, 0.45, { jaw: 0.45, eyeY: 0.4 }], ...(MISS_X > 0 ? [[T_MISS + 0.03, "dread", 0.1, 0.5, { eyeY: 0.6 }]] : []), [tauntI(TAUNT_FEINT + (HACK21 ? 1.02 : 0.75)), "terror", 0.25, 0.55, { eyeY: 0.5 }]].map((c) => (HACK21 && c[4] ? [c[0], c[1], c[2], c[3], Object.assign({ eyeX: -0.45 }, c[4])] : c)) : []),   // (open21, the hack re-posed: her eyes are on it, to her left; the snarl comes with the wind-up)
  [T_WRIST - 0.04, "shock", 0.08, 0.4, { jaw: 0.7, eyeX: -0.5, eyeY: 0.3, pupil: 0.7 }],   // the grin dies
  [T_WRIST + 0.22, "pain", 0.2, 0.55, { eyeX: -0.5, lidL: 0.4, lidR: 0.5 }],   // "My arm— let GO—"
  [T_WAIST - 0.02, "shock", 0.08, 0.45, { pupil: 0.9 }],
  [T_WAIST + 0.25, "panic", 0.2, 0.55],                                    // "No, no, no, no—"
  // Act III
  [T_EDGE + 0.1, "scream", 0.2, 0.55, { eyeY: -0.6 }],                     // over the lip
  [T_HANG - 0.12, "strain", 0.2, 0.5, { eyeY: 0.2 }],                      // "Hold on… HOLD ON—"
  [T_ANCHOR - 0.3, "reaching", 0.18, 0.5, { eyeX: -0.3 }],                 // she sees the root
  [T_ANCHOR + 0.08, "strain", 0.18, 0.5, { browSad: 0.5, eyeY: 0.7 }],     // "Come ON—"
  [T_ANCHOR + 0.5, "strain", 0.15, 0.5, { lidL: 0.85, lidR: 0.9, eyeY: 0.3 }],   // everything she has, eyes screwed shut
  [T_POP - 0.02, "shock", 0.06, 0.35, { eyeY: 0.6 }],                      // the root gives. "NO—"
  [T_POP + 0.22, "scream", 0.15, 0.55, { eyeY: 0.5 }],
  [T_DEEP + 0.2, "strain", 0.22, 0.5, { tear: 0.5 }],                      // hauling herself back up, hand over hand
  [T_YANK - 0.1, "shock", 0.08, 0.4, { eyeY: -0.4, tear: 0.6 }],           // yanked down again
  [T_YANK + 0.12, "despair", 0.18, 0.55],                                  // "Not like this— not like THIS—"
  [T_TOOTH - 0.02, "pain", 0.08, 0.45, { tear: 0.8, eyeX: 0.4 }],          // the fang
  [T_TOOTH + 0.2, "despair", 0.15, 0.55, { squint: 0.8, lidL: 0.5, lidR: 0.55, tear: 0.9 }],   // "I can't— I CAN'T—"
  [T_BITE - 0.08, "feral", 0.14, 0.45, { jaw: 0.9, teeth: 0, snarl: 1 }],  // jaws wide for the bite
  [T_BITEHIT - 0.02, "feral", 0.06, 0.4, { jaw: 0.12 }],                   // clamped, shaking it: *RRGH*
  [T_BITEHIT + 0.26, "pleading", 0.2, 0.55, { jaw: 0.45, eyeY: 0.4 }],     // it didn't even notice
  [T_LUNGE + 0.02, "pleading", 0.15, 0.6],                                 // "Please—"
  [T_POV, "hopeless", 0.3, 0.7],                                           // "…no…": the sky closing
  [T_SNAP - 0.12, "wince", 0.1, 0.5, { tear: 1, browSad: 0.9 }],
  // Act IV
  [T_BLACK0 + 0.1, "darkFear", 0.3, 0.6, { eyeY: 0.7 }],                   // eyes on the shut jaws
  [T_IN + 0.3, "darkFear", 0.2, 0.6, { eyeX: 0.7, eyeY: 0.1 }],
  [T_GULP - 0.35, "dread", 0.14, 0.5],                                     // "…what's UNDER me—"
  [T_GULP + 0.02, "scream", 0.1, 0.45, { eyeY: 0.7, tear: 0.7 }],          // "NO— NO NO NO—"
  ...(GULP_X > 0 ? [[T_GULP + GULP_H + 0.06, "choking", 0.1, 0.4, { eyeY: 0.8, tear: 0.7 }],                 // open21, the gulp look: the throat shuts on her chest
    [T_GULP + GULP_H + 0.34, "pleading", 0.16, 0.5, { eyeY: 1, tear: 0.8, pupil: 0.9 }],                    // eyes straight up the pit, at the shut jaws
    [T_GULP + GULP_H + 0.62, "strain", 0.14, 0.5, { eyeY: 0.8, tear: 0.8 }]] : []),                         // she shoves up against the wall
  [T_THROAT + 0.5, "choking", 0.1, 0.45, { eyeY: 0.8, tear: 0.75 }],         // the throat clamps back on her chest, her arms still up over its lip
  [T_THROAT + 0.68, "crushed", 0.1, 0.45, { lidL: 0.6, lidR: 0.55 }],        // the first wave lands on her and drives her through
  [T_THROAT + 1.05, "panic", 0.2, 0.6, { tear: 0.75, eyeX: -0.6 }],          // stuck in the ring: claustrophobia, eyes everywhere
  [T_THROAT + 1.3, "strain", 0.14, 0.5, { eyeY: 0.7, tear: 0.8 }],           // "It won't— let GO of me—": it bites again
  [T_THROAT + 1.75, "reaching", 0.18, 0.55, { eyeY: 1, tear: 0.85 }],        // her hand straight back up for the way out
  [T_THROAT + 2.1, "pleading", 0.15, 0.5, { eyeY: 1, tear: 0.9, pupil: 0.9 }],   // it slips her back up: "I can— I can reach—"
  [T_THROAT + 2.72, "crushed", 0.1, 0.45, { jaw: 0.2 }],                     // it bites down and takes her
  [T_SQUEEZE - 0.3, "panic", 0.15, 0.6, { jaw: 0.6, pucker: 0.3, eyeY: 0.5, tear: 0.8 }],   // "I can't— I can't breathe—"
  [T_SQUEEZE + 0.06, "crushed", 0.12, 0.45],                               // the squeeze
  [T_SQUEEZE + 0.5, "choking", 0.12, 0.45],                                // "*hhk—*"
  [T_SQUEEZE + 0.95, "gritted", 0.15, 0.5, { eyeY: 0.4 }],                // held in the ring: teeth gritted, straining elbows-out between its beats
  [T_SQUEEZE + 1.35, "crushed", 0.12, 0.5, { lidL: 0.6, lidR: 0.7 }],      // and it beats it out of her again
  [T_SHOVE - 0.04, "panic", 0.1, 0.5, { jaw: 0.7, tear: 0.8, eyeY: 0.7 }],  // shoved on down the tube
  [T_SHOVE + 0.3, "horror", 0.2, 0.55],                                    // "…it's moving me. It's MOVING me—"
  [T_BRACE - 0.12, "strain", 0.14, 0.5, { eyeY: 0.85, tear: 0.7 }],        // she jams herself into the walls and claws back up: eyes up the tube
  [T_BRACE + 0.55, "gritted", 0.16, 0.5, { eyeY: 0.9, lidL: 0.3, lidR: 0.36 }],   // "Up— get UP—", a hand's width at a time
  [T_SLIP - 0.04, "panic", 0.07, 0.4, { jaw: 0.85, pupil: 1, eyeY: 0.9, tear: 0.9 }],   // it takes her back down: "No— no no NO—"
  [T_SLIP + 0.7, "panic", 0.22, 0.6, { tear: 0.95, eyeX: 0.5 }],
  [T_VALVE - 0.05, "crushed", 0.1, 0.45, { eyeY: -0.4 }],                // the valve's ring has her shoulders: chin driven down
  [T_VALVE + 0.45, "gritted", 0.15, 0.5, { tear: 0.9 }],
  [T_VALVE + 0.85, "scream", 0.1, 0.45, { eyeY: 0.8, tear: 0.9 }],         // it rides down onto her hips: her face comes up
  [T_VALVE + 1.4, "strain", 0.14, 0.5, { eyeY: 0.6 }],
  [T_VALVE + 1.72, "crushed", 0.1, 0.45],                                  // forced through the collar
  [T_DUCT + 0.3, "panic", 0.2, 0.6, { tear: 0.9, eyeX: 0.5 }],             // "Where is it taking me—"
  [T_DUCT + 1.0, "horror", 0.2, 0.55, { eyeX: -0.5 }],
  [T_POCKET + 0.3, "dread", 0.15, 0.5, { eyeX: -0.8, eyeY: 0.2 }],         // her lamp finds the side chamber: "What's IN there—"
  [T_POCKET + 1.05, "strain", 0.12, 0.5, { eyeX: -0.6 }],                  // "No— hold— HOLD—"
  [T_POCKET + 1.68, "panic", 0.08, 0.45, { jaw: 0.85, tear: 0.95 }],       // torn away on the beat
  [T_FOLDS + 0.45, "burning", 0.25, 0.6, { tear: 1 }],                     // "…it burns…"
  [T_FOLDS + 1.3, "pain", 0.2, 0.55],
  [T_RELIEF + 0.08, "gasping", 0.12, 0.5, { tear: 0.95 }],                // the walls go slack: air
  [T_RELIEF + 0.75, "reaching", 0.2, 0.55, { eyeY: 0.9, tear: 0.95 }],    // "…it stopped… go— GO—": back up the tube, hand over hand
  ...(GSF_X > 0 ? [[GSF_T - 0.5, "alarm", 0.12, 0.5, { tear: 0.95 }], [GSF_T + 0.01, "wince", 0.12, 0.4, { jaw: 0, lidL: 1, lidR: 1, tear: 1, mouthSmile: -1, mouthWide: 0.15, cheek: 0.3, teeth: 0.35, snarl: 0.8, browSad: 0.8 }], [GSF_T + 0.78, "pain", 0.18, 0.5, { lidL: 0.9, lidR: 0.95, tear: 1 }]] : []),   // (parent, 15d GSF: the nozzle ahead of her swells; it spits in her face: eyes and mouth shut, teeth set; it stings)
  [T_SLAM - 0.02, "crushed", 0.06, 0.4, { jaw: 0.3 }],                     // the ring behind her slams down
  [T_SLAM + 0.3, "panic", 0.12, 0.5, { jaw: 0.8, tear: 1, eyeY: 0.7 }],
  [T_CHOKE - 0.02, "crushed", 0.1, 0.4, { lidL: 0.8, lidR: 0.85 }],        // it shuts on all of her
  [T_CHOKE + 0.2, "choking", 0.12, 0.45],
  [T_CHOKE + 0.85, "crushed", 0.35, 0.7, { lidL: 1, lidR: 1, jaw: 0.02, teeth: 0.4 }],   // the long hold: eyes screwed shut, no breath
  [T_UNCHOKE + 0.02, "gasp", 0.07, 0.4],                                   // it lets go
  [T_UNCHOKE + 0.4, "panic", 0.2, 0.6, { tear: 1 }],
  [T_CARDIA + 0.04, "crushed", 0.1, 0.45],                                 // the last squeeze
  [T_CARDIA + 0.65, "gritted", 0.18, 0.5, { tear: 0.95, eyeY: -0.3 }],     // teeth locked through it
  [T_CARDIA + 1.3, "crushed", 0.15, 0.5, { jaw: 0.25 }],
  [T_CARDIA + 2 * GUL_BEAT2 + 0.15, "gritted", 0.15, 0.5, { tear: 0.95 }],    // past her chest: shoving down on the ring
  [T_CARDIA + 3 * GUL_BEAT2 + 0.1, "crushed", 0.15, 0.5, { jaw: 0.3 }],         // on her hips, then her legs
  [T_SPHINCTER - 0.42, "gasp", 0.07, 0.4],                                 // it lets up: a gasp of air
  [T_SPHINCTER - 0.2, "dread", 0.2, 0.55],                                 // "…oh no. Oh no, what is that—"
  [T_SPHINCTER + 0.5, "dread", 0.15, 0.55, { jaw: 0.6, browKnit: 0.8, eyeY: -1 }],
  [T_SPHINCTER + 0.95, "strain", 0.12, 0.5, { eyeY: 0.8, tear: 0.9 }],    // it chews at her: "No— it's pulling me—", braced against the walls
  [T_SPHINCTER + 1.5, "panic", 0.15, 0.5, { jaw: 0.75, tear: 0.95, eyeY: 0.9 }],
  [T_SPHINCTER + 2.05, "crushed", 0.1, 0.45, { jaw: 0.3 }],                // stuck at her hips: it bites and bites
  [T_SPHINCTER + 2.5, "strain", 0.12, 0.5, { eyeY: 0.9, tear: 1 }],
  [T_FALL, "scream", 0.1, 0.45, { tear: 0.8 }],
  [tsto(T_SPLASH, -0.03), "wince", 0.07, 0.45, { tear: 0.8 }],
  [tsto(T_SPLASH, 0.2), "retch", 0.16, 0.5],                                    // *cough*
  [tsto(T_SPLASH, 0.62), "denial", 0.22, 0.6],                                  // "…no. No no no no."
  [tsto(T_POUND, -0.3), "denial", 0.2, 0.6, { browKnit: 0.95, snarl: 0.4, eyeY: 0.3, teeth: 0.4 }],   // it turns to anger on the way to the wall
  [tsto(T_POUND, 0.05), "fury", 0.16, 0.45],                                    // "LET ME OUT— LET ME OUT—"
  [tsto(T_POUND, 0.95), "breaking", 0.2, 0.55],                                 // "SOMEBODY—": the voice cracks
  [tsto(T_STAB, -0.55), "spotted", 0.1, 0.4],                                    // "…my machete—"
  [tsto(T_STAB, -0.14), "killing", 0.1, 0.4, { jaw: 0.1 }],
  [tsto(T_STAB, 0.05), "killing", 0.08, 0.4, { jaw: 0.6, teeth: 0.4 }],         // "DIE— just DIE—"
  [tsto(T_STAB, 0.7), "fury", 0.3, 0.6, { browSad: 0.6, jaw: 0.3, eyeX: -0.4, eyeY: -0.2, pupil: 0.5 }],   // the wall keeps the blade. She stares at her empty hand
  [tsto(T_STAB, 1.15), "dread", 0.35, 0.6, { eyeY: 0.9, jaw: 0.25, pupil: 1 }],   // the quiet: she looks up, the size of it
  [tsto(T_STAB, 1.75), "horror", 0.3, 0.6, { eyeY: -0.7, eyeX: 0.3, tear: 0.9 }],   // "…those are bones…"
  [tsto(T_CLENCH, -0.35), "breaking", 0.4, 0.7, { jaw: 0.3, eyeY: -0.3 }],
  [tsto(T_CLENCH, 0.3), "spent", 0.6, 0.8],                                     // "…it's getting tighter…"
  [tsto(T_RISE, -0.02), "alarm", 0.14, 0.45],                                   // "What— it's wet— it's RISING—"
  [tsto(T_RISE, 0.5), "burning", 0.12, 0.45],                                 // "It BURNS— it burns, it—"
  [tsto(T_RISE, 0.88), "lastPlea", 0.18, 0.5],                                  // "*gasp*— please— PLEASE—"
  [tsto(T_STILL, -0.75), "fading", 0.3, 0.7],                                    // "…somebody…"
  [tsto(T_STILL, -0.22), "under", 0.12, 0.5],                                    // "*glk—*"
  [tsto(T_STILL, 0.45), "gone", 0.9, 0.9],
];
/* the branches: times are seconds after the escape. They take over from wherever her face was at that instant. */
const FACE_TRACK_ESC = [
  [0.0, "roar", 0.09, 0.4, { eyeY: -0.4 }],                                // "GET OFF!"
  [0.85, "terror", 0.2, 0.55, { teeth: 0.6, jaw: 0.15, squint: 0.4, eyeY: 0.1 }],   // up and running
  [1.5, "terror", 0.2, 0.6, { tear: 0.4 }],
  [2.3, "gasping", 0.4, 0.7],
  [3.7, "disbelief", 0.35, 0.6, { eyeY: -0.15 }],                          // she stops. She looks back at it
  [4.0, "grimRelief", 0.4, 0.6],                                           // "…not today."
  [5.4, "gasping", 0.5, 0.8, { jaw: 0.3, browSad: 0.5, tear: 0.5, lidL: 0.3, lidR: 0.34, mouthSmile: 0.1, earsUp: 0.6, earsBack: 0.2 }],
  [6.3, "softRelief", 0.5, 0.7],                                           // "…not today." and this time she believes it
  [7.8, "softRelief", 0.6, 0.8, { lidL: 0.6, lidR: 0.6, jaw: 0.2, mouthSmile: 0.5 }],
];
const FACE_TRACK_CLAW = [
  [0.0, "roar", 0.09, 0.4, { eyeY: 0.6 }],                                 // "RRAAGH—"
  [0.85, "strain", 0.15, 0.5, { tear: 0.7 }],
  [1.35, "gasping", 0.3, 0.6, { lidL: 0.7, lidR: 0.75, eyeY: 0.3 }],       // on her back, eyes shut, alive
  [1.5, "disbelief", 0.3, 0.6, { mouthSmile: 0.3, eyeY: 0.5 }],            // "…ha…"
  [2.4, "gasping", 0.4, 0.7, { mouthSmile: 0.2, tear: 0.8, lidL: 0.4, lidR: 0.4 }],
  [3.05, "laughing", 0.3, 0.5],                                            // "…ha. …ha ha…"
  [4.5, "softRelief", 0.5, 0.7, { tear: 1, lidL: 0.55, lidR: 0.6, jaw: 0.25 }],
  [5.3, "wry", 0.4, 0.55],                                                 // "…I'm keeping the tooth."
  [7.2, "softRelief", 0.6, 0.8, { lidL: 0.7, lidR: 0.72, tear: 0.8, eyeY: 0.2 }],
];
const _fPrep = (tr) => tr.map(([t0, name, d, z, over]) => ({ t: t0, d: FACE20 ? Math.max(d, 0.12) : d, z, e: fExpr(name, over) }));   // (round 20: no whole-face change in under 0.12 s: the fastest keys (0.06 - 0.1 s, three or four frames) popped)
const F_MAIN = _fPrep(FACE_TRACK), F_ESC = _fPrep(FACE_TRACK_ESC), F_CLAW = _fPrep(FACE_TRACK_CLAW);
function faceCascade(keys, t, cur) {
  for (const k of keys) { if (k.t > t) break; if (t - k.t > k.d * 9) { for (const f of F_KEYS) cur[f] = k.e[f]; continue; }
    const w = spr(k.t, k.d, t, k.z); for (const f of F_KEYS) cur[f] += (k.e[f] - cur[f]) * w; }
  return cur;
}
/* ---- transients on top of the track: [time, attack, release, {field: amount}] (flinches, efforts, sobs) ---- */
const fBump = (t0, a, r, t) => t <= t0 - a || t >= t0 + r ? 0 : t < t0 ? sm(t0 - a, t0, t) : 1 - sm(t0, t0 + r, t);
/* the VHS '80s style's scream-queen pass: at the big beats every emotional field is pushed a little further from rest (brows higher and
   sadder, eyes wider, mouth wider, more tears), up to +35 % in a short swell after each beat. Only under that style (vhs80SQ); a pure function of t. */
const SQ_BEATS = [T_BURST, T_TRIP, T_WRIST, T_WAIST, T_EDGE + 0.1, T_POP, T_YANK, T_TOOTH, T_BITEHIT + 0.26, T_LUNGE, T_POV, T_GULP, T_SQUEEZE, T_SHOVE, T_SLIP,
  T_VALVE, T_VALVE + 0.85, T_POCKET + 0.3, T_SLAM, T_CHOKE, T_UNCHOKE, T_SPHINCTER - 0.2, T_FALL, T_POUND, tsto(T_STAB, -0.55), T_FLOOD, tsto(T_FLOOD, 1.6)];
const SQ_F = ["browL", "browR", "browKnit", "browSad", "lidL", "lidR", "jaw", "mouthWide", "mouthSmile", "pupil", "tear", "earsBack", "cheek", "snarl"];
const vhs80SQ = () => S.style === "vhs80";
function sqGain(t) { let g = 0; for (const b of SQ_BEATS) { const d = t - b; if (d > -0.06 && d < 1.1) g = Math.max(g, sm(-0.06, 0.08, d) * (1 - sm(0.5, 1.1, d))); } return g; }
const FACE_HITS = [
  [T_SWIPE1 - 0.03, 0.16, 0.3, "hack"], [T_SWIPE2 - 0.03, 0.16, 0.3, "hack"],        // the machete strokes
  [T_TWITCH + 0.02, 0.04, 0.22, { blink: 1, squint: 0.5, earsBack: 0.8 }],
  [T_TRIP + 0.46, 0.05, 0.3, "wince"], [T_WRIST + 0.02, 0.04, 0.2, { squint: 0.8, blink: 0.7 }], [T_WAIST + 0.02, 0.04, 0.22, { squint: 0.8, blink: 0.8, jaw: 0.3 }],
  [T_POP + 0.02, 0.03, 0.14, { blink: 0.9 }], [T_YANK, 0.04, 0.2, { squint: 0.9, blink: 0.8, teeth: 0.5 }], [T_TOOTH + 0.02, 0.03, 0.12, { squint: 0.9, blink: 0.9, teeth: 0.6 }],
  [T_SNAP, 0.05, 0.5, "wince"], [T_GULP + 0.06, 0.04, 0.2, { blink: 0.8 }], [tsto(T_SPLASH, 0.02), 0.04, 0.3, "wince"], [tsto(T_STAB, 0.01), 0.03, 0.16, { squint: 0.6, blink: 0.5 }],
  ...[1, 2].map((i) => [T_SQUEEZE + i * GUL_BEAT, 0.08, 0.25, { squint: 0.7, teeth: 0.6, cheek: 0.5 }]),                            // each beat of the ring that holds her
  ...[0, 1, 2, 3, 4].map((i) => [T_CARDIA + i * GUL_BEAT2, 0.08, 0.25, { squint: 0.7, teeth: 0.6, cheek: 0.5 }]),                          // and of the last squeeze
  ...[0, 1, 2].map((i) => [T_VALVE + i * 0.7, 0.07, 0.22, { squint: 0.8, teeth: 0.7, cheek: 0.5 }]),                                 // the valve's blows
  ...DUCT_STEP.map((_, i) => [ductBeatT(i), 0.05, 0.2, { squint: 0.6, blink: 0.6, jaw: 0.25 }]),                                    // every lurch down the duct
  ...[0, 1].map((i) => [T_CHOKE + i * 0.62, 0.07, 0.25, { squint: 0.9, teeth: 0.7, cheek: 0.6 }]),                                   // the choke
  ...Array.from({ length: THR_N }, (_, i) => [T_THROAT + 0.5 + i * THR_P, 0.06, 0.24, { squint: 0.8, teeth: 0.6, cheek: 0.5 }]),                    // each bite of the throat's ring
  ...Array.from({ length: CHEW_N }, (_, i) => [T_SPHINCTER - 0.05 + i * CHEW_P, 0.06, 0.24, { squint: 0.8, teeth: 0.6, cheek: 0.5 }]),           // and of the cardia's
  [T_SLAM, 0.04, 0.25, { squint: 0.9, blink: 0.9, jaw: 0.4 }],
  ...[0, 1, 2, 3, 4, 5].map((i) => [tsto(T_POUND, 0.12) + i * (2 * Math.PI / 13), 0.05, 0.16, { squint: 0.45, blink: 0.35, teeth: 0.3 }]),   // every blow on the wall jars her
  ...[0, 1, 2].map((i) => [tsto(T_SPLASH, 0.28) + i * 0.16, 0.05, 0.1, { jaw: 0.5, squint: 0.4, cheek: 0.4 }]),                           // coughing it up
  ...[0, 1, 2, 3].map((i) => [tsto(T_CLENCH, 1.6) + i * 0.55, 0.12, 0.3, { browSad: 0.3, squint: 0.35, jaw: 0.12, pout: 0.4 }]),        // quiet sobs
].map(([t0, a, r, e]) => [t0, FACE20 ? Math.max(a, 0.075) : a, r, typeof e === "string" ? fExpr(e) : e, typeof e === "string"]);
/* ---- blinks: on the beats (a thought, a turn of the head, a swallow), plus idle ones when she is calm enough to have them ---- */
const FACE_BLINKS = [0.55, 1.75, 2.82, 3.62, 4.32, 5.2, ...(CAMPACT ? [T_CAMP + 0.64] : []), T_SEE - 0.2, 6.75 + CAMP_X, 7.42 + CAMP_X, 8.28 + CAMP_X, 8.62 + CAMP_X, T_FLEE + 0.02, T_PRONE + 0.1, T_WRIST + 0.5, T_HANG + 0.1, T_DEEP + 0.15, 17.86 + OPEN_S, 18.14 + OPEN_S, 18.5 + OPEN_S, T_IN + 0.2, T_IN + 0.98, T_THROAT + 1.0,
  T_SHOVE + 0.25, T_BRACE - 0.15, T_SLIP + 0.9, T_VALVE + 1.95, T_DUCT + 0.75, T_POCKET + 0.05, T_FOLDS + 0.2, T_FOLDS + 1.6, T_RELIEF + 0.35, T_UNCHOKE + 0.2, T_CARDIA - 0.08, T_SPHINCTER + 0.15, tsto(T_SPLASH, 0.75), tsto(T_SPLASH, 0.88), tsto(T_STAB, -0.42), tsto(T_STAB, 0.85), tsto(T_CLENCH, 0.2), tsto(T_CLENCH, 0.9), tsto(T_CLENCH, 1.05), tsto(T_FLOOD, 1.55), tsto(T_STILL, -0.5)];
const FACE_BLINKS_ESC = [1.1, 2.6, 3.6, 3.82, 4.9, 5.6, 6.2, 7.0, 7.7, 8.4], FACE_BLINKS_CLAW = [2.5, 2.95, 4.6, 5.1, 5.35, 6.4, 7.3, 8.2];
const blinkShape = (dt) => dt < -0.06 || dt > 0.13 ? 0 : dt < 0 ? sm(-0.06, 0, dt) : 1 - sm(0.015, 0.13, dt);
function blinkAt(t, list, off, noBlink) {
  let b = 0; for (const tb of list) b = Math.max(b, blinkShape(t - off - tb));
  const P0 = 2.7, k = Math.floor((t + 0.5) / P0);                           // idle blinks on a jittered lattice, the odd one doubled
  for (const j of [k - 1, k]) { const tb = j * P0 + 0.5 + 1.6 * hash(j, 201), w = (1 - clamp(noBlink * 1.2, 0, 1)) * (FACE20 && CAMP_X > 0 && off === 0 && list[0] === 0.55 && tb > T_CAMP && tb < T_CAMP + CAMP_X - 0.25 ? 0 : 1); /* (face20: no idle blink in the camp close-up: a doubled one fell at 6.0 / 6.25 and made its first half second flutter; the acted ones stay) */ b = Math.max(b, w * blinkShape(t - tb)); if (hash(j, 203) > 0.75) b = Math.max(b, w * blinkShape(t - tb - 0.24)); }
  return b;
}
/* ---- saccades: the eyes never glide. Two lattices of held offsets (idle and frantic), cross-faded by `dart` ---- */
function saccade(t, Ts, seed) { const c = t / Ts, n = Math.floor(c), u = sm(0, 0.045 / Ts, c - n);
  const o = (j) => { const hold = hash(j, seed + 2) < 0.3 ? j - 1 : j; return [hash(hold, seed) * 2 - 1, hash(hold, seed + 1) * 2 - 1]; }, a = o(n - 1), b = o(n);
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }

/* ---- lip flaps: every line's text becomes a run of mouth shapes across its time slot ---- */
const VIS = { A: { jaw: 0.72, wide: 0.35 }, E: { jaw: 0.34, wide: 0.85 }, O: { jaw: 0.62, pucker: 0.75 }, U: { jaw: 0.26, pucker: 1 }, M: { jaw: 0, close: 1 }, F: { jaw: 0.1, close: 0.4, snarl: 0.35 },
  rest: { jaw: 0.03 }, hold: { jaw: 0.5, wide: 0.3 }, GRR: { jaw: 0.1, wide: 0.7, snarl: 1, teeth: 1 }, HK: { jaw: 0.22, wide: 0.4, teeth: 0.5 }, GASP: { jaw: 0.95, pucker: 0.3 }, GLK: { jaw: 0.05, close: 0.8, pucker: 0.5 } };
const VIS_OUT = { A: "A", E: "E", O: "O", U: "U", M: "M", F: "F", rest: "rest", hold: "A", GRR: "E", HK: "E", GASP: "O", GLK: "M" };
function visemeTrack([a, b, text]) {
  const tok = []; let loudN = 0, letN = 0;
  const push = (v, w, loud) => tok.push({ v, w, loud });
  const parts = text.split("*");                                            // *sounds* between asterisks are not words
  parts.forEach((part, pi) => {
    if (pi % 2 === 1) { const s = part.toLowerCase();
      if (s.includes("rrgh")) push("GRR", 6, 1); else if (s.includes("hhk")) push("HK", 4, 0.8); else if (s.includes("cough")) { for (let i = 0; i < 3; i++) { push("A", 1, 0.9); push("rest", 0.6, 0); } }
      else if (s.includes("gasp")) push("GASP", 3, 1); else if (s.includes("glk")) { push("GLK", 2, 0.6); push("rest", 1, 0); } else push("A", 2, 0.6);
      return; }
    let pend = 0;
    for (let i = 0; i < part.length; i++) { const ch = part[i], lc = ch.toLowerCase(), up = ch !== lc ? 1 : 0;
      if (/[a-z]/.test(lc)) { letN++; loudN += up; }
      if ("aeiouy".includes(lc)) { const v = lc === "a" ? "A" : lc === "o" ? "O" : lc === "u" ? "U" : "E", last = tok[tok.length - 1], prev = i > 0 ? part[i - 1].toLowerCase() : "";
        if (last && "aeiouy".includes(prev) && last.v !== "rest") { last.w += 0.6; if (lc === "u" || (lc === "o" && prev === "o")) last.v2 = "U"; }      // a diphthong / long vowel: one syllable, a little longer
        else push(v, 1.5 + pend, up ? 1 : 0.55); pend = 0; }
      else if ("mbp".includes(lc)) { push("M", 0.7, up ? 1 : 0.55); pend = 0; }
      else if ("fv".includes(lc)) { push("F", 0.7, up ? 1 : 0.55); pend = 0; }
      else if (lc === "w") { push("U", 0.6, up ? 1 : 0.55); pend = 0; }
      else if (/[a-z]/.test(lc)) pend += 0.22;                              // other consonants only take a little time
      else if (ch === "—") { const last = tok[tok.length - 1]; if (last && last.v !== "rest" && last.v !== "M") last.w += 1.6; else push("hold", 1.2, 0.8); }   // cut off mid-cry: the mouth stays open
      else if (ch === "…") push("rest", 1.5, 0);
      else if (".,?!".includes(ch)) push("rest", 0.9, 0);
      else if (ch === " ") push("rest", 0.3, 0);
    }
  });
  if (!tok.length) push("rest", 1, 0);
  const tot = tok.reduce((s, k) => s + k.w, 0); let x = a;
  for (const k of tok) { k.t0 = x; x += (b - a) * k.w / tot; k.t1 = x; }
  // shape keys: the mouth passes through each sound at its middle (a long one is held; a diphthong glides to its second vowel) and flows between them
  const keys = [{ t: a - 0.05, v: "rest", loud: 0, syl: 1 }];
  for (const k of tok) { const d = k.t1 - k.t0, K = (f, v, syl) => keys.push({ t: k.t0 + f * d, v, loud: k.loud, syl, tok: k });
    if (k.v2) { K(0.3, k.v, 1); K(0.8, k.v2, 0.85); } else if (d > 0.13) { K(0.22, k.v, 0.9); K(0.5, k.v, 1); K(0.82, k.v, 0.85); } else K(0.5, k.v, 1); }
  // a mouth cannot flap faster than about eighteen shapes a second: where the sounds crowd, the vowels win and the gaps between words close up
  const pri = (v) => v === "rest" ? 1 : v === "M" || v === "F" ? 2 : v === "U" ? 2.5 : 3, kept = [keys[0]];
  for (let i = 1; i < keys.length; i++) { const k = keys[i], last = kept[kept.length - 1];
    if (k.t - last.t >= 0.055 || kept.length === 1) { kept.push(k); continue; }
    if (pri(k.v) > pri(last.v)) { k.t = (k.t + last.t) / 2; kept[kept.length - 1] = k; } }
  kept.push({ t: Math.max(b + 0.07, kept[kept.length - 1].t + 0.06), v: "rest", loud: 0, syl: 1 });
  return { a, b, tok, keys: kept, loud: letN ? clamp(0.45 + 0.75 * loudN / letN, 0, 1) : 0.8 };
}
const VIS_MAIN = BARKS.map(visemeTrack), VIS_ESC = ESC_BARKS.map(visemeTrack), VIS_CLAW = CLAW_BARKS.map(visemeTrack);
const VIS_F = ["jaw", "wide", "pucker", "close", "snarl", "teeth"];
const _vz = { jaw: 0, wide: 0, pucker: 0, close: 0, snarl: 0, teeth: 0, speak: 0, loud: 0, vis: "rest" }, _vz2 = Object.assign({}, _vz);
function speechAt(t, tracks, out) {
  for (const f of VIS_F) out[f] = 0; out.speak = out.loud = 0; out.vis = "rest"; let tot = 0, best = 0;
  for (const tr of tracks) {
    if (t < tr.a - 0.06 || t > tr.b + 0.1) continue;
    const env = sm(tr.a - 0.06, tr.a + 0.02, t) * (1 - sm(tr.b - 0.02, tr.b + 0.1, t)); if (env <= 0) continue;
    const ks = tr.keys; let i = 0; while (i < ks.length - 2 && t >= ks[i + 1].t) i++;
    const k0 = ks[i], k1 = ks[i + 1], u = sm(k0.t, k1.t, t), A = VIS[k0.v], B = VIS[k1.v], gain = lerp(k0.syl * (0.62 + 0.5 * k0.loud), k1.syl * (0.62 + 0.5 * k1.loud), u);
    for (const f of VIS_F) out[f] += env * lerp(A[f] || 0, B[f] || 0, u) * (f === "jaw" ? gain : 1);
    tot += env; out.loud += env * tr.loud; if (env > best) { best = env; out.vis = VIS_OUT[(u < 0.5 ? k0 : k1).v]; }
  }
  if (tot > 0) { for (const f of VIS_F) out[f] /= tot; out.loud /= tot; out.speak = Math.min(1, best); }   // two lines running into each other share the mouth
  return out;
}

/* ================= round 20 (face20): what is happening to her, on her face =================
   A layer over the keyed track, pure in scene time (and her pose at it). face20(t, P, c) bends the expression c and returns what the eyes,
   lids, ears and mouth add:
     gaze     her eyes go where the threat is (its real place, turned into her head's frame): held fixations with 50 ms saccades between
              them, most on the threat, some on a second one, a few away (the way out) and back. A saccade often carries a blink.
     flinch   a spew, a lunge, a feint, an impact: the lids slam, the face winces, the ears flatten; then the eyes come back wider than
              they were, and settle. Before a spew she sees it swell: the eyes are on it and widening (anticipation).
     ears     a wet sound in the chamber: one ear pricks toward it before her eyes go, the other follows, both lie back again.
     voice    every sound she makes (cry, whimper, scream, sob, gasp, groan in the cue list) shapes her mouth as it sounds.
     disgust  an everter's mouth at her face: horror as it comes, then revulsion (EXPR.disgust) in slow surges, the far eye dragged back
              to it in slits; it lingers after the thing draws off.
   Coordinated with acid18's everter sequence (T_EVS0 .. T_EVS1, EVS, evSeqW, the pin's disgust / hit / flinch) and ev19's pool beat. */
const F20 = { ok: false, fl: [], st: [], snd: [], voice: [], spw: [], T: [0, 1, 2, 3].map(() => ({ p: new V(), w: 0, gx: 0, gy: 0 })), n: 0,
  o: { gx: 0, gy: 0, gw: 0, blink: 0, wide: 0, earL: 0, earR: 0, dis: 0, vw: 0, v: null, seal: 0, tired: 0 }, E: null };
const _f2q = new THREE.Quaternion(), _f2h = new V(), _f2v = new V(), _f2a = new V(), _f2b = new V();
const _f2V = [0, 0, 0, 0, 0, 0, 0];
const F20_VOICE = {   // the mouth for each sound: [jaw, wide, pucker, teeth, snarl, seconds held, brows-up]
  gasp: [0.82, 0.25, 0.3, 0, 0, 0.26, 0.5], cry0: [0.66, 0.45, 0, 0, 0.2, 0.5, 0.3], cry1: [0.22, 0.2, 0.25, 0, 0, 0.3, 0.4], cry2: [1, 0.6, 0, 0, 0.35, 0.85, 0.4],
  cry3: [0.14, 0.7, 0, 0.9, 0.55, 0.38, 0], groan: [0.26, 0.35, 0, 0.45, 0.3, 0.45, 0], g_gasp: [0.7, 0.2, 0.3, 0, 0, 0.24, 0.4] };
function f20Init() {
  if (F20.ok) return true;
  try {
    const fl = [], st = [], snd = [], voice = [], spw = [], hd = [];
    if (SPRAY_ON) { for (const h of SPR_HITS) { fl.push([h[0], 1]); spw.push([h[0], h[2]]); if (h[3] === "head") hd.push([h[0], clamp(0.5 + 0.5 * h[1], 0.5, 1)]); } for (const f of SPR_FAKES) { fl.push([f[1], 0.55]); spw.push([f[1], f[2]]); } }
    if (EVS_ON) { const q = (u, k) => fl.push([T_EVS0 + u, k]); q(EVS.wall, 0.45); q(EVS.fake + 0.05, 0.8); q(EVS.brush + 0.05, 0.9); q(EVS.aSpew + 0.12, 1); q(EVS.bSpew + 0.12, 1); q(EVS.deluge + 0.1, 1);
      st.push([T_EVS0 + EVS.bIn + 0.3, 0.9], [T_EVS0 + EVS.rear + 0.15, 0.6], [T_EVS0 + EVS.s4 + 0.3, 0.7], [T_EVS0 + EVS.bOut + 0.25, 0.6]); }
    if (EVB_ON) { const q = (u, k) => fl.push([T_EVB0 + u, k]); q(EVB.wall, 0.45); q(EVB.lunge + 0.1, 0.7); q(EVB.cut + 0.1, 0.5); q(EVB.turn + 0.45, 0.9); q(EVB.slip, 0.7);
      st.push([T_EVB0 + EVB.jaws + 0.3, 0.6], [T_EVB0 + EVB.under + 0.4, 0.5], [T_EVB0 + EVB.turn + 0.1, 0.8]); }
    const exit = EXIT_X > 0 && SPH_SLAM;
    if (exit) for (const m of SPS_CAR_MK) if (m > T_EXIT - 0.3) fl.push([m + 0.05, m > T_HOPE ? 0.9 : 0.5]);   // (the cardia's clenches on her waist; the slam that ends her haul)
    fl.sort((a, b) => a[0] - b[0]); for (let i = fl.length - 1; i > 0; i--) if (fl[i][0] - fl[i - 1][0] < 0.18) { fl[i - 1][1] = Math.max(fl[i - 1][1], fl[i][1]); fl.splice(i, 1); }   // (one flinch per event)
    for (const c of CUES) { const nm = c[1], her = c[3] === "her";
      if (her && (nm === "cry" || nm === "gasp" || nm === "groan" || nm === "g_gasp")) { const k = nm === "cry" ? "cry" + (Math.floor(c[2]) || 0) : nm, g = nm === "cry" ? 1 : clamp(c[2] === undefined ? 1 : c[2], 0.3, 1); if (F20_VOICE[k]) voice.push([c[0], F20_VOICE[k], g]); }
      else if (!her && c[0] > T_SPLASH && (nm === "squelch" || nm === "hiss" || nm === "slither" || nm === "creak" || nm === "gurgle" || nm === "roar" || nm === "splash" || nm === "groan")) snd.push([c[0], clamp(c[2] === undefined ? 1 : c[2], 0.3, 1)]); }
    voice.sort((a, b) => a[0] - b[0]); snd.sort((a, b) => a[0] - b[0]);
    Object.assign(F20, { fl, st, snd, voice, spw, hd, exit, ok: true, roof: SPW.findIndex((q) => q.key === "S4"), E: { retch: fExpr("retch", { lidL: 1, lidR: 1, jaw: 0.62, pucker: 0.2, nose: 1, snarl: 0.8, mouthWide: 0.5 }), disgust: fExpr("disgust"), watch: fExpr("horrorWatch"), sprayed: fExpr("sprayed"), heaving: fExpr("heaving"), wince: fExpr("wince"),
      air: fExpr("gasp", { eyeY: -0.75, tear: 0.9, jaw: 0.7, browKnit: 0.6 }), burnt: fExpr("horrorWatch", { lidL: 0, lidR: 0.02, squint: 0.1, browSad: 1, browKnit: 0.9, browL: 0.7, browR: 0.6, jaw: 0.14, mouthWide: 0.7, mouthSmile: -0.9, teeth: 1, snarl: 0.6, nose: 0.5, cheek: 0.6, tear: 1, pupil: 0.2, earsBack: 1, earsUp: 0 }), cryOut: fExpr("sprayed", { jaw: 1, mouthWide: 0.65, pout: 0, teeth: 0.5, snarl: 0.5, mouthSmile: -0.5, browSad: 0.9 }), gaspShut: fExpr("sprayed", { jaw: 0.6, mouthWide: 0.35, pout: 0, snarl: 0.1, browSad: 0.9, squint: 0.7, lidL: 0.85, lidR: 0.85, nose: 0.3 }), shock: fExpr("shock", { eyeY: 0.5, tear: 0.9, pupil: 0.9 }), below: fExpr("dread", { eyeY: -1, jaw: 0.4, browKnit: 0.75, tear: 0.95 }),
      plead: fExpr("pleading", { eyeY: 1, jaw: 0.5, mouthWide: 0.45, tear: 1 }), grit: fExpr("strain", { lidL: 1, lidR: 1, squint: 1, jaw: 0.1, teeth: 1, snarl: 0.7, mouthWide: 0.75, browKnit: 1, tear: 1, earsBack: 1 }), frozen: fExpr("darkFear", { jaw: 0, mouthWide: 0.1, lidL: 0, lidR: 0, squint: 0, browKnit: 0.6, earsBack: 1 }), haul: fExpr("strain", { lidL: 0.3, lidR: 0.36, squint: 0.6, jaw: 0.2 }), lost: fExpr("despair", { tear: 1, jaw: 0.3, squint: 0.05, lidL: 0.08, lidR: 0.1, teeth: 0, snarl: 0 }), gulp: fExpr("pleading", { eyeY: 1, eyeX: 0, lidL: 0, lidR: 0, squint: 0, jaw: 0.1, mouthWide: 0.3, tear: 1, earsBack: 1 }), eyeing: fExpr("dread", { lidL: 0.02, lidR: 0.04, jaw: 0.34, mouthWide: 0.4, browKnit: 0.65, tear: 0.9, earsBack: 0.75 }), acid: fExpr("alarm", { jaw: 0.5, tear: 1, browKnit: 0.8, squint: 0.25, nose: 0.6 }) } });
  } catch (e) { return false; }                                              // (called before the later chunks exist: try again next frame)
  return true;
}
/* a point in the world -> where her eyes must turn to hold it (FACE eyeX / eyeY) */
function f20Aim(p, T) { _f2v.copy(p).sub(_f2h).applyQuaternion(_f2q); const yaw = Math.atan2(_f2v.x, _f2v.z), el = Math.atan2(_f2v.y, Math.hypot(_f2v.x, _f2v.z));
  T.gx = clamp(-yaw / 0.62, -1, 1); T.gy = clamp(el / 0.42, -1, 1); }
/* an everter's mouth (i: 0 = A, 1 = B): the mouth as it was last drawn (12dz SPW_ST: one frame old at most); before it has been drawn, an estimate */
function f20Mouth(i, t, u, out) { const st = SPW_ST[i]; return st && st.on ? out.copy(st.M) : f20EvMouth(i, t, u, out); }
/* an everter's mouth in the sequence (i: 0 = A, 1 = B): its head point pushed along its aim by how far it has everted */
function f20EvMouth(i, t, u, out) { const K = i ? evsTrackB(u) : evsTrackA(u), ax = K.ax, ay = K.ay, az = K.az; evsPt(t, K.hx, K.hy, K.hz, out); evsPt(t, ax, ay, az, _f2a).sub(out).normalize();
  const ev = spwEvertAt(i, t), E = (ev ? ev.ext : 0.3) * 1.37; return out.addScaledVector(_f2a, 0.26 + 0.85 * E).add(_f2b.set(0, -0.45 * E * E / 1.37, 0)); }
const f20Fid = (j) => (hash(j, 301) < 0.42 ? j - 1 : j);                       // a fixation lasts one or two beats of the lattice
const F20_TS = 0.38;
function f20Fix(j, n, T, away) {                                              // where fixation j rests: [x, y, on a threat]
  const f = f20Fid(j); let tot = away; for (let i = 0; i < n; i++) tot += T[i].w; let r = hash(f, 302) * tot;
  for (let i = 0; i < n; i++) { r -= T[i].w; if (r <= 0) return [T[i].gx + 0.1 * (hash(f, 305) - 0.5), T[i].gy + 0.08 * (hash(f, 306) - 0.5), 1]; }
  return [(hash(f, 303) * 2 - 1) * 0.85, 0.15 + (hash(f, 304) * 2 - 1) * 0.6, 0]; }
/* her lines for the two new beats (qa20: 36 s without a word, then "it's RISING" after 40 s in the pool). Called once from 12dz, when the
   beats' clocks exist; each line is a subtitle and a run of mouth shapes like every other one. Times on the insert clocks. */
function f20Lines() {
  const add = (a, b, s) => { const k = [a, b, s]; BARKS.push(k); VIS_MAIN.push(visemeTrack(k)); };
  if (EVB_ON) { const q = (u0, u1, s) => add(T_EVB0 + u0, T_EVB0 + u1, s);
    q(EVB.seen + 0.15, EVB.seen + 1.05, "…something's in here with me—"); q(EVB.come + 0.35, EVB.come + 1.2, "Stay back— stay BACK—");
    q(EVB.cut - 0.08, EVB.cut + 0.4, "BACK—!"); q(EVB.breath + 0.1, EVB.breath + 0.8, "*hhah—* …it bleeds…"); }
  if (EVS_ON) { const q = (u0, u1, s) => add(T_EVS0 + u0, T_EVS0 + u1, s);
    q(EVS.face + 0.45, EVS.face + 1.1, "…what IS that—"); q(EVS.come + 0.3, EVS.come + 1.0, "No— get back— BACK—"); q(EVS.bIn + 0.55, EVS.bIn + 1.25, "…there's another one—");
    q(EVS.brush - 0.4, EVS.brush + 0.35, "Get it AWAY— get it AWAY—"); q(EVS.bOut + 0.45, EVS.bOut + 1.0, "…oh god…"); q(EVS.deluge + 0.3, EVS.deluge + 0.95, "*aagh—* It BURNS—"); }
  const i = BARKS.findIndex((k) => k[2] === "What— it's wet— it's RISING—");   // (she has been standing in it for 40 s by now)
  if (i >= 0 && (EVB_ON || EVS_ON)) { BARKS[i][2] = "It's rising— it's RISING—"; VIS_MAIN[i] = visemeTrack(BARKS[i]); }
}
/* the spewers that are out, as gaze targets from T[n] on (the one about to fire weighs most); _f2b = her head. Returns the new count */
function f20Spw(t, T, n) {
  for (let i = 0; i < SPW.length && n < 4; i++) { const S = SPW[i]; if (t < S.out[0] + 0.3 || t > S.out[1]) continue; let w = 0.35;
    for (const [te, key] of F20.spw) if (key === S.key) { const d = t - te; if (d > -1.6 && d < 1.3) w = Math.max(w, 0.35 + 3 * sm(-1.6, -0.5, d) * (1 - sm(0.4, 1.3, d))); }
    if (SPW_ST[i].on) T[n].p.copy(SPW_ST[i].M); else sprWall(S.dir, t, T[n].p).lerp(_f2b, 0.45); T[n].w = w; n++; }
  return n; }
/* how spent she is: a little by the end of the gullet, then growing from the splash to the moment she goes under (0 .. 1) */
const f20Tired = (t) => 0.12 * sm(T_THROAT + 2, T_SPLASH, t) + 0.88 * Math.pow(clamp((t - T_SPLASH) / (T_SUB - T_SPLASH), 0, 1), 0.8);
/* (batch 17, qa19) a soft key from the lens side on her in the stomach's face close-ups (every shot named for her face, from the splash on):
   eased in over the shot's first 0.3 s so the cut itself has no step. localStorage `snaptrap-face20-key` (default on). 12d1 reads f20KeyW */
const F20KEY = FACE20 && (() => { try { return localStorage.getItem("snaptrap-face20-key") !== "off"; } catch (e) { return true; } })();
function f20KeyW(t) {
  if (!F20KEY || !(t > T_SPLASH) || escapeAt !== null || !F20.P || typeof S === "undefined" || S.cam !== "cine") return 0;
  const k = F20.kw || (F20.kw = { t: -1, w: 0 }); if (k.t === t) return k.w; k.t = t; k.w = 0;
  const sh = curShot(t, F20.P); if (sh && /her face/i.test(sh[0])) k.w = F20.keyK * sm(0, 0.3, t - sh[1]);
  return k.w; }
function face20(t, P, c) { F20.P = P;
  const o = F20.o; o.gw = o.blink = o.wide = o.earL = o.earR = o.dis = o.vw = o.seal = o.tired = o.rec = o.sd = o.stop = 0; o.cap = 1; o.v = null;
  if (!f20Init() || t < T_SNAP) return o;
  const E = F20.E, T = F20.T, mix = (e, k) => { if (k > 0.002) { k = Math.min(1, k); for (const f of F_KEYS) c[f] += (e[f] - c[f]) * k; } };
  // ---- flinches: the blink, the wince, and the wide-eyed come-back; and before a spew, the dread of seeing it swell
  let bl = 0, wn = 0, wide = 0, ant = 0;
  for (const [t0, k] of F20.fl) { const d = t - t0; if (d < -0.9) break; if (d > 1.4) continue;
    bl = Math.max(bl, k * (d < 0 ? sm(-0.05, 0, d) : 1 - sm(0.07 + 0.1 * k, 0.22 + 0.14 * k, d)));
    wn = Math.max(wn, k * (d < 0.07 ? sm(-0.05, 0.07, d) : 1 - sm(0.1, 0.7, d)));   // (the lids lead, the face follows: 0.12 s)
    wide = Math.max(wide, k * sm(0.2, 0.36, d) * (1 - sm(0.5, 1.3, d)));
    ant = Math.max(ant, k * sm(-0.8, -0.2, d) * (1 - sm(-0.07, -0.01, d))); }
  for (const [t0, k] of F20.st) { const d = t - t0; if (d < -0.1) break; if (d > 1.2) continue; wide = Math.max(wide, k * sm(-0.06, 0.05, d) * (1 - sm(0.35, 1.1, d))); }   // (a new threat: no blink, the eyes fly open)
  // ---- where she is, and what is at her
  let n = 0, gw = 0, dis = 0, hit = 0, watch = 0, heave = 0, away = 0.18, xAir = 0, xShock = 0, xBelow = 0, xSl = 0, xBl = 0, xAcid = 0, xEye = 0, xSurf = 0, snp = 0, prs = 0, rec = 0, cry = 0, und = 0, gsp = 0, bOpen = 0, bArm = 0, nb = 0, bShut = 0; const xBlk = 0;
  let sEyeY = 0.55;
  if (GULP_X > 0 && escapeAt === null) { const ug = t - (T_GULP + GULP_H), g = sm(0.04, 0.2, ug) * (1 - sm(0.94, 1.04, ug));   // (batch 14, the gulp look: held in the throat's mouth, "...wait- WAIT-": terror and pleading, eyes wide and straight up the pit at the lens for the whole line; the strain and the clenched teeth wait for the throat's bite)
    if (g > 0) { mix(E.gulp, 0.92 * g); xSurf = g; sEyeY = 1; wide = Math.max(wide, g); o.stop = Math.max(sm(0.6, 0.64, ug) * (1 - sm(0.67, 0.72, ug)), sm(0.9, 0.94, ug));   /* (the two t's of "wait- WAIT-": her mouth shuts on each) */ bl *= 1 - g; wn *= 1 - g; ant *= 1 - g; } }
  const evs = EVS_ON && escapeAt === null && t > T_EVS0 && t < T_EVS1, evb = !evs && EVB_ON && escapeAt === null && t > T_EVB0 && t < T_EVB1;
  if (evs) { const u = t - T_EVS0, pin = evsPin(t);
    gw = sst((u - EVS.face + 0.2) / 0.3) * (BURN_X > 0 ? 1 : 1 - sst((u - EVS_X + 0.9) / 0.9));
    const bw = sst((u - EVS.bIn + 0.1) / 0.5) * (1 - sst((u - EVS.bOut - 1.0) / 0.9)), up4 = sst((u - EVS.s4 - 0.25) / 0.5);
    f20Mouth(0, t, u, T[0].p); T[0].w = 1 - 0.75 * bw; f20Mouth(1, t, u, T[1].p); T[1].w = 3 * bw; if (F20.roof >= 0 && SPW_ST[F20.roof].on) T[2].p.copy(SPW_ST[F20.roof].M); else evsPt(t, 0.05, 1.45, 0.4, T[2].p); T[2].w = 2.2 * up4; n = 3;
    dis = sst((u - EVS.brush + 0.62) / 0.5) * (1 - sst((u - EVS.bOut - 0.1) / 1.5));         // (her face goes a beat before her head turns, and it lingers after the thing draws off)
    watch = sst((u - EVS.bIn - 0.25) / 0.6) * (1 - sst((u - EVS.brush + 0.55) / 0.4)); hit = pin ? pin.hit : 0; away = 0.14 * (1 - bw);
    heave = 0.55 * sst((u - EVS.bOut - 0.5) / 0.6) * (1 - sst((u - EVS.aSpew + 1.0) / 0.5));
    { // (batch 5) B on her cheek, played for the lens that now sees her face beside its mouth: both eyes screwed shut and her lips pressed white;
      // twice her eyes snap open on it (she has to see where it is), and she wrenches her head further off as they shut again
      const b = u - EVS.brush, o2 = EVS.bOut - EVS.brush, bp = (a, c, d, e) => sm(a, c, b) * (1 - sm(d, e, b));
      snp = dis * Math.max(bp(0.58, 0.66, 0.9, 0.99), bp(1.45, 1.53, 1.84, 1.93)) * (1 - xBlk);
      prs = dis * (1 - snp) * (1 - sm(o2 - 0.1, o2 + 0.3, b));
      rec = dis * (0.55 + 0.45 * Math.max(bp(-0.14, 0.02, 0.3, 1.1), bp(0.92, 1.06, 1.3, 2.0))); }
    { // (batch 6) the spew on her (12dzs spew21Impacts: when each lands, how long it runs on her, how hard): a cry as it lands, cut off as
      // it runs over her face; everything shut hard and her lips sealed while it runs; when it stops she drags a breath in, eyes still shut
      if (!F20.imp || !F20.imp.length) { try { F20.imp = spew21Impacts().map((q) => [q.t0, q.t1 - q.t0, q.k]); } catch (e) { F20.imp = []; }
        if (!F20.imp.length) F20.imp0 = [[T_EVS0 + EVS.aSpew + 0.17, 1.3, 1], [T_EVS0 + EVS.bSpew + 0.4, 0.8, 0.4], [T_EVS0 + EVS.deluge + 0.3, 1.9, 1]]; }
      for (const [t0, len, k] of F20.imp.length ? F20.imp : F20.imp0) { const d = t - t0; if (d < -0.1 || d > len + 1.2) continue;
        cry = Math.max(cry, k * sm(-0.06, 0.02, d) * (1 - sm(0.2, 0.28, d)));
        und = Math.max(und, Math.min(1, 1.3 * k) * sm(0.2, 0.3, d) * (1 - sm(len - 0.05, len + 0.25, d)));
        gsp = Math.max(gsp, k * sm(len + 0.15, len + 0.32, d) * (1 - sm(len + 0.7, len + 1.15, d))); }
      if (BURN_X > 0) { const b = u - (EVS_X - BURN_X);   // (the added shot: drenched, eyes screwed shut; one dragged breath; her eyes open, in pain, and go down to her own steaming arm)
        if (b > -0.4) { und = Math.max(und, sm(-0.4, -0.2, b) * (1 - sm(0.22, 0.4, b))); gsp *= 1 - sm(-0.2, 0, b); bShut = sm(-0.25, -0.05, b) * (1 - sm(0.72, 0.8, b));   /* (batch 16: no open-mouthed gasp under half lids here: eyes squeezed shut, the breath dragged in through bared, clenched teeth; then her eyes fly wide) */
          if (b > 0.85) { T[3].p.copy(wp(R.armL.el)).lerp(wp(R.armL.hand), 0.55); T[3].w = 40 * sm(0.95, 1.05, b); n = 4; away = 0; }
          bOpen = sm(0.72, 0.8, b); bArm = sm(0.95, 1.05, b); if (bOpen > 0) { wn *= 1 - bOpen; ant *= 1 - bOpen; } } }
      gsp *= (1 - und) * (1 - cry); und *= 1 - cry; ant *= 1 - Math.max(und, cry); wide *= 1 - Math.max(und, cry); }   // (no widening for the next fright while it runs in her eyes)
    xEye = sst((u - EVS.face + 0.6) / 0.4) * (1 - sst((u - EVS.bIn - 0.1) / 0.5)); }   // (from the first sound of it behind her to the second one: wide-eyed, fixed on it)   // (after it: dragging air, before A turns to the wall)
  else if (evb) { const u = t - T_EVB0, h = evbHead(u), py = poolYAt(t) - STO.y, und = sst((u - EVB.under + 0.2) / 0.6), trn = sst((u - EVB.turn + 0.1) / 0.5);
    gw = sst((u - 2.3) / 0.5) * (1 - sst((u - EVB_X + 0.8) / 0.8));
    evbPt(h.x, py + Math.max(h.y, -0.1) + 0.15, h.z - 0.5, T[0].p); T[0].w = 1 - 0.8 * trn; evbPt(0.5, 0.55, 1.5, T[1].p); T[1].w = 2.5 * trn; n = 2;
    heave = 0.85 * sst((u - EVB.breath + 0.15) / 0.45) * (1 - sst((u - EVB.turn + 0.15) / 0.3)); away = 0.12 + 0.25 * und * (1 - trn);
    { const sn = sst((u - EVB.seen + 0.1) / 0.3) * (1 - sst((u - EVB.come - 1.3) / 0.4));   // (batch 18, parent: seeing it in the pool with her, her open mouth read as a pant: the corners are pulled down and back and her upper teeth show)
      if (sn > 0) { o.cap = lerp(1, 0.48, sn);   /* (a fear gasp, not a scream: the jaw half open, so her chin does not drop onto her red neckerchief, which then read as a tongue) */ c.mouthSmile += (-0.95 - c.mouthSmile) * 0.9 * sn; c.teeth = Math.max(c.teeth, 0.55 * sn); c.snarl = Math.max(c.snarl, 0.4 * sn); c.browSad = Math.max(c.browSad, 0.8 * sn); } }
    if (EVB.look) {   // (batch 14, ev19's two shots. "It looks at her": frozen, eyes locked on it, breath held, not a blink. "The wall has the blade": teeth bared, hauling; it does not come, and her face falls)
      const lk = sm(EVB.look - 0.1, EVB.look + 0.08, u) * (1 - sm(EVB.haul - 0.06, EVB.haul + 0.06, u)), hl = sm(EVB.haul, EVB.haul + 0.12, u), ef = hl * (1 - sm(EVB.haul + 0.46, EVB.haul + 0.72, u)), lost = sm(EVB.haul + 0.5, EVB.haul + 0.8, u);
      if (lk > 0) { T[0].w = Math.max(T[0].w, 6 * lk); T[1].w *= 1 - lk; gw = Math.max(gw, lk); mix(E.frozen, 0.95 * lk); wide = Math.max(wide, 0.6 * lk); o.stop = lk; heave *= 1 - lk; }
      if (hl > 0) { mix(E.haul, 0.95 * ef); mix(E.lost, 0.92 * lost); gw *= 1 - 0.6 * hl; }
      nb = Math.max(lk, ef); bl *= 1 - nb; wn *= 1 - nb; } }
  else if (SPRAY_ON && escapeAt === null && t > T_SPRAY && t < T_CLENCH) {
    gw = sm(T_SPRAY + 0.3, T_SPRAY + 0.9, t) * (1 - sm(T_CLENCH - 0.6, T_CLENCH, t)) * (EVB_ON ? 1 - sm(T_EVB0 - 0.4, T_EVB0, t) * (1 - sm(T_EVS1, T_EVS1 + 0.5, t)) : 1);
    R.head.getWorldPosition(_f2b); n = f20Spw(t, T, 0); xEye = gw; }
  else if (F20.exit && escapeAt === null && t > T_EXIT - 0.4 && t < T_FALL) {
    // wedged at the waist in the second mouth: between its clenches she drags air and looks down at what has her; the haul (effort, keyed), the
    // slam that ends it (flinch, then the eyes fly open), what is under her; sliding out: eyes up the tube she is leaving, one look down, up again
    const stuck = sm(T_EXIT - 0.3, T_EXIT + 0.2, t) * (1 - sm(T_HOPE - 0.4, T_HOPE - 0.15, t)), p = ((t - T_EXIT) / 1.15 % 1 + 1) % 1;
    xAir = stuck * sm(0.5, 0.62, p) * (1 - sm(0.8, 0.98, p)); xShock = fBump(T_HOPE + 0.74, 0.1, 0.4, t);
    xSl = sm(T_SLIDE + 0.15, T_SLIDE + 0.5, t) * (1 - sm(T_FALL - 0.14, T_FALL - 0.02, t)); const dn = sm(T_SLIDE + 0.8, T_SLIDE + 0.86, t) * (1 - sm(T_SLIDE + 1.02, T_SLIDE + 1.1, t));
    xBelow = Math.max(sm(T_HOPE + 0.95, T_HOPE + 1.2, t) * (1 - sm(T_SLIDE - 0.1, T_SLIDE + 0.3, t)), xSl * dn); xSl *= 1 - dn;
    xBl = Math.max(blinkShape(t - T_HOPE - 1.0), blinkShape(t - T_SLIDE - 0.24), blinkShape(t - T_SLIDE - 0.82), blinkShape(t - T_SLIDE - 1.06)); }
  else if (escapeAt === null && t > T_FLOOD - 0.2 && t < T_SUB) {
    // the acid rising round her: her eyes are on its surface and on whatever is about to spew; the burn comes in surges with the eyes screwed shut
    gw = sm(T_FLOOD - 0.1, T_FLOOD + 0.5, t) * (1 - sm(tsto(T_RISE, 0.62), tsto(T_RISE, 0.86), t)); R.head.getWorldPosition(_f2b);
    R.head.getWorldDirection(T[0].p).multiplyScalar(0.45).add(_f2b); T[0].p.y = poolYAt(t); T[0].w = 1.3; n = 1; away = 0.3;
    if (SPRAY_ON) n = f20Spw(t, T, n); xEye = 0.5 * gw;
    const p = ((t - T_FLOOD) / 1.5 % 1 + 1) % 1; xAcid = gw * sm(0.42, 0.55, p) * (1 - sm(0.84, 0.98, p));
    xSurf = sm(T_SUB - 1.45, T_SUB - 1.15, t); xAcid *= 1 - xSurf; wide = Math.max(wide, 0.95 * xSurf); ant *= 1 - xSurf; bl *= 1 - xSurf; wn *= 1 - 0.85 * xSurf; }   // (batch 12, qa19 #41: at the surface she read as sleepy (the burn's shut-eyed surges and the exhaustion's heavy lids and long blinks): the last second above it her eyes are wide open and up, straining for air)
  if (!evs && !evb) for (const [t0, k] of F20.hd) { const d = t - t0; if (d < -0.1) break; if (d > 1.2) continue; hit = Math.max(hit, k * sm(-0.04, 0.13, d) * (1 - sm(0.45, 1.1, d))); }   // (a gout in her face: everything shut until it has run off)
  hit *= 1 - 0.85 * xSurf; o.dis = dis;
  // ---- the expression under it all
  mix(E.watch, 0.85 * watch * (1 - wn)); mix(E.heaving, heave * (1 - Math.max(wn, ant))); mix(E.sprayed, 0.9 * Math.max(hit, und)); mix(E.gaspShut, 0.85 * gsp);
  if (dis > 0) { const sg = 0.5 + 0.5 * afbm(t * 0.9, 331), e = E.disgust; mix(e, 0.96 * dis);
    if (evs) { const g = Math.max(fBump(T_EVS0 + EVS.brush + 1.0, 0.14, 0.34, t), fBump(T_EVS0 + EVS.brush + 2.05, 0.14, 0.4, t)); mix(E.retch, 0.8 * g * dis); }   // (her gorge rises, twice: a gag she clamps down on)                 // slow surges: the lip lifts and presses, the nose works
    c.jaw += dis * 0.16 * (sg - 0.5); c.teeth += dis * 0.4 * (sg - 0.5); c.mouthWide += dis * 0.2 * (sg - 0.5); }
  mix(E.eyeing, 0.8 * xEye * (1 - Math.max(wn, hit)));                             // (a spewer weaving over her, choosing: she cannot look away from it)
  mix(E.air, 0.8 * xAir * (1 - wn)); mix(E.shock, 0.9 * xShock); mix(E.below, 0.85 * xBelow * (1 - 0.6 * wn)); mix(E.plead, 0.85 * xSl * (1 - 0.6 * wn)); mix(E.acid, 0.8 * xAcid * (1 - wn) * (1 - hit));
  // ---- exhaustion: the further in, the heavier her face hangs between frights (lids, brows, jaw), the slower her eyes, the longer her blinks
  const tired = o.tired = escapeAt === null ? f20Tired(t) : 0;
  { const k = tired * (1 - Math.max(wn, ant, wide, dis, hit, watch, xShock, xSurf, 0.75 * gw));   // (a threat in front of her keeps her eyes wide: she sags between them)
    if (k > 0.002) { for (const f of ["lidL", "lidR"]) if (c[f] < 0.6) c[f] += (0.6 - c[f]) * 0.42 * k; c.browL *= 1 - 0.24 * k; c.browR *= 1 - 0.24 * k; c.browSad += (1 - c.browSad) * 0.4 * k;
      c.jaw += 0.09 * k * (1 - c.teeth); c.earsBack = Math.min(c.earsBack, lerp(1, 0.72, k)); c.dart *= 1 - 0.5 * k; c.pant += (1 - c.pant) * 0.7 * k; c.mouthSmile += (-0.8 - c.mouthSmile) * 0.3 * k; }
    const Pb = 2.3, j = Math.floor(t / Pb);
    if (t > T_BLACK0 && hash(j, 322) < 0.3 + 0.6 * tired) { const dt = t - (j * Pb + 0.3 + 1.5 * hash(j, 321)), len = 0.04 + 0.2 * tired;
      xBl = Math.max(xBl, (1 - Math.max(ant, 0.8 * wide, xShock, xSurf)) * sm(-0.07 - 0.04 * tired, 0, dt) * (1 - sm(len, len + 0.13 + 0.12 * tired, dt))); } }
  if (ant > 0) { c.lidL *= 1 - 0.8 * ant; c.lidR *= 1 - 0.8 * ant; c.browL += (1 - c.browL) * 0.5 * ant; c.browR += (1 - c.browR) * 0.5 * ant; c.browSad += (1 - c.browSad) * 0.4 * ant; c.jaw *= 1 - 0.5 * ant; c.pupil += (1 - c.pupil) * 0.5 * ant; }
  if (wn > 0) mix(E.wince, 0.8 * wn * (1 - 0.5 * dis));
  if (cry > 0) mix(E.cryOut, cry);
  if (bOpen > 0) { mix(E.burnt, 0.95 * bOpen * (1 - 0.5 * wn)); hit *= 1 - bOpen; }
  if (wide > 0) { const k = wide * (1 - dis) * (1 - hit); c.lidL *= 1 - 0.9 * k; c.lidR *= 1 - 0.9 * k; c.squint *= 1 - 0.7 * k; c.browL += (1 - c.browL) * 0.45 * k; c.browR += (1 - c.browR) * 0.45 * k; c.pupil += (1 - c.pupil) * 0.6 * k; }
  // ---- gaze: fixations on what is at her
  if (gw > 0 && n > 0) { R.head.updateWorldMatrix(true, false); R.head.matrixWorld.decompose(_f2h, _f2q, _f2a); _f2h.add(_f2a.set(0, 0.1, 0.05).applyQuaternion(_f2q)); _f2q.invert();
    for (let i = 0; i < n; i++) f20Aim(T[i].p, T[i]);
    if (ant > 0.1 || wn > 0.3) away = 0;
    const cc = t / F20_TS, j = Math.floor(cc), a = f20Fix(j - 1, n, T, away), b = f20Fix(j, n, T, away), u = sm(0, 0.05 / F20_TS, cc - j);
    o.gx = lerp(a[0], b[0], u); o.gy = lerp(a[1], b[1], u); o.gw = gw; const on = lerp(a[2], b[2], u);
    if (f20Fid(j) !== f20Fid(j - 1) && hash(j, 307) < 0.3) o.blink = (1 - dis) * blinkShape(t - j * F20_TS - 0.02);   // (a blink rides the saccade)
    // in revulsion the eyes are shut against it; the far one is dragged back to it in slits while she looks
    if (dis > 0) { const sd = clamp(T[1].gx / 0.2, -1, 1), wL = 0.5 + 0.5 * sd, pk = evs ? snp : on * (0.55 + 0.45 * hash(f20Fid(j), 308)), far = lerp(1, evs ? 0.0 : 0.08, pk), near = lerp(1, evs ? 0.12 : 0.86, pk);   // (sd: which side it is on, eased through the middle: at a cut it crossed over for two frames and her whole face mirrored)
      c.asym = lerp(c.asym, -0.8 * sd, dis); c.lidL = lerp(c.lidL, lerp(near, far, wL), dis); c.lidR = lerp(c.lidR, lerp(far, near, wL), dis); c.browL += dis * 0.75 * pk * wL; c.browR += dis * 0.75 * pk * (1 - wL); c.squint = lerp(c.squint, lerp(1, evs ? 0.15 : 0.55, pk), dis); if (evs) { c.pupil = lerp(c.pupil, 0.1, snp); c.browSad += (1 - c.browSad) * 0.6 * snp; o.sd = sd; } }   // (screwed shut; then the far eye flies open on it, that brow up, and shuts again)
    c.dart *= 1 - 0.85 * gw; c.eyeX *= 1 - gw; c.eyeY *= 1 - gw;
    c.earsBack = lerp(c.earsBack, Math.min(c.earsBack, 0.61), gw * (1 - Math.max(dis, hit, wn, 0.6 * ant)));   // (watching it: ears half back and working, flat again on every fright)
  }
  if (bShut > 0) { mix(E.grit, 0.95 * bShut); und *= 1 - bShut; }
  o.blink = Math.max(Math.max(o.blink, bl, xBl) * (1 - snp), bShut) * (1 - bOpen) * (1 - nb); o.wide = wide; o.open = Math.max(bOpen, xSurf, nb);
  if (xSurf > 0) { c.eyeY += (sEyeY - c.eyeY) * 0.8 * xSurf; c.browSad += (1 - c.browSad) * 0.6 * xSurf; c.pupil += (0.2 - c.pupil) * 0.6 * xSurf; c.noBlink = Math.max(c.noBlink || 0, xSurf); }
  // ---- ears: a sound pricks one toward it, then the other, before she looks; a slow uneven working while she watches
  let eL = 0, eR = 0;
  for (const [t0, k] of F20.snd) { const d = t - t0; if (d < -0.05) break; if (d > 0.9) continue; const s = hash(Math.round(t0 * 100), 311) < 0.5, lead = k * fBump(t0 + 0.06, 0.07, 0.5, t), lag = 0.6 * k * fBump(t0 + 0.2, 0.09, 0.55, t);
    eL = Math.max(eL, s ? lead : lag); eR = Math.max(eR, s ? lag : lead); }
  const calm = (1 - Math.max(wn, hit, 0.7 * dis)); o.earL = (eL + 0.22 * gw * afbm(t * 0.8, 341)) * calm; o.earR = (eR + 0.22 * gw * afbm(t * 0.7, 351)) * calm;
  // ---- her voice in her mouth
  let vs = 0; _f2V.fill(0);
  for (const [t0, v, g] of F20.voice) { const d = t - t0; if (d < -0.08) break; if (d > v[5] + 0.3) continue; const w = g * sm(-0.06, 0.03, d) * (1 - sm(v[5], v[5] + 0.24, d)); if (w <= 0) continue; vs += w * w; for (let i = 0; i < 7; i++) _f2V[i] += w * w * v[i]; if (w > o.vw) o.vw = w; }
  if (vs > 0) { for (let i = 0; i < 7; i++) _f2V[i] /= vs; o.v = _f2V; }   // (two sounds overlapping share her mouth: no switch from one shape to the other)
  { const sp = clamp(c.speak || 0, 0, 1); und *= 1 - sp; o.vw *= (1 - 0.9 * und) * (1 - 0.9 * prs); if (cry > 0 && !(sp > 0.3)) { o.vw *= 1 - cry; } }   // (her own words win; a groan or a gasp that falls while it runs on her stays behind her teeth)
  o.dis = Math.max(o.dis, 0.75 * und);
  o.seal = Math.max(hit * (1 - Math.max(cry, gsp)), und, prs * (1 - 0.9 * Math.max(fBump(T_EVS0 + EVS.brush + 1.0, 0.14, 0.34, t), fBump(T_EVS0 + EVS.brush + 2.05, 0.14, 0.4, t)))) * (1 - o.vw); o.rec = rec;   // (pressed shut between her words and the two gags)
  return o;
}
/* ---- faceAt(t): the whole face at scene time t, as a fresh object with FACE's fields ---- */
const _fc = {};
const F_SW = { alarm: fExpr("alarm"), crushed: fExpr("crushed"), gritted: fExpr("gritted"), scream: fExpr("scream"), gasp: fExpr("gasp") };
function faceAt(t, P, out = {}) {
  const esc = escapeAt !== null && t >= escapeAt, tau = esc ? t - escapeAt : 0, c = _fc;
  for (const f of F_KEYS) c[f] = F_BASE[f];
  faceCascade(F_MAIN, esc ? escapeAt : t, c);
  if (esc) faceCascade(branch === "clawed" ? F_CLAW : F_ESC, tau, c);
  if (!esc && vhs80SQ()) { const g = 0.35 * sqGain(t); if (g > 0) for (const f of SQ_F) c[f] = F_BASE[f] + (c[f] - F_BASE[f]) * (1 + g); }
  let blinkHit = 0;
  if (!esc) for (const [t0, a, r, e, full] of FACE_HITS) { const w = fBump(t0, a, r, t); if (w <= 0) continue;
    if (full) { for (const f of F_KEYS) c[f] += (e[f] - c[f]) * w; } else for (const f in e) { if (f === "blink") blinkHit = Math.max(blinkHit, e[f] * w); else c[f] += (1 - c[f]) * e[f] * w; } }
  // round 13: the rolling stomach on her face (10b P.stoW): alarm as a ring comes at her, crushed and gritted as it passes and in the
  // finale clamp, a scream as she is spat back, a dragged gasp in each gap (fear and effort only)
  if (!esc && P && P.stoW) { const w = P.stoW;
    for (const [e, k] of [[F_SW.alarm, 0.65 * w.brace], [F_SW.crushed, 0.85 * w.press], [F_SW.gritted, 0.8 * w.clamp], [F_SW.crushed, w.crush], [F_SW.scream, 0.9 * w.retro], [F_SW.gasp, 0.85 * w.gasp]])
      if (k > 0.002) for (const f of F_KEYS) c[f] += (e[f] - c[f]) * Math.min(1, k); }
  // round 14: the rolling gullet (10_pose P.gulW): alarm as a ring comes down at her, crushed with the breath held as it passes, a jolt of
  // effort as its front lands, a dragged gasp in the slack behind it (fear and effort only)
  if (!esc && P && P.gulW) { const w = P.gulW;
    for (const [e, k] of [[F_SW.alarm, 0.7 * w.brace], [F_SW.crushed, 0.85 * w.press], [F_SW.gritted, 0.6 * w.jolt], [F_SW.gasp, 0.85 * w.gasp]])
      if (k > 0.002) for (const f of F_KEYS) c[f] += (e[f] - c[f]) * Math.min(1, k);
    if (w.press > 0.002) { c.jaw *= 1 - 0.85 * w.press * (1 - w.gasp); c.pant *= 1 - 0.8 * w.press; } }   // (the breath held: jaw shut, no panting)
  const L20 = FACE20 && !esc && P ? face20(t, P, c) : null;                   // (round 20: the threat-driven layer; it bends c and returns the eyes, lids, ears and voice)
  // breath, tremble, the eyes' own life
  const ex = P ? clamp(Math.max(P.flail, 0.7 * P.fear), 0, 1) : 0.5, br = lerp(Math.sin(t * 1.9), Math.sin(t * 8.5), ex), tr = FACE20 ? 0.5 * c.tremble : c.tremble;   // (round 20: half the tremble: at film size it read as tile chatter)
  const sp = speechAt(esc ? tau : t, esc ? (branch === "clawed" ? VIS_CLAW : VIS_ESC) : VIS_MAIN, _vz);
  if (esc && tau < 0.14) { const m = speechAt(t, VIS_MAIN, _vz2), w = 1 - sm(0, 0.14, tau); for (const f of VIS_F) sp[f] = lerp(sp[f], m[f], w); sp.speak = lerp(sp.speak, m.speak, w); sp.loud = lerp(sp.loud, m.loud, w); if (w > 0.5) sp.vis = m.vis; }   // the line she was saying is bitten off, not switched off
  const quiet = 1 - sp.speak;
  let jaw = c.jaw + c.pant * (0.07 + 0.11 * (0.5 + 0.5 * br)) * quiet * (1 - c.teeth) + 0.035 * tr * afbm(t * 17, 211);
  if (L20 && L20.tired > 0) jaw += 0.13 * L20.tired * (0.5 + 0.5 * Math.sin(t * 4.3)) * c.pant * quiet * (1 - c.teeth);   // (spent: the breath slower and deeper)
  let nose = c.nose + 0.22 * c.pant * Math.max(0, br) + 0.1 * tr * Math.max(0, afbm(t * 6, 212));
  const s1 = saccade(t, 0.83, 221), s2 = saccade(t, 0.23, 231), dart = clamp(c.dart, 0, 1);
  let eyeX = c.eyeX + 0.16 * (1 - dart) * s1[0] + 0.62 * dart * s2[0], eyeY = c.eyeY + 0.1 * (1 - dart) * s1[1] + 0.4 * dart * s2[1];
  if (L20 && L20.gw > 0) { eyeX = lerp(eyeX, L20.gx, L20.gw); eyeY = lerp(eyeY, L20.gy, L20.gw); }
  // speech takes the mouth: the held expression gives way to the shapes of the words, louder lines opening wider
  const S = sp.speak, wide = c.mouthWide + (sp.wide - c.mouthWide * 0.4) * S * 0.7, pucker = c.pucker * (1 - 0.5 * S) + sp.pucker * S;
  jaw = (jaw * (1 - 0.72 * S) + sp.jaw * S) * (1 - sp.close * S);
  const teeth = clamp(c.teeth * (1 - 0.6 * S * (1 - sp.teeth)) + sp.teeth * S * 0.6, 0, 1), snarl = c.snarl + (sp.snarl - c.snarl * 0.2) * S * 0.6;
  if (L20 && L20.vw > 0) { const v = L20.v, k = L20.vw * (1 - S);                // (round 20: a cry, a gasp, a groan: her mouth makes it)
    jaw = lerp(jaw, v[0], k); c.mouthWide = lerp(c.mouthWide, v[1], 0.8 * k); c.pucker = lerp(c.pucker, v[2], k); c.browL += (1 - c.browL) * 0.4 * v[6] * k; c.browR += (1 - c.browR) * 0.4 * v[6] * k; }
  if (L20 && L20.seal > 0) jaw *= 1 - 0.92 * L20.seal * (1 - S);
  if (L20 && L20.stop > 0) jaw *= 1 - 0.92 * L20.stop;
  if (L20 && L20.cap < 1) jaw = Math.min(jaw, L20.cap);
  const blink0 = Math.max(blinkHit, blinkAt(t, esc ? (branch === "clawed" ? FACE_BLINKS_CLAW : FACE_BLINKS_ESC) : FACE_BLINKS, esc ? escapeAt : 0, c.noBlink));
  const blink = L20 ? Math.max(blink0 * (1 - (L20.open || 0)), L20.blink) : blink0;   // (her eyes opening on what has been done to her: no stock blink across it)
  const lidG = 0.22 * Math.max(0, -eyeY) - 0.1 * Math.max(0, eyeY);          // lids follow the gaze
  const q1 = tr * afbm(t * 9.3, 213), q2 = tr * afbm(t * 12.7, 214);
  out.browL = clamp(c.browL + 0.07 * q1 + 0.03 * afbm(t * 0.7, 215), 0, 1); out.browR = clamp(c.browR + 0.07 * tr * afbm(t * 8.1, 216) + 0.03 * afbm(t * 0.6, 217), 0, 1);
  out.browKnit = clamp(c.browKnit + 0.08 * q2, 0, 1); out.browSad = clamp(c.browSad + 0.1 * q1, 0, 1);
  out.lidL = clamp(c.lidL + lidG + 0.05 * q2, 0, 1); out.lidR = clamp(c.lidR + lidG + 0.05 * q1, 0, 1); out.squint = clamp(c.squint + 0.1 * q2, 0, 1);
  out.eyeX = clamp(eyeX, -1, 1); out.eyeY = clamp(eyeY, -1, 1); out.pupil = clamp(c.pupil + 0.05 * Math.sin(t * 2.3), 0, 1); out.blink = clamp(blink, 0, 1);
  out.jaw = clamp(jaw, 0, 1); out.mouthWide = clamp(wide, 0, 1); out.mouthSmile = clamp(c.mouthSmile * (1 - 0.35 * S) + 0.18 * q1, -1, 1);
  if (L20 && L20.vw > 0) { const v = L20.v, k = L20.vw * (1 - S); out.mouthWide = clamp(lerp(out.mouthWide, Math.max(out.mouthWide * 0.6, v[1]), k), 0, 1); }
  out.snarl = clamp(snarl + 0.08 * q2 + (L20 && L20.vw > 0 ? L20.vw * (1 - S) * L20.v[4] * 0.6 : 0), 0, 1); out.teeth = L20 && L20.vw > 0 ? clamp(lerp(teeth, L20.v[3], L20.vw * (1 - S)), 0, 1) : teeth; out.cheek = clamp(c.cheek, 0, 1); out.nose = clamp(nose, 0, 1);
  out.earsBack = clamp(c.earsBack, 0, 1); out.earsUp = clamp(c.earsUp, 0, 1); out.tear = clamp(c.tear, 0, 1); out.viseme = S > 0.35 ? sp.vis : "rest";
  if (FACE20 && t > T_SNAP) {   // (batch 19, parent: an open mouth that is not bared teeth is never a wide flat-topped D (it read as a smile): taller and narrower, the corners down and back, the upper lip lifted off the upper teeth; a full scream keeps some width)
    const k = sm(0.25, 0.45, out.jaw) * (1 - out.teeth);
    if (k > 0) { out.mouthSmile = Math.min(out.mouthSmile, lerp(out.mouthSmile, -0.85, k)); out.mouthWide = Math.min(out.mouthWide, lerp(1, 0.28 + 0.3 * sm(0.75, 0.95, out.jaw), k)); out.snarl = Math.max(out.snarl, 0.45 * k); } }
  if (FACE20 && t > T_SPLASH) {   // (batch 16, parent: from the splash on, never a slack open mouth under half-shut lids. Where the two meet (not on a spoken word) the mouth becomes a grimace: teeth bared, lips pulled back and down, the jaw half as far)
    const ld = Math.max(out.lidL, out.lidR, out.blink * 0.6), w0 = sm(0.28, 0.42, out.jaw) * (1 - out.teeth) * sm(0.2, 0.3, ld) * (1 - sm(0.8, 0.9, ld)), w = w0 * (1 - S);
    if (w0 * S > 0) { const q = 1 - 0.85 * w0 * S; out.lidL *= q; out.lidR *= q; out.blink *= q; }   /* (on a spoken or gasped line the mouth keeps its shape and her eyes open instead) */
    if (w > 0) { out.teeth = Math.max(out.teeth, w); out.snarl = Math.max(out.snarl, 0.6 * w); out.jaw *= 1 - 0.55 * w; out.mouthWide = Math.max(out.mouthWide, 0.6 * w); out.mouthSmile = Math.min(out.mouthSmile, lerp(out.mouthSmile, -0.6, w)); out.squint = Math.max(out.squint, 0.5 * w); } }
  out.pucker = clamp(pucker, 0, 1); out.pout = clamp(c.pout + 0.15 * Math.max(0, q2), 0, 1); out.asym = clamp(c.asym, -1, 1); out.speak = S; out.loud = S * sp.loud;
  const tw = (seed) => { const k = Math.floor(t / 1.7 + hash(seed, 3)), u = t / 1.7 + hash(seed, 3) - k; return hash(k, seed) > 0.6 ? Math.sin(Math.PI * clamp(u / 0.12, 0, 1)) * (hash(k, seed + 1) - 0.3) : 0; };
  out.earL = (1 - out.earsBack) * tw(241) + 0.25 * tr * afbm(t * 7, 243); out.earR = (1 - out.earsBack) * tw(251) + 0.25 * tr * afbm(t * 6.3, 253);
  if (L20) { out.earL += L20.earL; out.earR += L20.earR; out.disgust = clamp(L20.dis, 0, 1); } else out.disgust = 0;
  return out;
}
function updateFace(P, t) { const o = window.__face.force; faceAt(t, P, FACE); if (HERBOLD) herFaceBold(t, FACE); if (o) Object.assign(FACE, typeof o === "function" ? o(t) : o); return FACE; }
/* round 16 (b16h, "bold"): inside the gut her fear and effort are played bigger so they read at normal framing in the face shots, not only in
   close-up: every expressive channel is pushed away from F_BASE by up to 1.35x (brows, lids, squint, jaw, mouth, snarl / teeth, cheek, nose,
   ears, tears), eased in through the swallow and out at the black; the eyes' aim and the pupils are left as they are. Pure in t. */
const HER_FACE_K = ["browL", "browR", "browKnit", "browSad", "lidL", "lidR", "squint", "jaw", "mouthWide", "mouthSmile", "snarl", "teeth", "cheek", "nose", "earsBack", "tear"];
function herFaceBold(t, F) {
  const k = escapeAt === null ? 0.35 * sm(T_SNAP + 0.3, T_GULP, t) * (1 - sm(T_BLACK - 0.5, T_BLACK + 0.5, t)) : 0; if (k <= 0) return;
  for (const n of HER_FACE_K) { const b = F_BASE[n], v = F[n] + (F[n] - b) * k; F[n] = n === "mouthSmile" ? clamp(v, -1, 1) : clamp(v, 0, 1); }
}

/* ---------- FACE -> the detailed head ---------- */
const _fq = new THREE.Quaternion(), _fZ = new V(0, 0, 1), _fv = new V(), _fX = new V(1, 0, 0);
const FMORPH = { mesh: null, base: null, w: {}, sig: "" };
function faceMorphs(W) {
  const fc = R.face; if (!fc) return;
  if (!FMORPH.mesh) { const hm = cmat("head", true); FMORPH.mesh = R.meshes.find((m) => m.material === hm); if (!FMORPH.mesh) return; FMORPH.base = FMORPH.mesh.geometry.attributes.position.array.slice(); }
  let sig = ""; for (const k in W) sig += Math.round(W[k] * 400) + ",";
  if (sig === FMORPH.sig) return; FMORPH.sig = sig;
  const pos = FMORPH.mesh.geometry.attributes.position, a = pos.array; a.set(FMORPH.base);
  for (const k in W) { const w = W[k], m = fc.morphs[k]; if (!m || Math.abs(w) < 0.004) continue; const ix = m.idx, d = m.d;
    for (let i = 0, j = 0; i < ix.length; i++, j += 3) { const o = ix[i] * 3; a[o] += d[j] * w; a[o + 1] += d[j + 1] * w; a[o + 2] += d[j + 2] * w; } }
  pos.needsUpdate = true;
}
function lidPose(l, rim) {                                                   // stretch the lid from its socket edge so its rim sits at `rim` (eye-local y)
  const u = l.userData, s = (u.top - rim) / (u.top - u.rim), ty = u.top - s * u.top, tz = 0.0048 * PROP.eye * clamp((s - 1) / 0.35, 0, 1);   // and it rides forward over the bulge of the eye as it closes
  l.scale.set(1, s, 1); l.position.copy(u.p0).add(_fv.set(0, ty, tz).applyQuaternion(l.quaternion)); return tz;
}
/* (parent) "Her face: it burns": her mouth never hangs open with her tongue showing and her eyes never go heavy-lidded: a pain grimace through
   clenched, bared teeth; eyes screwed shut, then wide and on her arm. Applied last, over every layer (speech, cries, the look down). snaptrap-burnmouth */
const BURNMOUTH = (() => { try { return localStorage.getItem("snaptrap-burnmouth") !== "off"; } catch (e) { return true; } })();
function burnMouth(F, t) { if (!BURNMOUTH || !(BURN_X > 0)) return; const b = t - T_EVS0 - (EVS_X - BURN_X), k = sm(-0.5, -0.2, b) * (1 - sm(BURN_X, BURN_X + 0.25, b)); if (k <= 0) return;
  const op = sm(0.72, 0.8, b);
  F.jaw = lerp(F.jaw, Math.min(F.jaw, 0.16), k); F.teeth = lerp(F.teeth, Math.max(F.teeth, 0.9), k); F.mouthWide = lerp(F.mouthWide, Math.max(F.mouthWide, 0.75), k);
  F.snarl = lerp(F.snarl, Math.max(F.snarl, 0.45), k); F.mouthSmile = lerp(F.mouthSmile, Math.min(F.mouthSmile, -0.6), k); if (F.pout !== undefined) F.pout = lerp(F.pout, 0, k);
  if (op > 0) { const w = k * op; F.lidL = lerp(F.lidL, Math.min(F.lidL, 0.06), w); F.lidR = lerp(F.lidR, Math.min(F.lidR, 0.06), w); F.squint = lerp(F.squint, Math.min(F.squint, 0.15), w); F.blink = lerp(F.blink, 0, w);
    F.eyeY = lerp(F.eyeY, Math.max(F.eyeY, -0.4), w); F.pupil = lerp(F.pupil, Math.min(F.pupil, 0.25), w); F.browSad = lerp(F.browSad, Math.max(F.browSad, 0.9), w); F.browL = lerp(F.browL, Math.max(F.browL, 0.7), w); F.browR = lerp(F.browR, Math.max(F.browR, 0.7), w); } }
/* end20 (the parent: "you own her face in the last act now"): in the near brush her mouth on the detailed head was a small open upturned
   shape at 112.8 .. 113.2, close to a faint smile (the disgust mix: jaw 0.24, mouth wide 0.8, the lip lifted). A final clamp, as burnMouth
   is, through the brush's hold: lips pressed shut and thin, the corners dragged down, nose wrinkled, brows knit, eyes narrowed on it. The
   wide-mouthed horror as it comes in (before the brush) is left. Each entry of E20M: [from, to (s from T_EVS0), ease in, ease out] */
let E20M = null;   // (built on first use: EVS is 12dz's, read after this file)
function end20Mouth(F, t) { if (!END20 || !EVS_ON) return; if (!E20M) E20M = [[EVS.brush - 0.3, EVS.bOut + 0.3, 0.3, 0.4]]; const u = t - T_EVS0; let k = 0; for (const [a, b, i, o] of E20M) k = Math.max(k, sm(a, a + i, u) * (1 - sm(b, b + o, u))); if (k <= 0) return;
  F.jaw = lerp(F.jaw, Math.min(F.jaw, 0.04), k); F.teeth = lerp(F.teeth, Math.min(F.teeth, 0.05), k); F.mouthWide = lerp(F.mouthWide, 0.3, k); F.mouthSmile = lerp(F.mouthSmile, Math.min(F.mouthSmile, -0.85), k);
  F.snarl = lerp(F.snarl, Math.min(F.snarl, 0.35), k); if (F.pout !== undefined) F.pout = lerp(F.pout, 0.25, k); F.nose = lerp(F.nose, Math.max(F.nose, 1), k); F.browKnit = lerp(F.browKnit, Math.max(F.browKnit, 1), k);
  F.squint = lerp(F.squint, Math.max(F.squint, 0.7), k); if (F.speak !== undefined) F.speak = lerp(F.speak, 0, k); }
function faceStep(P, t) {
  const F = updateFace(P, t), main = secIsMain(t); burnMouth(F, t); end20Mouth(F, t);
  if (FACE20 && F20.o && F20.o.rec > 0.002) { R.head.rotateX(F20.hk[0] * F20.o.rec); R.head.rotateY(F20.hk[1] * F20.o.rec * F20.o.sd); }   // (batch 5: her head drawn back and further off from the thing on her cheek)
  const eb = F.earsBack, eu = F.earsUp;
  // (round 20, face20: a prick (earL / earR > 0) lifts that ear off flat, so the ears can act while they are pinned)
  const EP = FOPT.ear !== "D" && EARO.pose;                                // (round 17 designs that have their own ear pose)
  R.ears.forEach((e) => { const s = e.userData.s, tw = s < 0 ? F.earL : F.earR, a = FACE20 ? clamp(eu + Math.max(0, tw) * (1 + 0.6 * eb), 0, 1.2) : clamp(eu + Math.max(0, tw), 0, 1.2), f = FACE20 ? clamp(eb * (1 - 0.62 * clamp(tw, 0, 1)) + Math.max(0, -tw) * 0.6, 0, 1) : clamp(eb + Math.max(0, -tw) * 0.6, 0, 1); if (EP) { e.rotation.set(EP.fwd * a - EP.back * f, s * (0.25 * tw + EP.twist * f), -s * (0.02 * a + EP.out * f)); if (e.userData.cup) e.userData.cup.scale.setScalar(1 - (EP.cup || 0) * sm(0.15, 0.85, f)); return; }   // pinned back and down in fear (airplane ears), forward and up when alert
    e.rotation.set(0.18 * a - 0.55 * f, s * 0.12 * a + s * 0.25 * tw, -s * (0.05 * a + 0.55 * f)); });
  const blinkL = 1 - (1 - F.lidL) * (1 - F.blink), blinkR = 1 - (1 - F.lidR) * (1 - F.blink);
  if (typeof R.faceApply === "function") { R.faceApply(F, P, t); return; }      // another head (the PS1 one) poses its own face from FACE
  if (!R.face) {                                                            // a head with only the legacy face bones
    R.mouth.rotation.x = 0.34 * F.jaw;
    R.pupils.forEach((p) => p.scale.set(0.5 + 2.4 * F.pupil, 0.95 + 0.5 * F.pupil, 1));
    R.lids.forEach((l) => { if (!l.userData.rest) return; if (l.userData.p0 === undefined) l.userData.p0 = l.position.clone(); const close = clamp(((l.userData.s < 0 ? blinkL : blinkR) - 0.28) / 0.72, -0.4, 1) * (1 - 0.2 * F.squint) + 0.3 * F.squint;
      l.position.copy(l.userData.p0).add(_fv.set(0, -0.0255 * Math.max(0, close) + 0.004 * Math.min(0, close), 0).applyQuaternion(l.userData.rest)); l.quaternion.copy(l.userData.rest).multiply(_fq.setFromAxisAngle(_fX, 0.25 * close)); });
    R.brows.forEach((b) => { if (b.userData.p0 === undefined) b.userData.p0 = b.position.clone(); const s = b.userData.s, r = s < 0 ? F.browL : F.browR; b.rotation.set(0, 0, s * (0.12 + 0.5 * F.browKnit - 0.6 * F.browSad)); b.position.copy(b.userData.p0); b.position.y += 0.012 * (r - 0.25) - 0.003 * F.browKnit; });
    return;
  }
  const as = F.asym, sideW = (s) => 1 + 0.45 * s * as;                        // s = -1 her left
  // jaw: drops for the open mouth, slides a touch to the working side when she grits her teeth
  R.mouth.rotation.set(0.37 * F.jaw, 0, 0.05 * as * Math.max(F.teeth, F.snarl * 0.5));
  // eyes
  const ex = F.eyeX, ey = F.eyeY;
  R.gaze.forEach((g) => { const u = g.userData, s = u.s, tx = ex * (ex * s > 0 ? 0.0095 : 0.0115) * PROP.eye;       // a little less travel toward the outer corner
    g.position.copy(u.p0).add(_fv.set(tx, ey * 0.0062 * PROP.eye, -0.0012 * ex * ex - 0.001 * ey * ey).applyQuaternion(u.rest)); g.quaternion.copy(u.rest).multiply(_fq.setFromAxisAngle(_Y, ex * 0.22)); });
  R.pupils.forEach((p) => p.scale.set(lerp(0.42, 2.5, F.pupil), lerp(0.92, 1.55, F.pupil), 1));
  const lowRimOf = (sq) => lerp(-0.0208, -0.0055, sq) * PROP.eye;   // (eye-local heights scale with the eye: PROP.eye, round 11)
  R.lids.forEach((l, i) => { const u = l.userData, s = u.s, L = s < 0 ? blinkL : blinkR, sq = clamp(F.squint + 0.25 * F.cheek + 0.2 * Math.max(0, F.mouthSmile), 0, 1) * (1 - 0.0 * s), lo = lowRimOf(sq);
    const rim = L < 0.28 ? lerp(0.0215, 0.0125, L / 0.28) * PROP.eye : lerp(0.0125 * PROP.eye, lo + 0.0006, (L - 0.28) / 0.72);
    const slant = s * (0.2 * F.browKnit * (1 - 0.6 * F.browSad) - 0.17 * F.browSad) * (1 - 0.7 * sm(0.5, 1, L));                // angry lids slope in toward the nose, grieving ones out
    l.quaternion.copy(u.rest).multiply(_fq.setFromAxisAngle(_fZ, slant)); lidPose(l, rim);
    const ll = R.lidsLo[i]; ll.quaternion.copy(ll.userData.rest).multiply(_fq.setFromAxisAngle(_fZ, -s * 0.08 * sq)); const tz = lidPose(ll, lo);
    const tb = R.tears[i], k = Math.max(0.001, F.tear); tb.scale.set(0.6 + 0.4 * k, k, k); tb.position.copy(tb.userData.p0).add(_fv.set(0, lo + 0.0208, tz + 0.0006).applyQuaternion(tb.userData.rest)); });   // the water stands on the lower lid, wherever that is
  // brows: raise, pinch together, slant
  R.brows.forEach((b) => { const s = b.userData.s, r = s < 0 ? F.browL : F.browR, kn = F.browKnit, sad = F.browSad;
    b.rotation.set(0, 0, s * (0.1 + 0.52 * kn * (1 - 0.5 * sad) - 0.62 * sad - 0.08 * (r - 0.25)));
    b.position.copy(b.userData.p0); b.position.x -= s * 0.0042 * kn; b.position.y += 0.0125 * (r - 0.25) - 0.003 * kn * (1 - sad) + 0.0025 * sad; b.position.z += 0.001 * r; });
  R.nose.position.copy(R.nose.userData.p0); R.nose.position.y += 0.0042 * F.nose + 0.002 * F.snarl; R.nose.rotation.x = -0.22 * F.nose;
  // skin
  if (main || !FMORPH.mesh) {
    const W = FMORPH.w, sn = clamp(F.snarl + 0.32 * F.jaw * (1 - 0.5 * F.pucker) + 0.55 * F.teeth, 0, 1.15), sm0 = Math.max(0, F.mouthSmile), fr = Math.max(0, -F.mouthSmile), open = clamp(Math.max(F.jaw * 1.3, F.teeth) * (0.35 + 0.65 * F.mouthWide) + 0.5 * F.teeth, 0, 1);
    W.browUpL = F.browL - 0.25; W.browUpR = F.browR - 0.25; W.browKnit = F.browKnit; W.browSad = F.browSad;
    W.squintL = W.squintR = F.squint; W.nose = F.nose;
    for (const [s, n] of [[-1, "L"], [1, "R"]]) { const k = sideW(s);
      W["cheek" + n] = clamp(F.cheek * k + 0.3 * sm0, 0, 1.2); W["snarl" + n] = clamp(sn * k, 0, 1.25); W["wide" + n] = clamp(F.mouthWide * k - 0.5 * F.pucker, -0.6, 1.2);
      W["smile" + n] = clamp(sm0 * k, 0, 1.3); W["frown" + n] = clamp(fr * (2 - k), 0, 1.3); W["cornerOpen" + n] = clamp(open * k, 0, 1.2); }
    W.loLip = clamp(0.95 * F.teeth + 0.3 * F.jaw * (0.4 + F.mouthWide) - 0.4 * F.pout, 0, 1); W.pucker = F.pucker; W.pout = F.pout;
    faceMorphs(W);
  }
}
/* (12dz evsShots, a minimal hook) "Her face: it unrolls at her": the stock lens sat behind her own raised forearm for the whole shot. This one is on her
   right, the side away from A and from the arm she wards it off with, a little under her eye-line, so her face is open to it */
/* "Her face: it unrolls at her". Through this shot she is at the wall with her back to the everter (her face a hand from the flesh), and
   only spins round to it at the cut: no lens inside the chamber can see her face (the stock one, and round 20's first, were shoved round
   behind her head). So: an X-ray lens out beyond the wall, on the line of her face (followed slowly, so it holds while she turns), a
   little to the side away from the everter so it unrolls over her shoulder behind her; the near wall is cut away in a flat section just
   in front of her face (f20UnrollCut), like the chamber's other X-ray face shot. Without the X-ray: sprFaceLens as before. */
const _f2F = new V(), _f2S = new V(), _f2M = new V();
/* (batch 4) The lens never follows her spin. Lens 1 (X-ray) keeps the line her face had when the shot began; once her face has come
   round to the everter's side (her forward against the line to its mouth: a test with no memory, so a seek lands on the same lens) the
   shot CUTS to lens 2, fixed inside the chamber over the everter's shoulder, looking back at her face. Neither comes nearer than 0.6 m. */
function f20UnrollXr(t) {
  if (CAM19_EASE["Her face: it unrolls at her"]) delete CAM19_EASE["Her face: it unrolls at her"];   // (cam19 eases this shot's lens over 0.25 s: with a cut inside the shot that dragged the lens through her head. Only reached under face20 with the X-ray on)
  const hd = headW(), L = F20.lens; _f2F.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_f2q)); _f2F.y = 0; if (_f2F.lengthSq() < 1e-4) _f2F.copy(away); _f2F.normalize();
  const K = evsTrackA(t - T_EVS0), M = evsPt(t, K.hx, K.hy, K.hz, new V()), toM = new V().copy(M).sub(hd).setY(0); if (toM.lengthSq() > 1e-4) toM.normalize();   // (the everter's head, where its stalk begins: steady. Its mouth swings over her and its bearing whips about)
  const u = F20.un, live = u.t !== null && t >= u.t && t - u.t < 0.25, turned = t - T_EVS0 > EVS.face + F20.cutAt; u.t = t; u.two = turned;   // (batch 12, qa19 #38: ONE cut, by the clock (her head's bearing crossed my old test three times as she turned). Lens 1, swung toward the side she first turns to, holds her face for F20.cutAt s; as she whips round to the everter the shot cuts to lens 2, fixed on the everter's side, and she turns INTO it and stays)
  if (turned) {                                                              // lens 2: over the everter's shoulder
    const d = toM.clone(), s = new V().crossVectors(d, up(1)).normalize(), sg = c19Latch("f20u2", t, -u.ms);
    const P = hd.clone().addScaledVector(d, 0.95).addScaledVector(s, sg * 0.28).add(up(0.14)); stoInside(P, t); bodyPushOut(P, STO_CLR || 0.3); gutSafe(P, t);
    const r = P.clone().sub(hd), rl = r.length(); if (rl < 0.6) P.copy(hd).addScaledVector(rl > 1e-3 ? r.multiplyScalar(1 / rl) : d, 0.6);
    spwVEase("f20u2L", P, t, 0.3); return [P, hd.clone().add(up(-0.02))]; }
  if (!live) { u.F.copy(_f2F); u.ms = new V().crossVectors(_f2F, up(1)).dot(_f2M.copy(M).sub(hd)) < 0 ? -1 : 1; }   // (the shot begins: her face's line, kept)
  _f2S.crossVectors(u.F, up(1)).normalize(); const a = L[0] * Math.PI / 180;
  const P = hd.clone().addScaledVector(u.F, Math.cos(a) * L[1]).addScaledVector(_f2S, u.ms * Math.sin(a) * L[1]).add(up(L[2])), aim = hd.clone().add(up(-0.02));
  u.xr = clStomach(P, t) < 0.12; if (!u.xr) { stoInside(P, t); bodyPushOut(P, STO_CLR || 0.3); gutSafe(P, t); const r = P.clone().sub(hd), rl = r.length(); if (rl < 0.7) P.copy(hd).addScaledVector(r, 0.7 / Math.max(rl, 1e-3)); }
  spwVEase("f20uL", P, t, 0.3); spwVEase("f20uT", aim, t, 0.3);
  return [P, aim];
}
F20.hk = [-0.14, -0.16]; F20.fill = 0.8;
F20.un = { t: null, F: new V(0, 0, 1), ms: 1, two: false };
function f20UnrollCut(t) { const [P] = f20UnrollXr(t); if (F20.un.two || !F20.un.xr) return null; const h = headW(), n = P.clone().sub(h).setY(0); if (n.lengthSq() < 1e-4) n.copy(side); n.normalize();
  let dp = 0.18; for (let d = 0.1; d <= 1.3; d += 0.05) { if (clStomach(h.clone().addScaledVector(n, d), t) < 0.1) { dp = Math.max(0.18, d - 0.08); break; } dp = d; }   // (the plane just inside the near wall, clear of her nose)
  return { mode: 2, p: h.clone().addScaledVector(n, dp), n, axis: up(1), len: 1.6 * STO_R.y / 1.05, rad: 2.0 * STO_KH, open: 1 }; }
/* "Her face: it burns" (added, BURN_X s at the everter sequence's end): close on her as the deluge stops. One fixed lens, three-quarter front on
   the line her face has when the shot begins, at her eye height, never nearer than 0.7 m; aimed at her face, so the frame's foot is above her collarbone.
   If the wall is between, an X-ray section just inside it (as the unroll shot's first lens). */
F20.bn = { t: -9, F: new V(0, 0, 1), sg: 1, xr: false };
function f20BurnLens(t) {   // (parent: look-ahead lens calls at other times (staging) fed this shot's ease and its facing latch: in play the shot opened 10 m outside the plant and glided in from behind her. Only the frame's own call keeps state)
  if (typeof END20_T === "undefined" || !END20 || t === END20_T || BURNLENS_OLD) return f20BurnLens0(t);
  const u = F20.bn, s0 = [u.t, u.F.clone(), u.sg, u.xr], ks = ["f20bL", "f20bT"], s1 = ks.map((k) => [SPW_VE[k] && SPW_VE[k].clone(), SPW_VE0[k] && SPW_VE0[k].clone(), _veT[k], _veP[k]]);
  const r = f20BurnLens0(t);
  u.t = s0[0]; u.F.copy(s0[1]); u.sg = s0[2]; u.xr = s0[3];
  ks.forEach((k, i) => { if (s1[i][0]) SPW_VE[k].copy(s1[i][0]); else delete SPW_VE[k]; SPW_VE0[k] = s1[i][1]; _veT[k] = s1[i][2]; _veP[k] = s1[i][3]; });
  return r;
}
const BURNLENS_OLD = (() => { try { return localStorage.getItem("snaptrap-burnlens-own") === "off"; } catch (e) { return false; } })();
function f20BurnLens0(t) {
  const hd = headW(), u = F20.bn, live = t >= u.t && t - u.t < 0.25; u.t = t;
  if (!live) { _f2F.set(0, 0, 1).applyQuaternion(R.head.getWorldQuaternion(_f2q)); _f2F.y = 0; if (_f2F.lengthSq() < 1e-4) _f2F.copy(away); u.F.copy(_f2F.normalize());
    u.sg = new V().crossVectors(u.F, up(1)).dot(wp(R.armL.el).sub(hd)) > 0 ? 1 : -1; }                // (the side her left arm is on: she looks down at it)
  _f2S.crossVectors(u.F, up(1)).normalize(); const a = F20.bl[0] * Math.PI / 180, D = F20.bl[1];
  const P = hd.clone().addScaledVector(u.F, Math.cos(a) * D).addScaledVector(_f2S, u.sg * Math.sin(a) * D).add(up(F20.bl[2]));
  u.xr = XRAY_ON && clStomach(P, t) < 0.12;                                                        // (the lens would be in or beyond the wall: section it)
  if (!u.xr) { stoInside(P, t); bodyPushOut(P, STO_CLR || 0.3); gutSafe(P, t); const r = P.clone().sub(hd), rl = r.length(); if (rl < 0.55) P.copy(hd).addScaledVector(rl > 1e-3 ? r.multiplyScalar(1 / rl) : u.F, 0.55); }
  spwVEase("f20bL", P, t, 0.35); { const r = P.clone().sub(hd), rl = r.length(); if (rl < 0.55 && rl > 1e-3) P.copy(hd).addScaledVector(r, 0.55 / rl); } const aim = hd.clone().add(up(F20.bl[3])).addScaledVector(_f2S, u.sg * F20.bl[4]); spwVEase("f20bT", aim, t, 0.3);   // (aimed above her face, so the picture's foot (inside the film's bars) is at her collarbone, never below it)
  return [P, aim];
}
function f20BurnCut(t) { const [P] = f20BurnLens(t); if (!F20.bn.xr) return null; const h = headW(), n = P.clone().sub(h).setY(0); if (n.lengthSq() < 1e-4) n.copy(side); n.normalize();
  let dp = 0.18; for (let d = 0.1; d <= 1.3; d += 0.05) { if (clStomach(h.clone().addScaledVector(n, d), t) < 0.1) { dp = Math.max(0.18, d - 0.08); break; } dp = d; }
  return { mode: 2, p: h.clone().addScaledVector(n, dp), n, axis: up(1), len: 1.6 * STO_R.y / 1.05, rad: 2.0 * STO_KH, open: 1 }; }
function f20UnrollLens(t) { return XRAY_ON ? f20UnrollXr(t) : sprFaceLens(t, pose(t), 24, 0.95, 0.05); }
F20.lens = [38, 1.1, 0.02, 0.22]; F20.cutAt = 0.6; F20.keyK = 0.35; F20.bl = [22, 0.58, -0.05, -0.02, 0.07]; F20.fillB = 0;   /* (the burn lens: degrees off her face line to her left arm's side, metres out, height, aim height, aim toward the arm; its fill) */
window.__face = { FACE, faceAt, EXPR, fExpr, F20, force: null, times: () => ({ T_EVS0, EVS, T_FLOOD, T_RISE, T_SUB, T_STILL, T_BLACK, imp: typeof spew21Impacts === "function" ? spew21Impacts() : null, voice: F20.voice.filter((v) => v[0] > T_EVS0 && v[0] < T_EVS1).map((v) => [+v[0].toFixed(2), v[2]]) }), tiles: () => { const f = LOOK.ps1 && P1.face; return f ? [f.eyes[0].cur, f.eyes[1].cur, f.mouth.cur] : null; }, visemes: { VIS_MAIN, VIS_ESC, VIS_CLAW } };
