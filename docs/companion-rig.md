> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Lumos articulado — 2026.10.07

Atualização 2026.10.10: a execução atual foi substituída por um único modelo articulado para todas as poses e por caminhada. Este documento registra a implementação anterior; ver [lumos-unified.md](./lumos-unified.md) para o estado atual.
Atualização 2026.10.09: ações de sentar, cheirar, beber e cochilar usam quatro novos atlases com a criatura inteira por quadro, sem cabeça ou orelhas remontadas. O rig abaixo continua nas poses/interações anteriores. A nova animação tem transições por quadros, direção e posição do cenário, descritas em `docs/lumos-activities.md`, com prompts em `docs/lumos-activities-prompts.json`. Caminhada com ciclo de patas continua pendente.

## Arte atual do Lumos

`public/companion/lumos-rig.png` (1536 × 1024 RGBA) e `public/companion/lumos-head.png` (1254 × 1254 RGBA) substituem a aparência anterior sem mudar o esquema de montagem. Edição nativa `image_gen`; prompts: `docs/lumos-art-prompts.txt`. Ambos conservam as duas orelhas no desenho da cabeça. Alfa interno aproximadamente 253/255, sem corpo fantasma. Há RGB em pixels transparentes e uma pequena franja ciano junto dos detalhes. O alfa é preservado e o filtro captura o ciano junto com olhos/cristal.

Comparação de máscaras em alfa ≥128 com os ativos anteriores: corpo 97,0%, cauda 94,6%, descanso 97,2%, cabeça 97,0% de sobreposição. Os limites variaram 1–4 pixels; os recortes e pivôs aprovados foram preservados. A integração foi conferida em renderizações estáticas do SVG real com todos os nove temas, movimentos de cabeça, sono e tamanhos de 56–288 px em fundos claro/escuro. Não é teste de navegador ou interpolação.

## Proveniência da montagem anterior

`public/companion/shadow-rig.png` (RGBA 1536 × 1024) fornece corpo, cauda e descanso. `public/companion/shadow-head-integrated.png` (RGBA 1254 × 1254) fornece a cabeça inteira, incluindo as duas orelhas. Os originais gerados são copiados sem edição do bitmap.

A cabeça integrada foi preparada pela ferramenta nativa `image_gen`, com transparência, usando o sprite original (`shadow-sprite.png`) e o atlas atual (`shadow-rig.png`) como referências de identidade e rosto. Prompt: `docs/companion-head-prompt.txt`. O primeiro arquivo dessa etapa estava incompleto ao retomar a sessão e não foi utilizado; a peça final foi gerada novamente e validada antes da integração.

## Montagem

A montagem compartilha um único SVG com `viewBox="0 0 256 256"`. Corpo, cauda e cabeça usam recortes proporcionais, translações fixas e grupos internos animados. A cauda fica atrás do corpo. A cabeça e ambas as orelhas são **uma única imagem**, com uma única transformação: não há recortes de orelhas sobrepostos ao rosto ou pivôs independentes de orelhas.

A montagem anterior tentava corrigir o encaixe de duas orelhas independentes por posicionamento e pivôs; o proprietário relatou que o problema persistia. Esta versão substitui esse método pela anatomia integrada no próprio desenho.

| Parte do atlas | x | y | largura | altura |
| --- | ---: | ---: | ---: | ---: |
| Corpo e quatro patas | 26 | 74 | 494 | 430 |
| Cauda | 1033 | 9 | 482 | 526 |
| Descanso completo | 970 | 554 | 556 | 434 |

Respiração, cauda, inclinação da cabeça e piscadas continuam. A personalidade acrescenta movimentos finitos de recepção, carinho, acompanhamento de faíscas e observação de objetos; eles atuam na cabeça integrada. A entrega de presentes usa ícones dos objetos na interface, sem modificar a arte. As pálpebras usam a arte `lumos-eyes-closed.png`, editada nativamente, com pelo prata/branco e costura cinza suave. Uma máscara por instância revela somente os dois olhos no mesmo recorte e transformação da cabeça; não estica a textura da pelagem. Os retângulos locais são (32, 39, 22, 27) e (58, 50, 29, 25), com bordas arredondadas e desfoque de 0,45 unidade. O fechamento breve repete a cada 6,4 segundos; o carinho sustenta os olhos fechados e reinicia a máscara com o movimento da cabeça. O prompt exato está em `docs/lumos-eyes-prompt.txt`. A geração varia cerca de um pixel vertical e altera ligeiramente a silhueta fora dos olhos; essas regiões não entram na sobreposição. A inclinação de interação usa uma transição de 450 ms. O foco interrompe o movimento; redução de movimento do aplicativo e do sistema operacional também. `useVisibleMotion` pausa a reprodução fora da tela e em abas ocultas.

## Verificação e limites

Testes executam o componente e o hook reais para verificar ativos, recortes e proporções, uma única imagem contendo cabeça e orelhas em todas as poses em pé, ausência de animações independentes das orelhas, ciclos contínuos, modos de movimento reduzido e pausa por visibilidade. TypeScript e build são verificados antes da publicação.

O SVG real do componente foi renderizado localmente e inspecionado em nove posições de movimento/descanso e cinco etapas da máscara da piscada. Também foram conferidos tamanhos de 56, 64, 80, 104, 240 e 288 pixels em fundos claro e escuro. O recorte da cabeça usa `viewBox="45 160 1195 970"`, mantendo o desenho original e eliminando apenas margem transparente da apresentação. Não substitui testes de interpolação CSS, interação e layout no navegador. A infraestrutura exigida (`control-browser`) não está disponível nesta sessão; não foram realizados testes de navegador ou dispositivo.

A cauda gira como uma peça, sem ossos internos; as patas não caminham e as orelhas acompanham o movimento da cabeça. Caminhada e deformação interna continuam propostas. Registros, vínculos, glass, schema 2 e separação entre laboratório e conta permanecem existentes.
