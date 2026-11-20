/* ---------- textures (all painted on canvases) ---------- */
function canvasTex(w, h, draw, rep = 1) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return t;
}
const groundTex = canvasTex(512, 512, (g, w, h) => {
  const r = rnd(3); g.fillStyle = "#5a5a5a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 40 + r() * 120 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + r() * 1.5; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 4 - r() * 9); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, 7); g.fill(); }
}, 14);
const innerTex = canvasTex(256, 256, (g, w, h) => {
  const r = rnd(9); g.fillStyle = "#3a3a3a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.25})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + i * 12, h / 2, w / 2 + i * 22, 0); g.stroke(); }
});
const barkTex = canvasTex(64, 256, (g, w, h) => { const r = rnd(4); g.fillStyle = "#5e5e5e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = r() > .5 ? "#2c2c2c" : "#8a8a8a"; g.fillRect(r() * w, r() * h, 2, 10 + r() * 40); } });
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

