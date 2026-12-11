/** Responsabilità del modulo: Materiali: mancanze, arrivi e comunicazioni; modulo material-receipts.
 * API principali: RECEIPT_COMPONENTS, receiptCurrent, receiptSpecText, receiptChangeFieldsHtml, receiptChangeDraft, receiptPreviewHtml, receiptHistoryHtml (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {replacementCatalogTools} from './replacement-catalog.js';
import {labelHtml,localizedHtml,uiMarkup} from './i18n.js';
import {sortCatalogLabels} from './catalog-order-model.js';
import {onExtraComponent}from './extra-components.js';
import {operationalLabel} from './operational-status.js';
import {esc,ORDER_COMPONENTS} from './domain.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {componentGroup} from './component-groups.js';
import {materialLabel} from './material-management.js';
export const RECEIPT_COMPONENTS=['GRUPPO',...ORDER_COMPONENTS];
onExtraComponent(k=>{if(!RECEIPT_COMPONENTS.includes(k))RECEIPT_COMPONENTS.push(k);});
export function receiptCurrent(fields,key){return {value:STANDARD_COMPONENTS.includes(key)?'STANDARD':String(fields?.[key]||''),note:String(fields?.['NOTE '+key]||''),...(STANDARD_COMPONENTS.includes(key)?{group:componentGroup(fields,key)||String(fields?.GRUPPO||'')}: {})};}
export function receiptSpecText(spec={}){return [spec.value,spec.group?'Gruppo: '+spec.group:'',spec.note?'Note: '+spec.note:''].filter(Boolean).join(' · ')||'Non specificato';}
export function receiptChangeFieldsHtml(material,order,catalogs,key=material.component_key){
 const fixed=STANDARD_COMPONENTS.includes(key),current=receiptCurrent(order.fields,key),field=fixed?'GRUPPO':key,value=fixed?current.group:current.value;
 const options=[...new Set(['',...sortCatalogLabels(catalogs,field,(catalogs.values||[]).filter(v=>v.field===field&&v.status==='approved').map(v=>v.label)),value||''])];
 return `${material.component_key?'':localizedHtml`<label>Componente dell’ordine<select id="receipt-component"><option value="">Scegli il componente…</option>${RECEIPT_COMPONENTS.map(k=>localizedHtml`<option value="${esc(k)}" ${k===key?'selected':''}>${esc(materialLabel(k,order.fields))}</option>`).join('')}</select></label>`}${key?localizedHtml`<p class="subtle">Nell’ordine: <strong>${esc(receiptSpecText(current))}</strong></p><label>${labelHtml(fixed?'Gruppo del componente STANDARD ricevuto':'Componente specifico ricevuto')}<select id="receipt-value">${options.map(v=>localizedHtml`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(v||'Scegli…')}</option>`).join('')}</select></label>${replacementCatalogTools(field,key)}<label>Note del componente ricevuto<textarea id="receipt-component-note" maxlength="4000">${esc(current.note)}</textarea></label><label>Motivo del cambio (facoltativo)<input id="receipt-change-reason" maxlength="2000" placeholder="Es. specificato il modello alla ricezione"></label>`:''}`;
}
export function receiptChangeDraft(root,material){
 if(!root.querySelector('#receipt-change-enabled')?.checked)return null;
 const key=material.component_key||root.querySelector('#receipt-component')?.value,fixed=STANDARD_COMPONENTS.includes(key),choice=root.querySelector('#receipt-value')?.value||'';
 if(!RECEIPT_COMPONENTS.includes(key))throw Error('Scegli il componente dell’ordine da aggiornare.');if(!choice.trim())throw Error('Seleziona il componente specifico ricevuto.');
 return {component_key:key,value:fixed?'STANDARD':choice,...(fixed?{group:choice}:{}),note:root.querySelector('#receipt-component-note')?.value||'',reason:root.querySelector('#receipt-change-reason')?.value||''};
}
export function receiptPreviewHtml(material,order,change,complete){
 const current=change?receiptCurrent(order.fields,change.component_key):null;
 return localizedHtml`<section class="receipt-preview panel" aria-label="Anteprima ricezione"><h3>Prima di salvare</h3>${change?localizedHtml`<p><strong>${esc(materialLabel(change.component_key,order.fields))}</strong> · ordine #${esc(order.fields.ORDINE)}</p><dl><dt>Richiesta registrata</dt><dd>${esc(material.description)}</dd><dt>Specifica precedente</dt><dd>${esc(receiptSpecText(current))}</dd><dt>Specifica ricevuta</dt><dd><strong>${esc(receiptSpecText(change))}</strong></dd></dl><p>Il cambio aggiorna la specifica dell’ordine e conserva il prima/dopo nello storico della ricezione.</p>`:uiMarkup('<p>La specifica del componente rimane invariata.</p>')}<p>${labelHtml(complete?'La richiesta viene segnata come arrivata.':'La richiesta resta aperta come materiale mancante.')}${labelHtml(complete&&(change?.component_key||material.component_key)==='GRUPPO'?' Anche le mancanze dei componenti del gruppo vengono chiuse.':'')}</p></section>`;
}
export function receiptHistoryHtml(materials,key,fields={}){
 const events=materials.filter(m=>!key||m.component_key===key).flatMap(m=>(m.receipt_history||[]).map(e=>({...e,material_id:m.id}))).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
 if(!events.length)return '';
 return localizedHtml`<details class="receipt-history"><summary>Cambi alla ricezione · ${events.length}</summary>${events.map(e=>localizedHtml`<div><strong>${esc(materialLabel(e.component,fields))}</strong><p>Richiesto: ${esc(receiptSpecText(e.before))}<br>Ricevuto: <strong>${esc(receiptSpecText(e.received))}</strong></p>${e.request_description?localizedHtml`<small>Richiesta: ${esc(e.request_description)}</small>`:''}${e.reason?localizedHtml`<p>${esc(e.reason)}</p>`:''}<small>${esc(new Date(e.created_at).toLocaleString('it-IT',{timeZone:'Europe/Rome'}))} · ${esc(e.actor_email||'Utente registrato')}</small></div>`).join('')}</details>`;
}

export function receiptOrderSummaryHtml(order){
 const f=order.fields||{},data=[['Data',f.DATA],['Tipo ordine',f.TIPO],['Cliente',f.CLIENTE],['Agente',f.AGENTE],['Modello',f.MODELLO],['Telaio',f.TELAIO],['Taglia',f.TG],['Gruppo',f.GRUPPO],['Stato telaio',f['STATO TELAIO']],['Stato montaggio',operationalLabel(f.S)],['Montaggio/imballaggio',f['MONT/IMBAL']]];
 return localizedHtml`<section class="receipt-order-summary" aria-label="Riepilogo ordine"><strong class="receipt-order-number">Ordine #${esc(f.ORDINE)}</strong><dl>${data.filter(([,v])=>String(v??'').trim()).map(([label,value])=>localizedHtml`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${f['ATTENZIONE - NOTA SINTETICA']?localizedHtml`<p class="receipt-order-note"><strong>Nota sintetica:</strong> ${esc(f['ATTENZIONE - NOTA SINTETICA'])}</p>`:''}</section>`;
}
