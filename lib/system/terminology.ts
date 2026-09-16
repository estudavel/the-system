export const terms = [
 ['Absorção de mana','Estudo de teoria','Tempo salvo em sessões classificadas como teoria.'],
 ['Combate direto','Questões resolvidas','Questões e acertos registrados em sessões ou simulados datados.'],
 ['Revisão ativa','Revisão de conteúdo','Retome conteúdos agendados e registre a conclusão.'],
 ['Absorção de runas','Exercício de memória','Tente lembrar a resposta antes de consultar o conteúdo e avaliar sua lembrança.'],
 ['Desafio de masmorra','Simulados','Registre o resultado de uma prova ou simulado realizado.'],
 ['Análise de drop','Revisão de erros','Revise um erro salvo e registre o aprendizado.'],
 ['Avanço do caçador','Blocos do ciclo','Conclua os blocos planejados do seu ciclo de estudos.'],
 ['Caçada','Sessão de estudo','Um período de estudo registrado com duração e atividade.'],
 ['Runas','Flashcards','Perguntas e respostas para praticar a memória.'],
 ['Recall','Recuperação de memória','Tentativa de lembrar sem olhar a resposta, seguida de avaliação.'],
 ['HP','Vitalidade','Indicador de consistência. Consulte o escudo para entender proteção e perda de pontos.'],
 ['MP','Precisão','Percentual de acertos nas questões registradas; sem questões, aparece um traço.'],
 ['XP','Experiência','Pontos de evolução obtidos pelas atividades reconhecidas pelo Sistema.'],
 ['Gold','Moedas','Saldo de recompensas gerado pelas questões e acertos registrados.'],
 ['Penalty Zone','Zona de perigo','Com menos de 30 HP, a loja fica bloqueada. A missão diária permite restaurar HP.'],
] as const;
const labels:Record<string,string>={...Object.fromEntries(terms.map(([a,b])=>[a,b])),
 'Hub central':'Início','Comando do Sistema':'Próximo estudo','Quests de hoje':'Tarefas de hoje',
 'Concursos e portais':'Objetivo e conteúdos','Campo de treinamento':'Matérias e questões',
 'Dungeons / simulados':'Simulados','Radar do caçador':'Panorama dos estudos','Fila de recalls':'Revisões agendadas',
 'Portais de reentrada':'Conteúdos para retomar','Checklist do rank':'Checklist de evolução',
 'Skills e conquistas':'Habilidades e conquistas','Loja de loot':'Loja de recompensas'};
export function displayTerm(text:string,mode?:string){return mode==='plain'?(labels[text]??text):text;}
