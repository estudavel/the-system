# Metas e balanço semanal

O Balanço semanal fica em Status do caçador → Balanço semanal. O painel inicial oferece o progresso das metas e acesso ao balanço. As reflexões semanais antigas são preservadas abaixo das análises.

## Metas

Cada objetivo pode ter uma configuração por semana, de segunda a domingo. São opcionais metas de minutos (informados diretamente em minutos, com mínimo de 25), questões e revisões, com ao menos uma preenchida. O usuário escolhe dias disponíveis e minutos por dia (mínimo de 25 para novos planejamentos). Metas menores de semanas encerradas são preservadas; na semana atual ou futura, a leitura aplica o mínimo sem reescrever o backup anterior. Pode copiar a semana anterior, editar a semana atual ou uma futura e remover apenas sua configuração, preservando estudos. Semanas encerradas mostram suas metas sem edição. Metas não alteram missão, HP, gold ou XP.

A sugestão distribui o restante entre os dias disponíveis ainda não encerrados, proporcionalmente à capacidade diária. Desconta de hoje o tempo já registrado, conserva quantidades inteiras de questões/revisões e alerta sobre tempo superior à capacidade ou ausência de dias. Questões e revisões podem fazer parte do tempo total; sua duração não é presumida nem garantida. Nenhuma sessão ou conclusão é criada pela sugestão. A distribuição mostra o saldo para fechar a meta; esse saldo pode ser menor que 25 e não é uma nova meta de sessão. Cada novo foco começa com uma meta de pelo menos 25 minutos.

## Evidências e comparação

- Apenas o objetivo selecionado e registros com datas até hoje entram nos resultados.
- Simulados e caçadas vinculadas são um evento; resultados do simulado são a fonte para duração, questões e acertos.
- Sessões usam segundos registrados quando disponíveis; tempo interrompido e salvo continua contado.
- Baterias acumuladas sem data não entram nos totais semanais ou na precisão da comparação.
- Precisão é ponderada pelas questões, sem converter falta de evidência em 0%.
- Revisões concluídas e histórico de recall são deduplicados pelo item; uma sessão manual de revisão contribui para tempo, sem presumir quantidade de revisões.
- Constância conta dias com tempo ou questões. Resgatar missão não equivale a um dia de estudo.
- Semana em andamento compara os mesmos dias da anterior. Semanas encerradas comparam períodos completos. Semanas futuras permitem planejamento, sem análise de resultado.
- Poucas questões são sinalizadas; mudanças não são apresentadas como causalidade ou tendência garantida.

## Distribuição por disciplina

O tempo total inclui registros sem disciplina e simulados gerais em uma linha própria. Disciplinas com prioridade e sem tempo registrado também aparecem. IDs preservam o vínculo após renomeação; disciplinas arquivadas com evidência continuam no relatório.

A referência de participação usa os fatores de peso, incidência e relevância do gerador do ciclo, sem seus ajustes por desempenho, pendências ou recência. Dados não preenchidos têm fator neutro; quando todos estão ausentes, não se inventa uma prioridade. Conteúdos sem disciplina podem deixar uma parcela da referência sem atribuição. Diferenças de ao menos −10 pontos percentuais sinalizam possível falta de atenção quando existe tempo registrado no período. O relatório oferece acesso ao objetivo e ao ciclo para ajustes.

## Persistência e laboratório

`weeklyGoals` integra o estado validado e o snapshot existente. Backups antigos recebem uma lista vazia. Não há dados iniciais nem alteração do catálogo de contas. Configurações inválidas, repetidas por semana/objetivo ou vinculadas a objetivo inexistente são rejeitadas.

Somente o cenário fictício de Sites recebe semanas anteriores e metas demonstrativas. O código de produto e testes deve ser transferido separadamente quando houver autorização para GitHub; fixtures e alterações do armazenamento do laboratório ficam no Sites.
