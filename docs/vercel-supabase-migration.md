# Migração para Vercel + Supabase

## Estado

Preparação em branch separada; não substituir a publicação atual até validar a nova hospedagem e importar os estudos do proprietário. Supabase criado em 2026-09-11: `rmzbbgwzemdmslqxfxwx` (the-system), região sa-east-1, organização estudavel's projects. Custo de criação consultado e confirmado: 0/mês. Migração `study_state` aplicada. RLS ativo; acesso anônimo e escrita direta bloqueados. Banco ainda sem estudos e sem usuários de autenticação. Vercel: projeto `system` (`prj_Y3jgvu3wbf2oCPB9k4WU7RpAGvid`), integração GitHub funcionando. A branch migration/vercel-supabase já gera previews automaticamente. Configuração pública do projeto Supabase vinculada no cliente; overrides de ambiente continuam disponíveis.

## Arquitetura

- Next.js 16 na Vercel: configuração `vercel.json` existente, `next build`, saída `.next`.
- Supabase Auth identifica a conta. O cliente usa somente URL e chave publicável; nunca uma chave administrativa.
- `study_state` armazena o estado completo da versão 2 em JSONB, mantendo o modelo existente e relações do catálogo. Revisão e identificador de operação permitem detectar conflitos e repetir uma requisição sem duplicar recompensas.
- RLS permite apenas leitura do proprietário. Escritas passam por função com `auth.uid()` e comparação da revisão. Escrita direta é negada.
- A função grava somente na conta autenticada, sem aceitar identificador de proprietário enviado pelo cliente.
- Sincronização verifica mudanças da conta a cada 15 segundos quando não há portal em andamento. Relógios ativos são locais; sessões concluídas são sincronizadas.
- Cópias pendentes são separadas por conta. Conflitos exigem exportar/revisar a cópia local; não há mesclagem automática.

## Configuração após as conexões

1. Inspecionar organizações, projetos existentes e planos das contas conectadas. Reutilizar um projeto explicitamente destinado ao System; se não existir, criar um projeto dedicado após avaliar os limites disponíveis. Não ativar upgrades pagos silenciosamente.
2. Aplicar `supabase/migrations/202609110001_study_state.sql` no projeto novo e testar autenticação, RLS e função no ambiente real. O teste local usa PostgreSQL via PGlite, com duas identidades simuladas; não substitui a validação no Supabase.
3. Configurar a conta do proprietário com convite/login, desativar cadastro público e configurar o envio de e-mails de autenticação. O formulário oferece senha e link por e-mail apenas para contas existentes.
4. Conectar o repositório privado `estudavel/the-system` à Vercel. Primeiro publicar a branch de migração em Preview. Node 22; comando `npm run build:vercel`; instalação `npm ci`. Usar Supabase de teste em previews de mudanças futuras, sem expor dados de produção.
5. Adicionar `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Definir Site URL e Redirect URLs no Supabase para os endereços exatos aprovados, sem curingas amplos.
6. Compilar na Vercel e verificar no desktop e celular: login, sessão, resumo, revisões, importação, logout, queda de conexão, reabertura com pendências e conflito entre dispositivos. Confirmar que uma conta não lê nem modifica outra.
7. No navegador onde há estudos, exportar o backup em Configurações do endereço antigo. É uma operação no dispositivo do usuário: o servidor e o novo domínio não leem o localStorage antigo.
8. Importar no portal novo: conferir contagens, confirmar importação, verificar sessões, XP, recalls e configurações. Não mesclar backups de dois dispositivos sem análise para evitar duplicação.
9. Somente após validação, promover a versão da Vercel e definir main como branch de produção. Manter o endereço antigo disponível para recuperação, avisando que estudos posteriores feitos ali não são sincronizados.

## Validação já executada

- 43 testes existentes de regras de estudo aprovados.
- Testes de importação e PostgreSQL: isolamento entre duas contas, rejeição de escrita direta, ausência de autenticação, conflito de revisão e repetição idempotente.
- TypeScript validado durante a preparação.
- Compilação Next.js local bloqueada pelo ambiente: `uv_resident_set_memory` / ENOENT, tanto Turbopack quanto webpack. Validar build real na Vercel antes de promover; não foi constatado sucesso de build ou publicação.

## Operação e recuperação

GitHub guarda o código; não guarda os estudos. Manter exportação JSON disponível e definir política de backup do banco compatível com o plano escolhido antes do corte definitivo. Não considerar histórico Git como backup do Supabase.

Se a nova publicação falhar, o site antigo permanece disponível. Os estudos posteriores realizados na versão nova devem ser exportados dela antes de voltar; não existe sincronização reversa automática.

## Verificação da infraestrutura em 2026-09-11

Build da migração na Vercel: compilação, TypeScript e geração estática concluídos com sucesso no commit `648779ebfd323c14d02666cb0a055695ef5dd542`, deployment `dpl_DZ1BfmaxrNeMBtRQpKY2WUFT7xKR`. Isso resolve a limitação do build local relatada acima.

O advisor sinaliza a função SECURITY DEFINER executável por authenticated. Esse acesso é intencional: a função checa auth.uid(), não recebe owner_id do cliente, tem search_path vazio, bloqueia chamadas anônimas e compara revisão sob lock por proprietário. Manter revisão de segurança ao alterar esse código; não conceder escrita direta na tabela para remover o aviso.

Próximo bloqueio: os conectores disponíveis não expõem operações de administração do Supabase Auth (usuários/configuração/SMTP/URLs). O proprietário precisa criar sua conta no painel Authentication → Users → Add user (e-mail/senha, confirmação apropriada) e configurar Site URL/Redirect URLs para o endereço definitivo antes de usar links por e-mail. Não inserir manualmente registros em auth.users por SQL e não colocar chaves administrativas no cliente. Não alterar a produção até autenticação, importação e sincronização entre dispositivos serem verificadas.

## Atualização aprovada em 2026-09-13

Código correspondente ao Sites v20, origem `b14a04f9ba36382e3d297bfd1b831882c9e91f62`, enviado ao GitHub com autorização explícita do proprietário. Inclui contas por convite sem catálogo obrigatório, Minha conta com perfil/senha/backups/administração, login transparente animado com pausa e emblemas por nível/conquistas. Os emblemas são cosméticos e não alteram XP ou gold.

A conta atual do proprietário foi confirmada como administrador ativo no Supabase em 2026-09-13. A estrutura de membros e a função de administração já foram aplicadas durante a preparação no Sites; não reaplicar migrações ou recriar usuários para publicar esta interface.

Validação desta atualização: TypeScript, compilação Sites, carregamento HTML e testes de identidade, backups e isolamento de contas aprovados. A validação visual e o fluxo completo entre dispositivos permanecem pendentes. O envio atual atualiza a branch de migração e seu Preview; não promove automaticamente a main.

Fluxo permanente solicitado pelo proprietário: publicar mudanças primeiro no Sites e sempre pedir autorização antes de cada atualização no GitHub.
