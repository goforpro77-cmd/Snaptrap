/* ---------- renderer / scenes ---------- */
const canvas = $("view");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, S.fog);
const overlay = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(55, 1, 0.05, 80);
const SPH = new THREE.SphereGeometry(1, 18, 12);
const lam = (color, map) => new THREE.MeshLambertMaterial({ color, map: map || null });
const M = {
  ground: lam(0xb8ad80, groundTex), inner: new THREE.MeshLambertMaterial({ map: innerTex, side: THREE.BackSide }),
  tooth: new THREE.MeshPhongMaterial({ color: 0xf0e8d0, specular: 0xffffff, shininess: 70 }), vine: lam(0x6f8c44), vineDark: lam(0x4a6030), bark: lam(0xc8a888, barkTex),
  canopy: new THREE.MeshPhongMaterial({ color: 0x4a6a3c, flatShading: true, shininess: 0, specular: 0x000000 }), rock: new THREE.MeshPhongMaterial({ color: 0x86847a, flatShading: true, shininess: 0, specular: 0x000000 }),
  fern: lam(0x5f8a42), sap: new THREE.MeshPhongMaterial({ color: 0xd8ffb0, specular: 0xffffff, shininess: 90 }),
};
function ell(parent, mat, sx, sy, sz, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(SPH, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function joint(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

