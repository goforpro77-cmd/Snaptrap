#!/usr/bin/env node
/* Flash check: renders EVERY display frame of the cinematic as play would show it and flags flashing.
   A fake clock drives the page (performance.now advances exactly 1/fps per frame; the page's own rAF loop is stopped), and scene
   time advances as play does: t += (1 / fps) * speed * slowAt(t) (hit-stops and slow motion included), one window.__st.stepTo a frame.
   Per frame it reads the drawn canvas (downsampled to --gw x --gh regions) and records the mean luma (Rec.601, 0..1), each region's
   mean, the shot name (directed camera) and the post's fade / flash.
   Flags:
     spike   a single-frame blip: the frame differs from BOTH neighbours by more than --thr (mean luma, or any one region by --rthr),
             in the same direction, while the neighbours agree with each other (within half of that). Two-frame blips too (--w2).
     flicker alternating change: >= --alt sign flips of the frame-to-frame mean-luma change in a row, each larger than --athr.
     cut     a change of shot (named); reported only when a shot lasts fewer than --minshot frames (a flash cut).
     dark    a run of frames under --black mean luma inside the film (not the scripted black at the end), with its length.
   usage: node tools/flash_check.js --html snaptrap.html [--models ps1] [--style color|vhs80|ps1] [--t0 0] [--t1 72.45] [--fps 30]
          [--speed 0.75] [--cam cine|follow] [--reduce] [--json out.json] [--frames DIR] [--sheets DIR --at t0,t1[;t0,t1]]
   --frames DIR saves every frame (small PNG) so sheets can be cut later; --sheets tiles consecutive frames round the given windows.
   exit 2 if any spike / flicker / flash-cut is flagged. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const a = process.argv.slice(2), opt = { html: 'snaptrap.html', models: null, style: 'color', t0: '0', t1: null, fps: '30', speed: '0.75', cam: 'cine', thr: '0.035', rthr: '0.10', athr: '0.012', alt: '4', minshot: '3', black: '0.012', gw: '8', gh: '5', w: '192', h: '120', json: null, frames: null, reduce: false, top: '40', staging: null };
for (let i = 0; i < a.length; i++) { const k = a[i].replace(/^--/, ''); if (k === 'reduce') opt.reduce = true; else opt[k] = a[++i]; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const W = +opt.w, H = +opt.h;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: opt.reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (opt.gutlook) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutlook', m); } catch (e) {} }, opt.gutlook);   // (--gutlook wet|classic|lamp|biolum|gel: round 15, 12d1)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (process.env.SNAPTRAP_LS) await p.addInitScript((kv) => { try { for (const s of kv.split(',')) { const i = s.indexOf('='); localStorage.setItem(s.slice(0, i), s.slice(i + 1)); } } catch (e) {} }, process.env.SNAPTRAP_LS);   // (env SNAPTRAP_LS=key=value,...: any toggles, e.g. snaptrap-sph17=new)
  if (opt.models) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, opt.models);
  if (opt.stopace) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, opt.stopace);   // (--stopace slow|classic: round 10)
  if (opt.stowave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, opt.stowave);   // (--stowave waves|classic: round 13)
  if (opt.gulwave) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, opt.gulwave);   // (--gulwave waves|classic: round 14, the gullet)
  if (opt.gulsquash) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, opt.gulsquash);   // (--gulsquash on|off: round 14b, her squash under the gullet's rings, 12a6)
  if (opt.shots) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, opt.shots);   // (--shots story|classic, 14_camera)
  if (opt.xray) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, opt.xray);   // (--xray on|off, 15b)
  if (opt.sleeve) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sleeve', m); } catch (e) {} }, opt.sleeve);   // (--sleeve on|off: the gullet's contact sleeve, 12a1)
  await p.addInitScript(() => {   // the fake clock, and a switch that stops the page's own frame loop
    const pn = performance.now.bind(performance); let off = 0, fake = null;
    performance.now = () => (fake === null ? pn() : fake);
    window.__clk = { freeze() { fake = pn(); }, tick(ms) { fake += ms; return fake; } };
    const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false;
    window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
  });
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
  await p.waitForFunction(() => window.__st && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(800);
  await p.evaluate(([style, staging]) => { const s = window.__st; s.start('director'); s.play(false); s.style(style); if (staging) s.S.staging = staging; }, [opt.style, opt.staging]);
  await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,.panel,header,footer,#title{display:none!important}' });
  await p.waitForTimeout(300);
  await p.evaluate(([cam, gw, gh]) => {
    window.__rafOff = true; window.__clk.freeze();
    const s = window.__st; if (cam === 'follow') s.follow(true); else s.follow(false);
    const cv = document.querySelector('canvas'), c2 = document.createElement('canvas'); c2.width = gw * 8; c2.height = gh * 8; const g2 = c2.getContext('2d', { willReadFrequently: true });
    const D = s.dbg, post = () => D.renderer && null;
    window.__fc = {
      frame(t, dtMs, keep) {
        window.__clk.tick(dtMs); s.stepTo(t); if (cam === 'follow') {}   // (follow: the page's follow cam runs inside stepTo)
        g2.drawImage(cv, 0, 0, c2.width, c2.height); const d = g2.getImageData(0, 0, c2.width, c2.height).data;
        const R = new Array(gw * gh).fill(0); let L = 0;
        for (let y = 0; y < c2.height; y++) for (let x = 0; x < c2.width; x++) { const i = 4 * (y * c2.width + x), l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; L += l; R[((y >> 3) * gw) + (x >> 3)] += l / 64; }
        L /= c2.width * c2.height;
        const shot = cam === 'follow' ? '' : (document.getElementById('slateName') || {}).textContent || '';   // (director mode writes the slate every frame)
        const o = { t, L, R: R.map((v) => Math.round(v * 1000) / 1000), shot };
        if (keep) o.img = cv.toDataURL('image/jpeg', 0.7);
        return o;
      },
    };
  }, [opt.cam, +opt.gw, +opt.gh]);
  const T = await p.evaluate(() => Object.assign({}, window.__st.dbg.T, window.__st.dbg.world.T_ALL));
  const t0 = +opt.t0, t1 = opt.t1 !== null ? +opt.t1 : T.T_END, fps = +opt.fps, sp = +opt.speed, dtMs = 1000 / fps;
  const rows = []; let t = t0, k = 0;
  if (opt.frames) fs.mkdirSync(opt.frames, { recursive: true });
  // warm-up: a second before t0 (sims settle, nothing recorded)
  await p.evaluate(([t0, dtMs, sp]) => { let t = Math.max(0, t0 - 1); for (let i = 0; i < 40 && t < t0; i++) { window.__fc.frame(t, dtMs, false); t += dtMs / 1000 * sp * window.__st.dbg.slowAt(t); } }, [t0, dtMs, sp]);
  const tStart = Date.now();
  while (t <= t1 + 1e-9) {
    const batch = await p.evaluate(([t, t1, n, dtMs, sp, keep]) => { const out = []; for (let i = 0; i < n && t <= t1 + 1e-9; i++) { out.push(window.__fc.frame(t, dtMs, keep)); t += dtMs / 1000 * sp * window.__st.dbg.slowAt(t); } return { out, t }; }, [t, t1, 15, dtMs, sp, !!opt.frames]);
    for (const r of batch.out) { if (r.img) { fs.writeFileSync(path.join(opt.frames, `f${String(k).padStart(5, '0')}_${r.t.toFixed(3)}.jpg`), Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; } r.k = k++; rows.push(r); }
    t = batch.t;
    if (k % 300 < 15) process.stderr.write(`  ${k} frames, t=${t.toFixed(2)} (${((Date.now() - tStart) / 1000).toFixed(0)} s)\n`);
  }
  await b.close();
  // ---- analysis
  const thr = +opt.thr, rthr = +opt.rthr, athr = +opt.athr, nAlt = +opt.alt, minShot = +opt.minshot, blk = +opt.black;
  const flags = [];
  const regDiff = (A, B) => { let m = 0, j = -1; for (let i = 0; i < A.R.length; i++) { const d = A.R[i] - B.R[i]; if (Math.abs(d) > Math.abs(m)) { m = d; j = i; } } return [m, j]; };
  for (let i = 1; i < rows.length - 1; i++) {
    const A = rows[i - 1], B = rows[i], C = rows[i + 1];
    if (A.shot !== B.shot || B.shot !== C.shot) continue;   // cuts handled below
    const d1 = B.L - A.L, d2 = B.L - C.L;
    if (Math.sign(d1) === Math.sign(d2) && Math.min(Math.abs(d1), Math.abs(d2)) > thr && Math.abs(A.L - C.L) < 0.5 * Math.min(Math.abs(d1), Math.abs(d2))) flags.push({ kind: 'spike', t: B.t, k: B.k, amp: Math.min(Math.abs(d1), Math.abs(d2)) * Math.sign(d1), L: B.L, shot: B.shot });
    else {   // a region-only blip
      let best = 0, bj = -1; for (let j = 0; j < B.R.length; j++) { const e1 = B.R[j] - A.R[j], e2 = B.R[j] - C.R[j]; if (Math.sign(e1) === Math.sign(e2) && Math.abs(A.R[j] - C.R[j]) < 0.5 * Math.min(Math.abs(e1), Math.abs(e2))) { const m = Math.min(Math.abs(e1), Math.abs(e2)); if (m > best) { best = m * Math.sign(e1); bj = j; } } }
      if (Math.abs(best) > rthr) flags.push({ kind: 'rspike', t: B.t, k: B.k, amp: best, region: bj, L: B.L, shot: B.shot });
    }
    if (i < rows.length - 2) {   // two-frame blip
      const D = rows[i + 2]; if (D.shot === B.shot) { const e1 = B.L - A.L, e2 = C.L - D.L; if (Math.sign(e1) === Math.sign(e2) && Math.min(Math.abs(e1), Math.abs(e2)) > thr && Math.abs(A.L - D.L) < 0.5 * Math.min(Math.abs(e1), Math.abs(e2)) && Math.abs(B.L - C.L) < 0.5 * Math.abs(e1)) flags.push({ kind: 'spike2', t: B.t, k: B.k, amp: Math.min(Math.abs(e1), Math.abs(e2)) * Math.sign(e1), L: B.L, shot: B.shot }); }
    }
  }
  // alternating flicker in mean luma
  let run = 0, runStart = 0, prevS = 0;
  for (let i = 1; i < rows.length; i++) {
    const d = rows[i].L - rows[i - 1].L, s = Math.abs(d) > athr ? Math.sign(d) : 0;
    if (s !== 0 && prevS !== 0 && s === -prevS && rows[i].shot === rows[i - 1].shot) { if (run === 0) runStart = i - 1; run++; } else if (s !== 0) { if (run >= nAlt) flags.push({ kind: 'flicker', t: rows[runStart].t, k: rows[runStart].k, n: run + 1, t1: rows[i - 1].t, shot: rows[runStart].shot }); run = 0; }
    else { if (run >= nAlt) flags.push({ kind: 'flicker', t: rows[runStart].t, k: rows[runStart].k, n: run + 1, t1: rows[i - 1].t, shot: rows[runStart].shot }); run = 0; }
    prevS = s;
  }
  // shots: flash cuts (a shot shorter than minShot frames)
  const shots = []; for (const r of rows) { if (!shots.length || shots[shots.length - 1].name !== r.shot) shots.push({ name: r.shot, t: r.t, k: r.k, n: 0, L: 0 }); const q = shots[shots.length - 1]; q.n++; q.L += r.L; }
  for (let i = 0; i < shots.length; i++) { const q = shots[i]; q.L /= q.n; if (q.n < minShot && i > 0 && i < shots.length - 1) flags.push({ kind: 'flashcut', t: q.t, k: q.k, n: q.n, shot: q.name }); }
  // dark runs
  let dk = -1; for (let i = 0; i <= rows.length; i++) { const isD = i < rows.length && rows[i].L < blk && rows[i].t < T.T_BLACK; if (isD && dk < 0) dk = i; if (!isD && dk >= 0) { flags.push({ kind: 'dark', t: rows[dk].t, k: rows[dk].k, n: i - dk, t1: rows[i - 1].t, shot: rows[dk].shot }); dk = -1; } }
  flags.sort((x, y) => x.t - y.t);
  const cnt = {}; for (const f of flags) cnt[f.kind] = (cnt[f.kind] || 0) + 1;
  console.log(`flash_check  models ${opt.models || 'detailed'}  style ${opt.style}  cam ${opt.cam}${opt.reduce ? '  reduced-motion' : ''}  ${rows.length} frames at ${fps} fps, speed ${sp}  (t ${t0}..${t1.toFixed(2)})`);
  console.log('  flags: ' + (Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'));
  const fmt = (f) => `  ${f.kind.padEnd(9)} t=${f.t.toFixed(3)}  #${f.k}` + (f.amp !== undefined ? `  amp ${f.amp >= 0 ? '+' : ''}${f.amp.toFixed(3)}` : '') + (f.region !== undefined ? ` r${f.region}` : '') + (f.n !== undefined ? `  n ${f.n}` : '') + (f.t1 !== undefined ? `..${f.t1.toFixed(3)}` : '') + (f.L !== undefined ? `  L ${f.L.toFixed(3)}` : '') + `  [${f.shot}]`;
  for (const f of flags.slice(0, +opt.top)) console.log(fmt(f));
  if (flags.length > +opt.top) console.log(`  ... ${flags.length - +opt.top} more (--json for all)`);
  console.log(`  shots: ${shots.length}; luma p50 ${median(rows.map((r) => r.L)).toFixed(3)}`);
  if (errs.length) { console.log('  page errors:'); for (const e of errs.slice(0, 10)) console.log('   ' + e); }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ opt, rows, flags, shots }));
  process.exit(flags.some((f) => f.kind !== 'dark') ? 2 : 0);
})();
function median(v) { const s = v.slice().sort((x, y) => x - y); return s[s.length >> 1] || 0; }
