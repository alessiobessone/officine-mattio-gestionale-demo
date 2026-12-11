/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-search.
 * API principali: compileOrderSearch.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {exactOrderMatches} from './order-numbers.js';
import {ORDER_NOTES_FIELD,orderNotesText} from './order-notes.js';
import {compileSearch} from './text-search.js';
// Hash-prefixed numbers constrain ORDINE, never another field containing the digits.
const exactTerm=/^#\d+(?:-[a-z0-9]+)?$/i;
function exactGroups(raw){
 const input=raw.replace(/(^|\s)#\s+(\d+)/g,'$1#$2'),list=input.trim().split(/\s+/);
 let groups;
 if(list.length>1&&list.every(word=>/^#?\d{3,}(?:-[a-z0-9]+)?$/i.test(word)))groups=list.map(word=>[word]);
 else{groups=[[]];let word='',quote=false;const flush=()=>{if(word.trim())groups.at(-1).push(word.trim());word='';};for(const c of input){if(c==='"'){flush();quote=!quote;}else if(!quote&&/[;\r\n]/.test(c)){flush();if(groups.at(-1).length)groups.push([]);}else if(!quote&&/\s/.test(c))flush();else word+=c;}flush();groups=groups.filter(group=>group.length);}
 return groups.map(terms=>({numbers:terms.filter(term=>exactTerm.test(term)).map(term=>term.slice(1)),text:terms.filter(term=>!exactTerm.test(term)).map(term=>'"'+term+'"').join(' ')}));
}
export function orderSearchFields(fields={}){
 return {...fields,[ORDER_NOTES_FIELD]:orderNotesText(fields)};
}
export function orderHighlightQueries(query,orderNumber){
 const raw=String(query??'');
 if(!/#\s*\d/.test(raw))return {fields:raw,number:raw};
 const groups=exactGroups(raw).filter(group=>group.numbers.every(wanted=>exactOrderMatches(wanted,orderNumber)));
 const fields=groups.map(group=>group.text).filter(Boolean).join('; ');
 return {fields,number:[fields,...groups.flatMap(group=>group.numbers)].filter(Boolean).join('; ')};
}
export function compileOrderSearch(query){
 const raw=String(query??'');if(!/#\s*\d/.test(raw))return compileSearch(raw);
 const compiled=exactGroups(raw).map(group=>({...group,match:compileSearch(group.text)}));
 return (values,orderNumber)=>{const number=String(orderNumber??'').trim().replace(/^#\s*/,'');return compiled.some(group=>group.numbers.every(wanted=>exactOrderMatches(wanted,number))&&group.match(values));};
}
