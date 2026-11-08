# The System — 2.2

## Entrega complementar autorizada — 21/10/2026

Base GitHub: `ea434008528184aac3dfc4d505edc88af5ede68e`. Fonte revisada: laboratório Sites 173, `b51049618ff5edbdc194f2cb14bc00f6cbab64ed`.

Incluídos os conjuntos 2.0.1 e 2.1: recuperação pausada do foco do mesmo aparelho, preservação do rascunho, exclusão consistente de simulados e sessões vinculadas com validação de gold, aproximação ao chamar a Lumos, repouso próximo, preparação de hábitos, falas pontuais e menu Interagir com retorno do foco de teclado. O histórico passa a incluir as duas entradas. A versão atual permanece 2.2.

Arte, motor principal de caminhada, poses, estudos existentes, vínculo e memórias são preservados. Não há transferência de dados, rotas, controles ou imagens de tentativas descartadas do laboratório. Auth, hospedagem, schema e dependências não foram alterados. Verificações desta entrega são registradas em `docs/github-mirror.md`; as seções seguintes são históricas.

## Histórico — entrega inicial de versões e novidades — 21/10/2026

Origem revisada: Sites `9c4e920dcb2df72232282d52a93c84b774f10cee`. Base GitHub preservada: `c503b8a424df6cdf4fcf5632c2f799138cf2bb6a`. Esta entrega transfere a página `#updates`, o histórico conciso, os acessos no menu/rodapé/configurações, o título e a exibição compacta das versões. O proprietário autorizou o envio nesta conversa.

A versão interna é 2.2.0, exibida como 2.2. As notas deste ambiente excluem os marcos 2.0.1 e 2.1, cujas funcionalidades permanecem no laboratório. Não foram transferidos os comportamentos recentes da Lumos, as correções da v154, dados fictícios ou controles/rotas de demonstração. Estudos, vínculo, memórias, arte, caminhada, glass adaptativo, auth e schema permanecem na base do GitHub.

Atualizar as notas de versão em toda próxima entrega de funcionalidade, melhoria ou correção passou a ser uma regra do AGENTS.md. Isso não concede autorização permanente para pushes externos. Regras em `docs/versioning.md`.

## Histórico da base preservada

# Versão do produto — 2026.10.13

Origem revisada: laboratório Sites **v145**, commit `2cd3b14d8d8b9df6441b5744f229d99f28aaa683`. Base desta entrega: GitHub `main` em `d4a2de233f41c11908f3685c2cde24169140a78a`, que já incluía o produto derivado da v139. O proprietário autorizou esta atualização em 13/10/2026.

Esta entrega transfere as funcionalidades de produto da fonte publicada, com adaptações para a aplicação autenticada. O laboratório conserva seus próprios dados, cenários e controles; não há equivalência integral entre as árvores dos dois ambientes.

## Implementado nesta entrega

- Títulos dos cards com espaçamento, alinhamento e tamanho uniformes, incluindo o acesso ao refúgio.
- Remoção da faixa “Tenho” no comando; a fila habitual e o ajuste de meta durante o foco continuam disponíveis.
- Preparo antecipado do fundo da caverna, respeitando foco, Dungeon, aba oculta, economia de dados e conexões lentas.
- Refúgio dimensionado pela altura disponível, com posição central da Lumos e espaço reservado aos controles em telas estreitas.
- Céu noturno preto com estrelas e lua, e iluminação ambiente mais baixa na Lumos.
- “Pôr do sol” no lugar de “Crepúsculo”, com sol descendo mais baixo; no Amanhecer, o sol nasce. O valor salvo `dusk` permanece compatível.
- Observar inicia um gesto quando a Lumos está parada, sem reiniciar um gesto em curso; Examinar caverna pausa e retoma o percurso ao fechar o painel. As observações do jardim e da caverna acionam gestos físicos existentes. A cadência automática anterior, com pausas de 35–65 segundos, permanece.

Recursos já entregues e preservados:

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

## Entrega 2.4 — 07/11/2026

Código preparado a partir do laboratório 185, com componentes atualizados, cuidados adicionais de segurança e gestão de cópias locais. As notas públicas permanecem gerais. Os fluxos de MFA/recuperação e diagnósticos têm frontend correspondente; a ativação dos handlers/migração no backend e o upgrade de Postgres continuam separados. Ver docs/security-hardening-2.4.md para escopo e validação. O título do produto permanece The System.
