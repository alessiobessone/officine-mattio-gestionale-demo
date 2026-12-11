/** Promemoria dopo un salvataggio confermato, con navigazione a Virtual Lab. */
import {client,state} from './data.js';
import {localizedHtml} from './i18n.js';
import {esc} from './domain.js';
import {semanticFieldKey} from './catalog-identity.js';
import {labSearchUrl} from './virtual-lab-read-model.js';
export const paperOrderReminder=fields=>['VL) CONCLUSO','ANNULLATO'].includes(semanticFieldKey('STATO TELAIO',fields?.['STATO TELAIO']));
export function confirmFrameStateReminder(fields,transition){
 const account=state.data?.profile?.email;const dialog=document.createElement('dialog');dialog.className='frame-change-reminder';
 dialog.innerHTML=localizedHtml`<div class="sheet-head"><h2>Stato telaio modificato</h2></div><div class="sheet-body"><p>Ordine salvato. Ricordati di aggiornare il Virtual Lab.</p>${paperOrderReminder(fields)?localizedHtml`<p class="order-paper-reminder" role="alert"><strong>Ricordati di chiudere l’ordine stampato cartaceo.</strong></p>`:''}<p>${esc(transition)}</p><p>#${esc(fields.ORDINE||'')} · ${esc(fields.TELAIO||'—')}</p><a class="button" href="${esc(labSearchUrl(fields.TELAIO))}" target="_blank" rel="noopener noreferrer" data-frame-state-lab>Apri Virtual Lab</a></div><div class="sheet-actions"><button type="button" class="primary" data-frame-state-ok>OK</button></div>`;
 document.body.append(dialog);dialog.showModal();return new Promise(resolve=>{const subscription=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||session?.user?.email&&session.user.email!==account)dialog.close();})?.data?.subscription;dialog.querySelector('[data-frame-state-ok]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{subscription?.unsubscribe();dialog.remove();resolve(state.data?.profile?.email===account);},{once:true});});
}
