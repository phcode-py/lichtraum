'use client';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import type {Walk} from '@/lib/walks';
import {Minus,Plus} from 'lucide-react';
import {AREAS,IMAGE_TYPES,TIMES,WEATHER} from '@/lib/gallery';
import {emptyPaperFilters,type PaperFilters} from '@/lib/paper-filters';
export default function PaperFilterOptions({value,onChange,disabled=false,walks=[]}:{value:PaperFilters;onChange:(value:PaperFilters)=>void;disabled?:boolean;walks?:Walk[]}){
 const panel=useRef<HTMLDivElement>(null),[compact,setCompact]=useState(false),[available,setAvailable]=useState(600),[page,setPage]=useState(0),[viewport,setViewport]=useState(0);
 useEffect(()=>{const resize=()=>{setCompact(false);setPage(0);setViewport(v=>v+1)};window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[]);
 useLayoutEffect(()=>{if(compact||!panel.current)return;const rect=panel.current.getBoundingClientRect(),space=Math.max(130,window.innerHeight-rect.top-16);setAvailable(space);setCompact(rect.height>space)},[compact,viewport]);
 function toggle(key:'imageTypes'|'weather',id:string){onChange({...value,untagged:false,tags:{...value.tags,[key]:value.tags[key].includes(id)?value.tags[key].filter(t=>t!==id):[...value.tags[key],id]}})}
 const groups:{id:string;title:string;options:ReactNode[]}[]=[
  {id:'section',title:'section',options:(['all','messages','references'] as const).map(group=><label key={group}><input type="radio" name="paper-group" checked={value.group===group} onChange={()=>onChange({...value,group})}/><span>{group==='all'?'all sections':group}</span></label>)},
  {id:'walk',title:'walks',options:[<select key="walk" aria-label="Filter papers by walk" value={value.walk??''} onChange={e=>onChange({...value,walk:e.target.value})}><option value="">All papers</option><option value="any">Linked to any walk</option><option value="none">Without a walk</option>{walks.map(w=><option key={w.id} value={w.id}>{w.title||'Untitled walk'} · {new Date(w.startedAt).toLocaleDateString('en-GB',{timeZone:'Europe/Zurich'})}</option>)}</select>]},
  {id:'paper',title:'paper',options:(['all','opaque','tracing'] as const).map(material=><label key={material}><input type="radio" name="paper-material-filter" checked={value.material===material} onChange={()=>onChange({...value,material})}/><span>{material==='all'?'all papers':material==='opaque'?'normal paper':'tracing paper'}</span></label>)},
  {id:'light',title:'light & image',options:[...IMAGE_TYPES.map(tag=><label key={tag.id}><input type="checkbox" checked={value.tags.imageTypes.includes(tag.id)} onChange={()=>toggle('imageTypes',tag.id)}/><span>{tag.label}</span></label>),<label key="untagged"><input type="checkbox" checked={value.untagged} onChange={()=>onChange({...value,tags:value.untagged?value.tags:emptyPaperFilters().tags,untagged:!value.untagged})}/><span>Without tags</span></label>]},
  {id:'time',title:'time of day',options:[<select key="time" aria-label="Filter papers by time of day" value={value.tags.timeOfDay} onChange={e=>onChange({...value,untagged:false,tags:{...value.tags,timeOfDay:e.target.value}})}><option value="">Any time</option>{TIMES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select>]},
  {id:'weather',title:'weather',options:WEATHER.map(tag=><label key={tag.id}><input type="checkbox" checked={value.tags.weather.includes(tag.id)} onChange={()=>toggle('weather',tag.id)}/><span>{tag.label}</span></label>)},
  {id:'area',title:'area',options:[<select key="area" aria-label="Filter papers by area" value={value.tags.area} onChange={e=>onChange({...value,untagged:false,tags:{...value.tags,area:e.target.value}})}><option value="">All areas</option>{AREAS.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select>]},
 ];
 // When the whole sheet cannot fit, reveal the next topic (or its remaining options) in place.
 const capacity=Math.max(1,Math.floor((available-150)/40));
 const pages=groups.flatMap(group=>Array.from({length:Math.ceil(group.options.length/capacity)},(_,index)=>({...group,id:group.id+'-'+index,options:group.options.slice(index*capacity,(index+1)*capacity)})));
 const current=Math.min(page,pages.length-1),shown=compact?[pages[current]]:groups;
 return <div ref={panel} id="paper-filter-options" className={'paper-filter-options paper-filter-expanded'+(compact?' paper-filter-paged':'')} role="group" aria-label="Filter working notes">
  <button type="button" className="paper-filter-clear" disabled={disabled} onClick={()=>onChange(emptyPaperFilters())}>show all</button>
  <div className="paper-filter-topics" aria-live={compact?'polite':undefined}>{shown.map(group=><fieldset key={group.id} disabled={disabled}><legend>{group.title}</legend>{group.options}</fieldset>)}</div>
  {compact&&<div className="paper-filter-pages"><button type="button" aria-label="Previous filters" disabled={current===0} onClick={()=>setPage(current-1)}><Minus size={15}/></button><span>{current+1} / {pages.length}</span><button type="button" aria-label="Show more filters" disabled={current===pages.length-1} onClick={()=>setPage(current+1)}><Plus size={15}/></button></div>}
 </div>;
}
