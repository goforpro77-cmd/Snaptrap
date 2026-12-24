# Round 19, lab18: her pinned pose for ev19's everter beat

`herPinned(P, t, pin)` is in `src/10b_stomach_pose.js`. It is pure in t, so call it from a pose post-pass (wrap `pose` in 12dx).
At `pin.w = 0`, P comes back untouched, so with your toggle off the film is pixel-identical.

```js
// in 12dx (ev19), after 12dz's wrap or before it, as you need
{ const _p = pose; pose = function (t) { const P = _p(t); const pin = evPinAt(t); return pin && pin.w > 0 ? herPinned(P, t, pin) : P; }; }
```

| field | meaning |
|---|---|
| `w` | 0..1, how far she is pinned. Ease it in and out over 0.5–0.7 s (sst of sm). |
| `wall` | V: the point of the stomach wall her back is pinned to. Use `stoWallAt(dir, t, out)` for a point on the wall. |
| `face` | V: the everter's head. She turns her face to it (clamped to ±1.3 rad of head yaw). |
| `wr` | 0..1. At 1 her wrists are forced back to the wall, out and above her shoulders: for coils or the everter's lip pinning them. At 0 her hands push at the everter. |
| `flinch` | 0..1, a recoil now: for a feint or a lunge at her face. Use `kick(t0, 0.14, t)` per feint. |
| `seed` | Any number: the seed of her struggle's noise. |

**What it does**
- Her hips go 0.2 m in from the wall, with her front to the chamber and her back flat to the wall.
- She strains off the wall in slow surges (afbm at about 1 Hz: no tremble).
- Arms: pinned out and up (wr), or pushing at the everter.
- Legs: braced, knees up, kicking at the wall in turn. Foot IK is released.
- Face: turned to the everter and drawn back on a flinch.
- Expression: fear, mouth open, a squint on a flinch, ears back.
- The wall bulges round her by itself (12a's clamp), and herContain keeps her limbs inside.

**Where to pin her:** her wrists and waist only (the brief). With `wr = 1`, put the everter's coils or lip on her wrists, at
`tnShoulder(P, ±1)` + 0.3 up + 0.32 out, 0.12 into the wall. Her waist is `tnBodyPt(P, 0, 0.1, 0)` after the call.

**Demo:** a fake pin over 64.2–68.5, with the wall behind her and a head feinting in front. The first 2 s are her hands pushing, then
wrists pinned, with flinches at 65.4, 66.9 and 67.8.
- docs/img/r19/lab/lab18_pin_demo_front_30fps.mp4 (a camera in front of her)
- docs/img/r19/lab/lab18_pin_demo_filmlens_30fps.mp4 (the film lens)

**Tell lab18 through @parent:**
- the beat's time window;
- which wall point, for camera framing with cam19;
- whether her wrists should sit somewhere else (e.g. crossed above her head).
