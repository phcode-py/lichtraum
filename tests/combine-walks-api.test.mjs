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
test('temporary tool denies signed-out, other-account and cross-origin requests before calling storage',async()=>{
 const previous=process.env.WALK_COMBINE_USER_ID;let calls=0;
 globalThis.combineTest={user:null,crossOrigin:false,db:{rpc:()=>{calls++;throw Error('must not run')}}};
 try{process.env.WALK_COMBINE_USER_ID=targetId;assert.equal((await POST(request())).status,401);globalThis.combineTest.user={id:sourceId};assert.equal((await GET()).json instanceof Function,true);assert.deepEqual(await (await GET()).json(),{available:false});assert.equal((await POST(request())).status,403);
 globalThis.combineTest.user={id:targetId};globalThis.combineTest.crossOrigin=true;assert.equal((await POST(request())).status,403);assert.equal(calls,0);
 }finally{if(previous===undefined)delete process.env.WALK_COMBINE_USER_ID;else process.env.WALK_COMBINE_USER_ID=previous;delete globalThis.combineTest}
});
test('valid owner requests use one atomic combine call and preserve limit errors',async()=>{
 const previous=process.env.WALK_COMBINE_USER_ID;let calls=[];
 globalThis.combineTest={user:{id:targetId},crossOrigin:false,db:{rpc:(name,args)=>{calls.push({name,args});return{single:async()=>({data:null,error:{code:'22023',message:'The tracing papers are too large to combine.'}})}}}};
 try{process.env.WALK_COMBINE_USER_ID=targetId;assert.equal((await POST(request({targetId,sourceId:targetId}))).status,400);assert.equal(calls.length,0);const response=await POST(request());assert.equal(response.status,409);assert.match((await response.json()).error,/tracing papers/);assert.deepEqual(calls,[{name:'combine_owned_walks',args:{target_id:targetId,source_id:sourceId}}]);
 delete process.env.WALK_COMBINE_USER_ID;assert.deepEqual(await (await GET()).json(),{available:false});assert.equal((await POST(request())).status,403);assert.equal(calls.length,1);
 }finally{if(previous===undefined)delete process.env.WALK_COMBINE_USER_ID;else process.env.WALK_COMBINE_USER_ID=previous;delete globalThis.combineTest}
});
