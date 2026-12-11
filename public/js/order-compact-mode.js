/** Responsabilità del modulo: Riepilogo essenziale dell’ordine per la modalità compatta. */
import {priorityBanner} from './order-priority.js';
import {hasOrderNotes,orderNoteLocationsHtml} from './order-notes.js';
import {incompleteBadge} from './order-completeness.js';
import {italianDate} from './date-format.js';
import {labelHtml,localizedHtml} from './i18n.js';
import {esc,orderFieldLabel} from './domain.js';
import {boxCreated} from './box-state.js';
import {statusBadge} from './status-labels.js';
import {catalogValueLabel} from './operational-status.js';
import {ORDER_OPERATOR_FIELDS,orderOperatorName,orderOperatorApplicable} from './order-operators.js';
import {componentSituationData} from './component-overview.js';
import {orderMissingHtml} from './material-management.js';

const workFields={
 officina:['S','OPERATORE MONTAGGIO','STATO TELAIO'],
 imballaggio:['OPERATORE IMBALLAGGIO','STATO SCATOLA','STATO','S','STATO TELAIO','OPERATORE MONTAGGIO','MONT/IMBAL']
};
const statuses=['S','STATO','STATO TELAIO','STATO KRETA'];
export function compactAssemblyOperator(fields,role,operators=[]){
 if(role!=='officina'||fields['MONTAGGIO COMPLETATO IL']||!fields['OPERATORE MONTAGGIO'])return '';
 const name=orderOperatorName(operators,fields['OPERATORE MONTAGGIO']);
 return name?localizedHtml`<small class="compact-order-operator">Operatore montaggio: ${esc(name)}</small>`:'';
}
export const compactCustomer=fields=>fields.CLIENTE?esc(fields.CLIENTE):labelHtml('Cliente non indicato');
export const compactAssemblyBadge=(fields,colors)=>statusBadge('S',fields.S,colors)||labelHtml(catalogValueLabel('S',fields.S)||'Non indicato');
export const compactFrameBadge=(fields,colors)=>statusBadge('STATO TELAIO',fields['STATO TELAIO'],colors)||labelHtml('Stato telaio non indicato');
export const compactWorkTitle=role=>role==='officina'?'Montaggio':role==='imballaggio'?'Verifica e imballaggio':'Avanzamento ordine';
export function compactWorkFields(role,fields,editable=[]){
 const keys=workFields[role]||['S','STATO TELAIO',...['STATO','STATO KRETA','MONT/IMBAL'].filter(key=>editable.includes(key))];
 return keys.filter(key=>{
  if(key==='OPERATORE MONTAGGIO'&&role==='imballaggio'&&!fields[key])return false;
  if(ORDER_OPERATOR_FIELDS.includes(key))return orderOperatorApplicable(fields,key);
  return key!=='MONT/IMBAL'||fields[key]||editable.includes(key);
 });
}
export function compactOrderField(fields,key,colors,operators){
 const raw=fields[key],label=key==='STATO'?'Stato scatola':key==='STATO SCATOLA'?'Scatola creata':orderFieldLabel(key);
 const value=statuses.includes(key)?statusBadge(key,raw,colors):key==='STATO SCATOLA'?labelHtml(boxCreated(fields)?'Sì':'No'):ORDER_OPERATOR_FIELDS.includes(key)&&raw?esc(orderOperatorName(operators,raw))||labelHtml('Utente non disponibile'):esc(raw||'');
 return localizedHtml`<div class="compact-order-value" data-order-field="${esc(key)}"><small>${labelHtml(label)}</small><div>${value||labelHtml('Non indicato')}</div></div>`;
}
export function compactOrderIdentity(fields,role){
 return localizedHtml`<section class="compact-order-bike" aria-label="Bici e telaio"><h3>${compactCustomer(fields)}</h3><dl>
  ${[['Numero ordine',fields.ORDINE],['Data ordine',italianDate(fields.DATA)],['Agente',fields.AGENTE],['DELIVERY',italianDate(fields.DELIVERY)||fields.DELIVERY],['Modello',fields.MODELLO],['Taglia',fields.TG],['Numero telaio',fields.TELAIO],['Tipo ordine',catalogValueLabel('TIPO',fields.TIPO)],['MEXAL',role==='imballaggio'?fields.OC:'']].filter(([,value])=>String(value||'').trim()).map(([label,value])=>localizedHtml`<div><dt>${labelHtml(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}
 </dl></section>`;
}
export function compactOrderNotes(fields,{synthetic=true}={}){
 return [['ATTENZIONE - NOTA SINTETICA','Nota sintetica'],['NOTE S','Note stato montaggio'],['NOTE STATO','Note stato scatola'],['NOTE','Nota precedente']]
  .filter(([key])=>(synthetic||key!=='ATTENZIONE - NOTA SINTETICA')&&String(fields[key]||'').trim())
  .map(([key,label])=>localizedHtml`<div class="compact-work-note"><strong>${labelHtml(label)}</strong><p>${esc(fields[key])}</p></div>`).join('');
}
export function compactOrderComponents(record,materials,role){
 if(role!=='officina'&&role!=='imballaggio')return '';
 const fields=record.fields;
 const rows=componentSituationData(fields,materials,record.group_present,record).filter(c=>c.value!=='—'||c.note||c.stateLabel);
 return localizedHtml`<div class="compact-order-materials">${rows.length?localizedHtml`<details class="form-section compact-order-components" ${role==='officina'?'open':''}><summary>${labelHtml(role==='officina'?'Componenti da montare':'Componenti da verificare')}</summary><dl>${rows.map(row=>localizedHtml`<div><dt>${esc(row.label)}</dt><dd>${esc(row.value)}${row.stateLabel?localizedHtml`<small>${labelHtml(row.stateLabel)}</small>`:''}${row.procured?localizedHtml`<small>GIÀ REPERITO</small>`:''}${row.customer?localizedHtml`<small>DEL CLIENTE</small>`:''}${row.used?localizedHtml`<small>USATO</small>`:''}${row.replaced?localizedHtml`<small>SOSTITUITO</small>`:''}${row.note?localizedHtml`<span class="compact-component-note">${esc(row.note)}</span>`:''}</dd></div>`).join('')}</dl></details>`:''}</div>`;
}

export function compactOrderAlerts(record,materials=[]){
 const f=record.fields;
 return localizedHtml`<div class="order-summary-priority" data-summary-attention ${hasOrderNotes(f)?'':'hidden'}><strong>Da tenere presente</strong><span data-summary-priority-text>${esc(f['ATTENZIONE - NOTA SINTETICA']||'')}</span><div class="order-summary-note-fields" data-summary-note-fields>${orderNoteLocationsHtml(f)}</div></div><section data-order-missing-slot>${orderMissingHtml(record,false,materials)}</section><section id="order-completeness">${incompleteBadge(f,record,materials,true)}</section>${priorityBanner(f)}`;
}

// Completed work disappears only from the department's operational list.
export function compactDepartmentPending(fields,role){
 if(!['officina','imballaggio'].includes(role))return true;
 return role==='officina'?!fields['MONTAGGIO COMPLETATO IL']&&!fields['CHECKUP COMPLETATO IL']:!fields['IMBALLAGGIO COMPLETATO IL'];
}
export function compactDepartmentOperator(fields,role,operators=[]){
 const key=role==='imballaggio'?'OPERATORE IMBALLAGGIO':'OPERATORE MONTAGGIO';
 const id=fields[key],name=id?orderOperatorName(operators,id):'';
 return localizedHtml`<span class="compact-work-assignment ${id?'is-assigned':''}">${id?localizedHtml`<strong>In lavorazione</strong> · ${esc(name)||labelHtml('Utente non disponibile')}`:labelHtml('Da prendere in carico')}</span>`;
}
