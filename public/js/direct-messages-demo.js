/** Responsabilità del modulo: Comunicazioni dirette tra utenti autorizzati; modulo direct-messages-demo.
 * API principali: directMessagesDemo.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {roleAllows,rolePermissionDefaults} from './role-policy.js';
import {validateDirectMessage,canDirectMessage,directMessageKey} from './direct-message-model.js';
export function directMessagesDemo(action,p,data,actor,threadMessages=new Map()){
 const profile=actor||data.profile;if(!canDirectMessage(profile))throw Error('Accesso alle comunicazioni non consentito.');
 data.direct_messages||=[];data.direct_reads||=[];const allowed=a=>a.enabled&&(a.role==='god'||rolePermissionDefaults(a.role,data.settings?.role_permissions?.[a.role])['view:agent-requests']===true);const email=profile.email,readKey=m=>email+':'+m.source+':'+m.id;
 const standalone=(data.task_communications||[]).filter(m=>!m.order_id&&(profile.role==='god'||m.author_email===email||m.audience?.includes(email))).map(m=>({source:'todo',id:m.id,title:m.title,body:m.body,author_email:m.author_email,audience:m.audience,created_at:m.created_at}));
 const orderMessages=(data.agent_threads||[]).flatMap(thread=>{
  const order=(data.orders||[]).find(row=>row.id===thread.order_id);
  const canOpen=order&&(roleAllows(profile,'view:orders')||roleAllows(profile,'view:reports'))&&
   (profile.role!=='agenti'||order.fields.AGENTE===profile.agent);
  return (threadMessages.get(thread.id)||[]).filter(m=>m.audience?.some(value=>!value.startsWith('@'))&&
   (profile.role==='god'||m.author_email===email||m.audience.includes(email))).map(m=>({
    source:'order',id:m.id,title:thread.title,body:m.body,author_email:m.author_email,audience:m.audience,created_at:m.created_at,
    ...(canOpen?{order_id:order.id,order_number:order.fields.ORDINE}:{})
   }));
 });
 const visible=()=>[...standalone,...orderMessages,...data.direct_messages.filter(m=>profile.role==='god'||m.author_email===email||m.audience.includes(email)).map(m=>({source:'message',id:m.id,title:m.title,body:m.body,author_email:m.author_email,audience:m.audience,created_at:m.created_at,parent_source:m.parent_source,parent_id:m.parent_id}))].map(({audience,...m})=>({...m,recipients:(audience||[])
  .filter(address=>address===email||m.author_email===email||profile.role==='god')
  .map(address=>address==='@office'?'Amministrazione':address==='@agent'?'Agente':address),
  unread:m.author_email!==email&&!data.direct_reads.includes(readKey(m))}));
 if(action==='direct_recipient_list')return structuredClone((data.access||[]).filter(allowed).map(a=>({email:a.email,name:[a.first_name,a.last_name].filter(Boolean).join(' ')||a.email})));
 if(action==='direct_inbox_seen'){for(const m of p.messages||[])if(visible().some(v=>v.source===m.source&&v.id===m.id))data.direct_reads.push(readKey(m));return{ok:true};}
 if(action==='direct_inbox_list'){
  const all=visible().sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id)||b.source.localeCompare(a.source));
  const unread=all.filter(m=>m.unread).length;
  if(p.summary===true)return{unread};
  const byKey=new Map(all.map(m=>[directMessageKey(m),m]));
  for(const row of all){
   if(!byKey.has(row.parent_source+':'+row.parent_id)){
    delete row.parent_source;
    delete row.parent_id;
   }
  }
  const contains=(value,query)=>value.toLowerCase().includes(String(query||'').trim().toLowerCase());
  const messages=all.filter(m=>contains(m.title+' '+m.body,p.query)&&contains(m.author_email,p.sender)&&
   (!p.recipient||m.recipients.some(recipient=>contains(recipient,p.recipient)))&&
   (p.direction!=='sent'||m.author_email===email)&&
   (p.direction!=='received'||m.author_email!==email&&m.recipients.includes(email))&&
   (!p.before||[m.created_at,m.id,m.source].join('|')<[p.before.created_at,p.before.id,p.before.source].join('|'))).slice(0,50);
  const included=new Set(messages.map(directMessageKey));
  const context=[];
  for(const row of messages){
   let parent=byKey.get(row.parent_source+':'+row.parent_id);
   while(parent&&!included.has(directMessageKey(parent))){
    included.add(directMessageKey(parent));
    context.push(parent);
    parent=byKey.get(parent.parent_source+':'+parent.parent_id);
   }
  }
  const last=messages.at(-1);
  return structuredClone({messages,context,unread,next:messages.length===50?{created_at:last.created_at,id:last.id,source:last.source}:null});
 }
 if(action==='direct_message_save'){const message=validateDirectMessage(p),old=data.direct_messages.find(m=>m.id===p.id);if(old){if(old.author_email!==email||old.body!==message.body||old.title!==message.title||JSON.stringify(old.audience)!==JSON.stringify(message.audience))throw Error('Identificativo comunicazione già utilizzato.');return{id:old.id,title:old.title,created_at:old.created_at};}if(message.audience.some(email=>!(data.access||[]).some(a=>a.email===email&&allowed(a))))throw Error('Destinatari del messaggio non validi.');if(message.parent_id&&!visible().some(m=>m.id===message.parent_id&&m.source===message.parent_source))throw Error('Comunicazione non disponibile.');const m={...message,author_email:email,created_at:new Date().toISOString()};data.direct_messages.unshift(m);return{id:m.id,title:m.title,created_at:m.created_at};}
 throw Error('Operazione non riconosciuta.');
}
