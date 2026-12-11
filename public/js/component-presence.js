/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-presence.
 * API principali: componentNotPresent, presenceField, presenceSheetFields, componentPresenceControl, bindPresenceControls, syncPresenceControls.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {setGroupComponentFlag,groupFlagTargets} from './group-component-flags.js';
// Per-order applicability is independent from missing/arrived material and preserves specifications.
export const componentNotPresent=(fields,key)=>String(fields?.['NON PRESENTE '+key]??'').trim().toUpperCase()==='SI';
export const presenceField=key=>'NON PRESENTE '+key;
export function presenceSheetFields(fields){const result={...fields};for(const key of Object.keys(fields).filter(k=>k.startsWith('NON PRESENTE ')).map(k=>k.slice(13)))if(componentNotPresent(fields,key)){result[key]='NON PRESENTE';result['NOTE '+key]='';}return result;}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Retain legacy serialization/bindings without exposing a second way to remove a component.
export function componentPresenceControl(key,fields,editable){return localizedHtml`<div class="component-presence-control" hidden data-legacy-component-presence><input type="hidden" name="NON PRESENTE ${escape(key)}" value="${componentNotPresent(fields,key)?'SI':''}" ${editable?'':'disabled'}><label class="check" title="Componente non previsto in questo ordine"><input type="checkbox" data-component-not-present="${escape(key)}" aria-label="${escape(key)} non presente" ${componentNotPresent(fields,key)?'checked':''} ${editable?'':'disabled'}>NON PRESENTE <small>non previsto in questo ordine</small></label></div>`;}
export function bindPresenceControls(form,onChange){form.addEventListener('input',event=>{const key=event.target.dataset.componentNotPresent;if(!key||event.target.disabled)return;const checked=event.target.checked;if(onChange?.(key,checked)===false){event.target.checked=!checked;return;}for(const part of groupFlagTargets(key).slice(1))if(form.elements.namedItem(presenceField(part))&&!form.elements.namedItem(presenceField(part)).disabled)onChange?.(part,checked);setGroupComponentFlag(form,key,checked,'NON PRESENTE ','not-present');syncPresenceControls(form);});}
export function syncPresenceControls(form){form.querySelectorAll('[data-component-not-present]').forEach(input=>{const key=input.dataset.componentNotPresent;input.checked=form.elements.namedItem(presenceField(key))?.value==='SI';
 for(const [prefix,data] of [['MODELLO DA SCEGLIERE ','model-choice'],['GIA MONTATO ','mounted'],['DEL CLIENTE ','customer'],['GIA REPERITO ','procured'],['USATO ','used']]){
  const value=form.elements.namedItem(prefix+key);
  for(const box of form.querySelectorAll('[data-component-'+data+']'))if(box.dataset['component'+data.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()).replace(/^./,c=>c.toUpperCase())]===key){
   if(input.checked){if(value&&!value.disabled)value.value='';box.checked=false;if(!box.disabled)box.dataset.presenceDisabled='true';box.disabled=true;}
   else if(box.dataset.presenceDisabled){box.disabled=false;delete box.dataset.presenceDisabled;}
  }
 }});}
