/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-completeness.
 * API principali: incompleteComponents, incompleteBadge.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {componentCustomerSupplied} from './customer-components.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {componentModelPending} from './component-model-choice.js';
import {cancelled,esc,ORDER_COMPONENTS} from './domain.js';
import {visibleComponentKeys} from './order-sections.js';
import {componentNotPresent} from './component-presence.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {materialLabel} from './material-management.js';
const unfilled=value=>!String(value??'').trim()||/^(?:NON INDICATO|NON INDICATA|DA INDICARE|—|-)$/i.test(String(value).trim());
export function incompleteComponents(fields={},record={},materials=[]){
 if(cancelled(fields))return [];
 return [...visibleComponentKeys(fields,record,materials)].filter(k=>['GRUPPO',...ORDER_COMPONENTS].includes(k)&&!componentCustomerSupplied(fields,k)&&!componentNotPresent(fields,k)&&!componentAlreadyMounted(fields,k)&&(componentModelPending(fields,k)||!STANDARD_COMPONENTS.includes(k)&&!['GARMIN MOUNT','PEDALI'].includes(k)&&unfilled(fields[k])));
}
export function incompleteBadge(fields,record={},materials=[],detail=false){
 const keys=incompleteComponents(fields,record,materials);if(!keys.length)return '';
 const labels=keys.map(k=>materialLabel(k,fields));
 return localizedHtml`<span class="order-incomplete-badge" title="${esc('Componenti non indicati: '+labels.join(', '))}" role="status">INFO NON COMPLETE${detail?` · ${keys.length}`:''}</span>${detail?localizedHtml`<small class="order-incomplete-details">Da indicare: ${labels.map(esc).join(', ')}</small>`:''}`;
}
