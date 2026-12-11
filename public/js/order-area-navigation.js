/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-area-navigation.
 * API principali: orderAreaTarget, jumpToOrderArea.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {resetOrderSections} from './order-section-controller.js';
const columns=['','','','status','status','bike','status','','','bike','bike','components',''];
export function orderAreaTarget(target){
 if(target.closest('[data-order-select],[data-order-expand],button,a,input'))return '';
 if(target.closest('.order-list-notes'))return 'notes';
 if(target.closest('.order-communication-badge'))return 'agent-requests';
 if(target.closest('.order-attachment-badge'))return 'attachments';
 if(target.closest('.order-missing-icon,.order-missing-compact,.order-material-alert,.order-material-line'))return 'materials';
 const td=target.closest('td');if(td){const key=td.dataset?.orderField;if(key)return ({S:'status',STATO:'status','STATO TELAIO':'bike','ATTENZIONE - NOTA SINTETICA':'status',MODELLO:'bike',TELAIO:'bike',GRUPPO:'components'})[key]||'';return columns[td.cellIndex]||'';}
 if(target.closest('.order-frame-status,.frame-status,.order-mount-pack,.order-model-cell'))return 'bike';
 if(target.closest('.order-box-created,.status-note,.operational-status-label'))return 'status';
 if(target.closest('.order-kreta-status'))return 'status';
 const text=target.closest('.order-card-field')?.textContent||'';
 return /^Gruppo:/.test(text)?'components':/^Telaio:/.test(text)?'bike':target.closest('.note')?'status':'';
}
export function jumpToOrderArea(key,root=document.querySelector('#modal')){
 resetOrderSections(root);if(!key||!root)return;let section=root.querySelector('#order-section-'+(key==='materials'?'order-component-overview':key));
 if(!section){const label={details:'Dati ordine',notes:'Note ordine',status:'Stato e priorità',bike:'Bici e telaio',components:'Situazione componenti',attachments:'Documenti allegati',materials:'Situazione componenti'}[key];section=[...root.querySelectorAll('.reader-section,.component-overview')].find(el=>el.getAttribute('aria-label')===label);}
 section=section?.closest?.('.order-section')||section;
 if(!section||section.hidden)return;section.scrollIntoView({block:'start',behavior:'auto'});section.classList.add('order-area-highlight');setTimeout(()=>section.classList.remove('order-area-highlight'),1500);
}
