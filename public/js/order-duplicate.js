/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-duplicate.
 * API principali: canDuplicateOrder, duplicateOrderFields.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {ORDER_OPERATOR_FIELDS} from './order-operators.js';

export const canDuplicateOrder=profile=>profile?.role==='god'&&!profile.read_only;
// A duplicate is a new draft: saved communications, documents and audit data stay with the source.
export function duplicateOrderFields(source,editableFields){
 const excluded=new Set([...ORDER_OPERATOR_FIELDS,'ORDINE','DATA ULTIMA AZIONE','SCHEDA','ORDINE A','MAIL','VIRTUAL LAB','X','ANNOTAZIONI ORDINE','MONTAGGIO COMPLETATO IL','IMBALLAGGIO COMPLETATO IL','CHECKUP COMPLETATO IL','OPERATORE ULTIMO CHECKUP','DATA ULTIMO CHECKUP']);
 return {...Object.fromEntries(editableFields.filter(key=>!excluded.has(key)&&Object.hasOwn(source.fields,key)).map(key=>[key,source.fields[key]])),ORDINE:''};
}
