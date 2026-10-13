'use client';
import {useId,useState,type ComponentType} from 'react';
import {Sparkles,ArrowRight,MessageCircle} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {useSystem} from '@/lib/system/store';
import {acknowledgeLumosBeta,shouldIntroduceLumos} from '@/lib/system/companion-beta';

type Preview=ComponentType<{quiet?:boolean;label?:string;themeKey?:string}>;

function BetaDescription(){
 return <><p>Lumos acompanha sua jornada. Vocês podem estudar juntos, construir memórias e descobrir novidades no refúgio conforme você registra seus estudos.</p><p className="lumos-beta-explanation"><strong>Ela está em beta:</strong> ainda estamos refinando suas animações, os sons do refúgio e algumas interações.</p></>;
}

export function CompanionWelcome({Preview,onMeet}:{Preview:Preview;onMeet:()=>void}){
 const {state,ready,visitor,companionEnabled,update}=useSystem();
 const heading=useId();
 if(!ready||visitor||!companionEnabled||!shouldIntroduceLumos(state))return null;
 const acknowledge=()=>update(acknowledgeLumosBeta);
 return <aside className="panel lumos-welcome" aria-labelledby={heading}>
  <div className="lumos-welcome-preview" aria-hidden="true"><Preview quiet label="Lumos" themeKey={`${state.preferences.primary}:${state.preferences.secondary}`}/></div>
  <div className="lumos-welcome-copy"><span className="eyebrow"><Sparkles size={14} aria-hidden="true"/>SUA COMPANHEIRA DE ESTUDOS · BETA</span><h2 id={heading}>Conheça a Lumos</h2><BetaDescription/><p className="lumos-welcome-later">Você pode conhecê-la agora ou visitar seu refúgio depois, pelo menu.</p><div className="button-row"><button type="button" className="btn primary" onClick={()=>{if(acknowledge())onMeet();}}>Conhecer a Lumos<ArrowRight size={16} aria-hidden="true"/></button><button type="button" className="btn secondary" onClick={acknowledge}>Agora não</button></div></div>
 </aside>;
}

export function CompanionBetaBadge(){
 const {state,visitor,companionEnabled,update}=useSystem();
 const [open,setOpen]=useState(false);
 const feedback=useId();
 if(!companionEnabled)return null;
 const acknowledge=()=>visitor||state.preferences.lumosBetaSeen||update(acknowledgeLumosBeta);
 const change=(next:boolean)=>{if(!next&&!acknowledge())return;setOpen(next);};
 return <><button type="button" className="lumos-beta-badge" aria-label="Sobre a Lumos em beta" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><Sparkles size={13} aria-hidden="true"/>BETA</button><Dialog open={open} onOpenChange={change}><DialogContent className="system-modal lumos-beta-dialog"><DialogHeader><DialogTitle>Lumos · Beta</DialogTitle><DialogDescription>Sua companheira de estudos, em evolução.</DialogDescription></DialogHeader><div className="lumos-beta-copy"><BetaDescription/><section className="lumos-beta-feedback" aria-labelledby={feedback}><h3 id={feedback}><MessageCircle size={17} aria-hidden="true"/>Encontrou algo estranho?</h3><p>Fale com a Sammy no Discord. Conte o que aconteceu e em qual aparelho ou navegador você estava. Um print pode ajudar a explicar.</p></section></div><div className="button-row"><a className="btn primary" href="#companion" onClick={event=>{if(!acknowledge()){event.preventDefault();return;}setOpen(false);}}>Visitar refúgio<ArrowRight size={16} aria-hidden="true"/></a><button type="button" className="btn secondary" onClick={()=>change(false)}>Entendi</button></div></DialogContent></Dialog></>;
}
