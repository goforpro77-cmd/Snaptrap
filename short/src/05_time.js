/* the whole film on one clock (seconds). Everything is a pure function of t, so it scrubs, loops and renders frame by frame */
const T = { walk: 0, stop: 2.3, low: 3.3, turn: 5.6, open: 7.4, jaw: 8.0, lunge: 8.9, grab: 9.2, yank: 9.9, gone: 10.8, snap: 11.1, hush: 11.55, dive: 12.5,
  /* the gullet: she slides in and catches herself; it closes on her and drives her down; she climbs; it crushes her from both ends, then swallows */
  gul: 13.8, caught: 14.5, squeeze: 15.2, shove: 16.9, climb: 18.2, pull: [18.4, 19.0, 19.6], slip: 20.35, crush: 20.5, clench: [20.9, 21.5, 22.1], swallow: 22.5,
  /* the ring: it takes her legs, clamps on her waist, she hangs on, it tugs twice, she loses her hold */
  ring: 23.2, clamp: 23.9, tug: [24.4, 25.0], drop: 25.8, splash: 26.35,
  /* the belly: up for air, the way out shuts, something passes under her, it rises, looks at her, opens, strikes; the fight; under; her hand */
  air: 27.2, shut: 28.9, pass: 30.0, rise: 30.9, face: 32.2, gape: 33.0, strike: 33.8, fight: 34.1, under: 36.5, hand: 37.0, gonehand: 38.7, black: 39.4,
  after: 39.9, title: 41.3, end: 44.0 };
