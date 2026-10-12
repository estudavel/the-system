> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Plantinha, hábitos e foco na caverna — 2026.10.08

Base conferida: Sites v112, fonte `6a9a5b86c337fef622bd5d6c5ae1f8fcb21b68d0`. Pedido: retirar Observar planta e continuar as próximas implementações anunciadas, hábitos físicos e foco dentro da caverna. Fontes e AGENTS.md conferidos; nenhuma atualização do GitHub ou operação remota de estudos.

## Interface e hábitos

Plantas já plantadas não têm rótulo sobre a arte. O botão mantém nome acessível, foco e área de clique/toque para abrir informações. A semente ainda não plantada conserva Plantar semente.

Cinco hábitos físicos: observar a água, aproximar-se/tocar suavemente a planta, aconchegar na pedra tranquila, levar/deixar uma lembrança já conquistada e dormir perto da água. A planta depende do plantio; o presente depende de uma lembrança real existente. Ação automática só ocorre na caverna visível e livre, após recepção, com intervalos de descanso. Gestos duram 10–12 segundos; abrir o painel, mudar recanto, interagir, entrar no foco ou ocultar a cena interrompe/suspende a apresentação automática. Os botões de Pequenos hábitos permitem experimentar cada gesto disponível, sem novo estudo, conquista, moeda ou objeto.

O presente exibido no piso continua perto da Lumos durante a visita depois de entregue. É apresentação local de um objeto já conquistado, sem gravar uma segunda cópia; novo vínculo/visita reinicia a disposição visual. O temporizador de entrega é cancelado quando a cena perde visibilidade ou o gesto é interrompido. Em movimento reduzido a entrega visível é estática. As lembranças reais continuam guardadas.

Preferência opcional `companion.refuge.restingSpot`: home, water, plant, stone. Plant exige plantio; mudanças são bloqueadas durante foco/Dungeon e passam pelo acesso existente. A escolha altera onde a Lumos se acomoda e sobrevive ao backup. Não muda os lugares da planta, os estudos ou o vínculo.

Não há arte nova: as PNGs existentes permanecem idênticas. As animações deslocam o rig inteiro e usam os gestos/pose de sono existentes. Cabeça e orelhas permanecem integradas; nenhum novo encaixe de orelha. São aproximações suaves no primeiro plano, sem simulação de caminhada por patas. Arte de locomoção mais detalhada poderá ser revisada depois. A Lumos preserva os detalhes na cor do tema.

## Foco

Estudar juntos no refúgio escolhe a apresentação Refúgio e conserva a recomendação e a preparação existentes. Nenhuma segunda sessão/cronômetro. O PortalFocus alterna a aparência por `preferences.focusPresentation` opcional, system/refuge. O controle aparece somente quando a companheira está habilitada; contas com companheira desabilitada continuam com foco padrão mesmo se o backup contiver a preferência.

A caverna usa o mesmo fundo, vegetação e iluminação já implementados, com controles neutros e glass. Fundo fixo ao viewport, conteúdo e resumo podem rolar. A Lumos dorme em silêncio, sem balão visível ou animação, respeitando visibleInFocus. A ilustração dormindo mantém detalhes do tema, mesmo com controles neutros. Água e flora ficam quietas. O relógio automático do ambiente só roda quando a apresentação de caverna está aberta.

Alternar apresentação não pausa, reinicia, salva ou conclui o foco. Preserva ID, objetivo, vínculos de conteúdo/recall/ciclo, notas, rascunho e tempo. Pausar/retomar, meta sem limite, tempo extra, recuperação pelo último heartbeat, correção de duração, resumo, cancelamento de descarte e descarte usam as funções existentes. O resumo permanece específico da atividade e só cria registros ao salvar; resultado usa recibo e reação já implementados. Fechar o foco/Escape mantém a confirmação de descarte existente.

Os campos são aditivos em version: 2, aceitos nos backups/payloads existentes. Sem nova tabela, SQL ou mudança na sincronização. Dados e controles do laboratório permanecem no Sites.

## Como experimentar

Carregue um cenário com planta em História e refúgio → Cenários da companheira. Em Pequenos hábitos, use os cinco botões e escolha um cantinho. A planta é acionada clicando diretamente na arte. Estudar juntos → Entrar no portal abre o foco na caverna; o controle superior permite alternar Sistema/Refúgio durante a mesma sessão. Resultados só surgem ao finalizar, revisar e salvar. Tempo fictício não foi pré-inserido no foco do usuário nesta entrega.

## Verificação realizada

239 testes passaram. Novos testes usam callbacks reais do PortalFocus em VM com relógio/provider simulados: troca de apresentação mantendo o foco, 40 min para meta de 25 e recibo de 2400 segundos, notas, uma única gravação, pausa/retomada, cancelamento do descarte sem contar a espera, descarte preservando estudos anteriores, falhas sem perder campos, backup/recuperação, conta desabilitada e ausência do rótulo visual. Teste de hook com tempo virtual confere duração de hábitos e limpeza de timers por interação/painel, foco e visibilidade. Anatomia e PNGs existentes continuam verificados pelos testes da companheira.

SSR com RadioGroup/Select/Sheet reais: nove encontros, cinco iluminações, dez fases do jardim, três posições, estados da caverna e nome longo. Foco Sistema/Refúgio em execução, pausa, recuperação, resumo e recall, com notas longas; cena/relógio/resumo e sono presentes sem escrita de estado. Portais renderizados em linha por harness; não é interação real. Callbacks da planta, descobertas, saída e preparação também conferidos em VM. TypeScript sem erros; build e arquivo completo são conferidos antes da publicação.

Infraestrutura exigida de navegador indisponível. Não houve verificação visual real em 320–390 px/desktop, texto a 200%, reprodução dos movimentos, toque ou foco de teclado. SSR, geometria CSS e callbacks simulados não substituem esses testes.

Próximos: companhia nas Dungeons; disposição dos demais objetos e arte dos recantos; expansão de iluminação; discussão dos critérios de domínio para Nox.
