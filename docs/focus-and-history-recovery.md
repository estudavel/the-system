# Recuperação do foco e exclusão de simulados

Conjunto transferido ao produto GitHub na entrega complementar autorizada de 21/10/2026. O texto abaixo registra a implementação e as verificações históricas no laboratório; a validação atual está em `docs/github-mirror.md`.

Aberturas de conta preservam o foco pendente do mesmo aparelho. O rascunho é recuperado pausado no último instante salvo, com notas, tentativas, checklist e resumo. O tempo fora do Sistema não é contado. A recuperação conserva os registros recebidos da conta e não cria estudo, XP ou gold.

Um foco já registrado na conta não é reaberto. Objetivos diferentes, conteúdos removidos, revisões concluídas, blocos encerrados e outro cronômetro ativo também impedem a restauração de um rascunho incompatível. Foco e Dungeon em andamento continuam fora do snapshot de sincronização.

Simulados e suas caçadas vinculadas são tratados como uma atividade na exclusão. Pelo histórico, a confirmação identifica o simulado e explica que o resultado e os vínculos serão removidos. As áreas Histórico e Dungeons usam a mesma operação; tempo, questões e gold são recalculados. Chaves usadas continuam usadas, e uma exclusão que deixaria saldo negativo é rejeitada antes de alterar o estado.

Os testes cobrem recarga do provider real com armazenamento local controlado, retomada e salvamento único do rascunho, resumo de questões e recall, exclusão pelas duas entradas, confirmação da interface, preservação das demais sessões, consistência dos relatórios e rejeição sem alterações por saldo negativo.

## Reaplicação em 19/10/2026

Estas correções da v154 (`6c742cc5ed756bcd396b1353ae907abe4bd923c5`) foram reaplicadas à base restaurada, identificada como **The System — v145**. Os oito arquivos de implementação e testes dedicados coincidem por hash com o conjunto original; o teste do provider conserva o fixture da base atual e recebe a mesma verificação de retomada. A caminhada e as imagens da Lumos continuam idênticas à base v145.

Os 13 testes específicos passaram. O navegador da prévia gerenciada exibiu o histórico e a confirmação “Excluir simulado e caçada?” com nome, consequências e botões visíveis em desktop e larguras de 390 e 320 px; o conteúdo do diálogo não excedeu a largura disponível. A confirmação foi cancelada. A recuperação de estado recebido da conta foi verificada pelo teste do provider, sem login real ou escrita remota de estudos. Não houve teste em aparelho físico.

O adaptador temporário de UUID usado na prévia HTTP e a página temporária de enquadramento foram removidos antes da suíte final e da compilação. O nome do Site e o título da aba usam v145; o contador técnico de publicações do Sites continua automático. O GitHub externo não foi atualizado.
