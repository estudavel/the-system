/** Product releases, independent from Sites publications and State.version. */
export type ProductVersion = `${number}.${number}.${number}`;
/** Keep all three parts in release records; omit only an exact zero patch in the UI. */
export const formatProductVersion = (version:ProductVersion):string => version.replace(/\.0$/, '');
export type ReleaseChanges = {new?:readonly string[];improved?:readonly string[];fixed?:readonly string[]};
export type ProductRelease = {
 version:ProductVersion;
 title:string;
 date?:string;
 historical?:boolean;
 summary:string;
 changes:ReleaseChanges;
 audience?:'admin';
 publicNotes?:{title:string;summary:string;changes:ReleaseChanges};
};

/** Keep administrative release details out of the ordinary account interface. */
export function productReleaseForAudience(release:ProductRelease,admin=false):ProductRelease{
 if(admin===true)return release;
 const {audience,publicNotes,...notes}=release;
 if(publicNotes)return {...notes,...publicNotes};
 if(audience==='admin')return {...notes,title:'Atualização do Sistema',summary:'Ajustes internos e melhorias de funcionamento.',changes:{}};
 return notes;
}

/** Historical numbers are retrospective; dates are verified project records, not GitHub release dates. */
export const productReleases = [
 {
  version:'2.5.1',title:'Mais proteção e estabilidade',date:'2026-11-23',
  summary:'Medidas adicionais de segurança para manter o Sistema mais protegido e estável.',
  changes:{improved:['Proteção reforçada contra uso excessivo e solicitações automatizadas.','Sincronização mais cuidadosa em períodos de indisponibilidade, preservando a cópia local dos estudos.']}
 },

 {
  version:'2.5.0',title:'Um próximo passo mais claro',date:'2026-11-23',
  summary:'Estudos, painel e planejamento mais conectados para organizar o próximo passo da sua rotina.',
  changes:{new:['Escolha de tempo no Comando do Sistema e no painel, com sugestão de atividade e objetivo concreto.','Calendário compara a carga prevista com a disponibilidade das metas semanais.'],improved:['Totais históricos do painel reunidos em uma visão recolhível, com acesso direto às revisões e ao planejamento.','Atalhos entre calendário, metas e ciclo, com explicação das estimativas.'],fixed:['A sugestão por tempo respeita o tema escolhido para hoje.','Revisões do calendário respeitam o objetivo atual e conteúdos arquivados.']}
 },

 {
  version:'2.4.1',title:'Acesso mais fluido',date:'2026-11-14',
  summary:'Ajustes para tornar o acesso às áreas de gestão mais simples e confiável.',
  changes:{fixed:['Correção de um bloqueio indevido de acesso.'],improved:['Orientações mais claras sobre os recursos de proteção opcionais.']}
 },
 {
  version:'2.4.0',title:'Mais proteção e controle',date:'2026-11-07',
  summary:'Uma nova etapa de cuidados com sua conta, seus registros e a continuidade dos estudos.',
  changes:{new:['Mais controle sobre as cópias guardadas neste aparelho.'],improved:['Componentes atualizados e medidas adicionais preparadas para reforçar a proteção da conta.','Melhorias para acompanhar a proteção da conta e a preservação dos registros.'],fixed:['Reforços de confiabilidade para preservar os registros em situações de erro.']}
 },
 {
  version:'2.3.0',title:'Segurança reforçada',date:'2026-11-05',
  summary:"Esta atualização reforça a proteção da sua conta e dos seus dados, com melhorias voltadas à preservação dos estudos e a uma experiência mais confiável no dia a dia.",
  changes:{improved:["Proteção reforçada para sua conta e suas informações pessoais.","Mais cuidado com a preservação dos seus registros e do progresso nos estudos.","Melhorias de confiabilidade para reduzir o risco de perda de alterações."]}
 },
 {
  version:'2.2.2',title:'Ajustes visuais da conta',date:'2026-11-02',
  summary:'Perfil mais compacto e controles administrativos que acompanham a aparência escolhida.',
  publicNotes:{title:'Ajustes visuais da conta',summary:'Perfil mais compacto, com ações mais fáceis de encontrar.',changes:{improved:['Salvar perfil e Redefinir senha lado a lado, com acesso ao pop-up pelo card Perfil.']}},
  changes:{fixed:['Abas, contadores, filtros, campos e botões administrativos usam cores adaptativas do tema, com seleção e foco mais claros.'],improved:['Acabamento transparente nos controles administrativos, preservando o alto contraste e as cores dos alertas.','Abas administrativas em duas colunas nos celulares estreitos, evitando que títulos sejam cortados entre letras.','Salvar perfil e Redefinir senha lado a lado, com acesso ao pop-up pelo card Perfil.']}
 },
 {
  version:'2.2.1',title:'Sua conta mais organizada',date:'2026-11-02',
  summary:'Perfil, segurança, backup e privacidade com uma organização mais equilibrada.',
  changes:{improved:['Troca e recuperação de senha em um pop-up acessível pelo card Perfil.','Perfil e Backup lado a lado, com Privacidade e meus dados em toda a largura e espaçamentos consistentes; coluna única no celular.','Título do navegador simplificado para The System; o número continua em Novidades e nas configurações.'],fixed:['Espaço vazio na organização dos cards da conta, com a senha exibida somente sob demanda.']}
 },
 {
  version:'2.2.0',title:'A evolução tem uma história',date:'2026-10-21',
  summary:'Uma versão clara para acompanhar o que chega, o que melhora e o que foi corrigido.',
  changes:{new:['Área Novidades da versão, com os principais marcos do Sistema, das primeiras sessões às Dungeons e à Lumos.','Versão acessível pelo menu, pelo rodapé do painel e pelas configurações.'],improved:['Versões compactas, como 2.2; o terceiro número aparece quando há correções, como 2.2.1.','O selo BETA da Lumos continua identificando o recurso em avaliação.']}
 },
 {
  version:'2.1.0',title:'Uma companhia mais presente',date:'2026-10-20',historical:true,
  summary:'A Lumos se aproxima ao ser chamada, permanece por perto e ganha controles mais discretos.',
  changes:{new:['Chamar faz a Lumos se aproximar e se acomodar perto de você.'],improved:['Depois de visitar o lago, a planta ou a pedra, ela pode descansar por perto.','Hábitos com uma breve preparação, pausas próximas e falas automáticas mais pontuais.','Estudar juntos em destaque; Carinho, Chamar e Observar reunidos em Interagir, também ao tocar na Lumos.'],fixed:['Foco de teclado restaurado ao fechar o menu ou escolher uma interação.']}
 },
 {
  version:'2.0.1',title:'Retomar com tranquilidade',historical:true,
  summary:'Correções na recuperação de sessões de foco e na consistência dos simulados.',
  changes:{fixed:['Recuperação do foco pendente do mesmo aparelho, pausado no último instante registrado, sem contar o tempo ausente.','Preservação de notas, checklist, tentativas e resumo na recuperação de uma sessão compatível.','Exclusão consistente de simulados e sessões vinculadas, com recálculo das métricas e validação do saldo de gold.']}
 },
 {
  version:'2.0.0',title:'Lumos e seu refúgio',historical:true,
  summary:'O início de uma nova fase, com uma companheira para a jornada de estudos.',
  changes:{new:['Lumos, vínculo e memórias construídos a partir dos estudos registrados.','Refúgio com jardim, descobertas, presentes e iluminação ao longo do dia.','Estudar juntos, com a Lumos descansando durante o foco.']}
 },
 {
  version:'1.5.0',title:'Uma visão da sua semana',date:'2026-09-30',historical:true,
  summary:'Planejar a semana e entender melhor onde o esforço está sendo investido.',
  changes:{new:['Metas semanais de tempo, questões e revisões, distribuídas entre os dias disponíveis.','Balanço com comparação entre semanas e tempo de estudo por disciplina.']}
 },
 {
  version:'1.4.0',title:'Dungeons com começo, desafio e resultado',date:'2026-09-30',historical:true,
  summary:'Os simulados ganham um fluxo de desafio, com preparação, cronômetro e análise.',
  changes:{new:['Dungeon com cronômetro, pausa e registro de questões e acertos.','Análise do resultado, comparação com a meta e registro dos erros para revisar.'],improved:['Chave arrastável com mouse ou toque para abrir o portal, com alternativa por botão.']}
 },
 {
  version:'1.3.0',title:'Uma chave para o próximo desafio',date:'2026-09-28',historical:true,
  summary:'A missão diária passa a poder revelar uma chave de Dungeon conforme o progresso nos estudos.',
  changes:{new:['Chaves de Dungeon como recompensa da missão diária quando os critérios de preparo são atingidos.','Desafios com rank e metas de tempo e questões, acompanhados de uma animação de abertura com a chave.']}
 },
 {
  version:'1.2.0',title:'Missões que acompanham sua rotina',date:'2026-09-15',historical:true,
  summary:'A missão diária ganha personalização para combinar com o seu planejamento.',
  changes:{new:['Metas personalizáveis para as atividades da missão diária.','Escolha dos dias e do ritmo de estudo, com acompanhamento do que já foi realizado.']}
 },
 {
  version:'1.1.0',title:'Foco, memória e um próximo passo',date:'2026-09-08',historical:true,
  summary:'O Sistema passa a orientar o estudo e acompanhar as sessões de foco e revisão ativa.',
  changes:{new:['Sessões de foco com pausa e contabilização do tempo estudado.','Recall com tentativa de lembrar e agendamento da próxima revisão conforme a avaliação.','Comando do Sistema com recomendações para escolher a próxima atividade.']}
 },
 {
  version:'1.0.0',title:'Os primeiros passos do Sistema',historical:true,
  summary:'A base para organizar os estudos e acompanhar a evolução.',
  changes:{new:['Organização de matérias, questões e revisões.','Registro de simulados (Dungeons), ciclo de estudos e acompanhamento do progresso.']}
 }
] as const satisfies readonly ProductRelease[];

export const currentProductRelease:ProductRelease = productReleases[0];
export const productVersion:ProductVersion = currentProductRelease.version;
export const productVersionLabel = formatProductVersion(productVersion);
// Production keeps a stable title; the numbered title belongs to the Sites laboratory.
export const productTitle = 'The System';

