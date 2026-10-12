# Meta mínima e contato de acesso — 2026.10.10

Base conferida: Sites v115, fonte `52f914be0701798f10c28314fd1e3f7a2d90587b`, com AGENTS.md atual. Esta entrega é do laboratório. O GitHub externo não foi consultado nem atualizado; não houve migração SQL ou escrita remota de estudos. O esquema continua `version: 2`.

## Funcionalidades implementadas

`lib/system/study-time.ts` concentra o mínimo de 25 minutos e as opções 25/40/50/60. O método pomodoro é opcional; o cronômetro não introduz pausas automáticas.

- Novas metas de tempo em missões, foco, recomendações do agente, ciclo e metas semanais têm mínimo de 25. Metas de quantidade (questões, itens de revisão e blocos) mantêm suas unidades.
- Manutenção sem itens de revisão disponíveis propõe 25 minutos registrados como Revisão; contas sem estudo anterior podem começar com Teoria.
- Novos dias compartilhados com Lumos e novos dias de crescimento da planta exigem 25 minutos salvos agregados por data. Segundos são a fonte precisa quando presentes; resgates e Dungeons vinculadas não duplicam tempo.
- Uma sessão real menor que 25 pode ser registrada, somada e retomada; tempo extra é salvo integralmente. Abrir foco ou atingir a meta no cronômetro não concede progresso automaticamente.
- O editor semanal recebe minutos diretamente. A distribuição semanal continua mostrando o saldo exato para fechar a meta, que pode ser menor que 25; esse saldo não é uma nova meta de sessão.
- Depois de uma solicitação enviada com sucesso, aparece “Fale com a Sammy no Discord”, orientando informar o e-mail usado para agilizar a análise e o convite. Depois da definição de senha e da conclusão das etapas de cadastro, aparece a orientação de contato e um botão para entrar no Sistema.

O aviso anterior oferecia suporte por e-mail, sem menção à Sammy/Discord. Esse suporte permanece. Nenhum endereço, usuário ou link do Discord foi inventado. A recuperação de senha não é apresentada como cadastro novo; falhas de envio ou de configuração não recebem mensagem de sucesso. O fluxo administrativo de aprovação é o existente.

## Compatibilidade

As validações dos backups continuam aceitando metas antigas menores. Novas gravações de planos exigem 25; a leitura de metas vigentes aplica o mínimo sem reescrever os valores antigos no backup. Metas de semanas encerradas e snapshots de missões resgatadas preservam os valores originais. Um foco recuperado conserva tempo e rascunho; sua apresentação usa o mínimo comum e novos focos adotam 25.

Blocos concluídos e histórico do ciclo são preservados. Blocos antigos pendentes recebem a meta efetiva de 25 ao iniciar, exibir e calcular o planejamento, sem apagar seu conteúdo/vínculo. Blocos fixados permanecem armazenados com sua configuração anterior; a capacidade planejada considera o tempo efetivo.

Vínculo, dias compartilhados, memórias e estágios já confirmados da planta não são removidos por não satisfazerem a nova regra. Dados e controles fictícios continuam exclusivos do Sites; a ativação da companheira para contas permanece na etapa de avaliação existente.

## Verificação

Testes de domínio verificam a fronteira de 24min59s/25min, soma de sessões, tempo extra, recuperação, configuração inválida atômica, metas históricas, snapshots, marcos antigos e ciclo fixado. Testes dos componentes executam os handlers de solicitação e definição de senha com serviços simulados, cobrindo sucesso, falha, nova tentativa sem reenviar senha, cadastro, recuperação e saída. O HTML dos avisos é renderizado localmente para conferir texto e estrutura acessível.

Verificação realizada nesta sessão: 257 testes passaram; TypeScript e build passaram. O lint dos arquivos alterados apontou 27 erros e 12 avisos já existentes. A comparação contra a fonte base v115 confirmou zero novos apontamentos; o lint global não foi declarado aprovado. Não há infraestrutura de navegador habilitada no perfil gerenciado desta sessão; desktop, celular (320–390px), layout e interações em navegador não foram testados. Nenhum convite, cadastro ou contato Discord real foi enviado para teste.

## Pendência

O proprietário pode fornecer depois o link/identificador exato no Discord para tornar o contato clicável. A mensagem de texto já funciona sem esse dado.
