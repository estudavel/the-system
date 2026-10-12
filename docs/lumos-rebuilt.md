> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Lumos reconstruída — 2026.10.10

Registro histórico da arte detalhada da v122. A simplificação pedida pelo proprietário está descrita em [lumos-minimal.md](lumos-minimal.md); os caminhos `lumos-v2-*` agora recebem essa aparência mais simples.

Base conferida: publicação Sites v121, fonte `5020efe0106197e0e226fe953c0280d1582806e3`, e `AGENTS.md` atual. O print anexado pelo proprietário foi aberto e mostra proporções inadequadas no corpo segmentado. Esta reconstrução atende o pedido de refazer a personagem inteira.

## Implementado

Nova ilustração completa: pelo branco, peito e torso mais cheios, patas curtas, orelhas ligadas à cabeça, rosto sem marcas de sobrancelha e colar prateado ornamentado com cristal maior. Detalhes cianos recebem a cor do tema pelo filtro existente; o sombreamento do pelo permanece claro.

Sete sequências nativas de 12 desenhos completos: repouso/piscada, caminhada, sentar, cheirar, beber, cochilar e alongar. O componente usa uma única imagem recortada por quadro, com uma escala comum em cada sequência e apoio no chão em `y=224`. Nenhuma cabeça, pata ou máscara de olho é montada separadamente. As pranchas de cheirar e beber foram reespaçadas por edição nativa para isolar todas as figuras.

A caminhada continua vinculada à distância até os destinos, com retorno ao quadro neutro ao parar. Ações são percorridas para sentar, levantar e retornar. As duas últimas poses de cheirar/beber compõem um pequeno ciclo de inspiração/lambida. Carinho, saudação e atenção aplicam movimentos discretos à criatura inteira. Repouso usa relógio limitado a 12 atualizações por segundo, pausado fora de vista, em aba oculta e com movimento reduzido. O modo reduzido mantém poses estáticas.

Hub, encontro, temas, carinho, presentes, refúgio e foco compartilham o novo componente. Enquanto uma ação carrega, o desenho neutro completo permanece visível. O refúgio aguarda os recursos necessários antes de avançar a caminhada; o cache existente compartilha downloads e decodificações entre superfícies. Os pontos do focinho foram recalibrados a partir das renderizações reais para contato com a flor e o lago.

## Arquivos e reprodução

Artes criadas com a ferramenta nativa `image_gen.imagegen`. Prompts exatos em [lumos-rebuilt-prompts.json](lumos-rebuilt-prompts.json). PNGs preservados integralmente em:

- `public/companion/lumos-v2-master.png`
- `public/companion/lumos-v2-idle.png`
- `public/companion/lumos-v2-walk.png`
- `public/companion/lumos-v2-sit.png`
- `public/companion/lumos-v2-sniff.png`
- `public/companion/lumos-v2-drink.png`
- `public/companion/lumos-v2-nap.png`
- `public/companion/lumos-v2-stretch.png`

`scripts/register-lumos-sequences.py` apenas mede componentes alfa e escreve recortes/vistas SVG em `lib/system/lumos-sequence-registration.json`. Não modifica os pixels dos PNGs. `scripts/optimize-lumos-sequences.mjs` converte as sete pranchas para WebP qualidade 94, alfa sem perdas, nomes com hash e manifesto `lib/system/refuge-assets.json`.

As sete pranchas passam de 16.313.749 para 4.478.058 bytes, redução de 72,55%, sem reduzir resolução. O repouso custa 721.676 bytes; as demais ações são carregadas conforme necessário. A compressão de cor é com perdas; testes verificam alfa idêntico e erro médio de cor nos pixels opacos abaixo do limite definido. Originais continuam disponíveis como fallback.

Renderizações locais do componente real: [poses](lumos-rebuilt-reference.png) e [temas](lumos-rebuilt-themes.png), reproduzíveis por `node scripts/render-lumos-reference.mjs`.

## Verificação e limites

Suite completa: 283 testes passaram. TypeScript sem erros e build Sites concluído. Foram verificados os recortes renderizados das ações, a piscada sem íris remanescente, contato do focinho, integridade dos recursos, pausa/retomada/limpeza dos relógios, rotas e limites geométricos em larguras 320, 360, 390 e 1440px. Esses testes de coordenadas não equivalem a testes visuais em dispositivos.

Sem infraestrutura de navegador nesta sessão: não houve teste da publicação em navegador, celular ou computador. As pranchas foram inspecionadas por renderização SVG local. São animações ilustradas de 12 quadros, com pequenas variações próprias de desenhos nativos; não foi verificada fluidez em navegador.

Registros, vínculos, timer de estudo, meta mínima de 25 minutos, glass e separação laboratório/conta foram preservados no código. Esquema de dados permanece `version: 2`. Nenhuma operação de dados no Supabase ou atualização do GitHub externo foi realizada. Recursos históricos permanecem no repositório, sem uso pela montagem atual da Lumos.
