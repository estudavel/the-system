> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# A primeira flor — semente e primeiros estágios, 2026.10.08

Atualização em 2026.10.10: a regra atual é 25 minutos salvos agregados por dia, preservando os marcos confirmados. As referências a cinco minutos abaixo descrevem a entrega histórica. Ver `docs/minimum-study-time.md`.

Base desta entrega: laboratório Sites v110, fonte `ff30c81ae87953c0e090952c7b3d4841acd0b62b`. A implementação usa o refúgio em tela inteira e preserva menus ocultos, controles neutros, Lumos, primeira história, vínculo, lembranças, sete objetos e os recantos existentes.

## Implementado

Depois dos cinco encontros da história inicial, Lumos encontra outra semente perto do lago. É a continuação daquela história, sem renomear, apagar ou reiniciar a semente e o broto já conquistados. Relacionamentos antigos elegíveis recebem a nova semente ao carregar/sincronizar; seu histórico anterior não vira crescimento retroativo.

O usuário escolhe uma posição: perto da entrada, na terra firme à margem do lago ou no cantinho de Lumos. Os lugares são equivalentes para o progresso. A escolha é salva e muda a posição do objeto no primeiro plano da caverna. A planta pode ser examinada por botão no cenário ou no painel História e refúgio. O painel reutiliza Radix RadioGroup; a abertura pelo objeto dá foco ao jardim e o fechamento devolve o foco ao objeto quando ele permanece conectado.

Estágios desta entrega:

- Semente encontrada: disponível depois da história de cinco encontros, aguardando escolha de lugar.
- Semente plantada: zero ou um novo dia de estudo após o plantio, com uma pequena ponta de luz visível.
- Primeiro broto: dois novos dias de estudo, com duas folhas.
- Planta jovem: quatro novos dias de estudo, com quatro folhas.

Cinco minutos de estudo salvo, agregados por data, continuam qualificando um encontro. O plantio não cria estudo ou recompensa. Só datas posteriores à data do plantio contam para o jardim, inclusive quando um estudo já tinha sido feito naquele dia. Mais sessões na mesma data não repetem o crescimento. Dias podem ser alternados. Foco aberto, tarefas planejadas, resgates diários, registros vazios e datas futuras não avançam o jardim.

O crescimento usa o ledger existente de dias da companheira; não cria um segundo contador de minutos nem duplica sessões de Dungeon vinculadas. Datas de crescimento são únicas. Estudos registrados depois com data passada podem qualificar uma nova data posterior ao plantio, mas não alteram a data de uma lembrança já alcançada. A data de cada estágio registra quando ele foi alcançado; restauração, edição e pausas conservam os estágios e as lembranças. Não há morte, perda de vínculo ou custo para cuidar da planta.

## Dados

Campo opcional `companion.refuge`, ainda em `version: 2`:

- `seedFoundOn`: data da nova descoberta.
- `planting`: null até plantar; depois contém `location`, `plantedOn`, `growthDays`, `sproutedOn`, `leavesOn`.

Validação rejeita locais desconhecidos, plantio anterior à descoberta, datas de crescimento duplicadas/fora de ordem/anteriores ou iguais ao plantio, datas sem vínculo com `companion.studyDays` e marcos incompatíveis com o crescimento. Backups sem esse campo continuam válidos. O payload e backup existentes preservam o campo. Não há nova tabela, migração SQL ou operação remota de dados. A experiência continua desabilitada no roteamento das contas enquanto é revisada no laboratório.

Os cenários de laboratório mostram semente encontrada, semente plantada, primeiro broto, novas folhas e jardim após pausa. Eles preservam registros fora do prefixo `companion-lab:` e substituem apenas as sessões fictícias da companheira e sua jornada de demonstração, como os cenários anteriores. São exclusivos do Sites e nunca devem ser transferidos para uma conta ou o GitHub.

## Arte e verificação

Arte de produção: `public/companion/refuge-growth-atlas.png`, 1536 × 1024 RGBA, criada por uma chamada nativa de `image_gen`, copiada sem edição do bitmap. Prompt exato em `docs/refuge-growth-prompt.txt`. É um atlas de quatro células 768 × 512, recortado somente na apresentação SVG: semente (0,0), plantada (768,0), broto (0,512), folhas (768,512). A geração contém halos suaves nas margens; eles permanecem na arte original. A geometria da planta não é desenhada em código. O SVG só apresenta a janela do raster original.

Verificado: 229 testes passaram, incluindo cinco testes novos de crescimento, compatibilidade, restauração, datas, correções e cenários. PNG completamente decodificado, dimensões/alpha e janelas conferidos. SSR do componente com os nove cenários anteriores, nome longo, foco e cinco iluminações; cinco cenários do jardim e três posições. Painel fechado ausente da cena; seu conteúdo também foi renderizado em linha num harness, porque portais Radix não são renderizados no SSR. Radix RadioGroup real apresentou as três opções e os estados. A verificação SSR não modifica os estudos. Callbacks reais em VM conferem os fluxos existentes de estudo/saída e a nova escolha de local, plantio salvo, fechamento somente após sucesso, preservação dos estudos, observação em primeira pessoa, falha de salvamento mantendo a escolha aberta e acesso do visitante. Providers/efeitos foram simulados; não é interação em navegador.

A infraestrutura exigida de navegador continua indisponível. Não houve verificação visual de layout em 320–390 px/desktop, texto a 200%, interação, transições ou foco de teclado no navegador. TypeScript, build e integridade do pacote são verificados antes de publicar.

## Próximo trecho da jornada

Continuação implementada em 2026.10.08: botão floral, flor aberta, inscrição, cristal da nascente, vegetação, reflexos e exame dos lugares. Regras e verificação em docs/refuge-bloom.md. Permanecem pendentes os movimentos físicos de Lumos em volta da planta; foco dentro da própria caverna; companhia nas Dungeons; disposição dos demais objetos; artes próprias dos recantos; expansão de iluminação; Nox e sombras com requisitos de domínio ainda a definir.
