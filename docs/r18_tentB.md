# Round 18: tentacle B through the wall at 75.95 s (both sizes)

On dev v40.23, tentacle B went through the stomach wall for one step at 75.95 s:

| size | detailed | ps1 |
|-|-|-|
| big | −23 mm | — |
| classic | −32 mm | −40 mm |

**Cause.** At that moment the wall's top (the cardia's lip, about row 5 of 42) is folded deep into the chamber, about 0.26 m from its centre. Tentacle B's middle (sample 118) passes right by it. The tentacle guard (src/12c_tentacles.js, `tnWallClear`) only searches wall cells near the point's own direction from the centre, around row 13. Its quick test therefore said the wall was 0.42 m away and never looked at the fold's triangles. clip_check tests every triangle, and found the fold 16 mm from the tentacle's centre (radius 39 mm).

**Fix (12c only).**
- Each frame, `tnWallPlanes` lists the wall vertices lying closer than 0.55 × the smallest `STO_R` to the centre; there are none in normal flesh.
- In `tnWallClear`, a point within `enough` + 5 cm (+10 cm for triangle size) of one of those vertices skips the quick answer and also tests the triangles round it (`tnDeepNear` / `tnDeepTris`).

## Gates (this build against dev v40.23)

- **clip_check 55–97 s**, both sizes × both models: tentacles 0 steps through the wall and 0 through her. Her body: only the 81.85–81.95 s tail run, which dev has too.
- **Tentacle cost** (median ms per step, 60–80 s, from clip_check):

  | | detailed big | ps1 big | detailed classic | ps1 classic |
  |-|-|-|-|-|
  | dev | 5.6 | 4.1 | 4.8 | 2.9 |
  | after | 4.8 | 4.1 | 3.7 | 3.0 |

  These four runs shared the machine, so the numbers are noisy.
- **still_ab**: identical at 62, 66, 70 and 74 s on both sizes.
  - Changes at 75.95 s: big 5.7%, classic 0.2%.
  - Big at 78 s (22.7%): the foreground tentacle sits slightly differently, because its simulation diverges after 75.95 s.
- **seek_test**: OK on both models.

Clips: `img/r18/tentB/tentB_75.5-76.4_{big,classic}_before_after.mp4` (director camera, detailed model, 30 fps).
