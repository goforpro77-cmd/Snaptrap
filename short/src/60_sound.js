/* the whole soundtrack, synthesised once into one buffer (SOUND.build) and then only kept in step with the film (SOUND.sync). */
const SOUND = (() => {
  const SR = 44100, LEN = T.end, TAU = Math.PI * 2;
  let seed = 1; const R = (a = 0, b = 1) => a + (b - a) * hash(++seed * 0.731);

  /* two rooms (the clearing, the gut): dry + reverb + a drive that gives the subs harmonics a laptop can play */
  let c, white, OUT, GUT, HER, HIN;
  const G = (v = 1, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const F = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; };
  const pts = (p, a) => { a.forEach(([t, v, exp], i) => i ? (exp ? p.exponentialRampToValueAtTime(v, t) : p.linearRampToValueAtTime(v, t)) : (p.setValueAtTime(v, 0), p.setValueAtTime(v, t))); return p; };
  function impulse(sec, dark, pre, taps = []) {   // a darkening noise tail + discrete echoes
    const n = Math.ceil(sec * SR), b = c.createBuffer(2, n, SR), w = white.getChannelData(0), p0 = Math.floor(pre * SR);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0, z = 0; for (let i = p0; i < n; i++) { const u = (i - p0) / (n - p0), k = dark * (1 - u * 0.85); y += (w[(i + ch * 60000) % w.length] - y) * k; z += (y - z) * k; d[i] = z * Math.pow(1 - u, 3.2) * Math.min(1, (i - p0) / 300); }
      for (const [at, g, pan, len] of taps) { const i0 = Math.floor(at * SR), m = Math.floor(len * SR), gg = g * (ch ? 1 + pan : 1 - pan); let s = 0; for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m; s += (w[(i0 + i + ch * 777) % w.length] - s) * 0.2; d[i0 + i] += s * gg * Math.sin(Math.PI * Math.sqrt(u)) * (1 - u); } } }
    return b; }
  function room(ir, wet, master) { const gate = G(1, master), tone = F('lowpass', 9000, 0.5, gate), dry = G(1, tone), cv = c.createConvolver(); cv.buffer = ir; const rv = G(wet, tone); cv.connect(rv); const send = G(1, cv);
    const sh = c.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; k[i] = Math.tanh(x * 2.6 + 0.25) - Math.tanh(0.25); } sh.curve = k; const dc = F('highpass', 34, 0.7, G(0.44, dry)), lp = F('lowpass', 1900, 0.4, dc); sh.connect(lp); dc.connect(G(0.1, send)); const drive = G(1, sh);
    return { gate, tone, dry, send, drive, rv }; }

  /* one-shots. o: b room, g gain, a attack, h hold, d decay, p pan, r reverb send, dr: through the drive */
  let todo; const later = (t, f) => { todo.push([t, f]); };   // nodes are made just before they sound
  function strip(o, t) { const e = c.createGain(), a = o.a || 0.004, h = o.h || 0, d = o.d || 0.2, g = o.g; e.gain.setValueAtTime(0, 0); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); if (h) e.gain.linearRampToValueAtTime(g * (o.hg || 1), t + a + h); e.gain.exponentialRampToValueAtTime(g * 0.001, t + a + h + d); e.gain.linearRampToValueAtTime(0, t + a + h + d + 0.01);
    const b = o.b || OUT; let n = e; if (o.p) { n = c.createStereoPanner(); n.pan.value = o.p; e.connect(n); } n.connect(o.dr ? b.drive : b.dry); if (o.r) n.connect(G(o.r, b.send)); e.end = t + a + h + d + 0.02; return e; }
  function bend(p, f, t, end) { if (Array.isArray(f)) { p.setValueAtTime(f[0], t); const n = f.length - 1; for (let i = 1; i <= n; i++) p.exponentialRampToValueAtTime(f[i], t + (end - t) * i / n); } else p.setValueAtTime(f, t); }
  const tone = (t, o) => later(t, () => { const e = strip(o, t), s = c.createOscillator(); s.type = o.w || 'sine'; bend(s.frequency, o.f, t, e.end); s.connect(o.lp ? F('lowpass', o.lp, 0.5, e) : e); s.start(t); s.stop(e.end); });
  const noise = (t, o) => later(t, () => { const e = strip(o.w ? o : Object.assign(o, { g: o.g * 2.1 }), t), s = c.createBufferSource(), f = F(o.w || 'bandpass', 1000, o.q || 1, e); s.buffer = white; s.loop = true; bend(f.frequency, o.f, t, e.end); s.connect(f); s.start(t, o.at); s.stop(e.end); }, o.at = R(0, 2.5));

  /* small wet and dry grains, written straight into one buffer per room (no nodes) */
  const lane = () => { const b = c.createBuffer(2, LEN * SR, SR); return { b, L: b.getChannelData(0), R: b.getChannelData(1) }; };
  let gOut, gGut;
  function grain(ln, t, d, f0, f1, g, p = 0, ny = 0) {   // sine gliding f0→f1; ny = share of resonant noise (a wet tick) instead of a pure bubble
    const n = Math.floor(d * SR), i0 = Math.floor(t * SR), w = white.getChannelData(0), o = Math.floor(R(0, 90000)), gl = g * Math.sqrt(1 - p) * (1 - ny), gr = g * Math.sqrt(1 + p) * (1 - ny); let ph = 0, l = 0, b = 0; const nl = g * ny * Math.sqrt(1 - p), nr = g * ny * Math.sqrt(1 + p), att = Math.min(n * 0.2, 130);
    for (let i = 0; i < n && i0 + i < ln.L.length; i++) { const u = i / n, f = f0 + (f1 - f0) * u, e = Math.min(1, i / att) * (1 - u) * (1 - u) * (1 - u); ph += TAU * f / SR; const s = Math.sin(ph) * e; ln.L[i0 + i] += s * gl; ln.R[i0 + i] += s * gr;
      if (ny) { const k = TAU * f / SR; l += k * b; b += k * (w[o + i] - l - 0.28 * b); const v = b * e * 0.9; ln.L[i0 + i] += v * nl; ln.R[i0 + i] += v * nr; } } }
  const bubble = (ln, t, f, g, p) => grain(ln, t, 26 / f + 0.02, f, f * R(1.5, 2.3), g, p);
  function squelch(ln, t, d, n, g, f = 700, up = 1) { for (let i = 0; i < n; i++) { const u = (i + R(0, 0.9)) / n, k = f * Math.pow(up, u) * R(0.65, 1.5), v = g * R(0.4, 1) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)); grain(ln, t + u * d, R(0.025, 0.08), k, k * R(0.4, 1.7), v, R(-0.5, 0.5), 0.85); if (R() < 0.45) bubble(ln, t + u * d + 0.01, k * 0.7, v * 0.5, R(-0.5, 0.5)); } }
  const drip = (ln, t, g, p) => { bubble(ln, t, 820 * R(0.8, 1.3), g, p); grain(ln, t - 0.012, 0.018, 2600, 1500, g * 0.4, p, 0.9); };
  const step = (t, wet) => { const p = 0.12 * (++seed % 2 ? 1 : -1); grain(gOut, t, 0.13, 125, 62, 0.055, p); for (let i = 0; i < (wet ? 5 : 11); i++) grain(gOut, t + 0.01 + R(0, 0.12) * (i > 4 ? 1.4 : 0.6), R(0.012, 0.035), R(900, 2600), R(600, 1500), 0.075 * R(0.4, 1), p, 1); if (wet) { squelch(gOut, t + 0.02, 0.3, 12, 0.2, 620, 0.7); grain(gOut, t + 0.02, 0.24, 150, 72, 0.08, p); } };

  /* the creature */
  function creak(t, d, r0, r1, fs, o) { later(t, () => {   // stick and slip: a slow saw's edges ringing a few wooden resonances; the rate wanders
    const e = strip(Object.assign({ a: 0.05, h: d - 0.1, d: 0.08 }, o), t), s = c.createOscillator(); s.type = 'sawtooth'; const n = Math.max(3, Math.ceil(d * 9)); s.frequency.setValueAtTime(r0, t); for (let i = 1; i <= n; i++) s.frequency.linearRampToValueAtTime((r0 + (r1 - r0) * i / n) * R(0.72, 1.3), t + d * i / n);
    fs.forEach((f, i) => { const b = F('bandpass', f, 13 - i, G(7 / (1 + i * 0.4), e)); bend(b.frequency, [f, f * (r1 > r0 ? 1.28 : 0.8)], t, t + d); s.connect(b); }); s.start(t); s.stop(e.end); }); }
  function growl(t, d, fs, forms, o, rough = 27) { later(t, () => {
    const e = strip(Object.assign({ a: 0.08, h: d * 0.45, d: d * 0.5 }, o), t), am = G(0.55, null), src = G(0.5); src.connect(am);
    const lfo = c.createOscillator(); lfo.type = 'triangle'; bend(lfo.frequency, [rough, rough * 1.35, rough * 0.7], t, e.end); lfo.connect(G(0.45, am.gain)); lfo.start(t); lfo.stop(e.end);
    for (const k of [1, 1.013, 0.5]) { const s = c.createOscillator(); s.type = 'sawtooth'; bend(s.frequency, fs.map((f) => f * k), t, e.end); s.connect(src); s.start(t); s.stop(e.end); }
    const n = c.createBufferSource(); n.buffer = white; n.loop = true; n.connect(G(o.air || 0.35, am)); n.start(t, R(0, 2)); n.stop(e.end);
    forms.forEach(([f0, f1, g]) => { const b = F('bandpass', f0, 3.2, G(g * 2, e)); bend(b.frequency, [f0, f1, f0 * 0.8], t, e.end); am.connect(b); }); }); }
  const thump = (b, t, f, d, g, r = 0.3) => { tone(t, { b, f, a: 0.006, d, g, dr: 1 }); tone(t, { b, f: f.map((v) => v * 2.02), a: 0.004, d: d * 0.4, g: g * 0.35, r }); };
  function bed(b, w, f, q, env, wob, wd) { const e = G(0, b.dry); pts(e.gain, env); const fl = F(w, f, q, e), s = c.createBufferSource(); s.buffer = white; s.loop = true; if (wob) { const o = c.createOscillator(); o.frequency.value = wob; o.connect(G(wd, fl.frequency)); o.start(env[0][0]); o.stop(env[env.length - 1][0]); } s.connect(fl); s.start(env[0][0], R(0, 2)); s.stop(env[env.length - 1][0]); }

  /* her: breath and alarm only. b is HER (outside) or HIN (inside) */
  const breath = (t, d, g, inn, b = HIN) => { noise(t, { b, f: inn ? [1150, 2000] : [1500, 760], q: 1.2, a: d * (inn ? 0.6 : 0.2), d: d * (inn ? 0.4 : 0.8), g, r: 0.25 }); noise(t, { b, f: inn ? [2900, 3700] : [2700, 2100], q: 2.5, a: d * (inn ? 0.6 : 0.2), d: d * (inn ? 0.4 : 0.8), g: g * 0.45 }); };
  const catches = (t, g, b = HIN) => { for (let i = 0; i < 3; i++) breath(t + i * 0.105, 0.08, g * (0.6 + 0.2 * i), 1, b); };   // a sob of air in three little catches
  const pant = (t, end, per, g) => { for (let i = 0; t < end; i++) { breath(t, per * 0.36, g * R(0.75, 1), 1); breath(t + per * 0.46, per * 0.34, g * R(0.5, 0.75), 0); t += per * R(0.9, 1.12); } };
  const heave = (t, g) => { breath(t - 0.16, 0.13, g * 0.5, 1); breath(t + 0.03, 0.17, g, 0); };   // snatched in, forced out
  const cough = (t, g) => { noise(t, { b: HIN, f: [1500, 650], q: 0.8, a: 0.004, d: 0.13, g, r: 0.4 }); tone(t, { b: HIN, f: [230, 130], w: 'sawtooth', lp: 800, a: 0.004, d: 0.08, g: g * 0.5 }); };
  function cry(t, d, fs, g, b) { later(t, () => { const e = G(0, b.dry); e.connect(G(0.5, b.send)); pts(e.gain, [[t, 0], [t + 0.03, g], [t + d * 0.6, g * 0.7], [t + d, 0]]); const s = c.createOscillator(); s.type = 'sawtooth'; pts(s.frequency, [[t, fs[0]], [t + d * 0.25, fs[1]], [t + d, fs[2]]]); const n = c.createBufferSource(); n.buffer = white; for (const [f, q, v] of [[880, 5, 1], [1450, 7, 0.6], [2850, 8, 0.22]]) { const k = F('bandpass', f, q, G(v, e)); s.connect(k); n.connect(G(0.16, k)); } s.start(t); s.stop(t + d); n.start(t, 1); n.stop(t + d); }); }
  const squeak = (t, d, g, f = 900) => { noise(t, { b: GUT, f: [f, f * 1.5, f * 0.8], q: 16, a: d * 0.3, d: d * 0.7, g: g * 1.6, r: 0.3 }); creak(t, d, 75, 38, [f * 0.8, f * 1.3], { b: GUT, g: g * 0.5, a: 0.02, h: d * 0.5, d: d * 0.4, p: 0.15 }); };   // wet palms and boots on muscle
  const heart = (t, g, f = 1) => { thump(GUT, t, [66 * f, 39 * f], 0.24, 0.34 * g, 0.25); thump(GUT, t + 0.21 / f, [54 * f, 34 * f], 0.22, 0.22 * g, 0.2); };
  const hers = (t, end, per, g) => { for (; t < end; t += per) { tone(t, { b: GUT, f: [105, 62], a: 0.005, d: 0.09, g, dr: 1 }); tone(t + per * 0.33, { b: GUT, f: [92, 58], a: 0.005, d: 0.08, g: g * 0.6, dr: 1 }); } };
  function gulp(z, k) { const b = GUT; tone(z, { b, f: [160, 38], a: 0.008, d: 0.6, g: 0.95 * k, dr: 1 }); grain(gGut, z - 0.01, 0.17, 310, 118, 0.34 * k); noise(z, { b, w: 'lowpass', f: [900, 110], q: 2.2, a: 0.006, d: 0.32, g: 0.8 * k, r: 0.7 }); tone(z + 0.11, { b, f: [92, 142, 60], w: 'triangle', a: 0.03, d: 0.2, g: 0.3 * k, r: 0.5 }); squelch(gGut, z + 0.08, 0.42, 14, 0.22 * k, 520, 0.5); }   // glottal knock, thud, the wet let-go

  function score() {
    const S0 = T.snap;
    /* night */
    bed(OUT, 'bandpass', 340, 0.6, [[0, 0], [0.7, 0.08], [2.6, 0.13], [4.2, 0.06], [T.turn, 0.012], [T.dive - 0.1, 0.006], [T.dive + 0.2, 0]], 0.23, 120); bed(OUT, 'bandpass', 340, 0.6, [[T.after, 0], [T.after + 0.8, 0.085], [T.title + 1, 0.06], [LEN - 0.15, 0]], 0.23, 120);
    bed(OUT, 'bandpass', 1500, 0.8, [[0, 0], [0.8, 0.007], [2.4, 0.016], [4.4, 0.006], [T.turn, 0]], 0.31, 500);
    for (let i = 0; i < 9; i++) { const f = 3300 + 1350 * hash(i + 3.3), p = R(-0.9, 0.9), g = 0.012 + 0.03 * hash(i + 8.1), per = 0.42 + 0.5 * hash(i + 5.7), stop = i === 4 ? T.turn - 0.25 : T.low - 0.1 + (i / 9) * 1.9, n = 2 + Math.floor(3 * hash(i + 1.9));
      const sing = (a, b, k) => { for (let t = a; t < b; t += per * R(0.94, 1.07)) for (let j = 0; j < n; j++) grain(gOut, t + j * 0.031, 0.027, f, f * 0.985, 1.1 * g * k * (0.55 + 0.45 * j / n) * Math.min(1, 0.25 + (t - a) * 0.8), p); };
      sing(R(0, 0.5), stop, 1); if (i === 4) sing(S0 + 1.05, T.dive - 0.12, 0.55); if (i % 2 === 0) sing(T.after + 0.35 + i * 0.16, LEN - 0.55, 0.75); }
    for (const [t, g, p] of [[0.55, 1, -0.7], [1.45, 0.6, 0.75], [2.75, 0.8, -0.65], [T.after + 0.8, 0.6, 0.7], [T.title + 1.2, 0.4, -0.7]]) for (let j = 0; j < 7; j++) { grain(gOut, t + j * 0.036, 0.034, 420 + 14 * j, 520, 0.022 * g, p); grain(gOut, t + j * 0.036, 0.03, 1180, 1290, 0.009 * g, p); }
    for (let t = T.stop, i = 0; t > 0; t -= 0.55, i++) step(t, i === 0);
    for (const t of [0.42, 1.52, 2.62]) { tone(t, { f: [1180, 1320, 1240], w: 'triangle', a: 0.05, d: 0.16, g: 0.011, p: 0.2, r: 0.3 }); }
    { const e = G(0, OUT.drive); pts(e.gain, [[T.stop, 0], [T.low + 0.6, 0.02], [T.turn, 0.045], [T.turn + 0.5, 0.022], [T.open, 0.03], [T.lunge, 0.075], [T.gone, 0.05], [T.snap - 0.09, 0]]); for (const [f, g, w] of [[41.2, 1, 'sine'], [41.9, 0.5, 'triangle'], [61.9, 0.4, 'sine'], [87.3, 0.18, 'triangle']]) { const o = c.createOscillator(); o.type = w; o.frequency.value = f; pts(o.frequency, [[T.turn, f], [T.lunge, f * 1.06], [T.snap, f * 1.35]]); o.connect(G(g, e)); o.start(0); o.stop(T.snap); } }
    squelch(gOut, 3.62, 0.45, 9, 0.05, 420); creak(3.9, 0.7, 7, 11, [310, 540], { g: 0.022, r: 0.5 });

    /* behind her */
    squelch(gOut, T.turn, 0.4, 9, 0.06, 480, 1.4); breath(T.turn + 0.22, 0.2, 0.15, 1, HER); breath(T.open - 0.33, 0.14, 0.045, 0, HER);   // she takes a breath and holds it
    noise(T.turn + 0.55, { f: [190, 330, 210], q: 1.6, a: 0.45, h: 0.1, d: 0.6, g: 0.075, p: -0.25, r: 0.4 });
    for (const [t, g] of [[0.5, 0.1], [1.02, 0.14], [1.27, 0.06], [1.62, 0.12]]) drip(gOut, T.turn + t, g, -0.3);
    creak(T.open, 0.62, 7, 12, [230, 390, 700], { g: 0.085, r: 0.5 }); squelch(gOut, T.open + 0.1, 0.5, 10, 0.08, 480, 1.3);
    { const J = T.jaw, d = T.lunge - J; creak(J, d - 0.06, 10, 38, [255, 415, 760], { g: 0.17, r: 0.5, a: 0.3, h: d - 0.45, hg: 1.5 }); creak(J + 0.1, d - 0.18, 13, 27, [150, 230], { g: 0.17, p: -0.3, r: 0.3 }); squelch(gOut, J + 0.05, d - 0.12, 34, 0.17, 560, 2.1); breath(J + 0.12, 0.17, 0.17, 1, HER);
      noise(J, { f: [300, 640, 1900], q: 2.6, a: d - 0.14, d: 0.07, g: 0.42, r: 0.3 }); noise(J + 0.05, { f: [700, 1300, 3100], q: 4, a: d - 0.19, d: 0.06, g: 0.2, p: 0.25 }); tone(J, { f: [92, 118, 205], w: 'sawtooth', lp: 900, a: d - 0.14, d: 0.06, g: 0.075, r: 0.4 }); }
    /* the lunge */
    growl(T.lunge, 0.62, [78, 118, 64], [[330, 720, 1.6], [820, 1500, 1.1], [2100, 2900, 0.5]], { g: 0.66, r: 0.35, air: 0.6 });
    noise(T.lunge, { f: [900, 3600], q: 0.9, a: 0.24, d: 0.12, g: 0.3 }); tone(T.lunge, { f: [58, 96], a: 0.25, d: 0.2, g: 0.35, dr: 1 });
    /* the grab: whip crack, wet slap, the breath knocked out of her */
    noise(T.grab, { f: [5200, 1500], q: 0.6, a: 0.0015, d: 0.07, g: 1.5, r: 0.7 }); noise(T.grab + 0.004, { w: 'lowpass', f: [2400, 260], q: 0.6, a: 0.002, d: 0.24, g: 1.5, r: 0.3 }); thump(OUT, T.grab, [150, 48], 0.36, 1.2); squelch(gOut, T.grab + 0.03, 0.4, 16, 0.24, 520, 0.7);
    cry(T.grab + 0.09, 0.36, [330, 560, 410], 0.34, HER); noise(T.grab + 0.02, { f: [1300, 2100], q: 1.2, a: 0.05, d: 0.05, g: 0.1 });
    for (const t of [0.37, 0.53]) squelch(gOut, T.grab + t, 0.16, 6, 0.12, 380);
    /* the yank: rope-taut, earth dragging, a pull that rises into the shut */
    creak(T.yank, 0.95, 26, 62, [190, 330, 610], { g: 0.24, r: 0.4 }); growl(T.yank, 1.0, [54, 72, 49], [[210, 330, 1.6], [560, 800, 0.8]], { g: 0.55, r: 0.4, air: 0.2 }, 19); thump(OUT, T.yank, [120, 44], 0.3, 0.55);
    noise(T.yank + 0.05, { f: [420, 900, 600], q: 0.7, a: 0.12, h: 0.45, d: 0.3, g: 0.26 }); for (let i = 0; i < 46; i++) grain(gOut, T.yank + 0.05 + 0.85 * R(), R(0.012, 0.04), R(500, 2200), R(400, 1200), 0.1 * R(0.3, 1), R(-0.4, 0.4), 1);
    noise(T.gone, { f: [240, 1500], q: 1.1, a: 0.21, d: 0.012, g: 0.5 }); tone(T.gone - 0.05, { f: [70, 190], w: 'triangle', a: 0.25, d: 0.02, g: 0.3 });   // the rush of the leaves, then 60 ms of nothing

    /* SNAP */
    const S = T.snap; noise(S, { w: 'lowpass', f: [6500, 900], q: 0.5, a: 0.001, d: 0.07, g: 2.3, r: 1.2 }); noise(S + 0.002, { w: 'lowpass', f: [2600, 150], q: 0.7, a: 0.002, h: 0.03, d: 0.42, g: 2.2, r: 1.1 }); noise(S + 0.011, { f: [1500, 900], q: 1, a: 0.001, d: 0.06, g: 1.4, p: 0.4, r: 0.5 });
    for (const [f, d, g] of [[172, 0.42, 1.1], [293, 0.28, 0.85], [471, 0.17, 0.55], [742, 0.1, 0.35]]) tone(S, { f: [f * 1.12, f], w: 'triangle', a: 0.0015, d, g, r: 0.35 });
    thump(OUT, S, [118, 41, 27], 1.0, 1.5, 0.2); tone(S, { f: [118, 41, 27], a: 0.006, d: 1.0, g: 0.75 }); tone(S, { f: [236, 82, 54], a: 0.002, d: 0.6, g: 0.7, dr: 1 });
    squelch(gOut, S + 0.09, 0.28, 9, 0.12, 380, 0.7); creak(S + 0.34, 0.42, 21, 6, [170, 290], { g: 0.05, r: 0.3 });

    /* the dive */
    const D = T.dive, I = GUT; noise(D - 0.06, { f: [180, 1500, 380], q: 0.8, a: 0.34, h: 0.1, d: 1.05, g: 0.62, b: I, r: 0.4 }); tone(D, { b: I, f: [150, 47], a: 0.12, d: 1.4, g: 0.5, dr: 1 }); squelch(gGut, D + 0.02, 0.35, 16, 0.32, 600, 0.6);
    [0.4, 0.75, 1.1].map((v) => D + v).forEach((t, i) => { const p = [-0.3, 0.3, 0][i]; noise(t - 0.13, { b: I, f: [380, 950 - i * 120], q: 3, a: 0.13, d: 0.03, g: 0.3 }); grain(gGut, t, 0.09, 190 - i * 18, 640 - i * 70, 0.3, p); noise(t, { b: I, f: [1700, 420], q: 1.1, a: 0.002, d: 0.09, g: 0.7, p, r: 0.6 }); thump(I, t, [128 - i * 14, 50], 0.26, 0.62); squelch(gGut, t + 0.03, 0.24, 10, 0.26, 620, 0.8); });

    /* the gullet. loudness is a line: hush, close, SHOVE, hush, crush, crush, nothing, CRUSH */
    const [C0, C1, C2] = T.clench, [U0, U1] = T.tug, P = T.splash, B = T.black, X = T.strike;
    bed(I, 'lowpass', 210, 0.9, [[D, 0], [T.gul, 0.28], [T.caught, 0.06], [T.squeeze, 0.09], [T.shove - 0.05, 0.3], [T.climb, 0.09], [T.slip, 0.1], [C0, 0.3], [C2, 0.5], [T.ring - 0.1, 0.24], [T.ring + 0.3, 0.09], [T.clamp, 0.14], [U1, 0.2], [T.drop, 0.1], [P, 0.1], [P + 0.2, 0.42], [T.air - 0.05, 0.34], [T.air + 0.1, 0.05], [T.shut, 0.06], [T.shut + 0.7, 0.025], [T.pass, 0.05], [T.pass + 0.5, 0.16], [T.rise, 0.09], [T.face, 0.02], [X - 0.3, 0.05], [X, 0.3], [T.under, 0.3], [T.under + 0.2, 0.5], [T.hand + 0.2, 0.16], [T.gonehand, 0.1], [B - 0.1, 0.05], [B + 0.03, 0]], 0.4, 60);
    bed(I, 'bandpass', 620, 1.6, [[D, 0], [T.gul, 0.05], [T.caught, 0.006], [T.squeeze, 0.01], [T.shove, 0.07], [T.climb, 0.012], [T.crush, 0.02], [C2, 0.08], [T.ring, 0.02], [T.drop, 0.01], [P, 0.02], [T.air, 0.03], [T.shut, 0.012], [T.shut + 0.7, 0.003], [X - 0.3, 0.003], [X, 0.06], [T.under, 0.05], [T.hand, 0.006], [B, 0]], 0.17, 260);
    for (const [a, z, per, g, f] of [[T.gul + 0.1, T.squeeze, 1.1, 0.85, 1], [T.squeeze + 0.3, T.shove - 0.2, 0.72, 0.95, 1.1], [T.climb - 0.1, T.crush, 1.05, 0.75, 1], [T.ring + 0.1, T.drop - 0.4, 0.86, 0.9, 1], [P + 0.35, T.air - 0.2, 0.6, 1.1, 1], [T.air + 0.75, T.pass, 1.2, 0.5, 0.95], [T.face + 0.12, X - 0.4, 0.7, 0.42, 0.95], [T.under + 0.3, T.hand, 0.62, 1.1, 1], [T.hand + 0.25, T.gonehand + 0.4, 1.0, 0.4, 0.88]]) for (let t = a; t < z; t += per) heart(t, g, f);   // its heart, and over it, small and quick, hers
    hers(T.caught + 0.2, T.squeeze + 0.1, 0.36, 0.16); hers(T.shut + 0.95, T.pass + 0.1, 0.36, 0.13); hers(T.face + 0.2, X - 0.4, 0.31, 0.1);
    const wet = (a, z, r0, r1, g) => { for (let t = a; t < z; t += R(r0, r1)) if (R() < 0.6) bubble(gGut, t, R(170, 620), g * R(0.4, 1.2), R(-0.8, 0.8)); else grain(gGut, t, R(0.03, 0.07), R(300, 1100), R(250, 900), g * R(0.6, 1.6), R(-0.8, 0.8), 1); };
    wet(D + 0.5, T.caught, 0.05, 0.14, 0.09); wet(T.caught, T.squeeze, 0.18, 0.4, 0.05); wet(T.climb, T.crush, 0.15, 0.4, 0.06); wet(T.ring, T.drop - 0.2, 0.15, 0.4, 0.06); wet(T.shut + 0.8, T.rise, 0.3, 0.6, 0.03);
    /* slides in, and catches herself */
    noise(T.gul - 0.05, { b: I, f: [900, 380], q: 0.9, a: 0.1, h: 0.35, d: 0.3, g: 0.3, r: 0.3 }); squelch(gGut, T.gul, 0.65, 24, 0.24, 640, 0.7); squeak(T.caught - 0.26, 0.24, 0.2, 760); squeak(T.caught - 0.1, 0.2, 0.26, 1050); thump(I, T.caught + 0.04, [105, 50], 0.18, 0.4); breath(T.caught + 0.06, 0.12, 0.3, 0); pant(T.caught + 0.24, T.squeeze + 0.15, 0.34, 0.2);
    /* the walls come in: pressure up, air out of her */
    { const Q = T.squeeze, d = T.shove - Q; noise(Q, { b: I, f: [120, 230, 520], q: 2.4, a: d - 0.1, d: 0.08, g: 0.52, r: 0.3 }); creak(Q + 0.15, d - 0.2, 8, 34, [130, 225, 390], { b: I, g: 0.12, a: 0.5, h: d - 0.85, hg: 2.2, r: 0.25 }); tone(Q, { b: I, f: [44, 52, 78], a: d - 0.1, d: 0.08, g: 0.27, dr: 1 }); squelch(gGut, Q + 0.1, d - 0.15, 34, 0.26, 330, 1.9);
      for (const [t, w, g, n] of [[0.3, 0.2, 0.2, 1], [0.62, 0.24, 0.26, 0], [0.95, 0.12, 0.18, 1], [1.16, 0.2, 0.24, 0], [1.44, 0.07, 0.14, 1], [1.54, 0.1, 0.2, 0]]) breath(Q + t, w, g, n); }
    gulp(T.shove, 1.0); squelch(gGut, T.shove + 0.1, 1.0, 34, 0.3, 620, 0.55); noise(T.shove + 0.1, { b: I, f: [260, 820, 300], q: 1, a: 0.2, h: 0.3, d: 0.6, g: 0.42, r: 0.3 }); tone(T.shove + 0.1, { b: I, f: [78, 44], a: 0.1, d: 1.0, g: 0.4, dr: 1 }); squeak(T.climb - 0.24, 0.2, 0.18, 820);
    /* hand over hand: one, two, three; then the palms go */
    T.pull.forEach((t, i) => { heave(t, 0.3 + 0.05 * i); squelch(gGut, t, 0.13, 7, 0.24, 700, 0.8); grain(gGut, t, 0.09, 170, 90, 0.26); squeak(t + 0.1, 0.24, 0.07 + 0.02 * i, 620 + 70 * i); breath(t + 0.32, 0.14, 0.17, 1); tone(t, { b: I, f: [110 + 14 * i, 124 + 16 * i], w: 'triangle', a: 0.12, d: 0.4, g: 0.1, r: 0.6 }); });
    breath(T.slip - 0.16, 0.13, 0.26, 1); squeak(T.slip, 0.16, 0.34, 1250); squeak(T.slip + 0.1, 0.22, 0.28, 900); squelch(gGut, T.slip + 0.05, 0.3, 14, 0.28, 800, 0.6);
    /* crush: shut above, shut below, and three clenches; the last after a gap with nothing in it */
    thump(I, T.crush, [120, 46], 0.3, 0.6); squelch(gGut, T.crush, 0.3, 14, 0.3, 420, 1.6); thump(I, T.crush + 0.16, [96, 40], 0.3, 0.6);
    [C0, C1, C2].forEach((t, i) => { const k = 0.58 + 0.23 * i, d = [0.4, 0.3, 0.36][i]; if (i < 2) noise(t - 0.2, { b: I, f: [170, 420], q: 2.6, a: 0.19, d: 0.03, g: 0.42 * k }); thump(I, t, [132 - i * 8, 42 - 3 * i], 0.36 + 0.06 * i, 0.95 * k, 0.4); noise(t, { b: I, w: 'lowpass', f: [1300 + 350 * i, 160], q: 1.8, a: 0.005, d: 0.26, g: 0.85 * k, r: 0.35 }); creak(t + 0.02, d, 30 + 8 * i, 60 + 14 * i, [150 + 22 * i, 265 + 36 * i, 480 + 70 * i], { b: I, g: 0.24 * k, a: 0.02, r: 0.3 }); squelch(gGut, t, d, 18, 0.34 * k, 380 + 60 * i, 1.8); breath(t + 0.05, 0.13 - 0.02 * i, 0.3 - 0.05 * i, 0); if (i < 1) breath(t + 0.34, 0.09, 0.16, 1); });
    gulp(T.swallow, 0.92); noise(T.swallow + 0.08, { b: I, f: [240, 900, 280], q: 1, a: 0.2, h: 0.12, d: 0.4, g: 0.46, r: 0.3 }); squelch(gGut, T.swallow + 0.1, 0.6, 24, 0.3, 700, 0.5); tone(T.swallow + 0.1, { b: I, f: [96, 40], a: 0.08, d: 0.62, g: 0.42, dr: 1 });
    /* the ring: creaks open round her legs, clamps; two tugs; her grip goes; a blink of nothing */
    { const Q = T.ring, d = T.clamp - Q; creak(Q, d - 0.05, 11, 30, [165, 285, 505], { b: I, g: 0.24, a: 0.2, h: d - 0.33, r: 0.4 }); noise(Q, { b: I, f: [220, 620], q: 2.6, a: d - 0.08, d: 0.05, g: 0.32 }); squelch(gGut, Q + 0.08, d - 0.12, 18, 0.2, 380, 1.8); breath(Q + 0.3, 0.14, 0.17, 1);
      thump(I, T.clamp, [135, 44], 0.3, 0.85); noise(T.clamp, { b: I, f: [1500, 340], q: 0.9, a: 0.002, d: 0.12, g: 0.85, r: 0.5 }); squelch(gGut, T.clamp + 0.03, 0.24, 11, 0.26, 460, 0.7); breath(T.clamp + 0.05, 0.12, 0.3, 0); breath(T.clamp + 0.27, 0.12, 0.2, 1);
      [U0, U1].forEach((t, i) => { const k = 0.8 + 0.25 * i; thump(I, t, [104, 42], 0.26, 0.62 * k); growl(t, 0.42, [46, 62, 44], [[170, 300, 1.7], [430, 720, 0.8]], { b: I, g: 0.36 * k, a: 0.05, h: 0.18, d: 0.18, r: 0.3, air: 0.15 }, 15); creak(t + 0.02, 0.4, 26 + 8 * i, 62 + 12 * i, [190, 330, 610], { b: I, g: 0.26 * k, a: 0.04, r: 0.35 }); squeak(t + 0.08, 0.3, 0.1 * k, 980); heave(t + 0.04, 0.26 * k); squelch(gGut, t + 0.05, 0.25, 9, 0.2 * k, 520, 1.3); });
      breath(U1 + 0.36, 0.12, 0.2, 1); squeak(T.drop - 0.3, 0.12, 0.26, 1300); grain(gGut, T.drop, 0.12, 150, 700, 0.42); noise(T.drop, { b: I, f: [1900, 380], q: 0.9, a: 0.002, d: 0.1, g: 0.5, r: 0.6 }); breath(T.drop + 0.06, 0.2, 0.34, 1); noise(T.drop + 0.02, { b: I, f: [420, 1250], q: 0.7, a: 0.46, d: 0.05, g: 0.17 }); }
    /* the pool: in, and under (the tone filter in build() does the drowning) */
    noise(P, { b: I, w: 'lowpass', f: [4200, 420], q: 0.5, a: 0.005, d: 0.7, g: 0.62, r: 0.8 }); noise(P + 0.05, { b: I, f: [2300, 900], q: 0.6, a: 0.05, d: 0.8, g: 0.4, p: 0.35, r: 1 }); noise(P + 0.07, { b: I, f: [1700, 700], q: 0.6, a: 0.06, d: 0.85, g: 0.36, p: -0.4, r: 1 }); thump(I, P, [112, 36], 0.5, 0.75, 0.5);
    const fizz = (t0, d, n, g, lo = 180, hi = 700) => { for (let i = 0; i < n; i++) { const u = Math.pow(R(), 1.6); bubble(gGut, t0 + u * d, R(lo, hi) * (1 + 0.4 * u), g * (1 - u * 0.8) * R(0.3, 1), R(-0.8, 0.8)); } };
    fizz(P + 0.1, 0.75, 46, 0.3); squelch(gGut, T.air - 0.3, 0.26, 10, 0.2, 420, 1.6);
    /* air: a wide wet cave, and she drags it in */
    const slosh = (t, g, p = 0, hi = 1) => { noise(t, { b: I, f: [500 * hi, 1900 * hi, 700 * hi], q: 0.7, a: 0.05, d: 0.34, g, p, r: 0.8 }); noise(t + 0.03, { b: I, f: [240, 520, 260], q: 1.4, a: 0.07, d: 0.4, g: g * 0.8, p: -p, r: 0.6 }); for (let i = 0; i < 9; i++) grain(gGut, t + 0.12 + 0.5 * R(), 0.03, R(1100, 2600), R(800, 1500), g * R(0.1, 0.4), R(-0.8, 0.8), 0.6); };
    slosh(T.air - 0.03, 0.5, 0.2); breath(T.air + 0.05, 0.42, 0.55, 1); cough(T.air + 0.58, 0.42); cough(T.air + 0.8, 0.34); breath(T.air + 0.98, 0.2, 0.32, 1); breath(T.air + 1.28, 0.16, 0.18, 0); breath(T.air + 1.5, 0.15, 0.18, 1); slosh(T.air + 0.72, 0.13, -0.4); slosh(T.air + 1.3, 0.09, 0.5);
    for (const [t, p, g] of [[0.66, 0.6, 0.12], [1.12, -0.6, 0.14], [1.55, 0.3, 0.1]]) drip(gGut, T.air + t, g, p);
    /* the way out shuts: a groan of muscle, one last clench, and the room is gone */
    { const Q = T.shut, z = Q + 0.55; creak(Q, 0.53, 34, 12, [170, 300, 520], { b: I, g: 0.2, a: 0.1, h: 0.38, r: 0.9 }); noise(Q, { b: I, f: [900, 260], q: 1.6, a: 0.5, d: 0.05, g: 0.3, r: 0.6 }); squelch(gGut, Q + 0.05, 0.5, 18, 0.24, 700, 0.5); thump(I, z, [128, 38], 0.4, 0.85, 0.1); noise(z, { b: I, w: 'lowpass', f: [1500, 170], q: 1.6, a: 0.003, d: 0.2, g: 0.8, r: 0.1 }); squelch(gGut, z + 0.05, 0.2, 9, 0.2, 380, 0.6); catches(Q + 0.82, 0.12); }
    /* it goes by beneath her, left to right */
    [[-0.7, 0], [0, 0.24], [0.7, 0.48]].forEach(([p, w]) => { const t = T.pass + w * 0.7; tone(t, { b: I, f: [36, 58, 40], a: 0.3, d: 0.6, g: 0.22, p, dr: 1 }); noise(t, { b: I, w: 'lowpass', f: [110, 330, 130], q: 1.6, a: 0.28, d: 0.5, g: 0.36, p, r: 0.2 }); fizz(t + 0.2, 0.5, 5, 0.07, 120, 300); }); slosh(T.pass + 0.52, 0.09, 0.5, 0.6); breath(T.pass + 0.4, 0.1, 0.13, 1);
    /* it comes up and the water comes off it */
    { const Q = T.rise, d = T.face - Q; for (const [f0, f1, g, p] of [[500, 1700, 0.2, -0.4], [420, 1200, 0.2, 0.4], [1600, 3300, 0.1, 0]]) noise(Q + 0.05 + R(0, 0.1), { b: I, f: [f0, f1, f0 * 0.9], q: 0.8, a: 0.55, h: 0.12, d: d - 0.55, g, p, r: 0.25 }); growl(Q, d, [31, 40, 35], [[110, 190, 1.8], [300, 460, 0.6]], { b: I, g: 0.4, a: 0.5, h: 0.2, d: 0.6, r: 0.2, air: 0.1 }, 11);
      for (let i = 0; i < 60; i++) { const u = Math.sqrt(R()); grain(gGut, Q + 0.15 + u * (d - 0.1), 0.03, R(900, 2600), R(700, 1500), 0.13 * (1 - 0.7 * u) * R(0.3, 1), R(-0.7, 0.7), 0.6); } }
    /* face to face: drips, one long breath in and out of it, both hearts; the jaw; then not even that */
    for (const [t, p, g] of [[0.08, -0.4, 0.09], [0.34, 0.3, 0.07], [0.72, -0.2, 0.08], [1.15, 0.4, 0.05]]) drip(gGut, T.face + t, g, p); noise(T.face + 0.05, { b: I, f: [170, 260], q: 1.8, a: 0.3, d: 0.1, g: 0.11, r: 0.2 }); noise(T.face + 0.48, { b: I, f: [420, 190], q: 1.3, a: 0.08, d: 0.42, g: 0.13, r: 0.2 }); catches(T.face + 0.2, 0.06);
    { const d = X - 0.27 - T.gape; creak(T.gape, d, 8, 30, [220, 370, 690], { b: I, g: 0.13, a: 0.1, h: d - 0.14, hg: 2.2, r: 0.2 }); squelch(gGut, T.gape + 0.05, d - 0.05, 14, 0.15, 480, 2); noise(T.gape, { b: I, f: [240, 1100], q: 2.4, a: d - 0.03, d: 0.04, g: 0.3 }); breath(T.gape + 0.12, 0.13, 0.12, 1); }
    { const e = G(0, I.dry), l = F('lowpass', 260, 0.8, e); e.connect(G(0.4, I.send)); pts(e.gain, [[T.shut, 0], [T.pass, 0.035], [T.rise + 0.6, 0.11], [T.face, 0.02], [T.gape, 0.03], [X - 0.26, 0.2], [X, 0.12], [T.under, 0.16], [T.hand, 0.02], [T.gonehand, 0]]); pts(l.frequency, [[T.shut, 200], [T.face, 260], [X, 1000], [T.under, 500]]); for (const f of [49, 49.4, 73.4, 77.8, 98.6, 146.8, 155.6]) { const o = c.createOscillator(); o.type = 'sawtooth'; pts(o.frequency, [[T.gape, f], [X, f * 1.05]]); o.connect(G(0.26, l)); o.start(T.shut); o.stop(T.gonehand); } }
    /* the strike */
    noise(X, { b: I, w: 'lowpass', f: [7000, 700], q: 0.5, a: 0.001, d: 0.11, g: 2.1, r: 0.6 }); noise(X + 0.004, { b: I, w: 'lowpass', f: [2600, 170], q: 0.7, a: 0.002, h: 0.09, d: 0.42, g: 2.1, r: 0.9 }); thump(I, X, [126, 40, 28], 0.8, 1.5, 0.3); tone(X, { b: I, f: [240, 84, 56], a: 0.002, d: 0.45, g: 0.7, dr: 1 }); growl(X, 0.6, [84, 124, 66], [[330, 720, 1.6], [820, 1500, 1.1], [2100, 2900, 0.5]], { b: I, g: 0.75, a: 0.01, r: 0.35, air: 0.6 }); slosh(X + 0.05, 0.8, 0.3); cry(X + 0.13, 0.42, [420, 720, 500], 0.42, HIN);
    /* the fight: blows with holes between them */
    for (const [t, g, p] of [[0.12, 0.62, -0.5], [0.38, 0.45, 0.5], [0.78, 0.7, 0.2], [0.98, 0.45, -0.6], [1.42, 0.4, 0.6], [1.6, 0.75, -0.2], [1.86, 0.5, 0.5], [2.08, 0.66, 0], [2.24, 0.6, -0.4]]) { slosh(T.fight + t, g * 1.35, p); thump(I, T.fight + t, [R(95, 130), 44], 0.22, 0.95 * g); squelch(gGut, T.fight + t + 0.03, 0.18, 7, 0.24 * g, 520, 0.8); noise(T.fight + t - 0.09, { b: I, f: [500, 1500], q: 1.6, a: 0.08, d: 0.03, g: 0.3 * g, p }); }
    growl(T.fight + 0.3, 0.62, [62, 92, 54], [[280, 560, 1.6], [760, 1300, 0.9]], { b: I, g: 0.42, r: 0.3, air: 0.4 }); growl(T.fight + 1.5, 0.95, [54, 104, 47], [[240, 640, 1.7], [700, 1400, 1]], { b: I, g: 0.52, r: 0.3, air: 0.4 }, 22); breath(T.fight + 0.62, 0.13, 0.36, 1); cough(T.fight + 1.1, 0.3); breath(T.fight + 1.22, 0.17, 0.42, 1); cry(T.fight + 1.66, 0.2, [430, 600, 480], 0.24, HIN); breath(T.under - 0.2, 0.16, 0.45, 1);
    /* under; then only her hand above it; then not */
    noise(T.under, { b: I, w: 'lowpass', f: [2600, 260], q: 0.6, a: 0.01, d: 0.5, g: 0.9, r: 0.8 }); thump(I, T.under, [100, 34], 0.55, 0.7, 0.4); fizz(T.under + 0.05, 0.8, 40, 0.2); growl(T.under + 0.1, 0.7, [48, 58, 36], [[150, 260, 1.8], [360, 480, 0.8]], { b: I, g: 0.5, r: 0.3, air: 0.1 }, 14);
    fizz(T.hand + 0.1, 0.5, 9, 0.08, 220, 600); fizz(T.hand + 0.8, 0.45, 7, 0.065, 220, 560); fizz(T.hand + 1.3, 0.3, 4, 0.07, 240, 560); slosh(T.hand + 0.15, 0.06, 0.3); slosh(T.hand + 0.95, 0.04, -0.4); drip(gGut, T.hand + 0.62, 0.06, -0.5); drip(gGut, T.hand + 1.45, 0.05, 0.5);
    { const Q = T.gonehand; tone(Q - 0.03, { b: I, f: [70, 46], a: 0.05, d: 0.3, g: 0.2, dr: 1 }); grain(gGut, Q, 0.16, 190, 430, 0.13); slosh(Q + 0.02, 0.07, 0.1, 0.7); for (const [t, f, g] of [[0.16, 300, 0.08], [0.23, 360, 0.065], [0.31, 330, 0.055], [0.45, 420, 0.04], [0.6, 390, 0.028]]) bubble(gGut, Q + t, f, g, 0.1); }

    /* after: the night as if nothing had happened, then its name */
    creak(T.after + 0.25, 0.9, 9, 5, [210, 350], { g: 0.028, r: 0.6 }); squelch(gOut, T.after + 0.5, 0.6, 7, 0.045, 420); drip(gOut, T.after + 0.85, 0.06, 0.3);
    const N = T.title; tone(N, { f: [58, 55, 55], a: 0.02, d: 2.3, g: 0.2, dr: 1 }); for (const [r, g, d, a] of [[2, 0.2, 2.35, 0.03], [2.008, 0.12, 2.3, 0.2], [3, 0.075, 2.1, 0.25], [4.76, 0.06, 1.5, 0.006], [5.42, 0.035, 1.1, 0.005], [8.1, 0.02, 0.7, 0.004]]) tone(N, { f: 55 * r, a, d: Math.min(d, LEN - N - a - 0.06), g, r: 0.8 });
    noise(N, { f: [420, 200], q: 1, a: 0.003, d: 0.16, g: 0.2, r: 0.6 }); { const e = strip({ g: 0.05, a: 0.5, h: 0.5, d: 1.4, r: 0.6 }, N), l = F('lowpass', 520, 1, e); for (const f of [82.5, 110.4, 165]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(l); o.start(N); o.stop(LEN - 0.02); } }
  }

  function schedule() { todo.sort((a, b) => a[0] - b[0]); let i = 0; const upto = (t) => { while (i < todo.length && todo[i][0] < t) todo[i++][1](); }; if (!c.suspend) return upto(99);
    const cc = c, W = 0.5; upto(W + 0.1); for (let t = W; t < LEN; t += W) if (todo.some((e) => e[0] >= t + 0.1 && e[0] < t + W + 0.1)) c.suspend(t).then(() => { upto(t + W + 0.1); cc.resume(); }); }

  /* look-ahead limiter over the finished buffer: never above -1 dBFS, ends at zero */
  function limit(b) { const L = b.getChannelData(0), Rr = b.getChannelData(1), n = L.length, H = 64, m = Math.ceil(n / H), pk = new Float32Array(m + 8), CE = 0.86, K = 0.55;
    for (let j = 0; j < m; j++) { let p = 0; for (let i = j * H, e = Math.min(n, i + H); i < e; i++) { const a = Math.abs(L[i]), d = Math.abs(Rr[i]); if (a > p) p = a; if (d > p) p = d; } pk[j] = p > K ? (K + (CE - K) * (1 - Math.exp(-(p - K) / (CE - K)))) / p : 1; }
    const w = new Float32Array(m + 1); let r = 1; for (let j = 0; j < m; j++) { let g = 1; for (let k = -1; k < 5; k++) { const v = pk[j + k]; if (v > 0 && v < g) g = v; } r = g < r ? g : r + (g - r) * 0.035; w[j] = r; } w[m] = w[m - 1];
    const fo = Math.floor(0.12 * SR); for (let i = 0; i < n; i++) { const j = (i / H) | 0, u = (i - j * H) / H, g = (w[j] + (w[j + 1] - w[j]) * u) * Math.min(1, i / 400, (n - 1 - i) / fo); L[i] = Math.max(-0.89, Math.min(0.89, L[i] * g)); Rr[i] = Math.max(-0.89, Math.min(0.89, Rr[i] * g)); } }

  let made = null, buf = null, ms = 0;
  function build() { return made || (made = (async () => { const t0 = performance.now(); seed = 1;
    c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, LEN * SR, SR);
    white = c.createBuffer(1, SR * 4, SR); { const d = white.getChannelData(0); let s = Math.floor(hash(26) * 2147483646) + 1; for (let i = 0; i < d.length; i++) { s = (s * 48271) % 2147483647; d[i] = s / 1073741823.5 - 1; } }
    const master = F('highpass', 24, 0.6, F('lowpass', 7500, 0.5, G(0.62, c.destination)));
    OUT = room(impulse(2.1, 0.34, 0.03, [[0.21, 0.5, -0.6, 0.09], [0.37, 0.38, 0.7, 0.12], [0.62, 0.22, -0.3, 0.16], [0.95, 0.12, 0.4, 0.2]]), 1.1, master); GUT = room(impulse(2.4, 0.2, 0.008), 1, master);
    HER = { dry: G(1, OUT.dry), send: G(1, OUT.send) }; HIN = { lp: F('lowpass', 5200, 0.5, GUT.gate), send: G(1, GUT.send) }; HIN.dry = G(1, HIN.lp);
    for (const p of [HER.dry, HER.send]) pts(p.gain, [[T.snap - 0.02, 1], [T.snap, 0]]);
    pts(HIN.lp.frequency, [[T.shove, 5200], [T.shove + 0.3, 3600, 1], [T.splash + 0.02, 5200, 1], [T.splash + 0.16, 420, 1], [T.air - 0.02, 420, 1], [T.air + 0.03, 6500, 1], [T.under - 0.02, 6500, 1], [T.under + 0.1, 400, 1]]);
    pts(OUT.gate.gain, [[T.snap - 0.085, 1], [T.snap - 0.05, 0.03], [T.snap - 0.012, 0.03], [T.snap - 0.002, 1.25], [T.hush, 1], [T.hush + 0.45, 0.4], [T.dive - 0.1, 0.4], [T.dive + 0.2, 0], [T.after - 0.05, 0], [T.after + 0.1, 1]]);   // the world holds its breath before the hit and after it
    { const c2 = T.clench[2], d = T.drop, x = T.strike, B = T.black; pts(GUT.gate.gain, [[T.dive - 0.08, 0], [T.dive, 1], [c2 - 0.27, 1], [c2 - 0.17, 0.05], [c2 - 0.01, 0.05], [c2 - 0.001, 1.08], [T.swallow + 0.4, 1], [d - 0.17, 1], [d - 0.1, 0.04], [d - 0.008, 0.04], [d, 1], [x - 0.28, 1], [x - 0.2, 0.03], [x - 0.008, 0.03], [x - 0.001, 1.25], [T.fight, 1], [B - 0.06, 1], [B, 0]]); }   // three times everything stops, just before the worst of it
    pts(GUT.tone.frequency, [[T.dive, 6500], [T.gul - 0.1, 3400, 1], [T.caught, 2400, 1], [T.squeeze, 2600, 1], [T.shove + 0.3, 1300, 1], [T.climb, 2800, 1], [T.crush, 2600, 1], [T.clench[2], 2200, 1], [T.swallow + 0.3, 1200, 1], [T.ring, 2200, 1], [T.drop, 3000, 1], [T.splash - 0.02, 5600, 1], [T.splash + 0.08, 4500, 1], [T.splash + 0.26, 400, 1], [T.air - 0.05, 380, 1], [T.air + 0.02, 7500, 1], [T.shut + 0.5, 6500, 1], [T.shut + 0.75, 2600, 1], [T.rise + 0.3, 5000, 1], [T.under, 7500, 1], [T.under + 0.16, 360, 1], [T.hand, 420, 1], [T.hand + 0.2, 1500, 1], [T.gonehand, 1300, 1], [T.gonehand + 0.3, 600, 1]]);
    pts(GUT.rv.gain, [[T.gul, 0.5], [T.caught, 0.4], [T.drop, 0.5], [T.splash, 1.1], [T.splash + 0.3, 0.5], [T.air - 0.02, 0.5], [T.air + 0.05, 1.7], [T.shut + 0.54, 1.7], [T.shut + 0.68, 0.12], [T.strike - 0.05, 0.15], [T.strike, 0.9], [T.fight + 0.15, 0.4], [T.under - 0.05, 0.4], [T.under, 0.7], [T.hand, 0.35]]);
    todo = []; gOut = lane(); gGut = lane(); score(); schedule(); for (const [l, b, r, t0, t1] of [[gOut, OUT, 0.28, 0, T.dive + 0.2], [gOut, OUT, 0.28, T.after, LEN], [gGut, GUT, 0.3, T.dive - 0.1, T.black + 0.03]]) { const s = c.createBufferSource(); s.buffer = l.b; const g = G(2.6); s.connect(g); g.connect(b.dry); g.connect(G(r, b.send)); s.start(t0, t0, t1 - t0); }
    const t1 = performance.now(), b = await c.startRendering(), t2 = performance.now(); limit(b); ms = performance.now() - t0; api.stats = { ms, setup: t1 - t0, render: t2 - t1, limit: performance.now() - t2 };
    c = white = OUT = GUT = HER = HIN = gOut = gGut = null; return buf = b; })().catch((e) => { made = null; throw e; })); }

  /* playback: one source node, kept within 60 ms of the film */
  let ac = null, out = null, node = null, muted = false, at0 = 0, pos0 = 0, rt = 1, last = -9;
  const heard = () => pos0 + (ac.currentTime - at0) * rt, lag = () => Math.min(0.25, ac.outputLatency || ac.baseLatency || 0);
  function halt(f = 0.02) { if (!node) return; const { s, g } = node, t = ac.currentTime; node = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); s.stop(t + f * 2); s.onended = () => g.disconnect(); }
  function play(pos, rate) { halt(); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buf; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); s.connect(g); g.connect(out); s.start(t, pos); node = { s, g }; at0 = t; pos0 = pos; rt = rate; last = t; }
  function sync(t, playing, rate = 1) { if (!ac || !buf || ac.state !== 'running') return; if (!playing || muted || !(rate > 0.05) || t >= LEN - 0.03) return halt();
    const want = t + lag() * rate; if (!node || rate !== rt) return want < LEN ? play(Math.max(0, want), rate) : undefined;
    const off = Math.abs(heard() - want); if (off > 0.06 && (off > 0.3 || ac.currentTime - last > 0.4)) want < LEN ? play(Math.max(0, want), rate) : halt(); }   // (small slips mended at most every 0.4 s: slow frames must not stutter it)
  function unlock() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); out = ac.createGain(); out.connect(ac.destination); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); }); } if (ac.state !== 'running') ac.resume(); return build(); }
  function mute(m) { muted = !!m; if (muted && ac) halt(0.04); return muted; }
  const api = { build, sync, mute, unlock, stats: null, get ready() { return !!buf; }, get muted() { return muted; }, get buffer() { return buf; }, get pos() { return node ? heard() - lag() * rt : null; } };
  return api;
})();
