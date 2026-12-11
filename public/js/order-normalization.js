/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-normalization.
 * API principali: rebaseOrderDraft, inlineNormalizedNote, substitutionCatalogField, normalizedSubstitutionDraft.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {STANDARD_COMPONENTS} from './assembly-components.js';
// Rebase only untouched controls after a catalog operation refreshed the order.
export function rebaseOrderDraft(before,draft,latest){return Object.fromEntries(Object.entries(draft).map(([key,value])=>[key,String(value)===String(before[key]??'')?String(latest[key]??''):value]));}
export function inlineNormalizedNote(current,p,alreadyApplied,latest){if(p.note_mode==='replace')return p.note_text||'';if(p.note_mode==='append')return alreadyApplied?String(latest??''):[current,p.note_text].filter(Boolean).join('\n');return current||'';}

export const substitutionCatalogField=key=>STANDARD_COMPONENTS.includes(key)?'GRUPPO':key;
export const normalizedSubstitutionDraft=(draft,target,options)=>({...draft,value:target,note:inlineNormalizedNote(draft.note,options,false,'')});
