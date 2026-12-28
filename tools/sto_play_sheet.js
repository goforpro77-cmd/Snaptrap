#!/usr/bin/env node
/* (sto19 r20) stills arrived at by PLAYING (steps of 1/30 s from --from), not by seeking: for what is stateful and low-passed (the clench's hold).
   Writes A | B per time, both pages played the same way.
   usage: node tools/sto_play_sheet.js --a a.html --b b.html|none [--models ps1] [--lsa k=v,..] [--lsb k=v,..] [--from 121.5] [--w 640 --h 400] --out DIR t1 t2 .. */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { a: null, b: 'snaptrap.html', models: null, from: '121.5', w: '640', h: '400', out: 'sheet' }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
ts.sort((x, y) => x - y);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const shots = {}; fs.mkdirSync(opt.out, { recursive: true });
  for (const which of (opt.b === 'none' ? ['a'] : ['a', 'b'])) {
    const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    const lsk = opt['ls' + which]; if (lsk) await p.addInitScript((kv) => { try { for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } } catch (e) {} }, lsk);
    if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
      const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
    await p.goto('file://' + path.resolve(opt[which]), { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
    await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
    await p.evaluate((f) => { window.__freeze(1e6); window.__st.stepTo(0.5); window.__st.stepTo(f); window.__pt = f; }, +opt.from);
    shots[which] = [];
    for (const t of ts) { p.setDefaultTimeout(900000); await p.evaluate((t) => { let c = window.__pt; while (c < t - 1e-6) { c = Math.min(t, c + 1 / 30); window.__st.stepTo(c); } window.__pt = c; }, t);
      shots[which].push(await p.locator('canvas').first().screenshot({ timeout: 600000 })); }
    await p.close(); }
  ts.forEach((t, i) => { fs.writeFileSync(path.join(opt.out, `a_${t}.png`), shots.a[i]); if (shots.b) fs.writeFileSync(path.join(opt.out, `b_${t}.png`), shots.b[i]); });
  await b.close(); console.log('wrote', ts.length * 2, 'stills to', opt.out);
})();
