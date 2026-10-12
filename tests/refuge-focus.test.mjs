import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as model from '../lib/system/model.ts';
import * as engine from '../lib/system/engine.ts';
import * as studyTime from '../lib/system/study-time.ts';
import * as agent from '../lib/system/theme-agent.ts';
import * as refuge from '../lib/system/refuge.ts';
import {companionRefugeHabits} from '../lib/system/companion-personality.ts';
import {growTestGarden} from './helpers/companion-state.mjs';
const require=createRequire(import.meta.url),ts=require('typescript');
const named=name=>Object.assign(()=>null,{displayName:name});
const jsx=(type,props,key)=>({type,props,key});
const nodes=n=>Array.isArray(n)?n.flatMap(nodes):n&&typeof n==='object'?[n,...nodes(n.props?.children)]:[];
const text=n=>Array.isArray(n)?n.map(text).join(''):typeof n==='string'||typeof n==='number'?String(n):n&&typeof n==='object'?text(n.props?.children):'';
function load(file,hooks,modules,env={}){const exports={};vm.runInNewContext(ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>id==='react'?hooks:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:modules[id]??{},...env});return exports;}
function focusFixture({inRefuge=false}={}){
 let now=Date.now(),cursor=0,state=model.initialState(),blocked=false,enabled=true,open=true;const slots=[],receipts=[];
 growTestGarden(state,'bloom');engine.startFocus(state,undefined,now);state.activeFocus.notes='Anotação preservada';
 const hooks={useState:v=>{const i=cursor++;if(!(i in slots))slots[i]=v;return [slots[i],next=>slots[i]=typeof next==='function'?next(slots[i]):next];},useRef:v=>{const i=cursor++;return slots[i]??={current:v};},useEffect(){},useId:()=>`fixture-${cursor++}`};
 function update(fn){if(blocked)return false;const next=structuredClone(state);fn(next);state=next;return true;}
 class ClockDate extends Date{static now(){return now;}}
 const dialog=Object.fromEntries(['Dialog','DialogContent','DialogHeader','DialogTitle','DialogDescription'].map(n=>[n,named(n)]));
 const alert=Object.fromEntries(['AlertDialog','AlertDialogContent','AlertDialogHeader','AlertDialogTitle','AlertDialogDescription','AlertDialogFooter','AlertDialogCancel','AlertDialogAction'].map(n=>[n,named(n)]));
 const env={FocusPresentationControl:named('FocusPresentationControl'),RefugeBackdrop:named('RefugeBackdrop')},summary={SessionSummary:named('SessionSummary'),RecallChecklist:named('RecallChecklist')};
 const component=load('components/system/command.tsx',hooks,{'@/lib/system/store':{useSystem:()=>({state,update,companionEnabled:enabled})},'@/lib/system/model':model,'@/lib/system/study-time':studyTime,'@/lib/system/engine':{...engine,pauseFocus:s=>engine.pauseFocus(s,now),resumeFocus:s=>engine.resumeFocus(s,now)},'@/lib/system/theme-agent':{...agent,openSessionSummary:s=>agent.openSessionSummary(s,now)},'@/lib/system/refuge':refuge,'@/components/ui/dialog':dialog,'@/components/ui/alert-dialog':alert,'./refuge-environment':env,'./refuge-cave':{RefugeCaveLife:named('RefugeCaveLife')},'./use-refuge-lighting':{useRefugeLighting:()=> 'night'},'./session-summary':summary,'./companion':{CompanionFocus:named('CompanionFocus')},sonner:{toast(){}}},{Date:ClockDate});
 function render(){cursor=0;return component.PortalFocus({inRefuge,open,setOpen:value=>open=value,onSaved:r=>receipts.push(r)});}
 function advance(ms){now+=ms;slots[0]=now;return render();}
 const summarySlots=[];let summaryCursor=0;
 const actualSummary=load('components/system/session-summary.tsx',{useState:value=>{const i=summaryCursor++;if(!(i in summarySlots))summarySlots[i]=value;return [summarySlots[i],next=>summarySlots[i]=next];}},{'@/lib/system/store':{useSystem:()=>({state,update})},'@/lib/system/model':model,'@/lib/system/theme-agent':{...agent,saveSessionSummary:s=>agent.saveSessionSummary(s,now)},'@/components/ui/dialog':dialog});
 function renderSummary(props){summaryCursor=0;return actualSummary.SessionSummary(props);}
 return {render,renderSummary,advance,env,dialog,alert,summary,receipts,get state(){return state;},get now(){return now;},get open(){return open;},update,setBlocked(v){blocked=v;},setEnabled(v){enabled=v;}};
}
const button=(tree,label)=>{const node=nodes(tree).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(node,'Missing '+label);return node;};

test('legacy focus shows a 25-minute goal and keeps actual elapsed time and notes when saving early',()=>{
 const h=focusFixture();h.update(s=>{s.activeFocus.goalMinutes=5;});
 const tree=h.advance(3*60000),before=structuredClone(h.state),picker=nodes(tree).find(n=>n.props?.label==='Meta de tempo');
 assert.match(text(tree),/META DE 25 MIN/);assert.ok(picker.props.options.every(o=>Number(o.value)>=25));
 assert.equal(h.state.activeFocus.goalMinutes,5);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),3*60000);
 picker.props.onChange('10');assert.equal(h.state.activeFocus.goalMinutes,25);
 button(h.render(),'Revisar e salvar tempo').props.onClick();assert.equal(h.state.activeFocus.summary.minutes,3);assert.equal(h.state.activeFocus.summary.note,'Anotação preservada');assert.deepEqual(h.state.sessions,before.sessions);
});

test('presentation changes retain the same focus, overtime, notes and saved receipt without duplicate studies',()=>{
 const h=focusFixture(),tree=h.advance(40*60000),before=structuredClone(h.state),clock=engine.elapsedMs(h.state.activeFocus,h.now);
 nodes(tree).find(n=>n.type===h.env.FocusPresentationControl).props.onChange('refuge');assert.deepEqual(h.state.activeFocus,before.activeFocus);assert.deepEqual(h.state.sessions,before.sessions);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),clock);
 let shown=h.render();assert.ok(nodes(shown).find(n=>n.type===h.dialog.DialogContent).props.className.includes('refuge-focus'));assert.ok(nodes(shown).some(n=>n.type===h.env.RefugeBackdrop));assert.ok(text(shown).includes('TEMPO EXTRA'));
 nodes(shown).find(n=>n.type===h.env.FocusPresentationControl).props.onChange('system');assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),clock);
 shown=h.render();assert.ok(!nodes(shown).some(n=>n.type===h.env.RefugeBackdrop));button(shown,'Finalizar sessão').props.onClick();assert.equal(h.state.activeFocus.phase,'summary');assert.equal(h.state.activeFocus.summary.minutes,40);assert.equal(h.state.sessions.length,before.sessions.length);
 h.update(s=>{const result=agent.saveSessionSummary(s,h.now);nodes(h.render()).find(n=>n.type===h.summary.SessionSummary).props.onSaved(result);});
 assert.equal(h.receipts.length,1);assert.equal(h.receipts[0].seconds,2400);assert.equal(h.open,false);assert.equal(h.state.activeFocus,null);assert.equal(h.state.sessions.length,before.sessions.length+1);assert.equal(h.state.sessions.at(-1).note,'Anotação preservada');assert.throws(()=>agent.saveSessionSummary(h.state));
});

test('pause, resume, discard cancellation and failed writes preserve the running session in either scene',()=>{
 const h=focusFixture();h.update(s=>refuge.setFocusPresentation(s,'refuge'));let tree=h.advance(10*60000);
 button(tree,'Pausar').props.onClick();assert.equal(h.state.activeFocus.startedAt,null);const elapsed=engine.elapsedMs(h.state.activeFocus,h.now);tree=h.advance(5*60000);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),elapsed);
 nodes(tree).find(n=>n.type===h.env.FocusPresentationControl).props.onChange('system');tree=h.render();button(tree,'Retomar caçada').props.onClick();assert.equal(h.state.activeFocus.startedAt,h.now);tree=h.advance(2*60000);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),12*60000);
 const original=structuredClone(h.state);h.setBlocked(true);nodes(tree).find(n=>n.type===h.env.FocusPresentationControl).props.onChange('refuge');button(tree,'Finalizar sessão').props.onClick();assert.deepEqual(h.state,original);h.setBlocked(false);
 const content=nodes(h.render()).find(n=>n.type===h.dialog.DialogContent);content.props.onEscapeKeyDown({preventDefault(){}});assert.equal(h.state.activeFocus.startedAt,null);
 tree=h.advance(4*60000);const confirmation=nodes(tree).find(n=>n.type===h.alert.AlertDialog);assert.equal(confirmation.props.open,true);confirmation.props.onOpenChange(false);assert.equal(h.state.activeFocus.startedAt,h.now);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),12*60000);assert.deepEqual(h.state.sessions,original.sessions);
 tree=h.advance(60000);button(tree,'Sair sem salvar').props.onClick();tree=h.render();nodes(tree).find(n=>n.type===h.alert.AlertDialogAction).props.onClick({preventDefault(){}});assert.equal(h.state.activeFocus,null);assert.equal(h.open,false);assert.deepEqual(h.state.sessions,original.sessions);
});

test('old backups accept the optional presentation and refuge cantinho, preserving recovery and drafted fields',()=>{
 const s=model.initialState();assert.equal(model.validateBackup(s).preferences.focusPresentation,undefined);growTestGarden(s,'bloom');const at=Date.now();engine.startFocus(s,undefined,at);s.activeFocus.lastSeenAt=at+12*60000;s.activeFocus.summary.note='Meu rascunho';refuge.setFocusPresentation(s,'refuge');
 const restored=model.validateBackup(JSON.parse(JSON.stringify(s)));engine.recoverFocus(restored);assert.equal(engine.elapsedMs(restored.activeFocus,at+60*60000),12*60000);assert.equal(restored.activeFocus.summary.note,'Meu rascunho');assert.equal(restored.preferences.focusPresentation,'refuge');
 assert.throws(()=>refuge.setRefugeRestingSpot(restored,'water'));restored.activeFocus=null;const before=structuredClone(restored);refuge.setRefugeRestingSpot(restored,'water');assert.deepEqual(restored.sessions,before.sessions);assert.deepEqual(restored.companion.studyDays,before.companion.studyDays);assert.deepEqual(restored.companion.memories,before.companion.memories);assert.equal(model.validateBackup(restored).companion.refuge.restingSpot,'water');
 assert.throws(()=>model.validateBackup({...s,preferences:{...s.preferences,focusPresentation:'unknown'}}));growTestGarden(restored,'seed');assert.throws(()=>refuge.setRefugeRestingSpot(restored,'plant'));assert.throws(()=>model.validateBackup({...restored,companion:{...restored.companion,refuge:{...restored.companion.refuge,restingSpot:'plant'}}}));
});

test('disabled account companion keeps normal focus even when an imported preference selected the cave',()=>{
 const h=focusFixture();h.update(s=>refuge.setFocusPresentation(s,'refuge'));h.setEnabled(false);const tree=h.render();assert.ok(!nodes(tree).some(n=>n.type===h.env.RefugeBackdrop||n.type===h.env.FocusPresentationControl));assert.ok(!nodes(tree).find(n=>n.type===h.dialog.DialogContent).props.className.includes('refuge-focus'));
});

test('planted art has no visible label and remains a named click target; physical habits grant no studies',()=>{
 const state=model.initialState();growTestGarden(state,'bloom');const original=structuredClone(state),hooks={useId:()=> 'plant-label'};let calls=0;
 const component=load('components/system/refuge-garden.tsx',hooks,{'@/lib/system/store':{useSystem:()=>({state})},'@/lib/system/refuge':refuge,'@/lib/system/model':model});
 const plant=component.RefugePlantSpot({onOpen(){calls++;}});assert.equal(plant.type,'button');assert.ok(plant.props['aria-label'].startsWith('Observar'));assert.ok(!nodes(plant).some(n=>n.props?.className==='refuge-plant-label'));plant.props.onClick({currentTarget:{}});assert.equal(calls,1);
 const habits=companionRefugeHabits(state);assert.deepEqual(habits.filter(h=>h.scene).map(h=>h.scene),['sit','water','plant','stone','present','sleep']);assert.deepEqual(state,original);assert.ok(habits.filter(h=>h.scene).every(h=>h.durationMs>=10000));
});


test('refuge entry is inline, opens recall on demand, and preserves normal focus preference and paused draft',()=>{
 const h=focusFixture({inRefuge:true});h.update(s=>{s.preferences.focusPresentation='system';s.activeFocus.kind='recall';});
 let tree=h.advance(7*60000);const before=structuredClone(h.state);
 assert.equal(tree.props.role,'region');assert.ok(!nodes(tree).some(n=>Object.values(h.dialog).includes(n.type)||Object.values(h.alert).includes(n.type)||n.type===h.env.RefugeBackdrop));
 assert.ok(!nodes(tree).some(n=>n.type===h.summary.RecallChecklist));assert.equal(button(tree,'Recall').props['aria-expanded'],false);
 button(tree,'Recall').props.onClick();tree=h.render();
 const all=nodes(tree),workspace=all.find(n=>n.props?.className==='refuge-focus-editor'),footer=all.find(n=>n.props?.className==='refuge-focus-controls');
 assert.ok(workspace&&footer);assert.ok(!nodes(workspace).some(n=>n.props?.role==='timer'));assert.ok(!nodes(workspace).some(n=>n.type==='button'&&text(n)==='Finalizar sessão'));
 assert.ok(all.some(n=>n.props?.role==='timer'));assert.ok(nodes(footer).some(n=>n.type==='button'&&text(n)==='Finalizar sessão'));assert.ok(nodes(workspace).some(n=>n.type===h.summary.RecallChecklist));
 assert.ok(!all.some(n=>n.type===h.env.FocusPresentationControl));assert.equal(h.state.preferences.focusPresentation,'system');
 button(tree,'Voltar ao refúgio').props.onClick();assert.equal(h.open,false);assert.equal(h.state.activeFocus.startedAt,null);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),7*60000);assert.equal(h.state.activeFocus.notes,before.activeFocus.notes);assert.deepEqual(h.state.sessions,before.sessions);assert.deepEqual(h.state.companion,before.companion);
});

test('inline tools keep counting and keep edits; Escape folds tools before pausing and returning',()=>{
 const h=focusFixture({inRefuge:true});let tree=h.advance(6*60000);const before=structuredClone(h.state);
 button(tree,'Meta e notas').props.onClick();tree=h.render();
 nodes(tree).find(n=>n.type==='textarea').props.onChange({target:{value:'Retomar o exemplo 2'}});
 tree=h.advance(2*60000);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),8*60000);
 const escape=()=>({key:'Escape',defaultPrevented:false,preventDefault(){},stopPropagation(){}});
 tree.props.onKeyDown(escape());tree=h.render();assert.equal(h.open,true);assert.ok(!nodes(tree).some(n=>n.type==='textarea'));assert.notEqual(h.state.activeFocus.startedAt,null);
 button(tree,'Meta e notas').props.onClick();tree=h.render();assert.equal(nodes(tree).find(n=>n.type==='textarea').props.value,'Retomar o exemplo 2');
 button(tree,'Recolher').props.onClick();tree=h.render();
 h.setBlocked(true);tree.props.onKeyDown(escape());assert.equal(h.open,true);assert.notEqual(h.state.activeFocus.startedAt,null);h.setBlocked(false);
 tree.props.onKeyDown(escape());assert.equal(h.open,false);assert.equal(h.state.activeFocus.startedAt,null);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),8*60000);assert.deepEqual(h.state.sessions,before.sessions);assert.deepEqual(h.state.companion,before.companion);
});

test('inline discard confirmation pauses, cancels and resumes without a dialog or creating records',()=>{
 const h=focusFixture({inRefuge:true});let tree=h.advance(9*60000);const before=structuredClone(h.state);
 button(tree,'Sair sem salvar').props.onClick();tree=h.advance(3*60000);
 assert.ok(nodes(tree).some(n=>n.props?.role==='alert'));assert.ok(!nodes(tree).some(n=>Object.values(h.alert).includes(n.type)));
 assert.equal(h.state.activeFocus.startedAt,null);assert.equal(engine.elapsedMs(h.state.activeFocus,h.now),9*60000);
 button(tree,'Voltar à caçada').props.onClick();assert.equal(h.state.activeFocus.startedAt,h.now);tree=h.advance(60000);
 button(tree,'Sair sem salvar').props.onClick();tree=h.render();button(tree,'Descartar e sair').props.onClick();
 assert.equal(h.open,false);assert.equal(h.state.activeFocus,null);assert.deepEqual(h.state.sessions,before.sessions);assert.deepEqual(h.state.companion,before.companion);
});

test('inline summary renders outside Dialog and saves the real time and edited notes exactly once',()=>{
 const h=focusFixture({inRefuge:true});let tree=h.advance(11*60000);const before=structuredClone(h.state);
 button(tree,'Finalizar sessão').props.onClick();tree=h.render();
 const summaryNode=nodes(tree).find(n=>n.type===h.summary.SessionSummary);assert.equal(summaryNode.props.embedded,true);assert.equal(h.state.activeFocus.phase,'summary');assert.equal(h.state.activeFocus.startedAt,null);
 let summary=h.renderSummary(summaryNode.props);assert.ok(nodes(summary).some(n=>n.type==='h2'&&text(n)==='Resumo da sessão'));assert.ok(!nodes(summary).some(n=>Object.values(h.dialog).includes(n.type)));
 nodes(summary).find(n=>n.type==='textarea').props.onChange({target:{value:'Resumo sem janela'}});assert.equal(h.state.activeFocus.summary.note,'Resumo sem janela');
 const submit=()=>nodes(h.renderSummary(summaryNode.props)).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});
 h.setBlocked(true);submit();summary=h.renderSummary(summaryNode.props);assert.ok(nodes(summary).some(n=>n.props?.role==='alert'));assert.equal(h.state.sessions.length,before.sessions.length);assert.equal(h.state.activeFocus.summary.note,'Resumo sem janela');assert.equal(h.open,true);
 h.setBlocked(false);submit();assert.equal(h.open,false);assert.equal(h.state.activeFocus,null);assert.equal(h.receipts.length,1);assert.equal(h.receipts[0].seconds,660);assert.equal(h.state.sessions.length,before.sessions.length+1);assert.equal(h.state.sessions.at(-1).note,'Resumo sem janela');assert.equal(h.renderSummary(summaryNode.props),null);
});
