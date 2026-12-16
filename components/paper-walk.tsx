'use client';
import {useState} from 'react';
import {Route} from 'lucide-react';
import type {Walk} from '@/lib/walks';
export default function PaperWalk({id,value,walks,available,onSaved}:{id:string;value:string;walks:Walk[];available:boolean;onSaved:(walkId:string)=>void}){
 const[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const walk=walks.find(w=>w.id===value);
 async function save(walkId:string){setBusy(true);setError('');try{const response=await fetch('/api/papers/walks',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({paperId:id,walkId})});const data=await response.json();if(!response.ok)throw Error(data.error||'The walk could not be assigned.');onSaved(data.walkId);setOpen(false)}catch(e){setError(e instanceof Error?e.message:'Please try again.')}finally{setBusy(false)}}
 return <section className="paper-walk"><button type="button" className="paper-walk-trigger" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><Route size={12}/>{walk?.title||'assign to a walk'}</button>{open&&<><select aria-label="Assign paper to a walk" value={value} disabled={busy||!available} onChange={e=>save(e.target.value)}><option value="">Without a walk</option>{walks.map(w=><option key={w.id} value={w.id}>{w.title||'Untitled walk'} · {new Date(w.startedAt).toLocaleDateString('en-GB',{timeZone:'Europe/Zurich'})}</option>)}</select>{!available&&<p className="paper-tag-status">Assigning walks needs Philipp’s one-time setup</p>}{error&&<p className="paper-error" role="alert">{error}</p>}</>}</section>;
}
