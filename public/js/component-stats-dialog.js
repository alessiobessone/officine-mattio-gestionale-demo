/** Responsabilità del modulo: Anteprima del report filtrato, download e stampa nativa del medesimo PDF.
 * API principali: componentStatsPdfDialog. Revoca/account cambiati invalidano immediatamente l’output.
 */
import {localizedHtml,setInterfaceText,uiText} from './i18n.js';
import {state,client} from './data.js';
import {roleAllows} from './role-policy.js';
import {$,openDialog,run,download} from './ui.js';
import {loadModule} from './network-request.js';
import {loadPdfDocument} from './pdf-loading.js';
import {createComponentStatsPdf} from './component-stats-pdf.js';
import {printPdf} from './print-pdf.js';
const identity=()=>JSON.stringify([state.data?.profile?.email,state.data?.profile?.role,state.data?.profile?.agent,state.data?.profile?.read_only,Object.entries(state.data?.profile?.permissions||{}).sort(([a],[b])=>a.localeCompare(b))]);
export async function componentStatsPdfDialog(report){
 if(!roleAllows(state.data?.profile,'view:material-needs'))throw Error('Sezione statistiche componenti non abilitata.');
 const owner=identity(),account=state.data.profile.email;
 openDialog('Statistiche componenti · Stampa PDF',localizedHtml`<section class="component-stats-pdf"><p>Il PDF comprende tutti i risultati filtrati e il dettaglio degli ordini corrispondenti.</p><p data-stats-pdf-status role="status">Preparazione del PDF…</p><div class="actions" data-stats-pdf-navigation hidden><button type="button" data-stats-pdf-prev>Pagina precedente</button><label>Pagina<input type="number" min="1" step="1" value="1" data-stats-pdf-page></label><span data-stats-pdf-pages></span><button type="button" data-stats-pdf-next>Pagina successiva</button></div><div class="component-stats-pdf-preview"><canvas aria-label="Anteprima statistiche componenti" hidden></canvas></div></section>`,localizedHtml`<button type="button" data-stats-pdf-download disabled>Scarica PDF</button><button type="button" data-stats-pdf-print class="primary" disabled>Stampa</button>`);
 const dialog=$('#modal'),root=dialog.querySelector('.component-stats-pdf'),status=root.querySelector('[data-stats-pdf-status]'),navigation=root.querySelector('[data-stats-pdf-navigation]'),canvas=root.querySelector('canvas'),prev=root.querySelector('[data-stats-pdf-prev]'),next=root.querySelector('[data-stats-pdf-next]'),input=root.querySelector('[data-stats-pdf-page]'),print=dialog.querySelector('[data-stats-pdf-print]'),save=dialog.querySelector('[data-stats-pdf-download]');let closed=false,bytes=null,task=null,pdf=null,renderTask=null,page=1,paintEpoch=0;
 const active=()=>!closed&&dialog.open&&root.isConnected&&identity()===owner&&roleAllows(state.data?.profile,'view:material-needs');
 const invalidate=()=>{bytes=null;print.disabled=save.disabled=true;renderTask?.cancel();void Promise.resolve(task?.destroy()).catch(()=>{});canvas.width=canvas.height=0;};
 const check=()=>{if(!active()){invalidate();if(dialog.open&&root.isConnected)dialog.close();throw Error('Il contesto di accesso è cambiato. Riapri le statistiche.');}};
 const paint=async number=>{check();if(!pdf)return;const epoch=++paintEpoch;renderTask?.cancel();page=Math.max(1,Math.min(pdf.numPages,Math.trunc(Number(number))||1));input.value=String(page);prev.disabled=page===1;next.disabled=page===pdf.numPages;const source=await pdf.getPage(page);if(!active()||epoch!==paintEpoch)return;const base=source.getViewport({scale:1}),width=Math.max(260,Math.min(1050,canvas.parentElement.clientWidth)),ratio=Math.min(2,globalThis.devicePixelRatio||1),view=source.getViewport({scale:width/base.width*ratio});canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);canvas.hidden=false;renderTask=source.render({canvasContext:canvas.getContext('2d'),viewport:view});try{await renderTask.promise;if(active()&&epoch===paintEpoch)canvas.dataset.rendered='true';}catch(error){if(error.name!=='RenderingCancelledException')throw error;}};
 const filename='Statistiche componenti - '+report.generatedAt.slice(0,10)+'.pdf';
 print.onclick=()=>run(()=>{check();if(!bytes)throw Error('Attendi la preparazione del PDF.');return printPdf(bytes.slice(),filename,'landscape');},print);
 save.onclick=()=>run(()=>{check();if(!bytes)throw Error('Attendi la preparazione del PDF.');download(filename,new Blob([bytes],{type:'application/pdf'}));},save);
 prev.onclick=()=>run(()=>paint(page-1));next.onclick=()=>run(()=>paint(page+1));input.onchange=()=>run(()=>paint(input.value));
 const revoke=()=>{if(identity()!==owner&&dialog.open&&root.isConnected){invalidate();dialog.close();}};
 document.addEventListener('om-access-context',revoke);document.addEventListener('om-operation-status',revoke);document.addEventListener('om-dialog-rendered',revoke);
 const auth=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'&&String(session?.user?.email||'').toLowerCase()!==account.toLowerCase()){invalidate();dialog.close();}});
 dialog.addEventListener('close',()=>{closed=true;paintEpoch++;invalidate();document.removeEventListener('om-access-context',revoke);document.removeEventListener('om-operation-status',revoke);document.removeEventListener('om-dialog-rendered',revoke);auth?.data?.subscription?.unsubscribe();},{once:true});
 try{
  const result=await createComponentStatsPdf(report,{isCancelled:()=>!active()});if(!active())return;bytes=result;print.disabled=save.disabled=false;setInterfaceText(status,uiText(['PDF pronto. Puoi stampare o scaricare il documento.']));
  try{const viewer=await loadModule(()=>import('../vendor/pdfjs-4.10.38.min.mjs'));if(!active())return;viewer.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-worker-4.10.38.min.mjs';task=viewer.getDocument({data:bytes.slice(),isEvalSupported:false,disableFontFace:true,useSystemFonts:false});const loaded=await loadPdfDocument(task);if(!active())return;pdf=loaded;input.max=String(pdf.numPages);setInterfaceText(root.querySelector('[data-stats-pdf-pages]'),uiText(['di ',''],pdf.numPages));navigation.hidden=false;await paint(1);}catch(error){if(active()){navigation.hidden=true;setInterfaceText(status,uiText(['PDF pronto. Anteprima non disponibile su questo dispositivo: puoi stampare o scaricare il PDF.']));}}
 }catch(error){if(active()&&error.name!=='AbortError'){invalidate();setInterfaceText(status,uiText(['Preparazione interrotta: ',''],error.message));}}
}
