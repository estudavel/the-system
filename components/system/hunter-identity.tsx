'use client';
import {Eye,Dog,Bug,Bird,Cat,Flame,Zap,BookOpen,Swords,Target,Brain,Orbit,ShieldCheck,CheckCheck,Crown,Workflow,LockKeyhole,Check} from 'lucide-react';
import {useSystem} from '@/lib/system/store';
import {chooseEmblem,currentEmblem,identityEmblems} from '@/lib/system/identity';
const emblemIcons={scout:Eye,wolf:Dog,ant:Bug,eagle:Bird,cat:Cat,wyvern:Flame,zap:Zap,book:BookOpen,swords:Swords,target:Target,brain:Brain,portal:Orbit,shield:ShieldCheck,check:CheckCheck,crown:Crown,cycle:Workflow};
function EmblemIcon({icon,size=24}:{icon:string;size?:number}){const Icon=emblemIcons[icon as keyof typeof emblemIcons]??Eye;return <Icon size={size} aria-hidden="true"/>;}
export function HunterEmblem({size='normal'}:{size?:'small'|'normal'|'large'}){
 const {state}=useSystem();const emblem=currentEmblem(state);
 return <span className={`hunter-emblem emblem-${size} ${emblem.color}`} title={emblem.name} aria-label={emblem.name}><EmblemIcon icon={emblem.icon} size={size==='small'?20:size==='large'?36:26}/></span>;
}
export function IdentityPicker(){
 const {state,update}=useSystem();const current=currentEmblem(state),emblems=identityEmblems(state),automatic=!state.profile.emblem||state.profile.emblem==='auto';
 const select=(id:string)=>update(s=>chooseEmblem(s,id),'Emblema atualizado.');
 return <section className="panel settings-panel identity-panel"><div className="identity-preview"><HunterEmblem size="large"/><div><span className="eyebrow">SEU EMBLEMA</span><h2>{state.profile.name}</h2><p>{current.title}</p></div></div><details className="identity-customize"><summary>Personalizar emblema <span>{emblems.filter(e=>e.unlocked).length}/{emblems.length} disponíveis</span></summary><button className={`identity-auto ${automatic?'selected':''}`} aria-pressed={automatic} onClick={()=>select('auto')}><Orbit size={22}/><span><strong>Evolução automática</strong><small>O emblema acompanha seu nível. Você também pode escolher um já desbloqueado.</small></span>{automatic&&<Check size={18}/>}</button>{(['level','achievement'] as const).map(group=><div className="identity-group" key={group}><h3>{group==='level'?'Emblemas de nível':'Emblemas de conquistas'}</h3><div className="identity-options" role="group" aria-label={group==='level'?'Escolher emblema de nível':'Escolher emblema de conquista'}>{emblems.filter(e=>e.group===group).map(e=>{const selected=!automatic&&state.profile.emblem===e.id;return <button key={e.id} className={`identity-option ${selected?'selected':''} ${!e.unlocked?'locked':''}`} disabled={!e.unlocked} aria-pressed={selected} onClick={()=>select(e.id)}><span className={`hunter-emblem ${e.color}`}><EmblemIcon icon={e.icon}/></span><strong>{e.name}</strong><small>{e.requirement}</small><span className="identity-option-state">{!e.unlocked?<><LockKeyhole size={13}/>Bloqueado</>:selected?<><Check size={13}/>Selecionado</>:'Disponível'}</span></button>;})}</div></div>)}</details></section>;
}
