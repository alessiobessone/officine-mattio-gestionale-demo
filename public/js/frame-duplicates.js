/** Responsabilità del modulo: Supporto applicativo: frame duplicates.
 * API principali: frameKey, frameChanged, showFrameDuplicates.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,labelHtml,setUiText} from './i18n.js';
import {rpc,state} from './data.js';
import {esc} from './domain.js';
export const frameKey=value=>String(value||'').trim().toLocaleUpperCase('it');
export const frameChanged=(before,after)=>!!String(after||'').trim()&&String(before||'').trim()!==String(after||'').trim();
export async function showFrameDuplicates(id,openOrder){
 const rows=await rpc('order_frame_duplicates_list',{id});if(!rows.length)return;
 const account=state.data?.profile?.email,dialog=document.createElement('dialog');dialog.className='component-conversation-modal';dialog.innerHTML=localizedHtml`<div class="sheet-head"><h2>Telaio presente in altri ordini</h2><button type="button" data-frame-close aria-label="Chiudi">✕</button></div><div class="sheet-body"><p>L’ordine è salvato. Lo stesso numero di telaio compare anche nei seguenti ordini.</p><div data-frame-error role="alert"></div>${rows.map(o=>localizedHtml`<article class="panel"><h3>#${esc(o.number)} · ${esc(o.client||'—')}</h3><p>${esc(o.date||'—')} · ${esc(o.agent||'—')}</p><p>${esc(o.kind||'—')} · ${esc(o.model||'—')} · ${esc(o.size||'—')} · ${esc(o.status||'—')}</p><p>${esc(o.frame)}</p><button type="button" data-frame-order="${esc(o.id)}">Apri ordine</button></article>`).join('')}</div>`;document.body.append(dialog);dialog.showModal();dialog.querySelector('[data-frame-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('click',async event=>{const button=event.target.closest('[data-frame-order]');if(!button)return;button.disabled=true;try{if(state.data?.profile?.email!==account)throw Error('Account cambiato durante l’operazione.');await openOrder(button.dataset.frameOrder);dialog.close();}catch(e){setUiText(dialog.querySelector('[data-frame-error]'),e.message);}finally{button.disabled=false;}});
}
