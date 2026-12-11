/** Responsabilità del modulo: Supporto applicativo: delivery.
 * API principali: DELIVERY_FIELDS, deliveryDate, deliverySummary, bindDelivery, deliveryProjection.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText,setUiText,uiText} from './i18n.js';
import {isoDate} from './domain.js';
export const DELIVERY_FIELDS=['DELIVERY','GIORNI DELIVERY','DELIVERY DAL'];
export function deliveryDate(days,base){if(!/^\d{1,5}$/.test(String(days))||Number(days)>36500)throw Error('Indica un numero intero di giorni tra 0 e 36500.');if(!/^\d{4}-\d{2}-\d{2}$/.test(base))throw Error('Data iniziale non valida.');const d=new Date(base+'T12:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==base)throw Error('Data iniziale non valida.');d.setUTCDate(d.getUTCDate()+Number(days));return d.toISOString().slice(0,10);}
export const deliverySummary=f=>!f?.DELIVERY?'':f.DELIVERY+(String(f['GIORNI DELIVERY']??'').trim()!==''?' · '+f['GIORNI DELIVERY']+' giorni dal '+f['DELIVERY DAL']:'');
export function bindDelivery(form){const orderDate=form?.elements.namedItem('DATA'),date=form?.elements.namedItem('DELIVERY'),days=form?.elements.namedItem('GIORNI DELIVERY'),base=form?.elements.namedItem('DELIVERY DAL');if(!date||!days||!base)return;const summary=form.querySelector('[data-delivery-calculation]');const show=()=>{if(summary)setInterfaceText(summary,(String(days.value).trim()!==''&&base.value?uiText([""," giorni dal "," · giorni di calendario"],(days.value),base.value):uiText([""])));};
 const recalculate=()=>{days.setCustomValidity('');if(days.value.trim()===''){base.value='';show();return;}try{const start=isoDate(orderDate?.value);if(!start)throw Error('Indica una data ordine valida per calcolare la delivery.');date.value=deliveryDate(days.value,start);base.value=start;show();}catch(e){days.setCustomValidity(e.message);if(summary)setUiText(summary,e.message);}};days.addEventListener('input',recalculate);orderDate?.addEventListener('input',()=>{if(days.value.trim()!=='')recalculate();});
 date.addEventListener('input',()=>{days.value='';base.value='';days.setCustomValidity('');show();});show();}
export function deliveryProjection(fields={}){if(!String(fields.DELIVERY||'').trim())return fields;const marker='DELIVERY: '+fields.DELIVERY+(String(fields['GIORNI DELIVERY']??'').trim()!==''?' ('+fields['GIORNI DELIVERY']+' giorni dal '+fields['DELIVERY DAL']+')':'');const note=String(fields.NOTE||'').trim();return note.includes(marker)?fields:{...fields,NOTE:[note,marker].filter(Boolean).join(' | ')};}
