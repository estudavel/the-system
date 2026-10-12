'use client';
import {useState} from 'react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Picker} from './common';
import {useSystem} from '@/lib/system/store';
import {cycleTopics,cycleBinding} from '@/lib/system/cycle-planner';
import type {Recommendation} from '@/lib/system/engine';
import {studyGoalMinutes} from '@/lib/system/study-time';
export function CycleTopicDialog({item,onClose,onStart}:{item:Recommendation;onClose:()=>void;onStart:(item:Recommendation)=>void}){
 const {state}=useSystem();const [choice,setChoice]=useState<string|null>(null);const block=state.cycleBlocks.find(b=>b.id===item.blockId),topics=cycleTopics(state,item.blockId??'');const selected=choice??topics[0]?.courseId??'general',topic=topics.find(t=>t.courseId===selected);const available=!!block&&!block.done&&cycleBinding(state,block).available;
 const goal=studyGoalMinutes(item.goalMinutes??block?.durationMinutes,60);
 return <Dialog open onOpenChange={v=>{if(!v)onClose();}}><DialogContent className="system-modal cycle-topic-dialog"><DialogHeader><DialogTitle>O que estudar neste bloco?</DialogTitle><DialogDescription>{block?cycleBinding(state,block).title:item.title} · {goal} min nesta sessão</DialogDescription></DialogHeader>{!available?<p role="alert">Este bloco mudou ou deixou de estar disponível. Feche e confira o ciclo.</p>:<><Picker label="Tema desta sessão" value={selected} onChange={setChoice} options={[...topics.map((t,i)=>({value:t.courseId!,label:`${t.title}${i===0?' · Sugerido':''}`})),{value:'general',label:'Estudo geral da disciplina'}]}/>{topic?<div className="study-guidance"><strong>{topic.courseId===topics[0]?.courseId?'Por que este tema?':'Dados do tema escolhido'}</strong><p>{topic.reason}</p><p className="small muted">A sugestão combina os critérios cadastrados, desempenho, pendências e tempo sem estudar. Você pode escolher outro tema.</p></div>:<p className="muted">O tempo será registrado no bloco, sem atribuir estudo a um tema específico.</p>}<button className="btn primary" disabled={selected!=='general'&&!topic} onClick={()=>{if(!block)return;onStart({...item,title:topic?.title??cycleBinding(state,block).title,subtitle:`${cycleBinding(state,block).title} · Bloco ${block.number}`,courseId:topic?.courseId??null,subjectId:topic?.subjectId??null,goalMinutes:goal,objective:item.goalMinutes?`Avance em ${topic?.title??cycleBinding(state,block).title} por ${goal} minutos.`:item.objective,reason:topic?.reason??item.reason});}}>Iniciar bloco</button></>}</DialogContent></Dialog>;
}
