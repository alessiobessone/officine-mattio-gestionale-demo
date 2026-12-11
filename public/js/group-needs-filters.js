/** Responsabilità del modulo: Gruppi: contesto, disponibilità e filtri; modulo group-needs-filters.
 * API principali: resetGroupNeedsFilters, groupNeedsFilters, clearInitialGroupFrameFilter, selectionFilters.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labReadFilters} from './virtual-lab-read-filters.js';
import {materialFilters} from './material-filters.js';
import {componentStatsFilters} from './component-stats-filters.js';
import {virtualLabFilters} from './virtual-lab-filters.js';
import {state} from './data.js';
import {ORDER_FILTERS} from './order-filters.js';
const initialGroupFrames=Object.freeze(['VL) PRODUZIONE','VL) VERNICIATURA']);
export function clearInitialGroupFrameFilter(selection){if(selection.frame===initialGroupFrames)selection.frame=[];}
export function resetGroupNeedsFilters(){state.groupNeedsFilterAccount=state.data?.profile?.email||'';return state.groupNeedsFilters={page:'groups',filter:'all',query:'',olderThanDays:'',orderDateFrom:'',orderDateTo:'',hasDelivery:false,onlyUrgentOrders:false,orderExclusions:{},...Object.fromEntries(ORDER_FILTERS.map(f=>[f.key,[]])),frame:initialGroupFrames};}
export function groupNeedsFilters(){return !state.groupNeedsFilters||state.groupNeedsFilterAccount!==(state.data?.profile?.email||'')?resetGroupNeedsFilters():state.groupNeedsFilters;}
export const selectionFilters=()=>state.page==='virtual-lab-sync'?labReadFilters():state.page==='groups'?groupNeedsFilters():state.page==='virtual-lab'?virtualLabFilters():state.page==='material-needs'?componentStatsFilters():state.page==='materials'?materialFilters():state;
