> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Revisão do refúgio em 2026.10.10

Fonte de partida: Sites v116, `1f44a118a978ae1283c82dbb81dd17c76e9c7d0b`. Fonte atual e AGENTS.md lidos antes de editar. Os três prints anexados foram abertos e inspecionados. Somente o laboratório Sites recebe a publicação; não houve consulta/atualização do GitHub nem escrita remota de estudos no Supabase. Contas continuam com o roteamento e a sincronização anteriores.

## Implementado

- Pose e deslocamento usam a mesma amostra do relógio de animação, iniciada após o carregamento. Aproximação chega antes de sentar/abaixar; retorno começa depois de levantar. Visibilidade pausa ambos, repetição reinicia sem trocar o botão e redução de movimento usa uma pose quieta.
- A Lumos para antes da flor, com escala menor e folga de focinho; sua camada fica à frente do solo da planta. O desenho completo mantém cabeça e ambas as orelhas integradas.
- Carregamento deduplicado e decodificação antes de exibir qualquer parte. Uma falha de WebP tenta o PNG original; uma falha completa mostra uma luz discreta, sem ícones de imagem quebrada. As quatro ações não são mais baixadas em conjunto ao entrar no refúgio.
- Foco da caverna usa uma grade dentro de 100dvh: cabeçalho, área de estudo e controles. No desktop, cronômetro e companheira ficam ao lado do espaço de trabalho; no telefone, ficam acima. Apenas recalls, notas e resumo rolam. Plano de fundo acompanha toda a altura.
- Entrar por Estudar juntos força a apresentação da caverna apenas nesse contexto, sem gravar outra preferência de foco. O foco comum mantém a disposição anterior. Voltar ao refúgio pausa e conserva tempo/rascunho. Retomar, finalizar, revisar, salvar, descartar e recuperação continuam usando o motor existente.
- Lumos conserva as cores escolhidas pelo usuário. Cenário, painéis, menus portallados e confirmação do refúgio usam superfícies neutras; planta, musgo, descobertas e fundo continuam herdando o mesmo horário. Alto contraste e brilho desligado preservados.
- Glass de texto/controles recebeu opacidade suficiente para contraste mesmo sobre áreas claras, mantendo transparência e desfoque.

## Imagens

Manifesto: `lib/system/refuge-assets.json`. Onze arquivos de produção com nomes por hash, dimensões e transparência preservadas. PNGs originais continuam como reserva e referência de proveniência.

| Conjunto | PNG original | WebP em uso | Redução |
| --- | ---: | ---: | ---: |
| Todas as onze imagens | 25.321.396 bytes | 15.194.782 bytes | 40,0% |
| Fundo da caverna | 3.627.901 bytes | 515.668 bytes | 85,8% |

Personagem, olhos, ações, planta e descobertas usam WebP sem perda; igualdade de alfa e RGB dos pixels visíveis conferida contra os PNGs. Fundo RGB usa qualidade 88, sem redimensionamento. Isso reduz os bytes solicitados pelo cliente; os originais de reserva continuam no pacote. Não foi medida latência real em rede/dispositivo.

## Verificação realizada

- 263 testes automatizados passaram na suíte completa. Abrangem compatibilidade, registros, vínculo, crescimento, foco, tempo real, resumos e laboratório/conta.
- Decodificação das onze imagens, igualdade dos pixels sem perda e rastreamento de 32 poses reais dos quatro atlas por rasterização SVG. O renderizador local librsvg exige converter os bytes WebP decodificados para PNG antes de embuti-los no SVG; isso não é teste de navegador.
- Testes de carregamento concorrente, erro de rede, erro de decodificação, reserva e nova tentativa; ausência de partes/ícones soltos enquanto a arte está carregando.
- Fluxos reais dos componentes com relógio virtual: animação oculta/repetida/quieta, foco, pausa, cancelamento de descarte, resumo e salvamento sem duplicação; retorno ao refúgio pausa sem criar registro ou trocar preferências.
- Geometria das ações avaliada para 320, 360, 390 e 1440 px, com planta em ambos os lados. Revisão estática das grades, min-width/min-height, textos longos, áreas de rolagem, safe areas, menus e diálogos.
- Cálculo conservador sobre fundo branco: texto principal #f4f5f6 no glass #14181eb3 tem contraste 6,07:1; texto secundário #d1d6db tem 4,53:1. Essa conta não substitui inspeção visual.
- TypeScript sem erros e build do Sites concluído.

Navegador/infraestrutura visual indisponível: não foram realizados testes em browser, dispositivos reais, zoom 200%, teclado virtual ou medição de FPS. Anatomia rasterizada e geometria foram verificadas localmente; composição visual e reprodução no navegador continuam pendentes. Não há nova arte, novo esquema, pontuação por gesto, migração SQL ou modificação retroativa de estudos.
