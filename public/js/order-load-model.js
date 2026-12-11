/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-load-model.
 * API principali: currentOrderYear, defaultOrderLoadFrom, validateOrderLoadFrom, orderDateIso, orderInLoadWindow, mergeOrderLoad, mergeUnchangedCatalogs (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {usesCompactOrders} from './role-policy.js';
// Loading bounds the server dataset; ordinary search/view filters stay independent.
export function currentOrderYear(now=new Date()){return Number(new Intl.DateTimeFormat('en',{timeZone:'Europe/Rome',year:'numeric'}).format(now));}
export const defaultOrderLoadFrom=()=>null;
export function validateOrderLoadFrom(value){if(value===null)return null;if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000-'))throw Error('Seleziona una data valida.');const date=new Date(value+'T12:00:00Z');if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==value)throw Error('Seleziona una data valida.');return value;}
export function orderDateIso(value){const raw=String(value||'').trim(),it=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);if(!it&&!/^\d{4}-\d{2}-\d{2}($|T)/.test(raw))return null;try{return validateOrderLoadFrom(it?`${it[3]}-${it[2]}-${it[1]}`:raw.slice(0,10));}catch{return null;}}
export const orderInLoadWindow=(order,from)=>from===null||!!orderDateIso(order.fields?.DATA)&&orderDateIso(order.fields.DATA)>=from;
export function mergeOrderLoad(previous,next,ids){
 if(!previous||!Array.isArray(ids))return next;
 const wanted=new Set(ids),result={...previous,...next};
 for(const key of ['orders','materials','documents','todos','tasks']){
  const old=previous[key]||[],incoming=(next[key]||[]).filter(row=>key==='orders'?wanted.has(row.id):!row.order_id||wanted.has(row.order_id)),byId=new Map(old.map(row=>[row.id,row]));
  result[key]=old.filter(row=>key==='orders'?!wanted.has(row.id):row.order_id&&!wanted.has(row.order_id));
  for(const row of incoming){const current=byId.get(row.id),version=r=>Number(r?.version??r?.revision??0);result[key].push(current&&version(current)>version(row)?current:row);}
 }
 // Section-scoped automation history is partial too; global rows are authoritative.
 if(Array.isArray(next.automation_runs))result.automation_runs=[...(previous.automation_runs||[]).filter(row=>row.order_id&&!wanted.has(row.order_id)),...next.automation_runs];
 return result;
}
export function mergeUnchangedCatalogs(data,previous){if(data.catalogs?.unchanged){if(!previous?.catalogs||data.catalogs.revision!==previous.catalogs.revision)throw Error('Tabelle non disponibili: aggiorna i dati.');data.catalogs=previous.catalogs;}return data;}

export const orderLoadProfileKey=profile=>JSON.stringify([profile?.email,profile?.role,profile?.agent,profile?.read_only,Object.entries(profile?.permissions||{}).sort(([a],[b])=>a.localeCompare(b))]);

// Scope the period to the Orders screen; archive searches and other sections use the full authorized source.
export function ordersForScreen(orders,selection){return !usesCompactOrders(selection.data?.profile)&&selection.page==='orders'&&selection.ordersFrom!=null&&!selection.searchAllOrders?orders.filter(order=>orderInLoadWindow(order,selection.ordersFrom)):orders;}
