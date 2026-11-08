'use client';
import dynamic from 'next/dynamic';
import {useEffect,useState,useRef,type ReactNode} from 'react';
import {X,Hexagon,LayoutDashboard,Crosshair,Columns3,Repeat2,Swords,Workflow,BookOpen,Target,Layers,Compass,Orbit,CalendarDays,ClipboardCheck,BarChart3,NotebookPen,ListChecks,Crown,Gift,Settings as SettingsIcon,Trophy,ShieldAlert,ShieldCheck,Flame,Coins,Heart,Zap,Scan,CheckCheck,Plus,Play,Pause,RotateCcw,Timer,PanelLeftClose,Landmark,Radio,Radar,Menu,PawPrint} from 'lucide-react';
import {SidebarProvider,Sidebar,SidebarHeader,SidebarFooter,SidebarContent,SidebarMenu,SidebarMenuItem,SidebarMenuButton,SidebarTrigger,useSidebar} from '@/components/ui/sidebar';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {AlertDialog,AlertDialogContent,AlertDialogHeader,AlertDialogTitle,AlertDialogDescription,AlertDialogFooter,AlertDialogCancel,AlertDialogAction} from '@/components/ui/alert-dialog';
import {Skeleton} from '@/components/ui/skeleton';
import {Toaster} from '@/components/ui/sonner';
import {SystemProvider,useSystem} from '@/lib/system/store';
import {type Subject,type Entry,type Review,type Reward,type Simulation,type StudyError,stats,daily,penaltyActive,claimDaily,streak,formatDate,recordStudy,addFeed} from '@/lib/system/model';
import {Dashboard,DailyMission,Evolution} from './dashboard';
import {canResumeFirstSteps,shouldOpenFirstSteps} from '@/lib/system/first-steps';
import {Bar,Help,PageHeading,Term} from './common';
import {AgentQueue,PortalFocus,RadarPage} from './command';
import {HunterHUD,SystemTopbar} from './hunter-hud';
import {CloudSync,type CloudAccountProps,useAccount} from './cloud-sync';
import {HunterEmblem} from './hunter-identity';
import {SessionSavedDialog} from './session-saved';
import type {SessionReceipt} from './session-summary';
import {openStudiedSummary} from '@/lib/system/theme-agent';
import {type VisitorIntent} from '@/lib/system/visitor';
import {themeRecommendations} from '@/lib/system/theme-agent';
import {startFocus,type Recommendation} from '@/lib/system/engine';
import {CycleTopicDialog} from './cycle-topic-dialog';
import {PortalBrief} from './portal-brief';
import {NotificationCenter} from './notification-center';
import {DungeonAnalysisDialog} from './dungeon-analysis';
import {DungeonKeyReceived} from './dungeon-key-received';
import {entrySections} from './entry-sections';
import {ProductVersionLink} from './product-updates';
import {AdminMfaBoundary} from './account-mfa';
import {showSecurityCenter,visibleSystemView} from '@/lib/system/security-visibility';
import {preloadRefugeBackdrop,useRefugePreload} from './use-refuge-preload';
const CompanionRefuge=dynamic(()=>import('./companion').then(m=>m.CompanionRefuge),{loading:SectionLoading});
const PenaltyZone=dynamic(()=>import('./penalty-zone').then(m=>m.PenaltyZone),{loading:SectionLoading});
const FirstSteps=dynamic(()=>import('./first-steps').then(m=>m.FirstSteps),{loading:SectionLoading});
const Glossary=dynamic(()=>import('./first-steps').then(m=>m.Glossary),{loading:SectionLoading});
const Training=dynamic(()=>import('./training').then(m=>m.Training),{loading:SectionLoading});
const SubjectForm=dynamic(()=>import('./training').then(m=>m.SubjectForm),{loading:SectionLoading});
const StudyForm=dynamic(()=>import('./training').then(m=>m.StudyForm),{loading:SectionLoading});
const Cycle=dynamic(()=>import('./training').then(m=>m.Cycle),{loading:SectionLoading});
const WeeklyReport=dynamic(()=>import('./weekly-report').then(m=>m.WeeklyReport),{loading:SectionLoading});
const CalendarPage=dynamic(()=>import('./calendar-page').then(m=>m.CalendarPage),{loading:SectionLoading});
const Entries=dynamic(()=>import('./records').then(m=>m.Entries),{loading:SectionLoading});
const EntryForm=dynamic(()=>import('./records').then(m=>m.EntryForm),{loading:SectionLoading});
const Reviews=dynamic(()=>import('./records').then(m=>m.Reviews),{loading:SectionLoading});
const ReviewForm=dynamic(()=>import('./records').then(m=>m.ReviewForm),{loading:SectionLoading});
const Simulations=dynamic(()=>import('./records').then(m=>m.Simulations),{loading:SectionLoading});
const SimulationForm=dynamic(()=>import('./records').then(m=>m.SimulationForm),{loading:SectionLoading});
const Errors=dynamic(()=>import('./records').then(m=>m.Errors),{loading:SectionLoading});
const ErrorForm=dynamic(()=>import('./records').then(m=>m.ErrorForm),{loading:SectionLoading});
const Pillars=dynamic(()=>import('./records').then(m=>m.Pillars),{loading:SectionLoading});
const Shop=dynamic(()=>import('./rewards-settings').then(m=>m.Shop),{loading:SectionLoading});
const ShopPage=dynamic(()=>import('./rewards-settings').then(m=>m.ShopPage),{loading:SectionLoading});
const ProductUpdates=dynamic(()=>import('./product-updates').then(m=>m.ProductUpdates),{loading:SectionLoading});
const Settings=dynamic(()=>import('./rewards-settings').then(m=>m.Settings),{loading:SectionLoading});
const RewardForm=dynamic(()=>import('./rewards-settings').then(m=>m.RewardForm),{loading:SectionLoading});
const Contests=dynamic(()=>import('./contests').then(m=>m.Contests),{loading:SectionLoading});
const GuildReport=dynamic(()=>import('./guild').then(m=>m.GuildReport),{loading:SectionLoading});
const SecurityCenter=dynamic(()=>import('./security-center').then(m=>m.SecurityCenter),{loading:SectionLoading});
const AccountPage=dynamic(()=>import('./account-page').then(m=>m.AccountPage),{loading:SectionLoading});
function SectionLoading(){return <div className="panel panel-padding" role="status">Carregando…</div>;}
const PrivacyPage=dynamic(()=>import('./privacy').then(m=>m.PrivacyPage),{loading:SectionLoading});
const SystemGuide=dynamic(()=>import('./system-guide').then(m=>m.SystemGuide),{loading:SectionLoading});
const navigation=[
 {label:'ACESSO RÁPIDO',items:[{id:'hub',label:'Painel do caçador',icon:LayoutDashboard},{id:'agent',label:'Comando do Sistema',icon:Radio},{id:'today',label:'Missão diária',icon:Crosshair}]},
 {label:'TREINAMENTO',items:[{id:'contests',label:'Portais',icon:Landmark},{id:'knowledge',label:'Conhecimento',icon:BookOpen},{id:'training',label:'Campo de treinamento',icon:Swords},{id:'simulations',label:'Dungeons',icon:Target},{id:'reviews',label:'Revisões',icon:Layers}]},
 {label:'ESTRATÉGIA',items:[{id:'plans',label:'Calendário',icon:CalendarDays},{id:'cycle',label:'Ciclo de estudos',icon:Workflow}]},
 {label:'ASCENSÃO',items:[{id:'companion',label:'Seu refúgio',icon:PawPrint},{id:'metrics',label:'Status do caçador',icon:BarChart3},{id:'pillars',label:'Jornada do caçador',icon:Compass},{id:'skills',label:'Habilidades',icon:Crown},{id:'shop',label:'Loja do Sistema',icon:Gift}]},
 {label:'SISTEMA',items:[{id:'guide',label:'Manual do Sistema',icon:BookOpen},{id:'settings',label:'Configurações',icon:SettingsIcon},{id:'security',label:'Central de segurança',icon:ShieldCheck}]}
];
const sectionTabs:Record<string,{id:string;label:string}[]>={
 simulations:[{id:'simulations',label:'Simulados'},{id:'errors',label:'Caderno de erros'}],
 reviews:[{id:'reviews',label:'Fila de revisões'},{id:'radar',label:'Radar'}],
 plans:[{id:'plans',label:'Agenda'},{id:'routines',label:'Rotinas'}],
 metrics:[{id:'metrics',label:'Métricas'},{id:'weekly',label:'Balanço semanal'},{id:'rank',label:'Rank'}],
 pillars:[{id:'pillars',label:'Quatro pilares'},{id:'philosophy',label:'Vida e filosofia'}],
 guide:[{id:'guide',label:'Como funciona'},{id:'getting-started',label:'Primeiros passos'},{id:'glossary',label:'Glossário'}],
 settings:[{id:'settings',label:'Preferências'},{id:'updates',label:'Novidades'},{id:'privacy',label:'Privacidade e segurança'}]
};
const sectionFor=(id:string)=>Object.entries(sectionTabs).find(([,tabs])=>tabs.some(tab=>tab.id===id))?.[0]??id;
const ids=[...navigation.flatMap(g=>g.items.map(i=>i.id)),...Object.values(sectionTabs).flatMap(tabs=>tabs.map(tab=>tab.id)),'account'];
type Modal={type:'subject';subject?:Subject}|{type:'study'}|{type:'entry';kind:Entry['kind'];entry?:Entry}|{type:'review';kind?:Review['kind'];review?:Review}|{type:'simulation';simulation?:Simulation;keyId?:string}|{type:'error';error?:StudyError}|{type:'reward';reward?:Reward}|null;
export default function SystemApp({seed,storageKey,children,account,onAccess,intent,onResumed,companionEnabled=true}:{companionEnabled?:boolean;onAccess?:(action?:'focus'|'agent')=>void;intent?:VisitorIntent|null;onResumed?:()=>void;account?:CloudAccountProps;seed?:import("@/lib/system/model").State;storageKey?:string;children?:ReactNode}={}){return <SystemProvider seed={seed} storageKey={storageKey} onAccess={onAccess} companionEnabled={companionEnabled}>{account?<CloudSync {...account}>{children}<PersistedSidebar intent={intent} onResumed={onResumed} onAccess={onAccess}/></CloudSync>:<>{children}<PersistedSidebar intent={intent} onResumed={onResumed} onAccess={onAccess}/></>}</SystemProvider>;}
function PersistedSidebar(props:{intent?:VisitorIntent|null;onResumed?:()=>void;onAccess?:(action?:'focus'|'agent')=>void}){const {state,update,visitor}=useSystem();const [guestOpen,setGuestOpen]=useState(true);return <SidebarProvider open={visitor?guestOpen:state.preferences.sidebarVisible??true} onOpenChange={v=>{if(visitor)setGuestOpen(v);else update(s=>{s.preferences.sidebarVisible=v;});}} style={{'--sidebar-width':'16.25rem'} as React.CSSProperties}><SystemShell {...props}/></SidebarProvider>;}
function SideNav({view,navigate}:{view:string;navigate:(v:string)=>void}){
 const {state,companionEnabled}=useSystem();const account=useAccount();const {setOpenMobile}=useSidebar();const t=stats(state),penalty=penaltyActive(state);
 return <Sidebar className="system-sidebar"><SidebarHeader className="brand-area"><button onClick={()=>navigate('hub')} className="brand" aria-label="The System, painel do caçador"><div className="brand-symbol"><Hexagon size={31} strokeWidth={1.4}/><Zap size={13}/></div><span>the system<span className="brand-version">PERSONAL EVOLUTION OS</span></span></button><button className="mobile-sidebar-close icon-button" aria-label="Fechar menu" onClick={()=>setOpenMobile(false)}><PanelLeftClose size={20}/></button></SidebarHeader>
 <SidebarContent className="sidebar-scroll"><div className="player-section"><div className="player-profile"><HunterEmblem/><div><strong>{state.profile.name}</strong><span className="small muted">the system</span></div><span className="rank-badge">{t.rank}</span></div><button className={`hp-shortcut ${penalty?'active':''}`} onClick={()=>navigate('penalty')} aria-label={`HP ${state.profile.hp} de 100. ${penalty?'Entrar na Zona de Penalidade':'Conhecer a Zona de Penalidade'}`}><span><Heart size={16}/>HP <strong>{state.profile.hp}/100</strong></span><span>{penalty?'Zona ativa':'Ver Zona'}<ShieldAlert size={14}/></span></button><Bar value={state.profile.hp} label="HP e limite da Zona de Penalidade" className="sidebar-hp-meter"/></div>
 <nav aria-label="Navegação principal">{navigation.map(group=><div className="nav-group" key={group.label}><p className="nav-label">{group.label}</p><SidebarMenu>{group.items.filter(item=>(companionEnabled||item.id!=='companion')&&(item.id!=='security'||showSecurityCenter(account?.admin))).map(item=><SidebarMenuItem key={item.id}><SidebarMenuButton isActive={sectionFor(view)===item.id} onClick={()=>navigate(item.id)} aria-current={sectionFor(view)===item.id?'page':undefined} className="nav-button"><item.icon size={17}/><span><Term text={item.label}/></span>{sectionFor(view)===item.id&&<span className="nav-active-mark"/>}</SidebarMenuButton></SidebarMenuItem>)}</SidebarMenu></div>)}</nav></SidebarContent><SidebarFooter className="product-version-footer"><ProductVersionLink onOpen={()=>navigate('updates')}/></SidebarFooter></Sidebar>;
}
function MobileNav({view,navigate}:{view:string;navigate:(v:string)=>void}){
 const {setOpenMobile}=useSidebar();const quick=[{id:'hub',label:'Painel',icon:LayoutDashboard},{id:'agent',label:'Comando',icon:Radio},{id:'today',label:'Missão',icon:Crosshair},{id:'reviews',label:'Revisões',icon:Layers}];
 return <nav className="mobile-quick-nav" aria-label="Acesso rápido">{quick.map(item=><button type="button" key={item.id} className={sectionFor(view)===item.id?'active':''} aria-current={sectionFor(view)===item.id?'page':undefined} onClick={()=>navigate(item.id)}><item.icon size={20}/><span>{item.label}</span></button>)}<button type="button" onClick={()=>setOpenMobile(true)} aria-label="Abrir menu completo"><Menu size={20}/><span>Mais</span></button></nav>;
}
function SystemShell({intent,onResumed,onAccess}:{intent?:VisitorIntent|null;onResumed?:()=>void;onAccess?:(action?:'focus'|'agent')=>void}){const resumed=useRef(false);const account=useAccount();const {state,ready,storageError,update,visitor,requestAccess,keyNotice,dismissKeyNotice,companionEnabled}=useSystem();const {setOpenMobile}=useSidebar();const penaltyAnnounced=useRef(false);const [penaltyOpen,setPenaltyOpen]=useState(false);const [cycleChoice,setCycleChoice]=useState<Recommendation|null>(null);const [portalOffer,setPortalOffer]=useState<Recommendation|{kind:'free'}|null>(null);const [receipt,setReceipt]=useState<SessionReceipt|null>(null);const securityVisible=showSecurityCenter(account?.admin);const [requestedView,setView]=useState('hub'),[modal,setModal]=useState<Modal>(null),[shop,setShop]=useState(false),[focus,setFocus]=useState(false);const [noticesOpen,setNoticesOpen]=useState(false),[analysisId,setAnalysisId]=useState<string|null>(null),[requestedKeyId,setRequestedKeyId]=useState<string|null>(null);const [confirmation,setConfirmation]=useState<{title:string;description:string;action:()=>void}|null>(null);
const view=visibleSystemView(requestedView,securityVisible);
useRefugePreload(ready&&companionEnabled&&view!=='companion'&&!state.activeFocus&&!state.activeDungeon);
useEffect(()=>{const change=()=>{const raw=window.location.hash.slice(1),requested=raw==='portals'?'reviews':raw,id=visibleSystemView(ids.includes(requested)?requested:'hub',securityVisible);if(id==='companion'&&companionEnabled)preloadRefugeBackdrop();if(raw==='portals'||(requested==='security'&&!securityVisible))window.history.replaceState(null,'',`#${id}`);setView(id);};change();window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change);},[companionEnabled,securityVisible]);
const navigate=(target:string)=>{if(target==='penalty'){setPenaltyOpen(true);setOpenMobile(false);return;}const id=visibleSystemView(target==='portals'?'reviews':target,securityVisible);if(visitor&&id==='account'){requestAccess();return;}if(id==='companion'&&companionEnabled)preloadRefugeBackdrop();setView(id);window.location.hash=id;setOpenMobile(false);window.scrollTo({top:0,behavior:state.preferences.reducedMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};const editSubject=(subject?:Subject)=>visitor?requestAccess():setModal({type:'subject',subject});const editEntry=(kind:Entry['kind'],entry?:Entry)=>visitor?requestAccess():setModal({type:'entry',kind,entry});const editReview=(kind?:Review['kind'],review?:Review)=>visitor?requestAccess():setModal({type:'review',kind,review});const editReward=(reward?:Reward)=>visitor?requestAccess():setModal({type:'reward',reward});const confirm=(title:string,description:string,action:()=>void)=>visitor?requestAccess():setConfirmation({title,description,action});const close=()=>setModal(null);const removeEntry=(id:string)=>confirm('Excluir registro?','Este registro será removido. Seus estudos e métricas não serão alterados.',()=>update(s=>{s.entries=s.entries.filter(e=>e.id!==id);},'Registro excluído.'));
const begin=(item?:Recommendation,mode?:'summary')=>{if(visitor){onAccess?.(item?'agent':'focus');return;}if(state.activeDungeon){navigate('simulations');return;}if(state.activeFocus){setFocus(true);return;}if(mode==='summary'&&item){if(update(s=>openStudiedSummary(s,item)))setFocus(true);return;}if(item?.kind==='cycle'){setCycleChoice(item);return;}setPortalOffer(item??{kind:'free'});};
const beginInRefuge=(item:Recommendation)=>{if(visitor||state.activeDungeon){begin(item);return;}if(state.activeFocus){setFocus(true);return;}if(update(s=>startFocus(s,item)))setFocus(true);};
const enterPortal=()=>{if(!portalOffer)return;const item=portalOffer.kind==='free'?undefined:portalOffer;if(update(s=>startFocus(s,item))){setPortalOffer(null);setFocus(true);}};
useEffect(()=>{if(ready&&state.activeFocus?.recovered)setFocus(true);},[ready,state.activeFocus?.id]);
useEffect(()=>{if(!ready||visitor||!penaltyActive(state)||penaltyAnnounced.current)return;penaltyAnnounced.current=true;setFocus(false);setPenaltyOpen(true);},[ready,visitor,state.profile.hp,state.penaltyRun?.status]);
useEffect(()=>{if(!ready||visitor||resumed.current)return;if(shouldOpenFirstSteps(state)){resumed.current=true;if(update(s=>{s.preferences.onboardingSeen=true;})){navigate('getting-started');onResumed?.();}return;}if(!intent)return;resumed.current=true;navigate(ids.includes(intent.view)||intent.view==='portals'?intent.view:'hub');if(intent.action==='focus')begin();else if(intent.action==='agent'){const next=themeRecommendations(state)[0];if(next||state.activeFocus)begin(next);else navigate('contests');}onResumed?.();},[ready,visitor,intent]);
useEffect(()=>{if(ready)document.getElementById('main-content')?.focus({preventScroll:true});},[view]);
const immersiveRefuge=ready&&companionEnabled&&view==='companion';
const sessionResult=<SessionSavedDialog embedded={immersiveRefuge} receipt={receipt} onClose={()=>setReceipt(null)} onPenalty={()=>{setReceipt(null);navigate('penalty');}} onCycle={()=>{setReceipt(null);navigate('cycle');}} onReviews={()=>{setReceipt(null);navigate('reviews');}}/>;
const q=daily(state);let content:ReactNode;const kindMap:Record<string,Entry['kind']>={today:'task',routines:'routine',knowledge:'knowledge',philosophy:'philosophy',plans:'plan',weekly:'weekly',rank:'checklist'};
if(view==='hub')content=<Dashboard navigate={navigate} newSubject={()=>editSubject()} study={()=>visitor?requestAccess():setModal({type:'study'})} shop={()=>setShop(true)} start={begin}/>;
else if(view==='companion'&&companionEnabled)content=<CompanionRefuge start={beginInRefuge} navigate={navigate} focusContent={focus&&state.activeFocus?<PortalFocus inRefuge open={focus} setOpen={setFocus} onSaved={setReceipt}/>:undefined} savedContent={receipt?sessionResult:undefined}/>;
else if(view==='updates')content=<ProductUpdates/>;
else if(view==='plans')content=<CalendarPage edit={editEntry} remove={removeEntry} start={begin}/>;
else if(view==='weekly')content=<WeeklyReport><Entries kind="weekly" edit={editEntry} remove={removeEntry} embedded/></WeeklyReport>;
else if(kindMap[view])content=<>{view==='today'&&<DailyMission/>}<Entries key={kindMap[view]} kind={kindMap[view]} edit={editEntry} remove={removeEntry}/>{view==='knowledge'&&<section className="panel knowledge-runes"><CardTitleLocal/><p className="muted">Transforme um conceito em pergunta e pratique a recuperação ativa.</p><button className="btn secondary" onClick={()=>editReview('flashcard')}><Plus size={16}/>Criar flashcard</button></section>}</>;
else if(view==='agent')content=<AgentQueue start={begin} navigate={navigate}/>;
else if(view==='contests')content=<Contests start={begin} confirm={confirm}/>;
else if(view==='radar')content=<RadarPage start={begin} navigate={navigate}/>;
else if(view==='training')content=<Training edit={editSubject} confirm={confirm}/>;
else if(view==='penalty')content=<PenaltyZone navigate={navigate} openFocus={()=>setFocus(true)}/>;
else if(view==='cycle')content=<Cycle start={begin}/>;
else if(view==='pillars')content=<Pillars/>;
else if(view==='reviews')content=<Reviews key={view} edit={editReview} start={begin} confirm={confirm}/>;
else if(view==='simulations')content=<Simulations onAnalyze={setAnalysisId} requestedKeyId={requestedKeyId} onRequestHandled={()=>setRequestedKeyId(null)} add={()=>visitor?requestAccess():setModal({type:'simulation'})} edit={simulation=>visitor?requestAccess():setModal({type:'simulation',simulation})} confirm={confirm}/>;
else if(view==='errors')content=<Errors add={()=>visitor?requestAccess():setModal({type:'error'})} edit={error=>visitor?requestAccess():setModal({type:'error',error})} confirm={confirm}/>;
else if(view==='metrics')content=<GuildReport confirm={confirm}/>;
else if(view==='skills')content=<><PageHeading eyebrow="SHADOW MONARCH" title="Skills e conquistas" description="Cada conquista é desbloqueada pelo que você realmente faz."/><Evolution full/></>;
else if(view==='privacy')content=<PrivacyPage/>;
else if(view==='guide')content=<SystemGuide/>;
else if(view==='getting-started')content=<FirstSteps/>;
else if(view==='glossary')content=<Glossary/>;
else if(view==='security')content=<AdminMfaBoundary><SecurityCenter/></AdminMfaBoundary>;
else if(view==='account')content=visitor?<VisitorAccount/>:<AccountPage/>;
else if(view==='shop')content=<ShopPage open={()=>setShop(true)} edit={editReward} confirm={confirm}/>;
else content=visitor?<VisitorAccount/>:<Settings confirm={confirm} onOpenVersions={()=>navigate('updates')}/>;
const tabs=sectionTabs[sectionFor(view)];
if(tabs)content=<><nav className="section-tabs" aria-label={`Seções de ${navigation.flatMap(group=>group.items).find(item=>item.id===sectionFor(view))?.label??'esta área'}`}><div>{tabs.map(tab=><button type="button" key={tab.id} className={view===tab.id?'active':''} aria-current={view===tab.id?'page':undefined} onClick={()=>navigate(tab.id)}>{tab.label}</button>)}</div></nav>{content}</>;
let modalTitle='',modalDescription='',modalBody:ReactNode=null;
if(modal?.type==='subject'){modalTitle=modal.subject?'Editar matéria':'Nova matéria';modalDescription='Questões, acertos e revisões alimentam sua evolução.';modalBody=<SubjectForm subject={modal.subject} onDone={close}/>;}
if(modal?.type==='study'){modalTitle='Registrar estudo';modalDescription='Um registro real fortalece sua consistência.';modalBody=<StudyForm onDone={close}/>;}
if(modal?.type==='entry'){modalTitle=`${modal.entry?'Editar':'Adicionar'} ${entrySections[modal.kind].singular}`;modalDescription='Organize o próximo passo com clareza.';modalBody=<EntryForm kind={modal.kind} entry={modal.entry} onDone={close}/>;}
if(modal?.type==='review'){modalTitle=modal.review?'Editar revisão':'Nova revisão';modalDescription='Portais, runas e recall mantêm o conhecimento vivo.';modalBody=<ReviewForm kind={modal.kind} review={modal.review} onDone={close}/>;}
if(modal?.type==='simulation'){modalTitle=modal.keyId?'Abrir Dungeon':modal.simulation?'Corrigir simulado':'Registrar simulado';modalDescription=modal.keyId?'Faça as questões com seu material e registre o resultado quando terminar.':'Adicione o resultado de uma prova ou bloco cronometrado realizado.';modalBody=<SimulationForm key={modal.keyId??modal.simulation?.id??'new'} onDone={close} simulation={modal.simulation} keyId={modal.keyId}/>;}
if(modal?.type==='error'){modalTitle='Novo erro para revisar';modalDescription='Capture a dificuldade e o aprendizado.';modalBody=<ErrorForm onDone={close} error={modal.error}/>;}
if(modal?.type==='reward'){modalTitle=modal.reward?'Editar recompensa':'Nova recompensa';modalDescription='Escolha algo que faça seu esforço valer a pena.';modalBody=<RewardForm reward={modal.reward} onDone={close}/>;}
return <><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById("main-content")?.focus();}}>Pular para o conteúdo</a>{!immersiveRefuge&&<><SideNav view={view} navigate={navigate}/><MobileNav view={view} navigate={navigate}/></>}<div className={`main-shell ${immersiveRefuge?'is-refuge-immersive':''}`} >{!immersiveRefuge&&<><SystemTopbar openNotices={()=>setNoticesOpen(true)} navigate={navigate} openFocus={()=>begin()}/><>{account?.problem&&view!=='account'&&<button className="account-sync-notice" onClick={()=>navigate('account')}>{account.status} · Ver minha conta</button>}</><>{visitor&&<div className="visitor-banner"><span><strong>Prévia do Sistema</strong><span>Dados fictícios. Explore à vontade; sua jornada começa ao entrar.</span></span><button className="btn secondary" onClick={requestAccess}>Começar minha jornada</button></div>}</><HunterHUD navigate={navigate} openShop={()=>setShop(true)}/></>}{storageError&&<div className="storage-error" role="alert">{storageError}<button className="text-link" onClick={()=>navigate('settings')}>Abrir configurações</button></div>}<main id="main-content" tabIndex={-1} className={`main-content ${immersiveRefuge?'refuge-main-content':''}`}>{ready&&!visitor&&view==='hub'&&canResumeFirstSteps(state)&&<section className="panel settings-panel"><h2>Seu primeiro passo no Sistema</h2><p className="muted">Defina seu objetivo e prepare seu primeiro estudo. Se já começou a orientação, continue da etapa em que parou.</p><div className="button-row"><button className="btn primary" onClick={()=>navigate('getting-started')}>Abrir Primeiros passos</button><button className="text-link" onClick={()=>update(s=>{s.preferences.onboardingDismissed=true;})}>Agora não</button></div></section>}{!ready?<div aria-label="Carregando seus registros" className="loading-layout"><Skeleton className="h-16 w-60"/><Skeleton className="h-96 w-full"/></div>:content}</main></div><Dialog open={modal!==null} onOpenChange={v=>{if(!v)close();}}><DialogContent className={modal?.type==='subject'?'system-modal wide':'system-modal'}><DialogHeader><DialogTitle>{modalTitle}</DialogTitle><DialogDescription>{modalDescription}</DialogDescription></DialogHeader>{modalBody}</DialogContent></Dialog>{shop&&<Shop open={shop} onOpenChange={setShop} edit={editReward} confirm={confirm}/>}<>{cycleChoice&&<CycleTopicDialog item={cycleChoice} onClose={()=>setCycleChoice(null)} onStart={item=>{setCycleChoice(null);setPortalOffer(item);}}/>}</><PortalBrief item={portalOffer?.kind==='free'?null:portalOffer} free={portalOffer?.kind==='free'} onClose={()=>setPortalOffer(null)} onEnter={enterPortal}/><Dialog open={penaltyOpen} onOpenChange={setPenaltyOpen}><DialogContent className="immersive-penalty" tabIndex={-1} onOpenAutoFocus={e=>{e.preventDefault();document.querySelector<HTMLElement>('.immersive-penalty')?.focus({preventScroll:true});}} showCloseButton={false} onCloseAutoFocus={e=>{e.preventDefault();document.getElementById('main-content')?.focus({preventScroll:true});}}><DialogHeader className="sr-only"><DialogTitle>Zona de Penalidade</DialogTitle><DialogDescription>Escolha uma rota de recuperação ou acompanhe seu progresso. Você pode fechar esta tela e continuar usando o sistema.</DialogDescription></DialogHeader><div className="penalty-fullscreen-toolbar"><span className="eyebrow">THE SYSTEM · ZONA DE PENALIDADE</span><button className="icon-button" aria-label="Fechar Zona de Penalidade" title="Fechar" onClick={()=>setPenaltyOpen(false)}><X size={22}/></button></div><PenaltyZone navigate={target=>{setPenaltyOpen(false);navigate(target);}} openFocus={()=>{setPenaltyOpen(false);setFocus(true);}}/></DialogContent></Dialog>{!immersiveRefuge&&<PortalFocus open={focus} setOpen={setFocus} onSaved={setReceipt}/>}<NotificationCenter open={noticesOpen} onClose={()=>setNoticesOpen(false)} onAction={notice=>{setNoticesOpen(false);if(notice.target==='focus'){begin();return;}if(notice.target==='analysis'){setAnalysisId(notice.reference??null);return;}if(notice.target==='simulations')setRequestedKeyId(notice.reference??null);navigate(notice.target);}}/><DungeonAnalysisDialog id={analysisId} onClose={()=>setAnalysisId(null)} navigate={navigate}/><DungeonKeyReceived dungeonKey={state.dungeonKeys.find(k=>k.id===keyNotice&&k.status==='available')??null} received onClose={dismissKeyNotice} onView={()=>{dismissKeyNotice();navigate('simulations');}}/>{!immersiveRefuge&&sessionResult}<AlertDialog open={confirmation!==null} onOpenChange={v=>{if(!v)setConfirmation(null);}}><AlertDialogContent className="system-modal"><AlertDialogHeader><AlertDialogTitle>{confirmation?.title}</AlertDialogTitle><AlertDialogDescription>{confirmation?.description}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={()=>{confirmation?.action();setConfirmation(null);}}>Confirmar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog><Toaster position="bottom-right" theme="dark" richColors closeButton/></>;}
function CardTitleLocal(){return <h2 className="title-with-icon"><Layers size={19}/>Runas · flashcards</h2>;}

function VisitorAccount(){const {requestAccess}=useSystem();return <><PageHeading eyebrow="SUA JORNADA" title="Um Sistema do seu jeito" description="Crie seus conteúdos e acompanhe sua evolução com uma conta pessoal."/><section className="panel settings-panel"><h2>Seu perfil, suas escolhas</h2><p className="muted">Emblemas por nível e conquistas, aparência personalizada, backups e progresso sincronizado entre dispositivos.</p><button className="btn primary" onClick={requestAccess}>Entrar para personalizar</button><p className="muted small">O acesso é por convite. Novas contas começam sem conteúdos pré-carregados.</p></section></>;}
