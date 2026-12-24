#!/usr/bin/env node
/* Gullet screen gap (r18 clamp batch 2): from the film's lens (cine, no operator shake, clock frozen), stepping the scene continuously at dt (a seek resets
   the flesh), at each time t: per screen row through her silhouette, from her left and right edge outward, the px to the first wall pixel
   whose view depth is no more than DZ past her edge pixel's depth. Scanning on past wall seen deeper behind
   her: the visible gap is the tube seen PAST her, deeper than her edge + DZ; the first wall pixel no deeper than that (at her depth, or the
   wall in front of her round her outline) closes it; none within --max px: counted as --max.
   usage: node tools/gul_gap.cjs --html X --ts 29,31,33 [--dt 0.016667] [--pre 1.5] [--dz 0.04] [--max 60] [--ls k=v,..] [--w 640 --h 360] */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', ts: '29,31,33,35', dt: String(1 / 60), pre: '1.5', dz: '0.04', max: '60', ls: '', w: '640', h: '360' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +o.w, height: +o.h } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (o.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const [k, v] = e.split('='); localStorage.setItem(k, v); } }, o.ls);
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
    const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => { const s = window.__st; s.start('play'); s.S.hand = 0; s.play(false); s.follow(false); s.cine(); window.__rafOff = true; window.__freeze(1e6); });   // (the film's lens as throat_gap.cjs takes it: in 'director' the depth passes read back empty)
  const ts = o.ts.split(',').map(Number).sort((x, y) => x - y), dt = +o.dt, all = [];
  let cur = null;
  for (const t of ts) {
    const r = await p.evaluate(([t, from, dt, W, H, DZ, MX]) => { const s = window.__st, D = s.dbg, T = D.THREE, R = D.renderer, sc = D.scene;
      for (let x = from; x < t - 1e-9; x += dt) { window.__freeze(1e6 + x * 1000); s.stepTo(x); } window.__freeze(1e6 + t * 1000); s.stepTo(t);
      const her = new Set(); D.char.traverse((q) => { if (q.isMesh || q.isSkinnedMesh) her.add(q); });
      const all = []; sc.traverse((q) => { if (q.isMesh || q.isSkinnedMesh || q.isPoints || q.isLine || q.isSprite) all.push([q, q.visible]); });
      const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null;
      // (depth by swapping each drawn object's material for a packed-depth one, skinned where it is skinned: a DepthTexture render target read
      //  back one constant over the whole film frame here, so throat_gap.cjs's depth test passed everywhere)
      const dmS = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide, skinning: true }), dmP = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      const nr = D.cam.near, fr = D.cam.far;
      const dpass = (sel) => { const sw = []; for (const [q, v] of all) { q.visible = v && sel(q) && (q.isMesh || q.isSkinnedMesh); if (q.visible) { sw.push([q, q.material, q.onBeforeRender]); q.material = q.isSkinnedMesh ? dmS : dmP; q.onBeforeRender = () => {}; } }
        const rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4); R.setRenderTarget(rt); R.setClearColor(0xffffff, 1); R.clear(); R.render(sc, D.cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose();
        for (const [q, m, f] of sw) { q.material = m; q.onBeforeRender = f; }
        const z = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, d = (buf[i] / 255 / 16777216 + buf[i + 1] / 255 / 65536 + buf[i + 2] / 255 / 256 + buf[i + 3] / 255) * 255 / 256;   // (r128 unpackRGBAToDepth)
          z[y * W + x] = buf[i] + buf[i + 1] + buf[i + 2] + buf[i + 3] === 1020 ? 1e9 : nr * fr / (fr - d * (fr - nr)); } return z; };
      const hz = dpass((q) => her.has(q)), wz = dpass((q) => !her.has(q) && (q.isMesh || q.isSkinnedMesh) && !(q.material && q.material.transparent)), FAR = 1e8;
      for (const [q, v] of all) q.visible = v; sc.background = bg; sc.fog = fg;
      const gaps = []; let occ = 0, open = 0, rows = 0;
      for (let y = 0; y < H; y++) { let l = -1, rr = -1; for (let x = 0; x < W; x++) if (hz[y * W + x] < FAR) { if (l < 0) l = x; rr = x; } if (l < 0) continue; rows++;
        for (const [e, sg] of [[l, -1], [rr, 1]]) { const ze = hz[y * W + e]; let g = -1;
          for (let k = 1; k <= MX; k++) { const x = e + sg * k; if (x < 0 || x >= W) break; if (hz[y * W + x] < FAR) continue; const w = wz[y * W + x]; if (w >= FAR) continue;
            if (w <= ze + DZ) { g = k - 1; if (w < ze - DZ) occ++; break; } }
          if (g < 0) { gaps.push(MX); open++; } else gaps.push(g); } }
      return { t, rows, gaps, occ, open }; }, [t, cur === null ? t - +o.pre : cur, dt, +o.w, +o.h, +o.dz, +o.max]);
    cur = t + dt;
    const g = r.gaps.slice().sort((x, y) => x - y), md = g.length ? g[g.length >> 1] : -1, p90 = g.length ? g[Math.floor(g.length * 0.9)] : -1;
    console.log(`t=${t} her rows ${r.rows}, sides ${g.length} (closed by wall nearer than her ${r.occ}; tube seen past her for ${o.max}+ px ${r.open}): gap px median ${md} p90 ${p90}`);
    all.push(...r.gaps); }
  const g = all.sort((x, y) => x - y); console.log(`ALL: sides ${g.length}, gap px median ${g.length ? g[g.length >> 1] : -1} p90 ${g.length ? g[Math.floor(g.length * 0.9)] : -1}`);
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
