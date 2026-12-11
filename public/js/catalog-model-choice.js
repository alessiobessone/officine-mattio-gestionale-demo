/** Responsabilità del modulo: Cataloghi: identità, normalizzazione e opzioni; modulo catalog-model-choice.
 * API principali: catalogModelChoiceEligible, catalogModelPending, bindCatalogModelChoice.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {ORDER_COMPONENTS} from './domain.js';
import {STANDARD_COMPONENTS,RETIRED_COMPONENTS} from './assembly-components.js';
import {modelChoiceField} from './component-model-choice.js';
import {groupFlagTargets} from './group-component-flags.js';
// Catalog STANDARD means approved, independently of the fixed STANDARD group parts.
export const catalogModelChoiceEligible=key=>key==='GRUPPO'||ORDER_COMPONENTS.includes(key)&&!STANDARD_COMPONENTS.includes(key)&&!RETIRED_COMPONENTS.includes(key);
const normalized=value=>String(value??'').trim().replace(/\s+/g,' ').toUpperCase();
export function catalogModelPending(catalog,key,label){
 const values=catalog?.values||[],value=values.find(v=>v.field===key&&normalized(v.label)===normalized(label));
 const canonical=value?.status==='merged'?values.find(v=>v.id===value.canonical_id):value;
 return canonical?.status==='approved'&&canonical.model_to_choose===true;
}
export function bindCatalogModelChoice(form,getCatalog,notify=()=>{}){
 const control=key=>form.elements.namedItem(key);
 const pending=key=>catalogModelPending(getCatalog(),key,control(key)?.value);
 const sync=key=>{const field=control(modelChoiceField(key));if(field)field.value='SI';for(const box of form.querySelectorAll('[data-component-model-choice]'))if(box.dataset.componentModelChoice===key)box.checked=true;};
 form.addEventListener('change',event=>{
  const key=event.target.name;if(!catalogModelChoiceEligible(key)||event.target.disabled)return;
  if(pending(key))sync(key);event.target.setCustomValidity?.('');
 });
 form.addEventListener('input',event=>{
  const key=event.target.dataset.componentModelChoice;if(!key||event.target.checked||event.target.disabled)return;
  for(const part of groupFlagTargets(key))if(pending(part)){
   const select=control(part),field=control(modelChoiceField(part));
   if(!select||select.disabled||field?.disabled){sync(part);notify('Scegli un componente senza MODELLO DA SCEGLIERE per togliere il flag.');continue;}
   select.value='';select.setCustomValidity?.('Scegli un componente senza MODELLO DA SCEGLIERE.');
   notify('Scegli un componente senza MODELLO DA SCEGLIERE per '+part+'.');select.focus?.();
  }
 });
}
