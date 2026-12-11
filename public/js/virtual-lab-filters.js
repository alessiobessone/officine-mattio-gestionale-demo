/** Responsabilità del modulo: Virtual Lab: componenti, avanzamenti e storico; modulo virtual-lab-filters.
 * API principali: resetVirtualLabFilters, virtualLabFilters.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {state} from './data.js';
import {ORDER_FILTERS} from './order-filters.js';
export function resetVirtualLabFilters(){state.virtualLabFilterAccount=state.data?.profile?.email||'';return state.virtualLabFilters={page:'virtual-lab',filter:'all',query:'',olderThanDays:'',orderDateFrom:'',orderDateTo:'',hasDelivery:false,onlyUrgentOrders:false,onlyWorkReview:false,onlyWorkPending:false,orderExclusions:{},sortKey:'ORDINE',sortDirection:'desc',...Object.fromEntries(ORDER_FILTERS.map(f=>[f.key,[]]))};}
export function virtualLabFilters(){return !state.virtualLabFilters||state.virtualLabFilterAccount!==(state.data?.profile?.email||'')?resetVirtualLabFilters():state.virtualLabFilters;}
