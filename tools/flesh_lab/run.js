#!/usr/bin/env node
/* Headless check of docs/flesh_lab.html: page errors, outside requests, a still of every card on both model sets, and the frame cost of
   each surface now vs proposed. usage: NODE_PATH=... node tools/flesh_lab/run.js [--out DIR] [--bench WxH] [--n 6] [--knobs id=v,..] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { out: 'docs/img/r18/flesh', bench: '960x600', n: '6', knobs: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [], ext = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.type() + ': ' + m.text().slice(0, 600)); });
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) ext.push(r.url()); });
  await p.goto('file://' + path.resolve(__dirname, '../../docs/flesh_lab.html'));
  await p.waitForFunction(() => window.__lab && window.__lab.ready(), null, { timeout: 120000 });
  if (opt.knobs) await p.evaluate((k) => { for (const e of k.split(',')) { const [id, v] = e.split('='); window.__lab.setKnob(id, v); } }, opt.knobs);
  const res = {};
  for (const m of ['detailed', 'ps1']) {
    await p.evaluate((ps) => { window.__lab.setModels(ps); }, m === 'ps1'); await p.waitForFunction(() => window.__lab.ready()); await p.evaluate(() => window.__lab.renderCards());
    const ids = await p.evaluate(() => window.__lab.SURF.map((s) => s.id));
    for (const id of ids) {
      const url = await p.evaluate((i) => window.__lab.shot(i), id); fs.writeFileSync(path.join(opt.out, `lab_${m}_${id}.png`), Buffer.from(url.split(',')[1], 'base64'));
      const [W, H] = (m === 'ps1' ? '320x200' : opt.bench).split('x').map(Number);
      res[m + ':' + id] = await p.evaluate(([i, W, H, n]) => [window.__lab.bench(i, 'now', W, H, n), window.__lab.bench(i, 'new', W, H, n)], [id, W, H, +opt.n]);
    }
  }
  if (!opt.knobs) { await p.evaluate(() => { window.__lab.setModels(false); }); await p.waitForFunction(() => window.__lab.ready()); await p.evaluate(() => window.__lab.renderCards()); await p.screenshot({ path: path.join(opt.out, 'lab_page.png') }); }
  console.log('errors: ' + errs.length); errs.slice(0, 12).forEach((e) => console.log('  ' + e));
  console.log('outside requests: ' + ext.length); ext.slice(0, 5).forEach((e) => console.log('  ' + e));
  console.log('ms a frame (swiftshader, CPU; relative only): surface  now  proposed  ratio');
  for (const k in res) console.log(`  ${k.padEnd(20)} ${res[k][0].toFixed(1).padStart(7)} ${res[k][1].toFixed(1).padStart(8)} ${(res[k][1] / res[k][0]).toFixed(2).padStart(6)}`);
  await b.close(); process.exit(errs.length ? 2 : 0);
})();
