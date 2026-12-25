/* open21: a strip of stills from ONE stepped play-through (so ropes, springs and eased lenses have their history).
   usage: node tools/open_strip.js html models out.png cols "cam js or ''" t1 t2 ...   (times ascending; play starts 0.6 s before t1, 1/40 s steps)
   cam js runs each step with D, st, her, head, V, cam(P, L): e.g. "cam(head.clone().addScaledVector(D.side,-1.5).setY(0.9), head)"; '' = the film's own lens.
   toggles: env SNAPTRAP_LS=key=value,...   tile size: env TILE=640x360 */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path'), fs = require('fs');
const [html, models, out, cols, camjs, ...ts] = process.argv.slice(2); const [TW, TH] = (process.env.TILE || '640x360').split('x').map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: TW, height: TH } }); p.setDefaultTimeout(240000);
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, ls]) => { localStorage.setItem('snaptrap-models', m); for (const kv of (ls || '').split(',')) { const [k, v] = kv.split('='); if (k) localStorage.setItem(k, v); } }, [models, process.env.SNAPTRAP_LS || '']);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  p.on('pageerror', (e) => console.log('pageerror ' + e)); p.on('console', (m) => { if (m.type() === 'log') console.log('log: ' + m.text()); });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); document.body.classList.add('clean', 'nohud'); });
  await p.addStyleTag({ content: '#ui,#hud,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  const shots = []; let cur = +ts[0] - 0.6;
  for (const tt of ts) {
    cur = await p.evaluate(([t, cur, v]) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3; window.__c0 = window.__c0 || st.S.cam;
      const one = (u) => { st.S.cam = window.__c0; st.stepTo(u); if (v) { const her = D.R.pelvis.getWorldPosition(new V()), head = D.R.head.getWorldPosition(new V());
        (0, eval)('(function(D,st,her,head,V,cam){' + v + '})')(D, st, her, head, V, (P, L) => st.camAt(P.toArray(), L.toArray())); st.stepTo(u); } };
      for (let u = cur; u < t - 1e-6; u += 1 / 40) one(u); one(t); return t + 1 / 40; }, [+tt, cur, camjs]);
    shots.push([tt, (await p.locator('canvas').first().screenshot()).toString('base64')]); }
  const pg = await b.newPage(); const url = await pg.evaluate(async ([S, C, TW, TH]) => { const ims = await Promise.all(S.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u[1]; })));
    const c = document.createElement('canvas'); c.width = TW * C; c.height = TH * Math.ceil(ims.length / C); const g = c.getContext('2d'); g.font = '16px monospace';
    ims.forEach((im, i) => { const x = (i % C) * TW, y = Math.floor(i / C) * TH; g.drawImage(im, x, y, TW, TH); g.fillStyle = '#000'; g.fillRect(x, y, 70, 20); g.fillStyle = '#fff'; g.fillText((+S[i][0]).toFixed(2), x + 4, y + 15); }); return c.toDataURL('image/jpeg', 0.9); }, [shots, +cols, TW, TH]);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
