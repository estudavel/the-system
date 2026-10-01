# Espelho do código no GitHub

Repositório privado: https://github.com/estudavel/the-system
Site: https://the-system-awakened.estudavel.chatgpt.site

## Fluxo autorizado

Publicar alterações primeiro no Sites para o proprietário conferir. Sempre pedir autorização explícita antes de escrever, enviar, mesclar ou atualizar este repositório. A autorização de uma atualização não autoriza as próximas. A publicação de código no repositório interno do Sites é uma operação separada.

Preservar mudanças realizadas diretamente no GitHub e nunca forçar a atualização de branches. A branch histórica `migration/vercel-supabase` não é a fonte atual do produto e não foi alterada nesta entrega. Mudanças na main podem disparar a integração com a Vercel; um push não comprova que a implantação foi concluída.

Enviar apenas código versionado, sem credenciais administrativas, arquivos de ambiente, dependências instaladas ou dados privados de estudo. URLs e chaves publicáveis de cliente não substituem autenticação e RLS.

## Versão enviada

Versão funcional do produto: **2026.10.01**, registrada também em `docs/product-version.md` no laboratório. Origem: Sites v91, commit `8338e4c3564d0a5e64b15b20ed020cb9b6f50c2e`. O proprietário autorizou esta atualização em 2026-10-01 ao pedir que ambos ficassem na mesma versão e que a última alteração dos pilares fosse desfeita.

Inclui as metas semanais por objetivo, a comparação de semanas e a distribuição do tempo por disciplina da v89. Mantém a Dungeon com preparação, cronômetro e resultado, análise do desempenho, chave arrastável com alternativa acessível, central de avisos e glass adaptativo transparente. A implementação de frentes pessoais da v90 foi retirada, restaurando os quatro pilares anteriores. O leitor preserva a organização retirada em `retiredPersonalFronts`, um arquivo lógico de compatibilidade dentro do estado e dos backups, sem reativar a funcionalidade nem inventar progresso. Consulte `docs/pillar-rollback.md`.

Os cenários fictícios, as rotas e os controles do laboratório permanecem somente no Sites. A prévia pública que já existia no produto é preservada, e novas contas continuam sem conteúdo acadêmico pré-carregado. O cronômetro da Dungeon é local ao dispositivo; resultados concluídos e estado de leitura dos avisos são sincronizados.

Validação desta transferência: 182 testes no produto e 185 no laboratório, TypeScript e builds novos Vinext aprovados. O teste HTTP do produto também foi repetido sobre o build novo. A revisão visual em celular e desktop não pôde ser executada porque o controle de navegador exigido pelo ambiente Sites não estava disponível. Não foram certificados nesta entrega o build Next.js, a implantação Vercel nem a configuração viva do Supabase.

GitHub guarda código e histórico. Os estudos da versão com login são sincronizados pelo Supabase; os backups JSON continuam disponíveis em Minha conta. A integração não sincroniza alterações do GitHub de volta ao Sites automaticamente.
