> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# A primeira flor e a caverna viva — 2026.10.08

Atualização em 2026.10.10: a regra atual é 25 minutos salvos agregados por dia, preservando os marcos confirmados. As referências a cinco minutos abaixo descrevem a entrega histórica. Ver `docs/minimum-study-time.md`.

Base conferida: Sites v111, fonte `658d867463a761e2d3ded97ae7473d816854dfb1`. Pedido: implementar os itens 1 e 2, completando a primeira flor e a caverna viva. Mantém o refúgio em tela inteira, glass neutro, Lumos com cabeça/orelhas integradas, interações, relógio, história, estudos e vínculo existentes. Dados de laboratório permanecem isolados; nenhum GitHub externo foi atualizado.

## Percurso implementado

A planta preserva os marcos anteriores e continua pelo mesmo ledger de datas únicas de estudo após o plantio: broto em 2, folhas em 4, botão floral em 6, primeira flor em 8. Cinco minutos de estudo salvo agregados por dia qualificam um dia, sem exigir sequência. Plantar, visitar, fazer carinho ou examinar não acrescenta minutos, XP ou moedas. A data de plantio não conta. Foco aberto, resgate diário, registros vazios ou futuros não produzem crescimento.

A flor revela a inscrição atrás do lago: “A luz que você cultiva revela caminhos que antes dormiam.” Investigar inscrição abre o painel da caverna na pedra. Decifrar com Lumos guarda a data e abre Procurar na nascente. Encontrar cristal guarda uma segunda data e conserva o cristal no refúgio. Abertura do painel/SSR não faz essas gravações. Repetir o exame não muda a data nem cria novos marcos. Enquanto há foco/Dungeon ativos, os exames de descoberta e o plantio são bloqueados. Visitantes passam pelo controle de acesso existente. Falhas de gravação deixam a descoberta disponível para nova tentativa.

O botão Examinar caverna permite observar lago, musgo, pedra e cristal, com Radix RadioGroup e falas em primeira pessoa. Cristal indisponível fica bloqueado; uma seleção antiga de cristal volta ao lago se um cenário inicial for carregado. Observar com Lumos fecha o painel e usa o balão existente. A abertura pelo objeto/pelo botão da caverna direciona o foco ao conteúdo e retorna ao botão conectado ao fechar; passagem interna da planta para a inscrição mantém o painel aberto. A preparação de estudo continua esperando o fechamento do foco modal anterior.

O cenário amplia o musgo aos dois dias, ganha mais vegetação aos quatro e flores na floração. A memória weekly existente também faz flores nascerem; usa a regra real de meta por objetivo já implementada em companion.ts, incluindo o baseline de metas e evidência da jornada. Nenhuma nova contagem de metas/recompensas. Pausas e correções conservam o ledger e as lembranças, portanto não removem a flora conquistada. Reflexos são gradientes de luz sobre a imagem do lago, discretos, com animação lenta. Redução de movimento e foco deixam a cena quieta; fora da tela a animação pausa; brilho desligado oculta o reflexo adicional, preservando o filtro de horário da flora. A luz pintada nos bitmaps continua parte da arte original.

## Compatibilidade

`version: 2` permanece. Em `companion.refuge.planting`: `buddedOn` e `bloomedOn` opcionais e anuláveis. Em `companion.refuge`: `inscriptionReadOn` e `crystalFoundOn` opcionais. Backups sem os campos continuam válidos; sincronização preenche os novos marcos quando o ledger já tiver os dias necessários, usando a data em que o marco é reconhecido e preservando lembranças anteriores. Validação rejeita marcos inconsistentes, inscrição anterior à floração e cristal anterior à inscrição. Não há tabela, SQL, migração ou chamada remota de estudos. A ativação para contas continua desabilitada nesta avaliação.

Os dez cenários do jardim são seed, planted, sprout, leaves, bud, bloom, inscription, crystal, weekly e paused. O cenário weekly usa uma meta e objetivo fictícios com prefixo companion-lab:, arquivado e separado, sem alterar a meta pessoal. Trocar cenário remove apenas a meta fictícia e sessões anteriores de demonstração; mantém os estudos e metas fora desse prefixo. O objetivo fictício arquivado é reutilizado, sem duplicação. Não transferir esses fixtures ao GitHub ou às contas.

## Arte

Duas chamadas nativas de image_gen, uma por atlas, sem variantes, repetição ou edição do bitmap. Originais copiados integralmente:

- `public/companion/refuge-bloom-atlas.png`, 1536×1024 RGBA. Prompt exato: `docs/refuge-bloom-prompt.txt`. SHA256 `fd5edec90c3421143555249b2347fef904f541018d6dce7fa9282436dc39aa26`.
- `public/companion/refuge-discoveries-atlas.png`, 1536×1024 RGBA. Prompt exato: `docs/refuge-discoveries-prompt.txt`. SHA256 `6f23d75a3a2ac7bfa8d32f3480c5ffc8ca32ca2277acedcacadba98373c3f1c9`.

Os objetos gerados ultrapassaram a divisão y512 do pedido. A apresentação ajusta as janelas e aplica clipPath, impedindo fragmentos de células vizinhas mesmo com área externa de proporção diferente. Não modifica o raster: botão (0,0,768,610), flor (768,0,768,610), musgo (0,620,768,404), flores (768,620,768,404), pedra (0,0,768,545), inscrição (768,0,768,545), cristais (0,550,768,474). A semente/broto/folhas continuam no atlas anterior. Plantas, pedras e cristais não são desenhados em CSS/SVG; o SVG só recorta os bitmaps. No cenário, o objeto de inscrição/cristal no primeiro plano é um acesso ilustrado à descoberta atrás do lago.

## Verificação realizada

233 testes passaram: inclui crescimento 6/8, exames em ordem e sem duplicação, preservação de dados/recompensas, pausas, correções, payload/restauração, backups da v111 e rejeição de cronologia inválida. TypeScript sem erros. SSR com componentes reais e RadioGroup/Select/Sheet: nove encontros anteriores, cinco iluminações, nome longo e foco; dez cenários de jardim, três posições e seis estados de caverna × quatro elementos. Conteúdo de portal renderizado em linha num harness, não por interação. SSR não escreve dados.

Callbacks reais conferidos em VM: controles de local/plantio, observação, fechamento antes de preparação do estudo e saída; gravação da inscrição seguida do cristal, acesso de visitante, falha de gravação sem desbloqueio, ausência da ação repetida e bloqueio durante foco. Provider/efeitos simulados. Ambas as PNGs foram completamente decodificadas e sua transparência/dimensões conferidas. As janelas SVG reais foram rasterizadas apenas para inspeção de recortes; os arquivos de produção permaneceram inalterados.

Infraestrutura de navegador exigida indisponível. Não houve teste real de layout em 320–390px/desktop, texto a 200%, animação, teclado/foco ou dispositivo. SSR e callbacks simulados não substituem essa verificação. Build e integridade do pacote são conferidos antes da publicação.

## Próximas implementações

Pendentes: hábitos físicos/poses de Lumos junto da água, planta e presentes; foco completo dentro da caverna; companhia nas Dungeons; disposição dos demais objetos e arte dos recantos; expansão da iluminação por tema/descoberta; Nox e sombras, com critérios de domínio ainda a definir.
