/** Responsabilità del modulo: Attività: stato, azioni e comunicazioni; modulo todo-dock.
 * API principali: updateTodoDock, configureTodoDock, toggleTodoDock.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {readTodoDockOpen,saveTodoDockOpen} from './todo-dock-preference.js';
import {confirmTodoOrderReference} from './todo-order-reference.js';
import {labelHtml,localizedHtml,setInterfaceText,setUiAttribute,setUiText,uiMarkup,uiText} from './i18n.js';
import {animateDockOpen,animateDockClose,cancelDockMotion} from './sidebar-motion.js';
import {reconcileTodoCards} from './keyed-list.js';
import {captureDockScroll} from './dock-scroll.js';
import {syncDockPin,revealDockPin} from './dock-pin.js';
import {syncDockLayout,mobileDock} from './dock-layout.js';
import {animateLayoutChange} from './interface-motion.js';
import {ensureAllOrders,state,rpc,refresh,isReadOnly} from './data.js';
import {allTodos,canManageTodos,todoCards,bindTodos,todoOpenCount,todoNewCountHtml,todoSortToolbar,pendingCommunicationTodos} from './order-todos.js';
import {searchMatches} from './text-search.js';
import {esc} from './domain.js';
import {icon} from './icons.js';
import {run,toast} from './ui.js';
import {confirmOrderNavigation} from './order-unsaved.js';

let displayMode='docked',minimized=false,pill,dragCleanup, panel,opened=false,initialized=false,accountAllowed=false,account='',query='',filter='open',onChanged=()=>{},onOrder=()=>{},lastTodos,lastOrders,lastThreads;
const allowed=canManageTodos;
const editable=allowed;
const currentOrder=()=>{const id=document.querySelector('dialog[open] #order-form')?.dataset.orderId;return state.data?.orders.find(o=>o.id===id);};
const savedDrafts=()=>panel?[...panel.querySelectorAll('[data-todo-inline-editor]')].filter(box=>!box.hidden).map(box=>({id:box.dataset.todoInlineEditor,version:box.dataset.version,scrolls:Object.fromEntries([...box.querySelectorAll('[data-todo-field]')].map(el=>[el.dataset.todoField,{top:el.scrollTop,left:el.scrollLeft}])),values:Object.fromEntries([...box.querySelectorAll('[data-todo-field]')].map(el=>[el.dataset.todoField,el.type==='checkbox'?el.checked:el.value]))})):[];
const hide=()=>{if(panel?.isConnected&&panel.hidePopover&&panel.matches(':popover-open'))panel.hidePopover();};
function attach(){
 if(!opened||!panel||minimized)return;
 const target=document.querySelector('#modal[open]')||document.body;if(panel.parentElement===target&&(!panel.showPopover||panel.matches(':popover-open')))return;const restoreScroll=captureDockScroll(panel);
 if(panel.parentElement!==target){hide();target.append(panel);}
 if(panel.showPopover&&!panel.matches(':popover-open'))panel.showPopover();restoreScroll();
}
function detach(){if(panel&&opened){const restoreScroll=captureDockScroll(panel);hide();document.body.append(panel);restoreScroll();}}
function controls(){
 if(mobileDock())displayMode='docked';
 queueMicrotask(syncDockLayout);
 if(panel)queueMicrotask(()=>{if(panel)syncDockPin(panel,{kind:'todo',account,floating:displayMode==='floating'});});
 const count=todoOpenCount();document.querySelectorAll('[data-action="todo-dock"]').forEach(b=>{b.setAttribute('aria-expanded',String(opened));b.setAttribute('aria-controls','todo-dock');setUiAttribute(b,"title",(opened?uiText(["Chiudi pannello ToDo"]):uiText(["Apri ToDo laterali"])));b.innerHTML=localizedHtml`${icon('todos')}<span>ToDo</span>${count?localizedHtml`<b>${count}</b>`:''}${todoNewCountHtml()}`;});
 document.body.classList.toggle('todo-dock-minimized',opened&&minimized);
 document.body.classList.toggle('todo-dock-open',opened&&!minimized&&displayMode==='docked');
 panel?.classList.toggle('todo-floating',displayMode==='floating');if(panel)panel.hidden=minimized;
 if(!pill){pill=document.createElement('button');pill.type='button';pill.className='todo-dock-pill';pill.onclick=()=>{minimized=false;saveTodoDockOpen(account,true);renderDock();animateDockOpen(panel);};}
 pill.innerHTML=localizedHtml`☑ ToDo · ${count} ↗ ${todoNewCountHtml()}`;setUiAttribute(pill,'aria-label',uiText(["Ripristina finestra ToDo"]));pill.hidden=!opened||!minimized;const host=document.querySelector('#modal[open]')||document.body;if(pill.parentElement!==host)host.append(pill);
}
function renderList(){
 const restoreListScroll=captureDockScroll(panel);
 const drafts=savedDrafts(),list=panel.querySelector('[data-dock-list]');
 const rows=[...allTodos(),...pendingCommunicationTodos()].filter(t=>!t.deleted_at&&(filter==='all'||filter==='done'?filter==='all'||!!t.completed_at:!t.completed_at&&(filter!=='urgent'||t.urgent)));
 const orders=new Map((state.data.orders||[]).map(o=>[o.id,o]));
 const listChanged=reconcileTodoCards(list,todoCards(rows.filter(t=>searchMatches(query,[t.title,t.details,...Object.values(orders.get(t.order_id)?.fields||{})])),{inline:true,idPrefix:'dock-',showOrder:true,fullEditor:true}));
 for(const draft of drafts){const row=state.data.todos.find(t=>t.id===draft.id),box=[...list.querySelectorAll('[data-todo-inline-editor]')].find(el=>el.dataset.todoInlineEditor===draft.id);if(box&&row){box.hidden=false;box.dataset.version=draft.version;if(String(row.version)!==draft.version&&!box.querySelector('[data-todo-version-warning]')){const warning=document.createElement('p');warning.className='subtle';warning.dataset.todoVersionWarning='';setInterfaceText(warning,uiText(["Attività aggiornata altrove. Bozza conservata: verifica prima di salvare."]));box.append(warning);}for(const el of box.querySelectorAll('[data-todo-field]')){const value=draft.values[el.dataset.todoField];if(el.type==='checkbox')el.checked=!!value;else el.value=value??'';el.scrollTop=draft.scrolls?.[el.dataset.todoField]?.top||0;el.scrollLeft=draft.scrolls?.[el.dataset.todoField]?.left||0;}list.querySelectorAll('[data-todo-open]').forEach(b=>{if(b.dataset.todoOpen===draft.id)b.setAttribute('aria-expanded','true');});}}
 // A dock must not replace an unsaved order with a ToDo dialog.
 list.querySelectorAll('[data-order]').forEach(b=>{const id=b.dataset.order;b.removeAttribute('data-order');b.dataset.dockOrder=id;b.onclick=()=>run(async()=>{const modal=document.querySelector('#modal');if(modal?.open&&!confirmOrderNavigation(modal))return;if(modal?.open)modal.close();await onOrder(id);});});
 bindTodos(panel,()=>{renderDock();onChanged();});
 list.querySelectorAll('[data-todo-full]').forEach(button=>{const open=button.onclick;button.onclick=()=>{minimized=true;hide();controls();open();const modal=document.querySelector('#modal');const restore=()=>{minimized=false;if(opened)renderDock();};if(modal?.open&&modal.querySelector('#todo-form'))modal.addEventListener('close',()=>queueMicrotask(restore),{once:true});else restore();};});if(listChanged)restoreListScroll();
}
function renderDock(){
 if(!opened||!allowed())return;
 const restoreDockScroll=captureDockScroll(panel);
 const activeElement=document.activeElement,focus=panel?.contains(activeElement)?{quick:activeElement.hasAttribute('data-dock-title'),search:activeElement.hasAttribute('data-dock-search'),field:activeElement.dataset.todoField,editor:activeElement.closest('[data-todo-inline-editor]')?.dataset.todoInlineEditor,start:activeElement.selectionStart,end:activeElement.selectionEnd,direction:activeElement.selectionDirection,scrollTop:activeElement.scrollTop,scrollLeft:activeElement.scrollLeft}:null;
 const quick=panel?.querySelector('[data-dock-title]')?.value||'',linked=panel?.querySelector('[data-dock-link]')?.checked??true;
 if(!panel){panel=document.createElement('aside');panel.id='todo-dock';panel.className='todo-dock';panel.setAttribute('popover','manual');if(typeof panel.showPopover!=='function')panel.removeAttribute('popover');setUiAttribute(panel,'aria-label',uiText(["Pannello ToDo"]));panel.setAttribute('role','complementary');}
 const active=currentOrder();panel.dataset.context=active?.id||'';panel.dataset.editable=String(editable());
 // Preserve the list node so unsaved inline editors can be restored on data refresh.
 const oldList=panel.querySelector('[data-dock-list]');
 panel.innerHTML=localizedHtml`<header class="todo-dock-head"><div><span>SEMPRE A PORTATA DI MANO</span><h2>${icon('todos')}Da fare <b>${todoOpenCount()}</b> ${todoNewCountHtml()}</h2></div><div class="todo-window-controls"><button type="button" data-dock-mode aria-label="Cambia modalità ToDo">${labelHtml(displayMode==='floating'?'⇥ Laterale':'↗ Flottante')}</button><button type="button" data-dock-minimize aria-label="Riduci ToDo a icona">−</button><button type="button" data-dock-close aria-label="Chiudi pannello ToDo">×</button></div></header><div class="todo-dock-content">${editable()?localizedHtml`<form data-dock-quick><label>Nuova attività<input data-dock-title maxlength="500" required placeholder="Scrivi una cosa da fare…" value="${esc(quick)}"></label>${active?localizedHtml`<label class="check"><input type="checkbox" data-dock-link ${linked?'checked':''}>Collega all’ordine #${esc(active.fields.ORDINE)}</label>`:uiMarkup('<small>Puoi collegarla a un ordine in seguito.</small>')}<button type="submit" class="primary">＋ Aggiungi</button><p data-dock-error role="alert" hidden></p></form>`:''}<label class="todo-dock-search">Cerca attività o ordine<input type="search" data-dock-search value="${esc(query)}" placeholder="Numero ordine, cliente, attività…"></label><div class="tabs todo-dock-filters">${[['open','Da fare'],['urgent','Urgenti'],['done','Completate'],['all','Tutte']].map(([key,label])=>localizedHtml`<button type="button" data-dock-filter="${key}" class="${filter===key?'active':''}">${labelHtml(label)}</button>`).join('')}</div>${todoSortToolbar()}<div data-dock-list class="todo-dock-list"></div></div>`;
 if(oldList){panel.querySelector('[data-dock-list]').replaceWith(oldList);}
 panel.querySelector('[data-dock-close]').onclick=toggleTodoDock;
 panel.querySelector('[data-dock-mode]').onclick=()=>animateLayoutChange(panel,()=>{if(mobileDock())return;displayMode=displayMode==='docked'?'floating':'docked';panel.style.left=panel.style.top='';renderDock();});
 panel.querySelector('[data-dock-minimize]').onclick=()=>{minimized=true;saveTodoDockOpen(account,false);const closing=panel;animateDockClose(closing,()=>{if(minimized&&panel===closing){hide();controls();}});};
 dragCleanup?.();const head=panel.querySelector('.todo-dock-head');head.onpointerdown=e=>{if(displayMode!=='floating'||e.target.closest('button')||e.button!==0)return;const rect=panel.getBoundingClientRect(),dx=e.clientX-rect.left,dy=e.clientY-rect.top;head.setPointerCapture(e.pointerId);const move=event=>{panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,event.clientX-dx))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-60,event.clientY-dy))+'px';};const end=()=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',end);head.removeEventListener('pointercancel',end);};head.addEventListener('pointermove',move);head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);dragCleanup=end;};
 panel.querySelector('[data-dock-search]').oninput=e=>{query=e.target.value;const input=e.target;void run(async()=>{await ensureAllOrders();if(input.isConnected)renderList();});};
 panel.querySelectorAll('[data-dock-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.dockFilter;renderDock();});
 const form=panel.querySelector('[data-dock-quick]');if(form)form.onsubmit=e=>{e.preventDefault();const input=form.querySelector('[data-dock-title]'),button=form.querySelector('button'),error=form.querySelector('[data-dock-error]');error.hidden=true;void run(async()=>{try{const title=input.value.trim();if(!title)throw Error('Scrivi cosa devi fare.');const linkedOrder=form.querySelector('[data-dock-link]')?.checked?active?.id:'';const payload=await confirmTodoOrderReference({title,order_id:linkedOrder||''});if(!payload)return;await rpc('todo_save',payload);input.value='';renderDock();onChanged();toast('Attività aggiunta.');}catch(e){setUiText(error,e.message);error.hidden=false;error.focus?.();}},button);};
 renderList();lastTodos=state.data.todos;lastOrders=state.data.orders;lastThreads=state.data.agent_threads;attach();controls();
 if(focus&&!minimized){const control=focus.quick?panel.querySelector('[data-dock-title]'):focus.search?panel.querySelector('[data-dock-search]'):[...panel.querySelectorAll('[data-todo-inline-editor]')].find(el=>el.dataset.todoInlineEditor===focus.editor)?.querySelector('[data-todo-field="'+focus.field+'"]');if(control){control.focus({preventScroll:true});if(typeof focus.start==='number'&&control.setSelectionRange)try{control.setSelectionRange(focus.start,focus.end,focus.direction);}catch{}control.scrollTop=focus.scrollTop;control.scrollLeft=focus.scrollLeft;}}
 restoreDockScroll();
}
export function updateTodoDock(){
 if(typeof document==='undefined'||!document.body?.classList)return;
 if(!initialized){initialized=true;window.addEventListener('resize',()=>{if(mobileDock()){displayMode='docked';controls();}if(!opened||minimized||displayMode!=='floating'||!panel?.style.left)return;panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,parseFloat(panel.style.left)))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-60,parseFloat(panel.style.top)||0))+'px';});document.addEventListener('om-before-dialog-render',detach);document.addEventListener('om-dialog-rendered',()=>{if(opened)renderDock();else controls();});document.querySelector('#modal')?.addEventListener('close',()=>{if(opened)renderDock();});}
 const next=state.data?.profile.id||state.data?.profile.email||'',permitted=allowed();
 if(accountAllowed!==permitted||account!==next){accountAllowed=permitted;opened=permitted&&readTodoDockOpen(next);minimized=false;displayMode='docked';dragCleanup?.();cancelDockMotion(panel);hide();panel?.remove();pill?.remove();pill=null;panel=null;query='';filter='open';account=next;}
 if(opened){if(panel&&panel.dataset.context===(currentOrder()?.id||'')&&panel.dataset.editable===String(editable())){if(lastTodos!==state.data.todos||lastOrders!==state.data.orders||lastThreads!==state.data.agent_threads){renderList();lastTodos=state.data.todos;lastOrders=state.data.orders;lastThreads=state.data.agent_threads;}attach();}else renderDock();}controls();
}
export function configureTodoDock(options){onChanged=options.onChanged||onChanged;onOrder=options.onOrder||onOrder;}
export function toggleTodoDock(){
 if(!allowed())return;const next=state.data?.profile.id||state.data?.profile.email||'';if(account!==next||!accountAllowed)updateTodoDock();if(opened&&minimized){minimized=false;saveTodoDockOpen(account,true);renderDock();animateDockOpen(panel);return;}opened=!opened;saveTodoDockOpen(account,opened);
 if(opened){renderDock();revealDockPin(panel);animateDockOpen(panel);if(!mobileDock())panel.querySelector('[data-dock-search]')?.focus({preventScroll:true});}else{minimized=false;const closing=panel;animateDockClose(closing,()=>{if(!opened&&panel===closing){hide();closing?.remove();controls();}});controls();document.querySelector('[data-action="todo-dock"]')?.focus({preventScroll:true});}
}
