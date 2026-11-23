// The administrative log stores no invitation links, passwords or internal notes.
export const trackedAccessActions=new Set(['invite','approve-request','resend-invitation','edit-invitation','replace-invitation-email','revoke-invitation','archive-invitation','revoke-archive-invitation','edit-request','archive-request','decline-request','access']);

export async function appendAccessEvent(admin,actor,body,outcome,result={}){
 if(!trackedAccessActions.has(body.action)&&!['registration_complete','first_access'].includes(body.action))return false;
 let row=result.invitation??null;
 let email=result.email??row?.email??body.email??'';
 let userId=result.userId??row?.user_id??body.userId??null;
 let requestId=result.requestId??row?.request_id??body.requestId??null;
 let invitationId=result.invitationId??row?.id??body.id??null;
 if(!email&&invitationId){const {data}=await admin.from('account_invitations').select('email,user_id,request_id').eq('id',invitationId).maybeSingle();email=data?.email??'';userId??=data?.user_id??null;requestId??=data?.request_id??null;}
 if(!email&&requestId){const {data}=await admin.from('access_requests').select('email').eq('id',requestId).maybeSingle();email=data?.email??'';}
 if(!email&&userId){const {data}=await admin.from('app_members').select('email').eq('user_id',userId).maybeSingle();email=data?.email??'';}
 const detail=body.action==='access'?(body.active===true?'Conta reativada':'Conta suspensa'):'';
 const {error}=await admin.from('access_events').insert({actor_id:actor,subject_user_id:userId,subject_email:String(email).slice(0,254).toLowerCase(),request_id:requestId,invitation_id:invitationId,action:body.action,outcome,detail});
 if(error)throw Error('Registro administrativo indisponível.');
 return true;
}

