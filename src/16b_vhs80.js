/* ---------- VHS '80s: the practical-FX creature-feature pass (style "vhs80"; every other style is untouched) ----------
   applyStyle (15_post.js) calls vhs80Style(on) when the style changes; frameBody (17_game.js) calls vhs80Frame(t, real) right after applySky.
     gels:   two extra directional lights (no shadows), invisible -- so not even compiled in -- under any other style. In the jungle acts a
             magenta rim from behind her (camera-relative) and a low teal kicker from the other side, the key pushed amber; inside the
             plant a magenta / teal split across her and the walls. Point lights do not reach her skinned meshes in the gut, so her fill
             there is the hemisphere light (applySky's flesh ambient, tinted here) plus these directional gels.
     slime:  fleshU.uSlime (07_maw.js) turns on a wet coat on every flesh material (gels caught at grazing angles, mucus sheets, glints),
             the flesh materials' own Phong highlights get tighter and brighter, and the *80 strand sets (12b_strands.js) are drawn.
     tape:   the post side is style 11 in 15_post.js; here only its slow tracking event (trackU / trackY, off with reduceMotion) and the
             "PLAY >" OSD for the first 2 s.
     score:  17_game.js passes AU.update a `score` level (0 under other styles); the synth bed lives in 03_audio.js. */
const V80 = { on: false, saved: null };
const gelRim = new THREE.DirectionalLight(0xff2a9a, 0), gelKick = new THREE.DirectionalLight(0x18d0c8, 0);
gelRim.visible = gelKick.visible = false; scene.add(gelRim, gelRim.target, gelKick, gelKick.target);
const GEL = { mag: new THREE.Color(0xff2a9a), teal: new THREE.Color(0x18d0c8), amber: new THREE.Color(0xffa040), violet: new THREE.Color(0x6a4ac8), deepTeal: new THREE.Color(0x0e5a5e),
  gutSky: new THREE.Color(0xff86b8), gutGround: new THREE.Color(0x1a7078), gutL: new THREE.Color(0xff3a8c), gutL2: new THREE.Color(0x50e0b8) };
/* (r12: inside the gut the teal kicker is off (it was 1.0; even 0.12 still blinked): its tight glints on the lining's bumpy scales blinked on and off frame to frame as
   the walls worked, a cyan patch on single frames (29.3, 31.6-36.6, 39.3, 48.7). Broader highlights caught more of them, not fewer. The teal in there is the hemisphere's ground fill) */
/* (open20: the throat's funnel has a third of its wet highlight. Under the pit's own lights, a metre off, whole facets of it burned out to white
   sheets while she hung in it (15.6-18.8 s; half the frame at 18.7), and on PS1 its broad sheen washed the mouth out to pale pink) */
function v80SlimeMats() {
  const f = pitGroup.userData.funnel;
  return [[gutMat, GUL_GLINT_SOFT ? 0x1a1010 : 0x6a4652, 150], [stomachMat, 0x6a4652, 160], [f && f.material, OPEN20 ? 0x0a0708 : 0x5a3a46, 120], [lipMat, 0x7a5060, 130], [gumMat, 0x7a5060, 140], [petalInMat, 0x5a4048, 110],
    [toothMat, 0x9a9490, 120], [toothSkinMat, 0x9a9490, 120], [cystMat, 0x9a8a80, 150], [feelerMat, 0x7a5060, 140]].filter((e) => e[0]);
}
function vhs80Style(on) {
  if (!V80.saved) V80.saved = { mats: v80SlimeMats().map(([m]) => [m, m.specular.clone(), m.shininess]), gutL: gutLight.color.clone(), gutL2: gutLight2.color.clone() };
  V80.on = on;
  gelRim.visible = gelKick.visible = on;
  fleshU.uSlime.value = on ? (LOOK.ps1 ? 0.75 : 1) : 0;
  for (const [m, spec, sh] of V80.saved.mats) {
    if (!on) { m.specular.copy(spec); m.shininess = sh; continue; }
    const e = v80SlimeMats().find((x) => x[0] === m);
    m.specular.set(e[1]); m.shininess = e[2];
    if (LOOK.ps1 && !m.userData.noPs1) { m.specular.multiplyScalar(0.55); m.shininess = Math.min(m.shininess, 24); }   // the console's broad sheen, just wetter
  }
  gutLight.color.copy(on ? GEL.gutL : V80.saved.gutL); gutLight2.color.copy(on ? GEL.gutL2 : V80.saved.gutL2);
  if (!on) { $("osd").hidden = true; post.uniforms.trackU.value = 0; post.uniforms.tearU.value = 0; WEARU.uSweat.value.w = 0; }
}
const _gc = new V(), _gd = new V(), _gr = new V();
/* [scene time, strength, seconds]: the tape tears where it is worst (the bite, the gulp, the slip, the slam (as the picture comes back), the choke,
   the fall, the stab, the clench, going under) */
const V80_TEARS = [[T_BITEHIT, 0.55, 0.3], [T_SNAP + 0.05, 0.8, 0.4], [T_GULP, 0.6, 0.35], [T_SLIP, 0.45, 0.3], [T_SLAM + 0.04, 1, 0.45], [T_CHOKE, 0.5, 0.3], [T_UNCHOKE, 0.4, 0.25],
  [T_FALL, 0.7, 0.35], [T_STAB, 0.8, 0.35], [T_CLENCH, 0.5, 0.4], [T_STILL, 0.7, 0.5]].filter((e) => !HERBOLD || e[0] < T_IN).concat(!HERBOLD ? [] :
  // (round 16, b16h "bold": inside the gut the tape only tears on the big beats, a shade lighter (the gulp, the slam, the fall, the stab, going under);
  //  the slip / choke / unchoke / clench tears are gone: nine tears in 50 s read as noise, not as hits)
  [[T_GULP, 0.5, 0.32], [T_SLAM + 0.04, 0.85, 0.42], [T_FALL, 0.55, 0.32], [T_STAB, 0.6, 0.32], [T_STILL, 0.55, 0.45]]).filter((e) => !(EXIT_X > 0 && e[0] === T_FALL));
// (sph18, "Grip: slam": she slides out of the cardia slowly and hangs; the drop after it has no tear (it read as a glitch frame))
/* (round 16, b16h "bold": inside the gut the tracking band no longer crawls up every 9.7 s of wall-clock time (a tic, and not seek-safe); it
   rides three beats of scene time instead, after the slam, the fall and the clench) */
const V80_TRACK_GUT = [T_SLAM + 0.25, T_FALL + 0.35, T_CLENCH + 0.2];
function vhs80Frame(t, real) {
  if (!V80.on) return;
  const inside = escapeAt === null ? sm(T_SNAP + 0.1, T_IN, t) * (1 - sm(T_AFTER - 0.4, T_AFTER, t)) : 0, out = 1 - inside;
  // the gels follow the lens round her: d = the way the camera looks at her (flat), r = camera right
  R.spine.getWorldPosition(_gc);
  _gd.copy(_gc).sub(cam.position).setY(0); if (_gd.lengthSq() < 1e-6) _gd.set(1, 0, 0); _gd.normalize(); _gr.set(-_gd.z, 0, _gd.x);
  // jungle: rim from behind and up on camera right (magenta), kicker low from behind on camera left (teal); gut: the split across her
  gelRim.position.copy(_gc).addScaledVector(_gd, lerp(4, -1.2, inside)).addScaledVector(_gr, lerp(2.2, 3.2, inside)).add(new V(0, lerp(1.3, 1.8, inside), 0));
  gelKick.position.copy(_gc).addScaledVector(_gd, lerp(3, -1.2, inside)).addScaledVector(_gr, lerp(-3, -3.2, inside)).add(new V(0, lerp(0.5, -0.4, inside), 0));
  gelRim.target.position.copy(_gc); gelKick.target.position.copy(_gc); gelRim.target.updateMatrixWorld(); gelKick.target.updateMatrixWorld();
  const after = escapeAt === null ? sm(T_AFTER, T_AFTER + 1, t) : 0;   // the aftermath and the card: the gels dim to a glow
  gelRim.intensity = (1.3 * out + 0.7 * inside) * (1 - 0.5 * after); gelKick.intensity = 0.8 * out * (1 - 0.5 * after);
  // (open20: "Trip" looks up at her from the ground as she pitches at the lens, her front in her own shadow: the teal kicker was all that lit her fur
  //  and face, and teal on gold is green (11.1-11.3). For that shot it is a warm bounce off the earth instead, from the lens's side and below. Both ends are cuts: no ramp is seen)
  if (OPEN20 && escapeAt === null && t >= T_TRIP - 0.02 && t < T_SLASH - 0.35) { gelKick.color.setHex(0xffb48a); gelKick.intensity = 0.8; gelKick.position.copy(_gc).addScaledVector(_gd, -3).addScaledVector(_gr, -1).add(new V(0, -0.5, 0)); } else if (OPEN20) gelKick.color.copy(GEL.teal);
  // the key goes amber, the sky's fill violet over a teal ground; in the plant the flesh ambient leans magenta over teal
  if (S.sky === "dusk") moon.color.lerp(GEL.amber, 0.55 * out);
  hemi.color.lerp(GEL.violet, 0.45 * out); hemi.groundColor.lerp(GEL.deepTeal, 0.55 * out); hemi.intensity *= 1 - 0.25 * out;
  if (inside > 0.01) { hemi.color.lerp(GEL.gutSky, 0.35 * inside); hemi.groundColor.lerp(GEL.gutGround, 0.7 * inside); }
  // her sweat: a sheen on fur and face that builds with the fear (and the wet of the gut), tinted toward the gels
  WEARU.uSweat.value.set(1, 0.78, 0.9, (LOOK.ps1 ? 0.22 : 0.3) * clamp(0.15 * sm(T_TWITCH, T_BURST, t) + 0.45 * (escapeAt === null ? sm(T_BURST, T_SNAP, t) : sm(T_BURST, T_SNAP, Math.min(t, escapeAt)) * (1 - sm(escapeAt, escapeAt + 3, t))) + 0.3 * (FACE.tear || 0) + 0.25 * inside, 0, 1));
  // tape: now and then (about every 9.7 s, 0.9 s long) a tracking band crawls up the bottom of the frame. Off with reduced motion.
  let ph = real % 9.7, ev = reduceMotion || ph > 0.9 ? 0 : Math.sin(Math.PI * ph / 0.9);
  if (HERBOLD && inside > 0.5) { ev = 0; ph = 0; if (!reduceMotion) for (const t0 of V80_TRACK_GUT) { const u = t - t0; if (u > 0 && u < 0.9) { ph = u; ev = Math.sin(Math.PI * u / 0.9); } } }
  post.uniforms.trackU.value = ev; post.uniforms.trackY.value = 0.035 + 0.06 * ph / 0.9; post.uniforms.vhsMo.value = reduceMotion ? 0 : 1;
  // tracking tears and dropouts on the worst moments (scene time, so a seek shows the same frame): a short tear as each hit lands
  { let te = 0, ty = 0.5; if (!reduceMotion && escapeAt === null) for (let i = 0; i < V80_TEARS.length; i++) { const [t0, amp, len] = V80_TEARS[i], u = (t - t0) / len; if (u > 0 && u < 1) { const e = amp * Math.sin(Math.PI * Math.sqrt(u)) * (0.75 + 0.25 * Math.sin(t * 61 + i)); if (e > te) { te = e; ty = 0.22 + 0.56 * hash(i, 611) + 0.08 * u; } } }
    post.uniforms.tearU.value = te; post.uniforms.tearY.value = ty; }
  // the deck's OSD for the first two seconds of the tape
  $("osd").hidden = !(t < 2 && $("title").classList.contains("hide"));
}
