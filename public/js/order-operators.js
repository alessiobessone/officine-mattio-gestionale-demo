/** Responsabilità del modulo: Operatori dell’ordine e risoluzione dei nomi dall’elenco utenti.
 * API principali: ORDER_OPERATOR_FIELDS, orderOperatorApplicable, orderOperatorName.
 */
import {localizedHtml} from './i18n.js';
import {operationalCode} from './operational-status.js';
import {semanticFieldKey} from './catalog-identity.js';

export const ORDER_OPERATOR_FIELDS=['OPERATORE MONTAGGIO','OPERATORE IMBALLAGGIO'];
export function orderOperatorApplicable(fields,key){
 const type=semanticFieldKey('TIPO',fields.TIPO);
 if(key===ORDER_OPERATOR_FIELDS[0])return ['BICI COMPLETA','GARANZIA'].includes(type);
 if(key!==ORDER_OPERATOR_FIELDS[1])return false;
 const frame=String(fields.TELAIO??'').trim().toUpperCase();
 return ['BICI COMPLETA','GARANZIA','KIT TELAIO','SOLO TELAIO','TELAIO'].includes(type)
  || !['','MANCA','-','—','NO','N/D','N/A'].includes(frame);
}
export const orderOperatorName=(operators,id)=>operators.find(user=>user.id===id)?.name;

export const WORK_COMPLETION_FIELDS=['MONTAGGIO COMPLETATO IL','IMBALLAGGIO COMPLETATO IL','CHECKUP COMPLETATO IL'];
export const CHECKUP_STATUS='CHECK-UP COMPLETO';
const checkup={field:ORDER_OPERATOR_FIELDS[0],status:CHECKUP_STATUS,marker:WORK_COMPLETION_FIELDS[2]};
const phases={
 officina:{field:ORDER_OPERATOR_FIELDS[0],status:'IN M',marker:WORK_COMPLETION_FIELDS[0]},
 imballaggio:{field:ORDER_OPERATOR_FIELDS[1],status:'IN IM',marker:WORK_COMPLETION_FIELDS[1]}
};
export const operatorPhase=role=>Object.hasOwn(phases,role)?phases[role]:null;
export function activeOperatorPhase(role,fields){
 if(role==='god')return (semanticFieldKey('STATO TELAIO',fields['STATO TELAIO'])!=='VL) MONTAGGIO'&&activeOperatorPhase('imballaggio',fields))||activeOperatorPhase('officina',fields);
 const phase=role==='officina'&&operationalCode(fields.S)===CHECKUP_STATUS?checkup:operatorPhase(role);
 const code=operationalCode(fields.S);
 return phase&&code&&code!=='SCA'&&(role==='officina'||phase.status===code)&&orderOperatorApplicable(fields,phase.field)?{...phase,status:code}:null;
}

// Saved completion markers still protect edits, including historical records.
export function orderWorkStatusLocked(fields,status=fields.S){
 const code=operationalCode(status);
 return !!code&&code!=='SCA'&&WORK_COMPLETION_FIELDS.some(key=>!!fields[key]);
}
export function orderNeedsWorkReview(fields,status=fields.S){
 if(!orderWorkStatusLocked(fields,status))return false;
 const frame=semanticFieldKey('STATO TELAIO',fields['STATO TELAIO']);
 const markers=frame==='VL) MONTAGGIO'?['MONTAGGIO COMPLETATO IL','CHECKUP COMPLETATO IL']:frame==='VL) IMBALLAGGIO'?['IMBALLAGGIO COMPLETATO IL']:[];
 return markers.some(key=>!!fields[key]);
}
export function orderWorkReviewBanner(fields){
 return orderNeedsWorkReview(fields)?localizedHtml`<div class="order-work-review" data-order-work-review role="note">⚠ LAVORO COMPLETATO · IN ATTESA DI VERIFICA</div>`:'';
}
