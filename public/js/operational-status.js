/** Responsabilità del modulo: Supporto applicativo: operational status.
 * API principali: OPERATIONAL_LABELS, operationalCode, operationalLabel, operationalMailKind, displayFieldValue, readableOperationalData.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {sortCatalogValues} from './catalog-order-model.js';
import {italianDate,dateField} from './date-format.js';
import {configureCatalogIdentity,semanticValue,catalogLabel} from './catalog-identity.js';
// Stable technical codes keep existing automations and the legacy Sheets contract intact.
export const OPERATIONAL_LABELS=Object.freeze({ANN:'ANNULLATO',ATT:'IN ATTESA',IMB:'IMBALLATO',MAT:'MANCA MATERIALE','IN M':'IN MONTAGGIO','IN IM':'IN IMBALLAGGIO',MON:'BICI MONTATA',RIT:'RITIRATA IN SEDE',SPE:'SPEDITA'});
const key=v=>String(v??'').trim().replace(/\s+/g,' ').toUpperCase();
let names=new Map();
const codes=Object.fromEntries(Object.entries(OPERATIONAL_LABELS).map(([code,label])=>[label,code]));
export const operationalCode=v=>codes[key(semanticValue('S',v))]||key(semanticValue('S',v));
export const operationalLabel=v=>String(names.get(operationalCode(v))||OPERATIONAL_LABELS[operationalCode(v)]||v||'').toLocaleUpperCase('it');
export const operationalMailKind=v=>({'IN M':'montaggio','IN IM':'imballaggio',IMB:'imballato',ANN:'annullato'}[operationalCode(v)]||'');
export const catalogValueLabel=(field,value)=>String(field==='S'?operationalLabel(value):catalogLabel(field,value)??'').toLocaleUpperCase('it');
export const displayFieldValue=(field,value)=>dateField(field)?italianDate(value):field==='S'?operationalLabel(value):catalogLabel(field,value);
export function readableOperationalData(data){
 if(!data||typeof data!=='object')return data;
 const catalogValues=data.catalogs?.values||(Array.isArray(data.values)?data.values:[]);configureCatalogIdentity(catalogValues);names=new Map(catalogValues.filter(v=>v.field==='S'&&v.system_key&&v.status==='approved').map(v=>[v.system_key,v.label===v.system_key?(OPERATIONAL_LABELS[v.system_key]||v.label):v.label]));
 if(Array.isArray(data.orders))for(const o of data.orders)if(o.fields&&Object.hasOwn(o.fields,'S'))o.fields.S=operationalLabel(o.fields.S);
 const values=data.catalogs?.values||(Array.isArray(data.values)?data.values:[]);for(const v of values)v.label=v.field==='S'?operationalLabel(v.label):String(v.label||'').toLocaleUpperCase('it');
 const catalog=data.catalogs||(Array.isArray(data.fields)&&Array.isArray(data.values)?data:null);if(catalog){const keys=new Set((catalog.fields||[]).map(f=>f.key));catalog.values=[...keys].flatMap(field=>sortCatalogValues(catalog,field)).concat(catalog.values.filter(v=>!keys.has(v.field)));}
 return data;
}
