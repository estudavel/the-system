# Entrega de segurança 2.4 — 07/11/2026

## Código do produto e alcance

Transferência autorizada pela proprietária a partir do laboratório Sites 185, fonte 7a3909f5b910eb75839f1f5147e63e6f2ffa067d, sobre a main b9c2ab26dabb19af81c9f9a927a29c2b41040f5a. A árvore base 3f7e81d266fe452f5ecdd42cef39593e17473b4a foi reconstituída e conferida integralmente por hash e modo dos 416 arquivos antes da edição.

O produto preserva suas rotas, histórico anterior, título The System, controles de conta e funcionamento da Lumos. Não foram transferidos módulos, cenários, dados, controles, páginas de QA ou flags de laboratório. Os dados sintéticos dos testes não são carregados na aplicação. A entrega contém código e uma migração preparada; o push não executa SQL nem publica Edge Functions Supabase.

## Alterações

- Atualizações de Next 16.4.5, React/DOM/RSC 19.3.1, Vinext 1.4.4, Zod 4.6.7, Vite 8.3.6, Cloudflare plugin 1.67.0, Wrangler 4.158.0, sharp 0.35.5 e transitivas compatíveis; lockfile preservado. Sem contratação de serviço ou branch paga.
- Headers para enquadramento, MIME, referrer e permissões de dispositivos; CSP básica aplicada e política ampla somente Report-Only. HSTS no Worker em HTTPS. Otimização de imagem desativada onde desnecessária, endpoint Vinext de imagens fechado. Isso não equivale a uma CSP estrita de scripts ou proteção integral contra XSS.
- Cadastro de autenticadores TOTP e confirmação para acessar os controles administrativos. Segredos não persistidos pela aplicação; resultados privados tardios descartados depois de ocultação/desmontagem. Há cadastro de fator adicional, sem remoção automática de fatores confirmados. A identidade real e o cadastramento dos fatores cabem ao proprietário.
- Fluxo de redefinição da senha exclusiva da central com TOTP recente e reautenticação da conta, invalidação dos desbloqueios anteriores e evento sem segredos. O servidor correspondente permanece preparado para publicação coordenada.
- Área de cópias deste aparelho com download original, tamanho/data e remoção explícita somente de arquivos antigos de recuperação, após conferência. Cópias em uso, pendências e recuperação atual ficam protegidas. Nada é expirado ou apagado automaticamente. Um download solicitado não comprova arquivo salvo; perfil de navegador compartilhado permanece um limite de privacidade local.
- Diagnósticos datados do catálogo separados da auditoria histórica de 05/11. Erro de consulta não vira status verificado. RLS ativada não é apresentada como teste completo de isolamento.
- Notas públicas gerais, com benefícios de segurança e confiabilidade, preservando a decisão de não expor os mecanismos nas Novidades.

## Backend preparado, ainda não ativado por esta entrega

A migração 20261107214135_security_hardening.sql, gerada anteriormente com Supabase CLI e testada localmente, inclui:

- Validação estrutural de documentos com snapshot JSON Schema derivado do modelo Zod. Defaults opcionais preservam entradas anteriores. Campos adicionais são tolerados; relações e progressão continuam no validador de domínio. O comando node scripts/study-document-schema.mjs detecta divergência do snapshot.
- Constraint NOT VALID para novas gravações sem reescrever/excluir documentos existentes. RPC preserva identidade, associação ativa, isolamento, locks, revisão, mutation ID, idempotência e conflitos. Documento inválido não substitui o estado confirmado.
- Contadores exclusivos do serviço: 120 tentativas/h global e cinco/10 minutos por impressão HMAC do endereço recebido; limpeza acima de 24h. Sem IP bruto ou e-mail nos contadores. Conferir o comportamento do header x-forwarded-for no gateway antes de afirmar garantia por IP; NAT ou endereço ausente pode agrupar pessoas.
- Histórico acessível ao serviço por SELECT/INSERT, sem UPDATE/DELETE/TRUNCATE; RPCs de redefinição e diagnósticos privados aos clientes.

O frontend usa MFA para a administração, mas a exigência completa no servidor depende da publicação das funções. O simples push não ativa essas garantias no serviço real. O frontend continua acessível para configurar os autenticadores em Minha conta. Se o backend antigo não oferecer diagnósticos, a interface apresenta sua indisponibilidade. Redefinição depende do backend novo; não é anunciada como concluída antes da resposta.

### Ordem de ativação

1. Conferir destino, ledger, catálogos e rollback. Antes de aplicar a validação, conferir compatibilidade dos documentos existentes por contagens agregadas sem imprimir estudos ou informações pessoais; resolver incompatibilidades sem backfill de progresso/IDs.
2. Aplicar a migração uma vez, conferir grants/constraint e negação de acesso dos clientes aos RPCs privados.
3. Confirmar implantação do frontend correspondente e cadastrar/confirmar autenticadores reais e reserva pelo proprietário.
4. Publicar account-admin e security-center com o helper _shared/admin-mfa.js e a política de validação de JWT correspondente. Não publicar a exigência do servidor antes da interface capaz de confirmar o fator.
5. Conferir recusa de aal1, acesso administrativo aal2, código recente para redefinição, limites, expiração e operações comuns. Não criar convites, e-mails ou cadastros fictícios em produção como teste.

Não remover estudos, filas, cópias ou fatores MFA para fazer rollback. A reversão do frontend depois da ativação estrita do servidor deve ser coordenada para manter a administração acessível.

## Banco e restauração

Leitura de catálogo no laboratório em 07/11 registrou Postgres 17.6, plataforma 17.6.1.166; extensões plpgsql, pg_stat_statements, uuid-ossp, pgcrypto e supabase_vault. Não foram encontrados ltree/btree_gist, índices GiST nem referências textuais às cifras legadas pesquisadas nas funções public/private; isso não exclui SQL dinâmico ou uso externo.

O teste local usa dumpDataDir do PGlite e uma nova instância restaurada para conferir documento sintético, grants e isolamento de duas identidades fictícias. Não é restauração do backup hospedado, de Auth/Storage ou de toda a infraestrutura.

Upgrade real continua pendente. Conferir versão corrigida suportada pelo provedor (referência mínima 17.11, verificar disponibilidade no dia), backup completo, restauração em destino isolado efetivamente gratuito, componentes externos, integridade e janela de indisponibilidade. Se faltar destino/backup gratuito adequado, não contratar branch nem executar upgrade. Não houve reinício, upgrade ou alteração de conta/banco real nesta transferência.

## Validação e limites

Executar builds Next e Vinext e a suíte do produto após a adaptação. Os testes incluem consultas SQL reais no PGlite, recusa de payload inválido sem alterar revisão/mutação, isolamento A/B, restauração sintética, grants, redefinição com MFA recente/senha correta, parser limitado por bytes, cópias locais e respostas tardias com tela oculta.

O teste de artefatos lê entrypoint, shell português, manifesto e headers compilados sem iniciar rede/runtime; não comprova resposta HTTP. O teste Node anterior não suporta o protocolo cloudflare: do novo runtime. O laboratório teve 398 testes aprovados e ambos os builds; esses números são históricos e não substituem a validação desta base do produto.

A conferência visual do laboratório permaneceu pendente após a solicitação de login expirar. Não se certificam desktop/celular, aparelho físico, login, sincronização, MFA/recuperação reais ou resposta HTTP do Worker nesta transferência. A suíte ESLint geral tem pendências anteriores sob as regras atualizadas e não é apresentada como aprovada. O audit do laboratório tinha zero alertas críticos/altos e 16 nós moderados; a análise não afirma ausência total de vulnerabilidades.

Validação final da transferência: 392 testes do produto aprovados, zero falhas/cancelamentos/ignorados; builds Vinext e Next concluídos, com TypeScript aprovado no build Next; schema gerado compatível; título estático The System preservado; diff sem erros de whitespace. Os seis testes exclusivos de demonstração do laboratório ficaram fora do produto. Os builds foram conferidos sequencialmente porque ambos geram tipos sob .next. O audit desta base confirmou zero críticas/altas e 16 nós moderados. A análise dos novos componentes não encontrou erros; mantém o aviso do QR nativo, que não deve ser enviado a um otimizador remoto.
