> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v145.

# Lumos: caminhada, silêncio e curiosidade

Base: Sites v129, fonte `c5596188c735681c4cede4934c64bedc09d8af16`, e AGENTS.md atual. Pedido: caminhada natural, falas pontuais, autonomia e revisão de Examinar caverna.

## Caminhada

Apenas a prancha de caminhada foi substituída por uma sequência de 12 desenhos completos, gerada pela ferramenta nativa `image_gen.imagegen` a partir do repouso e da referência de identidade atuais. As demais seis pranchas não mudaram. Rosto, orelhas, colar prateado e recoloração dos detalhes pelo tema continuam inteiros.

Arte: `public/companion/lumos-v2-walk.png`. Recurso de reprodução: `public/companion/lumos-v2-walk.25e07b02e2.webp`, qualidade 94 e alfa preservado. 2.070.108 bytes em PNG, 566.860 bytes em WebP (72,62% de redução de formato, sem medição de carregamento em rede). Prompt completo: [lumos-natural-walk-prompt.json](lumos-natural-walk-prompt.json).

Os desenhos compartilham uma escala, equivalente à altura do repouso. Os recortes SVG e os contatos das patas foram recalculados. Reproduzir: `python scripts/register-lumos-sequences.py walk`, `node scripts/optimize-lumos-sequences.mjs`, depois `node scripts/register-lumos-ground.mjs`.

O percurso mantém velocidade constante no miolo, com aceleração e desaceleração curtas. A fase das patas depende da distância percorrida e termina ciclos completos. O desenho não volta para quadros anteriores durante a frenagem. O ritmo médio é 0,22 larguras do corpo por segundo; percursos maiores continuam durando mais. As restrições reais de terreno continuam aplicadas em cada amostra.

## Presença e falas

As ações espontâneas começam após 8–12 segundos de tranquilidade na entrada e esperam 14–26 segundos depois de um hábito completo. A primeira escolha e a escolha após sentar/cochilar favorecem destinos disponíveis; os intervalos de repetição de cada ação continuam preservados. As escolhas são ponderadas por curiosidade, iluminação selecionada e histórico temporário, com intervalos distintos para beber, cheirar, sentar, cochilar e levar lembranças existentes. Cochilos são mais prováveis à noite, sem uma ordem obrigatória. Foco, painel aberto, interação direta, invisibilidade e movimento reduzido suspendem as escolhas.

O histórico existe apenas durante a visita. Escolher um hábito não modifica estudos, vínculo, crescimento, moedas ou inventário. Plantas e presentes só entram no repertório quando já existem no estado da conta/laboratório.

Não há balão padrão permanente no refúgio. Respostas e acontecimentos específicos aparecem por até cinco segundos; eventos consumidos não voltam ao terminar uma resposta mais recente. A maioria das ações é silenciosa. Pensamentos espontâneos têm chance de 25% e intervalo mínimo de dois minutos após outra fala. Respostas diretas sempre têm prioridade. Observar dá uma resposta curta sobre o hábito atual, sem trocar a atividade, a identidade ou o trajeto.

## Caverna atual

Examinar caverna inclui Lago, Cachoeira, Musgo, Pedra e Cristal. Os detalhes da paisagem usam recortes da ilustração atual; as artes de vegetação conquistada e descobertas correspondem aos objetos mostrados no cenário. Textos e nomes acessíveis descrevem a pedra e o cristal na margem de terra. A inscrição permanece visível quando o cristal é revelado, com pontos separados da planta e posições limitadas à parte visível da paisagem.

O fluxo continua: flor conquistada → examinar inscrição explicitamente → cristal disponível → descobrir cristal explicitamente. Examinar não gera estudos nem recompensas acadêmicas e não reescreve datas existentes. Os controles preservam bloqueio durante foco e encaminhamento de visitantes.

## Verificação

309 testes passaram; TypeScript sem erros; build Sites concluída. Novos testes cobrem avanço das passadas, ritmo, escala, escolhas/cooldowns, silêncio, expiração e substituição de pensamentos, observar sem interromper, painel real da caverna e conservação de dados. A suíte verifica patas reais em terra durante percurso, ações e interrupções; layouts incluem 320–390px, desktop e janelas baixas.

Renderização local SVG/cenário: [refuge-illustrated-reference.png](refuge-illustrated-reference.png). Não é captura de navegador. Não havia infraestrutura de navegador disponível; não foram realizados testes em navegador/iPhone, audição dos sons ou avaliação da fluidez no dispositivo.

Sem atualização do GitHub externo ou operação no Supabase. Esquema version: 2, meta de 25 minutos, vidro adaptativo e separação entre laboratório e conta preservados.

## Balões que acompanham a cabeça — 2026.10.11

Sobre a fonte da v130, `fe3345f51344eb3ea0122a77c8f5a87f5639d398`: o pensamento passou para uma camada não interativa junto do ator. Sua posição acompanha o percurso e a altura da cabeça nas poses, com margens laterais de 16px. Uma transformação inversa à escala da paisagem mantém o tamanho do texto; a altura real do balão é observada para acomodar quebras de linha. O observador é removido quando o pensamento desaparece, o foco começa ou a cena deixa de estar visível.

O fundo usa um gradiente neutro com transparência bem maior, desfoque de 7px, borda sutil e pontinhos menores. O modo de alto contraste mantém seu fundo sólido. Não há uma segunda instância de pensamento nem mudanças no relógio das falas, estudos ou animações da criatura.

`scripts/register-lumos-head.mjs` mede a borda superior opaca da região da cabeça/orelhas, separada da cauda, nas 84 ilustrações completas. Os resultados ficam em `lib/system/lumos-head-registration.json`; o centro horizontal de referência é 84,5px na figura voltada à esquerda, espelhado quando ela muda de direção. Nenhum pixel das artes foi editado.

19 testes específicos passaram, incluindo o componente real, caminhada, poses abaixadas, 320–390px, desktop, textos altos, conservação da escala e limpeza do observador. TypeScript sem erros. Não houve teste de aparência ou movimento em navegador/dispositivo.

## Correção de movimento e entrada no estudo — 2026.10.11

Base: v131, fonte `c36c3d5dc6b9329b4debb59f8d7006f62f0f0050`. A visibilidade que controla a animação passa a pertencer à cena inteira. O ponto de origem continua sendo uma referência geométrica, mas não tem um segundo IntersectionObserver que possa pausar a criatura quando ela está em outro lugar visível. Rituais e a luz do estudo usam a mesma visibilidade da cena.

Ao entrar em foco, a intenção de dormir deixa de ativar antecipadamente a apresentação estática `sleeping`. A criatura conserva a pose animável durante a volta ao cantinho e ao se deitar. Somente depois de terminar de se deitar a apresentação fica quieta. A opção de movimento reduzido continua mostrando a pose deitada completa, sem percurso animado.

Antes da correção, os testes de regressão reproduziram a visibilidade falsa com cena visível e o retorno ao cantinho desenhado como `idle` em vez de `walk`. Depois, o ator real, os hooks reais de percurso/ritual e o sprite real passaram no fluxo de caminhar → começar estudo → voltar → deitar → manter cochilo → encerrar → levantar. Também foram verificados espera pelo carregamento da arte, pausa por cena oculta e movimento reduzido, incluindo 320px, 390px e 1440px.

314 testes passaram; TypeScript sem erros. A publicação executa a build do mesmo estado de fonte. A consulta aos erros recentes do Worker retornou uma lista vazia; isso não verifica o console do cliente. Sem infraestrutura de navegador nesta sessão, a reprodução e a validação acima foram automatizadas com relógio virtual e entradas de visibilidade/carregamento controladas, não em navegador ou aparelho. Registros e contadores de estudo não foram alterados.

## Balões com a cor do tema — 2026.10.12

Base v132, fonte `c2774b9f5faa3a92046c08ff3f775aadb1098d59`. Ajuste somente de CSS: o fundo mistura a cor principal do tema com um tom neutro escuro, mantendo o desfoque do glass. A opacidade é 45% à noite, 50% no crepúsculo e 55% durante o dia/amanhecer. Borda e pontinhos usam um tingimento da mesma cor principal; o texto permanece opaco e claro, com sombra discreta. O modo de alto contraste preserva o fundo sólido e a borda clara.

Posicionamento, duração dos pensamentos e movimento não foram alterados. Seis testes existentes de pensamentos e movimento passaram, incluindo celular, desktop, textos altos e início de estudo; TypeScript sem erros. A aparência em navegador/dispositivo não foi verificada nesta sessão por falta de infraestrutura de navegador.

## Balões proporcionais à frase — 2026.10.12

Base v133, fonte `957064ea93237fdf47e88e413c43cb36c2243152`. No refúgio, o balão usa a largura intrínseca do texto, com preenchimento confortável, mínimo de 48px para os pontinhos e máximo de 260px ou a largura da tela menos 32px. Frases maiores quebram em linhas sem diminuir a fonte. O ResizeObserver mede largura e altura reais; essas medidas orientam a posição e os pontinhos, sem impor uma largura fixa ao conteúdo. Cor, transparência, desfoque e alto contraste permanecem iguais à v133.

Sete testes específicos passaram, cobrindo pensamentos curtos e longos, margens em 320px, 390px e desktop, troca de frase com o ator caminhando, remoção do observador, duração das falas e entrada no estudo. TypeScript sem erros. As entradas de dimensões foram controladas nos testes; não houve verificação da renderização em navegador ou aparelho por falta de infraestrutura disponível. A publicação executa a build do mesmo estado de fonte.


## Presença mais ativa — 2026.10.13

A cadência anterior aguardava 35–65 segundos entre ações e dava peso alto para sentar e cochilar. As pausas foram encurtadas e os pesos favorecem beber, visitar a planta e caminhar até a pedra. Os trajetos e a velocidade da caminhada permanecem os existentes; cada gesto físico só termina quando o ator conclui o percurso. Foco, interação direta, painel aberto, cena oculta e movimento reduzido continuam suspendendo hábitos. A chance de falas espontâneas permanece em 25%, com intervalo mínimo de dois minutos. Não há criação de estudos, alterações em vínculo/memórias nem preferência de movimento forçada.
