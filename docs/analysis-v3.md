# The System — evolução do comandante de estudos

Análise do código e do segundo prompt recebido. Atualização de 8 de setembro de 2026.

## Entendimento do funcionamento atual

The System transforma estudo para concursos em progressão de caçador. Alvos, portais, caçadas, recalls e debuffs representam matérias, conteúdos, sessões, revisões e erros reais. A aparência de vidro holográfico foi preservada, com maior densidade de informação e uma próxima ação destacada no Hub.

A versão anterior já tinha matérias, quatro baterias de questões, maestria, missão diária de seis etapas, ciclo de vinte blocos, revisões manuais, simulados, erros, planejamento, loja, preferências e backups. A escolha do próximo estudo dependia principalmente do usuário. A atualização acrescenta um comandante baseado em regras explicáveis, que ordena conteúdos e conduz o foco até a revisão.

| Área | Existia antes | Implementado nesta atualização |
| --- | --- | --- |
| Hub | Indicadores e atalhos | Comando explicado, atributos e contadores de atividade |
| Concursos | Sem perfil estruturado | Perfil Banco do Brasil editável, matérias, percentuais e microtemas |
| Agente | Sugestão centrada no ciclo | Fila por memória, rank, incompletude e ciclo |
| Foco | Cronômetro limitado à meta | Timestamps, pausas, tempo extra, saída parcial e recuperação |
| Recalls | Conclusão manual | Tentativa antes da consulta, R1–R5 adaptativos e histórico |
| Evolução | Level por precisão nas matérias | XP de várias atividades, seis invocações e dez conquistas |
| Ciclo | Conclusão creditava uma hora | Duração real cronometrada ou informada |
| Relatórios | Totais básicos | Origem, notas, XP, tempo preciso e correção de sessões |
| Edição | Exclusão incompleta | Remoção de matérias, recalls e loot; edição de simulados e erros |
| Preferências | Aparência glass | Densidade efetiva e sidebar com visibilidade persistida |
| Persistência | Modelo original | Migração compatível e foco recuperado pausado |

A tabela do Notion e o edital não foram anexados. O perfil Banco do Brasil começa sem conteúdos importados; não inventamos disciplinas, pesos oficiais ou incidências. O ciclo predefinido anterior permanece como planejamento, sem ser apresentado como edital atualizado.

## 1. Arquitetura funcional

| Camada | Responsabilidade | Código |
| --- | --- | --- |
| Modelo | Entidades, HP, gold, XP, maestria, validação e migração | `lib/system/model.ts` |
| Motor | Fila, prioridades, foco, recalls, atributos e conquistas | `lib/system/engine.ts` |
| Persistência | Estado React, transações e localStorage | `lib/system/store.tsx` |
| Navegação | Hub, sidebar e diálogos | `components/system/app.tsx` |
| Concurso | Matérias, microtemas e vínculos com treinamento | `components/system/contests.tsx` |
| Comando | Recomendação, fila, Radar e foco | `components/system/command.tsx` |
| Progressão | Invocações, títulos e conquistas | `components/system/progression.tsx` |
| Relatórios | Agregados e edição do histórico | `components/system/guild.tsx` |

Matérias de concurso organizam conteúdo; matérias de treinamento organizam desempenho nas questões. Um vínculo opcional conecta as duas. As áreas anteriores continuam nos módulos `training.tsx`, `records.tsx` e `rewards-settings.tsx`.

As alterações usam uma cópia do estado: uma operação rejeitada não aplica mudanças parciais. Remover microtemas elimina recalls pendentes, preservando sessões e revisões concluídas como histórico. O alvo de um foco ativo não pode ser excluído antes de finalizar a caçada.

O esquema de backup está na versão 2 e mantém a chave original de armazenamento. Backups anteriores recebem os campos novos e preservam o level antigo como mínimo. Não há banco remoto, sincronização ou modelo de linguagem conectado.

## 2. Fluxo diário

1. Abrir o Hub e consultar HP, memória pendente e comando do Sistema.
2. Aceitar a missão ou consultar a fila e suas justificativas.
3. Estudar no Portal em Foco, pausando quando necessário.
4. No recall, escrever a tentativa antes de consultar e classificar a dificuldade.
5. Concluir o conteúdo ou salvar uma caçada parcial; conferir tempo e próxima revisão.
6. Registrar questões nas baterias ou simulados, sem duplicar a mesma tentativa.
7. Cumprir as demais etapas reais da missão diária e resgatar a recompensa.
8. Conferir o relatório, corrigir dados se necessário e seguir o próximo comando.

Planejamento não registra minutos. Marcar manualmente um microtema atualiza o checklist sem inventar sessão; o fluxo completo com tempo e revisão acontece pelo Portal em Foco.

## 3. Como o agente escolhe

A fila prioriza: recalls de hoje ou atrasados; novos portais S, A, B, C e D; ciclo; reforço de microtemas com tempo registrado e conclusão pendente. Recalls futuros não entram automaticamente no comando diário, mas podem ser iniciados manualmente.

Dentro dos grupos acadêmicos, a prioridade é `score × (1 + pendentes / total de microtemas da matéria)`. O fator de incompletude varia de 1 a 2. O rank continua determinado pelo score base.

Recalls usam `máximo(1, score) × (2 + mínimo(dias de atraso, 30) / 10)`. O multiplicador vai de 2 a 5. No ciclo, ganha o maior peso, com desempate pelo número do bloco. Os demais empates mantêm a ordem de cadastro. Cada recomendação mostra seu motivo; não há sorteio.

Uma caçada interrompida continua disponível como reforço. A ordem solicitada pode colocá-la atrás de muitos portais novos; favorecer retomadas recentes é uma melhoria futura possível.

## 4. Fórmula de prioridade

```text
peso = informado, ou 1 quando vazio
macro = (informado, ou 0) / 100
micro = (informado, ou 0) / 100
calculado = peso × macro × micro × 1000
piso = peso × macro × 15
score = máximo(calculado, piso)
```

Digitar 15 significa 15%. A incidência do microtema prevalece sobre a da matéria; se ambas estiverem vazias, aplica-se o piso. Valores inválidos, objetos e números não finitos retornam score 0/Rank-D. Resultados são arredondados a doze casas para evitar ruído de ponto flutuante nos limites.

| Score | Rank | Cor |
| --- | --- | --- |
| ≥20 | S | Vermelho |
| ≥10 e <20 | A | Violeta |
| ≥5 e <10 | B | Azul |
| ≥2 e <5 | C | Verde |
| <2 | D | Neutro |

Exemplo: peso 1,5, macro 15 e micro 20 produzem calculado 45, piso 3,375 e score 45/Rank-S. Sem incidência, o score é 3,375/Rank-C. Com todos os microtemas pendentes, a prioridade interna do primeiro exemplo é 90, mantendo Rank-S. Esses ranks representam prioridade acadêmica informada, não uma medição empírica de dificuldade cognitiva.

## 5. Timer e registro real

O tempo é `acumulado + horário atual − início do trecho ativo`. Pausar transfere o trecho para o acumulado; retomar cria um novo início. O intervalo visual não determina a duração.

Os 25 minutos são uma meta. Após esse ponto, aparece o tempo extra e a sessão continua. Sessões de 10, 25, 40 e 60 minutos mantêm suas durações, excluindo pausas. Concluir exige pelo menos um minuto. Sair parcialmente salva inclusive frações de minuto sem concluir o conteúdo.

Concluir microtema salva segundos/minutos e agenda R1 amanhã. Concluir recall registra tentativa e classificação, criando a próxima etapa. A identificação da caçada evita conclusão duplicada.

O foco é salvo periodicamente, a cada 15 segundos, e na saída da página. Recarregar ou importar backup recupera o foco pausado no último instante salvo, sem contar o período fechado. Um encerramento abrupto pode perder o trecho posterior ao último salvamento.

Com a aba viva em segundo plano, timestamps mantêm a duração. Suspensão do dispositivo e mudança do relógio são limites a validar: medir tempo não comprova atenção. O relatório permite correção manual.

## 6. Pontos fortes

- Próxima ação clara, explicada e ligada ao foco.
- Memória precede conteúdo novo; tentativa precede consulta.
- Caçadas parciais contam como esforço sem fingir conclusão.
- Glass escuro, ranks, invocações e títulos preservam o universo visual.
- XP explicável e separado de gold; minutos não criam acertos ou dinheiro.
- Dados antigos são preservados e novos registros podem ser corrigidos.

XP: 1 por questão, 2 por acerto, 25 por teoria concluída, 20 por revisão concluída, 1 por minuto total inteiro, 50 por microtema, 100 por matéria com precisão ≥90%, 100 por quest resgatada e 15 por dia com estudo. O level considera `1 + piso(XP/250)`, o mínimo por matérias com 90% e o mínimo legado. O detalhamento aparece na evolução.

Invocações nos níveis 1/3/5/8/12/20: Sombra batedora, Lobo, Formiga, Águia, Felino e Wyvern. São marcos visuais e títulos. Não aumentam notas artificialmente; uma árvore de habilidades próprias ainda é futura.

## 7. Riscos e limitações

| Tema | Limitação ou comportamento a verificar |
| --- | --- |
| Notion | Tabela ausente; conteúdo não importado |
| Duas abas | Sem bloqueio de gravação concorrente |
| Outros dispositivos | Sem sincronização; transferir backup |
| Relógio e suspensão | Podem distorcer duração; corrigível no relatório |
| Estudo fora do app | Só registros conhecidos podem proteger a rotina |
| Correção retroativa | Ajusta histórico/XP, sem reconstruir toda a trajetória de HP |
| Retificação | Pode reduzir XP e conquistas calculadas; mínimo legado preservado |
| Checklist e quest | Autodeclaração; não verificam aprendizagem externamente |
| Duplicação | Registrar a mesma atividade duas vezes pode duplicar tempo/questões |
| Sessões legadas | Origem e notas podem faltar; não são fabricadas |
| Excluir sessão | Remove tempo; microtema, recall e questões têm registros separados |
| Histórico grande | Sem paginação ou compactação do armazenamento |
| Interface | CSS/componentes implementados; inspeção visual e interação manual não executadas |

HP começa em 100. Estudo real registrado hoje recupera até 10 HP uma vez no dia; a quest resgatada restaura 100. Dias encerrados sem estudo registrado, missão ou proteção perdem 20 HP; o dia seguinte a um estudo também é protegido. Planejamento não recupera HP. A mensagem explica a ausência de estudo registrado. O sistema não sabe se houve estudo fora dele; reconstrução retroativa auditável do HP é uma melhoria recomendada.

## 8. Melhorias futuras no tema

1. Dungeons de fraquezas com erros reais, reteste e explicação do conceito.
2. Exército de sombras por matéria dominada, mostrando precisão e recalls que sustentam a conquista.
3. Chefe semanal com meta escolhida de simulado, precisão e correção dos erros.
4. Árvore de Memória, Precisão e Disciplina com desbloqueios cosméticos verificáveis.
5. Resgate de consistência com estudo passado e revisão transparente do impacto em HP.
6. Retomada de portal recente sem ultrapassar recalls urgentes.

Essas propostas não estão ativas. Invocações por nível e dez conquistas estão implementadas; chefes, coleção de sombras por matéria e habilidades independentes continuam futuros.

## 9. Testes manuais sugeridos

Roteiro de validação; os cenários de navegador abaixo não foram executados.

| Cenário | Esperado |
| --- | --- |
| Primeiro acesso | Sem estudos ou conquistas fictícios; orientação de cadastro |
| Backup anterior | Preservar matérias, compras, aparência e nível mínimo |
| Criar/editar matéria e microtema | Atualizar campos, checklist, rank e justificativa |
| Peso 1,5 / macro 15 / micro 20 | Score 45/Rank-S; sem micro, 3,375/Rank-C |
| Recall de hoje | Preceder portais novos |
| Foco de 10/25/40/60 minutos | Duração correta; extra após 25 |
| Pausa de cinco minutos | Excluir a pausa |
| Aba em segundo plano | Atualizar duração ao retornar |
| Sair parcialmente | Salvar tempo e manter conteúdo pendente |
| Recarregar em foco | Recuperar pausado, sem contar período fechado |
| Concluir portal | Uma sessão, microtema concluído e R1 amanhã |
| Recall sem tentativa | Impedir consulta/conclusão antecipadas |
| Difícil/bom/fácil | Retroceder ou manter/avançar um/avançar dois estágios |
| Editar/excluir caçada | Recalcular tempo/XP; preservar registros acadêmicos separados |
| Corrigir simulado vinculado | Sincronizar data e duração da sessão |
| Excluir alvo em foco | Bloquear até finalizar |
| Excluir loot/limpar catálogo | Preservar compras e saldo |
| HP abaixo de 30 | Bloquear compra e explicar condição |
| Apenas planejar | Não gerar minutos nem recuperação de HP |
| Compacto/fonte maior/contraste | Reduzir espaço mantendo legibilidade |
| Desktop/mobile/teclado | Sidebar, diálogos, Escape e ordem de foco funcionais |
| Suspensão/fuso/duas abas | Verificar limites descritos de tempo e persistência |

## 10. Testes automatizados

24 testes de regras executados: oito originais e dezesseis novos, todos aprovados. Cobrem estado inicial, HP, gold, compras, missão, maestria, backup, percentuais, ranks, ausência de NaN, fila, desempate, foco, pausas, conclusão, saída parcial, recuperação, recalls adaptativos, migração, conquistas vazias e exclusão de conteúdo.

TypeScript e compilação de produção do Sites também passaram. O teste HTTP do Worker verifica status, HTML e título em português; não equivale a teste de interação ou inspeção visual.

Coberturas futuras recomendadas: fluxos completos com Playwright; concorrência entre abas; cota de armazenamento; fusos e meia-noite; importações com relações inválidas; correção de simulados legados sem vínculo de sessão; teclado, diálogos e contraste em diferentes escalas.

## 11. Evolução futura do agente

**Próxima etapa:** receber a tabela do Notion, mapear colunas e importar com prévia, validação e prevenção de duplicatas. Calibrar pesos sem presumir edital atualizado.

**Com histórico:** considerar erros por microtema, classificações recentes, tempo disponível e dificuldade percebida. Explicar o fator que mudou cada decisão e permitir escolher outra missão.

**Com uso consolidado:** planejar sequência diária ajustada à disponibilidade, sugerir dungeons de erros recorrentes e medir melhora posterior de desempenho, além de minutos ou cliques.

**Se houver necessidade:** autenticação e banco remoto com isolamento por usuário. Um modelo de linguagem pode explicar materiais fornecidos, sem alterar gold, precisão ou conclusão por conta própria.

## 12. Simulação de um dia

Cenário hipotético, não inserido no aplicativo: caçador com 60 HP, recall R1 pendente hoje e microtema com score 45.

1. O Sistema recomenda o recall antes do portal Rank-S e explica a urgência da memória.
2. O caçador faz dez minutos de recuperação, escreve a tentativa, consulta e classifica como bom. R2 fica para três dias depois. O primeiro estudo do dia recupera 10 HP, chegando a 70.
3. A recomendação seguinte é o portal Rank-S. A meta é 25 minutos; ele estuda até 40, vendo 15 extras.
4. A conclusão registra 40 minutos, conquista o microtema e agenda R1 amanhã. As duas caçadas somam 50 minutos.
5. Dez questões com oito acertos rendem 50 gold: `10 + 5 × 8`. A mesma tentativa não é duplicada em simulado.
6. O Hub atualiza atributos e XP. Consultar relatórios não acrescenta tempo.
7. Após cumprir as outras etapas reais da quest, o caçador resgata a missão: HP 100 e um registro diário único.
8. Confere a próxima revisão, corrige alguma duração se necessário e exporta backup. Amanhã, o comando começa pelos recalls devidos.
