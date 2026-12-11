/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-model-choice.
 * API principali: modelChoiceField, componentModelPending, MODEL_CHOICE_LABEL, modelChoiceFields, modelChoiceControl, bindModelChoiceControls, syncModelChoiceControls.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {removalProjection} from './extra-components.js';
import {labelHtml,localizedHtml} from './i18n.js';
import {setGroupComponentFlag} from './group-component-flags.js';
import {orderNotesProjection} from './order-notes.js';
import {procuredProjection} from './component-procured.js';
import {customerComponentProjection} from './customer-components.js';
import {mountedProjection} from './component-mounted.js';
// A specification still to be chosen is independent from a physical shortage.
export const modelChoiceField=key=>'MODELLO DA SCEGLIERE '+key;
export const componentModelPending=(fields,key)=>String(fields?.[modelChoiceField(key)]??'').trim().toUpperCase()==='SI';
export const MODEL_CHOICE_LABEL='MODELLO DA SCEGLIERE';
export function modelChoiceFields(fields={},{includeMounted=true}={}){
 fields=removalProjection(fields);const result=orderNotesProjection(procuredProjection(customerComponentProjection(includeMounted?mountedProjection(fields):{...fields})));for(const flag of Object.keys(fields).filter(k=>k.startsWith('MODELLO DA SCEGLIERE '))){const key=flag.slice(21);if(componentModelPending(fields,key)&&fields['NON PRESENTE '+key]!=='SI'){const note=String(result['NOTE '+key]||'').trim();result['NOTE '+key]=/MODELLO DA SCEGLIERE/i.test(note)?note:[note,MODEL_CHOICE_LABEL].filter(Boolean).join(' · ');}}
 return result;
}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function modelChoiceControl(key,fields,editable){return localizedHtml`<div class="component-model-choice"><input type="hidden" name="${escape(modelChoiceField(key))}" value="${componentModelPending(fields,key)?'SI':''}" ${editable?'':'disabled'}><label class="check"><input type="checkbox" data-component-model-choice="${escape(key)}" aria-label="${escape(key)} modello da scegliere" ${componentModelPending(fields,key)?'checked':''} ${editable?'':'disabled'}>MODELLO DA SCEGLIERE</label></div>`;}
export function bindModelChoiceControls(form){form.addEventListener('input',event=>{const key=event.target.dataset.componentModelChoice;if(!key||event.target.disabled)return;setGroupComponentFlag(form,key,event.target.checked,'MODELLO DA SCEGLIERE ','model-choice');});}
export function syncModelChoiceControls(form){form.querySelectorAll('[data-component-model-choice]').forEach(checkbox=>{checkbox.checked=form.elements.namedItem(modelChoiceField(checkbox.dataset.componentModelChoice))?.value==='SI';});}
