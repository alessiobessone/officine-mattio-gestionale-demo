/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-stats-filters.
 * API principali: resetComponentStatsFilters, componentStatsFilters.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {state} from './data.js';
import {ORDER_FILTERS} from './order-filters.js';
export function resetComponentStatsFilters(){state.componentStatsAccount=state.data?.profile?.email||'';return state.componentStatsFilters={page:'material-needs',filter:'all',query:'',olderThanDays:'',orderDateFrom:'',orderDateTo:'',hasDelivery:false,onlyUrgentOrders:false,orderExclusions:{},sortKey:'ORDINE',sortDirection:'desc',...Object.fromEntries(ORDER_FILTERS.map(f=>[f.key,[]]))};}
export function componentStatsFilters(){return !state.componentStatsFilters||state.componentStatsAccount!==(state.data?.profile?.email||'')?resetComponentStatsFilters():state.componentStatsFilters;}
