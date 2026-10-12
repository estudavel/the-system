> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Rituais de estudo e movimento ambiental — 2026.10.10

Base conferida: Sites v118, fonte `cdbb1b7230c5672d52f60c7d32a90b6fb6d670c5`. AGENTS.md e a fonte publicada foram lidos antes de editar. O proprietário escolheu as propostas 1 e 4: ritual ao estudar e movimento discreto do ambiente. Entrega no laboratório Sites, sem atualização do GitHub nem escrita remota de estudos no Supabase.

## Implementado

- Uma nova sessão iniciada no refúgio aciona a sequência completa de acomodar/deitar/cochilar, com oito poses nativas já existentes. O foco continua embutido, com cronômetro, controles e campos anteriores. A animação de chegada do foco passa a funcionar durante o estudo, respeitando as preferências de movimento.
- Somente um novo estudo salvo aciona o despertar: abrir os olhos, levantar, alongar com as patas dianteiras à frente e olhar novamente para o usuário. Usa o atlas inteiro do cochilo, com cabeça e ambas as orelhas integradas. A sequência leva cerca de seis segundos e conserva o motor de estudo.
- Uma faísca e duas pequenas partículas de cauda atravessam a cena até a planta já plantada; antes do plantio, seguem até as runas. A chegada dá um brilho breve ao lugar. A rota usa as dimensões reais do personagem e do objeto e se adapta à posição da planta e ao recorte do fundo.
- A reação depende do evento de novo estudo salvo já existente no provider. Abrir resumo, pausar, retomar, descartar, corrigir um registro, restaurar backup e reabrir uma sessão não concedem outro ritual ou progresso. IDs de momentos são consumidos uma vez por visita; montar a cena com um momento anterior estabelece uma referência sem reproduzi-lo.
- O recibo do estudo fica recolhido no rodapé da caverna para não cobrir a animação. Ver resultado do estudo abre os dados reais de duração, XP/gold, questões, recalls, revisões, próximo tema, ciclo e recuperação. O fluxo comum mantém o seu Dialog anterior. Não há uma segunda Lumos no resultado embutido.
- Água com ondulações e reflexos suaves, poucas partículas de poeira iluminada, faíscas discretas ao entardecer/à noite, vegetação com oscilação leve, reflexos nas inscrições reveladas e no cristal existente. Posições da água acompanham object-fit: cover e a posição 50% 55% do fundo. A cor da poeira acompanha a iluminação selecionada/automática.
- Durante o foco, os movimentos ficam mais lentos: água, vegetação e luzes têm ciclos longos, com duas partículas de poeira e uma faísca noturna. Objetos e controles continuam usando o mesmo horário da caverna.
- Movimento reduzido do Sistema ou do dispositivo interrompe o ritual e deixa a cena estática. Brilho desligado esconde luzes decorativas. Fora da área visível ou com aba oculta, o relógio das poses e as animações decorativas pausam; o tempo oculto não pula etapas ao voltar. Uma falha completa no atlas cancela a sequência sem bloquear o estudo.

## Preservação e verificação

Ritual e ambiente são apresentação: não escrevem estudos, não concedem XP, não criam dias de crescimento nem modificam lembranças. Sem novas imagens ou dependências; os arquivos WebP e suas reservas permanecem os mesmos. Esquema version: 2 e separação laboratório/conta preservados.

273 testes passaram na suíte completa, e TypeScript sem erros. Testes de componentes e hooks com relógio virtual cobrem entrada, carregamento, tempo oculto, recuperação, consumo único, salvamento, movimento reduzido, preferência do dispositivo, interrupções e falha de arte. Geometria de água e trajeto avaliada em 320, 360, 390 e 1440 px, com alturas de 400, 568, 800 e 900 px e plantas em ambos os lados. Recibo embutido mantém resultados reais, destinos de navegação e ausência de Dialog/companheira duplicada.

Revisão estática de rolagem, texto longo, foco de teclado, alto contraste, safe areas e preferências de movimento/brilho. O atlas do cochilo e a caverna foram abertos e inspecionados localmente. Não há infraestrutura de navegador nesta sessão: composição visual, zoom, teclado virtual, reprodução e FPS em dispositivos reais continuam pendentes.
