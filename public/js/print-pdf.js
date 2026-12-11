/** Responsabilità del modulo: Stampa: download e anteprima; modulo print-pdf.
 * API principali: printPdf.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {loadModule} from './network-request.js';
import {printOrderPdf} from './print-order.js';
// The print window opens synchronously in the click, before any rendering or download.
export const printPdf=(bytes,title,orientation='portrait')=>printOrderPdf(bytes,title,{orientation,render:async data=>(await loadModule(()=>import('./order-pdf.js'))).renderOrderPdfForPrint(data,{dpi:150})});
