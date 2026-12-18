#!/usr/bin/env node
/* Drive tools/lab/sphincter_lab.html headless: measure both rings (all designs, 30 fps over the loop) and write the comparison sheet.
   usage: node tools/lab/lab_run.js [--sheet docs/img/r17/sph_lab.png] [--json out.json] [--only throat|cardia] [--nosheet] */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { sheet: 'docs/img/r17/sph_lab.png', json: null, only: null, nosheet: false };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (k === 'nosheet') opt.nosheet = true; else opt[k] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, '../vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.join(__dirname, 'sphincter_lab.html') + '?t=2.5', { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
  const res = {};
  for (const s of opt.only ? [opt.only] : ['throat', 'cardia']) { res[s] = await p.evaluate((s) => window.__lab.measure(s), s); console.log(await p.evaluate(([r, s]) => window.__lab.table(r, s), [res[s], s])); console.log(''); }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(res, null, 1));
  if (!opt.nosheet) { const url = await p.evaluate(() => window.__lab.sheet()); fs.mkdirSync(path.dirname(opt.sheet), { recursive: true }); fs.writeFileSync(opt.sheet, Buffer.from(url.split(',')[1], 'base64')); console.log('sheet', opt.sheet); }
  if (errs.length) console.log('ERRORS\n' + errs.join('\n'));
  await b.close();
})();
