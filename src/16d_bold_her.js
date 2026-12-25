/* ---------- round 16 (session "b16h"): her readability and the 80s grade inside the gut (19-70 s) ----------
   Toggle HERBOLD (08_character.js; localStorage `snaptrap-bold-her` = "bold" (default) | "classic" = v38.2 exactly; page button "Her: bold",
   made here beside "Cut"; a reload). What "bold" does, all pure in scene time (seek-safe):
     her rim    a cold steel-blue back light on her edges (view-space, from behind her, up and to frame left: steady, never swings), lit by
                her own albedo plus a little on the wet edge, so she separates from the red walls; dimmed a third in the dark beats.
     her fill   her lamp's warm bounce off the lining onto her front, albedo-lit: the khaki and tan read as themselves, not brown.
     the coat   saliva / mucus sticking to all of her alike (sheets long in her height that slide slowly down, a milky lift, a broad film lobe
                and beaded glints at fixed spots), from the lip (T_SNAP) building through the gullet into the stomach; wet cloth darkens less.
     the grade  15_post herGrade: the cold hues lifted and kept clean, the reds' mids pressed deeper (shape, not red noise), blue-black
                shadow floor, a warm bloom on the glints.
     the tape   16b: inside the gut the tape tears only on the big beats (gulp, slam, fall, stab, going under), lighter; the tracking band
                rides three beats of scene time instead of a 9.7 s wall-clock tic.
     her face   11c herFaceBold: fear and effort pushed 1.35x from rest so they read at normal framing.
   Her materials only (wearShader: every skinned mesh of hers on both model sets); the walls are untouched. */
const HB = { rim: new THREE.Color(0x3a7cff), fill: new THREE.Color(0xffdcc0), wet: new THREE.Color(0xffdcd2) };
/* fix18 r20 (qa20 #18): the gullet's face shots came out darker than v40.90 (the lens 9-11 cm further from her face, since open20's
   inserted seconds put the gullet's own motion at another phase in them, and the softer glint): a soft fill on her alone in those shots, eased
   with the cut's glide (14_camera shotBase: SPW_SHOT.nx / u); the extra fill, as a multiple of her own */
const F18_FILL = { "The choke (her face)": 0.5, "Forced through (her face)": 5.0 };
function herBoldFrame(t) {
  if (!HERBOLD) return;
  const esc = escapeAt !== null, ps1 = LOOK.ps1 ? 1 : 0;
  const k = esc ? 0 : sm(T_IN - 0.25, T_GULP, t) * (1 - sm(T_AFTER - 0.4, T_AFTER, t));
  const dark = GUTLOOK_ON ? glDark(t) * GLM.dark : 0, end = sm(T_STILL, T_BLACK, t);
  const rim = (ps1 ? 1.2 : 2.0) * k * (1 - 0.3 * sm(T_FALL, T_SPLASH, t)) * (1 - 0.35 * dark) * (1 - 0.5 * end);
  HERU.uHerRim.value.set(HB.rim.r * rim, HB.rim.g * rim, HB.rim.b * rim, ps1 ? 2.2 : 2.8);
  HERU.uHerFill.value.copy(HB.fill).multiplyScalar(0.12 * k * (1 - 0.6 * dark) * (1 - 0.5 * end));
  if (FIX18) { const f = (n) => F18_FILL[n] || 0, w = f(SPW_SHOT.name) * (1 - SPW_SHOT.u) + (SPW_SHOT.nx ? f(SPW_SHOT.nx) * SPW_SHOT.u : 0); if (w > 0) HERU.uHerFill.value.multiplyScalar(1 + w); }   // (fix18 r20, qa20 #18: see F18_FILL)
  const wet = esc ? 0 : clamp(0.3 * sm(T_SNAP - 0.5, T_IN, t) + 0.35 * sm(T_GULP, T_FALL, t) + 0.35 * sm(T_FALL, T_SPLASH + 1.5, t), 0, 1) * (1 - sm(T_AFTER - 0.4, T_AFTER, t));
  // (sph18, "Grip: slam": she comes out of the cardia coated: soaked from the hope beat on, the film and the glints up half again through the slide)
  const exW = EXIT_X > 0 && !esc ? sm(T_EXIT - 0.2, T_SLIDE + 0.6, t) * (1 - sm(T_SPLASH + 1.0, T_SPLASH + 2.5, t)) : 0, wetX = Math.max(wet, exW), gl = 1 + 0.5 * exW;
  HERU.uHerWet.value.set(wetX, 0.05 * t, gl * (ps1 ? 0.6 : 1.0) * (1 - 0.6 * dark), gl * (ps1 ? 0.8 : 1.4));
  HERU.uHerWetC.value.copy(HB.wet).multiplyScalar(lerp(0.6, 1, k) * (1 - 0.6 * end));
  post.uniforms.herG.value.set(k, 0.8, 0.5, 1);
  if (FILM20) film20Frame(t);   // (round 20, wear20 11d: in the stomach the film is a third as strong, in her own colours, off her face's features)
}
{ const b = document.createElement("button"); b.id = "b-boldher"; b.textContent = "Her: " + (HERBOLD ? "bold" : "classic");
  b.title = "Round 16: her inside the gut (19-70 s): bold (default: a cold rim / back light and her lamp's bounce so she reads off the red, saliva and mucus sticking to her and building as she goes deeper, an 80s grade, the tape tearing only on the big beats, her fear and effort played bigger) or classic (v38.2). Reloads the page.";
  b.onclick = () => { try { localStorage.setItem("snaptrap-bold-her", HERBOLD ? "classic" : "bold"); } catch (e) {} location.reload(); };
  const at = $("b-gutcut"); if (at) at.after(" ", b); }
