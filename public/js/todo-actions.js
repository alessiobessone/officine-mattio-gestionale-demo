/** Responsabilità del modulo: Attività: stato, azioni e comunicazioni; modulo todo-actions.
 * API principali: TODO_ACTION_LIMIT, todoActions, romeDateInput, todoActionInstant, todoActionEntries, todoActionsHtml, refreshTodoActionLists (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,setInterfaceText,setUiText,uiMarkup} from './i18n.js';
import {esc} from './domain.js';
export const TODO_ACTION_LIMIT=200;
export function todoActions(todo={}){return (Array.isArray(todo.actions)?todo.actions:[]).filter(a=>a&&typeof a.id==='string'&&typeof a.text==='string').sort((a,b)=>(Date.parse(a.occurred_at)||0)-(Date.parse(b.occurred_at)||0)||(Date.parse(a.created_at)||0)-(Date.parse(b.created_at)||0));}
export function romeDateInput(value=new Date()){
 const d=new Date(value);if(!Number.isFinite(d.valueOf()))return '';
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));
 return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export function todoActionInstant(value){
 if(!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error('Indica data e ora dell’azione.');
 const wall=Date.parse(value+'Z');
 for(const offset of [120,60]){const d=new Date(wall-offset*60000);if(romeDateInput(d)===value)return d.toISOString();}
 throw Error('Data o ora non valida per il fuso orario italiano.');
}
const date=value=>{const d=new Date(value);return Number.isFinite(d.valueOf())?d.toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'}):'';};
export function todoActionEntries(todo){return todoActions(todo).map(a=>localizedHtml`<li><div class="todo-action-meta"><time datetime="${esc(a.occurred_at)}">${esc(date(a.occurred_at))}</time><span>${esc(a.author_name||a.author_email||'Autore non disponibile')}</span></div><p>${esc(a.text)}</p></li>`).join('')||uiMarkup('<li class="subtle">Nessuna azione registrata.</li>');}
export function todoActionsHtml(todo,editable=false){const n=todoActions(todo).length;return localizedHtml`<details class="todo-actions" data-todo-actions="${esc(todo.id)}"><summary>Azioni svolte · <span data-todo-action-count>${n}</span></summary><ol data-todo-action-list>${todoActionEntries(todo)}</ol>${editable&&!todo.deleted_at?localizedHtml`<button type="button" data-todo-action-new>＋ Aggiungi azione</button><div data-todo-action-editor hidden><label>Cosa è stato fatto?<textarea data-todo-action-text maxlength="4000" rows="3" placeholder="Descrivi l’azione svolta…"></textarea></label><label>Data e ora (Italia)<input type="datetime-local" data-todo-action-date min="2000-01-01T00:00" max="2099-12-31T23:59"></label><p class="subtle">L’autore viene registrato automaticamente. L’azione si salva subito, separatamente dai dettagli del ToDo e dalla bozza dell’ordine.</p><p data-todo-action-error role="alert" hidden></p><div class="actions"><button type="button" class="primary" data-todo-action-save>Salva azione</button><button type="button" data-todo-action-cancel>Annulla</button></div></div>`:''}</details>`;}
export function refreshTodoActionLists(root,lookup){for(const box of root.querySelectorAll('[data-todo-actions]')){const todo=lookup(box.dataset.todoActions);if(!todo)continue;const list=box.querySelector('[data-todo-action-list]'),html=todoActionEntries(todo);if(list.innerHTML!==html)list.innerHTML=html;setInterfaceText(box.querySelector('[data-todo-action-count]'),String(todoActions(todo).length));}}
export function bindTodoActions(root,{lookup,save,run,notify=()=>{}}){
 refreshTodoActionLists(root,lookup);
 for(const box of root.querySelectorAll('[data-todo-actions]')){
  const editor=box.querySelector('[data-todo-action-editor]');if(!editor)continue;
  const text=editor.querySelector('[data-todo-action-text]'),when=editor.querySelector('[data-todo-action-date]'),error=editor.querySelector('[data-todo-action-error]'),button=editor.querySelector('[data-todo-action-save]');
  const close=()=>{editor.hidden=true;text.value='';when.value='';error.hidden=true;};
  box.querySelector('[data-todo-action-new]').onclick=()=>{if(!editor.hidden){text.focus();return;}when.value=romeDateInput();editor.hidden=false;error.hidden=true;text.focus({preventScroll:true});};
  editor.querySelector('[data-todo-action-cancel]').onclick=()=>{if(text.value.trim()&&!window.confirm('Scartare l’azione non ancora salvata?'))return;close();};
  editor.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.tagName!=='BUTTON'){e.preventDefault();e.stopPropagation();}};
  button.onclick=()=>run(async()=>{error.hidden=true;try{const todo=lookup(box.dataset.todoActions);if(!todo||todo.deleted_at)throw Error('Attività non disponibile. Aggiorna la lista.');const body=text.value.trim();if(!body||body.length>4000)throw Error('Descrivi l’azione con un testo da 1 a 4000 caratteri.');if(todoActions(todo).length>=TODO_ACTION_LIMIT)throw Error('Massimo 200 azioni per ToDo.');await save({id:todo.id,version:todo.version,text:body,occurred_at:todoActionInstant(when.value)});close();refreshTodoActionLists(root,lookup);notify();}catch(e){setUiText(error,e.message);error.hidden=false;throw e;}},button);
 }
}
