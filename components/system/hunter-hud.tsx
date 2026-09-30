'use client';
import {penaltyActive} from '@/lib/system/model';
import {useEffect,useRef,useState} from 'react';
import {Heart,Zap,Trophy,Coins,Hexagon,Scan,Play,Pause,CheckCheck,Crosshair,ArrowUpRight,LogOut,Bell} from 'lucide-react';
import {Popover,PopoverTrigger,PopoverContent} from '@/components/ui/popover';
import {SidebarTrigger} from '@/components/ui/sidebar';
import {useSystem} from '@/lib/system/store';
import {stats,daily,claimDaily,type ActiveFocus} from '@/lib/system/model';
import {elapsedMs} from '@/lib/system/engine';
import {HunterEmblem} from './hunter-identity';
import {useAccount} from './cloud-sync';
import {Bar} from './common';
import {systemNotices} from '@/lib/system/notifications';

function useStatusPulse(value:number,ready:boolean) {
 const previous=useRef<number|null>(null),[pulse,setPulse]=useState(false);
 useEffect(()=>{
  if(!ready)return;
  const changed=previous.current!==null&&previous.current!==value;
  previous.current=value;
  if(!changed)return;
  setPulse(true);
  const timer=setTimeout(()=>setPulse(false),900);
  return()=>clearTimeout(timer);
 },[value,ready]);
 return pulse?'status-changed':'';
}

export function HunterHUD({navigate,openShop}:{navigate:(id:string)=>void;openShop:()=>void}) {
 const {state,ready}=useSystem(),t=stats(state);
 const [detail,setDetail]=useState<string|null>(null);
 const hpPulse=useStatusPulse(state.profile.hp,ready),xpPulse=useStatusPulse(t.xp,ready),goldPulse=useStatusPulse(t.gold,ready);
 const popover=(id:string)=>({open:detail===id,onOpenChange:(open:boolean)=>setDetail(open?id:null)});
 const go=(page:string)=>{setDetail(null);navigate(page);};
 return <section className="hud hunter-hud" aria-label="Status do caçador">
  <Popover {...popover('hp')}><PopoverTrigger asChild><button className={`status-cell status-hp ${hpPulse} ${penaltyActive(state)?'status-critical':''}`} aria-label={`HP ${state.profile.hp} de 100. Ver proteção e recuperação.`}>
   <span className="status-line"><span className="status-name"><Heart size={16} aria-hidden="true"/>HP</span><strong>{state.profile.hp}<small>/100</small></strong></span><Bar value={state.profile.hp} label="HP, consistência" className="hp-meter"/>
  </button></PopoverTrigger><PopoverContent className="status-popover" align="start"><h2>HP · Consistência</h2><p>{state.profile.hpReason}</p><p>Um estudo real protege o dia seguinte. A primeira caçada real de cada dia recupera até 10 HP; concluir a missão diária restaura 100 HP.</p><p>Dias sem estudo, missão concluída ou proteção custam 20 HP.</p>{penaltyActive(state)&&<p className="red">HP abaixo de 30: a loja está bloqueada.</p>}<button className="text-link" onClick={()=>go('today')}>Ver missão diária<ArrowUpRight size={14}/></button></PopoverContent></Popover>
  <Popover {...popover('mp')}><PopoverTrigger asChild><button className="status-cell status-mp" aria-label={t.questions?`MP, precisão de ${t.accuracy.toFixed(1)} por cento. Ver detalhes.`:'MP, precisão ainda sem questões registradas. Ver detalhes.'}>
   <span className="status-line"><span className="status-name"><Zap size={16} aria-hidden="true"/>MP</span><strong>{t.questions?<>{t.accuracy.toFixed(0)}<small>%</small></>:'—'}</strong></span><Bar value={t.questions?t.accuracy:0} label={t.questions?'Precisão global':'Precisão: sem questões registradas'}/>
  </button></PopoverTrigger><PopoverContent className="status-popover" align="start"><h2>MP · Precisão</h2><p>{t.questions?`${t.hits.toLocaleString('pt-BR')} acertos em ${t.questions.toLocaleString('pt-BR')} questões · ${t.accuracy.toFixed(1)}% de precisão.`:'Ainda não há questões registradas. Sua precisão aparecerá quando você registrar uma bateria, um simulado ou questões em uma sessão.'}</p><button className="text-link" onClick={()=>go('metrics')}>Abrir métricas<ArrowUpRight size={14}/></button></PopoverContent></Popover>
  <Popover {...popover('xp')}><PopoverTrigger asChild><button className={`status-cell status-xp ${xpPulse}`} aria-label={`Nível ${t.level}, rank ${t.rank}. ${t.xp} de ${t.nextLevelXp} XP para o próximo nível. Ver experiência.`}>
   <span className="status-line"><span className="status-name"><Trophy size={16} aria-hidden="true"/><strong>LVL {String(t.level).padStart(2,'0')}</strong></span><span className="status-rank">RANK {t.rank}</span></span><span className="status-xp-track"><Bar value={t.levelProgress} label="Progresso para o próximo nível"/><span>{t.xp.toLocaleString('pt-BR')} / {t.nextLevelXp.toLocaleString('pt-BR')} XP</span></span>
  </button></PopoverTrigger><PopoverContent className="status-popover" align="end"><h2>Experiência do caçador</h2><p>{Math.max(0,t.nextLevelXp-t.xp).toLocaleString('pt-BR')} XP para chegar ao nível {t.level+1}.</p><p>Estudos, questões, recalls e conquistas alimentam sua experiência.</p><button className="text-link" onClick={()=>go('skills')}>Ver evolução e conquistas<ArrowUpRight size={14}/></button></PopoverContent></Popover>
  <Popover {...popover('gold')}><PopoverTrigger asChild><button className={`status-cell status-gold ${goldPulse}`} aria-label={`${t.gold.toLocaleString('pt-BR')} gold. Ver saldo, ganhos, gastos e loja.`}>
   <span className="status-line"><span className="status-name"><Coins size={18} aria-hidden="true"/>Gold</span><strong>{t.gold.toLocaleString('pt-BR')} <small>G</small></strong></span><span className="status-gold-caption">{penaltyActive(state)?'Loja bloqueada · Zona ativa':'Saldo disponível'}</span>
  </button></PopoverTrigger><PopoverContent className="status-popover" align="end"><h2>Seu gold</h2><dl className="status-gold-details"><div><dt>Ganho</dt><dd>+{t.earned.toLocaleString('pt-BR')} G</dd></div><div><dt>Gasto</dt><dd>−{t.spent.toLocaleString('pt-BR')} G</dd></div><div><dt>Disponível</dt><dd>{t.gold.toLocaleString('pt-BR')} G</dd></div></dl>{penaltyActive(state)&&<p className="red">Conclua a recuperação ou resgate a missão diária para liberar as compras.</p>}<button className="btn secondary" onClick={()=>{setDetail(null);openShop();}}>Abrir loja<ArrowUpRight size={14}/></button></PopoverContent></Popover>
 </section>;
}

function SessionTime({focus}:{focus:ActiveFocus}) {
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{
  setNow(Date.now());
  if(focus.startedAt===null)return;
  const timer=setInterval(()=>setNow(Date.now()),1000);
  return()=>clearInterval(timer);
 },[focus.id,focus.startedAt]);
 const total=Math.floor(elapsedMs(focus,now)/1000),minutes=Math.floor(total/60),hours=Math.floor(minutes/60);
 const clock=`${hours?`${hours}:`:''}${String(minutes%60).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
 const paused=focus.startedAt===null;
 return <span className={`topbar-session-time ${paused?'is-paused':''}`}><span role="timer" aria-live="off" aria-label={`${minutes} minutos e ${total%60} segundos estudados`}>{clock}</span>{paused&&<><Pause size={12} aria-hidden="true"/><span className="sr-only">Sessão pausada</span></>}</span>;
}

export function SystemTopbar({navigate,openFocus,openNotices}:{openNotices:()=>void;navigate:(id:string)=>void;openFocus:()=>void}) {
 const account=useAccount();const {state,ready,update,visitor,requestAccess}=useSystem(),q=daily(state),count=q.steps.filter(Boolean).length,canClaim=!q.rest&&q.steps.length>0&&count===q.steps.length&&!q.claimed;
 const unread=systemNotices(state).filter(x=>!state.notificationReads.includes(x.id)).length;
 return <header className="topbar compact-topbar"><div className="topbar-context"><SidebarTrigger aria-label="Abrir ou recolher menu" className="sidebar-toggle"/><button type="button" className="topbar-logo" aria-label="The System, voltar ao Hub central" onClick={()=>navigate('hub')}><Hexagon size={17} aria-hidden="true"/><span>THE SYSTEM</span></button></div><div className="button-row topbar-actions"><button className="icon-button topbar-notices" disabled={!ready} onClick={openNotices} aria-label={`Central de avisos, ${unread} não lidos`}><Bell size={19} aria-hidden="true"/>{unread>0&&<span className="notice-count" aria-hidden="true">{unread>99?'99+':unread}</span>}</button><button className="btn secondary topbar-focus" disabled={!ready} onClick={()=>state.activeDungeon?navigate('simulations'):openFocus()}>{state.activeFocus?<Play size={16}/>:<Scan size={16}/>}<span>{state.activeDungeon?'Retomar Dungeon':state.activeFocus?'Retomar':'Foco livre'}</span>{state.activeFocus&&<SessionTime focus={state.activeFocus}/>}</button><button className={`btn topbar-mission ${canClaim?'mission-ready':'secondary'} ${q.claimed?'mission-claimed':''}`} disabled={!ready} onClick={()=>{if(canClaim)update(claimDaily,'Missão concluída! HP restaurado.');else navigate('today');}} aria-label={q.rest?'Descanso programado. Ver missão.':q.claimed?'Missão resgatada. Ver etapas.':canClaim?'Resgatar missão e restaurar HP':`Missão diária: ${count} de ${q.steps.length} etapas. Ver etapas.`}>{q.claimed||canClaim?<CheckCheck size={16}/>:<Crosshair size={16}/>}<span>{q.rest?'Descanso':q.steps.length===0?'Sem missão hoje':q.claimed?'Resgatada':canClaim?'Resgatar missão':`Missão · ${count}/${q.steps.length}`}</span></button>{visitor&&<button className="btn primary topbar-login" onClick={requestAccess}>Entrar</button>}{account&&<div className="topbar-account-actions"><button className="icon-button" title="Minha conta" aria-label="Minha conta" onClick={()=>navigate('account')}><HunterEmblem size="small"/></button><button className="icon-button" title="Sair da conta" aria-label="Sair da conta" onClick={account.signOut}><LogOut size={19}/></button></div>}</div></header>;
}
