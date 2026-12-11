/** Responsabilità del modulo: Supporto applicativo: message topbar.
 * API principali: messageTopbarCounts, messageTopbarContent, messageTopbarHtml.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {requestUnread} from './request-inbox-model.js';
export function messageTopbarCounts(threads=[]){return {unread:threads.reduce((n,t)=>n+(t.unread_count==null?(requestUnread(t)?1:0):Math.max(0,Number(t.unread_count)||0)),0),managing:threads.filter(t=>t.status==='managing').length,new:threads.filter(t=>t.status==='unread'&&requestUnread(t)).length};}
export function messageTopbarContent(threads=[]){const c=messageTopbarCounts(threads);return localizedHtml`<span class="message-topbar-label">✉ Messaggi</span><span class="message-counter unread">Da leggere <b>${c.unread}</b></span><span class="message-counter managing">Da gestire <b>${c.managing}</b></span><span class="message-counter new">Nuovi <b>${c.new}</b></span>`;}
export const messageTopbarHtml=threads=>localizedHtml`<button type="button" class="message-topbar" data-action="message-dock" aria-expanded="false" aria-controls="message-dock" aria-label="Apri messaggi e richieste" data-hint="Da leggere: messaggi non letti. Da gestire: conversazioni contrassegnate. Nuovi: nuove richieste ancora da leggere. Tutti i conteggi riguardano solo le comunicazioni visibili al tuo utente. Premi per aprire il pannello laterale, trasformabile in finestra flottante o pillola.">${messageTopbarContent(threads)}</button>`;
