/** Responsabilità del modulo: PDF: caricamento e gestione delle risorse; modulo pdf-loading.
 * API principali: loadPdfDocument.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {withNetworkDeadline} from './network-request.js';
// Stop a stalled worker, while retaining the generated PDF for download.
export const loadPdfDocument=task=>withNetworkDeadline(signal=>{signal.addEventListener('abort',()=>{void Promise.resolve(task.destroy()).catch(()=>{});},{once:true});return task.promise;});
