/** Responsabilità del modulo: Documenti: proiezioni e modelli; modulo document-preview.
 * API principali: previewKind, renamedFilename, renderAttachmentPreview.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText,setUiAttribute,setUiText,uiText} from './i18n.js';
import {loadPdfDocument} from './pdf-loading.js';
import {loadModule} from './network-request.js';
export function previewKind(doc){
 const mime=String(doc.mime_type||'').toLowerCase(),name=String(doc.filename||'').toLowerCase();
 if(mime==='application/pdf'||name.endsWith('.pdf'))return 'pdf';
 if(['image/jpeg','image/png','image/webp','image/gif','image/avif','image/bmp'].includes(mime)||/\.(jpe?g|png|webp|gif|avif|bmp)$/.test(name))return 'image';
 if(mime==='text/plain'||/\.(txt|csv|log)$/.test(name))return 'text';
 return 'download';
}
export function renamedFilename(original,value){
 const name=String(value||'').trim();if(!name||name.length>300||/[\\/\u0000-\u001f]/.test(name))throw Error('Indica un nome file valido, senza barre o caratteri speciali di controllo.');
 const ext=String(original).match(/\.[^./]+$/)?.[0]||'';
 if(ext&&!name.toLowerCase().endsWith(ext.toLowerCase()))throw Error('Mantieni l’estensione originale '+ext+'.');
 if(!ext&&name.includes('.'))throw Error('Mantieni il formato originale del file.');
 return name;
}
export async function renderAttachmentPreview(blob,doc,container,{signal}={}){
 const kind=previewKind(doc);let url='',task,disposed=false;
 const clear=()=>{disposed=true;if(url)URL.revokeObjectURL(url);task?.destroy().catch(()=>{});};
 signal?.addEventListener('abort',clear,{once:true});if(signal?.aborted){clear();return clear;}
 container.replaceChildren();
 if(kind==='image'){
  url=URL.createObjectURL(new Blob([blob],{type:blob.type.startsWith('image/')?blob.type:'image/'+(/\.jpe?g$/i.test(doc.filename)?'jpeg':doc.filename.split('.').at(-1))}));
  const image=document.createElement('img');image.src=url;image.alt=doc.title;image.className='attachment-image';container.append(image);
 }else if(kind==='text'){
  const pre=document.createElement('pre');pre.className='attachment-text';setInterfaceText(pre,(await blob.text()).slice(0,200000));if(disposed)return clear;container.append(pre);if(blob.size>200000){const warning=document.createElement('p');setUiText(warning,'… Anteprima limitata. Scarica il documento per leggerlo interamente.');container.append(warning);}
 }else if(kind==='pdf'){
  const viewer=await loadModule(()=>import('../vendor/pdfjs-4.10.38.min.mjs'));if(disposed)return clear;viewer.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-worker-4.10.38.min.mjs';
  const bytes=new Uint8Array(await blob.arrayBuffer());if(disposed)return clear;
  task=viewer.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useSystemFonts:false});
  try{
   const pdf=await loadPdfDocument(task);if(disposed)return clear;let index=1,busy=false;
   const controls=document.createElement('div');controls.className='attachment-pages';
   const prev=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span'),canvas=document.createElement('canvas');
   prev.type=next.type='button';setInterfaceText(prev,uiText(["← Pagina"]));setInterfaceText(next,uiText(["Pagina →"]));label.setAttribute('role','status');controls.append(prev,label,next);setUiAttribute(canvas,'aria-label',uiText(["Anteprima PDF ",""],doc.title));container.append(controls,canvas);
   const render=async()=>{if(disposed||busy)return;busy=true;prev.disabled=next.disabled=true;try{const page=await pdf.getPage(index),viewport=page.getViewport({scale:1.5});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;setInterfaceText(label,index+' / '+pdf.numPages);}finally{busy=false;prev.disabled=index===1;next.disabled=index===pdf.numPages;}};
   prev.onclick=()=>{if(index>1){index--;render().catch(e=>setUiText(label,e.message));}};next.onclick=()=>{if(index<pdf.numPages){index++;render().catch(e=>setUiText(label,e.message));}};await render();
  }catch(error){clear();throw error;}
 }else{const text=document.createElement('p');setInterfaceText(text,uiText(["Questo formato non ha un’anteprima disponibile nel browser. Usa Scarica per aprirlo con la sua applicazione."]));container.append(text);}
 return clear;
}
