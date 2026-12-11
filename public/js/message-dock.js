/** Responsabilità del modulo: Supporto applicativo: message dock.
 * API principali: configureMessageDock, updateMessageDock, toggleMessageDock.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {compareNatural} from './natural-sort.js';
import {localizedHtml} from './i18n.js';
import {setInterfaceText,setUiAttribute,uiMarkup,uiText} from './i18n.js';
import {animateDockOpen,animateDockClose,cancelDockMotion} from './sidebar-motion.js';
import {registerUpdateGuard} from './update-safety.js';
import {captureDockScroll} from './dock-scroll.js';
import {syncDockPin,revealDockPin} from './dock-pin.js';
import {canUseCommunications} from './role-permissions.js';
import {syncDockLayout,mobileDock} from './dock-layout.js';
import {searchMatches} from './text-search.js';
import {audienceControls,compositionModeControls} from './message-channels.js';
import {ensureAllOrders,state,isAdmin} from './data.js';
import {ROLES,esc} from './domain.js';
import {bindMessageDock,refreshAgentThreads} from './agent-threads.js';
import {messageTopbarCounts} from './message-topbar.js';
import {animateLayoutChange} from './interface-motion.js';
import {run} from './ui.js';
import {confirmOrderNavigation} from './order-unsaved.js';

let panel,pill,controller,opened=false,minimized=false,reading=false,displayMode='docked',account='',initialized=false,onOrder=()=>{},prepareEmail=()=>{},lastThreads;
registerUpdateGuard('message-dock',()=>!!controller?.hasDrafts());
const allowed=canUseCommunications;
const visible=()=>!panel?.classList.contains('dock-auto-hidden')&&opened&&!minimized&&reading&&!!panel?.isConnected&&(!panel.closest('dialog')||panel.closest('dialog').open);
const host=()=>[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;
function hide(){if(panel?.isConnected&&panel.hidePopover&&panel.matches(':popover-open'))panel.hidePopover();}
function attach(){if(!opened||!panel)return;const parent=host();if(panel.parentElement===parent&&(minimized||!panel.showPopover||panel.matches(':popover-open'))){controls();return;}const restoreScroll=captureDockScroll(panel);if(panel.parentElement!==parent){hide();parent.append(panel);}if(!minimized&&panel.showPopover&&!panel.matches(':popover-open'))panel.showPopover();controls();restoreScroll();}
function controls(){
 if(mobileDock())displayMode='docked';
 queueMicrotask(syncDockLayout);
 if(panel)queueMicrotask(()=>{if(panel)syncDockPin(panel,{kind:'message',account,floating:displayMode==='floating'});});
 const counts=messageTopbarCounts(state.data?.agent_threads||[]);
 document.body.classList.toggle('message-dock-open',opened&&!minimized&&displayMode==='docked');
 document.body.classList.toggle('message-dock-minimized',opened&&minimized);
 document.querySelectorAll('[data-action="message-dock"]').forEach(b=>b.setAttribute('aria-expanded',String(opened&&!minimized)));
 if(panel){panel.hidden=minimized;panel.classList.toggle('message-floating',displayMode==='floating');panel.classList.toggle('message-dock-reading',reading);panel.querySelector('[data-message-back]').hidden=!reading;setInterfaceText(panel.querySelector('[data-message-mode]'),(displayMode==='floating'?uiText(["⇥ Laterale"]):uiText(["↗ Flottante"])));setInterfaceText(panel.querySelector('[data-message-count]'),String(counts.unread));}
 if(!pill){pill=document.createElement('button');pill.type='button';pill.className='message-dock-pill';setUiAttribute(pill,'aria-label',uiText(["Ripristina finestra messaggi"]));pill.onclick=()=>{minimized=false;attach();animateDockOpen(panel);void refreshAgentThreads().catch(()=>{});};}
 setInterfaceText(pill,uiText(["✉ Messaggi · "," ↗"],counts.unread));pill.hidden=!opened||!minimized;if(pill.parentElement!==host())host().append(pill);
}
function reset(){cancelDockMotion(panel);hide();panel?.remove();pill?.remove();panel=pill=controller=null;opened=minimized=reading=false;displayMode='docked';lastThreads=null;controls();}
function close(){if(controller?.hasDrafts()&&!window.confirm('Ci sono risposte non salvate nei messaggi. Vuoi chiudere e perdere le bozze?'))return;opened=false;const closing=panel;animateDockClose(closing,()=>{if(!opened&&panel===closing)reset();});controls();document.querySelector('[data-action="message-dock"]')?.focus({preventScroll:true});}
function create(){
 panel=document.createElement('aside');panel.id='message-dock';panel.className='message-dock';panel.setAttribute('popover','manual');if(!panel.showPopover)panel.removeAttribute('popover');setUiAttribute(panel,'aria-label',uiText(["Pannello messaggi"]));panel.setAttribute('role','complementary');
 panel.innerHTML=localizedHtml(["<header class=\"message-dock-head\"><div><span>COMUNICAZIONI ORDINI</span><h2>✉ Messaggi <b data-message-count>0</b></h2></div><div class=\"message-window-controls\"><button type=\"button\" data-message-mode aria-label=\"Cambia modalità messaggi\">↗ Flottante</button><button type=\"button\" data-message-minimize aria-label=\"Riduci messaggi a icona\">−</button><button type=\"button\" data-message-close aria-label=\"Chiudi pannello messaggi\">×</button></div></header><button type=\"button\" class=\"message-dock-back\" data-message-back hidden>← Tutte le conversazioni</button><section class=\"agent-inbox message-dock-inbox\"><div class=\"message-dock-controls\"><label>Cerca messaggi o ordine<input type=\"search\" data-agent-search placeholder=\"Ordine, cliente, oggetto, testo…\" autocomplete=\"off\"></label><div class=\"message-dock-filters\">","</div><div class=\"message-dock-selects\"><label>Stato<select data-agent-status><option value=\"\">Tutti</option><option value=\"unread\">Da leggere</option><option value=\"read\">Letta</option><option value=\"managing\">Da gestire</option><option value=\"done\">Gestita</option></select></label><label>Canale<select data-message-channel><option value=\"all\">Tutti</option><option value=\"internal\">Messaggi interni</option><option value=\"email\">Email</option></select></label><button type=\"button\" data-agent-refresh aria-label=\"Aggiorna messaggi\">↻</button></div></div><div class=\"agent-thread-error\" role=\"alert\"></div><div class=\"agent-thread-list\"></div><div class=\"agent-thread-detail\" aria-live=\"polite\"></div></section><footer class=\"message-dock-footer\"><button type=\"button\" data-message-full>Apri pagina Messaggi e richieste ↗</button></footer>"],[['open','Aperte'],['unread','Non lette'],['urgent','Urgenti'],['closed','Chiuse'],['all','Tutte']].map(([key,label])=>'<button type="button" data-request-mode="'+key+'" aria-pressed="'+(key==='open')+'">'+label+uiMarkup(' <b>0</b></button>')).join(''));
 const canCreate=state.data.profile.role!=='god'||isAdmin();
 if(canCreate){const form=document.createElement('form');form.className='agent-thread-create message-dock-create';form.hidden=true;form.innerHTML=localizedHtml(["<label>Cerca ordine<input type=\"search\" data-message-order-search placeholder=\"Numero, telaio o cliente…\"></label><label>Ordine<select name=\"orderId\" required><option value=\"\">Scegli un ordine…</option></select></label>","<label>Oggetto<input name=\"title\" maxlength=\"180\" required></label><label>Messaggio<textarea name=\"body\" rows=\"4\" maxlength=\"8000\" required></textarea></label><label class=\"check\"><input type=\"checkbox\" name=\"urgent\">Urgente</label><div data-message-new-audience></div><button type=\"submit\" class=\"primary\">Salva messaggio interno</button>"],isAdmin()?compositionModeControls():'');
 panel.querySelector('.message-dock-controls').insertAdjacentHTML('beforeend',uiMarkup('<button type="button" class="primary" data-message-compose>＋ Nuovo messaggio</button>'));panel.querySelector('.agent-thread-error').after(form);
 const select=form.elements.orderId,search=form.querySelector('[data-message-order-search]'),audience=form.querySelector('[data-message-new-audience]'),current=document.querySelector('#modal[open] [data-agent-order]')?.dataset.agentOrder;
 const choose=()=>{if(isAdmin())audience.innerHTML=audienceControls(select.value);};
 const showOrders=()=>{const selected=select.value;select.replaceChildren(new Option('Scegli un ordine…',''),...[...(state.data.orders||[])].sort((a,b)=>compareNatural(String(b.fields.ORDINE),String(a.fields.ORDINE))).filter(o=>searchMatches(search.value,[o.fields.ORDINE,o.fields.CLIENTE,o.fields.TELAIO])).map(o=>new Option('#'+o.fields.ORDINE+' · '+(o.fields.CLIENTE||'')+' · '+(o.fields.TELAIO||''),o.id,false,o.id===selected)));choose();};
 showOrders();if(current){select.value=current;choose();}search.oninput=showOrders;select.onchange=choose;
 panel.querySelector('[data-message-compose]').onclick=()=>{if(!form.hidden){form.hidden=true;return;}void run(async()=>{await ensureAllOrders();if(!form.isConnected)return;showOrders();form.hidden=false;search.focus({preventScroll:true});});};
 }
 document.body.append(panel);
 controller=bindMessageDock(panel.querySelector('.message-dock-inbox'),id=>{const modal=document.querySelector('#modal[open]');if(modal&&!confirmOrderNavigation(modal))return;onOrder(id);},{isVisible:visible,onThreadLoaded:()=>{reading=true;controls();},prepareEmail:(...args)=>{const modal=document.querySelector('#modal[open]');if(modal&&!confirmOrderNavigation(modal))return;prepareEmail(...args);}});
 panel.querySelector('[data-message-back]').onclick=()=>{reading=false;controls();};
 panel.querySelector('[data-message-close]').onclick=close;
 panel.querySelector('[data-message-minimize]').onclick=()=>{minimized=true;const closing=panel;animateDockClose(closing,()=>{if(minimized&&panel===closing){hide();controls();}});};
 panel.querySelector('[data-message-mode]').onclick=()=>animateLayoutChange(panel,()=>{if(mobileDock())return;displayMode=displayMode==='docked'?'floating':'docked';panel.style.left=panel.style.top='';controls();});
 panel.querySelector('[data-message-full]').onclick=()=>{const modal=document.querySelector('#modal[open]');if(modal&&!confirmOrderNavigation(modal))return;if(modal)modal.close();document.querySelector('.nav [data-view="agent-requests"]')?.click();};
 const head=panel.querySelector('.message-dock-head');head.onpointerdown=e=>{if(displayMode!=='floating'||e.button!==0||e.target.closest('button'))return;const rect=panel.getBoundingClientRect(),dx=e.clientX-rect.left,dy=e.clientY-rect.top;head.setPointerCapture(e.pointerId);const move=v=>{panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,v.clientX-dx))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-60,v.clientY-dy))+'px';};const end=()=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',end);head.removeEventListener('pointercancel',end);};head.addEventListener('pointermove',move);head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);};
}
export function configureMessageDock(options){onOrder=options.onOrder||onOrder;prepareEmail=options.prepareEmail||prepareEmail;}
export function updateMessageDock(){
 if(typeof document==='undefined'||!document.body?.classList)return;
 if(!initialized){initialized=true;document.addEventListener('om-before-dialog-render',()=>{if(opened){const restoreScroll=captureDockScroll(panel);hide();document.body.append(panel);restoreScroll();}});document.addEventListener('om-dialog-rendered',attach);document.addEventListener('close',()=>queueMicrotask(attach),true);window.addEventListener('beforeunload',e=>{if(controller?.hasDrafts()){e.preventDefault();e.returnValue='';}});window.addEventListener('resize',()=>{if(mobileDock()){displayMode='docked';controls();}if(displayMode!=='floating'||!panel?.style.left)return;panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,parseFloat(panel.style.left)))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-60,parseFloat(panel.style.top)||0))+'px';});}
 const next=state.data?.profile?.id||state.data?.profile?.email||'';if(!allowed()||next!==account){reset();account=next;}
 if(opened){attach();if(lastThreads!==state.data?.agent_threads){lastThreads=state.data?.agent_threads;panel.querySelector('.message-dock-inbox').dispatchEvent(new CustomEvent('agent-threads-updated'));}}controls();
}
export function toggleMessageDock(){if(!allowed())return;if(opened&&!minimized){close();return;}opened=true;minimized=false;if(!panel)create();attach();revealDockPin(panel);animateDockOpen(panel);void refreshAgentThreads().catch(()=>{});}
