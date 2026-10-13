# Espelho do código no GitHub

Repositório privado: https://github.com/estudavel/the-system
Site: https://the-system-awakened.estudavel.chatgpt.site

## Fluxo autorizado

Publicar alterações primeiro no Sites para o proprietário conferir. Sempre pedir autorização explícita antes de escrever, enviar, mesclar ou atualizar este repositório. A autorização de uma atualização não autoriza as próximas. A publicação de código no repositório interno do Sites é uma operação separada.

Preservar mudanças realizadas diretamente no GitHub e nunca forçar a atualização de branches. A branch histórica `migration/vercel-supabase` não é a fonte atual do produto e não foi alterada nesta entrega. Mudanças na main podem disparar a integração com a Vercel; um push não comprova que a implantação foi concluída.

Enviar apenas código versionado, sem credenciais administrativas, arquivos de ambiente, dependências instaladas ou dados privados de estudo. URLs e chaves publicáveis de cliente não substituem autenticação e RLS.

## Versão enviada

Produto **2026.10.12**, origem laboratório Sites **v139**, commit `848835eb185179a8d52fcb60ec5c267bb0b3c8d2`. Base preservada: GitHub `main` em `044e5b95d01477e89cb63039781ed795abaade29`. O proprietário pediu esta atualização explicitamente em 12/10/2026. O envio usa a árvore atual como base e atualização normal de branch, sem sobrescrever o histórico.

Esta entrega acrescenta a apresentação nos Primeiros passos, o card “Seu refúgio” acima da evolução e os selos **BETA** com explicação reabrível. Preserva os recursos já entregues: Lumos/refúgio, arte e registros de poses, jardim/descobertas, autonomia, áudio, foco na cena, leitores compatíveis, metas mínimas de 25 minutos e orientação de suporte. A companheira é habilitada nas contas desta versão do produto; o roteamento autenticado do laboratório permanece como publicado na v134. Não há envio de estado de navegador, estudos de usuário ou sessões de demonstração. O arquivo exclusivo `components/system/mission-guidance.tsx` foi mantido sem alterações.

Detalhes e pendências herdadas estão em `docs/product-version.md`. Documentos de arte e planejamento representam a evolução do laboratório e não comprovam implementação de propostas.

## Validação desta transferência

Nesta transferência, TypeScript (`tsc --noEmit`), build Vinext novo e `node --test tests/*.test.mjs` aprovados: **314 testes, zero falhas e zero ignorados**. Incluem testes HTTP, persistência/RLS local com PGlite, preservação de companheira/growth, reconhecimento e reabertura do aviso, backup/snapshot, áudio simulado e poses/geometria. `git diff --check` aprovado; os 370 arquivos da base foram conferidos contra a árvore da main atual. A revisão preserva os arquivos exclusivos do GitHub e não transfere os módulos/controles de demonstração do laboratório.

Na entrega anterior, `npm run build:vercel` e `npm run build:vercel -- --webpack` foram bloqueados por `ENOENT: uv_resident_set_memory` antes de compilar a aplicação. Não foram repetidos nesta alteração de interface; o caminho Next/Vercel não está certificado localmente. Dependências e configuração de produto permanecem como na base. A infraestrutura de controle de navegador exigida pelo ambiente Sites não está disponível; desktop/celular, áudio percebido e login real permanecem sem certificação nesta sessão.

GitHub guarda código e histórico. Os estudos da versão com login são sincronizados pelo Supabase; os backups JSON continuam disponíveis em Minha conta. A integração não sincroniza alterações do GitHub de volta ao Sites automaticamente.
