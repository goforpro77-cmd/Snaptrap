/* ---------- sky modes ----------
   dusk (default): a purple-pink sky dome with streaky lit clouds and a low sun behind the pyramid, warm key, violet fill,
   hazy layered hills. moon / overcast / storm / ash: the old night looks (no dome; the vista sinks into the fog). */
const STRIKES = [1.6, T_SEE + 0.1, T_BURST + 0.02, T_SLASH + 0.02, T_POP + 0.02, T_BITEHIT + 0.02, T_SNAP + 0.03];   // (open20: were literal seconds 5.9, 9.02, 12.32, 15.62, 17.52, 18.78: they stayed behind when a beat was inserted)
let lastStrike = -1;
function lightning(t, real) {
  let f = 0;
  for (const s of STRIKES) { const d = t - s; if (d > 0 && d < 0.5) f = Math.max(f, Math.exp(-d * 14) + 0.6 * Math.exp(-Math.pow((d - 0.18) * 30, 2))); }
  if (t > cardT()) { const c = real % 7.3; if (c < 0.5) f = Math.max(f, Math.exp(-c * 12)); }
  return f;
}
const SUN_DIR = moon.position.clone().sub(moon.target.position).setY(0).normalize().setY(0.16).normalize();   // the sky's sun sits low, on the key light's bearing
const skyU = {
  zen: { value: new THREE.Color(0x0c0828) }, mid: { value: new THREE.Color(0x2c1866) }, hor: { value: new THREE.Color(0xa04878) }, sun: { value: new THREE.Color(0xff8a48) },
  cLit: { value: new THREE.Color(0xe06a98) }, cDark: { value: new THREE.Color(0x3a2068) }, sunDir: { value: SUN_DIR }, time: ENVU.uTime, cloud: { value: 1 }, dim: { value: 1 },
};
const skyDome = LOOK.ps1 ? ps1Sky(skyU, SUN_DIR) : new THREE.Mesh(new THREE.SphereGeometry(240, 40, 20), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`,
  fragmentShader: `uniform vec3 zen; uniform vec3 mid; uniform vec3 hor; uniform vec3 sun; uniform vec3 cLit; uniform vec3 cDark; uniform vec3 sunDir; uniform float time; uniform float cloud; uniform float dim; varying vec3 vD;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * n(p); p = p * 2.03 + vec2(1.7, 9.2); w *= 0.5; } return a; }
    void main(){
      vec3 d = normalize(vD); float e = d.y;
      float sd = max(dot(d, sunDir), 0.0);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.32, e)); c = mix(c, zen, smoothstep(0.28, 0.95, e));
      c = mix(c, hor * 0.55 + vec3(0.12, 0.08, 0.16), smoothstep(0.0, -0.25, e));          // below the horizon: haze
      float glow = pow(sd, 6.0) * smoothstep(0.55, -0.05, e);
      c += sun * (0.55 * glow + 0.9 * pow(sd, 60.0));
      // clouds: long streaks on a plane, lit pink toward the sun, violet away; thinned at the horizon and the zenith
      vec2 uv = d.xz / (e + 0.18) * 1.6; uv = mat2(0.86, -0.5, 0.5, 0.86) * uv; uv.y *= 3.2;
      float cl = fbm(uv * 0.55 + vec2(time * 0.01, 0.0)) * 0.75 + fbm(uv * 2.1 - vec2(time * 0.02, 0.0)) * 0.35;
      float cov = smoothstep(0.47, 0.8, cl) * smoothstep(0.02, 0.14, e) * (1.0 - smoothstep(0.6, 0.95, e)) * cloud;
      float rim = smoothstep(0.5, 0.75, cl) - smoothstep(0.75, 0.95, cl);
      vec3 cc = mix(cDark, cLit, clamp(0.25 + 0.75 * pow(sd, 1.5) + 0.3 * (1.0 - e), 0.0, 1.0));
      cc += sun * rim * pow(sd, 3.0) * 0.6;
      c = mix(c, cc, cov);
      // a few soft low bands near the horizon
      c = mix(c, hor * 1.05, smoothstep(0.08, 0.0, abs(e - 0.05 - 0.02 * sin(d.x * 6.0 + d.z * 4.0))) * 0.35);
      gl_FragColor = vec4(c * dim, 1.0);
    }`,
}));
skyDome.renderOrder = -10; skyDome.frustumCulled = false; noOutline.add(skyDome);
/* under the ground (a free lens below the clearing or round the gut): the earth. The ground is one-sided, so from under it the sky, the
   jungle and the ruins showed through it. An underside to the earth (facing down, the pit's mouth cut out of it) hides what stands on the
   ground, and a dark soil dome round the lens takes the sky's place: packed earth in uneven strata, darker with depth */
const soilDome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), new THREE.ShaderMaterial({
  uniforms: { col: { value: new THREE.Color(0x2a1c12) }, deep: { value: new THREE.Color(0x0a0604) } }, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }`,
  fragmentShader: `uniform vec3 col; uniform vec3 deep; varying vec3 vD;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ vec3 d = normalize(vD); float a = atan(d.z, d.x);
      float strata = n(vec2(a * 3.0, d.y * 22.0 + 2.0 * n(vec2(a * 5.0, d.y * 3.0)))) * 0.6 + n(vec2(a * 14.0, d.y * 60.0)) * 0.4;
      vec3 c = mix(deep, col, smoothstep(-0.85, 0.35, d.y)) * (0.7 + 0.45 * strata);
      gl_FragColor = vec4(c, 1.0); }`,
}));
soilDome.renderOrder = -10; soilDome.frustumCulled = false; soilDome.visible = false; noOutline.add(soilDome);
const earthUnder = new THREE.Mesh(new THREE.RingGeometry(RIM + 0.02, 260, 64, 1), new THREE.MeshBasicMaterial({ color: 0x1e140d, fog: false }));
earthUnder.rotation.x = Math.PI / 2; earthUnder.position.set(PIT.x, -0.05, PIT.z); earthUnder.visible = false; noOutline.add(earthUnder);
const camUnder = () => { const c = cam.position; return c.y < groundH(c.x, c.z) - 0.06; };
// a cool fill from the camera side, so faces turned away from the low sun read violet, not black
const duskFill = new THREE.DirectionalLight(0x8a86e0, 0); duskFill.position.copy(PIT).addScaledVector(away, 8).addScaledVector(side, 3).setY(5); duskFill.target.position.copy(PIT); scene.add(duskFill, duskFill.target);
const faceGlow = new THREE.PointLight(0xff5a3a, 0, 7, 1.6); if (window.__envFace) faceGlow.position.copy(window.__envFace).addScaledVector(window.__envFace.clone().sub(CLEAR_C).setY(0).normalize(), -1.6).setY(1.2); scene.add(faceGlow);
moon.shadow.normalBias = 0.025;                                          // the low dusk sun grazes the flagstones: no acne stripes
const DUSK = { fog: new THREE.Color(0x3c3660), haze: new THREE.Color(0x5e4280), fogMul: 0.32 };
const _fogTmp = new THREE.Color(), _gutSky = new THREE.Color(0xffb4a0), _gutGround = new THREE.Color(0x8a3a30);
S.sky = "dusk";                                                          // the default; 17_game.js restores a saved preference after this runs
function applySky(t, real) {
  const m = S.sky;
  const L = { dusk: [0.32, 0.95, 0.85], moon: [0.1, 1.15, 0.85], overcast: [0.05, 0.0, 2.0], storm: [0.07, 0.15, 1.3], ash: [0.09, 0.25, 1.1] }[m] || [0.1, 1.15, 0.85];
  const f = m === "storm" ? lightning(t, real) : 0;
  const inside = escapeAt === null ? sm(T_SNAP + 0.1, T_IN, t) * (1 - sm(T_AFTER - 0.4, T_AFTER, t)) : 0;
  const dusk = m === "dusk";
  hemi.intensity = (L[0] + f * 0.9) * (1 - (dusk ? 0.85 : 0.6) * inside);
  moon.intensity = (L[1] + f * 2.2) * (1 - inside); moon.color.set(dusk ? 0xffc286 : m === "ash" ? 0xff9a6a : 0xd0dcff);
  hemi.color.set(dusk ? 0x8490b8 : m === "ash" ? 0x7a3a2a : 0xa8b8d8); hemi.groundColor.set(dusk ? 0x3e4228 : 0x30241a);
  // inside the plant the sky is gone: a warm flesh-coloured ambient takes over so she reads instead of going to a dark silhouette
  if (inside > 0.01) { const g = sm(T_GULP - 0.6, T_GULP + 0.4, gulpW(t)) * inside; hemi.color.lerp(_gutSky, g); hemi.groundColor.lerp(_gutGround, g); hemi.intensity = lerp(hemi.intensity, 0.62, g); }
  duskFill.intensity = dusk ? 0.22 * (1 - inside) : 0;
  // the lantern: steady, then on its side, then guttering out in the aftermath
  let lamp = L[2] * (0.92 + 0.08 * Math.sin(real * 23) * Math.sin(real * 7.1));
  if (escapeAt === null && t > T_AFTER + 0.8) { const g = sm(T_AFTER + 0.8, T_AFTER + 2.6, t); lamp *= (1 - g) * (0.62 + 0.38 * sm(-0.45, 0.45, afbm(real * (2.2 + 3 * g), 919))); }   // guttering: an uneven waver, slow enough to read (|sin(real * 155)| strobed at 30 / 60 fps)
  lampLight.intensity = lamp; lantern.userData.core.visible = lamp > 0.05;
  // the pit's own glow catches her once she is near the lip: a soft fill that follows her, never on the ground
  const near = escapeAt === null ? sm(T_EDGE - 0.4, T_HANG, t) * (1 - sm(T_SNAP, T_SNAP + 0.1, t)) : sm(T_EDGE - 0.4, T_HANG, Math.min(t, escapeAt)) * (1 - sm(escapeAt + 0.5, escapeAt + 1.5, t));
  const shadow = S.staging === "clear" ? sm(T_EDGE, T_HANG, t) * (escapeAt === null ? 1 - sm(T_SNAP, T_SNAP + 0.2, t) : 1 - sm(escapeAt, escapeAt + 0.8, t)) : 0;
  pitGlow.intensity += 1.1 * shadow; pitGroup.userData.funnel.material.emissive.setScalar(0.05 * shadow); document.body.classList.toggle("clear", S.staging === "clear");
  herLight.intensity = (1 - shadow) * 0.7 * near * (1 - 0.4 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0)) * (0.85 + 0.15 * Math.sin(real * 9)); herLight.position.copy(char.position).addScaledVector(away, -0.35).add(new V(0, 0.55, 0));
  ashGlow.intensity = m === "ash" ? 1.6 + 0.3 * Math.sin(real * 1.7) : 0;
  moonDisc.visible = (m === "moon" || m === "ash") && inside < 0.5; moonDisc.material.color.set(m === "ash" ? 0xff7a4a : 0xffffff);
  rain.visible = m === "storm"; ash.visible = m === "ash";
  // the dome, the vista, the fog
  const under = S.cam !== "cine" && camUnder(), out = inside < 0.5 && !under;   // (a directed lens is never in the earth)
  skyDome.visible = dusk && out; skyDome.position.copy(cam.position);
  soilDome.visible = earthUnder.visible = under; soilDome.position.copy(cam.position);
  vistaGroup.visible = out; waterfall.grp.visible = out; shafts.forEach((s) => { s.visible = dusk && out; });
  stars.visible = out && (!dusk || true); stars.material.opacity = (dusk ? 0.25 : 1) * (FIX18 ? 0.45 : 1);   // (fix18 r20: dimmed and finer, so they read as sky, not dots)
  faceGlow.intensity = (dusk ? 0.9 : 1.4) * out * (0.8 + 0.2 * Math.sin(real * 1.3)) * (1 + 0.8 * pulse(T_BURST, 1.2, t));
  const stFog = STYLES[S.style].fog;
  // the ink looks (1-bit, handheld, blueprint, thermal) keep their own fog and its full density: the busy ruin sinks into it
  const inkLook = STYLES[S.style].id === 0 || S.style === "gameboy" || S.style === "thermal" || S.style === "blueprint";
  if (dusk && !inkLook) _fogTmp.set(DUSK.fog).lerp(new THREE.Color(stFog), inside); else _fogTmp.set(stFog);
  scene.fog.color.copy(_fogTmp); if (typeof clearCol !== "undefined") clearCol.copy(_fogTmp);
  scene.fog.density = S.fog * (dusk && !inkLook ? lerp(DUSK.fogMul, 1, inside) : 1);
  post.uniforms.edgeFar.value = Math.min(S.fog > 0.005 ? 2.6 / S.fog : 60, inkLook ? 13 : 18);   // no outlines on the far clutter
  // the night looks: the hills are only a slightly darker band in the fog (the post lifts the fog colour a lot, so stay close to it)
  if (dusk) { VISTA.hazeCol.value.copy(DUSK.haze); VISTA.lightCol.value.set(0xffa080); VISTA.dim.value = 1; VISTA.hazeMin.value = 0; }
  else { VISTA.hazeCol.value.set(stFog); VISTA.lightCol.value.set(m === "ash" ? 0x4a1a0a : 0x05080c); VISTA.dim.value = 0.85; VISTA.hazeMin.value = 0.93; }
  mistMat.color.set(dusk ? 0x8a80a8 : 0x9aa6b8); mistMat.opacity = dusk ? 0.22 : 0.55;
  waterfall.wMat.uniforms.light.value.set(dusk ? 0xffd8e8 : 0x8a9ab8); waterfall.wMat.uniforms.dim.value = dusk ? 1 : 0.5;
}
