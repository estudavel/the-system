# Lumos em BETA

A apresentação “Conheça a Lumos” fica em Manual → Primeiros passos, com retrato estático, descrição da companheira e indicação de beta. “Conhecer a Lumos” reconhece o aviso e abre o refúgio; “Agora não” reconhece e adia a visita. Depois do reconhecimento, essa área oferece somente a entrada compacta para rever a explicação e visitar o refúgio. O aviso espera o carregamento e não aparece durante foco/Dungeon ativos, na prévia de visitante ou quando a companheira está desabilitada.

No Hub, o cartão compacto “Seu refúgio” fica acima de “Evolução do monarca”, com retrato, nome personalizado, vínculo atual, selo **BETA** e botão “Visitar refúgio”. Em telas estreitas, continua imediatamente antes da evolução. A entrada usa o mesmo glass transparente adaptativo. Consultar o vínculo e navegar não altera estudos, XP, gold ou memórias. O cartão substitui o antigo bloco da companheira no centro de comando.

Os selos **BETA** nos Primeiros passos, no cartão do Hub e no título do refúgio reabrem a explicação. O diálogo orienta falar com a Sammy no Discord e informar o ocorrido e o aparelho/navegador, sem inventar link, identificador ou envio automático. Visitantes podem consultar e fechar a explicação sem escrita em seus dados. A legenda acessível identifica a Lumos mesmo com o selo visual abreviado.

## Persistência e compatibilidade

O campo opcional `preferences.lumosBetaSeen` acompanha o estado local, backup e snapshot da conta. Ausência do campo mantém os leitores anteriores válidos; não há nova tabela, migração SQL, catálogo automático ou redefinição de vínculo. O documento permanece `State.version: 2`.

Uma falha ao salvar o reconhecimento conserva o aviso e impede a navegação daquele diálogo. Nomes, vínculos, memórias e estudos existentes são preservados. A opção antiga de mostrar a companheira no Hub sai dos controles; `companion.visibleInHub` permanece nos dados por compatibilidade, sem apagar preferências de backups anteriores.

A apresentação e o atalho usam retratos estáticos, quebra de texto longo, botões de pelo menos 44 px e o modo de alto contraste existente. O refúgio conserva cenário, criatura, caminhada, som e cronômetro. A companheira permanece habilitada nas contas do produto. Novas contas continuam sem estudos ou catálogo acadêmico pré-carregados.

## Origem e verificação

Esta entrega deriva das alterações de produto posteriores à v134 do laboratório, revisadas sobre a main `044e5b95d01477e89cb63039781ed795abaade29`. O proprietário autorizou o envio ao GitHub em 12/10/2026. Os dados, cenários, rotas e controles exclusivos do laboratório não acompanham a transferência. A origem publicada e a validação final estão em `docs/github-mirror.md`.

Os testes da apresentação cobrem adiamento/entrada, falha de escrita, relógios ativos, reabertura, visitante, preservação de estudos/nome/memórias e roundtrip do reconhecimento pelo leitor da conta. Testes de componente/domínio e build não certificam interação em navegador ou aparelho.
