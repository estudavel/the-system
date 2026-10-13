import {today,type State} from './model.ts';

export type RefugeLightingMode=NonNullable<State['preferences']['refugeLighting']>;
export type RefugeTimeOfDay=Exclude<RefugeLightingMode,'auto'>;

export const refugeLightingOptions=[
 {value:'auto',label:'Acompanhar meu horário'},
 {value:'dawn',label:'Amanhecer'},
 {value:'day',label:'Dia'},
 {value:'dusk',label:'Pôr do sol'},
 {value:'night',label:'Noite'},
] as const;

export const refugeAtmospheres:Record<RefugeTimeOfDay,{label:string;description:string}>={
 dawn:{label:'Amanhecer',description:'O sol nasce atrás das montanhas, e a primeira luz encontra o lago.'},
 day:{label:'Dia',description:'A luz do dia revela as pedras, o musgo e a água tranquila.'},
 dusk:{label:'Pôr do sol',description:'O sol se põe atrás das montanhas, e a luz aquece a caverna.'},
 night:{label:'Noite',description:'A caverna descansa sob o brilho suave da água e das inscrições.'},
};

// Use the device's local time, just like the existing study calendar.
// Lighting is presentation only: it never changes a study day or a memory.
export function refugeTimeOfDay(date:Date):RefugeTimeOfDay{
 const hour=date.getHours();
 if(hour>=5&&hour<8)return 'dawn';
 if(hour>=8&&hour<17)return 'day';
 if(hour>=17&&hour<19)return 'dusk';
 return 'night';
}

export type RefugePlantLocation='entrance'|'lake'|'nook';
export type RefugePlantStage='waiting'|'seed'|'planted'|'sprout'|'leaves'|'bud'|'bloom';
export const refugePlantLocations=[
 {id:'entrance',label:'Perto da entrada',description:'Na terra entre as pedras que recebem a luz da abertura.'},
 {id:'lake',label:'À margem do lago',description:'Na terra firme, perto dos reflexos da água.'},
 {id:'nook',label:'Cantinho de Lumos',description:'Uma pequena clareira ao lado do lugar onde ela descansa.'},
] as const;
export const refugePlantStages:Record<RefugePlantStage,{title:string;description:string;thought:string}>={
 waiting:{title:'Uma história ainda por nascer',description:'A nova semente aparece depois dos cinco primeiros encontros.',thought:'Quero descobrir mais coisas com você. Vamos um encontro de cada vez?'},
 seed:{title:'A semente do lago',description:'Depois da primeira história, Lumos encontrou outra semente entre as pedras do lago. Escolham um lugar para ela criar raízes.',thought:'Encontrei outra sementinha perto do lago! Onde vamos plantá-la?'},
 planted:{title:'Uma luz criando raízes',description:'A semente está no lugar escolhido. Dois novos dias de estudo depois do plantio revelam o primeiro broto.',thought:'Nossa sementinha já tem um lugar. Vou ficar pertinho enquanto ela cria raízes.'},
 sprout:{title:'O primeiro sinal de vida',description:'Duas folhas pequenas surgiram. Com quatro novos dias de estudo depois do plantio, a planta ganha mais folhas.',thought:'Olha! Nossa semente abriu duas folhinhas.'},
 leaves:{title:'Folhas que guardam luz',description:'A planta ganhou quatro folhas. Com seis novos dias de estudo depois do plantio, um botão floral aparece entre elas.',thought:'Nossa plantinha cresceu!'},
 bud:{title:'Uma promessa entre as folhas',description:'Um botão perolado surgiu. Com oito novos dias de estudo depois do plantio, ele abre a primeira flor.',thought:'Achei um botão entre as folhas!'},
 bloom:{title:'A primeira flor de luz',description:'A flor abriu. Sua luz revelou uma inscrição na pedra à margem; vocês podem examiná-la juntos.',thought:'Nossa flor abriu! Vi uma luz naquela pedra.'},
};

/** Extend the existing relationship without replaying its earlier studies. */
export function syncRefugeGrowth(s:State,date=today()){
 const c=s.companion;if(!c)return;
 if(!c.refuge&&c.studyDays.filter(day=>day<=date).length>=5&&c.memories.some(m=>m.id==='gift'&&m.date<=date))c.refuge={seedFoundOn:date,planting:null};
 const planting=c.refuge?.planting;if(!planting)return;
 // The planting date is excluded, including a study saved earlier that day.
 // A monotonic, unique ledger keeps growth and memories safe through edits/pauses.
 planting.growthDays=[...new Set([...planting.growthDays,...c.studyDays.filter(day=>day>planting.plantedOn&&day<=date)])].sort();
 // Remember when the stage was actually reached. A later backdated study must
 // not rewrite an earlier memory or move its date backwards.
 if(planting.growthDays.length>=2&&!planting.sproutedOn)planting.sproutedOn=date;
 if(planting.growthDays.length>=4&&!planting.leavesOn)planting.leavesOn=date;
 if(planting.growthDays.length>=6&&!planting.buddedOn)planting.buddedOn=date;
 if(planting.growthDays.length>=8&&!planting.bloomedOn)planting.bloomedOn=date;
}
export function plantRefugeSeed(s:State,location:RefugePlantLocation,date=today()){
 if(s.activeFocus||s.activeDungeon)throw Error('Termine ou retome o estudo antes de plantar.');
 if(!refugePlantLocations.some(place=>place.id===location))throw Error('Escolha um dos lugares do refúgio.');
 const refuge=s.companion?.refuge;
 if(!refuge||refuge.seedFoundOn>date)throw Error('A semente ainda não foi encontrada.');
 if(refuge.planting)throw Error('Esta semente já foi plantada.');
 refuge.planting={location,plantedOn:date,growthDays:[],sproutedOn:null,leavesOn:null,buddedOn:null,bloomedOn:null};
}
export function refugeGrowthView(s:State,date=today()){
 const refuge=s.companion?.refuge,planting=refuge?.planting;
 const days=planting?.growthDays.filter(day=>day<=date).length??0;
 const stage:RefugePlantStage=!refuge||refuge.seedFoundOn>date?'waiting':!planting||planting.plantedOn>date?'seed':days>=8?'bloom':days>=6?'bud':days>=4?'leaves':days>=2?'sprout':'planted';
 const target=stage==='planted'?2:stage==='sprout'?4:stage==='leaves'?6:stage==='bud'?8:null;
 return {...refugePlantStages[stage],stage,days,target,progress:target?Math.min(100,days/target*100):stage==='bloom'?100:0,location:refugePlantLocations.find(place=>place.id===planting?.location)??null,seedFoundOn:refuge?.seedFoundOn??null,plantedOn:planting?.plantedOn??null,sproutedOn:planting?.sproutedOn??null,leavesOn:planting?.leavesOn??null,buddedOn:planting?.buddedOn??null,bloomedOn:planting?.bloomedOn??null};
}

export const refugeInscription='A luz que você cultiva revela caminhos que antes dormiam.';
export type RefugeCaveElement='lake'|'waterfall'|'moss'|'stone'|'crystal';
export type RefugeRestingSpot='home'|'water'|'plant'|'stone';
export const refugeRestingSpots=[{id:'home',label:'No centro da caverna'},{id:'water',label:'Perto da água'},{id:'plant',label:'Ao lado da planta'},{id:'stone',label:'Perto da pedra tranquila'}] as const;
export function setRefugeRestingSpot(s:State,spot:RefugeRestingSpot){
 if(s.activeFocus||s.activeDungeon)throw Error('Retome o estudo antes de mudar o cantinho.');
 const refuge=s.companion?.refuge;
 if(!refuge||!refugeRestingSpots.some(item=>item.id===spot)||spot==='plant'&&!refuge.planting)throw Error('Esse cantinho ainda não está disponível.');
 refuge.restingSpot=spot;
}
/** Presentation selection never touches the active clock, draft or study rows. */
export function setFocusPresentation(s:State,mode:'system'|'refuge'){
 if(mode!=='system'&&mode!=='refuge')throw Error('Escolha uma apresentação do foco.');
 s.preferences.focusPresentation=mode;
}
export function refugeCaveView(s:State,date=today()){
 const garden=refugeGrowthView(s,date),r=s.companion?.refuge;
 const weeklyOn=s.companion?.memories.find(m=>m.id==='weekly'&&m.date<=date)?.date??null;
 const revealed=garden.stage==='bloom',readOn=r?.inscriptionReadOn&&r.inscriptionReadOn<=date?r.inscriptionReadOn:null,crystalOn=r?.crystalFoundOn&&r.crystalFoundOn<=date?r.crystalFoundOn:null;
 const vegetation=weeklyOn||revealed?'blossoms':garden.days>=4?'ferns':garden.days>=2?'moss':'resting';
 return {vegetation,weeklyOn,revealed,readOn,crystalOn,crystalAvailable:!!readOn,reflection:revealed?'flower':weeklyOn?'weekly':'water'} as const;
}
/** Examination is a free, one-time story memory, never an academic reward. */
export function examineRefugeDiscovery(s:State,element:'stone'|'crystal',date=today()){
 if(s.activeFocus||s.activeDungeon)throw Error('Retome o estudo antes de investigar o refúgio.');
 const cave=refugeCaveView(s,date),r=s.companion?.refuge;
 if(!r||!cave.revealed||!r.planting?.bloomedOn||r.planting.bloomedOn>date)throw Error('A flor ainda não revelou a inscrição.');
 if(element==='stone'){
  if(r.inscriptionReadOn)return false;
  r.inscriptionReadOn=date;return true;
 }
 if(element!=='crystal'||!cave.crystalAvailable)throw Error('Examine a inscrição para encontrar o cristal.');
 if(r.crystalFoundOn)return false;
 r.crystalFoundOn=date;return true;
}
export function refugeElementView(s:State,element:RefugeCaveElement,date=today()){
 const cave=refugeCaveView(s,date);
 const elements={
  lake:{title:'O lago tranquilo',description:cave.revealed?'A água recebe a cachoeira à direita. A luz da flor revelou as marcas na pedra da margem.':'O lago fica à direita da terra firme e recebe a água da cachoeira. Seus reflexos acompanham o horário escolhido para o refúgio.',thought:cave.revealed?'Vi a luz da flor naquela pedra.':'Gosto de olhar os reflexos na água.'},
  waterfall:{title:'A cachoeira da nascente',description:'A água desce pelas rochas ao fundo e alimenta o lago. A margem de terra é o caminho de Lumos; as rochas da queda ficam fora desse caminho.',thought:'Vou ouvir a cachoeira um pouquinho.'},
  moss:{title:'O jardim da caverna',description:cave.weeklyOn?'Pequenas flores nasceram entre os musgos depois de uma meta semanal alcançada. Essa lembrança permanece no refúgio.':cave.vegetation==='resting'?'O musgo já habita as pedras. Os novos dias de estudo da planta farão pequenos recantos verdes aparecerem.':'O crescimento da planta trouxe mais musgo e samambaias para o piso da caverna.',thought:cave.weeklyOn?'Nasceram florzinhas no nosso musgo!':cave.vegetation==='resting'?'Esse musgo parece tão macio...':'Nosso cantinho está ficando verdinho.'},
  stone:{title:cave.revealed?'A inscrição na margem':'A pedra adormecida',description:cave.revealed?refugeInscription:'Marcas antigas atravessam uma pedra na terra firme. Ainda não há luz suficiente para reconhecer seu significado.',thought:cave.readOn?'Quero descobrir esses caminhos com você.':cave.revealed?'Consigo ver as marcas agora!':'Nossa flor pode iluminar essas marcas.'},
  crystal:{title:'O cristal da nascente',description:cave.crystalAvailable?'A inscrição levou vocês a um cristal trazido pela nascente até a margem do lago. Ele permanece na terra firme, refletindo a luz da flor.':'Um novo sinal se revelará quando vocês examinarem a inscrição.',thought:cave.crystalOn?'Nosso cristal continua aqui.':'Achei um cristal na margem!'},
 };
 return {...elements[element],available:element!=='crystal'||cave.crystalAvailable,canDiscover:element==='stone'?cave.revealed&&!cave.readOn:element==='crystal'?cave.crystalAvailable&&!cave.crystalOn:false};
}
