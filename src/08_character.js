/* ---------- the explorer: an anthropomorphic serval in safari kit, one skinned rig ----------
   08_character.js   palette, painted canvas textures, materials, the rig (bones), the mesh builder, arm IK
   08a_char_body.js  fur body (torso, legs, arms, hands, tail) and the clothes layered on it
   08b_char_head.js  sculpted head, face rig (eyes, lids, brows, jaw), ears, hair, hat and goggles
   08c_char_gear.js  bandana, belt, pouch, straps, boots, backpack + bedroll; builds the final meshes
   11_apply_pose.js  pose -> rig; 11a_char_physics.js springs / verlet chains and lost props
   Every visible part is generated into a handful of merged meshes (one per material), skinned to the rig,
   so the whole character is ~25 draw calls. Hat and backpack are separate static meshes so they can come off. */
const CC = { fur: 0xd8862a, cream: 0xfaf0dc, dark: 0x2a1a10, spot: 0x3b2416 };
const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
/* draw fn at (x, y) and at every wrapped copy, so tiled textures have no seams */
const wrapDraw = (W, H, x, y, r, fn) => { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) if (x + ox > -r && x + ox < W + r && y + oy > -r && y + oy < H + r) fn(x + ox, y + oy); };
function strokes(g, W, H, n, cols, len, wid, r, ang = 0, angJ = 0.25) {
  for (let i = 0; i < n; i++) {
    g.strokeStyle = cols[Math.floor(r() * cols.length)]; g.lineWidth = wid * (0.6 + r() * 0.8);
    const x = r() * W, y = r() * H, a = ang + (r() - 0.5) * angJ, l = len * (0.5 + r());
    wrapDraw(W, H, x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(a) * l, py + Math.cos(a) * l); g.stroke(); });
  }
}
function weave(g, W, H, r, light, dark, step = 3) {   // a fine plain weave: alternating light/dark ticks
  for (let y = 0; y < H; y += step) for (let x = (y / step) % 2 ? 0 : step; x < W; x += step * 2) { g.fillStyle = r() < 0.5 ? light : dark; g.fillRect(x, y, step, 1); g.fillRect(x + step, y + 1, 1, step - 1); }
}
function stitch(g, pts, col = "rgba(40,28,16,.75)", dash = [5, 4], w = 1.4) { g.save(); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore(); }
function grime(g, W, H, r, n, col, rad) { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, rr = rad * (0.4 + r()); const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } }

/* fur: a light neutral base (tinted orange or cream per vertex), fur strokes along the limb, round dark-brown spots. Tiles; 1 tile ~ 0.32 m */
const TX = {};
TX.fur = !LOOK.ps1 && (() => { const W = 512, [c, g] = cnv(W, W), r = rnd(31);
  g.fillStyle = "#fff4e2"; g.fillRect(0, 0, W, W);
  strokes(g, W, W, 2600, ["rgba(255,255,255,.35)", "rgba(200,170,130,.22)", "rgba(230,205,170,.3)"], 9, 1.6, r, 0, 0.5);
  const spots = []; for (let i = 0; i < 14; i++) { let x, y, ok, k = 0; do { x = r() * W; y = r() * W; ok = spots.every(([a, b]) => { const dx = Math.min(Math.abs(a - x), W - Math.abs(a - x)), dy = Math.min(Math.abs(b - y), W - Math.abs(b - y)); return Math.hypot(dx, dy) > 118; }); } while (!ok && ++k < 60); spots.push([x, y]); }
  for (const [x, y] of spots) { const R0 = 20 + r() * 12, sq = 0.8 + r() * 0.35, rot = r() * 3;
    wrapDraw(W, W, x, y, R0 * 2, (px, py) => {
      g.fillStyle = "rgba(59,36,22,.35)"; g.beginPath(); g.ellipse(px, py, R0 * 1.18, R0 * 1.18 * sq, rot, 0, 7); g.fill();
      g.fillStyle = "#3b2416"; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(px + (r() - 0.5) * R0 * 0.5, py + (r() - 0.5) * R0 * 0.5, R0 * (0.62 + r() * 0.2), R0 * sq * (0.62 + r() * 0.2), rot, 0, 7); g.fill(); }
    }); }
  strokes(g, W, W, 900, ["rgba(255,250,235,.28)", "rgba(80,50,30,.12)"], 7, 1.2, r, 0, 0.6);
  return c; })();
/* tail: v runs base -> tip. Orange with dark rings, cream underside, a dark tip */
TX.tail = !LOOK.ps1 && (() => { const W = 128, H = 512, [c, g] = cnv(W, H), r = rnd(7);
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, "#d8862a"); gr.addColorStop(0.5, "#e29a3c"); gr.addColorStop(0.62, "#f6dcb0"); gr.addColorStop(0.75, "#fbefd6"); gr.addColorStop(0.88, "#f6dcb0"); gr.addColorStop(1, "#e8a040");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const bands = [0.30, 0.47, 0.62, 0.75]; g.fillStyle = "#33200f";
  const band = (v0, v1) => { for (let x = 0; x < W; x += 2) { const j0 = (r() - 0.5) * 10, j1 = (r() - 0.5) * 10; g.fillRect(x, (1 - v1) * H + j1, 2, (v1 - v0) * H + j0 - j1); } };
  for (const b of bands) band(b, b + 0.06); band(0.87, 1.01);
  strokes(g, W, H, 700, ["rgba(255,250,235,.25)", "rgba(60,30,10,.15)"], 10, 1.3, r, 0, 0.3);
  return c; })();
/* khaki shirt atlas: top half = body panel (u from the left front edge, round the back, to the right front edge), bottom-left = sleeves, bottom-right = collar */
TX.shirt = !LOOK.ps1 && (() => { const W = 1024, [c, g] = cnv(W, W), r = rnd(5);
  g.fillStyle = "#d6b97e"; g.fillRect(0, 0, W, W); weave(g, W, W, r, "rgba(255,250,230,.10)", "rgba(80,64,30,.12)");
  grime(g, W, W, r, 40, "rgba(120,95,50,.16)", 60); grime(g, W, W, r, 20, "rgba(255,250,230,.12)", 50);
  const P = (u, v) => [u * W, (1 - (0.5 + 0.5 * v)) * W];      // body panel UV -> px
  // placket strips + buttons along both front edges, hem, side seams, back yoke
  for (const [u0, u1, bt] of [[0, 0.035, 1], [0.965, 1, 0]]) { const [x0] = P(u0, 0), [x1] = P(u1, 0); g.fillStyle = "rgba(90,70,35,.18)"; g.fillRect(x0, 0, x1 - x0, W / 2);
    stitch(g, [[x0 + (bt ? x1 - x0 - 4 : 4), 0], [x0 + (bt ? x1 - x0 - 4 : 4), W / 2]]);
    for (let v = 0.12; v < 0.95; v += 0.17) { const [bx, by] = P((u0 + u1) / 2, v); if (bt) { g.fillStyle = "#6a5636"; g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); g.fillStyle = "#3a2c1a"; g.fillRect(bx - 2, by - 2, 1.5, 1.5); g.fillRect(bx + 1, by + 1, 1.5, 1.5); } else { g.fillStyle = "rgba(60,44,20,.6)"; g.fillRect(bx - 7, by - 1.5, 14, 3); } } }
  g.fillStyle = "rgba(80,62,30,.25)"; g.fillRect(0, W / 2 - 16, W, 16); stitch(g, [[0, W / 2 - 18], [W, W / 2 - 18]]);
  for (const u of [0.27, 0.73]) { const [x] = P(u, 0); g.fillStyle = "rgba(70,55,25,.25)"; g.fillRect(x - 1.5, 0, 3, W / 2); stitch(g, [[x + 5, 0], [x + 5, W / 2]]); }
  { const [, y] = P(0, 0.78); stitch(g, [[P(0.3, 0)[0], y], [P(0.7, 0)[0], y]]); g.fillStyle = "rgba(70,55,25,.22)"; g.fillRect(P(0.3, 0)[0], y - 2, P(0.4, 0)[0], 3); }
  // chest pockets with button flaps on each front panel
  for (const uc of [0.105, 0.895]) { const [px, py] = P(uc, 0.47), pw = 92, ph = 96;
    g.fillStyle = "rgba(60,46,20,.28)"; g.fillRect(px - pw / 2 - 2, py - 2, pw + 4, ph + 6); g.fillStyle = "#c2ad7c"; g.fillRect(px - pw / 2, py, pw, ph);
    stitch(g, [[px - pw / 2 + 5, py], [px - pw / 2 + 5, py + ph - 5], [px + pw / 2 - 5, py + ph - 5], [px + pw / 2 - 5, py]]);
    g.fillStyle = "rgba(60,46,20,.3)"; g.fillRect(px - 3, py + 10, 6, ph - 15);
    g.fillStyle = "#b9a370"; g.beginPath(); g.moveTo(px - pw / 2 - 4, py - 4); g.lineTo(px + pw / 2 + 4, py - 4); g.lineTo(px + pw / 2 + 4, py + 26); g.lineTo(px, py + 38); g.lineTo(px - pw / 2 - 4, py + 26); g.closePath(); g.fill();
    g.strokeStyle = "rgba(60,46,20,.5)"; g.lineWidth = 2; g.stroke(); stitch(g, [[px - pw / 2 + 2, py + 2], [px + pw / 2 - 2, py + 2], [px + pw / 2 - 2, py + 22], [px, py + 32], [px - pw / 2 + 2, py + 22]]);
    g.fillStyle = "#6a5636"; g.beginPath(); g.arc(px, py + 24, 6, 0, 7); g.fill(); }
  // epaulette-ish shoulder seams near the top
  g.fillStyle = "rgba(70,55,25,.25)"; g.fillRect(0, P(0, 0.97)[1], W, 3);
  // sleeves (bottom-left quarter): rolled cuff band at the bottom, a seam
  g.fillStyle = "rgba(80,62,30,.22)"; g.fillRect(0, W - 30, W / 2, 30); stitch(g, [[0, W - 34], [W / 2, W - 34]]); g.fillRect(W / 4 - 1, W / 2, 3, W / 2);
  // collar (bottom-right): edge stitching
  stitch(g, [[W / 2, W / 2 + 10], [W, W / 2 + 10]]); stitch(g, [[W / 2, W - 10], [W, W - 10]]);
  return c; })();
/* shorts atlas: top half = seat/waist panel (u = 0 at the left side, round the front), bottom = legs + cuffs */
TX.shorts = !LOOK.ps1 && (() => { const W = 512, [c, g] = cnv(W, W), r = rnd(9);
  g.fillStyle = "#c4a874"; g.fillRect(0, 0, W, W); weave(g, W, W, r, "rgba(255,250,230,.10)", "rgba(70,56,26,.14)", 2);
  grime(g, W, W, r, 26, "rgba(110,86,48,.2)", 40);
  // waistband + belt loops, fly, front pockets slits, back pockets
  g.fillStyle = "rgba(80,62,30,.22)"; g.fillRect(0, 0, W, 26); stitch(g, [[0, 28], [W, 28]]);
  for (const u of [0.08, 0.22, 0.42, 0.58, 0.78, 0.92]) { g.fillStyle = "#a99368"; g.fillRect(u * W - 6, 0, 12, 34); stitch(g, [[u * W - 4, 2], [u * W - 4, 32]], undefined, [3, 3], 1); }
  const fx = 0.25 * W; stitch(g, [[fx, 30], [fx, 150], [fx + 30, 180]]); g.fillStyle = "rgba(70,55,25,.3)"; g.fillRect(fx - 1, 30, 2, 140);
  for (const u of [0.12, 0.38]) stitch(g, [[u * W - 30, 40], [u * W + (u < 0.25 ? -10 : 10) + 30 * (u < 0.25 ? -1 : 1), 120]], "rgba(60,46,20,.6)", [1, 0], 2);
  for (const u of [0.66, 0.84]) { g.strokeStyle = "rgba(60,46,20,.45)"; g.lineWidth = 2; g.strokeRect(u * W - 34, 60, 68, 90); stitch(g, [[u * W - 30, 64], [u * W + 30, 64]]); }
  stitch(g, [[0.75 * W, 30], [0.75 * W, 256]]);
  // legs + cuffs
  g.fillStyle = "rgba(80,62,30,.25)"; g.fillRect(0, W - 40, W, 40); stitch(g, [[0, W - 44], [W, W - 44]]);
  return c; })();
/* strap leather: u across the strap, v along it; stitched edges */
TX.strap = !LOOK.ps1 && (() => { const W = 64, H = 256, [c, g] = cnv(W, H), r = rnd(12);
  g.fillStyle = "#6a4426"; g.fillRect(0, 0, W, H); strokes(g, W, H, 300, ["rgba(30,16,8,.25)", "rgba(150,110,70,.18)"], 6, 1.5, r, 0, 3);
  g.fillStyle = "rgba(20,10,4,.4)"; g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
  stitch(g, [[10, 0], [10, H]], "rgba(220,190,140,.7)", [5, 4], 1.5); stitch(g, [[W - 10, 0], [W - 10, H]], "rgba(220,190,140,.7)", [5, 4], 1.5);
  return c; })();
/* panel leather (pouch, backpack, gloves, hat band): grain, scuffs, stitched border */
TX.leather = !LOOK.ps1 && (() => { const W = 256, [c, g] = cnv(W, W), r = rnd(14);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, W); strokes(g, W, W, 900, ["rgba(0,0,0,.10)", "rgba(0,0,0,.06)", "rgba(255,255,255,.4)"], 5, 1.2, r, 0, 6);
  grime(g, W, W, r, 20, "rgba(0,0,0,.12)", 30); grime(g, W, W, r, 14, "rgba(255,255,255,.25)", 26);
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 6; g.strokeRect(0, 0, W, W);
  stitch(g, [[10, 10], [W - 10, 10], [W - 10, W - 10], [10, W - 10], [10, 10]], "rgba(255,240,210,.7)", [6, 5], 2);
  return c; })();
/* boots: left half = shaft (front at u=.25 of the loft -> x=64 here), right half = foot (top at u=.25) */
TX.boot = !LOOK.ps1 && (() => { const W = 512, H = 256, [c, g] = cnv(W, H), r = rnd(15);
  g.fillStyle = "#4a2c18"; g.fillRect(0, 0, W, H); strokes(g, W, H, 900, ["rgba(30,15,5,.25)", "rgba(170,120,80,.2)"], 6, 1.4, r, 0, 6);
  grime(g, W, H, r, 30, "rgba(40,25,10,.25)", 26); grime(g, W, H, r, 16, "rgba(200,170,130,.18)", 20);
  const laces = (cx, y0, y1, w) => { g.fillStyle = "rgba(30,16,6,.6)"; g.fillRect(cx - w * 0.6, y0, w * 1.2, y1 - y0);
    g.strokeStyle = "#d9c09a"; g.lineWidth = 4; for (let y = y0 + 6; y < y1 - 8; y += 18) { g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y + 18); g.moveTo(cx + w, y); g.lineTo(cx - w, y + 18); g.stroke(); }
    g.fillStyle = "#c8c0a8"; for (let y = y0 + 6; y < y1 - 4; y += 18) for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * w * 1.05, y, 3.2, 0, 7); g.fill(); } };
  laces(64, 0, H, 20);                                  // shaft front
  laces(256 + 64, 0, 120, 18);                          // instep (v=1 at the ankle end, so the top of the canvas)
  g.fillStyle = "rgba(20,10,4,.35)"; g.fillRect(256, H - 30, 256, 30); stitch(g, [[256, H - 34], [W, H - 34]], "rgba(230,200,150,.6)");
  stitch(g, [[0, 6], [256, 6]], "rgba(230,200,150,.6)");
  return c; })();
TX.sock = !LOOK.ps1 && (() => { const W = 64, H = 64, [c, g] = cnv(W, H); g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 4) { g.fillStyle = "rgba(150,140,120,.25)"; g.fillRect(x, 0, 1.5, H); } return c; })();
TX.bandana = !LOOK.ps1 && (() => { const W = 256, [c, g] = cnv(W, W), r = rnd(21);
  g.fillStyle = "#a8221e"; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * W, s = 4 + r() * 6;
    wrapDraw(W, W, x, y, 14, (px, py) => { g.strokeStyle = "rgba(255,235,220,.75)"; g.lineWidth = 1.4; g.beginPath(); g.arc(px, py, s, r() * 6, r() * 6 + 4); g.stroke(); g.fillStyle = "rgba(255,235,220,.8)"; g.beginPath(); g.arc(px + s * 0.4, py, 1.6, 0, 7); g.fill(); }); }
  strokes(g, W, W, 200, ["rgba(90,10,10,.22)"], 30, 3, r, 0.5, 0.8);
  return c; })();
TX.hair = !LOOK.ps1 && (() => { const W = 256, H = 256, [c, g] = cnv(W, H), r = rnd(23);
  g.fillStyle = "#f4c24e"; g.fillRect(0, 0, W, H);
  strokes(g, W, H, 1400, ["rgba(255,240,170,.55)", "rgba(200,130,30,.35)", "rgba(240,190,70,.4)"], 40, 1.8, r, 0, 0.12);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,250,220,.25)"); gr.addColorStop(1, "rgba(150,100,40,.25)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  return c; })();
TX.felt = !LOOK.ps1 && (() => { const W = 256, [c, g] = cnv(W, W), r = rnd(25);
  g.fillStyle = "#7a5534"; g.fillRect(0, 0, W, W); strokes(g, W, W, 2000, ["rgba(40,22,10,.18)", "rgba(170,130,90,.16)"], 4, 1.2, r, 0, 6);
  grime(g, W, W, r, 20, "rgba(40,25,10,.22)", 34); grime(g, W, W, r, 10, "rgba(200,170,130,.15)", 30);
  return c; })();
TX.iris = !LOOK.ps1 && (() => { const W = 128, [c, g] = cnv(W, W), C = W / 2;
  g.fillStyle = "#f4ecdc"; g.fillRect(0, 0, W, W);
  let gr = g.createRadialGradient(C, C * 1.1, 2, C, C, C * 0.7); gr.addColorStop(0, "#ffd070"); gr.addColorStop(0.45, "#e09a30"); gr.addColorStop(0.82, "#9a5a1a"); gr.addColorStop(1, "#2a160a");
  g.fillStyle = gr; g.beginPath(); g.arc(C, C, C * 0.72, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,220,150,.35)"; g.lineWidth = 1.2; for (let a = 0; a < 6.28; a += 0.2) { g.beginPath(); g.moveTo(C + Math.cos(a) * 10, C + Math.sin(a) * 10); g.lineTo(C + Math.cos(a) * C * 0.75, C + Math.sin(a) * C * 0.75); g.stroke(); }
  gr = g.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, "rgba(20,10,4,.4)"); gr.addColorStop(0.35, "rgba(20,10,4,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, W);   // the lid's shadow on the top of the eye
  return c; })();
TX.roll = !LOOK.ps1 && (() => { const W = 256, [c, g] = cnv(W, W), r = rnd(27);    // bedroll: wool blanket with a stripe; v along the roll axis
  g.fillStyle = "#8a7048"; g.fillRect(0, 0, W, W); weave(g, W, W, r, "rgba(255,240,200,.12)", "rgba(40,30,10,.15)", 2);
  g.fillStyle = "#5a3a22"; g.fillRect(0, 40, W, 14); g.fillRect(0, W - 54, W, 14); g.fillStyle = "#c8b080"; g.fillRect(0, 58, W, 5); g.fillRect(0, W - 63, W, 5);
  grime(g, W, W, r, 14, "rgba(40,25,10,.2)", 40);
  return c; })();
TX.rollEnd = !LOOK.ps1 && (() => { const W = 128, [c, g] = cnv(W, W), C = W / 2;  // spiral on the bedroll's end caps
  g.fillStyle = "#8a7048"; g.fillRect(0, 0, W, W); g.strokeStyle = "#4a3418"; g.lineWidth = 3; g.beginPath();
  for (let a = 0; a < 6.28 * 5; a += 0.1) { const rr = 3 + a * 1.85; g.lineTo(C + Math.cos(a) * rr, C + Math.sin(a) * rr); } g.stroke(); return c; })();
/* head: painted in sphere-direction space (x right, y up, z front) by headColor() from 08b, so it lands on the sculpt exactly */
const texCache = new Map();
function ctex(src, rep) { const k = src; if (texCache.has(k)) return texCache.get(k); const t = new THREE.CanvasTexture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; texCache.set(k, t); return t; }

/* ---------- wear: progressive damage to her clothes, fur and gear (both model sets) ----------
   Every skinned vertex carries wearA = (item id, tear vulnerability 0..1, what a tear shows, soiling 0..1). The item ids index
   WEARU.uWearAmt, which updateWear(t) (11d_wear.js) fills from WEAR each frame. A tear opens where amount * vulnerability beats a
   noise field laid in bind-pose space (so it stays put on the cloth as she moves): frayed dark rims first, then the cloth goes.
   What shows through is fixed per vertex: 0 the layer beneath (the fragment is dropped: only used on shells that have fur or
   another garment under them), 1 fur painted in place, 2 a threadbare darker weave (the cloth stays; used wherever she must stay covered).
   Vulnerability is 0 over her chest, hips and groin on every garment, so nothing there can ever open: damage lives on hems, sleeves,
   edges and the surface. Grime, sap stains, wetness and the acid's bleach/scorch are tints over everything, creeping up from her feet. */
const WEAR_ID = { none: 0, shirt: 1, sleeves: 2, shorts: 3, socks: 4, boots: 5, gloves: 6, bandana: 7, gear: 8, top: 9 };
const WEARU = { uWearAmt: { value: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, uWearFx: { value: new THREE.Vector4() }, uWearPix: { value: LOOK.ps1 ? 1 : 0 },
  uSweat: { value: new THREE.Vector4(1, 0.8, 0.92, 0) } };   // sweat / sheen (rgb tint, amount): 0 except under the VHS '80s style (16b_vhs80.js)
/* round 16 ("b16h"): HERBOLD (localStorage `snaptrap-bold-her` = "bold" (default) | "classic" (exactly v38.2: nothing below is even compiled in);
   page button "Her: bold/classic", a reload). Inside the gut she pops off the red: a cold back / rim light and her lamp's warm bounce as a fill
   (albedo-lit, so her khaki and tan read as khaki and tan, not brown), a mucus / saliva coat that sticks to all of her alike (fur, hair, face,
   hands and clothes; sheets that slowly slide, a broad film lobe and beaded glints) building as she goes deeper, wet cloth darkening less.
   HERU is written each frame by herBoldFrame(t) (16d_bold_her.js), a pure function of t. View-space directions are fixed (steady: no swing). */
const HERBOLD = (() => { try { return localStorage.getItem("snaptrap-bold-her") !== "classic"; } catch (e) { return true; } })();
const HERU = { uHerRim: { value: new THREE.Vector4(0, 0, 0, 2.2) }, uHerRimV: { value: new V(-0.55, 0.5, -0.65).normalize() }, uHerFill: { value: new THREE.Color(0) },
  uHerSpecV: { value: new V(0.35, 0.75, 0.55).normalize() }, uHerWet: { value: new THREE.Vector4(0, 0, 0, 0) }, uHerWetC: { value: new THREE.Color(0) } };
/* round 18 ("acid18", SPRAY_ON): the acid's coat on her (12dz sprayFrame writes SPRU from sprCoat(t)): x how coated (0..1, the same all over
   her: whole body, uniform), y how fresh the runs are, z scene time (the runs slide down), w ps1. A slick olive film: glossy at grazing
   angles and in sliding runs, the cloth and fur a little darker and olive under it. Wetness only (nothing here touches the wear). Off: not compiled */
const SPRU = { uSprCoat: { value: new THREE.Vector4(0, 0, 0, 0) }, uSprC: { value: new THREE.Color(0) } };
const SPR_COAT = `
  float spC = 0.0;
  if (uSprCoat.x > 0.001) { vec3 sq = vWearP; if (uWearPix > 0.5) sq = floor(sq * 128.0 + 0.5) / 128.0;
    float sr = wf(vec3(sq.x * 34.0, sq.y * 2.2 + uSprCoat.z * 0.55, sq.z * 34.0)), srun = smoothstep(0.58, 0.7, sr) * uSprCoat.y;
    spC = clamp(uSprCoat.x * (0.75 + 0.25 * wf(sq * 9.0 + 4.0)) + 0.8 * srun, 0.0, 1.2);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * ${SPW_AMBER ? "vec3(0.7, 0.52, 0.28) + vec3(0.024, 0.013, 0.002)" : "vec3(0.66, 0.62, 0.4) + vec3(0.02, 0.018, 0.004)"}, 0.42 * min(spC, 1.0)); }`;
const SPR_GLOSS = SPW_AMBER ? `
  if (spC > 0.001) totalEmissiveRadiance += uSprC * spC * (0.12 + 1.7 * pow(vSweat, 1.4));`   // (acid18 batch 5, mix only: bile amber (12dz's uSprC), no sparkle dots)
  : `
  if (spC > 0.001) totalEmissiveRadiance += uSprC * spC * (0.12 + 1.5 * pow(vSweat, 1.6) + 1.4 * step(0.965, wh(floor(vWearP * 220.0) + 11.0)) * vSweat);`;
const HER_VERT = `
  { vec3 hbN = normalize(transformedNormal), hbV = normalize(-mvPosition.xyz); float hbNV = dot(hbN, hbV); if (hbNV < 0.0) { hbN = -hbN; hbNV = -hbNV; }
    float hbF = 1.0 - hbNV;
    vHer = vec4(pow(hbF, uHerRim.w) * (0.45 + 0.55 * smoothstep(0.0, 0.7, dot(hbN, uHerRimV))), 0.3 + 0.7 * hbNV, pow(max(dot(hbN, normalize(uHerSpecV + hbV)), 0.0), 40.0), hbF); }`;
// the coat: sheets long in her height (bind space), sliding slowly down; coverage grows with the amount; read in the colour stage (a milky lift)
const HER_COAT = `
  float hbWet = 0.0;
  if (uHerWet.x > 0.001) { vec3 hq = vWearP; if (uWearPix > 0.5) hq = floor(hq * 128.0 + 0.5) / 128.0;
    float hm = wf(hq * vec3(16.0, 5.0, 16.0) + vec3(0.0, uHerWet.y, 0.0));
    hbWet = uHerWet.x * (0.12 + 0.88 * smoothstep(0.5, 0.62, hm + 0.2 * (uHerWet.x - 0.5)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.66, 0.62), 0.04 * hbWet); }`;
const HER_LIGHT = `
  { vec3 hbA = diffuseColor.rgb;
    reflectedLight.directDiffuse += hbA * (0.6 * uHerRim.rgb * vHer.x + uHerFill * vHer.y);
    float hbG = step(0.985, wh(floor(vWearP * 280.0) + 7.0)) * step(0.5, hbWet / max(uHerWet.x, 0.001));
    totalEmissiveRadiance += uHerWetC * hbWet * (uHerWet.z * (vHer.z + 0.35 * pow(vHer.w, 4.0)) + uHerWet.w * hbG * 4.0 * vHer.z)
                          + uHerRim.rgb * vHer.x * (0.4 + 0.3 * hbWet); }`;
let WTAG = null;
/* tag the geometry pushed from here on: wtag("shirt", vuln (number or fn(p, u, v)), under = 0 | 1 | 2, soil = 1); wtag() clears */
function wtag(item, vuln = 0, under = 0, soil = 1) { WTAG = item ? { id: WEAR_ID[item], vuln, under, soil } : null; }
const WEAR_GLSL = `
  float wh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float wn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(wh(i), wh(i + vec3(1,0,0)), f.x), mix(wh(i + vec3(0,1,0)), wh(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(wh(i + vec3(0,0,1)), wh(i + vec3(1,0,1)), f.x), mix(wh(i + vec3(0,1,1)), wh(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float wf(vec3 p){ return 0.6 * wn(p) + 0.28 * wn(p * 2.3 + 3.1) + 0.12 * wn(p * 5.9 + 9.7); }`;
const WEAR_FRAG = `{
    vec3 wq = vWearP; if (uWearPix > 0.5) wq = floor(wq * 128.0 + 0.5) / 128.0;
    float w1 = wf(wq * vec3(36.0, 13.0, 36.0)), w2 = wf(wq * 17.0 + 5.3), w3 = wh(floor(wq * 190.0));
    float tk = vWear.x, amt = vWear.w, soil = vWear.z;
    int wid = int(vWearI + 0.5);
    if (tk > 0.004) {
      float e = tk * 1.3 - (0.22 + 0.9 * w1);
      if (e > 0.0) {
        if (vWear.y < 0.5) discard;
        if (vWear.y < 1.5) diffuseColor.rgb = vec3(0.93, 0.52, 0.16) * (0.82 + 0.3 * w2) * mix(1.0, 0.45, step(0.9, wf(wq * 9.0 + 2.0) + 0.32));
        else diffuseColor.rgb *= vec3(0.5, 0.46, 0.42) * (0.8 + 0.5 * w3);
      } else {
        float rim = smoothstep(-0.085, 0.0, e);
        diffuseColor.rgb *= 1.0 - 0.5 * rim;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.86, 0.7), rim * step(0.72, w3) * 0.55);
      }
    }
    if (wid > 0) {                                   // scuffs: worn-thin patches on cloth, pale scratches on leather
      float sc = smoothstep(0.66 - 0.3 * amt, 0.74 - 0.3 * amt, wf(wq * vec3(23.0, 31.0, 23.0) + 1.7)) * smoothstep(0.02, 0.3, amt);
      diffuseColor.rgb = (wid == 5 || wid == 8) ? mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.08, sc * 0.6 * step(0.35, w3)) : diffuseColor.rgb * (1.0 - 0.3 * sc);
    }
    float fk = wid > 0 ? 1.0 : 0.45;                 // fur and hair take the dirt more lightly than cloth: she stays readable
    float up = wq.y + 0.9;                           // height above her soles in the bind pose
    float gr = uWearFx.w * soil * smoothstep(0.72 - 0.5 * uWearFx.w, 0.95 - 0.5 * uWearFx.w, w2 + 0.25 * w1 + 0.12 * (1.0 - clamp(up, 0.0, 1.6) / 1.6));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.4, 0.27) + vec3(0.03, 0.02, 0.0), gr * 0.62 * fk);
    float st = uWearFx.x * soil * smoothstep(0.78 - 0.45 * uWearFx.x, 0.9 - 0.4 * uWearFx.x, wf(wq * 11.0 + 11.0) + 0.2 * w3);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.3, 0.26) + vec3(0.05, 0.0, 0.01), st * 0.55 * fk);
    float wet = uWearFx.z * soil * (0.75 + 0.25 * w2);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.62 + 0.3 * diffuseColor.rgb), wet * (wid > 0 ? 0.4 : 0.18));   // wet fur darkens only a little: she has to read in the gut
    diffuseColor.rgb += wet * 0.22 * step(0.955, wh(floor(wq * 260.0) + 3.0));
    float lv = mix(-0.3, 2.1, uWearFx.y);            // the acid line climbs her from the pool
    float ac = uWearFx.y * soil * smoothstep(lv + 0.12, lv - 0.3, up + 0.5 * (w2 - 0.5));
    if (ac > 0.0) {
      float burn = smoothstep(0.5, 0.62, wf(wq * 26.0 + 4.0) + 0.25 * ac);
      vec3 bl = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4, 0.5, 0.1))) * vec3(1.05, 1.08, 0.62) + vec3(0.06, 0.07, 0.0), 0.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(bl, vec3(0.2, 0.15, 0.09), burn * 0.7), ac * (wid > 0 ? 0.62 : 0.2));
    }
  }`;
function wearShader(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWearAmt = WEARU.uWearAmt; sh.uniforms.uWearFx = WEARU.uWearFx; sh.uniforms.uWearPix = WEARU.uWearPix; sh.uniforms.uSweat = WEARU.uSweat;
    sh.vertexShader = "attribute vec4 wearA; uniform float uWearAmt[10]; varying vec4 vWear; varying float vWearI; varying vec3 vWearP; varying float vSweat;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  { float wa = uWearAmt[int(wearA.x + 0.5)]; vWear = vec4(wa * wearA.y, wearA.z, wearA.w, wa); vWearI = wearA.x; vWearP = position; }")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vSweat = pow(1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz))), 2.2);");
    // sweat: a glisten at grazing angles with a sparkle of beads, on fur and skin more than on cloth (uSweat.w = how much; 0 = off)
    sh.fragmentShader = "uniform vec4 uWearFx; uniform float uWearPix; uniform vec4 uSweat; varying vec4 vWear; varying float vWearI; varying vec3 vWearP; varying float vSweat;\n" + WEAR_GLSL + "\n" + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\n  " + (HERBOLD ? HER_COAT + "\n  " + WEAR_FRAG.replace("wet * (wid > 0 ? 0.4 : 0.18)", "wet * (wid > 0 ? 0.24 : 0.12)") : WEAR_FRAG) + (SPRAY_ON ? SPR_COAT : ""))
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  if (uSweat.w > 0.001) totalEmissiveRadiance += uSweat.rgb * uSweat.w * vSweat * (0.45 + 0.9 * step(0.93, wh(floor(vWearP * 240.0)))) * (vWearI < 0.5 ? 1.0 : 0.4);");
    if (SPRAY_ON) {   // (round 18, acid18: the acid's coat; see SPRU)
      Object.assign(sh.uniforms, SPRU);
      sh.fragmentShader = "uniform vec4 uSprCoat; uniform vec3 uSprC;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + SPR_GLOSS);
    }
    if (HERBOLD) {   // (round 16, b16h: the rim, the lamp's bounce and the mucus coat; see HERU)
      Object.assign(sh.uniforms, HERU);
      sh.vertexShader = "uniform vec4 uHerRim; uniform vec3 uHerRimV; uniform vec3 uHerSpecV; varying vec4 vHer;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n" + HER_VERT);
      sh.fragmentShader = "uniform vec4 uHerRim; uniform vec3 uHerFill; uniform vec4 uHerWet; uniform vec3 uHerWetC; varying vec4 vHer;\n" + sh.fragmentShader.replace("#include <aomap_fragment>", "#include <aomap_fragment>\n" + HER_LIGHT);
    }
    if (WEAR20 || FILM20) wear20Patch(sh);   // (round 20, wear20: the acid's marks where it landed on her; 11d_wear.js)
  };
  m.customProgramCacheKey = () => (HERBOLD ? "wear|hb" : "wear") + (SPRAY_ON ? "|spr" : "") + (WEAR20 ? "|w20" : "") + (FILM20 ? "|f20" : "");
}

/* materials: Lambert/Phong only (the post passes expect plain forward rendering) */
const MPOCKET = FACE20 && (() => { try { return localStorage.getItem("snaptrap-mouthpocket") !== "off"; } catch (e) { return true; } })();
const MATDEF = {
  fur:     { map: () => TX.fur, vc: true },
  tail:    { map: () => TX.tail },
  head:    { map: () => TX.head, emissive: 0x141210 },
  dark:    { color: 0xffffff, vc: true },            // claws, eyeliner, pupils, brows, soles: tinted per vertex
  eye:     { map: () => TX.iris, phong: 80, emissive: 0x1a1612, noWear: true },
  glint:   { basic: 0xffffff, noWear: true },
  mouth:   { color: FACE20 ? 0x0d0405 : 0x2a0a08, side: MPOCKET ? THREE.DoubleSide : THREE.BackSide, noWear: true },   // (face20: near black, so the lining never reads as a lit pink shape under a key)
  hair:    { map: () => TX.hair, vc: true, side: THREE.DoubleSide, emissive: 0x1a1406 },
  shirt:   { map: () => TX.shirt, color: 0xcfb48a, side: THREE.DoubleSide },
  top:     { color: 0x3a2618, vc: true },
  shorts:  { map: () => TX.shorts, color: 0xc9ad84, side: THREE.DoubleSide },
  strap:   { map: () => TX.strap },
  leather: { map: () => TX.leather, color: 0x6e4428, vc: true },
  glove:   { map: () => TX.leather, color: 0x4e301c },
  metal:   { color: 0xffffff, phong: 90, emissive: 0x202020, vc: true },   // buckles (silver) and goggle rims (brass), tinted per vertex
  lens:    { color: 0x2a3a40, phong: 120, emissive: 0x0a1418, noWear: true },
  boot:    { map: () => TX.boot },
  bootCuff:{ map: () => TX.leather, color: 0x7a5434 },
  sock:    { map: () => TX.sock },
  bandana: { map: () => TX.bandana, side: THREE.DoubleSide },
  felt:    { map: () => TX.felt, vc: true, side: THREE.DoubleSide },
  pack:    { map: () => TX.leather, color: 0x5e3a20, vc: true },
  roll:    { map: () => TX.roll },
  rollEnd: { map: () => TX.rollEnd },
};
const matCache = {};
function cmat(kind, skinned) {
  const key = kind + (skinned ? "S" : ""); if (matCache[key]) return matCache[key];
  const d = MATDEF[kind] || { color: 0xff00ff }; let m;
  if (d.basic !== undefined) m = new THREE.MeshBasicMaterial({ color: d.basic, skinning: !!skinned });
  else {
    const o = { color: d.color !== undefined ? d.color : 0xffffff, map: d.tex ? d.tex() : d.map ? ctex(d.map()) : null, skinning: !!skinned, side: d.side || THREE.FrontSide, vertexColors: !!d.vc, emissive: d.emissive || 0 };
    if (d.alphaTest) o.alphaTest = d.alphaTest;
    if (d.polyOff) { o.polygonOffset = true; o.polygonOffsetFactor = d.polyOff; o.polygonOffsetUnits = d.polyOff; }
    m = d.phong ? new THREE.MeshPhongMaterial({ ...o, shininess: d.phong, specular: 0x404040 }) : new THREE.MeshLambertMaterial(o);
  }
  if (skinned && !d.noWear) wearShader(m);
  return (matCache[key] = m);
}

/* ---------- the rig ----------
   Interface (other chunks): R.pelvis R.spine R.neck R.head, R.armL/R.armR {sh, el, hand}, R.legL/R.legR {hp, kn, ft, ankle},
   R.tail[] R.hair[] R.ears[] R.pupils R.lids R.mouth R.claws R.coatF R.coatB R.rag R.bandana. Bone lengths ARM_UP/ARM_LO, legs .42/.42, hip height .93. */
const char = new THREE.Group(); char.rotation.order = "YXZ"; scene.add(char);
const R = {};
let ARM_UP = 0.28, ARM_LO = 0.25;   // (let: the proportion pass in 08f lengthens them with the arms)
/* adult proportions (round 11): every body chunk builds in the v33 proportions; 08f then retargets the bind pose (bones and every built
   vertex) by these, and the head bone is scaled by PROP.head at run time (so the face rig's literal offsets shrink with it).
   torso: spine length (pelvis to neck) · chestW: ribcage width · shoulder: shoulder-joint spread · arm: upper arm / forearm length ·
   leg: thigh / shin length · face: the face below the eye line, longer (a longer muzzle and jaw) · eye: eye size (08b / 08e build it) */
const PROP = { head: 0.9, torso: 1.06, chestW: 1.03, shoulder: 1.08, arm: 1.035, leg: 1.05, face: 1.08, eye: 0.92 };
/* round 17 (f17): her ear and face designs. ear A serval / B big-round / C tall tufted / D classic; face 1 classic / 2 scream queen /
   3 plucky explorer / 4 feline muzzle; teeth and hair options too. The film: "Face: new" (default, localStorage snaptrap-face) is the user's pick,
   ear C + face 2 + teeth T2 with the classic hair; "Face: classic" is v40.0's (D, 1, 0, 0). The face lab (tools/lab/face_lab.html: window.__LAB) can ask for any. */
const FACE17 = (() => { try { return localStorage.getItem("snaptrap-face") !== "classic"; } catch (e) { return true; } })();
const FOPT = (() => { const o = FACE17 ? { ear: "C", face: "2", teeth: "2", hair: "0" } : { ear: "D", face: "1", teeth: "0", hair: "0" }; try { const L = window.__LAB; if (L) { if (/^[ABCD]$/.test(L.ear)) o.ear = L.ear; if (/^[1-4]$/.test(L.face)) o.face = L.face;
  if (/^[0-3]$/.test(L.teeth)) o.teeth = L.teeth; if (/^[0-3]$/.test(L.hair)) o.hair = L.hair; } } catch (e) {} return o; })();   // (+ teeth 0 classic / 1 band / 2 hidden / 3 tidy; hair 0 classic / 1 refined / 2 shag / 3 tied back)
if (FOPT.face === "2") PROP.eye *= 1.1;                                     // (scream queen: bigger eyes; the lids, gaze and PS1 decals all scale with PROP.eye)
const BONES = [];
const mkBone = (parent, x, y, z, name = "") => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); parent.add(b); BONES.push(b); return b; };
{
  R.pelvis = mkBone(char, 0, 0, 0, "pelvis"); R.spine = mkBone(R.pelvis, 0, 0.15, 0, "spine"); R.neck = mkBone(R.spine, 0, 0.43, 0, "neck"); R.head = mkBone(R.neck, 0, 0.035, 0, "head");
  const armB = (s) => { const sh = mkBone(R.spine, s * 0.19, 0.35, 0, "sh"), el = mkBone(sh, 0, -ARM_UP, 0, "el"), hand = mkBone(el, 0, -ARM_LO, 0, "hand"); return { sh, el, hand, s }; };
  const legB = (s) => { const hp = mkBone(R.pelvis, s * 0.088, -0.04, 0, "hp"), kn = mkBone(hp, 0, -0.42, 0, "kn"), ft = mkBone(kn, 0, -0.42, 0, "ft"); return { hp, kn, ft, ankle: joint(kn, 0, -0.34, 0), s }; };
  R.armL = armB(-1); R.armR = armB(1); R.legL = legB(-1); R.legR = legB(1);
  // fingers: 4 fingers + thumb, two bones each; the palm faces the body, fingers fan front-to-back along z, curl about z
  for (const A of [R.armL, R.armR]) {
    const s = A.s; A.fingers = []; A.claws = [];
    [[0.026, 0.034, 0.03], [0.009, 0.037, 0.032], [-0.008, 0.035, 0.03], [-0.024, 0.028, 0.025]].forEach(([z, l1, l2], i) => {
      const f1 = mkBone(A.hand, -s * 0.002, -0.078 + Math.abs(z) * 0.12, z, "f1"), f2 = mkBone(f1, 0, -l1, 0, "f2"), cl = mkBone(f2, 0, -l2 + 0.004, 0, "claw");
      f1.userData = { l1, l2, z, i }; A.fingers.push([f1, f2]); A.claws.push(cl);
    });
    const t1 = mkBone(A.hand, -s * 0.012, -0.028, 0.03, "t1"), t2 = mkBone(t1, 0, -0.03, 0, "t2"); t1.userData = { l1: 0.03, l2: 0.026 };
    A.thumb = [t1, t2];
  }
  R.tail = []; { let p = R.pelvis; for (let i = 0; i < 8; i++) { p = mkBone(p, 0, i ? -0.072 : -0.01, i ? 0 : -0.1, "tail"); R.tail.push(p); } }
  // face: jaw (R.mouth), lids, brows, pupils, ears; hair locks; shirt front panels (R.coatF / R.coatB); bandana tails
  R.mouth = mkBone(R.head, 0, 0.082, -0.035, "jaw");   // pivot behind the mouth, by the hinge of the jaw, so it drops rather than swings back
  R.pupils = []; R.lids = []; R.brows = []; R.ears = [];
  R.hair = [];
  R.coatF = mkBone(R.spine, -0.1, 0.16, 0.1, "shirtL"); R.coatB = mkBone(R.spine, 0.1, 0.16, 0.1, "shirtR");
  R.bandanaTails = [];
}
const bi = (b) => { const i = BONES.indexOf(b); if (i < 0) throw new Error("not a bone: " + b.name); return i; };
const bpos = (b) => b.getWorldPosition(new V());

/* ---------- mesh builder ----------
   Geometry is accumulated per (target, material) and turned into one mesh each at the end (08c).
   target "skin": skinned to the rig. "packStraps": a separate skinned mesh (hidden when the pack is torn away).
   Any Object3D target: a static mesh under that object, positions given in its local frame. */
const GBUF = new Map();
function gbuf(target, mat) {
  const tk = typeof target === "string" ? target : "o" + target.id, k = tk + "|" + mat;
  if (!GBUF.has(k)) GBUF.set(k, { target, mat, pos: [], nrm: [], uv: [], col: [], si: [], sw: [], wr: [], idx: [], n: 0 });
  return GBUF.get(k);
}
/* weights: array of [bone, w]; normalised, top 4 */
function pushVert(B, p, n, u, v, w, col) {
  B.pos.push(p.x, p.y, p.z); B.nrm.push(n.x, n.y, n.z); B.uv.push(u, v);
  const c = col || [1, 1, 1]; B.col.push(c[0], c[1], c[2]);
  if (WTAG) { const k = typeof WTAG.vuln === "function" ? WTAG.vuln(p, u, v) : WTAG.vuln; B.wr.push(WTAG.id, clamp(k, 0, 1), WTAG.under, WTAG.soil); } else B.wr.push(0, 0, 0, 1);
  const ws = (w || []).filter((x) => x[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = ws.reduce((s, x) => s + x[1], 0) || 1;
  for (let j = 0; j < 4; j++) { B.si.push(ws[j] ? bi(ws[j][0]) : 0); B.sw.push(ws[j] ? ws[j][1] / tot : 0); }
  return B.n++;
}
const hexRGB = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
/* loft: a tube of rings along a path. o = {
     n: rings, seg: verts per ring, ring(s) -> {c: V, rx, rz, rzB?, e?} (rx along the side axis U, rz front (rzB back) along W),
     ref: V initial "front" for the frame (default +z), a0/a1: angle span (default full), capS/capE: rounded caps,
     bump(p, d, s, a) -> outward offset, w(p, s, a) -> weights, col(p, s, a) -> rgb, uv(s, a01, len) -> [u, v], skip(i, j) -> drop that quad }
   angle a: 0 = +U (side), pi/2 = +W (front). With the default frame and a vertical path, +W is +z (her front). */
function loft(target, mat, o) {
  const n = o.n, seg = o.seg, full = o.a0 === undefined, a0 = full ? 0 : o.a0, a1 = full ? Math.PI * 2 : o.a1;
  const rings = []; for (let i = 0; i < n; i++) { const s = i / (n - 1); rings.push({ ...o.ring(s), s }); }
  // caps: extra rings that round the ends off
  const capRings = (r, T, sgn, k) => { const out = []; const len = (o.capLen || 0.85) * Math.min(r.rx, r.rz); for (let j = 1; j <= k; j++) { const f = j / k, ph = f * Math.PI / 2, sc = Math.max(0.02, Math.cos(ph)); out.push({ ...r, c: r.c.clone().addScaledVector(T, sgn * len * Math.sin(ph)), rx: r.rx * sc, rz: r.rz * sc, rzB: (r.rzB || r.rz) * sc, cap: true }); } return out; };
  const tan = (arr, i) => arr[Math.min(arr.length - 1, i + 1)].c.clone().sub(arr[Math.max(0, i - 1)].c).normalize();
  let all = rings;
  if (o.capS) all = capRings(rings[0], tan(rings, 0), -1, o.capS).reverse().concat(all);
  if (o.capE) all = all.concat(capRings(rings[n - 1], tan(rings, n - 1), 1, o.capE));
  // parallel-transport frames
  const ref = o.ref || new V(0, 0, 1); let U = null; const frames = [];
  for (let i = 0; i < all.length; i++) { const T = tan(all, i);
    if (o.refAt) { U = new V().crossVectors(T, o.refAt(all[i].s)); if (U.lengthSq() < 1e-8) U.set(1, 0, 0); U.normalize(); }
    else if (!U) { U = new V().crossVectors(T, ref); if (U.lengthSq() < 1e-8) U.set(1, 0, 0); U.normalize(); }
    else { U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-8) U = new V().crossVectors(T, ref); U.normalize(); }
    frames.push({ T, U: U.clone(), W: new V().crossVectors(U, T).normalize() }); }
  const cols = seg + 1, P = [], A = [], len = [0];
  for (let i = 1; i < all.length; i++) len.push(len[i - 1] + all[i].c.distanceTo(all[i - 1].c));
  for (let i = 0; i < all.length; i++) { const r = all[i], f = frames[i], e = r.e || 2;
    for (let j = 0; j < cols; j++) { const a = a0 + (a1 - a0) * (j / seg), ca = Math.cos(a), sa = Math.sin(a);
      const px = r.rx * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / e), pz = (sa >= 0 ? r.rz : (r.rzB || r.rz)) * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / e);
      const p = r.c.clone().addScaledVector(f.U, px).addScaledVector(f.W, pz);
      if (o.bump) { const d = f.U.clone().multiplyScalar(ca).addScaledVector(f.W, sa).normalize(); const b = o.bump(p, d, r.s, a, r.cap); if (b) p.addScaledVector(d, b); }
      P.push(p); A.push(a); } }
  // normals from the grid (wraps round closed lofts), oriented away from the ring centre
  const B = gbuf(target, mat), base = B.n, rows = all.length;
  const at = (i, j) => P[clamp(i, 0, rows - 1) * cols + j];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const jm = j > 0 ? j - 1 : full ? seg - 1 : 0, jp = j < seg ? j + 1 : full ? 1 : seg;
    const du = at(i, jp).clone().sub(at(i, jm)), dv = at(i + 1, j).clone().sub(at(i - 1, j));
    let nn = new V().crossVectors(du, dv);
    const out = P[i * cols + j].clone().sub(all[i].c);
    if (nn.lengthSq() < 1e-14 || all[i].rx < 0.002) nn = frames[i].T.clone().multiplyScalar(i < rows / 2 ? -1 : 1); else if (nn.dot(out) < 0) nn.negate();
    nn.normalize();
    const p = P[i * cols + j], s = all[i].s, a01 = (A[i * cols + j] - a0) / (a1 - a0);
    const [u, v] = o.uv ? o.uv(s, a01, len[i], all[i].cap) : [a01, len[i]];
    pushVert(B, p, nn, u, v, o.w(p, s, A[i * cols + j]), o.col ? o.col(p, s, A[i * cols + j]) : null);
  }
  // winding: outward-facing
  const p00 = P[0 * cols + 0], tst = (() => { const i = Math.floor(rows / 2); const a = P[i * cols], b = P[(i + 1) * cols], c = P[i * cols + 1]; return new V().crossVectors(b.clone().sub(a), c.clone().sub(a)).dot(a.clone().sub(all[i].c)) > 0; })();
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < seg; j++) {
    if (o.skip && o.skip(i, j, all[i].s, A[i * cols + j])) continue;
    const q0 = base + i * cols + j, q1 = q0 + cols;
    if (tst) B.idx.push(q0, q1, q0 + 1, q0 + 1, q1, q1 + 1); else B.idx.push(q0, q0 + 1, q1, q0 + 1, q1 + 1, q1);
  }
  void p00; return B;
}
/* add a THREE primitive geometry, transformed by matrix m, with weights wf(p) (or a fixed weight list).
   opt.shape(p) reshapes local positions (opt.recalc recomputes + welds normals afterwards), opt.uvPos(p0) maps UVs from the
   original local position, opt.col is an rgb or fn(p); a geometry "color" attribute is used when present. */
function cWeldNormals(g) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, acc = new Map(), k = (i) => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
  for (let i = 0; i < p.count; i++) { const kk = k(i), v = acc.get(kk) || new V(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); acc.set(kk, v); }
  for (let i = 0; i < p.count; i++) { const v = acc.get(k(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
}
function addGeo(target, mat, geo, m, wf, opt = {}) {
  let g = geo; const p0 = geo.attributes.position;
  if (opt.shape) { g = geo.clone(); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const p = new V(pa.getX(i), pa.getY(i), pa.getZ(i)); opt.shape(p); pa.setXYZ(i, p.x, p.y, p.z); } if (opt.recalc !== false) cWeldNormals(g); }
  const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv, gc = g.attributes.color;
  const B = gbuf(target, mat), base = B.n, nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < pos.count; i++) {
    const p = new V(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(m);
    const n = nrm ? new V(nrm.getX(i), nrm.getY(i), nrm.getZ(i)).applyMatrix3(nm).normalize() : new V(0, 1, 0);
    const uu = opt.uvPos ? opt.uvPos(new V(p0.getX(i), p0.getY(i), p0.getZ(i))) : opt.uv ? opt.uv(uv.getX(i), uv.getY(i)) : uv ? [uv.getX(i), uv.getY(i)] : [0, 0];
    const col = opt.col ? (typeof opt.col === "function" ? opt.col(p) : opt.col) : gc ? [gc.getX(i), gc.getY(i), gc.getZ(i)] : null;
    pushVert(B, p, n, uu[0], uu[1], typeof wf === "function" ? wf(p) : wf, col);
  }
  if (g.index) for (let i = 0; i < g.index.count; i++) B.idx.push(base + g.index.getX(i)); else for (let i = 0; i < pos.count; i++) B.idx.push(base + i);
  return B;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz));
/* bind-pose world matrix of a bone (char sits at the origin while we build) */
char.updateMatrixWorld(true);
const bwm = (b) => b.matrixWorld.clone();
/* catmull-rom through keyed profile rows [y, ...vals] */
function profile(keys) {
  keys = keys.slice().sort((p, q) => p[0] - q[0]);
  return (y) => { let i = 0; while (i < keys.length - 2 && y > keys[i + 1][0]) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u = clamp((y - k1[0]) / (k2[0] - k1[0]), 0, 1), u2 = u * u, u3 = u2 * u;
    return k1.map((_, j) => 0.5 * ((2 * k1[j]) + (-k0[j] + k2[j]) * u + (2 * k0[j] - 5 * k1[j] + 4 * k2[j] - k3[j]) * u2 + (-k0[j] + 3 * k1[j] - 3 * k2[j] + k3[j]) * u3)); };
}
const gauss = (d2, s2) => Math.exp(-d2 / s2);

/* two-bone analytic IK for an arm: aims the upper arm and bends the elbow so the hand lands on a world-space point */
const _ikA = new V(), _ikB = new V(), _ikQ = new THREE.Quaternion(), _ikM = new THREE.Matrix4(), _ikPQ = new THREE.Quaternion();
function armIK(A, target, hint) {
  A.sh.rotation.set(0, 0, 0); A.el.rotation.set(0, 0, 0); A.sh.updateWorldMatrix(true, false);
  const sh = A.sh.getWorldPosition(_ikA), d = _ikB.copy(target).sub(sh);
  const D = clamp(d.length(), 0.14, ARM_UP + ARM_LO - 0.005); d.normalize();   // (0.14: the elbow folds at most 150 deg)
  const cosA = clamp((ARM_UP * ARM_UP + D * D - ARM_LO * ARM_LO) / (2 * ARM_UP * D), -1, 1), alpha = Math.acos(cosA);
  const cosG = clamp((ARM_UP * ARM_UP + ARM_LO * ARM_LO - D * D) / (2 * ARM_UP * ARM_LO), -1, 1), bend = Math.PI - Math.acos(cosG);
  const n = hint.clone().addScaledVector(d, -hint.dot(d)); if (n.lengthSq() < 1e-5) n.set(0, 1, 0).addScaledVector(d, -d.y); n.normalize();
  const w = new V().crossVectors(n, d).normalize();
  const u = d.clone().multiplyScalar(Math.cos(alpha)).addScaledVector(w, Math.sin(alpha));
  const Y = u.clone().negate(), X = n, Z = new V().crossVectors(X, Y);
  _ikM.makeBasis(X, Y, Z); _ikQ.setFromRotationMatrix(_ikM);
  A.sh.parent.getWorldQuaternion(_ikPQ); A.sh.quaternion.copy(_ikPQ.invert().multiply(_ikQ));
  A.el.rotation.set(-bend, 0, 0);
}
