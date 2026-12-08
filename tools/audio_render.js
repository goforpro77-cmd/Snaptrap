#!/usr/bin/env node
/* Round 15 (pol15a): render the film's sound offline to WAV, per gut-sound option (03 GUTSND), with a peak/RMS report.
   1. Records a play-through: the page runs with drawing off, frames driven by hand at 60 Hz real time (__st.tick) from scene time --from
      to --to, logging every AU.update's parameters and every scene cue (AU.rec).
   2. Renders that recording offline (OfflineAudioContext, 03 auRenderOffline) once per option, exactly as the live loop would have played it.
   usage: node tools/audio_render.js [--html snaptrap.html] [--models ps1] [--from 19] [--to 70] [--modes full,classic,dread,heavy,synth]
          [--out docs/audio/r15] [--sr 44100] [--tag ""] [--win 1] [--mute sfx|amb]
   Writes <out>/<tag>gut_<mode>.wav and <out>/<tag>report.json (per option: peak and RMS dBFS, samples at full scale, and per-window rows
   [real s, scene s, peak, rms]); prints a summary. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, from: '19', to: '70', modes: 'full,classic,dread,heavy,synth', out: 'docs/audio/r15', sr: '44100', tag: '', win: '1' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on('pageerror', (e) => { errs.push(String(e)); console.log('pageerror ' + e); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 240000 }); await p.waitForTimeout(500);
  const from = +opt.from, to = +opt.to;
  await p.evaluate((from) => { const s = window.__st; s.start('play'); s.S.hand = 0; s.S.sound = true; s.dbg.renderer.render = () => {}; s.setT(from); s.manual(true); s.audio.AU.rec = []; window.__recMap = []; s.play(true); }, from);
  const t0 = Date.now();
  for (;;) { const r = await p.evaluate((to) => { const s = window.__st; for (let i = 0; i < 120 && s.t < to; i++) { s.tick(1000 / 60); window.__recMap.push([s.audio.AU.rec.length, s.t]); } return s.t; }, to);
    if (r >= to) break; if (Date.now() - t0 > 3.6e6) throw new Error('capture too slow'); }
  const nRec = await p.evaluate(() => { const s = window.__st; s.play(false); const R = s.audio.AU.rec; s.audio.AU.rec = null; window.__rec = R; return R.length; });
  console.log(`recorded ${nRec} entries (${from}..${to} s scene) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  fs.mkdirSync(opt.out, { recursive: true });
  const map = await p.evaluate(() => { const us = window.__rec.filter((e) => e.k === 'u'), r0 = us[0].rt; return us.filter((_, i) => i % 6 === 0).map((e) => [+(e.rt - r0).toFixed(3), +(e.p.gt || 0).toFixed(3)]); });
  const anchors = await p.evaluate(() => { const T = window.__st.dbg.T; return Object.entries(T).filter(([k, v]) => v > 19 && v < 75).map(([k, v]) => [+v.toFixed(2), k.slice(2)]); });
  const report = { html: opt.html, models: opt.models || 'detailed', from, to, sr: +opt.sr, anchors, map, modes: {} };
  for (const mode of opt.modes.split(',')) {
    const t1 = Date.now();
    const r = await p.evaluate(async ({ mode, sr, win, mute }) => { const s = window.__st.audio, buf = await s.auRenderOffline(window.__rec, { mode, sr, mute });
      const st = s.auStats(buf, win), us = window.__rec.filter((e) => e.k === 'u');   // scene time of each window's start: the frame nearest its real time
      let j = 0; for (const row of st.rows) { while (j + 1 < us.length && us[j + 1].rt <= row[0]) j++; row.splice(1, 0, +(us[j].p.gt || 0).toFixed(2)); }
      return { st, wav: s.auWav(buf), dur: buf.duration }; }, { mode, sr: +opt.sr, win: +opt.win, mute: opt.mute ? opt.mute.split(',') : [] });
    const f = path.join(opt.out, `${opt.tag}gut_${mode}.wav`); fs.writeFileSync(f, Buffer.from(r.wav, 'base64'));
    report.modes[mode] = { file: f, duration: +r.dur.toFixed(2), peak_dBFS: r.st.peak, rms_dBFS: r.st.rms, samples_at_full_scale: r.st.clipped, windows: r.st.rows };
    const loud = r.st.rows.reduce((m, x) => x[2] > m[2] ? x : m, r.st.rows[0]);
    console.log(`${mode.padEnd(8)} ${f}  ${r.dur.toFixed(1)} s  peak ${r.st.peak} dBFS  rms ${r.st.rms} dBFS  full-scale samples ${r.st.clipped}  loudest window ${loud[1]} s scene (${loud[2]} dB)  [${((Date.now() - t1) / 1000).toFixed(0)} s]`);
  }
  fs.writeFileSync(path.join(opt.out, `${opt.tag}report.json`), JSON.stringify(report, null, 0).replace(/\],\[/g, '],\n['));
  if (errs.length) console.log('PAGE ERRORS: ' + errs.length);
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
