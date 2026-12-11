/** Scheda cliente: anteprima condivisa, download e stampa dai dati autorizzati. */
import {state} from './data.js';
import {normField,esc} from './domain.js';
import {localizedHtml,uiMarkup} from './i18n.js';
import {openDialog,run,download} from './ui.js';
import {loadModule} from './network-request.js';
import {printPdf} from './print-pdf.js';
export const customerBikePdfButton=record=>record&&['BICI COMPLETA','KIT TELAIO','GARANZIA'].includes(normField('TIPO',record.fields.TIPO))?uiMarkup('<button type="button" data-customer-bike-pdf>PDF scheda cliente</button>'):'';
const bindings=new WeakMap();
export function bindCustomerBikePdf(root,record,dirty=()=>false){
 if(!root||!record)return;
 const previous=bindings.get(root);if(previous)root.removeEventListener('click',previous.handler);
 const context={busy:false};bindings.set(root,context);
 const current=()=>bindings.get(root)===context&&root.open&&root.id==='modal'&&root.querySelector('.order-editor')?.dataset.orderId===record.id;
 context.handler=event=>{
  const button=event.target.closest('[data-customer-bike-pdf]');if(!button||context.busy||!current())return;
  context.busy=true;
  run(async()=>{
   try{
   if(dirty())throw Error('Salva le modifiche all’ordine prima di creare la scheda cliente.');
   const saved=structuredClone(record),materials=structuredClone(state.data.materials.filter(row=>row.order_id===record.id));
   const {createCustomerBikePdf}=await loadModule(()=>import('./customer-bike-pdf.js'));
   const bytes=await createCustomerBikePdf(saved,{materials});
   if(!current())return;
   const name='Scheda cliente - Ordine '+String(saved.fields.ORDINE||'ordine').replace(/[^A-Za-z0-9_-]/g,'-')+'.pdf';
   openDialog('Scheda cliente',localizedHtml`<p>${esc(name)}</p><div data-customer-pdf-pages></div>`,uiMarkup('<button type="button" data-customer-pdf-print>Stampa</button><button type="button" data-customer-pdf-download>Scarica PDF</button>'));
   const modal=document.querySelector('#modal'),container=modal.querySelector('[data-customer-pdf-pages]');
   modal.querySelector('[data-customer-pdf-print]').onclick=()=>run(()=>printPdf(bytes.slice(),name,'landscape'));
   modal.querySelector('[data-customer-pdf-download]').onclick=()=>download(name,new Blob([bytes],{type:'application/pdf'}));
   const {renderOrderPdfForPrint}=await loadModule(()=>import('./order-pdf.js'));
   const images=await renderOrderPdfForPrint(bytes,{dpi:100});
   if(!container.isConnected||!modal.open)return;
   for(const [i,src] of images.entries()){const img=document.createElement('img');img.src=src;img.alt='Scheda cliente · pagina '+(i+1);img.style.cssText='display:block;width:100%;height:auto;margin:12px 0';container.append(img);}
   }finally{context.busy=false;}
  },button);
 };
 root.addEventListener('click',context.handler);
}
