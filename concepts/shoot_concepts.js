#!/usr/bin/env node
/* Contact sheets for concepts/monsters.html (headless SwiftShader: slow, so long timeouts).
   usage: node concepts/shoot_concepts.js --out DIR [--only 0,1,2] [--views 0,1,2,3] [--size 960x600] [--nosheet]
   Writes DIR/<A|B|C>_v<view>_<off|on>.png, DIR/sheet_<A|B|C>.png (views across, lure off above / on below) and
   DIR/sheet_compare.png (each concept's first view, off | on). Needs playwright, python3 + PIL. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { out: 'concept_shots', only: '0,1,2', views: '0,1,2,3', size: '960x600', nosheet: false };
for (let i = 0; i < a.length; i++) if (a[i] === '--nosheet') opt.nosheet = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
const L = ['A', 'B', 'C'];
const grid = (out, cols, scale, files) => execFileSync('python3', ['-c', `import sys;from PIL import Image
c=int(sys.argv[2]);k=float(sys.argv[3]);f=sys.argv[4:];ims=[Image.open(x) for x in f];w,h=ims[0].size;w=int(w*k);h=int(h*k);r=(len(ims)+c-1)//c
s=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(ims): s.paste(m.resize((w,h),Image.LANCZOS),((i%c)*w,(i//c)*h))
s.save(sys.argv[1])`, out, String(cols), String(scale), ...files]);
(async () => {
  const [W, H] = opt.size.split('x').map(Number); fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.setDefaultTimeout(300000);
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, '../tools/vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 800))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|ERR_ABORTED/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'monsters.html') + '?auto=0', { timeout: 300000 });
  await p.evaluate(() => { document.body.classList.add('shot'); window.__mc.hold = true; });
  const views = opt.views.split(',').map(Number);
  for (const m of opt.only.split(',').map(Number)) {
    const files = [];
    for (const lure of [0, 1]) for (const v of views) {
      await p.evaluate((o) => window.__mc.set(o), { m, view: v, lure, t: 3.0 + v * 0.7 });
      await p.waitForTimeout(150);
      const f = path.join(opt.out, `${L[m]}_v${v}_${lure ? 'on' : 'off'}.png`); await p.screenshot({ path: f }); files.push(f); console.log(f);
    }
    if (!opt.nosheet) grid(path.join(opt.out, `sheet_${L[m]}.png`), views.length, 0.5, files);
  }
  console.log('info', JSON.stringify(await p.evaluate(() => window.__mc.info())));
  await b.close();
  const cmp = []; for (const m of [0, 1, 2]) for (const s of ['off', 'on']) { const f = path.join(opt.out, `${L[m]}_v0_${s}.png`); if (fs.existsSync(f)) cmp.push(f); }
  if (!opt.nosheet && cmp.length === 6) grid(path.join(opt.out, 'sheet_compare.png'), 2, 0.6667, cmp);
  if (errs.length) { console.log('ERRORS:\n' + errs.join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
