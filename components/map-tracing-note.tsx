'use client';
import {useEffect,useId,useRef,useState,type PointerEvent} from 'react';
import {Minus,Plus} from 'lucide-react';

/** Long map notes unfold in place, without a second scroll area or changing the saved note. */
export default function MapTracingNote({text,disabled,onPointerDown,onSelect}:{text:string;disabled:boolean;onPointerDown:(event:PointerEvent<HTMLButtonElement>)=>void;onSelect:()=>void}){
 const[expanded,setExpanded]=useState(false),[long,setLong]=useState(false),content=useRef<HTMLSpanElement>(null),id=useId();
 useEffect(()=>{
  const node=content.current;if(!node)return;
  const measure=()=>{const line=Number.parseFloat(getComputedStyle(node).lineHeight);setLong(node.scrollHeight>line*5+1)};
  measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect();
 },[text]);
 return <div className="map-tracing-note-box">
  <button type="button" className="map-tracing-note" disabled={disabled} onPointerDown={onPointerDown} onClick={onSelect}><span ref={content} id={id} className={'map-tracing-note-text'+(expanded?' expanded':'')}>{text}</span></button>
  {long&&<button type="button" className="map-tracing-note-expand" aria-label={expanded?'Collapse note':'Expand note'} aria-expanded={expanded} aria-controls={id} title={expanded?'Show less':'Show full note'} onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();setExpanded(value=>!value)}}>{expanded?<Minus size={13}/>:<Plus size={13}/>}</button>}
 </div>;
}
