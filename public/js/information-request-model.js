/** Richieste informazioni aperte: regola comune ad avviso e filtro, sui soli thread autorizzati. */
export function informationRequestCounts(threads=[]){const counts=new Map();for(const t of threads)if(t.information_request===true&&t.status!=='done')counts.set(t.order_id,(counts.get(t.order_id)||0)+1);return counts;}
