> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Contato com o lago e volumes individuais — 2026.10.11

Base conferida: Sites v126, fonte `90173d7225461a13dbc152a0785c976a9c565ec0`, com AGENTS.md atual. Alterações no laboratório; sem atualização do GitHub, Supabase ou esquema version 2.

## Correções

O ponto anterior de bebida ainda coincidia com rocha/terra na borda pintada. O contato passou para 81,5% / 47,3% na composição vertical e 79,5% / 55% na horizontal. A linha usada para conferir a margem foi retraçada sobre as pinturas atuais. As poses, arte, colar, escala, nome, temas e velocidade de caminhada continuam iguais.

A conferência agora renderiza o SVG real dos dois quadros finais da bebida. Identifica a língua estendida e a boca retraída, projeta essas posições na arte WebP de produção e verifica a cor da água. Identifica também a parte inferior das duas patas e confere terra sob elas. Isso complementa os testes de ida/volta; a conferência antiga apenas comparava a boca com a coordenada escolhida, sem verificar se a coordenada estava sobre água.

Os sliders de vento, cachoeira, lago e volume geral aplicam o valor no evento contínuo `input`, mantendo `change` para compatibilidade e ignorando atualizações duplicadas. A mudança é enviada diretamente ao motor durante o arraste, antes da liberação do dedo/mouse. Ajustar uma camada não reinicia o áudio nem modifica os volumes das outras.

As três texturas foram equilibradas por nível RMS antes dos filtros. A curva dos volumes individuais foi ampliada; zero corresponde a ganho zero. Transições chegam ao valor solicitado em 80 ms, cancelando automações anteriores durante mudanças rápidas. Quando disponível, usa-se `cancelAndHoldAtTime`; a alternativa preserva o valor atual com `cancelScheduledValues` e `setValueAtTime`. Ganhos com alvo inalterado não são reagendados. Volumes e seleções salvos no dispositivo permanecem válidos; retorno pausado, foco mais suave, visibilidade e limpeza continuam preservados.

## Verificação realizada

- 295 testes passaram. TypeScript e build local concluídos; `git diff --check` sem erros.
- Contato da boca na água e patas na terra com a arte real em larguras 320, 360, 390, 600, 601, 1440 e 1920 px e alturas 568, 736 e 900 px. Percursos continuam dentro do cenário e voltam ao ponto de repouso.
- Composições locais das artes e SVG real em 320, 390 e 1440 px. Referência atualizada em `docs/refuge-illustrated-reference.png`; essas imagens não são capturas de navegador.
- Cada slider foi exercitado por `input` em 0, 25, 75 e 100%. Os testes verificam atualização antes de soltar, isolamento de camadas, preservação do volume geral e ausência de reinício do contexto.
- Testes do grafo de áudio verificam valores efetivos ao final das rampas, cancelamento de uma rampa durante o arraste, alternativa sem `cancelAndHoldAtTime`, zero, limites, foco e liberação. As texturas continuam finitas, estéreo e com bordas silenciosas de loop.

Não havia infraestrutura de navegador disponível. Interação completa em Safari/iPhone e desktop, reprodução real das animações e avaliação auditiva não foram executadas. Os testes de níveis/automação não substituem ouvir os sons no dispositivo.

Documentação consultada: [AudioParam.cancelAndHoldAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/cancelAndHoldAtTime), [AudioParam.setValueAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setValueAtTime) e [input no React](https://react.dev/reference/react-dom/components/input).
