/* the whole film on one clock (seconds). Everything is a pure function of t, so it scrubs, loops and renders frame by frame */
const T = { walk: 0, wide: 3.8, stop: 6.6,
  /* seen from inside the pit; then something rises behind her; her face, as she feels it there; she turns */
  pit: 7.6, low: 10.4, close: 13.6, turn: 15.8, open: 18.2, jaw: 19.0, lunge: 20.4, grab: 20.7, yank: 21.5, over: 21.86, gone: 22.4, snap: 22.7, hush: 23.2, dive: 25.6,
  /* the gullet: she slides in and catches herself; it closes on her and tightens twice; drives her down; she climbs; slips; it takes her to the neck and shuts over her; four clenches; it swallows */
  gul: 27.2, caught: 28.1, squeeze: 29.6, tighten: [31.0, 32.1], shove: 33.4, climb: 35.2, pull: [35.6, 36.6, 37.6], slip: 38.8, neck: 39.2, engulf: 41.6, crush: 42.5, clench: [43.3, 44.2, 45.1, 46.0], swallow: 46.8,
  /* the ring: it takes her legs, clamps on her waist, she hangs on, it tugs twice, she loses her hold */
  ring: 47.6, clamp: 48.6, tug: [49.7, 50.8], drop: 52.1, splash: 52.65,
  /* the belly: up for air, the way out shuts, she listens in the dark, something circles, it passes below her boots, it rises, looks at her, opens, strikes; the fight; under; her hand */
  air: 54.0, shut: 56.4, listen: 57.8, pass: 60.0, below: 61.9, rise: 63.7, face: 66.0, gape: 67.8, strike: 69.0, fight: 69.3, under: 72.4, hand: 73.0, gonehand: 75.6, black: 76.5,
  /* outside again: the trap opens, its name, and a limb comes out for the hat */
  after: 77.2, title: 79.6, take: 82.4, end: 86.0 };
