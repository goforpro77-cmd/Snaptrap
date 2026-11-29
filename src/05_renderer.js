/* ---------- renderer / scenes ---------- */
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;                          // 2x2 PCF: soft enough edges at the pixel sizes we render, still cheap
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, S.fog);
const overlay = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(55, 1, 0.05, 260);              // far enough for the hills and the sky dome
const SPH = new THREE.SphereGeometry(1, 18, 12);
const lam = (color, map) => new THREE.MeshLambertMaterial({ color, map: map || null });

/* ---------- environment materials ----------
   envMat() is a Lambert material with optional shader extras, all driven by one shared time uniform:
     tri:   triplanar world-space mapping of `map` (metres per tile = 1/tri), so any block or slab looks carved, not stretched
     moss:  moss creeps over up-facing surfaces and low on walls, broken up by world-space noise
     wind:  vertex sway that grows with the square of local height (plants, fronds, vines); per-instance phase
     ground:darker, damper earth near the maw, mossy blotches, scuffed path
   The extras are compiled in through onBeforeCompile; setSnap (15_post.js) chains onto it for the ps1 vertex snap. */
const ENVU = { uTime: { value: 0 }, uGust: { value: 1 } };
const ENV_GLSL_NOISE = `
  float eh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float en(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(eh(i), eh(i + vec2(1.0, 0.0)), f.x), mix(eh(i + vec2(0.0, 1.0)), eh(i + vec2(1.0, 1.0)), f.x), f.y); }
  float efbm(vec2 p){ return 0.55 * en(p) + 0.3 * en(p * 2.3 + 7.1) + 0.15 * en(p * 5.1 + 3.7); }`;
function envMat(o) {
  const m = new THREE.MeshLambertMaterial({ color: o.color !== undefined ? o.color : 0xffffff, map: o.map || null, vertexColors: !!o.vcol, side: o.side || THREE.FrontSide, emissive: o.emissive || 0x000000 });
  const key = "env:" + [o.tri || 0, o.moss || 0, o.wind || 0, o.ground ? 1 : 0, o.mossCol || 0, o.low || 0, o.hang ? 1 : 0].join(",");
  m.userData.envKey = key;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = ENVU.uTime; sh.uniforms.uGust = ENVU.uGust;
    sh.uniforms.uTri = { value: o.tri || 0.5 }; sh.uniforms.uMoss = { value: o.moss || 0 }; sh.uniforms.uWind = { value: o.wind || 0 };
    sh.uniforms.uMossCol = { value: new THREE.Color(o.mossCol || 0x5f7a38) }; sh.uniforms.uLow = { value: o.low !== undefined ? o.low : 0.45 };
    sh.vertexShader = "uniform float uTime; uniform float uGust; uniform float uWind; varying vec3 vWP; varying vec3 vWN;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        ${o.wind ? `{
          vec3 ip = modelMatrix[3].xyz;
          #ifdef USE_INSTANCING
            ip += instanceMatrix[3].xyz;
          #endif
          float ph = dot(ip, vec3(0.37, 0.0, 0.61));
          float hh = ${o.hang ? "max(-position.y, 0.0)" : "max(position.y, 0.0) + 0.35 * length(position.xz)"};
          float k = uWind * uGust * hh * hh;
          float sw = sin(uTime * 1.6 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7 + position.x * 0.8) * 0.3 + sin(uTime * 5.3 + position.z * 2.0 + ph) * 0.1;
          transformed.x += sw * k; transformed.z += cos(uTime * 1.2 + ph * 1.3) * 0.5 * k; transformed.y -= abs(sw) * 0.15 * k;
        }` : ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 wp = vec4(transformed, 1.0); vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
          #endif
          vWP = (modelMatrix * wp).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
    let fs = "uniform float uTime; uniform float uTri; uniform float uMoss; uniform vec3 uMossCol; uniform float uLow; varying vec3 vWP; varying vec3 vWN;\n" + ENV_GLSL_NOISE + "\n" + sh.fragmentShader;
    if (o.tri) fs = fs.replace("#include <map_fragment>", `{
        vec3 bw = pow(abs(vWN), vec3(4.0)); bw /= dot(bw, vec3(1.0));
        vec4 tx = texture2D(map, vWP.zy * uTri) * bw.x + texture2D(map, vWP.xz * uTri + 0.37) * bw.y + texture2D(map, vWP.xy * uTri + 0.71) * bw.z;
        diffuseColor *= tx; }`);
    fs = fs.replace("#include <color_fragment>", `#include <color_fragment>
      {
        float n = efbm(vWP.xz * 0.45 + vWP.y * 0.3);
        ${o.moss ? `float up = vWN.y;
        float m = smoothstep(0.25, 0.75, up + (n - 0.5) * 1.1) + smoothstep(1.4, 0.0, vWP.y + (n - 0.5) * 1.6) * 0.7 * (1.0 - abs(up));
        m = clamp(m, 0.0, 1.0) * uMoss;
        diffuseColor.rgb = mix(diffuseColor.rgb, uMossCol * (0.65 + 0.7 * en(vWP.xz * 3.1 + vWP.y)), m);` : ""}
        ${o.ground ? `
        float dPit = length(vWP.xz - vec2(${PIT.x.toFixed(3)}, ${PIT.z.toFixed(3)}));
        float mossy = smoothstep(0.52, 0.72, efbm(vWP.xz * 0.21 + 3.0)) * smoothstep(3.5, 7.0, dPit);
        diffuseColor.rgb = mix(diffuseColor.rgb, uMossCol * (0.7 + 0.5 * en(vWP.xz * 4.0)), mossy * 0.75);
        diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(${(RIM + 0.1).toFixed(2)}, ${(RIM + 2.6).toFixed(2)}, dPit));
        diffuseColor.rgb *= mix(vec3(0.82, 0.8, 0.88), vec3(1.0), smoothstep(0.25, 0.65, efbm(vWP.xz * 0.09)));` : ""}
        ${o.low ? `diffuseColor.rgb *= mix(1.0 - uLow, 1.0, smoothstep(0.0, 1.6, vWP.y + n * 0.4));` : ""}
      }`);
    sh.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/* PS1 set: a plain Lambert (per-vertex lighting) with a small painted map and baked vertex colours; optional alpha test and the same
   vertex-shader wind as envMat. No fragment extras: what moss and grime there is, is painted or baked. */
function p1Mat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ color: o.color !== undefined ? o.color : 0xffffff, map: o.map || null, vertexColors: o.vcol !== false, side: o.side || THREE.FrontSide, alphaTest: o.cut ? 0.5 : 0, emissive: o.emissive || 0x000000 });
  m.userData.envKey = "p1";
  const both = o.side === THREE.DoubleSide;                                // cards are lit the same from either side (their normals point up): no dark backs
  if (o.wind || both) {
    m.onBeforeCompile = (sh) => {
      if (both) { sh.vertexShader = "#undef DOUBLE_SIDED\n" + sh.vertexShader; sh.fragmentShader = "#undef DOUBLE_SIDED\n" + sh.fragmentShader; }
      if (!o.wind) return;
      sh.uniforms.uTime = ENVU.uTime; sh.uniforms.uGust = ENVU.uGust; sh.uniforms.uWind = { value: o.wind };
      sh.vertexShader = "uniform float uTime; uniform float uGust; uniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        { vec3 ip = modelMatrix[3].xyz;
          #ifdef USE_INSTANCING
            ip += instanceMatrix[3].xyz;
          #endif
          float ph = dot(ip, vec3(0.37, 0.0, 0.61));
          float hh = ${o.hang ? "max(-position.y, 0.0)" : "max(position.y, 0.0) + 0.35 * length(position.xz)"};
          float k = uWind * uGust * hh * hh;
          float sw = sin(uTime * 1.6 + ph) * 0.6 + sin(uTime * 2.7 + ph * 1.7 + position.x * 0.8) * 0.4;
          transformed.x += sw * k; transformed.z += cos(uTime * 1.2 + ph * 1.3) * 0.5 * k; }`);
    };
    m.customProgramCacheKey = () => "p1:" + (o.wind ? (o.hang ? 2 : 1) : 0) + (both ? "d" : "");
  }
  return m;
}
const M = LOOK.ps1 ? {
  ground: p1Mat({ map: groundTex }), inner: new THREE.MeshLambertMaterial({ map: innerTex, side: THREE.BackSide }),
  tooth: new THREE.MeshLambertMaterial({ color: 0xf0e8d0, emissive: 0x18140c }), vine: lam(0x6f8c44), vineDark: lam(0x4a6030), bark: p1Mat({ map: barkTex, vcol: false, color: 0xe8d8c8 }),
  canopy: p1Mat({ map: PT.canopy }), rock: p1Mat({ map: stoneTex }), fern: lam(0x5f8a42), sap: new THREE.MeshLambertMaterial({ color: 0xd8ffb0, emissive: 0x303820 }),
} : {
  ground: envMat({ color: 0xdcd8b4, map: groundTex, ground: true, mossCol: 0x5a6e34 }), inner: new THREE.MeshLambertMaterial({ map: innerTex, side: THREE.BackSide }),
  tooth: new THREE.MeshPhongMaterial({ color: 0xf0e8d0, specular: 0xffffff, shininess: 70 }), vine: lam(0x6f8c44), vineDark: lam(0x4a6030), bark: envMat({ color: 0xd8c0a8, map: barkTex, moss: 0.5, mossCol: 0x55703a, low: 0.3 }),
  canopy: new THREE.MeshPhongMaterial({ color: 0x4a6a3c, flatShading: true, shininess: 0, specular: 0x000000 }), rock: envMat({ color: 0xb0a8b0, map: stoneTex, tri: 1.2, moss: 0.8, low: 0.35 }),
  fern: lam(0x5f8a42), sap: new THREE.MeshPhongMaterial({ color: 0xd8ffb0, specular: 0xffffff, shininess: 90 }),
};
function ell(parent, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(SPH, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function joint(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
