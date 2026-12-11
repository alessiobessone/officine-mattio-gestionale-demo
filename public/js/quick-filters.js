/** Responsabilità del modulo: ordine e aspetto della barra dei filtri rapidi condivisa.
 * API principali: DEFAULT_QUICK_FILTERS, quickFilters, quickFilterMatches, quickFiltersHtml.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {labelHtml,localizedHtml} from './i18n.js';
import {state} from './data.js';
import {normField} from './domain.js';
import {statusColor} from './status-labels.js';
import {quickOrderCriterion} from './order-filters.js';

export const ONSITE_FRAME_STATES=['VL) TELAI IN SEDE','VL) SCATOLA COMPONENTI','VL) BICI OM MONTATE'];

export const DEFAULT_QUICK_FILTERS=[
 ['all','Tutti'],
 ['production','Produzione'],
 ['painting','Verniciatura'],
 ['onsite','Telai in sede',...ONSITE_FRAME_STATES],
 ['montaggio','In montaggio','VL) MONTAGGIO'],
 ['montate','Montate','VL) BICI MONTATE'],
 ['imballaggio','In imballaggio','VL) IMBALLAGGIO'],
 ['frames','SOLO CON TELAIO'],
 ['unfinished-frames','TELAI NON CONCLUSI'],
 ['missing','Materiale mancante'],
 ['sold','Vendute'],
 ['cancelled','Annullati','ANNULLATO'],
 ['missing-frame','TELAIO MANCANTE']
].map(([id,name,...frameStates])=>({id,name,base:id,frameStates}));
const standardIds=new Set(DEFAULT_QUICK_FILTERS.map(filter=>filter.id));
export const quickFilters=()=>[
 ...DEFAULT_QUICK_FILTERS,
 ...(state.data?.settings?.quick_filters||[]).filter(filter=>!standardIds.has(filter.id))
];
export const quickFilterMatches=(fields,filter)=>{
 const kind=normField('TIPO',fields.TIPO);
 return (!filter.include?.length||filter.include.some(v=>normField('TIPO',v)===kind))&&
  !filter.exclude?.some(v=>normField('TIPO',v)===kind);
};
export function quickFiltersHtml(active,selection=state){
 return DEFAULT_QUICK_FILTERS.map(({id,name,frameStates})=>{
  const selected=id==='cancelled'?selection.includeCancelled===true||active==='cancelled':active===id;
  const criterion=quickOrderCriterion(id);
  const states=criterion?.key==='frame'?[criterion.value]:frameStates;
  const [primary,secondary]=states.map(value=>statusColor('STATO TELAIO',value,state.data?.settings?.status_label_colors));
  const color=primary||(id==='unfinished-frames'?'#287f83':['missing','missing-frame'].includes(id)?'#ac331e':id==='sold'?'#448c65':'#526c98');
  return localizedHtml`<button type="button" class="quick-order-filter ${selected?'active':''}" data-filter="${id}" aria-pressed="${selected}" style="--quick-color:${color};--quick-secondary:${secondary||color}">${labelHtml(name)}${secondary?'<span class="quick-order-secondary" aria-hidden="true"></span>':''}</button>`;
 }).join('')+localizedHtml`<button type="button" class="quick-order-filter ${selection.nonconformityFilter?'active':''}" style="--quick-color:#ac331e" data-nc-filter="all" aria-pressed="${!!selection.nonconformityFilter}">CON NON CONFORMITA'</button>${selection.nonconformityFilter?['open','closed'].map(status=>localizedHtml`<button type="button" class="quick-order-filter ${selection.nonconformityFilter===status?'active':''}" style="--quick-color:#ac331e" data-nc-filter="${status}" aria-pressed="${selection.nonconformityFilter===status}">${labelHtml(status==='open'?'APERTE':'CHIUSE')}</button>`).join(''):''}`;
}
