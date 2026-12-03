import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const server=moduleURL('export const createClient=async()=>globalThis.combineTest.db;export const getSessionUser=async()=>globalThis.combineTest.user;export const isCrossOrigin=()=>globalThis.combineTest.crossOrigin;');
const participants=moduleURL('export const withWalkParticipants=async(db,walks)=>walks;');
let code=ts.transpileModule(await readFile(new URL('../app/api/walks/combine/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
code=code.replaceAll('@/lib/supabase/server',server).replaceAll('@/lib/walk-participants',participants).replaceAll('@/lib/walks',new URL('../lib/walks.ts',import.meta.url).href);
const {GET,POST}=await import(moduleURL(code));
const targetId='11111111-1111-4111-8111-111111111111',sourceId='22222222-2222-4222-8222-222222222222';
const request=(body={targetId,sourceId})=>new Request('http://localhost/api/walks/combine',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
// Fake Supabase: `allowed` is what the access list in the database answers for the signed-in account.
function fakeDb(state){
 return {rpc:(name,args)=>{state.calls.push(name);
  if(name==='can_combine_walks')return Promise.resolve(state.accessError?{data:null,error:{code:'PGRST202'}}:{data:state.allowed,error:null});
  if(name==='combine_owned_walks')return {single:async()=>state.combine(args)};
  throw Error('unexpected rpc '+name)}};
}
test('access comes only from the Supabase list; no website setting is consulted',async()=>{
 const previous=process.env.WALK_COMBINE_USER_ID;process.env.WALK_COMBINE_USER_ID=sourceId; // a stale setting must not matter
 const state={allowed:false,calls:[],combine:()=>{throw Error('must not run')}};
 globalThis.combineTest={user:{id:targetId},crossOrigin:false,db:fakeDb(state)};
 try{
  assert.deepEqual(await (await GET()).json(),{available:false});
  assert.equal((await POST(request())).status,403);
  state.allowed=true;
  assert.deepEqual(await (await GET()).json(),{available:true});
  state.accessError=true;
  assert.deepEqual(await (await GET()).json(),{available:false},'a missing database check hides the tool');
  assert.equal((await POST(request())).status,403);
  assert.ok(!state.calls.includes('combine_owned_walks'));
 }finally{if(previous===undefined)delete process.env.WALK_COMBINE_USER_ID;else process.env.WALK_COMBINE_USER_ID=previous;delete globalThis.combineTest}
});
test('signed-out and cross-origin requests are refused before any database call',async()=>{
 const state={allowed:true,calls:[],combine:()=>{throw Error('must not run')}};
 globalThis.combineTest={user:null,crossOrigin:false,db:fakeDb(state)};
 try{
  assert.equal((await POST(request())).status,401);
  assert.deepEqual(await (await GET()).json(),{available:false});
  globalThis.combineTest.user={id:targetId};globalThis.combineTest.crossOrigin=true;
  assert.equal((await POST(request())).status,403);
  assert.equal(state.calls.length,0);
 }finally{delete globalThis.combineTest}
});
test('allowed accounts use one atomic combine call and keep limit errors',async()=>{
 const state={allowed:true,calls:[],combine:()=>({data:null,error:{code:'22023',message:'The tracing papers are too large to combine.'}})};
 globalThis.combineTest={user:{id:targetId},crossOrigin:false,db:fakeDb(state)};
 try{
  assert.equal((await POST(request({targetId,sourceId:targetId}))).status,400);
  assert.ok(!state.calls.includes('combine_owned_walks'));
  const response=await POST(request());
  assert.equal(response.status,409);
  assert.match((await response.json()).error,/tracing papers/);
  assert.equal(state.calls.filter(c=>c==='combine_owned_walks').length,1);
 }finally{delete globalThis.combineTest}
});
