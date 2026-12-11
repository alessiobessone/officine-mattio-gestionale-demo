/** Responsabilità del modulo: Supporto applicativo: box mexal warning.
 * API principali: missingBoxMexal, confirmBoxMexal.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {boxCreated} from './box-state.js';
import {showFieldError} from './order-field-errors.js';
export const missingBoxMexal=fields=>boxCreated(fields)&&!String(fields?.OC??'').trim();
export function confirmBoxMexal(root,fields,confirm=message=>window.confirm(message)){
 if(!missingBoxMexal(fields))return true;
 const message='Scatola creata: il campo MEXAL non è compilato.';
 showFieldError(root,{message,field:'OC'});
 return confirm(message+' Vuoi salvare comunque? Annulla per inserire MEXAL.');
}
