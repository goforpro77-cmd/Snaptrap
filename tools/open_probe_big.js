/* usage: node probe.js html models out.png t "js to run after stepTo (has D=dbg)" ... ; renders one tile per js variant */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const path = require('path'), fs = require('fs');
const [html, models, out, t, ...vars] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: '/home/user/Snaptrap/tools/vendor/three-r128.min.js', contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript((m) => { localStorage.setItem('snaptrap-models', m); }, models);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  p.on('pageerror', (e) => console.log('pageerror ' + e)); p.on('console', (m) => { if (m.type() === 'log') console.log('log: ' + m.text()); });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; window.__freeze(1e6); document.body.classList.add('clean', 'nohud'); });
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  const shots = [];
  for (const v0 of vars) { const [tt, v] = v0.includes('|') ? v0.split('|') : [t, v0];
    await p.evaluate(([t, v]) => { const st = window.__st, D = st.dbg, V = D.THREE.Vector3; window.__c0 = window.__c0 || st.S.cam; st.S.cam = window.__c0; st.stepTo(+t);
      const pit = (a, s, y) => D.PIT.clone().addScaledVector(D.away, a).addScaledVector(D.side, s).setY(y), her = D.R.pelvis.getWorldPosition(new V()), head = D.R.head.getWorldPosition(new V());
      if (v) (0, eval)('(function(D,st,pit,her,head,V,cam){' + v + '})')(D, st, pit, her, head, V, (P, L) => st.camAt(P.toArray(), L.toArray())); const W = +(window.__warm || 0); for (let u = +t - W; u < +t - 1e-6; u += 1 / 40) st.stepTo(u); st.stepTo(+t); if (!W) st.stepTo(+t); }, [tt, v]);
    shots.push((await p.locator('canvas').first().screenshot()).toString('base64')); }
  const pg = await b.newPage(); const url = await pg.evaluate(async (S) => { const ims = await Promise.all(S.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u; })));
    const c = document.createElement('canvas'); const C = Math.min(2, ims.length); c.width = 960 * C; c.height = 540 * Math.ceil(ims.length / C); const g = c.getContext('2d'); ims.forEach((im, i) => g.drawImage(im, (i % C) * 960, Math.floor(i / C) * 540, 960, 540)); return c.toDataURL('image/png'); }, shots);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
