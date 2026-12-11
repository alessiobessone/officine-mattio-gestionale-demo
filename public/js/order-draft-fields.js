/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-draft-fields.
 * API principali: orderDraftEntries, orderDraftFields.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Read-only draft capture. Submit still uses native FormData and its permission checks.
// A lease can disable editable controls without changing their values or the user's draft.
export function orderDraftEntries(form){
 const entries=[];
 for(const el of form.elements||[]){
  if(!['INPUT','SELECT','TEXTAREA'].includes(el.tagName)||!el.name||['button','submit','reset','image','file'].includes(el.type))continue;
  const disabled=el.matches?.(':disabled')??el.disabled;
  if(disabled&&!(el.dataset?.editBlocked==='true'&&el.dataset?.editOriginalDisabled==='false'))continue;
  if(['checkbox','radio'].includes(el.type)&&!el.checked)continue;
  if(el.tagName==='SELECT'){
   for(const option of el.options||[])if(option.selected&&!option.disabled&&!(option.parentElement?.tagName==='OPTGROUP'&&option.parentElement.disabled))entries.push([el.name,option.value]);
  }else entries.push([el.name,String(el.value??'')]);
 }
 return entries;
}
export const orderDraftFields=form=>Object.fromEntries(orderDraftEntries(form));
