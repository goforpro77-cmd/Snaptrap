/* open22: a strip of stills of an escape ending from ONE real play-through (window.__st.tick at 60 fps, the escape triggered on the first
   frame at or after escT, as bone_turn --escape does), with each still's mean luma printed.
   usage: node tools/esc_strip.js html models out.jpg cols escT a1 a2 ...     a = film seconds after escT (a negative one is before the escape)
          or fN: the N-th played frame after the escape's own (f0 = the frame of the escape): for the flash check
   toggles: env SNAPTRAP_LS=key=value,...   tile size: env TILE=640x360 */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path'), fs = require('fs');
const [html, models, out, cols, escT, ...as] = process.argv.slice(2); const [TW, TH] = (process.env.TILE || '640x360').split('x').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: TW, height: TH } }); p.setDefaultTimeout(600000);
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, ls]) => { localStorage.setItem('snaptrap-models', m); for (const kv of (ls || '').split(',')) { const [k, v] = kv.split('='); if (k) localStorage.setItem(k, v); } }, [models, process.env.SNAPTRAP_LS || '']);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  p.on('pageerror', (e) => console.log('pageerror ' + e));
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 600000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 600000 }); await p.waitForTimeout(800);
  await p.addStyleTag({ content: '#bar,#knobs,#skip,#qte,#grip,#tq,#toast{display:none!important}' });
  await p.evaluate((e) => { const s = window.__st; window.__rafOff = true; s.start('play'); s.S.hand = 0; s.setT(e - 1); s.manual(true); s.play(true); window.__esc = false; window.__n = 0; }, +escT);
  const shots = [];
  const step = (until, nf) => p.evaluate(([e, until, nf]) => { const s = window.__st; let g = 0;
    while (g++ < 4000) { s.tick(1000 / 60); if (!window.__esc && s.t >= e) { window.__esc = true; s.escapeNow(s.t); s.play(true); window.__n = 0; if (nf !== null) return s.t; continue; } if (window.__esc) window.__n++;
      if (nf !== null ? window.__esc && window.__n >= nf : s.t - e >= until) return s.t; } return s.t; }, [+escT, until, nf]);
  const lum = async (buf) => p.evaluate(async (u) => { const im = new Image(); await new Promise((r) => { im.onload = r; im.src = 'data:image/png;base64,' + u; }); const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 160, 90); const d = g.getImageData(0, 0, 160, 90).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; return s / (d.length / 4) / 255; }, buf);
  for (const a of as) { const fr = /^f\d+$/.test(a) ? +a.slice(1) : null; const tt = await step(fr === null ? +a : null, fr); const sh = (await p.locator('canvas').first().screenshot()).toString('base64'); const L = await lum(sh);
    shots.push([(fr !== null ? a + ' ' : '') + (tt - +escT >= 0 ? '+' : '') + (tt - +escT).toFixed(3), sh]); console.log(`${a}  t=${tt.toFixed(3)}  luma ${L.toFixed(3)}`); }
  const pg = await b.newPage(); const url = await pg.evaluate(async ([S, C, TW, TH]) => { const ims = await Promise.all(S.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u[1]; })));
    const c = document.createElement('canvas'); c.width = TW * C; c.height = TH * Math.ceil(ims.length / C); const g = c.getContext('2d'); g.font = '16px monospace';
    ims.forEach((im, i) => { const x = (i % C) * TW, y = Math.floor(i / C) * TH; g.drawImage(im, x, y, TW, TH); g.fillStyle = '#000'; g.fillRect(x, y, 110, 20); g.fillStyle = '#fff'; g.fillText(S[i][0], x + 4, y + 15); }); return c.toDataURL('image/jpeg', 0.9); }, [shots, +cols, TW, TH]);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
