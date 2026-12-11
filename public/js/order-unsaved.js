/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-unsaved.
 * API principali: confirmOrderNavigation, bindUnsavedOrderGuard, messageFormDirty, bindUnsavedMessageGuard.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {registerUpdateGuard} from './update-safety.js';
const dirtyChecks=new WeakMap();
export const orderDialogDirty=modal=>!!dirtyChecks.get(modal)?.();
const guards=new WeakMap(),navigation=new WeakMap(),messageRoots=new WeakMap(),messageModals=new WeakSet();
export const confirmOrderNavigation=modal=>navigation.get(modal)?.()??confirmMessageDrafts(modal);
export function bindUnsavedOrderGuard(modal,form,snapshot){
 guards.get(modal)?.();let baseline=snapshot();
 const active=()=>form.isConnected&&modal.querySelector('#order-form')===form;
 const dirty=()=>active()&&snapshot()!==baseline;dirtyChecks.set(modal,()=>dirty()||hasMessageDrafts(modal));
 const mayClose=()=>!(dirty()||hasMessageDrafts(modal))||window.confirm('Ci sono modifiche o messaggi non salvati. Vuoi chiudere e perderli? Premi Annulla per restare e salvarli.');
 const releaseGuard=registerUpdateGuard(form,()=>dirty()||hasMessageDrafts(modal));
 navigation.set(modal,mayClose);
 const cancel=event=>{if(active()&&!mayClose())event.preventDefault();};
 const unload=event=>{if(dirty()){event.preventDefault();event.returnValue='';}};
 const closeButton=modal.querySelector('[data-close]');if(closeButton)closeButton.onclick=()=>{if(mayClose())modal.close();};
 const dispose=()=>{releaseGuard();if(navigation.get(modal)===mayClose)navigation.delete(modal);modal.removeEventListener?.('cancel',cancel);window.removeEventListener?.('beforeunload',unload);modal.removeEventListener?.('close',dispose);};
 modal.addEventListener('cancel',cancel);modal.addEventListener('close',dispose);window.addEventListener?.('beforeunload',unload);guards.set(modal,dispose);
 return {dirty,mayClose,rebase:transform=>{baseline=transform(baseline);},markSaved:()=>{baseline=snapshot();}};
}

export const messageFormDirty=form=>[...form.elements].filter(el=>el.name).some(el=>el.type==='checkbox'?el.checked!==el.defaultChecked:el.tagName==='SELECT'?el.value!==([...el.options].find(o=>o.defaultSelected)||el.options[0])?.value:el.value!==el.defaultValue);
function hasMessageDrafts(modal){return [...(messageRoots.get(modal)||[])].some(([root,extraDirty])=>root.isConnected&&(extraDirty()||[...root.querySelectorAll('.agent-thread-create,.agent-thread-reply')].some(messageFormDirty)));}
const confirmMessageDrafts=modal=>!hasMessageDrafts(modal)||window.confirm('Questo messaggio contiene modifiche non salvate. Vuoi chiudere e perdere la bozza? Premi Annulla per restare e salvarla.');
export function bindUnsavedMessageGuard(root,extraDirty=()=>false){const modal=root?.closest?.('dialog');if(!modal)return;const roots=messageRoots.get(modal)||new Map();for(const old of roots.keys())if(!old.isConnected)roots.delete(old);roots.set(root,extraDirty);messageRoots.set(modal,roots);const close=modal.querySelector('[data-close]');if(close)close.onclick=()=>{if(confirmOrderNavigation(modal))modal.close();};if(messageModals.has(modal))return;messageModals.add(modal);const cancel=event=>{if(!modal.querySelector('#order-form')&&!confirmOrderNavigation(modal))event.preventDefault();},unload=event=>{if(hasMessageDrafts(modal)){event.preventDefault();event.returnValue='';}},dispose=()=>{messageRoots.delete(modal);messageModals.delete(modal);modal.removeEventListener?.('cancel',cancel);window.removeEventListener?.('beforeunload',unload);modal.removeEventListener?.('close',dispose);};modal.addEventListener('cancel',cancel);window.addEventListener?.('beforeunload',unload);modal.addEventListener('close',dispose);}
