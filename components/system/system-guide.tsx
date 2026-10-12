'use client';
import {useSystem} from '@/lib/system/store';
import {PageHeading} from './common';
const chapters=[{title:'Metas de tempo: a partir de 25 minutos',paragraphs:['A meta mínima de estudo é 25 minutos, equivalente a um pomodoro. Você pode usar esse método se quiser; o Sistema não exige pomodoro nem inicia pausas automáticas.','Uma meta é o tempo planejado. Sessões mais curtas podem ser salvas, somadas no dia e retomadas depois. O cronômetro também continua após a meta, e todo o tempo salvo entra no histórico.','Missões, foco, agente, ciclo, metas semanais e estudo com a Lumos usam o mesmo mínimo. Registros antigos e conquistas já confirmadas permanecem preservados.']},{title:'Sua companheira e o refúgio',paragraphs:['A criatura acompanha você desde o início. Ao somar 25 minutos de estudo salvo em um dia, a primeira história avança um encontro. Sessões curtas no mesmo dia contam juntas; repetir sessões não abre novos capítulos naquela data. Os dias não precisam ser consecutivos.','Em Seu refúgio, você pode dar um nome, fazer carinho, chamar e observar. Essas interações são gratuitas e não geram XP, gold ou progresso de estudo. Também pode ocultar a companhia no Hub ou no modo foco.','A primeira história tem cinco descobertas. Confiança chega com três dias de estudo juntos, Companheirismo com sete e Sintonia com vinte. Revisões, uma Dungeon concluída e metas semanais podem gerar outras memórias. Apenas registros após o encontro participam dessa jornada.','As memórias, o nome e as escolhas fazem parte do backup version 2 e dos dados sincronizados da conta. Estudos anteriores permanecem como estão. Ausências não apagam o vínculo nem fazem a criatura morrer. Durante o foco, ela descansa.']},{title:'Zona de Penalidade: escolha sua rota',paragraphs:['A entrada continua ocorrendo abaixo de 30 HP. Em Zona de Penalidade, escolha Memória, Combate ou Reconstrução. O portal abre uma recuperação salva na sua conta; sair da tela não apaga o progresso.','Todas as rotas exigem 25 minutos registrados na atividade correspondente. Memória pede uma revisão concluída após a entrada; sem itens, uma tentativa escrita de lembrar e corrigir. Combate pede cinco questões registradas com os acertos, sem exigir acerto mínimo. Reconstrução pede uma explicação do que aprendeu.','O tempo compatível salvo desde o dia de entrada conta, inclusive sessões anteriores à escolha naquele dia. Os estudos mantêm seus créditos normais e contam para missões compatíveis. A saída garante pelo menos 30 HP e não dá XP ou gold extra.','Enquanto uma rota estiver ativa, pequenos ganhos de HP não liberam a loja. Concluir a rota ou resgatar a missão diária encerra a recuperação. A missão diária continua restaurando o HP para 100. Usuários fora da Zona podem conhecer as rotas sem iniciar uma penalidade.']},{title:'Do ciclo ao estudo',paragraphs:['Ao iniciar um bloco, escolha um tema da disciplina ou estudo geral. A sugestão combina peso, incidência, desempenho, conteúdos pendentes e tempo sem estudo registrado; os dados aparecem antes de começar.','Salvar a sessão registra apenas o que você informou. Marque Concluir este bloco do ciclo quando terminar. A confirmação mostra as revisões agendadas e o próximo bloco pendente.','Ciclos gerados nesta versão guardam os critérios do catálogo. Mudanças nas disciplinas ou nos critérios cadastrados exibem um aviso para gerar uma nova prévia. O sistema não reorganiza seus blocos sozinho.']},
 {title:'Revisões: quando o conteúdo volta?',paragraphs:[
 'No Calendário, consulte as datas. Em Revisões, use os filtros para consultar atrasadas, de hoje, futuras ou sem data. O histórico de cada item reúne sessões vinculadas e tentativas de memória. Navegar pela agenda não altera datas nem conclui revisões.',
 'Ao salvar uma caçada e concluir um microtema pela primeira vez, você agenda sua primeira revisão, normalmente para amanhã. É possível ajustar a data no resumo. Marcar apenas “em andamento” registra o estudo sem iniciar essa sequência.',
 'Os intervalos padrão são: R1 em 1 dia após concluir o conteúdo; R2 em 3 dias após realizar R1; R3 em 7 dias após R2; R4 em 14 dias após R3; R5 em 30 dias após R4. São intervalos contados da revisão realizada, não do primeiro estudo.',
 'Primeiro escreva o que conseguiu lembrar. Depois consulte a resposta e avalie: Difícil volta uma etapa, sem passar de R1; Bom avança uma; Fácil avança duas. Ao ultrapassar R5, a sequência termina.',
 'Exemplo: na R3, Difícil sugere outra revisão em 3 dias; Bom, em 14 dias; Fácil encerra a sequência. Confira a próxima data antes de salvar.',
 'Revisões atrasadas continuam pendentes e ganham prioridade no agente. Não existe perda de HP específica por revisão atrasada. Cada conteúdo mantém sua própria etapa, mesmo quando aparece agrupado com outros.',
 'As caixas de revisão no cadastro de uma matéria são controles de progresso. Marcar uma caixa ali não cria, por si só, uma revisão com data na fila.'
 ]},
 {title:'Missão diária: marcar e resgatar são passos diferentes',paragraphs:[
 'Ao personalizar sua semana, os dias fora do treinamento passam a ser manutenção: uma meta menor de revisões ou recalls, limitada aos itens disponíveis. Sem itens na fila, salve 25 minutos de revisão de um conteúdo; quem ainda não tem estudo anterior pode começar com teoria. Descansos de configurações antigas são preservados até você salvar a nova rotina, que vale no dia seguinte.',
 'Abra o ícone no canto superior direito da missão. Em Personalizar, ajuste o ritmo e confira a prévia antes de salvar. O Calendário mostra a programação salva. Em Personalizar, você pode desfazer o ajuste de amanhã antes de ele começar. Resgates guarda as missões confirmadas e suas etapas originais.',
 'Em Personalizar missão, escolha teoria, questões, revisões, exercícios de memória (recalls), simulados, erros e blocos do ciclo, com metas e dias ativos próprios. As alterações valem amanhã. Até personalizar, as seis etapas anteriores continuam disponíveis.',
 'As missões personalizadas acompanham automaticamente os registros do dia. Questões contam nas caçadas e simulados datados, não nas baterias acumuladas. Após completar todas as metas, resgate a missão para restaurar o HP para 100 e receber 100 XP. O resgate registra atividade naquele dia e conta para sua sequência. Não concede gold diretamente.',
 'Desafio de masmorra reconhece os simulados registrados na data da prova, uma vez por simulado. Análise de drop conta a primeira revisão registrada de cada erro. Avanço do caçador conta a primeira conclusão de cada bloco no histórico. Reabrir itens não gera novas conclusões para essas missões. Erros antigos já revisados ficam preservados, sem inventar uma data de revisão.',
 'No registro manual, selecione Teoria, Questões, Revisão ou Prática. Em Questões, informe quantidade e acertos. Não registre novamente resultados que já estão nas dungeons ou baterias. Registrar tempo de revisão não conclui itens da fila.',
 'Nos dias ativos, começa uma missão nova. Etapas incompletas não passam para o outro dia. Se faltarem revisões ou recalls, a meta se limita aos itens disponíveis; sem nenhum item, a etapa fica dispensada do resgate. Se todas estiverem dispensadas, não há recompensa para resgatar. Absorção de mana conta apenas caçadas registradas com a atividade Teoria; registros sem essa classificação não entram nessa meta.',
 'Somente descansos de configurações antigas preservadas não geram perda de HP nem recompensa. Preservam a sequência, mas não contam como dias estudados. Nos dias de manutenção, estudo e resgate contam para a sequência normalmente. Deixar uma missão incompleta num dia de treinamento ou manutenção não significa perder HP automaticamente: estudos registrados e a proteção do dia anterior também são considerados.'
 ]},
 {title:'HP, proteção e zona de perigo',paragraphs:[
 'Um dia ativo encerrado gera perda de 20 HP somente se não tiver estudo registrado, missão resgatada ou proteção de uma atividade registrada no dia anterior. O HP nunca fica abaixo de zero.',
 'Exemplo: você estuda na segunda e descansa na terça. A terça fica protegida. Se também não registrar atividade na quarta, esse dia gera uma perda de 20 HP quando os dias encerrados forem conferidos.',
 'As perdas podem acumular durante sua ausência e são conferidas quando você usa ou reabre o Sistema. Resgatar a missão também registra atividade e protege o dia seguinte.',
 'A primeira atividade de estudo registrada no próprio dia, fora o resgate da missão, recupera até 10 HP, uma vez por dia. O limite é 100 HP.',
 'A zona de perigo fica ativa abaixo de 30 HP e bloqueia compras na loja. Você continua podendo estudar, revisar e ganhar XP e gold. Seus conteúdos e seu saldo não são apagados.',
 'A loja é liberada quando o HP volta a 30 ou mais. Resgatar a missão restaura os 100 HP.'
 ]},
 {title:'XP, gold, MP e evolução',paragraphs:[
 'XP acompanha seus registros: 1 por questão, mais 2 por acerto; 1 por minuto completo no total estudado; 25 por matéria com teoria concluída; 20 por revisão concluída na fila; 50 por microtema concluído; 100 por missão resgatada; e 15 por dia diferente com atividade registrada.',
 'Também há um bônus de 100 XP por matéria com pelo menos 90% de acertos. O nível normalmente avança a cada 250 XP, considerando ainda o número dessas matérias e níveis mínimos preservados de contas antigas.',
 'Gold vem das questões: 1 por questão respondida e mais 5 por acerto. Exemplo: 20 questões com 15 acertos rendem 95 gold. Compras descontam o custo da recompensa.',
 'MP é sua porcentagem de acertos. Não é energia consumida ao estudar. Sem questões registradas, aparece “—”.',
 'Ranks do caçador: E nos níveis 1–3; D em 4–6; C em 7–10; B em 11–15; A em 16–20; S a partir de 21. O rank de um portal indica prioridade e é separado do seu rank.',
 'O emblema automático acompanha os desbloqueios por nível. Em Minha conta, você pode escolher um emblema que já desbloqueou por nível ou conquista.',
 'Corrigir ou excluir registros pode alterar XP, nível e saldo. Evite registrar as mesmas questões duas vezes em áreas diferentes.'
 ]},
 {title:'Como o agente escolhe o próximo estudo',paragraphs:[
 'No Ciclo de estudos, Gerar ciclo combina prioridade escolhida, peso, incidência, desempenho, conteúdos pendentes e tempo sem estudar. Confira os critérios e ajuste a prévia. Aplicar reorganiza apenas blocos sem conclusão anterior, sem criar tempo ou recompensas. Os blocos vinculados usam o cadastro original e levam esse vínculo ao foco e ao histórico. O ciclo segue a ordem numerada e não agenda datas; na manutenção, priorize Revisões.',
 'O agente organiza a fila por regras. Normalmente, revisões devidas vêm primeiro; depois, temas pendentes conforme peso, incidência e conteúdos restantes; por último, blocos do ciclo.',
 'Temas já estudados recebem um bônus de retomada de 15% na prioridade. Em “Por que este tema?”, você pode conferir o motivo da sugestão.',
 '“Hoje quero outro tema” coloca sua escolha à frente naquele dia. “Deixar para depois” oculta a sugestão até amanhã, sem alterar a data da revisão ou concluir o conteúdo.',
 '“Já estudei” abre o registro para você informar o que realizou. Escolher uma opção do agente, por si só, não gera XP.'
 ]},
 {title:'Sessões, sequência de dias e seus registros',paragraphs:[
 'Salvar a sessão confirma o estudo. Abrir o cronômetro ou chegar ao resumo não concede automaticamente as recompensas.',
 'Pausar interrompe a contagem. Salvar uma sessão interrompida conserva o tempo sem contá-la como caçada concluída. Descartar remove o rascunho sem criar estudo, revisão ou recompensa.',
 'A Jornada de hoje mostra o tempo registrado, as caçadas concluídas e a sequência de dias. A missão resgatada conta para a sequência, mas não aumenta o contador de caçadas.',
 'Proteção de HP e sequência são diferentes: um dia de descanso protegido pode evitar a perda de HP e ainda assim quebrar a sequência.',
 'O Sistema considera as datas do seu aparelho e as atividades que você registra. Planejar um estudo, abrir o site ou cadastrar somente o nome de uma matéria não equivale a registrar estudo.',
 'Os estudos salvos ficam vinculados à sua conta. Há uma cópia neste aparelho para recuperação. Se dois aparelhos tiverem alterações incompatíveis, o Sistema pede uma conferência antes de substituir seus registros.',
 'O cronômetro em andamento pertence ao aparelho em que foi iniciado. Salve a sessão antes de continuar em outro aparelho e exporte uma cópia dos seus dados quando quiser guardá-la.'
 ]}
];
export function SystemGuide(){const {companionEnabled}=useSystem();return <>
 <PageHeading eyebrow="GUIA DO CAÇADOR" title="Como o Sistema funciona" description="Entenda suas revisões, missões, recompensas e o que acontece em cada dia."/>
 <p className="muted">Escolha um assunto para abrir a explicação. Estas são as regras atuais do Sistema.</p>
 <div style={{display:'grid',gap:16}}>
 {chapters.filter(chapter=>companionEnabled||chapter.title!=='Sua companheira e o refúgio').map((chapter,index)=><details className="panel" key={chapter.title} open={index===0} style={{padding:24}}>
 <summary style={{cursor:'pointer',fontSize:'1rem',fontWeight:600,lineHeight:1.5}}>{chapter.title}</summary>
 <div style={{display:'grid',gap:14,paddingTop:18,lineHeight:1.75}}>
 {chapter.paragraphs.map(text=><p className="muted" key={text}>{text}</p>)}
 </div></details>)}
 </div>
 </>;}
