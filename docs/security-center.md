# Central de Segurança — produto 2.3

## Fonte e alcance

Integração autorizada em 07/11/2026, a partir da fonte publicada do laboratório Sites 182, `aa8cf98c696e36caa441121363f35f158e8fd966`, sobre a main `e556e4a719d2a9486b6fc0b706fbcaacc1704164`. A implementação de origem foi publicada em 05/11 e recebeu ajustes de visibilidade em 06/11. O retrato de auditoria permanece datado de 05/11; a data de consulta não equivale a uma nova varredura.

Central de consulta em `#security`, com acesso por Minha conta → Administração e pelo último item do menu Sistema, após Configurações. Somente administradores veem esses acessos. Contas comuns e visitantes recebem o painel do caçador ao abrir o endereço direto, inclusive após perda do papel administrativo. O componente protegido não inicializa o cliente nem listeners quando montado sem papel admin.

Na revisão de texto de 07/11/2026, Novidades e Sobre o Sistema passam a apresentar a 2.3 como “Segurança reforçada”, somente com mensagem geral de proteção e confiabilidade, inclusive para administradores. As medidas implementadas não são detalhadas nessas notas. A 2.2.2 conserva suas notas públicas de Perfil e os detalhes históricos apropriados aos admins. Essa projeção é apresentação, não segredo do código cliente: a autorização efetiva permanece no servidor.

A função `security-center` valida o usuário no Auth e confere papel admin, associação ativa e prazo em todas as chamadas. A senha exclusiva protege somente esta central; o painel e a função `account-admin` conservam suas permissões anteriores. Os 12 controles distinguem itens examinados, pendentes e não verificados. A central não lê estudos nem contém comandos para alterar infraestrutura ou permissões.

## Senha e sessão

No primeiro uso, o administrador confirma a senha de entrada e define uma senha exclusiva diferente, de 14–128 caracteres. A confirmação usa uma sessão temporária no servidor, encerrada com escopo local. A proprietária define a senha na interface; nenhum segredo deve ser enviado por conversa, log ou commit.

O servidor armazena PBKDF2-HMAC-SHA256 com 600.000 iterações e salt aleatório de 256 bits, sem texto de senha. Cinco tentativas são reservadas transacionalmente por janela de 15 minutos. Esse limite protege a credencial da central por conta; não representa proteção geral de IP ou de login.

O handle aleatório existe somente na memória da aba; o banco conserva seu SHA-256, vínculo à sessão Auth e validade fixa de dez minutos. Ocultar a aba, sair da tela, bloquear ou expirar remove o acesso local. O bloqueio no servidor é best effort sob falha de rede. Tokens de acesso já emitidos continuam sujeitos à expiração. MFA e recuperação/troca da senha exclusiva permanecem para etapa própria; não há reset público dessa senha.

## Backend e reprodução

A migração `20261105205306_admin_security_center.sql` e a Edge Function correspondem à entrega implantada no Supabase durante a implementação de origem. A transferência ao GitHub registra esse código e não reaplica a migração nem reimplanta funções.

A migração adiciona somente tabela no schema `private` e RPC exclusiva do serviço. RLS ativo; anon/authenticated sem acesso à tabela ou RPC. O serviço recebe SELECT/INSERT/UPDATE, sem DELETE/TRUNCATE, e a RPC INVOKER com search_path vazio também verifica o administrador ativo. Estudos, associações, convites e RPCs anteriores não são alterados.

A função foi publicada com verify_jwt=true, além da validação própria por getUser. CORS aceita o domínio canônico do produto e a origem do laboratório da entrega original. A chave de serviço vem do ambiente padrão da função e nunca do cliente. Em outro projeto, conferir as configurações efetivas antes de reproduzir a implantação; não executar indiscriminadamente scripts antigos.

Não são transferidos a demonstração `SecurityCenterLab`, seus dados, seus atalhos ou as rotas do laboratório. O produto mantém o título de navegador `The System`, sem número.

## Validação e reversão

Os testes usam PGlite, Auth e serviço simulados para verificar autorização, grants, setup, hash, tentativas, vínculo da sessão, expiração, bloqueio, associação suspensa, menu, roteamento e projeção das notas. Não equivalem a login real ou operação com senha da proprietária. Os resultados da transferência são registrados em `github-mirror.md`.

Rollback de interface: reverter apenas o código desta integração. A tabela privada pode permanecer inacessível ao cliente. Interromper a função exige procedimento separado e autorizado; não alterar `account-admin` nem apagar credenciais ou estudos. A remoção permanente da tabela e a recuperação da senha exigem procedimento administrativo validado.
