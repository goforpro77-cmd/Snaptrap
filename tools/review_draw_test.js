const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 600 }, recordVideo: process.argv[3] ? { dir: process.argv[3], size: { width: 960, height: 600 } } : undefined }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve('tools/vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts/, (r) => r.abort());
  await p.goto('file://' + path.resolve(process.argv[2]), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.review, null, { timeout: 240000 });
  await p.evaluate(() => localStorage.removeItem('snaptrap-review-notes'));
  await p.click('#t-review'); await p.waitForTimeout(800);
  await p.evaluate(() => window.__st.setT(31)); await p.waitForTimeout(800);
  await p.keyboard.press('KeyN'); await p.waitForTimeout(400);
  const stroke = async (pts) => { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const [x, y] of pts.slice(1)) await p.mouse.move(x, y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(150); };
  // a red loop round the middle
  const loop = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; loop.push([400 + 110 * Math.cos(a) + 6 * Math.sin(7 * a), 260 + 80 * Math.sin(a)]); } await stroke(loop);
  // cyan arrow
  await p.click('#rv-note .sw[title^="Cyan"]'); await p.click('#rv-note >> text=Arrow');
  await stroke([[150, 120], [200, 160], [250, 200], [290, 230]]);
  // yellow squiggle, then undo it
  await p.click('#rv-note .sw[title^="Yellow"]'); await stroke([[600, 400], [650, 380], [700, 420]]); await p.click('#rv-note >> text=Undo');
  await stroke([[560, 120], [610, 150], [640, 130], [690, 170]]);
  await p.mouse.click(520, 330); await p.waitForTimeout(200);   // a tap: the ring
  await p.fill('#rv-note textarea', 'the wall clips through her here'); await p.waitForTimeout(700);
  await p.keyboard.press('Control+Enter'); await p.waitForTimeout(500);
  const ns = await p.evaluate(() => window.__st.review.notes());
  const ln = ns[0].line; console.log(ln); console.log('line bytes', ln.length, 'draw strokes', ns[0].draw.length, 'pts', ns[0].draw.map((s) => s.p.length / 2), 'pt', ns[0].pt);
  const w = await p.evaluate(() => new Promise((res) => { const im = new Image(); im.onload = () => res(im.width); im.src = JSON.parse(localStorage.getItem('snaptrap-review-notes'))[0].thumb; })); console.log('thumb w', w);
  const re = await p.evaluate((l) => { const q = window.__st.review.parse(l); return JSON.stringify(q.draw) === JSON.stringify(window.__st.review.notes()[0].draw.map((s) => ({ c: s.c, a: !!s.a, p: s.p }))); }, ln); console.log('parse round trip', re);
  // go elsewhere, then Go to the note
  await p.evaluate(() => window.__st.setT(40)); await p.waitForTimeout(500); await p.click('#review >> text=Notes'); await p.waitForTimeout(300);
  await p.locator('#rv-list .it').first().locator('text=Go').click(); await p.waitForTimeout(1200);
  console.log('overlay after Go', await p.evaluate(() => !document.getElementById('rv-draw').hidden));
  await p.screenshot({ path: process.argv[4] || '/tmp/claude-0/s/404943481885/scratchpad/aud/go.png' });
  await p.click('#review >> text=+1 s'); await p.waitForTimeout(300); console.log('overlay after step', await p.evaluate(() => !document.getElementById('rv-draw').hidden));
  console.log('errors', JSON.stringify(errs)); await ctx.close(); await b.close(); })();
