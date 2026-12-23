// node tools/ring_gap.cjs page.html t1,t2,... [car|thr] [outdir]: does a sphincter's ring touch her, as the film's lens sees it (640x360)?
//  daylight: pixels round her whose line of sight passes through the ring's opening (within its wall radius at its plane) and goes on past its
//    band (first hit more than the band's half height beyond the plane, and not the band itself: its lip lies along her): seeing past her through the ring. Reported: how many, and how far
//    (px) the farthest lies from her silhouette (p90 / max over those within 80 px of her).
//  section: on a cut lens, per screen row through her within 15 cm of the ring's plane, px from her silhouette to the first cut face.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const [html, ts, which = 'car', out] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.goto('file://' + path.resolve(html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(500);
  let first = true;
  for (const t of ts.split(',').map(Number)) {
    const r = await p.evaluate(([t, first, which, wantImg]) => { const s = window.__st, D = s.dbg, T = D.THREE, R = D.renderer, sc = D.scene, cam = D.cam;
      if (first) { s.start('play'); s.S.hand = 0; s.play(false); s.follow(false); s.cine(); window.__gx = t - 1.2; }
      for (; window.__gx < t; window.__gx += 1 / 30) s.stepTo(window.__gx); s.stepTo(t);
      const W = 640, H = 360, her = new Set(); D.char.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) her.add(o); });
      const caps = new Set(D.xrCaps), all = []; sc.traverse((o) => { if (o.isMesh || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite) all.push([o, o.visible]); });
      const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null;
      const dq = new T.Scene(), dcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), dm = new T.ShaderMaterial({ uniforms: { tD: { value: null }, n: { value: cam.near }, f: { value: cam.far } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: '#include <packing>\nuniform sampler2D tD; uniform float n, f; varying vec2 vU; void main(){ float d = texture2D(tD, vU).x; float z = -perspectiveDepthToViewZ(d, n, f); gl_FragColor = packDepthToRGBA(clamp(z / 50.0, 0.0, 0.999)); }' });
      dq.add(new T.Mesh(new T.PlaneGeometry(2, 2), dm));
      const dpass = (sel) => { for (const [o, v] of all) o.visible = v && sel(o) && (o.isMesh || o.isSkinnedMesh); const rt = new T.WebGLRenderTarget(W, H); rt.depthTexture = new T.DepthTexture(W, H); rt.depthTexture.type = T.UnsignedIntType;
        R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); const r2 = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4); dm.uniforms.tD.value = rt.depthTexture;
        R.setRenderTarget(r2); R.setClearColor(0xffffff, 1); R.clear(); R.render(dq, dcam); R.readRenderTargetPixels(r2, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose(); r2.dispose();
        const z = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4; z[y * W + x] = 50 * (buf[i] / 255 + buf[i + 1] / 65025 + buf[i + 2] / 16581375 + buf[i + 3] / 4228250625); } return z; };
      const SB = window.__sph[which], bandM = SB.collar && SB.collar.ps && SB.collar.ps.mesh;
      const hz = dpass((o) => her.has(o)), wz = dpass((o) => !her.has(o)), cz = dpass((o) => caps.has(o)), bz = dpass((o) => o === bandM);
      for (const [o, v] of all) o.visible = v; sc.background = bg; sc.fog = fg;
      const S = window.__sph[which], bm = S.collar && S.collar.ps && S.collar.ps.mesh; if (!bm || !bm.visible) return { t, none: true };
      bm.updateMatrixWorld(); const E = bm.matrixWorld.elements, ax = new T.Vector3(E[4], E[5], E[6]).normalize(), c0 = new T.Vector3(E[12], E[13], E[14]).addScaledVector(ax, S.y0 * Math.hypot(E[4], E[5], E[6]));
      const A = bm.geometry.attributes.position, v = new T.Vector3(); let rMax = 0; for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(bm.matrixWorld).sub(c0); const ya = v.dot(ax); if (Math.abs(ya) < 0.03) rMax = Math.max(rMax, Math.sqrt(Math.max(0, v.lengthSq() - ya * ya))); }
      const HV = 0.11, cp = cam.position, fw = new T.Vector3(); cam.getWorldDirection(fw); const inv = cam.projectionMatrixInverse, mw = cam.matrixWorld, d = new T.Vector3();
      const herM = new Uint8Array(W * H), day = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) herM[i] = hz[i] < 49 ? 1 : 0;   // (her whole silhouette, whatever lies in front of her)
      let nDay = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (herM[i]) continue;
        d.set((x + 0.5) / W * 2 - 1, 1 - (y + 0.5) / H * 2, 0.5).applyMatrix4(inv).applyMatrix4(mw).sub(cp).normalize(); const cosA = d.dot(ax); if (Math.abs(cosA) < 0.3) continue;
        const sP = c0.clone().sub(cp).dot(ax) / cosA; if (sP <= 0) continue; const q = cp.clone().addScaledVector(d, sP).sub(c0); if (q.length() > rMax) continue;
        if (bz[i] < 49 && Math.abs(bz[i] - wz[i]) < 0.004) continue;   // (the band itself, its lip lying along her: not seen past)
        const dist = wz[i] < 49 ? wz[i] / d.dot(fw) : 1e9; if (dist > sP + HV / Math.abs(cosA)) { day[i] = 1; nDay++; } }
      // distance (px) from her silhouette, a two-pass chamfer
      const DT = new Float32Array(W * H).fill(1e9); for (let i = 0; i < W * H; i++) if (herM[i]) DT[i] = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x) DT[i] = Math.min(DT[i], DT[i - 1] + 1); if (y) DT[i] = Math.min(DT[i], DT[i - W] + 1); if (x && y) DT[i] = Math.min(DT[i], DT[i - W - 1] + 1.414); if (y && x < W - 1) DT[i] = Math.min(DT[i], DT[i - W + 1] + 1.414); }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (x < W - 1) DT[i] = Math.min(DT[i], DT[i + 1] + 1); if (y < H - 1) DT[i] = Math.min(DT[i], DT[i + W] + 1); if (x < W - 1 && y < H - 1) DT[i] = Math.min(DT[i], DT[i + W + 1] + 1.414); if (y < H - 1 && x) DT[i] = Math.min(DT[i], DT[i + W - 1] + 1.414); }
      const dd = []; for (let i = 0; i < W * H; i++) if (day[i] && DT[i] < 80) dd.push(DT[i]);
      // the section measure: rows through her near the ring's plane, her edge to the first cut face
      const sec = []; let nCap = 0; for (let i = 0; i < W * H; i++) if (cz[i] < 49) nCap++;
      if (nCap > 500) for (let y = 0; y < H; y++) { let a = -1, z = -1; for (let x = 0; x < W; x++) if (herM[y * W + x]) { if (a < 0) a = x; z = x; } if (a < 0) continue;
        for (const [xe, sg] of [[a, -1], [z, 1]]) { const i = y * W + xe; d.set((xe + 0.5) / W * 2 - 1, 1 - (y + 0.5) / H * 2, 0.5).applyMatrix4(inv).applyMatrix4(mw).sub(cp).normalize();
          const pt = cp.clone().addScaledVector(d, hz[i] / d.dot(fw)); if (Math.abs(pt.sub(c0).dot(ax)) > 0.15) continue;
          let g = -1; for (let k = 1; k < 200; k++) { const xx = xe + sg * k; if (xx < 0 || xx >= W) break; if (cz[y * W + xx] < 49) { g = k - 1; break; } } if (g >= 0) sec.push(g); } }
      const srt = (a) => a.slice().sort((x, y) => x - y), q = (a, f) => a.length ? Math.round(srt(a)[Math.floor(f * (a.length - 1))] * 10) / 10 : null;
      return { t, rMax: +rMax.toFixed(3), nDay, dayNear: dd.length, dayP90: q(dd, 0.9), dayMax: q(dd, 1), secN: sec.length, secMed: q(sec, 0.5), secP90: q(sec, 0.9), secMax: q(sec, 1),
        img: wantImg ? Array.from(herM, (h, i) => h ? 1 : day[i] ? 2 : 0) : null }; }, [t, first, which, !!out]);
    first = false;
    if (r.none) { console.log(`t=${t} ring not shown`); continue; }
    console.log(`t=${t} ring r ${r.rMax} | daylight px ${r.nDay} (within 80 px of her ${r.dayNear}): dist p90 ${r.dayP90} max ${r.dayMax} | section rows ${r.secN}: med ${r.secMed} p90 ${r.secP90} max ${r.secMax}`);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `r_${t}.json`), JSON.stringify(r)); } }
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
