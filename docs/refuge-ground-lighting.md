> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Chão e iluminação do refúgio — 2026.10.08

Base: Sites v113, fonte `9fb8110e4fe7f7ba0839630aaa0d78d9eb4608c0`. Fontes e AGENTS.md atuais conferidos antes de editar. Pedido: evitar que a planta cresça sobre as rochas e fazer sua iluminação acompanhar a caverna.

## Implementado

Fundo `public/companion/refuge-cave-soil.png`, PNG RGB opaco 1536 × 1024, copiado sem pós-processamento de uma única edição com image_gen. Terra firme substitui a laje no primeiro plano; musgo e raízes ficam nas bordas. Lago, abertura, floresta, nicho e inscrições permanecem visualmente reconhecíveis. A faixa central de terra atende ao recorte central já usado no celular. O fundo anterior permanece como referência da edição, sem ser exibido. Prompt completo em `docs/refuge-cave-soil-prompt.txt`.

O filtro do horário antes era aplicado ao fundo e à vegetação, mas não à planta nem às descobertas. Agora o mesmo valor herdado é aplicado uma vez a cada arte ambiental. Vegetação não recebe filtro no pai e no sprite ao mesmo tempo. Desativar brilho neon continua preservando os filtros estruturais de ambientação. Amanhecer, dia, crepúsculo e noite usam os valores existentes. A apresentação do foco também recebe a base diurna compartilhada.

O painel lateral recebe a mesma fase calculada na caverna, incluindo prévias de planta, musgo, pedra, cristal e lago. Não há segundo relógio para a planta. O modo automático conserva a hora local do dispositivo; o modo manual continua fixando a fase escolhida. A interface de texto mantém o contraste existente. Transições ambientais respeitam quietude e redução de movimento.

Os três lugares do jardim e seus identificadores permanecem. A descrição da entrada esclarece a terra entre as pedras. Não houve escrita de estado, migração, alteração de version: 2, criação de estudos ou perda de vínculo. Atlases da planta e das descobertas e todas as peças da Lumos permanecem idênticos. Dados e controles fictícios continuam exclusivos do Sites. GitHub não foi acessado nem atualizado.

## Verificação

239 testes existentes passaram, incluindo limites de horário local, retorno de aba oculta, modos manuais, limpeza do relógio, backups, crescimento, foco e animação da companheira. TypeScript e diff sem erros. SSR de componentes reais validou fases do jardim, iluminação, painel e apresentações do foco com nome/notas longos, sem mutação de estudos. Isso verifica montagem e atributos, não execução de CSS ou interação no navegador. PNG conferida como opaca, no tamanho esperado, e inspecionada visualmente como arte isolada.

Build e integridade do pacote serão verificados antes da publicação. A infraestrutura de navegador exigida pelo fluxo do Sites está indisponível. Não houve teste visual real de CSS em 320–390 px ou desktop, texto a 200%, toque, teclado ou reprodução de transições.
