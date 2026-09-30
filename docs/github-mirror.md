# Espelho do código no GitHub

Repositório privado: https://github.com/estudavel/the-system
Site: https://the-system-awakened.estudavel.chatgpt.site

## Fluxo autorizado

Publicar alterações primeiro no Sites para o proprietário conferir. Sempre pedir autorização explícita antes de escrever, enviar, mesclar ou atualizar este repositório. A autorização de uma atualização não autoriza as próximas. A publicação de código no repositório interno do Sites é uma operação separada.

Preservar mudanças realizadas diretamente no GitHub e nunca forçar a atualização de branches. A migração Vercel/Supabase permanece em `migration/vercel-supabase` e no PR #1 até a conclusão das verificações de acesso, importação e sincronização. Pushes nessa branch geram previews na Vercel; mudanças na main podem atualizar a produção.

Enviar apenas código versionado, sem credenciais administrativas, arquivos de ambiente, dependências instaladas ou dados privados de estudo. URLs e chaves publicáveis de cliente não substituem autenticação e RLS.

## Versão enviada

Origem: Sites v88, commit `8ce55d9356ae3233360c4e1ab5fd6928bc64f3db`. Envio autorizado pelo proprietário em 2026-09-30. Inclui a Dungeon com preparação, cronômetro e resultado, análise do desempenho, chave arrastável com alternativa acessível, central de avisos e glass adaptativo transparente nos painéis, cabeçalho e menus.

Os cenários fictícios, as rotas e os controles do laboratório permanecem somente no Sites. A prévia pública que já existia no produto é preservada, e novas contas continuam sem conteúdo acadêmico pré-carregado. O cronômetro da Dungeon é local ao dispositivo; resultados concluídos e estado de leitura dos avisos são sincronizados.

Validação desta transferência: 167 testes, TypeScript e compilação Vinext aprovados. A compilação local do Next.js ficou limitada pelo erro de ambiente `uv_resident_set_memory`; a integração Vercel verifica a publicação. A conferência visual em celular e desktop ficou bloqueada pelo login do navegador de verificação.

GitHub guarda código e histórico. Os estudos da versão com login são sincronizados pelo Supabase; os backups JSON continuam disponíveis em Minha conta. A integração não sincroniza alterações do GitHub de volta ao Sites automaticamente.
