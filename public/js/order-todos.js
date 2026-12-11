/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-todos.
 * API principali: pendingCommunicationTodos, todoOpenCount, todoOrderBadge, refreshOrderTodoBadges, today, todoOverdue, sortedTodos (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {confirmTodoOrderReference} from './todo-order-reference.js';
import {ownsTodo} from './personal-todos.js';
import {roleAllows} from './role-policy.js';
import {unreadTodoIds,todoIsUnread,markTodoOpened} from './todo-unread.js';
import {compareNatural} from './natural-sort.js';
import {todoCommunicationButton} from './todo-communications.js';
import {labelHtml,localizedHtml,setInterfaceText,setUiText,uiMarkup,uiText} from './i18n.js';
import {todoActionsHtml,bindTodoActions,refreshTodoActionLists} from './todo-actions.js';
import {captureDockScroll} from './dock-scroll.js';
import {reconcileTodoCards} from './keyed-list.js';
import {conversationDialog} from './agent-threads.js';
import {compareTableValues} from './table-sort.js';
import {icon} from './icons.js';
import {ensureAllOrders,state,rpc,refresh,refreshOrders,isReadOnly}from './data.js';
import {esc}from './domain.js';
import {$,openDialog,input,run,toast,badge}from './ui.js';
import {searchMatches}from './text-search.js';
export const canManageTodos=()=>!!state.data&&roleAllows(state.data.profile,'view:todos');
export const allTodos=()=>canManageTodos()?(state.data.todos||[]).filter(t=>ownsTodo(t,state.data.profile)):[];
export const pendingCommunicationTodos=()=>[];
const todos=()=>[...allTodos().filter(t=>!t.deleted_at),...pendingCommunicationTodos()];
const editable=todo=>canManageTodos()&&(!todo||allTodos().some(t=>t.id===todo.id));

export async function refreshAssignedWorkTodos(){
 const profile=state.data?.profile;
 if(!canManageTodos())return;
 const rows=await rpc('order_work_todo_list');
 if(state.data?.profile?.email!==profile.email||!canManageTodos()||!Array.isArray(rows))return;
 const current=state.data.todos||[];
 const byId=new Map(current.map(todo=>[todo.id,todo]));
 let changed=current.length!==rows.length||current.some(todo=>!rows.some(row=>row.id===todo.id));
 for(const row of rows){
  if(byId.has(row.id)&&Number(byId.get(row.id).version)>=Number(row.version))continue;
  byId.set(row.id,row);
  changed=true;
 }
 if(changed){const ids=rows.filter(row=>row.order_id&&Number(current.find(t=>t.id===row.id)?.version||0)<Number(row.version)).map(row=>row.order_id);await refreshOrders(ids);if(state.data?.profile?.email!==profile.email)return;const latest=new Map((state.data.todos||[]).map(t=>[t.id,t]));state.data.todos=rows.map(row=>Number(latest.get(row.id)?.version)>Number(row.version)?latest.get(row.id):row);document.dispatchEvent(new CustomEvent('om-assigned-work-todos-updated'));}
}
const order=id=>state.data?.orders.find(o=>o.id===id);
export const todoOpenCount=id=>todos().filter(t=>!t.completed_at&&(!id||t.order_id===id)).length;
const newCountText=count=>uiText(count===1?['',' nuovo']:['',' nuovi'],count);
export function todoNewCountHtml(){
 const count=allTodos().filter(t=>!t.deleted_at&&!t.completed_at&&todoIsUnread(t.id)).length;
 return localizedHtml`<span class="todo-new-count" data-todo-new-count ${count?'':'hidden'}>${newCountText(count)}</span>`;
}
export function unreadTodosByOrder(){
 const counts=new Map();
 for(const t of allTodos())if(!t.deleted_at&&!t.completed_at&&todoIsUnread(t.id))counts.set(t.order_id,(counts.get(t.order_id)||0)+1);
 return counts;
}
const orderTodoCountText=(count,unread)=>unread
 ? uiText(unread===1?['☐ ',' da fare · ',' nuovo']:['☐ ',' da fare · ',' nuovi'],count,unread)
 : uiText(['☐ ',' da fare'],count);
export const todoOrderBadge=(id,count=todoOpenCount(id),unread=unreadTodosByOrder().get(id)||0)=>localizedHtml`<span class="todo-order-badge" data-order-todo-badge="${esc(id)}" tabindex="0" data-note-content="${esc(todos().filter(t=>t.order_id===id&&!t.completed_at).map(t=>[t.title,t.details].filter(Boolean).join('\n')).join('\n\n'))}" ${unread?'data-todo-unread':''} ${count||unread?'':'hidden'}>${orderTodoCountText(count,unread)}</span>`;
export function refreshOrderTodoBadges(root=document){
 const counts=new Map(),unread=unreadTodosByOrder();
 for(const t of todos())if(!t.completed_at)counts.set(t.order_id,(counts.get(t.order_id)||0)+1);
 for(const badge of root.querySelectorAll('[data-order-todo-badge]')){
  const id=badge.dataset.orderTodoBadge,count=counts.get(id)||0,fresh=unread.get(id)||0;
  badge.hidden=!count&&!fresh;
  badge.dataset.noteContent=todos().filter(t=>t.order_id===id&&!t.completed_at).map(t=>[t.title,t.details].filter(Boolean).join('\n')).join('\n\n');
  badge.toggleAttribute?.('data-todo-unread',fresh>0);
  setUiText(badge,orderTodoCountText(count,fresh));
 }
}
export function refreshTodoUnreadMarkers(root=document){
 const unreadIds=unreadTodoIds(),ids=new Set(allTodos().filter(t=>!t.deleted_at&&!t.completed_at&&unreadIds.has(t.id)).map(t=>t.id)),count=ids.size;
 for(const badge of root.querySelectorAll('[data-todo-new-count]')){
  badge.hidden=!count;
  setUiText(badge,newCountText(count));
 }
 for(const row of root.querySelectorAll('[data-todo-row]')){
  const label=row.querySelector('[data-todo-new-label]');
  if(!label)continue;
  const unread=ids.has(row.dataset.todoRow);
  label.hidden=!unread;
  row.toggleAttribute('data-todo-unread',unread);
 }
 refreshOrderTodoBadges(root);
}
const recordOpen=id=>void markTodoOpened(id).catch(()=>{if(todoIsUnread(id))toast('Lettura del ToDo da confermare. Riaprilo per riprovare.');});
export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
export const todoOverdue=(t,date=today())=>!t.completed_at&&!!t.due_date&&t.due_date<date;
let todoSort={key:'default',direction:'desc'};
const sortFields=[['default','Priorità e scadenza'],['created_at','Creazione'],['due_date','Scadenza'],['urgent','Urgenza'],['title','Attività'],['order','Ordine'],['client','Cliente'],['agent','Agente']];
export function sortedTodos(rows,sort={key:'default'}){const standard=(a,b)=>Number(!!a.completed_at)-Number(!!b.completed_at)||Number(!!b.urgent)-Number(!!a.urgent)||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||String(b.created_at||'').localeCompare(String(a.created_at||''));if(sort.key==='default')return [...rows].sort(standard);const value=t=>{const o=order(t.order_id);return sort.key==='order'?o?.fields.ORDINE:sort.key==='client'?o?.fields.CLIENTE:sort.key==='agent'?o?.fields.AGENTE:sort.key==='urgent'?Number(!!t.urgent):t[sort.key];};return [...rows].sort((a,b)=>compareTableValues(value(a),value(b),sort.direction)||standard(a,b));}
export const todoCreatedText=t=>{if(!t.created_at)return '';const date=new Date(t.created_at);return Number.isNaN(date.getTime())?'':date.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});};
const createdHtml=t=>{const label=todoCreatedText(t);return label?localizedHtml`<time class="todo-created" datetime="${esc(t.created_at)}">Creata il ${esc(label)}</time>`:'';};
const sortButtons=()=>sortFields.map(([key,label])=>localizedHtml`<button type="button" data-todo-sort="${key}" aria-pressed="${todoSort.key===key}" class="${todoSort.key===key?'active':''}" aria-label="Ordina per ${uiText([label])}${todoSort.key===key&&key!=='default'?(todoSort.direction==='asc'?', crescente':', decrescente'):''}">${labelHtml(label)}${labelHtml(key==='default'?'':todoSort.key===key?(todoSort.direction==='asc'?' ↑':' ↓'):' ↕')}</button>`).join('');
export const todoSortToolbar=()=>sortToolbar();
const sortToolbar=()=>localizedHtml`<div class="todo-sort-toolbar" role="toolbar" aria-label="Ordinamento attività" data-todo-sort-toolbar>${sortButtons()}</div>`;
const orderLabel=o=>o?`#${o.fields.ORDINE} · ${o.fields.CLIENTE||'Cliente non indicato'}${o.fields.AGENTE?' · '+o.fields.AGENTE:''}`:'Da collegare a un ordine';
const canCopyTodoSummary=t=>editable(t)&&!!t.order_id&&!t.deleted_at&&!t.completed_at&&!isReadOnly()&&(state.data?.profile?.role==='god'||['field:ANNOTAZIONI ORDINE','field:ATTENZIONE - NOTA SINTETICA'].every(key=>state.data?.profile?.permissions?.[key]===true));
const inlineEditor=(t,idPrefix='',fullEditor=false)=>localizedHtml`<div class="todo-inline-editor" data-todo-inline-editor="${esc(t.id)}" id="todo-inline-${idPrefix}${esc(t.id)}" data-version="${t.version}" hidden><label>Cosa devi fare?<textarea data-todo-field="title" maxlength="500" rows="2" ${editable(t)?'':'disabled'}>${esc(t.title)}</textarea></label><label>Dettagli<textarea data-todo-field="details" maxlength="4000" rows="3" ${editable(t)?'':'disabled'}>${(esc(t.details||''))}</textarea></label><div class="form-grid"><label>Da fare entro<input type="date" data-todo-field="due_date" value="${esc(t.due_date||'')}" ${editable(t)?'':'disabled'}></label><label class="check"><input type="checkbox" data-todo-field="urgent" ${t.urgent?'checked':''} ${editable(t)?'':'disabled'}>Urgente</label></div><div class="actions">${fullEditor&&editable(t)?localizedHtml`<button type="button" data-todo-full="${esc(t.id)}">Apri completo · collega ordine</button>`:''}${editable(t)?localizedHtml`<button type="button" class="primary" data-todo-inline-save="${esc(t.id)}">Salva attività</button>`:''}<button type="button" data-todo-inline-cancel="${esc(t.id)}">${labelHtml(editable(t)?'Annulla':'Chiudi')}</button></div><p class="subtle">Il salvataggio riguarda solo questa attività. Le modifiche dell’ordine restano in bozza.</p></div>`;
const editorValues=box=>({title:box.querySelector('[data-todo-field=title]').value,details:box.querySelector('[data-todo-field=details]').value,due_date:box.querySelector('[data-todo-field=due_date]').value,urgent:box.querySelector('[data-todo-field=urgent]').checked});
const fillEditor=(box,t)=>{for(const k of ['title','details','due_date'])box.querySelector('[data-todo-field='+k+']').value=t[k]||'';box.querySelector('[data-todo-field=urgent]').checked=!!t.urgent;box.dataset.version=t.version;};
export function todoCards(rows,{inline=false,idPrefix='',showOrder=!inline,fullEditor=false}={}){return sortedTodos(rows,todoSort).map(t=>{const o=order(t.order_id);if(t.communication_id)return localizedHtml`<article data-todo-row="${esc(t.id)}" class="todo-card todo-communication ${inline?'todo-inline':''}"><span class="todo-communication-icon" aria-label="Comunicazione da gestire">✉</span><div class="todo-body"><strong><button type="button" class="todo-title-open" data-todo-communication="${esc(t.communication_id)}">${esc(t.title)}</button></strong><div class="todo-meta">${badge(t.communication_status==='unread'?'Da leggere':t.communication_status==='read'?'Letta · da gestire':'Da gestire','blue')}${t.urgent?badge('Urgente','warn'):''}${createdHtml(t)}${showOrder&&o?localizedHtml`<span>${esc(orderLabel(o))}</span>`:''}</div></div><button type="button" data-todo-communication="${esc(t.communication_id)}">Apri comunicazione</button></article>`;return localizedHtml`<article data-todo-row="${esc(t.id)}" ${todoIsUnread(t.id)&&!t.deleted_at&&!t.completed_at?'data-todo-unread':''} class="todo-card ${inline?'todo-inline':''} ${t.completed_at?'todo-done':''} ${todoOverdue(t)?'todo-overdue':''}"><button type="button" class="todo-check" data-todo-toggle="${esc(t.id)}" aria-label="${t.completed_at?'Riapri':'Completa'}: ${esc(t.title)}" aria-pressed="${!!t.completed_at}" ${editable(t)&&!t.deleted_at?'':'disabled'}>${labelHtml(t.completed_at?'✓':'○')}</button><div class="todo-body"><strong>${inline?localizedHtml`<button type="button" class="todo-title-open" data-todo-open="${esc(t.id)}" aria-expanded="false" aria-controls="todo-inline-${idPrefix}${esc(t.id)}">${esc(t.title)}</button>`:t.deleted_at?esc(t.title):localizedHtml`<button type="button" class="todo-title-open" data-todo-edit="${esc(t.id)}">${esc(t.title)}</button>`}</strong>${t.details?localizedHtml`<p class="todo-details">${esc(t.details)}</p>`:''}<div class="todo-meta"><span class="todo-new-label" data-todo-new-label ${todoIsUnread(t.id)&&!t.deleted_at&&!t.completed_at?'':'hidden'}>Nuovo ToDo</span>${createdHtml(t)}${t.assigned_to?localizedHtml`<span>${t.assigned_to===state.data?.profile.email?labelHtml('Assegnato a te'):uiText(["Assegnato a ",""],t.assigned_to)}</span>`:''}${t.urgent?badge('Urgente','warn'):''}${t.due_date?badge((todoOverdue(t)?'Scaduta · ':'Entro ')+t.due_date.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1'),todoOverdue(t)?'red':'gray'):''}${showOrder?(o?localizedHtml`<button type="button" class="todo-order-link" data-order="${esc(o.id)}">${esc(orderLabel(o))}</button>`:uiMarkup('<span>Da collegare a un ordine</span>')):''}${t.completed_at?localizedHtml`<span>Completata il ${esc(new Date(t.completed_at).toLocaleDateString('it-IT'))}</span>`:''}</div>${inline&&!fullEditor&&canCopyTodoSummary(t)?localizedHtml`<button type="button" data-todo-summary="${esc(t.id)}" title="Collega il titolo del ToDo alla nota sintetica dell’ordine">Mostra in nota sintetica</button>`:''}${todoActionsHtml(t,editable(t))}${todoCommunicationButton(t)}</div>${inline?localizedHtml`<button type="button" data-todo-open="${esc(t.id)}" aria-expanded="false" aria-controls="todo-inline-${idPrefix}${esc(t.id)}">Apri</button>`:''}${inline&&fullEditor&&editable(t)&&!t.deleted_at?localizedHtml`<button type="button" data-todo-full="${esc(t.id)}">Apri completo</button>`:''}${!inline&&editable(t)&&!t.deleted_at?localizedHtml`<button type="button" data-todo-edit="${esc(t.id)}">Modifica</button>`:''}${editable(t)?t.deleted_at?localizedHtml`<button type="button" data-todo-restore="${esc(t.id)}">Ripristina</button>`:localizedHtml`<button type="button" data-todo-delete="${esc(t.id)}" aria-label="Elimina attività: ${esc(t.title)}">Elimina</button>`:''}${inline?inlineEditor(t,idPrefix,fullEditor):''}</article>`;}).join('')||uiMarkup('<div class="empty">Nessuna attività in questa vista.</div>');}
const orderTodoGroups=rows=>{
 const open=rows.filter(t=>!t.completed_at),done=rows.filter(t=>t.completed_at);
 return localizedHtml`<div data-order-todos-open>${todoCards(open,{inline:true})}</div><details ${done.length?'':'hidden'}><summary>Completate · ${done.length}</summary><div data-order-todos-done>${todoCards(done,{inline:true})}</div></details>`;
};
export function refreshLinkedTodoCards(root,added,onChanged){
 const id=root?.querySelector('.order-editor')?.dataset.orderId;
 const open=root?.querySelector('[data-order-todos-open]'),done=root?.querySelector('[data-order-todos-done]');
 if(!root?.open||!id||!open||!done||!added.some(row=>row.order_id===id))return;
 const rows=todos().filter(t=>t.order_id===id);
 const finished=rows.filter(t=>t.completed_at);
 const restore=captureDockScroll(root);
 reconcileTodoCards(open,todoCards(rows.filter(t=>!t.completed_at),{inline:true}));
 reconcileTodoCards(done,todoCards(finished,{inline:true}));
 done.parentElement.hidden=!finished.length;
 setUiText(done.parentElement.querySelector('summary'),uiText(['Completate · ',''],finished.length));
 bindTodos(root,onChanged,id);
 restore();
}
export const hasOrderTodos=id=>todos().some(todo=>todo.order_id===id);
export function orderTodosHtml(record){if(!canManageTodos())return '';if(!record)return uiMarkup('<p class="subtle">Salva l’ordine per aggiungere attività.</p>');const rows=todos().filter(t=>t.order_id===record.id);return localizedHtml`${sortToolbar()}<div id="order-todos-content">${orderTodoGroups(rows)}</div>${editable()?localizedHtml`<div class="todo-quick"><input id="order-todo-title" maxlength="500" aria-label="Nuova attività per questo ordine" placeholder="Es. Chiamare il cliente per la misura del manubrio"><button type="button" id="order-todo-add">＋ Aggiungi</button></div><p class="subtle">Invio per salvare al volo. L’attività si salva subito, senza salvare le altre modifiche dell’ordine.</p>`:''}`;}
let filter='open',query='';
export function todosView(){return localizedHtml`<section class="todos-page"><div class="page-head"><div><div class="eyebrow">PROMEMORIA / ORDINI</div><h1>${icon('todos','page-icon')}Da fare <span class="todo-total">${todoOpenCount()}</span> ${todoNewCountHtml()}</h1><p>Richieste al volo e cose da ricordare. Spunta quando hai finito; puoi sempre riaprire.</p></div>${editable()?uiMarkup('<button type="button" data-todo-new class="primary">＋ Nuova attività</button>'):''}</div>${editable()?uiMarkup('<div class="todo-quick panel"><input id="todo-quick-title" maxlength="500" aria-label="Attività veloce" placeholder="Scrivi una cosa da fare e premi Invio…"><button type="button" id="todo-quick-add">Salva al volo</button></div>'):''}<div class="tabs">${[['open','Da fare'],['urgent','Urgenti'],['overdue','Scadute'],['unlinked','Da collegare'],['done','Completate'],['all','Tutte'],['trash','Cestino']].map(([k,v])=>localizedHtml`<button type="button" data-todo-filter="${k}" class="${filter===k?'active':''}">${labelHtml(v)}</button>`).join('')}</div><label class="todo-search">Cerca attività, ordine, cliente o agente<input id="todo-query" type="search" value="${esc(query)}" placeholder="Cerca…"></label>${sortToolbar()}<section id="todo-list" class="todo-list">${filteredCards()}</section></section>`;}
function filteredCards(){if(filter==='trash')return todoCards(allTodos().filter(t=>t.deleted_at&&searchMatches(query,[t.title,t.details,...Object.values(order(t.order_id)?.fields||{})])));return todoCards(todos().filter(t=>(filter==='all'||filter==='done'?filter==='all'||!!t.completed_at:!t.completed_at&&(filter==='open'||filter==='urgent'&&t.urgent||filter==='overdue'&&todoOverdue(t)||filter==='unlinked'&&!t.order_id))&&searchMatches(query,[t.title,t.details,...Object.values(order(t.order_id)?.fields||{})])));}
export function todoDialog(id='',orderId='',onChanged=()=>{},draft=null){if(!state.allOrdersLoaded)return run(async()=>{await ensureAllOrders();return todoDialog(id,orderId,onChanged,draft);});const saved=todos().find(x=>x.id===id);
 if(id&&!saved)return;
 if(!editable(saved)){
  if(saved){
   openDialog(saved.title,localizedHtml`<section>${createdHtml(saved)}<p>${esc(saved.details||'')}</p>${todoActionsHtml(saved,false)}</section>`);
   recordOpen(saved.id);
  }
  return;
 }
 const t=saved&&draft?{...saved,...draft}:saved;let selected=t?.order_id||orderId;openDialog(t?'Modifica attività':'Nuova attività',localizedHtml`${t?createdHtml(t):''}<form id="todo-form"><label>Cosa devi fare?<textarea name="title" maxlength="500" required rows="3" placeholder="Es. Mario è passato: verificare consegna ruote">${esc(t?.title||'')}</textarea></label><label>Cerca l’ordine<input type="search" id="todo-order-search" ${t?.assigned_to?'disabled':''} placeholder="Numero, cliente, agente, telaio…"></label><label>Ordine collegato<select name="order_id" id="todo-order-select" ${t?.assigned_to?'disabled':''}></select></label><p class="subtle">${labelHtml(t?.assigned_to?'Il ToDo di verifica resta collegato all’ordine.':'Puoi salvare senza ordine e collegarlo in seguito da Modifica.')}</p><div class="form-grid">${input('Da fare entro (facoltativo)','due_date',t?.due_date||'','date')}<label class="check"><input type="checkbox" name="urgent" ${t?.urgent?'checked':''}>Urgente</label></div><label>Dettagli (facoltativi)<textarea name="details" maxlength="4000" rows="3">${esc(t?.details||'')}</textarea></label></form>${t?todoActionsHtml(t,editable())+todoCommunicationButton(t):''}`,localizedHtml`<button type="submit" class="primary" form="todo-form">${labelHtml(t?'Salva attività':'Aggiungi attività')}</button>`);
 const select=$('#todo-order-select');const options=()=>{const q=$('#todo-order-search').value;const rows=state.data.orders.filter(o=>searchMatches(q,Object.values(o.fields))).sort((a,b)=>compareNatural(String(b.fields.ORDINE),String(a.fields.ORDINE))).slice(0,20);const current=order(selected);if(current&&!rows.some(o=>o.id===current.id))rows.unshift(current);select.innerHTML=localizedHtml(["<option value=\"\">Da collegare in seguito</option>",""],rows.map(o=>localizedHtml`<option value="${esc(o.id)}" ${o.id===selected?'selected':''}>${esc(orderLabel(o))}</option>`).join(''));};
 $('#todo-order-search').oninput=options;select.onchange=()=>selected=select.value;options();
 $('#todo-form').onsubmit=e=>{e.preventDefault();run(async()=>{const v=Object.fromEntries(new FormData(e.target));const payload=await confirmTodoOrderReference({...v,...(t?.assigned_to?{order_id:t.order_id}:{}),urgent:!!v.urgent,...(t?{id:t.id,version:Number($('#todo-form').dataset.version)}:{})});if(!payload)return;await rpc('todo_save',payload);if(!t){filter='open';query='';}$('#modal').close();onChanged();toast('Attività salvata.');},$('#modal [form="todo-form"]'));};
 if(t){$('#todo-form').dataset.version=t.version;recordOpen(t.id);}
 bindActions($('#modal'),(result,previous)=>{const form=$('#todo-form');if(result.id===t.id&&Number(form.dataset.version)===previous)form.dataset.version=result.version;});
 $('#todo-form [name=title]')?.focus();
}
function bindActions(root,onSaved=()=>{}){bindTodoActions(root,{lookup:id=>allTodos().find(t=>t.id===id),save:async p=>{const result=await rpc('todo_action_add',p);const inline=root.querySelector('[data-todo-inline-editor="'+p.id+'"]');if(inline&&Number(inline.dataset.version)===p.version)inline.dataset.version=result.version;onSaved(result,p.version);return result;},run,notify:()=>{refreshTodoActionLists(document,id=>allTodos().find(t=>t.id===id));toast('Azione registrata.');}});}
export function bindTodos(root=document,onChanged=()=>{},orderId=null){
 bindActions(root);
 root.querySelectorAll('[data-todo-summary]').forEach(button=>button.onclick=()=>run(async()=>{
  const todo=allTodos().find(t=>t.id===button.dataset.todoSummary),form=root.closest?.('#order-form')||root.querySelector('#order-form')||root.closest?.('dialog')?.querySelector('#order-form');
  if(!todo||!canCopyTodoSummary(todo)||form?.dataset.orderId!==todo.order_id)return;
  if(form.elements.namedItem('ANNOTAZIONI ORDINE')?.disabled)throw Error('Riprendi la modifica dell’ordine prima di aggiungere il ToDo alla nota sintetica.');
  form.dispatchEvent(new CustomEvent('om-todo-summary-add',{detail:{id:todo.id},bubbles:true}));
 },button));
 root.querySelectorAll('[data-todo-communication]').forEach(b=>b.onclick=()=>run(()=>conversationDialog(b.dataset.todoCommunication),b));
 const changed=(excludedId=null)=>{refreshOrderTodoBadges(document);const actionDrafts=[...root.querySelectorAll('[data-todo-action-editor]')].filter(e=>!e.hidden).map(e=>({id:e.closest('[data-todo-actions]').dataset.todoActions,text:e.querySelector('[data-todo-action-text]').value,date:e.querySelector('[data-todo-action-date]').value}));const drafts=[...root.querySelectorAll('[data-todo-inline-editor]')].filter(box=>!box.hidden&&box.dataset.todoInlineEditor!==excludedId).map(box=>({id:box.dataset.todoInlineEditor,version:box.dataset.version,...editorValues(box)}));if(root.querySelector('#todo-list'))refreshTodoCommunications(root,onChanged);else onChanged();if(orderId){const container=root.querySelector('#order-todos-content');if(container){const rows=todos().filter(t=>t.order_id===orderId);container.innerHTML=orderTodoGroups(rows);for(const draft of drafts){const box=container.querySelector('[data-todo-inline-editor="'+draft.id+'"]');if(box){fillEditor(box,draft);box.hidden=false;const details=box.closest('details');if(details)details.open=true;container.querySelectorAll('[data-todo-open="'+draft.id+'"]').forEach(b=>b.setAttribute('aria-expanded','true'));}}for(const draft of actionDrafts){const box=container.querySelector('[data-todo-actions="'+draft.id+'"]'),editor=box?.querySelector('[data-todo-action-editor]');if(editor){box.open=true;editor.hidden=false;editor.querySelector('[data-todo-action-text]').value=draft.text;editor.querySelector('[data-todo-action-date]').value=draft.date;const parent=box.parentElement.closest('details');if(parent)parent.open=true;}}bindTodos(root,onChanged,orderId);}}};
 for(const [selector,action,key] of [['[data-todo-delete]','todo_delete','todoDelete'],['[data-todo-restore]','todo_restore','todoRestore']])root.querySelectorAll(selector).forEach(b=>b.onclick=()=>run(async()=>{const t=allTodos().find(t=>t.id===b.dataset[key]);if(!t||!editable(t))return;await rpc(action,{id:t.id,version:t.version});changed(t.id);toast(action==='todo_delete'?'Attività eliminata. Puoi ripristinarla dal Cestino.':'Attività ripristinata.');},b));
 root.querySelectorAll('[data-todo-toggle]').forEach(b=>b.onclick=()=>run(async()=>{const t=todos().find(t=>t.id===b.dataset.todoToggle);if(!t||!editable(t))return;await rpc('todo_toggle',{id:t.id,version:t.version,completed:!t.completed_at});changed(t.id);toast(t.completed_at?'Attività riaperta.':'Attività completata: la trovi in Completate.');},b));
 root.querySelectorAll('[data-todo-open]').forEach(b=>b.onclick=()=>{const id=b.dataset.todoOpen,box=root.querySelector('[data-todo-inline-editor="'+id+'"]');box.hidden=!box.hidden;root.querySelectorAll('[data-todo-open="'+id+'"]').forEach(button=>button.setAttribute('aria-expanded',String(!box.hidden)));if(!box.hidden){recordOpen(id);box.querySelector('[data-todo-field=title]').focus({preventScroll:true});}});
 root.querySelectorAll('[data-todo-inline-cancel]').forEach(b=>b.onclick=()=>{const id=b.dataset.todoInlineCancel,box=root.querySelector('[data-todo-inline-editor="'+id+'"]'),t=todos().find(t=>t.id===id);fillEditor(box,t);box.hidden=true;root.querySelectorAll('[data-todo-open="'+id+'"]').forEach(button=>button.setAttribute('aria-expanded','false'));});
 root.querySelectorAll('[data-todo-inline-save]').forEach(b=>b.onclick=()=>run(async()=>{const id=b.dataset.todoInlineSave,box=root.querySelector('[data-todo-inline-editor="'+id+'"]'),t=todos().find(t=>t.id===id),values=editorValues(box);if(!t||!editable(t))return;if(!values.title.trim())throw Error('Scrivi cosa devi fare.');await rpc('todo_save',{id,version:Number(box.dataset.version),order_id:t.order_id,...values});changed(id);toast('Attività salvata. Le modifiche dell’ordine restano in bozza.');},b));
 root.querySelectorAll('[data-todo-inline-editor]').forEach(box=>box.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.tagName!=='BUTTON'){e.preventDefault();e.stopPropagation();}});
 root.querySelectorAll('[data-todo-full]').forEach(b=>b.onclick=()=>{const id=b.dataset.todoFull,box=root.querySelector('[data-todo-inline-editor="'+id+'"]'),draft=box&&!box.hidden?{...editorValues(box),version:Number(box.dataset.version)}:null;todoDialog(id,'',()=>{const current=root.querySelector('[data-todo-inline-editor="'+id+'"]');if(current){current.hidden=true;const saved=todos().find(t=>t.id===id);if(saved)fillEditor(current,saved);}changed(id);},draft);});
 root.querySelectorAll('[data-todo-edit]').forEach(b=>b.onclick=()=>todoDialog(b.dataset.todoEdit,'',onChanged));root.querySelectorAll('[data-todo-new]').forEach(b=>b.onclick=()=>todoDialog('','',onChanged));
 const title=root.querySelector(orderId?'#order-todo-title':'#todo-quick-title'),add=root.querySelector(orderId?'#order-todo-add':'#todo-quick-add');if(title&&add){const save=()=>run(async()=>{if(!title.value.trim())throw Error('Scrivi cosa devi fare.');const payload=await confirmTodoOrderReference({title:title.value.trim(),order_id:orderId||''});if(!payload)return;await rpc('todo_save',payload);title.value='';if(!orderId){filter='open';query='';}changed();toast('Attività aggiunta.');},add);add.onclick=save;title.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();e.stopPropagation();if(!add.disabled)save();}};}
 root.querySelectorAll('[data-todo-sort]').forEach(b=>b.onclick=()=>{const key=b.dataset.todoSort;if(!sortFields.some(([k])=>k===key))return;todoSort={key,direction:todoSort.key===key&&todoSort.direction==='desc'?'asc':todoSort.key===key?'desc':['created_at','urgent'].includes(key)?'desc':'asc'};const toolbar=root.querySelector('[data-todo-sort-toolbar]');if(toolbar)toolbar.innerHTML=sortButtons();changed();});
 root.querySelectorAll('[data-todo-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.todoFilter;onChanged();});const search=root.querySelector('#todo-query');if(search)search.oninput=e=>{query=e.target.value;root.querySelector('#todo-list').innerHTML=filteredCards();bindTodos(root,onChanged,orderId);};
}

export function refreshTodoCommunications(root,onChanged=()=>{}){const list=root?.querySelector('#todo-list');if(list){const restore=captureDockScroll(root);const listChanged=reconcileTodoCards(list,filteredCards());root.querySelectorAll('[data-todo-filter]').forEach(b=>b.classList.toggle('active',b.dataset.todoFilter===filter));const search=root.querySelector('#todo-query');if(search&&search.value!==query)search.value=query;const count=root.querySelector('.todo-total');if(count)setInterfaceText(count,String(todoOpenCount()));bindTodos(root,onChanged);if(listChanged)restore();}}
