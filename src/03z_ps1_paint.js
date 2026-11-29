/* ---------- PS1 texture painting (only used when LOOK.ps1) ----------
   Small textures painted pixel by pixel, then squeezed to a short palette (k-means, like a 4/8-bit CLUT page), nearest filtered,
   no mipmaps. ps1Tex(w, h, fn, opt): fn(x, y, u, v) returns [r, g, b] or [r, g, b, a] in 0..1 (v runs DOWN the canvas).
   opt: pal (colours, default 16) · dither (ordered-dither amplitude before the palette pick) · alpha "cut" (1-bit, for alpha test)
   or "soft" (8 levels) · clamp (no wrap). PT.<name> paints on first use. */
const p1hx = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const p1mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const p1sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const p1h2 = (i, j, s) => hash(i * 157.31 + j * 31.77 + 1.3, s);
// tileable value noise: u, v in 0..1 across the tile, cx x cy lattice cells per tile
function p1Noise(u, v, cx, cy, s) {
  const X = u * cx, Y = v * cy, i = Math.floor(X), j = Math.floor(Y); let fx = X - i, fy = Y - j; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const h = (a, b) => p1h2(((a % cx) + cx) % cx, ((b % cy) + cy) % cy, s);
  return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fy);
}
const p1Fbm = (u, v, c, s, cy = c) => 0.55 * p1Noise(u, v, c, cy, s) + 0.3 * p1Noise(u, v, c * 2, cy * 2, s + 1) + 0.15 * p1Noise(u, v, c * 4, cy * 4, s + 2);
// tileable cells (Worley): returns [distance to the nearest feature point in cells, its id, dx, dy]
function p1Cell(u, v, n, s, ny = n) {
  const X = u * n, Y = v * ny, i0 = Math.floor(X), j0 = Math.floor(Y); let best = 9, id = 0, bx = 0, by = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    const wi = ((i % n) + n) % n, wj = ((j % ny) + ny) % ny, px = i + 0.15 + 0.7 * p1h2(wi, wj, s), py = j + 0.15 + 0.7 * p1h2(wi, wj, s + 5), d = Math.hypot(X - px, Y - py);
    if (d < best) { best = d; id = wi + wj * n; bx = X - px; by = Y - py; }
  }
  return [best, id, bx, by];
}
const P1_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ps1Tex(w, h, fn, o = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data, n = w * h;
  const px = new Float32Array(n * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = fn(x, y, (x + 0.5) / w, (y + 0.5) / h), i = (y * w + x) * 4; px[i] = clamp(q[0], 0, 1); px[i + 1] = clamp(q[1], 0, 1); px[i + 2] = clamp(q[2], 0, 1); px[i + 3] = q.length > 3 ? q[3] : 1; }
  // palette: k-means seeded along the luminance order (deterministic)
  const K = o.pal || 16, cut = o.alpha === "cut", live = [];
  for (let i = 0; i < n; i++) if (!cut || px[i * 4 + 3] >= 0.5) live.push(i);
  live.sort((a, b) => (px[a * 4] * 0.3 + px[a * 4 + 1] * 0.59 + px[a * 4 + 2] * 0.11) - (px[b * 4] * 0.3 + px[b * 4 + 1] * 0.59 + px[b * 4 + 2] * 0.11));
  const pal = []; for (let k = 0; k < K; k++) { const i = live[Math.min(live.length - 1, Math.floor((k + 0.5) / K * live.length))] || 0; pal.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]); }
  const near = (r, gg, b) => { let bi = 0, bd = 9; for (let k = 0; k < K; k++) { const p = pal[k], dd = (p[0] - r) * (p[0] - r) * 0.9 + (p[1] - gg) * (p[1] - gg) * 1.2 + (p[2] - b) * (p[2] - b) * 0.8; if (dd < bd) { bd = dd; bi = k; } } return bi; };
  const step = Math.max(1, Math.floor(live.length / 6000));
  for (let it = 0; it < 6; it++) {
    const acc = pal.map(() => [0, 0, 0, 0]);
    for (let q = 0; q < live.length; q += step) { const i = live[q] * 4, k = near(px[i], px[i + 1], px[i + 2]), a = acc[k]; a[0] += px[i]; a[1] += px[i + 1]; a[2] += px[i + 2]; a[3]++; }
    acc.forEach((a, k) => { if (a[3]) pal[k] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; });
  }
  const amp = o.dither || 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, t = amp ? (P1_BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.47) * amp : 0, p = pal[near(px[i] + t, px[i + 1] + t, px[i + 2] + t)];
    d[i] = p[0] * 255; d[i + 1] = p[1] * 255; d[i + 2] = p[2] * 255;
    d[i + 3] = cut ? (px[i + 3] >= 0.5 ? 255 : 0) : o.alpha === "soft" ? Math.round(clamp(px[i + 3], 0, 1) * 7) / 7 * 255 : 255;
  }
  if (cut) {                                                               // give the cut-out pixels a neighbour's colour so no fringe can show
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3]) continue;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = (yy * w + xx) * 4; if (px[j + 3] >= 0.5) { d[i] = d[j]; d[i + 1] = d[j + 1]; d[i + 2] = d[j + 2]; break; } } }
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1;
  return t;
}
// masonry: rows of cut blocks with lit top/left bevels, dark joints, moss creeping down from the joints, pits and cracks
function p1Blocks(w, h, rows, edges, o) {
  const rh = h / rows;
  return (x, y, u, v) => {
    const row = Math.floor(y / rh), ly = y - row * rh, e = edges[row % edges.length]; let k = e.length - 1, x0 = e[k] - w;
    for (let i = 0; i < e.length; i++) if (x >= e[i]) { k = i; x0 = e[i]; }
    const x1 = k === e.length - 1 && x >= e[k] ? e[0] + w : k === e.length - 1 ? e[0] : e[k + 1], lx = x - x0, bw = x1 - x0, id = row * 7 + k;
    const J = o.joint || 1;
    if (ly >= rh - J || lx >= bw - J) { const m = p1Noise(u, v, 16, 16, 41); return m > (o.jointMoss || 0.55) ? p1mx(p1hx(0x3a5628), p1hx(0x5e8236), p1h2(x, y, 3)) : p1hx(o.jointCol || 0x241e2a); }
    let c = p1sc(p1hx(o.cols[id % o.cols.length]), 0.8 + 0.4 * p1Fbm(u, v, 8, 11 + id % 3));
    c = p1sc(c, 0.94 + 0.12 * p1h2(row, k, 9));
    if (ly < 2) c = p1sc(c, ly < 1 ? 1.28 : 1.14); else if (lx < 2) c = p1sc(c, 1.12);
    if (ly >= rh - J - 2) c = p1sc(c, 0.68); else if (lx >= bw - J - 2) c = p1sc(c, 0.76);
    if ((lx < 1 && ly < 1) || (lx >= bw - J - 1 && ly < 1)) c = p1sc(c, 0.7);                       // chipped corners
    const sp = p1h2(x, y, 17); if (sp < 0.035) c = p1sc(c, 0.66); else if (sp > 0.965) c = p1sc(c, 1.16);
    if (id % 3 === 0 && Math.abs((lx - bw * 0.42) - (ly - 3) * 0.55 - 2 * Math.sin(ly * 0.7)) < 0.75 && ly > 2 && ly < rh - 4) c = p1sc(c, 0.5);   // a crack
    const mg = p1Fbm(u, v, 5, 23), depth = (mg - (o.moss !== undefined ? o.moss : 0.45)) * rh * 1.7 + 2.5 * p1Noise(u, 0, w / 4, 1, 5);
    if (ly < depth) c = p1mx(c, [p1hx(0x4e6a30), p1hx(0x6a8a3c), p1hx(0x3e5628)][Math.floor(p1h2(x >> 1, y >> 1, 29) * 3)], ly < 1 ? 0.7 : 0.9);
    return c;
  };
}
const P1_GLYPHS = [
  ["############", "#..........#", "#.########.#", "#.#......#.#", "#.#.####.#.#", "#.#.#..#.#.#", "#.#.#.##.#.#", "#.#.#....#.#", "#.#.######.#", "#.#........."],
  ["....####....", "..##....##..", ".#...##...#.", "#...####...#", "#...####...#", ".#...##...#.", "..##....##..", "....####....", "............", "############"],
  ["#...#...#...", "##..##..##..", "###.###.###.", "############", "............", "############", ".###.###.###", "..##..##..##", "...#...#...#", "............"],
  [".####..####.", "#....##....#", "#.##.##.##.#", "#.##.##.##.#", "#....##....#", ".###.##.###.", "...#....#...", "..########..", "..#.#..#.#..", "..########.."],
];
// foliage atlas cells (canvas pixels): name -> [x, y, w, h]; p1Cell UVs come from P1_ATLAS through p1uv()
const P1_ATLAS = { leaf: [0, 0, 64, 128], fern: [64, 0, 64, 128], palm: [128, 0, 64, 128], bush: [192, 0, 64, 64], grass: [192, 64, 64, 64], vineA: [0, 128, 32, 128], vineB: [32, 128, 32, 128],
  flower: [64, 128, 32, 32], weed: [96, 128, 32, 32], clump: [128, 128, 128, 128], moss: [64, 160, 64, 96] };
const p1uv = (name) => { const [x, y, w, h] = P1_ATLAS[name], e = 0.5 / 256; return [x / 256 + e, 1 - (y + h) / 256 + e, (x + w) / 256 - e, 1 - y / 256 - e]; };   // [u0, v0, u1, v1], v0 = the cell's bottom edge
function p1Foliage(name, u, v, x, y) {                                     // u across, v UP the cell (0 = base), x/y = pixel in the cell
  const du = u - 0.5, ad = Math.abs(du), T = [0, 0, 0, 0];
  if (name === "leaf") {                                                   // a broad paddle leaf: pale midrib, slanted veins, torn edges, lit on the left
    if (v < 0.1) return ad < 0.035 ? [0.42, 0.55, 0.24, 1] : T;
    const vv = (v - 0.1) / 0.9; let hw = 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + vv * 0.95)), 0.62);
    const tear = (vv * 7 + (du > 0 ? 0.4 : 0)) % 1; if (tear > 0.86 && p1h2(Math.floor(vv * 7), du > 0 ? 1 : 0, 3) > 0.45) hw *= 0.72 + 0.25 * (1 - (tear - 0.86) / 0.14);
    if (ad > hw) return T;
    let c = p1mx(p1hx(du < 0 ? 0x5e9c3a : 0x3f7a30), p1hx(du < 0 ? 0x86bc4c : 0x58943a), vv);
    const vein = (vv * 11 - ad * 2.4) % 1; if (vein < 0.16) c = p1mx(c, p1hx(0x9ccc5c), 0.55); else if (vein > 0.84) c = p1sc(c, 0.86);
    if (ad < 0.035) c = p1hx(0xc8e088); if (ad > hw - 0.04) c = p1sc(c, 0.62);
    if (p1h2(x, y, 7) > 0.95) c = p1mx(c, p1hx(0x9a8a3a), 0.6);
    return [c[0], c[1], c[2], 1];
  }
  if (name === "fern" || name === "palm") {                                // a frond: a rib and a comb of leaflets, slanting toward the tip
    const palm = name === "palm", rows = palm ? 17 : 12, slant = palm ? 0.95 : 0.55;
    if (ad < 0.028 && v < 0.97) { const c = p1hx(palm ? 0x8a8a44 : 0x4a6a2a); return [c[0], c[1], c[2], 1]; }
    const f = v * rows - ad * slant * rows * 0.5, lv = f - Math.floor(f);
    const L = (palm ? 0.5 : 0.47) * Math.pow(Math.sin(Math.PI * clamp(0.08 + 0.9 * (v - ad * slant * 0.5), 0, 1)), palm ? 0.45 : 0.8);
    const thick = (palm ? 0.62 : 0.74) * (1 - 0.75 * Math.pow(ad / Math.max(L, 0.01), 1.6));
    if (ad > L || lv > thick || f < 0.3) return T;
    let c = p1mx(p1hx(palm ? 0x4c7a2c : 0x3e7a30), p1hx(palm ? 0x9ab84c : 0x7ab84a), clamp(ad / L, 0, 1) * 0.8 + 0.2 * v);
    if (lv < 0.22) c = p1sc(c, 1.18); else if (lv > thick - 0.2) c = p1sc(c, 0.7);
    if (du > 0) c = p1sc(c, 0.86);
    return [c[0], c[1], c[2], 1];
  }
  if (name === "bush" || name === "clump") {                               // a rounded mass of small leaves with a ragged cut-out edge
    const n = name === "bush" ? 7 : 11, rr = Math.hypot(du / 0.49, (v - 0.46) / 0.5) + 0.16 * (p1Noise(u, v, 6, 6, 61) - 0.5) + (v < 0.12 ? (0.12 - v) * 3 : 0);
    const [d, id, bx, by] = p1Cell(u, v, n, name === "bush" ? 31 : 37);
    if (rr > 1 || (d > 0.52 && rr > 0.72)) return T;
    const dark = name === "bush" ? 0x234a22 : 0x1c3c20, hi = name === "bush" ? [0x3f7a30, 0x559238, 0x34682c, 0x6aa040] : [0x356a2c, 0x467c32, 0x2c5a28, 0x5a9038];
    if (d > 0.52) { const c = p1hx(dark); return [c[0], c[1], c[2], 1]; }
    let c = p1hx(hi[id % 4]); c = p1sc(c, 0.72 + 0.5 * v);
    c = p1sc(c, 1 + 0.5 * clamp(-(bx * 0.7 - by * 0.7), -0.4, 0.5));                        // each leaf lit from the upper left (by runs down)
    if (d < 0.12) c = p1sc(c, 1.12);
    return [c[0], c[1], c[2], 1];
  }
  if (name === "grass") {
    let best = null;
    for (let k = 0; k < 11; k++) { const bx = 0.08 + 0.84 * ((k * 0.618 + 0.13) % 1), hgt = 0.5 + 0.48 * p1h2(k, 1, 71), lean = (p1h2(k, 2, 71) - 0.5) * 0.5, t = v / hgt; if (t > 1) continue;
      const cx = bx + lean * t * t, wd = 0.045 * (1 - t) + 0.008; if (Math.abs(u - cx) < wd) best = [t, u - cx < 0 ? 1.1 : 0.85, k]; }
    if (!best) return T; const c = p1sc(p1mx(p1hx(0x35602a), p1hx(best[2] % 3 ? 0x9cc058 : 0xb8c86a), best[0]), best[1]); return [c[0], c[1], c[2], 1];
  }
  if (name === "vineA" || name === "vineB") {                              // a hanging vine: a wandering stem, leaves in pairs (tiles along v)
    const b = name === "vineB", cx = 0.5 + 0.2 * Math.sin(v * Math.PI * 2 * (b ? 3 : 2) + (b ? 1 : 0));
    const n = b ? 9 : 7, k = Math.floor(v * n), lv = v * n - k, sd = (k % 2 ? 1 : -1), lx = (u - cx) * sd;
    if (lx > 0.02 && lx < 0.46 && Math.abs(lv - 0.5 - lx * 0.5) < 0.3 * Math.sin(Math.PI * clamp(lx / 0.46, 0, 1)) + 0.02) { let c = p1mx(p1hx(0x3c7430), p1hx(0x84b84a), clamp(lx / 0.4, 0, 1)); if (lv - 0.5 - lx * 0.5 > 0.04) c = p1sc(c, 0.72); return [c[0], c[1], c[2], 1]; }
    if (Math.abs(u - cx) < 0.075) { const c = p1hx(u < cx ? 0x6a7a3a : 0x48582a); return [c[0], c[1], c[2], 1]; }
    return T;
  }
  if (name === "flower") {
    if (v < 0.55) return ad < 0.05 ? [0.3, 0.45, 0.2, 1] : (v > 0.2 && v < 0.36 && ad < 0.3 && Math.abs(v - 0.2 - ad * 0.5) < 0.06) ? [0.35, 0.55, 0.22, 1] : T;
    const r = Math.hypot(du, v - 0.74), a = Math.atan2(v - 0.74, du); if (r < 0.07) return [0.98, 0.86, 0.3, 1];
    if (r < 0.2 + 0.06 * Math.cos(a * 5)) { const c = p1mx(p1hx(0xf4b0cc), p1hx(0xd85a8a), r / 0.26 + (du > 0 ? 0.25 : 0)); return [c[0], c[1], c[2], 1]; }
    return T;
  }
  if (name === "weed") {
    for (const [ang, len] of [[-0.9, 0.8], [0.0, 0.95], [0.8, 0.75], [-0.35, 0.6], [0.45, 0.55]]) { const dx = Math.sin(ang), dy = Math.cos(ang), t = du * dx + v * dy, s = du * dy - v * dx; if (t > 0 && t < len && Math.abs(s) < 0.1 * Math.sin(Math.PI * t / len) + 0.012) { const c = p1sc(p1mx(p1hx(0x3a6a2c), p1hx(0x8cba4e), t / len), s < 0 ? 1.1 : 0.8); return [c[0], c[1], c[2], 1]; } }
    return T;
  }
  if (name === "moss") {                                                   // a hanging curtain of moss / roots: ragged strands from the top edge
    const k = Math.floor(u * 16), len = 0.35 + 0.65 * p1h2(k, 3, 83), top = 1 - v; if (top > len) return T;
    const wob = 0.5 + 0.35 * Math.sin(top * 9 + k), lu = u * 16 - k; if (Math.abs(lu - wob) > 0.42 - 0.3 * top / len) return T;
    const c = p1sc(p1mx(p1hx(0x5a8a3a), p1hx(0x2e5a28), top / len), lu < wob ? 1.1 : 0.85); return [c[0], c[1], c[2], 1];
  }
  return T;
}
const P1_PAINT = {
  ground: () => ps1Tex(128, 128, (x, y, u, v) => {                         // forest floor: damp earth, leaf litter, pebbles, moss dots (4 m a tile)
    let c = p1mx(p1hx(0x6a5842), p1hx(0x8a7450), p1Fbm(u, v, 4, 3));
    c = p1mx(c, p1hx(0x4e4034), sm(0.52, 0.7, p1Fbm(u, v, 3, 9)) * 0.7);
    if (p1Fbm(u, v, 6, 15) > 0.63) c = p1mx(c, p1hx(p1h2(x, y, 2) > 0.5 ? 0x5a6e36 : 0x4a5e30), 0.75);
    const g1 = p1h2(x, y, 5); if (g1 < 0.06) c = p1sc(c, 0.72); else if (g1 > 0.95) c = p1sc(c, 1.2);
    const [d, id, bx, by] = p1Cell(u, v, 14, 21);
    if (id % 5 < 3) { const a = p1h2(id, 1, 4) * 3.14, lx = bx * Math.cos(a) + by * Math.sin(a), ly = -bx * Math.sin(a) + by * Math.cos(a), e = Math.hypot(lx / 0.4, ly / 0.17);
      if (e < 1) { c = p1hx([0x8a5a2e, 0xa0703a, 0x6e4a26, 0x7a7a3a, 0xb08048][id % 5]); if (Math.abs(ly) < 0.04) c = p1sc(c, 0.7); else if (ly < 0) c = p1sc(c, 1.15); }
      else if (Math.hypot((lx - 0.08) / 0.42, (ly - 0.1) / 0.19) < 1) c = p1sc(c, 0.62); }
    const [d2, id2, cx2, cy2] = p1Cell(u, v, 7, 33);
    if (id2 % 3 === 0 && d2 < 0.2) { c = p1hx([0x8a8478, 0x9a9088, 0x6e6a60][id2 % 3 + (id2 % 2)] || 0x8a8478); c = p1sc(c, 1 - 1.6 * (cx2 * 0.7 + cy2 * 0.7)); } else if (id2 % 3 === 0 && Math.hypot(cx2 - 0.05, cy2 - 0.07) < 0.24) c = p1sc(c, 0.6);
    return c;
  }, { pal: 20 }),
  brick: () => ps1Tex(128, 128, p1Blocks(128, 128, 4, [[0, 44, 84], [20, 58, 100], [8, 50, 92], [30, 70, 110]], { cols: [0x7e7684, 0x8c8478, 0x70697a, 0x968c7e, 0x7a7c72, 0x847a80], joint: 2 }), { pal: 20 }),
  stone: () => ps1Tex(64, 64, (x, y, u, v) => {                            // weathered slab: mottle, lichen, a wandering hairline crack, pits
    let c = p1mx(p1hx(0x6c6672), p1hx(0x9c9488), p1Fbm(u, v, 4, 51));
    if (p1Fbm(u, v, 6, 57) > 0.62) c = p1mx(c, p1hx(p1h2(x, y, 8) > 0.5 ? 0x8a9460 : 0x6e8048), 0.6);
    if (Math.abs(p1Noise(u, v, 2, 2, 63) - 0.36) < 0.011) c = p1sc(c, 0.52); else if (Math.abs(p1Noise(u + 1 / 64, v + 1 / 64, 2, 2, 63) - 0.36) < 0.011) c = p1sc(c, 1.15);
    const sp = p1h2(x, y, 19); if (sp < 0.05) c = p1sc(c, 0.7); else if (sp > 0.95) c = p1sc(c, 1.14);
    return c;
  }, { pal: 14 }),
  flag: () => ps1Tex(64, 64, p1Blocks(64, 64, 2, [[0, 34], [16, 46]], { cols: [0x9a948e, 0x8c8890, 0xa49e94, 0x94908a], joint: 2, jointCol: 0x3e3a2a, jointMoss: 0.4, moss: 0.52 }), { pal: 16 }),
  column: () => ps1Tex(32, 64, (x, y, u, v) => {                           // a pillar: two drums a tile, flutes, a worn band under each joint, moss low on the drum
    const ly = y % 32; let c = p1sc(p1mx(p1hx(0x8a8490), p1hx(0xa8a298), p1Fbm(u, v, 4, 71)), 0.84 + 0.2 * Math.cos(u * Math.PI * 8));
    if (ly < 1) return p1hx(0x2a2430); if (ly < 3) c = p1sc(c, 1.22); else if (ly > 29) c = p1sc(c, 0.7);
    if (p1Fbm(u, v, 4, 75) > 0.6 && ly > 16) c = p1mx(c, p1hx(0x5a7a36), 0.8);
    const sp = p1h2(x, y, 23); if (sp < 0.05) c = p1sc(c, 0.7);
    if (Math.abs(x - 11 - Math.sin(y * 0.5) * 2) < 0.7 && y > 36 && y < 58) c = p1sc(c, 0.5);
    return c;
  }, { pal: 12 }),
  glyph: () => ps1Tex(128, 32, (x, y, u, v) => {                           // a carved frieze: four motifs in relief between two fillets
    let c = p1mx(p1hx(0x827c88), p1hx(0xa29c96), p1Fbm(u, v, 8, 81, 2));
    if (y < 2 || y > 29) return p1hx(0x2a2430); if (y === 2 || y === 29) return p1sc(c, 1.25);
    const cut = (xx, yy) => { const cx = ((xx % 32) + 32) % 32 - 4, cy = yy - 6, m = P1_GLYPHS[Math.floor((((xx % 128) + 128) % 128) / 32)]; if (cx < 0 || cx >= 24 || cy < 0 || cy >= 20) return false; return m[Math.floor(cy / 2)][Math.floor(cx / 2)] === "#"; };
    if (cut(x, y)) c = p1hx(0x2e2834); else if (cut(x + 1, y + 1)) c = p1sc(c, 1.3); else if (cut(x - 1, y - 1)) c = p1sc(c, 0.8);
    if (p1Fbm(u, v, 8, 87, 2) > 0.66) c = p1mx(c, p1hx(0x5a7a36), 0.7);
    return c;
  }, { pal: 12 }),
  bark: () => ps1Tex(32, 64, (x, y, u, v) => {                             // furrowed bark with moss
    const f = p1Noise(u, v, 8, 2, 91), f2 = p1Noise(u, v, 16, 4, 93); let c = p1mx(p1hx(0x3e3228), p1hx(0x8a7860), f * 0.7 + f2 * 0.3);
    if (f < 0.3) c = p1hx(0x2c241e); if (p1Fbm(u, v, 3, 95, 4) > 0.6) c = p1mx(c, p1hx(p1h2(x, y, 4) > 0.5 ? 0x5a7438 : 0x486030), 0.75);
    return c;
  }, { pal: 10 }),
  palmbark: () => ps1Tex(32, 32, (x, y, u, v) => {                         // palm trunk: leaf-scar rings
    const ly = y % 8; let c = p1mx(p1hx(0x6a5a44), p1hx(0x9a8866), p1Noise(u, v, 8, 4, 97));
    if (ly < 2) c = p1hx(0x3e3226); else if (ly < 3) c = p1sc(c, 1.25); if (ly > 3 && p1h2(x, Math.floor(y / 8), 5) > 0.75) c = p1sc(c, 0.7);
    return p1sc(c, 0.85 + 0.25 * Math.sin(u * Math.PI));
  }, { pal: 8 }),
  canopy: () => ps1Tex(64, 64, (x, y, u, v) => {                           // a wall of leaves: dabs lit from the upper left over dark gaps
    const [d, id, bx, by] = p1Cell(u, v, 8, 101); if (d > 0.5) return p1hx(0x183820);
    let c = p1hx([0x356a2c, 0x467c32, 0x2c5a28, 0x5a9038, 0x3e7430][id % 5]); c = p1sc(c, 1 + 0.55 * clamp(-(bx + by) * 0.7, -0.5, 0.5)); if (d < 0.14) c = p1sc(c, 1.15);
    return c;
  }, { pal: 10 }),
  cliff: () => ps1Tex(64, 64, (x, y, u, v) => {                            // rock strata: wavy beds, vertical cracks, moss on every ledge
    const yy = y + 3 * p1Noise(u, 0.5, 4, 1, 111), band = Math.floor(yy / 9), ly = yy - band * 9;
    let c = p1sc(p1hx([0x6e6880, 0x847c8c, 0x5e5a72, 0x8e8690, 0x767088][((band % 5) + 5) % 5]), 0.82 + 0.36 * p1Fbm(u, v, 6, 113));
    if (ly < 1.2) c = p1mx(c, p1hx(p1h2(x, band, 6) > 0.4 ? 0x58803a : 0x3e6230), 0.85); else if (ly < 2.4) c = p1sc(c, 1.2); else if (ly > 7.6) c = p1sc(c, 0.6);
    if (p1Noise(u, v, 10, 2, 117) < 0.2) c = p1sc(c, 0.66);
    if (p1Fbm(u, v, 4, 119) > 0.66) c = p1mx(c, p1hx(0x4a7034), 0.7);
    return c;
  }, { pal: 14 }),
  water: () => ps1Tex(32, 64, (x, y, u, v) => {                            // falling water: bright streaks on blue (scrolls down)
    const s = p1Noise(u, v, 16, 3, 121) * 0.7 + p1Noise(u, v, 8, 6, 123) * 0.3; let c = p1mx(p1hx(0x4a62a0), p1hx(0xe8f0ff), sm(0.4, 0.8, s));
    if (p1h2(x, y, 9) > 0.93) c = p1hx(0xffffff);
    return c;
  }, { pal: 6 }),
  hills: () => ps1Tex(128, 64, (x, y, u, v) => {                           // a ridge of tree crowns against the sky: grey values, tinted per layer (alpha-cut crest)
    let top = 0, lit = 0;
    for (let k = 0; k < 15; k++) { const cx = (k + 0.2 + 0.6 * p1h2(k, 1, 131)) / 15, r = 0.05 + 0.045 * p1h2(k, 2, 131), cy = 0.56 + 0.2 * p1h2(k, 3, 131) + (k % 5 === 0 ? 0.08 : 0); let dx = Math.abs(u - cx); dx = Math.min(dx, 1 - dx); if (dx < r) { const hh = cy + Math.sqrt(r * r - dx * dx) * 2.0; if (hh > top) { top = hh; lit = (u - cx + (u - cx > 0.5 ? -1 : u - cx < -0.5 ? 1 : 0)) / r; } } }
    top = Math.min(0.985, Math.max(top, 0.6 + 0.08 * p1Noise(u, 0, 16, 1, 133))); const up = 1 - v; if (up > top) return [0, 0, 0, 0];
    const depth = top - up; let g = 0.62 + 0.3 * sm(0.3, 0, depth) - 0.12 * lit * sm(0.25, 0, depth) + 0.14 * (p1Cell(u, v, 16, 137, 8)[0] < 0.4 ? 1 : 0) - 0.2 * sm(0.0, 0.5, depth);
    return [g, g, g, 1];
  }, { pal: 6, alpha: "cut" }),
  foliage: () => ps1Tex(256, 256, (x, y) => {
    for (const name in P1_ATLAS) { const [cx, cy, cw, ch] = P1_ATLAS[name]; if (x >= cx && x < cx + cw && y >= cy && y < cy + ch) return p1Foliage(name, (x - cx + 0.5) / cw, 1 - (y - cy + 0.5) / ch, x - cx, y - cy); }
    return [0, 0, 0, 0];
  }, { pal: 28, alpha: "cut", clamp: true }),
  mist: () => ps1Tex(32, 32, (x, y, u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return [1, 1, 1, r < 0.12 ? 0.6 : clamp(0.62 * (1 - r) * (1 - r) * 1.6, 0, 0.6)]; }, { pal: 2, alpha: "soft", clamp: true }),
  soft: () => ps1Tex(32, 32, (x, y, u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return [1, 1, 1, clamp(1.1 * (1 - r) * (1 - r), 0, 1)]; }, { pal: 2, alpha: "soft", clamp: true }),
};
const PT = {};
for (const k in P1_PAINT) Object.defineProperty(PT, k, { configurable: true, enumerable: true, get() { const t = P1_PAINT[k](); Object.defineProperty(PT, k, { value: t, enumerable: true }); return t; } });
