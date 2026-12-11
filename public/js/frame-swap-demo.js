/** Simulazione isolata in memoria dello scambio telai; caricata solo dal relativo comando DEMO. */
import {labOrderMatches} from './virtual-lab-order-match.js';
const clone=v=>structuredClone(v),now=()=>new Date().toISOString();
export async function demoFrameSwap(action,p,data,frameSwaps,demoRpc){
  if(data.profile.role!=='god'||data.profile.read_only)throw Error('Scambio telai riservato a GOD');
  if(action==='frame_swap_list')return{swaps:[...frameSwaps.values()].filter(t=>t.applied_at).reverse().map(clone)};
  if(action==='frame_swap_preview'){
   if(p.orders?.length!==2||p.orders[0].id===p.orders[1].id)throw Error('Scegli due ordini diversi');
   const pair=p.orders.map(x=>data.orders.find(o=>o.id===x.id));
   for(let i=0;i<2;i++){const o=pair[i],x=p.orders[i];if(!o||o.version!==x.version||o.virtual_lab?.read_id!==x.read_id||o.virtual_lab?.status!=='ok'||String(o.fields.TELAIO).trim()!==x.frame||!labOrderMatches(o.virtual_lab.remote_order,o.fields.ORDINE,o.fields.TELAIO,o.virtual_lab.frame))throw Error('Ordine o lettura cambiati');}
   const rows=pair.map((o,i)=>{const other=pair[1-i],target=data.virtual_lab_mapping.values[other.virtual_lab.stage];if(!target)throw Error('Corrispondenza non impostata');return{id:o.id,number:o.fields.ORDINE,version:o.version,frame_before:o.fields.TELAIO,frame_after:other.fields.TELAIO,stage_after:other.virtual_lab.stage,before:{fields:clone(o.fields)},after:{fields:{...o.fields,TELAIO:other.fields.TELAIO,'STATO TELAIO':target}},external:Object.fromEntries(['DATA','AGENTE','CLIENTE','TIPO','ORDINE','TELAIO'].map(k=>[k,k==='TELAIO'?other.fields.TELAIO:o.fields[k]||'']))};});
   const ticket={id:crypto.randomUUID(),created_at:now(),expires_at:new Date(Date.now()+600000).toISOString(),rows,confirmations:{}};frameSwaps.set(ticket.id,ticket);return clone(ticket);
  }
  const ticket=frameSwaps.get(p.id);if(!ticket)throw Error('Scambio non trovato');
  if(action==='frame_swap_get')return clone(ticket);
  if(action==='frame_swap_apply'){
   if(ticket.applied_at)return clone(ticket);if(!p.confirm)throw Error('Conferma richiesta');
   if(ticket.rows.some(r=>data.orders.find(o=>o.id===r.id)?.version!==r.version))throw Error('Ordine cambiato');
   for(const r of ticket.rows){await demoRpc('save_order',{id:r.id,version:r.version,fields:{TELAIO:r.frame_after,'STATO TELAIO':r.after.fields['STATO TELAIO']}});const o=data.orders.find(o=>o.id===r.id);delete o.virtual_lab;r.after={fields:clone(o.fields)};}
   ticket.applied_at=now();return clone(ticket);
  }
  if(action==='frame_swap_confirm'){if(!ticket.applied_at||!p.confirm||!['kreta','mexal','virtual_lab','paper'].includes(p.system))throw Error('Conferma non valida');ticket.confirmations[p.system]||={email:data.profile.email,at:now()};return clone(ticket);}
}
