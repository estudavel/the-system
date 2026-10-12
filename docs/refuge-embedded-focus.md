> Documento histórico do desenvolvimento no laboratório. Para a ativação, escopo e pendências da entrega atual, consulte `docs/product-version.md`. As descrições de etapas anteriores não substituem o renderer publicado na origem v134.

# Foco integrado ao refúgio — 2026.10.10

Base conferida: Sites v117, fonte `7edd842f4f50f488765b822851df756157158ed1`, com AGENTS.md atual. Esta entrega substitui a apresentação em dois painéis descrita em docs/refuge-review-2026-10-10.md. Publicação exclusiva no laboratório Sites; nenhum envio ao GitHub ou escrita remota de estudos no Supabase.

## Implementado

- Estudar juntos inicia a recomendação real dentro da caverna que já está aberta. Uma sessão existente é retomada; visitante e Dungeon ativa conservam seus encaminhamentos. O foco comum mantém sua entrada e preparação anteriores.
- Cronômetro, título e controles surgem na cena, com um véu neutro para leitura. A caverna, sua iluminação, a planta e a mesma instância de Lumos permanecem no cenário. Não há Dialog, outra imagem de fundo, personagem duplicado ou painéis de foco nesse caminho.
- Estudo, Meta e notas e Recall abrem informações em uma área sem moldura. A rolagem fica separada dos controles. Recolher ou trocar de ferramenta conserva os campos e não pausa o relógio. As informações começam recolhidas; recuperação abre as orientações da sessão interrompida.
- Voltar ao refúgio pausa e conserva a sessão. Escape recolhe a ferramenta primeiro; sem ferramenta, retorna ao refúgio. O botão Retomar estudo recebe o foco ao voltar. Interações com os objetos ficam inertes durante o estudo; a preferência de esconder a companheira no foco continua respeitada.
- Resumo e confirmação de descarte também surgem na cena, com elementos HTML que funcionam fora do Dialog. Cancelar o descarte retoma uma sessão que estava contando; descartar conserva todos os registros anteriores. Salvamento continua usando o motor, o recibo e a reação existentes.
- A apresentação alternativa Refúgio do foco geral usa a composição sem painéis. Entrar pela rota da companheira não muda a preferência Sistema/Refúgio da conta.
- Meta mínima de 25 minutos, tempo real abaixo/acima da meta, notas, vínculos, recuperação e version: 2 mantidos. Nenhuma nova arte, migração ou alteração retroativa de registros.

## Verificação

266 testes passaram na suíte completa. Testes dos componentes com relógio virtual cobrem ferramentas, retorno, bloqueio de escrita, confirmação inline, resumo fora do Dialog e salvamento único com tempo real e notas. A composição do refúgio foi verificada estruturalmente: uma companheira, o mesmo ambiente, controles de visita recolhidos e retorno sem alteração de dados. A suíte de animação e o agente também passaram. TypeScript sem erros.

Revisão estática de largura mínima de 320–390 px, desktop, textos longos, altura curta, rolagem, safe areas, contraste e movimento reduzido. Sem infraestrutura de navegador nesta sessão: composição visual, teclado virtual, zoom e dispositivos reais continuam pendentes. Não foram medidas latência ou fluidez no navegador.
