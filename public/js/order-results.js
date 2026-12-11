/** Responsabilità del modulo: criteri degli ordini autorizzati condivisi da elenco, conteggi e documenti senza dipendenze dal rendering.
 * API principali: filteredOrders, orderResultSearch, orderCsvRecords.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {compactDepartmentPending} from './order-compact-mode.js';
import {workQueuePosition} from './work-queue-badge.js';
import {sortOrderResults} from './order-secondary-sort.js';
import {informationRequestCounts} from './information-request-model.js';
import {orderMatchesDateRange} from './order-date-range.js';
import {nonconformityMatches} from './nonconformities.js';
import {missingFrameNumber,frameNumberRequired} from './frame-number.js';
import {translate} from './i18n.js';
import {usesCompactOrders} from './role-policy.js';
import {state} from './data.js';
import {ordersForScreen} from './order-load-model.js';
import {activeOperatorPhase,orderNeedsWorkReview} from './order-operators.js';
import {orderOlderThan} from './order-age-delivery.js';
import {includeViewOrders,selectedOrderIds} from './order-view-model.js';
import {ONSITE_FRAME_STATES,quickFilters,quickFilterMatches} from './quick-filters.js';
import {matchesDeliveryUrgency} from './order-delivery-urgency.js';
import {compileOrderSearch,orderSearchFields} from './order-search.js';
import {operationalLabel,operationalCode} from './operational-status.js';
import {ORDER_FILTERS,matchesFilter,filterValue,quickOrderCriterion} from './order-filters.js';
import {orderHasMissing,legacyMissingText,legacyAlertHidden} from './material-management.js';
import {soldBikeWithZeroAmount} from './sale-status.js';
import {norm,normField,cancelled,warnings} from './domain.js';
export function orderResultSearch(query){
 if(!norm(query))return ()=>true;
 const match=compileOrderSearch(query);
 const missingClient='Cliente non indicato';
 const missingClientTerms=[missingClient,translate(missingClient)];
 return (fields={},extra=[])=>match([
  ...Object.values(orderSearchFields(fields)),operationalLabel(fields.S),
  ...(!String(fields.CLIENTE??'').trim()?missingClientTerms:[]),
  legacyAlertHidden(fields)?'':legacyMissingText(fields),...extra
 ],fields.ORDINE);
}
export function filteredOrders(selection=state,source=ordersForScreen(selection.data?.orders||state.data?.orders||[],selection),{sort=true}={}){if(usesCompactOrders((selection.data||state.data)?.profile)&&selection.page==='virtual-lab'){const rows=source.filter(r=>orderMatchesDateRange(r.fields,selection)&&orderResultSearch(selection.query)(r.fields));return sort?sortOrderResults(rows,selection.sortKey,selection.sortDirection,selection.data||state.data):rows;}let rows=source.filter(o=>orderOlderThan(o.fields,selection.olderThanDays));if(selection.onlySelectedOrders){const selected=new Set(selection.selectedOrderIds||[]);rows=rows.filter(o=>selected.has(o.id));}const work=selection.page==='work',selectedFilter=quickFilters().find(f=>f.id===(work?selection.workFilter:selection.filter)),filter=selectedFilter?.id==='montate'?'montate':selectedFilter?.base||(work?selection.workFilter:selection.filter);if(selectedFilter&&filter!=='montate')rows=rows.filter(r=>quickFilterMatches(r.fields,selectedFilter));if(selection.hasDelivery||selection.onlyUrgentOrders)rows=rows.filter(r=>matchesDeliveryUrgency(r.fields,selection.hasDelivery,selection.onlyUrgentOrders));const q=norm(selection.query),includeCancelled=selection.includeCancelled===true||filter==='cancelled';if(!includeCancelled&&!q)rows=rows.filter(r=>!cancelled(r.fields));const match=orderResultSearch(selection.query);if(q)rows=rows.filter(r=>match(r.fields));const activeFilters=ORDER_FILTERS.filter(f=>(Array.isArray(selection[f.key])?selection[f.key].length:selection[f.key])||(selection.orderExclusions?.[f.key]?.length));if(activeFilters.length)rows=rows.filter(r=>activeFilters.every(f=>matchesFilter(filterValue(r.fields,f),selection[f.key],selection.orderExclusions?.[f.key],f.field)));if(filter==='imballaggio')rows=rows.filter(r=>operationalCode(r.fields.S)==={montaggio:'IN M',imballaggio:'IN IM'}[filter]);if(filter==='montate')rows=rows.filter(r=>normField('STATO TELAIO',r.fields['STATO TELAIO'])===normField('STATO TELAIO','VL) BICI MONTATE'));const criterion=quickOrderCriterion(filter);if(criterion)rows=rows.filter(r=>matchesFilter(filterValue(r.fields,criterion),[criterion.value],[],criterion.field));if(filter==='active')rows=rows.filter(r=>!cancelled(r.fields)&&normField('STATO TELAIO',r.fields['STATO TELAIO'])!=='VL) CONCLUSO'&&!['RITIRATO IN SEDE','SPEDITO-CONCLUSO'].includes(normField('STATO',r.fields.STATO)));if(filter==='sold-zero')rows=rows.filter(r=>soldBikeWithZeroAmount(r.fields));if(filter==='unfinished-frames')rows=rows.filter(r=>frameNumberRequired(r.fields)&&normField('STATO TELAIO',r.fields['STATO TELAIO'])!==normField('STATO TELAIO','VL) CONCLUSO'));if(filter==='missing-frame')rows=rows.filter(r=>missingFrameNumber(r.fields));if(filter==='frames')rows=rows.filter(r=>['BICI COMPLETA','KIT TELAIO','SOLO TELAIO','GARANZIA'].includes(normField('TIPO',r.fields.TIPO)));if(filter==='onsite')rows=rows.filter(r=>!cancelled(r.fields)&&ONSITE_FRAME_STATES.includes(normField('STATO TELAIO',r.fields['STATO TELAIO'])));if(filter==='missing')rows=rows.filter(orderHasMissing);if(filter==='warning')rows=rows.filter(r=>!cancelled(r.fields)&&warnings(r.fields).length);rows=includeViewOrders(rows,source,selection).filter(r=>orderMatchesDateRange(r.fields,selection));if(selection.onlyInformationRequests){const pending=informationRequestCounts((selection.data||state.data)?.agent_threads);rows=rows.filter(r=>pending.has(r.id));}if(selection.nonconformityFilter)rows=rows.filter(r=>nonconformityMatches(r,selection.nonconformityFilter));if(selection.onlyWorkReview)rows=rows.filter(r=>orderNeedsWorkReview(r.fields));else if(selection.onlyWorkPending){const role=(selection.data||state.data)?.profile?.role;rows=rows.filter(r=>activeOperatorPhase(role,r.fields)&&!orderNeedsWorkReview(r.fields));}if(!includeCancelled)rows=rows.filter(r=>!cancelled(r.fields)||!!q&&match(r.fields));const role=(selection.data||state.data)?.profile?.role;if(usesCompactOrders((selection.data||state.data)?.profile)&&['officina','imballaggio'].includes(role)){rows=rows.filter(row=>compactDepartmentPending(row.fields,role));if(sort)return sortOrderResults(rows,work?selection.workSortKey:selection.sortKey,work?selection.workSortDirection:selection.sortDirection,selection.data||state.data).sort((a,b)=>workQueuePosition(a.id)-workQueuePosition(b.id));}return sort?sortOrderResults(rows,work?selection.workSortKey:selection.sortKey,work?selection.workSortDirection:selection.sortDirection,selection.data||state.data):rows;}

export function orderCsvRecords(selection=state){
 if(!selection.selectedOrderIds?.length||selection.onlySelectedOrders)return filteredOrders(selection);
 const ids=new Set(selectedOrderIds(selection)),work=selection.page==='work';
 const source=selection.data?.orders||[];
 return sortOrderResults(source.filter(order=>ids.has(order.id)),work?selection.workSortKey:selection.sortKey,work?selection.workSortDirection:selection.sortDirection,selection.data||state.data);
}
