import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const react=url('export const useRef=value=>({current:value});export const useState=value=>[value,next=>globalThis.boardTest.states.push(next)];export const useCallback=fn=>fn;export const useEffect=fn=>{globalThis.boardTest.cleanup=fn()};');
const dom=url('export const flushSync=fn=>fn();');
let code=ts.transpileModule(await readFile(new URL('../components/use-board-navigation.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
code=code.replaceAll("'react'",JSON.stringify(react)).replaceAll("'react-dom'",JSON.stringify(dom)).replaceAll('@/lib/board-navigation',new URL('../lib/board-navigation.ts',import.meta.url).href);
const {default:useNavigation}=await import(url(code));
test('board wheel anchors zoom without rerendering papers on every frame; right drag pans only the view',()=>{
 const previous=Object.fromEntries(['window','Element','matchMedia','requestAnimationFrame','cancelAnimationFrame','boardTest'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const handlers={},frames=new Map();let serial=0;
 class Element {constructor(editable=false){this.editable=editable}closest(selector){return this.editable&&selector.includes('textarea')?this:null}}
 try{
 globalThis.Element=Element;globalThis.window={addEventListener(){},removeEventListener(){}};globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial};globalThis.cancelAnimationFrame=id=>frames.delete(id);globalThis.boardTest={states:[]};
 const node={clientWidth:800,clientHeight:600,scrollLeft:200,scrollTop:300,getBoundingClientRect:()=>({left:0,top:0}),addEventListener:(name,fn)=>{handlers[name]=fn},removeEventListener(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>true,classList:{add(){},remove(){}}};
 const nav=useNavigation({current:node});nav.canvas.current={style:{setProperty(){}}};nav.readout.current={textContent:''};
 let prevented=0;const event={target:new Element(),clientX:100,clientY:100,deltaY:-100,deltaMode:0,preventDefault(){prevented++}};
 handlers.wheel(event);const next=nav.zoomTarget.current;assert.ok(next>1);assert.equal(globalThis.boardTest.states.length,0);
 const paint=()=>{const queued=[...frames.values()];frames.clear();for(const fn of queued)fn(performance.now()+300)};paint();
 assert.ok(Math.abs(node.scrollLeft-((200+100)*next-100))<1e-8);assert.equal(globalThis.boardTest.states.length,1);assert.equal(prevented,1);
 handlers.wheel({...event,target:new Element(true)});assert.equal(prevented,1);
 const pointer={pointerType:'mouse',button:2,pointerId:1,clientX:100,clientY:100,target:new Element(),preventDefault(){},stopPropagation(){}};
 const before={x:node.scrollLeft,y:node.scrollTop};handlers.pointerdown(pointer);handlers.pointermove({...pointer,clientX:20,clientY:50});assert.equal(node.scrollLeft,before.x+80);assert.equal(node.scrollTop,before.y+50);handlers.pointerup(pointer);
 globalThis.boardTest.cleanup();assert.equal(frames.size,0);
 }finally{for(const [key,descriptor] of Object.entries(previous)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key]}}
});
