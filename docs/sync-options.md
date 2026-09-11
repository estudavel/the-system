# Sincronização — opções para o The System

Avaliação em 10/09/2026. Proposta para uma etapa futura; nenhuma conexão foi ativada. Os registros continuam locais ao navegador.

## Opções

1. **Banco do próprio Site (D1), associado à conta — recomendado.** Usar as capacidades de persistência e autenticação do Site para manter uma fonte compartilhada entre celular e computador. A aplicação precisa implementar leitura, salvamento com revisão e recuperação de conflitos; adicionar um banco sozinho não sincroniza o estado atual.
2. **GitHub privado para backup com histórico.** Um arquivo JSON validado pode ser lido e atualizado pela API de conteúdo. A atualização exige o SHA do arquivo anterior; alterações concorrentes precisam ser conciliadas, sem sobrescrever silenciosamente. O servidor guardaria a autenticação de uma GitHub App ou credencial com acesso restrito ao repositório escolhido. Não colocar tokens no código ou nos backups. Acesso ao código do Site e backup dos registros são necessidades diferentes.
3. **Supabase para autenticação e banco.** Alternativa externa com autenticação e políticas de acesso por usuário. Requer configurar projeto, credenciais de servidor, políticas de isolamento e migrar a camada de dados. O login, por si só, não transfere os registros.

## Próxima implementação proposta

- Manter a aparência local ao dispositivo e os registros de estudo vinculados à identidade validada no servidor.
- Banco: registro por conta com versão de esquema, revisão, estado validado e data da última atualização. Salvar apenas se a revisão ainda for a esperada.
- Ao conectar o primeiro aparelho, exibir a contagem de registros e importar explicitamente o histórico local. No segundo, comparar dados existentes antes de combinar ou substituir.
- Conflitos: oferecer uma comparação e resolução; nunca adotar automaticamente a última cópia inteira se houver alterações locais pendentes.
- Offline: manter as alterações pendentes e indicar estado de sincronização. Reenviar com proteção contra duplicidade quando houver conexão.
- O cronômetro em andamento permanece ligado ao aparelho que iniciou a sessão; evitar gravar cada segundo e impedir duas finalizações da mesma sessão.
- Só depois da sincronização básica, adicionar backup opcional no GitHub privado, após o usuário escolher a conta e o repositório.

## Fontes

- GitHub, API de conteúdo de repositório: https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents
- Supabase, autenticação: https://supabase.com/docs/guides/auth
- Supabase, isolamento por linha: https://supabase.com/docs/guides/database/postgres/row-level-security
- Capacidade D1: instruções de persistência do Sites disponíveis no ambiente deste projeto.
