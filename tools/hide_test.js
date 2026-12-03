#!/usr/bin/env node
/* Which mesh makes a frame look the way it does: steps the directed camera to --t (60 Hz pre-roll) and shoots the frame as drawn, then
   once with each of the --top nearest meshes to the lens hidden (lens_probe's ranking), so the culprit is the shot that changes.
   usage: node tools/hide_test.js --html snaptrap.html --t 25.15 [--near 1.0] [--top 6] [--out DIR] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', t: '25.15', near: '1.0', top: '6', out: 'hide' };
for (let i = 0; i < a.length; i++) opt[a[i].slice(2)] = a[++i];
(async () => {
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 400, height: 250 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); document.querySelectorAll('details.panel').forEach((d) => d.open = false); document.body.classList.add('clean'); s.follow(false); s.cine(); });
  const T = +opt.t; await p.evaluate((T) => { for (let t = T - 1; t < T - 1e-6; t += 1 / 60) window.__st.stepTo(t); window.__st.stepTo(T); }, T);
  const list = await p.evaluate(([near, top]) => { const d = window.__st.dbg, THREE = d.THREE, c = d.cam.position, v = new THREE.Vector3(), L = []; d.scene.updateMatrixWorld(true);
    d.scene.traverseVisible((o) => { if (!(o.isMesh || o.isPoints) || !o.geometry || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position; let best = 9;
      const sk = o.isSkinnedMesh; for (let i = 0; i < P.count; i += (P.count > 3000 ? 3 : 1)) { v.fromBufferAttribute(P, i); if (sk) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); best = Math.min(best, v.distanceTo(c)); }
      if (o.isInstancedMesh) best = 0.5;
      if (best < near) L.push([best, o]); });
    L.sort((A, B) => A[0] - B[0]); window.__ht = L.slice(0, top).map((x) => x[1]);
    return L.slice(0, top).map(([dd, o]) => dd.toFixed(2) + ' ' + o.type + ' v' + o.geometry.attributes.position.count + ' #' + ((Array.isArray(o.material) ? o.material[0] : o.material).color || { getHexString: () => '-' }).getHexString()); }, [+opt.near, +opt.top]);
  const shot = async (nm) => { await p.evaluate((T) => window.__st.stepTo(T), T); await p.screenshot({ path: path.join(opt.out, nm + '.png') }); };
  await shot('all'); console.log('all.png: as drawn');
  for (let i = 0; i < list.length; i++) {
    await p.evaluate((i) => { const o = window.__ht[i]; o.userData.__hv = true; o.onBeforeRender = () => {}; o.__vis = o.visible; o.layers.disable(0); }, i);
    await shot('hide' + i); console.log(`hide${i}.png: without ${list[i]}`);
    await p.evaluate((i) => { window.__ht[i].layers.enable(0); }, i);
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
