#!/usr/bin/env node
/* Her bones' turns in real play (round 20, end20): plays as the film does (window.__st.tick, --fps a second) from --from to --to and
   prints every frame where a bone's world rotation turns more than --deg degrees, or her root moves more than --root metres, with the
   shot and whether that frame is the first of a new shot (CUT: hidden by the cut) or not (a pop on screen). Exit code 1 if any is not on a cut.
   usage: node tools/bone_turn.js --html snaptrap.html [--from 76 --to 114 --fps 60 --deg 25 --root 0.08 --models ps1 --ls k=v,..] [--json out.json]
   --escape T: the escape is triggered (window.__st.escapeNow) on the first frame at or after T, and play goes on: the escape endings (open21). */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), o = { html: 'snaptrap.html', from: '76', to: '114', fps: '60', deg: '25', root: '0.08', models: null, ls: '', json: '', escape: '' };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  const ls = Object.fromEntries(o.ls.split(',').filter(Boolean).map((kv) => kv.split('='))); if (o.models) ls['snaptrap-models'] = o.models;
  await p.addInitScript((ls) => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) {} }, ls);
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f)); });
  await p.goto('file://' + path.resolve(o.html), { waitUntil: 'domcontentloaded', timeout: 600000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__st.tick, null, { timeout: 600000 }); await p.waitForTimeout(800);
  const rows = await p.evaluate(({ from, to, fps, escape }) => { const s = window.__st, D = s.dbg, R = D.R, Q = D.THREE.Quaternion, V = D.THREE.Vector3;
    window.__rafOff = true; s.start('play'); s.S.hand = 0; s.setT(from - 1); s.manual(true); s.play(true);
    const B = { pelvis: R.pelvis, spine: R.spine, neck: R.neck, head: R.head, shL: R.armL.sh, elL: R.armL.el, shR: R.armR.sh, elR: R.armR.el, hpL: R.legL.hp, knL: R.legL.kn, hpR: R.legR.hp, knR: R.legR.kn, tail0: R.tail[0], tail4: R.tail[4] };
    const out = []; let prev = null, n = 0;
    let esc = false;
    while (s.t < to && n++ < 40000) { s.tick(1000 / fps); if (escape !== null && !esc && s.t >= escape) { esc = true; s.escapeNow(s.t); s.play(true); } if (s.t < from) continue;
      let si = -1, nm = ''; try { const P = D.pose(s.t); si = D.shotIndex(s.t, P); const L = D.shotList ? (typeof D.shotList === 'function' ? D.shotList(s.t, P) : D.shotList) : null; nm = L && L[si] ? String(L[si][0] || L[si].name || '') : ''; } catch (e) {}
      const cur = { t: s.t, si, nm, q: {}, root: D.char.getWorldPosition(new V()), vis: D.char.visible };
      for (const k in B) if (B[k]) { const q = new Q(), ch = []; for (let o = B[k]; o; o = o.parent) ch.push(o); for (let i = ch.length - 1; i >= 0; i--) q.multiply(ch[i].quaternion); cur.q[k] = q; }   // (the chain's rotations alone: a squeeze on her spine (non-uniform scale) shears the world matrix, and getWorldQuaternion of a sheared matrix swings 30 .. 40 degrees a frame with no bone turning)
      if (prev && prev.vis && cur.vis) { const cut = cur.si !== prev.si, turns = [];
        for (const k in cur.q) { const d = prev.q[k].angleTo(cur.q[k]) * 180 / Math.PI; if (d > 8) turns.push([k, +d.toFixed(1)]); }
        const rj = cur.root.distanceTo(prev.root); if (turns.length || rj > 0.03) out.push({ t: +cur.t.toFixed(3), cut, shot: cur.nm || cur.si, turns, root: +rj.toFixed(3) }); }
      prev = cur; }
    return out; }, { from: +o.from, to: +o.to, fps: +o.fps, escape: o.escape === '' ? null : +o.escape });
  await b.close(); if (o.json) fs.writeFileSync(o.json, JSON.stringify(rows));
  let bad = 0, cuts = 0; const D = +o.deg, RJ = +o.root;
  for (const r of rows) { const tt = r.turns.filter((x) => x[1] > D); if (!tt.length && r.root <= RJ) continue; if (r.cut) cuts++; else bad++;
    console.log(`${r.cut ? 'CUT ' : 'POP '} t=${r.t.toFixed(3)}  ${String(r.shot).slice(0, 38).padEnd(38)} root ${(r.root * 100).toFixed(1)} cm  ${tt.map((x) => x[0] + ' ' + x[1] + '°').join(', ')}`); }
  console.log(`${o.models || 'default'} ${o.from}..${o.to} at ${o.fps} fps: ${bad} frames over ${D}° or ${RJ * 100} cm not on a cut, ${cuts} on a cut`); process.exit(bad ? 1 : 0);
})();
