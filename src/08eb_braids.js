/* ---------- braids (v33.2): two long plaits from the nape down her back, both model sets ----------
   Each is a chain of BR_N bones off the head (R.braids[0] left, [1] right), hanging straight down in the bind pose; 11a swings them as
   secondary chains (gravity, the gullet's core, the stomach's wall, her back and the pack). The plait: a tube whose radius pulses three
   lobes to a turn with the centre swaying across them (the crossing strands), a dark tie near the end and a short flared tuft. */
const BR_N = 6, BR_LB = 0.058, BR_R = 0.019, BR_DZ = -0.022;   // (each bone a little back: they lie off her shoulder blades)
R.braids = [-1, 1].map((s) => {
  const root = mkBone(R.head, 0, 0, 0, "braid"); root.position.copy(bpos(R.head).add(new V(s * 0.055, 0.075, -0.098)).sub(bpos(R.head)));
  const chain = [root]; for (let i = 1; i < BR_N; i++) chain.push(mkBone(chain[i - 1], 0, -BR_LB, BR_DZ, "braid"));
  chain.forEach((b) => { b.userData.s = s; }); return chain;
});
char.updateMatrixWorld(true);
const BR_TOT = BR_LB * BR_N + 0.03;
function braidRing(L) {   // radius and sideways sway at length L along a braid (m)
  const taper = 1 - 0.35 * sm(0.05, BR_TOT - 0.05, L), tie = BR_TOT - 0.045, ph = L / 0.026 * Math.PI;
  let r = BR_R * taper * (0.86 + 0.24 * Math.abs(Math.sin(ph)));
  if (L > tie - 0.008 && L < tie + 0.008) r = BR_R * 0.55;                // the tie
  else if (L >= tie + 0.008) r = BR_R * (0.55 + 0.5 * sm(tie + 0.008, BR_TOT - 0.01, L)) * (1 - sm(BR_TOT - 0.012, BR_TOT, L) * 0.6);   // the tuft
  return { r, sway: L < tie - 0.008 ? 0.0035 * Math.sin(ph + 0.5 * Math.PI) : 0 };
}
const braidW = (chain, p0, p) => { const x = (p0.y - p.y) / BR_LB, w = [[R.head, clamp(0.5 - x, 0, 1)]]; chain.forEach((b, i) => w.push([b, Math.max(0, 1 - Math.abs(x - (i + 0.5)))])); if (x > BR_N - 0.5) w.push([chain[BR_N - 1], 1]); return w; };
for (const chain of R.braids) {
  const p0 = bpos(chain[0]);
  if (!LOOK.ps1) {
    const tie = BR_TOT - 0.045;
    loft("skin", "hair", { n: 64, seg: 10, capS: 2, capE: 3, ref: new V(0, 0, -1),
      ring: (s) => { const L = lerp(-0.01, BR_TOT, s), b = braidRing(L); return { c: p0.clone().add(new V(b.sway, -L, L / BR_LB * BR_DZ)), rx: b.r, rz: b.r * 0.9 }; },
      w: (p) => braidW(chain, p0, p),
      col: (p) => { const L = p0.y - p.y; return Math.abs(L - tie) < 0.009 ? [0.42, 0.24, 0.16] : cMixc([0.92, 0.8, 0.6], [1.04, 1.0, 0.92], 0.5 + 0.5 * Math.sin(L / 0.026 * Math.PI)); },
      uv: (s, a) => [a, clamp(s, 0, 0.995)] });
  } else {
    const Ls = []; for (let L = -0.01; L <= BR_TOT + 1e-6; L += 0.013) Ls.push(L);
    p1cTube({ rect: "hair", seg: 5, capE: { v: 1, push: 0.01 },
      rings: Ls.map((L) => { const b = braidRing(L); return { c: p0.clone().add(new V(b.sway, -L, L / BR_LB * BR_DZ)), rx: b.r * 1.15, rz: b.r * 1.05, v: clamp(L / BR_TOT, 0, 1) }; }),
      w: (p) => braidW(chain, p0, p) });
  }
}
