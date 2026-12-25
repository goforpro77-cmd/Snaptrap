/* ---------- the pit maw ----------
   paint (canvases ≤ 1024², painted once at load), the flesh shader (pulsing veins, wet translucent rim, glow from the throat),
   the funnel throat with ribs and pleats, the wet lip and gums, rows of curved teeth, the skinned petals.
   Two builds, chosen once at load by LOOK.ps1: the detailed creature, and a low-poly one with small painted textures (nearest
   filter, 15-bit colour). Same scene-graph handles, same rig, same soft-body physics (07b_softbody.js) on both. */
const MAW_LO = LOOK.ps1 || PHONE.lite;   // (mob20, phone mode's lighter gut: the creature's low-poly grids and passes under the detailed look too)
/* a creature texture: as painted, or (low-poly build) the same painting boiled down to a small nearest-filtered tile */
function fleshTex(w, h, draw, mask) {
  if (!MAW_LO) return canvasTex(w, h, draw);
  let c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const d = Math.max(w, h) >= 1024 ? 8 : 4, tw = Math.max(16, w / d), th = Math.max(16, h / d);
  while (c.width > tw || c.height > th) {                                   // halve step by step: a clean box filter
    const n = document.createElement("canvas"); n.width = Math.max(tw, c.width >> 1); n.height = Math.max(th, c.height >> 1);
    const g = n.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, n.width, n.height); c = n;
  }
  if (!mask) {                                                              // 5 bits a channel, ordered dither
    const g = c.getContext("2d"), img = g.getImageData(0, 0, c.width, c.height), a = img.data, B = [0, 4, 6, 2];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const o = (y * c.width + x) * 4, b = B[(y & 1) * 2 + (x & 1)] - 3; for (let k = 0; k < 3; k++) a[o + k] = clamp(Math.round((a[o + k] + b) / 8) * 8, 0, 255); }
    g.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}

/* -- paint helpers: integer hash, tiling value noise, per-pixel fields, branching veins -- */
const ihash = (x, y, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const m = (a, p) => ((a % p) + p) % p, x0 = m(xi, px), x1 = m(xi + 1, px), y0 = m(yi, py), y1 = m(yi + 1, py);
  return lerp(lerp(ihash(x0, y0, s), ihash(x1, y0, s), ux), lerp(ihash(x0, y1, s), ihash(x1, y1, s), ux), uy);
}
function fbm(u, v, fx, fy, s, oct = 3) { let a = 0, amp = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { a += amp * vnoise(u * fx * f, v * fy * f, fx * f, fy * f, s + o * 7); n += amp; amp *= 0.5; f *= 2; } return a / n; }
function paintField(g, w, h, fn) {            // fn(u, v, out[3]) with v = 0 at the bottom of the canvas (three flips canvases)
  const img = g.createImageData(w, h), d = img.data, c = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { fn((x + 0.5) / w, 1 - (y + 0.5) / h, c); const o = (y * w + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  g.putImageData(img, 0, 0);
}
const mixc = (o, a, b, t) => { t = clamp(t, 0, 1); o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; return o; };
function veinWalk(r, x, y, ang, len, w, depth, out, bias = 0) {
  const pts = [[x, y]], n = 7;
  for (let i = 0; i < n; i++) {
    ang += (r() - 0.5) * 0.6 + bias; x += Math.cos(ang) * len / n; y += Math.sin(ang) * len / n; pts.push([x, y]);
    if (depth > 0 && r() < 0.24) veinWalk(r, x, y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.8), len * 0.5, w * 0.6, depth - 1, out, bias);
  }
  out.push({ pts, w });
  if (depth > 0 && w > 0.9) veinWalk(r, x, y, ang + (r() - 0.5) * 0.4, len * 0.75, w * 0.78, depth - 1, out, bias);
  return out;
}
function strokeVeins(g, lines, style, wMul, W, H, tile) {   // tile: draw again shifted by ±W (and ±H) so the texture wraps
  g.strokeStyle = style; g.lineCap = g.lineJoin = "round";
  const offs = tile === 2 ? [[0, 0], [-W, 0], [W, 0], [0, -H], [0, H]] : tile ? [[0, 0], [-W, 0], [W, 0]] : [[0, 0]];
  /* (mob20, load time: these strokes are drawn under a canvas blur filter and / or a shadow blur, and each one cost a full-canvas filter pass
     (4 textures: 34 of the 69 s the page took to load). A tiled copy that lies wholly off the canvas, further than any blur reaches
     (64 px to spare; the blurs are 6 px at most), paints nothing: it is skipped, and the canvas comes out the same to the last bit
     (tools/phone_perf.js notes; 34 s -> 11 s). Phone mode also clips each stroke to its own box, so its filter pass covers that box only
     (11 s -> 0.6 s; a few dozen pixels in half a million differ by 1/255 from the filter's rounding, so it is not on when phone mode is off). */
  for (const [dx, dy] of offs) for (const l of lines) { const lw = Math.max(0.6, l.w * wMul);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < l.pts.length; i++) { const x = l.pts[i][0], y = l.pts[i][1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const m = lw + 64; x0 = Math.floor(x0 + dx - m); y0 = Math.floor(y0 + dy - m); x1 = Math.ceil(x1 + dx + m); y1 = Math.ceil(y1 + dy + m);
    if (x1 <= 0 || y1 <= 0 || x0 >= W || y0 >= H) continue;
    if (PHONE.on) { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); }
    g.lineWidth = lw; g.beginPath(); l.pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy))); g.stroke();
    if (PHONE.on) g.restore(); }
}
function raisedVeins(g, lines, W, H, tile, dark, core, hi) { strokeVeins(g, lines, dark, 2.2, W, H, tile); strokeVeins(g, lines, core, 1.1, W, H, tile); g.save(); g.translate(-0.8, -0.8); strokeVeins(g, lines, hi, 0.35, W, H, tile); g.restore(); }
function maskVeins(g, w, h, lines, tile, wMul = 1.6) { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.shadowColor = "#fff"; g.shadowBlur = 6; strokeVeins(g, lines, "#fff", wMul, w, h, tile); g.shadowBlur = 0; }
function mucus(g, r, w, h, n, drip) {          // wet flecks and short glistening runs
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = 0.12 + r() * 0.3; g.fillStyle = `rgba(255,236,230,${a})`; g.beginPath(); g.ellipse(x, y, 0.8 + r() * 2.4, 0.6 + r() * 1.4, r() * 3, 0, 7); g.fill();
    if (drip && r() < 0.35) { g.strokeStyle = `rgba(255,230,220,${a * 0.7})`; g.lineWidth = 0.8 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + 6 + r() * 22); g.stroke(); } }
}
function cysts(g, r, w, h, n, s0, s1, where) {  // pustules and nodules: a dark ring, a sickly yellow-pink dome, a wet glint; where(x, y) -> 0..1 density
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = s0 + r() * s1; if (where && r() > where(x / w, 1 - y / h)) continue;
    const k = r(), c = k < 0.45 ? [196, 170, 84] : k < 0.75 ? [214, 132, 150] : [132, 84, 140];
    g.fillStyle = "rgba(40,6,24,.55)"; g.beginPath(); g.ellipse(x, y, s * 1.35, s * 1.15, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(x - s * 0.3, y - s * 0.3, s * 0.1, x, y, s);
    gr.addColorStop(0, `rgb(${Math.min(255, c[0] + 50)},${Math.min(255, c[1] + 50)},${Math.min(255, c[2] + 40)})`); gr.addColorStop(0.7, `rgb(${c[0]},${c[1]},${c[2]})`); gr.addColorStop(1, `rgb(${c[0] * 0.55 | 0},${c[1] * 0.45 | 0},${c[2] * 0.5 | 0})`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s, s * 0.9, 0, 0, 7); g.fill();
    g.fillStyle = "rgba(255,250,235,.7)"; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.35, Math.max(0.6, s * 0.2), 0, 7); g.fill();
  }
}
function cilia(g, r, w, h, n, len, col) {       // a nap of short wet hairs (the gullet's and the stomach's lining)
  g.lineCap = "round";
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = -Math.PI / 2 + (r() - 0.5) * 1.2, l = len * (0.5 + r()); g.strokeStyle = col(r()); g.lineWidth = 0.6 + r() * 0.7;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
}
/* the gut's lining is soft and wet, never fibrous: nothing in these is a hard line (the old cilia nap and drip runs read as needles once
   the tube stretched them). wobCells: tileable jittered cells (nx x ny a tile) -> [F1, F2] in cell units; sm(0, k, F2 - F1) is a rounded
   blob of mucosa per cell with a soft crease between. softVeins: veins blurred into the flesh. wetBeads: soft glossy beads of mucus. */
const _wcl = [0, 0];
function wobCells(u, v, nx, ny, seed) {
  const x = u * nx, y = v * ny, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = xi + dx, cy = yi + dy, wx = ((cx % nx) + nx) % nx, wy = ((cy % ny) + ny) % ny;
    const px = cx + 0.12 + 0.76 * ihash(wx, wy, seed), py = cy + 0.12 + 0.76 * ihash(wx, wy, seed + 1), d = qh2(x - px, y - py);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  _wcl[0] = f1; _wcl[1] = f2; return _wcl;
}
function softVeins(g, lines, w, h, tile, blur, dark, core) {
  g.save(); g.filter = `blur(${blur}px)`; strokeVeins(g, lines, dark, 2.4, w, h, tile); g.filter = `blur(${Math.max(0.6, blur * 0.5)}px)`; strokeVeins(g, lines, core, 1.2, w, h, tile); g.restore(); g.filter = "none";
}
function wetBeads(g, r, w, h, n, s0, s1, a0 = 0.22) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = s0 + r() * s1, a = a0 * (0.5 + r()), gr = g.createRadialGradient(x - s * 0.25, y - s * 0.3, 0, x, y, s);
    gr.addColorStop(0, `rgba(255,244,240,${a})`); gr.addColorStop(0.35, `rgba(255,220,220,${a * 0.45})`); gr.addColorStop(1, "rgba(255,210,210,0)");
    g.fillStyle = gr; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { if ((dx && Math.abs(x + dx - w / 2) > w / 2 + s) || (dy && Math.abs(y + dy - h / 2) > h / 2 + s)) continue; g.save(); g.translate(dx, dy); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.restore(); } }
}
function soilCrust(g, r, w, h, mask, n = 1) {    // packed earth, grit, rootlets, moss and leaf litter over the parts that lie in the dirt; mask(u, v) -> 0..1
  const soil = [[92, 76, 56], [74, 62, 46], [104, 90, 66], [62, 54, 40]], img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, v = 1 - (y + 0.5) / h, m = mask(u, v); if (m <= 0.01) continue; const o = (y * w + x) * 4;
    const nn = fbm(u, v, 24, 24 * h / w, 977, 3), c = soil[(nn * 7 | 0) % 4], gr = 0.82 + 0.36 * ihash(x, y, 979), mo = sm(0.6, 0.72, fbm(u, v, 9, 9 * h / w, 983, 2));
    const cr = (c[0] * (1 - mo) + 76 * mo) * gr, cg = (c[1] * (1 - mo) + 92 * mo) * gr, cb = (c[2] * (1 - mo) + 46 * mo) * gr, k = clamp(m, 0, 1);
    d[o] += (cr - d[o]) * k; d[o + 1] += (cg - d[o + 1]) * k; d[o + 2] += (cb - d[o + 2]) * k;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 90 * n * w * h / 65536; i++) {                       // litter and rootlets, only where the crust is thick
    const x = r() * w, y = r() * h; if (mask(x / w, 1 - y / h) < 0.6) continue;
    if (r() < 0.6) { const s = 2 + r() * 5, c = ["#7a4e26", "#94683a", "#5e4020", "#6e6a34", "#4a3a1e"][i % 5]; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * 0.42, 0, 0, 7); g.fill();
      g.strokeStyle = "rgba(30,20,8,.5)"; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore(); }
    else { g.strokeStyle = `rgba(${60 + r() * 30 | 0},${44 + r() * 20 | 0},${28 + r() * 10 | 0},.8)`; g.lineWidth = 0.7 + r() * 1.2; g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 14; py += (r() - 0.5) * 6; g.lineTo(px, py); } g.stroke(); }
  }
}

/* -- the shapes the paint and the geometry share, so the painted creases sit on the sculpted ones -- */
const NRIB = 13, NPLEAT = 21, FUN_TILE = 3;
const funRib = (v) => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * v * NRIB), 6);                                   // throat rings; v: 0 throat, 1 lip
const funRibW = (u3, v) => v + 0.011 * Math.sin(2 * Math.PI * u3 + 1.3 + 4 * v) + 0.007 * Math.sin(4 * Math.PI * u3 + 0.4 - 7 * v);   // the rings wander (u3: a third of the way round, the paint's tile)
const funRibD = (u3, v) => 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (u3 * 2 + v * 5) + 2 * Math.sin(v * 11)), 2);   // and swell and fade along themselves
const funPleat = (u, v) => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u * NPLEAT + 2.2 * Math.sin(v * 9)), 3);       // long pleats down the throat
const NRG = 18, NFG = 8;
const gulRing = (u) => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u * NRG), 5);                                     // gullet rings along its length
const gulFold = (th, u) => Math.pow(0.5 + 0.5 * Math.cos(th * NFG + 1.4 * Math.sin(u * 13)), 3);                      // gullet folds around it
const stoRuga = (lon, lat) => Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * lon * 13 + 1.7 * Math.sin(lat * 7.5 + 2 * Math.PI * lon * 3)), 2.5) * (1 - 0.85 * sm(0.62, 0.86, Math.abs(lat - 0.5) * 2));   // stomach rugae (fading toward the poles: up the cardia's neck they converged as streaks)

/* -- its asymmetry: one seeded field round the pit (pitGroup azimuth, atan2(z, x)) that the funnel, the lip, the gums, the teeth, the
      paint and the motion (12_maw_anim.js) all read. SAG_AZ: the side whose lip sags, torn and scarred (TEAR_AZ: the tears); SWELL_AZ: the
      swollen, puffy side. Her side (herAz: where she grips the lip, is dragged over it and hangs in the funnel) is masked out (herMask),
      so her contacts and the clip checks meet the old shape there. Everything is seeded: the same creature on every load. -- */
const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const SAG_AZ = herAz + 2.25, SWELL_AZ = herAz - 1.95, TEAR_AZ = [SAG_AZ - 0.42, SAG_AZ + 0.06, SAG_AZ + 0.47];
const herMask = (az) => sm(0.55, 1.2, Math.abs(angD(az, herAz)));
const sagW = (az) => Math.exp(-Math.pow(angD(az, SAG_AZ) / 0.75, 2)) * herMask(az);
const swellW = (az) => Math.exp(-Math.pow(angD(az, SWELL_AZ) / 0.8, 2)) * herMask(az);
const tearW = (az, w = MAW_LO ? 0.14 : 0.05) => { let m = 0; for (const a of TEAR_AZ) m = Math.max(m, Math.exp(-Math.pow(angD(az, a) / w, 2))); return m * herMask(az); };
const azU = (az) => (((az / (2 * Math.PI)) % 1) + 1) % 1;
/* the funnel's cross-section: lobed, lumpy, out of round (a fraction of the rest radius funnelR(y)). Never more than 3 % in past the rest
   profile (herContain keeps her off funnelR), round again at the throat so the sphincter fits, damped toward the top so the lip still
   covers the ground's edge */
function funIrr(az, y) {
  const u = azU(az), d = 0.05 * Math.sin(2 * az + 0.7 + 0.5 * y) + 0.035 * Math.sin(3 * az + 2.1 - 0.8 * y) + 0.09 * (fbm(u, (y + 4) * 0.22, 6, 2, 611, 2) - 0.5) + 0.07 * swellW(az) - 0.02 * sagW(az);
  return Math.max(-0.03, d) * herMask(az) * sm(-3.4, -2.5, y) * lerp(1, 0.3, sm(-0.8, -0.05, y));
}
/* the disease: blotches of bruise-purple, sickly yellow and raw pink over the flesh (a colour multiplier, ~1 = as painted) */
const DIS = { bruise: [0.62, 0.42, 0.78], yellow: [1.18, 1.06, 0.5], pink: [1.25, 0.82, 0.94], scar: [1.12, 1.02, 1.0], raw: [1.2, 0.6, 0.62] };
function disease(u, v, fx, fy, seed, o, amt = 1) {      // o: rgb multiplier out; u, v tile on fx, fy
  const b = sm(0.56, 0.7, fbm(u, v, fx, fy, seed, 3)), y = sm(0.6, 0.72, fbm(u, v, fx * 1.3, fy * 1.3, seed + 5, 3)), p = sm(0.55, 0.68, fbm(u, v, fx * 0.8, fy * 0.8, seed + 11, 2));
  o[0] = o[1] = o[2] = 1; const mm = (c, t) => { t *= amt; o[0] *= Math.max(0.15, 1 + (c[0] - 1) * t); o[1] *= Math.max(0.15, 1 + (c[1] - 1) * t); o[2] *= Math.max(0.15, 1 + (c[2] - 1) * t); };
  mm(DIS.pink, p * 0.8); mm(DIS.bruise, b); mm(DIS.yellow, y * (1 - 0.6 * b)); return o;
}

/* -- textures -- */
const _dz = [1, 1, 1];
// the throat's veins wander every way (they used to run straight down it: from above, a starburst of needles converging on the throat)
const throatVeinLines = (() => { const r = rnd(1201), lines = []; for (let i = 0; i < 14; i++) veinWalk(r, r() * 512, r() * 1024, r() * 6.3, 200 + r() * 160, 3 + r() * 2.5, 2, lines, 0.08 * (r() - 0.5)); return lines; })();
const throatTex = fleshTex(512, 1024, (g, w, h) => {
  const deep = [34, 6, 18], mid = [112, 26, 46], hiC = [178, 74, 84], lipC = [196, 104, 108], sheen = [255, 196, 196];
  paintField(g, w, h, (u, v, o) => {
    mixc(o, deep, mid, v * 1.9); if (v > 0.5) mixc(o, mid, hiC, (v - 0.5) * 2.3); if (v > 0.93) mixc(o, o.slice(), lipC, (v - 0.93) * 14);
    const vw = funRibW(u, v), band = sm(0.03, 0.12, v) * (1 - sm(0.86, 0.95, v)), rib = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * vw * NRIB), 2) * funRibD(u, v) * band;   // soft rounded ring bands of muscle
    const c1 = wobCells(u, v, 18, 36, 1211), cell = Math.sqrt(sm(0, 0.9, c1[1] - c1[0])), c2 = wobCells(u, v, 44, 88, 1213), cell2 = sm(0, 0.6, c2[1] - c2[0]);
    const n = fbm(u, v, 5, 10, 3, 3), n2 = fbm(u, v, 14, 28, 9, 2);
    const k = (0.72 + 0.42 * n) * (0.8 + 0.22 * rib) * (0.8 + 0.2 * cell + 0.08 * cell2) * (0.92 + 0.14 * n2);
    o[0] *= k; o[1] *= k; o[2] *= k; mixc(o, o.slice(), sheen, 0.08 * rib * (0.6 + 0.4 * n2) + 0.1 * Math.pow(cell, 3) * (0.4 + 0.6 * n2) * band);
    disease(u, v, 3, 7, 1210, _dz, 1.0 + 0.6 * sm(0.2, 0.7, v)); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2];
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255);
  });
  softVeins(g, throatVeinLines, w, h, true, 3, "rgba(40,4,28,.32)", "rgba(80,16,52,.4)");
  cysts(g, rnd(1203), w, h, 120, 1.5, 4.5, (u, v) => sm(0.3, 0.8, v) * (1 - sm(0.92, 0.97, v)));
  wetBeads(g, rnd(1202), w, h, 260, 2, 6, 0.2);
});
throatTex.repeat.set(FUN_TILE, 1);
const throatVein = fleshTex(512, 1024, (g, w, h) => maskVeins(g, w, h, throatVeinLines, true, 1.4), true);
/* the lip, painted round the pit (u = azimuth / 2 pi, v round the tube: 0.5 its inner face, 0.875 its top-outer, 0.25 under the ground):
   crusted with soil, moss and litter where it lies in the dirt, wet raw flesh on the rim; scarred and torn on the sag side, inflamed and
   stretched shiny on the swollen side, blotched with disease all round */
const lipCrust = (u, v) => { const ph = 2 * Math.PI * v, az = 2 * Math.PI * u, s = 0.75 * Math.cos(ph) - 0.65 * Math.sin(ph) + 0.45 * (fbm(u, v, 40, 3, 1331, 3) - 0.5);
  return sm(0.0, 0.4, s) * (1 - 0.6 * tearW(az, 0.13)) * (1 - 0.2 * swellW(az)); };
const lipTex2 = fleshTex(1024, 128, (g, w, h) => {
  const a = [96, 22, 38], b = [176, 72, 86], hi = [244, 176, 176], scar = [206, 170, 164], wound = [46, 4, 14], infl = [178, 40, 74];
  paintField(g, w, h, (u, v, o) => {
    const az = 2 * Math.PI * u, n = fbm(u, v, 48, 4, 31, 3), m = fbm(u, v, 160, 8, 37, 2), bump = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u * 61 + 3 * n), 4);
    mixc(o, a, b, 0.25 + 0.75 * n); const k = 0.8 + 0.35 * bump; o[0] *= k; o[1] *= k; o[2] *= k; mixc(o, o.slice(), hi, 0.3 * Math.pow(m, 3) + 0.2 * bump * m);
    disease(u, v, 12, 2, 1310, _dz, 1.8); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2];
    const sw = swellW(az), sg = sagW(az), tr = tearW(az, 0.06), tr2 = tearW(az, 0.16);
    mixc(o, o.slice(), infl, 0.75 * sw * (0.6 + 0.4 * n)); mixc(o, o.slice(), [52, 10, 40], 0.7 * sg * sm(0.55, 0.7, fbm(u, v, 30, 3, 1339, 3)));   // necrotic, near black-purple, on the sag side                                                        // swollen: inflamed, stretched shiny
    mixc(o, o.slice(), hi, 0.35 * sw * Math.pow(0.5 + 0.5 * Math.sin(u * 900 + 9 * fbm(u, v, 30, 3, 1333, 2)), 14));
    const ridge = Math.pow(0.5 + 0.5 * Math.sin(u * 1400 + 14 * fbm(u, v, 24, 3, 1335, 2) + v * 6), 8);       // sagging: puckered scar tissue
    mixc(o, o.slice(), scar, sg * (0.25 + 0.45 * ridge) * (0.5 + 0.5 * tr2) + 0.5 * tr2 * ridge);
    mixc(o, o.slice(), wound, 0.85 * tr * sm(0.25, 0.75, Math.cos(2 * Math.PI * (v - 0.62)) * 0.5 + 0.5));          // the tears: dark, wet, raw
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255);
  });
  cysts(g, rnd(1303), w, h, 520, 1.2, 3.2, (u, v) => (0.15 + 1.6 * swellW(2 * Math.PI * u)) * (1 - lipCrust(u, v) * 0.7));
  mucus(g, rnd(1301), w, h, 560, false);
  soilCrust(g, rnd(1305), w, h, lipCrust, 2);
});
const lipSpec = fleshTex(512, 64, (g, w, h) => paintField(g, w, h, (u, v, o) => { o[0] = o[1] = o[2] = 255 * (1 - 0.88 * lipCrust(u, v)) * (0.7 + 0.3 * fbm(u, v, 80, 4, 1337, 2)); }), true);
const gumTex = fleshTex(512, 64, (g, w, h) => {
  const a = [70, 12, 28], b = [150, 48, 66], hi = [250, 190, 190];
  paintField(g, w, h, (u, v, o) => { const n = fbm(u, v, 40, 4, 41, 3), az = 2 * Math.PI * u; mixc(o, a, b, n); mixc(o, o.slice(), hi, 0.4 * Math.pow(fbm(u, v, 120, 8, 43, 2), 4));
    disease(u, v, 10, 2, 1410, _dz, 1.8); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2]; mixc(o, o.slice(), [150, 30, 62], 0.5 * swellW(az)); mixc(o, o.slice(), [190, 150, 140], 0.4 * sagW(az) * fbm(u, v, 60, 4, 1413, 2));
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255); });
  cysts(g, rnd(1304), w, h, 180, 1, 2.2, (u) => 0.3 + swellW(2 * Math.PI * u));
  mucus(g, rnd(1302), w, h, 260, false);
});
/* the lip flaps' paint (u across, v from the root to the tip). Outside: a buried thing's hide, wrinkled grey-brown at the root and crusted
   with packed soil, roots, moss and litter everywhere it lay in the dirt (at rest the flaps lie folded shut over the hole, hide up: the
   clearing's floor). Inside: wet crimson, ridged across like a palate, glandular; crusted only toward the tip and the edges (the two
   lure flaps lie open on the ground, inside up). */
const PET_U = 256, PET_V = 512;
const flapVeinLines = (() => { const r = rnd(1401), lines = []; for (let i = 0; i < 7; i++) veinWalk(r, PET_U * (0.12 + 0.76 * r()), PET_V + 4, -Math.PI / 2 + (r() - 0.5) * 0.5, PET_V * (0.35 + 0.3 * r()), 3 + 2.5 * r(), 3, lines); return lines; })();
const flapRootLines = (() => { const r = rnd(1404), lines = []; for (let i = 0; i < 9; i++) veinWalk(r, PET_U * r(), PET_V * (0.2 + 0.8 * r()), -Math.PI / 2 + (r() - 0.5) * 1.4, PET_V * (0.25 + 0.35 * r()), 2.5 + 3 * r(), 2, lines); return lines; })();
const petalCrust = (u, v) => clamp(sm(0.2, 0.62, v + 0.45 * (fbm(u, v, 5, 9, 1407, 3) - 0.5)) + 0.7 * sm(0.66, 0.97, Math.abs(u - 0.5) * 2 + 0.3 * (fbm(u, v, 7, 13, 1409, 2) - 0.5)), 0, 1) * 0.9;   // inside: tip and edges
const flapCrustOut = (u, v) => clamp(sm(0.05, 0.3, v + 0.35 * (fbm(u, v, 5, 9, 1415, 3) - 0.5)) - 0.35 * sm(0.62, 0.72, fbm(u, v, 3, 6, 1417, 2)), 0, 1) * 0.96;   // outside: nearly all of it, bare in patches
const petalOutTex = fleshTex(PET_U, PET_V, (g, w, h) => {
  const hide = [92, 74, 66], dark = [52, 38, 36], pale = [132, 112, 96];
  paintField(g, w, h, (u, v, o) => {
    const n = fbm(u, v, 6, 10, 51, 3), cr = Math.pow(Math.abs(Math.sin(Math.PI * (v * 23 + 0.9 * fbm(u, v, 3, 5, 53, 2) + 0.4 * Math.abs(u - 0.5)))), 7);   // transverse wrinkles
    mixc(o, dark, hide, 0.35 + 0.65 * n); mixc(o, o.slice(), pale, 0.25 * Math.pow(fbm(u, v, 14, 28, 57, 2), 2)); const k = 1 - 0.45 * cr; o[0] *= k; o[1] *= k; o[2] *= k;
    disease(u, v, 3, 6, 1420, _dz, 1.3); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2];
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255);
  });
  raisedVeins(g, flapVeinLines, w, h, false, "rgba(20,8,12,.55)", "rgba(96,36,52,.8)", "rgba(220,170,170,.25)");
  cysts(g, rnd(1402), w, h, 40, 1.4, 3.5, (u, v) => 1 - sm(0.1, 0.35, v));
  soilCrust(g, rnd(1406), w, h, flapCrustOut, 3);
  raisedVeins(g, flapRootLines, w, h, false, "rgba(24,16,8,.7)", "rgba(88,62,36,.95)", "rgba(170,140,96,.35)");   // roots grown over it
  mucus(g, rnd(1408), w, h, 40, false);
});
const lureCrust = (u, v) => clamp(sm(0.0, 0.12, v + 0.25 * (fbm(u, v, 5, 9, 1419, 3) - 0.5)) + 0.6 * sm(0.4, 0.8, Math.abs(u - 0.5) * 2), 0, 1) * 0.97;   // the lure flaps' palates: they lie in the dirt
const flapInPaint = (crust) => fleshTex(PET_U, PET_V, (g, w, h) => {
  const base = [40, 4, 14], mid = [124, 16, 34], edge = [178, 72, 74], ridgeC = [214, 120, 120];
  paintField(g, w, h, (u, v, o) => {
    mixc(o, base, mid, sm(0, 0.45, v)); const e = Math.abs(u - 0.5) * 2; mixc(o, o.slice(), edge, sm(0.8, 0.98, e));
    const n = fbm(u, v, 6, 12, 61, 3), rg = Math.pow(0.5 + 0.5 * Math.sin(Math.PI * 2 * (v * 11 + 0.5 * fbm(u, v, 4, 8, 63, 2)) - e * 1.2), 8), k = 0.7 + 0.5 * n;
    o[0] *= k; o[1] *= k; o[2] *= k; mixc(o, o.slice(), ridgeC, 0.45 * rg * (1 - 0.6 * e));                                     // palate ridges across it
    disease(u, v, 4, 8, 1422, _dz, 1.4); o[0] *= _dz[0]; o[1] *= _dz[1]; o[2] *= _dz[2];
    for (let i = 0; i < 3; i++) o[i] = clamp(o[i], 0, 255);
  });
  strokeVeins(g, flapVeinLines, "rgba(40,0,20,.55)", 1.4, w, h, false);
  const r = rnd(1403);
  for (let i = 0; i < 90; i++) {                      // glands: thickest toward the root, a sickly yellow in a dark ring
    const y = h * (1 - Math.pow(r(), 0.7) * 0.7), x = w * (0.5 + (r() - 0.5) * 0.85), s = 1 + r() * 2.2;
    g.fillStyle = "rgba(30,0,10,.6)"; g.beginPath(); g.arc(x, y, s + 1.2, 0, 7); g.fill();
    g.fillStyle = `rgb(${150 + r() * 50 | 0},${110 + r() * 50 | 0},${40 + r() * 30 | 0})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    g.fillStyle = "rgba(255,240,220,.5)"; g.fillRect(x - s * 0.4, y - s * 0.5, 1, 1);
  }
  cysts(g, rnd(1410), w, h, 50, 1.2, 3, (u, v) => 0.4 + 0.6 * Math.abs(u - 0.5) * 2);
  mucus(g, r, w, h, 300, true);
  soilCrust(g, rnd(1405), w, h, crust, 2);
});
const petalInTex = flapInPaint(petalCrust), lureInTex = flapInPaint(lureCrust);
const petalSpec = fleshTex(128, 256, (g, w, h) => paintField(g, w, h, (u, v, o) => { o[0] = o[1] = o[2] = 255 * (1 - 0.85 * petalCrust(u, v)); }), true);
const lureSpec = fleshTex(128, 256, (g, w, h) => paintField(g, w, h, (u, v, o) => { o[0] = o[1] = o[2] = 255 * (1 - 0.88 * lureCrust(u, v)); }), true);
const flapOutSpec = fleshTex(128, 256, (g, w, h) => paintField(g, w, h, (u, v, o) => { o[0] = o[1] = o[2] = 255 * (1 - 0.9 * flapCrustOut(u, v)) * 0.6; }), true);
const petalOutVein = fleshTex(PET_U, PET_V, (g, w, h) => maskVeins(g, w, h, flapVeinLines, false, 1.3), true);
const veinMaskTiled = fleshTex(512, 512, (g, w, h) => {   // a general vein mask (tiles both ways)
  const r = rnd(1501), lines = [];
  for (let i = 0; i < 14; i++) veinWalk(r, r() * w, r() * h, r() * 6.3, 200 + r() * 160, 3 + r() * 3, 3, lines);
  maskVeins(g, w, h, lines, 2, 1.5);
}, true);
/* the gullet's lining: one soft ring band of muscle per tile along the tube (u), and the tile is square on the wall (repeat NRG x GUL_TILE_V:
   ~24 x 25 cm), so the round cells stay round; the folds round the tube are the geometry's (gulF.fold) and the vertex shading's */
const GUL_TILE_V = 10;
const gulCell = (u, v) => { const c1 = wobCells(u, v, 4, 4, 1621), c2 = wobCells(u, v, 13, 13, 1623); return [Math.sqrt(sm(0, 0.9, c1[1] - c1[0])), sm(0, 0.6, c2[1] - c2[0])]; };   // broad soft domes, shallow creases
/* the gullet's own vein mask: fewer, broader veins, blurred into the flesh (the general mask's fine sharp web read as hairs down the tube) */
const gutVeinMask = fleshTex(512, 512, (g, w, h) => { const r = rnd(1531), lines = []; for (let i = 0; i < 8; i++) veinWalk(r, r() * w, r() * h, r() * 6.3, 220 + r() * 140, 4 + r() * 3, 2, lines);
  g.filter = "blur(4px)"; maskVeins(g, w, h, lines, 2, 1.8); g.filter = "none"; }, true);
const gulletTex = fleshTex(256, 256, (g, w, h) => {
  const lo = [62, 12, 30], hi = [170, 62, 76], sheen = [255, 206, 206];
  paintField(g, w, h, (u, v, o) => {
    const ring = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u), 2), [cell, cell2] = gulCell(u, v), n = fbm(u, v, 3, 3, 71, 3);
    mixc(o, lo, hi, 0.22 + 0.44 * n + 0.24 * ring + 0.13 * cell + 0.04 * cell2); mixc(o, o.slice(), sheen, 0.08 * Math.pow(cell, 3) * (0.5 + 0.5 * ring) + 0.06 * ring * n);
    disease(u, v, 2, 2, 1612, _dz, 0.7); o[0] = clamp(o[0] * _dz[0], 0, 255); o[1] = clamp(o[1] * _dz[1], 0, 255); o[2] = clamp(o[2] * _dz[2], 0, 255);
  });
  const r = rnd(1601), lines = []; for (let i = 0; i < 5; i++) veinWalk(r, r() * w, r() * h, r() * 6.3, 110, 2.6, 2, lines);
  softVeins(g, lines, w, h, 2, 2.2, "rgba(30,0,26,.3)", "rgba(90,20,80,.42)");
  cysts(g, rnd(1604), w, h, 10, 1.4, 2.6, (u, v) => sm(0.55, 0.75, fbm(u, v, 3, 3, 1605, 2)) * 3);
  wetBeads(g, r, w, h, 70, 2, 5, 0.22);
});
/* the lining's relief for the detailed build (a bump map: the ring band, rounded mucosa cells, soft lumps), tiled as gulletTex */
const gulletBump = MAW_LO ? null : canvasTex(256, 256, (g, w, h) => {
  paintField(g, w, h, (u, v, o) => { const ring = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u), 2), lump = fbm(u, v, 4, 4, 1607, 3), [cell, cell2] = gulCell(u, v);
    o[0] = o[1] = o[2] = clamp(255 * (0.22 + 0.32 * ring + 0.36 * lump + 0.08 * cell), 0, 255); });
});
gulletTex.repeat.set(NRG, GUL_TILE_V);
const stoVeinLines = (() => { const r = rnd(1701), lines = []; for (let i = 0; i < 9; i++) veinWalk(r, r() * 1024, r() * 512, r() * 6.3, 180 + r() * 140, 1.6 + r() * 1.6, 3, lines); return lines; })();
const stomachTex2 = fleshTex(1024, 512, (g, w, h) => {
  const lo = [44, 8, 20], hi = [164, 58, 66], stain = [84, 74, 26], sheen = [255, 210, 200];
  paintField(g, w, h, (u, v, o) => {
    const rg = Math.pow(stoRuga(u, v), 0.6), n = fbm(u, v, 8, 6, 81, 3), lat = Math.abs(v - 0.5) * 2, c1 = wobCells(u, v, 48, 24, 1721), cell = Math.sqrt(sm(0, 0.9, c1[1] - c1[0]));   // rugae as soft rounded folds, mucosa cells on them
    mixc(o, lo, hi, 0.1 + 0.4 * n + 0.42 * rg + 0.12 * cell);
    mixc(o, o.slice(), stain, sm(0.5, 0.75, fbm(u, v, 6, 4, 85, 2)) * sm(0.55, 0.3, v) * 0.45);   // acid-bleached low on the walls
    mixc(o, o.slice(), sheen, 0.16 * Math.pow(rg, 2) * n + 0.1 * Math.pow(cell, 3)); const k = 1 - 0.35 * sm(0.75, 1, lat); o[0] *= k; o[1] *= k; o[2] *= k;
    disease(u, v, 7, 4, 1712, _dz); o[0] = clamp(o[0] * _dz[0], 0, 255); o[1] = clamp(o[1] * _dz[1], 0, 255); o[2] = clamp(o[2] * _dz[2], 0, 255);
  });
  softVeins(g, stoVeinLines, w, h, 2, 2.5, "rgba(26,0,14,.3)", "rgba(66,12,36,.4)");
  if (!FIX18) cysts(g, rnd(1704), w, h, 160, 1.6, 4.2, (u, v) => sm(0.55, 0.72, fbm(u, v, 6, 3, 1705, 2)) * 2.5);   // (fix18, r19 qa19 #17: the stomach's yellow pustules, each with a white glint, read as amber dots hanging in the air in the dark clench shots, ~80.4)
  wetBeads(g, rnd(1702), w, h, 420, 2, 6, 0.2);
});
const stomachBump = MAW_LO ? null : canvasTex(1024, 512, (g, w, h) => {
  paintField(g, w, h, (u, v, o) => { const rg = Math.pow(stoRuga(u, v), 0.6), lump = fbm(u, v, 14, 7, 1707, 3), c1 = wobCells(u, v, 48, 24, 1721), cell = Math.sqrt(sm(0, 0.9, c1[1] - c1[0]));
    o[0] = o[1] = o[2] = clamp(255 * (0.17 + 0.45 * rg + 0.32 * lump + 0.07 * cell), 0, 255); });
});
const stomachVein = fleshTex(1024, 512, (g, w, h) => { g.filter = "blur(3px)"; maskVeins(g, w, h, stoVeinLines, 2, 1.6); g.filter = "none"; }, true);   // soft, blurred into the flesh
const poolTex = fleshTex(256, 256, (g, w, h) => {
  paintField(g, w, h, (u, v, o) => { const n = fbm(u, v, 6, 6, 91, 4), f = sm(0.55, 0.8, n); o[0] = 120 + 120 * f; o[1] = 130 + 110 * f; o[2] = 70 + 90 * f; });
  const r = rnd(1801); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(255,255,220,${0.15 + r() * 0.3})`; g.lineWidth = 0.8; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.stroke(); }
});

/* -- the flesh shader: three.js Phong plus veins that pulse (a wave travelling down them), a wet rim that reads as
      translucency, and glow from the deep throat. Added through onBeforeCompile; the hook survives the PS1 style's own
      onBeforeCompile (setSnap assigns one to every material) by chaining it. Fragment-only, so the outline pass agrees. -- */
const fleshU = { uTime: { value: 0 }, uBeat: { value: 0 }, uHunger: { value: 0 },
  uSlime: { value: 0 }, uSlimeA: { value: new THREE.Color(0xff2a9a) }, uSlimeB: { value: new THREE.Color(0x18d0c8) } };   // the VHS '80s wet coat (16b_vhs80.js sets it; 0 = off)
const FLESH_FRAG = `
  { vec2 vuv = vUv * uVeinRep; float vm = texture2D(uVein, vuv).r;
    float wet = specularStrength;                                        // the specular map doubles as wetness: the soil crust is dry, dull and dark
    float trav = pow(0.5 + 0.5 * sin(vuv.y * uWaveK + uTime * uWave), 4.0);
    totalEmissiveRadiance += uVeinCol * vm * (uVeinBase + uHunger * (0.06 + 0.34 * uBeat) * (0.3 + 0.7 * trav)) * wet;
    float fr = 1.0 - abs(dot(normal, normalize(vViewPosition)));
    totalEmissiveRadiance += uRimCol * uRim * fr * fr * fr * (0.8 + 0.5 * uBeat * uHunger) * wet;
    float dg = clamp((vFlW.y - uGlowY.x) / (uGlowY.y - uGlowY.x), 0.0, 1.0); dg = dg * dg * (3.0 - 2.0 * dg);
    totalEmissiveRadiance += uGlowCol * dg * (0.4 + 0.6 * uBeat);
    if (uSlime > 0.001) {                                                // a practical-FX slime coat: the two gels caught at grazing angles (camera-relative, as
      float nv = abs(dot(normal, normalize(vViewPosition))), fs = pow(1.0 - nv, 3.0);        // the gel lights are), mucus sheets sliding down, hard wet glints
      vec3 env = mix(uSlimeB, uSlimeA, smoothstep(-0.45, 0.45, normal.x * 0.75 + normal.y * 0.45));
      float run = smoothstep(0.62, 1.0, 0.5 + 0.5 * sin(vFlW.x * 31.0 + 3.0 * sin(vFlW.z * 13.0)) + 0.3 * sin(vFlW.z * 27.0 + vFlW.x * 5.0));
      float flow = 0.55 + 0.45 * sin(vFlW.y * 9.0 + uTime * 1.6 + vFlW.x * 4.0);
      totalEmissiveRadiance += wet * uSlime * (env * (0.5 * fs + 0.14 * run * flow * (0.4 + fs)) + vec3(1.0, 0.92, 0.95) * 0.28 * run * smoothstep(0.975, 1.0, nv));
    } }`;
function chainShader(mat, key, patch) {
  let extra = null, extraKey = null;
  Object.defineProperty(mat, "onBeforeCompile", { configurable: true, get: () => (sh, r) => { patch(sh); if (extra) extra(sh, r); }, set: (f) => { extra = f; } });
  Object.defineProperty(mat, "customProgramCacheKey", { configurable: true, get: () => () => key + "|" + (extraKey ? extraKey() : ""), set: (f) => { extraKey = f; } });
}
function fleshify(mat, o) {
  const u = { uVein: { value: o.vein }, uVeinRep: { value: new THREE.Vector2(...(o.rep || [1, 1])) }, uVeinCol: { value: new THREE.Color(o.veinCol || 0) }, uVeinBase: { value: o.veinBase || 0 },
    uWave: { value: o.wave || 0 }, uWaveK: { value: o.waveK || 0 }, uRimCol: { value: new THREE.Color(o.rimCol || 0) }, uRim: { value: o.rim || 0 },
    uGlowCol: { value: new THREE.Color(o.glowCol || 0) }, uGlowY: { value: new THREE.Vector2(...(o.glowY || [0, 1])) }, uBreathe: { value: 0 } };
  mat.userData.flesh = u;
  chainShader(mat, o.breathe ? "fleshB" : "flesh", (sh) => {
    Object.assign(sh.uniforms, u, fleshU);
    let vs = sh.vertexShader;
    if (o.breathe) vs = "uniform float uBreathe; uniform float uTime;\n" + vs.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += objectNormal * uBreathe * sin(dot(position, vec3(1.9, 1.3, 2.3)) * 1.7 - uTime * 0.85);");   // a slow idle breath at rest (0 while simulated)
    sh.vertexShader = "varying vec3 vFlW;\n" + vs.replace("#include <project_vertex>", "vFlW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>");
    sh.fragmentShader = "uniform sampler2D uVein; uniform vec2 uVeinRep; uniform vec3 uVeinCol; uniform float uVeinBase; uniform float uWave; uniform float uWaveK; uniform vec3 uRimCol; uniform float uRim; uniform vec3 uGlowCol; uniform vec2 uGlowY; uniform float uTime; uniform float uBeat; uniform float uHunger; uniform float uSlime; uniform vec3 uSlimeA; uniform vec3 uSlimeB; varying vec3 vFlW;\n"
      + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>" + FLESH_FRAG);
  });
  return mat;
}
/* a mesh deformed on the CPU every frame: recompute normals, then weld the normals across UV seams and poles */
function seamGroups(geo) {
  const p = geo.attributes.position, map = new Map(), out = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; const l = map.get(k); if (l) l.push(i); else map.set(k, [i]); }
  for (const l of map.values()) if (l.length > 1) out.push(l);
  return out;
}
function weldNormals(geo, groups) {
  const n = geo.attributes.normal.array;
  for (const g of groups) { let x = 0, y = 0, z = 0; for (const i of g) { x += n[i * 3]; y += n[i * 3 + 1]; z += n[i * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; for (const i of g) { n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; } }
}
/* -- vertex grids. The flesh walls (funnel, gullet, stomach) are (rows x cols) grids whose last column is the seam twin of the
      first; vertex (r, c) sits at index r * rs + c * cs. The physics and the collision with her run on the `fine` grid; the low-poly
      build shows every sub-th vertex of it (sbDecimate), the detailed build shows all of it. -- */
function sbDecimate(geo, rowsF, colsF, rsF, csF, sub) {
  if (sub === 1) return geo;
  const rows = (rowsF - 1) / sub + 1, cols = (colsF - 1) / sub + 1, rs = rsF === 1 ? 1 : cols, cs = csF === 1 ? 1 : rows, n = rows * cols;
  const P0 = geo.attributes.position.array, U0 = geo.attributes.uv.array, N0 = geo.attributes.normal.array, P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = r * rs + c * cs, f = r * sub * rsF + c * sub * csF; P.set(P0.subarray(f * 3, f * 3 + 3), v * 3); U.set(U0.subarray(f * 2, f * 2 + 2), v * 2); }
  // winding as the generator's: compare one cell's face normal with its vertex normal
  const r0 = rowsF >> 1, a = r0 * rsF, b = a + csF, c = a + rsF, e1 = [P0[c * 3] - P0[a * 3], P0[c * 3 + 1] - P0[a * 3 + 1], P0[c * 3 + 2] - P0[a * 3 + 2]], e2 = [P0[b * 3] - P0[a * 3], P0[b * 3 + 1] - P0[a * 3 + 1], P0[b * 3 + 2] - P0[a * 3 + 2]];
  const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], flip = fn[0] * N0[a * 3] + fn[1] * N0[a * 3 + 1] + fn[2] * N0[a * 3 + 2] < 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const A = r * rs + c * cs, B = A + cs, C = A + rs, D = C + cs; if (flip) I.push(A, B, C, B, D, C); else I.push(A, C, B, B, C, D); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
/* smooth normals for a grid mesh straight from its neighbours (central differences; the seam wraps): a fraction of the cost of
   computeVertexNormals + welding. sign: +1 / -1 so they face as the generator's did (sbNormalSign). */
function sbGridNormals(P, N, rows, cols, rs, cs, sign) {
  for (let r = 0; r < rows; r++) {
    const ru = (r > 0 ? r - 1 : r) * rs, rd = (r < rows - 1 ? r + 1 : r) * rs, rb = r * rs;
    for (let c = 0; c < cols - 1; c++) {
      const cl = (c === 0 ? cols - 2 : c - 1) * cs, cr = (c + 1) * cs, cc = c * cs, a = (rb + cr) * 3, b = (rb + cl) * 3, d = (rd + cc) * 3, e = (ru + cc) * 3;
      const ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2], bx = P[d] - P[e], by = P[d + 1] - P[e + 1], bz = P[d + 2] - P[e + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz), o = (rb + cc) * 3;
      if (l > 1e-12) { const f = sign / l; N[o] = nx * f; N[o + 1] = ny * f; N[o + 2] = nz * f; } else N[o] = N[o + 1] = N[o + 2] = 0;
    }
  }
  for (const r of [0, rows - 1]) {                                          // a pole (the whole row is one point): the mean of the row next to it
    if (N[r * rs * 3] || N[r * rs * 3 + 1] || N[r * rs * 3 + 2]) continue;
    const q = (r === 0 ? 1 : rows - 2) * rs; let x = 0, y = 0, z = 0;
    for (let c = 0; c < cols - 1; c++) { const o = (q + c * cs) * 3; x += N[o]; y += N[o + 1]; z += N[o + 2]; }
    const l = Math.hypot(x, y, z) || 1; for (let c = 0; c < cols - 1; c++) { const o = (r * rs + c * cs) * 3; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; }
  }
  for (let r = 0; r < rows; r++) { const o = (r * rs + (cols - 1) * cs) * 3, q = r * rs * 3; N[o] = N[q]; N[o + 1] = N[q + 1]; N[o + 2] = N[q + 2]; }
}
function sbNormalSign(geo, rows, cols, rs, cs) {
  const P = geo.attributes.position.array, N0 = Float32Array.from(geo.attributes.normal.array), N = new Float32Array(N0.length); sbGridNormals(P, N, rows, cols, rs, cs, 1);
  let d = 0; for (let i = 0; i < N.length; i++) d += N[i] * N0[i]; return d >= 0 ? 1 : -1;
}
/* her body as spheres around the rig's bones (world space): the walls cling to these and never pass through them */
const HER_BODY = [["pelvis", 0, 0.02, 0, 0.16], ["spine", 0, 0.16, 0, 0.17], ["neck", 0, -0.12, 0, 0.16], ["head", 0, 0.1, 0.02, 0.13], ["el", "L", 0, 0, 0.065], ["el", "R", 0, 0, 0.065],
  ["hand", "L", 0, -0.04, 0.06], ["hand", "R", 0, -0.04, 0.06], ["kn", "L", 0, 0, 0.085], ["kn", "R", 0, 0, 0.085], ["ft", "L", 0, -0.05, 0.075], ["ft", "R", 0, -0.05, 0.075]];
const herBodyPts = HER_BODY.map((b) => ({ p: new V(), r: b[4] }));
function updateHerBody() {
  char.updateMatrixWorld(true);
  HER_BODY.forEach((b, i) => {
    const bone = b[1] === "L" || b[1] === "R" ? (b[0] === "el" || b[0] === "hand" ? R["arm" + b[1]][b[0]] : R["leg" + b[1]][b[0]]) : R[b[0]];
    herBodyPts[i].p.set(b[1] === "L" || b[1] === "R" ? 0 : b[1], b[2], b[3]); bone.localToWorld(herBodyPts[i].p);
  });
  return herBodyPts;
}
/* cling: pull a wall point (x,y,z in the same space as pts) toward the nearest body spheres, never inside them */
const _cl = new V();
function bodyBox(pts, reach) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of pts) { const e = q.r + reach; b[0] = Math.min(b[0], q.p.x - e); b[1] = Math.min(b[1], q.p.y - e); b[2] = Math.min(b[2], q.p.z - e); b[3] = Math.max(b[3], q.p.x + e); b[4] = Math.max(b[4], q.p.y + e); b[5] = Math.max(b[5], q.p.z + e); } return b; }
const inBox = (b, x, y, z) => x > b[0] && y > b[1] && z > b[2] && x < b[3] && y < b[4] && z < b[5];
function cling(x, y, z, pts, w, reach, out) {
  let dx = 0, dy = 0, dz = 0;
  for (const b of pts) {
    const ex = b.p.x - x, ey = b.p.y - y, ez = b.p.z - z, d2 = ex * ex + ey * ey + ez * ez, R2 = (b.r + reach) * (b.r + reach);
    if (d2 > R2) continue; const d = Math.sqrt(d2) || 1e-4;
    const f = 1 - (d - b.r) / reach, m = d < b.r ? (d - b.r) : w * (d - b.r) * f * f;   // inside: pushed out to the skin; near: drawn in, hugging
    dx += ex / d * m; dy += ey / d * m; dz += ez / d * m;
  }
  out.set(x + dx, y + dy, z + dz); return out;
}

/* -- the funnel: a throat of ribbed, pleated flesh -- */
const pitGroup = joint(scene, PIT.x, 0, PIT.z);
const PROF = [[0.4, -3.62], [0.42, -3.3], [0.5, -3.0], [0.72, -2.3], [1.1, -1.6], [1.38, -1.0], [1.53, -0.5], [1.6, 0.0]];
const funnelR = (y) => { for (let i = 0; i < PROF.length - 1; i++) { const [r0, y0] = PROF[i], [r1, y1] = PROF[i + 1]; if (y >= y0 && y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0)); } return RIM; };
const FUN_SUB = MAW_LO ? 2 : 1, FUN_SEG = MAW_LO ? 24 : 72, FUN_ROWS = MAW_LO ? 16 : 52, FUN_SEGF = FUN_SEG * FUN_SUB, FUN_ROWSF = FUN_ROWS * FUN_SUB;   // shown / fine (physics) resolution
{
  const pts = [];                 // sampled from the same piecewise profile the poses use, softened at the joints
  for (let j = 0; j <= FUN_ROWSF; j++) {
    const y = lerp(-3.62, 0.05, j / FUN_ROWSF);
    const fr = (yy) => (yy > 0 ? lerp(1.6, 1.66, yy / 0.05) : funnelR(yy));
    let r = fr(y); if (y < -0.12 && y > -3.5) r = 0.5 * r + 0.25 * fr(y - 0.08) + 0.25 * fr(y + 0.08);
    pts.push(new THREE.Vector2(r, y));
  }
  const phi0 = Math.atan2(-away.x, -away.z);                      // the seam sits on the far side from her
  const fine = new THREE.LatheGeometry(pts, FUN_SEGF, phi0), geo0 = fine;
  const p = fine.attributes.position, np = pts.length, sculpt = MAW_LO ? 0.45 : 1;                  // (the low-poly build leaves most of the ribs to the paint)
  for (let idx = 0; idx < p.count; idx++) {
    const i = Math.floor(idx / np), j = idx % np, u = i / FUN_SEGF, v = j / (np - 1);
    const u3 = (u * FUN_TILE) % 1, rib = funRib(funRibW(u3, v)) * funRibD(u3, v) * sm(0.03, 0.12, v) * (1 - sm(0.86, 0.95, v)), pl = Math.pow(funPleat(u % 1, v), 0.5) * (1 - sm(0.85, 0.97, v)) * (1 + 0.6 * sm(0.15, 0, v));   // rounded pleats (they used to deepen into a starburst of ridges at the throat)
    const az = Math.atan2(p.getZ(idx), p.getX(idx)), y = p.getY(idx), sw = swellW(az);
    const lump = (fbm(u % 1, v, 10, 12, 21, 2) - 0.5) * (0.05 + (0.05 * sw + 0.03 * herMask(az)) * sm(-3.3, -2.6, y)) * (1 - sm(0.9, 1, v));   // lumpier, and out of round (funIrr)
    const knob = Math.pow(fbm(u % 1, v, 28, 30, 23, 2), 4) * 0.06 * herMask(az) * sm(-3.3, -2.6, y) * sm(0.08, 0.3, v) * (1 - sm(0.85, 0.95, v));
    const r = Math.hypot(p.getX(idx), p.getZ(idx)), dr = (-(0.055 * rib + 0.022 * pl) + lump - knob) * sculpt, k = Math.max(0.2, (r + dr) / r) * (1 + funIrr(az, y));
    p.setXYZ(idx, p.getX(idx) * k, p.getY(idx), p.getZ(idx) * k);
  }
  fine.computeVertexNormals();
  const geo = sbDecimate(fine, np, FUN_SEGF + 1, 1, np, FUN_SUB);
  { // the disease in vertex colour (the paint tiles three times round; this does not): blotches, an inflamed swollen side, a pale scarred sag side
    const P = geo.attributes.position, C = new Float32Array(P.count * 3), o = [1, 1, 1];
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), az = Math.atan2(z, x), u = azU(az), v = clamp((y + 3.62) / 3.67, 0, 1);
      disease(u, v, 5, 4, 1250, o, 1.5); const sw = swellW(az), sg = sagW(az) * sm(-1.6, -0.2, y);
      C[i * 3] = o[0] * (1 + 0.12 * sw) * (1 + 0.08 * sg); C[i * 3 + 1] = o[1] * (1 - 0.25 * sw) * (1 + 0.1 * sg); C[i * 3 + 2] = o[2] * (1 - 0.12 * sw) * (1 + 0.12 * sg); }
    geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
  }
  const funnelMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x685252, map: throatTex, vertexColors: true, side: THREE.DoubleSide,   // (both faces: from under the ground it was see-through)
    specular: 0x0c0708, shininess: 60 }),
    { vein: throatVein, veinCol: 0xc02040, veinBase: 0.05, wave: -5.5, waveK: 9, rimCol: 0x801a28, rim: 0.3, glowCol: 0x9a2a0e, glowY: [-1.2, -3.6] });
  const funnel = new THREE.Mesh(geo, funnelMat);
  funnel.receiveShadow = true; pitGroup.add(funnel);
  funnel.userData.base = Float32Array.from(p.array); funnel.userData.np = np; funnel.userData.phi0 = phi0; funnel.userData.nsign = sbNormalSign(geo0, np, FUN_SEGF + 1, 1, np);   // base: the fine grid, at rest
  pitGroup.userData.funnel = funnel; funnel.userData.glow0 = funnelMat.userData.flesh.uGlowCol.value.clone();
}
/* -- the lip: a thick lumpy wet ring, and inside it a ridge of gums studded with nodules -- */
const lipMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x9e8e88, map: lipTex2, specularMap: lipSpec, specular: 0x3a2222, shininess: 90 }), { vein: veinMaskTiled, rep: [8, 1], veinCol: 0xff3050, veinBase: 0.03, wave: 3, waveK: 6, rimCol: 0xc04050, rim: 0.14 });
const gumMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xbaa2a2, map: gumTex, specular: 0x382020, shininess: 90 }), { vein: veinMaskTiled, rep: [6, 1], veinCol: 0xff3050, veinBase: 0.04, rimCol: 0xd04050, rim: 0.35 });
/* the lip's and the gums' lopsided ring: per azimuth th (local x, y = pitGroup x, z; local +z is down) the centre line follows the funnel's
   out-of-round top (funIrr), the tube swells puffy on SWELL_AZ, sags, thins and tears on SAG_AZ (TEAR_AZ: ragged notches whose flaps hang).
   ringShape(o, th, out) -> out = [centre radius, centre drop (local z), tube scale] */
const LIP_SH = { lip: { y: 0.03, swell: 0.95, puff: 0.45, sag: 0.42, drop: 0.16, tear: 0.5 }, gum: { y: -0.1, swell: 0.45, puff: 0.25, sag: 0.2, drop: 0.05, tear: 0.3 } };
function ringShape(o, R0, th, out) {
  const sw = swellW(th), sg = sagW(th), tr = tearW(th), puff = Math.pow(0.5 + 0.5 * Math.cos(th * 23 + 2 * Math.sin(th * 5)), 2);
  out[0] = R0 * (1 + funIrr(th, o.y)); out[1] = o.drop * sg + 0.03 * tr; out[2] = (1 + o.swell * sw + o.puff * sw * puff) * (1 - o.sag * sg) * (1 - o.tear * tr); return out;
}
const _rs = [0, 0, 0];
/* a point on the ring's surface at azimuth th, tube angle ph (0 out, -pi/2 up), lifted off it by `off` (the lumps not counted) */
function ringPoint(o, R0, tube, th, ph, off, out) { ringShape(o, R0, th, _rs); const rr = tube * _rs[2] + off, c = Math.cos(ph), z = Math.sin(ph) * rr; return out.set(Math.cos(th) * (_rs[0] + c * rr), Math.sin(th) * (_rs[0] + c * rr), _rs[1] + (z > 0 ? z * 0.8 : z)); }
function asymTorus(o, R0, tube, segT, segR, seed, amp) {
  const geo = new THREE.TorusGeometry(R0, tube, segT, segR), p = geo.attributes.position, c = new V(), q = new V();
  for (let i = 0; i < p.count; i++) {
    q.set(p.getX(i), p.getY(i), p.getZ(i)); const th = Math.atan2(q.y, q.x); c.set(Math.cos(th) * R0, Math.sin(th) * R0, 0); q.sub(c);
    const u = (th / (2 * Math.PI) + 1) % 1, k = 1 + amp * (fbm(u, 0.3, 40, 1, seed, 3) - 0.5) * 2 + amp * 0.6 * Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * u * 61), 4);
    ringShape(o, R0, th, _rs); const tr = tearW(th);
    q.multiplyScalar(k * _rs[2]); if (q.z > 0) q.z *= 0.8;
    q.z += 0.045 * tr;                                                                                     // the torn flaps droop
    p.setXYZ(i, Math.cos(th) * _rs[0] + q.x, Math.sin(th) * _rs[0] + q.y, _rs[1] + q.z);
  }
  geo.computeVertexNormals(); weldNormals(geo, seamGroups(geo)); return geo;
}
const LIP_R0 = RIM + 0.05, LIP_T = 0.12, GUM_R0 = RIM - 0.08, GUM_T = 0.075;
{
  const lip = new THREE.Mesh(MAW_LO ? asymTorus(LIP_SH.lip, LIP_R0, LIP_T, 6, 32, 101, 0.1) : asymTorus(LIP_SH.lip, LIP_R0, LIP_T, 16, 200, 101, 0.22), lipMat);
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.03; lip.receiveShadow = true; lip.castShadow = true; pitGroup.add(lip);
  const gum = new THREE.Mesh(MAW_LO ? asymTorus(LIP_SH.gum, GUM_R0, GUM_T, 4, 28, 107, 0.15) : asymTorus(LIP_SH.gum, GUM_R0, GUM_T, 12, 160, 107, 0.35), gumMat);
  gum.rotation.x = Math.PI / 2; gum.position.y = -0.1; gum.receiveShadow = true; pitGroup.add(gum);
  pitGroup.userData.lip = lip; pitGroup.userData.gum = gum;
  // gum nodules: a ring of wet knuckles, bunched between the teeth, clustered on the swollen side
  const r = rnd(202), nod = joint(pitGroup); pitGroup.userData.nodules = nod;
  const N = MAW_LO ? 32 : 90, im = new THREE.InstancedMesh(MAW_LO ? new THREE.SphereGeometry(1, 5, 3) : new THREE.SphereGeometry(1, 10, 8), gumMat, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    let a = (i / N) * Math.PI * 2 + r() * 0.06; if (i % 4 === 3) a = SWELL_AZ + (r() - 0.5) * 1.6;
    const sw = swellW(a), s = (0.03 + r() * 0.05 * (r() < 0.2 ? 1.8 : 1)) * (1 + 0.6 * sw), y = -0.06 - r() * 0.2, rr = funnelR(y) * (1 + funIrr(a, y)) - 0.07 - r() * 0.04;
    q.setFromEuler(new THREE.Euler(r() * 0.4, -a, r() * 0.4));
    m4.compose(new V(Math.cos(a) * rr, y, Math.sin(a) * rr), q, new V(s * 1.3, s * 0.7, s)); im.setMatrixAt(i, m4);
  }
  im.receiveShadow = true; nod.add(im);
}
/* -- teeth: uneven, mismatched rows of curved, blade-flattened fangs of varied size and hook, enamel stained toward the gum. Away from her
      side the rows wander up and down, and some teeth are broken off (a jagged dentine stump, rotten at the pulp), some only half erupted
      through a swollen gum, a few grow at wrong angles (up, sideways, back into the wall), some are crowded in beside another and some are
      missing, a bare socket left. Each ring is ONE merged mesh (vertex colours), so the variety costs no draw calls. -- */
const toothMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x4a4440, shininess: 70 });
function toothGeo(len, rad, curve, flat = 0.62, seg = MAW_LO ? 3 : 8, rs = MAW_LO ? 3 : 7, cut = 1, seed = 1) {
  const P = [], C = [], I = [], c = new V(), gumC = [0.5, 0.16, 0.2], mid = [0.86, 0.74, 0.52], tip = [1, 0.97, 0.9], dentin = [0.66, 0.52, 0.3], pulp = [0.22, 0.1, 0.07];
  const nSeg = cut < 1 ? Math.max(2, Math.round(seg * cut)) : seg, sMax = cut < 1 ? cut : 1, r = rnd(seed);
  let th = 0, cy = 0, cz = 0;
  for (let i = 0; i <= nSeg; i++) {
    const s = sMax * i / nSeg; if (i > 0) { const thm = curve * Math.pow(sMax * (i - 0.5) / nSeg, 1.3); c.y += Math.cos(thm) * len * sMax / nSeg; c.z += Math.sin(thm) * len * sMax / nSeg; }
    th = curve * Math.pow(s, 1.3); const ny = -Math.sin(th), nz = Math.cos(th), rr = rad * len * Math.pow(1 - s, 0.85) + 0.0015, top = cut < 1 && i === nSeg;
    let col = s < 0.3 ? mixc([0, 0, 0], gumC, mid, s / 0.3) : mixc([0, 0, 0], mid, tip, (s - 0.3) / 0.5); if (cut < 1) col = mixc([0, 0, 0], col, dentin, sm(0.3, 1, s / sMax) * 0.8);
    for (let k = 0; k < rs; k++) { const ph = (k / rs) * Math.PI * 2, cx = Math.cos(ph) * rr * flat, cn = Math.sin(ph) * rr, jag = top ? (r() - 0.35) * rr * 1.6 : 0;
      P.push(cx, c.y + ny * cn + Math.cos(th) * jag, c.z + nz * cn + Math.sin(th) * jag); C.push(...col); }
    cy = c.y; cz = c.z;
  }
  for (let i = 0; i < nSeg; i++) for (let k = 0; k < rs; k++) { const a = i * rs + k, b = i * rs + (k + 1) % rs, cc = (i + 1) * rs + k, d = (i + 1) * rs + (k + 1) % rs; I.push(a, cc, b, b, cc, d); }
  if (cut < 1) { const ci = P.length / 3, l = nSeg * rs; P.push(0, cy - Math.cos(th) * 0.02 * len, cz - Math.sin(th) * 0.02 * len); C.push(...pulp); for (let k = 0; k < rs; k++) I.push(l + k, ci, l + (k + 1) % rs); }   // the broken face: a rotten pit
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  g.userData.tip = c.clone(); return g;
}
const TOOTH_V = [toothGeo(1, 0.16, 0.55), toothGeo(1, 0.13, 1.0), toothGeo(1, 0.19, 0.22), toothGeo(1, 0.11, 1.4)];
const TOOTH_B = [toothGeo(1, 0.17, 0.5, 0.62, undefined, undefined, 0.5, 31), toothGeo(1, 0.2, 0.3, 0.7, undefined, undefined, 0.36, 37), toothGeo(1, 0.14, 0.9, 0.62, undefined, undefined, 0.62, 41)];
/* a bare socket (a dark pit in a raw pink rim) and a swollen gum mound round a half-erupted tooth: lathed cups, axis +y */
const SOCKET_G = (() => { const pts = [[0.001, -0.35], [0.35, -0.42], [0.72, -0.1], [0.95, 0.12], [1.12, 0.1], [1.35, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(pts, MAW_LO ? 5 : 10);
  const p = g.attributes.position, C = []; for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getZ(i)); C.push(...mixc([0, 0, 0], [0.12, 0.02, 0.04], [0.78, 0.38, 0.42], sm(0.3, 1.0, rr))); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute("uv"); g.computeVertexNormals(); return g; })();
const MOUND_G = (() => { const g = new THREE.SphereGeometry(1, MAW_LO ? 5 : 9, MAW_LO ? 3 : 6, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position, C = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); C.push(...mixc([0, 0, 0], [0.42, 0.1, 0.16], [0.72, 0.3, 0.36], y)); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute("uv"); return g; })();
// a basis that points local +y along dir and bends the tooth (local +z) toward `bend`
function toothMatrix(pos, dir, bend, len, thick, out) {
  const Y = dir.clone().normalize(), Z = bend.clone().addScaledVector(Y, -bend.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize();
  const X = new V().crossVectors(Y, Z); return out.makeBasis(X.multiplyScalar(len * thick), Y.multiplyScalar(len), Z.multiplyScalar(len * thick)).setPosition(pos);
}
const teethRings = [];
{
  const r = rnd(303), m4 = new THREE.Matrix4(), down = new V(0, -1, 0), up = new V(0, 1, 0);
  // [y, count, length, gap at her side]: the first five keep their old slots (17_game hides 3 and 4 when lean); the rest stagger between them
  for (const [ri, [y, n, len, gap]] of [[-0.3, 30, 0.34, true], [-0.95, 26, 0.38, true], [-1.6, 22, 0.32, false], [-2.3, 16, 0.26, false], [-2.9, 11, 0.21, false],
                                   [-0.55, 34, 0.17, true], [-1.27, 26, 0.2, true], [-1.95, 20, 0.18, false], [-3.25, 9, 0.15, false]].entries()) {
    const ring = joint(pitGroup); ring.userData.y = y; ring.userData.tips = []; teethRings.push(ring);
    const list = [], wav = r() * 6.3;
    const put = (geo, pos, dir, bend, L, thick) => { toothMatrix(pos, dir, bend, L, thick, m4); list.push({ geo, m: m4.clone() }); return m4; };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (y * 1.7) + (r() - 0.5) * 0.12;
      const da = Math.atan2(Math.sin(a - herAz), Math.cos(a - herAz)), wild = herMask(a), kind = r(), sz = r(), ang = r(), jit = r();
      if (gap && Math.abs(da) < 0.42) continue;
      const yy = y + (jit - 0.5) * 0.06 + wild * (0.09 * Math.sin(a * 2 + wav) + 0.05 * Math.sin(a * 5 + ri)) * (y < -2.6 ? 0.5 : 1), rr = funnelR(yy) * (1 + funIrr(a, yy));
      const big = sz < 0.16 ? 1.5 : 1, L = len * (0.6 + 0.7 * r()) * big * (wild > 0.5 ? 0.7 + 0.75 * Math.pow(r(), 1.5) : !gap && Math.abs(da) < 0.4 ? 0.7 : 1);   // (short where she claws past them)
      const radial = new V(Math.cos(a), 0, Math.sin(a)), tang = new V(-Math.sin(a), 0, Math.cos(a));
      const dir = radial.clone().negate().add(new V(0, -(0.3 + 0.45 * ang), 0)).addScaledVector(tang, (r() - 0.5) * (0.35 + 0.6 * wild)).normalize();
      const pos = radial.clone().multiplyScalar(rr - 0.035).setY(yy), v = big > 1 ? (r() < 0.5 ? 1 : 3) : (r() * 4) | 0, thick = 0.85 + 0.4 * r();
      if (wild > 0.5 && kind < 0.1) {                                                   // missing: a bare socket
        put(SOCKET_G, radial.clone().multiplyScalar(rr - 0.006).setY(yy), radial.clone().negate().add(new V(0, -0.25, 0)), up, L * 0.09, 2.6); continue;
      }
      if (wild > 0.5 && kind < 0.24) {                                                  // broken off
        const b = TOOTH_B[(kind * 100 | 0) % 3]; put(b, pos, dir, down, L, thick + 0.15); ring.userData.tips.push({ a, p: b.userData.tip.clone().applyMatrix4(m4) }); continue;
      }
      if (wild > 0.5 && kind < 0.36) {                                                  // half erupted through a swollen gum
        const sink = 0.4 + 0.25 * r(), p2 = pos.clone().addScaledVector(dir, -L * sink);
        put(TOOTH_V[v], p2, dir, down, L, thick); ring.userData.tips.push({ a, p: TOOTH_V[v].userData.tip.clone().applyMatrix4(m4) });
        put(MOUND_G, radial.clone().multiplyScalar(rr - 0.015).setY(yy + 0.01), radial.clone().negate(), up, L * 0.07, 1.9); continue;
      }
      if (wild > 0.5 && kind < 0.45) {                                                  // growing wrong: up the wall, along it, or back into it
        const w = r(), d2 = w < 0.4 ? radial.clone().multiplyScalar(-0.35).add(new V(0, 1, 0)) : w < 0.8 ? tang.clone().multiplyScalar(r() < 0.5 ? 1 : -1).add(new V(0, -0.25, 0)).addScaledVector(radial, -0.3) : radial.clone().multiplyScalar(-0.15).add(new V(0, -1, 0));
        put(TOOTH_V[(v + 1) % 4], pos, d2.normalize(), w < 0.4 ? radial.clone().negate() : down, L * 0.85, thick); ring.userData.tips.push({ a, p: TOOTH_V[(v + 1) % 4].userData.tip.clone().applyMatrix4(m4) }); continue;
      }
      put(TOOTH_V[v], pos, dir, down, L, thick); ring.userData.tips.push({ a, p: TOOTH_V[v].userData.tip.clone().applyMatrix4(m4) });
      if (wild > 0.5 && kind > 0.86) {                                                  // a small one crowded in beside it, skewed
        const a2 = a + (r() < 0.5 ? 1 : -1) * 0.05, rad2 = new V(Math.cos(a2), 0, Math.sin(a2)), d3 = rad2.clone().negate().add(new V(0, -0.2 - 0.6 * r(), 0)).addScaledVector(tang, (r() - 0.5) * 1.2).normalize();
        put(TOOTH_V[(v + 2) % 4], rad2.multiplyScalar(rr - 0.03).setY(yy + (r() - 0.5) * 0.08), d3, down, L * (0.35 + 0.25 * r()), 0.9);
      }
    }
    const mesh = new THREE.Mesh(mergeGeos(list), toothMat); ring.add(mesh);
  }
}
/* -- the lip flaps: a lopsided crown of fleshy, earth-crusted lips round the hole, no two alike and no regular spacing: big hooded ones that
      curl over the mouth, shrivelled ones, a swollen one, one torn half off its root that hangs, and the two lure flaps by her side, which lie
      open on the ground as ridges of dirt. The rest lie folded shut over the hole at rest, hide up: a low mound of soil, roots and litter, part
      of the clearing, until it strikes. Thick rolled margins, a ridged wet palate inside with a row of hooked teeth at the root. Each is skinned
      on four bones (sprung chains, sbPetals), so they peel open, whip and settle. (The array keeps its old name, `petals`.) -- */
// d: azimuth from herAz; len, wid, th (thickness), hood (curls over the mouth when it rears), shriv, torn, swell; rest: the hinge angle at rest
// (2.9 lies open on the ground, ~0.1 folded shut over the hole); open: an offset on the story's open angle; droop: how limp it hangs under its
// own weight (per bone); curl: + hooded in over the mouth as it rears, - flared back like a peeled lip; yaw: the lure flaps lie skewed toward where she will kneel (azimuth offset, gone once they rear)
const FLAPS = [
  { curl: 0.25, d: 0.42, len: 1.5, wid: 0.86, th: 1.0, hood: 0.55, rest: 3.04, open: 0.3, droop: 0.14, yaw: -0.36, lure: true },
  { curl: -0.3, d: -0.43, len: 1.36, wid: 0.82, th: 1.1, hood: 0.45, rest: 3.06, open: 0.36, droop: 0.16, yaw: 0.22, lure: true },
  { curl: 0.0, d: 1.04, len: 0.78, wid: 0.46, th: 0.6, hood: 0.1, shriv: 1, rest: 0.12, open: 0.55, droop: 0.45 },
  { curl: 0.85, d: 1.62, len: 2.15, wid: 1.55, th: 1.3, hood: 1.0, rest: 0.36, open: -0.5, droop: 0.08 },
  { curl: 0.75, d: 2.3, len: 1.95, wid: 1.0, th: 1.15, hood: 1.0, rest: 0.33, open: -0.4, droop: 0.1 },
  { curl: 0.3, d: 2.93, len: 1.55, wid: 1.45, th: 1.0, hood: 0.6, rest: 0.27, open: -0.15, droop: 0.15 },
  { curl: -0.2, d: -2.52, len: 0.86, wid: 0.5, th: 0.65, hood: 0.15, shriv: 0.9, rest: 0.14, open: 0.5, droop: 0.42 },
  { curl: -0.5, d: -1.86, len: 1.3, wid: 1.1, th: 1.6, hood: 0.4, swell: 1, rest: 0.28, open: 0.75, droop: 0.3 },
  { curl: 0.0, d: -1.12, len: 1.3, wid: 1.0, th: 0.95, hood: 0.3, torn: true, rest: 0.1, open: 0.8, droop: 1.0 },
];
FLAPS.forEach((f, i) => { f.i = i; f.shriv = f.shriv || 0; f.swell = f.swell || 0; f.yaw = f.yaw || 0; f.az = herAz + f.d; f.asym = (hash(i, 91) - 0.5) * 0.9; });
const PETALS = FLAPS.length, PB_F = [0, 0.26, 0.52, 0.77];
const flapHW = (f, v) => { const e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.32) / 0.68), 2.4)));
  return f.wid * (0.46 + 0.1 * Math.sin(Math.PI * Math.min(v, 1) * 0.8)) * (1 - 0.22 * v) * (1 - 0.3 * f.shriv * v) * (0.15 + 0.85 * e) * (1 + 0.09 * f.shriv * Math.sin(v * 37) + 0.16 * (fbm(v, 0.5, 9, 1, 1440 + f.i, 2) - 0.5)) + 0.01; };
const flapMid = (f, u, v) => (f.hood * 0.1 * Math.sin(Math.PI * v) - (0.06 + 0.1 * f.hood) * u * u * Math.sin(Math.PI * Math.min(1, v * 1.2))) * f.len / 1.5 + 0.022 * f.shriv * Math.sin(v * 29 + u * 2.5);
const flapTh = (f, u, v) => f.th * (1 + 0.3 * f.swell) * ((0.018 + 0.08 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.55 * v)) * (1 - 0.45 * f.shriv) + 0.045 * Math.exp(-Math.pow((1 - Math.abs(u)) / 0.14, 2)) * (1 - 0.35 * v));
const flapUMin = (f, v) => f.torn ? lerp(0.25, -1, sm(0.2, 0.36, v)) : -1;          // the torn one hangs by the outer half of its root
/* a point on flap f's outer (hide) or inner (palate) face, in the flap's own frame: x across, y out of the hide, z from the root */
function flapPoint(f, u, v, inner, out = new V()) {
  const m = flapMid(f, u, v), th = flapTh(f, u, v), y = inner ? m - th / 2 - 0.006 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * v * 11), 8) * (1 - Math.abs(u))
    : m + th / 2 + 0.012 * f.th * (fbm((u + 1) / 2, v, 4, 8, 1430 + f.i, 2) - 0.5);
  return out.set(u * flapHW(f, v) * (1 + f.asym * Math.sign(u) * 0.4 * v), y, v * f.len);
}
const petalPoint = (u, v, inner, out = new V()) => flapPoint(FLAPS[0], u, v, inner, out);
const flapLeafTex = fleshTex(64, 32, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.47, h * 0.4, 0, 0, 7); g.fill();
  g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(w * (0.25 + 0.17 * k), h * (k % 2 ? 0.12 : 0.9), 3 + k, 0, 7); g.fill(); } g.globalCompositeOperation = "source-over";
  g.strokeStyle = "rgba(60,40,20,.7)"; g.lineWidth = 1; g.beginPath(); g.moveTo(2, h / 2); g.lineTo(w - 2, h / 2); g.stroke(); }, true);
function flapGeo(f) {
  const P = [], UV = [], SI = [], SW = [], C = [], G = [[], [], [], []], L = f.len, BZ = PB_F.map((x) => x * L);
  const skin = (z) => { let k = 0; while (k < BZ.length - 1 && z > BZ[k + 1]) k++; if (k === BZ.length - 1) return [k, 0, 1, 0]; const w = (z - BZ[k]) / (BZ[k + 1] - BZ[k]); return [k, k + 1, 1 - w, w]; };
  const add = (x, y, z, u, v, col, zs = z) => { P.push(x, y, z); UV.push(u, v); const s = skin(zs); SI.push(s[0], s[1], 0, 0); SW.push(s[2], s[3], 0, 0); C.push(...(col || [1, 1, 1])); return P.length / 3 - 1; };
  const NU = MAW_LO ? 5 : 16, NV = MAW_LO ? 7 : 26, q = new V(), grid = [[], []], r = rnd(505 + 17 * f.i);
  const jag = Array.from({ length: NV + 1 }, (_, j) => f.torn ? 0.16 * (r() - 0.5) * sm(0.02, 0.1, j / NV) * (1 - sm(0.3, 0.45, j / NV)) : 0);
  for (let fc = 0; fc < 2; fc++) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const v = j / NV, u = lerp(flapUMin(f, v) + jag[j], 1, i / NU); flapPoint(f, u, v, fc === 1, q); grid[fc].push(add(q.x, q.y, q.z, (u + 1) / 2, v)); }
  const at = (fc, i, j) => grid[fc][j * (NU + 1) + i];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a0 = at(0, i, j), b0 = at(0, i + 1, j), c0 = at(0, i, j + 1), d0 = at(0, i + 1, j + 1); G[0].push(a0, c0, b0, b0, c0, d0);
    const a1 = at(1, i, j), b1 = at(1, i + 1, j), c1 = at(1, i, j + 1), d1 = at(1, i + 1, j + 1); G[1].push(a1, b1, c1, b1, d1, c1);
  }
  for (let j = 0; j < NV; j++) {                                                   // the rolled margins along both edges
    const O = at(0, 0, j), O1 = at(0, 0, j + 1), I = at(1, 0, j), I1 = at(1, 0, j + 1); G[1].push(O, I, O1, O1, I, I1);
    const Q = at(0, NU, j), Q1 = at(0, NU, j + 1), J = at(1, NU, j), J1 = at(1, NU, j + 1); G[1].push(Q, Q1, J, Q1, J1, J);
  }
  for (let i = 0; i < NU; i++) { const O = at(0, i, 0), O1 = at(0, i + 1, 0), I = at(1, i, 0), I1 = at(1, i + 1, 0); G[1].push(O, O1, I, O1, I1, I);   // the root
    const T = at(0, i, NV), T1 = at(0, i + 1, NV), U = at(1, i, NV), U1 = at(1, i + 1, NV); G[1].push(T, U, T1, T1, U, U1); }                          // the blunt tip
  const m4 = new THREE.Matrix4(), pv = new V();
  const tooth = (geo, pos, dir, bend, len, thick) => {                              // bake a tooth into the flap, rigid on the bone where it roots
    toothMatrix(pos, dir, bend, len, thick, m4); const p = geo.attributes.position, c = geo.attributes.color, base = P.length / 3;
    for (let k = 0; k < p.count; k++) { pv.set(p.getX(k), p.getY(k), p.getZ(k)).applyMatrix4(m4); add(pv.x, pv.y, pv.z, 0.5, 0.5, [c.getX(k), c.getY(k), c.getZ(k)], pos.z); }
    const ix = geo.index.array; for (let k = 0; k < ix.length; k++) G[2].push(base + ix[k]);
  };
  // a row of hooked teeth on the palate at the root, raked back toward the throat (the same mismatched, broken, stained teeth as the rings)
  const nT = MAW_LO ? (f.shriv ? 1 : 3) : Math.round((f.shriv ? 2 : 4) + 5 * f.wid), u0 = Math.max(-0.82, flapUMin(f, 0.1) + 0.12);
  for (let k = 0; k < nT; k++) {
    const u = lerp(u0, 0.82, (k + 0.5) / nT) + (r() - 0.5) * 0.08, v = 0.06 + 0.06 * r(), pos = flapPoint(f, u, v, true, new V()); pos.y += 0.01;
    const dir = new V((r() - 0.5) * 0.5, -1, -0.45 - 0.3 * r()).normalize(), kind = r(), Lt = (0.07 + 0.1 * r()) * (0.6 + 0.5 * f.wid) * (f.shriv ? 0.6 : 1);
    if (kind < 0.18) tooth(TOOTH_B[k % 3], pos, dir, new V(0, 0, -1), Lt, 0.8); else tooth(TOOTH_V[(k + f.i) % 4], pos, dir, new V(0, 0, -1), Lt, 0.55 + 0.25 * r());
  }
  if (!MAW_LO && f.hood > 0.5) for (let k = 0; k < 4; k++) { const u = -0.5 + k / 3 + (r() - 0.5) * 0.1, pos = flapPoint(f, u, 0.2 + 0.04 * r(), true, new V());   // a smaller second row on the big ones
    tooth(TOOTH_V[(k + 1) % 4], pos, new V(0, -1, -0.3).normalize(), new V(0, 0, -1), 0.05 + 0.03 * r(), 0.6); }
  // dead leaves stuck to the crusted hide (they ride on the flap, so they go up with it when it rears)
  const LC = [[0.48, 0.3, 0.14], [0.56, 0.38, 0.18], [0.36, 0.22, 0.1], [0.44, 0.42, 0.18], [0.3, 0.2, 0.1]], nL = Math.round((MAW_LO ? 2 : 6) * f.len * (1 - 0.5 * f.shriv) * (f.lure ? 1.6 : 1));
  for (let k = 0; k < nL; k++) {
    const v = 0.28 + 0.62 * r(), u = lerp(Math.max(-0.75, flapUMin(f, v)), 0.75, r()), c = flapPoint(f, u, v, !!f.lure, new V()), s = 0.06 + 0.05 * r(), an = r() * 6.3, ca = Math.cos(an) * s, sa = Math.sin(an) * s * 0.5, col = LC[(k + f.i) % 5], base = P.length / 3, up = f.lure ? -1 : 1;   // (on whichever face lies up at rest)
    for (const [du, dv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(c.x + du * ca - dv * sa, c.y + up * (0.006 + 0.004 * dv), c.z + du * sa * 2 + dv * ca * 0.5, (du + 1) / 2, (dv + 1) / 2, col, c.z);
    G[3].push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(SW, 4));
  let o = 0; const idx = []; G.forEach((grp, k) => { idx.push(...grp); g.addGroup(o, grp.length, k); o += grp.length; }); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
const petalMat = fleshify(new THREE.MeshPhongMaterial({ color: 0xffffff, map: petalOutTex, specularMap: flapOutSpec, specular: 0x2a2018, shininess: 30, skinning: true, side: THREE.DoubleSide }),
  { vein: petalOutVein, veinCol: 0xff3a30, veinBase: 0.01, wave: 4, waveK: 12, rimCol: 0x7a3a30, rim: 0.18 });
const petalInMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x9c8e88, map: petalInTex, specularMap: petalSpec, specular: 0x3a2020, shininess: 80, skinning: true, side: THREE.DoubleSide }),
  { vein: petalOutVein, veinCol: 0xff5040, veinBase: 0.05, wave: 4, waveK: 12, rimCol: 0xb02a2a, rim: 0.55 });
const lureInMat = fleshify(new THREE.MeshPhongMaterial({ color: 0x8a7c6c, map: lureInTex, specularMap: lureSpec, specular: 0x3a2020, shininess: 80, skinning: true, side: THREE.DoubleSide }),
  { vein: petalOutVein, veinCol: 0xff5040, veinBase: 0.04, wave: 4, waveK: 12, rimCol: 0xb02a2a, rim: 0.4 });
const toothSkinMat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x4a4440, shininess: 70, skinning: true });
const flapLeafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: flapLeafTex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, skinning: true });
const petals = [];
for (const f of FLAPS) {
  const a = f.az, pr = (RIM + 0.02) * (1 + funIrr(a, 0.03)) + 0.05 * swellW(a), pivot = joint(pitGroup, Math.cos(a) * pr, 0.08 - 0.13 * sagW(a) + 0.08 * swellW(a), Math.sin(a) * pr);   // seated on the lopsided lip
  pivot.userData.az = a; pivot.rotation.y = Math.atan2(-Math.cos(a + f.yaw), -Math.sin(a + f.yaw));
  const hinge = joint(pivot), geo = flapGeo(f);
  const mesh = new THREE.SkinnedMesh(geo, [petalMat, f.lure ? lureInMat : petalInMat, toothSkinMat, flapLeafMat]), bones = [];
  let parent = mesh; PB_F.forEach((z, k) => { const b = new THREE.Bone(); b.position.z = (z - (k ? PB_F[k - 1] : 0)) * f.len; parent.add(b); bones.push(b); parent = b; });
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; hinge.add(mesh);
  hinge.userData.bones = bones; hinge.userData.mesh = mesh; hinge.userData.f = f; hinge.userData.pivot = pivot;
  petals.push(hinge);
}
// her bandana, left snagged on the lure flap's teeth after the jaws close
const bandanaFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09, 4, 2), new THREE.MeshLambertMaterial({ color: 0x8f2e26, side: THREE.DoubleSide }));
bandanaFlag.position.set(0.1, -0.06, 0.05); bandanaFlag.visible = false; petals[0].userData.bones[1].add(bandanaFlag);
bandanaFlag.userData.base = Float32Array.from(bandanaFlag.geometry.attributes.position.array);
// the throat's own light: a soft glow pooled at the bottom of the funnel that beats (additive, no outline)
const throatGlow = new THREE.Mesh(new THREE.CircleGeometry(0.39, 32),   // (inside the throat only: at 0.75 its rim showed round the outside of the tube; the paint is the same middle of the old disc)
   new THREE.MeshBasicMaterial({ color: 0xc8301a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  map: canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
throatGlow.material.map.repeat.set(0.52, 0.52); throatGlow.material.map.offset.set(0.24, 0.24);
throatGlow.rotation.x = -Math.PI / 2; throatGlow.position.set(PIT.x, -3.45, PIT.z); noOutline.add(throatGlow);
