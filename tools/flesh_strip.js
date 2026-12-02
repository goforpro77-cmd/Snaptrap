#!/usr/bin/env node
/* Soft-body check: a frame strip of the creature's flesh in motion. Scene time is walked forward in small steps (no seeks, so the
   simulation runs exactly as it does in play) and every n-th step is shot; the strip shows the jiggle, overshoot and settle.
   usage: node tools/flesh_strip.js --html build.html --out DIR [--prefix s] [--t0 18.6] [--t1 19.6] [--n 12] [--step 0.0333]
                                    [--style ps1] [--models ps1] [--size 640x400] [--cam "x,y,z:lx,ly,lz"] [--cols 4]
   Each frame is labelled with its scene time. Writes <prefix>_strip.png. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'strips', prefix: 's', t0: '18.6', t1: '19.6', n: '12', step: '0.0333', style: 'ps1', models: null, size: '640x400', cam: null, cols: '4' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const [W, H] = opt.size.split('x').map(Number), t0 = +opt.t0, t1 = +opt.t1, n = +opt.n, step = +opt.step;
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('director'); s.play(false); s.style(${JSON.stringify(opt.style)}); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean', 'nohud'); })()`);
  const cam = opt.cam ? `s.camAt(${JSON.stringify(opt.cam.split(':')[0].split(',').map(Number))}, ${JSON.stringify(opt.cam.split(':')[1].split(',').map(Number))});` : '';
  const go = (t) => p.evaluate(`new Promise((res) => { const s = window.__st; s.setT(${t}); ${cam} let k = 0; const f = () => (++k >= 2 ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); })`);
  const files = [], labels = []; let next = 0;
  for (let t = t0 - 0.5; t <= t1 + 1e-6; t += step) {
    await go(+t.toFixed(4));
    const want = t0 + (t1 - t0) * next / Math.max(1, n - 1);
    if (next < n && t >= want - 1e-6) { const f = path.join(opt.out, `${opt.prefix}_f${next}.png`); await p.screenshot({ path: f, timeout: 120000 }); files.push(f); labels.push('t=' + t.toFixed(2)); next++; }
  }
  await b.close();
  const out = path.join(opt.out, `${opt.prefix}_strip.png`);
  execFileSync('python3', ['-c', `import sys,json,os\nfrom PIL import Image, ImageDraw\nf=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);c=int(sys.argv[4]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;w//=2;h//=2;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims):\n  m=m.resize((w,h));d=ImageDraw.Draw(m);d.rectangle([0,0,46,12],fill=(0,0,0));d.text((3,1),L[i],fill=(200,255,200));s.paste(m,((i%c)*w,(i//c)*h))\ns.save(sys.argv[1])\nfor x in f: os.remove(x)`, out, JSON.stringify(files), JSON.stringify(labels), opt.cols]);
  console.log('strip: ' + out + '\n' + labels.join(' '));
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
