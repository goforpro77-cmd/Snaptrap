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
     speak  0..1 while a line is being said  loud  0..1 how hard she is shouting it earL earR  -1..1 a twitch on top of earsBack / earsUp */
const FACE = { browL: 0.25, browR: 0.25, browKnit: 0, browSad: 0, lidL: 0.28, lidR: 0.28, squint: 0, eyeX: 0, eyeY: 0, pupil: 0.3, blink: 0, jaw: 0, mouthWide: 0, mouthSmile: 0,
  snarl: 0, teeth: 0, cheek: 0, nose: 0, earsBack: 0, earsUp: 0, tear: 0, viseme: "rest", pucker: 0, pout: 0, asym: 0, speak: 0, loud: 0, earL: 0, earR: 0 };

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
if (FOPT.ear !== "D") for (const k of ["strain", "gritted", "crushed", "pain"]) EXPR[k] = Object.assign({}, EXPR[k], { earsBack: 0.5 });   // (round 17: effort lays the new ears halfway back; fear and the scream pin them flat)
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
  [T_SLASH + 0.02, "defiant", 0.1, 0.4, { jaw: 0.5, mouthSmile: 0.55, teeth: 0.4 }],   // "HA!"
  // (open20, the taunt: the grin goes as she hears them, she watches them stand up over her, flinches from the feint, hacks at it, and knows)
  ...(OPEN_X > 0 ? [[T_TAUNT + 0.15, "uneasy", 0.25, 0.5, { eyeY: 0.3 }], [T_TAUNT + 0.75, "dread", 0.3, 0.6, { eyeY: 0.65 }], [TAUNT_FEINT - 0.02, "wince", 0.07, 0.4],
    [TAUNT_FEINT + 0.22, "defiant", 0.12, 0.45, { jaw: 0.45, eyeY: 0.4 }], [TAUNT_FEINT + 0.75, "terror", 0.25, 0.55, { eyeY: 0.5 }]] : []),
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
  [T_GULP + 0.5, "choking", 0.1, 0.45, { eyeY: 0.8, tear: 0.75 }],         // the throat clamps back on her chest, her arms still up over its lip
  [T_GULP + 0.68, "crushed", 0.1, 0.45, { lidL: 0.6, lidR: 0.55 }],        // the first wave lands on her and drives her through
  [T_GULP + 1.05, "panic", 0.2, 0.6, { tear: 0.75, eyeX: -0.6 }],          // stuck in the ring: claustrophobia, eyes everywhere
  [T_GULP + 1.3, "strain", 0.14, 0.5, { eyeY: 0.7, tear: 0.8 }],           // "It won't— let GO of me—": it bites again
  [T_GULP + 1.75, "reaching", 0.18, 0.55, { eyeY: 1, tear: 0.85 }],        // her hand straight back up for the way out
  [T_GULP + 2.1, "pleading", 0.15, 0.5, { eyeY: 1, tear: 0.9, pupil: 0.9 }],   // it slips her back up: "I can— I can reach—"
  [T_GULP + 2.72, "crushed", 0.1, 0.45, { jaw: 0.2 }],                     // it bites down and takes her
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
const _fPrep = (tr) => tr.map(([t0, name, d, z, over]) => ({ t: t0, d, z, e: fExpr(name, over) }));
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
  ...Array.from({ length: THR_N }, (_, i) => [T_GULP + 0.5 + i * THR_P, 0.06, 0.24, { squint: 0.8, teeth: 0.6, cheek: 0.5 }]),                    // each bite of the throat's ring
  ...Array.from({ length: CHEW_N }, (_, i) => [T_SPHINCTER - 0.05 + i * CHEW_P, 0.06, 0.24, { squint: 0.8, teeth: 0.6, cheek: 0.5 }]),           // and of the cardia's
  [T_SLAM, 0.04, 0.25, { squint: 0.9, blink: 0.9, jaw: 0.4 }],
  ...[0, 1, 2, 3, 4, 5].map((i) => [tsto(T_POUND, 0.12) + i * (2 * Math.PI / 13), 0.05, 0.16, { squint: 0.45, blink: 0.35, teeth: 0.3 }]),   // every blow on the wall jars her
  ...[0, 1, 2].map((i) => [tsto(T_SPLASH, 0.28) + i * 0.16, 0.05, 0.1, { jaw: 0.5, squint: 0.4, cheek: 0.4 }]),                           // coughing it up
  ...[0, 1, 2, 3].map((i) => [tsto(T_CLENCH, 1.6) + i * 0.55, 0.12, 0.3, { browSad: 0.3, squint: 0.35, jaw: 0.12, pout: 0.4 }]),        // quiet sobs
].map(([t0, a, r, e]) => [t0, a, r, typeof e === "string" ? fExpr(e) : e, typeof e === "string"]);
/* ---- blinks: on the beats (a thought, a turn of the head, a swallow), plus idle ones when she is calm enough to have them ---- */
const FACE_BLINKS = [0.55, 1.75, 2.82, 3.62, 4.32, 5.2, T_SEE - 0.2, 6.75, 7.42, 8.28, 8.62, T_FLEE + 0.02, T_PRONE + 0.1, T_WRIST + 0.5, T_HANG + 0.1, T_DEEP + 0.15, 17.86 + OPEN_X, 18.14 + OPEN_X, 18.5 + OPEN_X, T_IN + 0.2, T_IN + 0.98, T_GULP + 1.0,
  T_SHOVE + 0.25, T_BRACE - 0.15, T_SLIP + 0.9, T_VALVE + 1.95, T_DUCT + 0.75, T_POCKET + 0.05, T_FOLDS + 0.2, T_FOLDS + 1.6, T_RELIEF + 0.35, T_UNCHOKE + 0.2, T_CARDIA - 0.08, T_SPHINCTER + 0.15, tsto(T_SPLASH, 0.75), tsto(T_SPLASH, 0.88), tsto(T_STAB, -0.42), tsto(T_STAB, 0.85), tsto(T_CLENCH, 0.2), tsto(T_CLENCH, 0.9), tsto(T_CLENCH, 1.05), tsto(T_FLOOD, 1.55), tsto(T_STILL, -0.5)];
const FACE_BLINKS_ESC = [1.1, 2.6, 3.6, 3.82, 4.9, 5.6, 6.2, 7.0, 7.7, 8.4], FACE_BLINKS_CLAW = [2.5, 2.95, 4.6, 5.1, 5.35, 6.4, 7.3, 8.2];
const blinkShape = (dt) => dt < -0.06 || dt > 0.13 ? 0 : dt < 0 ? sm(-0.06, 0, dt) : 1 - sm(0.015, 0.13, dt);
function blinkAt(t, list, off, noBlink) {
  let b = 0; for (const tb of list) b = Math.max(b, blinkShape(t - off - tb));
  const P0 = 2.7, k = Math.floor((t + 0.5) / P0);                           // idle blinks on a jittered lattice, the odd one doubled
  for (const j of [k - 1, k]) { const tb = j * P0 + 0.5 + 1.6 * hash(j, 201), w = 1 - clamp(noBlink * 1.2, 0, 1); b = Math.max(b, w * blinkShape(t - tb)); if (hash(j, 203) > 0.75) b = Math.max(b, w * blinkShape(t - tb - 0.24)); }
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
  // breath, tremble, the eyes' own life
  const ex = P ? clamp(Math.max(P.flail, 0.7 * P.fear), 0, 1) : 0.5, br = lerp(Math.sin(t * 1.9), Math.sin(t * 8.5), ex), tr = c.tremble;
  const sp = speechAt(esc ? tau : t, esc ? (branch === "clawed" ? VIS_CLAW : VIS_ESC) : VIS_MAIN, _vz);
  if (esc && tau < 0.14) { const m = speechAt(t, VIS_MAIN, _vz2), w = 1 - sm(0, 0.14, tau); for (const f of VIS_F) sp[f] = lerp(sp[f], m[f], w); sp.speak = lerp(sp.speak, m.speak, w); sp.loud = lerp(sp.loud, m.loud, w); if (w > 0.5) sp.vis = m.vis; }   // the line she was saying is bitten off, not switched off
  const quiet = 1 - sp.speak;
  let jaw = c.jaw + c.pant * (0.07 + 0.11 * (0.5 + 0.5 * br)) * quiet * (1 - c.teeth) + 0.035 * tr * afbm(t * 17, 211);
  let nose = c.nose + 0.22 * c.pant * Math.max(0, br) + 0.1 * tr * Math.max(0, afbm(t * 6, 212));
  const s1 = saccade(t, 0.83, 221), s2 = saccade(t, 0.23, 231), dart = clamp(c.dart, 0, 1);
  let eyeX = c.eyeX + 0.16 * (1 - dart) * s1[0] + 0.62 * dart * s2[0], eyeY = c.eyeY + 0.1 * (1 - dart) * s1[1] + 0.4 * dart * s2[1];
  // speech takes the mouth: the held expression gives way to the shapes of the words, louder lines opening wider
  const S = sp.speak, wide = c.mouthWide + (sp.wide - c.mouthWide * 0.4) * S * 0.7, pucker = c.pucker * (1 - 0.5 * S) + sp.pucker * S;
  jaw = (jaw * (1 - 0.72 * S) + sp.jaw * S) * (1 - sp.close * S);
  const teeth = clamp(c.teeth * (1 - 0.6 * S * (1 - sp.teeth)) + sp.teeth * S * 0.6, 0, 1), snarl = c.snarl + (sp.snarl - c.snarl * 0.2) * S * 0.6;
  const blink = Math.max(blinkHit, blinkAt(t, esc ? (branch === "clawed" ? FACE_BLINKS_CLAW : FACE_BLINKS_ESC) : FACE_BLINKS, esc ? escapeAt : 0, c.noBlink));
  const lidG = 0.22 * Math.max(0, -eyeY) - 0.1 * Math.max(0, eyeY);          // lids follow the gaze
  const q1 = tr * afbm(t * 9.3, 213), q2 = tr * afbm(t * 12.7, 214);
  out.browL = clamp(c.browL + 0.07 * q1 + 0.03 * afbm(t * 0.7, 215), 0, 1); out.browR = clamp(c.browR + 0.07 * tr * afbm(t * 8.1, 216) + 0.03 * afbm(t * 0.6, 217), 0, 1);
  out.browKnit = clamp(c.browKnit + 0.08 * q2, 0, 1); out.browSad = clamp(c.browSad + 0.1 * q1, 0, 1);
  out.lidL = clamp(c.lidL + lidG + 0.05 * q2, 0, 1); out.lidR = clamp(c.lidR + lidG + 0.05 * q1, 0, 1); out.squint = clamp(c.squint + 0.1 * q2, 0, 1);
  out.eyeX = clamp(eyeX, -1, 1); out.eyeY = clamp(eyeY, -1, 1); out.pupil = clamp(c.pupil + 0.05 * Math.sin(t * 2.3), 0, 1); out.blink = clamp(blink, 0, 1);
  out.jaw = clamp(jaw, 0, 1); out.mouthWide = clamp(wide, 0, 1); out.mouthSmile = clamp(c.mouthSmile * (1 - 0.35 * S) + 0.18 * q1, -1, 1);
  out.snarl = clamp(snarl + 0.08 * q2, 0, 1); out.teeth = teeth; out.cheek = clamp(c.cheek, 0, 1); out.nose = clamp(nose, 0, 1);
  out.earsBack = clamp(c.earsBack, 0, 1); out.earsUp = clamp(c.earsUp, 0, 1); out.tear = clamp(c.tear, 0, 1); out.viseme = S > 0.35 ? sp.vis : "rest";
  out.pucker = clamp(pucker, 0, 1); out.pout = clamp(c.pout + 0.15 * Math.max(0, q2), 0, 1); out.asym = clamp(c.asym, -1, 1); out.speak = S; out.loud = S * sp.loud;
  const tw = (seed) => { const k = Math.floor(t / 1.7 + hash(seed, 3)), u = t / 1.7 + hash(seed, 3) - k; return hash(k, seed) > 0.6 ? Math.sin(Math.PI * clamp(u / 0.12, 0, 1)) * (hash(k, seed + 1) - 0.3) : 0; };
  out.earL = (1 - out.earsBack) * tw(241) + 0.25 * tr * afbm(t * 7, 243); out.earR = (1 - out.earsBack) * tw(251) + 0.25 * tr * afbm(t * 6.3, 253);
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
function faceStep(P, t) {
  const F = updateFace(P, t), main = secIsMain(t);
  const eb = F.earsBack, eu = F.earsUp;
  const EP = FOPT.ear !== "D" && EARO.pose;                                // (round 17 designs that have their own ear pose)
  R.ears.forEach((e) => { const s = e.userData.s, tw = s < 0 ? F.earL : F.earR, a = clamp(eu + Math.max(0, tw), 0, 1.2), f = clamp(eb + Math.max(0, -tw) * 0.6, 0, 1); if (EP) { e.rotation.set(EP.fwd * a - EP.back * f, s * (0.25 * tw + EP.twist * f), -s * (0.02 * a + EP.out * f)); if (e.userData.cup) e.userData.cup.scale.setScalar(1 - (EP.cup || 0) * sm(0.15, 0.85, f)); return; }   // pinned back and down in fear (airplane ears), forward and up when alert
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
window.__face = { FACE, faceAt, EXPR, fExpr, force: null, visemes: { VIS_MAIN, VIS_ESC, VIS_CLAW } };
