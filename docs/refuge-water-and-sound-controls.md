> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Água visível no celular e controle de sons — 2026.10.11

Base conferida: Sites v125, fonte `01ce8f617584244428f8e2e8ae3a47a893df840f`, com AGENTS.md atual. Trabalho no laboratório; sem atualização do GitHub, Supabase, estudos ou esquema version 2.

## Implementado

- Cachoeira com seis faixas de luz em queda por transformação de elementos HTML, em vez de traços SVG que ficavam menores que um pixel no celular. Largura mínima de 1,75 px, recorte sobre a água pintada, espuma e névoa discretas. As duas composições continuam usando os marcos medidos no redimensionamento.
- Quatro ondulações com pico de opacidade de 48%, ciclos de sete segundos e fases diferentes já na entrada. Formato achatado por proporção entre largura e altura, conservado em celulares altos. Máscaras padrão e WebKit, recorte para impedir transbordamento para a margem. Foco suaviza os efeitos; movimento reduzido e área/aba oculta continuam respeitados.
- O botão “Sons da caverna” abre um popover de vidro neutro. Abrir o painel não inicia áudio. Vento, cachoeira e lago têm interruptores e volumes independentes. É possível ouvir qualquer um ou uma combinação; volume geral, pausa preservando a combinação e desligamento de todos preservando os volumes.
- Ativar um interruptor inicia a combinação por toque/clique. Ao retornar ao refúgio, as seleções e volumes reaparecem pausados; “Ouvir sons selecionados” reativa. Preferências ficam apenas neste dispositivo, sob `estudavel:refuge-sounds:v2`. O volume antigo v1 é aproveitado; entradas inválidas são ignoradas ou limitadas.
- Três texturas sonoras originais e sintetizadas localmente: vento de baixa frequência, água corrente mais ampla, ondas suaves com pequenas gotas. Fontes e ganhos independentes, transições de volume suaves e reverberação curta compartilhada. Não são gravações de natureza. Não há arquivos de som adicionais para baixar.
- O áudio continua mais suave no foco, pausa ao ocultar área/aba e libera todas as fontes/contexto na saída. Início bloqueado, cancelado ou sem resposta permite nova tentativa sem religamento tardio.
- O painel usa os controles de foco/teclado/Escape do Popover existente. Interruptores têm nomes e estado acessíveis; volumes têm rótulos, valores e área de toque de 44 px. A largura respeita 320 px e o conteúdo rola conforme a altura disponível; textos podem quebrar linha.

## Verificação realizada

- 293 testes passaram. TypeScript e build local concluídos; `git diff --check` sem erros.
- Testes do grafo de áudio: fontes distintas, silêncio antes da ativação, volume e seleção independentes, limites, foco, pausa, retomada e liberação de todas as fontes. Testes dos controles: gesto, combinação salva sem autoplay, migração, cancelamento, falha, tempo limite, visibilidade e saída.
- Testes da camada real de efeitos verificam redimensionamento entre 320, 390 e 1440 px e a preservação dos estudos. Testes de geometria/CSS cobrem espessura e deslocamento dos filetes, formato achatado das ondas, opacidade, recorte e controles de movimento.
- Conferência local de arte/geometria em 320, 390 e 1440 px, com representações dos efeitos em dois instantes. Essa composição ajuda a conferir posição e formato, mas não executa o CSS do navegador.

Não havia infraestrutura de navegador disponível. Não foram realizados testes em Safari/iPhone, reprodução real das animações, interação completa do popover em navegador nem avaliação auditiva. A aprovação visual/auditiva no laboratório ainda depende dessa conferência pelo proprietário.

Documentação técnica consultada: [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) e [máscaras CSS](https://developer.mozilla.org/en-US/docs/Web/CSS/mask-image).
