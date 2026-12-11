/** Responsabilità del modulo: Filtri del registro materiale e proiezione dei criteri Ordini sulle richieste autorizzate.
 * API principali: resetMaterialFilters, materialFilters, filteredMaterialRegister.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {state} from './data.js';
import {compareNatural} from './natural-sort.js';
import {ORDER_FILTERS} from './order-filters.js';
import {filteredOrders,orderResultSearch} from './order-results.js';

export function resetMaterialFilters(status='open'){
 state.materialFilterAccount=state.data?.profile?.email||'';
 return state.materialFilters={
  page:'materials',status,filter:'all',includeCancelled:true,query:'',olderThanDays:'',orderDateFrom:'',orderDateTo:'',
  hasDelivery:false,onlyUrgentOrders:false,onlyWorkReview:false,onlyWorkPending:false,
  orderExclusions:{},...Object.fromEntries(ORDER_FILTERS.map(f=>[f.key,[]]))
 };
}
export function materialFilters(){
 return state.materialFilters&&state.materialFilterAccount===(state.data?.profile?.email||'')
  ?state.materialFilters:resetMaterialFilters();
}

function matchesMaterialStatus(material,status){
 if(status==='archive')return material.archived;
 if(material.archived)return false;
 if(status==='all')return true;
 if(status==='cancelled')return material.cancelled;
 return !material.cancelled&&(status==='open'&&material.material_status==='missing'||
  status==='complete'&&material.material_status==='arrived');
}
export function filteredMaterialRegister(selection=materialFilters(),{orders=[],materials=[]}=state.data){
 const byId=new Map(orders.map(order=>[order.id,order]));
 const matches=orderResultSearch(selection.query);
 const rows=materials.filter(material=>matchesMaterialStatus(material,selection.status)&&
  matches(byId.get(material.order_id)?.fields,[material.description,material.arrived,material.component_key]));
 const legacy=selection.status==='archive'
  ?orders.filter(order=>order.material_legacy&&matches(order.fields,[JSON.stringify(order.material_legacy)])):[];
 const ids=new Set([...rows.map(material=>material.order_id),...legacy.map(order=>order.id)]);
 const candidates=Array.from(ids,id=>byId.get(id)||{id,fields:{}});
 // Search already matched individual requests. As in Ordini, matching cancelled orders are visible while searching.
 const allowed=new Set(filteredOrders({
  ...selection,query:'',includeCancelled:selection.includeCancelled||Boolean(selection.query.trim())
 },candidates,{sort:false}).map(order=>order.id));
 const visibleRows=rows.filter(material=>allowed.has(material.order_id));
 visibleRows.sort((a,b)=>compareNatural(String(byId.get(b.order_id)?.fields.ORDINE||''),String(byId.get(a.order_id)?.fields.ORDINE||''))||
  String(a.created_at).localeCompare(String(b.created_at)));
 return {byId,rows:visibleRows,legacy:legacy.filter(order=>allowed.has(order.id))};
}
