/* ---------- layout of the clearing ---------- */
const PIT = new V(0, 0, -2), RIM = 1.6;
const away = new V(0.5, 0, 0.86).normalize();
const awayYaw = Math.atan2(away.x, away.z);
const plantYaw = awayYaw + Math.PI;
const side = new V(away.z, 0, -away.x);
const herAz = Math.atan2(away.z, away.x);
const W1 = PIT.clone().addScaledVector(away, 3.9);
const W0 = W1.clone().add(new V(4.9, 0, 1.2));
const walkYaw = Math.atan2(W1.x - W0.x, W1.z - W0.z);
const GEAR = W1.clone().addScaledVector(side, 1.25).addScaledVector(away, -0.2);
const G1 = GEAR.clone().addScaledVector(side, -0.55).addScaledVector(away, 0.25);   // where she crouches by the pack
const gearYaw = Math.atan2(GEAR.x - G1.x, GEAR.z - G1.z);
const K = PIT.clone().addScaledVector(away, RIM + 2.05);                            // kneels here, just past the petal tips
const KB = K.clone().addScaledVector(away, 0.55);                                   // thrown back to here
const LOG = PIT.clone().addScaledVector(away, 5.0);
const S2 = PIT.clone().addScaledVector(away, 6.1);                                  // trip
const F = S2.clone().addScaledVector(away, 0.35);                                   // prone
const D = PIT.clone().addScaledVector(away, 2.3);
const H1 = PIT.clone().addScaledVector(away, 1.1).setY(-0.42);
const lerp3 = (a, b, u) => a.clone().lerp(b, u);

