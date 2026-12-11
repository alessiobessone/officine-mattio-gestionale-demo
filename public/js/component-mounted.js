/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-mounted.
 * API principali: MOUNTED_GROUP_PARTS, mountedField, componentAlreadyMounted, MOUNTED_LABEL, mountedProjection, mountedControl, setMountedValue (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {STANDARD_GROUP_COMPONENTS} from './component-groups.js';
export const MOUNTED_GROUP_PARTS=['PEDIVELLA','CORONE','CASSETTA',...STANDARD_GROUP_COMPONENTS,'DISCO ANTERIORE','DISCO POSTERIORE'];
// Already installed parts do not require a model/specification to be entered.
export const mountedField=key=>'GIA MONTATO '+key;
export const componentAlreadyMounted=(fields={},key)=>Object.hasOwn(fields,mountedField(key))?String(fields[mountedField(key)]??'').trim().toUpperCase()==='SI':MOUNTED_GROUP_PARTS.includes(key)&&String(fields[mountedField('GRUPPO')]??'').trim().toUpperCase()==='SI';
export const MOUNTED_LABEL='GIÀ MONTATO';
export function mountedProjection(fields={}){
 const result={...fields},keys=new Set([...Object.keys(fields).filter(k=>k.startsWith('GIA MONTATO ')).map(k=>k.slice(12)),...(componentAlreadyMounted(fields,'GRUPPO')?MOUNTED_GROUP_PARTS:[])]);for(const key of keys){if(componentAlreadyMounted(fields,key)&&fields['NON PRESENTE '+key]!=='SI'){result.__GROUP_PRESENT={...(result.__GROUP_PRESENT||{}),[key]:true};const note=String(fields['NOTE '+key]||'').trim();result['NOTE '+key]=/GI[ÀA]'? MONTATO/i.test(note)?note:[note,MOUNTED_LABEL].filter(Boolean).join(' · ');}}
 return result;
}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function mountedControl(key,fields,editable){return localizedHtml`<div class="component-mounted-control"><input type="hidden" name="${escape(mountedField(key))}" value="${componentAlreadyMounted(fields,key)?'SI':''}" ${editable?'':'disabled'}><label class="check" title="Componente già montato: la scelta del modello è facoltativa"><input type="checkbox" data-component-mounted="${escape(key)}" aria-label="${escape(key)} già montato" ${componentAlreadyMounted(fields,key)?'checked':''} ${editable?'':'disabled'}>GIÀ MONTATO</label></div>`;}
const mountedDrafts=new WeakMap();
export function setMountedValue(form,key,checked){const value=form.elements.namedItem(mountedField(key));if(!value||value.disabled)return;value.value=checked?'SI':'';for(const checkbox of form.querySelectorAll('[data-component-mounted]'))if(checkbox.dataset.componentMounted===key)checkbox.checked=checked;}
export function clearMountedChoice(form,key){for(const part of key==='GRUPPO'?['GRUPPO',...MOUNTED_GROUP_PARTS]:[key])setMountedValue(form,part,false);}
export function mountedChoicePatch(previous={},values={},patch={}){
 const result={...patch};for(const field of Object.keys(patch)){if(field.startsWith('GIA MONTATO '))continue;const key=field.startsWith('GRUPPO ')?field.slice(7):field;if(!Object.hasOwn(values,mountedField(key))||!String(patch[field]??'').trim()||String(patch[field])===String(previous[field]??''))continue;
  for(const part of key==='GRUPPO'?['GRUPPO',...MOUNTED_GROUP_PARTS]:[key])if(Object.hasOwn(values,mountedField(part)))result[mountedField(part)]=values[mountedField(part)];
 }
 if(Object.hasOwn(patch,mountedField('GRUPPO')))for(const key of MOUNTED_GROUP_PARTS)if(Object.hasOwn(values,mountedField(key)))result[mountedField(key)]=values[mountedField(key)];
 return result;
}
export function reconcileMountedChoices(form){const draft=mountedDrafts.get(form);if(!draft)return;for(const [field,oldValue]of draft){const control=form.elements.namedItem(field);if(!control)continue;const value=String(control.value??'');if(value!==oldValue){draft.set(field,value);if(value.trim())clearMountedChoice(form,field.startsWith('GRUPPO ')?field.slice(7):field);}}}
export function rememberMountedChoices(form){const draft=new Map();for(const checkbox of form.querySelectorAll('[data-component-mounted]')){const key=checkbox.dataset.componentMounted;for(const field of [key,'GRUPPO '+key]){const control=form.elements.namedItem(field);if(control)draft.set(field,String(control.value??''));}}mountedDrafts.set(form,draft);}
export function bindMountedControls(form){rememberMountedChoices(form);
 form.addEventListener('input',event=>{const key=event.target.dataset.componentMounted;if(!key||event.target.disabled)return;setMountedValue(form,key,event.target.checked);if(key==='GRUPPO')for(const part of MOUNTED_GROUP_PARTS)setMountedValue(form,part,event.target.checked);});
 form.addEventListener('change',event=>{
 reconcileMountedChoices(form);
 if(event.target.name==='BICI GIA MONTATA'&&['BICI TEST','BICI EXPO','BICI PERSONALE'].includes(event.target.value)){
  for(const box of form.querySelectorAll('[data-component-mounted]')){
   const key=box.dataset.componentMounted;
   if(form.elements.namedItem('NON PRESENTE '+key)?.value!=='SI')setMountedValue(form,key,true);
  }
 }
 });
}
export function syncMountedControls(form){reconcileMountedChoices(form);form.querySelectorAll('[data-component-mounted]').forEach(checkbox=>{checkbox.checked=form.elements.namedItem(mountedField(checkbox.dataset.componentMounted))?.value==='SI';});}
