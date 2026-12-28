/* The explorer's rules, measured: with her as the target, the nearest any simulated part of each creature comes to her face and body (metres
   in front of her neck; the plane is 0.30, her muzzle is about 0.15), and what the filaments / coil touch: always the wrist half of the forearm or the hand.
   usage: node tools/tentacle_clear.js */
const { chromium } = require('playwright'), path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 300, height: 200 } }); let bad = 0;
  p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); }); await p.addInitScript(() => { window.TNC_HEADLESS = 1; }); await p.goto('file://' + path.resolve(__dirname, '../docs/tentacle_concepts.html'));
  for (const k of ['jaw', 'jawbare', 'crown', 'bare', 'snare']) { const r = await p.evaluate((k) => { TNC.setTarget(true); TNC.setDesign(k); const c = TNC.creature(), V = c.H.constructor, v = new V(); let mn = 9, up = 0, held = 0; c.reset(0);
      for (let i = 0; i < c.P * 240 * 3; i++) { c.step(); if (i % 3) continue; c.girl.front(); for (const C of [c.ch, ...c.chains]) for (let j = 0; j < C.n; j++) { v.set(C.p[j * 3], C.p[j * 3 + 1], C.p[j * 3 + 2]); mn = Math.min(mn, c.girl.front(v)); }
        if (c.head.held()) held++; const a = c.bone.p, e = 30; for (const C of c.chains) for (let j = 2; j < C.n; j++) { v.set(C.p[j * 3], C.p[j * 3 + 1], C.p[j * 3 + 2]); const d = [0, 1, 2].map((x) => a[e + 3 + x] - a[e + x]), w = [v.x - a[e], v.y - a[e + 1], v.z - a[e + 2]], f = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / 0.06695, q = Math.hypot(...w.map((x, n) => x - d[n] * f)); if (q < 0.05 && f > -0.1 && f < 0.25) up++; } }
      return { nearest: +mn.toFixed(3), heldSeconds: +(held / 80 / 3).toFixed(2), elbowTouches: up }; }, k); if (r.nearest < 0.27) bad++; console.log(k, JSON.stringify(r)); }
  await b.close(); process.exit(bad ? 1 : 0); })();
