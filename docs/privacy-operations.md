# Privacidade: atendimento e operação

Versão 2026-09-15. Esta é uma rotina de atendimento proposta para operar os controles entregues; não é certificação de conformidade. O aviso público está em /privacidade. O canal informado pela proprietária é suporte@estudavel.app. A entrega e o recebimento dessa caixa não foram verificados nesta alteração. Confirmar a identidade civil/empresarial da responsável para completar a identificação pública antes da divulgação ampla.

## O fluxo entregue

Minha conta prepara um e-mail de acesso, correção ou exclusão. Não envia mensagens, não cria protocolo no banco e não exclui dados. O usuário precisa enviar a mensagem; a administração confirma recebimento por e-mail. O aviso explica essa limitação. Exportar backup já existe e foi preservado.

## Atendimento manual

1. Registrar data de recebimento, categoria, identificador mínimo da conta e responsável pelo atendimento em controle de acesso restrito. Não registrar senhas, tokens nem copiar estudos desnecessariamente.
2. Confirmar recebimento. Preferir o endereço cadastrado; se a identidade não estiver clara, pedir confirmação proporcional. O remetente aparente sozinho não autoriza exclusão. Não pedir documento civil como padrão.
3. Conferir prazo aplicável e enquadramento do projeto: acesso/confirmacão têm regime específico; não presumir que toda solicitação de exclusão tenha o mesmo prazo nem que pequeno porte dispense atendimento. Consultar LGPD/ANPD vigentes.
4. Para acesso, conferir exportação de estudos e informar separadamente cadastro, pedido, fornecedores e retenções pertinentes. Enviar apenas ao titular validado. Para correção, confirmar campos e manter vínculos estáveis.
5. Para exclusão, confirmar escopo e vontade do titular, oferecer exportação, revisar eventual fundamento de retenção e explicar exceções. Excluir conta Auth pode acionar cascata em app_members/study_state; conferir efeitos antes de executar. access_requests e reviewed_by possuem relações próprias: não prometer que cascata elimina tudo.
6. Somente após validação, executar remoções necessárias pelo procedimento administrativo apropriado e conferir ausência dos registros-alvo sem expor dados de outras pessoas. Revogar sessões conforme recursos do Auth. Tratar pedidos anteriores pelo e-mail da conta e registros de suporte separadamente.
7. Informar conclusão, escopo, dados retidos, justificativa e tratamento de backups. Cópias em dispositivos, arquivos exportados e backups do provedor não são apagados pelo formulário. Confirmar política real de backup antes de fornecer prazo. Se restaurar backup, reaplicar exclusões para não ressuscitar contas removidas.

## Revisão de acesso administrativo — pendente de confirmação operacional

- Conferir pessoas, integrações e credenciais com acesso a banco, Auth, repositório e publicação. Remover somente acessos desnecessários com escopo validado.
- Ativar MFA nas contas de infraestrutura da proprietária e responsáveis; não declarar que está ativo sem evidência. Preferir contas individuais e permissões mínimas.
- Nunca copiar service role para cliente, documentação pública ou logs. Restringir o acesso a ferramentas capazes de ler dados de usuários.
- Acesso a estudos para suporte deve ter finalidade, escopo e registro mínimo; não existe trilha imutável completa de consultas implementada nesta entrega.
- Conferir proteção contra senhas vazadas, remetente/SMTP, URLs de autenticação e política de sessão. Não mudar esses controles indiscriminadamente durante publicação de conteúdo.
- Inventariar fornecedores, regiões, contratos e mecanismos de transferência internacional. Banco em São Paulo não prova processamento integralmente nacional.
- Definir prazo de retenção para pedidos, logs e backups e implementar limpeza antes de anunciar expiração automática. O aviso atual informa que não existe expiração automática.
- Revisar bases legais por finalidade, identificação da responsável, tratamento de menores se aplicável e resposta a incidentes com apoio jurídico adequado. A interface não solicita consentimento genérico como substituto dessas definições.

## Incidentes

Preservar evidência mínima, conter o acesso afetado, identificar dados e titulares atingidos, registrar medidas e avaliar comunicações exigidas pela ANPD. Não divulgar tokens ou conteúdo pessoal ao investigar. Não prometer ausência de incidentes ou segurança absoluta.
