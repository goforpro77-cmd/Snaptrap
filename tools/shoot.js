#!/usr/bin/env node
/* Headless screenshots of the built page at chosen scene times.
   usage: node tools/shoot.js [--html snaptrap.html] [--out DIR] [--prefix shot] [--style color] [--sky moon]
                              [--size 960x600] [--models ps1|detailed] [--cam "x,y,z:lx,ly,lz"] [--sheet] [--clean] [--esc at] t1 t2 ...
   --esc at: take the escape branch at scene time `at` (window.__st.escapeNow) before the shots (times after it).
   Uses tools/vendor/three-r128.min.js in place of the CDN copy (the sandbox may not reach cdnjs).
   Prints page errors; exit code 2 if any. --clean hides the UI panels. --sheet also writes <prefix>_sheet.png (needs python3 + PIL). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'shots', prefix: 'shot', style: 'color', sky: null, size: '960x600', cam: null, sheet: false, models: null }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--sheet') opt.sheet = true; else if (a[i] === '--clean') opt.clean = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(a[i]); }
if (!ts.length) ts.push('2', '6', '11', '15', '17.5', '22');
(async () => {
  const [W, H] = opt.size.split('x').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.ls) await p.addInitScript((kv) => { try { for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } } catch (e) {} }, opt.ls);   // (--ls key=val,key=val: any localStorage switch, e.g. snaptrap-bold-her=classic)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 1500))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errs.push('console: ' + m.text()); });
  const tLoad = Date.now(); await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); console.log('load ms: ' + (Date.now() - tLoad)); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); s.style(${JSON.stringify(opt.style)}); ${opt.sky ? `s.sky(${JSON.stringify(opt.sky)});` : ''} document.querySelectorAll('details.panel').forEach((d) => d.open = false); ${opt.clean ? "document.body.classList.add('clean');" : ''} ${opt.esc ? `s.setT(${+opt.esc - 0.4}); s.stepTo(${+opt.esc - 0.2}); s.escapeNow(${+opt.esc});` : ''} })()`).catch((e) => errs.push('setup: ' + e));
  const files = [];
  for (const t of ts) {
    await p.evaluate(`(() => { const s = window.__st; s.setT(${t}); ${opt.cam ? `s.camAt(${JSON.stringify(opt.cam.split(':')[0].split(',').map(Number))}, ${JSON.stringify(opt.cam.split(':')[1].split(',').map(Number))});` : ''} })()`).catch((e) => errs.push('setT: ' + e));
    await p.waitForTimeout(600);
    const f = path.join(opt.out, `${opt.prefix}_${t}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f);
  }
  const fps = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { if (++n < 20) requestAnimationFrame(f); else res(1000 * n / (performance.now() - t0)); }; requestAnimationFrame(f); }));
  await b.close();
  if (opt.sheet) {
    const sheet = path.join(opt.out, `${opt.prefix}_sheet.png`);
    execFileSync('python3', ['-c', `import sys;from PIL import Image\nf=sys.argv[2:];ims=[Image.open(x) for x in f];w,h=ims[0].size;w//=2;h//=2;c=3 if len(ims)>4 else 2;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims): s.paste(m.resize((w,h)),((i%c)*w,(i//c)*h))\ns.save(sys.argv[1])`, sheet, ...files]);
    console.log('sheet: ' + sheet);
  }
  console.log(`shots: ${files.join(' ')}\nsoftware-GL fps (not representative of real GPUs): ${fps.toFixed(1)}`);
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 20).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
