/* random seeks forwards/backwards + escape branches; checks for NaN / runaway values in her(), hands(), ankles, ropes */
const { chromium } = require('playwright');
const path = require('path');
const html = process.argv[2], VENDOR = process.argv[3];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.route(/three(\.min)?\.js$/, (r) => r.fulfill({ path: VENDOR, contentType: 'text/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
  if (process.env.SNAPTRAP_BOLDSTO) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-sto', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDSTO);   // (env SNAPTRAP_BOLDSTO=bold|classic: round 16, 12c / 12d2)
  if (process.env.SNAPTRAP_SPRAYERS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-sprayers', m); } catch (e) {} }, process.env.SNAPTRAP_SPRAYERS);   // (env SNAPTRAP_SPRAYERS=on|off: round 18's stomach sprayers, acid18)
  if (process.env.SNAPTRAP_GUTLOOK) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutlook', m); } catch (e) {} }, process.env.SNAPTRAP_GUTLOOK);   // (env SNAPTRAP_GUTLOOK wet|classic|lamp|biolum|gel: round 15, 12d1)
  if (process.env.SNAPTRAP_GUTCUT) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutcut', m); } catch (e) {} }, process.env.SNAPTRAP_GUTCUT);   // (env SNAPTRAP_GUTCUT=tight|classic|longtake|handheld: round 15, 14_camera)
  if (process.env.SNAPTRAP_SPEWHEAD) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-spewhead', m); } catch (e) {} }, process.env.SNAPTRAP_SPEWHEAD);   // (env SNAPTRAP_SPEWHEAD=mix|everter|sphincter|split|lamprey|classic: round 18c, 12dy)
  if (process.argv[4]) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-models', m); } catch (e) {} }, process.argv[4]);   // optional third argument: ps1 | detailed
  if (process.env.SNAPTRAP_SHOTS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-shots', m); } catch (e) {} }, process.env.SNAPTRAP_SHOTS);   // (env SNAPTRAP_SHOTS=classic|story, 14_camera)
  if (process.env.SNAPTRAP_VINES) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-vines', m); } catch (e) {} }, process.env.SNAPTRAP_VINES);   // (env SNAPTRAP_VINES=bold|classic: round 17, 13a_vines_bold)
  if (process.env.SNAPTRAP_STOPACE) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stopace', m); } catch (e) {} }, process.env.SNAPTRAP_STOPACE);   // (env SNAPTRAP_STOPACE=slow|classic, round 10)
  if (process.env.SNAPTRAP_STOWAVE) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-stowave', m); } catch (e) {} }, process.env.SNAPTRAP_STOWAVE);   // (env SNAPTRAP_STOWAVE=waves|classic: round 13)
  if (process.env.SNAPTRAP_GULWAVE) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulwave', m); } catch (e) {} }, process.env.SNAPTRAP_GULWAVE);   // (env SNAPTRAP_GULWAVE=waves|classic: round 14, the gullet)
  if (process.env.SNAPTRAP_GULSQUASH) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gulsquash', m); } catch (e) {} }, process.env.SNAPTRAP_GULSQUASH);   // (env SNAPTRAP_GULSQUASH=on|off: round 14b, 12a6)
  if (process.env.SNAPTRAP_XRAY) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-xray', m); } catch (e) {} }, process.env.SNAPTRAP_XRAY);   // (env SNAPTRAP_XRAY=on|off, 15b)
  if (process.env.SNAPTRAP_WAVE) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-wave', m); } catch (e) {} }, process.env.SNAPTRAP_WAVE);   // (env SNAPTRAP_WAVE=classic|lobes: the gullet's wave, 12a)
  if (process.env.SNAPTRAP_GUTSOUND) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-gutsound', m); } catch (e) {} }, process.env.SNAPTRAP_GUTSOUND);   // (env SNAPTRAP_GUTSOUND=full|dread|heavy|synth|classic: round 15, 03)
  if (process.env.SNAPTRAP_WALLS) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-walls', m); } catch (e) {} }, process.env.SNAPTRAP_WALLS);   // (env SNAPTRAP_WALLS=gpu|cpu: round 10, 12e)
  const errs = []; p.on('pageerror', (e) => errs.push('pageerror: ' + (e.stack || e)));
  if (process.env.SNAPTRAP_BOLDGUL) await p.addInitScript((m) => { try { localStorage.setItem('snaptrap-bold-gul', m); } catch (e) {} }, process.env.SNAPTRAP_BOLDGUL);   // (env SNAPTRAP_BOLDGUL=bold|classic: round 16, b16g)
  await p.goto('file://' + path.resolve(html), { timeout: 300000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => window.__st.start('director'));
  const check = async (label) => {
    const r = await p.evaluate(() => { const s = window.__st, A = window.__anim; const v = [...s.her(), ...s.hands().flat(), ...A.ankles().flat()]; const ropes = A.ropes().flat();
      return { bad: v.some((x) => !isFinite(x)) || ropes.some((x) => !isFinite(x) || Math.abs(x) > 200), her: s.her(), maxRope: Math.max(...ropes.map(Math.abs)) }; });
    if (r.bad) errs.push(label + ' BAD ' + JSON.stringify(r));
    return r;
  };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) {
    const t = +(rnd() * 51).toFixed(3); await p.evaluate((t) => window.__st.setT(t), t);
    await p.waitForTimeout(40); await check('seek ' + t);
    // play a short burst
    if (i % 6 === 0) { await p.evaluate(() => window.__st.play(true)); await p.waitForTimeout(400); await p.evaluate(() => window.__st.play(false)); await check('play after ' + t); }
  }
  for (const [at, br] of [[11.7, 'slash'], [13.0, 'wrist'], [15.2, 'lip'], [16.6, 'yank'], [17.6, 'bite']]) {
    await p.evaluate((at) => window.__st.escapeNow(at), at);
    const b1 = await p.evaluate(() => window.__st.branch);
    for (const d of [0.05, 0.3, 0.8, 1.5, 2.5, 4, 0.2, 6]) { await p.evaluate((x) => window.__st.setT(x), at + d); await p.waitForTimeout(40); await check(`escape@${at}+${d}`); }
    await p.evaluate(() => window.__st.play(true)); await p.waitForTimeout(800); await p.evaluate(() => window.__st.play(false)); const r = await check('esc play');
    console.log('escape', at, 'branch', b1, 'her', r.her.map((x) => x.toFixed(2)).join(','));
    await p.evaluate(() => window.__st.start('director'));
  }
  await b.close();
  console.log(errs.length ? 'ERRORS:\n' + errs.slice(0, 30).join('\n') : 'seek test OK');
})();
