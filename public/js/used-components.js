/** Responsabilità del modulo: Supporto applicativo: used components.
 * API principali: componentUsed, usedComponentControl, bindUsedControls, syncUsedControls.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {setGroupComponentFlag} from './group-component-flags.js';
import {esc} from './domain.js';
export const componentUsed=(fields,key)=>String(fields?.['USATO '+key]??'').trim().toUpperCase()==='SI';
export function usedComponentControl(key,fields,editable){
 return localizedHtml`<div class="component-used-control"><input type="hidden" name="USATO ${esc(key)}" data-used-value="${esc(key)}" value="${componentUsed(fields,key)?'SI':''}" ${editable?'':'disabled'}><label class="check"><input type="checkbox" data-component-used="${esc(key)}" aria-label="${esc(key)} usato" ${componentUsed(fields,key)?'checked':''} ${editable?'':'disabled'}>Usato</label></div>`;
}
export function bindUsedControls(form){
 form.addEventListener('input',event=>{
  const key=event.target.dataset.componentUsed;if(!key||event.target.disabled)return;
  setGroupComponentFlag(form,key,event.target.checked,'USATO ','used');
 });
}
export function syncUsedControls(form){
 form.querySelectorAll('[data-component-used]').forEach(checkbox=>{const value=form.elements.namedItem('USATO '+checkbox.dataset.componentUsed);if(value)checkbox.checked=value.value==='SI';});
}
