/* the whole film on one clock (seconds). Everything is a pure function of t, so it scrubs, loops and renders frame by frame */
const T = { walk: 0, wide: 3.8, stop: 6.6,
  /* seen from inside the pit; then something rises behind her; her face, as she feels it there; she turns */
  pit: 7.6, low: 10.4, close: 13.6, turn: 15.8,
  /* it plays with her: comes nose to nose, sniffs twice, drools; something taps her other shoulder; it lifts her hat off, and drops it back on */
  sniff: 18.4, sniffs: [19.3, 20.3], tap: 21.8, taps: [22.3, 22.75], hat: 23.6, hatback: 25.2,
  open: 25.9, jaw: 26.4, lunge: 27.8, grab: 28.1, tease: 28.9, yank: 31.0, over: 31.36, gone: 31.9, snap: 32.2, hush: 32.7, dive: 34.6,
  /* the way in, a ring of muscle at the top of the gullet: her legs go through, it closes on her hips and she sticks; two heaves; her ribs; she holds the lip by her hands; it takes them, and shuts */
  enter: 36.6, hips: 38.4, heave: [39.6, 40.9], ribs: 42.2, heave2: 43.6, lip: 44.6, lose: 46.8, sealed: 47.4,
  /* the gullet: she slides and catches herself; it closes on her and tightens twice; drives her down; she climbs; slips; it takes her to the neck and shuts over her; four clenches; it swallows */
  gul: 48.2, caught: 49.1, squeeze: 50.4, tighten: [51.8, 52.9], shove: 54.2, climb: 56.0, pull: [56.4, 57.4, 58.4], slip: 59.6, neck: 60.0, engulf: 62.4, crush: 63.3, clench: [64.1, 65.0, 65.9, 66.8], swallow: 67.6,
  /* the way out, the lower ring: legs, then it bites on her hips; two tugs; her ribs; her shoulders pop through; she hangs by her hands; they slip */
  ring: 68.4, clamp: 70.0, tug: [71.3, 72.6], ribs2: 74.0, pop: 75.6, hang: 76.2, drop: 78.6, splash: 79.2,
  /* the belly: up for air, the way out shuts, she listens in the dark, something circles, it passes below her boots, it rises, looks at her */
  air: 80.6, shut: 83.0, listen: 84.4, pass: 86.6, below: 88.5, rise: 90.3, face: 92.6,
  /* it plays with her again: a limb pokes her cheek twice, slime runs down on her head; then it opens, strikes; the fight; it waves her own hand at her; under; her hand */
  poke: 94.0, pokes: [94.6, 95.5], slime: 96.4, gape: 98.2, strike: 99.4, fight: 99.7, wave: 101.6, under: 104.2, hand: 104.8, gonehand: 107.4, black: 108.3,
  /* outside again: the trap opens, its name, and a limb comes out for the hat */
  after: 109.0, title: 111.4, take: 114.2, end: 117.8 };
