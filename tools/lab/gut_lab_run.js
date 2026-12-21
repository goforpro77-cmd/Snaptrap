#!/usr/bin/env node
/* Drive tools/lab/gut_lab.html headless (round 18, lab18).
   usage: node tools/lab/gut_lab_run.js [--shots DIR] [--sheet docs/img/r18/gut_lab_preview.png] [--thick docs/img/r18/gut_lab_thick.png] [--r3 docs/img/r18/gut_lab_r3.png] [--nosliders] [--nosheet] [--w 1280 --h 760]
   Checks: no page / console / shader errors; every tab x camera preset renders (non-blank); every slider and choice changes the picture
   (pixel difference at a fixed t against the film settings); the frame time (update + render, ms per frame, at the film settings);
   shake readout while playing. Writes a preview sheet: each tab at two settings (film, and a contrasting one), side and cross-section. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
// the two user presets (as in the lab's preset buttons)
const SLAM = { type: 'purse', ring: 'throat', squeeze: 0.28, gripSpeed: 0.8, slamSpeed: 4, release: 0.3, hold: 0.9, gap: 30, stiff: 0.35, thick: 1.1, pleats: 14, twist: 0.15, slip: 0.15, struggle: 1.2 };
const WRACK = { wave: 'rolling', squeeze: 0.34, waveSpeed: 1, waveCount: 1, waveWidth: 0.8, stiff: 0.14, thick: 0.06, folds: 8, slip: 0.3, struggle: 1, ringForce: 0.1 };
const a = process.argv.slice(2), opt = { shots: null, sheet: 'docs/img/r18/gut_lab_preview.png', thick: 'docs/img/r18/gut_lab_thick.png', r3: 'docs/img/r18/gut_lab_r3.png', w: 1280, h: 760 };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (['nosliders', 'nosheet', 'nobench'].includes(k)) opt[k] = true; else opt[k] = a[++i]; }
const HTML = path.join(__dirname, 'gut_lab.html'), VENDOR = path.join(__dirname, '../vendor/three-r128.min.js');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
  const ext = [];
  await p.route('**/*', (r) => { const u = r.request().url();
    if (/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js$/.test(u)) return r.fulfill({ path: VENDOR, contentType: 'text/javascript' });
    if (u.startsWith('file://') || u.startsWith('data:')) return r.continue(); ext.push(u); return r.abort(); });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error' || /THREE\.WebGL|shader/i.test(m.text())) errs.push('console: ' + m.text()); });
  await p.goto('file://' + HTML + '?t=2.6', { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
  const shot = async () => (await p.evaluate(() => { window.__lab.render(); return document.getElementById('gl').toDataURL('image/png'); }));
  const pix = async () => p.evaluate(() => { const c = document.getElementById('gl'), o = document.createElement('canvas'); o.width = 160; o.height = Math.round(160 * c.height / c.width); const g = o.getContext('2d'); window.__lab.render(); g.drawImage(c, 0, 0, o.width, o.height); return Array.from(g.getImageData(0, 0, o.width, o.height).data); });
  const diff = (A, B) => { let s = 0, n = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); if (d > 24) n++; s += d; } return { frac: n / (A.length / 4), mean: s / (A.length / 4) }; };
  const T_AT = { sph: 4.0, gul: 4.2, sto: 6.0 }, out = { presets: {}, sliders: {}, bench: {}, shake: {} };
  if (opt.shots) fs.mkdirSync(opt.shots, { recursive: true });
  for (const tab of ['sph', 'gul', 'sto']) {
    await p.evaluate(([tab, t]) => { window.__lab.setTab(tab); window.__lab.film(); window.__lab.setT(t); }, [tab, T_AT[tab]]);
    for (const v of ['side', 'below', 'end', 'section']) { await p.evaluate((v) => window.__lab.setView(v), v); const px = await pix();
      let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) lit++; out.presets[tab + '/' + v] = +(lit / (px.length / 4)).toFixed(3);
      if (opt.shots) { const u = await shot(); fs.writeFileSync(path.join(opt.shots, `${tab}_${v}.png`), Buffer.from(u.split(',')[1], 'base64')); } }
    await p.evaluate(() => window.__lab.setView('side'));
    if (!opt.nosliders) {
      const info = await p.evaluate(() => { const T = window.__lab.TABS[window.__lab.UI.tab]; return { sl: T.sliders.map((s) => [s[0], s[2], s[3]]), ch: T.choices.map((c) => [c.key, c.opts.map((o) => o[0])]) }; });
      const items = [];
      for (const [k, lo, hi] of info.sl) items.push({ k, vals: [lo, hi] });
      for (const [k, opts] of info.ch) items.push({ k, vals: opts.slice(1).concat(opts[0] === undefined ? [] : []), choice: true });
      items.push({ k: 'tail', tail: true });
      // sliders that only act once something else is on (the sprayer sliders need the sprayers on)
      const PRE = { sprayN: { spray: 'on' }, sprayStr: { spray: 'on' }, sprayRate: { spray: 'on' }, sprayAim: { spray: 'on' } };
      for (const it of items) {
        await p.evaluate(([tab, t, pre]) => { window.__lab.film(); if (pre) for (const k in pre) window.__lab.set(k, pre[k]); window.__lab.setT(t); }, [tab, T_AT[tab], PRE[it.k] || null]); const base = await pix(); let best = 0, bestV = null;
        const vals = it.tail ? [false] : it.vals;
        for (const v of vals) {
          if (it.tail) await p.evaluate(() => { document.getElementById('tail').checked = false; document.getElementById('tail').onchange(); });
          else await p.evaluate(([k, v, t]) => { window.__lab.set(k, v); window.__lab.setT(Math.min(t, window.__lab.TABS[window.__lab.UI.tab].loop() - 0.01)); }, [it.k, v, T_AT[tab]]);
          // sliders that act over time (stiffness ripples, slipperiness, grip speed) are also compared over a few moments
          let d = diff(base, await pix()).frac;
          if (d < 0.004) for (const tt of [2.3, 3.1, 5.5, 7.5]) { await p.evaluate(([t]) => window.__lab.setT(Math.min(t, window.__lab.TABS[window.__lab.UI.tab].loop() - 0.01)), [tt]); const B2 = await pix();
            await p.evaluate(([k, t, pre]) => { const L = window.__lab; const keep = JSON.stringify([L.TABS[L.UI.tab].P, L.CH[L.UI.tab]]); window.__lab.film(); if (pre) for (const k in pre) window.__lab.set(k, pre[k]); window.__lab.setT(Math.min(t, L.TABS[L.UI.tab].loop() - 0.01)); window.__keep = keep; }, [it.k, tt, PRE[it.k] || null]);
            const B1 = await pix(); d = Math.max(d, diff(B1, B2).frac);
            await p.evaluate(() => { const L = window.__lab, [P, C] = JSON.parse(window.__keep); Object.assign(L.TABS[L.UI.tab].P, P); Object.assign(L.CH[L.UI.tab], C); });
            if (d >= 0.004) break; }
          if (it.tail) await p.evaluate(() => { document.getElementById('tail').checked = true; document.getElementById('tail').onchange(); });
          if (d > best) { best = d; bestV = v; } }
        out.sliders[tab + '/' + it.k] = { changed: +(best * 100).toFixed(2) + '%', at: bestV };
      }
      await p.evaluate(([t]) => { window.__lab.film(); window.__lab.setT(t); }, [T_AT[tab]]);
    }
    if (!opt.nobench) { out.bench[tab] = await p.evaluate(() => { window.__lab.film(); window.__lab.setView('side'); window.__lab.bench(10, 1 / 60); const r = []; for (let i = 0; i < 3; i++) r.push(window.__lab.bench(60, 1 / 60)); r.sort((a, b) => a - b); return +r[1].toFixed(2); });
      // update-only cost (no GPU): the JS work per frame
      out.bench[tab + '_js'] = await p.evaluate(() => { const L = window.__lab, a = performance.now(); let t = L.UI.t; for (let i = 0; i < 120; i++) { t = (t + 1 / 60) % L.TABS[L.UI.tab].loop(); L.UI.t = t; L.setT(t); } return +((performance.now() - a) / 120).toFixed(2); });
      // the whole loop at 60 Hz (as if playing at x1), at the film settings and at a harsh setting: shake (jitter, mm/frame) and the
      // deepest the drawn wall goes into her (mm, negative = into her)
      const HARSH = { sph: { stiff: 0, squeeze: 0.35, struggle: 2, gripSpeed: 3, twist: 0.8, hold: 0.2 }, gul: { stiff: 0, squeeze: 0.5, struggle: 2, waveSpeed: 2.5, waveWidth: 0.12, thick: 0.02 }, sto: { stiff: 0, churn: 1, struggle: 2, tumble: 1, waveSpeed: 2.5, squeeze: 0.4 } };
      const sweep = async (set, types) => p.evaluate(([set, types]) => { const L = window.__lab, R = {}, SLAM_ = types.find((x) => x && x.slamSpeed), WRACK_ = types.find((x) => x && x.ringForce);
        for (const ty of types) { L.film(); if (ty) for (const k in ty) L.set(k, ty[k]); if (set) for (const k in set) L.set(k, set[k]);
          const Lp = L.TABS[L.UI.tab].loop(), v = []; let mg = 1e9, mgAt = 0, f = 0;
          for (let t = 0.02; t < Lp - 0.02; t += 1 / 60, f++) { L.UI.t = t; const r = L.setT(t); if (r.shake !== null && r.shake !== undefined) v.push(r.shake); if (f % 3 === 0) { const g = L.minGap(); if (g < mg) { mg = g; mgAt = t; } } }
          v.sort((a, b) => a - b); R[ty === SLAM_ ? 'Slam preset' : ty === WRACK_ ? 'Wrack preset' : ty && !(ty.ring === 'throat' && !ty.type) ? Object.values(ty).join('/') : 'film'] = { shake_p50: +v[v.length >> 1].toFixed(2), shake_p95: +v[Math.floor(v.length * 0.95)].toFixed(2), shake_max: +v[v.length - 1].toFixed(2), minGap_mm: +(mg * 1000).toFixed(1), at: +mgAt.toFixed(2) }; }
        L.film(); return R; }, [set, types]);
      const TYPES = { sph: [{ ring: 'throat' }, { type: 'iris' }, { type: 'lobes' }, { type: 'two' }, { type: 'collar' }, { type: 'ratchet' }, { type: 'valve' }, { ring: 'cardia' }, { ring: 'cardia', type: 'collar' }, SLAM],
        gul: [null, { wave: 'single' }, { wave: 'long' }, { wave: 'gulps' }, { wave: 'corkscrew' }, { wave: 'double' }, { wave: 'inch' }, WRACK, { spray: 'on', slip: 0.6 }],
        sto: [null, { mode: 'knead' }, { mode: 'clench' }, { mode: 'drum' }, { spray: 'on' }] };
      out.shake[tab] = await sweep(null, TYPES[tab]);
      out.shake[tab + '_harsh'] = await sweep(HARSH[tab], TYPES[tab]);
    }
  }
  console.log(JSON.stringify(out, null, 1));
  if (!opt.nosheet) {
    const SET = { sph: [['film (purse, throat)', null], ['iris, stomach entrance, wobbly', { type: 'iris', ring: 'cardia', stiff: 0.2, squeeze: 0.28, struggle: 1.6 }], ['rolling collar, throat', { type: 'collar', thick: 1.3, twist: 0.5 }]],
      gul: [['film (rolling rings)', null], ['slow long squeeze, thin wall', { wave: 'long', thick: 0.025, squeeze: 0.45, struggle: 1.6, stiff: 0.2 }]],
      sto: [['film', null], ['strong churn, high acid', { churn: 1, waveCount: 3, acid: 1, tumble: 1, stiff: 0.2 }]] };
    const TT = { sph: 3.2, gul: 4.2, sto: 9.5 };
    const tiles = [];
    for (const tab of ['sph', 'gul', 'sto']) for (const [lab, set] of SET[tab]) {
      await p.evaluate(([tab, set, t]) => { const L = window.__lab; L.setTab(tab); L.film(); if (set) for (const k in set) L.set(k, set[k]); let tt = Math.min(t, L.TABS[tab].loop() - 0.05);
        if (tab !== 'sph') { let best = -1; for (let u = 1; u < L.TABS[tab].loop() - 0.5; u += 0.2) { const r = L.setT(u), sc = r.gap === undefined ? -1 : (r.ring ? 1 : 0) + r.wrap - r.gap; if (sc > best) { best = sc; tt = u; } } }   // (gullet, stomach: the moment a ring holds her best)
        for (let u = Math.max(0.01, tt - 0.2); u < tt; u += 1 / 60) L.setT(u); L.setT(tt); window.__tt = tt; }, [tab, set, TT[tab]]);
      for (const v of ['side', 'section']) { await p.evaluate((v) => window.__lab.setView(v), v); const u = await shot(), ro = await p.evaluate(() => window.__lab.readout());
        const tt = await p.evaluate(() => window.__tt); tiles.push({ u, lab: `${{ sph: 'SPHINCTER', gul: 'GULLET', sto: 'STOMACH' }[tab]}: ${lab} - ${v === 'side' ? 'side' : 'cross-section'}  t=${tt.toFixed(2)}s`, ro }); } }
    const compose = (tiles, cols) => p.evaluate(async ([tiles, cols]) => { const W = 560, H = Math.round(560 * 0.56), rows = Math.ceil(tiles.length / cols), o = document.createElement('canvas'); o.width = cols * W; o.height = rows * (H + 22);
      const g = o.getContext('2d'); g.fillStyle = '#120a0b'; g.fillRect(0, 0, o.width, o.height);
      for (let i = 0; i < tiles.length; i++) { const im = new Image(); im.src = tiles[i].u; await im.decode(); const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 22);
        const s = Math.max(W / im.width, H / im.height), sw = W / s, sh = H / s; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y + 22, W, H);
        g.fillStyle = '#eadcd8'; g.font = '13px sans-serif'; g.fillText(tiles[i].lab, x + 6, y + 15); g.fillStyle = '#000a'; g.fillRect(x + 4, y + 26, 250, 16 * tiles[i].ro.split('\n').length + 6); g.fillStyle = '#eadcd8'; g.font = '12px sans-serif';
        tiles[i].ro.split('\n').forEach((l, j) => g.fillText(l, x + 9, y + 42 + j * 16)); g.strokeStyle = '#3a2627'; g.strokeRect(x + 0.5, y + 0.5, W - 1, H + 21); }
      return o.toDataURL('image/png'); }, [tiles, cols]);
    const save = (f, url) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log('sheet', f); };
    save(opt.sheet, await compose(tiles, 4));
    // the ring sheet: every sphincter type at film settings (throat, mid-clench), side and cross-section
    const ring = [];
    for (const v of ['side', 'section']) for (const ty of ['purse', 'iris', 'lobes', 'two', 'collar']) {
      await p.evaluate(([ty, v]) => { const L = window.__lab; L.setTab('sph'); L.film(); L.set('type', ty); for (let u = 3.0; u < 3.2; u += 1 / 60) L.setT(u); L.setT(3.2); L.setView(v); }, [ty, v]);
      ring.push({ u: await shot(), lab: `${ty} - ${v === 'side' ? 'side' : 'cross-section'}  t=3.20s (film, throat)`, ro: await p.evaluate(() => window.__lab.readout()) }); }
    save(opt.thick, await compose(ring, 5));
    // round 3: each new type and the two user presets, and the acid sprayers in action (gullet and stomach)
    const R3 = [['sph', 'Slam (user\u2019s pick), just after the slam', SLAM, 'side', 'slam'], ['sph', 'Ratchet (new)', { type: 'ratchet' }, 'side', 'grip'], ['sph', 'Valve flap (new)', { type: 'valve' }, 'side', 'grip'],
      ['sph', 'Valve flap - cross-section', { type: 'valve' }, 'section', 'grip'],
      ['gul', 'Wrack (user\u2019s pick)', WRACK, 'side', 'ring'], ['gul', 'Wrack - cross-section', WRACK, 'section', 'ring'], ['gul', 'Corkscrew (new)', { wave: 'corkscrew' }, 'side', 'ring'], ['gul', 'Double ring (new)', { wave: 'double' }, 'side', 'ring'],
      ['gul', 'Inchworm (new)', { wave: 'inch' }, 'side', 'ring'], ['gul', 'Acid sprayers (gullet, water-slide stretch)', { spray: 'on', slip: 0.6 }, 'side', 'spray'], ['gul', 'Acid sprayers - cross-section', { spray: 'on', slip: 0.6 }, 'section', 'spray'],
      ['sto', 'Slow kneading (new)', { mode: 'knead' }, 'side', 'ring'], ['sto', 'Full-chamber clench (new)', { mode: 'clench' }, 'side', 'ring'], ['sto', 'Tumble drum (new)', { mode: 'drum' }, 'side', 'ring'],
      ['sto', 'Acid sprayers (stomach)', { spray: 'on' }, 'side', 'spray'], ['sto', 'Acid sprayers - cross-section', { spray: 'on' }, 'section', 'spray']];
    const r3 = [];
    for (const [tab, lab, set, v, pick] of R3) {
      await p.evaluate(([tab, set, v, pick]) => { const L = window.__lab; L.setTab(tab); L.film(); for (const k in set) L.set(k, set[k]); L.setView(v); const Lp = L.TABS[tab].loop(); let tt = 3.2, best = -1e9;
        if (pick === 'slam') { for (let u = 0.2; u < Lp - 0.2; u += 0.02) { const r = L.setT(u); if (r.c > 0.95) { tt = u + 0.06; break; } } }
        else for (let u = 0.6; u < Lp - 0.3; u += 0.1) { const r = L.setT(u); const sc = pick === 'spray' ? (r.spray || 0) * 2 + (r.ring ? 0.5 : 0) - (r.gap || 0) : pick === 'grip' ? (r.c || 0) + (r.wrap || 0) * 0.5 : (r.gap === undefined ? -1 : (r.ring ? 1 : 0) + r.wrap - r.gap); if (sc > best) { best = sc; tt = u; } }
        for (let u = Math.max(0.01, tt - 0.2); u < tt; u += 1 / 60) L.setT(u); L.setT(tt); window.__tt = tt; }, [tab, set, v, pick]);
      r3.push({ u: await shot(), lab: `${{ sph: 'SPHINCTER', gul: 'GULLET', sto: 'STOMACH' }[tab]}: ${lab}  t=${(await p.evaluate(() => window.__tt)).toFixed(2)}s`, ro: await p.evaluate(() => window.__lab.readout()) }); }
    save(opt.r3, await compose(r3, 4));
  }
  console.log(ext.length ? 'EXTERNAL REQUESTS\n' + ext.join('\n') : 'external requests: none (three.js routed to the vendored copy)');
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'errors: none');
  await b.close();
})();
