'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {KeyRound,LockKeyhole,Orbit} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {DungeonKey} from '@/lib/system/model';

export function DungeonKeyOpening({dungeonKey,onCancel,skipAnimation=false,children}:{dungeonKey:DungeonKey|null;onCancel:()=>void;skipAnimation?:boolean;children:ReactNode}){
 const [unsealing,setUnsealing]=useState(false);
 const [entered,setEntered]=useState(false);
 useEffect(()=>{
  if(!dungeonKey)return;
  setUnsealing(false);
  setEntered(false);
  if(skipAnimation)return;
  const reveal=setTimeout(()=>setUnsealing(true),780);
  const finish=setTimeout(()=>setEntered(true),1660);
  return ()=>{clearTimeout(reveal);clearTimeout(finish);};
 },[dungeonKey?.id,skipAnimation]);
 const formVisible=skipAnimation||entered;
 return <Dialog open={!!dungeonKey} onOpenChange={open=>{if(!open)onCancel();}}><DialogContent className={`system-modal system-window dungeon-opening ${formVisible?'dungeon-opening-form':''}`} showCloseButton>
  {formVisible?<><DialogHeader><span className="system-window-label"><Orbit size={16} aria-hidden="true"/> THE SYSTEM <span>／ DUNGEON ABERTA</span></span><DialogTitle>Dungeon aberta · Rank {dungeonKey?.rank}</DialogTitle><DialogDescription>Registre o resultado do desafio para concluir a Dungeon. A chave será usada ao salvar.</DialogDescription></DialogHeader>{children}</>:<>
  <DialogHeader><span className="system-window-label"><Orbit size={16} aria-hidden="true"/> THE SYSTEM <span>／ CHAVE DE DUNGEON</span></span><DialogTitle>Portal detectado</DialogTitle><DialogDescription>{dungeonKey?.title} · Rank {dungeonKey?.rank}. Sua chave está sendo inserida.</DialogDescription></DialogHeader>
  <div className={`dungeon-opening-stage ${unsealing?'is-unsealing':''}`} aria-hidden="true"><span className="dungeon-opening-halo"/><span className="dungeon-opening-ring outer"/><span className="dungeon-opening-ring inner"/><span className="dungeon-opening-lock"><LockKeyhole size={27}/></span><span className="dungeon-opening-key"><KeyRound size={44}/></span><span className="dungeon-opening-seal left"/><span className="dungeon-opening-seal right"/></div>
  <p className="dungeon-opening-status" role="status" aria-live="polite">{unsealing?'Selo aberto. Entrando na Dungeon…':'Inserindo chave no portal…'}</p>
  <div className="button-row dungeon-opening-actions"><button type="button" className="btn secondary" onClick={onCancel}>Cancelar</button><button type="button" className="btn ghost" onClick={()=>setEntered(true)}>Pular animação</button></div>
  <p className="small muted">A chave continua no inventário até o resultado do simulado ser salvo.</p>
  </>}
 </DialogContent></Dialog>;
}
