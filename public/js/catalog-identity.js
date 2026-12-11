/** Responsabilità del modulo: Cataloghi: identità, normalizzazione e opzioni; modulo catalog-identity.
 * API principali: configureCatalogIdentity, semanticValue, semanticFieldKey, catalogLabel, semanticKey, catalogNameKey, catalogNameMatch.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Names can change; business rules and saved filter keys use the original identity.
const clean=value=>String(value??'').trim().replace(/\s+/g,' ').toUpperCase();
let fields=new Map(),generic=new Map(),names=new Map();
export function configureCatalogIdentity(values=[]){
 fields=new Map();generic=new Map();names=new Map();const byId=new Map(values.map(v=>[v.id,v]));
 for(const v of values){const target=v.canonical_id?(byId.get(v.canonical_id)||v):v,identity=target.system_key||target.label;if(!identity)continue;
  if(!fields.has(v.field))fields.set(v.field,new Map());const aliases=fields.get(v.field);names.set(v.field+'\0'+clean(identity),target.label);
  for(const name of [v.label,v.system_key,target.label,identity].filter(Boolean)){aliases.set(clean(name),identity);if(v.field!=='S'){const key=clean(name),old=generic.get(key);generic.set(key,old&&old!==identity?key:identity);}}
 }
}
export const semanticValue=(field,value)=>fields.get(field)?.get(clean(value))||String(value??'');
export const semanticFieldKey=(field,value)=>clean(semanticValue(field,value));
export const catalogLabel=(field,value)=>{const label=names.get(field+'\0'+clean(semanticValue(field,value)));return label?String(label).toLocaleUpperCase('it'):value;};
export const semanticKey=value=>clean(generic.get(clean(value))||value);
export const catalogNameKey=clean;
export function catalogNameMatch(values,source,name){
 const found=values.find(v=>v.field===source.field&&v.id!==source.id&&clean(v.label)===clean(name));
 if(!found)return null;const target=found.canonical_id?(values.find(v=>v.id===found.canonical_id)||found):found;
 return target.id===source.id?null:target;
}
