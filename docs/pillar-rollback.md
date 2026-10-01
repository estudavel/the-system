# Reversão da experiência de frentes pessoais

Decisão do proprietário em 2026-10-01: desfazer a implementação de frentes pessoais da v90 e discutir outra organização depois. A interface retorna aos quatro pilares anteriores, com nomes e propósitos editáveis. Objetivos e disciplinas continuam independentes dos pilares. Metas semanais, comparação entre semanas e distribuição do tempo por disciplina permanecem.

O rollback recupera a interface e as regras de organização da v89. Não reseta os estudos nem concede progresso. O código ativo, as telas, as rotas e os controles das frentes foram removidos.

## Compatibilidade de dados

Estados salvos durante a v90 são aceitos pelo validador atualizado. Quando os quatro pilares anteriores existem como legado, seus IDs, nomes e descrições são restaurados. Quando não existem, os quatro pilares padrão são apresentados, sem adivinhar a categoria de matérias já cadastradas. Uma matéria pode ficar sem vínculo e escolher um pilar ao ser editada.

O campo opcional `retiredPersonalFronts` conserva os nomes, descrições e vínculos da organização retirada para os backups e a sincronização. Ele não é uma frente ativa, não participa de métricas ou recomendações e não é reaplicado automaticamente. Sessões, catálogo, metas, compras, progresso e preferências continuam nas coleções originais.

O schema continua na versão 2. Leitores anteriores a esta entrega podem descartar o campo novo ou rejeitar matérias sem pilar; ambos os clientes do produto devem receber a compatibilidade juntos. Não reapresentar a implementação rejeitada sem uma nova discussão com o proprietário.

## Verificação

`tests/pillar-rollback.test.mjs` cobre a restauração de pilares personalizados, a leitura de estados novos da v90, a preservação do histórico e das metas semanais, o roundtrip de backup/nuvem e a ausência de progresso fabricado.
