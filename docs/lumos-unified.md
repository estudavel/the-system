> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Lumos uniforme e caminhada — revisão de 2026.10.10

Implementação histórica da v121. Substituída pela reconstrução com desenhos completos em [lumos-rebuilt.md](lumos-rebuilt.md), após o proprietário rejeitar visualmente o corpo segmentado.

## Correção após a publicação v120

Fonte conferida: Sites v120, `5472d60dfd17fc7c484df6bfe0c9b06aa219a79a`, e AGENTS.md atual. O proprietário relatou problemas na Lumos, no detalhe semelhante a uma sobrancelha e preferiu o colar anterior. A revisão restaura o colar prateado ornamentado com cristal maior, remove a marca inclinada acima do olho e usa pálpebras curvas finas. Caminhadas e ações continuam disponíveis.

A máscara anterior escalava de uma origem inadequada; durante o fechamento podia mostrar a pálpebra acima de parte da íris. Agora o recorte dos olhos é fixo e a revelação muda apenas a opacidade, sem mover ou comprimir a textura. Uma segunda proteção de recorte impede que qualquer máscara alcance a testa. A interpolação entre duas soluções opostas de joelho encurtava os segmentos no meio do cochilo/alongamento; agora o sentido das articulações permanece constante, os ossos mantêm comprimento e cada recorte de pata mantém tamanho. Poses e sobreposição foram ajustadas para esconder os encaixes e conservar o volume do corpo. A amplitude do passo diminui na chegada e aumenta na saída, evitando a troca brusca entre caminhada e repouso. Mudanças somente de orientação também atualizam o destino.

Arte editada nativamente com `image_gen.imagegen`: atlas atual como alvo e rig anterior como referência exclusiva do colar. Prompt exato em `lumos-repair-prompt.txt`. PNG copiado integralmente; `scripts/register-lumos-rig.py` somente mede os nove componentes e gera recortes SVG. Conversão WebP lossless: 1.008.784 bytes, comparados aos 1.655.852 do PNG. A anatomia abaixo descreve a implementação preservada, com estas correções substituindo a simplificação visual da v120.

Base conferida: laboratório Sites v119, fonte `76ab0fd7b964a2e740d2f71ba33e8bd3b10bb64d` e seu AGENTS.md. O proprietário aprovou a revisão visual completa discutida e acrescentou caminhada até os destinos. Esta entrega substitui a mistura entre rig principal e quatro atlas de personagens redesenhados. Sem consulta ou atualização do GitHub nem alteração de dados no Supabase nesta etapa.

## Implementado

Um modelo ilustrado 2D atende todas as superfícies da companheira e suas ações: Hub, encontro, temas, carinho, presentes, refúgio e foco. Cabeça e ambas as orelhas continuam uma peça; corpo, cauda, segmentos das patas, proporções, acabamento e cor vêm da mesma arte. Pelo claro e detalhes na cor do tema, com colar prateado e cristal maior. O brilho decorativo é independente da cor estrutural.

Sentar, cheirar, beber, cochilar, levantar e se alongar usam alvos contínuos das articulações. A figura inteira deixa de ser substituída por diferentes ilustrações ao iniciar uma ação. As pálpebras nativas são reveladas por opacidade somente nos olhos, na mesma cabeça; o rosto e sua textura não são comprimidos durante a piscada. As partes de pelo se sobrepõem nos pontos de conexão. Movimento discreto de respiração, cabeça e cauda usa o mesmo modelo.

A caminhada alterna quatro patas, com 60% de apoio e 40% de avanço levantado. A fase é calculada pela distância percorrida em relação ao tamanho da criatura; parar o deslocamento para o ciclo das patas. Duas articulações por pata acompanham os apoios. Há ida e volta antes/depois da flor/planta, lago e pedra; mudanças do cantinho salvo, entrega de lembranças e visitas aos recantos também usam caminhada. A orientação acompanha o percurso. Retornar de um recanto caminha até o cantinho escolhido.

Uma ação chega em pé, se acomoda, faz o gesto, se levanta e volta. Interromper uma pose conserva o último local e a atividade anterior durante a saída para a postura em pé. O tempo de percurso depende da distância e tamanho do ator. A respiração é contida e os movimentos expressivos ficam nas interações. O cochilo fecha os olhos e recolhe as patas/cauda. O beber inclui pequenas lambidas e movimento discreto para engolir; cheirar inclui pequenos movimentos do focinho. Os rituais de entrada/resultado usam alvos contínuos do mesmo modelo.

O ator e o desenho atualizam localmente; o painel completo do refúgio não é atualizado a cada quadro de caminhada. Um ativo compartilhado serve todas as poses, com decode compartilhado e fallback PNG. A versão WebP lossless atual tem os tamanhos descritos na revisão acima. A versão anterior do WebP está preservada no histórico Git, sem ser distribuída junto ao ativo atual. As demais artes históricas não são solicitadas pelo novo desenho.

## Anatomia e referência

Arte gerada nativamente por `image_gen.imagegen`, em uma solicitação, com a cabeça anterior como referência de identidade. Prompt exato em `lumos-unified-prompt.txt`. O arquivo foi copiado integralmente para `public/companion/lumos-unified-rig.png`; nenhuma pintura, remoção de fundo ou alteração de pixels foi feita por scripts. A conversão lossless conserva alfa e todas as cores visíveis.

`lib/system/lumos-rig-registration.json` mede os nove componentes nativos e seus envelopes de recorte: cabeça aberta, expressão fechada, torso, cauda, duas partes da pata dianteira, duas partes da pata traseira e referência montada. A geração não respeitou uma grade perfeitamente regular; os recortes isolam cada peça mesmo quando retângulos se sobrepõem. A expressão fechada é aplicada somente aos olhos, pois a geração não conserva cada pixel da cabeça duplicada. `lumos-rig.ts` fixa dimensões, proporções, conexões e alvos; essa é a referência comum para novas ações.

`lumos-model-reference.png` é uma prancha de 20 quadros do componente real, incluindo posições intermediárias de deitar, alongar, beber e diminuir o passo. O modelo de execução mantém uma câmera em três quartos e usa espelhamento integral para direção. `lumos-design-views.png` é uma referência histórica de anatomia da v120, com o colar simplificado antigo; não representa o acabamento atual. A execução usa espelhamento integral, sem giro tridimensional. Os percursos atuais são trechos sobre o cenário, sem navegação por obstáculos.

## Dados e controles

Nenhum campo novo no estado ou backup. Schema `version: 2`, registros acadêmicos, vínculos, conquistas, crescimento, nomes e cantinho persistido preservados. Gestos/caminhada não concedem XP, ouro ou dias de crescimento. A meta mínima de 25 minutos e o timer/salvamento existente não mudam. Não há morte, punição ou perda de vínculo por ausência.

Movimento reduzido do aplicativo e do sistema operacional mostra poses estáticas; sem caminhada ou animação decorativa. Interação manual estática termina pelo prazo da ação. Aba oculta/ator invisível pausa o relógio sem acumular tempo ausente. Foco e ritual interrompem o deslocamento; sair deles não reproduz uma ação antiga. Observadores e RAF são limpos ao sair. Os controles do laboratório continuam separados das contas.

## Verificação e limites

Testes do componente real renderizado em SVG/raster verificam um único ativo/cabeça em todas as ações, peças completas e ausência de cortes nos limites. A nova regressão raster compara olhos abertos, intermediários e fechados: nenhuma alteração fora dos olhos e ambas as íris cobertas ao fechar. Regressões matemáticas verificam comprimentos constantes de ossos e recortes, volume do torso, continuidade das patas ao parar e atualização de orientação. Os testes existentes preservam interrupções, destinos em 320/360/390/1440 px, rituais, pausa/retomada, limpeza de RAF e dados. Alfa e pixels da compressão são comparados ao original. Suíte completa: 283 testes passaram, zero falhas. TypeScript e build de Sites passaram.

Não há `control-browser` disponível, exigido pelo perfil de Sites. Não foram realizados testes de reprodução, FPS, toque, teclado, diálogos ou layout em navegador/dispositivo. As renderizações, a inspeção das artes e a geometria sintética não substituem essa revisão. Conferência visual da publicação no navegador permanece pendente.
