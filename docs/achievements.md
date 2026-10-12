# Conquistas e evolução — 2026.10.02

O laboratório tem 30 conquistas: os dez IDs e critérios anteriores foram preservados e vinte marcos foram adicionados. O cartão do Hub e a página completa de evolução usam o mesmo catálogo. As áreas são jornada, questões, memória, conteúdo, constância e Dungeons.

## Interface

- A disposição original do Hub foi restaurada: comando, jornada e metas na coluna principal, monarca ao lado, missão diária e atributos nas posições anteriores.
- As 30 conquistas aparecem na lista do próprio cartão do monarca, usando a apresentação anterior. A página completa de evolução mostra a mesma lista, sem limitar sua altura.
- No desktop com duas colunas, o cartão do monarca acompanha a altura da coluna de comando e termina alinhado à borda inferior das metas. A lista de conquistas ocupa o espaço restante e tem rolagem; seu conteúdo não aumenta a altura da grade. Em layouts de uma coluna, o cartão usa altura natural e a lista tem limite de 360 px, ou 320 px em telas estreitas.
- A margem inferior adicional de 24 px das metas foi removida apenas dentro do Hub, mantendo um único espaçamento antes da missão diária.
- Faixas adicionais, filtros, acompanhamento, janela de coleção e avisos especiais de conquista foram retirados. A escolha de emblemas continua no fluxo de identidade que já existia.

## Regras

`lib/system/achievements.ts` calcula marcos gerais da conta. As dez conquistas antigas mantêm seus critérios para preservar IDs, emblemas e continuidade. As novas contagens de tempo, questões e dias usam evidência datada e deduplicam o resultado de simulado com todas as sessões vinculadas. Questões de baterias acumuladas continuam elegíveis para os marcos de quantidade, sem fabricar datas de estudo.

- Dungeon exige resultado salvo ligado a uma chave usada; abrir/cancelar não conta. Precisão sob pressão exige pelo menos 20 questões e 80%.
- Ascensão exige resultados consecutivos comparáveis no mesmo objetivo e disciplina, com pelo menos 20 questões cada e melhora de dez pontos percentuais. Simulados gerais sem disciplina não são comparados.
- Sequências encerradas exigem histórico de recall ligado a microtema, `nextDue: null` e resultado Bom/Fácil. Uma série conta uma vez. Alvo recuperado exige tentativa Difícil anterior na mesma série.
- Expedição combina teoria, questões e revisão reais da mesma disciplina e objetivo numa janela de sete dias.
- Conhecimento sedimentado exige o mesmo ID de microtema, tema ou matéria em três datas diferentes, incluindo estudo e revisão; nomes semelhantes não constituem vínculo.
- Presença constante exige tempo ou questões em 30 datas distintas. Ritmo de caçada exige quatro dias em cada uma de quatro semanas consecutivas encerradas. Resgate diário, registros vazios e datas futuras não alimentam esses novos marcos.
- As etapas posteriores só desbloqueiam após a etapa anterior. Datas ou marcos cosméticos não concedem XP, gold, HP ou evidência de estudo.

## Dados e compatibilidade

O esquema continua `version: 2`. Os campos opcionais `profile.trackedAchievement` e `achievementHistory`, introduzidos nas versões intermediárias, continuam aceitos e preservados nos backups e snapshots para não descartar dados existentes. Seus controles e o registro automático de novas datas foram retirados desta interface. As conquistas são calculadas pelos estudos salvos; metadados cosméticos não substituem evidências nem concedem recompensas extras.

Clientes anteriores continuam lendo os estudos do esquema 2, mas podem descartar os campos cosméticos que ainda não conhecem. A atualização do GitHub ainda depende de autorização específica; o laboratório não transfere cenários nem estudos pessoais para o repositório externo.

## Validação

`tests/achievements.test.mjs` cobre conta vazia, continuidade dos dez IDs, Dungeon/cancelamento, deduplicação, comparação de simulados, memória, escopo de objetivo/disciplina, constância, conteúdo estável, backup/nuvem e escolhas cosméticas sem recompensas extras. `tests/commander.test.mjs` foi atualizado para esperar 30 conquistas.

A conferência visual interativa depende do controle de navegador exigido pelo ambiente Sites. Essa capacidade não está disponível nesta sessão; o print fornecido orientou o layout, com revisão da cascata CSS e dos estados responsivos, sem afirmar teste visual em navegador ou aparelho físico.
