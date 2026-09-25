import {invitationJourney,invitationStatus,type AccessMember,type Invitation} from '@/lib/cloud/invitation-view';

const format=(value:string|null)=>value?new Date(value).toLocaleString('pt-BR'):'Data anterior indisponível';

export function AccessJourney({invitation,member,now}:{invitation:Invitation;member?:AccessMember;now:number}){
 const steps=invitationJourney(invitation,member);
 const completed=steps.filter(step=>step.state==='done').length;
 const state=invitationStatus(invitation,now);
 return <details className="access-journey"><summary>Etapas do acesso · {completed}/5</summary><ol>{steps.map(step=><li key={step.label} data-state={step.state}><span aria-hidden="true" className="access-step-mark"/><div><strong>{step.label}</strong><span>{step.state==='done'?format(step.date):step.state==='attention'?'Necessita atenção':'Ainda não registrado'}</span></div></li>)}</ol>{state==='expired'&&<p>O prazo deste convite venceu. Renove-o para gerar outro link.</p>}{state==='failed'&&<p>O envio não foi concluído. Consulte a falha e tente novamente.</p>}{state==='revoked'&&<p>Este convite foi revogado.</p>}{invitation.method==='email'&&<p>O pedido de envio não confirma a entrega na caixa de entrada.</p>}</details>;
}
