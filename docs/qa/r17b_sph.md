# Round 17b (session "sph17"): purse-string sphincters, spikes and jitter

Base: dev head 259de0a (v39.6), merged into `claude/r17-sph`. "Grip: new" is the purse-string; "Grip: classic" is round 8's bulbs,
pixel-identical to v39.6 (still_ab at 15.70 15.72 20.6 21.5 22.4 25.1 46.6 47.5 50.0 51.0: 0.000 % of pixels differ).

## What changed (see docs/ARCHITECTURE.md, Round 17, "Round 17b")
- Throat exit 24.9-25.35: the rim RELEASES her (one round opening per row round her widest band instead of her outline bearing by
  bearing): no shards across her as it passes her feet; the pleats fade out toward the centre and never cross between the halves, so the
  closing purse is a soft round dark pucker (no starburst); the throat's additive glow disc fades while she drops clear (no orange blob).
- Jitter at the source: one profile height round the ring, a fixed disc count, a soft max for the let-out, the band falling off past her
  hull's edge, guard steps capped at 3 cm and at 1.35 x the wall (1 x while released), the centre at most half the wall off-axis.
- Pleat-aware crease: `tools/wave_check.js` redraws each rim with its pleats at 0 every frame (`window.__sph.psRedo`) and measures it
  again; 'thrA' / 'carA' is the ACCIDENTAL crease.

## Numbers (detailed, 60 Hz steps, directed camera; acc = largest vertex acceleration per frame, m/s2)
| window | classic acc p99 / max | new acc p99 / max |
|---|---|---|
| throat 20.15-25.5 | 729 / 1301 | **563 / 1065** |
| throat exit 25.04-25.24 | 762 / 762 | **587 / 587** |
| cardia 42.9-51.2 | 1029 / 1485 | 1295 / 1501 |
| cardia entry 43.9-44.6 | 508 / 508 | 1173 / 1173 |
| cardia chew 46.25-49.5 | 1150 / 1436 | 1488 / 1501 |
| cardia drop 50.55-51.2 | 1485 / 1485 | **1185 / 1185** |
| cardia drop 50.8-51.2 | 1485 / 1485 | **1185 / 1185** |

Crease (per-frame largest dihedral, deg, median over frames; classic has no pleats, so all of it is accidental):
| | classic | new as drawn | new ACCIDENTAL (pleats at 0) |
|---|---|---|---|
| throat 20.15-25.5 | 162.4 | 81.0 | 77.5 |
| cardia 42.9-51.2 | 176.9 | 63.4 | 57.6 |

Contact (contact_check, "as drawn"): throat nearest 11 mm, median sector 22 mm, wrap 100 %, deepest -9.3 mm;
cardia nearest 3 mm, median 22 mm, wrap 94 % (bites 99 %), deepest -75.2 mm (classic: 8 / 8 mm, wrap 74 %, deepest -84.7).

## Gates
- seek_test detailed + PS1: OK. clip_check: detailed 1 step (stomach 58.7, not the sphincters; tentacles 0), PS1 0.
- gut_check: detailed everything inside; PS1 one flotsam torus 40 mm at 66.36 (stomach flotsam, not the sphincters).
- cam_lens directed: 1 flagged (66.20, same as v39.6). --follow: 18 flagged vs v39.6 22 (the four lens-through-mesh frames at
  25.08-25.15 are gone).
- flash_check (detailed, cine): 40 rspikes + 1 flicker (15.69) vs v39.6 42 rspikes; the throat's 25.15 spike is gone. 14.5-17 stills
  are pixel-identical to v39.6, and a rerun of 14.5-17 shows no flicker: run-to-run noise.
- xray_live_check detailed + PS1: no errors. Console on both sets, both modes: no shader / page errors (GPU ReadPixels perf notes only).
- perf (cpu_profile 45.5-48.5, stepTo ms/frame, one at a time): detailed v39.6 41.3 / 42.0 / 43.0, new 44.7 / 42.6 (about +4 %);
  PS1 29.8 vs 32.0 (+7 %).

## Open
- Cardia jitter is above classic overall (p99 1295 vs 1029): the entry 43.9-44.6 (lip rows 4-10 cm off her as her feet bob through the
  plane) and the chew 46.25-49.5 (the guard pushing the rim off her whipping tail, 47.55-47.60, and her feet 48.9 / 49.2). Leaving her
  tail out of the guard brings p99 to ~1180 but puts the rim 33-37 mm into her tail on the bites (classic never touches her), so the
  tail stays guarded. The cardia drop 50.55-51.2 is below classic.
- Throat 24.93-25.10: with the rim open round her, a cold blue-lavender band of the lining below the ring shows between her and the
  rim (it is there in classic too, under the shut rim). Not the sphincter mesh (hiding the rim leaves it); for the gullet/camera owners.
- Accidental crease p95 still reaches 180 deg at the throat on some frames (a lip-row fold 15-22 cm off her, 20.98-24.5).
