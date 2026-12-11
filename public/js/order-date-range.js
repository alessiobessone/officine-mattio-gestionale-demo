/** Responsabilità: intervallo inclusivo sulla data ordine, senza ampliare il periodo caricato. */
import {orderDateIso} from './order-load-model.js';
export const normalizedOrderDate=value=>orderDateIso(value)||'';
export function orderMatchesDateRange(fields,selection={}){
 const from=normalizedOrderDate(selection.orderDateFrom),to=normalizedOrderDate(selection.orderDateTo);
 if(!from&&!to)return true;
 const date=orderDateIso(fields?.DATA);
 return !!date&&(!from||date>=from)&&(!to||date<=to);
}
