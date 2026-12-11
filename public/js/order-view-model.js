/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-view-model.
 * API principali: VIEW_FILTERS, VIEW_FILTER_LABELS, VIEW_KEYS, normalizeOrderView, captureOrderView, applyOrderView, orderViewChanged (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {normalizedOrderDate} from './order-date-range.js';
import {normalizeColumnOrder} from './order-columns-model.js';
import {normalizeOrderAge} from './order-age-delivery.js';
import {operationalCode} from './operational-status.js';
import {matchesFilter,quickOrderCriterion} from './order-filters.js';
import {ORDER_SORT_FIELDS,norm} from './domain.js';
export const VIEW_FILTERS=['all','montaggio','imballaggio','montate','active','frames','unfinished-frames','missing-frame','onsite','warning','missing','cancelled','sold-zero'];
export const VIEW_FILTER_LABELS={all:'Tutti',montaggio:'In montaggio',imballaggio:'In imballaggio',montate:'Montate',active:'Non concluse',frames:'SOLO CON TELAIO','unfinished-frames':'TELAI NON CONCLUSI','missing-frame':'TELAIO MANCANTE',onsite:'Telai in sede',warning:'Da completare',missing:'Materiale mancante',cancelled:'Annullati','sold-zero':'Vendute · importo zero'};
export const VIEW_KEYS=['agent','kind','frame','model','group','orderStatus','boxCreated','operationalStatus','saleStatus','assembler','packer'];
const values=x=>[...new Set((Array.isArray(x)?x:x?[x]:[]).map(v=>v==='__not_indicated__'?v:norm(v)).filter(Boolean))].sort();
export function normalizeOrderView(config={}){
 const criterion=quickOrderCriterion(config.filter);
 if(criterion){
  // Persist a shortcut through the existing inclusion/exclusion fields.
  const {key,field,value}=criterion;
  const matches=matchesFilter(value,config[key],config.exclusions?.[key],field);
  config={...config,filter:'all',[key]:[value],exclusions:{
   ...config.exclusions,[key]:matches?[]:[value]
  }};
 }
 return {schema:1,onlyInformationRequests:config.onlyInformationRequests===true,orderDateFrom:normalizedOrderDate(config.orderDateFrom),orderDateTo:normalizedOrderDate(config.orderDateTo),nonconformityFilter:['all','open','closed'].includes(config.nonconformityFilter)?config.nonconformityFilter:'',includeCancelled:config.includeCancelled===true||config.filter==='cancelled',includedOrderIds:Array.isArray(config.includedOrderIds)?[...new Set(config.includedOrderIds.map(String))].sort():[],hasDelivery:config.hasDelivery===true,onlyUrgentOrders:config.onlyUrgentOrders===true,columnOrder:normalizeColumnOrder(config.columnOrder),olderThanDays:normalizeOrderAge(config.olderThanDays),query:String(config.query||''),filter:config.filter==='cancelled'?'all':VIEW_FILTERS.includes(config.filter)||/^custom-[0-9a-f-]{36}$/i.test(config.filter||'')?config.filter:'all',...Object.fromEntries(VIEW_KEYS.map(k=>[k,values(k==='operationalStatus'?(Array.isArray(config[k])?config[k]:config[k]?[config[k]]:[]).map(operationalCode):config[k])])),exclusions:Object.fromEntries(VIEW_KEYS.map(k=>[k,values(k==='operationalStatus'?(Array.isArray(config.exclusions?.[k])?config.exclusions[k]:config.exclusions?.[k]?[config.exclusions[k]]:[]).map(operationalCode):config.exclusions?.[k])])),sortKey:ORDER_SORT_FIELDS.some(([k])=>k===config.sortKey)?config.sortKey:'ORDINE',sortDirection:config.sortDirection==='asc'?'asc':'desc',orderIds:Array.isArray(config.orderIds)?[...new Set(config.orderIds.map(String))].sort():null};
}
export function captureOrderView(state){const work=state.page==='work';return normalizeOrderView({onlyInformationRequests:state.onlyInformationRequests,orderDateFrom:state.orderDateFrom,orderDateTo:state.orderDateTo,includedOrderIds:(state.viewIncludedOrderIds||[]).filter(id=>!state.onlySelectedOrders||(state.selectedOrderIds||[]).includes(id)),nonconformityFilter:state.nonconformityFilter,includeCancelled:state.includeCancelled,hasDelivery:state.hasDelivery,onlyUrgentOrders:state.onlyUrgentOrders,columnOrder:state.columnOrder,olderThanDays:state.olderThanDays,query:state.query,exclusions:state.orderExclusions,...Object.fromEntries(VIEW_KEYS.map(k=>[k,state[k]])),filter:state[work?'workFilter':'filter'],sortKey:state[work?'workSortKey':'sortKey'],sortDirection:state[work?'workSortDirection':'sortDirection'],orderIds:state.onlySelectedOrders?(state.selectedOrderIds||[]):null});}
export function applyOrderView(state,view){
 const c=normalizeOrderView(view.config||view),work=state.page==='work';state.viewIncludedOrderIds=[...c.includedOrderIds];state.nonconformityFilter=c.nonconformityFilter;state.onlyInformationRequests=c.onlyInformationRequests;state.includeCancelled=c.includeCancelled;state.hasDelivery=c.hasDelivery;state.onlyUrgentOrders=c.onlyUrgentOrders;state.columnOrder=[...c.columnOrder];state.orderDateFrom=c.orderDateFrom;state.orderDateTo=c.orderDateTo;state.query=c.query;state.olderThanDays=c.olderThanDays;state.orderExclusions=structuredClone(c.exclusions);for(const k of VIEW_KEYS)state[k]=[...c[k]];state[work?'workFilter':'filter']=c.filter;state[work?'workSortKey':'sortKey']=c.sortKey;state[work?'workSortDirection':'sortDirection']=c.sortDirection;state.onlySelectedOrders=c.orderIds!==null;state.selectedOrderIds=c.orderIds||[];state.pageNumber=0;
 state.activeOrderViewIds={...state.activeOrderViewIds,[work?'work':'orders']:view.id||''};
}
export const orderViewChanged=(state,view)=>JSON.stringify(captureOrderView(state))!==JSON.stringify(normalizeOrderView(view.config));
export function resetOrderViewSession(state){state.onlyInformationRequests=false;state.viewIncludedOrderIds=[];state.nonconformityFilter='';state.includeCancelled=false;state.columnOrder=normalizeColumnOrder();state.query='';state.hasDelivery=false;state.onlyUrgentOrders=false;state.onlyWorkReview=false;state.onlyWorkPending=false;state.olderThanDays='';state.orderExclusions={};for(const k of VIEW_KEYS)state[k]=[];state.filter=state.workFilter='all';state.sortKey=state.workSortKey='ORDINE';state.sortDirection=state.workSortDirection='desc';state.initializedOrderViews=[];state.activeOrderViewIds={};state.selectedOrderIds=[];state.onlySelectedOrders=false;state.orderViewAccount=null;state.otherFiltersOpen=false;state.pageNumber=0;}
export function initializeOrderViews(state){
 const account=state.data?.profile?.email||'';
 if(state.orderViewAccount!==account){state.columnOrder=normalizeColumnOrder();if(typeof state.orderViewAccount==='string')resetOrderViewSession(state);state.viewIncludedOrderIds=[];state.orderViewAccount=account;state.initializedOrderViews=[];state.activeOrderViewIds={};state.selectedOrderIds=[];state.onlySelectedOrders=false;}
 if(!['orders','work'].includes(state.page)||state.initializedOrderViews.includes(state.page))return;
 state.initializedOrderViews.push(state.page);const view=(state.data.order_views||[]).find(v=>v.is_default&&!v.deleted_at);if(view)applyOrderView(state,view);
}
export function selectedOrderIds(state,rows=state.data?.orders||[]){const allowed=new Set(rows.map(o=>o.id));return [...new Set(state.selectedOrderIds||[])].filter(id=>allowed.has(id));}
export function clearOrderSelection(state){state.selectedOrderIds=[];state.onlySelectedOrders=false;}
export function toggleOrderSelection(state,ids,selected){const selection=new Set(state.selectedOrderIds||[]);for(const id of ids)selected?selection.add(id):selection.delete(id);state.selectedOrderIds=[...selection];if(state.onlySelectedOrders&&!selected)state.viewIncludedOrderIds=(state.viewIncludedOrderIds||[]).filter(id=>!ids.includes(id));}

export function addOrdersToView(config,ids){const c=normalizeOrderView(config),added=[...new Set(ids.map(String))];return normalizeOrderView({...c,includedOrderIds:[...c.includedOrderIds,...added],orderIds:c.orderIds===null?null:[...c.orderIds,...added]});}
export function includeViewOrders(rows,source,selection){if(!['orders','work'].includes(selection.page)||!selection.viewIncludedOrderIds?.length)return rows;const ids=new Set(selection.viewIncludedOrderIds),selected=new Set(selection.selectedOrderIds||[]),matches=new Set(rows.map(o=>o.id));return source.filter(o=>matches.has(o.id)||ids.has(o.id)&&(!selection.onlySelectedOrders||selected.has(o.id)));}
