/** Responsabilità del modulo: Schede ordine ridotte a icona, con DOM e bozze indipendenti.
 * API principali: restoreMinimizedOrder, syncOrderWindows, clearOrderWindows.
 * Nessuna scheda o dato ordine viene trasferito a un altro account.
 */
import {resetOrderSections} from './order-section-controller.js';
import {state} from './data.js';
import {localizedHtml,labelHtml,setUiAttribute} from './i18n.js';
import {captureOrderPosition,restoreOrderPosition} from './order-position.js';
import {releaseOrderConcurrency} from './order-concurrency.js';
import {orderDialogDirty} from './order-unsaved.js';
import {registerUpdateGuard,controlHasDraft} from './update-safety.js';
const parked=new Map(),entries=new WeakMap();let signature='',serial=0,bar=null;
const node=root=>root?.querySelector?.('.order-editor');
const announce=()=>document.dispatchEvent(new CustomEvent('om-dialog-rendered'));
const busy=root=>!!root?.querySelector('[aria-busy="true"]');
function blank(){let root=document.querySelector('#modal');if(!root){root=document.createElement('dialog');root.id='modal';document.body.append(root);}return root;}
function draw(){
 if(typeof document==='undefined'||!document.body?.append||!document.createElement)return;
 if(!bar){bar=document.createElement('nav');bar.className='order-window-bar order-window-tray';setUiAttribute(bar,'aria-label','Ordini ridotti a icona');document.body.append(bar);}
 const current=document.querySelector('#modal');for(const old of document.querySelectorAll('dialog > .order-window-bar'))old.remove();
 const fill=target=>{target.replaceChildren();for(const [key,entry]of parked){const button=document.createElement('button');button.type='button';button.dataset.restoreOrderWindow=key;button.textContent=entry.title;button.title=entry.title;button.onclick=()=>restore(key);target.append(button);}};
 fill(bar);bar.hidden=!parked.size;
 if(current?.open&&node(current)&&!current.dataset.orderSuspended&&parked.size){const local=document.createElement('nav');local.className='order-window-bar';setUiAttribute(local,'aria-label','Ordini ridotti a icona');fill(local);current.querySelector('.sheet-head').after(local);}
}
function minimize(root){
 if(!root?.open||!node(root)||root.dataset.orderSuspended||document.querySelector('dialog[data-order-suspended="true"]')||busy(root))return false;
 syncOrderWindows(state.data?.profile);const entry=entries.get(root);if(!entry||entry.signature!==signature)return false;
 document.dispatchEvent(new CustomEvent('om-order-minimizing',{detail:{dialog:root}}));
 document.dispatchEvent(new CustomEvent('om-before-dialog-render',{detail:{dialog:root,suspend:true}}));
 entry.position=captureOrderPosition(root);entry.dirty=orderDialogDirty(root)||[...root.querySelectorAll('input,select,textarea')].some(controlHasDraft);entry.title=(root.querySelector('.sheet-head h2')?.textContent?.trim()||'Ordine')+(entry.id?'':' · '+entry.key);
 entry.consumeClose=true;root.dataset.orderMinimized='true';root.close();root.remove();parked.set(entry.key,entry);blank();draw();announce();return true;
}
function restore(key){
 syncOrderWindows(state.data?.profile);const entry=parked.get(key);if(!entry)return false;
 let current=document.querySelector('#modal');
 if(current?.open&&!minimize(current))return true;
 current=document.querySelector('#modal');
 if(current?.open)return true;
 document.dispatchEvent(new CustomEvent('om-before-dialog-render',{detail:{dialog:current}}));
 current?.remove();parked.delete(key);const root=entry.root;delete root.dataset.orderMinimized;root.id='modal';document.body.append(root);root.showModal();resetOrderSections(root);
 root.dispatchEvent(new CustomEvent('om-order-restored'));draw();announce();restoreOrderPosition(root,entry.position,{disclosures:false});
 requestAnimationFrame(()=>{if(root.open&&root.id==='modal')restoreOrderPosition(root,entry.position,{disclosures:false});});return true;
}
export function restoreMinimizedOrder(id){if(!id)return false;const entry=[...parked.values()].find(e=>e.id===id);return entry?restore(entry.key):false;}
export function clearOrderWindows(){for(const entry of parked.values()){releaseOrderConcurrency(entry.root);entry.consumeClose=false;entry.root.dispatchEvent(new Event('close'));entry.root.remove();}parked.clear();draw();}
export function syncOrderWindows(profile){const next=profile?JSON.stringify([profile.email,profile.role,profile.read_only,profile.agent,Object.entries(profile.permissions||{}).sort(([a],[b])=>a.localeCompare(b))]):'';if(signature!==next){clearOrderWindows();signature=next;}}
function bind(){
 syncOrderWindows(state.data?.profile);const root=document.querySelector('#modal');if(!node(root)||!root.open){draw();return;}
 let entry=entries.get(root);if(!entry){entry={root,key:String(++serial),id:node(root).dataset.orderId,dirty:false,signature};entries.set(root,entry);
  root.addEventListener('close',event=>{if(entry.consumeClose){entry.consumeClose=false;event.stopImmediatePropagation();return;}queueMicrotask(draw);},true);
 }
 entry.id=node(root).dataset.orderId;entry.signature=signature;
 if(!document.querySelector('dialog[data-order-suspended="true"]')&&!root.querySelector('[data-minimize-order]')){const button=document.createElement('button');button.type='button';button.dataset.minimizeOrder='';button.innerHTML=localizedHtml`<span aria-hidden="true">—</span><span class="sr-only">${labelHtml('Riduci a icona')}</span>`;setUiAttribute(button,'aria-label','Riduci a icona');setUiAttribute(button,'title','Riduci a icona');button.onclick=()=>minimize(root);root.querySelector('.sheet-head [data-close]').before(button);}
 draw();
}
if(typeof document!=='undefined'&&document.addEventListener){document.addEventListener('om-dialog-rendered',bind);registerUpdateGuard({},()=>parked.size>0);globalThis.window?.addEventListener?.('beforeunload',event=>{if([...parked.values()].some(e=>e.dirty)){event.preventDefault();event.returnValue='';}});}
