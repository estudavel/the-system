> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Margem, percursos, foco e paisagem — 2026.10.11

Base: Sites v128, fonte `b90418cd5bceec877d81a28e696ac68ad860bef8`, com AGENTS.md atual. Trabalho no laboratório, sem mudança do GitHub, conta, estudos ou esquema version 2.

## Alterações

1. A posição de chegada ao lago é diferente da posição final de bebida. Os quadros completos se alinham pela pata de apoio durante o abaixar/levantar. Os dois últimos quadros da bebida mantêm a mesma posição para evitar deslocamento do corpo a cada lambida. A boca continua na água; a chegada, a saída e as interrupções também são conferidas.
2. O percurso consulta a margem durante o planejamento e durante cada amostra da caminhada. A referência de escala passou da borda vazia do desenho para o apoio em 224/256. Percursos preservam a velocidade em larguras de corpo e usam comprimento do caminho; os pontos de descanso e o ator inteiro são limitados ao recorte visível.
3. Hábitos físicos automáticos recebem identidade própria e terminam com a conclusão da jornada. O prazo nominal não corta caminhada/retorno. A pausa entre hábitos começa após a conclusão; ações de texto mantêm seu prazo. Foco, interação, painel e visibilidade continuam cancelando o hábito automático. No modo sem movimento, ações manuais mantêm o prazo de apresentação.
4. Ao entrar em foco, Lumos levanta quando necessário, caminha ao descanso e deita. O estudo começa normalmente; não espera a caminhada. A pose repousada fica estável, sem relógio de quadros rodando. Uma celebração de estudo que começa com Lumos já acomodada mantém esse ponto e não repete o cochilo depois de terminar. Mudanças de geometria preservam o apoio antes de refazer o caminho. Removido o deslocamento independente de 64% para 68% no celular; saudações não levantam o corpo do chão.
5. Paisagem, água, planta e criatura compartilham um mundo na proporção original da pintura. O enquadramento usa escala uniforme e recorte, incluindo escolha da composição pela proporção disponível. Controles e foco permanecem no espaço da tela. Planta e descobertas são mantidas visíveis no recorte. Não houve nova pintura nem alteração do modelo, orelhas, colar, nome, temas, mix de som ou animações da água.

## Verificação

Os testes renderizam o SVG real e identificam bordas opacas das patas, excluindo as sombras. Conferem terra nas fases de chegada, abaixar, beber, levantar, retorno e recuperação após interrupção. Conferem também flor em três posições/cinco etapas, sentar e cochilar. A boca dos dois quadros de bebida continua sendo verificada sobre os pixels da água.

Testes do controlador exercitam conclusão explícita de hábitos, rejeição de conclusão antiga, foco com retorno/descanso, suspensão por visibilidade, saída do ritual e limpeza. O componente real de ambiente é exercitado com mudanças de tamanho/foco para conferir escala compartilhada e composição selecionada.

Os 301 testes passaram, assim como TypeScript e build local. Após os ajustes finais, os 15 testes de percurso, pixels, foco e mundo foram repetidos e passaram, junto de TypeScript/build. O controlador não recalcula percursos a cada quadro; uma mudança apenas do recorte não reinicia a pose. Telas baixas limitam tamanho e apoio também no eixo vertical. Bordas da água e texto das descobertas compensam a escala do mundo; alvos de planta/descoberta mantêm área de toque mínima, sem mover a arte. A imagem de alternativa acompanha mudanças de composição após uma falha de carregamento.

Composições de arte em 320, 390 e 1440 px incluem repouso, caminhada, chegada, abaixar, bebida, retorno, cochilo e flor em `docs/refuge-illustrated-reference.png`. Essas composições são inspeções de arte/geometria; não são capturas de navegador. Não há infraestrutura de navegador disponível: reprodução em Safari/iPhone, interação completa, textos longos/diálogos e avaliação auditiva não foram executados nesta revisão.
