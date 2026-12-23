import test from 'node:test';
import assert from 'node:assert/strict';
import {loadHandler,request,validClaims,userId,sessionId} from './handlerHarness.mjs';
import {createSqlFixture} from './sqlHarness.mjs';
const appClient='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',operatorClient='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',other='44444444-4444-4444-8444-444444444444';
const now=()=>Math.floor(Date.now()/1000);
const app=(patch={})=>({...validClaims(),client_id:appClient,amr:[{method:'oauth_provider/authorization_code',timestamp:now()-4}],...patch});
async function fixture(){
 const db=await createSqlFixture();
 await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[userId]);
 await db.query('insert into auth.sessions(id,user_id) values($1,$3),($2,$3)',[sessionId,other,userId]);
 const signedOut=[];
 const user={id:userId,email:'ada@example.test',email_confirmed_at:'2026-10-11',user_metadata:{},app_metadata:{},identities:[],factors:[]};
 const service={auth:{getUser:async()=>({data:{user},error:null}),admin:{signOut:async(_token,scope)=>{signedOut.push(scope);return {error:null}}}},
  rpc:async(name,args={})=>{const keys=Object.keys(args);try{const {rows}=await db.query(`select * from public.${name}(${keys.map((key,i)=>`${key}=>$${i+1}`).join(',')})`,keys.map(key=>args[key]));return {data:rows.length===1&&name in rows[0]?rows[0][name]:rows,error:null}}catch(error){return {data:null,error}}},
  from:table=>{let filters=[];const read=async()=>({data:(await db.query(`select * from public.${table}${filters.length?' where '+filters.map(([key],i)=>`${key}=$${i+1}`).join(' and '):''}`,filters.map(([,value])=>value))).rows[0]??null,error:null});
   const write=async row=>{const keys=Object.keys(row);await db.query(`insert into public.${table}(${keys.join(',')}) values(${keys.map((_,i)=>`$${i+1}`).join(',')})`,Object.values(row));return {data:null,error:null}};
   const query={select:()=>query,eq:(key,value)=>{filters.push([key,value]);return query},maybeSingle:read,insert:write,upsert:write};return query}};
 const handler=await loadHandler(service,{clientIds:[appClient,operatorClient],operatorClientIds:[operatorClient]});
 return {db,signedOut,call:async(action,fields={},claims=app())=>{const response=await handler(request(action,{apiVersion:2,requestId:crypto.randomUUID(),...fields},claims));return {status:response.status,body:await response.json()}}};
}
test('the installed app saves a name, sends feedback, answers statistics and disconnects a device',async()=>{
 const f=await fixture();try{
  let r=await f.call('profile.update',{displayName:'Ada',bio:''});assert.equal(r.status,200,JSON.stringify(r.body));
  assert.equal((await f.db.query('select display_name from public.codevalanche_profiles where user_id=$1',[userId])).rows[0].display_name,'Ada');
  r=await f.call('feedback',{apiVersion:undefined,requestId:undefined,category:'bug',message:'The list jumps'});assert.equal(r.status,200,JSON.stringify(r.body));
  assert.equal((await f.db.query('select message from public.codevalanche_feedback')).rows[0].message,'The list jumps');
  r=await f.call('analytics.consent',{analytics:false});assert.equal(r.status,200,JSON.stringify(r.body));
  r=await f.call('sessions.revoke',{sessionId:other});assert.equal(r.status,200,JSON.stringify(r.body));
  assert.equal((await f.db.query('select count(*)::int n from public.codevalanche_revoked_sessions where session_id=$1',[other])).rows[0].n,1);
  r=await f.call('sessions.revoke-others');assert.equal(r.status,200,JSON.stringify(r.body));assert.deepEqual(f.signedOut,['others']);
 }finally{await f.db.close()}
});
test('the app still cannot delete the account or touch two-step verification, and a recovery link gains nothing',async()=>{
 const f=await fixture();try{
  for(const [action,fields] of [['account.deletion.request',{confirmation:'DELETE'}],['account.deletion.cancel',{}],['security.mfa.remove-authorize',{}],['project.binding.register',{localAlias:'one'}]]){
   const r=await f.call(action,fields);assert.equal(r.status,403,action);assert.equal(r.body.error.code,'recovery_restricted',action);
  }
  const refused={recovery:validClaims(),link:app({client_id:undefined}),mixed:app({amr:[{method:'oauth_provider/authorization_code',timestamp:now()},{method:'otp',timestamp:now()}]}),operator:app({client_id:operatorClient})};
  refused.recovery={...refused.recovery,amr:[{method:'otp',timestamp:now()}]};
  for(const [name,claims] of Object.entries(refused)){
   const r=await f.call('profile.update',{displayName:'Mallory'},claims);assert.equal(r.status,403,name);assert.equal(r.body.error.code,'recovery_restricted',name);
  }
 }finally{await f.db.close()}
});
