/** Responsabilità del modulo: Supporto applicativo: history.
 * API principali: historyActor, historyHtml.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,uiMarkup} from './i18n.js';
import {ORDER_OPERATOR_FIELDS,orderOperatorName} from './order-operators.js';
import {displayFieldValue} from './operational-status.js';
import {esc,orderFieldLabel} from './domain.js';
import {table} from './ui.js';
import {ORDER_NOTES_FIELD,orderNotesText} from './order-notes.js';
export function historyActor(entry){
 if(String(entry.actor_email||'').trim())return String(entry.actor_email).trim();
 return entry.actor?'Utente non più disponibile ('+String(entry.actor).slice(0,8)+')':'Sistema / importazione';
}
function changedFields(event){
 const {before,after}=event.details||{};
 if(event.event==='Importazione CSV Kreta' &&
    (typeof before==='string'||typeof after==='string') &&
    (before==null||typeof before==='string') &&
    (after==null||typeof after==='string')){
  const previous=before??'';
  const current=after??'';
  return previous===current?[]:[{key:'STATO KRETA',before:previous,after:current}];
 }
 if(!before||typeof before!=='object'||!after||typeof after!=='object')return [];
 return Object.keys(after).filter(key=>after[key]!==before[key])
  .map(key=>({key,before:before[key],after:after[key]}));
}
export function historySubstitutions(value){
 if(Array.isArray(value))return value.filter(e=>e&&typeof e==='object');
 if(value&&typeof value==='object')return Object.entries(value).map(([component,meta])=>({component,...(meta?.last||meta)})).filter(e=>e.mounted||e.before);
 return [];
}
export function historyHtml(history,operators=[]){
 const display=(key,value)=>key===ORDER_NOTES_FIELD ? localizedHtml`<pre class="history-notes">${esc(orderNotesText({[key]:value})||'—')}</pre>` : (ORDER_OPERATOR_FIELDS.includes(key)||key==='OPERATORE ULTIMO CHECKUP')&&value
  ? esc(orderOperatorName(operators,value))||localizedHtml`Utente non disponibile`
  : esc(displayFieldValue(key,value));
 return localizedHtml`<ul class="history">${history.map(h=>{const changes=changedFields(h);return localizedHtml`<li><strong>${esc(h.event)}</strong><p class="history-meta"><span>${new Date(h.created_at).toLocaleString('it-IT',{timeZone:'Europe/Rome'})}</span><span>Utente: <strong>${esc(historyActor(h))}</strong></span></p>${historySubstitutions(h.details?.substitutions).length?localizedHtml`<div class="history-substitutions">${historySubstitutions(h.details.substitutions).map(e=>localizedHtml`<p><strong>${esc(e.component)}</strong>: ${esc(e.before?.value)} → ${esc(e.mounted?.value)}<br>Montato il ${esc(e.installed_on)}${e.reason?localizedHtml(["<br>Motivo: ",""],esc(e.reason)):''}</p>`).join('')}</div>`:''}${changes.length?localizedHtml`<details><summary>Campi modificati</summary>${table(['Campo','Prima','Dopo'],changes.map(({key,before,after})=>[esc(orderFieldLabel(key)),display(key,before),display(key,after)]))}</details>`:''}</li>`;}).join('')||uiMarkup('<li>Nessuna modifica registrata.</li>')}</ul>`;}
