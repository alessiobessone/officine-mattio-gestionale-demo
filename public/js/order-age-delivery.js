/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-age-delivery.
 * API principali: italianToday, normalizeOrderAge, orderOlderThan, orderDeliveryAlert.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {isoDate,esc} from './domain.js';
const dayFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'});
export const italianToday=()=>dayFormatter.format(new Date());
export const normalizeOrderAge=value=>/^[0-9]{1,5}$/.test(String(value??''))&&Number(value)<=36500?String(Number(value)):'';
export function orderOlderThan(fields,days,today){const threshold=normalizeOrderAge(days);if(threshold==='')return true;const date=isoDate(fields?.DATA);return !!date&&(Date.parse((today||italianToday())+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000>Number(threshold);}
export function orderDeliveryAlert(fields={},today=italianToday()){const raw=String(fields.DELIVERY||'').trim();if(!raw)return '';const date=isoDate(raw),label=date?date.split('-').reverse().join('/'):raw,tone=date&&date<today?'overdue':date===today?'today':'scheduled',description='DELIVERY '+label+(tone==='overdue'?' · data superata':tone==='today'?' · oggi':'');return localizedHtml`<span class="order-delivery-alert delivery-${tone}" role="status" data-hint="${esc(description)}">⚑ DELIVERY ${esc(label)}</span>`;}
