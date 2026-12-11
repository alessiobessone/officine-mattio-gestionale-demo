/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-columns-model.
 * API principali: ORDER_COLUMNS, DEFAULT_COLUMN_ORDER, normalizeColumnOrder, moveColumn, columnOrderChanged, columnLabel.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export const ORDER_COLUMNS=Object.freeze([['DATA','Data'],['ORDINE','Ordine'],['TIPO','Tipo ordine'],['S','Stato montaggio'],['STATO','Stato scatola'],['STATO TELAIO','Stato telaio'],['ATTENZIONE - NOTA SINTETICA','Nota sintetica'],['CLIENTE','Cliente'],['AGENTE','Agente'],['MODELLO','Modello / taglia / telaio'],['GRUPPO','Gruppo / Materiale'],['OC','MEXAL']].map(Object.freeze));
export const DEFAULT_COLUMN_ORDER=Object.freeze(ORDER_COLUMNS.map(([key])=>key));
export function normalizeColumnOrder(value){return [...new Set([...(Array.isArray(value)?value:[]).filter(key=>DEFAULT_COLUMN_ORDER.includes(key)),...DEFAULT_COLUMN_ORDER])];}
export function moveColumn(order,source,target,after=false){const keys=normalizeColumnOrder(order);if(source===target||!keys.includes(source)||!keys.includes(target))return keys;const rest=keys.filter(k=>k!==source);rest.splice(rest.indexOf(target)+(after?1:0),0,source);return rest;}
export const columnOrderChanged=value=>normalizeColumnOrder(value).some((key,i)=>key!==DEFAULT_COLUMN_ORDER[i]);
export const columnLabel=key=>ORDER_COLUMNS.find(([k])=>k===key)?.[1]||key;
