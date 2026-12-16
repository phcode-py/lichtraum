import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const moduleURL=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const server=moduleURL('export const createClient=async()=>globalThis.paperWalkTest.db;export const getSessionUser=async()=>globalThis.paperWalkTest.user;export const isCrossOrigin=()=>globalThis.paperWalkTest.crossOrigin;');
const code=ts.transpileModule(await readFile(new URL('../app/api/papers/walks/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replaceAll('@/lib/supabase/server',server);
const {GET,PUT}=await import(moduleURL(code));
const walkId='11111111-1111-4111-8111-111111111111';
const request=body=>new Request('http://localhost/api/papers/walks',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('paper walk assignments reject unauthenticated, cross-origin, invalid and inaccessible walks before writing',async()=>{
 let writes=0;globalThis.paperWalkTest={user:null,crossOrigin:false,db:{from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:null,error:null})})}),upsert:async()=>{writes++;return{error:null}}})}};
 try{assert.equal((await PUT(request({paperId:'room',walkId}))).status,401);globalThis.paperWalkTest.user={id:'user'};globalThis.paperWalkTest.crossOrigin=true;assert.equal((await PUT(request({paperId:'room',walkId}))).status,403);globalThis.paperWalkTest.crossOrigin=false;assert.equal((await PUT(request({paperId:'room',walkId:'not-a-walk'}))).status,400);assert.equal((await PUT(request({paperId:'room',walkId}))).status,404);assert.equal(writes,0)}finally{delete globalThis.paperWalkTest}
});
test('clearing a walk stores an empty association, never deletes a paper, and missing setup is graceful',async()=>{
 let stored;globalThis.paperWalkTest={user:{id:'user'},crossOrigin:false,db:{from:()=>({upsert:async value=>{stored=value;return{error:null}},select:()=>({limit:async()=>({data:null,error:{code:'42P01'}})})})}};
 try{const response=await PUT(request({paperId:'room',walkId:''}));assert.equal(response.status,200);assert.deepEqual(stored,{sheet_id:'room',walk_id:null});assert.deepEqual(await(await GET()).json(),{links:{},available:false})}finally{delete globalThis.paperWalkTest}
});
