#!/usr/bin/env node
/* Round 20 (snd20): what the sound costs to compute. Records one stretch of the film (AU.rec), then renders it offline several times and
   reports the best time as a share of real time, whole and with the cues taken out (the beds, the textures and the fixed graph alone).
   One audio thread on this machine; a phone's is several times slower, so read the ratio between configurations, not the absolute.
   usage: node tools/audio_cost.js [--html snaptrap.html] [--models ps1] [--from 100] [--to 126] [--n 3] --cfg "name:k=v,k=v;name2:k=v" */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: 'ps1', from: '100', to: '126', n: '3', cfg: 'default:' }; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => { for (const c of opt.cfg.split(';')) { const [name, kvs] = c.split(':'), ls = { 'snaptrap-models': opt.models }; for (const kv of (kvs || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); ls[k] = v; }
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {}
      window.__src = 0; for (const nm of ['createOscillator', 'createBufferSource', 'createBiquadFilter', 'createGain', 'createStereoPanner', 'createWaveShaper']) { const f = BaseAudioContext.prototype[nm]; BaseAudioContext.prototype[nm] = function () { window.__src++; return f.apply(this, arguments); }; } }, ls);
    await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 240000 }); await p.waitForTimeout(500);
    const r = await p.evaluate(async ({ from, to, n }) => { const s = window.__st; s.start('play'); s.S.hand = 0; s.S.sound = true; s.dbg.renderer.render = () => {}; s.setT(from); s.manual(true); s.audio.AU.rec = []; s.play(true); while (s.t < to) s.tick(1000 / 60); s.play(false); const rec = s.audio.AU.rec; s.audio.AU.rec = null;
      const time = async (rc) => { let best = 1e9, dur = 0, nodes = 0; for (let i = 0; i < n; i++) { window.__src = 0; const t0 = performance.now(), buf = await s.audio.auRenderOffline(rc, { sr: 44100 }); best = Math.min(best, performance.now() - t0); dur = buf.duration; nodes = window.__src; } return [best / 1000, dur, nodes]; };
      return { all: await time(rec), beds: await time(rec.filter((e) => e.k !== 'c')), cues: rec.filter((e) => e.k === 'c').length }; }, { from: +opt.from, to: +opt.to, n: +opt.n });
    const f = (x) => `${(100 * x[0] / x[1]).toFixed(1)}% of real time (${x[0].toFixed(2)} s for ${x[1].toFixed(1)} s), ${Math.round(x[2] / x[1])} nodes made / s`;
    console.log(`${name.padEnd(8)} whole: ${f(r.all)} | no cues: ${f(r.beds)} | ${r.cues} cues`); await b.close(); } })().catch((e) => { console.error(e); process.exit(3); });
