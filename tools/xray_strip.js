#!/usr/bin/env node
/* Consecutive-frame X-ray strips of the stomach (round 10): the sim stepped at 60 Hz exactly as play (window.__st.stepTo, the directed
   camera driving the walls), every 2nd frame (30 fps) re-drawn from a fixed lens OUTSIDE the chamber with a section cut (15b XRU mode 2,
   as the storyboard's "The acid rises (cross-section)") through the chamber in front of her, so her body, the coils and the wall closing
   round her read. Plain render (no post).
   usage: node tools/xray_strip.js --html snaptrap.html --out DIR --win "t0,t1" [--win ...] [--models ps1] [--stopace slow|classic]
                                    [--size 480x300] [--cols 6] [--az 0] (az: deg round the chamber's up axis from the storyboard's lens side) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', out: 'xstrips', size: '480x300', cols: '6', az: '0', models: null, stopace: null }, wins = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--win') wins.push(a[++i].split(',').map(Number)); else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const [Wd, Ht] = opt.size.split('x').map(Number); fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: Wd, height: Ht }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play && s.play(false); const r = s.dbg.renderer; r.__r0 = r.render.bind(r); r.render = () => {}; });   // (the loop's own draws muted: only ours reach the canvas)
  for (const [t0, t1] of wins) {
    const files = [], labels = [];
    await p.evaluate((t0) => { const s = window.__st; s.setT(t0 - 0.6); for (let t = t0 - 0.6; t < t0 - 1e-6; t += 1 / 60) s.stepTo(t); }, t0);
    const n = Math.round((t1 - t0) * 60);
    for (let i = 0; i <= n; i++) {
      const t = t0 + i / 60; await p.evaluate((t) => window.__st.stepTo(t), t);
      if (i % 2) continue;
      await p.evaluate(([az]) => { const d = window.__st.dbg, V = d.THREE.Vector3, c = d.cam, her = d.R.pelvis.getWorldPosition(new V());
        const sd = d.side.clone().applyAxisAngle(new V(0, 1, 0), az * Math.PI / 180), aw = d.away.clone().applyAxisAngle(new V(0, 1, 0), az * Math.PI / 180);
        const lens = d.STO.clone().addScaledVector(sd, 2.2).addScaledVector(aw, 0.45).add(new V(0, 0.25, 0)), look = d.STO.clone().lerp(her, 0.75).add(new V(0, -0.05, 0)), nn = lens.clone().sub(d.STO).setY(0).normalize();
        const U = d.XRU; U.uXMode.value = 2; U.uXP.value.copy(d.STO.clone().addScaledVector(nn, Math.max(0, her.clone().sub(d.STO).dot(nn)) + 0.05)); U.uXN.value.copy(nn); U.uXT.value.set(0, 1, 0); U.uXL.value.set(1.6, 2.0, 1); U.uXW.value = 0.04;
        const sv = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, nr: c.near }; c.position.copy(lens); c.lookAt(look); c.fov = 50; c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld();
        const r = d.renderer; r.setRenderTarget(null); THREE_render(r, d.scene, c); c.position.copy(sv.p); c.quaternion.copy(sv.q); c.fov = sv.f; c.near = sv.nr; c.updateProjectionMatrix();
        function THREE_render(r, s, c) { (r.__r0 || r.render).call(r, s, c); } }, [+opt.az]);
      const f = path.join(opt.out, `_x${i}.png`); await p.screenshot({ path: f }); files.push(f); labels.push('x ' + t.toFixed(3));
    }
    const outF = path.join(opt.out, `xray_${t0}-${t1}.png`);
    execFileSync('python3', ['-c', `import sys,json
from PIL import Image, ImageDraw
f=json.loads(sys.argv[2]);L=json.loads(sys.argv[3]);c=int(sys.argv[4]);ims=[Image.open(x).convert('RGB') for x in f];w,h=ims[0].size;r=(len(ims)+c-1)//c
s=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(ims):
  d=ImageDraw.Draw(m);d.rectangle([0,0,96,12],fill=(0,0,0));d.text((3,1),L[i],fill=(255,255,120));s.paste(m,((i%c)*w,(i//c)*h))
s.save(sys.argv[1])
import os
for x in f: os.remove(x)`, outF, JSON.stringify(files), JSON.stringify(labels), opt.cols]);
    console.log(outF);
  }
  if (errs.length) console.log('page errors:', errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
