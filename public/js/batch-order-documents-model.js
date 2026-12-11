/** Responsabilità del modulo: Documenti multipli: selezione e avanzamento; modulo batch-order-documents-model.
 * API principali: BATCH_DOCUMENT_TYPES, batchDocumentRecords, initialDocumentSelection, batchDocumentCounts, batchDocumentSignature.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {filteredOrders} from './order-results.js';
import {selectedOrderIds} from './order-view-model.js';
import {compareTableValues} from './table-sort.js';
export const BATCH_DOCUMENT_TYPES=[['card','Scheda montaggio'],['box','Etichetta scatola'],['bike','Etichetta bici'],['frame','Telaio']];
export function batchDocumentRecords(state){
 const ids=new Set(selectedOrderIds(state,state.onlySelectedOrders?filteredOrders(state):undefined)),work=state.page==='work',key=state[work?'workSortKey':'sortKey']||'ORDINE',direction=state[work?'workSortDirection':'sortDirection']||'desc';
 return structuredClone((state.data?.orders||[]).filter(o=>ids.has(o.id)).sort((a,b)=>compareTableValues(a.fields[key],b.fields[key],direction)));
}
export const initialDocumentSelection=records=>Object.fromEntries(records.map(o=>[o.id,{card:true,box:true,bike:true,frame:false}]));
export function batchDocumentCounts(records,selection){
 return records.reduce((n,o)=>{const s=selection[o.id]||{};n.cards+=Number(!!s.card);n.labels+=Number(!!s.box)+Number(!!s.bike);n.frames+=Number(!!s.frame);n.orders+=Number(!!(s.card||s.box||s.bike||s.frame));return n;},{cards:0,labels:0,frames:0,orders:0});
}
export const batchDocumentSignature=(records,selection,mode)=>JSON.stringify([mode,records.map(o=>[o.id,...BATCH_DOCUMENT_TYPES.map(([key])=>!!selection[o.id]?.[key])])]);
