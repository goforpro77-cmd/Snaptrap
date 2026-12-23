// node tools/throat_gap.cjs page.html t1,t2,... [outdir] [dt]: from the film's lens, per screen row through her: px from her silhouette's left/right
// edge out to the first wall pixel that touches her: a section's cut face, or any surface no deeper than 10 cm behind her edge (else it is
// the tube seen past her: daylight). At 640x360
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
      const caps = new Set(D.xrCaps), walls = new Set([D.gullet, D.stomach].filter(Boolean)); sc.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && !her.has(o) && !caps.has(o)) walls.add(o); });
      const fun = D.xrCaps.find((c) => c.userData.src && c.userData.src !== D.gullet && c.userData.src !== D.stomach); 
      const all = []; sc.traverse((o) => { if (o.isMesh || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite) all.push([o, o.visible]); });
      const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null;
      const depthMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      const dq = new T.Scene(), dcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), dm = new T.ShaderMaterial({ uniforms: { tD: { value: null }, n: { value: D.cam.near }, f: { value: D.cam.far } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: '#include <packing>\nuniform sampler2D tD; uniform float n, f; varying vec2 vU; void main(){ float d = texture2D(tD, vU).x; float z = -perspectiveDepthToViewZ(d, n, f); gl_FragColor = packDepthToRGBA(clamp(z / 50.0, 0.0, 0.999)); }' });
      dq.add(new T.Mesh(new T.PlaneGeometry(2, 2), dm));
      const dpass = (sel) => { for (const [o, v] of all) o.visible = v && sel(o); const rt = new T.WebGLRenderTarget(W, H); rt.depthTexture = new T.DepthTexture(W, H); rt.depthTexture.type = T.UnsignedIntType;
        R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, D.cam); const r2 = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4); dm.uniforms.tD.value = rt.depthTexture;
        R.setRenderTarget(r2); R.setClearColor(0xffffff, 1); R.clear(); R.render(dq, dcam); R.readRenderTargetPixels(r2, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); r2.dispose();
        const z = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4; z[y * W + x] = 50 * (buf[i] / 255 + buf[i + 1] / 65025 + buf[i + 2] / 16581375 + buf[i + 3] / 4228250625); } return z; };
      const pass = (sel, depth) => { for (const [o, v] of all) o.visible = v && sel(o); const rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4);
        if (depth) sc.overrideMaterial = null; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, D.cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); return buf; };
      const hb = pass((o) => her.has(o)), cb = pass((o) => caps.has(o)), wb = pass((o) => !her.has(o)), hz = dpass((o) => her.has(o)), wz = dpass((o) => !her.has(o) && walls.has(o) || caps.has(o));
      for (const [o, v] of all) o.visible = v; sc.background = bg; sc.fog = fg;
      const mk = (buf) => { const m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4; m[y * W + x] = buf[i + 3] > 20 || buf[i] + buf[i + 1] + buf[i + 2] > 30 ? 1 : 0; } return m; };
      const Hm = mk(hb), Cm = mk(cb), Wm = mk(wb);
      const rows = []; for (let y = 0; y < H; y++) { let a = -1, z = -1; for (let x = 0; x < W; x++) if (Hm[y * W + x]) { if (a < 0) a = x; z = x; } if (a < 0) continue;
        const DZ = 0.1, hit = (x, ze) => Cm[y * W + x] || (wz[y * W + x] < ze + DZ && wz[y * W + x] < 49);
        let gl = -1, gr = -1; const za = hz[y * W + a], zz = hz[y * W + z]; for (let x = a - 1; x >= 0; x--) if (hit(x, za)) { gl = a - 1 - x; break; } for (let x = z + 1; x < W; x++) if (hit(x, zz)) { gr = x - z - 1; break; }
        rows.push([y, a, z, gl, gr]); }
      const img = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) img[i] = Hm[i] ? 1 : Cm[i] ? 2 : Wm[i] ? 3 : 0;
      let ring = null; const rm = window.__sph && window.__sph.car && window.__sph.car.collar && window.__sph.car.collar.ps && window.__sph.car.collar.ps.mesh;
      if (rm) { rm.updateMatrixWorld(); const A = rm.geometry.attributes.position, v = new T.Vector3(); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9, n = 0;
        for (let i = 0; i < A.count; i += 3) { v.fromBufferAttribute(A, i).applyMatrix4(rm.matrixWorld).project(D.cam); if (v.z > 1 || v.z < -1) continue; const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); n++; }
        if (n) ring = [x0, y0, x1, y1].map(Math.round); }
      return { t, rows, ring, img: Array.from(img), cam: D.cam.position.toArray() }; }, [t, dt, res.length === 0]);
    const g = r.rows.filter((q) => q[3] >= 0 && q[4] >= 0), both = g.map((q) => Math.max(q[3], q[4])), all = r.rows.length;
    const srt = (a) => a.slice().sort((x, y) => x - y), md = (a) => a.length ? srt(a)[a.length >> 1] : -1, p90 = (a) => a.length ? srt(a)[Math.floor(a.length * 0.9)] : -1;
    const side = g.flatMap((q) => [q[3], q[4]]);
    const rr = r.ring ? r.rows.filter((q) => q[0] >= r.ring[1] && q[0] <= r.ring[3] && q[3] >= 0 && q[4] >= 0).flatMap((q) => [q[3], q[4]]) : []; console.log(`ring ${JSON.stringify(r.ring)} ringRows ${rr.length / 2} med ${md(rr)} p90 ${p90(rr)} max ${rr.length ? Math.max(...rr) : -1} >3px ${rr.filter((g) => g > 3).length} | t=${t} herRows ${all} rowsWallBothSides ${g.length} gap px: median ${md(side)} p90 ${p90(side)} max ${side.length ? Math.max(...side) : -1} | rows with a side >3px: ${g.filter((q) => q[3] > 3 || q[4] > 3).length}`);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `g_${t}.json`), JSON.stringify(r)); }
    res.push(r); }
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
