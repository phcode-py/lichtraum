'use client';
import {useEffect,useRef,useState} from 'react';
import type {Map,Marker} from 'maplibre-gl';
import {MapPin} from 'lucide-react';
import {mapStyle} from './photo-map';
type Point={lat:number;lng:number};

/** A local draft pin, including in picture editors shown above the main map. */
export default function PhotoSpotPicker({point,onChange,disabled=false}:{point:Point;onChange:(point:Point)=>void;disabled?:boolean}){
 const[open,setOpen]=useState(false),[error,setError]=useState('');
 const element=useRef<HTMLDivElement>(null),map=useRef<Map|null>(null),marker=useRef<Marker|null>(null);
 const latest=useRef({point,onChange,disabled});latest.current={point,onChange,disabled};
 useEffect(()=>{
  if(!open)return;
  let cancelled=false,observer:ResizeObserver|undefined;
  function choose(p:Point){
   if(latest.current.disabled)return;
   if(p.lat<47.25||p.lat>47.5||p.lng<8.35||p.lng>8.75){setError('Choose a location in the Zürich area.');const old=latest.current.point;marker.current?.setLngLat([old.lng,old.lat]);return;}
   setError('');latest.current.onChange({lat:Number(p.lat.toFixed(7)),lng:Number(p.lng.toFixed(7))});
  }
  import('maplibre-gl').then(M=>{
   if(cancelled||!element.current)return;
   const initial=latest.current.point;
   const m=new M.Map({container:element.current,style:mapStyle,center:[initial.lng,initial.lat],zoom:17,minZoom:10,maxZoom:20,dragRotate:false,pitchWithRotate:false,attributionControl:{compact:true}});map.current=m;
   m.addControl(new M.NavigationControl({showCompass:false}),'top-right');
   const dot=document.createElement('button');dot.type='button';dot.className='photo-spot-marker';dot.setAttribute('aria-label','Picture location. Drag to move, or use arrow keys.');
   const pin=new M.Marker({element:dot,draggable:true}).setLngLat([initial.lng,initial.lat]).addTo(m);marker.current=pin;
   pin.on('dragend',()=>{const p=pin.getLngLat();choose({lat:p.lat,lng:p.lng})});
   dot.addEventListener('keydown',event=>{
    const directions:Record<string,[number,number]>={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]};const delta=directions[event.key];if(!delta)return;
    event.preventDefault();event.stopPropagation();const p=m.project(pin.getLngLat()),next=m.unproject([p.x+delta[0],p.y+delta[1]]);choose({lat:next.lat,lng:next.lng});
   });
   m.on('click',event=>choose({lat:event.lngLat.lat,lng:event.lngLat.lng}));
   observer=new ResizeObserver(()=>m.resize());observer.observe(element.current);
  }).catch(()=>{if(!cancelled)setError('The map could not be opened. Close it and try again.')});
  return()=>{cancelled=true;observer?.disconnect();marker.current?.remove();marker.current=null;map.current?.remove();map.current=null};
 },[open]);
 useEffect(()=>{marker.current?.setLngLat([point.lng,point.lat])},[point.lng,point.lat]);
 return <div className="photo-spot-picker">
  <button type="button" className="pin-move" aria-expanded={open} disabled={disabled} onClick={()=>setOpen(value=>!value)}><MapPin size={14}/>{open?'Done moving pin':'Move pin on the map'}</button>
  {open&&<><p className="photo-spot-hint">Click the map or drag the blue dot to the exact spot.</p><div ref={element} className="photo-spot-map" role="region" aria-label="Edit picture location"/></>}
  {error&&<p className="form-error" role="alert">{error}</p>}
 </div>;
}
