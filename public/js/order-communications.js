/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-communications.
 * API principali: archivedCommunicationHtml, orderCommunicationsHtml, bindOrderCommunications.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,setInterfaceText,setUiText,uiMarkup} from './i18n.js';
import {mergeOrderCommunications} from './communications-state.js';
import {captureOrderPosition,restoreOrderPosition} from './order-position.js';
import {esc} from './domain.js';
import {toast} from './ui.js';
import {MAIL_DEFAULTS} from './mail-defaults.js';
import {mailPeopleHtml} from './mail-addresses.js';
const labels={draft:'Preparata',sending:'In invio',sent:'Inviata',unknown:'Esito da verificare',failed:'Non inviata'};
const date=value=>value?new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'';
const kind=value=>MAIL_DEFAULTS[value]?.titolo||value||'Comunicazione';
export function archivedCommunicationHtml(mail,prepareUpdate=false,showPeople=true){
 const draft=mail.draft||{},headers=[['Rispondi a',draft.replyTo],['Oggetto',draft.subject]].filter(([,value])=>String(value??'').trim());
 const policy=localizedHtml`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">`;
 return localizedHtml`${prepareUpdate&&mail.status==='draft'&&draft.material_update?localizedHtml`<button type="button" data-message-material-update="${esc(mail.id)}">Rivedi e prepara aggiornamento materiale</button>`:''}${showPeople?mailPeopleHtml(mail):''}<dl class="archived-mail-headers">${headers.map(([label,value])=>localizedHtml`<div><dt>${labelHtml(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>${mail.error?localizedHtml`<p class="alert">${esc(mail.error)}</p>`:''}${draft.html?localizedHtml`<iframe title="Contenuto archiviato della comunicazione" class="archived-mail-frame" sandbox="" referrerpolicy="no-referrer" loading="lazy" srcdoc="${esc(policy+draft.html)}"></iframe>`:localizedHtml`<pre class="archived-mail-text">${esc(draft.body||'Contenuto non disponibile per questa comunicazione.')}</pre>`}`;
}
export function orderCommunicationsHtml({mails=[],tasks=[]}={},verify=false,prepareTasks=false){
 const sent=mails.filter(mail=>mail.status==='sent').length,uncertain=mails.filter(mail=>['sending','unknown'].includes(mail.status)).length;
 return localizedHtml`${verify?mails.filter(m=>['unknown','sending','failed'].includes(m.status)).map(m=>localizedHtml`<button type="button" class="mail-verify-order" data-order-mail-check="${esc(m.id)}">Verifica esito mail · ${labelHtml(kind(m.kind))}</button>`).join(''):''}<details class="order-communications-box"><summary><span>✉ Registro email dell’ordine <b>${mails.length}</b></span><small>${sent} inviate${uncertain?' · '+uncertain+' da verificare':''}${tasks.length?' · '+tasks.length+' da preparare':''}</small></summary><div class="order-communications-content">${mails.map(mail=>localizedHtml`<details class="archived-mail"><summary><span class="archived-mail-state state-${['draft','sending','sent','unknown','failed'].includes(mail.status)?mail.status:'draft'}">${esc(labels[mail.status]||mail.status)}</span><strong>${esc(mail.draft?.subject||kind(mail.kind))}</strong><small>${esc(date(mail.sent_at||mail.created_at))}</small>${mailPeopleHtml(mail)}</summary><p class="subtle">${esc(kind(mail.kind))} · Creata ${esc(date(mail.created_at))}${mail.sent_at?' · Inviata '+esc(date(mail.sent_at)):''}</p>${mail.summary_mail_id?localizedHtml(["<p class=\"summary-included\">✓ Inclusa in un riepilogo inviato · ","</p>"],esc(date(mail.summarized_at))):mail.summary_reserved?uiMarkup('<p class="alert">Inclusa in un riepilogo in invio o da verificare</p>'):''}${archivedCommunicationHtml(mail,false,false)}${prepareTasks&&mail.status==='draft'&&mail.draft?.material_update?localizedHtml`<button type="button" data-prepare-material-update="${esc(mail.id)}">Rivedi e prepara aggiornamento materiale</button>`:''}</details>`).join('')||uiMarkup('<p class="subtle">Nessuna comunicazione creata per questo ordine.</p>')}${tasks.length?localizedHtml`<div class="order-pending-communications"><strong>Da preparare</strong>${tasks.map(task=>localizedHtml`<p>${esc(kind(task.kind))} · ${esc(date(task.created_at))}${prepareTasks?localizedHtml` <button type="button" data-prepare-order-task="${esc(task.kind)}">RIVEDI E PREPARA EMAIL</button> <button type="button" data-dismiss-order-task="${esc(task.id)}" data-hint="Chiudi questo promemoria senza inviare email. La scelta viene registrata nello storico dell’ordine.">Non inviare</button>`:''}</p>`).join('')}</div>`:''}</div></details>`;
}
export function bindOrderCommunications(root,orderId,read,prepareSummary,verify,prepareTask){
 if(!root||!orderId)return;
 let busy=false,queued=false,dismissing=false;
 const draw=data=>{if(!root.isConnected)return;const modal=root.closest?.('dialog'),position=captureOrderPosition(modal);
   const expanded=root.querySelector?.('.order-communications-box')?.open;
   root.innerHTML=(prepareSummary?uiMarkup('<section class="order-summary-entry"><strong>Riepilogo email</strong><p class="subtle">Una sola mail con le nuove comunicazioni dell’ordine, anche inviate ad altri destinatari.</p><button type="button" data-prepare-order-summary>Prepara riepilogo email</button></section>'):'')+orderCommunicationsHtml(data,!!verify,!!prepareTask)+localizedHtml`<button type="button" data-refresh-order-communications>Aggiorna registro email</button>`;
   root.querySelector('.order-communications-box').open=!!expanded;
   restoreOrderPosition(modal,position);};
 const load=async()=>{if(busy){queued=true;return;}busy=true;
  root.setAttribute('aria-busy','true');
  try{const data=await read('order_communications',{id:orderId});mergeOrderCommunications(data,orderId);if(!root.isConnected)return;draw(data);
  }catch(error){if(root.isConnected){root.innerHTML=localizedHtml(["<p role=\"alert\">Comunicazioni non caricate: ","</p><button type=\"button\" data-refresh-order-communications>Riprova</button>"],esc(error.message));}}
  finally{busy=false;root.setAttribute('aria-busy','false');if(queued&&root.isConnected){queued=false;void load();}}
 };
 root.innerHTML=uiMarkup('<p class="subtle" role="status">Caricamento comunicazioni dell’ordine…</p>');
 root.addEventListener('click',event=>{const dismiss=event.target.closest('[data-dismiss-order-task]');if(dismiss&&prepareTask&&!dismissing){dismissing=true;dismiss.disabled=true;root.querySelector('[data-dismiss-task-error]')?.remove();void(async()=>{try{const data=await read('dismiss_mail_task',{id:dismiss.dataset.dismissOrderTask,order_id:orderId});mergeOrderCommunications(data,orderId);draw(data);toast('Promemoria chiuso: email non inviata.');}catch(error){if(root.isConnected){const alert=document.createElement('p');alert.className='alert error';alert.dataset.dismissTaskError='';alert.setAttribute('role','alert');setUiText(alert,error.message||String(error));dismiss.after(alert);}}finally{dismissing=false;if(dismiss.isConnected)dismiss.disabled=false;}})();}const update=event.target.closest('[data-prepare-material-update]');if(update)prepareTask?.('materiale_aggiornamento',update.dataset.prepareMaterialUpdate);const task=event.target.closest('[data-prepare-order-task]');if(task)prepareTask?.(task.dataset.prepareOrderTask);const check=event.target.closest('[data-order-mail-check]');if(check)verify?.(check.dataset.orderMailCheck);if(event.target.closest('[data-refresh-order-communications]'))load();if(event.target.closest('[data-prepare-order-summary]'))prepareSummary?.();});
 const section=root.closest?.('[data-agent-order]');
 const refresh=()=>{if(!section||section.open)void load();};
 root.addEventListener('om-agent-mail-changed',refresh);
 if(section&&!section.open) section.addEventListener('toggle',function openRegister(){
  if(!section.open)return;
  section.removeEventListener('toggle',openRegister);
  refresh();
 });
 else refresh();
}
