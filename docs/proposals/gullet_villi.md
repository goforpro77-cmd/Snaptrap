# Gullet villi: shelved (future idea)

The user asked how realistic it would be to have "many many villi on the inside of the gullet brushing against her". It was shelved as a future idea, so nothing is built yet.

- **Plan:** one instanced mesh of short, thick, rounded, wet finger-like villi on the gullet wall. About 10-30k on desktop, about 5k on a phone, and a few hundred chunky ones on PS1.
- **Brushing:** the vertex shader reads the gullet's existing contact band (the wall-to-her clearance per row and bearing) as a texture. Near her, the villi bend away, lie flat and smear in her direction of travel, then spring back behind her. Elsewhere they sway slowly.
- **Risks** (from the user's dislikes):
  - Spiky look: use short blunt tips and a dense pelt, not needles.
  - Floating-dot speckle at distance: fade them into the wall texture.
  - Nested layers in the X-ray cut: avoid shell fur.
  - Tone: creepy-tactile, framed wide, with her flinching away.
- **Process:** prototype it in tools/lab/gut_lab.html first (density, length, stiffness and wetness sliders), and only after the r18 gullet rework has landed.
