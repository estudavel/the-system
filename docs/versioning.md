# Versões e novidades do produto

A versão atual é definida em `lib/system/product-releases.ts`. O primeiro item fornece o número, as notas e os acessos de versão na interface. No produto do GitHub, `productTitle` permanece **The System**, sem número; o título com versão fica exclusivo do laboratório Sites. A versão interna 2.2.0 aparece como **2.2** nos acessos de versão. A função `formatProductVersion` omite somente uma terceira parte igual a zero: 2.1.0 → 2.1, preservando 2.0.1 e 2.1.10. `State.version: 2` e a versão técnica do package.json não são versões do produto e não mudaram.

## Regra para todas as próximas entregas

Atualizar o histórico em toda entrega aceita que adicione funcionalidade, melhore comportamento ou corrija um bug, antes de concluir o trabalho. Usar notas breves em Novidades, Melhorias e Correções, com data confirmada e versão adequada: primeiro número para uma nova fase, segundo para funcionalidades/melhorias amplas e terceiro para ajustes/correções. Preservar as entradas antigas. Não criar uma nova versão a cada teste; durante a revisão da mesma entrega, completar a entrada corrente. A obrigação está registrada em AGENTS.md.

As notas descrevem somente o que está no ambiente de destino. O Sites recebe as mudanças primeiro; cada envio ao GitHub continua dependendo da autorização específica da entrega. Não incluir estudos, cenários, fixtures, roteamento ou controles do laboratório no produto.

## Histórico inicial

A numeração dos marcos anteriores foi adotada retrospectivamente. Os números de publicação do Sites não aparecem no produto. As datas históricas vêm dos registros de implementação, convertidas para America/Sao_Paulo; não se afirma que sejam datas de publicação no GitHub.

| Versão exibida | Marco | Data registrada |
| --- | --- | --- |
| 1.0 | Organização dos estudos e registro básico de simulados | Sem data atribuída |
| 1.1 | Foco, recall e recomendações | 08/09/2026 |
| 1.2 | Missões personalizáveis | 15/09/2026 |
| 1.3 | Recompensa com chave de Dungeon e abertura | 28/09/2026 |
| 1.4 | Dungeon temporizada, análise e chave arrastável | 30/09/2026 |
| 1.5 | Metas e balanço semanal | 30/09/2026 |
| 2.0 | Lumos e refúgio | Sem data atribuída |
| 2.0.1 | Recuperação de foco e exclusão vinculada de simulados | Sem data atribuída |
| 2.1 | Comportamentos e controles da Lumos | 20/10/2026 |
| 2.2 | Versões e página de novidades | 21/10/2026 |

A entrega inicial do histórico partiu de `c503b8a424df6cdf4fcf5632c2f799138cf2bb6a` e foi publicada no GitHub em `ea434008528184aac3dfc4d505edc88af5ede68e`. Nesta entrega complementar autorizada em 21/10/2026, os marcos 2.0.1 (correções da v154) e 2.1 (comportamentos e controles da Lumos) também integram o produto e suas notas. A fonte revisada é o laboratório Sites 173, `b51049618ff5edbdc194f2cb14bc00f6cbab64ed`. A versão atual continua 2.2: é uma transferência de funcionalidades já versionadas, sem renumeração. Dados, rotas e controles fictícios permanecem exclusivos do laboratório.

As fontes de implementação conferidas para os marcos 1.1–1.5 são `1ce3c9f09f8d11b51e63fb75c07f4dcda987dc66`, `7dfd993bd3f6b9fb79e7b178da21e188f84c42d3`, `807e944b6fb50f3dae9af2c22460b86427124647`, `669b9c7cbe48f32f43386bc1a788e66710c689e0`, `f6ba65cee28cdf0fb84d578ee8d02b62a71db5da` e `e2cfadf19bce554e23c68c06e7b15f05d73e0fff`, registradas no histórico do Sites. Documentos de propostas e tentativas retiradas não comprovam entrega.


## 2.2.1 — conta e título do produto — 02/11/2026

Transferência autorizada a partir do laboratório Sites 174, fonte `a02e308b3641ddb96eb7c8e062f1b3f216ecdcb4`, para a main conferida em `9f86a978bbf5eb0f0e522d377966eb4e1529e6bf`.

Perfil e Segurança são cards separados. Os campos de senha aparecem somente ao abrir Alterar senha, com opção Cancelar, retorno de foco e limpeza dos campos ao fechar. Perfil/Segurança e Backup/Privacidade usam colunas independentes no desktop e sequência única no celular, com espaçamentos consistentes e o glass adaptativo existente.

A pedido da proprietária, a aba do produto usa somente **The System**. O título numerado continua exclusivo do laboratório; os números permanecem em Novidades, no cartão Sobre o Sistema e nos acessos de versão do produto. A regra permanente está em AGENTS.md. A versão 2.2.1 reúne a mesma entrega, sem criar uma versão adicional para a transferência.

Esta transferência preserva o código exclusivo do GitHub, os estudos, a autenticação, o backup e a privacidade. Não inclui dados, rotas ou controles de laboratório.


Validação desta transferência: TypeScript sem emissão, build Vinext, build Next/Vercel (compilação e geração estática), teste de HTML do Worker (1 aprovado) e `git diff --check`. A resposta HTTP compilada retornou 200 e `<title>The System</title>`; o HTML estático gerado pelo Next também contém esse título exato. A página de conta e o bloco CSS transferidos são idênticos aos conferidos visualmente no laboratório. A suíte completa não foi repetida para esta alteração de interface/metadados. Não houve teste em conta real nem certificação de implantação da Vercel.
