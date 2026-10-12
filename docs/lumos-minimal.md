> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Lumos com visual simples — 2026.10.10

Base conferida: Sites v122, fonte `245f0e65decded9f2c2626b49b918fac7d396d73`, e `AGENTS.md` atual. O proprietário pediu menos pelos e detalhes, mantendo a identidade anterior da Lumos.

## Aparência aplicada

Rosto largo com olhos grandes, duas orelhas de pontas curvadas, uma pequena joia na testa e o colar prateado com cristal maior. Pelo branco em volumes lisos e sombreados, poucos tufos na silhueta e cauda com curva simples. Detalhes cianos continuam recebendo a cor do tema pelo filtro existente.

As sete sequências foram desenhadas a partir da mesma referência: repouso/piscada, caminhada, sentar, cheirar, beber, cochilar e alongar. Todas continuam usando desenhos completos da criatura. A montagem, o relógio, as interações e os controles existentes foram preservados. A referência de identidade foi recuperada dos arquivos antigos da cabeça e do colar; não foi reintroduzida a montagem segmentada.

## Artes e reprodução

Criação e ajustes pela ferramenta nativa `image_gen.imagegen`. Prompts exatos em [lumos-minimal-prompts.json](lumos-minimal-prompts.json). Os PNGs finais foram copiados integralmente, sem edição de pixels por script, para:

- `public/companion/lumos-v2-master.png`
- `public/companion/lumos-v2-idle.png`
- `public/companion/lumos-v2-walk.png`
- `public/companion/lumos-v2-sit.png`
- `public/companion/lumos-v2-sniff.png`
- `public/companion/lumos-v2-drink.png`
- `public/companion/lumos-v2-nap.png`
- `public/companion/lumos-v2-stretch.png`

Os recortes são medidos por `python scripts/register-lumos-sequences.py`. A compressão de formato é feita por `node scripts/optimize-lumos-sequences.mjs`, WebP qualidade 94 e alfa sem perdas. Nomes de recursos otimizados e dimensões estão em `lib/system/refuge-assets.json`. Reproduzir as renderizações atuais com `node scripts/render-lumos-reference.mjs minimal`.

Renderizações locais do componente: [poses](lumos-minimal-reference.png) e [temas em fundos claro e escuro](lumos-minimal-themes.png).

As sete pranchas passam de 13.308.046 bytes em PNG para 3.678.294 bytes em WebP, redução de 72,36%. O repouso inicial usa 550.760 bytes, cerca de 23,68% menos que a arte da v122. Esses números medem tamanho dos arquivos, não tempo de carregamento em rede.

## Verificações realizadas

283 testes passaram; TypeScript sem erros; build Sites concluído. Verificados: desenhos completos e recortes das poses, fechamento dos olhos sem íris remanescente, focinho alinhado à flor/água, arquivos comprimidos com alfa preservado, pausas dos relógios e rotas. Os testes de coordenadas incluem larguras 320, 360, 390 e 1440px.

Sem infraestrutura de navegador nesta sessão: não houve teste visual de layout, textos longos, diálogos ou fluidez em navegador/dispositivo. As imagens acima são renderizações SVG locais do componente real. A inspeção em fundos claros/escuros e diferentes temas foi realizada nessas renderizações.

Sem operações de dados no Supabase ou atualização do GitHub externo. Registros, vínculos, esquema `version: 2`, meta mínima de 25 minutos e separação entre laboratório e conta foram preservados no código.
