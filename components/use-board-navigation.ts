'use client';
import {useCallback,useEffect,useRef,useState,type RefObject} from 'react';
import {flushSync} from 'react-dom';
import {boardZoom,wheelBoardZoom} from '@/lib/board-navigation';

/** Navigation changes presentation only; paper coordinates and saved sizes stay intact. */
export default function useBoardNavigation(view:RefObject<HTMLDivElement|null>){
 const[zoom,setZoom]=useState(1),zoomTarget=useRef(1),current=useRef(1);
 const canvas=useRef<HTMLDivElement>(null),readout=useRef<HTMLButtonElement>(null),frame=useRef<number|null>(null);
 const stop=useCallback((sync=false)=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null;zoomTarget.current=current.current;if(sync)flushSync(()=>setZoom(current.current));else setZoom(current.current)},[]);
 const changeZoom=useCallback((value:number,pointer?:{x:number;y:number},center?:{x:number;y:number})=>{
  const node=view.current;if(!node)return;const from=current.current,next=boardZoom(value),rect=node.getBoundingClientRect();
  const x=pointer?pointer.x-rect.left:node.clientWidth/2,y=pointer?pointer.y-rect.top:node.clientHeight/2;
  const anchor={x:(node.scrollLeft+x)/from,y:(node.scrollTop+y)/from};
  zoomTarget.current=next;if(frame.current!==null)cancelAnimationFrame(frame.current);
  const paint=(value:number, progress=1)=>{current.current=value;if(canvas.current){
   canvas.current.style.zoom=String(value);
   // Keep text steadier than the paper and pictures throughout the zoom animation.
   canvas.current.style.setProperty('--board-text-scale',String(Math.min(1.25,Math.max(.45,1/Math.sqrt(value)))));
  }if(readout.current)readout.current.textContent=Math.round(value*100)+'%';const worldX=center ? anchor.x+(center.x-anchor.x)*progress : anchor.x;
   const worldY=center ? anchor.y+(center.y-anchor.y)*progress : anchor.y;
   node.scrollLeft=Math.max(0,worldX*value-x);
   node.scrollTop=Math.max(0,worldY*value-y)};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){paint(next);frame.current=null;setZoom(next);return;}
  const start=performance.now();
  const animate=(time:number)=>{const progress=Math.min(1,(time-start)/180);const eased=1-Math.pow(1-progress,3);paint(from+(next-from)*eased,eased);if(progress<1)frame.current=requestAnimationFrame(animate);else{frame.current=null;setZoom(next)}};
  frame.current=requestAnimationFrame(animate);
 },[view]);
 function centerPapers(){
  const node=view.current;
  if(!node||!canvas.current)return;
  const sheets=Array.from(canvas.current.querySelectorAll<HTMLElement>('.board-paper'));
  if(!sheets.length)return;
  const left=Math.min(...sheets.map(sheet=>sheet.offsetLeft));
  const top=Math.min(...sheets.map(sheet=>sheet.offsetTop));
  const right=Math.max(...sheets.map(sheet=>sheet.offsetLeft+sheet.offsetWidth));
  const bottom=Math.max(...sheets.map(sheet=>sheet.offsetTop+sheet.offsetHeight));
  const fit=Math.min(1, (node.clientWidth-64)/(right-left), (node.clientHeight-112)/(bottom-top));
  changeZoom(fit,undefined,{x:(left+right)/2,y:(top+bottom)/2});
 }
 useEffect(()=>{
  const node=view.current;if(!node)return;
  let pan:{id:number;x:number;y:number;left:number;top:number}|null=null;
  const editable=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('input,textarea,select,[contenteditable="true"],[role="textbox"],.paper-tags-editor,.paper-inline-controls');
  const wheel=(event:WheelEvent)=>{if(editable(event.target))return;event.preventDefault();const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?node.clientHeight:1);changeZoom(wheelBoardZoom(zoomTarget.current,delta),{x:event.clientX,y:event.clientY})};
  const down=(event:PointerEvent)=>{
   if(event.pointerType!=='mouse')return;
   const background=event.target instanceof Element&&!event.target.closest('.board-paper');
   const shouldPan=event.button===2||event.button===1||(event.button===0&&background);
   // Settle the visible zoom before children calculate paper drag/resize distances.
   if(frame.current!==null)stop(true);
   if(!shouldPan)return;
   event.preventDefault();event.stopPropagation();node.setPointerCapture(event.pointerId);node.classList.add('is-panning');
   pan={id:event.pointerId,x:event.clientX,y:event.clientY,left:node.scrollLeft,top:node.scrollTop};
  };
  const move=(event:PointerEvent)=>{if(!pan||event.pointerId!==pan.id)return;event.preventDefault();event.stopPropagation();node.scrollLeft=pan.left+pan.x-event.clientX;node.scrollTop=pan.top+pan.y-event.clientY};
  const finish=(event:PointerEvent)=>{if(!pan||event.pointerId!==pan.id)return;event.stopPropagation();pan=null;node.classList.remove('is-panning');if(node.hasPointerCapture(event.pointerId))node.releasePointerCapture(event.pointerId)};
  const menu=(event:MouseEvent)=>{if(!editable(event.target)||pan)event.preventDefault()};
  const cancel=()=>{if(pan&&node.hasPointerCapture(pan.id))node.releasePointerCapture(pan.id);pan=null;node.classList.remove('is-panning')};
  node.addEventListener('wheel',wheel,{passive:false});node.addEventListener('pointerdown',down,true);node.addEventListener('pointermove',move,true);node.addEventListener('pointerup',finish,true);node.addEventListener('pointercancel',finish,true);node.addEventListener('lostpointercapture',cancel);node.addEventListener('contextmenu',menu);window.addEventListener('blur',cancel);
  return()=>{node.removeEventListener('wheel',wheel);node.removeEventListener('pointerdown',down,true);node.removeEventListener('pointermove',move,true);node.removeEventListener('pointerup',finish,true);node.removeEventListener('pointercancel',finish,true);node.removeEventListener('lostpointercapture',cancel);node.removeEventListener('contextmenu',menu);window.removeEventListener('blur',cancel);cancel();if(frame.current!==null)cancelAnimationFrame(frame.current)};
 },[view,changeZoom,stop]);
 return {zoom,zoomTarget,changeZoom,centerPapers,canvas,readout};
}
