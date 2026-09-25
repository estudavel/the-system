import test from 'node:test';
import assert from 'node:assert/strict';
import {authLinkFailure} from '../lib/cloud/auth-link.ts';
import {invitationJourney,accessNeedsAttention,parseAccessPreferences} from '../lib/cloud/invitation-view.ts';
import {appendAccessEvent} from '../supabase/functions/account-admin/audit.js';

const invitation={id:'invite-1',user_id:'member-1',request_id:null,email:'member@example.test',name:'Member',admin_note:'Internal note',status:'pending',method:'email',created_at:'2026-09-20T09:00:00Z',last_sent_at:'2026-09-20T09:03:00Z',email_confirmed_at:null,expires_at:'2026-09-26T09:00:00Z',accepted_at:null,archived_at:null,revoked_at:null,last_attempt_at:'2026-09-20T09:03:00Z',version:1};

test('access journey distinguishes email request, confirmation, completion and first visit',()=>{
 const pending=invitationJourney(invitation);
 assert.deepEqual(pending.map(step=>step.state),['done','done','waiting','waiting','waiting']);
 assert.match(pending[1].label,/solicitado/);
 const accepted=invitationJourney({...invitation,status:'accepted',accepted_at:null},{user_id:'member-1',email:'member@example.test',role:'member',active:true,created_at:invitation.created_at,first_access_at:'2026-09-25T10:00:00Z'});
 assert.deepEqual(accepted.map(step=>step.state),['done','done','done','done','done']);
 assert.equal(accepted[2].date,null,'a legacy confirmation must not invent a timestamp');
});

test('admin preferences reject unexpected stored fields and attention excludes active processing',()=>{
 const saved=parseAccessPreferences({tab:'history',order:'oldest',hideCompleted:true,attentionOnly:true,query:'a'.repeat(300),from:'2026-09-25',to:'javascript:bad'});
 assert.equal(saved.tab,'history');assert.equal(saved.order,'oldest');assert.equal(saved.query.length,120);assert.equal(saved.from,'2026-09-25');assert.equal(saved.to,'');
 assert.equal(parseAccessPreferences({tab:'other',hideCompleted:'yes'}).tab,'requests');
 const now=Date.parse('2026-09-25T10:00:00Z');
 assert.equal(accessNeedsAttention({...invitation,status:'processing',last_attempt_at:new Date(now-60000).toISOString()},now),false);
 assert.equal(accessNeedsAttention({...invitation,status:'processing',last_attempt_at:new Date(now-6*60000).toISOString()},now),true);
});

test('failed email callbacks use guided link recovery without treating app navigation as an error',()=>{
 assert.equal(authLinkFailure('#error=access_denied&error_code=otp_expired'),'expired');
 assert.equal(authLinkFailure('#error=access_denied&error_code=invalid_token'),'invalid');
 assert.equal(authLinkFailure('#agent'),null);
});

test('administrative history contains no invitation token or private note',async()=>{
 let saved;
 const admin={from(table){assert.equal(table,'access_events');return {async insert(row){saved=row;return {error:null};}};}};
 const body={action:'invite',email:'member@example.test',note:'private note',token:'secret-token'};
 await appendAccessEvent(admin,'admin-1',body,'link_generated',{email:body.email,link:'https://example.test/?token=secret-token',invitationId:'invite-1'});
 assert.equal(saved.outcome,'link_generated');assert.equal(saved.subject_email,body.email);
 assert.equal(JSON.stringify(saved).includes('secret-token'),false);
 assert.equal(JSON.stringify(saved).includes('private note'),false);
});
