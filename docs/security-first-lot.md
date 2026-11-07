# Proteção de importação e saída — produto 2.3

## Fonte e alcance

Transferência autorizada em 07/11/2026 da fonte Sites 182, `aa8cf98c696e36caa441121363f35f158e8fd966`, preservando a main `e556e4a719d2a9486b6fc0b706fbcaacc1704164`. A versão continua 2.3 durante a mesma entrega em revisão. Não há migração adicional para estas proteções de cliente.

## Importação e rascunhos

O botão e o handler de importação da conta recusam foco ou Dungeon em andamento, inclusive pausados. O provider também confere o estado atual quando `replace(...,{importing:true})` é chamado: uma confirmação obtida antes de iniciar uma sessão não permite sobrescrever o novo rascunho. A importação em Configurações usa essa proteção e informa sucesso somente após substituição confirmada.

IDs, estudos, chaves, vínculos e memórias não são reescritos por essa verificação. Importação continua sendo substituição explícita, não soma de históricos.

## Saída com sincronização pendente

Com alterações pendentes, falha de armazenamento ou foco/Dungeon em andamento, a conta oferece guardar neste dispositivo, exportar um backup com confirmação ou continuar na conta. O relógio fica pausado durante a decisão; isso não conclui estudo nem concede recompensa. Cancelar retoma a sincronização e mantém o relógio pausado para retomada manual.

Ao guardar, o estado completo pausado fica no armazenamento da conta no aparelho. As últimas edições são preservadas separadamente do pedido cuja entrega ainda é incerta, conservando sua revisão e mutation ID. Respostas atrasadas não podem apagar essa fila nem substituir o conteúdo preservado enquanto a saída está em andamento. O próximo login usa o mecanismo existente de reconciliação.

Falhas de armazenamento não produzem confirmação de cópia guardada. A alternativa de exportação exige que a pessoa confirme ter conferido o arquivo; solicitar download não garante gravação. Alterações posteriores invalidam a confirmação e exigem nova exportação. Cópias existentes são mantidas. A retenção em um perfil de navegador compartilhado continua sendo uma pendência de privacidade e não uma garantia de isolamento criptográfico.

O encerramento usa `signOut({scope:'local'})`, sem desconectar outros dispositivos. O SDK instalado foi testado com transporte sintético e remove a sessão local mesmo quando a revogação retorna erro. A confirmação no servidor depende da conexão, e tokens já emitidos continuam sujeitos à expiração.

## Configuração e custos

O cliente valida URL HTTPS, formato da URL e tipo reconhecido de chave pública, recusando chaves privilegiadas reconhecíveis. O produto conserva o destino e o fallback de produção existentes. O build Vite que fixa o ambiente como laboratório, a tela de preparação das contas e as demonstrações ficam exclusivamente no Sites; sua política de recusar o banco de produção não é aplicada ao build do produto.

A restrição da proprietária é usar somente recursos gratuitos. Nenhum projeto, branch paga ou assinatura é necessário para essas correções. Testes de banco usam PGlite local e os de Auth usam transporte sintético. Não foi criado um backend de teste hospedado.

## Validação e limites

Os testes cobrem importação após mudança de estado, foco/Dungeon pausados, preservação da fila e das últimas edições, falha de quota/download, confirmação de exportação, cancelamento, relógio pausado, escopo local de logout e respostas tardias. Os resultados dos builds e da suíte na base do produto estão em `github-mirror.md`.

A prévia visual da implementação de origem foi bloqueada pela revisão automática por possível transmissão de código privado. Esta integração não a repete nem declara teste de navegador, computador, celular, login ou sincronização reais a partir dos testes simulados.

Permanecem para lotes próprios: backend de teste gratuito, validação mínima do payload no banco, dependências/Postgres, MFA/recuperação administrativa, limites de abuso, CORS/headers, privilégios do histórico, restauração, retenção e CI. O envio ao GitHub não ativa esses controles.

Rollback deve reverter somente o código que causar regressão e preservar cópias, filas e estudos. Não há migração de banco aplicada por este lote.
