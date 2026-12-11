/** Responsabilità del modulo: Supporto applicativo: frame number warning.
 * API principali: missingFrameNumber, confirmMissingFrame.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {missingFrameNumber} from './frame-number.js';
export {missingFrameNumber} from './frame-number.js';
import {showFieldError} from './order-field-errors.js';
export function confirmMissingFrame(root,fields,confirm=message=>window.confirm(message)){
 if(!missingFrameNumber(fields))return true;
 const message='Numero telaio mancante: questo tipo di ordine prevede un telaio.';
 showFieldError(root,{message,field:'TELAIO'});
 return confirm(message+' Vuoi salvare comunque? Annulla per inserire il numero telaio.');
}

// Shares geometry with the serial label; only warning colors and icon differ.
export function frameNumberNotice(fields={}){
 return missingFrameNumber(fields)?localizedHtml`<span class="order-model-frame order-frame-number-warning" data-frame-number-warning>⚠ TELAIO: MANCANTE</span>`:'';
}
