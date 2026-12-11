/** Responsabilità del modulo: Cataloghi: identità, normalizzazione e opzioni; modulo catalog-order-model.
 * API principali: catalogOrderConfig, sortCatalogValues, sortCatalogLabels, moveCatalogValue.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const collator=new Intl.Collator('it',{numeric:true,sensitivity:'base'});
const key=value=>String(value??'').trim().toUpperCase();
export const catalogOrderConfig=(catalog={},field)=>({mode:['asc','desc','manual'].includes(catalog.ordering?.[field]?.mode)?catalog.ordering[field].mode:'asc',ids:Array.isArray(catalog.ordering?.[field]?.ids)?catalog.ordering[field].ids:[]});
export function sortCatalogValues(catalog={},field,values=(catalog.values||[]).filter(v=>v.field===field)){
 const {mode,ids}=catalogOrderConfig(catalog,field),rank=new Map(ids.map((id,i)=>[id,i]));
 return [...values].sort((a,b)=>mode==='manual'?((rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity)||collator.compare(a.label,b.label)):collator.compare(a.label,b.label)*(mode==='desc'?-1:1));
}
export function sortCatalogLabels(catalog={},field,labels=[]){
 const values=sortCatalogValues(catalog,field),rank=new Map();values.forEach((v,i)=>{rank.set(key(v.label),i);if(v.system_key)rank.set(key(v.system_key),i);});
 return [...labels].sort((a,b)=>!key(a)?-1:!key(b)?1:(rank.get(key(a))??Infinity)-(rank.get(key(b))??Infinity)||collator.compare(a,b)*(catalogOrderConfig(catalog,field).mode==='desc'?-1:1));
}
export function moveCatalogValue(ids,source,target,after=false){if(source===target||!ids.includes(source)||!ids.includes(target))return [...ids];const result=ids.filter(id=>id!==source);result.splice(result.indexOf(target)+(after?1:0),0,source);return result;}
