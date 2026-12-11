/** Responsabilità del modulo: anteprima, stampa e download della scheda vuota senza dati ordine. */
import {localizedHtml,uiMarkup} from './i18n.js';
import {openDialog,run,download} from './ui.js';
import {printPdf} from './print-pdf.js';
export async function blankAssemblyDialog(){
 openDialog('Scheda montaggio vuota',localizedHtml`<p>Modello vuoto da compilare a mano, con una pagina di righe aggiuntive e spazio per note e firme.</p><div data-blank-preview></div>`,uiMarkup('<button type="button" data-blank-print disabled>Stampa</button><button type="button" data-blank-download disabled>Scarica PDF</button>'));
 const dialog=document.querySelector('#modal'),preview=dialog.querySelector('[data-blank-preview]'),print=dialog.querySelector('[data-blank-print]'),save=dialog.querySelector('[data-blank-download]');
 const {createOrderPdf,renderOrderPdf}=await import('./order-pdf.js');const bytes=await createOrderPdf({},'scheda',{blank:true});
 if(!dialog.open||!preview.isConnected)return;
 print.disabled=save.disabled=false;print.onclick=()=>run(()=>printPdf(bytes,'Scheda montaggio vuota'),print);save.onclick=()=>download('Scheda montaggio vuota.pdf',new Blob([bytes],{type:'application/pdf'}));
 preview.innerHTML=localizedHtml`<canvas role="img" aria-label="Anteprima scheda montaggio vuota"></canvas>`;await renderOrderPdf(bytes,preview.querySelector('canvas'));
}
