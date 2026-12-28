(() => { const st = window.__st, D = st.dbg, T = D.T, TH = D.THREE, R = D.renderer, sc = D.scene, cam = D.cam, out = [];
 st.start("director"); st.play(false);
 const W = 480, H = Math.round(480 / (cam.aspect || 16 / 9));
 const rt = new TH.WebGLRenderTarget(W, H); rt.depthTexture = new TH.DepthTexture(W, H);
 const rt2 = new TH.WebGLRenderTarget(W, H);
 const qm = new TH.ShaderMaterial({ uniforms: { d: { value: rt.depthTexture }, n: { value: 0.1 }, f: { value: 100 } },
   vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }",
   fragmentShader: "#include <packing>\nuniform sampler2D d; uniform float n, f; varying vec2 u; void main(){ float z = texture2D(d, u).x; if (z >= 0.999999) { gl_FragColor = vec4(1.); return; } float vz = -perspectiveDepthToViewZ(z, n, f); gl_FragColor = packDepthToRGBA(clamp(vz / 30.0, 0., 0.9999)); }" });
 const qs = new TH.Scene(), qc = new TH.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(new TH.Mesh(new TH.PlaneBufferGeometry(2, 2), qm));
 const buf = new Uint8Array(W * H * 4);
 const depth = (layer) => { const L0 = cam.layers.mask, bg = sc.background, fg = sc.fog; cam.layers.set(layer); sc.background = null;
   R.setRenderTarget(rt); R.clear(); R.render(sc, cam); cam.layers.mask = L0; sc.background = bg;
   qm.uniforms.n.value = cam.near; qm.uniforms.f.value = cam.far; R.setRenderTarget(rt2); R.render(qs, qc); R.readRenderTargetPixels(rt2, 0, 0, W, H, buf); R.setRenderTarget(null);
   const z = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const r = buf[i * 4], g = buf[i * 4 + 1], b = buf[i * 4 + 2], a = buf[i * 4 + 3];
     if (r === 255 && g === 255 && b === 255 && a === 255) { z[i] = 0; continue; } z[i] = (r / 16777216 + g / 65536 + b / 256 + a) / 255 * (255 / 256) * 30; }
   return z; };
 D.char.traverse((o) => o.layers.enable(29)); ((window.__tent && window.__tent.tents) || []).forEach((T) => { for (const m of [T.mesh, T.mesh2]) if (m) m.traverse((o) => o.layers.enable(26)); }); D.pool.traverse((o) => o.layers.enable(27)); sc.traverse((o) => { o.layers.enable(28); }); D.char.traverse((o) => o.layers.disable(28)); D.stomach.traverse((o) => o.layers.enable(30));
 const pos = (i, z) => { const x = i % W, y = (i / W) | 0, ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect;
   return [((x + 0.5) / W * 2 - 1) * tx * z, ((y + 0.5) / H * 2 - 1) * ty * z, z]; };
 const t0 = T.T_CLENCH - 0.2, t1 = T.T_STILL; let k = 0, t = t0;
 while (t < t1) { st.stepTo(t);
  if (k % 8 === 0) { const zh0 = depth(29), zw = depth(30), za = depth(28), zt = depth(26), zh = new Float32Array(zh0); cam.updateMatrixWorld(); const E = cam.matrixWorld.elements, cc = cam.position;
    for (let i = 0; i < zh.length; i++) { if (!zt[i] || (zh0[i] && zh0[i] <= zt[i])) continue; const p = pos(i, zt[i]), wx = cc.x + E[0] * p[0] + E[4] * p[1] - E[8] * p[2], wy = cc.y + E[1] * p[0] + E[5] * p[1] - E[9] * p[2], wz = cc.z + E[2] * p[0] + E[6] * p[1] - E[10] * p[2];
      if (D.bodySD(wx, wy, wz) < 0.06) zh[i] = zt[i]; }
    // (sto19 r20: her and the coils wound on her, one outline: parent's union)
    const pms = []; D.pool.traverse((m) => { if (m.isMesh) { pms.push([m.material, m.material.depthWrite]); m.material.depthWrite = true; } }); const zp = depth(27); pms.forEach(([m, d]) => (m.depthWrite = d)); let con = 0, gap = 0, ex = 0, none = 0, oth = 0; const ds = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const i = y * W + x; if (!zh[i]) continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (const [dx, dy] of nb) { const j = i + dx + dy * W; if (zh[j]) continue;
        const p = pos(i, zh[i]); if (zw[i] && zw[i] < zh[i] - 0.03) { ex++; break; }   // her edge hidden by wall in front: lens side
        const q = i + 3 * dx + 3 * dy * W, zq = zw[q]; if (!zq) { none++; break; } if (zq < zh[i] - 0.03) { ex++; break; }
        if ((za[q] && za[q] < zq - 0.02) || (zp[q] && zp[q] < zq - 0.01)) { oth++; break; } const w = pos(q, zq), dd = Math.hypot(w[0] - p[0], w[1] - p[1], w[2] - p[2]); ds.push(dd); if (dd < 0.03) con++; else gap++; break; } }
    ds.sort((a, b) => a - b); const qd = (f) => ds.length ? Math.round(ds[Math.floor(f * (ds.length - 1))] * 1000) : -1; out.push([+t.toFixed(2), +window.__sto19.pulse(t, 0.5).toFixed(2), con, gap, ex, none, qd(0.1), qd(0.25), qd(0.5), ds.filter((d) => d < 0.1).length, oth]); }
  k++; t = t0 + k * 0.0125; }
 return out; })()
