/** Responsabilità del modulo: Snapshot minimo e immutabile dei risultati statistici autorizzati.
 * API principali: componentStatsReport. Non legge dati aggiuntivi né modifica i filtri.
 */
const text=value=>String(value??'');
const qty=value=>Number.isFinite(Number(value))?Number(value):0;
export function componentStatsTotals(rows=[]){
 const totals=rows.reduce((t,r)=>({missing:t.missing+qty(r.missing),present:t.present+qty(r.present),procure:t.procure+qty(r.procure)}),{missing:0,present:0,procure:0});
 return {...totals,toSource:totals.missing+totals.procure};
}
export function componentStatsReport(rows,{filters=[],scopeOrders=0,now=new Date()}={}){
 const items=rows.map((r,index)=>({index:index+1,label:text(r.label),model:text(r.model),wheel:text(r.wheel),group:text(r.group),missing:qty(r.missing),present:qty(r.present),procure:qty(r.procure),orders:r.orders.map(o=>({wheel:text(o.wheel),wheelNote:text(o.wheelNote),wheelStatus:text(o.wheelStatus),orderId:text(o.orderId),number:text(o.number),orderType:text(o.orderType)||'Non indicato',quantity:qty(o.quantity),agent:text(o.agent),frameStatus:text(o.frameStatus),bucket:text(o.bucket),note:text(o.note)}))}));
 return{generatedAt:now.toISOString(),filters:filters.map(text),scopeOrders,orderCount:new Set(items.flatMap(r=>r.orders.map(o=>o.orderId))).size,rows:items,totals:componentStatsTotals(items)};
}
