/** Filtri gestionali della lettura Virtual Lab: gli stessi criteri della schermata Ordini, in un contesto separato. */
import {state} from './data.js';
import {ORDER_FILTERS} from './order-filters.js';
export function resetLabReadFilters(){state.labReadFilterAccount=state.data?.profile?.email||'';return state.labReadFilters={page:'virtual-lab-sync',filter:'all',query:'',olderThanDays:'',orderDateFrom:'',orderDateTo:'',hasDelivery:false,onlyUrgentOrders:false,orderExclusions:{},sortKey:'ORDINE',sortDirection:'desc',...Object.fromEntries(ORDER_FILTERS.map(f=>[f.key,[]]))};}
export function labReadFilters(){return !state.labReadFilters||state.labReadFilterAccount!==(state.data?.profile?.email||'')?resetLabReadFilters():state.labReadFilters;}
