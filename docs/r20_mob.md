# Round 20: the film on a phone (mob20)

The user: "It also needs to run better on my phone". They watch the film inside the Claude app (an embedded web view) on a phone.

## How it is measured

`tools/phone_perf.js`: a phone profile (touch, 915x412 or 412x915, device pixel ratio 3) with the main thread throttled 4x (CDP), the whole
film played in real time by hand: each frame's step is what the frame before it took, as on the device, so the film's own automatic quality
and the phone mode react as they would. Per second of film it gives frames drawn, mean and worst ms per frame, frames over 50 / 100 ms, the
real time lost to slow motion (the part of a frame beyond the 0.2 s the film's clock can step at once), draw calls and the JS heap; and the
load time. `--prof K` runs the same under the sampling profiler.

The browser is headless swiftshader. Its rasteriser runs in another process, which is not throttled, so the figures are the JS: the
simulations, three.js's CPU side and the GL command stream. That is what binds on a phone (docs/r19_perf.md).

## Baseline (dev v40.90, quality Auto, which drops itself to Low within 2 s on both models)

| | ps1 | detailed |
|-|-|-|
| load, throttled 4x (unthrottled) | 270 s (69 s) | 281 s (67 s) |
| whole film, mean ms per frame | 40.8 (22 fps) | 76.9 (13 fps) |
| worst second | 164 ms | 268 ms |
| frames over 100 ms | 129 | 448 |
| JS heap, peak | 102 MB | 120 MB |

Mean ms per frame by stretch of film:

| film (s) | where | ps1 | detailed |
|-|-|-|-|
| 0-10 | jungle | 21.9 | 38.5 |
| 10-20 | feelers, gulp | 34.4 | 48.2 |
| 20-30 | throat, gullet | 71.8 | 147.5 |
| 30-40 | gullet | 66.0 | 124.0 |
| 40-50 | gullet | 70.2 | 136.2 |
| 50-60 | cardia, drop | 78.1 | 195.6 |
| 60-70 | stomach | 51.6 | 86.0 |
| 70-80 | stomach | 49.3 | 82.8 |
| 80-110 | pool creature, everters | 35.8-45.0 | 65.9-67.1 |
| 110-120 | clench | 69.1 | 126.8 |
| 120-130 | the end of her | 49.2 | 91.8 |
| 130-141 | aftermath, card | 18.6 | 31.2 (one 6.4 s frame at 140 s) |

## The toggle

`snaptrap-phone`: `auto` (default: on for a touch device with a small screen) | `on` | `off`. Off is the film as it was, pixel for pixel.
It has a row in Run setup ("Phone mode").

## Batch 1: load time

Where the 69 s went (ps1): 52 s in `fleshTex`, and nearly all of that in four gut textures whose veins are stroked under a canvas blur
filter and a shadow blur (`stomachVein` 18 s, `stomachTex2` 10 s, `throatTex` 3.5 s, `gutVeinMask` 2.2 s). Each stroke cost a filter pass
over the whole canvas, and the tiling draws every vein five times, four of them shifted a whole canvas away.

1. **For everyone, pixel-identical:** a tiled copy of a vein that lies wholly off the canvas (64 px to spare; the blurs reach 6 px) is not
   stroked. It painted nothing. The four textures come out the same to the last bit (checked by reading them back), in 11 s instead of 34 s.
2. **Phone mode:** each stroke is also clipped to its own box, so its filter pass covers that box only: 11 s to 0.6 s. A few dozen pixels in
   half a million differ by 1/255 (the filter's rounding), which is why this part is not on when phone mode is off.

| load (unthrottled, this container) | dev | phone off | phone on |
|-|-|-|-|
| ps1 | 69 s | about 46 s | 18 s |
| detailed | 67 s | about 44 s | 37 s |

On detailed the rest is not JS: the page's script takes 6.7 s and its first frame 5.5 s; the other 24 s is the main thread waiting on the
software GPU between the first frames (shader compiles and the first draws), which a phone's GPU does not cost in the same way.

Gates: seek_test OK on both models; still_ab dev against this build with phone off: 0.000% at 22, 30, 46, 55, 60, 72, 80, 90, 100, 110, 118
and 125 s on both models (ps1's jungle stills at 5, 12, 18 and 135 s differ by 0.008-1.3%, and by as much between two copies of dev: the
harness's VHS overlay). No simulation code changed, so clip_check is as dev.
