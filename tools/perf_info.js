#!/usr/bin/env node
/* Draw calls and triangles per frame (all passes: shadow maps, scene, overlay, post) at chosen scene times, for both model sets.
   usage: node tools/perf_info.js --html build.html [--style ps1] [--models detailed,ps1] t1 t2 ...
   Reads window.__r (the renderer): info.autoReset is switched off, the counters are zeroed, and one frame is let through. */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', style: 'ps1', models: 'detailed,ps1' }, ts = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else ts.push(+a[i]); }
if (!ts.length) ts.push(0.5, 4.5, 9.5, 13.5, 41);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const models of opt.models.split(',')) {
    const p = await b.newPage({ viewport: { width: 960, height: 600 } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, models);
    p.on('pageerror', (e) => console.log('pageerror: ' + e));
    const t0 = Date.now(); await p.goto('file://' + path.resolve(opt.html), { timeout: 300000 }); const load = Date.now() - t0; await p.waitForTimeout(1500);
    await p.evaluate((style) => { const s = window.__st; s.start('director'); s.style(style); }, opt.style);
    const rows = [];
    for (const t of ts) {
      await p.evaluate((t) => window.__st.setT(t), t); await p.waitForTimeout(700);
      rows.push(await p.evaluate((t) => new Promise((res) => {
        const r = window.__r; r.info.autoReset = false; r.shadowMap.needsUpdate = true;
        requestAnimationFrame(() => { r.info.reset(); requestAnimationFrame(() => { const o = { t, calls: r.info.render.calls, tris: r.info.render.triangles, geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs.length }; r.info.autoReset = true;
          // the world's own share (one pass): visible meshes whose material is an environment material (envMat / p1Mat / vista / sky shaders)
          let ec = 0, et = 0; window.__st.dbg.scene.traverse((m) => { if (!m.isMesh || !m.geometry || !m.material) return; for (let q = m; q; q = q.parent) if (!q.visible) return;
            const mt = [].concat(m.material)[0], u = mt.uniforms || {}; if (!(mt.userData.envKey || u.hazeCol || u.zen || u.light || mt.userData.noPs1)) return;
            const g = m.geometry; ec++; et += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); });
          o.envCalls = ec; o.envTris = Math.round(et); res(o); }); });
      }), t));
    }
    const fps = await p.evaluate(() => { window.__st.play(true); return new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res(1000 * n / (performance.now() - t0)); }; requestAnimationFrame(f); }); });
    console.log(`\n== models: ${models}  style: ${opt.style}  (load ${load} ms, software-GL ${fps.toFixed(1)} fps while playing)`);
    for (const r of rows) console.log(`  t=${String(r.t).padEnd(5)} draw calls ${String(r.calls).padStart(4)}   triangles ${String(r.tris).padStart(7)}   (geometries ${r.geometries}, textures ${r.textures}, programs ${r.programs})`);
    console.log(`  the world alone (environment materials, one pass, before frustum culling): ${rows[0].envCalls} meshes, ${rows[0].envTris} triangles`);
    console.log(`  mean      draw calls ${Math.round(rows.reduce((s, r) => s + r.calls, 0) / rows.length)}   triangles ${Math.round(rows.reduce((s, r) => s + r.tris, 0) / rows.length)}`);
    await p.close();
  }
  await b.close();
})();
