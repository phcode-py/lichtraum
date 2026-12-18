'use client';
import {useEffect,useRef,useState} from 'react';
import {SlidersHorizontal,X} from 'lucide-react';
import {emptyFilters,type GalleryFilters} from '@/lib/gallery';
import type {Walk} from '@/lib/walks';
import GalleryFilterFields from './gallery-filter-fields';
export default function AtlasMapFilters({value,onChange,walks,count}:{value:GalleryFilters;onChange:(value:GalleryFilters)=>void;walks:Walk[];count:number}){
 const[open,setOpen]=useState(false),container=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const active=value.types.length+value.weather.length+Number(!!value.walk)+Number(!!value.time)+Number(!!value.area)+Number(!!value.query.trim());
 useEffect(()=>{if(!open)return;const outside=(event:PointerEvent)=>{if(!container.current?.contains(event.target as Node))setOpen(false)};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);trigger.current?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}},[open]);
 return (
  <div className="atlas-map-filter-control" ref={container}>
   <button ref={trigger} type="button" className="gallery-filter-toggle" aria-label={active?`Filter map pictures: ${active} active`:'Filter map pictures'} title="Filter map pictures" aria-expanded={open} aria-controls="atlas-map-filter-panel" onClick={()=>setOpen(value=>!value)}>
    <SlidersHorizontal size={14} aria-hidden="true"/>
    {open?'Hide filters':'Filters'}{active?` (${active})`:''}
   </button>
   {open&&<section id="atlas-map-filter-panel" className="gallery-filters atlas-map-filter-panel" aria-label="Filter map pictures">
    <div className="atlas-map-filter-summary">
     <span role="status">{count} {count===1?'picture':'pictures'}</span>
     <button type="button" disabled={!active} onClick={()=>onChange(emptyFilters())}>clear all</button>
     <button type="button" aria-label="Close map filters" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X size={16}/></button>
    </div>
    <GalleryFilterFields filters={value} walks={walks} onChange={onChange}/>
   </section>}
  </div>
 );
}
