// node gap.cjs page.html t1,t2,... [outdir] [dt]: from the directed lens, per screen row through her: px from her silhouette's left/right edge
// out to the first cut-wall pixel (caps + gullet/funnel/sphincter walls whose depth is within DZ of her edge's), at 640x360
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [html, ts, out, dtA] = process.argv.slice(2); const dt = +(dtA || 1 / 30);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: '/home/user/Snaptrap/tools/vendor/three-r128.min.js', contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(500);
  const res = [];
  for (const t of ts.split(',').map(Number)) {
    const r = await p.evaluate(([t, dt, t0]) => { const s = window.__st, D = s.dbg, T = D.THREE, R = D.renderer, sc = D.scene;
      if (t0) { s.start('play'); s.S.hand = 0; s.play(false); s.follow(false); s.cine(); window.__gx = t - 1.2; }
      for (; window.__gx < t; window.__gx += dt) s.stepTo(window.__gx); s.stepTo(t);
      const W = 640, H = 360, her = new Set(); D.char.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) her.add(o); });
      const caps = new Set(D.xrCaps), walls = new Set([D.gullet, D.stomach].filter(Boolean)); sc.traverse((o) => { if (o.isMesh && o.material && (o.material === D.gullet.material || o.userData.src || (o.material.name || '').match(/wall|bulb|collar|funnel/i))) walls.add(o); });
      const fun = D.xrCaps.find((c) => c.userData.src && c.userData.src !== D.gullet && c.userData.src !== D.stomach); 
      const all = []; sc.traverse((o) => { if (o.isMesh || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite) all.push([o, o.visible]); });
      const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null;
      const depthMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      const pass = (sel, depth) => { for (const [o, v] of all) o.visible = v && sel(o); const rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4);
        if (depth) sc.overrideMaterial = null; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, D.cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); return buf; };
      const hb = pass((o) => her.has(o)), cb = pass((o) => caps.has(o)), wb = pass((o) => !her.has(o));
      for (const [o, v] of all) o.visible = v; sc.background = bg; sc.fog = fg;
      const mk = (buf) => { const m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4; m[y * W + x] = buf[i + 3] > 20 || buf[i] + buf[i + 1] + buf[i + 2] > 30 ? 1 : 0; } return m; };
      const Hm = mk(hb), Cm = mk(cb), Wm = mk(wb);
      const rows = []; for (let y = 0; y < H; y++) { let a = -1, z = -1; for (let x = 0; x < W; x++) if (Hm[y * W + x]) { if (a < 0) a = x; z = x; } if (a < 0) continue;
        let gl = -1, gr = -1; for (let x = a - 1; x >= 0; x--) if (Cm[y * W + x]) { gl = a - 1 - x; break; } for (let x = z + 1; x < W; x++) if (Cm[y * W + x]) { gr = x - z - 1; break; }
        rows.push([y, a, z, gl, gr]); }
      const img = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) img[i] = Hm[i] ? 1 : Cm[i] ? 2 : Wm[i] ? 3 : 0;
      return { t, rows, img: Array.from(img), cam: D.cam.position.toArray() }; }, [t, dt, res.length === 0]);
    const g = r.rows.filter((q) => q[3] >= 0 && q[4] >= 0), both = g.map((q) => Math.max(q[3], q[4])), all = r.rows.length;
    const srt = (a) => a.slice().sort((x, y) => x - y), md = (a) => a.length ? srt(a)[a.length >> 1] : -1, p90 = (a) => a.length ? srt(a)[Math.floor(a.length * 0.9)] : -1;
    const side = g.flatMap((q) => [q[3], q[4]]);
    console.log(`t=${t} herRows ${all} rowsWallBothSides ${g.length} gap px: median ${md(side)} p90 ${p90(side)} max ${side.length ? Math.max(...side) : -1} | rows with a side >3px: ${g.filter((q) => q[3] > 3 || q[4] > 3).length}`);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `g_${t}.json`), JSON.stringify(r)); }
    res.push(r); }
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
