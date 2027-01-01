/* the whole film on one clock (seconds). Everything is a pure function of t, so it scrubs, loops and renders frame by frame */
const T = { walk: 0, wide: 3.8, stop: 6.6,
  /* seen from inside the pit; then something rises behind her; her face, as she feels it there; she turns */
  pit: 7.6, low: 10.4, close: 13.6, turn: 15.8,
  /* it takes its time: comes nose to nose, sniffs twice, opens round her whole head, and does not bite; a limb creeps over her shoulder (taps: it settles, it shifts), lays its tip on her cheek (hat), draws it down her face, and whips away (hatback) */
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
  /* it threatens her: draws back, and SNAPS, shut an inch from her face; a limb lies along her jaw and turns her face back to it; it opens over her head and slime pours down on her; it draws her arm out by the wrist, closes its teeth round her hand, and only holds it; then lets go */
  poke: 94.0, pokes: [94.5, 95.3], chin: 96.3, slime: 98.1, wave: 100.4, bite: 101.9, letgo: 103.9,
  /* and then she sees the others. five more jaws rise, all round her; they open together; they strike together; three tugs. she heaves herself up, tears one arm loose and shoves the jaw off her head; it is caught again; dragged down; one breath; drawn down slowly to her eyes; under. she claws her way back toward the light, and is hauled down again; her hand is left; a jaw closes over it */
  gather: 104.6, gape: 107.0, strike: 108.4, fight: 108.6, heaveup: 110.4, free: 111.3, regrab: 113.3, breath: 114.7, sink: 115.9, under: 117.3, claw: 118.5, haul: 119.9, hand: 121.0, close2: 123.4, gonehand: 124.3, black: 125.2,
  /* outside again: the trap opens, its name, and a limb comes out for the hat */
  after: 125.9, title: 128.3, take: 131.1, end: 134.7 };
