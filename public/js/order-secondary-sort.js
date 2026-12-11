/** Sort the visible secondary values using the same authorized data as the table. */
import {sortOrders,isoDate,amount} from './domain.js';
import {orderNoteCount} from './order-notes.js';
import {currentMissingText,legacyMissingText,legacyAlertHidden} from './material-management.js';
import {incompleteComponents} from './order-completeness.js';
import {pendingCommunicationTodos} from './order-todos.js';
import {boxCreated} from './box-state.js';
export function sortOrderResults(rows,key,direction,data={}){
 const count=(items,predicate)=>{const map=new Map();for(const item of items||[])if(predicate(item))map.set(item.order_id,(map.get(item.order_id)||0)+1);return map;};
 const todos=key==='todo-count'?count([...(data.todos||[]),...pendingCommunicationTodos()],t=>!t.deleted_at&&!t.completed_at):null;
 const documents=key==='attachment-count'?count(data.documents,d=>!d.deleted_at):null;
 const materials=new Map();if(['MANCA','incomplete-count'].includes(key))for(const m of data.materials||[]){if(!materials.has(m.order_id))materials.set(m.order_id,[]);materials.get(m.order_id).push(m);}
 return sortOrders(rows,key,direction,(r,k)=>{
  const f=r.fields,raw=String(f[k]??'').trim();
  if(k==='todo-count')return todos.get(r.id)||0;
  if(k==='attachment-count')return documents.get(r.id)||0;
  if(k==='note-count')return orderNoteCount(f);
  if(k==='incomplete-count')return incompleteComponents(f,r,materials.get(r.id)||[]).length;
  if(k==='MANCA')return [currentMissingText(r),legacyAlertHidden(r)?'':legacyMissingText(r)].filter(Boolean).join(' · ')||null;
  if(k==='STATO SCATOLA')return Number(boxCreated(f));
  if(k==='updated_at')return Date.parse(r.updated_at)||null;
  if(k==='DATA'||k==='DELIVERY')return isoDate(raw)||raw||null;
  if(k==='IMPORTO TOTALE ORDINE')return amount(raw);
  return raw||null;
 });
}
