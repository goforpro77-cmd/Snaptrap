/* Flesh lab (round 18, the flesh surface pass). Each film flesh surface as a swatch of its own shape under its shot's light, twice:
   "Now": the film's base material for it (its own canvas painting, bump map, Phong settings and fold shading; the vein pulse, the gut
   look and the post grade are left out), and "Proposed": the same geometry with the shared flesh chunks (flesh_chunks.js).
   PS1 shows both as the ps1 model set would draw them: low resolution, nearest-filtered textures, no highlights to speak of, and the
   detail per vertex. Self-contained: no network, no storage. window.__lab is for the headless runner (tools/flesh_lab/run.js). */
'use strict';
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const FILM = /*FILMTEX*/{};
const SH = FLESH.shared();
const MODE = { ps1: false, focus: null, view: 'new' };
const CW = 400, CH = 300;
const rend = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
rend.setPixelRatio(1); rend.setSize(CW, CH); rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.0;

/* ---------- textures: the film's paintings (dumped from snaptrap.html), full and ps1 (1/4 size, nearest) ---------- */
const TEXC = {};
function filmTex(key, which, rep, ps1) {
  const d = FILM[key] && FILM[key][which]; if (!d) return null;
  const id = key + which + (ps1 ? 'p' : '') + rep.join(',');
  if (TEXC[id]) return TEXC[id];
  const img = new Image(), t = new THREE.Texture();
  img.onload = () => {
    if (ps1) { const c = document.createElement('canvas'); c.width = Math.max(8, d.w >> 2); c.height = Math.max(8, d.h >> 2); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); t.image = c; }
    else t.image = img;
    t.needsUpdate = true; DIRTY = true;
  };
  img.src = d.url;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); if (rep.length > 2) t.offset.set(rep[2], rep[3]);
  if (ps1) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } else t.anisotropy = 4;
  return (TEXC[id] = t);
}

/* ---------- geometry: a grid (u, v) -> position, with the fold depth per vertex (for the fold shading and the "dark" input) ---------- */
function grid(nu, nv, fn, o = {}) {
  const P = [], UV = [], T = [], C = [], I = [], E = [], p = new V3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, r = fn(u, v, p);
    P.push(p.x, p.y, p.z); UV.push(u * (o.ru || 1), v * (o.rv || 1));
    const dark = r ? r.dark || 0 : 0, thin = r ? (r.thin == null ? 0.3 : r.thin) : 0.3;
    T.push(thin, dark); const sh = 1 - 0.55 * dark; C.push(sh, sh * 0.96, sh * 0.96); E.push(r && r.edge != null ? r.edge : 0);
    if (r && r.uv) UV.splice(UV.length - 2, 2, r.uv[0], r.uv[1]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  if (o.split) {                                                                // (two materials: triangles wholly at edge 1 are the neighbour (group 1), the rest the surface (group 0))
    const A = [], B = []; for (let k = 0; k < I.length; k += 3) (E[I[k]] > 0.999 && E[I[k + 1]] > 0.999 && E[I[k + 2]] > 0.999 ? B : A).push(I[k], I[k + 1], I[k + 2]);
    g.setIndex(A.concat(B)); g.addGroup(0, A.length, 0); g.addGroup(A.length, B.length, 1);
  } else g.setIndex(I);
  g.setAttribute('aFlE', new THREE.Float32BufferAttribute(E, 1));
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aFlT', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals(); return g;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hn = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
const wob = (x, y) => 0.5 * Math.sin(x * 1.7 + 0.6 * Math.sin(y * 2.3)) + 0.35 * Math.sin(x * 3.1 - y * 1.3 + 1.1) + 0.15 * Math.sin(y * 4.7 + x * 0.8);
/* a tube along x: radius fn rad(u, th) -> [r, dark, thin]; inside: winding flipped so the normals face the axis */
function tube(nu, nv, len, rad, inside, o) {
  return grid(nu, nv, (u, v, p) => {
    const th = v * TAU, [r, dark, thin] = rad(u, th); const x = (u - 0.5) * len;
    p.set(x, Math.cos(th) * r, Math.sin(th) * r); if (inside) p.z = -p.z;
    return { dark, thin };
  }, o);
}

/* ---------- light rigs (after the film's lights in those shots; colours and strengths as the film sets them) ---------- */
function rig(scene, kind) {
  const L = (l, x, y, z) => { l.position.set(x, y, z); scene.add(l); return l; };
  if (kind === 'surface') {                                                       // night: moon, sky, the lantern, the pit's glow
    scene.add(new THREE.HemisphereLight(0xa8b8d8, 0x30241a, 0.25));
    L(new THREE.DirectionalLight(0xd0dcff, 0.8), -1.5, 3, 1.5);
    L(new THREE.PointLight(0xffd29a, 1.2, 9, 1.4), 1.2, 0.6, 1.6);
    L(new THREE.PointLight(0xff8a6a, 0.6, 6, 1.4), 0, -1.4, 0.2);
  } else if (kind === 'throat') {                                                 // the gulp: the flesh-pink ambient, the pit's light below
    scene.add(new THREE.HemisphereLight(0xffb4a0, 0x8a3a30, 0.4));
    L(new THREE.PointLight(0xff7a58, 1.5, 8, 1.25), -1.0, -0.1, 0);
    L(new THREE.PointLight(0xff8a6a, 0.3, 6, 1.4), 0.8, 0.3, 0.4);
  } else if (kind === 'tube') {                                                   // in the tube: her wrist lamp, close, falling off fast
    scene.add(new THREE.HemisphereLight(0xffb4a0, 0x8a3a30, 0.22));
    L(new THREE.PointLight(0xfff0e4, 1.4, 2.8, 2.0), 0.15, 0.05, 0.05);
  } else if (kind === 'xray') {                                                   // the x-ray cutaways: the walls keep their fill, lit from the earth side
    scene.add(new THREE.HemisphereLight(0xffb4a0, 0x8a3a30, 0.55));
    L(new THREE.DirectionalLight(0xfff0e4, 0.5), 0.5, 1.5, 2);
    L(new THREE.PointLight(0xff7a58, 0.8, 4, 1.5), -0.4, -0.6, 0.8);
  } else if (kind === 'stomach') {                                                // the chamber: its light high and off-centre (grazing the folds), the acid's up-light
    scene.add(new THREE.HemisphereLight(0xffb4a0, 0x8a3a30, 0.3));
    L(new THREE.PointLight(0xd8604a, 1.5, 8, 1.6), 0.9, 1.4, 0.9);
    L(new THREE.PointLight(0xb4a44a, 0.55, 3.2, 1.5), -0.3, -1.1, 0.5);           // (the film's acid light is lime under the "wet" look; the lab keeps it olive)
  }
}

/* ---------- the surfaces ---------- */
const SURF = [
  { id: 'maw', name: 'Maw: the flaps\u2019 inner palate and lip', prof: 'maw', light: 'surface', tex: 'petalIn', rep: [1, 0.42], cam: [0, 0.05, 0.75], tgt: [0, 0, 0],
    film: 't 14.75 "Hanging on (her face)": 42% of the frame at 0.43 m',
    note: 'Crimson-black palate with painted ridges and glands. Proposed: the concept\u2019s mottle and creases at skin scale, warts toward the lip, wet in the folds.',
    geo: (n) => grid(n, n, (u, v, p) => { const x = (u - 0.5) * 0.9, y = (v - 0.5) * 0.7, rd = 0.12 * Math.sin(y * 11 + wob(x * 6, y * 4)) * sm(0.0, 0.3, v) * sm(1, 0.7, v); p.set(x, y, -0.35 * x * x - 0.5 * y * y + 0.025 * rd); return { dark: Math.max(0, -rd * 4), thin: 0.2 }; }, { ru: 1, rv: 1 }) },
  { id: 'lip', name: 'Maw: the lip she hangs on, against the palate (there is no tongue)', prof: 'lip', light: 'surface', tex: 'lip', rep: [3, 1.48, 0, -0.345], cam: [0.05, -0.32, 0.5], tgt: [0, 0, 0],
    nb: { tex: 'petalIn', rep: [1, 0.42], prof: 'maw' },
    film: 't 16.75 "Under the lip": 32% at 0.49 m', note: 'A blend: the lip keeps its old fibrous streaks inside the new wet, veined flesh, and goes fully new where it meets the palate (the same flesh as the palate there), so there is no seam in colour, gloss or detail. The film has no tongue: the lure flaps are soil-crusted hide.',
    geo: (n) => grid(n, n, (u, v, p) => { const x = (u - 0.5) * 0.9, y = (v - 0.5) * 0.7, ay = Math.abs(y - 0.02 * Math.sin(x * 7)), rim = Math.pow(Math.max(0, 1 - Math.pow(ay / 0.13, 2)), 1.5);
      p.set(x, y, -0.3 * x * x - 0.25 * y * y + 0.06 * rim); return { dark: 0.15 * (1 - rim) * sm(0.13, 0.08, ay), thin: 0.15 * rim, edge: sm(0.05, 0.13, ay) }; }, { split: true }) },
  { id: 'throat', name: 'Throat: the funnel below the lip', prof: 'throat', light: 'throat', tex: 'throat', rep: [3, 1], cam: [0.55, 0, 0.02], tgt: [-0.4, 0, 0], inside: true,
    film: 't 20.5 "Dragged down (one take)": 90% of the frame at 0.71 m', note: 'Ring pleats darkening into the depth. Proposed: mucosal folds that wander and fork, thin pale skin on the crests, darker down the throat.',
    geo: (n) => tube(n, n, 1.2, (u, th) => { const rr = 0.18 + 0.32 * u * u, pl = Math.sin(u * 36 + 0.8 * Math.sin(th * 3)) * 0.5 + 0.5; return [rr * (1 - 0.06 * pl), (1 - pl) * 0.6 + (1 - u) * 0.4, pl * 0.5]; }, true, { ru: 1, rv: 1 }) },
  { id: 'sphincter', name: 'Throat sphincter (the ring between funnel and gullet)', prof: 'sphincter', light: 'throat', tex: 'bulb', rep: [3, 2], cam: [0, 0, 0.8], tgt: [0, 0, 0], ring: true,
    film: 't 25.0 "Dragged under (held)": 34% of the frame at 0.73 m', note: 'Today: the gullet\u2019s painting stretched round a pucker. Proposed: radial pleats, muscle banding, stretched pale skin on the folds and bruising in them.',
    geo: (n) => grid(n, n, (u, v, p) => { const th = v * TAU, r = 0.04 + 0.34 * u, pl = 0.5 + 0.5 * Math.cos(th * 11 + 1.2 * Math.sin(th * 3) + 3 * u), z = -0.18 * (1 - u) * (1 - u) + 0.035 * pl * (1 - u) * sm(0, 0.3, u); p.set(Math.cos(th) * r, Math.sin(th) * r, z); return { dark: (1 - pl) * (1 - u) * 0.9 + (1 - u) * 0.3, thin: pl * (1 - u) }; }, { ru: 1, rv: 1 }) },
  { id: 'gulletIn', name: 'Gullet lining (inside, by her lamp)', prof: 'gulletIn', light: 'tube', tex: 'gut', rep: [6, 3], cam: [0.15, 0.02, 0], tgt: [-0.5, -0.05, 0.25], inside: true,
    film: 't 42.75 "Dragged away (held)": 97% of the frame at 0.24 m', note: 'Blended half and half with the film\u2019s lining (the agreed pick). The film\u2019s closest flesh. New side: folds and ring bands with fine wrinkles between, a wet film broken by drier patches, thin skin glowing in her lamp.',
    geo: (n) => tube(n, n, 1.6, (u, th) => { const b = 0.5 + 0.5 * Math.sin(u * 46 + 0.7 * wob(th * 2, u * 3)), f = 0.5 + 0.5 * Math.sin(th * 7 + u * 4 + 0.6 * wob(u * 5, th)); return [0.3 * (1 - 0.07 * b - 0.05 * f), (1 - b) * 0.5 + (1 - f) * 0.35, b * 0.4]; }, true, { ru: 1, rv: 1 }) },
  { id: 'gulletOut', name: 'Gullet, outside (the x-ray cutaways)', prof: 'gulletOut', light: 'xray', tex: 'gut', rep: [6, 3], cam: [0.1, 0.25, 0.75], tgt: [0, 0, 0],
    film: 't 33.25 "The coil (from its heart)": 40% at 0.72 m', note: 'Blended half and half with the film\u2019s material (the agreed pick). Today the back face of the lining. New side: its own outer skin: greyer, veined, translucent where she stretches it.',
    geo: (n) => tube(n, n, 1.4, (u, th) => { const b = 0.5 + 0.5 * Math.sin(u * 18 + 0.5 * wob(th, u * 2)); return [0.24 * (1 + 0.025 * b) * (1 + 0.18 * Math.exp(-Math.pow((u - 0.55) / 0.15, 2))), (1 - b) * 0.25, 0.3 + 0.6 * Math.exp(-Math.pow((u - 0.55) / 0.15, 2))]; }, false, { ru: 1, rv: 1 }) },
  { id: 'cardia', name: 'Cardia (the stomach\u2019s entrance)', prof: 'cardia', light: 'stomach', tex: 'bulb', rep: [3, 2], cam: [0.1, 0.1, 0.9], tgt: [0, 0, 0], ring: true,
    film: 't 63.75 "It toys with her": 13% at 1.16 m (never framed big)', note: 'Same material as the throat ring today. Proposed: tighter pleats, more bruise and ochre (acid-stained), the stomach\u2019s light grazing it.',
    geo: (n) => grid(n, n, (u, v, p) => { const th = v * TAU, r = 0.03 + 0.36 * u, pl = 0.5 + 0.5 * Math.cos(th * 15 + 1.5 * Math.sin(th * 2 + u * 4)), z = -0.22 * Math.pow(1 - u, 2.4) + 0.03 * pl * (1 - u); p.set(Math.cos(th) * r, Math.sin(th) * r, z); return { dark: (1 - pl) * (1 - u) + (1 - u) * 0.4, thin: pl * (1 - u) * 0.8 }; }, { ru: 1, rv: 1 }) },
  { id: 'stomach', name: 'Stomach walls and rugae', prof: 'stomach', light: 'stomach', tex: 'stomach', rep: [1, 1], cam: [0, 0.1, 0.7], tgt: [0, -0.05, 0],
    film: 't 60.5 "Bones (her face)": 81% at 0.84 m; 64.0: 73% at 0.52 m', note: 'Oxblood folds with painted cells. Proposed: rugae that fork and wander, creases deep and wet, bruised and acid-stained ochre low down, coarse veins.',
    geo: (n) => grid(n, n, (u, v, p) => { const x = (u - 0.5) * 1.3, y = (v - 0.5) * 1.0, a = y * 13 + 1.4 * wob(x * 2.2, y * 1.5) + 0.8 * Math.sin(x * 3.1), rg = Math.pow(0.5 + 0.5 * Math.sin(a), 1.6), z = -0.3 * (x * x + y * y) + 0.05 * rg * (0.6 + 0.4 * Math.sin(x * 2 + y)); p.set(x, y, z); return { dark: (1 - rg) * 0.7, thin: rg * 0.3 }; }, { ru: 1, rv: 1 }) },
  { id: 'tentacle', name: 'Stomach tentacles', prof: 'tentacle', light: 'stomach', tex: 'tent', rep: [1, 2], cam: [0, 0.05, 0.55], tgt: [0, 0, 0],
    film: 't 70.75 "Spat back (her face)": 24% (ps1 33%) at 0.25 m', note: 'Maroon-to-bruise muscle with a ribbed pale belly. Proposed: the concept\u2019s skin directly: warts, veins, ribs, thin waxy skin where it narrows.',
    geo: (n) => { const g = tube(n, n, 1.1, (u, th) => { const r = 0.07 * (1 - 0.6 * u) * (1 + 0.04 * Math.sin(u * 60) * (Math.sin(th) > 0 ? 1 : 0.3)); return [r, 0.15 * (0.5 - 0.5 * Math.sin(u * 60)), 0.2 + 0.7 * u]; }, false, { ru: 1, rv: 1 }); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setY(i, y + 0.25 * Math.sin(x * 2.4) - 0.1); P.setZ(i, P.getZ(i) + 0.08 * Math.cos(x * 3)); } g.computeVertexNormals(); return g; } },
  { id: 'nozzle', name: 'Sprayers: a spewer\u2019s lip and a wall nozzle', prof: 'nozzle', light: 'stomach', tex: null, color: [0.42, 0.15, 0.17], cam: [0.0, 0.3, 0.55], tgt: [0, 0, 0], ring: true,
    film: 't 63.25 "It toys with her": the spewer 21% at 0.30 m (gullet nozzles never over 1%)', note: 'Today vertex colour only (bruise, pale where stretched). Proposed: a puckered rim with warts and papillae, a wet dark mouth, veins running into it.',
    geo: (n) => grid(n, n, (u, v, p) => { const th = v * TAU, r = 0.025 + 0.35 * u, lip = Math.exp(-Math.pow((u - 0.18) / 0.07, 2)), pk = 0.5 + 0.5 * Math.cos(th * 9 + 2 * u), z = 0.07 * lip * (0.85 + 0.15 * pk) - 0.15 * Math.pow(Math.max(0, 0.12 - u) / 0.12, 1.5) - 0.12 * u * u; p.set(Math.cos(th) * r, Math.sin(th) * r, z); return { dark: Math.max(0, 1 - u / 0.14) + (1 - pk) * lip * 0.4, thin: lip * pk }; }, { ru: 1, rv: 1 }) },
];

/* ---------- materials ---------- */
function nowMat(s, ps1) {
  if (s.nb) return [nowMat({ tex: s.tex, rep: s.rep }, ps1), nowMat({ tex: s.nb.tex, rep: s.nb.rep }, ps1)];
  const f = FILM[s.tex] || null, m = new THREE.MeshPhongMaterial({ color: f ? f.color : new THREE.Color().setRGB(...s.color).getHex(), vertexColors: true, side: THREE.DoubleSide });
  if (f) {
    m.specular.setHex(f.spec || 0x202020); m.shininess = f.shin || 30;
    m.map = filmTex(s.tex, 'map', s.rep, ps1);
    if (f.bump && !ps1) { m.bumpMap = filmTex(s.tex, 'bump', s.rep, false); m.bumpScale = (f.bumpScale || 0.01) * 0.25; }   // (the film's bump scales are for its own UV densities; scaled to this swatch)
    if (f.spm) m.specularMap = filmTex(s.tex, 'spm', s.rep, ps1);
  } else { m.specular.setHex(0x8c6e6e); m.shininess = 64; }
  if (ps1) { m.shininess = Math.min(10, m.shininess); m.specular.multiplyScalar(0.3); }   // (16a_ps1_finish: every Phong highlight capped)
  return m;
}
/* the new flesh, carrying the film's own inputs (colour, map, fold shading, bump map, shininess) for the old <-> new blend (FLESH.setMix) */
function newMat(s, ps1, prof = s.prof, mix = s.mix, edge = false, tex = s.tex, rep = s.rep) {
  if (s.nb && !edge && prof === s.prof) { const a = newMat(s, ps1, s.prof, mix, true), U = s.U, b = newMat(s, ps1, s.nb.prof, 1, false, s.nb.tex, s.nb.rep); s.U = U; s.mixMat = a; return [a, b]; }
  const P = FLESH.PROFILES[prof], f = FILM[tex] || null, col = f ? f.color : (s.color ? new THREE.Color().setRGB(...s.color).getHex() : 0xffffff);
  const m = ps1 ? new THREE.MeshLambertMaterial({ color: col, vertexColors: true, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: col, vertexColors: true, roughness: 0.45, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  if (f) { m.map = filmTex(tex, 'map', rep, ps1); if (f.bump && !ps1) { m.bumpMap = filmTex(tex, 'bump', rep, false); m.bumpScale = (f.bumpScale || 0.01) * 0.25; } }
  const o = { thinAttr: true, lod: 2, mix, edgeAttr: edge, oldShininess: f ? f.shin : 64 };
  s.U = ps1 ? FLESH.ps1(m, P, SH, o) : FLESH.detailed(m, P, SH, o); s.mixMat = m; return m;
}
function build(s) {
  if (s.mix == null) s.mix = FLESH.mixFor(s.id);
  if (s.scene) { s.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); }); }
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x050304); rig(sc, s.light);
  const geo = s.geo(MODE.ps1 ? 36 : 140), grp = new THREE.Group(); sc.add(grp);
  s.now = new THREE.Mesh(geo, nowMat(s, MODE.ps1)); s.neu = new THREE.Mesh(geo, newMat(s, MODE.ps1)); grp.add(s.now, s.neu);
  s.scene = sc; s.grp = grp; s.cam = s.cam0 || (s.cam0 = s.cam);
  s.camera = new THREE.PerspectiveCamera(MODE.ps1 ? 55 : 50, CW / CH, 0.01, 20); s.camera.position.fromArray(s.cam0); s.camera.lookAt(new V3().fromArray(s.tgt));
}
const EXPO = { surface: 1.5, throat: 2.0, tube: 2.4, xray: 1.6, stomach: 2.3 };   // (the film's gut look and grade lift its flesh far above these lights alone: matched by eye to its stills)
function draw(s, which, r, w, h) {
  r.toneMappingExposure = EXPO[s.light] || 1;
  s.now.visible = which === 'now'; s.neu.visible = which !== 'now';
  s.camera.aspect = w / h; s.camera.updateProjectionMatrix(); r.render(s.scene, s.camera);
}

/* ---------- cards ---------- */
const cards = document.getElementById('cards');
for (const s of SURF) {
  const el = document.createElement('section'); el.className = 'card';
  el.innerHTML = `<div class="pair" title="Look closer"><figure><canvas width="${CW}" height="${CH}"></canvas><figcaption>Now</figcaption></figure><figure><canvas width="${CW}" height="${CH}"></canvas><figcaption>Proposed</figcaption></figure></div><h2></h2><label class="sl mixrow">Old <input type="range" min="0" max="1" step="0.01" aria-label="Old to new blend"> New <b></b></label><p class="f"></p><p class="n"></p>`;
  el.querySelector('h2').textContent = s.name; el.querySelector('.f').textContent = 'Film: ' + s.film; el.querySelector('.n').textContent = s.note;
  s.mix = FLESH.mixFor(s.id); const mi = el.querySelector('.mixrow input'), mb = el.querySelector('.mixrow b'); mi.value = s.mix; mb.textContent = s.mix.toFixed(2);
  mi.addEventListener('input', () => { setMixOf(s, +mi.value); mb.textContent = (+mi.value).toFixed(2); }); s.mixIn = mi; s.mixB = mb;
  [s.cvA, s.cvB] = el.querySelectorAll('canvas'); el.querySelector('.pair').addEventListener('click', () => openFocus(s));
  cards.appendChild(el); build(s);
}
function setMixOf(s, v) { s.mix = v; FLESH.setMix(s.mixMat, s.U, v); if (s.mixIn) { s.mixIn.value = v; s.mixB.textContent = v.toFixed(2); } DIRTY = true; }
let DIRTY = true;
function renderCards() {
  const lw = MODE.ps1 ? 133 : CW, lh = MODE.ps1 ? 100 : CH;                     // (ps1: a third of the size, drawn back up with nearest: the film's 320-px frame)
  rend.setSize(lw, lh, false);
  for (const s of SURF) for (const [w, cv] of [['now', s.cvA], ['new', s.cvB]]) {
    draw(s, w, rend, lw, lh); const c = cv.getContext('2d'); c.imageSmoothingEnabled = !MODE.ps1; c.drawImage(rend.domElement, 0, 0, lw, lh, 0, 0, CW, CH);
    if (MODE.ps1) ps1Finish(c);
  }
}
/* the ps1 post's 5-bit colour with an ordered dither (as 15_post does to the whole frame) */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ps1Finish(c) {
  const im = c.getImageData(0, 0, CW, CH), d = im.data, sx = CW / 133, sy = CH / 100;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const o = (y * CW + x) * 4, b = (BAYER[((y / sy | 0) & 3) * 4 + ((x / sx | 0) & 3)] / 16 - 0.5) * 8;
    for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, Math.max(0, Math.round((d[o + k] + b) / 8) * 8)); }
  c.putImageData(im, 0, 0);
}

/* ---------- controls ---------- */
const KN = { kW: [0, 'x'], kV: [0, 'y'], kWet: [0, 'z'], kT: [0, 'w'], kM: [1] }, DEF = { kW: 1, kV: 0.5, kWet: 0.7, kT: 0.5, kM: 1 };
function setKnob(id, v) {
  const e = document.getElementById(id); e.value = v; document.getElementById('v' + id.slice(1)).textContent = (+v).toFixed(2);
  if (id === 'kM') SH.uFlMottle.value = +v; else SH.uFlKnob.value[KN[id][1]] = +v;
  DIRTY = true;
}
for (const id in KN) { document.getElementById(id).addEventListener('input', (e) => setKnob(id, e.target.value)); setKnob(id, DEF[id]); }
document.getElementById('reset').onclick = () => { for (const id in DEF) setKnob(id, DEF[id]); };
function setModels(ps1) { MODE.ps1 = ps1; document.getElementById('mDet').classList.toggle('on', !ps1); document.getElementById('mPs1').classList.toggle('on', ps1); for (const s of SURF) build(s); if (MODE.focus) fresetCam(); DIRTY = true; }
document.getElementById('mDet').onclick = () => setModels(false); document.getElementById('mPs1').onclick = () => setModels(true);

/* ---------- the closer look: one surface full screen, turn it, zoom, now / proposed / split ---------- */
const fcv = document.getElementById('fcv'), frend = new THREE.WebGLRenderer({ canvas: fcv, antialias: true });
frend.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); frend.toneMapping = THREE.ACESFilmicToneMapping; frend.setScissorTest(false);
const FV = { yaw: 0, pitch: 0, zoom: 1, drag: null, pinch: null };
function fresetCam() { FV.yaw = FV.pitch = 0; FV.zoom = 1; }
function openFocus(s) { MODE.focus = s; fresetCam(); document.getElementById('fTitle').textContent = s.name; document.getElementById('focus').classList.add('open'); document.getElementById('fClose').focus(); }
function closeFocus() { MODE.focus = null; document.getElementById('focus').classList.remove('open'); }
document.getElementById('fClose').onclick = closeFocus; window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFocus(); });
for (const [id, v] of [['fNow', 'now'], ['fNew', 'new'], ['fSplit', 'split']]) document.getElementById(id).onclick = () => { MODE.view = v; for (const b of ['fNow', 'fNew', 'fSplit']) document.getElementById(b).classList.toggle('on', b === id); };
fcv.addEventListener('pointerdown', (e) => { FV.drag = [e.clientX, e.clientY]; fcv.setPointerCapture(e.pointerId); });
fcv.addEventListener('pointermove', (e) => { if (!FV.drag) return; FV.yaw += (e.clientX - FV.drag[0]) * 0.006; FV.pitch = Math.max(-1.2, Math.min(1.2, FV.pitch + (e.clientY - FV.drag[1]) * 0.006)); FV.drag = [e.clientX, e.clientY]; });
fcv.addEventListener('pointerup', () => { FV.drag = null; }); fcv.addEventListener('pointercancel', () => { FV.drag = null; });
fcv.addEventListener('wheel', (e) => { e.preventDefault(); FV.zoom = Math.max(0.3, Math.min(2.5, FV.zoom * Math.exp(e.deltaY * 0.001))); }, { passive: false });
fcv.addEventListener('touchmove', (e) => { if (e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (FV.pinch) FV.zoom = Math.max(0.3, Math.min(2.5, FV.zoom * FV.pinch / d)); FV.pinch = d; FV.drag = null; } }, { passive: true });
fcv.addEventListener('touchend', () => { FV.pinch = null; });
const _t = new V3(), _c = new V3();
function focusFrame(ms) {
  const s = MODE.focus, w = fcv.clientWidth, h = fcv.clientHeight; if (!w || !h) return;
  const ps = MODE.ps1 ? 1 / 3 : 1; frend.setPixelRatio(MODE.ps1 ? 1 : Math.min(2, window.devicePixelRatio || 1)); frend.setSize(Math.round(w * ps), Math.round(h * ps), false);
  fcv.style.imageRendering = MODE.ps1 ? 'pixelated' : 'auto';
  _t.fromArray(s.tgt); _c.fromArray(s.cam0).sub(_t).multiplyScalar(FV.zoom); _c.applyAxisAngle(new V3(0, 1, 0), FV.yaw); _c.applyAxisAngle(new V3(1, 0, 0), FV.pitch);
  s.camera.position.copy(_t).add(_c); s.camera.lookAt(_t);
  const W = frend.domElement.width, H = frend.domElement.height, t0 = performance.now();
  if (MODE.view === 'split') {
    frend.setScissorTest(true);
    frend.setScissor(0, 0, W / 2, H); frend.setViewport(0, 0, W, H); draw(s, 'now', frend, W, H);
    frend.setScissor(W / 2, 0, W / 2, H); draw(s, 'new', frend, W, H); frend.setScissorTest(false);
  } else { frend.setViewport(0, 0, W, H); draw(s, MODE.view, frend, W, H); }
  const gl = frend.getContext(); gl.finish(); const dt = performance.now() - t0;
  FV.ms = FV.ms == null ? dt : FV.ms * 0.9 + dt * 0.1;
  document.getElementById('stats').textContent = `${W}\u00d7${H} px \u00b7 ${FV.ms.toFixed(1)} ms a frame (this device, incl. finish)`;
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (MODE.focus) { SH.uFlTime.value += dt; focusFrame(); }
  else if (DIRTY) { DIRTY = false; renderCards(); }
}
requestAnimationFrame(loop);

/* ---------- for the headless runner ---------- */
window.__lab = {
  SURF, SH, setModels, setKnob, renderCards, setMix: (id, v) => setMixOf(SURF.find((x) => x.id === id), v), ready: () => Object.values(TEXC).every((t) => t.image),
  /* one surface, one look, at w x h, n frames: ms a frame (gl.finish each) */
  bench(id, which, w, h, n) { const s = SURF.find((x) => x.id === id); rend.setSize(w, h, false); draw(s, which, rend, w, h); rend.getContext().finish(); const t0 = performance.now(); for (let i = 0; i < n; i++) { draw(s, which, rend, w, h); rend.getContext().readPixels(0, 0, 1, 1, rend.getContext().RGBA, rend.getContext().UNSIGNED_BYTE, new Uint8Array(4)); } return (performance.now() - t0) / n; },
  /* one card as a PNG data URL: the pair side by side */
  shot(id) { const s = SURF.find((x) => x.id === id); const c = document.createElement('canvas'); c.width = CW * 2 + 4; c.height = CH; const x = c.getContext('2d'); x.fillStyle = '#34303a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(s.cvA, 0, 0); x.drawImage(s.cvB, CW + 4, 0); return c.toDataURL('image/png'); },
  errs: [],
};
