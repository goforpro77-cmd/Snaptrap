/* ---------- textures (all painted on canvases) ---------- */
function canvasTex(w, h, draw, rep = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}
// seamless blot: draws an ellipse and its wrapped copies so a texture tiles without seams
const tileBlot = (g, w, h, x, y, rx, ry, rot) => { for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, rot, 0, 7); g.fill(); } };
const groundTex = LOOK.ps1 ? PT.ground : canvasTex(1024, 1024, (g, w, h) => {                 // forest floor: damp earth, leaf litter, roots, grit (tiles every ~5.5 m)
  const r = rnd(3); g.fillStyle = "#6a5a44"; g.fillRect(0, 0, w, h);
  const blot = (n, cols, s0, s1, a) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = a * (0.5 + r() * 0.5); const s = s0 + r() * s1; tileBlot(g, w, h, r() * w, r() * h, s, s * (0.5 + r() * 0.5), r() * 3); } g.globalAlpha = 1; };
  blot(70, ["#5a4b38", "#76664c", "#4f4433", "#6e6a48"], 30, 90, 0.35);              // damp and dry patches
  blot(50, ["#56663a", "#4a5a32", "#62723e"], 20, 70, 0.32);                          // moss
  for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v < 0.33 ? "#3e3428" : v < 0.66 ? "#8a7a5e" : "#5e5240"; g.globalAlpha = 0.5; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  g.globalAlpha = 1;
  for (let i = 0; i < 420; i++) {                                                         // leaf litter
    const x = 20 + r() * (w - 40), y = 20 + r() * (h - 40), s = 5 + r() * 9, a = r() * 6.3, c = ["#8a5a2e", "#a0703a", "#6e4a26", "#7a7a3a", "#5a3e22", "#b08048"][i % 6];
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(1.5, 1.5, s, s * 0.42, 0, 0, 7); g.fill();
    g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * 0.42, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(40,25,10,.5)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore();
  }
  g.lineCap = "round";
  for (let i = 0; i < 22; i++) {                                                          // surface roots
    let x = 120 + r() * (w - 240), y = 120 + r() * (h - 240), a = r() * 6.3; g.strokeStyle = "#4a3a28"; g.lineWidth = 2 + r() * 4;
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke();
    g.strokeStyle = "rgba(160,130,90,.35)"; g.lineWidth = 1; g.stroke();
  }
  for (let i = 0; i < 260; i++) { const x = 6 + r() * (w - 12), y = 6 + r() * (h - 12), s = 2 + r() * 4; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(x + 1, y + 1, s, 0, 7); g.fill(); g.fillStyle = ["#8a8478", "#9a9088", "#6e6a60"][i % 3]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
}, 14);
const innerTex = canvasTex(256, 256, (g, w, h) => {
  const r = rnd(9); g.fillStyle = "#3a3a3a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + i * 12, h / 2, w / 2 + i * 22, 0); g.stroke(); }
});
const barkTex = LOOK.ps1 ? PT.bark : canvasTex(128, 256, (g, w, h) => { const r = rnd(4); g.fillStyle = "#6a5a4a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 110; i++) { g.fillStyle = ["#3a3026", "#8a7a64", "#4e4234", "#6e7a4a"][i % 4]; g.globalAlpha = 0.7; const x = r() * w, y = r() * h, l = 10 + r() * 50; g.fillRect(x, y, 2 + r() * 3, l); g.fillRect(x, y - h, 2, l); }
  g.globalAlpha = 0.45; for (let i = 0; i < 24; i++) { g.fillStyle = "#5a6e3a"; tileBlot(g, w, h, r() * w, r() * h, 4 + r() * 10, 3 + r() * 6, 0); } g.globalAlpha = 1; });
const funnelTex = canvasTex(256, 256, (g, w, h) => {
  const r = rnd(12); g.fillStyle = "#3c3c3c"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) { g.fillStyle = "#1c1c1c"; g.fillRect(0, y, w, 5); g.fillStyle = "#5a5a5a"; g.fillRect(0, y + 5, w, 2); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(r() * w, 0, 3, h); }
  for (let i = 0; i < 90; i++) { g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2, 0, 0, 7); g.fill(); }
});
const gutTex = canvasTex(256, 256, (g, w, h) => {                       // the gullet: tight wet rings, veins, mucus flecks
  const r = rnd(77); g.fillStyle = "#3a3a3a"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 10) { g.fillStyle = "#171717"; g.fillRect(0, y, w, 4); g.fillStyle = "#6a6a6a"; g.fillRect(0, y + 4, w, 2); }
  g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = 2; for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * w; g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) { x += (r() - 0.5) * 10; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 140; i++) { g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 3, 1 + r() * 1.5, 0, 0, 7); g.fill(); }
});
const stomachTex = canvasTex(512, 256, (g, w, h) => {                   // the stomach: rugae, the folded wet wall
  const r = rnd(78); g.fillStyle = "#444444"; g.fillRect(0, 0, w, h);
  g.lineWidth = 7; for (let i = 0; i < 13; i++) { g.strokeStyle = "#1a1a1a"; g.beginPath(); let y = (i / 13) * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 24) { y += (r() - 0.5) * 14; g.lineTo(x, y); } g.stroke();
    g.strokeStyle = "#767676"; g.lineWidth = 2; g.beginPath(); y = (i / 13) * h + 8; g.moveTo(0, y); for (let x = 0; x <= w; x += 24) { y += (r() - 0.5) * 14; g.lineTo(x, y); } g.stroke(); g.lineWidth = 7; }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 6, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 200; i++) { g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(r() * w, r() * h, 2, 2); }
});
const petalTex = canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = "#8e8e8e"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#3e3e3e"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(w / 2, i * 28); g.lineTo(0, i * 28 - 22); g.moveTo(w / 2, i * 28); g.lineTo(w, i * 28 - 22); g.stroke(); }
  const r = rnd(44); for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); g.fill(); }
});
const lipTex = canvasTex(256, 64, (g, w, h) => { const r = rnd(66); g.fillStyle = "#8a8a8a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { g.fillStyle = r() > 0.5 ? "#5a5a5a" : "#b0b0b0"; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 8, 1 + r() * 3, 0, 0, 7); g.fill(); } });
lipTex.repeat.set(6, 1);

