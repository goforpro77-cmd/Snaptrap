#!/usr/bin/env node
// (sto19) tools/page_eval.js without its stubbed renderer.render: for probes that render (tools/sto_sil_probe.js). Usage: node tools/sto_pe_render.js --html <html> <probe.js>
/* Run page-side JS against the built page: loads it (three.js from the vendored copy), starts play paused, then evaluates each file given
   (its value is printed as JSON). usage: node tools/page_eval.js --html snaptrap.html [--models ps1] a.js [b.js ...] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null }, files = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else files.push(a[i]); }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  p.on('pageerror', (e) => console.log('pageerror ' + e)); p.on('console', (m) => { if (m.type() === 'log') console.log('log: ' + m.text()); });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.boldgulp) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gulp', m); } catch (e) {} }, opt.boldgulp);   // (--boldgulp bold|classic: round 16)
  if (opt.ls) for (const kv of String(opt.ls).split(';')) { const j = kv.indexOf('='); if (j > 0) await p.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [kv.slice(0, j), kv.slice(j + 1)]); }   // (--ls "snaptrap-bold-gul=bold;key=value": any reload settings, round 18)
  if (opt.wave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, opt.wave);   // (--wave deep|lobes|classic)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); });
  for (const f of files) console.log(f + ': ' + JSON.stringify(await p.evaluate(fs.readFileSync(f, 'utf8'))));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
