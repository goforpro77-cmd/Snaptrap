/* ---------- sky modes ---------- */
const STRIKES = [1.6, 5.9, 9.02, 12.32, 15.62, 17.52, 18.78];
let lastStrike = -1;
function lightning(t, real) {
  let f = 0;
  for (const s of STRIKES) { const d = t - s; if (d > 0 && d < 0.5) f = Math.max(f, Math.exp(-d * 14) + 0.6 * Math.exp(-Math.pow((d - 0.18) * 30, 2))); }
  if (t > cardT()) { const c = real % 7.3; if (c < 0.5) f = Math.max(f, Math.exp(-c * 12)); }
  return f;
}
function applySky(t, real) {
  const m = S.sky;
  const L = { moon: [0.1, 1.15, 0.85], overcast: [0.05, 0.0, 2.0], storm: [0.07, 0.15, 1.3], ash: [0.09, 0.25, 1.1] }[m];
  const f = m === "storm" ? lightning(t, real) : 0;
  const inside = escapeAt === null ? sm(T_SNAP + 0.1, T_IN, t) * (1 - sm(T_AFTER - 0.4, T_AFTER, t)) : 0;
  hemi.intensity = (L[0] + f * 0.9) * (1 - 0.6 * inside);
  moon.intensity = (L[1] + f * 2.2) * (1 - inside); moon.color.set(m === "ash" ? 0xff9a6a : 0xd0dcff);
  hemi.color.set(m === "ash" ? 0x7a3a2a : 0xa8b8d8);
  // the lantern: steady, then on its side, then guttering out in the aftermath
  let lamp = L[2] * (0.92 + 0.08 * Math.sin(real * 23) * Math.sin(real * 7.1));
  if (escapeAt === null && t > T_AFTER + 0.8) { const g = sm(T_AFTER + 0.8, T_AFTER + 2.6, t); lamp *= (1 - g) * (0.6 + 0.4 * Math.abs(Math.sin(real * 31 * (1 + g * 4)))); }
  lampLight.intensity = lamp; lantern.userData.core.visible = lamp > 0.05;
  // the pit's own glow catches her once she is near the lip: a soft fill that follows her, never on the ground
  const near = escapeAt === null ? sm(T_EDGE - 0.4, T_HANG, t) * (1 - sm(T_SNAP, T_SNAP + 0.1, t)) : sm(T_EDGE - 0.4, T_HANG, Math.min(t, escapeAt)) * (1 - sm(escapeAt + 0.5, escapeAt + 1.5, t));
  const shadow = S.staging === "clear" ? sm(T_EDGE, T_HANG, t) * (escapeAt === null ? 1 - sm(T_SNAP, T_SNAP + 0.2, t) : 1 - sm(escapeAt, escapeAt + 0.8, t)) : 0;
  pitGlow.intensity += 1.1 * shadow; pitGroup.userData.funnel.material.emissive.setScalar(0.05 * shadow); document.body.classList.toggle("clear", S.staging === "clear");
  herLight.intensity = (1 - shadow) * 0.7 * near * (1 - 0.4 * (escapeAt === null ? sm(T_POP, T_DEEP, t) : 0)) * (0.85 + 0.15 * Math.sin(real * 9)); herLight.position.copy(char.position).addScaledVector(away, -0.35).add(new V(0, 0.55, 0));
  ashGlow.intensity = m === "ash" ? 1.6 + 0.3 * Math.sin(real * 1.7) : 0;
  moonDisc.visible = m === "moon" || m === "ash"; moonDisc.material.color.set(m === "ash" ? 0xff7a4a : 0xffffff);
  rain.visible = m === "storm"; ash.visible = m === "ash";
}

