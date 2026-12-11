/** Scalette: fase operativa, distinta dalla priorità manuale e dalla lettura Virtual Lab. */
import {operationalCode} from './operational-status.js';
import {semanticFieldKey} from './catalog-identity.js';
import {orderOperatorApplicable} from './order-operators.js';
export const queueLabel=department=>department==='officina'?'Montaggio':'Imballaggio';
export const queueOperatorField=department=>department==='officina'?'OPERATORE MONTAGGIO':'OPERATORE IMBALLAGGIO';
export function workQueuePhase(fields={}){
 const status=semanticFieldKey('STATO TELAIO',fields['STATO TELAIO']),code=operationalCode(fields.S);
 if(code==='ANN'||['VL) CONCLUSO','CONCLUSO','ANNULLATO'].includes(status))return null;
 for(const [department,frame,marker]of [['officina','VL) MONTAGGIO','MONTAGGIO COMPLETATO IL'],['imballaggio','VL) IMBALLAGGIO','IMBALLAGGIO COMPLETATO IL']])if(status===frame&&!fields[marker])return department;
 return null;
}
export const queueRoles=profile=>profile?.role==='god'?['officina','imballaggio']:[];

// Keep saved department additions and include the summary once in the editable draft.
export function queueDepartmentNote(note,summary){const saved=String(note||''),initial=String(summary||'').trim();return !initial?saved:!saved.trim()?initial:saved.includes(initial)?saved:initial+' - '+saved;}
