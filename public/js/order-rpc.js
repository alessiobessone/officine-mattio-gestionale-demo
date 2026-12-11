/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-rpc.
 * API principali: orderRpcName.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Longer transactions are restricted to explicit bulk preview/apply operations.
const bulkActions=new Set(['catalog_preview','catalog_apply','bulk_order_preview','bulk_order_apply']);
export function orderRpcName(environment,action){
 const base=environment==='test'?'om_test_action':'om_action';
 return action==='bootstrap'?base+'_read':bulkActions.has(action)?base+'_bulk':base;
}
