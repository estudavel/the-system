'use client';
import {useEffect,useRef,useState,type ReactNode,type PointerEvent} from 'react';
import {KeyRound,LockKeyhole,Orbit} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {DungeonKey} from '@/lib/system/model';
import {insidePortal} from '@/lib/system/dungeon';

export function DungeonKeyOpening({dungeonKey,onCancel,skipAnimation=false,resuming=false,children}:{dungeonKey:DungeonKey|null;onCancel:()=>void;skipAnimation?:boolean;resuming?:boolean;children:ReactNode}){
 const [unsealing,setUnsealing]=useState(false),[entered,setEntered]=useState(false),[offset,setOffset]=useState({x:0,y:0}),[dragging,setDragging]=useState(false);
 const portal=useRef<HTMLSpanElement>(null),drag=useRef<{pointer:number;x:number;y:number}|null>(null),suppressClick=useRef(false);
 useEffect(()=>{if(!unsealing)return;const timer=setTimeout(()=>setEntered(true),skipAnimation?0:750);return()=>clearTimeout(timer);},[unsealing,skipAnimation]);
 const formVisible=resuming||entered;
 const insert=()=>{setDragging(false);drag.current=null;setOffset({x:0,y:0});setUnsealing(true);if(skipAnimation||typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)setEntered(true);};
 const release=(event:PointerEvent<HTMLButtonElement>)=>{
  if(!drag.current||drag.current.pointer!==event.pointerId)return;
  const rect=portal.current?.getBoundingClientRect();suppressClick.current=true;drag.current=null;setDragging(false);setOffset({x:0,y:0});
  if(rect&&insidePortal(event.clientX,event.clientY,rect))insert();
 };
 return <Dialog open={!!dungeonKey} onOpenChange={open=>{if(!open)onCancel();}}><DialogContent className={`system-modal system-window dungeon-opening ${formVisible?'dungeon-opening-form':''}`}>
  <DialogHeader><span className="system-window-label"><Orbit size={16} aria-hidden="true"/> THE SYSTEM ／ DUNGEON</span><DialogTitle>{formVisible?`Dungeon · Rank ${dungeonKey?.rank}`:'Portal detectado'}</DialogTitle><DialogDescription>{formVisible?'Prepare seu material, resolva o desafio e salve o resultado para usar a chave.':'Arraste a chave até a fechadura com o mouse ou o dedo. Você também pode usar o botão Inserir chave.'}</DialogDescription></DialogHeader>
  {formVisible?children:<>
   <div className={`dungeon-opening-stage dungeon-drag-stage ${unsealing?'is-unsealing':''}`}>
    <span className="dungeon-opening-halo" aria-hidden="true"/><span className="dungeon-opening-ring outer" aria-hidden="true"/><span className="dungeon-opening-ring inner" aria-hidden="true"/>
    <span ref={portal} className="dungeon-opening-lock" aria-label="Fechadura do portal"><LockKeyhole size={27} aria-hidden="true"/></span>
    <button type="button" disabled={unsealing} className={`dungeon-opening-key dungeon-draggable-key ${dragging?'is-dragging':''}`} style={{transform:`translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`}} aria-label="Inserir chave no portal; também pode arrastar" onClick={event=>{if(suppressClick.current&&event.detail!==0){suppressClick.current=false;return;}insert();}}
     onPointerDown={event=>{if(unsealing||!event.isPrimary||event.button!==0)return;event.preventDefault();suppressClick.current=false;event.currentTarget.setPointerCapture(event.pointerId);drag.current={pointer:event.pointerId,x:event.clientX,y:event.clientY};setDragging(true);}}
     onPointerMove={event=>{const d=drag.current;if(d?.pointer===event.pointerId)setOffset({x:event.clientX-d.x,y:event.clientY-d.y});}}
     onPointerUp={release}
     onPointerCancel={()=>{drag.current=null;setDragging(false);setOffset({x:0,y:0});}}><KeyRound size={38} aria-hidden="true"/></button>
    <span className="dungeon-opening-seal left" aria-hidden="true"/><span className="dungeon-opening-seal right" aria-hidden="true"/>
   </div>
   <p className="dungeon-opening-status" role="status">{unsealing?'Selo aberto. Entrando na Dungeon…':dragging?'Leve a chave até a fechadura':'O portal aguarda sua chave.'}</p>
   <div className="button-row dungeon-opening-actions"><button type="button" className="btn secondary" onClick={onCancel}>Guardar chave</button><button type="button" className="btn primary" disabled={unsealing} onClick={insert}>Inserir chave</button></div>
   <p className="small muted">A chave continua no inventário até o resultado ser salvo.</p>
  </>}
 </DialogContent></Dialog>;
}
