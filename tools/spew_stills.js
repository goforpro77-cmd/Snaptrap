#!/usr/bin/env node
/* Stills through the film's own lens at given scene times (round 21, spew21): a seek per time (window.__st.stepTo), the UI hidden.
   usage: node tools/spew_stills.js --html snaptrap.html --out DIR [--models ps1|detailed] [--size 960x540] [--ls k=v,k=v] [--eval "js"] t1 t2 ...
   --eval: a snippet run in the page after each seek; what it returns is printed (e.g. "window.__spew21 && window.__spew21.dbg()"). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'spew_stills', models: 'detailed', size: '960x540', ls: null, eval: null }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
(async () => {
  const [W, H] = opt.size.split('x').map(Number); fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(([m, kv]) => { try { localStorage.setItem('snaptrap-models', m); if (kv) for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } } catch (e) {} }, [opt.models, opt.ls]);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 600)));
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 300000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
  for (const t of ts) { await p.evaluate((t) => { window.__freeze(1e6); window.__st.stepTo(t); window.__st.stepTo(t); }, t);
    const f = path.join(opt.out, `${opt.models}_${t.toFixed(2)}.png`); fs.writeFileSync(f, await p.locator('canvas').first().screenshot());
    if (opt.eval) console.log(t.toFixed(2), JSON.stringify(await p.evaluate(opt.eval))); }
  await b.close(); console.log(`${ts.length} stills -> ${opt.out}`); if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 8).join('\n')); process.exitCode = 2; }
})();
