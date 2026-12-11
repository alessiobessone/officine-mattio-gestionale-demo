/** Responsabilità del modulo: Ruoli, permessi e campi autorizzati; modulo role-section-read.
 * API principali: roleSectionReadView, bindRoleSectionRead.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {mailSenderHtml,mailRecipientsHtml} from './mail-addresses.js';
import {labelHtml,localizedHtml} from './i18n.js';
import {state,isAdmin} from './data.js';
import {ROLE_SECTIONS,roleAllows} from './role-policy.js';
import {esc} from './domain.js';
import {table,badge} from './ui.js';
import {italianDate} from './date-format.js';
const orderLink=id=>{const order=state.data.orders?.find(o=>o.id===id);return id?localizedHtml`<button type="button" data-order="${esc(id)}">${order?'#'+esc(order.fields.ORDINE):'Apri ordine'}</button>`:'—';};
const intro=(title,body)=>localizedHtml`<div class="page-head"><div><div class="eyebrow">GESTIONALE / CONSULTAZIONE</div><h1>${esc(title)}</h1><p>Sezione abilitata per il tuo ruolo. Le operazioni amministrative sono riservate a GOD.</p></div></div><section class="panel">${body}</section>`;
export function roleSectionReadView(page){
 if(isAdmin())return null;const data=state.data;
 if(page==='mail')return intro('Email',table(['Ordine','Oggetto','Mittente','Destinatari','Stato','Data'],(data.mails||[]).map(m=>[orderLink(m.order_id),esc(m.draft?.subject),mailSenderHtml(m),mailRecipientsHtml(m),esc(m.status),esc(italianDate(m.sent_at||m.created_at))])));
 if(page==='contacts')return intro('Agenti e rubrica',table(['Nome','Email','Telefono'],(data.contacts||[]).map(c=>[esc(c.name),esc(c.email),esc(c.phone)])));
 if(page==='sync')return intro('Sincronizzazione',localizedHtml`<p class="subtle">Storico delle sincronizzazioni. Importazioni, anteprime e aggiornamenti di Google Sheets sono riservati a GOD.</p>${table(['Data','Esito'],(data.sync||[]).map(s=>[esc(italianDate(s.created_at)),esc(JSON.stringify(s.details||{}))]))}`);
 if(page==='automations')return intro('Automazioni',localizedHtml`<h2>Regole operative</h2>${table(['Regola','Evento','Stato'],(data.automation_rules||[]).map(r=>[esc(r.name),esc(r.event),badge(r.enabled?'Attiva':'Disattivata',r.enabled?'green':'gray')]))}<h2>Ultime esecuzioni</h2>${table(['Ordine','Regola','Esito','Data'],(data.automation_runs||[]).map(r=>[orderLink(r.order_id),esc(r.rule_name),esc(r.status),esc(italianDate(r.created_at))]))}`);
 if(page==='normalization'){
  const fields=data.catalogs?.fields||[],field=fields.some(f=>f.key===state.roleCatalogField)?state.roleCatalogField:fields[0]?.key||'',q=String(state.roleCatalogQuery||'').trim().toLocaleUpperCase('it'),rows=(data.catalogs?.values||[]).filter(v=>v.field===field&&(!q||String(v.label).toLocaleUpperCase('it').includes(q)));
  return intro('Tabelle e normalizzazione',localizedHtml`<p class="subtle">Valori delle tabelle autorizzate. Rinomine, accorpamenti e approvazioni sono riservati a GOD.</p><div class="filters"><label>Tabella<select id="role-catalog-field">${fields.map(f=>localizedHtml`<option value="${esc(f.key)}" ${f.key===field?'selected':''}>${esc(f.label||f.key)}</option>`).join('')}</select></label><label>Cerca valore<input type="search" id="role-catalog-search" value="${esc(state.roleCatalogQuery||'')}"></label></div><p>${rows.length} valori · mostrati i primi 200</p>${table(['Valore','Stato'],rows.slice(0,200).map(v=>[esc(v.label),esc(v.status)]))}`);
 }
 if(page==='settings')return intro('Impostazioni',localizedHtml`<h2>Il tuo accesso</h2><p>${esc(data.profile.email)} · ${esc(data.profile.role)}</p><p>${labelHtml(data.profile.permissions?.['view:amounts']?'Importi ordini visibili':'Importi ordini non abilitati')}</p><h3>Sezioni abilitate</h3><ul>${ROLE_SECTIONS.filter(([key])=>roleAllows(data.profile,'view:'+key)).map(([, ,label])=>localizedHtml`<li>${esc(label)}</li>`).join('')}</ul><p class="subtle">Per modificare utenti, ruoli, integrazioni e configurazioni condivise rivolgiti a GOD.</p>`);
 return null;
}
export function bindRoleSectionRead(root,render){
 if(!root||isAdmin())return;root.querySelector('#role-catalog-field')?.addEventListener('change',e=>{state.roleCatalogField=e.target.value;render();});root.querySelector('#role-catalog-search')?.addEventListener('input',e=>{state.roleCatalogQuery=e.target.value;render();});
}
