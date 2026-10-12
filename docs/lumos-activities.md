> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Lumos — poses e hábitos, 2026.10.09

Atualização 2026.10.10: a execução atual foi substituída por um único modelo articulado para todas as poses e por caminhada. Este documento registra a implementação anterior; ver [lumos-unified.md](./lumos-unified.md) para o estado atual.
Base conferida: Sites v114, fonte `8019d85faee2af9f5a4965111bcb774223452f33`, e `AGENTS.md` dessa fonte. A entrega amplia a apresentação da Lumos no laboratório. Sem consulta ou atualização do GitHub nesta sessão. A referência do GitHub registrada nas demais páginas permanece documental.

## Implementado

- Sentar: dobra as patas traseiras, acomoda o corpo e respira/pisca sentada; ao terminar, se levanta.
- Cheirar: orienta o corpo inteiro para o lado da planta, estende o pescoço, aproxima o focinho e alterna pequenas expressões. O botão se chama Cheirar a flor somente quando a flor já existe; antes, Examinar a planta. As falas também distinguem terra, folhas e flor.
- Beber: alcança a margem, abaixa a cabeça e as patas dianteiras, alterna pequenas lambidas e uma pausa para engolir, e volta a levantar.
- Cochilar: abaixa o corpo por poses intermediárias, recolhe as patas, apoia a cabeça e fecha os olhos; ao final do hábito, faz a sequência inversa para se levantar.
- Sentar perto da pedra usa a nova sequência sentada. Levar uma lembrança conserva a apresentação de objeto existente.
- Hábitos automáticos mantêm os intervalos existentes. Também podem ser experimentados no painel História e opções → Pequenos hábitos.

As ações comuns duram 14 segundos e o cochilo, 18. A aproximação reserva 18% do tempo; o cochilo usa 10%, pois se acomoda perto do lugar atual. Entrada e saída avançam por uma pose a cada 110 ms. Os movimentos da figura completa seguem um percurso CSS suave; os gestos internos usam quadros discretos de arte, sem fundir ou deformar imagens. Repetir uma ação reinicia o percurso e os quadros sem remontar o botão acessível.

Flor e lago permanecem elementos do cenário. A orientação espelha o animal inteiro, incluindo ambas as orelhas. A posição usa o retângulo real da planta e o recorte `object-fit: cover` do fundo, com posição 50%/55%. O foco da água usa a margem na coordenada normalizada (0,5; 0,595) do fundo 1536 × 1024. Os pontos aproximados do focinho ficam registrados em `lib/system/lumos-activities.ts`; o cálculo limita a figura à área da cena e é recalculado quando o cenário ou o tamanho mudam.

O ator tem uma âncora de layout sem transformação, para que medir sua posição não incorpore o deslocamento da animação e provoque saltos. Cabeça, corpo e orelhas são desenhados juntos em cada quadro; essas ações não sobrepõem as pálpebras do rig antigo. Cor do tema e brilho desligado usam o filtro estrutural existente. Foco na caverna mostra o quadro de sono estático. Redução de movimento mostra uma pose estática, e o relógio dos quadros pausa por invisibilidade. Abrir o painel, sair da caverna ou ocultar a visita encerra a interação manual local.

## Arte nativa e recortes

Motor: `Built-in image_gen.imagegen`, modo padrão. Quatro solicitações nativas em um único lote aguardado, sem nova tentativa. Referências: renderização do SVG real da Lumos anterior e `public/companion/lumos-head.png`. Prompts exatos, parâmetros, referências e caminhos originais: [lumos-activities-prompts.json](./lumos-activities-prompts.json).

| Ação | Arquivo salvo no projeto | Dimensões | Quadros nativos |
| --- | --- | --- | ---: |
| Sentar | `public/companion/lumos-sit-atlas.png` | 1536 × 1024, RGBA | 8 |
| Cheirar | `public/companion/lumos-sniff-atlas.png` | 1536 × 1024, RGBA | 8 |
| Beber | `public/companion/lumos-drink-atlas.png` | 1536 × 1024, RGBA | 8 |
| Cochilar | `public/companion/lumos-nap-atlas.png` | 1536 × 1024, RGBA | 8 |

Os PNGs foram copiados integralmente, sem editar pixels. A geração não respeitou completamente a grade uniforme pedida: algumas caudas passaram para a coluna vizinha e as linhas tinham alturas diferentes. `scripts/register-lumos-atlases.py` mede os componentes de alfa, gera um envelope de recorte por figura e registra todos na mesma escala de 0,5 e linha de apoio 225 no SVG de 256 × 256. `lib/system/lumos-activity-registration.json` guarda essas medidas. O script não escreve PNGs; Pillow, NumPy e SciPy são necessários somente para recalcular a geometria.

O quadro 7 de beber encosta a cauda no limite da imagem original e não entra na animação. As lambidas usam os quadros íntegros anteriores. A inspeção e a contagem de pixels dos 32 recortes verificam a reprodução do desenho original, não que todos os quadros gerados tenham cumprido perfeitamente o pedido. Pequenas diferenças entre quadros e entre os novos desenhos e o rig anterior permanecem características da arte nativa.

## Dados e compatibilidade

Nenhum campo novo no backup ou no estado persistido. `version: 2` permanece. Interações, poses, caminhos e relógios são apresentação local: não criam estudos, XP, ouro, crescimento, descobertas ou vínculo. O cronômetro e o salvamento das sessões existentes são reutilizados. Nome e preferências anteriores são preservados. Laboratório e contas continuam separados, incluindo a ativação da companheira apenas na avaliação do laboratório.

## Verificação realizada

- Suíte completa: 244 testes, zero falhas. Inclui renderizar os 32 recortes do SVG real com Sharp, contar pixels, conferir a linha das patas, orientação, poses intermediárias e retorno. Beber não usa o quadro com cauda truncada.
- Hook real em VM com RAF/tempo/`Image` virtuais: pausa, retomada sem somar tempo invisível, pose quieta, reinício e limpeza.
- Botões reais do refúgio em VM com hook de reprodução simulado: ação, lado da flor, reinício sem trocar o alvo de teclado e ausência de alteração de estudos/planta/vínculo.
- Cálculo de destinos em retângulos sintéticos de 320, 360, 390 e 1440 px. É teste de geometria, não de layout em dispositivos.
- Renderizações estáticas do SVG real: 32 poses; quatro ações em nove cores de tema e ambos os sentidos. Inspeção visual local dos dois painéis.
- SSR com React/Radix reais e portais inline para inspeção: etapas anteriores, cinco iluminações, dez fases do jardim, três lugares, nomes longos e apresentações do foco. Callbacks existentes de estudo, exame, painel e retorno foram executados em VM.
- TypeScript sem erros e `git diff --check` sem problemas. Build e pacote são verificados no fluxo de publicação.

`control-browser`, exigido pelo perfil de Sites, está indisponível nesta sessão. Não houve teste de reprodução, toque, teclado, diálogos, redimensionamento ou layout em navegador/dispositivo. As renderizações estáticas, SSR e VMs não substituem essa revisão.

## Pendências e propostas

Revisar a reprodução e a posição final no navegador do laboratório. Caminhada com ciclo de patas, giro com ângulos intermediários, interações físicas com os demais objetos, Dungeons e Nox continuam pendentes. O deslocamento atual é da figura completa sobre o cenário; não existe um ciclo novo de caminhada. Nenhum desses itens é apresentado como implementado nesta entrega.
