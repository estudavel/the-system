> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Apoio da Lumos na margem — 2026.10.11

Base conferida: Sites v127, fonte `b31a69692ec6be59a0b26d8106ae466f511c484b`, com AGENTS.md atual.

O halo genérico do ator foi substituído por sombras neutras de contato. As áreas são medidas na borda opaca das patas e da barriga de cada um dos 84 quadros completos, com o recorte real da arte. A sombra acompanha quadro, direção, deslocamento e escala; permanece no chão durante pequenos gestos do corpo. A sombra ambiente é suave, e os pontos junto às patas são mais definidos. Não recebe a cor do tema da criatura, não exige nova imagem nem cálculo de pixels durante a navegação e aparece apenas no ator do refúgio.

O ponto de bebida desceu discretamente para 81,5% / 47,45% na composição vertical e 79,5% / 55,3% na horizontal. A língua e a boca retraída continuam na água, com as patas na terra. A pintura da caverna, modelo, colar, ritmos de caminhada, animações da água, sons e controles foram preservados. Nenhuma mudança nos registros, na conta, no esquema version 2 ou no GitHub.

`scripts/register-lumos-ground.mjs` gera a geometria pequena em `lib/system/lumos-ground-registration.json` a partir das artes de produção. Se as poses forem substituídas, registrar os contatos novamente. O renderizador SVG fica fora do filtro de cor do corpo e usa o mesmo quadro efetivamente exibido, inclusive durante carregamento de uma ação.

Verificação: testes dos 84 quadros conferem sombra imediatamente abaixo da borda opaca, sem lacuna transparente; espelhamento, quadro/direção compartilhados com o corpo e isolamento do filtro de tema. Testes do cenário verificam língua/boca na água e patas na terra em larguras 320–1920 px e alturas 568–900 px, com ida e volta pela margem. Composições locais com o SVG real, incluindo as sombras, em 320, 390 e 1440 px para repouso, caminhada, bebida, cochilo e flor. Referência em `docs/refuge-illustrated-reference.png`.

Os 297 testes passaram; TypeScript e build local concluídos, e `git diff --check` sem erros. As composições são conferências de arte e geometria, não capturas de navegador. Sem infraestrutura de navegador disponível, não foi realizada reprodução da animação em Safari/iPhone ou desktop nem interação com textos longos/diálogos nesta revisão.
