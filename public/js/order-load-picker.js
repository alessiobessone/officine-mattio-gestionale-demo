/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-load-picker.
 * API principali: orderLoadPickerHtml, openOrderLoadPicker.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,uiMarkup,uiText} from './i18n.js';
import {usesCompactOrders} from './role-policy.js';
import {state,setOrderLoadFrom,rpc}from './data.js';
import {currentOrderYear}from './order-load-model.js';
import {italianDate}from './date-format.js';
import {$,openDialog,run,toast}from './ui.js';
const label=()=>state.ordersFrom===null?'Tutti gli anni':uiText`Dal ${state.ordersFrom?.endsWith('-01-01')?state.ordersFrom.slice(0,4):italianDate(state.ordersFrom)}`;
export function orderLoadPickerHtml(){if(usesCompactOrders(state.data?.profile))return '';return localizedHtml`<button type="button" class="order-load-picker" data-order-load-picker aria-haspopup="dialog">${labelHtml(label())} ▾</button>`;}
export function openOrderLoadPicker(render){
 const years=[...new Set([currentOrderYear(),...(state.data?.order_loading?.years||[]).map(Number).filter(year=>Number.isInteger(year)&&year>0&&year<10000),...(state.ordersFrom?[Number(state.ordersFrom.slice(0,4))]:[])])].sort((a,b)=>b-a);
 const preference=state.data?.order_load_preference||{enabled:false,from:null,version:0};
 openDialog('Carica ordini per data',localizedHtml`<form id="order-load-form"><p>Il periodo limita solo la schermata Ordini. Le altre sezioni e i selettori cercano in tutti gli ordini autorizzati.</p><label>Periodo<select name="mode" aria-label="Periodo da caricare"><option value="year">Da un anno in poi</option><option value="date">Da una data</option><option value="all">Tutti gli anni</option></select></label><label data-load-year>Anno<select name="year" aria-label="Anno iniziale">${years.map(year=>localizedHtml`<option value="${year}">${year}</option>`).join('')}</select></label><label data-load-date hidden>Data iniziale<input type="date" name="date" aria-label="Data iniziale" value="${state.ordersFrom||currentOrderYear()+'-01-01'}"></label><p class="subtle">Senza una preferenza personale vengono caricati tutti gli ordini. Puoi scegliere un periodo e salvarlo come predefinito per il tuo utente.</p><label class="check"><input type="checkbox" name="useDefault" ${preference.enabled?'checked':''}>Usa come predefinito per il mio utente</label>${state.data?.order_loading?.undated?localizedHtml`<p>${state.data.order_loading.undated} ordini senza data: disponibili scegliendo Tutti gli anni.</p>`:''}</form>`,uiMarkup('<button type="button" data-load-cancel>Annulla</button><button type="submit" class="primary" form="order-load-form">Carica ordini</button>'));
 const form=$('#order-load-form'),mode=form.elements.mode;
 mode.value=state.ordersFrom===null?'all':state.ordersFrom.endsWith('-01-01')?'year':'date';form.elements.year.value=state.ordersFrom?.slice(0,4)||String(currentOrderYear());
 const change=()=>{form.querySelector('[data-load-year]').hidden=mode.value!=='year';form.querySelector('[data-load-date]').hidden=mode.value!=='date';form.elements.date.required=mode.value==='date';};mode.onchange=change;change();
 $('[data-load-cancel]').onclick=()=>$('#modal').close();
 form.onsubmit=e=>{e.preventDefault();const next=mode.value==='all'?null:mode.value==='year'?form.elements.year.value+'-01-01':form.elements.date.value;run(async()=>{const enabled=form.elements.useDefault.checked;if(enabled!==preference.enabled||enabled&&next!==preference.from){const saved=await rpc('order_load_preference_save',{enabled,from:next,version:preference.version});state.data.order_load_preference=saved;Object.assign(preference,saved);}await setOrderLoadFrom(next);$('#modal').close();render();toast('Periodo ordini aggiornato.');},$('#modal [form="order-load-form"]'));};
}
