# fix18 16: whole-film sweep for things floating in mid-air

How the sweep ran: one continuous pass over the whole film (the film lens). Every screen-sized point system was sampled every 1/30 s, and every small instanced mesh every 0.1 s. Each sample counted the points on screen and how many had moved less than 2 mm since the last sample.

| what | where (s) | on screen | moving? | verdict |
|---|---|---|---|---|
| spores (09, white 1 px) | 0.1-13.6 | up to 150 | drifting | floating dots: hidden under fix18 |
| fireflies (06, pale lime 3 px) | 0.1-9.0, 89.6-92.1 | up to 19 | drifting | floating dots, lime: hidden under fix18 |
| sap drips (06, white 2 px) | 9.0-18.7 | up to 66 | all falling (0 % still) | kept: they fall |
| debris grains (09 dust) | 9.0-18.2 | up to 82 | on arcs, then lie in the dirt (up to 61 % still = on the ground) | kept; grains behind the lip hidden (batch 14) |
| stars (06) | 0.1-18.8, 88.4-89.9 | up to 20 | still | in the sky only: kept, flagged for review |
| tentacle sap (12c) | 60.4-61.2 | up to 16 | moving | kept (12c is another session's file) |
| stomach drops (lathe, 14 instances) | 56.6-83.6 | up to 8 | 10 % still (resting on surfaces) | kept |
| ash, bubbles, gut mist/smoke | - | never on screen in the film lens | - | - |
