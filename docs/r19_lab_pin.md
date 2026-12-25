# Round 19, lab18: her body against the wall, for ev19's everter beat

`herPinned(P, t, pin)` is in `src/10b_stomach_pose.js`. It is pure in t: call it from a pose post-pass (wrap `pose` in 12dx).
At `pin.w = 0`, P comes back untouched, so with your toggle off the film is pixel-identical.

Also register your drive, so herContain lets her trunk lie back into the wall's give (up to 12 cm) while she is pinned:

```js
herPinAt = evPinAt;   // t -> pin or null, pure in t (only pin.w is read there)
```

```js
{ const _p = pose; pose = function (t) { const P = _p(t), pin = evPinAt(t); return pin && pin.w > 0 ? herPinned(P, t, pin) : P; }; }
```

The user's beat, verbatim: "it slithers so close to her face that she backs against the wall and collapses, then it backs up prepares to
spray her while weaving a bit, then the other everter comes in from a different angle, nearly brushing her face with its mouth while she
looks disgusted, only for the first everter to spew on her, followed by the second, then the sphincter type from above with a positive deluge".

## Parameters

Everything except the points is 0..1. Ease each one in and out (sst of sm, over 0.3–0.7 s); flinch is a kick.

| field | what she does |
|---|---|
| `w` | How far this drives her at all. |
| `wall` | V: the point of the stomach wall her back comes to. Use `stoWallAt(dir, t, out)`. Pick it about 0.8–1.0 m above `poolYAt(t)` (her hip height when standing). As she slumps, she slides down the wall's surface (it is resampled at each height) and never sits lower than 0.3 m over the fluid, so a low wall point leaves her no room to slide. |
| `face` | V: what she reacts to (the near everter's mouth). She faces it, backs from it, and turns away from it in disgust. Move it as the everter moves. |
| `back` | How far she has backed from where she stood to the wall: 1 = her back against it (the default). She shuffles back in five small steps, dipping on each and leaning away, her hands up between her and it. Ramp it 0 → 1 as the everter slithers in (1.5 s reads well). |
| `slump` | Her legs give: she slides down the wall (0.5 m) into a crouch, then a sit, her hands braced down beside her. Her strain fades as she slumps. 0.8 s reads well. |
| `disgust` | Her face turned hard away from `face` (about 60 deg past it), tilted away, eyes squeezed, mouth in a grimace (lips drawn, not agape), ears flat, shoulders hunched up. |
| `hit` | The spray on her: forearms up over her face, head ducked into them, curled forward. Drive it from each gout: up in about 0.1 s, held while it pours, down over 0.3 s. Leave it at 1 under the deluge. |
| `flinch` | A recoil now: the near miss, each gout's first hit. Use `kick(t0, 0.12–0.14, t)`. |
| `wr` | Her wrists forced back to the wall, if a pin is ever wanted (default 0; the user's beat needs none). |
| `seed` | Her struggle's noise. |

These combine: e.g. slump 1 + disgust 1 is her sitting against the wall with her face turned away; slump 1 + hit 1 is her curled
under the spray, sitting.

Her strain comes in slow surges (afbm at about 1 Hz: no tremble). Her foot IK is released. The wall bulges round her by itself
(12a's clamp), and herContain keeps her limbs inside.

## Fixed after qa19's review (edf3ecb)

1. **Her back is on the wall.** Her hips are 0.13 m in from the wall point, she leans back into the wall (her pitch is negative there), and the trunk give is registered via `herPinAt`. The nearest point of her to the wall mesh is now 13 mm: her shoulder.
2. **The slump slides down the wall instead of sinking into the pool.** The wall point is clamped above the fluid, and she slides along the wall's surface.
3. **Under the spray her forearms come in front of her ducked face, elbows forward.** The hint is armIK's hinge, computed from the reach and the elbow direction.

## Demo

A fake drive over 64.0–72.4, at real speed:
- The wall point is 0.9 m above the fluid.
- 64.2–65.8: back.
- 65.9–66.7: slump.
- 66.8–68.0: the first everter backs off, weaving.
- 68.1–69.4: the second one's near miss (disgust, a flinch at 68.55).
- 69.5, 70.6, 71.4 on: hits.

Clips:
- docs/img/r19/lab/lab18_beat_demo_front_30fps.mp4 (a camera in front of her)
- docs/img/r19/lab/lab18_beat_demo_side_30fps.mp4 (from her side)
- docs/img/r19/lab/lab18_beat_demo_filmlens_30fps.mp4 (the film lens)

## Where things are

- Her face: `tnBodyPt(P, 0, 0.72, 0.12)` after the call. Aim the mouths there for a near miss, and offset it 0.1–0.2 m so they nearly brush.
- Her waist: `tnBodyPt(P, 0, 0.1, 0)` after the call.

Tell lab18, through @parent, the beat's time window and wall point, so the rest of her stomach action can lead into it and out of it.
