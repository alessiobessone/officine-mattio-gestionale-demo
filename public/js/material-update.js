/** Responsabilità del modulo: Bozza di aggiornamento dopo sostituzione di materiale già comunicato; stesso archivio email, nessun invio automatico.
 * API principali: materialReplacementDraft.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {withRequiredBcc} from './mail-recipients.js';

export const MATERIAL_ORDERS_EMAIL='ufficio@example.invalid';
export function newlyArrivedMaterials(before,after){
 const missing=new Set(before.filter(row=>row.material_status==='missing').map(row=>row.id));
 return after.filter(row=>row.material_status==='arrived'&&missing.has(row.id));
}
export function materialReplacementDraft(order,material,sourceMail,replacement){
 const text=sourceMail.materials?.find(item=>item.id===material.id)?.text;
 if(sourceMail.status!=='sent'||sourceMail.kind!=='materiale'||!text||!replacement)return null;
 const message=`Aggiornamento materiale mancante per l’ordine #${order.fields.ORDINE||''}.\n\nIl componente ${text} non serve più perché sostituito da ${replacement}.`;
 return withRequiredBcc({to:sourceMail.draft.to,cc:sourceMail.draft.cc||'',bcc:sourceMail.draft.bcc||'',senderName:sourceMail.draft.senderName||'Officine Mattio',subject:`Aggiornamento materiale mancante - #${order.fields.ORDINE||''} - CLIENTE: ${order.fields.CLIENTE||''}`,body:message,communication_message:message,material_update:{material_id:material.id,source_mail_id:sourceMail.id,component:material.component_key,order_version:order.version,replacement_value:order.fields[material.component_key]}});
}
export function materialChangeDraft(order,material,sourceMail,previous,replacement,missing=false){
 const source=sourceMail?.status==='sent'&&sourceMail.kind==='materiale'?sourceMail:null;
 const text=source?.materials?.find(item=>item.id===material.id)?.text||previous;
 const message=`Aggiornamento materiale mancante per l’ordine #${order.fields.ORDINE||''}.\n\nIl componente ${text} non serve più perché sostituito da ${replacement}.`+(missing?`\n\nIl nuovo componente ${replacement} è comunque mancante: bisogna procurarlo.`:'');
 return withRequiredBcc({to:source?.draft.to||MATERIAL_ORDERS_EMAIL,cc:source?.draft.cc||'',bcc:source?.draft.bcc||'',senderName:source?.draft.senderName||'Officine Mattio',subject:`Aggiornamento materiale mancante - #${order.fields.ORDINE||''} - CLIENTE: ${order.fields.CLIENTE||''}`,body:message,communication_message:message,material_update:{material_id:material.id,source_mail_id:source?.id||null,component:material.component_key,order_version:order.version,replacement_value:order.fields[material.component_key],normal_change:true,replacement_missing:missing}});
}
