#!/usr/bin/env node
/* Does the picture at t depend on where the page was before? (round 21, ev19) For each time: a fresh page's FIRST still at t, then, in
   the same page, t again after a round of other times (and back and forward by a little), pixel for pixel; and her pose (every bone's
   world matrix), the lens and the letterbox compared the same way. The clock is NOT frozen unless --freeze 1, so anything easing on the
   wall clock shows too.
   usage: node tools/seek_order.js --html snaptrap.html [--models ps1] [--freeze 0|1] [--wait ms] [--via 0.5: every time arrived at through this one, as still_ab does] [--out DIR] t1 t2 ...
   Exit code 1 if any time differs from itself by more than 0.05% of the pixels. */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', models: null, freeze: '0', wait: '400', out: null, ls: '', via: null }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const cmp = await b.newPage(); let bad = 0; if (o.out) fs.mkdirSync(o.out, { recursive: true });
  for (const t of ts) {
    const p = await b.newPage({ viewport: { width: 480, height: 300 } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    const ls = Object.fromEntries(o.ls.split(',').filter(Boolean).map((kv) => kv.split('='))); if (o.models) ls['snaptrap-models'] = o.models;
    await p.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, ls);
    await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
      const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
    await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); window.__rafOff = true; document.body.classList.add('clean', 'nohud'); document.querySelectorAll('details.panel').forEach((d) => (d.open = false)); });
    await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay{display:none!important}' });
    const grab = async (seq) => { const st = await p.evaluate(({ seq, fz, via }) => { if (fz) window.__freeze(1e6); for (const v of seq) { if (via !== null && v === seq[seq.length - 1]) window.__st.stepTo(+via); window.__st.stepTo(v); }
        const D = window.__st.dbg, m = []; D.char.traverse((q) => { if (q.isBone || q.type === 'Group' || q.type === 'Object3D') m.push(...q.matrixWorld.elements.slice(12, 15)); });
        return { m, cam: [...D.cam.position.toArray(), ...D.cam.quaternion.toArray(), D.cam.fov], lb: document.documentElement.style.getPropertyValue('--lb') }; }, { seq, fz: o.freeze === '1', via: o.via });
      const s0 = await p.locator('canvas').first().screenshot(); return { st, s0 }; };
    if (o.via !== null) await p.evaluate(({ t, via, fz }) => { if (fz) window.__freeze(1e6); window.__st.stepTo(+via); window.__st.stepTo(t); }, { t, via: o.via, fz: o.freeze === '1' });   // (as still_ab: each time visited once first)
    const oth = [t + 7.3, Math.max(0.5, t - 6.1), 60, 3, t + 0.4], R = [['first', await grab([t])]];
    await p.waitForTimeout(+o.wait); R.push(['same again', await grab([t])]);
    R.push(['after others', await grab([...oth, t])]); R.push(['after others x2', await grab([...oth, t, t])]);
    for (let i = 1; i < R.length; i++) { const A = R[0][1], B = R[i][1]; let dm = 0; for (let k = 0; k < A.st.m.length; k++) dm = Math.max(dm, Math.abs(A.st.m[k] - B.st.m[k])); let dc = 0; for (let k = 0; k < 8; k++) dc = Math.max(dc, Math.abs(A.st.cam[k] - B.st.cam[k]));
      const r = await cmp.evaluate(async ([x, y]) => { const load = (u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = 'data:image/png;base64,' + u; }); const ia = await load(x), ib = await load(y), w = ia.width, h = ia.height, c = document.createElement('canvas'); c.width = 2 * w; c.height = h; const g = c.getContext('2d'); g.drawImage(ia, 0, 0); g.drawImage(ib, w, 0);
        const p = g.getImageData(0, 0, w, h).data, q = g.getImageData(w, 0, w, h).data; let n = 0, mx = 0; for (let j = 0; j < p.length; j += 4) { const d = Math.max(Math.abs(p[j] - q[j]), Math.abs(p[j + 1] - q[j + 1]), Math.abs(p[j + 2] - q[j + 2])); if (d > 2) n++; if (d > mx) mx = d; } return { f: n / (w * h), mx, png: n ? c.toDataURL().split(',')[1] : null }; }, [A.s0.toString('base64'), B.s0.toString('base64')]);
      if (r.f > 0.0005) bad++;
      console.log(`t=${t}  first vs ${R[i][0].padEnd(16)} pixels ${(100 * r.f).toFixed(3)}% (max ${r.mx})  her bones ${(dm * 1000).toFixed(2)} mm  lens ${dc.toFixed(5)}  bars ${A.st.lb}/${B.st.lb}`);
      if (o.out && r.png) fs.writeFileSync(path.join(o.out, `so_${t}_${i}.png`), Buffer.from(r.png, 'base64')); }
    await p.close();
  }
  await b.close(); process.exitCode = bad ? 1 : 0;
})();
