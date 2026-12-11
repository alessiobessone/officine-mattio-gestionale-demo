/** Modifiche massive DEMO differite: anteprima isolata, versioni e ricevuta ripetibile. */
const clone=value=>structuredClone(value);
export async function demoBulkOrders(action,p,data,actor,bulkPreviews,save){
 if(action==='bulk_order_preview'){
  if(actor.role!=='god'||actor.read_only)throw Error('Modifica massiva riservata a GOD');
  if(!p.orders?.length||new Set(p.orders.map(r=>r.id)).size!==p.orders.length)throw Error('Selezione ordini non valida');
  for(const item of p.orders){const order=data.orders.find(o=>o.id===item.id);if(!order||order.version!==item.version)throw Error('Ordine modificato: ricalcola l’anteprima');}
  const sandbox=clone(data),rows=[],pending=[];
  for(const item of p.orders){
   const order=sandbox.orders.find(o=>o.id===item.id);
   const before=bulkState(order,sandbox);pending.push(save({...clone(p.changes),id:item.id,version:item.version},sandbox));
   const after=bulkState(order,sandbox);rows.push({id:item.id,number:order.fields.ORDINE,client:order.fields.CLIENTE,changed:JSON.stringify(before)!==JSON.stringify(after),before,after});
  }
  await Promise.all(pending);
  const ticket={id:crypto.randomUUID(),expires_at:new Date(Date.now()+600000).toISOString(),rows,orders:clone(p.orders),changes:clone(p.changes)};
  bulkPreviews.set(ticket.id,ticket);return clone({id:ticket.id,expires_at:ticket.expires_at,rows});
 }
 if(action==='bulk_order_apply'){
  if(actor.role!=='god'||actor.read_only)throw Error('Modifica massiva riservata a GOD');
  const preview=bulkPreviews.get(p.id);if(!preview)throw Error('Anteprima scaduta');if(preview.result)return clone(preview.result);
  if(Date.parse(preview.expires_at)<Date.now())throw Error('Anteprima scaduta');
  for(const item of preview.orders){const order=data.orders.find(o=>o.id===item.id);if(!order||order.version!==item.version)throw Error('Ordine modificato: ricalcola l’anteprima');}
  const before=clone(data),changed=preview.rows.filter(r=>r.changed);
  try{for(const r of changed)await save({...clone(preview.changes),id:r.id,version:data.orders.find(o=>o.id===r.id).version});}
  catch(error){Object.assign(data,before);throw error;}
  return clone(preview.result={id:p.id,updated:changed.length,order_ids:changed.map(r=>r.id)});
 }
}
function bulkState(order,source){return clone({fields:order.fields,materials:source.materials.filter(m=>m.order_id===order.id),group_present:order.group_present||{},substitutions:order.component_substitutions||{}});}
