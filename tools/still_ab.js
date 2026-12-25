#!/usr/bin/env node
/* Before / after stills at the same scene times, pixel for pixel (round 11, session "perf11"). Each page's clock is frozen (performance.now
   returns one fixed value, so the operator sway, flicker and ambience are the same in both), its own loop is stopped, and each still is a
   seek to t (window.__st.stepTo, the director's lens, the UI hidden). Prints per t the share of pixels that differ and the largest step,
   and writes A | B | |A-B| x4 strips to --out for the times that differ.
   usage: node tools/still_ab.js --a before.html --b after.html [--models ps1] [--quality high|low] [--out DIR] [--w 480 --h 300] [--lsa k=v,.. --lsb k=v,..] t1 t2 ... */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { a: null, b: 'snaptrap.html', models: null, quality: null, out: null, w: '480', h: '300' }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const shots = {};
  for (const which of ['a', 'b']) {
    const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    const lsk = opt['ls' + which]; if (lsk) await p.addInitScript((kv) => { try { for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } } catch (e) {} }, lsk);   // (--lsa / --lsb key=value[,key=value]: localStorage for page a / b only)
    if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18, acid18; both pages)
    for (const [k, ls] of [['models', 'snaptrap-models'], ['quality', 'snaptrap-quality']]) if (opt[k]) await p.addInitScript(([m, l]) => { try { localStorage.setItem(l, m); } catch (e) {} }, [opt[k], ls]);
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
      const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
    const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await p.goto('file://' + path.resolve(opt[which]), { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
    await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
    shots[which] = [];
    // (round 21, ev19: always arrived at from the same place, 0.5 s: the first still used to carry what the page had been doing before it, and each later one the still before it. tools/seek_order.js)
    // every time is visited once first: the feelers' and props' references are worked out on the first visit, which draws them a little differently that once
    for (const t of ts) await p.evaluate((t) => { window.__freeze(1e6); window.__st.stepTo(t); }, t + (which === 'b' ? +(opt.shiftb || 0) : 0));
    for (const t of ts) { await p.evaluate((t) => { window.__freeze(1e6); window.__st.stepTo(0.5); window.__st.stepTo(t); window.__st.stepTo(t); }, t + (which === 'b' ? +(opt.shiftb || 0) : 0));   // (--shiftb X: page B is seeked X seconds later, to check an inserted beat shifts everything after it and changes nothing else)
      shots[which].push(await p.locator('canvas').first().screenshot()); }
    if (errs.length) console.log(which + ' page errors: ' + errs.join(' | '));
    await p.close();
  }
  // compare in a page (PNG decode via canvas)
  const p = await b.newPage(); if (opt.out) fs.mkdirSync(opt.out, { recursive: true });
  for (let i = 0; i < ts.length; i++) {
    const r = await p.evaluate(async ([A, B, mk]) => { const load = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u; });
      const ia = await load(A), ib = await load(B), w = ia.width, h = ia.height, c = document.createElement('canvas'); c.width = w * 3; c.height = h; const g = c.getContext('2d');
      g.drawImage(ia, 0, 0); g.drawImage(ib, w, 0); const da = g.getImageData(0, 0, w, h), db = g.getImageData(w, 0, w, h), dd = g.createImageData(w, h); let n = 0, m = 0;
      for (let j = 0; j < da.data.length; j += 4) { let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(da.data[j + k] - db.data[j + k])); if (d > 2) n++; if (d > m) m = d; for (let k = 0; k < 3; k++) dd.data[j + k] = Math.min(255, 4 * Math.abs(da.data[j + k] - db.data[j + k])); dd.data[j + 3] = 255; }
      g.putImageData(dd, 2 * w, 0); return { frac: n / (w * h), max: m, png: mk && n ? c.toDataURL().split(',')[1] : null }; }, [shots.a[i].toString('base64'), shots.b[i].toString('base64'), !!opt.out]);
    console.log(`t=${String(ts[i]).padEnd(6)} pixels differing (> 2/255): ${(100 * r.frac).toFixed(3)}%  max step ${r.max}`);
    if (r.png) fs.writeFileSync(path.join(opt.out, `ab_${ts[i]}.png`), Buffer.from(r.png, 'base64'));
  }
  await b.close();
})();
