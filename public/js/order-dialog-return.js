/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-dialog-return.
 * API principali: isOrderContent, dialogForContent, parentOrderPosition, resumeOrderParent.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {captureOrderPosition,restoreOrderPosition} from './order-position.js';
const parents=new WeakMap();let serial=0;
const orderNode=modal=>modal?.querySelector?.('.order-editor');
export const isOrderContent=html=>/class=["'][^"']*\border-editor\b/.test(String(html));
function restore(child){const entry=parents.get(child);if(!entry)return null;parents.delete(child);child.removeAttribute('id');entry.parent.id='modal';delete entry.parent.dataset.orderSuspended;child.remove();restoreOrderPosition(entry.parent,entry.position);if(typeof CustomEvent==='function')entry.parent.ownerDocument.dispatchEvent(new CustomEvent('om-dialog-rendered',{detail:{dialog:entry.parent,restored:true}}));const apply=()=>{if(entry.parent.open&&entry.parent.id==='modal')restoreOrderPosition(entry.parent,entry.position);};globalThis.requestAnimationFrame?.(apply);return entry.parent;}
export function dialogForContent(current,html){
 if(isOrderContent(html)&&orderNode(parents.get(current)?.parent)){const entry=parents.get(current);restore(current);if(current.open)current.close();return entry.parent;}
 const order=isOrderContent(html);
 if(!current?.open||!(order?current.querySelector?.('[data-kreta-import],.work-queue-panel'):orderNode(current)))return current;
 const doc=current.ownerDocument;if(!doc?.createElement||!doc.body?.append)return current;
 const position=captureOrderPosition(current),child=doc.createElement('dialog');current.id='order-parent-'+(++serial);current.dataset.orderSuspended='true';child.id='modal';child.className='order-child-dialog';parents.set(child,{parent:current,position});doc.body.append(child);
 child.addEventListener('close',()=>queueMicrotask(()=>{if(!child.open)restore(child);}));return child;
}
export function parentOrderPosition(id){const current=document.querySelector('#modal'),entry=parents.get(current);return entry&&orderNode(entry.parent)?.dataset.orderId===id?entry.position:null;}
export function resumeOrderParent(id,version){const current=document.querySelector('#modal'),entry=parents.get(current),node=orderNode(entry?.parent);if(!entry||current.open||node?.dataset.orderId!==id||Number(node.dataset.orderVersion)!==Number(version))return false;restore(current);return true;}
