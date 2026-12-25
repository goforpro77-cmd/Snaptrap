#!/usr/bin/env node
/* Wrack check (round 18, gul18): the gullet ring as the user's lab pick asks for it, measured every frame as playback steps it
   (t += speed / fps * slowAt(t); each one whole window.__st.stepTo, so the flesh steps as in play):
     ring speed   each ring of 12a5 gulWave while its depth > 0.5: its speed along the tube (m/s) and over her (relative to herM)
     roundness    rows of the drawn gullet under a ring's peak (12a5 squeeze > 0.6) that cross her (not within 1 m of the lens: those are held open): per row the radius of every vertex from
                  the row's centre; spread = (max - min) / mean (%) and max - min (mm); median and p90 over all such rows
     hug          the same rows: share of the vertices within 20 mm of her drawn surface (r5: her proxy plus each part's wall pad, BP.wp) (the lab's "wrap"): high = the wall moulded onto her
     squash       her squash peak: 1 - the smallest radial factor 12a6 puts on her (gsqK over each ring's band), per frame; max and mean
                  while a ring is on her
     jitter       the lab's shake: per vertex the reversal of acceleration between consecutive frames, sqrt(max(0, -a1.a2)) (mm/frame),
                  on the gullet rows within 1.5 m of her and on her joints; p95 over the window (low < 0.4, high > 1.5)
   usage: node tools/wrack_check.js --html snaptrap.html [--models ps1] [--t0 25.6] [--t1 42.9] [--fps 60] [--speed 0.75] [--every 1] [--anchor T_SQUEEZE (t0/t1 become offsets)] [--bysec 0.5] [--ls key=value,...]
   env SNAPTRAP_BOLDGUL=wrack|bold|classic picks the gullet. */
const { chromium } = require('playwright');
const path = require('path');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', t0: '25.6', t1: '42.9', fps: '60', speed: '0.75', models: null };
for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 160, height: 100 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.ls) await p.addInitScript((kv) => { for (const e of kv.split(',')) { const i = e.indexOf('='); if (i > 0) try { localStorage.setItem(e.slice(0, i), e.slice(i + 1)); } catch (x) {} } }, opt.ls);   // (r20 clamp18: --ls snaptrap-open-camp=off,...)
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg && window.__clip, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const s = window.__st; s.start('director'); s.play(false); s.dbg.renderer.render = () => {}; });
  if (opt.anchor) {   // (r20 clamp18) --anchor T_NAME: --t0 / --t1 are offsets from that anchor (window.__st.dbg.T), so the window follows the film's inserts
    const A = await p.evaluate((n) => { const T = window.__st.dbg.T || {}; return T[n]; }, opt.anchor);
    if (!Number.isFinite(A)) { console.error(`unknown anchor ${opt.anchor}`); process.exit(2); }
    opt.t0 = String(+(A + +opt.t0).toFixed(4)); opt.t1 = String(+(A + +opt.t1).toFixed(4)); console.log(`anchor ${opt.anchor} = ${A.toFixed(3)}: window ${opt.t0}..${opt.t1}`); }
  const res = await p.evaluate(([t0, t1, fps, speed, BYS]) => {
    const st = window.__st, D = st.dbg, C = window.__clip, G = C.get(), Gw = window.__gulw, Q = window.__gsq, H = D.gulh;
    const Cs = G.gullet.userData.centers, NR = G.GUL_SEG, NC = G.GUL_RAD + 1, BP = D.BP;
    const nearRing = (x, y, z) => { let bi = 0, bd = 1e9; for (let i = 0; i <= NR; i++) { const c = Cs[i], d = (c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
    const J = ['pelvis', 'spine', 'chest', 'neck', 'head'].filter((k) => D.R[k]);
    const out = { bad: [], spd: [], rel: [], spread: [], spreadMM: [], hug: [], sq: [], gSp: [], gHug: [], gSq: [], touch: [], gapR: [], gapA: [], badT: {}, spX: [], jw: [], jh: [], jwc: [], jhc: [], frames: 0 };
    // (r5) her drawn surface: the proxy plus each part's wall pad (11b BP.wp: the tail's fur, the ear tips, the boots, the chest strap stand past their capsules)
    const sdW = (x, y, z) => { let m = 1e9; for (let i = 0; i < BP.n; i++) { const o = i * 3, ax = BP.a[o], ay = BP.a[o + 1], az = BP.a[o + 2], dx = BP.b[o] - ax, dy = BP.b[o + 1] - ay, dz = BP.b[o + 2] - az, l2 = dx * dx + dy * dy + dz * dz;
      const h = l2 > 1e-12 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l2)) : 0, d = Math.hypot(x - ax - h * dx, y - ay - h * dy, z - az - h * dz) - BP.r[i] - BP.wp[i]; if (d < m) m = d; } return m; };
    let t = t0, prevR = null, idxW = null;
    for (let w = 0; w < 30; w++) st.stepTo(t0 - (30 - w) / fps * speed);
    while (t <= t1) {
      st.stepTo(t); out.frames++;
      { let si = -1; try { si = D.shotIndex(t, { hip: new D.THREE.Vector3() }); } catch (e) {} const cp = D.cam.position; if (out._L && cp.distanceTo(out._L) > 0.3) out._cutN = (out._cutN || 0) + 1; out._L = (out._L || cp.clone()).copy(cp); si = si * 1000 + (out._cutN || 0); out._S = out._S || []; out._S.push(si); if (out._S.length > 4) out._S.shift(); }   // (r20 clamp18: and a lens jump > 0.3 m in a frame is a cut too: a shot can cut inside itself, "The side chamber (her face)" 43.35)   // (r18 peri: a cut inside the 4-frame window: the lens rows reshape at a cut, no motion on screen)
      const hm = D.pump.herM(t), rings = H.gulWave(t).rings.map((g) => ({ m: g.m, d: g.depth }));
      if (prevR) for (const g of rings) { if (g.d < 0.5) continue; let best = null; for (const r of prevR.rings) if (best === null || Math.abs(r.m - g.m) < Math.abs(best.m - g.m)) best = r;
        if (best && Math.abs(best.m - g.m) < 0.2) { const dt = t - prevR.t; out.spd.push((g.m - best.m) / dt); out.rel.push(((g.m - hm) - (best.m - prevR.hm)) / dt); } }
      prevR = { t, hm, rings };
      // the rows that cross her
      let i0 = 1e9, i1 = -1; for (let i = 0; i < BP.n; i++) { if (/^tail|^braid|^ear/.test(BP.part[i])) continue; for (const E of [BP.a, BP.b]) { const k = nearRing(E[i * 3], E[i * 3 + 1], E[i * 3 + 2]); i0 = Math.min(i0, k); i1 = Math.max(i1, k); } }
      const A = G.gullet.geometry.attributes.position.array, cp = D.cam.position;
      if (G.gullet.visible && i1 >= 0) for (let i = Math.max(1, i0); i <= Math.min(NR - 1, i1); i++) {
        const ring = Gw.sq(t, i / NR * Gw.LEN) > 0.6; const c = Cs[i]; if (Math.hypot(c.x - cp.x, c.y - cp.y, c.z - cp.z) < 1.0) continue; let mn = 1e9, mx = 0, sum = 0, near = 0;   // (not the rows the film holds open round the lens)
        for (let j = 0; j < NC - 1; j++) { const o = (i * NC + j) * 3, r = Math.hypot(A[o] - c.x, A[o + 1] - c.y, A[o + 2] - c.z); mn = Math.min(mn, r); mx = Math.max(mx, r); sum += r; if (sdW(A[o], A[o + 1], A[o + 2]) < 0.02) near++; }
        { let dmin = 1e9; for (let j = 0; j < NC - 1; j++) { const o = (i * NC + j) * 3; dmin = Math.min(dmin, sdW(A[o], A[o + 1], A[o + 2])); } out.touch.push(dmin < 0.02 ? 100 : 0); { let pk = 0; try { const PKa = window.__gulcl.pok(), fc = window.__gulcl.W.colsF, fi = Math.round(i / NR * (window.__gulcl.W.rowsF - 1)); for (let j = 0; j < fc; j++) pk = Math.max(pk, PKa[fi * fc + j]); } catch (e) {} if (pk < 0.15) (out.touchX = out.touchX || []).push(dmin < 0.02 ? 100 : 0); } { const k = (Math.floor(t * 2) / 2).toFixed(1); out.tT = out.tT || {}; const e = out.tT[k] = out.tT[k] || [0, 0]; e[0]++; if (dmin < 0.02) e[1]++; else if ((out.nt = out.nt || []).length < 3000) out.nt.push([+t.toFixed(2), +(i / NR * Gw.LEN - D.pump.herM(t)).toFixed(2), Math.round(dmin * 1000), ring ? 1 : 0]); } out.gapR.push(Math.max(0, dmin) * 1000); for (let j = 0; j < NC - 1; j += 2) { const o = (i * NC + j) * 3; out.gapA.push(Math.max(0, sdW(A[o], A[o + 1], A[o + 2])) * 1000); } }   // (r4: the wall on her somewhere round this row)
        if (!ring) { out.gSp.push((mx - mn) / (sum / (NC - 1)) * 100); out.gHug.push(near / (NC - 1) * 100); continue; }   // (r4: the grip: the rows across her off the ring's peak)
        if ((mx - mn) / (sum / (NC - 1)) > 0.3) { const k = (Math.floor(t * 2) / 2).toFixed(1); out.badT[k] = (out.badT[k] || 0) + 1; }
        out.spread.push((mx - mn) / (sum / (NC - 1)) * 100); if (t < 31.9 || t > 36.9) out.spX.push((mx - mn) / (sum / (NC - 1)) * 100); if ((mx - mn) / (sum / (NC - 1)) > 0.3 && out.bad.length < 400) out.bad.push([+t.toFixed(2), +(i / NR * Gw.LEN - hm).toFixed(2), Math.round((mx - mn) * 1000)]); out.spreadMM.push((mx - mn) * 1000); out.hug.push(near / (NC - 1) * 100); }
      // her squash peak
      const S = Q.at(t); let kmin = 1; for (let i = 0; i < S.n; i++) { const w = S.P[i * 4 + 1]; for (let s = -3 * w; s <= 1.3 * w; s += 0.02) kmin = Math.min(kmin, Q.k(i, s)); }
      if (S.n) out.sq.push(1 - kmin);
      { const gi = []; for (let i = 0; i < S.n; i++) if (S.P[i * 4 + 3] < -0.5) gi.push(i); if (gi.length) { const ks = []; for (let s = -0.8; s <= 0.8; s += 0.1) { let k = 1; for (const i of gi) k *= Q.k(i, hm + 0.1 + s - S.P[i * 4]); ks.push(k); } ks.sort(); out.gSq.push(1 - ks[ks.length >> 1]); } }   // (r4: the grip's squash (its slots together), median along her)
      // jitter: the wall rows within 1.5 m of her, her joints
      const ia = Math.max(0, nearRing(...D.R.pelvis.getWorldPosition(new D.THREE.Vector3()).toArray()) - Math.round(1.5 / Gw.LEN * NR)), ib = Math.min(NR, ia + Math.round(3 / Gw.LEN * NR));
      const cur = new Float64Array((ib - ia + 1) * NC * 3); cur.set(A.subarray(ia * NC * 3, (ib + 1) * NC * 3));
      if (idxW !== ia) { out._W = []; idxW = ia; }
      out._W = out._W || []; out._W.push(cur); if (out._W.length > 4) out._W.shift();
      if (out._W.length === 4 && out._W.every((x) => x.length === cur.length)) { const [p0, p1, p2, p3] = out._W;
        for (let v = 0; v < cur.length; v += 3) { let d = 0; for (let k = 0; k < 3; k++) { const a1 = p2[v + k] - 2 * p1[v + k] + p0[v + k], a2 = p3[v + k] - 2 * p2[v + k] + p1[v + k]; d += a1 * a2; } out.jw.push(Math.sqrt(Math.max(0, -d)) * 1000); if (new Set(out._S).size === 1) { const sk = Math.floor(t / BYS) * BYS; (out.jwS = out.jwS || {})[sk] = out.jwS[sk] || []; out.jwS[sk].push(Math.sqrt(Math.max(0, -d)) * 1000); } if (new Set(out._S).size === 1) out.jwc.push(Math.sqrt(Math.max(0, -d)) * 1000); } }
      const hp = []; for (const k of J) hp.push(...D.R[k].getWorldPosition(new D.THREE.Vector3()).toArray());
      out._H = out._H || []; out._H.push(hp); if (out._H.length > 4) out._H.shift();
      if (out._H.length === 4) { const [p0, p1, p2, p3] = out._H; for (let v = 0; v < hp.length; v += 3) { let d = 0; for (let k = 0; k < 3; k++) { const a1 = p2[v + k] - 2 * p1[v + k] + p0[v + k], a2 = p3[v + k] - 2 * p2[v + k] + p1[v + k]; d += a1 * a2; } out.jh.push(Math.sqrt(Math.max(0, -d)) * 1000); if (new Set(out._S).size === 1) out.jhc.push(Math.sqrt(Math.max(0, -d)) * 1000); } }
      t += speed / fps * (D.slowAt ? D.slowAt(t) : 1);
    }
    delete out._W; delete out._H; delete out._S; delete out._L; delete out._cutN;
    const q = (A, f) => { if (!A.length) return NaN; const s = Float64Array.from(A).sort(); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; }, mean = (A) => A.reduce((x, y) => x + y, 0) / (A.length || 1);
    const jwS = {}; for (const k in (out.jwS || {})) jwS[k] = [q(out.jwS[k], 0.95), q(out.jwS[k], 0.99), out.jwS[k].length]; delete out.jwS;
    return { jwS, nt: out.nt, tT: out.tT, bad: out.bad, frames: out.frames, ringAbs: [mean(out.spd), q(out.spd, 0.5)], ringRel: [mean(out.rel), q(out.rel, 0.1), q(out.rel, 0.9)], n: out.spread.length,
      spread: [q(out.spread, 0.5), q(out.spread, 0.9)], spreadMM: [q(out.spreadMM, 0.5), q(out.spreadMM, 0.9)], hug: [q(out.hug, 0.5), q(out.hug, 0.9)], gSp: [q(out.gSp, 0.5), q(out.gSp, 0.9)], gHug: [q(out.gHug, 0.1), q(out.gHug, 0.5), q(out.gHug, 0.9)], touch: mean(out.touch), touchX: out.touchX ? mean(out.touchX) : NaN, gapR: [q(out.gapR, 0.5), q(out.gapR, 0.9)], gapA: [q(out.gapA, 0.5), q(out.gapA, 0.9)], spX: [q(out.spX, 0.5), q(out.spX, 0.9)], badT: out.badT, gSq: [q(out.gSq, 0.1), q(out.gSq, 0.5), q(out.gSq, 0.9), out.gSq.length],
      sq: [Math.max(0, ...out.sq), mean(out.sq)], jw: [q(out.jw, 0.95), q(out.jw, 0.99)], jh: [q(out.jh, 0.95), q(out.jh, 0.99)], jwc: [q(out.jwc, 0.95), q(out.jwc, 0.99)], jhc: [q(out.jhc, 0.95), q(out.jhc, 0.99)] };
  }, [+opt.t0, +opt.t1, +opt.fps, +opt.speed, +(opt.bysec || 0.5) >= 0.01 && +(opt.bysec || 0.5) <= 5 && opt.bysec !== '1' ? +opt.bysec : 0.5]);
  await b.close();
  const f = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : 'n/a';
  console.log(`wrack_check (${process.env.SNAPTRAP_BOLDGUL || 'default'}, ${opt.models || 'detailed'}) ${opt.t0}..${opt.t1}, ${res.frames} frames`);
  console.log(`  ring speed (depth > 0.5): along the tube ${f(res.ringAbs[0], 2)} m/s (median ${f(res.ringAbs[1], 2)}); over her ${f(res.ringRel[0], 2)} m/s (p10 ${f(res.ringRel[1], 2)}, p90 ${f(res.ringRel[2], 2)})`);
  console.log(`  under the ring's peak (${res.n} row-frames): radius spread median ${f(res.spread[0])}% / p90 ${f(res.spread[1])}%  (${f(res.spreadMM[0], 0)} / ${f(res.spreadMM[1], 0)} mm); hug (within 20 mm of her drawn surface: proxy + wall pad) median ${f(res.hug[0], 0)}% / p90 ${f(res.hug[1], 0)}%`);
  if (res.gSq) console.log(`  the grip (rows across her off the peak): spread median ${f(res.gSp[0])}% / p90 ${f(res.gSp[1])}%; hug p10/median/p90 ${f(res.gHug[0], 0)}/${f(res.gHug[1], 0)}/${f(res.gHug[2], 0)}%; her grip squash p10/median/p90 ${f(res.gSq[0] * 100, 0)}/${f(res.gSq[1] * 100, 0)}/${f(res.gSq[2] * 100, 0)}% (${res.gSq[3]} frames)`);
  if (res.spX) console.log(`  under the ring's peak, outside the side chamber and the duct (31.9-36.9 s, their sacs bulge by design): spread median ${f(res.spX[0])}% / p90 ${f(res.spX[1])}%`);
  if (res.badT) console.log(`  rows on her the wall touches her (within 20 mm of her drawn surface): ${f(res.touch, 0)}% (outside the side chambers' sacs, which bulge off her by design: ${f(res.touchX, 0)}%); ring rows > 30% spread by time: ${JSON.stringify(res.badT)}`);
  if (res.gapR) console.log(`  (r18 clamp) gap from the wall to her drawn surface on the rows across her: closest per row median ${f(res.gapR[0], 1)} / p90 ${f(res.gapR[1], 1)} mm; all round (every other spoke) median ${f(res.gapA[0], 1)} / p90 ${f(res.gapA[1], 1)} mm`);
  console.log(`  her squash peak ${f(res.sq[0] * 100, 0)}% (mean while a ring is on her ${f(res.sq[1] * 100, 0)}%)`);
  if (opt.bysec && res.jwS) { console.log('  wall jitter within shots, by time bin (t: p95 / p99 mm/frame):'); for (const k of Object.keys(res.jwS).sort((x, y) => x - y)) { const [a5, a9] = res.jwS[k]; console.log(`    ${(+k).toFixed(2)}: ${a5.toFixed(2)} / ${a9.toFixed(2)}${a9 > 5.2 ? '  <' : ''}`); } }
  console.log(`  jitter p95 / p99 (mm/frame): wall near her ${f(res.jw[0], 2)} / ${f(res.jw[1], 2)}; her spine and head ${f(res.jh[0], 2)} / ${f(res.jh[1], 2)}`);
  console.log(`  jitter within shots (no cut in the 4-frame window) p95 / p99: wall near her ${f(res.jwc[0], 2)} / ${f(res.jwc[1], 2)}; her spine and head ${f(res.jhc[0], 2)} / ${f(res.jhc[1], 2)}`);
  if (process.env.WC_DUMP && res.tT) console.log('  touch by time: ' + Object.entries(res.tT).map(([k, [n, y]]) => k + ':' + Math.round(100 * y / n)).join(' '));
  if (process.env.WC_NT && res.nt) for (const x of res.nt) console.log('NT ' + x.join(' '));
  if (process.env.WC_DUMP) { const by = {}; for (const [t, r, mm] of res.bad) { const k = Math.floor(t * 2) / 2; (by[k] = by[k] || []).push(r + ':' + mm); } for (const k in by) console.log('  not round t~' + k + ': ' + by[k].slice(0, 12).join(' ')); }
  if (errs.length) { console.log('ERRORS:\n' + errs.slice(0, 5).join('\n')); process.exitCode = 2; }
})();
