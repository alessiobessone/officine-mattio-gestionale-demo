/** Responsabilità del modulo: Documenti multipli: selezione e avanzamento; modulo batch-order-documents-pdf.
 * API principali: appendOrderLabels, createBatchOrderDocuments.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {clientInstructionRows} from './client-instructions-model.js';
import {createOrderPdf,loadPdfLibraries} from './order-pdf.js';
import {activeMaterials} from './material-management.js';
import {batchDocumentCounts} from './batch-order-documents-model.js';
const MARGIN=8*72/25.4;
// Keep both labels on their original A4 sheet, with independent clipping and
// the same physical 8 mm safety margin as the single-order print flow.
export async function appendOrderLabels(target,bytes,{box=true,bike=true}={},P){
 if(!box&&!bike)return;
 const source=await P.PDFDocument.load(bytes),page=source.getPages()[0],{width,height}=page.getSize(),output=target.addPage([width,height]),scale=Math.min((width-2*MARGIN)/width,(height-2*MARGIN)/height),x=(width-width*scale)/2,y=(height-height*scale)/2;
 if(box&&bike){const embedded=await target.embedPage(page);output.drawPage(embedded,{x,y,width:width*scale,height:height*scale});}
 else{const bottom=box?height/2:0,top=bottom+height/2,embedded=await target.embedPage(page,{left:0,bottom,right:width,top});output.drawPage(embedded,{x,y:y+bottom*scale,width:width*scale,height:height/2*scale});}
}
export async function createBatchOrderDocuments(records,selection,{checkboxes='empty',clientInstructions={},materials=[],cache=new Map(),libraries,now=new Date(),isCancelled=()=>false,onProgress=()=>{},createPdf=createOrderPdf}={}){
 if(!['empty','filled'].includes(checkboxes))throw Error('Modalità scheda non valida.');
 const counts=batchDocumentCounts(records,selection);if(!counts.orders)throw Error('Seleziona almeno un documento.');
 const loaded=libraries||await loadPdfLibraries(),P=loaded.pdf,output=await P.PDFDocument.create(),pages=[];
 const check=()=>{if(isCancelled())throw Object.assign(Error('Preparazione annullata.'),{name:'AbortError'});};
 const source=async(record,kind)=>{const key=JSON.stringify([record.id,kind,kind==='scheda'?[checkboxes,clientInstructionRows(record.fields,clientInstructions)]:'labels']);if(!cache.has(key))cache.set(key,Promise.resolve().then(()=>createPdf(record.fields,kind,{libraries:loaded,clientInstructions,checkboxes,record,materials:activeMaterials(materials,record.id),now})).catch(error=>{cache.delete(key);throw Error('Ordine #'+record.fields.ORDINE+' · '+(kind==='scheda'?'scheda montaggio':kind==='telaio'?'telaio':'etichette')+': '+error.message);}));return cache.get(key);};
 let done=0;
 for(const record of records){
  check();const choice=selection[record.id]||{};if(!choice.card&&!choice.box&&!choice.bike&&!choice.frame)continue;
  if(choice.card){const data=await source(record,'scheda');check();const pdf=await P.PDFDocument.load(data),copied=await output.copyPages(pdf,pdf.getPageIndices());for(const [index,page]of copied.entries()){output.addPage(page);pages.push({id:record.id,number:record.fields.ORDINE,kind:'Scheda montaggio',part:index+1,total:copied.length});}}
  if(choice.box||choice.bike){const data=await source(record,'etichetta');check();await appendOrderLabels(output,data,choice,P);pages.push({id:record.id,number:record.fields.ORDINE,kind:choice.box&&choice.bike?'Etichette scatola e bici':choice.box?'Etichetta scatola':'Etichetta bici',part:1,total:1});}
  if(choice.frame){const data=await source(record,'telaio');check();const pdf=await P.PDFDocument.load(data),[page]=await output.copyPages(pdf,[0]);output.addPage(page);pages.push({id:record.id,number:record.fields.ORDINE,kind:'Telaio',part:1,total:1});}
  onProgress(++done,counts.orders);await new Promise(resolve=>setTimeout(resolve,0));
 }
 check();output.setTitle('Schede ed etichette · '+counts.orders+' ordini');output.setAuthor('Officine Mattio');const bytes=await output.save({useObjectStreams:true});check();return {bytes,pages,counts};
}
