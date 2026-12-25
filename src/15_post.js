/* ---------- post: one fragment shader, eleven looks ---------- */
let rtColor, rtNormal, rtOver;
const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
const post = new THREE.ShaderMaterial({
  uniforms: {
    tColor: { value: null }, tNormal: { value: null }, tDepth: { value: null }, tOver: { value: null },
    res: { value: new THREE.Vector2(1, 1) }, cDark: { value: new THREE.Color() }, cLight: { value: new THREE.Color() },
    cNear: { value: cam.near }, cFar: { value: cam.far }, exposure: { value: S.exposure }, edges: { value: 1 }, mode: { value: 0 },
    fade: { value: 1 }, flash: { value: 0 }, edgeFar: { value: 30 }, vigAmt: { value: 0.45 }, style: { value: 0 }, time: { value: 0 }, shock: { value: 0 }, pulseU: { value: 0 }, invert: { value: 0 },
    ps1Levels: { value: 31 }, ps1Dith: { value: 1 }, vhsMo: { value: 1 }, trackU: { value: 0 }, trackY: { value: 0.08 }, tearU: { value: 0 }, tearY: { value: 0.5 },
    gutG: { value: new THREE.Vector4(0, 0, 0, 0) }, gutSh: { value: new THREE.Color(0) },   // round 15: the gut's grade (12d1 gutLookFrame; x 0 = off)
    herG: { value: new THREE.Vector4(0, 0, 0, 0) },   // round 16 (b16h): the 80s grade inside the gut (16d herBoldFrame; x 0 = off, so "classic" is v38.2)
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tColor; uniform sampler2D tNormal; uniform sampler2D tDepth; uniform sampler2D tOver;
    uniform vec2 res; uniform vec3 cDark; uniform vec3 cLight;
    uniform float cNear; uniform float cFar; uniform float exposure; uniform float edges; uniform float mode;
    uniform float fade; uniform float flash; uniform float edgeFar; uniform float vigAmt; uniform float style; uniform float time; uniform float shock; uniform float pulseU; uniform float invert; uniform float ps1Levels; uniform float ps1Dith; uniform float vhsMo; uniform float tearU; uniform float tearY; uniform float trackU; uniform float trackY;
    uniform vec4 gutG; uniform vec3 gutSh; uniform vec4 herG;
    varying vec2 vUv;
    // round 16 (b16h): the 80s creature-feature grade inside the gut: the cold hues (her rim / back light) kept clean and lifted off the red
    // (y), the reds' mids pressed a little deeper and less saturated so the chamber is shape, not red noise (z), inky blue-black in the
    // deepest shadows instead of plum (w), and a soft warm bloom on the wet glints' tops (x scales it all)
    vec3 herGrade(vec3 c){
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      float cool = clamp(2.2 * (max(c.b, c.g) - c.r) + 0.4 * (c.b - 0.5 * c.r) , 0.0, 1.0);
      vec3 g = mix(c, c * vec3(0.96, 1.08, 1.22) + vec3(0.0, 0.01, 0.025), cool * herG.y);
      float red = clamp(2.0 * (c.r - max(c.g, c.b)), 0.0, 1.0) * smoothstep(0.04, 0.2, l) * (1.0 - smoothstep(0.45, 0.8, l));
      g = mix(g, mix(vec3(l), g, 0.82) * 0.86, red * herG.z);
      g += vec3(-0.006, 0.0, 0.012) * (1.0 - smoothstep(0.0, 0.12, l)) * herG.w;
      g = mix(g, g + vec3(0.06, 0.045, 0.03) * smoothstep(0.62, 0.95, l), herG.x);
      return mix(c, clamp(g, 0.0, 1.0), herG.x);
    }
    // round 15 (12d1): inside the gut, the shadows crushed toward black, the hot magentas pulled to crimson / oxblood, a per-look tint
    // (w: 0 none, 1 cold bioluminescent, 2 the 80s gel's green shadows and amber tops), a faint coloured floor
    vec3 gutGrade(vec3 c){
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 g = c * pow(clamp(l / 0.32, 0.0, 1.0), gutG.y);
      float mg = clamp(2.0 * (min(g.r, g.b) - g.g), 0.0, 1.0);
      g.b = mix(g.b, 0.55 * g.b + 0.15 * g.g, gutG.z * mg); g.r = mix(g.r, g.r * 1.06, gutG.z * mg);
      float lg = dot(g, vec3(0.299, 0.587, 0.114));
      if (gutG.w > 0.5 && gutG.w < 1.5) g = mix(g, g * vec3(0.75, 1.0, 1.12), 0.6);
      else if (gutG.w > 1.5) g *= mix(vec3(0.8, 1.08, 0.7), vec3(1.12, 0.98, 0.72), smoothstep(0.15, 0.7, lg));
      g += gutSh * (1.0 - smoothstep(0.0, 0.4, lg));
      return mix(c, clamp(g, 0.0, 1.0), gutG.x);
    }
    float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
    float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
    float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * cNear * cFar / (cFar + cNear - z * (cFar - cNear)); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    // colour grade for the colour looks: richer saturation, a gentle S-curve, violet shadows and warm highlights (dusk film)
    vec3 grade(vec3 c, float k){
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.0 + 0.32 * k);
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.4 * k);
      c += vec3(0.02, 0.0, 0.045) * (1.0 - smoothstep(0.0, 0.45, l)) * k;
      c *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), smoothstep(0.45, 1.0, l) * k);
      return clamp(c, 0.0, 1.0);
    }
    float edgeAt(vec2 uv, vec2 px){
      float dc = lin(texture2D(tDepth, uv).r);
      if (dc >= edgeFar) return 0.0;
      float dl = lin(texture2D(tDepth, uv - vec2(px.x, 0.0)).r), dr = lin(texture2D(tDepth, uv + vec2(px.x, 0.0)).r);
      float dd = lin(texture2D(tDepth, uv - vec2(0.0, px.y)).r), du = lin(texture2D(tDepth, uv + vec2(0.0, px.y)).r);
      float de = max(abs(dl + dr - 2.0 * dc), abs(du + dd - 2.0 * dc)) / dc;
      vec3 nc = texture2D(tNormal, uv).xyz * 2.0 - 1.0, nr = texture2D(tNormal, uv + vec2(px.x, 0.0)).xyz * 2.0 - 1.0, nu = texture2D(tNormal, uv + vec2(0.0, px.y)).xyz * 2.0 - 1.0;
      float ne = max(1.0 - dot(nc, nr), 1.0 - dot(nc, nu));
      float far = smoothstep(4.0, edgeFar, dc);                         // creases thin out with distance so far foliage doesn't turn to noise
      return (de > 0.09 + 0.08 * far || ne > 0.45 + 0.5 * far) ? 1.0 : 0.0;
    }
    // VHS '80s tape read: a soft luma (three taps), the chroma smeared to the right over four (YIQ, as the deck records it) and
    // pushed a little further on the hits; the bottom lines skew (head switching), and now and then a tracking band crawls up there
    vec3 vhsTape(vec2 suv, vec2 px){
      float bot = smoothstep(0.07, 0.0, vUv.y), tick = vhsMo > 0.5 ? floor(time * 10.0) : 0.0;
      suv.x += bot * bot * (0.006 + 0.004 * sin(vUv.y * 420.0 + tick * 2.3)) + trackU * 0.006 * exp(-pow((vUv.y - trackY) / 0.02, 2.0)) * sin(vUv.y * 900.0 + tick);
      // a tracking tear on the worst moments (tearU, 16b): a band of lines torn sideways, each line by its own amount, the band's edge ragged
      float tb = tearU * smoothstep(0.075, 0.03, abs(vUv.y - tearY) + 0.02 * ign(vec2(floor(vUv.y * 90.0), tick)));
      suv.x += tb * (0.012 + 0.05 * (ign(vec2(floor(vUv.y * 160.0), tick * 3.0 + 1.0)) - 0.35));
      vec2 h = vec2(px.x, 0.0) * (1.0 + shock * 1.5);
      vec3 a0 = texture2D(tColor, suv - h * 0.75).rgb, a1 = texture2D(tColor, suv).rgb, a2 = texture2D(tColor, suv + h * 0.75).rgb;
      vec3 a3 = texture2D(tColor, suv + h * 2.0).rgb, a4 = texture2D(tColor, suv + h * 3.0).rgb;
      float Y = dot(0.25 * a0 + 0.5 * a1 + 0.25 * a2, vec3(0.299, 0.587, 0.114));
      vec3 c = (a1 + a2 + a3 + a4) * 0.25;
      float I = dot(c, vec3(0.596, -0.274, -0.322)), Q = dot(c, vec3(0.211, -0.523, 0.312));
      return max(vec3(Y + 0.956 * I + 0.621 * Q, Y - 0.272 * I - 0.647 * Q, Y - 1.106 * I + 1.703 * Q), 0.0);
    }
    float dith(vec2 p){ return mode < 0.5 ? bayer8(p) : mode < 1.5 ? ign(p) : bayer4(p); }
    void main(){
      vec2 p = floor(vUv * res), uv = (p + 0.5) / res, px = 1.0 / res;
      float vig = 1.0 - vigAmt * smoothstep(0.35, 0.95, length((vUv - 0.5) * vec2(res.x / res.y, 1.0)));
      vec4 o = texture2D(tOver, uv);
      if (style < 0.5) {                                                   // 1-bit ledger
        vec3 c0 = texture2D(tColor, uv + (uv - 0.5) * shock * 0.03 * (ign(p) - 0.5)).rgb;
        float lum = clamp(dot(c0, vec3(0.299, 0.587, 0.114)) * exposure * 1.05 * vig, 0.0, 1.0);
        lum = clamp(lum * fade + flash, 0.0, 1.0);
        float bit = step(dith(p) + 0.0078, lum);
        if (edges > 0.5 && fade > 0.5 && edgeAt(uv, px) > 0.5) bit = lum > 0.35 ? 0.0 : 1.0;
        if (o.a > 0.5 && fade > 0.3) bit = lum > 0.5 ? 0.0 : 1.0;
        if (invert > 0.6) bit = 1.0 - bit;
        gl_FragColor = vec4(mix(cDark, cLight, bit), 1.0);
        return;
      }
      if (style > 5.5 && style < 6.5) {                                    // handheld 4-tone
        vec3 c0 = texture2D(tColor, uv).rgb;
        float lum = clamp(dot(c0, vec3(0.299, 0.587, 0.114)) * exposure * 1.1 * vig * fade + flash, 0.0, 1.0);
        if (o.a > 0.5) lum = 1.0;
        if (edges > 0.5 && fade > 0.5 && edgeAt(uv, px) > 0.5) lum = 0.0;
        float q = floor(lum * 3.0 + bayer4(p) * 0.999) / 3.0;
        vec3 c = q < 0.2 ? vec3(0.06, 0.22, 0.06) : q < 0.5 ? vec3(0.19, 0.38, 0.19) : q < 0.8 ? vec3(0.55, 0.67, 0.06) : vec3(0.61, 0.74, 0.06);
        gl_FragColor = vec4(c, 1.0); return;
      }
      if (style > 8.5 && style < 9.5) {                                    // thermal scope
        vec3 c0 = texture2D(tColor, uv).rgb; float l = clamp(dot(c0, vec3(0.299, 0.587, 0.114)) * exposure * 1.3 * fade, 0.0, 1.0);
        l += (ign(gl_FragCoord.xy + floor(time * 20.0) * 3.0) - 0.5) * 0.08; l = clamp(l + flash + pulseU * 0.15, 0.0, 1.0);
        if (o.a > 0.5) l = 1.0;
        vec3 c = l < 0.25 ? mix(vec3(0.02, 0.0, 0.08), vec3(0.35, 0.0, 0.45), l / 0.25) : l < 0.5 ? mix(vec3(0.35, 0.0, 0.45), vec3(0.85, 0.1, 0.1), (l - 0.25) / 0.25) : l < 0.75 ? mix(vec3(0.85, 0.1, 0.1), vec3(1.0, 0.7, 0.1), (l - 0.5) / 0.25) : mix(vec3(1.0, 0.7, 0.1), vec3(1.0), (l - 0.75) / 0.25);
        c *= 0.9 + 0.1 * sin(vUv.y * res.y * 3.14159);
        float ring = abs(length((vUv - 0.5) * vec2(res.x / res.y, 1.0)) - 0.42); c = mix(c, vec3(0.9), step(ring, 0.0025) * 0.6);
        gl_FragColor = vec4(c, 1.0); return;
      }
      if (style > 9.5 && style < 10.5) {                                    // blueprint
        vec3 c0 = texture2D(tColor, uv).rgb; float l = clamp(dot(c0, vec3(0.299, 0.587, 0.114)) * exposure * fade, 0.0, 1.0);
        float e = edgeAt(uv, px);
        vec2 g = fract(gl_FragCoord.xy / 24.0); float grid = (g.x < 0.04 || g.y < 0.04) ? 0.12 : 0.0;
        float hatch = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 6.0)) * step(l, 0.22) * 0.25;
        vec3 paper = vec3(0.05, 0.16, 0.42), ink = vec3(0.92, 0.95, 1.0);
        vec3 c = mix(paper + grid, ink, max(e, max(hatch, step(0.5, o.a) * 0.9)));
        c = mix(c, ink, flash);
        gl_FragColor = vec4(c, 1.0); return;
      }
      vec2 suv = (style > 0.5 && style < 1.5) || style > 3.5 ? vUv : uv;
      if (style > 4.5 && style < 5.5) {
        vec2 c = vUv - 0.5; c *= 1.0 + 0.07 * dot(c, c); suv = c + 0.5;
        suv.x += 0.0015 * sin(suv.y * 240.0 + time * 7.0) + 0.006 * step(0.97, fract(sin(floor(time * 9.0) * 91.7) * 43.1)) * sin(suv.y * 40.0 + time);
      }
      if (style > 6.5 && style < 7.5) { vec2 c = vUv - 0.5; c *= 1.0 + 0.12 * dot(c, c); suv = (floor((c + 0.5) * res) + 0.5) / res; }
      vec3 col = (style > 4.5 && style < 5.5) ? vec3(texture2D(tColor, suv + vec2(0.003, 0.0)).r, texture2D(tColor, suv).g, texture2D(tColor, suv - vec2(0.003, 0.0)).b) : texture2D(tColor, suv).rgb;
      if (shock > 0.002 && style < 10.5) { vec2 dd = (suv - 0.5) * shock * 0.035; col.r = texture2D(tColor, suv + dd).r; col.b = texture2D(tColor, suv - dd).b; }
      if (style > 10.5) col = vhsTape(suv, px);
      col = pow(max(col * exposure, 0.0), vec3(1.0 / 1.7)) * vig;
      if (o.a > 0.5) col = mix(col, vec3(0.95, 0.92, 0.85), 0.75);
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      if (style < 1.5) {
        col = grade(aces(col * 1.12), 1.0);
      } else if (style < 2.5) {                                            // ps1: graded, then the console's 24 -> 15 bit step: 5 bits a channel through its 4x4 ordered-dither table
        col = grade(aces(col * 1.18), 1.25);
        float dt = (floor(bayer4(p) * 8.0) - 4.0) / 8.0;                   // the PS1 GPU table (-4..+3 on 8-bit values) in units of one 5-bit step
        col = floor(clamp(col * ps1Levels + 0.5 + dt * ps1Dith, 0.0, ps1Levels)) / ps1Levels;
      } else if (style < 3.5) {
        col *= 1.55; l *= 1.55;
        vec3 hue = col / max(l, 0.03);
        float band = l > 0.5 ? 1.0 : l > 0.24 ? 0.62 : l > 0.07 ? 0.34 : 0.0;
        vec3 paper = vec3(0.97, 0.93, 0.84);
        vec3 base = clamp(hue * band * 0.62, 0.0, 1.0) * paper * 1.25;
        vec2 cell = fract(mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / 5.0) - 0.5;
        float ink = step(length(cell), sqrt(clamp(1.0 - l * 2.0, 0.0, 1.0)) * 0.55);
        col = mix(base, vec3(0.07, 0.05, 0.05), ink * step(l, 0.5) * 0.85);
        if (l < 0.07) col = vec3(0.06, 0.05, 0.05);
        if (edges > 0.5 && edgeAt(uv, px) > 0.5) col = vec3(0.04, 0.03, 0.03);
      } else if (style < 4.5) {
        float g = smoothstep(0.06, 0.6, l) + (ign(gl_FragCoord.xy + floor(time * 24.0) * 7.0) - 0.5) * 0.14;
        col = vec3(g) * vec3(0.93, 0.95, 1.0);
      } else if (style < 5.5) {
        col = mix(vec3(l), col, 0.7);
        col *= 0.86 + 0.14 * sin(vUv.y * res.y * 3.14159);
        col += (ign(gl_FragCoord.xy + floor(time * 30.0) * 13.0) - 0.5) * 0.09;
        col = aces(col * 1.25);
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) col = vec3(0.0);
      } else if (style < 7.5) {                                            // CRT arcade: phosphor triads, scanlines, glow
        vec3 nb = texture2D(tColor, suv + vec2(px.x, 0.0)).rgb + texture2D(tColor, suv - vec2(px.x, 0.0)).rgb + texture2D(tColor, suv + vec2(0.0, px.y)).rgb + texture2D(tColor, suv - vec2(0.0, px.y)).rgb;
        col = aces((col + pow(max(nb * exposure * 0.25, 0.0), vec3(1.0 / 1.7)) * 0.35) * 1.3);
        float tri = mod(gl_FragCoord.x, 3.0); col *= tri < 1.0 ? vec3(1.0, 0.75, 0.75) : tri < 2.0 ? vec3(0.75, 1.0, 0.75) : vec3(0.75, 0.75, 1.0);
        col *= 0.78 + 0.22 * sin(suv.y * res.y * 3.14159 * 2.0);
        col *= 1.0 - 0.35 * smoothstep(0.6, 1.0, length((vUv - 0.5) * 2.0));
        if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) col = vec3(0.0);
      } else if (style > 10.5) {                                           // VHS '80s: lurid, lifted blacks, warm blooming tops, grain, interlace
        col = aces(col * 1.04);
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.45);             // a hard S: the blacks go deep, the gels pop
        float lv = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(lv), col, 1.3);
        col = col * 0.95 + vec3(0.012, 0.016, 0.034) * (1.0 - lv);      // tape black is never quite black: a faint blue-plum floor
        col *= mix(vec3(1.0), vec3(1.06, 1.0, 0.9), smoothstep(0.45, 1.0, lv));
        float gs = vhsMo > 0.5 ? floor(time * 24.0) : 0.0, gr = ign(gl_FragCoord.xy + gs * 17.0) - 0.5;
        col += gr * (0.03 + 0.035 * (1.0 - lv));
        col *= 0.94 + 0.06 * step(0.5, fract(gl_FragCoord.y * 0.5));
        float drop = ${FIX18 ? "0.0 * " : ""}tearU * step(1.0 - 0.035 * tearU, ign(floor(gl_FragCoord.xy / vec2(38.0, 1.0)) + gs * 3.0));   // dropouts: short white streaks (fix18: none; at the slam they dashed the whole frame)
        col = mix(col, vec3(0.8 + gr), drop * 0.7);
        col *= 1.0 - 0.3 * tearU * smoothstep(0.06, 0.0, abs(vUv.y - tearY));                                      // the torn band goes dark
        float band = trackU * exp(-pow((vUv.y - trackY) / 0.006, 2.0));
        col = mix(col, vec3(0.55 + gr * 1.4), clamp(band * (0.55 + 0.45 * step(0.6, ign(floor(gl_FragCoord.xy / vec2(7.0, 1.0)) + gs))), 0.0, 1.0) * 0.6);
        col = mix(col, vec3(0.25 + 0.6 * ign(floor(gl_FragCoord.xy / vec2(3.0, 1.0)) + gs * 5.0)), smoothstep(0.012, 0.004, vUv.y) * 0.45);
      } else {                                                             // Riso two-ink: blue + fluorescent pink, misregistered, on paper
        vec2 off = vec2(2.5, -1.5) * px;
        float l2 = dot(pow(max(texture2D(tColor, suv + off).rgb * exposure, 0.0), vec3(1.0 / 1.7)) * vig, vec3(0.299, 0.587, 0.114));
        vec2 cell = fract(mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / 4.0) - 0.5;
        vec2 cell2 = fract(mat2(0.966, -0.259, 0.259, 0.966) * (gl_FragCoord.xy + 2.0) / 4.0) - 0.5;
        float blue = step(length(cell), sqrt(clamp(1.0 - l * 1.9, 0.0, 1.0)) * 0.6);
        float pink = step(length(cell2), sqrt(clamp(0.75 - l2 * 1.6, 0.0, 1.0)) * 0.6);
        vec3 paper = vec3(0.96, 0.93, 0.86);
        col = paper; col = mix(col, col * vec3(0.98, 0.25, 0.45), pink * 0.9); col = mix(col, col * vec3(0.1, 0.25, 0.75), blue * 0.9);
        if (o.a > 0.5) col = paper;
        col += (ign(gl_FragCoord.xy) - 0.5) * 0.05;
      }
      if (gutG.x > 0.001 && (style < 2.5 || style > 10.5)) col = gutGrade(col);
      if (herG.x > 0.001 && (style < 2.5 || style > 10.5)) col = herGrade(col);
      col = col * fade + flash;
      if (invert > 0.0) { float k = invert * 0.55; col = mix(col, (col - 0.5) * 1.35 + 0.5 + vec3(0.07, 0.0, -0.03), k); }   // impact: contrast + warmth, no hue flip
      ${PHONE.on && PHONE.lift ? "col = clamp(col, 0.0, 1.0); col = mix(col, pow(col, vec3(0.78)), 1.0 - dot(col, vec3(0.299, 0.587, 0.114)));   // (mob20, phone mode: the darkest shots sat at 6-10% of full brightness, unreadable on a phone outdoors: a lift of the shadows only (8% -> 13%, 30% -> 36%, white and black as they were); snaptrap-phone-lift = off for none)" : ""}
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
function makeTargets() {
  [rtColor, rtNormal, rtOver].forEach((r) => r && r.dispose());
  const st = STYLES[S.style];
  // Pixel size scales every style around its own look (3 = the style's default chunkiness)
  const div = (st.pixW ? VIEW.w / st.pixW : st.pix || 3) * (S.pixel / 3) * (!st.pixW && Q.level === "low" ? 1.5 : 1);   // (mob20: VIEW is the window, but for the phone's portrait band, 01_core)
  const w = Math.max(1, Math.floor(VIEW.w / div)), h = Math.max(1, Math.floor(VIEW.h / div));
  const filt = st.filter === "linear" ? { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false } : nearest;
  rtColor = new THREE.WebGLRenderTarget(w, h, filt);
  rtColor.depthTexture = new THREE.DepthTexture(w, h); rtColor.depthTexture.type = THREE.UnsignedIntType;
  rtNormal = new THREE.WebGLRenderTarget(w, h, nearest);
  rtOver = new THREE.WebGLRenderTarget(w, h, { ...nearest, format: THREE.RGBAFormat });
  post.uniforms.tColor.value = rtColor.texture; post.uniforms.tDepth.value = rtColor.depthTexture;
  post.uniforms.tNormal.value = rtNormal.texture; post.uniforms.tOver.value = rtOver.texture;
  post.uniforms.res.value.set(w, h);
}
/* ---------- PS1 rendering: vertex snap, affine texturing, banded fog ----------
   Two layers, both compiled into every non-shader material through onBeforeCompile (chained after whatever hook the material had):
     the ps1 STYLE (any model set): vertices snap to a low-res screen grid (uPs1Snap = half the grid, 160 x 120 -> 320 x 240);
     the PS1 MODEL SET (LOOK.ps1):  affine (screen-linear) texture mapping blended in by uPs1Aff, fog quantised to uPs1Fog bands,
                                    optional texel jitter (uPs1Tex = texture size to quantise UVs to; 0 = off).
   All of it is uniform-driven, so window.__ps1.set({ affine, snap, fogBands, jitter, levels, dither }) tunes it live.
   Opt out per material: material.userData.noPs1 = true (no affine / fog bands), material.userData.noSnap = true (no vertex snap). */
const PS1U = { uPs1Snap: { value: new THREE.Vector2(160, 120) }, uPs1Aff: { value: 0.75 }, uPs1Fog: { value: 14 }, uPs1Tex: { value: 0 } };
const PS1_FOG_GLSL = `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, fogDepth );
  #endif
  if (uPs1Fog > 0.5) fogFactor = floor(fogFactor * uPs1Fog + 0.5) / uPs1Fog;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
function ps1Shader(m, sh, snap, world) {
  if (!snap && !world) return;
  const PV = "#include <project_vertex>";
  if (!sh.vertexShader.includes(PV)) return;                              // sprites and hand-written shaders: leave alone
  Object.assign(sh.uniforms, PS1U);
  const affine = world && sh.fragmentShader.includes("void main() {");
  sh.vertexShader = "uniform vec2 uPs1Snap;\n#ifdef USE_UV\n  varying vec3 vPs1Aff;\n#endif\n" + sh.vertexShader.replace(PV, PV
    + (snap ? "\ngl_Position.xy = floor(gl_Position.xy / gl_Position.w * uPs1Snap + 0.5) / uPs1Snap * gl_Position.w;" : "")
    + (affine ? "\n#ifdef USE_UV\n  vPs1Aff = vec3(vUv, 1.0) * gl_Position.w;\n#endif" : ""));
  if (!world) return;
  let fs = "uniform float uPs1Aff; uniform float uPs1Fog; uniform float uPs1Tex;\n#ifdef USE_UV\n  varying vec3 vPs1Aff;\n#endif\n" + sh.fragmentShader;
  // every later read of vUv in main() goes through the affine blend: (uv * w) / w interpolated perspective-correctly is screen-linear uv
  if (affine) fs = fs.replace("void main() {", `void main() {
#ifdef USE_UV
  vec2 ps1Uv = mix(vUv, vPs1Aff.xy / vPs1Aff.z, uPs1Aff);
  if (uPs1Tex > 0.5) ps1Uv = floor(ps1Uv * uPs1Tex + 0.5) / uPs1Tex;
  #define vUv ps1Uv
#endif`);
  sh.fragmentShader = fs.replace("#include <fog_fragment>", PS1_FOG_GLSL);
}
function setSnap(on) {
  const seen = new Set();
  // chain onto any onBeforeCompile the material already had (wind, triplanar, moss...), and keep its cache key distinct
  const touch = (m) => { if (!m || seen.has(m) || m.isShaderMaterial) return; seen.add(m);
    if (!m.userData.snapBase) { const desc = Object.getOwnPropertyDescriptor(m, "onBeforeCompile");   // chainShader-style materials compose their own hook on assignment: don't wrap it twice
      const base = desc && desc.set ? () => {} : m.onBeforeCompile, key0 = m.customProgramCacheKey(); m.userData.snapBase = { base, key0 }; }
    const { base, key0 } = m.userData.snapBase;
    const snap = on && !m.userData.noSnap, world = LOOK.ps1 && !m.userData.noPs1 && m !== normalMat && m !== GSQ_NM;
    m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); ps1Shader(m, sh, snap, world); };
    m.customProgramCacheKey = () => key0 + (snap ? "|ps1" : "") + (world ? "|ps1w" : "");
    m.needsUpdate = true; };
  [scene, overlay].forEach((sc) => sc.traverse((o) => { if (o.material) [].concat(o.material).forEach(touch); }));
  touch(normalMat); if (GSQ_NM) touch(GSQ_NM);   // (14b3: her squashed outline pass, 12a6)
}
const clearCol = new THREE.Color(0x000000);
function applyStyle(name) {
  S.style = name; const st = STYLES[name];
  post.uniforms.style.value = st.id;
  scene.fog.color.set(st.fog); clearCol.set(st.fog);
  setSnap(!!st.snap);
  vhs80Style(st.id === 11);                                              // gels, slime, OSD (16b_vhs80.js)
  document.body.dataset.style = name;
  // only show the knobs this style actually reads: dither pattern (1-bit) and outlines (the ink styles)
  { const dl = $("dither") && $("dither").closest(".ctl"), ol = $("edges") && $("edges").closest("label");
    if (dl) dl.hidden = st.id !== 0; if (ol) ol.hidden = ![0, 3, 6, 9].includes(st.id); }
  $("style").value = name;
  if (rtColor) makeTargets();
}
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; postScene.add(quad);
const normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, skinning: true });

