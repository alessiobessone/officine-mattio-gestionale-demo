/** Responsabilità del modulo: Supporto applicativo: customer components.
 * API principali: customerField, componentCustomerSupplied, customerComponentControl, customerComponentProjection, bindCustomerComponents, syncCustomerComponents.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {setGroupComponentFlag} from './group-component-flags.js';
// Ownership is independent from availability, applicability and mounted status.
export const customerField=key=>'DEL CLIENTE '+key;
export const componentCustomerSupplied=(fields,key)=>String(fields?.[customerField(key)]??'').trim().toUpperCase()==='SI';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function customerComponentControl(key,fields,editable){return localizedHtml`<div class="component-customer-control"><input type="hidden" name="${escape(customerField(key))}" value="${componentCustomerSupplied(fields,key)?'SI':''}" ${editable?'':'disabled'}><label class="check" data-hint="Il componente montato è stato fornito dal cliente. Questo flag non modifica la mancanza o lo stato di montaggio."><input type="checkbox" data-component-customer="${escape(key)}" aria-label="${escape(key)} del cliente" ${componentCustomerSupplied(fields,key)?'checked':''} ${editable?'':'disabled'}>DEL CLIENTE</label></div>`;}
export function customerComponentProjection(fields={}){const result={...fields};for(const flag of Object.keys(fields).filter(k=>k.startsWith('DEL CLIENTE '))){const key=flag.slice(12);if(componentCustomerSupplied(fields,key)&&fields['NON PRESENTE '+key]!=='SI'){const note=String(result['NOTE '+key]||'').trim();result['NOTE '+key]=/(?:^|[\s·|])DEL CLIENTE(?:$|[\s·|])/i.test(note)?note:[note,'DEL CLIENTE'].filter(Boolean).join(' · ');}}return result;}
export function bindCustomerComponents(form){form.addEventListener('input',event=>{const key=event.target.dataset.componentCustomer;if(!key||event.target.disabled)return;setGroupComponentFlag(form,key,event.target.checked,'DEL CLIENTE ','customer');});}
export function syncCustomerComponents(form){form.querySelectorAll('[data-component-customer]').forEach(input=>{input.checked=form.elements.namedItem(customerField(input.dataset.componentCustomer))?.value==='SI';});}
