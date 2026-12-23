const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: path.resolve('tools/vendor/three-r128.min.js'), contentType: 'text/javascript' })); await p.route(/fonts/, (r) => r.abort());
  await p.goto('file://' + path.resolve(process.argv[2]), { waitUntil: 'domcontentloaded', timeout: 240000 }); await p.waitForFunction(() => window.__st && window.__st.review, null, { timeout: 240000 });
  await p.evaluate(() => localStorage.removeItem('snaptrap-review-notes'));
  await p.click('#t-review'); await p.waitForTimeout(2500);
  console.log('after title Review:', JSON.stringify(await p.evaluate(() => ({ t: window.__st.t, open: window.__st.review.isOpen(), play: document.getElementById('play').textContent }))));
  // two notes at the same time, free cam, taken at different real times (the shake drifts with real time)
  await p.evaluate(() => { window.__st.setT(25.3); window.__st.setFree(true); }); await p.waitForTimeout(600);
  const add = async (txt) => { await p.keyboard.press('KeyN'); await p.waitForTimeout(200); await p.fill('#rv-note textarea', txt); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(300); };
  await add('a'); await p.waitForTimeout(1300); await add('b');
  const ns = await p.evaluate(() => window.__st.review.notes());
  const d = Math.hypot(...ns[0].pos.map((v, i) => v - ns[1].pos[i])), dl = Math.hypot(...ns[0].look.map((v, i) => v - ns[1].look[i]));
  console.log('free notes pos diff mm', (d * 1000).toFixed(3), 'look diff mm', (dl * 1000).toFixed(3));
  // mark #1 done, check order and grey
  await p.evaluate(() => { const n = JSON.parse(localStorage.getItem('snaptrap-review-notes')); }); 
  await p.click('#review >> text=Notes'); await p.waitForTimeout(300);
  await p.locator('#rv-list .it').first().locator('text=Done').click(); await p.waitForTimeout(300);
  console.log('list order:', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('#rv-list .it .hd')].map((h) => h.textContent.slice(0, 2) + (h.closest('.it').classList.contains('done') ? ' done ' + getComputedStyle(h.closest('.it')).filter : '')))));
  await p.locator('#rv-list').screenshot({ path: process.argv[3] });
  console.log('errors', JSON.stringify(errs)); await b.close(); })();
