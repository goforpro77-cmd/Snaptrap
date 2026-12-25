// Round 19 (acid18): the spewers' clearance. usage: [OUT=file.json] [CLIP_LS=k=v,...] node tools/everter_clear.js /abs/snaptrap.html t0 t1 [step=0.05]
// Per frame: for each pair of spewers, the min gap between their drawn meshes (m), the head-to-head gap, the head bases' distance and which parts are
// closest (0 stalk, 1 head surface, 2 rope, 3 acid stream) and where; each one's proboscis reach (maxExt), head base and mouth. Seeks forward in steps.
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [html, a0, a1, st] = process.argv.slice(2), t0 = +a0, t1 = +a1, step = +(st || 0.05);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: '/home/user/Snaptrap/tools/vendor/three-r128.min.js', contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const ls = { 'snaptrap-spewhead': 'mix' }; if (process.env.CLIP_LS) for (const kv of process.env.CLIP_LS.split(',')) { const i = kv.indexOf('='); ls[kv.slice(0, i)] = kv.slice(i + 1); }
  await p.addInitScript((o) => { for (const k in o) localStorage.setItem(k, o[k]); }, ls);
  await p.goto('file://' + html, { waitUntil: 'commit', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__spr, null, { timeout: 200000 });
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.style('color'); s.S.hand = 0; });
  await p.evaluate((t) => { const s = window.__st; s.cine(); s.setT(t - 1); s.play(false); }, t0);
  for (let k = 0; k < 15; k++) await p.evaluate((t) => window.__st.setT(t), t0 - 1 + k / 15);
  const out = [];
  for (let t = t0; t <= t1 + 1e-6; t += step) {
    await p.evaluate((t) => window.__st.setT(t), t);
    out.push(await p.evaluate((t) => {
      const S = window.__spr, H = S.H, M = S.m, V = new THREE.Vector3(), sets = [];
      for (let i = 0; i < H.length; i++) { const sp = H[i], pts = [], nm = [];
        if (!sp.g.visible) { sets.push(null); continue; }
        sp.g.updateMatrixWorld(true); sp.w.updateMatrixWorld(true);
        const add = (obj, tag0) => obj.traverse((m) => { const tag = m === sp.stream.mesh ? 3 : tag0 && m.geometry ? (m.geometry.attributes.aSt ? 1 : 2) : 0; if (!m.isMesh || !m.visible || m.parent && !m.parent.visible) return; const P = m.geometry.attributes.position, dr = m.geometry.drawRange, n = Math.min(P.count, dr && isFinite(dr.count) ? dr.start + dr.count : P.count);
          for (let v = 0; v < n; v += 3) { V.fromBufferAttribute(P, v).applyMatrix4(m.matrixWorld); if (!isFinite(V.x) || V.y < -100) continue; pts.push(V.x, V.y, V.z); nm.push(tag); } });
        add(sp.g, 1); add(sp.w, 0);
        sets.push({ p: new Float32Array(pts), tag: new Int8Array(nm), mw: [sp.Mw.x, sp.Mw.y, sp.Mw.z], hp: [sp.g.position.x, sp.g.position.y, sp.g.position.z] }); }
      const gap = {};
      for (let a = 0; a < sets.length; a++) for (let c = a + 1; c < sets.length; c++) { const A = sets[a], B = sets[c]; if (!A || !B) continue;
        let best = 1e9, bh = 1e9, bt = '';
        // box reject per point
        let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9; for (let q = 0; q < B.p.length; q += 3) { bx0 = Math.min(bx0, B.p[q]); bx1 = Math.max(bx1, B.p[q]); by0 = Math.min(by0, B.p[q + 1]); by1 = Math.max(by1, B.p[q + 1]); bz0 = Math.min(bz0, B.p[q + 2]); bz1 = Math.max(bz1, B.p[q + 2]); }
        for (let q = 0; q < A.p.length; q += 3) { const x = A.p[q], y = A.p[q + 1], z = A.p[q + 2];
          const dx0 = Math.max(bx0 - x, 0, x - bx1), dy0 = Math.max(by0 - y, 0, y - by1), dz0 = Math.max(bz0 - z, 0, z - bz1); if (dx0 * dx0 + dy0 * dy0 + dz0 * dz0 > best * best) continue;
          for (let w = 0; w < B.p.length; w += 3) { const dx = x - B.p[w]; if (dx > best || dx < -best) continue; const dy = y - B.p[w + 1]; if (dy > best || dy < -best) continue; const dz = z - B.p[w + 2]; const d = dx * dx + dy * dy + dz * dz;
            if (d < best * best) { best = Math.sqrt(d); bt = A.tag[q / 3] + '' + B.tag[w / 3] + '@' + [x, y, z].map((v) => v.toFixed(2)).join(','); } if (A.tag[q / 3] === 1 && B.tag[w / 3] === 1 && d < bh * bh) bh = Math.sqrt(d); } }
        gap[a + '-' + c] = [+best.toFixed(3), bh > 1e8 ? null : +bh.toFixed(3), +Math.hypot(A.hp[0] - B.hp[0], A.hp[1] - B.hp[1], A.hp[2] - B.hp[2]).toFixed(3), bt]; }
      const ext = H.map((sp, i) => sp.g.visible ? +(sp.maxExt).toFixed(3) : null);
      return { t: +t.toFixed(3), gap, ext, hp: sets.map((s) => s ? s.hp.map((v) => +v.toFixed(3)) : null), mw: sets.map((s) => s ? s.mw.map((v) => +v.toFixed(3)) : null) };
    }, t));
  }
  fs.writeFileSync(process.env.OUT || '/dev/stdout', JSON.stringify({ errs, out }));
  await b.close();
})();
