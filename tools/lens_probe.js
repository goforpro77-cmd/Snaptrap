#!/usr/bin/env node
/* What is in front of the lens: steps the sim at 60 Hz through a window (window.__st.stepTo, the directed or follow camera) and, per frame,
   lists the drawn meshes nearest the lens that are inside the view frustum: distance of the nearest vertex (skinned and morphed meshes are
   skinned on the CPU with SkinnedMesh.boneTransform), how much of the frame that mesh's near vertices cover (NDC bounding box of the vertices
   within --near m), and a label (name / parent chain / material colour / vertex count) to find it in src/.
   usage: node tools/lens_probe.js --html snaptrap.html --win "18.3,18.45" [--cam directed|follow] [--models ps1] [--near 0.5] [--top 4]
          [--every 1] */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', cam: 'directed', models: null, near: '0.5', top: '4', every: '1' }, wins = [];
for (let i = 0; i < a.length; i++) { if (a[i] === '--win') wins.push(a[++i].split(',').map(Number)); else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.boldgulp) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gulp', m); } catch (e) {} }, opt.boldgulp);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); window.__st.dbg.renderer.render = () => {}; });
  await p.evaluate(`window.__probe = (near, top) => { const d = window.__st.dbg, THREE = d.THREE, cam = d.cam, v = new THREE.Vector3(), out = [];
    cam.updateMatrixWorld(); d.scene.updateMatrixWorld(true); const c = cam.position, fr = new THREE.Frustum(), m = new THREE.Matrix4();
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m);
    d.scene.traverseVisible((o) => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry || !o.geometry.attributes.position) return;
      if (o.layers && !o.layers.test(cam.layers)) return;
      const P = o.geometry.attributes.position, n = P.count; let best = 1e9, x0 = 9, x1 = -9, y0 = 9, y1 = -9, cnt = 0;
      const sk = o.isSkinnedMesh && o.skeleton; if (sk) o.skeleton.update();
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (!sk && !o.isInstancedMesh) { const bs = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (bs.center.distanceTo(c) - bs.radius > near) return; }
      const insts = o.isInstancedMesh ? o.count : 1, im = new THREE.Matrix4();
      for (let k = 0; k < insts; k++) { if (o.isInstancedMesh) o.getMatrixAt(k, im);
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); if (sk) o.boneTransform(i, v); if (o.isInstancedMesh) v.applyMatrix4(im); v.applyMatrix4(o.matrixWorld);
          const dd = v.distanceTo(c); if (dd > near) continue; if (!fr.containsPoint(v)) continue;
          if (dd < best) best = dd; cnt++; v.project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } }
      if (!cnt) return;
      const chain = []; for (let q = o; q && chain.length < 4; q = q.parent) chain.push((q.name || q.type) + (q.userData && Object.keys(q.userData).length ? '{' + Object.keys(q.userData).slice(0, 3).join(',') + '}' : ''));
      const mt = Array.isArray(o.material) ? o.material[0] : o.material, col = mt && mt.color ? mt.color.getHexString() : '-';
      const cov = Math.max(0, Math.min(1, x1) - Math.max(-1, x0)) * Math.max(0, Math.min(1, y1) - Math.max(-1, y0)) / 4;
      out.push({ d: +best.toFixed(3), cov: +cov.toFixed(2), n: cnt, lab: chain.join('<') + ' col#' + col + ' v' + n + (mt && mt.transparent ? ' transp' + (mt.opacity !== undefined ? mt.opacity.toFixed(2) : '') : '') + (o.isInstancedMesh ? ' inst' : '') });
    });
    out.sort((A, B) => A.d - B.d); return out.slice(0, top); };`);
  const dt = 1 / 60;
  for (const [t0, t1] of wins) {
    if (opt.cam === 'follow') await p.evaluate(`window.__st.setT(${t0 - 0.6}); window.__st.follow(true);`); else await p.evaluate(`window.__st.follow(false); window.__st.cine();`);
    await p.evaluate(([s, e, dt]) => { for (let t = s; t < e - 1e-6; t += dt) window.__st.stepTo(t); }, [t0 - 1, t0, dt]);
    const N = Math.round((t1 - t0) / dt);
    for (let i = 0; i <= N; i++) {
      const t = t0 + i * dt;
      const r = await p.evaluate(([t, near, top]) => { window.__st.stepTo(t); const d = window.__st.dbg; return { shot: d.shotList ? null : null, cam: d.cam.position.toArray().map((x) => +x.toFixed(3)), L: window.__probe(near, top) }; }, [t, +opt.near, +opt.top]);
      if (i % +opt.every) continue;
      console.log(`t ${t.toFixed(3)} cam ${r.cam.join(',')}`); for (const o of r.L) console.log(`   ${o.d.toFixed(3)} m  cov ${o.cov}  n${o.n}  ${o.lab}`);
    }
  }
  if (errs.length) console.log('page errors:\n  ' + errs.slice(0, 5).join('\n  '));
  await b.close();
})().catch((e) => { console.error(e); process.exit(3); });
