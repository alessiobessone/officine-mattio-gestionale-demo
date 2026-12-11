/** Responsabilità del modulo: Riepilogo PDF su selezione autorizzata; carica il generatore solo su richiesta e conserva lo snapshot di stampa.
 * API principali: selectedOrdersPdfDialog.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {selectedDocumentSnapshot} from './document-snapshot.js';
import {labelHtml,localizedHtml,setInterfaceText,uiMarkup,uiText} from './i18n.js';
import {loadPdfDocument} from './pdf-loading.js';
import {loadModule} from './network-request.js';
import {networkFetch} from './network-request.js';
import {printPdf} from './print-pdf.js';
import {state,canMoney} from './data.js';
import {filteredOrders} from './order-results.js';
import {selectedOrderIds} from './order-view-model.js';
import {compareTableValues} from './table-sort.js';
import {esc} from './domain.js';
import {$,openDialog,run,download} from './ui.js';

/** Capture authorized data before loading heavy PDF code; cancellation keeps the existing editor untouched. */
export async function selectedOrdersPdfDialog({compact=false,orderId='',agentSituation=false}={}){
 const ids=new Set(orderId?[orderId]:selectedOrderIds(state,state.onlySelectedOrders?filteredOrders(state):undefined)),work=state.page==='work',key=state[work?'workSortKey':'sortKey']||'ORDINE',direction=state[work?'workSortDirection':'sortDirection']||'desc';
 const records=state.data.orders.filter(o=>ids.has(o.id)).sort((a,b)=>compareTableValues(a.fields[key],b.fields[key],direction));
 if(!records.length)throw Error('Seleziona almeno un ordine dall’elenco.');
 const snapshot=selectedDocumentSnapshot(records,state.data.materials||[],state.data.todos||[]),showMoney=!agentSituation&&canMoney(),account=JSON.stringify(state.data.profile);
 openDialog((agentSituation?'SITUAZIONE ORDINE per AGENTE':compact?'PDF RIEPILOGO':records.length===1?'STAMPA ORDINE':'STAMPA ORDINI')+(agentSituation?' · #'+records[0].fields.ORDINE:' · '+records.length+' ordini'),localizedHtml`<p>${labelHtml(agentSituation?'PDF per l’agente con stati, materiale e note dell’ordine. Non include importi o attività personali.':compact?'Elenco compatto dei dati principali: ordine e data, cliente e agente, bici e telaio, gruppo, stati e nota sintetica.':'Dettaglio degli ordini selezionati, con componenti, note e mancanze. Per un singolo ordine include la Situazione componenti con i suoi raggruppamenti e colori.')} La sequenza segue l’ordinamento dell’elenco, anche nelle altre pagine o fuori dai filtri attuali.</p><p class="subtle">${labelHtml(compact?'PDF A4 orizzontale: più ordini per pagina, con intestazioni ripetute.':'Ogni ordine inizia su una nuova pagina A4; i contenuti lunghi proseguono senza essere tagliati.')} Dati salvati al momento della creazione.</p><p role="status" id="selected-pdf-progress">Preparazione del PDF…</p><div id="selected-pdf-tools" class="actions" hidden><button type="button" id="selected-pdf-print">Stampa</button><button type="button" id="selected-pdf-download" class="primary">Scarica PDF</button><button type="button" id="selected-pdf-prev">←</button><label>Pagina<input type="number" id="selected-pdf-page" min="1" value="1" inputmode="numeric" style="width:80px"></label><span id="selected-pdf-count"></span><button type="button" id="selected-pdf-next">→</button></div><div id="selected-pdf-preview"><canvas aria-label="Anteprima riepilogo ordini" style="width:100%;height:auto;display:none"></canvas></div>`);
 const dialog=$('#modal'),progress=$('#selected-pdf-progress'),tools=$('#selected-pdf-tools'),canvas=$('#selected-pdf-preview canvas'),previous=$('#selected-pdf-prev'),next=$('#selected-pdf-next'),pageInput=$('#selected-pdf-page');
 let closed=false,task,pdf,bytes,busy=false,current=1;
 dialog.addEventListener('close',()=>{closed=true;void task?.destroy();},{once:true});
 const isActive=()=>!closed&&dialog.open&&document.contains(progress)&&JSON.stringify(state.data?.profile)===account&&(!agentSituation||records.every(record=>state.data?.orders.some(order=>order.id===record.id)));
 try{
  const logo=await networkFetch('/assets/officine-mattio-logo.svg').then(r=>r.ok?r.text():'').catch(()=>'');
  if(!isActive())return;
  const generator=compact?(await loadModule(()=>import('./order-list-pdf.js'))).createOrderListPdf:(await loadModule(()=>import('./order-summary-pdf.js'))).createSelectedOrdersPdf;
  if(!isActive())return;
  bytes=await generator(snapshot.records,{materials:snapshot.materials,todos:agentSituation?[]:snapshot.todos,showMoney,agentSituation,logoSvg:logo,isCancelled:()=>!isActive(),onProgress:(done,total)=>{if(isActive())setInterfaceText(progress,uiText(["Preparati "," / "," ordini…"],done,total));}});
  if(!isActive())return;
  const name=agentSituation?'Situazione ordine per agente - '+String(records[0].fields.ORDINE||'senza numero').replace(/[^a-zA-Z0-9._-]/g,'_')+'.pdf':(compact?'PDF riepilogo - ':'Stampa ordini - ')+records.length+' ordini - '+new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'})+'.pdf';
  $('#selected-pdf-print').onclick=()=>run(()=>isActive()?printPdf(bytes,name,compact?'landscape':'portrait'):undefined,$('#selected-pdf-print'));
  $('#selected-pdf-download').onclick=()=>{if(isActive())download(name,new Blob([bytes],{type:'application/pdf'}));};tools.hidden=false;
  setInterfaceText(progress,uiText(["PDF pronto. Premi Stampa oppure Scarica PDF."]));
  try{
   const viewer=await loadModule(()=>import('../vendor/pdfjs-4.10.38.min.mjs'));if(!isActive())return;viewer.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-worker-4.10.38.min.mjs';
   task=viewer.getDocument({data:bytes.slice(),isEvalSupported:false,disableFontFace:true,useSystemFonts:false});pdf=await loadPdfDocument(task);if(!isActive()){await task.destroy();return;}
   pageInput.max=String(pdf.numPages);setInterfaceText($('#selected-pdf-count'),uiText(["di ",""],pdf.numPages));
   const render=async number=>{if(busy||!isActive())return;busy=true;previous.disabled=next.disabled=pageInput.disabled=true;try{current=Math.max(1,Math.min(pdf.numPages,Math.trunc(Number(number))||1));pageInput.value=String(current);const page=await pdf.getPage(current),size=page.getViewport({scale:1}),width=Math.max(280,Math.min(840,canvas.parentElement.clientWidth)),ratio=Math.min(2,globalThis.devicePixelRatio||1),view=page.getViewport({scale:width/size.width*ratio});canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);canvas.style.display='block';await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;}finally{busy=false;previous.disabled=current<=1;next.disabled=current>=pdf.numPages;pageInput.disabled=false;}};
   previous.onclick=()=>run(()=>render(current-1));next.onclick=()=>run(()=>render(current+1));pageInput.onchange=()=>run(()=>render(pageInput.value));await render(1);
  }catch{if(isActive()){setInterfaceText(progress,uiText(["PDF pronto da scaricare. Anteprima non disponibile su questo dispositivo."]));previous.hidden=next.hidden=pageInput.parentElement.hidden=true;}}
 }catch(error){if(isActive()){progress.innerHTML=localizedHtml(["<span role=\"alert\">","</span>"],esc(error.message));throw error;}}
}
