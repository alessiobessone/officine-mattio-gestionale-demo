/** Responsabilità del modulo: Supporto applicativo: assembly summary.
 * API principali: assemblySummary, assemblySummaryHtml, copyAssemblySummary.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {materialLabel} from './material-management.js';
import {modelChoiceFields} from './component-model-choice.js';
import {componentUsed} from './used-components.js';
import {componentNotPresent} from './component-presence.js';
import {semanticFieldKey} from './catalog-identity.js';
import {visibleComponentKeys,technicalOrderSections} from './order-sections.js';
import {esc,cancelled} from './domain.js';
const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const keys=['GRUPPO','PEDIVELLA','CORONE','CASSETTA','RUOTE','CORPETTO','MANUBRIO'];
export function assemblySummary(fields={},substitutions={},record={}){
 if(cancelled(fields))return '';
 let current={...fields};
 for(const [key,draft]of Object.entries(substitutions))if(draft){current[key]=draft.value;current['NOTE '+key]=draft.note||'';}
 current=modelChoiceFields(current,{includeMounted:false});
 const kit=semanticFieldKey('TIPO',fields.TIPO)==='KIT TELAIO',visible=kit?visibleComponentKeys(fields,record):null;
 const selected=kit?[...new Set([...keys,...Object.entries(technicalOrderSections).filter(([title])=>title!=='Bici e telaio').flatMap(([,list])=>list)])].filter(key=>visible.has(key)):keys;
 return selected.filter(key=>!componentNotPresent(current,key)).map(key=>{
  const value=clean(current[key]),note=clean(current['NOTE '+key]);
  const detail=[value,note&&note.toLocaleLowerCase('it')!==value.toLocaleLowerCase('it')?note:''].filter(Boolean).join(' ');
  const text=detail||(componentAlreadyMounted(current,key)?materialLabel(key,current)+' GIA’ MONTATA':'');
  return (text&&kit&&!keys.includes(key)?materialLabel(key,fields)+': ':'')+text+(text&&componentUsed(current,key)?' (U)':'');
 }).filter(Boolean).join('; ');
}
export function assemblySummaryHtml(fields={},substitutions={},record={}){
 const text=assemblySummary(fields,substitutions,record);if(!text)return '';
 return localizedHtml`<section class="assembly-summary" aria-label="Riepilogo montaggio"><div class="split"><h3>Riepilogo montaggio</h3><button type="button" data-copy-assembly>Copia riepilogo</button></div><textarea readonly aria-label="Testo riepilogo montaggio" rows="3">${esc(text)}</textarea><small data-copy-assembly-status role="status" aria-live="polite">Pronto da copiare nell’altro gestionale.</small></section>`;
}
export async function copyAssemblySummary(root){
 const input=root.querySelector('.assembly-summary textarea');if(!input)return false;
 try{await navigator.clipboard.writeText(input.value);return true;}catch{
  input.focus();input.select();
  try{return !!input.ownerDocument.execCommand('copy');}catch{return false;}
 }
}
