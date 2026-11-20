/* ---------- procedural audio: everything is synthesized, nothing is loaded ---------- */
const AU = (() => {
  let ctx = null, master = null, bus = {}, amb = null, heart = null, started = false;
  const now = () => ctx.currentTime;
  function noiseBuf(sec = 2) { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let NB = null;
  function start() {
    if (started) return; started = true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    NB = noiseBuf(3);
    master = ctx.createGain(); master.gain.value = S.sound ? S.vol : 0; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(master);
    bus.sfx = ctx.createGain(); bus.sfx.connect(comp);
    bus.amb = ctx.createGain(); bus.amb.gain.value = 0.5; bus.amb.connect(comp);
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
    amb = { cg, dg, wg }; heart = { g: hb, last: -1 };
  }
  const env = (g, t0, a, peak, d, end = 0.0001) => { g.gain.cancelScheduledValues(t0); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(end, t0 + a + d); };
  function noise(t0, { f = 1000, q = 1, type = "bandpass", a = 0.005, d = 0.2, g = 0.5, rate = 1, sweep = null } = {}) {
    const s = ctx.createBufferSource(); s.buffer = NB; s.playbackRate.value = rate; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d); s.connect(fl); fl.connect(gn); gn.connect(bus.sfx); s.start(t0); s.stop(t0 + a + d + 0.05);
  }
  function tone(t0, { f = 200, f1 = null, type = "sine", a = 0.005, d = 0.3, g = 0.4, dist = 0 } = {}) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + a + d);
    const gn = ctx.createGain(); env(gn, t0, a, g, d);
    let node = o;
    if (dist) { const ws = ctx.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * dist); } ws.curve = c; o.connect(ws); node = ws; }
    node.connect(gn); gn.connect(bus.sfx); o.start(t0); o.stop(t0 + a + d + 0.05);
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
    mash: (t, m) => tone(t, { f: 300 + m * 500, type: "square", a: 0.002, d: 0.04, g: 0.07 }),
    birds: (t) => { for (let i = 0; i < 14; i++) noise(t + i * 0.05, { f: 2200 + hash(i, 9) * 1800, q: 8, a: 0.01, d: 0.05, g: 0.1 }); },
    thunder: (t) => { tone(t, { f: 60, f1: 25, a: 0.05, d: 2.4, g: 0.5 }); noise(t + 0.1, { f: 200, q: 0.5, type: "lowpass", a: 0.2, d: 2.2, g: 0.6 }); },
    rip: (t) => noise(t, { f: 1500, q: 1.2, a: 0.02, d: 0.3, g: 0.35, sweep: 500 }),
    gulp: (t) => { tone(t, { f: 140, f1: 32, type: "triangle", a: 0.03, d: 0.7, g: 0.6, dist: 2 }); noise(t, { f: 500, q: 3, a: 0.05, d: 0.5, g: 0.6, sweep: 90 }); noise(t + 0.25, { f: 240, q: 5, a: 0.05, d: 0.4, g: 0.4, sweep: 70 }); tone(t + 0.1, { f: 40, a: 0.05, d: 1.2, g: 0.5 }); },
    peristalsis: (t, g = 0.4) => { noise(t, { f: 320, q: 4, a: 0.12, d: 0.45, g, sweep: 120 }); tone(t + 0.05, { f: 70, f1: 45, type: "triangle", a: 0.1, d: 0.5, g: g * 0.6 }); },
    gurgle: (t) => { for (let i = 0; i < 6; i++) noise(t + i * 0.07 + hash(i, 12) * 0.05, { f: 400 + hash(i, 13) * 500, q: 8, a: 0.02, d: 0.12, g: 0.18, sweep: 150 }); },
    splash: (t) => { noise(t, { f: 1400, q: 0.9, a: 0.005, d: 0.35, g: 0.6, sweep: 300 }); noise(t + 0.08, { f: 700, q: 2, a: 0.02, d: 0.4, g: 0.35, sweep: 200 }); tone(t, { f: 90, f1: 50, a: 0.01, d: 0.25, g: 0.3 }); },
    pound: (t) => { tone(t, { f: 95, f1: 40, a: 0.004, d: 0.3, g: 0.55 }); noise(t, { f: 420, q: 3, a: 0.004, d: 0.18, g: 0.4, sweep: 140 }); },
    stab: (t) => { noise(t, { f: 3000, q: 1.2, a: 0.003, d: 0.1, g: 0.5, sweep: 800 }); noise(t + 0.03, { f: 600, q: 4, a: 0.01, d: 0.4, g: 0.6, sweep: 120 }); tone(t + 0.04, { f: 180, f1: 30, type: "sawtooth", a: 0.02, d: 1.2, g: 0.5, dist: 5 }); },
    fizz: (t) => { noise(t, { f: 3200, q: 0.5, type: "highpass", a: 0.4, d: 2.2, g: 0.09 }); for (let i = 0; i < 12; i++) noise(t + 0.2 + i * 0.17 + hash(i, 21) * 0.1, { f: 1500 + hash(i, 22) * 2500, q: 10, a: 0.005, d: 0.04, g: 0.07 }); },
    clench: (t) => { tone(t, { f: 60, f1: 28, type: "triangle", a: 0.3, d: 2.6, g: 0.5, dist: 2 }); noise(t, { f: 260, q: 2, type: "lowpass", a: 0.4, d: 2.4, g: 0.5 }); },
  };
  function fire(name, ...args) { if (!ctx || !S.sound) return; try { FX[name](now() + 0.01, ...args); } catch (e) {} }
  function update(dt, { crickets, drone, wind, heartRate, heartAmt }) {
    if (!ctx) return;
    master.gain.value += ((S.sound ? S.vol : 0) - master.gain.value) * Math.min(1, dt * 6);
    amb.cg.gain.value = crickets * 0.06; amb.dg.gain.value = drone * 0.35; amb.wg.gain.value = 0.05 + wind * 0.12;
    if (heartAmt > 0.01) { const period = 60 / heartRate; const phase = (ctx.currentTime % period); if (heart.last >= 0 && phase < heart.last) { const t0 = now(); tone(t0, { f: 62, f1: 40, a: 0.01, d: 0.16, g: 0.5 * heartAmt }); tone(t0 + 0.17, { f: 52, f1: 36, a: 0.01, d: 0.14, g: 0.32 * heartAmt }); } heart.last = phase; }
  }
  return { start, fire, update, get ready() { return !!ctx; } };
})();

