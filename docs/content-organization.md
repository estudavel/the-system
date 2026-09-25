# Organização de conteúdos e migração do estado

O estado continua salvo por usuário como um documento. Este bloco não cria tabelas novas e não muda os cálculos globais de XP, HP ou gold.

- `objectives[]` guarda IDs estáveis, nomes e arquivamento. `activeObjectiveId` seleciona o objetivo atual. `contestProfile` acompanha essa escolha para compatibilidade com versões anteriores.
- `disciplines[]` guarda IDs por objetivo. Temas (`contestSubjects`) e matérias de treinamento (`subjects`) guardam `disciplineId` e `objectiveId`; o texto `discipline` é mantido para apresentação e compatibilidade. Sessões, revisões, simulados e erros guardam objetivo, quando aplicável. Sessões vinculadas guardam também o ID da disciplina.
- `cycleBlocks` contém os blocos do objetivo selecionado. `objectiveCycles[]` guarda a última versão dos blocos dos demais objetivos. IDs dos blocos novos são únicos; blocos concluídos e sessões antigas conservam seus IDs e títulos. Mudar objetivo requer finalizar a sessão em andamento.
- `normalizeLegacy` adiciona objetivo inicial e converte nomes de disciplinas antigos, removendo diferenças de acentuação, espaço e caixa. Os IDs legados são determinísticos para que carregar duas vezes não produza duplicatas. Os totais de progresso não são regravados pela conversão.
- Arquivar objetivo, disciplina ou tema mantém conteúdos, revisões e ciclo. Itens pendentes saem das sugestões enquanto arquivados e voltam à fila quando restaurados, com suas datas originais. As confirmações mostram o volume de revisões e blocos afetados. Conteúdos antigos permanecem nos registros.
- O lote aceita linhas `Tema | microtema | microtema`, colunas separadas por tabulação/`;` e CSV com cabeçalho `tema,microtema`. Repetir um tema em linhas distintas agrega microtemas. O sistema verifica nomes, limites e vínculo ao objetivo, apresenta a prévia e recusa aplicar se o catálogo mudou. Mover microtemas preserva os IDs e revisões vinculadas; sessões históricas mantêm o tema no qual foram registradas.

O resumo no gerenciador apresenta minutos e questões do objetivo selecionado e os totais gerais. Simulados contam questões pelo registro do simulado e minutos pela sessão associada para evitar duplicação.
