# Snapbite: a ~26 s creature-horror short. Working contract

A fast, clean re-imagining of the Snaptrap film (repo root). A night clearing; an explorer (the serval adventurer) with a lantern steps onto a giant
flytrap's petals; a split-jawed tentacle rises behind her; she is grabbed and pulled into the pit; the petals SNAP shut; one continuous cutaway take
down the gullet, through the ring, into the stomach pool; lights out; the clearing again, petals easing open.
Tone: monster-movie horror. Non-sexual always: she is an adventurer in peril; framing favours face, hands, lantern or her whole body small.
No gore, no torn clothes, no lingering on her body.

## Rules
- Read `src/10_engine.js` (helpers `clamp lerp ss ease key spring hash wob srgb`, and `ENG`) and `src/05_time.js` (clock `T`) first. Don't edit them; tell the parent what you need.
- three r128 is global `THREE`. WebGL2 / GLSL ES 3. All files are joined into ONE strict-mode script: put everything in an IIFE that returns your one global.
- PURE FUNCTION OF t: no state between frames, no Math.random (use `hash`), no physics stepping. Seeking to any t gives the same picture.
- No mesh is rewritten on the CPU per frame. Static BufferGeometry + vertex shader. Few draw calls. No allocation in per-frame code.
- Every lit surface uses `ENG.material({vs, fs, uniforms, ...})`: `vs` defines `void vert(out vec3 P,out vec3 N)` in WORLD space (may write varyings vA, vB: vec4);
  `fs` defines `void surf(inout Mat m)` (alb is LINEAR; rough, spec, wet 0..1 = clear wet coat, sss, emi, ao, alpha). It works in the shadow pass too. See `test/engine.js`.
- Three.js colours are linear in the shader: convert hex with `srgb()`; in GLSL `s2l()`.
- Units metres, +y up. The pit is at the origin, ground y = 0, pit mouth radius 1.15. She comes from +z. Her height is ~1.75 with ears.
- Clean motion: anticipation, overshoot, follow-through (lag by distance from the driver); no pops, no jitter, no high-frequency noise.
- Test: `python3 tools/build.py --test test/you.js --only 05,10,<yours> -o $SCRATCH/x.html && node tools/shoot.js $SCRATCH/x.html $SCRATCH/x 640x400 1,2,3` then Read the `_sheet.png`.
  Your test sets `window.SNAP = {ready:1, seek(t){...ENG.render(scene, cam, shadow)}}`. Software GL on 4 shared cores: keep sheets to ≤ 6 frames at 640x400.
- Write only your own files. Don't git commit. Finish well inside your time budget; deliver something good early, then improve it.
