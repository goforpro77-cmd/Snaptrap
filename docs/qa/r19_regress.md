# r19 regression sweep (fix18)

## v40.74 (dev 0329ef5)

- seek_test: ps1 OK, detailed OK.
- clip_check 19-92: 0 bad steps (funnel worst 4.9 mm, gullet 1.5 mm, stomach 0.0 mm; tentacles through her 0, through the wall 0).
- Cut-pop sweep (continuous, 1/60 s, 82 cuts): no pops. The only flag, 11.95, is fast action (her fall, the dust burst) across the cut.
- Floating-dot sweep (continuous, 1/30 s, every point system): no spores or fireflies; the drips fall; debris grains fly on arcs and then lie in the dirt; the stars are in the sky; the tentacle sap (12c) moves (now at 64.9-65.7 s).
- Shader probe and settings (tools/r19_regress.js): 74 variants (both models, every localStorage toggle at its other values, the panel prefs, the styles and the palettes), each drawn at 18 times. 0 page errors, 0 shader or WebGL errors, 0 GL errors. One flag: `snaptrap-bold-gulp=classic` is all black at 88 s, the same as baseline v40.35 (the classic gulp's fade to black): not a regression.

| variant | result |
|---|---|
| bold-gul=classic | ok |
| bold-gulp=classic | FLAG {"blank": [[88, 0, 0]]} |
| bold-her=classic | ok |
| bold-sto=classic | ok |
| cardialens=off | ok |
| cardiashot=off | ok |
| default | ok |
| face=classic | ok |
| fix18=off | ok |
| gulclamp=off | ok |
| gulspray=off | ok |
| gulsquash=off | ok |
| gulwave=classic | ok |
| gutcut=classic | ok |
| gutcut=handheld | ok |
| gutcut=longtake | ok |
| gutlook=biolum | ok |
| gutlook=classic | ok |
| gutlook=gel | ok |
| gutlook=lamp | ok |
| gutsound=off | ok |
| models=detailed | ok |
| nodots=off | ok |
| palette=amber | ok |
| palette=blood | ok |
| palette=cyan | ok |
| palette=green | ok |
| palette=mac | ok |
| prefs {"clutter":"full"} | ok |
| prefs {"diff":"hard"} | ok |
| prefs {"impact":false} | ok |
| prefs {"lbx":false} | ok |
| prefs {"sky":"ash"} | ok |
| prefs {"sky":"dusk"} | ok |
| prefs {"sky":"overcast"} | ok |
| prefs {"sky":"storm"} | ok |
| prefs {"staging":"classic"} | ok |
| pulse=steady | ok |
| quality=high | ok |
| quality=low | ok |
| shots=classic | ok |
| sleeve=on | ok |
| spewhead=classic | ok |
| spewhead=everter | ok |
| spewhead=lamprey | ok |
| spewhead=sphincter | ok |
| spewhead=split | ok |
| sph17=new | ok |
| sph=classic | ok |
| sprayers=off | ok |
| spwcalm=off | ok |
| spwlit=off | ok |
| stopace=classic | ok |
| stosize=classic | ok |
| stowave=classic | ok |
| style=blueprint | ok |
| style=color | ok |
| style=comic | ok |
| style=crt | ok |
| style=gameboy | ok |
| style=noir | ok |
| style=obra | ok |
| style=ps1 | ok |
| style=riso | ok |
| style=thermal | ok |
| style=vhs | ok |
| tentcalm=off | ok |
| tentstage=off | ok |
| title=classic | ok |
| vines=classic | ok |
| walls=gpu | ok |
| wave=classic | ok |
| wave=lobes | ok |
| xray=off | ok |

### Cut sweep table (cut, mean |diff| f0->f1, f1->f2, f2->f3)

```
2.4         6.7    4.4    4.1
4.5        15.3   12.4   13.3
5.7        39.7    4.1    4.3
6.75       36.3    3.5    3.2
7.55       42.3    5.0    6.2
8.25        9.2    5.9    6.2
9          50.8   14.8   18.1
9.14       41.6   16.2   18.8
9.78       53.2    6.0    9.2
10.25      47.4    5.8   19.3
10.88      55.5   11.1   13.5
11.95      14.0   41.6   19.2
12.75      41.2   16.5   17.2
13.3       36.9   27.1   26.3
14.06      43.3   10.8   16.4
15.57      42.4   36.4   21.4
16.58      36.7   21.8   20.1
17.35      32.4   18.1   16.1
17.79      51.0   10.1    9.9
18.2       43.1    9.0    9.6
21.23      17.9   18.0   10.4
21.83      29.7   12.5    7.5
23.33      19.5    4.3    4.0
24.83      29.2    6.3    5.5
25.23      25.5    8.5    6.7
25.65       4.3   10.2    4.5
26.25       5.3   15.7    2.7
28.54      23.1    4.6    4.6
29.14      18.1    3.1    3.3
30.28      24.1    3.7    4.0
31.15       3.7   21.7    4.1
32.08      16.0    3.6    5.4
32.5       21.5    3.3    3.0
35.75      18.1    4.1    4.0
36.25      13.9    3.4    3.3
38.44      17.9    7.0    6.9
39.04      19.7    3.6    3.9
42.4       23.9    3.4    3.6
43.5       14.7    3.1    3.8
44.2       13.8    5.7    5.0
44.8       20.3    3.5    3.6
46.58      26.2   13.0    8.2
47.55      24.1    4.1    3.9
50.1       23.2    5.2    4.5
50.7       15.4    5.8    5.5
51.23      14.8    8.1    6.5
52.23      24.4    8.9    8.3
53.4       25.8    2.3    3.2
55.6       26.6    5.2    5.6
57.35      23.9    3.5    4.0
58.22      28.3    5.4    4.1
59.05       6.1   27.3    3.4
59.65       4.6   27.3    4.0
60.35      28.7    2.2    2.1
61.35      30.1   10.4    9.2
62         32.6    7.2    7.2
62.5       18.3    5.2    5.6
63.49      20.7    4.7    4.6
64.09      23.5    3.8    3.0
64.825     21.4    8.6    8.7
65.1829    20.7    7.5    4.9
66.7       17.4    3.3    3.0
67.9       20.5    3.7    3.4
69.45      28.6    3.0    3.2
70.3       30.4    2.2    2.4
71.2       23.2    1.8    1.8
71.8       25.0    2.4    2.8
73.05      25.4    2.4    2.1
73.55      15.6    4.9    2.8
74.98      21.0    4.9    4.4
76.73      26.6    3.2    9.5
77.4667     6.1    4.1    4.4
77.9167     5.6    5.2    5.1
79.6967    32.9   10.5   12.9
80.8357    40.2    7.2    7.7
82.4357    33.5    6.3   10.2
83.3467    43.0   13.4    7.1
84.6967    25.0   10.0    7.5
86.1967    23.5    3.4    2.3
88.65       4.4   20.8    2.3
92.85       9.5   31.1    2.5
94.45       5.1   31.5    2.6
```
