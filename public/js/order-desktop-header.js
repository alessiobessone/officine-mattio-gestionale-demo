/** Intestazione compatta desktop dell’ordine: soli dati autorizzati e aggiornamento dalla bozza, senza ricreare il form. */
import {labelHtml,localizedHtml,uiMarkup} from './i18n.js';
import {esc} from './domain.js';
import {italianDate} from './date-format.js';
import {catalogValueLabel} from './operational-status.js';
import {statusBadge} from './status-labels.js';
const bindings=new WeakMap();
export const ORDER_DESKTOP_FIELDS=[['ORDINE','Numero'],['DATA','Data'],['AGENTE','Agente'],['CLIENTE','Cliente'],['TELAIO','Numero telaio'],['MODELLO','Modello'],['TG','Taglia'],['TIPO','Tipo ordine'],['STATO TELAIO','Stato telaio'],['STATO','Stato scatola'],['S','Stato montaggio'],['STATO KRETA','Stato Kreta'],['ULTIMA MODIFICA','Ultima modifica']];
export function orderDesktopValueHtml(key,value,colors={}){
 if(key==='ULTIMA MODIFICA'){const date=new Date(value||'');return esc(Number.isFinite(date.getTime())?date.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—');}
 if(['S','STATO','STATO TELAIO','STATO KRETA'].includes(key))return statusBadge(key,value,colors)||'—';
 return esc((key==='DATA'?italianDate(value):key==='TIPO'?catalogValueLabel(key,value):value)||'—');
}
export function orderDesktopIdentityHtml(fields=null,colors={}){
 const row=items=>items.map(([key,label])=>localizedHtml`<div class="order-desktop-field" data-order-desktop-key="${esc(key)}"><dt>${labelHtml(label)}</dt><dd>${fields?orderDesktopValueHtml(key,fields[key],colors):'—'}</dd></div>`).join('');
 return localizedHtml`<section class="order-desktop-identity" aria-label="Dati ordine"><dl class="order-desktop-main">${row(ORDER_DESKTOP_FIELDS.slice(0,8))}</dl><dl class="order-desktop-states">${row(ORDER_DESKTOP_FIELDS.slice(8))}</dl></section>`;
}
export function refreshOrderDesktopHeader(root){bindings.get(root)?.refresh();}
export function bindOrderDesktopHeader(root,baseline,colors={},record={}){
 bindings.get(root)?.dispose();
 if(!root?.prepend||!root.ownerDocument?.createElement||!root.querySelector('.order-editor'))return;
 const document=root.ownerDocument,host=document.createElement('div');host.innerHTML=orderDesktopIdentityHtml();const identity=host.firstElementChild;
 root.prepend(identity);root.classList.add('order-desktop-layout');
 if(!root.querySelector('.order-section-nav')){const host=document.createElement('div');host.innerHTML=uiMarkup('<nav class="order-section-nav order-desktop-only-nav" aria-label="Sezioni della scheda ordine"></nav>');root.querySelector('.sheet-head').after(host.firstElementChild);}
 const form=root.querySelector('#order-form'),keys=new Set(ORDER_DESKTOP_FIELDS.map(([key])=>key));
 const refresh=()=>{
  for(const [key]of ORDER_DESKTOP_FIELDS){const control=form?.elements?.namedItem(key),value=key==='ULTIMA MODIFICA'?(record?.last_modified_at||record?.updated_at||baseline['DATA ULTIMA AZIONE']):control&&'value'in control?control.value:baseline[key],cell=identity.querySelector('[data-order-desktop-key="'+key+'"] dd');let html;
   html=orderDesktopValueHtml(key,value,colors);
   if(cell.innerHTML!==html)cell.innerHTML=html;cell.setAttribute('title',cell.textContent.trim());
  }
 };
 const input=event=>{if(keys.has(event.target.name))refresh();};
 const before=event=>{if(event.detail?.suspend)return;if(!event.detail?.dialog||event.detail.dialog===root)dispose();};
 const dispose=()=>{form?.removeEventListener('input',input);form?.removeEventListener('change',input);root.removeEventListener('close',dispose);document.removeEventListener('om-before-dialog-render',before);identity.remove();root.classList.remove('order-desktop-layout');bindings.delete(root);};
 form?.addEventListener('input',input);form?.addEventListener('change',input);root.addEventListener('close',dispose);document.addEventListener('om-before-dialog-render',before);bindings.set(root,{refresh,dispose});refresh();
}
