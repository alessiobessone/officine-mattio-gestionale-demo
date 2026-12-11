/** Responsabilità del modulo: Supporto applicativo: operation receipts.
 * API principali: applyOperationReceipt.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {applySavedOrder} from './order-save-state.js';
export function applyOperationReceipt(data,action,result){if(!data||!result)return false;
 let applied=true;
 if(action==='order_row_preference_save'){if(!Array.isArray(result.types)||!Number.isInteger(result.version))throw Error('Preferenza salvata, ma conferma incompleta. Aggiorna prima di ripetere.');if(Number(data.order_row_preference?.version)>result.version){result.local_state_newer=true;return;}data.order_row_preference=result;}
 else if(action==='task_comm_save'&&result.communication?.id){if(Array.isArray(result.threads))data.agent_threads=result.threads;}
 else if(action==='nonconformity_update'&&Array.isArray(result.summary_orders)){const accepted=[];for(const saved of result.summary_orders){const temporary={...data};applySavedOrder(temporary,saved);data.orders=temporary.orders;if(!saved.local_state_newer)accepted.push(saved);}if(accepted.length&&typeof document!=='undefined')document.dispatchEvent(new CustomEvent('om-todo-summary-updated',{detail:{orders:accepted}}));}
 else if(action.startsWith('todo_')){if(!result.id||typeof result.title!=='string'||!Number.isFinite(Number(result.version)))throw Error('Attività salvata, ma conferma incompleta. Aggiorna prima di ripetere.');const current=(data.todos||[]).find(t=>t.id===result.id);if(current&&Number(current.version)>Number(result.version)){result.local_state_newer=true;return;}const {summary_orders,...todo}=result;data.todos=(data.todos||[]).some(t=>t.id===result.id)?data.todos.map(t=>t.id===result.id?todo:t):[todo,...(data.todos||[])];
 if(Array.isArray(summary_orders)){const accepted=[];for(const saved of summary_orders){const temporary={...data};applySavedOrder(temporary,saved);data.orders=temporary.orders;if(!saved.local_state_newer)accepted.push(saved);}if(accepted.length&&typeof document!=='undefined')document.dispatchEvent(new CustomEvent('om-todo-summary-updated',{detail:{orders:accepted}}));}}
 else if(['save_order','create_order','order_operator_complete','work_queue_move'].includes(action)&&result.order_state){const created=action==='create_order'&&!data.orders?.some(o=>o.id===result.id);applySavedOrder(data,result);if(created&&Number.isFinite(data.order_loading?.total))data.order_loading.total++;if(Array.isArray(data.order_loading?.numbering)){const fields=data.orders.find(o=>o.id===result.id)?.fields;if(fields){const row=data.order_loading.numbering.find(row=>row[0]===fields.ORDINE);if(row)row[1]=fields.DATA;else data.order_loading.numbering.push([fields.ORDINE,fields.DATA]);}}}
 else if(result.thread?.id){data.agent_threads=(data.agent_threads||[]).some(t=>t.id===result.thread.id)?data.agent_threads.map(t=>t.id===result.thread.id?{...t,...result.thread}:t):[result.thread,...(data.agent_threads||[])];}
 else if(['order_view_save','order_view_restore'].includes(action)&&result.id)data.order_views=[...(data.order_views||[]).filter(v=>v.id!==result.id),result];
 else applied=false;
 return applied&&!result.local_state_newer;
}
