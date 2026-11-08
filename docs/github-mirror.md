# Espelho do código no GitHub

Repositório privado: https://github.com/estudavel/the-system
Site: https://the-system-awakened.estudavel.chatgpt.site

## Fluxo autorizado

Publicar alterações primeiro no Sites para o proprietário conferir. Sempre pedir autorização explícita antes de escrever, enviar, mesclar ou atualizar este repositório. A autorização de uma atualização não autoriza as próximas. A publicação de código no repositório interno do Sites é uma operação separada.

Preservar mudanças realizadas diretamente no GitHub e nunca forçar a atualização de branches. A branch histórica `migration/vercel-supabase` não é a fonte atual do produto e não foi alterada nesta entrega. Mudanças na main podem disparar a integração com a Vercel; um push não comprova que a implantação foi concluída.

Enviar apenas código versionado, sem credenciais administrativas, arquivos de ambiente, dependências instaladas ou dados privados de estudo. URLs e chaves publicáveis de cliente não substituem autenticação e RLS.

## Referência histórica — entrega de 13/10/2026

Produto **2026.10.13**, origem laboratório Sites **v145**, commit `2cd3b14d8d8b9df6441b5744f229d99f28aaa683`. Base preservada: GitHub `main` em `d4a2de233f41c11908f3685c2cde24169140a78a`, com a entrega da v139. O proprietário pediu esta atualização explicitamente em 13/10/2026. A atualização usa a árvore atual como base e avanço normal da branch, sem forçar ou substituir seu histórico.

Esta entrega uniformiza os títulos dos cards, retira a faixa “Tenho”, prepara antecipadamente o fundo do refúgio, ajusta a cena à altura disponível e aos controles móveis, aplica iluminação ambiente à Lumos e acrescenta céu noturno com estrelas/lua e sol nascendo/se pondo. “Pôr do sol” conserva o valor salvo `dusk`. Observar pode iniciar um gesto físico e preserva uma ação em andamento; Examinar caverna pausa e retoma o percurso ao fechar o painel. A cadência automática anterior, de 35–65 segundos entre hábitos, permanece.

Preserva os recursos já entregues: apresentação “Conheça a Lumos”, selos **BETA**, card “Seu refúgio” no Monarca, companheira/refúgio, arte e registros de poses, jardim/descobertas, autonomia, áudio, foco na cena, leitores compatíveis, metas mínimas de 25 minutos e orientação de suporte. Não há envio de estado de navegador, estudos de usuário ou sessões de demonstração. As rotas autenticadas e o arquivo exclusivo `components/system/mission-guidance.tsx` foram preservados. Não foram transferidos módulos ou controles do laboratório.

Detalhes e pendências herdadas estão em `docs/product-version.md`. Documentos históricos de arte e planejamento não comprovam a implementação de propostas.

## Validação histórica da transferência de 13/10/2026

Os **374 arquivos da base** foram conferidos por hash contra a árvore da main atual antes da integração. TypeScript (`tsc --noEmit`), build Vinext novo e `node --test tests/*.test.mjs` aprovados: **330 testes, zero falhas e zero ignorados**. `npm run build:vercel` também passou, com compilação e geração das rotas de produção do Next. `git diff --check` aprovado.

Os testes incluem persistência/RLS local com PGlite, HTTP, preservação de companheira/growth, reconhecimento do aviso, backup/snapshot, áudio simulado, preparo das imagens, pausa/retomada dos gestos, foco e movimento reduzido. Verificam geometria e renderizações nativas em larguras de 320–390 px e desktop, incluindo contatos das patas/água e recorte do céu, estrelas, lua e sol. O reconhecimento não redefine estudos ou memórias.

A infraestrutura de controle de navegador exigida pelo ambiente Sites não está disponível. Layout em navegador/aparelho, áudio percebido, login real e implantação Vercel não foram certificados nesta sessão; builds e testes locais não comprovam esses fluxos. Dependências, SQL, permissões, configuração de produto e documentos de estudos mantêm os contratos existentes.

GitHub guarda código e histórico. Os estudos da versão com login são sincronizados pelo Supabase; os backups JSON continuam disponíveis em Minha conta. A integração não sincroniza alterações do GitHub de volta ao Sites automaticamente.


## Entrega autorizada em 21/10/2026 — versão 2.2

Integração restrita ao sistema de versões e novidades publicado e revisado no laboratório, fonte `9c4e920dcb2df72232282d52a93c84b774f10cee`, sobre a main `c503b8a424df6cdf4fcf5632c2f799138cf2bb6a`. Os 387 arquivos da base foram materializados e conferidos por hash contra a árvore atual do GitHub antes da edição.

A página, o cartão de configurações, os acessos no menu/rodapé e o título usam uma fonte de versão comum e omitem o zero final na interface. As notas do GitHub incluem apenas funcionalidades presentes na base; 2.0.1 e 2.1 continuam restritas ao histórico do laboratório nesta entrega. Foi registrada a obrigação de atualizar o histórico em toda próxima entrega, preservando a autorização específica para envios externos.

Nenhuma mudança em estudos, regras de recompensa, engine, arte/marcha da Lumos, conta, SQL, dependências, configuração de hospedagem ou rotas de demonstração. O envio de código ao GitHub não comprova implantação concluída na Vercel.

### Verificação desta entrega

TypeScript (`npx tsc --noEmit`), build Vinext pelo helper oficial e `npm run build:vercel` passaram. A suíte `TZ=America/Sao_Paulo node --test tests/*.test.mjs` passou com **330 testes, zero falhas e zero ignorados**. `git diff --check` aprovado. Uma conferência direta do formatador validou sete casos: 1.0.0, 2.0.0, 2.1.0, 2.10.0, 2.0.1, 2.1.10 e 2.1.100.

No Chrome remoto foi conferida a interface integrada do produto com estado vazio de teste local, sem conta conectada: desktop, quadros de 320 e 390 px, cartão de configurações, histórico com título/texto longo expandido, explicação das versões, teclado e menu móvel com acesso à versão e fechamento após navegar. As páginas auxiliares de verificação foram retiradas da fonte antes da entrega. Não houve teste em aparelho físico, login real, sincronização remota ou certificação da implantação Vercel.


## Entrega complementar autorizada em 21/10/2026 — 2.0.1 e 2.1

Base: `ea434008528184aac3dfc4d505edc88af5ede68e`, com os 390 arquivos conferidos por hash. Fonte: Sites 173, `b51049618ff5edbdc194f2cb14bc00f6cbab64ed`. O proprietário autorizou especificamente a transferência dos dois conjuntos que ainda faltavam.

O produto recebe recuperação pausada do rascunho de foco no mesmo aparelho, exclusão conjunta de simulado e sessões vinculadas, recálculo das métricas e validação de gold. Recebe também aproximação ao chamar, descanso próximo, preparação dos hábitos, falas menos frequentes e controles reunidos em Interagir com restauração do foco de teclado. As notas 2.0.1 e 2.1 passam a integrar o histórico do GitHub; a versão corrente permanece 2.2.

As alterações de CSS somam somente as regras revisadas dos controles. Arte, poses, motor principal de caminhada, dados de conta, vínculos/memórias, auth, schema, dependências e hospedagem são preservados. Não entram módulos, fixtures, rotas, controles nem imagens exclusivas do laboratório. Os testes sintéticos pertencem à suíte de desenvolvimento e não carregam registros de usuário no produto.


### Validação da entrega complementar

TypeScript (`npx tsc --noEmit`), build Vinext pelo helper oficial, `npm run build:vercel` e `git diff --check` passaram. A suíte final `TZ=America/Sao_Paulo node --test tests/*.test.mjs` passou com **346 testes, zero falhas, cancelamentos ou ignorados**. Antes dela, os 15 testes específicos de recuperação/exclusão/intenção também passaram.

Conferência no Chrome remoto com aplicação real e estado sintético local, sem conta/sincronização: desktop e quadros de 320 e 390 px; controles e menu Interagir; abertura pela personagem; Escape com retorno de foco; Chamar com chegada e repouso sentado próximo; entrada em Estudar juntos e saída sem salvar somente a sessão de teste. O diálogo de exclusão vinculada exibiu nome longo e consequências em desktop, 390 e 320 px; as exclusões foram canceladas. A exclusão efetiva, recálculo e rejeição por saldo negativo são cobertos pelos testes de código, não por uma conta real.

As duas páginas temporárias e o adaptador de UUID para a prévia HTTP foram removidos antes dos builds e da suíte final. O `model.ts` final coincide com a base. Não houve teste em aparelho físico, login/sincronização real, medição de FPS, avaliação subjetiva de uma nova marcha ou certificação de implantação Vercel.


## Entrega autorizada — 2.2.1 — 02/11/2026

A main de partida é `9f86a978bbf5eb0f0e522d377966eb4e1529e6bf`, árvore `612bef11c3c73b11a1ba28e80ccc1fd75119847a`. Os 398 arquivos foram reconstituídos e conferidos pelo hash Git antes de aplicar a integração. A reorganização da conta vem da fonte Sites `a02e308b3641ddb96eb7c8e062f1b3f216ecdcb4` (publicação 174): Perfil separado de Segurança, senha sob demanda e espaçamentos consistentes.

O produto passa a usar o título estável `The System`; somente o laboratório mantém o número na aba. O histórico do produto recebe 2.2.1 e a política fica registrada em AGENTS.md. Arquivos exclusivos do GitHub e os demais 392 arquivos de produto permanecem preservados. Dados e controles de laboratório não integram o diff.

O layout foi conferido na prévia sintética do laboratório em desktop de 1280 px e quadros de 320/390 px, incluindo teclado, cancelamento, fonte ampliada e textos longos. Essa conferência não equivale a login, troca de senha, sincronização real ou teste em aparelho físico.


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

## Entrega autorizada — 2.3 — 07/11/2026

A proprietária solicitou transferir todas as implementações de produto pendentes do laboratório. Base GitHub conferida novamente: `e556e4a719d2a9486b6fc0b706fbcaacc1704164`, árvore `ed286a7114cab90f079975ec7b51ff170e8ed677`. Os 400 arquivos da base foram materializados e conferidos por hash Git antes de editar. Fonte publicada: Sites 182, `aa8cf98c696e36caa441121363f35f158e8fd966`.

A integração inclui a Central de Segurança administrativa com senha exclusiva, limite de tentativas, acesso temporário e seus 12 controles datados. Inclui componente, estilos, Edge Function, migração aditiva e testes. A função e a migração já pertenciam à implantação Supabase da entrega de origem: este envio registra as fontes, sem reaplicar SQL ou reimplantar funções. A central permanece restrita a admins no menu, nas rotas e no servidor; contas comuns recebem notas públicas apropriadas. A página de login reconhece o link explícito de conta e conserva seu destino, respeitando a restrição da central.

Também entram o bloqueio de importação durante foco/Dungeon, revalidação do estado atual no provider, pausa e preservação dos rascunhos ao sair, cópia local/backup conferido, preservação de salvamentos incertos e proteção contra respostas tardias. Logout usa o escopo local para preservar outros dispositivos. Detalhes e limites constam de `security-center.md` e `security-first-lot.md`.

O produto mantém o título `The System`, o destino Supabase de produção, os arquivos exclusivos, os estudos e os contratos existentes. Não entram a demonstração da central, dados fictícios, rotas/controles do laboratório, tela de preparação das contas nem a definição Vite que fixa o ambiente como laboratório. Testes sintéticos são arquivos de desenvolvimento e não carregam histórico acadêmico no produto. O compromisso de usar apenas recursos gratuitos foi preservado, sem criar projetos ou branches pagos.

Validação executada nesta base: TypeScript sem emissão, build Vinext, build Next/Vercel e suíte completa `TZ=America/Sao_Paulo node --test tests/*.test.mjs`, com **379 testes aprovados**, zero falhas, cancelamentos ou ignorados. A contagem difere dos 385 testes do laboratório porque sua suíte contém casos exclusivos da demonstração. O HTML estático do Next conserva o título exato `The System`; `git diff --check` passou.

Não houve teste com login, senha, estudo ou sincronização reais. A prévia visual da implementação de origem foi bloqueada pela revisão automática por possível transmissão de código privado; esta transferência não repete a rota bloqueada nem declara validação visual em computador/celular. A confirmação de commit no GitHub e os builds locais não comprovam, por si, a implantação Vercel; seu estado deve ser conferido separadamente.

## Entrega autorizada — 2.4 — 07/11/2026

Transferência da segurança revisada no laboratório 185 (fonte 7a3909f5b910eb75839f1f5147e63e6f2ffa067d), sobre main b9c2ab26dabb19af81c9f9a927a29c2b41040f5a. Os 416 arquivos e modos da árvore base 3f7e81d266fe452f5ecdd42cef39593e17473b4a foram conferidos antes da integração.

Entram dependências atualizadas, headers, gestão de cópias locais, interface de MFA/recuperação administrativa, diagnósticos e migração/handlers preparados para ativação coordenada. Título The System e política/rotas de produto preservados; nenhum cenário, controle ou dado do laboratório integra o diff. O banco e as funções Supabase reais não são alterados pelo push. Detalhes, ordem de ativação e limites em security-hardening-2.4.md.

Verificação da base integrada: 392 testes aprovados, builds Vinext/Next, TypeScript, compatibilidade do schema, título The System e diff sem whitespace inválido. Audit com zero críticas/altas e 16 nós moderados. Conferência visual e fluxos reais continuam pendentes; o envio não ativa o backend Supabase. Os arquivos protegidos de conta/estudos e a política de produto foram preservados.
