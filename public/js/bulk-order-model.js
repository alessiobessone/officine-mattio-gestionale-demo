/** Responsabilità del modulo: Supporto applicativo: bulk order model.
 * API principali: BULK_COMPONENTS, BULK_FIELDS, bulkPayload, bulkDiff.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {onExtraComponent}from './extra-components.js';
import {EDIT_FIELDS,ORDER_COMPONENTS} from './domain.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
export const BULK_COMPONENTS=['GRUPPO',...ORDER_COMPONENTS];
import {ORDER_OPERATOR_FIELDS} from './order-operators.js';
export const BULK_FIELDS=EDIT_FIELDS.filter(k=>!ORDER_OPERATOR_FIELDS.includes(k)&&!k.startsWith('RIMOSSO ')&&!k.startsWith('DOMANDA AGENTE ')&&!['NOTE','ANNOTAZIONI ORDINE','ORDINE','DATA ULTIMA AZIONE','MANCA',...Array.from({length:5},(_,i)=>'COMPONENTE '+(i+1))].includes(k));
onExtraComponent(k=>{if(!BULK_COMPONENTS.includes(k))BULK_COMPONENTS.push(k);for(const f of [k,'NOME '+k,'NOTE '+k,'DEL CLIENTE '+k,'GIA REPERITO '+k,'USATO '+k,'GIA MONTATO '+k,'MODELLO DA SCEGLIERE '+k,'NON PRESENTE '+k])if(!BULK_FIELDS.includes(f))BULK_FIELDS.push(f);});
export function bulkPayload({fields={},components={},presence={},substitutions={}}){
 if(Object.keys(fields).some(k=>!BULK_FIELDS.includes(k)))throw Error('Campo non modificabile massivamente.');
 if(Object.keys(components).some(k=>!BULK_COMPONENTS.includes(k))||Object.keys(presence).some(k=>!BULK_COMPONENTS.includes(k)))throw Error('Componente non valido.');
 for(const [k,s] of Object.entries(substitutions)){
  if(!BULK_COMPONENTS.includes(k)||!s.value?.trim())throw Error('Seleziona il componente sostitutivo.');
  if(Object.hasOwn(fields,k)||Object.hasOwn(fields,'NOTE '+k)||Object.hasOwn(fields,'GRUPPO '+k)||Object.hasOwn(fields,'NON PRESENTE '+k)||Object.hasOwn(components,k)||Object.hasOwn(presence,k))throw Error('Per '+k+' scegli la sostituzione oppure la modifica dei campi/materiali.');
  if(STANDARD_COMPONENTS.includes(k)&&!s.group?.trim())throw Error('Seleziona il gruppo sostitutivo per '+k+'.');
 }
 const material_changes={...(Object.keys(components).length?{components}:{}),...(Object.keys(presence).length?{group_present:presence}:{})};
 if(!Object.keys(fields).length&&!Object.keys(material_changes).length&&!Object.keys(substitutions).length)throw Error('Scegli almeno una modifica da applicare.');
 return {fields,material_changes,...(Object.keys(substitutions).length?{substitution_changes:substitutions}:{})};
}
export function bulkDiff(before,after){
 return [...new Set([...Object.keys(before||{}),...Object.keys(after||{})])].filter(k=>k!=='DATA ULTIMA AZIONE'&&JSON.stringify(before?.[k]??'')!==JSON.stringify(after?.[k]??'')).map(k=>({key:k,before:before?.[k]??'',after:after?.[k]??''}));
}
