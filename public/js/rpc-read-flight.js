/** Responsabilità del modulo: Unifica letture RPC contemporanee identiche; una scrittura separa le generazioni, senza cache o retry.
 * API principali: createRpcReadFlight.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {createRefreshFlight} from './refresh-flight.js';
const shared=new Set(['profile','bootstrap','order_visibility_get','todo_unread_list','analytics_client_nationalities','catalog_data','clients_list','communications_list','order_communications','agent_thread_list','agent_thread_get','component_question_conversations','direct_inbox_list','direct_recipient_list','task_comm_list','order_work_todo_list','task_mail_context','task_mail_get','workshop_list','workshop_get','order_snapshot','material_mail_candidates','material_update_context']);
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
export function createRpcReadFlight(){const flight=createRefreshFlight();let generation=0;return {invalidate(){generation++;},run(scope,action,payload,load){return shared.has(action)?flight(JSON.stringify([scope,generation,action,canonical(payload)]),load):load();}};}
