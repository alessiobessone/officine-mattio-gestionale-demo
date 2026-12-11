/** Default dei soli ordini nuovi: KIT TELAIO offre manubrio, stem e reggisella. */
import {openOrderSection} from './order-section-controller.js';
import {semanticFieldKey} from './catalog-identity.js';
export const KIT_EXTRA_COMPONENTS=['NASTRO','GARMIN MOUNT','SELLA'];
export function newKitRemovalKeys(type,fields={}){
 if(semanticFieldKey('TIPO',type)!=='KIT TELAIO')return [];
 return KIT_EXTRA_COMPONENTS.filter(key=>!['','NOTE ','GIA MONTATO ','DEL CLIENTE ','GIA REPERITO ','USATO ','MODELLO DA SCEGLIERE ','DOMANDA AGENTE '].some(prefix=>String(fields[prefix+key]||'').trim()));
}
export function bindNewOrderDefaults(form){
 const automatic=new Set();
 const apply=()=>{
  const fields=Object.fromEntries(new FormData(form)),desired=new Set(newKitRemovalKeys(fields.TIPO,fields));
  for(const key of automatic)if(!desired.has(key)){const control=form.elements.namedItem('RIMOSSO '+key);if(control&&!control.disabled)control.value='';automatic.delete(key);}
  for(const key of desired){const control=form.elements.namedItem('RIMOSSO '+key);if(control&&!control.disabled&&control.value!=='SI'){control.value='SI';automatic.add(key);}}
 };
 form.addEventListener('change',event=>{if(event.target.name==='TIPO'){apply();if(semanticFieldKey('TIPO',event.target.value)==='KIT TELAIO')for(const id of ['order-section-6','order-section-7'])openOrderSection(form.closest('dialog')?.querySelector('#'+id));}});apply();return apply;
}
