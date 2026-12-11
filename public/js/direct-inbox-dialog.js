/** Responsabilità del modulo: Comunicazioni dirette tra utenti autorizzati; modulo direct-inbox.
 * API principali: openDirectInbox, composeDirectMessage (caricamento differito).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {download} from './ui.js';
import {canDirectMessage,validateDirectMessage,directMessageKey,groupDirectMessages} from './direct-message-model.js';
import {confirmOrderNavigation} from './order-unsaved.js';
import {registerUpdateGuard} from './update-safety.js';
import {translate} from './i18n.js';
import {searchMatches} from './text-search.js';
import {localizedHtml,languageFlags,setUiText,uiText} from './i18n.js';
import {state,rpc} from './data.js';
import {esc} from './domain.js';
import {refreshDirectInbox,updateDirectBadge} from './direct-inbox.js';
const actor=()=>state.data?.profile?.email||'';
export async function openDirectInbox(){
 const email=actor();if(!email)return;const previous=document.activeElement,dialog=document.createElement('dialog');dialog.className='component-conversation-modal direct-inbox-modal';dialog.innerHTML=localizedHtml`<div class="sheet-head"><h2>Comunicazioni dirette</h2><div class="dialog-language-tools">${languageFlags()}</div><button type="button" data-direct-close aria-label="Chiudi">✕</button></div><div class="sheet-body"><p>Messaggi condivisi con te. La ricezione non concede accesso all’ordine o all’attività di origine.</p><div data-direct-error role="alert"></div><div class="actions"><button type="button" data-direct-compose>＋ Nuovo messaggio</button><button type="button" data-direct-refresh>Aggiorna</button><button type="button" data-direct-export>Esporta storico JSON</button></div><form class="direct-inbox-filters" data-direct-filters>
 <label>Cerca nei messaggi<input type="search" name="query" maxlength="180" placeholder="Oggetto o testo"></label><button type="reset" class="compact-filter-reset">Azzera filtri</button>
 <label>Mittente<input type="search" name="sender" maxlength="254" placeholder="Email mittente"></label>
 <label>Destinatario<input type="search" name="recipient" maxlength="254" placeholder="Email destinatario"></label>
 <label>Direzione<select name="direction"><option value="">Tutte</option><option value="received">Ricevute</option><option value="sent">Inviate</option></select></label>
 <div class="actions"><button type="submit">Cerca</button></div>
 </form><div data-direct-list></div><button type="button" data-direct-more hidden>Carica precedenti</button></div>`;document.body.append(dialog);dialog.showModal();let rows=[],next=null,busy=false,observer=null,marking=false;const pending=new Map();
 let openingOrder=false,filters={};
 const filterForm=dialog.querySelector('[data-direct-filters]');
 const close=()=>dialog.close();dialog.querySelector('[data-direct-close]').onclick=close;dialog.addEventListener('close',()=>{observer?.disconnect();dialog.remove();if(!openingOrder&&previous?.isConnected)previous.focus({preventScroll:true});},{once:true});
 const mark=message=>{if(!message?.unread)return;pending.set(message.source+':'+message.id,{source:message.source,id:message.id});void flush();};
 const flush=async()=>{if(marking||!pending.size||!dialog.isConnected||actor()!==email)return;marking=true;const messages=[...pending.values()].slice(0,50);messages.forEach(m=>pending.delete(m.source+':'+m.id));try{await rpc('direct_inbox_seen',{messages});if(actor()!==email||!dialog.isConnected)return;for(const m of messages){const row=rows.find(x=>x.id===m.id&&x.source===m.source);if(row)row.unread=false;dialog.querySelector('[data-direct-mark="'+m.source+':'+m.id+'"]')?.remove();}await refreshDirectInbox();}catch(e){if(dialog.isConnected)setUiText(dialog.querySelector('[data-direct-error]'),e.message);}finally{marking=false;if(pending.size)void flush();}};
 const observeVisible=()=>{observer?.disconnect();if(typeof IntersectionObserver!=='function')return;observer=new IntersectionObserver(entries=>{if(document.hidden||!dialog.open)return;for(const entry of entries)if(entry.isIntersecting){const article=entry.target.closest('[data-direct-id]');mark(rows.find(m=>m.id===article.dataset.directId&&m.source===article.dataset.directSource));}},{root:dialog.querySelector('.sheet-body'),threshold:0.1});for(const header of dialog.querySelectorAll('[data-direct-id] :is(h3,h4)'))observer.observe(header);};
 dialog.querySelector('[data-direct-export]').onclick=async()=>{try{let all=[],cursor=null;do{const r=await rpc('direct_inbox_list',cursor?{before:cursor}:{});if(actor()!==email)return;all.push(...r.messages);cursor=r.next;}while(cursor);download('comunicazioni.json',new Blob([JSON.stringify({exported_at:new Date().toISOString(),messages:all},null,2)],{type:'application/json'}));}catch(e){setUiText(dialog.querySelector('[data-direct-error]'),e.message);}};
 const openLinkedOrder=async button=>{
  if(openingOrder)return;
  const id=button.dataset.directOrder,modal=document.querySelector('#modal[open]');
  const current=modal?.querySelector('.order-editor')?.dataset.orderId;
  if(modal&&current!==id&&!confirmOrderNavigation(modal))return;
  openingOrder=true;
  button.disabled=true;
  const error=dialog.querySelector('[data-direct-error]');
  setUiText(error,'');
  try{
   const snapshot=await rpc('order_snapshot',{id});
   if(actor()!==email||!dialog.open)return;
   if(!snapshot.order_state?.order)throw Error(translate('Ordine non disponibile.'));
   if(current!==id){
    const {orderDialog}=await import('./forms-loader.js');
    if(actor()!==email||!dialog.open)return;
    await orderDialog(id);
   }
   close();
  }catch(cause){
   if(dialog.open)setUiText(error,cause.message);
  }finally{
   if(dialog.open){openingOrder=false;button.disabled=false;}
  }
 };
 const renderMessage=(message,reply=false)=>localizedHtml`<div class="direct-message" data-direct-source="${esc(message.source)}" data-direct-id="${esc(message.id)}">
  ${reply?localizedHtml`<h4>${esc(message.title)}</h4>`:localizedHtml`<h3>${esc(message.title)}</h3>`}
  <dl class="direct-message-people">
   <div><dt>Mittente</dt><dd>${esc(message.author_email)}</dd></div>
   <div><dt>Destinatari</dt><dd>${message.recipients?.length?message.recipients.map(esc).join(', '):localizedHtml`<span>Destinatari non disponibili</span>`}</dd></div>
  </dl>
  <small>${esc(new Date(message.created_at).toLocaleString('it-IT',{timeZone:'Europe/Rome'}))}</small>
  <p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(message.body)}</p>
  ${message.unread?localizedHtml`<button type="button" data-direct-mark="${esc(directMessageKey(message))}">Segna come letto</button>`:''}
  ${message.author_email!==email?localizedHtml`<button type="button" data-direct-reply="${esc(directMessageKey(message))}">Rispondi</button>`:''}
 </div>`;
 const load=async(more=false)=>{
  if(busy)return;
  busy=true;
  const controls=[...filterForm.querySelectorAll('button'),dialog.querySelector('[data-direct-more]'),dialog.querySelector('[data-direct-refresh]')];
  for(const control of controls)control.disabled=true;
  setUiText(dialog.querySelector('[data-direct-error]'),'');
  try{
   const result=await rpc('direct_inbox_list',{...filters,...(more&&next?{before:next}:{})});
   if(!dialog.isConnected||actor()!==email)return;
   const combined=[...(more?rows:[]),...(result.context||[]),...result.messages];
   rows=[...new Map(combined.map(message=>[directMessageKey(message),message])).values()];
   next=result.next;
   updateDirectBadge(result.unread);
   const groups=groupDirectMessages(rows);
   dialog.querySelector('[data-direct-list]').innerHTML=groups.map(({original,replies})=>localizedHtml`<article class="panel" data-direct-conversation>
    ${original.order_id?localizedHtml`<button type="button" data-direct-order="${esc(original.order_id)}">${original.order_number?uiText(['Apri ordine #',''],original.order_number):uiText(['Apri ordine'])}</button>`:''}
    ${renderMessage(original)}
    ${replies.length?localizedHtml`<div class="direct-replies"><h3>Risposte</h3>${replies.map(reply=>renderMessage(reply,true)).join('')}</div>`:''}
   </article>`).join('')||(Object.keys(filters).length?localizedHtml`<p>Nessuna comunicazione corrisponde ai filtri.</p>`:localizedHtml`<p>Nessuna comunicazione.</p>`);
   dialog.querySelector('[data-direct-more]').hidden=!next;
   observeVisible();
  }catch(error){
   if(dialog.isConnected)setUiText(dialog.querySelector('[data-direct-error]'),error.message);
  }finally{busy=false;for(const control of controls)control.disabled=false;}
 };
 dialog.querySelector('[data-direct-compose]').onclick=()=>void composeDirectMessage(null,()=>load()).catch(e=>setUiText(dialog.querySelector('[data-direct-error]'),e.message));dialog.addEventListener('click',e=>{const order=e.target.closest('[data-direct-order]');if(order){void openLinkedOrder(order);return;}const seen=e.target.closest('[data-direct-mark]');if(seen)mark(rows.find(m=>m.source+':'+m.id===seen.dataset.directMark));const b=e.target.closest('[data-direct-reply]');if(b){const message=rows.find(m=>m.source+':'+m.id===b.dataset.directReply);void composeDirectMessage(message,()=>load()).catch(e=>setUiText(dialog.querySelector('[data-direct-error]'),e.message));}});
 filterForm.onsubmit=event=>{
  event.preventDefault();
  if(busy)return;
  filters=Object.fromEntries([...new FormData(filterForm)].map(([key,value])=>[key,value.trim()]).filter(([,value])=>value));
  void load();
 };
 filterForm.onreset=()=>{if(!busy){filters={};void load();}};
 dialog.querySelector('[data-direct-refresh]').onclick=()=>load();dialog.querySelector('[data-direct-more]').onclick=()=>load(true);await load();return dialog;
}
export async function composeDirectMessage(parent=null,onSaved=()=>{}){
 const email=actor();if(!canDirectMessage(state.data?.profile))return;
 const recipients=await rpc('direct_recipient_list');if(actor()!==email)return;
 const dialog=document.createElement('dialog');dialog.className='component-conversation-modal direct-inbox-modal';dialog.innerHTML=localizedHtml`<div class="sheet-head"><h2>Nuovo messaggio</h2><div class="dialog-language-tools">${languageFlags()}</div><button type="button" data-direct-cancel aria-label="Chiudi">✕</button></div><div class="sheet-body"><div data-direct-compose-error role="alert"></div><form data-direct-form><label>Oggetto<input name="title" maxlength="180" required value="${esc(parent?('Re: '+parent.title).slice(0,180):'')}"></label><fieldset><legend>Destinatari</legend><label>Cerca un utente<input type="search" data-direct-search placeholder="Nome o email…"></label><div data-direct-recipients>${recipients.map(a=>localizedHtml`<label class="check" data-direct-person><input type="checkbox" name="audience" value="${esc(a.email)}" ${parent?.author_email===a.email?'checked':''}>${esc(a.name)} · ${esc(a.email)}</label>`).join('')}</div></fieldset><label>Messaggio<textarea name="body" rows="6" maxlength="8000" required></textarea></label><p>Il messaggio viene recapitato nel gestionale ai destinatari selezionati.</p><button type="submit" class="primary">Invia messaggio interno</button></form></div>`;
 document.body.append(dialog);dialog.showModal();const form=dialog.querySelector('form');let busy=false,saved=false;const messageId=crypto.randomUUID();const initial=JSON.stringify([...new FormData(form)]);const dirty=()=>!saved&&JSON.stringify([...new FormData(form)])!==initial;const unregister=registerUpdateGuard(dialog,()=>busy||dirty());const close=()=>{if(!busy&&(!dirty()||confirm(translate('Ci sono modifiche non salvate. Chiudere senza salvare?'))))dialog.close();};dialog.querySelector('[data-direct-cancel]').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',()=>{unregister();dialog.remove();},{once:true});form.querySelector('[data-direct-search]').oninput=e=>{for(const label of form.querySelectorAll('[data-direct-person]'))label.hidden=!label.querySelector('input').checked&&!searchMatches(e.target.value,label.textContent);};
 form.onsubmit=e=>{e.preventDefault();if(busy)return;busy=true;const b=form.querySelector('[type=submit]');b.disabled=true;setUiText(dialog.querySelector('[data-direct-compose-error]'),'');void(async()=>{try{if(actor()!==email)throw Error('Account cambiato durante l’operazione.');const payload=validateDirectMessage({id:messageId,title:form.elements.namedItem('title').value,body:form.elements.body.value,audience:[...form.querySelectorAll('[name=audience]:checked')].map(el=>el.value),...(parent?{parent_source:parent.source,parent_id:parent.id}:{})});await rpc('direct_message_save',payload);if(actor()!==email)return;saved=true;dialog.close();await onSaved();await refreshDirectInbox();}catch(error){if(dialog.isConnected)setUiText(dialog.querySelector('[data-direct-compose-error]'),error.message);}finally{busy=false;if(b.isConnected)b.disabled=false;}})();};return dialog;
}
