/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-groups.
 * API principali: STANDARD_GROUP_COMPONENTS, COMPONENT_GROUP_FIELDS, componentGroup, materialGroupFields.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {onExtraType} from './extra-components.js';
export const STANDARD_GROUP_COMPONENTS=['CATENA','DERAGLIATORE ANTERIORE','DERAGLIATORE POSTERIORE','BATTERIE','CAVI','MOVIMENTO CENTRALE','COMANDO DX','PINZA POSTERIORE','COMANDO SX','PINZA ANTERIORE','PEDIVELLA','CORONE','CASSETTA','DISCO ANTERIORE','DISCO POSTERIORE'];
export const COMPONENT_GROUP_FIELDS=STANDARD_GROUP_COMPONENTS.map(k=>'GRUPPO '+k);
export const componentGroup=(f,k)=>String(f['GRUPPO '+k]||'').trim();
export const independentComponent=(f,k)=>k==='MOVIMENTO CENTRALE'&&!!String(f[k]||'').trim()&&String(f[k]).trim().toUpperCase()!=='STANDARD'&&!componentGroup(f,k);
export const effectiveComponentGroup=(f,k)=>componentGroup(f,k)||(independentComponent(f,k)?'':String(f.GRUPPO||'').trim());
export const materialGroupFields=(f,k)=>componentGroup(f,k)||independentComponent(f,k)?{...f,GRUPPO:effectiveComponentGroup(f,k),'NOTE GRUPPO':''}:f;

onExtraType((key,section)=>{if(section==='GRUPPO'){if(!STANDARD_GROUP_COMPONENTS.includes(key))STANDARD_GROUP_COMPONENTS.push(key);if(!COMPONENT_GROUP_FIELDS.includes('GRUPPO '+key))COMPONENT_GROUP_FIELDS.push('GRUPPO '+key);}});
