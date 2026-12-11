/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-save-state.
 * API principali: applySavedOrder.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {readableOperationalData} from './operational-status.js';
import {registerOrderExtras} from './extra-components.js';
// Acknowledged writes must not depend on reloading every order afterwards.
export function applySavedOrder(data,saved){
 const snapshot=saved?.order_state,order=snapshot?.order;
 if(!snapshot)return false;
 if(snapshot.out_of_scope===true&&typeof saved.id==='string'&&Number.isInteger(snapshot.version)){
  const current=data.orders?.find(row=>row.id===saved.id);
  if(current&&current.version>snapshot.version){saved.local_state_newer=true;return true;}
  data.orders=(data.orders||[]).filter(row=>row.id!==saved.id);
  for(const key of ['materials','todos','documents','tasks','mails','agent_threads'])data[key]=(data[key]||[]).filter(row=>row.order_id!==saved.id);
  return true;
 }
 if(!order?.id||order.id!==saved.id||!order.fields||!Number.isFinite(Number(order.version))||['materials','todos','documents','tasks'].some(k=>!Array.isArray(snapshot[k])||snapshot[k].some(row=>row.order_id!==order.id)))throw Error('Ordine salvato, ma la conferma ricevuta è incompleta. Aggiorna i dati prima di salvare di nuovo.');
 const currentOrder=(data.orders||[]).find(o=>o.id===order.id);if(currentOrder&&Number(currentOrder.version)>Number(order.version)){saved.local_state_newer=true;return true;}
 const catalog=snapshot.catalogs||data.catalogs;
 readableOperationalData({catalogs:catalog,orders:[order]});registerOrderExtras(order.fields);
 data.orders=data.orders.some(o=>o.id===order.id)?data.orders.map(o=>o.id===order.id?order:o):[order,...data.orders];
 const captured=Date.parse(snapshot.captured_at||order.updated_at||'');
 for(const key of ['materials','todos','documents','tasks']){const existing=data[key]||[],byId=new Map(existing.map(row=>[row.id,row])),incomingIds=new Set(snapshot[key].map(row=>row.id)),stamp=row=>Date.parse(row.updated_at||row.created_at||''),rank=row=>Number(row.version??row.revision??0);const merged=new Map(existing.filter(row=>row.order_id!==order.id||!incomingIds.has(row.id)&&Number.isFinite(captured)&&stamp(row)>captured).map(row=>[row.id,row]));for(const row of snapshot[key]){const current=byId.get(row.id);merged.set(row.id,current&&(rank(current)>rank(row)||stamp(current)>stamp(row))?current:row);}data[key]=[...merged.values()];}
 data.catalogs=catalog;return true;
}
