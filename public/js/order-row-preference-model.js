/** Responsabilità del modulo: unica preferenza personale per comprimere tipi ordine, separata da filtri e selezioni.
 * API principali: normalizeCollapsedTypes, initializeOrderRowPreference, orderRowExpanded, useSavedOrderRows, setAllOrderRows, overrideOrderRow.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {semanticFieldKey} from './catalog-identity.js';
export const normalizeCollapsedTypes=values=>[...new Set((Array.isArray(values)?values:[]).filter(value=>typeof value==='string').map(value=>semanticFieldKey('TIPO',value)).filter(Boolean))].sort();
export function initializeOrderRowPreference(state){
 const account=state.data?.profile?.email||'',version=Number(state.data?.order_row_preference?.version)||0;
 if(state.orderRowAccount!==account||state.orderRowPreferenceVersion!==version){state.orderRowAccount=account;state.orderRowPreferenceVersion=version;state.orderRowsMode='saved';state.orderRowsExpanded=true;state.orderRowOverrides={};}
}
export function orderRowExpanded(state,record){
 const id=record?.id;if(id&&Object.hasOwn(state.orderRowOverrides||{},id))return state.orderRowOverrides[id];
 if(state.orderRowsMode==='all')return state.orderRowsExpanded!==false;
 return !normalizeCollapsedTypes(state.data?.order_row_preference?.types).includes(semanticFieldKey('TIPO',record?.fields?.TIPO));
}
export function useSavedOrderRows(state){initializeOrderRowPreference(state);state.orderRowsMode='saved';state.orderRowOverrides={};}
export function setAllOrderRows(state,expanded){initializeOrderRowPreference(state);state.orderRowsMode='all';state.orderRowsExpanded=expanded;state.orderRowOverrides={};}
export function overrideOrderRow(state,id,expanded){initializeOrderRowPreference(state);state.orderRowOverrides={...state.orderRowOverrides,[id]:expanded};}
