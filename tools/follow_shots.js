#!/usr/bin/env node
/* Follow-cam check: stills of "Follow her" at chosen times, and a frame strip played through in real frames (the follow spring running).
   usage: node tools/follow_shots.js --html build.html --out DIR [--prefix f] [--style ps1] [--size 640x400]
                                     [--stills "20,22,25.6"] [--strip "20.9,25.6,12"] [--orbit "dtheta,dphi"] [--seek-from 10]
   --orbit nudges the orbit angles after follow starts (as a drag would). Each frame is labelled with t, the lens's free-space
   clearance (gutClear) and its distance to her; a negative clearance would mean the lens is in a wall. Writes <prefix>_stills.png / <prefix>_strip.png. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'follow', prefix: 'f', style: 'ps1', size: '640x400', stills: null, strip: null, orbit: null, 'seek-from': null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const [W, H] = opt.size.split('x').map(Number);
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 800)));
  await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => { const s = window.__st; s.start('play'); s.style(${JSON.stringify(opt.style)}); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); })()`);
  const frames = (n) => p.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const info = () => p.evaluate(`(() => { const s = window.__st, d = s.dbg, c = d.cam.position; let body = 1e9; for (const q of d.herBodyPts) body = Math.min(body, c.distanceTo(q.p) - q.r);
    return { t: s.t, clear: d.gutClear(c, s.t), dist: c.distanceTo(d.char.position), body, r: d.orbit.r }; })()`);
  const nudge = async () => { if (opt.orbit) { const [dt, dp] = opt.orbit.split(',').map(Number); await p.evaluate(`(() => { const o = window.__st.dbg.orbit; o.theta += ${dt}; o.phi += ${dp}; })()`); } };
  const shot = async (name, labels) => { const f = path.join(opt.out, name); await p.screenshot({ path: f, timeout: 120000 }); const i = await info(); labels.push(`t=${i.t.toFixed(2)} clear=${i.clear.toFixed(2)} dist=${i.dist.toFixed(2)} body=${i.body.toFixed(2)} r=${i.r.toFixed(2)}`); return f; };
  const sheet = (out, files, labels) => execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageDraw\nf=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;w//=2;h//=2;c=4 if len(ims)>6 else 3;r=(len(ims)+c-1)//c\ns=Image.new('RGB',(w*c,h*r))\nfor i,m in enumerate(ims):\n  m=m.resize((w,h));d=ImageDraw.Draw(m);d.rectangle([0,0,w,13],fill=(0,0,0));d.text((3,1),L[i],fill=(200,255,200));s.paste(m,((i%c)*w,(i//c)*h))\ns.save(sys.argv[1])\nimport os\nfor x in f: os.remove(x)`, out, JSON.stringify(files), JSON.stringify(labels)]);
  if (opt.stills) {
    const files = [], labels = [];
    for (const t of opt.stills.split(',').map(Number)) {
      if (opt['seek-from'] !== null) { await p.evaluate(`window.__st.setT(${opt['seek-from']}); window.__st.follow(false); window.__st.follow(true);`); await frames(2); }
      else await p.evaluate(`window.__st.follow(false); window.__st.setT(${t}); window.__st.follow(true);`);
      await frames(2); await nudge(); await p.evaluate(`window.__st.setT(${t})`); await frames(8);
      files.push(await shot(`${opt.prefix}_s${t}.png`, labels));
    }
    const out = path.join(opt.out, `${opt.prefix}_stills.png`); sheet(out, files, labels); console.log('stills: ' + out + '\n' + labels.join('\n'));
  }
  if (opt.strip) {
    const [t0, t1, n] = opt.strip.split(',').map(Number), files = [], labels = [];
    await p.evaluate(`window.__st.follow(false); window.__st.setT(${t0}); window.__st.follow(true);`); await frames(3); await nudge();
    await p.evaluate(`window.__st.play(true)`);
    let k = 0, minClear = 1e9;
    while (k < n) {
      await frames(1); const i = await info(); minClear = Math.min(minClear, i.clear);
      if (i.t >= t0 + (t1 - t0) * k / Math.max(1, n - 1) - 1e-3) { await p.evaluate(`window.__st.play(false)`); files.push(await shot(`${opt.prefix}_f${k}.png`, labels)); k++; await p.evaluate(`window.__st.play(true)`); }
      if (i.t >= t1 + 0.5) break;
    }
    await p.evaluate(`window.__st.play(false)`);
    const out = path.join(opt.out, `${opt.prefix}_strip.png`); sheet(out, files, labels); console.log('strip: ' + out + `  (min clearance over every frame: ${minClear.toFixed(3)})\n` + labels.join('\n'));
  }
  await b.close();
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 10).join('\n')); process.exitCode = 2; } else console.log('no page errors');
})();
