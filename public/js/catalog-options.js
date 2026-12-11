/** Responsabilità del modulo: Cataloghi: identità, normalizzazione e opzioni; modulo catalog-options.
 * API principali: catalogOptions.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {configureExtraTypes} from './extra-components.js';
import {sortCatalogValues,sortCatalogLabels} from './catalog-order-model.js';
import {operationalCode} from './operational-status.js';
// Local snapshot per dialog; never cache across edits or normalization.
export function catalogOptions(catalog={},admin=false,roleStates=[]){
 configureExtraTypes(catalog?.fields||[]);const result=Object.fromEntries((catalog?.fields||[]).map(f=>[f.key,[]])),approved=new Map();
 for(const value of catalog?.values||[]){
  if(value.status!=='approved'||value.field==='S'&&(value.label==='SCA'||!admin&&!roleStates.includes(operationalCode(value.label))))continue;
  if(!approved.has(value.field))approved.set(value.field,[]);approved.get(value.field).push(value);
  if(Object.hasOwn(result,value.field))result[value.field].push(value.label);
 }
 for(const [field,labels]of Object.entries(result))result[field]=sortCatalogLabels(catalog,field,labels);for(const [field,values]of approved)approved.set(field,sortCatalogValues(catalog,field,values));
 return {options:result,approved};
}
