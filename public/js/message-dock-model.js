/** Responsabilità del modulo: Supporto applicativo: message dock model.
 * API principali: messageDockCards.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {uiMarkup} from './i18n.js';
import {esc} from './domain.js';
import {requestUnread} from './request-inbox-model.js';
export function messageDockCards(rows=[]){return rows.map(t=>localizedHtml(["<button type=\"button\" class=\"message-dock-card ","","\" data-thread-open=\"","\"><span class=\"message-dock-card-top\"><strong>#","</strong><small>","","</small></span><strong>","</strong><span>","</span><small class=\"message-dock-preview\">","</small><span class=\"message-dock-card-bottom\">","<small>"," · "," messaggi</small></span></button>"],requestUnread(t)?'is-unread ':'',t.urgent?'is-urgent':'',esc(t.id),esc(t.order_number),esc(t.updated_at?new Date(t.updated_at).toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''),requestUnread(t)?' · NON LETTA':'',esc(t.title),esc(t.client||t.agent_name||t.author_email||''),esc(t.last_message_preview||t.preview||''),t.urgent?uiMarkup('<b>URGENTE</b>'):'',esc({unread:'Da leggere',read:'Letta',managing:'Da gestire',done:'Gestita'}[t.status]||''),Number(t.message_count)||0)).join('')||uiMarkup('<p class="empty">Nessuna comunicazione per questi filtri.</p>');}
