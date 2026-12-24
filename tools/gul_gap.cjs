#!/usr/bin/env node
/* Gullet screen gap (r18 clamp batch 2): from the film's lens (cine, no operator shake, clock frozen), stepping the scene continuously at dt (a seek resets
   the flesh), at each time t: from every pixel of her silhouette's outline, the px to the nearest wall pixel whose view depth is no more
   than DZ past that outline pixel's depth (batch 3; it was a left / right scan per screen row). Passing over wall seen deeper behind
   her: the visible gap is the tube seen PAST her, deeper than her edge + DZ; the first wall pixel no deeper than that (at her depth, or the
   wall in front of her round her outline) closes it; none within --max px: counted as --max.
   Section shots (15b mode 2) are measured too (batch 3): the depth pass honours the section clip.
   usage: node tools/gul_gap.cjs --html X --ts 29,31,33 [--dt 0.016667] [--pre 1.5] [--dz 0.04] [--max 60] [--ls k=v,..] [--w 640 --h 360] */
const { chromium } = require('playwright'); const path = require('path');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', ts: '29,31,33,35', dt: String(1 / 60), pre: '1.5', dz: '0.04', max: '60', dump: '', ls: '', w: '640', h: '360' };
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
    const r = await p.evaluate(([t, from, dt, W, H, DZ, MX, DUMP]) => { const s = window.__st, D = s.dbg, T = D.THREE, R = D.renderer, sc = D.scene;
      for (let x = from; x < t - 1e-9; x += dt) { window.__freeze(1e6 + x * 1000); s.stepTo(x); } window.__freeze(1e6 + t * 1000); s.stepTo(t);
      const her = new Set(); D.char.traverse((q) => { if (q.isMesh || q.isSkinnedMesh) her.add(q); });
      const all = []; sc.traverse((q) => { if (q.isMesh || q.isSkinnedMesh || q.isPoints || q.isLine || q.isSprite) all.push([q, q.visible]); });
      const bg = sc.background, fg = sc.fog; sc.background = null; sc.fog = null;
      // (depth by swapping each drawn object's material for a packed-depth one, skinned where it is skinned: a DepthTexture render target read
      //  back one constant over the whole film frame here, so throat_gap.cjs's depth test passed everywhere)
      const dmS = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide, skinning: true }), dmP = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
      const nr = D.cam.near, fr = D.cam.far;
      // (batch 3: the section shots. A material 15b hooked (userData.xr) discards what its section / cutaway cuts away (xrCut over the live
      //  XRU uniforms); its depth stand-in does the same, so the cut-away half of the wall is not taken for wall in front of her)
      const XG = `uniform float uXMode; uniform vec3 uXA; uniform vec3 uXB; uniform vec3 uXR; uniform vec3 uXP; uniform vec3 uXN; uniform vec3 uXT; uniform vec3 uXL; uniform float uXW; uniform float uXOff;
float xrCut(vec3 p) { if (uXMode < 0.5) return -1.0;
  if (uXMode < 1.5) { vec3 v = uXB - uXA; float l2 = max(dot(v, v), 1e-6); float xu = dot(p - uXA, v) / l2; float r = mix(uXR.x, uXR.y, clamp(xu, 0.0, 1.0)) * uXR.z, d = length(p - uXA - v * clamp(xu, 0.0, 1.0));
    return min(min(r - d, xu * 4.0), (1.0 - xu) * 0.6); }
  vec3 q = p - uXP; float a = dot(q, uXT), off = length(q - uXT * a); return min(min(dot(q, uXN) + 0.5 * (1.0 - uXL.z), uXL.x - abs(a)), uXL.y - off); }`;
      const XU = D.XRU, xrMats = new Map(), xrMat = (m) => { const off = m.userData.xrOff || { value: 0 }; let q = xrMats.get(off); if (q) return q;
        q = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uXMode: XU.uXMode, uXA: XU.uXA, uXB: XU.uXB, uXR: XU.uXR, uXP: XU.uXP, uXN: XU.uXN, uXT: XU.uXT, uXL: XU.uXL, uXW: XU.uXW, uXOff: off },
          vertexShader: 'varying vec3 vW;\nvoid main() { vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n  p = instanceMatrix * p;\n#endif\n  vec4 w = modelMatrix * p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: '#include <packing>\n' + XG + '\nvarying vec3 vW;\nvoid main() { if (uXMode > 0.5 && uXOff < 0.5 && xrCut(vW) > -(uXMode < 1.5 ? 0.5 * uXW : 0.0)) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' });
        xrMats.set(off, q); return q; };
      const dpass = (sel) => { const sw = []; for (const [q, v] of all) { q.visible = v && sel(q) && (q.isMesh || q.isSkinnedMesh); if (q.visible) { sw.push([q, q.material, q.onBeforeRender]); q.material = q.isSkinnedMesh ? dmS : q.material && q.material.userData && q.material.userData.xr ? xrMat(q.material) : dmP; q.onBeforeRender = () => {}; } }
        const rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4); R.setRenderTarget(rt); R.setClearColor(0xffffff, 1); R.clear(); R.render(sc, D.cam); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); rt.dispose();
        for (const [q, m, f] of sw) { q.material = m; q.onBeforeRender = f; }
        const z = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, d = (buf[i] / 255 / 16777216 + buf[i + 1] / 255 / 65536 + buf[i + 2] / 255 / 256 + buf[i + 3] / 255) * 255 / 256;   // (r128 unpackRGBAToDepth)
          z[y * W + x] = buf[i] + buf[i + 1] + buf[i + 2] + buf[i + 3] === 1020 ? 1e9 : nr * fr / (fr - d * (fr - nr)); } return z; };
      const hz = dpass((q) => her.has(q)), wz = dpass((q) => !her.has(q) && (q.isMesh || q.isSkinnedMesh) && !(q.material && q.material.transparent)), FAR = 1e8;
      for (const [q, v] of all) q.visible = v; sc.background = bg; sc.fog = fg;
      // (batch 3: from every pixel of her outline (hers, with a non-hers 4-neighbour), the px to the nearest wall pixel no deeper than her edge
      //  + DZ, searched in square rings out to MX: it does not care which way she lies across the frame (the row scan only read her sides
      //  when she stood upright in it, and her head and feet when she lay across the section shots)
      const gaps = []; let occ = 0, open = 0, rows = 0; const isH = (x, y) => x >= 0 && y >= 0 && x < W && y < H && hz[y * W + x] < FAR;
      for (let y = 0; y < H; y++) { let any = false; for (let x = 0; x < W; x++) { if (!isH(x, y)) continue; any = true;
          if (isH(x - 1, y) && isH(x + 1, y) && isH(x, y - 1) && isH(x, y + 1)) continue;
          const ze = hz[y * W + x]; let g = -1;
          for (let r = 1; r <= MX && g < 0; r++) for (let dy = -r; dy <= r && g < 0; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; const st = Math.abs(dy) === r ? 1 : 2 * r;
            for (let dx = -r; dx <= r; dx += st) { const xx = x + dx; if (xx < 0 || xx >= W || hz[yy * W + xx] < FAR) continue; const w = wz[yy * W + xx]; if (w <= ze + DZ) { g = r - 1; if (w < ze - DZ) occ++; break; } } }
          if (g < 0) { gaps.push(MX); open++; } else gaps.push(g); }
        if (any) rows++; }
      let img = null; if (DUMP) { img = new Array(W * H); for (let i = 0; i < W * H; i++) img[i] = hz[i] < FAR ? 1 : wz[i] >= FAR ? 0 : 2; }   // (her 1, wall 2: the depth below as a shade)
      return { t, rows, gaps, occ, open, xm: D.XRU.uXMode.value, img, hz: DUMP ? Array.from(hz, (v) => v > 1e8 ? -1 : +v.toFixed(3)) : null, wz: DUMP ? Array.from(wz, (v) => v > 1e8 ? -1 : +v.toFixed(3)) : null }; }, [t, cur === null ? t - +o.pre : cur, dt, +o.w, +o.h, +o.dz, +o.max, !!o.dump]);
    cur = t + dt;
    const g = r.gaps.slice().sort((x, y) => x - y), md = g.length ? g[g.length >> 1] : -1, p90 = g.length ? g[Math.floor(g.length * 0.9)] : -1;
    if (o.dump && r.img) { const fs = require('fs'); fs.mkdirSync(o.dump, { recursive: true }); const W = +o.w, H = +o.h, px = Buffer.alloc(W * H * 3);
      for (let i = 0; i < W * H; i++) { const k = r.img[i], z = k === 1 ? r.hz[i] : r.wz[i], sh = z > 0 ? Math.max(30, 255 - Math.round(z * 60)) : 0; if (k === 1) { px[i * 3] = sh; px[i * 3 + 1] = sh; px[i * 3 + 2] = sh; } else if (k === 2) { px[i * 3] = sh; } }
      fs.writeFileSync(path.join(o.dump, `gap_${t}.ppm`), Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px])); }
    console.log(`t=${t} (x-ray mode ${r.xm}) her rows ${r.rows}, outline px ${g.length} (closed by wall nearer than her ${r.occ}; nothing closing within ${o.max} px ${r.open}): gap px median ${md} p90 ${p90}`);
    all.push(...r.gaps); }
  const g = all.sort((x, y) => x - y); console.log(`ALL: outline px ${g.length}, gap px median ${g.length ? g[g.length >> 1] : -1} p90 ${g.length ? g[Math.floor(g.length * 0.9)] : -1}`);
  await b.close(); })().catch((e) => { console.error(e); process.exit(3); });
