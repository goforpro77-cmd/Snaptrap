#!/usr/bin/env node
/* Review notes -> frames (round 18, lab18). Reads the text that review mode's COPY ALL gives (one line per note: #n t=.. shot=".." cam=film|free
   pos=[..] look=[..] fov=.. [pt=[..]] [draw=[[c,x,y,..],..]] settings=models:..,k:v status=.. : text) and renders each note's frame as the
   note's author saw it, then burns in their marks and their words:
     - the page is loaded with the note's settings (models + every Run setup value listed, as localStorage snaptrap-<k>), one page per
       distinct settings string;
     - the clock is frozen and the operator shake is off (S.hand 0: the note stores the lens before the shake), the UI hidden;
     - film camera: the film's own lens at t; free camera: the stored position, look point and fov (review.place, as GO does);
     - the strokes (r / y / c pens; an upper-case letter ends in an arrowhead) and the point ring are drawn with review mode's own painter,
       and a caption strip gives #n, t, shot, camera, status and the note's text.
   Writes note_<n>.png per note and contact.png (all of them on one sheet) into --out.
   usage: node tools/review_render.js notes.txt [--out DIR] [--w 960 --h 540] [--html snaptrap.html]      (or pipe the text in on stdin) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const a = process.argv.slice(2), opt = { out: 'review_out', w: '960', h: '540', html: path.join(__dirname, '..', 'snaptrap.html') }, files = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else files.push(a[i]); }
const text = files.length ? files.map((f) => fs.readFileSync(f, 'utf8')).join('\n') : fs.readFileSync(0, 'utf8');
const lines = text.split(/\r?\n/).map((s) => s.trim()).filter((s) => /^#\d+\s+t=/.test(s));
if (!lines.length) { console.error('no note lines found (lines start "#n t=")'); process.exit(1); }
const setOf = (l) => { const m = l.match(/\ssettings=(\S*)/); return m ? m[1] : 'models:detailed'; };
const groups = new Map(); for (const l of lines) { const k = setOf(l); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); }
(async () => {
  fs.mkdirSync(opt.out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const done = [];
  for (const [set, ls] of groups) {
    const kv = set.split(',').filter(Boolean).map((e) => { const [k, v] = e.split(':'); return ['snaptrap-' + k, v]; });
    const p = await b.newPage({ viewport: { width: +opt.w, height: +opt.h } });
    await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.join(__dirname, 'vendor/three-r128.min.js'), contentType: 'text/javascript' }));
    await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await p.addInitScript((kv) => { try { for (const [k, v] of kv) localStorage.setItem(k, v); } catch (e) {}
      const raf = window.requestAnimationFrame.bind(window); window.__rafOff = false; window.requestAnimationFrame = (f) => (window.__rafOff ? 0 : raf(f));
      const pn = performance.now.bind(performance); let fz = null; performance.now = () => (fz !== null ? fz : pn()); window.__freeze = (v) => { fz = v; }; }, kv);
    const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await p.goto('file://' + path.resolve(opt.html), { waitUntil: 'domcontentloaded', timeout: 240000 });
    await p.waitForFunction(() => window.__st && window.__st.review && window.__st.dbg, null, { timeout: 240000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = window.__st; s.start('play'); s.play(false); s.S.hand = 0; window.__rafOff = true; document.body.classList.add('clean', 'nohud'); });
    await p.addStyleTag({ content: '#ui,#hud,#bark,#osd,#rec,#grip,#qte,#toast,#skip,#knobs,#bar,#director,#photo,#card,#slate,#chapter,#stats,#tq,#impact-fx,#title,#intro,.panel,header,footer,.overlay,#b-review,#review,#rv-list,#rv-note,#rv-draw,#rv-mark{display:none!important}' });
    for (const l of ls) {
      const r = await p.evaluate((l) => { const s = window.__st, R = s.review, n = R.parse(l); if (!n) return { bad: true };
        window.__freeze(1e6); R.place(n); s.stepTo(n.t); R.place(n); s.stepTo(n.t);
        const cv = document.querySelector('canvas'), rc = cv.getBoundingClientRect(); let o = document.getElementById('rr-ov');
        if (!o) { o = document.createElement('canvas'); o.id = 'rr-ov'; o.style.cssText = 'position:fixed;z-index:99;pointer-events:none'; document.body.appendChild(o); }
        Object.assign(o.style, { left: rc.left + 'px', top: rc.top + 'px', width: rc.width + 'px', height: rc.height + 'px' }); o.width = Math.round(rc.width); o.height = Math.round(rc.height);
        const g = o.getContext('2d'); R.paint(g, o.width, o.height, n.draw, n.pt);
        const cap = `#${n.n}  ${n.t.toFixed(2)} s  \u00b7  ${n.shot || '\u2014'}  \u00b7  ${n.cam} cam  \u00b7  ${n.done ? 'DONE' : 'open'}`, words = (n.text || '(no text)').split(/\s+/);
        g.font = '15px monospace'; const W = o.width - 24, rows = []; let cur = '';
        for (const w of words) { const t2 = cur ? cur + ' ' + w : w; if (g.measureText(t2).width > W && cur) { rows.push(cur); cur = w; } else cur = t2; } if (cur) rows.push(cur);
        const lines = [cap, ...rows.slice(0, 5)], hh = 12 + 20 * lines.length; g.fillStyle = 'rgba(20,12,8,0.82)'; g.fillRect(0, o.height - hh, o.width, hh);
        lines.forEach((t2, i) => { g.fillStyle = i ? '#f2e6d0' : '#ffb04a'; g.font = (i ? '' : 'bold ') + '15px monospace'; g.fillText(t2, 12, o.height - hh + 22 + 20 * i); });
        return { n: n.n, clip: { x: rc.left, y: rc.top, width: rc.width, height: rc.height } }; }, l);
      if (r.bad) { console.log('skipped (unreadable): ' + l.slice(0, 80)); continue; }
      const f = path.join(opt.out, `note_${r.n}.png`); await p.screenshot({ path: f, clip: r.clip }); done.push({ n: r.n, f }); console.log('wrote ' + f);
    }
    if (errs.length) console.log('page errors (' + set + '): ' + errs.join(' | '));
    await p.close();
  }
  if (done.length) { done.sort((x, y) => x.n - y.n);
    const cols = Math.min(3, done.length), cw = 480, imgs = done.map((d) => `<img src="data:image/png;base64,${fs.readFileSync(d.f).toString('base64')}">`).join('');
    const p = await b.newPage({ viewport: { width: cols * cw + (cols + 1) * 8, height: 400 } });
    await p.setContent(`<body style="margin:0;padding:8px;background:#140c08;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:8px">${imgs}</body><style>img{width:${cw}px;display:block}</style>`);
    await p.waitForTimeout(300); const f = path.join(opt.out, 'contact.png'); await p.screenshot({ path: f, fullPage: true }); console.log('wrote ' + f); }
  await b.close();
})();
