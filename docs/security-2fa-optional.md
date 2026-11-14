# 2FA opcional — correção 2.4.1, 14/11/2026

O bloqueio estava no frontend da versão 2.4: AdminMfaBoundary só aceitava aal2, inclusive quando o próprio Auth informava currentLevel=aal1 e nextLevel=aal1, isto é, sem fator verificado. Isso tornava obrigatório configurar um autenticador para chegar à senha exclusiva da central.

A correção aceita aal1/aal1 e aal2. Mantém a confirmação quando a conta optou pelo recurso (aal1/aal2), e continua fechada se a consulta falhar ou não houver sessão válida. Cadastro segue explícito e identificado como opcional. Nenhum fator existente é removido e nenhuma credencial é alterada. Identidade administrativa, associação ativa, senha exclusiva da central, limites e expiração continuam sendo exigidos.

O helper compartilhado dos handlers preparados acompanha a mesma política: sem TOTP verificado, uma identidade/sessão válida pode seguir; com TOTP verificado, exige aal2. O fluxo separado de redefinição da senha exclusiva continua exigindo confirmação recente do autenticador e reautenticação. Não se alteram SQL, estudos, permissões ou as regras de domínio.

A consulta de metadados em 14/11 confirmou que a função security-center implantada ainda é a versão 1, sem a exigência de MFA introduzida no código preparado da 2.4. Por isso não é preciso publicar as funções/migração pendentes para corrigir o bloqueio atual. Não ativar o restante do backend para fazer esta correção.

Testes de regressão cobrem acesso sem 2FA, fator pendente que não ativa a exigência, desafio preservado após ativação, falha da consulta e senha exclusiva incorreta. Os testes sintéticos não comprovam login real nem alteram fatores/contas existentes. A entrega externa ao GitHub é separada da publicação no laboratório e depende de autorização específica conforme AGENTS.md.

Validação desta revisão: 31 testes focados e suíte completa com 402 testes aprovados, zero falhas/cancelamentos/ignorados; builds Vinext e Next/TypeScript aprovados, diff sem erros de whitespace. Não houve nova conferência visual em navegador, login real, cadastramento/remoção de fator, alteração de senha, migração ou publicação de Edge Function. Na conclusão da revisão do laboratório, o produto no GitHub ainda estava em 2e09c4f. O envio desta correção foi autorizado pela proprietária em 14/11/2026.

## Transferência autorizada ao produto

Fonte Sites 186: a7d1a987c44dce0722758d638e55e021f9ec64c3. Base GitHub: 2e09c4f0b3cdbbf47d2eed033a6d6615f64feef0, árvore ac480ee04117e253cf853b308c6ce50cf58a904b. São transferidos somente os nove arquivos da correção e seus testes/notas. Os seis arquivos de lógica/testes são idênticos à fonte já validada; notas e teste de versão foram adaptados preservando o histórico e o título do produto. Não são transferidos dados, rotas, controles ou configurações do laboratório. Sem mudança de dependências, SQL ou implantação das funções Supabase.
