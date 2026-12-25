/* (round 20, acid18: qa20's shoulder snaps, end20's hands 0.44 m a frame) cornered and curled, her hands' targets came within 0.12-0.26 m of
   her shoulders: the arm folded flat, which way it points swung round the shoulder as the target moved a few cm, and her elbow flipped
   0.3-0.5 m in a frame. Each target is kept at least EVA_R out in front of and above its shoulder (her body's forward and up), a smooth
   floor on that one component: guarded, her forearms are up in front of her face, not folded into her shoulders. Pure in P */
const EVA_R = 0.32, _eaF = new V(), _eaS = new V();
function evsArmReach(P, pin) {
  const w = clamp(pin.w, 0, 1); if (!(w > 0)) return P;
  const g = Math.max(sst(clamp(pin.hit || 0, 0, 1) / 0.25), 1 - w); if (!(g > 0)) return P;   // (only under her guard, and while the pin comes in: as she slides down the wall her hands are left be)
  const f = _eaF.copy(tnBodyPt(P, 0, 0.5, 0.85, new V())).sub(P.hip).normalize();   // (forward and up in her body's frame)
  for (const [key, sg] of [["ikL", -1], ["ikR", 1]]) { const ik = P[key]; if (!ik) continue;
    const sh = tnShoulder(P, sg, _eaS), v = ik.p.clone().sub(sh), a = v.dot(f), x = EVA_R - a, k = 0.08;
    const lift = (x + Math.sqrt(x * x + k * k)) / 2 - (k * k) / (4 * EVA_R + 4 * Math.sqrt(EVA_R * EVA_R + k * k)) * 0;   // (a soft max(0, EVA_R - a))
    const near = 1 - sst((v.length() - 0.22) / 0.3);   // (only a target folded in near the shoulder: her hands braced down beside her are left be)
    if (lift * near > 1e-5) P[key] = Object.assign({}, ik, { p: ik.p.clone().addScaledVector(f, g * Math.min(1, 6 * w) * near * lift) }); }   // (full by w 0.17: the pin's ramp-in carried a hand's target straight through her shoulder, 97.7)
  return P;
}
