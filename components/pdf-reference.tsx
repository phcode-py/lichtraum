'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowUpRight,ChevronLeft,ChevronRight,Download,FileText,X} from 'lucide-react';
type PdfPage={getViewport:(options:{scale:number})=>{width:number;height:number};render:(options:object)=>{promise:Promise<void>;cancel:()=>void}};
type PdfDocument={numPages:number;getPage:(page:number)=>Promise<PdfPage>};
type PdfLibrary={GlobalWorkerOptions:{workerSrc:string};getDocument:(options:object)=>{promise:Promise<PdfDocument>;destroy:()=>Promise<void>}};
let library:Promise<PdfLibrary>|undefined;
function loadLibrary(){return library??=import(/* webpackIgnore: true */ String('/vendor/pdfjs/pdf.min.mjs')).then(module=>{module.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.min.mjs';return module})}
function PdfPageView({url,page=1,onPages}:{url:string;page?:number;onPages?:(count:number)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),container=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))setVisible(true)},{rootMargin:'200px'});if(container.current)observer.observe(container.current);return()=>observer.disconnect()},[]);
 useEffect(()=>{if(!visible)return;let disposed=false,task:ReturnType<PdfLibrary['getDocument']>|undefined,render:ReturnType<PdfPage['render']>|undefined;
  setError('');(async()=>{const pdf=await loadLibrary();if(disposed)return;const loading=pdf.getDocument({url,isEvalSupported:false});task=loading;const document=await loading.promise;if(disposed)return;onPages?.(document.numPages);const sheet=await document.getPage(page);if(disposed||!canvas.current)return;const base=sheet.getViewport({scale:1}),width=container.current?.clientWidth||600,viewport=sheet.getViewport({scale:Math.min(2,(width/base.width)*window.devicePixelRatio)});const node=canvas.current;node.width=viewport.width;node.height=viewport.height;const rendering=sheet.render({canvasContext:node.getContext('2d'),viewport});render=rendering;await rendering.promise})().catch(()=>{if(!disposed)setError('This PDF could not be displayed. Open the original document below.')});
  return()=>{disposed=true;render?.cancel();void task?.destroy()}
 },[url,page,visible,onPages]);
 return <div className="pdf-page-view" ref={container}>{error?<p role="status">{error}</p>:<canvas ref={canvas} aria-label={'PDF page '+page}/>}</div>;
}
function PdfReader({url,title,onClose}:{url:string;title:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[page,setPage]=useState(1),[pages,setPages]=useState(1);
 useEffect(()=>{const node=dialog.current;if(!node)return;node.showModal();return()=>node.close()},[]);
 return <dialog ref={dialog} className="pdf-reader" aria-label={title} onCancel={event=>{event.preventDefault();onClose()}}><header><span>{title}</span><div><a href={url} target="_blank" rel="noreferrer" download aria-label="Download PDF"><Download size={17}/></a><button type="button" aria-label="Close PDF" onClick={onClose}><X size={19}/></button></div></header><div className="pdf-reader-pages"><PdfPageView url={url} page={page} onPages={setPages}/></div><footer><div className="pdf-page-controls"><button type="button" aria-label="Previous PDF page" disabled={page===1} onClick={()=>setPage(value=>value-1)}><ChevronLeft size={17}/></button><span>{page} / {pages}</span><button type="button" aria-label="Next PDF page" disabled={page===pages} onClick={()=>setPage(value=>value+1)}><ChevronRight size={17}/></button></div><a href={url} target="_blank" rel="noreferrer">Open original PDF <ArrowUpRight size={13}/></a></footer></dialog>;
}
export default function PdfReference({url,title='PDF document'}:{url:string;title?:string}){
 const[open,setOpen]=useState(false);
 return <div className="paper-pdf-reference"><div className="paper-pdf-preview"><PdfPageView url={url}/><button type="button" className="paper-pdf-open" aria-label={'Open PDF: '+title} onClick={()=>setOpen(true)}><span><FileText size={14}/>PDF<ArrowUpRight size={13}/></span></button></div>{open&&createPortal(<PdfReader url={url} title={title} onClose={()=>setOpen(false)}/>,document.body)}</div>;
}
