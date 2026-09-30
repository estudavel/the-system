'use client';
import {KeyRound,Orbit} from 'lucide-react';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {DungeonKey} from '@/lib/system/model';

export function DungeonKeyReceived({dungeonKey,onClose,onView,received=false}:{dungeonKey:DungeonKey|null;onClose:()=>void;onView?:()=>void;received?:boolean}){
 return <Dialog open={!!dungeonKey} onOpenChange={open=>{if(!open)onClose();}}><DialogContent className="system-modal system-window dungeon-reveal">
  <DialogHeader><span className="system-window-label"><Orbit size={16} aria-hidden="true"/> THE SYSTEM <span>／ {received?'RECOMPENSA REVELADA':'CHAVE DE DUNGEON'}</span></span><DialogTitle>{received?'Você recebeu uma chave.':'Como usar sua chave'}</DialogTitle><DialogDescription>{received?'O artefato respondeu à sua evolução. Um novo desafio foi revelado.':'Sua chave abre um desafio de questões ligado ao seu objetivo de estudo.'}</DialogDescription></DialogHeader>
  <div className="dungeon-reveal-art" aria-hidden="true"><span className="dungeon-artifact-ring"/><span className="dungeon-artifact-ring inner"/><KeyRound size={64} strokeWidth={1.2}/></div>
  {received&&<div className="session-result-rewards"><span>+100 XP de missão</span><span>HP restaurado para 100</span></div>}
  <div className="dungeon-reveal-details"><span className="tag cyan">RANK {dungeonKey?.rank}</span><h3>{dungeonKey?.title}</h3><p className="muted">Pelo menos {dungeonKey?.targetQuestions} questões · cerca de {dungeonKey?.targetMinutes} min como referência.</p></div>
  <ol className="dungeon-key-instructions"><li><strong>Encontre a chave em Dungeons.</strong><span>Ela fica no inventário do objetivo e não tem prazo para usar.</span></li><li><strong>Insira a chave e prepare seu desafio.</strong><span>Arraste a chave para o portal ou use o botão. Separe as questões no seu material e inicie o combate com cronômetro. Você pode pausar e retomar.</span></li><li><strong>Salve o resultado para concluir.</strong><span>Encerre o combate e informe questões, acertos e tempo. A chave só é consumida ao salvar; fechar a janela pausa a tentativa e preserva a chave.</span></li></ol>
  <div className="button-row dungeon-reveal-actions">{onView&&<button type="button" className="btn primary" onClick={onView}>Ver minha chave</button>}<button type="button" className={onView?'btn secondary':'btn primary'} onClick={onClose}>{onView?'Guardar para depois':'Entendi'}</button></div>
 </DialogContent></Dialog>;
}

export function SealedDungeonArtifact(){
 return <div className="dungeon-mystery"><div className="dungeon-mystery-art" aria-hidden="true"><span className="dungeon-artifact-ring"/><span className="dungeon-artifact-ring inner"/><span className="dungeon-mystery-glyph">?</span></div><div className="dungeon-mystery-copy"><span className="eyebrow">SINAL NÃO IDENTIFICADO</span><h3>Algo aguarda além do portal.</h3><p>Um artefato permanece selado. O Sistema observa sua jornada. Continue estudando e resgatando suas missões.</p><dl className="dungeon-mystery-data"><div><dt>Identidade</dt><dd>???</dd></div><div><dt>Rank</dt><dd>???</dd></div><div><dt>Conteúdo</dt><dd>???</dd></div></dl><p className="small muted">Quando ele se revelar, o Sistema avisará.</p></div></div>;
}
