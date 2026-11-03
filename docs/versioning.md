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


## Revisão autorizada da 2.2.1 — senha no Perfil — 02/11/2026

Base GitHub conferida: `432a410d0ec783fb4f0a37cbef57a53a4abebb80`, árvore `13ecb84a8fd8c090dd419f87163df6e187f54098`, idêntica ao checkout de integração antes desta revisão. Fonte publicada do laboratório: `0a5c450ab11500275c9a4a6997f59fe798fc2d4b`.

O card Segurança e a expansão inline são substituídos por Trocar / Esqueci minha senha dentro de Perfil. O pop-up oferece troca autenticada e solicitação explícita de link para o e-mail da conta, usando o mesmo retorno `/?account=1` do login. Abrir não solicita envio; ações pendentes e recuperação já solicitada ficam protegidas contra duplicação. Fechar ou mudar de opção limpa os campos de senha. Perfil e Backup ficam lado a lado, com Privacidade e meus dados em toda a largura abaixo e coluna única no celular.

A versão da mesma entrega em revisão continua 2.2.1 e as notas correntes descrevem a composição final. O título do produto permanece The System, sem número, e a regra em AGENTS.md é preservada. O diff transfere somente os arquivos de produto e seus testes/documentação; não inclui controles, rotas de QA, dados ou exportações de contexto do laboratório.

A interface foi conferida antes desta transferência no laboratório, em Chrome remoto com estado sintético: desktop de 1280 px e quadros de 320/390 px, fonte ampliada, e-mail longo, validação de confirmação diferente, Escape e retorno de foco. Esses resultados não equivalem a login, recuperação por e-mail, alteração de senha ou sincronização reais.


Validação desta revisão na base do GitHub: TypeScript sem emissão, builds Vinext e Next/Vercel, quatro testes do diálogo com Auth simulado, teste de HTML do Worker (1 aprovado) e `git diff --check`, todos aprovados. A resposta HTTP do Worker retornou 200; o HTML do Worker e o HTML estático do Next preservam o título exato The System. O componente, a página de conta, os testes e o bloco CSS transferidos são idênticos à fonte visualmente conferida no laboratório. A suíte completa não foi repetida. A entrega não certifica envio real de recuperação, troca de senha, login, sincronização ou implantação da Vercel.


## 2.2.2 — cores administrativas e ações de Perfil — 02/11/2026

Transferência explicitamente autorizada dos dois ajustes. Base GitHub: `9b56442223fee3e50df41932b85fa77cdab7c1af`, árvore `6c1cf0d4b2ddcb44ac2372f450a3c8518a7c9681`, idêntica ao checkout antes da integração. Fonte final publicada no Sites: `3aa5a6da302f92acda5bb9a91f5f9af570b0d302`; inclui as cores revisadas anteriormente em `25b50366646b45274843c610cd7e4905c47d59c6`.

Administração recebe superfícies transparentes e bordas, foco, seleção e hover derivados do tema. Alto contraste mantém tratamento próprio; os alertas semânticos são preservados. Nos celulares estreitos, as abas usam duas colunas para evitar cortes entre letras.

Salvar perfil e Redefinir senha ficam lado a lado, com a mesma largura e altura. O segundo rótulo foi simplificado e o pop-up existente foi preservado. O salvamento continua associado ao formulário de nome por identificador único; abrir o diálogo não salva o perfil. A versão corrente do produto passa a 2.2.2, com o título The System sem número. O histórico anterior e a regra de título em AGENTS.md são preservados.

A transferência leva somente CSS, os dois componentes do perfil e histórico/documentação. Nenhuma configuração de permissão, operação administrativa, estudo, memória ou código do refúgio foi alterado. Rotas, controles e dados de laboratório ficam fora do diff.

A interface foi conferida no laboratório com dados sintéticos: desktop de 1280 px e quadros de 320/390 px, fonte ampliada e teclado, associação do formulário, salvamento do nome fictício e abertura do diálogo sem salvar o rascunho. Na conferência das cores anterior a este complemento, foram observados carmesim, esmeralda, violeta e alto contraste, inclusive diálogos cancelados sem execução administrativa. Não são verificações de conta real ou aparelho físico.


Validação desta transferência: TypeScript sem emissão, builds Vinext e Next/Vercel, quatro testes do diálogo com Auth simulado, teste de HTML do Worker (1 aprovado) e `git diff --check`, todos aprovados. Worker HTTP 200 e HTML estático do Next com título exato The System. Os dois componentes e os blocos CSS transferidos são idênticos à fonte publicada e conferida no laboratório. A suíte completa não foi repetida; envio de recuperação, troca de senha, login, sincronização e implantação da Vercel não foram certificados nesta entrega.
