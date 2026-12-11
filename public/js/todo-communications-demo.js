/** Responsabilità del modulo: Attività: stato, azioni e comunicazioni; modulo todo-communications-demo.
 * API principali: taskCommunicationsDemo.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {todoMailContent} from './todo-mail-content.js';
import {withRequiredBcc} from './mail-recipients.js';
export async function taskCommunicationsDemo(action,p,data,call){
 const rows=data.task_communications||=[];const copy=v=>structuredClone(v);const todo=data.todos.find(t=>t.id===p.todo_id);
 const god=data.profile.role==='god',view=god||data.profile.permissions?.['view:todos']===true;
 if(!view)throw Error('Accesso alle comunicazioni ToDo non consentito.');
 if(action==='task_comm_list'){const list=rows.filter(c=>!p.todo_id||c.todo_id===p.todo_id).filter(c=>!p.before||c.created_at<p.before.created_at||c.created_at===p.before.created_at&&c.id<p.before.id).sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id)).slice(0,50);return {communications:copy(list),counts:[...new Set(rows.map(c=>c.todo_id))].map(todo_id=>({todo_id,total:rows.filter(c=>c.todo_id===todo_id).length,unread:0})),todo:copy(todo),next:list.length===50?{created_at:list.at(-1).created_at,id:list.at(-1).id}:null};}
 if(action==='task_comm_seen')return {seen:p.ids};
 if(data.profile.read_only)throw Error('Accesso temporaneamente in sola lettura.');
 if(action==='task_comm_save'){
  const old=rows.find(c=>c.id===p.id);if(old)return {communication:copy(old),threads:copy(data.agent_threads)};
  if(!todo||todo.deleted_at||todo.version!==p.version)throw Error('Attività cambiata: salva o aggiorna il ToDo prima di comunicare.');
  if(!p.title?.trim()||!p.body?.trim())throw Error('Inserisci oggetto e messaggio validi.');
  const order=data.orders.find(o=>o.id===todo.order_id),thread_id=order?crypto.randomUUID():null;
  if(order){await call('agent_thread_internal',{thread_id,id:p.id,order_id:order.id,title:p.title,body:p.body,audience:p.audience});const thread=data.agent_threads.find(t=>t.id===thread_id);Object.assign(thread,{todo_id:todo.id,todo_title:todo.title});}
  const c={id:p.id,todo_id:todo.id,todo_version:todo.version,todo_title:todo.title,order_id:todo.order_id||null,order_number:order?.fields.ORDINE||'',title:p.title.trim(),body:p.body.trim(),audience:p.audience||[],author_email:data.profile.email,author_name:data.profile.email,author_role:data.profile.role,thread_id,message_id:thread_id?p.id:null,created_at:new Date().toISOString(),unread:false,mails:[]};rows.unshift(c);return {communication:copy(c),threads:copy(data.agent_threads)};
 }
 const c=rows.find(c=>c.id===p.communication_id);if(!god||!c)throw Error('Comunicazione ToDo non disponibile.');
 if(action==='task_mail_get'){const m=c.mails.find(m=>m.id===p.id);if(!m)throw Error('Email non collegata alla comunicazione ToDo.');return copy(m);}
 if(action==='task_mail_context')return {communication:copy(c),todo:copy(data.todos.find(t=>t.id===c.todo_id))};
 if(action==='send_todo'){const content=todoMailContent(c,p.message),draft=withRequiredBcc({...p.draft,html:content.html,body:content.text});c.mails.push({id:p.id,subject:p.draft.subject,draft,status:'sent',created_at:new Date().toISOString()});if(c.order_id)data.mails.unshift({id:p.id,order_id:c.order_id,kind:'agente',draft,status:'sent',created_at:new Date().toISOString()});return {message:'DEMO: invio simulato. Nessuna email spedita.',status:'sent'};}
 if(action==='task_mail_resolve'){const m=c.mails.find(m=>m.id===p.id);if(m)m.status=p.resolution==='sent'?'sent':'failed';return {id:p.id};}
 throw Error('Operazione comunicazione ToDo non riconosciuta.');
}
