/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-status-summary.
 * API principali: orderStatusSummary.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {esc} from './domain.js';
import {statusBadge} from './status-labels.js';
import {semanticFieldKey} from './catalog-identity.js';
import {catalogValueLabel} from './operational-status.js';
import {boxCreated} from './box-state.js';
export function orderStatusSummary(fields,colors,record={}){
 const timestamp=record?.last_modified_at||record?.updated_at||fields['DATA ULTIMA AZIONE'];
 const modified=new Date(timestamp||'');
 const modifiedText=Number.isFinite(modified.getTime())?modified.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
 const frame=['BICI COMPLETA','KIT TELAIO','SOLO TELAIO','GARANZIA'].includes(semanticFieldKey('TIPO',fields.TIPO));
 const card=(key,label,value,extra='')=>localizedHtml`<span class="order-status-card" data-summary-state="${esc(key)}"><small>${labelHtml(label)}</small><span class="order-status-value">${value}</span>${extra}</span>`;
 const frameDetails=[['Modello',fields.MODELLO],['Taglia',fields.TG]].filter(([,v])=>String(v||'').trim()).map(([label,value])=>localizedHtml`<span class="order-frame-detail"><small>${labelHtml(label)}</small><strong>${esc(value)}</strong></span>`).join('');
 return (frame?card('S','STATO MONTAGGIO',statusBadge('S',fields.S,colors)||'Non indicato')+
 card('STATO','STATO SCATOLA',statusBadge('STATO',fields.STATO,colors)||labelHtml('Non indicato'),localizedHtml`<span class="order-status-detail">Scatola creata: ${esc(boxCreated(fields)?'SÌ':'NO')}</span>`)+
 card('STATO TELAIO','STATO TELAIO',statusBadge('STATO TELAIO',fields['STATO TELAIO'],colors)||'Non indicato',frameDetails):'')+
 card('STATO KRETA','STATO KRETA',statusBadge('STATO KRETA',fields['STATO KRETA'],colors)||labelHtml('Non indicato'))+
 card('ULTIMA MODIFICA','ULTIMA MODIFICA',esc(modifiedText))+
 card('TIPO','TIPO ORDINE',fields.TIPO?esc(catalogValueLabel('TIPO',fields.TIPO)):labelHtml('Non indicato'))+
 (frame?card('TELAIO','NUMERO TELAIO',esc(fields.TELAIO||'Non indicato')):'');
}
