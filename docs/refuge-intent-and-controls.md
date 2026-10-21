# Refúgio: intenções e controles — v145

Conjunto transferido ao produto GitHub na entrega complementar autorizada de 21/10/2026. O texto abaixo registra a implementação e as verificações históricas no laboratório; a validação atual está em `docs/github-mirror.md`.

## Implementado

Base: publicação Sites 168, fonte `022ce9a456adcd9cccd24e187e3035ca1e4c191b`, identificada como The System — v145 com as correções da v154.

Chamar cria uma visita ao primeiro plano e termina na pose sentada existente. Após a água, a planta ou a pedra, o destino de descanso pode ficar por perto, sempre limitado à terra firme e aos limites visíveis do cenário. Essa posição é temporária nesta visita; não altera estudos, vínculos, memórias, recompensas, nome ou preferência de descanso.

Os hábitos físicos autônomos ganham 800 ms de preparação antes de partir. Essa espera respeita painel/menu, foco, visibilidade e movimento reduzido. A escolha considera o lugar atual e favorece uma pausa próxima. Gestos comuns não exibem falas automáticas; pensamentos não físicos e presentes têm chance de 20%, separados por pelo menos três minutos da última fala. O intervalo original entre hábitos permanece em 35–65 segundos.

O botão Estudar juntos é o principal. Interagir reúne Carinho, Chamar e Observar; clicar na personagem abre o mesmo menu. Menu e painel pausam o percurso. Escape devolve o foco à origem e escolher uma ação devolve o foco ao botão antes de iniciar a ação. No celular, estudo ocupa uma linha e as duas ações secundárias ficam abaixo.

O módulo de percurso e cadência `lib/system/lumos-journey.ts`, as sequências e arquivos de arte não foram modificados. O hook de apresentação agora pode manter uma atividade no destino e preservar uma pose já acomodada. As correções de foco e exclusão de simulados da v154 continuam sem alterações.

## Verificações realizadas

- TypeScript (`npx tsc --noEmit`), compilação pelo helper oficial do Sites, `git diff --check` e suíte completa: **349 testes passaram, zero falhas ou testes ignorados**, com `TZ=America/Recife`. A suíte completa foi executada depois da compilação.
- Navegador Chrome remoto, demonstração local sintética: layout de desktop de 1363 px e quadros de 320, 390 e 960 px; nomes compridos, painel de história e menu sem aumento da largura horizontal em 320 px.
- Abertura do menu tocando a Lumos, fechamento por Escape e retorno do foco à personagem. Após escolher Chamar, foco no botão Interagir; aproximação e repouso sentado. Observar iniciou a ida ao lago, seguida de repouso próximo.
- Entrada em Estudar juntos, retorno ao cantinho e pose de dormir; saída sem salvar somente da sessão sintética, com foco devolvido ao botão de estudo.
- A prévia HTTP precisou de um adaptador local temporário para crypto.randomUUID. Ele e a página auxiliar de larguras foram removidos antes da compilação. Nenhum contorno desse tipo integra a publicação HTTPS.

Não houve teste em aparelho físico, medição de FPS, conferência de áudio ou login em conta real. A caminhada permanece a v145; esta entrega não certifica uma nova qualidade de marcha.

## Propostas guardadas, ainda não implementadas

1. Presentes em posições próprias na caverna, abrindo suas memórias reais.
2. Cenários próprios para Faíscas, Passagem do Musgo e Biblioteca Esquecida.
3. Reflexos do lago associados a marcos reais de estudo e uma lembrança favorita à noite.
4. Objetos funcionais: livro para retomar estudo, inscrições para revisões e luminária para preparar o foco.
5. Chuva opcional, luz pela entrada e reações sutis, mais quietas durante o estudo.
6. Transição mágica entre recantos, em etapa futura.

Nenhum envio ao GitHub externo ou alteração de permissões faz parte desta entrega. Dados e controles fictícios permanecem exclusivos do laboratório.
