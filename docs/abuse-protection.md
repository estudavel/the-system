# Proteção contra abuso — 23/11/2026

## Estado desta entrega

Backend aplicado ao projeto rmzbbgwzemdmslqxfxwx: migração abuse_protection; account-admin v6; security-center v2. O pacote exato compatível com os serviços anteriores está em supabase/operations/abuse-rollout. Ele não ativa os recursos de autenticação/diagnóstico nem a migração security_hardening que continuam preparados separadamente.

Laboratório: versão 2.5.1, com tratamento de espera na sincronização. Entrega ao GitHub externo autorizada pela proprietária nesta conversa. A versão principal anterior continua compatível com os limites do backend e mantém sua repetição existente de 15 segundos; esta entrega inclui o cliente que respeita a espera indicada pelo servidor.

## Controles

Contadores persistentes em tabela privada com RLS e privilégios exclusivos do serviço. Limites atômicos por escopo/chave, expiração e limpeza limitada. Endereços e e-mails usados como sinais recebem HMAC com chave mantida no servidor e rotação diária; não são armazenados em texto. Endereço usa o último salto encaminhado pelo gateway, somente como sinal de abuso. Cabeçalhos encaminhados não comprovam identidade e a confiabilidade desse sinal depende da sanitização do gateway. Limites por conta e teto global não dependem dele.

| Operação | Teto |
| --- | --- |
| Entrada account-admin por sinal de endereço | 180/min |
| Entrada security-center por sinal de endereço | 120/min |
| account-admin por conta validada | 120/min |
| security-center por conta validada | 60/min |
| Pedido de acesso por sinal de endereço | 5/10min |
| Pedido de acesso por e-mail normalizado | 3/h |
| Tentativas válidas de pedido de acesso, total | 120/h |
| Novos pedidos cadastrados, total preexistente | 100/h |
| Escritas de estudos por conta | 120/min e 3600/h |

O formulário mantém honeypot, validação e deduplicação; ganha cotas persistentes. Isso reduz automação simples e repetitiva; não é CAPTCHA nem garantia de ausência de bots. O parser da operação pública passa a limitar bytes durante a leitura. Não foi contratado serviço adicional.

Escritas são limitadas por trigger no banco, cobrindo a RPC e não só o navegador. Rejeições não modificam payload, revisão, mutation_id ou histórico. A repetição idempotente de uma mutação já confirmada continua funcionando mesmo quando a cota de novas escritas foi atingida. Contadores de escritas recusadas revertem com a transação; a cota existente continua cheia até expirar. Manutenção pelo serviço sem identidade de usuário fica fora do trigger.

O cliente conserva a fila local, a mesma mutação incerta e as edições posteriores. Diante de STUDY_RATE_LIMIT respeita a espera informada com margem; demais falhas recebem espera progressiva. Não renova incessantemente uma gravação enquanto há espera pendente. Conflitos continuam exigindo o fluxo próprio de recuperação.

## Verificação

Testes sintéticos de permissões, isolamento de cotas, expiração, bloqueio antes de autenticação, honeypot, preservação de estudo/revisão/mutação, repetição idempotente, retomada e espera do componente real. TypeScript e build Vinext aprovados. Checagens no serviço: orçamento sintético em transação revertida, grants e código implantado. Digest agregado de payload/revisão/mutação permaneceu igual antes/depois da implantação. Nenhuma conta real foi criada e nenhuma senha foi alterada.

Inspeção visual de novidades em desktop com demonstração fictícia. Não houve teste visual em celular, sessão real autenticada nem teste de carga/DDoS. O firewall Vercel não foi alterado; a integração não permitiu leitura das regras na análise anterior. Esta etapa não configura CAPTCHA do Auth, alertas, limites de leituras REST ou proteção universal de todos os endpoints da plataforma.

## Recuperação operacional

Em regressão de salvamento, remover somente o trigger throttle_study_write de public.study_state restaura a política anterior de frequência, sem alterar dados. Para funções Edge, reimplantar a versão anterior ou remover apenas o uso de abuse.js mantendo a autenticação vigente. Preservar os contadores para diagnóstico. Não aplicar a antiga migração security_hardening como rollback ou como pré-requisito desta entrega.

Resultado final após integração: 411 testes aprovados, zero falhas; TypeScript, builds Vinext e Next concluídos. Advisors mantêm os dois avisos anteriores (RPC de estudo SECURITY DEFINER e proteção de senhas vazadas desativada). A nova tabela privada adiciona apenas o aviso informativo de RLS sem políticas, intencional para acesso exclusivo do serviço; nenhum novo SECURITY DEFINER executável por cliente foi exposto.

Integração da fonte remota 644448c: preservados integralmente os ajustes de estudo e calendário da versão 2.5.0; esta etapa de proteção passa a 2.5.1.
