/* ---------- round 11 (session "perf11"): the surface world is not drawn while the lens is sealed in the gut ----------
   The world's merged meshes (envMat / ps1 world materials, userData.envKey: ruins, jungle, ground, ~300k triangles) have bounding spheres
   tens of metres wide, so frustum culling kept them in every gut frame: their vertices were transformed (and their fragments depth-rejected
   behind the walls) at every pass for nothing. While the lens is inside the stomach's chamber, with no X-ray cut (a cut can open a view
   out) and a directed or follow lens, nothing of them can show: they are taken off layer 0 (the lens's) for this frame's scene passes only
   and put back right after. The shadow maps still see them (three r128 tests a caster's layers against the LENS's camera, not the shadow
   camera's, and the world is what shades her from the lantern down there): shadowMap.render is wrapped to put them back on layer 0 while
   it draws. Checked pixel for pixel: tools/cull_check.js renders each frame's state with and without them. */
let CULL_LIST = null;
const CULL = { on: true, hid: [], n: 0 };
function worldSealed(t) {
  if (!CULL.on || escapeAt !== null || !inGut(t) || XRU.uXMode.value !== 0) return false;
  if (!(S.cam === "cine" || (S.cam === "free" && orbit.follow))) return false;
  // only from inside the stomach's chamber (well inside its rest ellipsoid, below the cardia). Not in the gullet: a lens in the tube can be
  // where the walls are parted round it, and some shots there look out past the walls (48 s: the world showed in a gap below the cardia)
  const c = cam.position, x = (c.x - STO.x) / STO_R.x, y = (c.y - STO.y) / STO_R.y, z = (c.z - STO.z) / STO_R.z;
  return x * x + y * y + z * z < 0.85 * 0.85 && c.y < STO_TOP.y - 0.15;
}
function worldCullBegin(t) {
  CULL.hid.length = 0; if (!worldSealed(t)) return 0;
  if (!CULL_LIST) { CULL_LIST = []; scene.traverse((o) => { if (o.isMesh && o.material && [].concat(o.material).some((m) => m.userData && m.userData.envKey)) CULL_LIST.push(o); }); }
  for (const o of CULL_LIST) if (o.visible && (o.layers.mask & 1)) { o.layers.disable(0); CULL.hid.push(o); }
  CULL.n++; return CULL.hid.length;
}
function worldCullEnd() { for (const o of CULL.hid) o.layers.enable(0); CULL.hid.length = 0; }
{ const sm0 = renderer.shadowMap.render.bind(renderer.shadowMap);
  renderer.shadowMap.render = (lights, sc, c) => { const H = CULL.hid; if (!H.length) return sm0(lights, sc, c);
    for (const o of H) o.layers.enable(0); try { sm0(lights, sc, c); } finally { for (const o of H) o.layers.disable(0); } }; }
