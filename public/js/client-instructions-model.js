/** Seleziona le note correnti del cliente per tipo ordine, conservandone ordine e molteplicità. */
import {catalogNameKey,semanticFieldKey} from './catalog-identity.js';
export function clientInstructionRows(fields,map={}){
 const rows=map[catalogNameKey(fields?.CLIENTE)]||[];
 return rows.filter(row=>semanticFieldKey('TIPO',row.type)===semanticFieldKey('TIPO',fields?.TIPO)&&String(row.note||'').trim());
}
