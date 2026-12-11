/** Conferme personali dopo un cambio salvato: nessuna scrittura nei servizi esterni. */
import {localizedHtml,setUiText,uiText,labelHtml} from './i18n.js';
import {esc} from './domain.js';
import {orderDesktopIdentityHtml} from './order-desktop-header.js';
import {client,state} from './data.js';
export function savedFrameChange(before,after){const old=String(before?.TELAIO||'').trim(),value=String(after?.TELAIO||'').trim();return old&&before&&after&&old!==value?{before:old,after:value}:null;}
export function confirmFrameSystems(change,fields,colors={}){
 if(!change)return Promise.resolve(true);
 const systems=[...(String(fields.OC||'').trim()?['MEXAL']:[]),'KRETA','VIRTUAL LAB','ORDINE STAMPATO'];
 const account=state.data?.profile?.email,dialog=document.createElement('dialog');dialog.className='component-conversation-modal frame-change-reminder';
 dialog.innerHTML=localizedHtml`<div class="sheet-head"><h2>Numero telaio modificato</h2></div><div class="sheet-body"><div class="frame-change-order-summary">${orderDesktopIdentityHtml(fields,colors)}</div><p>Ordine #${esc(fields.ORDINE)} · ${esc(change.before)} → ${esc(change.after||'—')}</p><p>Ordine salvato. Aggiorna il numero telaio nei sistemi indicati e sull’ordine stampato, poi conferma ogni verifica.</p><div class="frame-system-confirmations">${systems.map(system=>localizedHtml`<p><strong>${labelHtml(system)}</strong><button type="button" data-frame-system="${esc(system)}">OK · ${labelHtml(system)}</button></p>`).join('')}</div><p role="status" data-frame-progress>${uiText(['Confermati: ',' / ',''],0,systems.length)}</p></div>`;
 document.body.append(dialog);dialog.showModal();
 return new Promise(resolve=>{let done=0,cancelled=false;const subscription=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||session?.user?.email&&session.user.email!==account){cancelled=true;dialog.close();}})?.data?.subscription;
 dialog.addEventListener('cancel',event=>event.preventDefault());
 dialog.addEventListener('close',()=>{subscription?.unsubscribe();dialog.remove();resolve(!cancelled&&state.data?.profile?.email===account);},{once:true});
 for(const button of dialog.querySelectorAll('[data-frame-system]'))button.onclick=()=>{if(button.disabled)return;button.disabled=true;button.setAttribute('aria-pressed','true');setUiText(button,'✓ OK');done++;setUiText(dialog.querySelector('[data-frame-progress]'),uiText(['Confermati: ',' / ',''],done,systems.length));if(done===systems.length)dialog.close();};
 });
}
