> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v145.

# Lumos — criatura de luz

Regra de tempo atualizada em 2026.10.10: meta mínima e novos dias de progresso exigem 25 minutos, sem descartar estudos mais curtos nem remover dias, vínculo, memórias e jardim já conquistados. Ver `docs/minimum-study-time.md`.

Atualização de poses em 2026.10.09, base Sites v114 `8019d85faee2af9f5a4965111bcb774223452f33`: quatro sequências nativas para sentar, cheirar, beber e cochilar. Cada quadro contém a criatura inteira, incluindo cabeça e ambas as orelhas; a direção acompanha a planta e o destino da água usa o recorte real da caverna. Cor de tema, redução de movimento, foco estático e estudos/vínculo existentes são preservados. A montagem articulada descrita abaixo permanece nas demais interações. Arte, recortes, testes e limitações em `docs/lumos-activities.md`.

Hábitos físicos e foco na caverna, base Sites v112 `6a9a5b86c337fef622bd5d6c5ae1f8fcb21b68d0`: cinco gestos e cantinho persistente sobre o rig existente, plantinha sem rótulo visível e apresentação alternativa do PortalFocus. Preservam anatomia, temas da Lumos, estudos, cronômetro e resumo. Ver `docs/refuge-focus-habits.md`. Dungeons, disposição dos demais objetos e Nox continuam pendentes.

Continuação do refúgio em 2026.10.08, base Sites v111 `658d867463a761e2d3ded97ae7473d816854dfb1`: botão floral/flor em 6/8 novos dias após o plantio, inscrição e cristal por exame explícito, vegetação/reflexos e lugares consultáveis. Campos opcionais `buddedOn`, `bloomedOn`, `inscriptionReadOn`, `crystalFoundOn`, ainda em version: 2. Nenhum registro/vínculo anterior é reiniciado. Regras, arte e verificação em `docs/refuge-bloom.md`. Conta continua desativada nesta fase de avaliação; controles e dados fictícios ficam no laboratório.

## Experiência

Lumos é a criatura de luz escolhida pelo proprietário: mantém a anatomia quadrúpede, cristal, olhos grandes, orelhas e cauda da companheira anterior, com corpo branco/prata perolado. `public/companion/lumos-rig.png` (RGBA 1536 × 1024) fornece corpo, cauda e descanso; `public/companion/lumos-head.png` (RGBA 1254 × 1254) fornece cabeça e ambas orelhas integradas. Foram editados com a ferramenta nativa `image_gen` a partir dos PNGs anteriores e copiados sem edição determinística do bitmap. Prompts exatos: `docs/lumos-art-prompts.txt`. Os ativos `shadow-*` permanecem referências anteriores, sem uso na criatura atual.

A criatura é montada em um SVG com coordenadas compartilhadas e articulações fixas. A cabeça e as duas orelhas formam uma única imagem e acompanham o mesmo movimento. CSS movimenta as articulações de forma contínua: respiração leve, inclinação da cabeça, cauda oscilante e orelhas acompanhando a inclinação da cabeça. Pálpebras pintadas na pelagem em `lumos-eyes-closed.png` são reveladas por máscaras SVG, com bordas suaves, em uma piscada breve a cada 6,4 segundos. Só as máscaras mudam de altura; a textura do rosto não é deformada. Carinho e chamada inclinam a cabeça com transição suave; comemoração tem oscilação mais expressiva da cauda. As patas permanecem no chão; esta versão não tem caminhada ou troca de quadros. Sono usa o desenho inteiro de descanso. A reprodução pausa fora da tela ou em uma aba oculta. Preferências de movimento reduzido do aplicativo e do sistema operacional interrompem todas as articulações. A arte foi copiada sem alterações. Proveniência, retângulos e limitações: `docs/companion-rig.md`; prompt exato: `docs/companion-rig-prompt.txt`.

Os detalhes cianos da arte são selecionados no SVG por `G + B − 2R`, com máscara limitada pelo alfa original. A cor principal do tema substitui esses detalhes, preservando a luminosidade original e a pelagem neutra. Olhos, cristal, interior das orelhas e cauda acompanham inclusive cores personalizadas. O filtro usa IDs únicos por instância; não altera os arquivos de arte. Há transição de 750 ms da cor, pulso finito no cristal e olhar para baixo quando a cor muda em uma criatura visível. Montagem, restauração, cenas ocultas e foco não repetem essa reação. A prévia em Configurações → Aparência permite ver a troca no momento da seleção. Redução de movimento do app/SO torna a troca imediata e estática; desativar brilho neon oculta as luzes decorativas e conserva a cor do tema e a suavização das pálpebras.

Carinho ilumina suavemente o cristal; um estudo salvo acende um pulso finito; um presente recebe uma pequena faísca saindo do cristal. O descanso continua estático. Essas reações não modificam registros ou progresso. O nome padrão é Lumos; nomes personalizados existentes são preservados. Nox e criaturas de sombra ficam como proposta futura, sem implementação nesta entrega.

O Hub recebe uma presença compacta dentro do centro de comando, preservando a disposição anterior. Seu refúgio é uma página acessível pelo menu, pela criatura e pela orientação inicial. Carinho, Chamar e Observar exibem respostas temporárias gratuitas, sem recompensa de estudo. O usuário escolhe o nome e pode ocultar o mascote no Hub ou no foco. Durante o foco, a pose fica estática e dormindo. As mensagens da criatura aparecem em balões de pensamento acima da cabeça, com duas bolinhas decorativas ligando o balão ao mascote. Hub, refúgio, foco e resultado da sessão usam a mesma apresentação transparente adaptativa; nomes, vínculo e controles continuam separados. O texto do balão permanece no fluxo do layout, sem altura fixa ou corte, e mantém os anúncios acessíveis das interações. Não há animação adicional no balão. Todo texto nos balões usa a voz da mascote: primeira pessoa, curiosidade e carinho, sem cobrança. Falas de descobertas e presentes têm versões próprias em `companionMemoryThoughts`; as descrições históricas continuam narrativas nos cartões e nas memórias. Há falas próprias para recepção, carinho, chamada, hábitos, pistas, ritual e descanso.

## Regras

- Um novo dia compartilhado exige 25 minutos de estudo salvo, somados por data. A manutenção sem revisões disponíveis também usa 25 minutos. Dias, memórias e crescimento confirmados antes da mudança permanecem preservados.
- Somente evidências posteriores ao encontro participam. Registros existentes no momento da inicialização formam uma base silenciosa, sem reescrever ou premiar o histórico anterior.
- Abrir cronômetro, planejar, cadastrar conteúdo, resgatar missão, carinho, registros vazios e datas futuras não avançam a história.
- O tempo salvo de uma sessão parcial também conta. `seconds` prevalece sobre `minutes`, como no histórico de foco.
- Um simulado e suas sessões vinculadas representam um evento. A memória de Dungeon exige resultado com questões, tempo e vínculo a uma chave usada.
- Cada data pode abrir um capítulo, independentemente da quantidade de sessões. Os cinco primeiros dias compartilhados revelam luz, semente, confiança, broto e presente.
- Confiança: três dias; Companheirismo: sete; Sintonia: vinte. Dias podem ser alternados. As memórias conquistadas permanecem durante ausências e correções posteriores.
- Revisão salva de 25 minutos, Dungeon concluída de pelo menos 25 minutos e meta semanal cumprida podem criar memórias adicionais. Objetivos das metas são avaliados separadamente.
- Retorno após pelo menos três dias sem visita exibe um acolhimento. Não há morte, perda de formas, punição de vínculo ou alteração das regras de HP.
- Estudar juntos reaproveita uma recomendação real, mantendo seus vínculos, e propõe uma meta de 25 minutos. Sem alvo cadastrado, oferece um estudo geral com a mesma meta. A confirmação e o salvamento continuam nos fluxos existentes.

## Dados e entrega

`companion` é opcional em `stateSchema`, sem mudança de `version: 2`. Guarda nome, dia do encontro, visita/retorno, visibilidade, IDs da base inicial, dias compartilhados e memórias. IDs e datas duplicados são rejeitados. A inicialização e o progresso modificam somente esse campo. Estudos, relações, fórmulas, saldo e catálogos seguem existentes.

O campo pode ser serializado pela sincronização atual e pelo backup. O roundtrip foi testado com importação/exportação e com o RPC de estudos em Postgres local (PGlite). Não foi realizado teste de gravação em Supabase remoto nem em uma conta real.

Esta entrega habilita a experiência nas demonstrações do laboratório. O roteamento autenticado do Sites passa `companionEnabled={false}` até a entrega externa revisada: evita iniciar um vínculo na conta enquanto o produto do GitHub ainda usa a versão anterior.

Na futura transferência autorizada, incluir o módulo de regras, schema, provider, componentes, arte e integrações de produto. Ativar a experiência no app de conta do produto. Excluir `lib/system/companion-lab.ts`, `components/system/companion-lab.tsx`, a composição condicional de controles em `app.tsx`, as alterações de cenários/roteamento em `phase-preview.ts` e `cloud-app.tsx`, os estilos de controles do laboratório e o teste de fixtures correspondente. Não enviar registros fictícios.

## Verificação

Testes de regras cobrem histórico existente, minutos agregados, capítulos por data, pausas, duplicação de Dungeon, escopo das metas, backup, recomendação e fixtures. Os testes da animação executam o componente e o hook de visibilidade, verificando os três componentes da criatura em pé, desenho completo de descanso, recortes contra as dimensões reais do PNG, proporção, pausa em aba oculta/fora da tela e limpeza dos observadores. Verificam também fechamento dos ciclos de transformação, ausência de troca/fusão de quadros e interrupção de todas as partes nos modos quieto e de movimento reduzido. Testes também verificam que rosto e orelhas compartilham uma única imagem e que não restam articulações ou animações independentes das orelhas. O SVG real do componente foi inspecionado em renderizações locais de seis posições, incluindo inclinação da cabeça, e em seis tamanhos sobre fundos claro e escuro. TypeScript e build são verificados antes da publicação. A infraestrutura exigida de navegador (`control-browser`) não está disponível; não foram feitos testes em desktop/celular ou interações em navegador. A reprodução ainda exige revisão em navegador.

## Possíveis próximas versões

Novas histórias, formas evoluídas desenhadas, sequências com mais quadros e transições entre estados, personalização de cores da própria arte, mais objetos e companheiros. São propostas, não funcionalidades desta entrega.


## Personalidade e exploração — laboratório 2026.10.06

Implementado nesta etapa:

- Recepção no Hub e no refúgio uma vez por superfície, dia, jornada e aba, após a criatura entrar na área visível. Usa sessionStorage com alternativa em memória; não escreve no histórico de estudos. Depois de uma pausa, a mensagem acolhe o retorno sem perda de vínculo.
- Carinho gratuito com três respostas, fechamento breve dos olhos e inclinação à esquerda ou à direita conforme o toque. O botão por teclado tem direção previsível. A cabeça e ambas as orelhas continuam uma única peça; não foram reintroduzidas orelhas independentes.
- Hábitos no refúgio: observar uma faísca, o broto e a lanterna; ouvir caminhos encontrados e sinais dos próximos recantos. O primeiro hábito espera 22 segundos após a recepção; dura seis segundos e deixa 26 segundos de intervalo. Observar permite conferir os hábitos imediatamente. Eles param durante interações, foco, invisibilidade e redução de movimento do aplicativo ou do sistema operacional.
- Ritual visual ao salvar um estudo novo, no Hub, refúgio e resultado da sessão. O evento de apresentação dura sete segundos e fica fora do backup. Edições, resgates diários, recarregamento e restauração não criam eventos novos. Uma sessão curta pode receber a reação visual; novos marcos exigem 25 minutos agregados na data.
- Três novos presentes com histórias: folha luminosa (9 dias de estudo), pedra do caminho (12) e runa do reencontro (16). A entrega usa um símbolo do objeto junto da companheira; a história pode ser revista na coleção. São objetos simbólicos, sem custo ou bônus de XP/gold.
- Três recantos: recanto das faíscas (6 dias), passagem do musgo (10) e biblioteca esquecida (14). Há pistas a partir de dois dias antes do marco. Explorar leva a companheira para uma ambientação do recanto no próprio painel, apresenta sua história e permite voltar ao refúgio. Não é uma fase com caminhada, mapa ou combate.

Os novos marcos enriquecem relacionamentos existentes a partir de seus próprios `studyDays`, mantendo as datas originais do sexto/nono/etc. encontro. As seis novas memórias ampliam o enum opcional e o limite de 11 para 17 memórias em `version: 2`; não há novo campo obrigatório ou tabela. Backups anteriores continuam válidos. O roteamento de contas permanece com a experiência desabilitada durante a revisão no laboratório.

Cenários adicionais exclusivos do laboratório mostram os dias 6, 9, 10, 12, 14 e 16. Não transferir seus controles ou registros fictícios ao GitHub.

Verificações desta etapa incluem progressão em dias alternados, atualização de vínculos antigos, unicidade de presentes, datas, ausência de recompensas por interação, preservação de registros, roundtrip do backup/payload, eventos de estudo, uso único da recepção e limpeza dos temporizadores/observadores. Foram verificadas renderizações SSR do componente nos cenários 0, 4, 6, 9, 10, 12, 14, 16 e 20, com nome longo e foco, e posições estáticas do SVG real usando transformações dos keyframes CSS. A infraestrutura exigida de navegador continua indisponível; essas verificações não representam testes de reprodução, layout desktop/celular ou interação em navegador.


Verificação do Lumos: SVG real renderizado estaticamente nos nove temas (incluindo um fundo claro), inspeção de posições de movimento/sono e tamanhos de 56 a 288 px, testes do hook de troca com tempo virtual, redução de movimento, visibilidade e limpeza. A inspeção estática não verifica transições em navegador. A infraestrutura exigida de navegador continua indisponível nesta sessão.


## Revisão de olhos e interface — 2026.10.07

`public/companion/lumos-eyes-closed.png` (1254 × 1254 RGBA) foi preparado por edição nativa `image_gen`, com prompt exato em `docs/lumos-eyes-prompt.txt`, e copiado sem edição do bitmap. A geração tem pequenos desvios fora dos olhos; apenas as áreas oculares são reveladas sobre a cabeça original. Rosto, nariz, boca, cristal e orelhas continuam na arte aberta. O carinho mantém a expressão fechada e reinicia as máscaras junto do movimento da cabeça a cada interação. As máscaras têm IDs estáveis e únicos por criatura.

A opção de brilho neon antes removia o filtro de cor do Lumos junto dos efeitos decorativos. A cor estrutural e a borda das pálpebras agora têm exceções específicas. A coleção de objetos sob a criatura passa a ocupar uma linha normal da grade, com quebra de linha; não depende de uma reserva fixa de altura. Halo e faíscas ficam ancorados na criatura, sem depender da altura do balão.

Verificação desta revisão: decodificação completa dos três PNGs, cinco etapas estáticas da piscada, nove posições de movimento/descanso, nove cores de tema e seis tamanhos em fundos claro/escuro; renderizações SSR com nome longo, nove fases e foco; teste da repetição do carinho mantendo as referências SVG estáveis. A suíte completa, TypeScript e build são executados antes da publicação. A infraestrutura de navegador exigida continua indisponível; não houve verificação de layout nas larguras de 320–390 px/desktop, diálogos ou reprodução interativa em navegador.


## Chão e luz da caverna — correção, 2026.10.08

O fundo atual usa `public/companion/refuge-cave-soil.png`: edição nativa image_gen com chão de terra no primeiro plano, preservando visualmente lago, abertura e inscrições. O fundo anterior continua como referência da edição. Prompt exato em `docs/refuge-cave-soil-prompt.txt`. Todos os sprites ambientais recebem uma única aplicação do filtro compartilhado do horário; a planta e as prévias do painel lateral acompanham a fase visível da caverna. O foco usa o mesmo fundo e os mesmos valores. Sem mudar registros, marcos ou locais do jardim. Detalhes e limites de verificação em `docs/refuge-ground-lighting.md`.

## Caverna do refúgio — primeira entrega, 2026.10.07

A área principal agora contém uma caverna ilustrada, lago, musgo e pedras com inscrições sutis. Lumos e seu balão são elementos separados da arte; o balão e a criatura ocupam linhas normais da grade, que pode crescer com textos longos. A arte usa recorte central no celular para preservar a abertura, o lago e o piso. Os recantos existentes conservam sua apresentação anterior nesta etapa.

Arte: `public/companion/refuge-cave.png`, RGB opaco 1536 × 1024, uma geração nativa `image_gen`, copiada sem edição do bitmap. Prompt exato: `docs/refuge-cave-prompt.txt`. Iluminação usa filtros e camadas de cor em CSS, sem substituir ou deformar a arte. A opção de brilho neon conserva esses filtros estruturais. O balão mantém o glass adaptativo com uma camada adicional de contraste sobre a imagem; alto contraste usa o fundo sólido da preferência.

O seletor de iluminação reutiliza Radix Select. `preferences.refugeLighting` é opcional e aceita `auto`, `dawn`, `day`, `dusk`, `night`; ausente significa automático. Os intervalos locais são 05–08 amanhecer, 08–17 dia, 17–19 pôr do sol e 19–05 noite. São faixas de ambientação, sem cálculo astronômico ou localização. O hook inicia em dia no SSR e atualiza após a montagem no cliente; acompanha a hora a cada minuto, para em abas ocultas e atualiza ao retornar. A escolha manual encerra o temporizador. Horário e iluminação nunca criam estudo, memória ou crescimento.

Verificado nesta entrega: 223 testes, TypeScript, SSR do componente real em nove fases com nome longo e foco, e nos cinco modos de iluminação com o Select real. Inspecionadas composições estáticas com a arte e o SVG real do Lumos em quatro iluminações, versões horizontais e recortes centrais verticais. Essas composições usam matrizes equivalentes aos valores dos filtros CSS; não incluem a reprodução de CSS no navegador, o balão, os controles ou as camadas de gradiente. A infraestrutura exigida de navegador (`control-browser`) continua indisponível. Não foram realizados testes de layout em 320–390 px/desktop, texto a 200%, menus ou interação no navegador. Build e pacote de publicação são verificados antes de publicar.

Crescimento visual das plantas, primeira flor, novos movimentos no ambiente, foco imersivo, companhia nas Dungeons, posicionamento de objetos e Nox continuam pendentes conforme `docs/refuge-plan.md`.


## Refúgio imersivo e nome dos cenários — 2026.10.08

Base: Sites v109, fonte `4e10196cac89acf6244b67854ad4bdf6047af490`. A rota Seu refúgio ocupa toda a largura e ao menos a altura dinâmica da tela. Menu lateral, navegação móvel, cabeçalho, HUD e faixas de demonstração são desmontados enquanto essa rota está ativa e voltam ao sair. Não usa a API de fullscreen do navegador. Conteúdo maior pode rolar para acomodar textos e telas baixas. A caverna cobre o fundo; controles e balão usam glass neutro, sem a camada de cor predominante do tema. Os detalhes do Lumos continuam acompanhando o tema.

Ações gratuitas, Estudar juntos, iluminação e Voltar ao Sistema estão no cenário. História e refúgio abre um painel Radix Sheet com vínculo, renomeação, cinco encontros, opções, caminhos, objetos, memórias e os controles exclusivos do laboratório. Explorar e lembrar um presente fecham o painel para mostrar o pensamento da criatura. Os recantos usam a caverna como fundo comum e mantêm sua localização e narrativa; artes próprias dos recantos continuam pendentes. Estudar a partir do painel aguarda o encerramento do escopo de foco do Sheet antes de abrir a preparação/retomada existente. O estudo continua usando a recomendação real e as mesmas regras de salvamento.

A origem do nome Nox eram as fixtures antigas. Cenários novos agora gravam Lumos. Na aplicação pronta, uma correção limitada a `demo`/`preview` troca somente o nome exato Nox por Lumos, sem recriar a companheira, seus estudos, dias ou memórias. Contas e outros nomes personalizados não passam por essa correção. O esquema permanece version: 2, sem nova tabela ou operação remota no Supabase.

Verificação: 224 testes passaram, incluindo correção isolada do nome com preservação integral dos demais dados. SSR do componente real com Sheet/Select em nove fases, nome longo, foco e cinco iluminações confirmou cenário e controles, com o painel fechado fora da cena. Como portais não aparecem no SSR, os conteúdos do Sheet foram também renderizados em linha em um harness para conferir presença de todas as seções e ausência de mudanças no estado. Callbacks reais em VM verificaram fechamento antes do estudo, entrega única da recomendação, exploração/carinho sem mudanças nos registros e saída para o Hub. A árvore real de SystemShell, com providers/efeitos simulados, confirmou menus e HUD ausentes no refúgio e restaurados no Hub. Isso não substitui interação em navegador.

A infraestrutura exigida de navegador continua indisponível. Não foram realizados testes visuais de desktop/celular 320–390 px, texto a 200%, reprodução, foco de teclado ou diálogos no navegador. TypeScript, build e integridade do pacote são verificados antes da publicação.


## Primeiros estágios da flor — 2026.10.08

A continuação após os cinco encontros acrescenta outra semente, escolha entre três lugares, plantio, broto após dois novos dias de estudo e folhas após quatro. A planta é um raster original em quatro estágios, inserido na mesma linha do piso que Lumos. O nome, a primeira história, o vínculo, as memórias e os estudos existentes permanecem. As lembranças do jardim têm datas próprias; uma correção com data passada não altera a data de um estágio já conquistado. O campo opcional companion.refuge acompanha version: 2, sem nova tabela ou operação remota. Cenários fictícios e verificações estão em docs/refuge-growth.md. Floração, inscrição, hábitos físicos e os demais trechos do plano ainda estão pendentes.

## Amanhecer e pôr do sol — 2026.10.13

O amanhecer mostra o sol subindo suavemente atrás das montanhas; “Pôr do sol” mostra o disco descendo e ficando parcialmente oculto pela linha da paisagem. São animações de ambientação de 32 segundos, executadas uma vez ao entrar na fase, com posição final estável e sem movimento quando a preferência de movimento reduzido está ativa. As duas composições usam o mesmo recorte de céu para preservar a caverna, as árvores e as montanhas. O identificador persistido `dusk` foi mantido para preservar backups e escolhas anteriores. O céu preto estrelado e a iluminação da Lumos à noite continuam na fase `night`.

Verificação desta entrega: TypeScript, build Vinext e 331 testes passaram. Inspecionadas renderizações dos SVGs reais com a paisagem, nos pontos inicial e final dos dois percursos, em composições de celular e desktop; os testes verificam os recortes de 320–390 px e a oclusão pela paisagem. A animação CSS e os controles não foram exercitados em navegador ou em um celular real nesta sessão.


## Lua e pôr do sol baixo — 2026.10.13

A noite recebe uma lua com relevo discreto e halo suave, dentro do recorte do céu de cada composição. O halo acompanha a opção de brilho; a lua, as estrelas e a iluminação escura da Lumos continuam visíveis. O sol do pôr do sol começa mais baixo e termina quase oculto pela paisagem, preservando um arco luminoso. Amanhecer, horários locais, nomes persistidos e dados da conta permanecem os mesmos.

Verificação desta entrega: TypeScript, build Vinext e 335 testes passaram. A cadência foi exercitada no hook real com tempo, visibilidade e preferências controlados; lua e pôr do sol foram inspecionados em renderizações dos SVGs reais com a paisagem, em celular e desktop. Os recortes de 320–390 px, a oclusão pela paisagem e a iluminação noturna da Lumos passaram nos testes. Não houve teste de animações, controles ou layout em navegador/celular real nesta sessão.
