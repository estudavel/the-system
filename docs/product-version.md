# Versão do produto — 2026.10.12

Origem revisada: laboratório Sites **v139**, commit `848835eb185179a8d52fcb60ec5c267bb0b3c8d2`. Base desta entrega: GitHub `main` em `044e5b95d01477e89cb63039781ed795abaade29`, que já incluía o produto derivado da v134. O proprietário autorizou esta atualização em 12/10/2026.

Esta entrega transfere as funcionalidades de produto da fonte publicada, com adaptações para a aplicação autenticada. O laboratório conserva seus próprios dados, cenários e controles; não há equivalência integral entre as árvores dos dois ambientes.

## Implementado nesta entrega

- Apresentação “Conheça a Lumos” nos Primeiros passos, com reconhecimento persistente e possibilidade de visitar depois.
- Cartão compacto “Seu refúgio” acima de “Evolução do monarca”, com retrato, nome e vínculo atuais; substitui o bloco antigo no centro de comando.
- Selo **BETA** que reabre a explicação e a orientação de contato. O reconhecimento não redefine estudos ou memórias.
- Lumos e refúgio habilitados na conta: desenhos completos, caminhada/autonomia, pensamentos pontuais, carinho, memórias, objetos e recantos.
- Jardim, floração, inscrição e descoberta do cristal, sem criar estudo, XP ou gold por interação.
- Iluminação automática/manual, som procedural com volumes individuais e preferências de áudio locais ao aparelho.
- Estudar juntos e foco no refúgio usando o cronômetro, resumo e recibo existentes.
- Metas novas de tempo com mínimo de 25 minutos; sessões menores e tempo extra continuam sendo salvos integralmente. Metas históricas permanecem no backup.
- Orientação de contato com Sammy no Discord após solicitação de acesso/cadastro; recuperação de senha segue seu fluxo próprio.
- Schema, normalização, provider, backup e snapshot capazes de preservar os campos opcionais da companheira, jardim e apresentação do foco.

A habilitação da companheira estabelece a base nos estudos já existentes, sem conceder encontros retroativos ou substituir registros. Nomes personalizados, vínculos, memórias e datas confirmadas são preservados. Novas contas continuam sem catálogo acadêmico ou estudos pré-carregados. O glass transparente adaptativo e os quatro pilares continuam no produto.

## Contratos preservados

O documento de estudos continua **`State.version: 2`**; os campos da companheira e preferências novas são opcionais. Clientes antigos que desconhecem esses campos precisam ser atualizados antes de regravar o documento. `package.json` permanece `0.1.0`, que identifica o pacote de infraestrutura, não esta entrega funcional.

`cloudSnapshot` conserva os dados de produto e remove somente os recursos ativos do aparelho (`activeFocus` e `activeDungeon`). Não houve operação de importação ou escrita em dados de usuários. SQL, permissões e configurações vivas do Supabase não foram alterados.

Foram preservados os arquivos exclusivos do GitHub `components/system/mission-guidance.tsx` e `docs/github-mirror.md`, as rotas de conta e a prévia pública já existente. Foram excluídos os módulos de cenário/roteamento do laboratório, seus controles, resultados fictícios preenchidos e restauração de cenários. Os testes usam preparação sintética isolada, sem entrada pela aplicação.

## Pendências herdadas da fonte

Esta transferência não implementa as propostas dos documentos de planejamento. Permanecem pendentes a recuperação de foco local ao carregar seed remoto, a guarda de importação durante Dungeon, a coerência de exclusão do tempo de simulado entre métricas globais e semanais, o escopo de correções por objetivo e a integração de helpers de acompanhamento/histórico de conquistas.

A conferência visual/auditiva em navegador e aparelho e a verificação após login real não estão certificadas por testes de domínio ou build. Consulte `docs/github-mirror.md` para o resultado da validação desta entrega. Documentos históricos de arte/refúgio descrevem etapas distintas e não substituem o renderer atual.
