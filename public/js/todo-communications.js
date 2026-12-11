/** Responsabilità del modulo: Attività: stato, azioni e comunicazioni; modulo todo-communications.
 * API principali: todoCommunicationButton, refreshTaskCommunications, taskCommunicationDialog.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {mailPeopleHtml} from './mail-addresses.js';
import {archivedCommunicationHtml} from './order-communications.js';
import {labelHtml,localizedHtml,languageFlags,setUiText,uiText,translate} from './i18n.js';
import {state,rpc,api,isAdmin,isReadOnly,isTestEnvironment} from './data.js';
import {esc} from './domain.js';
import {audienceControls,internalAudienceControls,messageEmailStatus} from './message-channels.js';
import {componentConversationDialog} from './agent-threads.js';
import {withRequiredBcc,recipientGreeting} from './mail-recipients.js';
import {todoMailContent} from './todo-mail-content.js';
import {download} from './ui.js';
import {registerUpdateGuard} from './update-safety.js';
let counts=[],account='',loading=false;
const canView=()=>state.data?.profile&&(state.data.profile.role==='god'||state.data.profile.permissions?.['view:todos']===true);
const canWrite=()=>canView()&&!isReadOnly()&&['god','officina','imballaggio','spedizione'].includes(state.data.profile.role);
export function todoCommunicationButton(t){return canView()?localizedHtml`<button type="button" data-task-communications="${esc(t.id)}">Comunicazioni <span data-task-count="${esc(t.id)}"></span></button>`:'';}
function drawCounts(){for(const el of document.querySelectorAll('[data-task-count]')){const count=counts.find(c=>c.todo_id===el.dataset.taskCount);setUiText(el,count?.total?uiText(['· ','', ''],count.total,count.unread?uiText([' · ',' da leggere'],count.unread):''):'');}}
export async function refreshTaskCommunications(){if(!canView())return;const actor=state.data.profile.email;if(account!==actor){account=actor;counts=[];}if(loading)return;loading=true;try{const r=await rpc('task_comm_list');if(state.data?.profile?.email===actor){counts=r.counts||[];drawCounts();document.dispatchEvent(new CustomEvent('om-task-communications-updated'));}}finally{loading=false;}}
const changed=()=>document.dispatchEvent(new CustomEvent('om-communications-changed'));
function dialog(title,html){const previous=document.activeElement,el=document.createElement('dialog');el.className='component-conversation-modal task-communications-modal';el.innerHTML=localizedHtml`<div class="sheet-head"><h2>${labelHtml(title)}</h2><div class="dialog-language-tools">${languageFlags()}</div><button type="button" data-task-close aria-label="Chiudi">✕</button></div><div class="sheet-body"><div data-task-error role="alert"></div>${html}</div>`;document.body.append(el);el.showModal();let busy=false;let dirty=()=>false;const guard=registerUpdateGuard(el,()=>busy||dirty());const close=()=>{if(busy)return;if(dirty()&&!confirm(translate('Ci sono modifiche non salvate. Chiudere senza salvare?')))return;el.close();};el.querySelector('[data-task-close]').onclick=close;el.addEventListener('cancel',e=>{e.preventDefault();close();});el.addEventListener('close',()=>{guard();el.remove();previous?.isConnected&&previous.focus({preventScroll:true});},{once:true});const run=async(button,fn)=>{if(busy)return;busy=true;if(button)button.disabled=true;setUiText(el.querySelector('[data-task-error]'),'');try{if(state.data?.profile?.email!==actor)throw Error('Account cambiato durante l’operazione.');return await fn();}catch(e){setUiText(el.querySelector('[data-task-error]'),e.message||String(e));}finally{busy=false;if(button?.isConnected)button.disabled=false;}};const actor=state.data.profile.email;return {el,run,setDirty:fn=>dirty=fn,actor};}
const date=value=>new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'});
export async function taskCommunicationDialog(id){
 const t=state.data?.todos?.find(t=>t.id===id);if(!t||!canView())return;
 const current=state.data.orders.find(o=>o.id===t.order_id);
 const box=dialog('Comunicazioni sull’attività',localizedHtml`<p><strong>${esc(t.title)}</strong>${current?localizedHtml` · Ordine #${esc(current.fields.ORDINE)}`:''}</p><p class="subtle">Qui trovi i messaggi interni del ToDo e lo stato delle relative email.</p><div class="actions"><button type="button" data-task-refresh>Aggiorna</button><button type="button" data-task-export>Esporta storico JSON</button></div><h3>Storico del ToDo</h3><p data-task-status role="status" class="alert success" hidden></p><section data-task-history></section><button type="button" data-task-more hidden>Carica precedenti</button>${canWrite()&&!t.deleted_at?localizedHtml`<form data-task-compose><h3>Nuovo messaggio interno</h3><label>Oggetto<input name="title" maxlength="180" required value="${esc(t.title.slice(0,180))}"></label><label>Messaggio<textarea name="body" maxlength="8000" required rows="5"></textarea></label>${internalAudienceControls(t.order_id,[])}<button type="submit" class="primary">Salva messaggio interno</button></form>`:''}`);
 const {el,run}=box;
 const status=el.querySelector('[data-task-status]');
 const showStatus=message=>{setUiText(status,message);status.hidden=false;};
 let rows=[],next=null,messageId=crypto.randomUUID(),saved=false;const form=el.querySelector('[data-task-compose]');box.setDirty(()=>!!form&&!saved&&(form.elements.namedItem("body").value.trim()||form.elements.namedItem("title").value!==t.title.slice(0,180)));
 const draw=()=>{el.querySelector('[data-task-history]').innerHTML=rows.map(c=>localizedHtml`<article class="panel" data-task-communication="${esc(c.id)}"><div class="message-channel channel-internal">Messaggio interno</div><h4>${esc(c.title)}</h4><small>${esc(date(c.created_at))} · ${esc(c.author_name||c.author_email)}${c.order_number?localizedHtml` · Ordine #${esc(c.order_number)}`:''}</small><p style="white-space:pre-wrap">${esc(c.body)}</p>${c.thread_id?localizedHtml`<button type="button" data-task-thread="${esc(c.thread_id)}">Apri messaggi e risposte sull’ordine</button>`:''}${isAdmin()?localizedHtml`<button type="button" data-task-email="${esc(c.id)}">Prepara email da questo messaggio</button>`:''}${(c.mails||[]).map(m=>localizedHtml`<div class="message-linked-email"><strong class="message-email-state state-${esc(m.status)}">${labelHtml(messageEmailStatus[m.status]||m.status)}</strong> · ${esc(m.subject||'')} · ${esc(date(m.created_at))}${isAdmin()?localizedHtml`<button type="button" data-task-mail-open="${esc(m.id)}" data-task-comm="${esc(c.id)}">Apri email</button>`:''}${isAdmin()&&['sending','unknown'].includes(m.status)?localizedHtml`<button type="button" data-task-resolve="${esc(m.id)}" data-task-comm="${esc(c.id)}">Verifica esito</button>`:''}${isAdmin()&&m.draft?mailPeopleHtml(m):''}</div>`).join('')}</article>`).join('')||localizedHtml`<p class="subtle">Nessuna comunicazione.</p>`;el.querySelector('[data-task-more]').hidden=!next;};
 const load=async(more=false)=>{const r=await rpc('task_comm_list',{todo_id:id,...(more&&next?{before:next}:{})});if(!el.isConnected||state.data?.profile?.email!==box.actor)return;rows=more?[...rows,...r.communications]:r.communications;next=r.next;counts=r.counts||[];drawCounts();draw();const unread=rows.filter(c=>c.unread).map(c=>c.id);if(unread.length)await rpc('task_comm_seen',{ids:unread.slice(0,50)});};
 el.querySelector('[data-task-refresh]').onclick=e=>run(e.target,()=>load());el.querySelector('[data-task-more]').onclick=e=>run(e.target,()=>load(true));
 el.querySelector('[data-task-export]').onclick=e=>run(e.target,async()=>{let all=[],cursor=null;do{const r=await rpc('task_comm_list',{todo_id:id,...(cursor?{before:cursor}:{})});all.push(...r.communications);cursor=r.next;}while(cursor);download('comunicazioni-todo-'+id+'.json',new Blob([JSON.stringify({exported_at:new Date().toISOString(),todo_id:id,communications:all},null,2)],{type:'application/json'}));});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-task-thread],[data-task-email],[data-task-resolve],[data-task-mail-open]');if(!b)return;if(b.dataset.taskMailOpen)void run(b,()=>taskMailHistoryDialog(b.dataset.taskComm,b.dataset.taskMailOpen));if(b.dataset.taskThread){const c=rows.find(c=>c.thread_id===b.dataset.taskThread);componentConversationDialog(b.dataset.taskThread,c.todo_title,{prepareEmail:(_order,message)=>taskEmailDialog(c.id,()=>load(),message.body)});}if(b.dataset.taskEmail)void run(b,()=>taskEmailDialog(b.dataset.taskEmail,()=>load()));if(b.dataset.taskResolve)void run(b,()=>taskResolutionDialog(b.dataset.taskComm,b.dataset.taskResolve,()=>load()));});
 if(form)form.onsubmit=e=>{e.preventDefault();void run(form.querySelector('[type=submit]'),async()=>{const prepare=!!form.querySelector('[name=prepareEmail]')?.checked;const result=await rpc('task_comm_save',{id:messageId,todo_id:t.id,version:t.version,title:form.elements.namedItem("title").value,body:form.elements.namedItem("body").value,audience:[...form.querySelectorAll('[name=messageAudience]:checked')].map(x=>x.value)});saved=true;messageId=crypto.randomUUID();form.reset();saved=false;showStatus('Messaggio interno salvato.');changed();await load();if(prepare)await taskEmailDialog(result.communication.id,()=>load());});};
 await run(null,()=>load());return el;
}
async function taskMailHistoryDialog(communication_id,id){
 const mail=await rpc('task_mail_get',{communication_id,id});
 dialog('Email',localizedHtml`<p>${labelHtml(messageEmailStatus[mail.status]||mail.status)} · ${esc(date(mail.created_at))}</p>${archivedCommunicationHtml(mail)}`);
}
async function taskResolutionDialog(communication_id,id,onChanged){const box=dialog('Verifica esito email',localizedHtml`<p>Controlla la posta inviata prima di registrare l’esito. Non viene eseguito un nuovo invio.</p><button type="button" data-task-result="sent">Confermo: email inviata</button><button type="button" data-task-result="not_sent">Confermo: email non inviata</button>`);for(const b of box.el.querySelectorAll('[data-task-result]'))b.onclick=()=>box.run(b,async()=>{await rpc('task_mail_resolve',{communication_id,id,resolution:b.dataset.taskResult});box.el.close();await onChanged();});}
async function taskEmailDialog(communication_id,onChanged,message){
 const context=await rpc('task_mail_context',{communication_id}),c=context.communication;const recipients=c.order_id?await rpc('mail_recipient_context',{id:c.order_id}):{};const contacts=[...(state.data.contacts||[]),...(state.data.access||[]).map(a=>({name:[a.first_name,a.last_name].filter(Boolean).join(' ')||a.agent||a.email,email:a.email}))].filter(a=>a.email);const box=dialog('Prepara email',localizedHtml`<form data-task-mail><p>${esc(c.title)}${c.order_number?localizedHtml` · Ordine #${esc(c.order_number)}`:''}</p><label>A<input name="to" required></label><div class="actions"><select data-task-contact><option value="">Scegli dalla rubrica</option>${contacts.map(a=>localizedHtml`<option value="${esc(a.email)}">${esc(a.name)} · ${esc(a.email)}</option>`).join('')}</select>${recipients.agent_email?localizedHtml`<button type="button" data-task-add-agent>Aggiungi agente dell’ordine</button>`:''}</div><label>CC<input name="cc"></label><label>CCN<input name="bcc" value="ufficio@example.invalid"></label><label>Rispondi a<input name="replyTo" readonly></label><label>Oggetto<input name="subject" maxlength="300" required value="${esc(c.title)}"></label><label>Messaggio<textarea name="message" maxlength="8000" required rows="5">${esc(message??c.body)}</textarea></label><div data-task-mail-preview></div><p class="subtle">La CCN ad Alessio viene sempre aggiunta. Prima di inviare verifica i destinatari e il testo.</p><p data-task-mail-status role="status" class="alert success" hidden></p><div class="actions"><button type="submit" class="primary" ${isTestEnvironment()?'disabled':''}>Invia email</button><button type="button" data-task-mail-done hidden>Torna alle comunicazioni del ToDo</button></div>${isTestEnvironment()?localizedHtml`<p>Ambiente TEST: invio email disattivato.</p>`:''}</form>`);
 const form=box.el.querySelector('form');const mailId=crypto.randomUUID();let attempted=false;box.setDirty(()=>!attempted&&(!!form.elements.namedItem("to").value||form.elements.namedItem("message").value!==c.body));const draft=()=>withRequiredBcc(Object.fromEntries(new FormData(form)));
 const preview=()=>{const d=draft();form.elements.namedItem('replyTo').value=d.replyTo;const content=todoMailContent(c,form.elements.namedItem("message").value,recipientGreeting(d,state.data.contacts||[]));box.el.querySelector('[data-task-mail-preview]').innerHTML=mailPeopleHtml({draft:d})+content.html;};form.addEventListener('input',preview);const addAddress=address=>{form.elements.namedItem('to').value=[...new Set((form.elements.namedItem('to').value+', '+address).split(/[,;]/).map(v=>v.trim()).filter(Boolean))].join(', ');preview();};form.querySelector('[data-task-contact]').onchange=e=>{if(e.target.value)addAddress(e.target.value);e.target.value='';};form.querySelector('[data-task-add-agent]')?.addEventListener('click',()=>addAddress(recipients.agent_email));preview();
 const submit=form.querySelector('[type=submit]'),done=form.querySelector('[data-task-mail-done]');
 const status=form.querySelector('[data-task-mail-status]');
 done.onclick=()=>box.el.close();
 form.onsubmit=e=>{
  e.preventDefault();
  if(attempted||isTestEnvironment())return;
  void box.run(submit,async()=>{
   const payload={id:mailId,communication_id,todo_version:context.todo.version,message:form.elements.namedItem('message').value,draft:draft()};
   attempted=true;
   let result, failure;
   try{result=await api('send_todo',payload);}
   catch(error){
    failure=error;
    const receipt=await rpc('task_mail_get',{communication_id,id:mailId}).catch(()=>null);
    if(receipt?.status==='sent')result={status:'sent',message:'Email inviata.'};
   }
   submit.hidden=true;
   done.hidden=false;
   if(result?.status==='sent'){
    setUiText(status,result.message||'Email inviata.');
    status.hidden=false;
    done.focus({preventScroll:true});
   }
   let refreshFailed=false;
   try{await onChanged();}catch{refreshFailed=true;}
   changed();
   if(result?.status==='sent'){
    if(refreshFailed)setUiText(status,uiText(['',' Aggiorna lo storico del ToDo per vedere l’email.'],uiText(['Email inviata.'])));
    return;
   }
   throw failure||Error('Controlla lo stato dell’email nello storico del ToDo.');
  }).then(()=>{
   const error=box.el.querySelector('[data-task-error]');
   if(error.textContent)error.scrollIntoView({block:'nearest'});
  });
 };
 return box.el;
}
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-task-communications]');if(b){e.preventDefault();void taskCommunicationDialog(b.dataset.taskCommunications);}});
 document.addEventListener('om-task-communications-updated',drawCounts);
 document.addEventListener('om-dialog-rendered',drawCounts);
}
