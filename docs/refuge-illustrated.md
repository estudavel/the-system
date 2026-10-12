> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Refúgio ilustrado com margem e cachoeira — 2026.10.11

Base: Sites v124, fonte `0445bb0f226732d86232aaa4f4783e8e372d2ab0`. Fonte e AGENTS.md conferidos antes da edição. Implementação no laboratório Sites; sem atualização do GitHub e sem escrita de estudos no Supabase.

## Implementado

- Duas pinturas do mesmo refúgio, horizontal e vertical: caverna, abertura para a floresta, chão amplo e seco, lago lateral e cachoeira. A composição completa acompanha a área do cenário sem o recorte `cover` que antes separava a água das posições de interação.
- Lumos, planta e descoberta têm posições no chão independentes da altura dos textos e dos controles. O balão tem rolagem para mensagens longas. A semente usa um marcador pequeno e acessível, sem o rótulo quebrado em várias linhas.
- O focinho se aproxima da borda próxima do lago; as patas ficam na margem. Caminhada, repouso, cochilo, planta, presentes e retorno conservam o motor de poses e a velocidade mais calma da v124. Arte da Lumos, nome, colar e adaptação ao tema preservados.
- Seis filetes descem continuamente pela cachoeira, com névoa leve e ondulações do lago. Os efeitos seguem os marcos das duas pinturas, o horário da caverna, a visibilidade e as preferências de movimento. No foco, o movimento fica mais discreto. Movimento reduzido deixa a cachoeira estática.
- Controle “Som da caverna”, inicialmente desligado em cada visita. Ativação por toque ou clique; volume ajustável de 0 a 100%, inicialmente 25%. Apenas o volume é lembrado neste dispositivo. O som continua durante o foco com intensidade menor, pausa fora da área visível/com aba oculta e libera o contexto ao sair. Falhas de início permitem nova tentativa. Áudio não altera estudo, cronômetro, planta, vínculo ou recompensas.
- Ambiente sonoro original e sintetizado localmente: água corrente filtrada, ar suave, gotas esparsas e reverberação curta. Não é uma gravação de natureza. Nenhum download de áudio, serviço externo, biblioteca ou migração adicional.

## Arte e prompts

Geração pelo modo nativo `image_gen`, sem CLI/API alternativa. Prompts completos e referências: `docs/refuge-illustrated-prompts.json`.

Arquivos finais:

- `/workspace/scratch/3dea0559da25/the-system/public/companion/refuge-illustrated-wide.png`
- `/workspace/scratch/3dea0559da25/the-system/public/companion/refuge-illustrated-tall.png`

Os PNG permanecem como reserva. As versões WebP de qualidade 90 têm aproximadamente 358 kB e 351 kB, cerca de 87% menores, mantendo as dimensões originais. O manifesto registra hashes e metadados.

## Verificação e limites

Renderizações locais das artes e do SVG real da Lumos em 320, 390 e 1440 px; repouso, caminhada, bebida, cochilo e flor. `node scripts/render-refuge-illustrated.mjs` reproduz essa conferência e gera `docs/refuge-illustrated-reference.png`. Trata-se de composição de arte e geometria, não de captura de navegador.

Testes verificam marcos da margem, contato do focinho e patas em terra durante ida/volta, em 320, 360, 390, 600, 601, 1440 e 1920 px e alturas 568, 736 e 900 px. Testes do áudio cobrem sinal estéreo finito, limites de volume, início por interação, cancelamento, falha, visibilidade, foco e liberação. A suíte conserva testes de estudos, dados, backup, temas, imagens e foco embutido.

Suíte completa: 289 testes passaram. TypeScript sem erros, build local concluído e `git diff --check` aprovado.

Não há navegador disponível nesta sessão. Layout completo, reprodução da cachoeira, avaliação auditiva e interação em Safari/iPhone ou desktop reais não foram executados. Revisão de código contempla textos longos, diálogos existentes, contraste, áreas de toque, movimento reduzido e safe areas; a publicação ainda precisa de avaliação visual e auditiva pelo proprietário.

Referências da API consultadas: [ativação do áudio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices), [resume](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/resume), [suspend](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/suspend).
