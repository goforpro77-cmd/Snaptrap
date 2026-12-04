/* ---------- braids (v33.2): two long plaits from the nape down her back, both model sets ----------
   Each is a chain of BR_N bones off the head (R.braids[0] left, [1] right), hanging straight down in the bind pose; 11a swings them as
   secondary chains (gravity, the gullet's core, the stomach's wall, her back and the pack). The plait: a tube whose radius pulses three
   lobes to a turn with the centre swaying across them (the crossing strands), a dark tie near the end and a short flared tuft. */
/* round 11: longer (to mid-back), thicker, rooted lower on the nape and closer together, a warmer, darker blonde than her hair with a real
   three-strand plait (V-shaped lobes alternating either side of the seam, cut in as relief and shaded dark in the crossings), tied near the
   end. The head is scaled by PROP.head at run time and the braids hang off it, so they are built 1 / PROP.head large here. */
const BR_K = 1 / PROP.head, BR_N = 7, BR_LB = 0.066 * BR_K, BR_R = 0.0235 * BR_K, BR_DZ = -0.02 * BR_K, BR_P = 0.03 * BR_K;   // (BR_P: one lobe's pitch)
R.braids = [-1, 1].map((s) => {
  const root = mkBone(R.head, 0, 0, 0, "braid"); root.position.copy(bpos(R.head).add(new V(s * 0.046, 0.05, -0.1)).sub(bpos(R.head)));
  const chain = [root]; for (let i = 1; i < BR_N; i++) chain.push(mkBone(chain[i - 1], 0, -BR_LB, BR_DZ, "braid"));
  chain.forEach((b) => { b.userData.s = s; }); return chain;
});
char.updateMatrixWorld(true);
const BR_TOT = BR_LB * BR_N + 0.035 * BR_K, BR_TIE = BR_TOT - 0.05 * BR_K;
function braidRing(L) {   // radius and sideways sway of the core at length L along a braid
  const taper = 1 - 0.3 * sm(0.04, BR_TOT - 0.05, L), ph = L / BR_P * Math.PI, tw = 0.008 * BR_K;
  let r = BR_R * taper * (0.9 + 0.14 * Math.abs(Math.sin(ph)));
  if (L > BR_TIE - tw && L < BR_TIE + tw) r = BR_R * 0.5;                // the tie
  else if (L >= BR_TIE + tw) r = BR_R * (0.5 + 0.45 * sm(BR_TIE + tw, BR_TOT - 0.012 * BR_K, L)) * (1 - sm(BR_TOT - 0.014 * BR_K, BR_TOT, L) * 0.6);   // the tuft
  return { r, sway: L < BR_TIE - tw ? 0.12 * BR_R * taper * Math.sin(ph + 0.5 * Math.PI) : 0, plait: L > 0.01 * BR_K && L < BR_TIE - tw };
}
/* the plait at (L, a): a in the tube's frame (0 = straight back from her, sin a > 0 one side of the seam). Each side's lobes are half a pitch
   behind the other's, and each lobe's lower edge slopes down to the seam: g is 0 in a crossing, 1 across a lobe */
function braidPlait(L, a) { const sd = Math.sin(a) >= 0 ? 0 : 0.5, u = L / (2 * BR_P) + sd + 0.28 * (1 - Math.abs(Math.sin(a))), f = u - Math.floor(u), e = Math.min(f, 1 - f);
  return 1 - Math.exp(-(e * e) / 0.008); }
const BR_LIGHT = [0.84, 0.56, 0.28], BR_DARK = [0.36, 0.2, 0.09], BR_TIEC = [0.62, 0.14, 0.1];   // (a dark honey, away from the khaki shirt and the orange fur; a red tie)
const braidW = (chain, p0, p) => { const x = (p0.y - p.y) / BR_LB, w = [[R.head, clamp(0.5 - x, 0, 1)]]; chain.forEach((b, i) => w.push([b, Math.max(0, 1 - Math.abs(x - (i + 0.5)))])); if (x > BR_N - 0.5) w.push([chain[BR_N - 1], 1]); return w; };
for (const chain of R.braids) {
  const p0 = bpos(chain[0]);
  if (!LOOK.ps1) {
    const ringAt = (s) => lerp(-0.012 * BR_K, BR_TOT, s);
    loft("skin", "hair", { n: 150, seg: 14, capS: 2, capE: 3, ref: new V(0, 0, -1),
      ring: (s) => { const L = ringAt(s), b = braidRing(L); return { c: p0.clone().add(new V(b.sway, -L, L / BR_LB * BR_DZ)), rx: b.r, rz: b.r * 0.88 }; },
      bump: (p, d, s, a, cap) => { if (cap) return 0; const L = ringAt(s), b = braidRing(L); return b.plait ? -0.26 * b.r * (1 - braidPlait(L, a)) : 0; },
      w: (p) => braidW(chain, p0, p),
      col: (p, s, a) => { const L = ringAt(s), b = braidRing(L); if (Math.abs(L - BR_TIE) < 0.009 * BR_K) return BR_TIEC;
        const g = b.plait ? braidPlait(L, a) : 0.85, str = 0.94 + 0.06 * Math.sin(a * 11 + L * 900);   // (fine strands along each lobe)
        return cMixc(BR_DARK, BR_LIGHT, (0.15 + 0.85 * g) * str); },
      uv: (s, a) => [a, clamp(s, 0, 0.995)] });
  } else {
    const Ls = []; for (let L = -0.01 * BR_K; L <= BR_TOT + 1e-6; L += 0.0075 * BR_K) Ls.push(L);
    p1cTube({ rect: "hair", seg: 6, capE: { v: 1, push: 0.01 },
      rings: Ls.map((L) => { const b = braidRing(L), z = Math.sin(L / BR_P * Math.PI);
        return { c: p0.clone().add(new V(b.plait ? 0.3 * b.r * z : 0, -L, L / BR_LB * BR_DZ)), rx: b.r * 1.12, rz: b.r * 1.0, v: clamp(L / BR_TOT, 0, 1) }; }),
      col: (q) => { const L = p0.y - q.y; if (Math.abs(L - BR_TIE) < 0.01 * BR_K) return BR_TIEC; const b = braidRing(L), sd = Math.sign(q.x - p0.x - 0.3 * b.r * Math.sin(L / BR_P * Math.PI)) || 1;
        return b.plait ? cMixc(BR_DARK, BR_LIGHT, 0.2 + 0.8 * braidPlait(L, sd * 1.2)) : cMixc(BR_DARK, BR_LIGHT, 0.8); },
      w: (p) => braidW(chain, p0, p) });
  }
}
