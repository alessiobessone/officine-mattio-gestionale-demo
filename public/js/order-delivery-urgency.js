/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-delivery-urgency.
 * API principali: urgentOrder, matchesDeliveryUrgency, deliveryUrgencyButton, openDeliveryUrgency.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,uiMarkup} from './i18n.js';
import {state} from './data.js';
import {$,openDialog} from './ui.js';
export const urgentOrder=fields=>Boolean(String(fields?.['ETICHETTA PRIORITA']??'').trim());
export function matchesDeliveryUrgency(fields,delivery=false,urgent=false){return (!delivery&&!urgent)||(delivery&&!!String(fields?.DELIVERY||'').trim())||(urgent&&urgentOrder(fields));}
export function deliveryUrgencyButton(selection=state){const labels=[selection.hasDelivery?'Con delivery':'',selection.onlyUrgentOrders?'Urgenti':''].filter(Boolean),summary=labels.join(' oppure ')||'Tutti gli ordini';return localizedHtml`<button type="button" class="multi-filter-button" data-delivery-urgency aria-haspopup="dialog" aria-label="Ordini con delivery / Urgenti: ${summary}"><span>Ordini con delivery / Urgenti ▾</span><strong>${summary}</strong></button>`;}
export function openDeliveryUrgency(onApply,selection=state){
 openDialog('Filtra · Ordini con delivery / Urgenti',localizedHtml`<form id="delivery-urgency-form"><p class="subtle">Seleziona una o entrambe le categorie. Con entrambe selezionate sono inclusi gli ordini con delivery oppure urgenti. Senza selezioni sono mostrati tutti gli ordini.</p><div class="multi-filter-options"><label class="check"><input name="delivery" type="checkbox" ${selection.hasDelivery?'checked':''}>Ordini con delivery</label><label class="check"><input name="urgent" type="checkbox" ${selection.onlyUrgentOrders?'checked':''}>Ordini urgenti</label></div><p class="subtle">Urgenti: ordini con l’etichetta di priorità compilata.</p><button type="button" id="delivery-urgency-clear">Azzera selezione</button></form>`,uiMarkup('<button type="button" id="delivery-urgency-cancel">Annulla</button><button type="submit" form="delivery-urgency-form" class="primary">Applica filtro</button>'));
 const form=$('#delivery-urgency-form');$('#delivery-urgency-clear').onclick=()=>{for(const input of form.querySelectorAll('input'))input.checked=false;};$('#delivery-urgency-cancel').onclick=()=>$('#modal').close();form.onsubmit=event=>{event.preventDefault();selection.hasDelivery=form.elements.delivery.checked;selection.onlyUrgentOrders=form.elements.urgent.checked;selection.pageNumber=0;$('#modal').close();onApply?.();};
}
