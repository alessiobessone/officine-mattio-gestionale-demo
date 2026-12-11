/** Presentazione condivisa degli indirizzi email in anteprime, elenchi e dettagli. */
import {labelHtml,localizedHtml} from './i18n.js';
import {esc} from './domain.js';
import {SENDER_EMAIL} from './mail-recipients.js';

export function mailSenderHtml(mail){
 const address=mail.provider_data?.account||SENDER_EMAIL;
 const name=String(mail.draft?.senderName||'').trim();
 return localizedHtml`<span class="archived-mail-sender">${name?localizedHtml`<strong>${esc(name)}</strong>`:''}<span>${esc(address)}</span></span>`;
}
export function mailRecipientsHtml(mail){
 const draft=mail.draft||{};
 return localizedHtml`<span class="archived-mail-recipients">${[['A',draft.to],['CC',draft.cc],['CCN',draft.bcc]].filter(([,value])=>String(value||'').trim()).map(([label,value])=>localizedHtml`<span><strong>${labelHtml(label)}</strong> ${esc(value)}</span>`).join('')||'—'}</span>`;
}
export function mailPeopleHtml(mail){
 return localizedHtml`<span class="direct-message-people archived-mail-people">
  <span><strong>MITTENTE</strong>${mailSenderHtml(mail)}</span>
  <span><strong>DESTINATARIO</strong>${mailRecipientsHtml(mail)}</span>
 </span>`;
}
