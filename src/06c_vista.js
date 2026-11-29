/* ---------- the vista: rising jungle floor, a treeline, layered misty hills, a cliff with a waterfall, light shafts ----------
   Far layers are unlit ShaderMaterials with their own haze (fog off), tinted per sky mode by applySky through VISTA.
   They live in noOutline so the outline pass never draws edges along the horizon. */
const VISTA = { hazeCol: { value: new THREE.Color(0x8a6aa8) }, lightCol: { value: new THREE.Color(0xffb090) }, dim: { value: 1 }, hazeMin: { value: 0 }, time: ENVU.uTime };
const vistaGroup = new THREE.Group(); noOutline.add(vistaGroup);
if (!LOOK.ps1) {   // (the PS1 ground mesh already runs out to the rim of the bowl)
  const r = rnd(840);
  /* --- the jungle floor rises away from the clearing into a shallow bowl --- */
  const NR = 12, NA = 120, R0 = 14.5, R1 = 46;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) {
    const u = i / NR, a = (j / NA) * Math.PI * 2, rad = R0 + (R1 - R0) * u * u;
    const x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad;
    const y = (sm(R0 + 1, 34, rad) * 5.5 + sm(R0 + 4, R1, rad) * 3) * (0.55 + 0.9 * efbmJS(x * 0.08, z * 0.08)) - 0.03;
    pos.push(x, y, z); uv.push(x, -z);
    if (i < NR && j < NA) { const a0 = i * (NA + 1) + j, b0 = a0 + NA + 1; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const berm = new THREE.Mesh(g, M.ground); berm.receiveShadow = true; scene.add(berm);
  window.__bermY = (x, z) => { const rad = Math.hypot(x - CLEAR_C.x, z - CLEAR_C.z); return rad < R0 ? 0 : (sm(R0 + 1, 34, rad) * 5.5 + sm(R0 + 4, R1, rad) * 3) * (0.55 + 0.9 * efbmJS(x * 0.08, z * 0.08)); };
}
/* --- skyline layers: a near treeline, three rows of hills, far mountains; each a ring strip with a bumpy crest --- */
const vistaMat = (base, top, haze, fogBottom) => new THREE.ShaderMaterial({
  uniforms: { hazeCol: VISTA.hazeCol, lightCol: VISTA.lightCol, dim: VISTA.dim, hazeMin: VISTA.hazeMin, cBase: { value: new THREE.Color(base) }, cTop: { value: new THREE.Color(top) }, haze: { value: haze }, fogB: { value: fogBottom } },
  vertexShader: `attribute float crest; varying float vC; varying vec3 vW; void main(){ vC = crest; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 hazeCol; uniform vec3 lightCol; uniform float dim; uniform float hazeMin; uniform vec3 cBase; uniform vec3 cTop; uniform float haze; uniform float fogB; varying float vC; varying vec3 vW;
    float h(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      float tex = h(vW.xz * 0.6 + vW.y * 1.3) * 0.12 + h(vW.xz * 0.15 + vW.y * 0.4) * 0.1;
      vec3 c = mix(cBase, cTop, smoothstep(0.0, 1.0, vC)) * (0.9 + tex);
      c += lightCol * 0.12 * smoothstep(0.8, 1.0, vC);                  // the crest catches the last light
      float mist = haze + (1.0 - haze) * fogB * (1.0 - smoothstep(0.0, 0.55, vC));
      gl_FragColor = vec4(mix(c, hazeCol, clamp(max(mist, hazeMin), 0.0, 1.0)) * dim, 1.0);
    }`,
  fog: false, depthWrite: true,
});
const skyline = (rad, y0, hBase, hVar, freq, bumps, seed, mat, gapAz, gapW) => {
  const N = 220, pos = [], cr = [], idx = [], q = rnd(seed);
  const ph = [q() * 6, q() * 6, q() * 6, q() * 6];
  for (let j = 0; j <= N; j++) {
    const a = (j / N) * Math.PI * 2;
    let hh = hBase + hVar * (0.5 * Math.sin(a * freq + ph[0]) + 0.3 * Math.sin(a * freq * 2.3 + ph[1]) + 0.2 * Math.sin(a * freq * 5.7 + ph[2]));
    hh += bumps * Math.abs(Math.sin(a * 140 + ph[3])) * (0.6 + 0.4 * Math.sin(a * 33));       // tree crowns along the crest
    if (gapAz !== undefined) { const d = Math.abs(Math.atan2(Math.sin(a - gapAz), Math.cos(a - gapAz))); hh *= 0.35 + 0.65 * sm(gapW * 0.5, gapW, d); }
    const x = CLEAR_C.x + Math.cos(a) * rad, z = CLEAR_C.z + Math.sin(a) * rad;
    pos.push(x, y0, z, x, y0 + hh, z); cr.push(0, 1);
    if (j < N) { const b = j * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("crest", new THREE.Float32BufferAttribute(cr, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.material.side = THREE.DoubleSide; vistaGroup.add(m); return m;
};
const WF = at(29, -21), WF_AZ = Math.atan2(WF.z - CLEAR_C.z, WF.x - CLEAR_C.x);
if (LOOK.ps1) ps1Vista(); else {
skyline(205, -8, 40, 16, 3, 0, 11, vistaMat(0x6a5a8a, 0x8a74a8, 0.62, 0.3));               // far mountains
skyline(150, -6, 24, 10, 5, 1.2, 12, vistaMat(0x3e5a5a, 0x5a7a6a, 0.48, 0.6));             // third hills
skyline(110, -4, 22, 9, 7, 1.6, 13, vistaMat(0x2e4a3a, 0x4a6a44, 0.36, 0.7));              // second hills
skyline(75, -3, 15, 6, 9, 2.0, 14, vistaMat(0x23402c, 0x3e6236, 0.24, 0.8));               // first hills
skyline(44, -1, 13, 4, 13, 2.4, 15, vistaMat(0x1a3220, 0x37582e, 0.1, 0.85), WF_AZ, 0.32);  // the treeline around the bowl, parted for the falls
}
/* --- the cliff and the waterfall, framed left of the pyramid --- */
const waterfall = LOOK.ps1 ? ps1Waterfall() : (() => {
  const grp = new THREE.Group(); scene.add(grp); const grpN = new THREE.Group(); noOutline.add(grpN);
  const yaw = Math.atan2(CLEAR_C.x - WF.x, CLEAR_C.z - WF.z); grp.position.copy(WF); grp.rotation.y = yaw; grpN.position.copy(WF); grpN.rotation.y = yaw;
  const H = 21, Wd = 17;
  // cliff: a displaced grid, stepped ledges, mossy tops (fogged like the rest of the near world)
  const cg = new THREE.PlaneGeometry(Wd, H + 4, 34, 40); const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + (H + 4) / 2 - 2; const ledge = Math.floor(y / 2.6) * 0.5; const n = efbmJS(x * 0.35, y * 0.35);
    const notch = Math.exp(-x * x / 3.0) * 1.8;                           // the channel the water has cut
    p.setXYZ(i, x, y, (n - 0.5) * 2.4 - ledge * 0.3 + Math.abs(x) * Math.abs(x) * 0.035 - notch + Math.sin(y * 2.2 + x) * 0.15); }
  cg.computeVertexNormals();
  const cliff = new THREE.Mesh(cg, envMat({ color: 0x9a90a0, map: stoneTex, tri: 0.3, moss: 0.95, low: 0.25, mossCol: 0x4a6a32 })); cliff.position.z = -1.0; grp.add(cliff);
  const capR = rnd(41);
  // the water: two scrolling sheets (fast streaks over a slower body), soft edges
  const wMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: waterTex }, time: { value: 0 }, light: { value: new THREE.Color(0xffd0e0) }, dim: { value: 1 } }]),
    vertexShader: `varying vec2 vUv; #include <fog_pars_vertex>
      void main(){ vUv = uv; vec3 p = position; p.z += sin(uv.y * 9.0) * 0.12 + (1.0 - uv.y) * (1.0 - uv.y) * 1.2; vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
      }`.replace(/#include <fog_pars_vertex>/, "\n#include <fog_pars_vertex>\n").replace(/#include <fog_vertex>/, "\n#include <fog_vertex>\n"),
    fragmentShader: `uniform sampler2D map; uniform float time; uniform vec3 light; uniform float dim; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        vec3 a = texture2D(map, vec2(vUv.x * 1.3, vUv.y * 2.5 + time * 1.1)).rgb, b = texture2D(map, vec2(vUv.x * 0.7 + 0.3, vUv.y * 1.2 + time * 0.55)).rgb;
        vec3 c = mix(a, b, 0.45) * light * 1.05;
        c = mix(c, vec3(0.92, 0.94, 1.0), smoothstep(0.25, 0.0, vUv.y) * 0.7);        // white water at the foot
        gl_FragColor = vec4(c * dim, edge * (0.82 + 0.18 * a.r));
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.2, H, 1, 24), wMat); sheet.position.set(0, H / 2 - 0.2, 0.4); grpN.add(sheet);
  const sheet2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, H * 0.6, 1, 12), wMat); sheet2.position.set(2.3, H * 0.3 + 1.2, 0.2); sheet2.rotation.y = -0.2; grpN.add(sheet2);   // a thinner second fall off a ledge
  // plunge pool and the rocks around it
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshLambertMaterial({ color: 0x3a4a68, emissive: 0x1a2236 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.25, 2.6); grp.add(pool);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI + capR() * 0.3, rr = 4 + capR() * 1.2; const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + capR() * 0.9, 0), M.rock); b.position.set(Math.cos(a) * rr, 0.4, 2.6 + Math.sin(a) * rr * 0.6); b.rotation.set(capR() * 3, capR() * 3, 0); grp.add(b); }
  // spray: soft billboards rising and drifting off the foot of the falls (positions animated in the vertex shader)
  const SN = 70, sp = new Float32Array(SN * 3), sd = new Float32Array(SN);
  for (let i = 0; i < SN; i++) { sp.set([(hash(i, 1) - 0.5) * 5, 0.3, 1.6 + hash(i, 2) * 2.5], i * 3); sd[i] = hash(i, 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("seed", new THREE.BufferAttribute(sd, 1));
  const sMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: softTex }, time: ENVU.uTime, col: { value: new THREE.Color(0xd8d4f0) }, dim: VISTA.dim, scale: { value: 300 } },
    vertexShader: `attribute float seed; uniform float time; uniform float scale; varying float vA;
      void main(){ float ph = fract(time * (0.07 + 0.05 * seed) + seed); vec3 p = position; p.y += ph * 7.0; p.x += sin(time * 0.3 + seed * 20.0) * 1.2 * ph; p.z += ph * 2.0;
        vA = sin(ph * 3.14159) * 0.55; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = scale * (1.5 + 3.0 * ph) / -mv.z; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; uniform float dim; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(col * dim, a); }`,
    transparent: true, depthWrite: false,
  });
  const spray = new THREE.Points(sg, sMat); spray.frustumCulled = false; grpN.add(spray);
  // jungle on the cliff top and its shoulders
  const tops = []; for (let k = 0; k < 18; k++) tops.push([(capR() - 0.5) * Wd * 1.1, H - 0.8 + capR() * 1.2, -1.5 - capR() * 3, capR() * 6, 2.5 + capR() * 2, [0x2e5a2a, 0x3a6a30, 0x46723a][k % 3]]);
  const tg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), MJ.canopy, tops.length); const c = new THREE.Color();
  tops.forEach((tp, i) => { tg.setMatrixAt(i, mat4(tp[0], tp[1], tp[2], 0, tp[3], 0, tp[4], tp[4] * 0.7, tp[4])); tg.setColorAt(i, c.set(tp[5])); }); grp.add(tg);
  for (let k = 0; k < 14; k++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2 + capR() * 6, 3), M.vineDark); const x = (capR() - 0.5) * Wd * 0.9; if (Math.abs(x) < 2.2) continue; v.position.set(x, H - 2.5 - capR() * 2, 0.6 + Math.abs(x) * 0.05); grp.add(v); }
  return { grp, wMat, sMat };
})();
/* --- light shafts: long additive wedges slanting in from the low sun behind the pyramid --- */
const shaftTex = canvasTex(64, 256, (g, w, h) => { const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, "rgba(255,255,255,0)"); grd.addColorStop(0.5, "rgba(255,255,255,1)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(0.25, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,1)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = v; g.fillRect(0, 0, w, h); });
shaftTex.wrapS = shaftTex.wrapT = THREE.ClampToEdgeWrapping;
const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, color: 0xffa070, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const shafts = [];
{ const q = rnd(901); const sunDir = away.clone().multiplyScalar(-1).addScaledVector(side, -0.4).setY(0.55).normalize();
  for (let k = 0; k < 7; k++) {
    const base = at(5 + q() * 9, -9 + q() * 15, 0); const len = 22 + q() * 8, wdt = 1.2 + q() * 2.2;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, len), shaftMat);
    const mid = base.clone().addScaledVector(sunDir, len / 2);
    m.position.copy(mid);
    m.quaternion.setFromUnitVectors(new V(0, 1, 0), sunDir); m.rotateY(q() * 3);
    m.userData = { ph: q() * 6, o: 0.6 + q() * 0.6 }; noOutline.add(m); shafts.push(m);
    envBlock(m, null, base.clone().addScaledVector(sunDir, 3), 1.5);
  }
}
envTickers.push((t, real) => {
  waterfall.wMat.uniforms.time.value = real; if (waterfall.tick) waterfall.tick(real);
  shafts.forEach((m) => { m.material.opacity = 0.12; m.visible = VISTA.shafts > 0; m.scale.x = 1 + 0.15 * Math.sin(real * 0.3 + m.userData.ph); });
});
VISTA.shafts = 1;
