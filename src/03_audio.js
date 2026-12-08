/* ---------- procedural audio: everything is synthesized, nothing is loaded ---------- */
/* the creature's heart: a slow, wet lub-dub under everything once it has her (pure in scene time, seek-safe: the phase is the integral of the
   rate, tabulated once). Rate: ~46 bpm while it hunts, quickening down the gullet (58 by the slam), 66 in the stomach fight, 74 as it
   clenches, then slowing to 40 once she is still. beastBeat(t) -> { ph (beats since 0), q (0..1 in this beat), pulse (0..1 swell on the
   lub, a smaller one on the dub) }: 17_game drives the beds, the veins' glow and the lamp's dip with it. */
const BEAST_DT = 0.01, BEAST_PH = (() => { const n = Math.ceil((T_END + 20) / BEAST_DT), a = new Float32Array(n + 1); let ph = 0;
  for (let i = 0; i <= n; i++) { a[i] = ph; const t = i * BEAST_DT, bpm = 46 + 12 * sm(T_GULP, T_SLAM, t) + 8 * sm(T_FALL, T_POUND, t) + 8 * sm(tsto(T_CLENCH, -0.5), tsto(T_CLENCH, 1), t) - 34 * sm(T_STILL, T_BLACK + 1, t); ph += bpm / 60 * BEAST_DT; }
  return a; })();
function beastBeat(t) { const x = clamp(t, 0, T_END + 19.9) / BEAST_DT, i = Math.floor(x), ph = BEAST_PH[i] + (BEAST_PH[i + 1] - BEAST_PH[i]) * (x - i), q = ph - Math.floor(ph);
  const lub = Math.exp(-q * 9) * sm(0, 0.03, q), dub = 0.6 * Math.exp(-Math.max(0, q - 0.3) * 10) * sm(0.28, 0.32, q);
  return { ph, q, pulse: clamp(lub + dub, 0, 1) }; }
const AU = (() => {
  let ctx = null, master = null, bus = {}, amb = null, heart = null, started = false, muf = null, breath = null, panicS = 0, score = null, PAN = 0, stun = null, rev = null, beastLast = -1;
  const now = () => ctx.currentTime;
  function noiseBuf(sec = 2) { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let NB = null;
  function start() {
    if (started) return; started = true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    NB = noiseBuf(3);
    master = ctx.createGain(); master.gain.value = S.sound ? S.vol : 0; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    muf = ctx.createBiquadFilter(); muf.type = "lowpass"; muf.frequency.value = 18000; muf.Q.value = 0.5;   // everything goes dull when she goes under
    stun = ctx.createBiquadFilter(); stun.type = "lowpass"; stun.frequency.value = 20000; stun.Q.value = 0.7; comp.connect(stun); stun.connect(muf); muf.connect(master);   // the slam: her ears shut for a moment
    bus.sfx = ctx.createGain(); bus.sfx.connect(comp);
    bus.ear = ctx.createGain(); bus.ear.connect(master);   // the ringing in her ears: past the muffle and the stun, it is inside her head
    // inside the creature: a short, boomy body (a dark generated tail) on the effects and the beds, sent by update()'s `inside`
    { const n = Math.floor(ctx.sampleRate * 1.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const u = i / n; lp += 0.06 * ((Math.random() * 2 - 1) - lp); d[i] = lp * 3.2 * Math.pow(1 - u, 2.6) * (i < 90 ? i / 90 : 1); } }
      const cv = ctx.createConvolver(); cv.buffer = ir; const send = ctx.createGain(); send.gain.value = 0; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = 0.9;
      const ret = ctx.createGain(); ret.gain.value = 1.4; send.connect(cv); cv.connect(lp); lp.connect(ret); ret.connect(comp); rev = { send }; }
    bus.sfx.connect(rev.send);
    bus.amb = ctx.createGain(); bus.amb.gain.value = 0.5; bus.amb.connect(comp); bus.amb.connect(rev.send);
    // ambience: wind (brown-ish noise, slow LFO), crickets (resonant chirps), pit drone (sub)
    const wind = ctx.createBufferSource(); wind.buffer = NB; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 320; wf.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0.09; wind.connect(wf); wf.connect(wg); wg.connect(bus.amb); wind.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const cr = ctx.createBufferSource(); cr.buffer = NB; cr.loop = true; cr.playbackRate.value = 1.3;
    const cf = ctx.createBiquadFilter(); cf.type = "bandpass"; cf.frequency.value = 4200; cf.Q.value = 18;
    const cg = ctx.createGain(); cg.gain.value = 0.0; cr.connect(cf); cf.connect(cg); cg.connect(bus.amb); cr.start();
    const clfo = ctx.createOscillator(); clfo.type = "square"; clfo.frequency.value = 23; const clg = ctx.createGain(); clg.gain.value = 0.02; clfo.connect(clg); clg.connect(cg.gain); clfo.start();
    const drone = ctx.createOscillator(); drone.type = "sawtooth"; drone.frequency.value = 38; const df = ctx.createBiquadFilter(); df.type = "lowpass"; df.frequency.value = 90;
    const dg = ctx.createGain(); dg.gain.value = 0; drone.connect(df); df.connect(dg); dg.connect(bus.amb); drone.start();
    const hb = ctx.createGain(); hb.gain.value = 0; hb.connect(bus.amb);
    // the stomach's beds: a wet low churn that swells with each crushing wave, the acid's hiss, a slow rising tension tone
    const loopN = (rate, type, f, q) => { const n = ctx.createBufferSource(); n.buffer = NB; n.loop = true; n.playbackRate.value = rate; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; n.connect(fl); fl.connect(g); g.connect(bus.amb); n.start(); return { fl, g }; };
    const churn = loopN(0.35, "lowpass", 210, 2.5), wet = loopN(0.6, "bandpass", 520, 5), hiss = loopN(1.7, "highpass", 3600, 0.4), fizz = loopN(1.1, "bandpass", 2300, 7);
    const flfo = ctx.createOscillator(); flfo.frequency.value = 11; const flg = ctx.createGain(); flg.gain.value = 900; flfo.connect(flg); flg.connect(fizz.fl.frequency); flfo.start();   // the fizz crackles
    const tn1 = ctx.createOscillator(), tn2 = ctx.createOscillator(), tf = ctx.createBiquadFilter(), tg = ctx.createGain(); tn1.type = tn2.type = "sawtooth"; tn1.frequency.value = 55; tn2.frequency.value = 82.9; tf.type = "lowpass"; tf.frequency.value = 170; tg.gain.value = 0;
    tn1.connect(tf); tn2.connect(tf); tf.connect(tg); tg.connect(bus.amb); tn1.start(); tn2.start();
    // her breath: one noise source through a formant that opens on the in-breath; update() works the bellows
    const br = loopN(1, "bandpass", 1200, 1.4), br2 = ctx.createBiquadFilter(); br2.type = "highpass"; br2.frequency.value = 500; br.g.disconnect(); br.g.connect(br2); br2.connect(bus.amb);
    breath = { fl: br.fl, g: br.g, ph: 0 };
    // round 10: the peak of the clench: the muscle groans and creaks with strain: a low saw growl and a narrow creak, both shuddering at
    // the wall's tremor rate (update's strain 0..1, strainHz)
    const gr = ctx.createOscillator(), grf = ctx.createBiquadFilter(), grg = ctx.createGain(); gr.type = "sawtooth"; gr.frequency.value = 33; grf.type = "lowpass"; grf.frequency.value = 140; grf.Q.value = 3; grg.gain.value = 0;
    gr.connect(grf); grf.connect(grg); grg.connect(bus.amb); gr.start();
    const crk = loopN(0.22, "bandpass", 380, 9), trLfo = ctx.createOscillator(), trG = ctx.createGain(); trLfo.frequency.value = 9; trG.gain.value = 0; trLfo.connect(trG); trG.connect(grg.gain); trLfo.start();
    const trG2 = ctx.createGain(); trG2.gain.value = 0; trLfo.connect(trG2); trG2.connect(crk.g.gain);
    amb = { cg, dg, wg, churn, wet, hiss, fizz, tn1, tn2, tg, gr, grg, crk, trLfo, trG, trG2 }; heart = { g: hb, last: -1, ph: 0 };
    // the score (the VHS '80s style only: update() gets score = 0 otherwise): an analog-synth bed mixed under everything. A detuned saw
    // drone on D with a square sub, through a slowly swept resonant low-pass that opens with the danger; over it a 16th-note arpeggio
    // (D minor, B-flat, C) that comes in, brightens and quickens as she gets into trouble, with a tape-ish echo
    const sf = ctx.createBiquadFilter(); sf.type = "lowpass"; sf.frequency.value = 160; sf.Q.value = 5; const sg = ctx.createGain(); sg.gain.value = 0; sf.connect(sg); sg.connect(bus.amb);
    for (const [f, type, g] of [[73.42, "sawtooth", 0.5], [73.42 * 1.0067, "sawtooth", 0.5], [36.71, "square", 0.35], [110.0 * 0.997, "sawtooth", 0.22]]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const og = ctx.createGain(); og.gain.value = g; o.connect(og); og.connect(sf); o.start(); }
    const slfo = ctx.createOscillator(); slfo.frequency.value = 0.07; const slg = ctx.createGain(); slg.gain.value = 60; slfo.connect(slg); slg.connect(sf.frequency); slfo.start();
    const af = ctx.createBiquadFilter(); af.type = "lowpass"; af.frequency.value = 900; af.Q.value = 7; const ag = ctx.createGain(); ag.gain.value = 1; af.connect(ag); ag.connect(bus.amb);
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.36; const fb = ctx.createGain(); fb.gain.value = 0.34; const dlf = ctx.createBiquadFilter(); dlf.type = "lowpass"; dlf.frequency.value = 1400; const wetg = ctx.createGain(); wetg.gain.value = 0.4;
    ag.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wetg); wetg.connect(bus.amb);
    score = { sf, sg, af, next: 0, step: 0, lv: 0 };
  }
  const ARP = [146.83, 220, 293.66, 220, 174.61, 220, 261.63, 220, 146.83, 220, 293.66, 349.23, 293.66, 220, 174.61, 220,
               116.54, 174.61, 233.08, 174.61, 146.83, 174.61, 233.08, 293.66, 130.81, 196, 261.63, 196, 164.81, 196, 261.63, 329.63];
  function arpNote(t0, f, len, g) { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = f * 1.004;
    const gn = ctx.createGain(); env(gn, t0, 0.004, g, len * 1.6); o.connect(gn); o2.connect(gn); gn.connect(score.af); o.start(t0); o2.start(t0); o.stop(t0 + len * 1.7 + 0.05); o2.stop(t0 + len * 1.7 + 0.05); }
  const env = (g, t0, a, peak, d, end = 0.0001) => { g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(end, t0 + a + d); };
  /* a one-shot's last node: to the effects bus, through a stereo panner while fire() has a side for it (PAN, -1 left .. 1 right) */
  function out(gn, dest) { const b = dest || bus.sfx; if (Math.abs(PAN) > 0.02 && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp(PAN, -1, 1); gn.connect(pn); pn.connect(b); } else gn.connect(b); }
  function noise(t0, { f = 1000, q = 1, type = "bandpass", a = 0.005, d = 0.2, g = 0.5, rate = 1, sweep = null } = {}) {
    const s = ctx.createBufferSource(); s.buffer = NB; s.playbackRate.value = rate; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d); s.connect(fl); fl.connect(gn); out(gn); s.start(t0); s.stop(t0 + a + d + 0.05);
  }
  function tone(t0, { f = 200, f1 = null, type = "sine", a = 0.005, d = 0.3, g = 0.4, dist = 0 } = {}) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d);
    let node = o;
    if (dist) { const ws = ctx.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * dist); } ws.curve = c; o.connect(ws); node = ws; }
    node.connect(gn); out(gn); o.start(t0); o.stop(t0 + a + d + 0.05);
  }
  const FX = {
    swipe: (t) => { noise(t, { f: 1800, q: 1.2, a: 0.02, d: 0.16, g: 0.25, sweep: 600 }); noise(t + 0.03, { f: 900, q: 0.8, type: "highpass", a: 0.01, d: 0.1, g: 0.12 }); },
    step: (t, soft) => noise(t, { f: 260, q: 1.5, a: 0.004, d: soft ? 0.05 : 0.08, g: soft ? 0.08 : 0.16, type: "lowpass" }),
    poke: (t) => { noise(t, { f: 420, q: 3, a: 0.004, d: 0.12, g: 0.3 }); tone(t, { f: 90, f1: 60, a: 0.004, d: 0.18, g: 0.25 }); },
    twitch: (t) => { noise(t, { f: 700, q: 4, a: 0.03, d: 0.25, g: 0.2, sweep: 200 }); tone(t, { f: 55, f1: 40, a: 0.03, d: 0.5, g: 0.3, type: "triangle" }); },
    roar: (t) => { tone(t, { f: 160, f1: 42, type: "sawtooth", a: 0.08, d: 1.4, g: 0.55, dist: 6 }); tone(t + 0.02, { f: 95, f1: 30, type: "square", a: 0.1, d: 1.6, g: 0.3, dist: 3 }); noise(t, { f: 420, q: 0.7, type: "lowpass", a: 0.05, d: 1.3, g: 0.7, sweep: 90 }); noise(t + 0.05, { f: 2400, q: 2, a: 0.04, d: 0.5, g: 0.25, sweep: 500 }); tone(t, { f: 28, a: 0.02, d: 1.2, g: 0.6 }); },
    whip: (t) => { noise(t, { f: 6000, q: 1.5, a: 0.004, d: 0.09, g: 0.5, sweep: 900 }); tone(t + 0.04, { f: 180, f1: 60, a: 0.004, d: 0.12, g: 0.35 }); },
    crack: (t) => { noise(t, { f: 1600, q: 0.8, a: 0.002, d: 0.14, g: 0.6 }); tone(t, { f: 120, f1: 45, a: 0.002, d: 0.22, g: 0.5 }); },
    thud: (t, g = 0.5) => { tone(t, { f: 110, f1: 38, a: 0.004, d: 0.26, g }); noise(t, { f: 300, q: 1, type: "lowpass", a: 0.004, d: 0.12, g: g * 0.6 }); },
    drag: (t, len = 0.5) => noise(t, { f: 380, q: 0.9, type: "lowpass", a: 0.05, d: len, g: 0.22 }),
    slash: (t) => { noise(t, { f: 5000, q: 2, a: 0.004, d: 0.12, g: 0.45, sweep: 1500 }); tone(t + 0.01, { f: 3200, f1: 2200, a: 0.002, d: 0.22, g: 0.18, type: "triangle" }); },
    squelch: (t, g = 0.5) => { noise(t, { f: 650, q: 4, a: 0.01, d: 0.18, g, sweep: 180 }); noise(t + 0.05, { f: 240, q: 6, a: 0.02, d: 0.22, g: g * 0.7, sweep: 90 }); },
    shriek: (t) => { tone(t, { f: 1800, f1: 600, type: "sawtooth", a: 0.03, d: 0.6, g: 0.22, dist: 4 }); noise(t, { f: 2600, q: 3, a: 0.03, d: 0.5, g: 0.2, sweep: 900 }); },
    coil: (t) => noise(t, { f: 900, q: 2.5, a: 0.06, d: 0.3, g: 0.2, sweep: 300 }),
    anchor: (t) => { tone(t, { f: 2600, f1: 2000, type: "triangle", a: 0.002, d: 0.35, g: 0.25 }); noise(t, { f: 500, q: 3, a: 0.004, d: 0.2, g: 0.45, sweep: 150 }); },
    pop: (t) => { noise(t, { f: 300, q: 2, a: 0.004, d: 0.3, g: 0.7, sweep: 80 }); tone(t, { f: 70, f1: 30, a: 0.004, d: 0.5, g: 0.6 }); tone(t + 0.05, { f: 1800, f1: 400, type: "triangle", a: 0.002, d: 0.3, g: 0.15 }); },
    snapTooth: (t) => { noise(t, { f: 3000, q: 1, a: 0.002, d: 0.08, g: 0.6 }); tone(t, { f: 900, f1: 300, a: 0.002, d: 0.14, g: 0.4, type: "square", dist: 2 }); },
    bite: (t) => { noise(t, { f: 1200, q: 2, a: 0.004, d: 0.1, g: 0.5 }); noise(t + 0.06, { f: 500, q: 5, a: 0.02, d: 0.35, g: 0.6, sweep: 120 }); tone(t + 0.06, { f: 80, f1: 40, a: 0.01, d: 0.3, g: 0.3 }); },
    claws: (t) => { for (let i = 0; i < 3; i++) noise(t + i * 0.09, { f: 1400 - i * 300, q: 6, a: 0.01, d: 0.16, g: 0.3, sweep: 400 }); },
    shut: (t) => { noise(t, { f: 2200, q: 0.8, a: 0.002, d: 0.08, g: 0.8 }); tone(t, { f: 90, f1: 24, a: 0.004, d: 1.6, g: 0.9 }); noise(t + 0.02, { f: 160, q: 0.8, type: "lowpass", a: 0.01, d: 1.2, g: 0.8 }); tone(t + 0.1, { f: 50, a: 0.1, d: 2.5, g: 0.4 }); },
    settle: (t) => { for (let i = 0; i < 8; i++) noise(t + i * 0.22 + hash(i, 5) * 0.2, { f: 500 + hash(i, 6) * 600, q: 3, a: 0.01, d: 0.1, g: 0.1 }); },
    gutter: (t) => { noise(t, { f: 2000, q: 1, a: 0.1, d: 0.6, g: 0.1, sweep: 300 }); },
    gameover: (t) => { [220, 174, 146, 110].forEach((f, i) => tone(t + i * 0.42, { f, f1: f * 0.94, type: "square", a: 0.01, d: 0.4, g: 0.12 })); tone(t + 1.7, { f: 55, a: 0.1, d: 2.2, g: 0.3, type: "triangle" }); },
    win: (t) => { [330, 440, 554, 659, 880].forEach((f, i) => tone(t + i * 0.11, { f, type: "square", a: 0.005, d: 0.28, g: 0.1 })); },
    ui: (t) => tone(t, { f: 880, type: "square", a: 0.002, d: 0.05, g: 0.08 }),
    mash: (t, m = 0) => tone(t, { f: 300 + m * 500, type: "square", a: 0.002, d: 0.04, g: 0.07 }),
    birds: (t) => { for (let i = 0; i < 14; i++) noise(t + i * 0.05, { f: 2200 + hash(i, 9) * 1800, q: 8, a: 0.01, d: 0.05, g: 0.1 }); },
    thunder: (t) => { tone(t, { f: 60, f1: 25, a: 0.05, d: 2.4, g: 0.5 }); noise(t + 0.1, { f: 200, q: 0.5, type: "lowpass", a: 0.2, d: 2.2, g: 0.6 }); },
    rip: (t) => noise(t, { f: 1500, q: 1.2, a: 0.02, d: 0.3, g: 0.35, sweep: 500 }),
    gulp: (t) => { tone(t, { f: 140, f1: 32, type: "triangle", a: 0.03, d: 0.7, g: 0.6, dist: 2 }); noise(t, { f: 500, q: 3, a: 0.05, d: 0.5, g: 0.6, sweep: 90 }); noise(t + 0.25, { f: 240, q: 5, a: 0.05, d: 0.4, g: 0.4, sweep: 70 }); tone(t + 0.1, { f: 40, a: 0.05, d: 1.2, g: 0.5 }); },
    peristalsis: (t, g = 0.4) => { noise(t, { f: 320, q: 4, a: 0.12, d: 0.45, g, sweep: 120 }); tone(t + 0.05, { f: 70, f1: 45, type: "triangle", a: 0.1, d: 0.5, g: g * 0.6 }); },
    // the gullet's staged swallow: a ring of muscle clamping down on her (a low groan, the flesh wringing tight), her claws on the slick wall
    clamp: (t, g = 0.55) => { tone(t, { f: 58, f1: 36, type: "triangle", a: 0.09, d: 0.55, g: 0.7 * g, dist: 2.5 }); noise(t, { f: 520, q: 5, a: 0.08, d: 0.32, g: 0.5 * g, sweep: 140 });
      noise(t + 0.12, { f: 260, q: 7, a: 0.05, d: 0.3, g: 0.45 * g, sweep: 80 }); for (let i = 0; i < 3; i++) noise(t + 0.28 + i * 0.07 + hash(i, 81) * 0.04, { f: 700 + hash(i, 82) * 600, q: 9, a: 0.006, d: 0.06, g: 0.12 * g, sweep: 260 }); },
    // the labyrinth: a drip off the wall (a wet plink and its echo down the duct), a gland easing open (a slow wet seep)
    drip: (t, g = 0.4) => { tone(t, { f: 1250 + 400 * hash(Math.floor(t * 10), 83), f1: 520, type: "sine", a: 0.003, d: 0.12, g: 0.35 * g }); tone(t + 0.16, { f: 900, f1: 420, type: "sine", a: 0.004, d: 0.14, g: 0.12 * g }); noise(t, { f: 2400, q: 6, a: 0.002, d: 0.04, g: 0.15 * g, sweep: 900 }); },
    seep: (t, g = 0.4) => { noise(t, { f: 380, q: 6, a: 0.25, d: 0.7, g: 0.5 * g, sweep: 60 }); noise(t + 0.3, { f: 760, q: 9, a: 0.05, d: 0.25, g: 0.25 * g, sweep: 120 }); },
    scrabble: (t, g = 0.5) => { for (let i = 0; i < 4; i++) noise(t + i * 0.075 + hash(i, 91) * 0.03, { f: 2100 - i * 260 + hash(i, 92) * 300, q: 7, a: 0.008, d: 0.11, g: 0.22 * g, sweep: 700 });
      noise(t, { f: 420, q: 3, a: 0.02, d: 0.3, g: 0.25 * g, sweep: 160 }); },
    gurgle: (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.07 + hash(i, 12) * 0.05, { f: 400 + hash(i, 13) * 500, q: 8, a: 0.02, d: 0.12, g: 0.18, sweep: 150 }); },
    splash: (t) => { noise(t, { f: 1400, q: 0.9, a: 0.005, d: 0.35, g: 0.6, sweep: 300 }); noise(t + 0.08, { f: 700, q: 2, a: 0.02, d: 0.4, g: 0.35, sweep: 200 }); tone(t, { f: 90, f1: 50, a: 0.01, d: 0.25, g: 0.3 }); },
    pound: (t) => { tone(t, { f: 95, f1: 40, a: 0.004, d: 0.3, g: 0.55 }); noise(t, { f: 420, q: 3, a: 0.004, d: 0.18, g: 0.4, sweep: 140 }); },
    stab: (t) => { noise(t, { f: 3000, q: 1.2, a: 0.003, d: 0.1, g: 0.5, sweep: 800 }); noise(t + 0.03, { f: 600, q: 4, a: 0.01, d: 0.4, g: 0.6, sweep: 120 }); tone(t + 0.04, { f: 180, f1: 30, type: "sawtooth", a: 0.02, d: 1.2, g: 0.5, dist: 5 }); },
    fizz: (t) => { noise(t, { f: 3200, q: 0.5, type: "highpass", a: 0.4, d: 2.2, g: 0.09 }); for (let i = 0; i < 12; i++) noise(t + 0.2 + i * 0.17 + hash(i, 21) * 0.1, { f: 1500 + hash(i, 22) * 2500, q: 10, a: 0.005, d: 0.04, g: 0.07 }); },
    // --- the stomach fight ---
    crush: (t, g = 0.5) => { tone(t, { f: 74, f1: 30, type: "triangle", a: 0.07, d: 0.6, g: 0.75 * g, dist: 2 }); noise(t, { f: 900, q: 3, a: 0.06, d: 0.3, g: 0.5 * g, sweep: 160 });     // a squeeze from the top down: the pitch falls with it
      noise(t + 0.09, { f: 420, q: 6, a: 0.05, d: 0.34, g: 0.55 * g, sweep: 90 }); noise(t + 0.2, { f: 230, q: 7, a: 0.05, d: 0.4, g: 0.45 * g, sweep: 70 }); noise(t + 0.02, { f: 150, q: 0.8, type: "lowpass", a: 0.1, d: 0.7, g: 0.5 * g });
      for (let i = 0; i < 4; i++) noise(t + 0.3 + i * 0.08 + hash(i, 31) * 0.05, { f: 500 + hash(i, 32) * 700, q: 9, a: 0.008, d: 0.07, g: 0.14 * g, sweep: 200 }); },   // and the wet pops as it lets go
    // round 13 (the rolling stomach): a muscle ring forming and rolling (a long low wringing groan that drops as it tightens), the exit
    // slamming shut, the spit-back (a pressure burst, the acid's roar through the ring, its slap and slosh after)
    ringroll: (t, g = 0.5) => { tone(t, { f: 52, f1: 31, type: "triangle", a: 0.35, d: 1.1, g: 0.8 * g, dist: 2.5 }); noise(t, { f: 260, q: 4, a: 0.4, d: 0.9, g: 0.45 * g, sweep: 90 });
      noise(t + 0.2, { f: 640, q: 6, a: 0.3, d: 0.7, g: 0.2 * g, sweep: 180 }); for (let i = 0; i < 4; i++) noise(t + 0.5 + i * 0.16 + hash(i, 101) * 0.06, { f: 450 + hash(i, 102) * 500, q: 9, a: 0.01, d: 0.08, g: 0.12 * g, sweep: 220 }); },
    shut: (t, g = 0.6) => { tone(t, { f: 66, f1: 28, a: 0.01, d: 0.45, g: 0.9 * g, dist: 3 }); noise(t, { f: 180, q: 1, type: "lowpass", a: 0.008, d: 0.3, g: 0.7 * g }); noise(t + 0.02, { f: 900, q: 3, a: 0.01, d: 0.2, g: 0.35 * g, sweep: 260 }); },
    gush: (t, g = 0.7) => { tone(t, { f: 44, f1: 24, a: 0.02, d: 0.9, g: 0.9 * g, dist: 2 }); noise(t, { f: 1800, q: 0.6, a: 0.03, d: 0.9, g: 0.75 * g, sweep: 420 }); noise(t + 0.04, { f: 520, q: 1.2, a: 0.05, d: 1.1, g: 0.6 * g, sweep: 160 });
      for (let i = 0; i < 9; i++) noise(t + 0.35 + i * 0.09 + hash(i, 103) * 0.06, { f: 380 + hash(i, 104) * 700, q: 8, a: 0.01, d: 0.1, g: 0.16 * g, sweep: 180 }); noise(t + 0.6, { f: 3000, q: 0.5, type: "highpass", a: 0.2, d: 1.2, g: 0.08 * g }); },
    slither: (t, len = 0.7) => { noise(t, { f: 950, q: 2.2, a: len * 0.4, d: len * 0.6, g: 0.1, sweep: 520, rate: 0.7 }); noise(t + 0.05, { f: 320, q: 4, a: len * 0.3, d: len * 0.6, g: 0.12, sweep: 180, rate: 0.5 }); },
    lash: (t) => { noise(t, { f: 3400, q: 1.6, a: 0.05, d: 0.1, g: 0.28, sweep: 600 }); noise(t + 0.02, { f: 700, q: 2, a: 0.04, d: 0.12, g: 0.16, sweep: 220 }); },
    wetslap: (t, g = 0.5) => { noise(t, { f: 1500, q: 0.9, a: 0.002, d: 0.07, g: 0.9 * g, sweep: 380 }); noise(t + 0.012, { f: 520, q: 4, a: 0.004, d: 0.16, g: 0.7 * g, sweep: 130 }); tone(t, { f: 150, f1: 58, a: 0.003, d: 0.13, g: 0.5 * g }); },
    creak: (t, g = 0.5) => { const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1), tt = t + 0.34 * Math.pow(u, 0.7) + hash(i, 41) * 0.012;                                // stick and slip, the pitch climbing as the coil takes up
        tone(tt, { f: 105 + 80 * u + 20 * hash(i, 42), f1: 90 + 70 * u, type: "sawtooth", a: 0.003, d: 0.035 + 0.02 * u, g: 0.16 * g, dist: 3 }); noise(tt, { f: 800 + 500 * u, q: 7, a: 0.003, d: 0.03, g: 0.08 * g }); } },
    cut: (t) => { noise(t, { f: 5200, q: 2, a: 0.003, d: 0.1, g: 0.5, sweep: 1700 }); tone(t + 0.008, { f: 3000, f1: 2100, type: "triangle", a: 0.002, d: 0.2, g: 0.16 }); noise(t + 0.03, { f: 700, q: 4, a: 0.006, d: 0.22, g: 0.6, sweep: 150 }); tone(t + 0.03, { f: 120, f1: 50, a: 0.004, d: 0.18, g: 0.4 }); },
    sap: (t) => { noise(t, { f: 2400, q: 0.7, type: "highpass", a: 0.01, d: 0.22, g: 0.2 }); noise(t, { f: 900, q: 3, a: 0.02, d: 0.35, g: 0.3, sweep: 300 }); for (let i = 0; i < 9; i++) noise(t + 0.12 + i * 0.07 + hash(i, 51) * 0.05, { f: 600 + hash(i, 52) * 900, q: 10, a: 0.004, d: 0.05, g: 0.13 - 0.01 * i, sweep: 250 }); },
    under: (t) => { tone(t, { f: 70, f1: 34, a: 0.03, d: 0.9, g: 0.5 }); noise(t, { f: 380, q: 1, type: "lowpass", a: 0.04, d: 0.8, g: 0.5, sweep: 110 }); for (let i = 0; i < 7; i++) tone(t + 0.15 + i * 0.11 + hash(i, 61) * 0.06, { f: 240 + hash(i, 62) * 260, f1: 520 + hash(i, 62) * 300, a: 0.01, d: 0.06, g: 0.1 }); },
    bubbles: (t, n = 5) => { for (let i = 0; i < n; i++) tone(t + i * 0.16 + hash(i, 71) * 0.1, { f: 200 + hash(i, 72) * 240, f1: 430 + hash(i, 72) * 300, a: 0.012, d: 0.07, g: 0.1 }); },
    // a short low sting under the big beats: two detuned saws and a sub, in under the compressor (felt, not a flash of noise)
    sting: (t, f = 50, len = 2) => { tone(t, { f, f1: f * 0.94, type: "sawtooth", a: 0.06, d: len, g: 0.2, dist: 1.5 }); tone(t, { f: f * 1.498, f1: f * 1.42, type: "sawtooth", a: 0.09, d: len * 0.8, g: 0.1, dist: 1.5 }); tone(t, { f: f * 0.5, a: 0.04, d: len * 1.1, g: 0.3 }); },
    // --- the intensity pass: the creature's heart, her voice (fear and effort only, muffled by the flesh), the rings' groans, the slam ---
    beast: (t, g = 0.5) => { tone(t, { f: 47, f1: 29, a: 0.012, d: 0.34, g: 0.95 * g }); noise(t, { f: 140, q: 1.2, type: "lowpass", a: 0.01, d: 0.22, g: 0.55 * g });     // lub: a deep wet boom
      noise(t + 0.03, { f: 420, q: 5, a: 0.03, d: 0.18, g: 0.16 * g, sweep: 120 });                                                                                         // the slosh of it
      tone(t + 0.36, { f: 41, f1: 27, a: 0.012, d: 0.28, g: 0.6 * g }); noise(t + 0.36, { f: 110, q: 1.2, type: "lowpass", a: 0.01, d: 0.2, g: 0.35 * g }); },               // dub
    cry: (t, kind = 0) => { const k = Math.floor(kind), sp = [[460, 380, 0.55, 0.32], [560, 430, 0.32, 0.22], [600, 470, 0.95, 0.42], [380, 300, 0.4, 0.22]][k] || [460, 380, 0.55, 0.32];   // 0 cry, 1 whimper, 2 scream (stifled), 3 sob/effort
      const [f0, f1, len, g] = sp, lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.6;   // through the flesh: no clear voice, a throat sound
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 0.92, t); o.frequency.linearRampToValueAtTime(f0 * 1.06, t + len * 0.18); o.frequency.exponentialRampToValueAtTime(f1, t + len);
      const vb = ctx.createOscillator(); vb.frequency.value = 7.5 + 2 * k; const vg = ctx.createGain(); vg.gain.value = f0 * 0.035; vb.connect(vg); vg.connect(o.frequency);   // a shaking voice
      const gn = ctx.createGain(); env(gn, t, 0.04, g, len);
      for (const [ff, q, a] of [[720, 6, 1], [1180, 8, 0.55], [2500, 9, 0.18]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff * (k === 2 ? 1.08 : 1); b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a; o.connect(b); b.connect(bg); bg.connect(lp); }
      lp.connect(gn); out(gn); o.start(t); vb.start(t); o.stop(t + len + 0.1); vb.stop(t + len + 0.1);
      noise(t, { f: 1600, q: 1.5, a: 0.02, d: len * 0.8, g: 0.05 + 0.04 * (k === 2), rate: 0.9 }); },                                                                        // breath under the voice
    gasp: (t, g = 0.5) => { noise(t, { f: 1700, q: 1.8, a: 0.04, d: 0.24, g: 0.32 * g, sweep: 2600 }); noise(t + 0.02, { f: 900, q: 3, a: 0.05, d: 0.2, g: 0.18 * g, sweep: 1500 }); },   // a ragged in-breath
    groan: (t, g = 0.5) => { tone(t, { f: 39, f1: 52, type: "sawtooth", a: 0.18, d: 0.75, g: 0.42 * g, dist: 3 }); noise(t, { f: 190, q: 5, a: 0.15, d: 0.7, g: 0.4 * g, sweep: 260, rate: 0.5 });   // the ring's muscle taking up
      for (let i = 0; i < 4; i++) noise(t + 0.25 + i * 0.11 + hash(Math.floor(t * 7) + i, 95) * 0.05, { f: 600 + hash(i, 96 + Math.floor(t)) * 500, q: 10, a: 0.004, d: 0.05, g: 0.1 * g, sweep: 240 }); },   // and creaking
    slam: (t) => { tone(t, { f: 58, f1: 21, a: 0.003, d: 1.3, g: 1.0, dist: 1.6 }); noise(t, { f: 95, q: 0.9, type: "lowpass", a: 0.003, d: 0.9, g: 0.9 }); noise(t, { f: 900, q: 0.8, a: 0.002, d: 0.08, g: 0.5 });
      if (stun) { const f = stun.frequency; f.cancelScheduledValues(t); f.setValueAtTime(20000, t); f.exponentialRampToValueAtTime(240, t + 0.04); f.setValueAtTime(240, t + 0.5); f.exponentialRampToValueAtTime(20000, t + 2.6); }   // her ears shut ...
      const o = ctx.createOscillator(); o.frequency.value = 3720; const o2 = ctx.createOscillator(); o2.frequency.value = 3745; const gn = ctx.createGain(); env(gn, t + 0.05, 0.12, 0.045, 2.9);   // ... and ring
      o.connect(gn); o2.connect(gn); gn.connect(bus.ear); o.start(t); o2.start(t); o.stop(t + 3.2); o2.stop(t + 3.2); },
    // round 11 (07e): the shapes in the wall. A muffled chorus of throats (formant-filtered saws a semitone or less apart) swelling up
    // under the flesh as the wall lights from behind, a low sub under it; `g` < 1 is the faint hint (one or two voices, short)
    walls: (t, g = 1) => { const n = g < 0.7 ? 2 : 5, len = g < 0.7 ? 1.4 : 3.2, lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = 0.5;
      const gn = ctx.createGain(); env(gn, t, len * 0.35, 0.16 * g, len); lp.connect(gn); out(gn);
      for (let i = 0; i < n; i++) { const f0 = [196, 207.6, 233, 185, 277][i], o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (1.02 + 0.02 * hash(i, 121)), t + len * 0.4); o.frequency.exponentialRampToValueAtTime(f0 * 0.82, t + len);   // a moan that sags
        const vb = ctx.createOscillator(); vb.frequency.value = 4.5 + 1.7 * hash(i, 122); const vg = ctx.createGain(); vg.gain.value = f0 * 0.02; vb.connect(vg); vg.connect(o.frequency);
        for (const [ff, q, a] of [[600, 5, 1], [1000, 7, 0.45]]) { const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff * (0.9 + 0.2 * hash(i, 123)); b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = a / n; o.connect(b); b.connect(bg); bg.connect(lp); }
        const st = t + 0.12 * i * hash(i, 124); o.start(st); vb.start(st); o.stop(t + len + 0.2); vb.stop(t + len + 0.2); }
      tone(t, { f: 36, f1: 31, a: len * 0.4, d: len * 0.7, g: 0.35 * g }); noise(t, { f: 300, q: 1.5, type: "lowpass", a: len * 0.4, d: len * 0.6, g: 0.12 * g, rate: 0.4 }); },
    clench: (t) => { tone(t, { f: 60, f1: 28, type: "triangle", a: 0.3, d: 2.6, g: 0.5, dist: 2 }); noise(t, { f: 260, q: 2, type: "lowpass", a: 0.4, d: 2.4, g: 0.5 }); },
  };
  function fire(name, ...args) { if (!ctx || !S.sound) return; try { FX[name](now() + 0.01, ...args); } catch (e) {} }
  function firePan(pan, name, ...args) { PAN = pan || 0; fire(name, ...args); PAN = 0; }
  const glide = (param, v, tc = 0.05) => param.setTargetAtTime(v, ctx.currentTime, tc);
  /* beds, once a frame. panic 0..1 (her face and body: 17_game) drives the heart and the breath; flesh 0..1 the stomach's churn, crush 0..1 the
     wave squeezing down it right now, acid 0..1 the pool's hiss, tension 0..1 the rising tone, muffle 0..1 the ear going under. */
  function update(dt, { crickets, drone, wind, heartRate, heartAmt, panic = 0, breathAmt = 0, flesh = 0, crush = 0, acid = 0, tension = 0, strain = 0, strainHz = 9, muffle = 0, score: scoreAmt = 0, inside = 0, beast = 0, beastPh = 0, beastPan = 0 }) {
    if (!ctx) return;
    master.gain.value += ((S.sound ? S.vol : 0) - master.gain.value) * Math.min(1, dt * 6);
    amb.cg.gain.value = crickets * 0.06; amb.dg.gain.value = drone * 0.35; amb.wg.gain.value = 0.05 + wind * 0.12;
    glide(muf.frequency, Math.min(260 + 17700 * Math.pow(1 - clamp(muffle, 0, 1), 3), 18000 - 15000 * clamp(inside, 0, 1)), 0.08);   // inside: dull, boomy (the body's tail below)
    glide(rev.send.gain, 0.5 * clamp(inside, 0, 1), 0.2);
    // the creature's heart: a lub-dub each time its phase (beastBeat, scene time) crosses a beat; nothing on a seek
    const bi = Math.floor(beastPh); if (beast > 0.01 && bi !== beastLast && beastLast >= 0 && bi - beastLast === 1) { PAN = beastPan; try { FX.beast(now() + 0.01, beast); } catch (e) {} PAN = 0; } beastLast = bi;
    glide(amb.churn.g.gain, 0.1 * flesh + 0.3 * crush); glide(amb.churn.fl.frequency, 170 + 260 * crush); glide(amb.wet.g.gain, 0.02 * flesh + 0.14 * crush); glide(amb.wet.fl.frequency, 620 - 360 * crush);
    glide(amb.hiss.g.gain, 0.05 * acid, 0.15); glide(amb.fizz.g.gain, 0.05 * acid * acid, 0.15);
    glide(amb.tg.gain, 0.085 * tension, 0.2); glide(amb.tn1.frequency, 55 * (1 + 0.16 * tension), 0.2); glide(amb.tn2.frequency, 82.9 * (1 + 0.19 * tension), 0.2);   // the fifth creeps sharp as it climbs
    glide(amb.grg.gain, 0.16 * strain, 0.25); glide(amb.trG.gain, 0.12 * strain, 0.25); glide(amb.crk.g.gain, 0.09 * strain, 0.25); glide(amb.trG2.gain, 0.08 * strain, 0.25);
    glide(amb.trLfo.frequency, strainHz, 0.1); glide(amb.gr.frequency, 33 + 6 * strain, 0.3); glide(amb.crk.fl.frequency, 330 + 140 * strain, 0.3);
    // heart: phase-accumulated so the rate can change under it; a harder second thump as she panics
    panicS += (panic - panicS) * Math.min(1, dt * 3);
    if (heartAmt > 0.01) { heart.ph += dt * heartRate / 60; if (heart.ph >= 1) { heart.ph %= 1; const t0 = now(), g = heartAmt * (0.42 + 0.2 * panicS);
        tone(t0, { f: 64, f1: 40, a: 0.01, d: 0.16, g }); tone(t0 + Math.max(0.1, 0.28 * 60 / heartRate), { f: 54, f1: 36, a: 0.01, d: 0.14, g: g * 0.7 }); } } else heart.ph = 0.9;
    // breath: in (bright, short) and out (lower, longer); faster and shallower with panic, held when she is under
    const amt = clamp(breathAmt, 0, 1), rate = 0.42 + 2.1 * panicS;
    breath.ph = (breath.ph + dt * rate) % 1;
    const inn = breath.ph < 0.42, u = inn ? breath.ph / 0.42 : (breath.ph - 0.42) / 0.58, e = Math.pow(Math.sin(Math.PI * u), 1.5);
    glide(breath.g.gain, amt * e * (inn ? 0.085 : 0.06) * (0.6 + 0.6 * panicS), 0.02); glide(breath.fl.frequency, inn ? 1500 + 700 * u : 1100 - 350 * u, 0.03);
    // the score: the drone swells and opens with the danger; the arpeggio is scheduled a little ahead on the audio clock
    const sv = clamp(scoreAmt, 0, 1); score.lv = sv;
    glide(score.sg.gain, 0.07 * Math.min(1, sv * 1.8), 0.5); glide(score.sf.frequency, 150 + 1100 * sv * sv, 0.4); glide(score.af.frequency, 700 + 1800 * sv, 0.3);
    if (sv > 0.3 && S.sound) {
      const len = 60 / (92 + 46 * sv) / 4, g = 0.018 + 0.03 * sv;
      if (score.next < now()) score.next = now() + 0.03;
      while (score.next < now() + 0.12) { arpNote(score.next, ARP[score.step % ARP.length], len, g * (score.step % 4 === 0 ? 1.25 : 1)); score.next += len; score.step++; }
    } else score.next = 0;
  }
  /* for tests: run every effect once without fire()'s catch and report what threw; state of the context and the beds */
  function selfTest() { const errs = []; if (!ctx) return ["no AudioContext"]; for (const k in FX) { try { FX[k](now() + 0.01); } catch (e) { errs.push(k + ": " + e.message); } } return errs; }
  const probe = () => (ctx ? { state: ctx.state, muffle: muf.frequency.value, churn: amb.churn.g.gain.value, hiss: amb.hiss.g.gain.value, tension: amb.tg.gain.value, breath: breath.g.gain.value, panic: panicS, score: score.lv, scoreGain: score.sg.gain.value } : null);
  return { start, fire, firePan, update, selfTest, probe, get ready() { return !!ctx; } };
})();

