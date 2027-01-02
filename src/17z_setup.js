/* ---------- run setup (v40.3): every setting that needs a restart, chosen in one place before a run, or after one for the next ----------
   The user: "for all the settings that force it to restart ... prompt you for which ones you want before a run and after", "to requeue the
   next one". A SETUP button on the title screen and NEXT RUN SETUP on the end card open one panel. It lists every reload setting as a plain
   dropdown, shows its current value, and marks the ones you changed. "Apply & restart" writes them all and reloads once, onto the title.
   The old per-setting buttons in the panels still work as before (each still reloads at once).
   SETUP_LIST: [localStorage key, label, [[value, label], ...] with the DEFAULT first, group]. A stored value the list doesn't know reads as
   the default. To add a new toggle, add one row here. */
const SETUP_LIST = [
  ["snaptrap-models", "Models", [["detailed", "Detailed"], ["ps1", "PS1 (low-poly)"]], "Look"],
  ["snaptrap-phone", "Phone mode (lighter load and frames)", [["auto", "Auto (on for a phone)"], ["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-phone-lite", "Phone mode: lighter gut simulation", [["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-phone-automodels", "Phone mode: load the PS1 models after a slow run", [["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-phone-lod", "Phone mode: coarser gullet wall (PS1 models)", [["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-phone-hair", "Phone mode: hair and tail in longer steps", [["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-phone-half", "Phone mode: half-rate simulation (experimental)", [["off", "Off"], ["on", "On"]], "Look"],
  ["snaptrap-phone-lift", "Phone mode: lift the dark shots", [["on", "On"], ["off", "Off"]], "Look"],
  ["snaptrap-gutlook", "Gut look", [["wet", "Wet"], ["classic", "Classic"], ["lamp", "Lamp"], ["biolum", "Bioluminescent"], ["gel", "Gel"]], "Look"],
  ["snaptrap-face", "Her face", [["new", "New"], ["classic", "Classic"]], "Her"],
  ["snaptrap-bold-her", "Her look", [["bold", "Bold"], ["classic", "Classic"]], "Her"],
  ["snaptrap-face20-braids", "Her braids: smoothed follower (no folds; walls win inside the gut; needs her round 20 face)", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-face20-key", "Her face close-ups in the stomach: soft key from the lens side (needs her round 20 face)", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-burn", "Her face: it burns (1.4 s added after the deluge; needs her round 20 face)", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-face20", "Her face (round 20: eyes on the threat, flinches, ears, disgust, exhaustion)", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-lab19", "Her reactions in the stomach (round 19)", [["on", "On"], ["off", "Off (v40.74)"]], "Her"],
  ["snaptrap-title", "Opening", [["cold", "Cold open"], ["classic", "Classic"]], "Opening"],
  ["snaptrap-open20", "Opening polish (round 20)", [["on", "On"], ["off", "Off (v40.90)"]], "Opening"],
  ["snaptrap-open-taunt", "Feelers taunt her before the grab (new, +3.4 s)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-camp", "Her face over the bones at the camp (new, +1.5 s)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-campact", "Acting in the look over the bones: the skull, a swallow, her grip (new)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-phase", "Her struggle keeps its timing when shots are inserted (round 21)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-ease", "Opening: joint pops eased", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-esc", "Escape endings: blended from her live pose", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-streaks", "Bursts: short dirt and amber streaks, no white dots (round 22)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-stuck", "Stuck in the throat: her head up and back, face to the lens (round 22)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-hang", "Hanging on: nearer lens, her face fills a third of the frame (round 22)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-bite", "The bite: seen through a section cut of the funnel wall (round 22, needs X-ray on)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-kick", "From below: her legs really kick, slowing as the collar takes her (round 22)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-miss", "The hack: a 0.4 s beat after the miss, blade down, it rears over her (round 22; film 0.4 s longer)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-r22", "Opening shot fixes (round 22): the face shot in the taunt 0.8 s, she is in frame from the first frame over the lip", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-gulp", "The gulp look (a held second in the throat's mouth)", [["on", "On: 1 s longer; the funnel's gulp seen from above"], ["off", "Off"]], "Opening"],
  ["snaptrap-open-hack", "The hack re-posed: blade arm free, a clear swing at the feeler (new)", [["on", "On"], ["off", "Off"]], "Opening"],
  ["snaptrap-vines", "Feelers", [["bold", "Bold"], ["classic", "Classic"]], "Opening"],
  ["snaptrap-bold-gulp", "Gulp", [["bold", "Bold"], ["classic", "Classic"]], "Opening"],
  ["snaptrap-buds", "Feeler buds: dark red with a pale amber tip (round 20)", [["on", "On"], ["off", "Off (yellow-green, as before)"]], "Opening"],
  ["snaptrap-sph17", "Grip (sphincters)", [["slam", "Slam (slow, heavy clenches)"], ["new", "Purse-string (v40.1)"], ["classic", "Classic"]], "Throat and gullet"],
  ["snaptrap-cardialens", "Cardia lens tilt (slam)", [["45", "45\u00b0 (default)"], ["55", "55\u00b0"], ["74", "74\u00b0 (original)"]], "Throat and gullet"],
  ["snaptrap-cardiashot", "Cardia side shot (slam)", [["1.75", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-sph", "Classic grip style (needs Grip (sphincters): Classic)", [["lobes", "Bulbs"], ["classic", "Plain"]], "Throat and gullet"],
  ["snaptrap-bold-gul", "Gullet", [["peri", "Peristalsis (waves crush and release)"], ["wrack", "Wrack (one big slow ring)"], ["bold", "Bold"], ["classic", "Classic"]], "Throat and gullet"],
  ["snaptrap-peri-vis", "Gullet waves (peristalsis)", [["bold", "Bold: a neck running the whole tube every ~2.7 s, fat bulges, the wall off her between"], ["on", "On (b17: subtle)"], ["classic", "Classic (4 waves, v41.06)"]], "Throat and gullet"],
  ["snaptrap-arms-tight", "Gullet: her arms stay along her sides through the waves (no forearms standing out)", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-sec-fill", "Sections: the cut face is filled flesh", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-peri-hold", "Gullet: the wall rests on her between waves (the coil shot)", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-peri-folds", "Folds section (peristalsis)", [["early", "Starts 1.5 s earlier (longer film)"], ["classic", "Classic timing"]], "Throat and gullet"],
  ["snaptrap-gul-sacs", "Gullet side chambers in the folds (peristalsis)", [["shut", "Drawn shut on her"], ["open", "Open beside her (v40.81)"]], "Throat and gullet"],
  ["snaptrap-gul-legs", "Gullet hold on her legs (peristalsis)", [["held", "Shins and feet held too"], ["loose", "Shins loose (v40.90)"]], "Throat and gullet"],
  ["snaptrap-gul-drips", "Gullet drips", [["none", "None (glands only)"], ["drips", "Drips (v40.86)"]], "Throat and gullet"],
  ["snaptrap-gul-release", "Gullet clamp lets go", [["late", "After the cut to the second mouth"], ["classic", "Before it (v40.90)"]], "Throat and gullet"],
  ["snaptrap-gul-glint", "Gullet lining glints", [["soft", "Soft (no white shards)"], ["sharp", "Sharp (v40.97)"]], "Throat and gullet"],
  ["snaptrap-sph-skin", "The rings on her body (both sphincters)", [["on", "On her drawn body (closes onto her as drawn)"], ["classic", "Classic (her collision capsules)"]], "Throat and gullet"],
  ["snaptrap-ring-cut", "Sections: the ring's flesh shows where it is cut (closed on her, out to the wall)", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-fun-round", "Throat over the first ring: stands open round her, no pocket in her shape", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-ring-hold", "Second sphincter: its ring is not dragged down along her as she hangs in it", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-feet-shot", "Shot: her feet come through the second ring (from below)", [["on", "On"], ["off", "Off"]], "Camera"],
  ["snaptrap-jaw-end", "The thing in the pool has her in the end: it bites and drags her under, and comes up once more", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-jaw-throat", "The thing in the pool: jagged teeth, a throat, and what comes up it", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-nk-smear", "Stomach wall: no pale streaks where it is drawn out long", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-tn-cap", "Tentacles: never drawn inside-out", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-sphmuscle", "The rings as muscle (forced open by her, snap shut behind her, dragged along)", [["on", "On"], ["off", "Off (as before)"]], "Throat and gullet"],
  ["snaptrap-chewsoft", "The rings' chew while she passes through", [["off", "Full slam sweep"], ["on", "Softer (half the sweep along the tube)"]], "Throat and gullet"],
  ["snaptrap-gul-skin", "The gullet on her body", [["classic", "Classic (her collision capsules)"], ["on", "On her drawn body (as squashed; tighter, shakes more)"]], "Throat and gullet"],
  ["snaptrap-gul-steady", "Gullet wall closing", [["steady", "Steady (no sawtooth as a ring closes)"], ["classic", "Classic (v41.02)"]], "Throat and gullet"],
  ["snaptrap-fun-gulp", "The gulp (funnel)", [["heavy", "Heavy: thick ring, the mouth cinches, slack rebound"], ["classic", "Classic (v40.98)"]], "Throat and gullet"],
  ["snaptrap-fun-arms", "The rim under her arms", [["on", "Gives under her forearms"], ["off", "Classic (v40.99)"]], "Throat and gullet"],
  ["snaptrap-gul-look", "Gullet flesh in section (peristalsis)", [["muscle", "Lit, wet, its muscle layers showing"], ["wet", "Lit, wet, heavy (v40.81)"], ["flat", "Flat (v40.74)"]], "Throat and gullet"],
  ["snaptrap-gulwave", "Gullet waves", [["waves", "Rolling"], ["classic", "Classic"]], "Throat and gullet"],
  ["snaptrap-gulsquash", "Gullet squash", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-gulclamp", "Gullet clamp", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-glide-safe", "Slam to choke: cut, not a glide through the wall", [["on", "On"], ["off", "Off"]], "Camera"],
  ["snaptrap-gulspray-face", "Gullet: a nozzle spits in her face (closeup)", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-gulspray", "Gullet acid spray (wrack)", [["on", "On"], ["off", "Off"]], "Throat and gullet"],
  ["snaptrap-sleeve", "Gullet sleeve (needs Gullet waves: Classic)", [["off", "Off"], ["on", "On"]], "Throat and gullet"],
  ["snaptrap-wave", "Wave shape", [["deep", "Deep"], ["lobes", "Lobes"], ["classic", "Classic"]], "Throat and gullet"],
  ["snaptrap-pulse", "Pulse", [["hit", "Hit"], ["steady", "Steady"]], "Throat and gullet"],
  ["snaptrap-bold-sto", "Stomach", [["bold", "Bold"], ["classic", "Classic"]], "Stomach"],
  ["snaptrap-stosize", "Stomach size", [["big", "Big"], ["classic", "Classic"]], "Stomach"],
  ["snaptrap-stopace", "Stomach pace", [["slow", "Slow"], ["classic", "Classic"]], "Stomach"],
  ["snaptrap-stowave", "Stomach waves", [["waves", "Rolling"], ["classic", "Classic"]], "Stomach"],
  ["snaptrap-evseq", "Everter sequence (new, +20 s, in progress)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-evbeat", "Pool creature beat (new, +17 s)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-end20", "Last act fixes (round 20)", [["on", "On"], ["off", "Off (v40.90)"]], "Stomach"],
  ["snaptrap-sprayers", "Acid sprayers", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-wear20", "Acid wear on her gear (pits, bleach, steam)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-film20", "Her wet film in the stomach: thinner, her own colours, off her eyes and mouth (round 20)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-spew21", "Spew fluid: thick gouts, splash, runnels (round 21)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-spewhead", "Spewer head", [["mix", "Mix (everters + one sphincter overhead)"], ["everter", "Everter"], ["sphincter", "Sphincter"], ["split", "Split mouth"], ["lamprey", "Lamprey"], ["classic", "Classic"]], "Stomach"],
  ["snaptrap-sto19", "Stomach wall fixes (round 19)", [["on", "On"], ["off", "Off (v40.74)"]], "Stomach"],
  ["snaptrap-sto19-bands", "Stomach wall: rolling bands (needs the round 19 wall)", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-sto19-clock", "Stomach wall: sways on the story clock (needs the round 19 wall)", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-sto19-lp", "Stomach wall: its hold on her eases in and out", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-sto19-press", "Stomach wall: it presses on her", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-sto19-ray", "Stomach wall: the clench wraps round her outline (needs the clench row: On)", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-sto19-clench", "Stomach wall: the clench closes from behind (opt-in, in progress)", [["off", "Off"], ["on", "On"]], "Stomach"],
  ["snaptrap-tentstage", "Tentacles: steady rings (round 18)", [["on", "On"], ["off", "Off (v40.36)"]], "Stomach"],
  ["snaptrap-tentcalm", "Tentacles: slow and heavy", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tentlay", "Tentacles: coils stay laid on her", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tenthoop", "Tentacles: loose hoops ease off", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tentease", "Tentacles: guards ease in", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tentev", "Tentacles: never tangle with the everters", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tentclay", "Tentacles: give with the clench", [["on", "On"], ["off", "Off (as before)"]], "Stomach"],
  ["snaptrap-tentbind", "Tentacles: the waist coil as a helix on her hips, below her navel", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-tentwcap", "Tentacles: the waist coil kept at her waist (never up to her chest)", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-tentsurf", "Tentacles: the waist coil thinner near the lens in \"At the surface (her face)\"", [["on", "On"], ["off", "Off"]], "Stomach"],
  ["snaptrap-tentpith", "Tentacles: the severed stump's cut face on the stump, dark wet flesh", [["on", "On"], ["off", "Off (pale)"]], "Stomach"],
  ["snaptrap-evx", "Everters evert further, each in its own lane", [["on", "On"], ["off", "Off (v40.74)"]], "Stomach"],
  ["snaptrap-spwcalm", "Spewers: calmer sway", [["on", "On"], ["off", "Off (v40.35)"]], "Stomach"],
  ["snaptrap-spwlit", "Spewers: lit heads", [["on", "On"], ["off", "Off (v40.35)"]], "Stomach"],
  ["snaptrap-spwlab", "Spewers: the lab's look (material, tone, key light)", [["on", "On"], ["off", "Off (v41.06)"]], "Stomach"],
  ["snaptrap-spwlabm", "Spewers: the lab's motion (weave, bob; no jerks) (needs the lab's look: On)", [["on", "On"], ["off", "Off (v41.06)"]], "Stomach"],
  ["snaptrap-nodots", "Spray drops last half a second (no floating dots)", [["on", "On"], ["off", "Off (v40.41)"]], "Stomach"],
  ["snaptrap-mouthpocket", "Her open mouth: a deep dark pocket (no pale plate behind her teeth)", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-burnlens-own", "Burn shot: the lens keeps only its own frame's state (no fly-in from outside)", [["on", "On"], ["off", "Off"]], "Camera"],
  ["snaptrap-burnmouth", "Burn shot: clenched-teeth grimace, eyes wide", [["on", "On"], ["off", "Off"]], "Her"],
  ["snaptrap-cam19-eat", "Added shot: the acid on her arms (close)", [["on", "On"], ["off", "Off"]], "Camera"],
  ["snaptrap-shots", "Shots", [["story", "Story"], ["classic", "Classic"]], "Camera"],
  ["snaptrap-gutcut", "Gut camera", [["tight", "Tight"], ["longtake", "Long takes"], ["handheld", "Handheld"], ["classic", "Classic"]], "Camera"],
  ["snaptrap-xray", "X-ray shots", [["on", "On"], ["off", "Off"]], "Camera"],
  ["snaptrap-cam19", "Framing fixes (round 19)", [["on", "On"], ["off", "Off (v40.74)"]], "Camera"],
  ["snaptrap-walls", "Wall physics", [["cpu", "CPU"], ["gpu", "GPU"]], "Performance"],
  ["snaptrap-perf-cull", "Skip work the lens cannot see (exact)", [["on", "On"], ["off", "Off (as before)"]], "Performance"],
  ["snaptrap-perf-memo", "Reuse repeated results (exact)", [["on", "On"], ["off", "Off (as before)"]], "Performance"],
  ["snaptrap-perf-sqrt", "Faster square roots (exact)", [["on", "On"], ["off", "Off (as before)"]], "Performance"],
  ["snaptrap-perf-shots", "Cache the shot staging (opt-in, testing)", [["off", "Off"], ["on", "On"]], "Performance"],
  ["snaptrap-snd20", "Sound engine (round 20: cues on the audio clock, voices cut on seek and pause, phone resume)", [["on", "On"], ["off", "Off (v40.90)"]], "Sound"],
  ["snaptrap-snd-lite", "Sound load (needs the round 20 engine)", [["auto", "Auto (light on phones)"], ["on", "Light"], ["off", "Full"]], "Sound"],
  ["snaptrap-fix18", "Regression fixes (fix18: rounds 18-20)", [["on", "On"], ["off", "Off (as before)"]], "Fixes"],
  ["snaptrap-open-skull", "The camp's skull turned to the lens and held longer", [["on", "On"], ["off", "Off (v41.06)"]], "Opening"],
  ["snaptrap-later", "The ending: the flooded chamber stands clear, her lantern and hat sit on the ground, the end card fits", [["on", "On"], ["off", "Off (v41.06)"]], "Ending"],
  ["snaptrap-sto22", "The stomach's wall: ropes rooted in it, the blade keeps its shape, a solid cut edge", [["on", "On"], ["off", "Off (v41.06)"]], "Stomach"],
  ["snaptrap-leadin", "Jumping in time lands on the same picture every time", [["on", "On"], ["off", "Off (v41.06)"]], "Fixes"],
  ["snaptrap-evblade", "The blade knocked from her hand: followed to the wall (0.5 s longer)", [["on", "On"], ["off", "Off (v41.06)"]], "Stomach"],
  ["snaptrap-seekfix", "Same picture after any jump in time", [["on", "On"], ["off", "Off (as before)"]], "Fixes"],
];
const setupGet = (k, opts) => { let v = null; try { v = localStorage.getItem(k); } catch (e) {} return opts.some((o) => o[0] === v) ? v : opts[0][0]; };
const SETUP_NOW = Object.fromEntries(SETUP_LIST.map(([k, , o]) => [k, setupGet(k, o)]));   // what this run was loaded with
if (LOOK.auto) SETUP_NOW["snaptrap-models"] = "ps1";   // (mob20: a slow phone was given the low-poly models, 01_core LOOK)
{ const dlg = document.createElement("div"); dlg.id = "setup"; dlg.className = "panel"; dlg.hidden = true; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-label", "Run setup");
  const st = document.createElement("style"); st.textContent = `
#setup { position: fixed; z-index: 9; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(560px, calc(100% - 32px)); max-height: calc(100% - 48px); overflow: auto; padding: 14px 16px; pointer-events: auto; }
#setup h3 { margin: 0 0 4px; font: 400 16px var(--font-display); letter-spacing: .14em; }
#setup .note { font-size: 11px; opacity: .75; margin: 0 0 10px; }
#setup h4 { margin: 12px 0 4px; font: 400 10px var(--font-display); letter-spacing: .14em; text-transform: uppercase; opacity: .7; border-bottom: 1px dashed var(--paper); padding-bottom: 3px; }
#setup .srow { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 8px; align-items: center; margin: 4px 0; font-size: 12px; }
#setup .srow.chg label::after { content: " \\2022 changed"; color: #ffb04a; font-size: 10px; }
#setup select { width: 100%; font: inherit; }
#setup .srow.dep-off { opacity: .45; }
#setup h4[role=button] { cursor: pointer; user-select: none; padding-top: 6px; }
#setup h4[role=button]::before { content: "\\25BE  "; }
#setup h4.shut::before { content: "\\25B8  "; }
#setup h4.shut::after { content: "  (" attr(data-n) ")"; }
#setup h4.chg::after { content: "  \\2022 changed"; color: #ffb04a; }
#setup.su-low { top: var(--su-top); transform: translate(-50%, 0); max-height: calc(100% - var(--su-top) - 34px); }
#setup .acts { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; margin-top: 14px; position: sticky; bottom: -14px; padding: 8px 0; background: inherit; }
#setup .perf { font-size: 11px; margin: 0 0 8px; padding: 6px 8px; border: 1px dashed var(--paper); }
#setup .perf b { font-weight: 400; color: #ffb04a; }
body.clean #setup .perf { display: none; }
#setup .acts button { font: 400 12px var(--font-display); letter-spacing: .12em; padding: 8px 14px; }`;
  document.head.appendChild(st);
  let html = `<h3>RUN SETUP</h3><p class="note">Settings that need a restart. Pick them all here, then restart once. Changed ones are marked.</p><p class="perf" id="su-perf"></p>`, grp = "";
  // (fix18 r20: each group folds under its header (a button), with its row count; on a small screen they start folded, 85 rows were ~4700 px on a phone)
  SETUP_LIST.forEach(([k, lab, opts, g], i) => { if (g !== grp) { if (grp) html += `</div>`; grp = g; html += `<h4 role="button" tabindex="0" aria-expanded="true" data-n="${SETUP_LIST.filter((r) => r[3] === g).length}">${g}</h4><div class="sgrp">`; }
    html += `<div class="srow" data-k="${k}"><label for="su${i}">${lab}</label><select id="su${i}" data-k="${k}">${opts.map(([v, l], j) => `<option value="${v}">${l}${j === 0 ? " (default)" : ""}</option>`).join("")}</select></div>`; });
  html += `</div><div class="acts"><button type="button" id="su-def">Defaults</button><button type="button" id="su-close">Close</button><button type="button" id="su-go">Apply &amp; restart</button></div>`;
  dlg.innerHTML = html; document.body.appendChild(dlg);
  const small = () => Math.min(innerWidth, innerHeight) < 500;
  const fold = (h, shut) => { h.classList.toggle("shut", shut); h.setAttribute("aria-expanded", String(!shut)); h.nextElementSibling.hidden = shut; };
  dlg.querySelectorAll("h4").forEach((h) => { h.onclick = () => fold(h, !h.classList.contains("shut")); h.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); h.onclick(); } }; });
  // (fix18 r20: on a small screen the dialog starts below the controls' Hide button (17_game b-hideui), which it covered)
  const fitTop = () => { dlg.classList.remove("su-low"); const hb = document.getElementById("b-hideui"); if (dlg.hidden || !hb || !hb.getClientRects().length) return; const H = hb.getBoundingClientRect(), D = dlg.getBoundingClientRect();
    if (H.width && H.bottom > D.top && H.top < D.bottom && H.right > D.left && H.left < D.right) { dlg.style.setProperty("--su-top", Math.round(H.bottom + 6) + "px"); dlg.classList.add("su-low"); } };
  addEventListener("resize", fitTop);
  const sel = () => [...dlg.querySelectorAll("select")];
  const SETUP_DEP = { "snaptrap-sph": ["snaptrap-sph17", "classic"], "snaptrap-sleeve": ["snaptrap-gulwave", "classic"], "snaptrap-sto19-ray": ["snaptrap-sto19-clench", "on"], "snaptrap-spwlabm": ["snaptrap-spwlab", "on"] };   // (fix18 r20: a row that only acts under another row's value: greyed (still clickable) while that value is not picked)
  const mark = () => { sel().forEach((s) => s.parentElement.classList.toggle("chg", s.value !== SETUP_NOW[s.dataset.k]));
    dlg.querySelectorAll("h4").forEach((h) => h.classList.toggle("chg", !!h.nextElementSibling.querySelector(".srow.chg")));
    for (const k in SETUP_DEP) { const r = dlg.querySelector(`.srow[data-k="${k}"]`), p = dlg.querySelector(`select[data-k="${SETUP_DEP[k][0]}"]`); if (r && p) r.classList.toggle("dep-off", p.value !== SETUP_DEP[k][1]); } };
  const open = () => { sel().forEach((s) => { s.value = setupGet(s.dataset.k, SETUP_LIST.find((r) => r[0] === s.dataset.k)[2]); }); mark(); perf(); clearInterval(perfTimer); perfTimer = setInterval(perf, 500); dlg.querySelectorAll("h4").forEach((h) => fold(h, small() && !h.classList.contains("chg"))); dlg.hidden = false; fitTop(); const f = [...dlg.querySelectorAll("select")].find((x) => x.offsetParent) || dlg.querySelector("h4"); if (f) f.focus(); };
  // (perf batch: the frame rate while the film plays, and the quality it is drawn at. Below 20 fps each frame's step is capped (frameBody,
  //  dt <= 0.05 s), so the film runs slower than real time)
  const perf = () => { const e = $("su-perf"); if (!e) return; const f = Q.fps, lv = Q.level + (Q.pref === "auto" ? " (auto)" : "");
    e.innerHTML = f > 0 ? `Playing at <b>${f.toFixed(0)} fps</b> · quality ${lv}${f < 20 ? ` · <b>below 20 fps the film plays in slow motion (${Math.round(f / 20 * 100)}% speed)</b>` : ""}` : `Frame rate: play the film to measure it · quality ${lv}`; };
  let perfTimer = null;
  const close = () => { dlg.hidden = true; clearInterval(perfTimer); perfTimer = null; };
  dlg.addEventListener("change", mark);
  dlg.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") close(); });   // (the game's keys stay out while it is open)
  dlg.addEventListener("pointerdown", (e) => e.stopPropagation());
  $("su-close").onclick = close;
  $("su-def").onclick = () => { sel().forEach((s) => { s.value = SETUP_LIST.find((r) => r[0] === s.dataset.k)[2][0][0]; }); mark(); };
  $("su-go").onclick = () => { try { sel().forEach((s) => localStorage.setItem(s.dataset.k, s.value));
    const m = dlg.querySelector('select[data-k="snaptrap-models"]').value; if (m === "ps1" && SETUP_NOW["snaptrap-models"] !== "ps1") localStorage.setItem("snaptrap-style", "ps1"); } catch (e) {}   // (as the Models button does)
    location.reload(); };
  const mk = (id, txt, after) => { const b = document.createElement("button"); b.type = "button"; b.id = id; b.textContent = txt; b.onclick = (e) => { e.stopPropagation(); open(); }; after.appendChild(b); return b; };
  mk("t-setup", "Setup", document.querySelector("#title .row"));
  mk("c-setup", "NEXT RUN SETUP", $("cont").parentElement);
  window.__st && (window.__st.setup = { open, close, list: SETUP_LIST, now: SETUP_NOW }); }
