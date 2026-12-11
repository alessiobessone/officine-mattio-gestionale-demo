/** Responsabilità del modulo: Supporto applicativo: request inbox model.
 * API principali: requestUnread, requestMatchesMode.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export const requestUnread=t=>t.unread_count==null?t.status==='unread':Number(t.unread_count)>0;
export function requestMatchesMode(t,mode){const open=t.status!=='done',waiting=!(t.author_role==='god'&&Number(t.recipient_count||0)===0);switch(mode){case 'open':return open;case 'closed':return !open;case 'awaiting_office':return open&&waiting&&t.last_author_role!=='god';case 'awaiting_requester':return open&&waiting&&t.last_author_role==='god';case 'unread':return requestUnread(t);case 'urgent':return !!t.urgent;default:return true;}}
