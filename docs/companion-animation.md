> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Arte anterior por quadros — 2026.10.06

Esta folha permanece como referência de arte. A apresentação atual usa as partes articuladas descritas em `docs/companion-rig.md`; o componente não reproduz esta sequência.

Arquivo de produto: `public/companion/shadow-animation.png`.
Modo: ferramenta nativa `image_gen`, uma geração, `transparent_background: true`, referência `public/companion/shadow-sprite.png`.
Resultado original: PNG RGBA, 1774 × 887, 32 quadros. O arquivo foi copiado sem alterações. A referência anterior permanece no projeto.

## Integração e limitações

O resultado não respeitou perfeitamente a grade regular solicitada. A apresentação usa intervalos medidos na imagem: x = 0, 227, 443, 667, 886, 1108, 1334, 1555, 1774; y = 0, 226, 445, 645, 887. São recortes de apresentação em CSS, sem esticar o desenho ou editar o PNG. A escala corresponde a uma área lógica de 256 × 256 por quadro. Há variação pequena no desenho entre quadros, própria da arte gerada; não foi verificada reprodução em navegador nesta entrega.

O ajuste seguinte reutiliza o mesmo PNG. Trocas discretas foram substituídas por mistura contínua de quadros adjacentes, com âncoras horizontais medidas no cristal para reduzir deslocamentos do corpo. A linha de tempo mantém soma de opacidades igual a 1 inclusive na volta ao início; composição `plus-lighter` isolada evita escurecimento e preserva o fundo transparente. Essa técnica suaviza os oito desenhos existentes por estado; não cria novos desenhos intermediários. Contornos podem se sobrepor durante a transição, sobretudo nas mudanças maiores de cabeça e patas. Uma futura animação desenhada com mais quadros continua sendo uma proposta.

## Prompt exato

```text
Use case: stylized-concept.
Asset type: production transparent animation sprite sheet for an affectionate website companion.
Input image 1 is the identity and rendering reference, not a layout template. Create exactly ONE new sprite sheet of this same original cute shadow familiar.

Output layout: 2048 × 1024 pixels if possible, EXACTLY 8 equal columns by 4 equal rows, 32 individual frames in row-major order. Each cell is 256 × 256 pixels on that canvas. No labels, no grid lines, no borders, no text. Genuine transparent alpha background, no painted checkerboard, no scenery, no floor, no shadow rectangle. All cells have identical framing and generous transparent safe margins, with all ear tips and tail curls fully inside their own cell. Character occupies roughly 72% of each cell's width and height. Stable orthographic-like three-quarter camera facing left, same scale and lighting across all 32 frames; the character never changes identity or is mirrored.

Identity invariants: same reference creature: petite charcoal-black and deep navy furry quadruped, oversized expressive luminous cyan eyes, small black muzzle, large wispy ear fins with violet-purple inner accents, a long curling fluffy smoky tail with purple wisps, and the same bright faceted diamond-shaped cyan crystal in an angular dark silver chest collar. Preserve reference proportions, detailed painterly fantasy fur rendering, cyan edge highlights, affectionate personality, and palette. No new ornaments, extra limbs, wings, clothing, characters, or props.

Animation must be genuinely articulated: change limb joints, eyelids, head angles, ear angles, torso breathing and tail curls continuously. Do not merely translate or rotate an identical finished character. Eight small sequential poses per row. Anatomically coherent, no jitter, no size variation. Smooth phase progression; frame 8 returns close to frame 1 so each row loops seamlessly.

ROW 1 — IDLE. Based on the standing calm top-left reference pose. All four paws stay anchored at a consistent foot baseline. Eight frames: neutral; gentle chest inhale and slight ear lift; full inhale with tail tip curling; eyelids halfway down; fully closed blink; eyelids opening while ears twitch slightly; gentle exhale and tail relax; near original neutral. The fully closed blink must be visually clear. The tiny breathing changes alter torso anatomy without moving the feet.

ROW 2 — CURIOUS AND AFFECTIONATE. Based on the playful top-right reference pose. Eight sequential frames of a slight head tilt toward the viewer, alternating front-paw kneading with visible elbow and paw changes, slight eye and eyelid responses, and a smooth tail sway. Frame sequence: neutral curious; head tilts a little; left front paw kneads upward; left paw lowers and right paw begins; right paw kneads; right paw lowers; head eases back and eyes soften; near starting posture. Rear feet remain stable. Keep paws and face distinguishable in every frame.

ROW 3 — SLEEPING. Based on the curled bottom-left reference pose. Eyes fully closed in all eight frames, muzzle resting near the front paws, tail wrapped around the body. A slow continuous chest inhale and exhale subtly expands and contracts the fur and crystal position, ears relax slightly, tail tip gently settles and returns. Stable resting baseline and position throughout. No standing frames in this row.

ROW 4 — JOYFUL CELEBRATION. Based on the cheerful bottom-right reference pose, but keep the creature grounded with stable hind paws. Eight sequential frames of a small articulated front-paw lift, joyful open cyan eyes, small happy open mouth, head rising slightly then returning, and tail wagging. Paws lift gradually and lower gradually, rather than large leaps. The chest crystal smoothly becomes a little brighter near the middle then returns, with NO flashing, sparks, particles, or detached glow. Keep the whole creature contained in every frame.

Priority order: exact 8-by-4 regular layout; transparent alpha and complete uncropped sprites; stable identity and camera; actual articulated loop poses with visible blink and paw motion; detailed reference-matched finish.
```
