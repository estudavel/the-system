# Espelho do código no GitHub

Repositório privado: https://github.com/estudavel/the-system
Site: https://the-system-awakened.estudavel.chatgpt.site

## Fluxo autorizado

Publicar alterações primeiro no Sites para o proprietário conferir. Sempre pedir autorização explícita antes de escrever, enviar, mesclar ou atualizar este repositório. A autorização de uma atualização não autoriza as próximas. A publicação de código no repositório interno do Sites é uma operação separada.

Preservar mudanças realizadas diretamente no GitHub e nunca forçar a atualização de branches. A branch histórica `migration/vercel-supabase` não é a fonte atual do produto e não foi alterada nesta entrega. Mudanças na main podem disparar a integração com a Vercel; um push não comprova que a implantação foi concluída.

Enviar apenas código versionado, sem credenciais administrativas, arquivos de ambiente, dependências instaladas ou dados privados de estudo. URLs e chaves publicáveis de cliente não substituem autenticação e RLS.

## Versão enviada

Produto **2026.10.13**, origem laboratório Sites **v145**, commit `2cd3b14d8d8b9df6441b5744f229d99f28aaa683`. Base preservada: GitHub `main` em `d4a2de233f41c11908f3685c2cde24169140a78a`, com a entrega da v139. O proprietário pediu esta atualização explicitamente em 13/10/2026. A atualização usa a árvore atual como base e avanço normal da branch, sem forçar ou substituir seu histórico.

Esta entrega uniformiza os títulos dos cards, retira a faixa “Tenho”, prepara antecipadamente o fundo do refúgio, ajusta a cena à altura disponível e aos controles móveis, aplica iluminação ambiente à Lumos e acrescenta céu noturno com estrelas/lua e sol nascendo/se pondo. “Pôr do sol” conserva o valor salvo `dusk`. Observar pode iniciar um gesto físico e preserva uma ação em andamento; Examinar caverna pausa e retoma o percurso ao fechar o painel. A cadência automática anterior, de 35–65 segundos entre hábitos, permanece.

Preserva os recursos já entregues: apresentação “Conheça a Lumos”, selos **BETA**, card “Seu refúgio” no Monarca, companheira/refúgio, arte e registros de poses, jardim/descobertas, autonomia, áudio, foco na cena, leitores compatíveis, metas mínimas de 25 minutos e orientação de suporte. Não há envio de estado de navegador, estudos de usuário ou sessões de demonstração. As rotas autenticadas e o arquivo exclusivo `components/system/mission-guidance.tsx` foram preservados. Não foram transferidos módulos ou controles do laboratório.

Detalhes e pendências herdadas estão em `docs/product-version.md`. Documentos históricos de arte e planejamento não comprovam a implementação de propostas.

## Validação desta transferência

Os **374 arquivos da base** foram conferidos por hash contra a árvore da main atual antes da integração. TypeScript (`tsc --noEmit`), build Vinext novo e `node --test tests/*.test.mjs` aprovados: **330 testes, zero falhas e zero ignorados**. `npm run build:vercel` também passou, com compilação e geração das rotas de produção do Next. `git diff --check` aprovado.

Os testes incluem persistência/RLS local com PGlite, HTTP, preservação de companheira/growth, reconhecimento do aviso, backup/snapshot, áudio simulado, preparo das imagens, pausa/retomada dos gestos, foco e movimento reduzido. Verificam geometria e renderizações nativas em larguras de 320–390 px e desktop, incluindo contatos das patas/água e recorte do céu, estrelas, lua e sol. O reconhecimento não redefine estudos ou memórias.

A infraestrutura de controle de navegador exigida pelo ambiente Sites não está disponível. Layout em navegador/aparelho, áudio percebido, login real e implantação Vercel não foram certificados nesta sessão; builds e testes locais não comprovam esses fluxos. Dependências, SQL, permissões, configuração de produto e documentos de estudos mantêm os contratos existentes.

GitHub guarda código e histórico. Os estudos da versão com login são sincronizados pelo Supabase; os backups JSON continuam disponíveis em Minha conta. A integração não sincroniza alterações do GitHub de volta ao Sites automaticamente.
