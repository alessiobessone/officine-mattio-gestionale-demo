/** Responsabilità del modulo: Supporto applicativo: sale status warning.
 * API principali: missingSaleStatus, confirmMissingSaleStatus.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {saleStatusApplicable,saleStatusValue} from './sale-status.js';
import {cancelled} from './domain.js';
import {showFieldError} from './order-field-errors.js';
export const missingSaleStatus=fields=>!cancelled(fields)&&saleStatusApplicable(fields)&&!saleStatusValue(fields);
export function confirmMissingSaleStatus(root,fields,confirm=message=>window.confirm(message)){
 if(!missingSaleStatus(fields))return true;
 const message='BICI VENDUTA: non hai compilato il campo.';
 showFieldError(root,{message,field:'BICI VENDUTA'});
 return confirm(message+' Vuoi salvare comunque? Annulla per compilare il campo.');
}
