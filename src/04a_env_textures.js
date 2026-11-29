/* ---------- textures for the ruin and the jungle ---------- */
const stoneTex = LOOK.ps1 ? PT.stone : canvasTex(512, 512, (g, w, h) => {                     // weathered limestone: mottle, pits, lichen, hairline cracks (seamless)
  const r = rnd(501); g.fillStyle = "#8c8790"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { g.fillStyle = ["#77727e", "#9c968e", "#827c86", "#a49e98", "#6e6a72"][i % 5]; g.globalAlpha = 0.35; tileBlot(g, w, h, r() * w, r() * h, 10 + r() * 50, 8 + r() * 30, r() * 3); }
  g.globalAlpha = 1;
  for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,36,44,.35)" : "rgba(220,214,200,.25)"; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  for (let i = 0; i < 70; i++) { g.fillStyle = "rgba(30,26,34,.55)"; tileBlot(g, w, h, r() * w, r() * h, 1 + r() * 3.5, 1 + r() * 3, 0); }
  g.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { g.fillStyle = ["#7a8a4a", "#a8a46a", "#5e7040"][i % 3]; tileBlot(g, w, h, r() * w, r() * h, 3 + r() * 14, 2 + r() * 10, r() * 3); } g.globalAlpha = 1;
  g.strokeStyle = "rgba(34,30,38,.6)"; g.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) { let x = 80 + r() * (w - 160), y = 80 + r() * (h - 160), a = r() * 6.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); } g.stroke(); }
});
const brickTex = LOOK.ps1 ? PT.brick : canvasTex(1024, 1024, (g, w, h) => {                  // dry-laid masonry courses, 8 rows per tile, chiselled edges, moss in the joints
  const r = rnd(502); g.fillStyle = "#34303a"; g.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let row = 0; row < rows; row++) {
    let x = -r() * 120; const y = row * rh, x0 = x;
    while (x < w + x0) {
      const bw = Math.min(90 + r() * 150, w + x0 - x), v = 0.82 + r() * 0.3;
      const base = [140 * v, 134 * v, 142 * v].map((c) => c | 0);
      for (const ox of [0, w]) {
        const X = x + ox + 3, Y = y + 3, BW = bw - 6, BH = rh - 6;
        g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(X, Y, BW, BH);
        g.fillStyle = "rgba(255,248,235,.2)"; g.fillRect(X, Y, BW, 6); g.fillRect(X, Y, 5, BH);                 // lit top/left bevel
        g.fillStyle = "rgba(20,16,26,.38)"; g.fillRect(X, Y + BH - 7, BW, 7); g.fillRect(X + BW - 6, Y, 6, BH);
      }
      const rr = rnd(9000 + row * 97 + (x | 0));
      for (const ox of [0, w]) {
        const X = x + ox + 3, Y = y + 3, BW = bw - 6, BH = rh - 6, q = rnd(9000 + row * 97 + (x | 0));
        for (let k = 0; k < 40; k++) { g.fillStyle = q() < 0.5 ? "rgba(40,34,44,.25)" : "rgba(230,222,205,.16)"; g.beginPath(); g.ellipse(X + q() * BW, Y + q() * BH, 2 + q() * 12, 1 + q() * 7, q() * 3, 0, 7); g.fill(); }
        if (q() < 0.35) { g.strokeStyle = "rgba(30,24,34,.55)"; g.lineWidth = 1.5; g.beginPath(); let cx = X + q() * BW, cy = Y; g.moveTo(cx, cy); while (cy < Y + BH) { cx += (q() - 0.5) * 14; cy += 8 + q() * 10; g.lineTo(cx, Math.min(cy, Y + BH)); } g.stroke(); }
        if (q() < 0.5) { g.fillStyle = ["rgba(96,124,58,.75)", "rgba(120,140,70,.65)", "rgba(70,96,46,.8)"][(q() * 3) | 0]; const mx = X + q() * BW; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(mx + (q() - 0.5) * 50, Y + q() * 10, 6 + q() * 18, 3 + q() * 8, 0, 0, 7); g.fill(); } }
      }
      rr(); x += bw;
    }
  }
  g.globalAlpha = 0.9; for (let i = 0; i < 70; i++) { g.fillStyle = ["#4e6a30", "#6a8a3c", "#3e5628"][i % 3]; let x = 10 + r() * (w - 20), y = (r() * rows | 0) * rh + rh - 4; const n = 5 + r() * 12; for (let k = 0; k < n && y < h - 4; k++) { g.fillRect(x, y, 3 + r() * 4, 2 + r() * 3); x += (r() - 0.5) * 6; y += 3 + r() * 4; } } g.globalAlpha = 1;
});
const glyphTex = LOOK.ps1 ? PT.glyph : canvasTex(512, 256, (g, w, h) => {                    // a carved frieze band: step-frets, eyes, spirals in relief (tiles horizontally)
  const r = rnd(503); g.fillStyle = "#8a8490"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,34,44,.25)" : "rgba(230,222,205,.18)"; g.fillRect(r() * w, r() * h, 2, 2); }
  const cell = 128; g.lineCap = "square"; g.lineJoin = "miter";
  for (let c = 0; c < 4; c++) {
    const x0 = c * cell, y0 = 20;
    const cut = (draw) => { g.strokeStyle = "rgba(255,248,235,.4)"; g.lineWidth = 10; g.save(); g.translate(-3, -3); draw(); g.restore(); g.strokeStyle = "#2a2430"; g.lineWidth = 10; draw(); };
    if (c === 0 || c === 2) cut(() => { g.beginPath(); g.moveTo(x0 + 18, y0 + 190); g.lineTo(x0 + 18, y0 + 30); g.lineTo(x0 + 108, y0 + 30); g.lineTo(x0 + 108, y0 + 160); g.lineTo(x0 + 48, y0 + 160); g.lineTo(x0 + 48, y0 + 80); g.lineTo(x0 + 80, y0 + 80); g.lineTo(x0 + 80, y0 + 125); g.stroke(); });
    if (c === 1) cut(() => { g.beginPath(); g.ellipse(x0 + 64, y0 + 110, 46, 32, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x0 + 64, y0 + 110, 12, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x0 + 10, y0 + 46); g.lineTo(x0 + 118, y0 + 46); g.stroke(); });
    if (c === 3) cut(() => { g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const rr = 5 + a * 3.8; g.lineTo(x0 + 64 + Math.cos(a) * rr, y0 + 110 + Math.sin(a) * rr); } g.stroke(); });
  }
  g.fillStyle = "#2a2430"; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.fillStyle = "rgba(255,248,235,.3)"; g.fillRect(0, 12, w, 4); g.fillRect(0, h - 12, w, 3);
  g.globalAlpha = 0.7; for (let i = 0; i < 18; i++) { g.fillStyle = ["#5a7a36", "#6e8e40"][i % 2]; tileBlot(g, w, h, r() * w, r() * 30, 8 + r() * 20, 4 + r() * 8, 0); } g.globalAlpha = 1;
});
const leafTex = LOOK.ps1 ? PT.foliage : canvasTex(128, 256, (g, w, h) => {                       // a broad leaf: u across, v from stem (0) to tip (1); veins, glossy midrib
  const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, "#b8c898"); grd.addColorStop(0.42, "#ecf0dc"); grd.addColorStop(0.5, "#ffffff"); grd.addColorStop(0.58, "#ecf0dc"); grd.addColorStop(1, "#b8c898");
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(50,70,24,.55)"; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) { const y = 6 + i * 15; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.3, y + 10, 0, y + 30); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.7, y + 10, w, y + 30); g.stroke(); }
  g.strokeStyle = "rgba(255,255,230,.9)"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  const r = rnd(504); for (let i = 0; i < 80; i++) { g.fillStyle = r() < 0.6 ? "rgba(70,60,20,.18)" : "rgba(255,255,255,.12)"; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); }
});
const palmTex = LOOK.ps1 ? PT.palmbark : canvasTex(64, 256, (g, w, h) => {                       // palm trunk: leaf-scar rings
  g.fillStyle = "#7a6a52"; g.fillRect(0, 0, w, h); const r = rnd(505);
  for (let y = 0; y < h; y += 16) { g.fillStyle = "#4a3e30"; g.fillRect(0, y, w, 4); g.fillStyle = "#a08e70"; g.fillRect(0, y + 4, w, 3); for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(40,30,20,.3)"; g.fillRect(r() * w, y + 7, 2, 9); } }
});
const waterTex = LOOK.ps1 ? PT.water : canvasTex(128, 256, (g, w, h) => {                     // falling water: bright streaks on blue, tiles vertically (scrolled in the shader)
  g.fillStyle = "#4a5e80"; g.fillRect(0, 0, w, h); const r = rnd(506);
  for (let i = 0; i < 160; i++) { const x = r() * w, len = 30 + r() * 120, y = r() * h, a = 0.25 + r() * 0.6, lw = 1 + r() * 3; g.fillStyle = `rgba(230,240,255,${a})`; for (const oy of [0, -h]) g.fillRect(x, y + oy, lw, len); }
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(r() * w, r() * h, 2, 3); }
});
const softTex = LOOK.ps1 ? PT.soft : canvasTex(128, 128, (g, w, h) => { const grd = g.createRadialGradient(64, 64, 2, 64, 64, 64); grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.4, "rgba(255,255,255,.45)"); grd.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
softTex.wrapS = softTex.wrapT = THREE.ClampToEdgeWrapping;
