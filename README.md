# The System

Sistema de estudos inspirado em Solo Leveling, com glass transparente adaptativo, agente de prioridades, objetivos, microtemas, foco, recalls e a companheira Lumos em seu refúgio. React, TypeScript, Tailwind CSS e lucide-react. A entrega atual é **2026.10.12**, baseada no laboratório Sites v134: escopo e pendências em [docs/product-version.md](docs/product-version.md), origem e validação em [docs/github-mirror.md](docs/github-mirror.md). A análise histórica está em [docs/analysis-v3.md](docs/analysis-v3.md).

## Executar

- Instalar: `npm ci` (Node 22.13 ou superior).
- Desenvolvimento Sites: `npm run dev`.
- Produção Sites: `npm run build`.
- Regras: `node --experimental-strip-types --test tests/system-rules.test.mjs tests/commander.test.mjs`.
- Build e todos os testes: `npm test`.
- Tipos: `npx tsc --noEmit`.
- Desenvolvimento Next.js: `npx next dev`.

`vercel.json` mantém a compilação Next.js para Vercel. Nesta transferência, o build Next/Turbopack encontrou a limitação `uv_resident_set_memory` do ambiente gerenciado. Build Vinext, resposta HTTP, TypeScript e 310 testes do produto foram aprovados. Um envio ao GitHub não certifica a implantação Vercel nem os serviços vivos do Supabase.

## Organização

- `lib/system/model.ts`: entidades, migração, validação, HP, gold, XP e maestria.
- `lib/system/engine.ts`: prioridades, recalls, timestamps, invocações e conquistas.
- `lib/system/store.tsx`: transações, estado local, preferências e recuperação de foco.
- `components/system/app.tsx`: navegação, HUD, sidebar e diálogos.
- `components/system/command.tsx`: comando, fila, Radar e foco.
- `components/system/contests.tsx`: perfil de concurso, matérias e microtemas.
- `components/system/progression.tsx`: evolução, atributos e 30 conquistas.
- `components/system/guild.tsx`: métricas e correção de caçadas.
- `components/system/training.tsx`: treinamento, baterias e ciclo.
- `components/system/records.tsx`: planejamento, recalls, simulados e erros.
- `components/system/rewards-settings.tsx`: loot, preferências e backups.
- `app/globals.css`: glass, responsividade, densidade e acessibilidade.

## Regras essenciais

- Sem progresso fictício. O perfil Banco do Brasil recebe os 94 temas e 438 microtemas da exportação Notion fornecida pelo usuário. Vinte blocos, quatro pilares e três recompensas originais são configurações iniciais.
- Fila: recalls de hoje/atrasados, portais S/A/B/C/D, ciclo, reforço. Cada item explica a prioridade. Não há LLM conectado.
- Percentuais são divididos por 100. Score é o maior entre `peso × macro × micro × 1000` e `peso × macro × 15`. Valores inválidos retornam 0/Rank-D. Incompletude e atraso refinam a ordenação.
- Foco usa timestamps e pausas; 25 minutos é meta sem limite rígido. Sair salva tempo sem concluir. Recuperação local pausa no último instante salvo.
- Concluir microtema pelo foco agenda R1 amanhã. Difícil mantém/retrocede; bom avança um estágio; fácil avança dois. Intervalos: 1, 3, 7, 14 e 30 dias. Tentativa antecede consulta e classificação.
- O ciclo registra duração cronometrada ou informada, sem conceder uma hora automaticamente. Histórico anterior é preservado.
- Gold = questões + 5 × acertos − compras. Tempo não gera gold. Correções que deixariam saldo negativo são rejeitadas.
- XP inclui questões, precisão, teoria, recalls, minutos, microtemas, domínio, quests e dias de estudo. Cada 250 XP eleva o nível; há mínimos por desempenho e migração.
- HP inicial 100. Estudo real hoje recupera até 10 HP uma vez por dia; quest resgatada restaura 100. Dia encerrado sem estudo registrado, missão ou proteção perde 20 HP. O dia seguinte ao estudo também é protegido. Planejamento não conta como estudo.
- Loot bloqueado com HP abaixo de 30, saldo insuficiente ou item inativo. Excluir itens e limpar catálogo preservam compras e custos históricos.
- As seis etapas diárias exigem resgate explícito. Marcar etapa não inventa minutos.

## Dados e limites

Persistência exclusivamente em `localStorage`, na chave original `the-system:v1`. O esquema atual é versão 2 e normaliza backups da versão 1. Não há sincronização entre dispositivos ou bloqueio entre abas. Exportar backup antes de limpar dados ou trocar de dispositivo.

O foco é salvo periodicamente e na saída da página; interrupção abrupta pode perder o trecho posterior ao último salvamento. Importação recupera foco pausado. Edições de sessões corrigem tempo/XP, sem reconstruir toda a trajetória de HP nem desfazer automaticamente microtemas e recalls separados.

Para Supabase futuro, substituir a persistência central por repositório autenticado com RLS por usuário. Não há credenciais nem integração remota Supabase/Anki/Notion ativas; o catálogo Notion foi importado do ZIP fornecido.

## Validação

24 testes de regras e um teste HTTP do Worker passaram. TypeScript e build de produção Sites passaram. O teste HTTP verifica status, HTML e título; não é teste de interação. Não foram executadas inspeção visual ou automação de navegador nesta atualização. O relatório contém os cenários manuais e as coberturas futuras.

## Visual e próximas mecânicas

Painéis translúcidos, desfoque, reflexos ciano/violeta e brilho configurável. Alto contraste reforça opacidade; há fallback sem `backdrop-filter`. Densidade compacta reduz espaços e controles secundários. A sidebar pode ser ocultada no desktop e funciona como menu sobreposto no mobile.

Invocações por nível e dez conquistas estão implementadas. Dungeons de fraquezas, coleção de sombras por matéria, chefe semanal e árvore de habilidades continuam propostas em [docs/gamification-concepts.md](docs/gamification-concepts.md).

## Atualização imersiva

Portal em Foco e Recall em tela inteira, com anéis discretos, cronômetro central e controles secundários recolhidos. Hub, sidebar e diálogos compartilham superfícies mais escuras e glass sutil. A interface respeita redução de movimento, brilho e alto contraste.

“Sair sem salvar” abre confirmação e pausa o cronômetro. Cancelar retoma apenas uma caçada que estava rodando; uma sessão já pausada permanece pausada. Confirmar elimina somente o rascunho ativo (tempo, notas e tentativa), preservando estudos anteriores, questões, microtemas e recalls. Escape também pede confirmação. “Salvar tempo e sair” continua registrando uma caçada parcial.

Teste adicional verifica descarte de sessão recuperada sem recompensa, histórico novo ou restauração indevida no backup. A validação de interface foi estática; não houve teste manual de navegador.

## Correção da centralização e revisão do foco

O quadro de foco usa limites explícitos de tela inteira e um contêiner central com espaçamentos verticais simétricos. Conteúdo expandido cresce em fluxo normal, preservando o início e a rolagem. A abertura coloca o foco no quadro sem rolar automaticamente até um botão; retornar da confirmação também preserva a posição. Escape cancela explicitamente o descarte, retomando somente sessões que estavam rodando. Botões de confirmação aceitam quebra de linha em telas estreitas. O comando no Hub exibe o título da caçada ativa ao oferecer retomada.

A prévia supervisionada estava indisponível durante esta correção. Foram realizadas revisão de código, checagem de tipos, regras automatizadas e compilação; a centralização não foi confirmada visualmente no navegador nesta etapa.

## Catálogo de estudos importado

A exportação fornecida contém 94 temas e 438 microtemas em oito disciplinas. O catálogo validado está em `lib/system/data/notion-bb.json`; `scripts/import-notion-catalog.py` permite reproduzir a conversão do ZIP. A contagem por disciplina e as regras de preservação estão em [docs/notion-import.md](docs/notion-import.md).

O primeiro carregamento desta atualização integra o catálogo ao estado local, preservando dados existentes. A marca `catalogImports` evita duplicar ou ressuscitar conteúdo excluído e é incluída no backup. Importar backup antigo também aplica a migração pendente. Reset completo reapresenta o catálogo de conteúdo sem criar progresso. A importação não cria sessões, gold ou conclusões de estudo.

A área Concursos possui busca por tema/microtema, filtro por disciplina e grupos recolhíveis. A fila de recomendações é calculada uma vez por renderização da área, evitando recomputá-la para cada um dos 438 microtemas. O Portal em Foco recebe o tema e o microtema selecionados pelo agente.

## Agente por temas e resumo da caçada

O agente agora usa `lib/system/theme-agent.ts`: uma entrada acadêmica por tema, recalls devidos agrupados por tema e prioridade por rank, incompletude e fator de retomada de 1,15. Temas com todos os microtemas concluídos saem da fila de conteúdo novo. Cada recall conserva estágio, tentativa, dificuldade e próxima data próprios.

Finalizar o foco abre o resumo e pausa o relógio. É possível corrigir duração, selecionar teoria/questões/revisão/prática, registrar questões e acertos, marcar microtemas abordados em andamento ou concluídos, editar datas de recall e anotar dificuldades. Nada é creditado até Salvar caçada. Voltar ao foco preserva o rascunho e mantém a pausa; Retomar reinicia a contagem. O rascunho também é incluído no armazenamento local e nos backups.

A gravação valida o conjunto antes de aplicar qualquer alteração. Conteúdos recém-concluídos recebem R1 amanhã por padrão, com data ajustável. Recalls só são concluídos após tentativa e consulta; os demais permanecem pendentes. Estudo geral sem checklist registra apenas a sessão. Descartar elimina o rascunho sem progresso.

Questões do resumo ficam na própria sessão, contabilizadas uma vez nos totais, gold e precisão da matéria vinculada. O relatório mostra atividade, checklist e resultados; duração e questões podem ser corrigidas. Resultados não são duplicados em simulados nem baterias. Ao excluir a sessão, suas questões também deixam os totais, respeitando a proteção de saldo não negativo. Revisões e conclusão dos microtemas seguem registros próprios.

Seis testes adicionais cobrem fila por tema, agrupamento, gravação única, revisão por microtema, estudo geral, validação atômica, recuperação e descarte. A interface foi validada por código e compilação; a prévia de navegador permaneceu indisponível na última tentativa deste ambiente.

### Centro de comando compacto

O Hub mantém “Novo alvo”, concentra Registrar e Ver fila no cabeçalho e agrupa ações secundárias em Mais quando falta espaço. O tema recebe um portal circular à direita, com animação e nome acessível; a entrada respeita a preferência de movimento reduzido. Score e incompletude ficam recolhidos em “Por que este tema?”. O escudo do cabeçalho abre a proteção diária; HP abaixo de 30 continua visível. Alvos, Batalhas, Quests e Recalls usam ícones decorativos discretos sem alterar os cálculos.

### Jornada de hoje

Faixa clicável abaixo do comando com tempo salvo hoje, sessões concluídas e sequência de consistência. Missões diárias não entram no tempo nem no contador de caçadas; sessões interrompidas contribuem apenas com o tempo. A sequência reutiliza a regra do sistema (estudos ou missão diária, preservada até ontem). A lista do dia abre em diálogo com acesso ao histórico completo. O caminho luminoso reage a novas conclusões e respeita as preferências de movimento e brilho.

### HUD compacto do caçador

Topo em duas faixas compactas, com marca, Foco livre/Retomar e missão navegável (etapas pendentes, resgate disponível ou já resgatada). HP, precisão, nível/XP e gold abrem detalhes por clique; precisão sem questões aparece como travessão. A experiência usa o progresso real do nível e o gold oferece o detalhamento de ganhos/gastos e acesso à loja. No celular, os indicadores usam duas colunas. Animações breves respondem a mudanças de HP, XP e gold, respeitando movimento reduzido.

O Hub omite a linha repetida PLAYER DASHBOARD / RANK. Após resgatar a missão, o topo mostra “Resgatada”. Com uma sessão ativa, Retomar exibe o tempo real acumulado, atualiza enquanto roda e indica pausa sem continuar contando.

### Correções de toque e telas pequenas

As ajudas “?” usam Popover por clique/toque, com o mesmo visual e comportamento do escudo: sem botão X, fechamento ao tocar novamente, Escape ou toque fora, nomes acessíveis por bloco e largura limitada à tela. Controles pequenos ganharam alvo de toque de 44 px no celular; formulários usam texto de pelo menos 16 px para evitar zoom automático em campos no iOS. Ações do topo quebram linha em telas estreitas e o cronômetro recebe uma linha própria até 380 px. Popovers de status têm altura limitada à área disponível.

Validação mobile desta revisão: análise do código, tipos, build e testes automatizados. Teste visual/interativo pendente: ambiente de pré-visualização indisponível.

### Controle do agente e confirmação da sessão

Em “Por que este tema?”: Já estudei abre o resumo pausado com duração a preencher, sem conceder progresso antes de salvar; Deixar para depois adia a sugestão até amanhã e permite desfazer/restaurar; Hoje quero outro tema permite buscar e priorizar uma alternativa por hoje, até salvar uma sessão. Escolhas e adiamentos entram nos backups com migração compatível.

Após salvar, uma confirmação persistente até o fechamento mostra todas as revisões efetivamente agendadas, suas datas, séries concluídas, recalls não realizados e o próximo tema recomendado. A janela não repete o salvamento.

Opções para a futura sincronização: [avaliação de sincronização](docs/sync-options.md). Nenhuma conexão externa ou migração dos registros foi ativada nesta revisão.
