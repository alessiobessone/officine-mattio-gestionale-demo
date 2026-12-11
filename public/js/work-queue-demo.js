/** Scalette DEMO automatiche, private a GOD; proiezione numeri/note per gli ordini visibili. */
import {workQueuePhase,queueOperatorField} from './work-queue-model.js';
import {roleAllows} from './role-policy.js';
const stores=new WeakMap();
const store=data=>{if(!stores.has(data))stores.set(data,{entries:[],events:[],seen:{}});return stores.get(data);};
const visible=(order,actor)=>actor.role==='god'||roleAllows(actor,'view:orders')&&(!['officina','imballaggio'].includes(actor.role)||workQueuePhase(order.fields)===actor.role)&&(actor.role!=='agenti'||order.fields.AGENTE===actor.agent);
export async function demoQueueSave(){throw Error('Aggiorna il gestionale: la scaletta ora si popola automaticamente');}
export function demoWorkQueue(action,p,data,actor){
 const s=store(data),department=p.department||'officina',admin=actor.role==='god',event=(id,dept,kind)=>s.events.push({id:s.events.length+1,order_id:id,department:dept,event:kind,created_at:new Date().toISOString()});
 for(const e of [...s.entries])if(workQueuePhase(data.orders.find(o=>o.id===e.id)?.fields)!==e.department){s.entries.splice(s.entries.indexOf(e),1);event(e.id,e.department,'uscita');}
 for(const o of data.orders){const dept=workQueuePhase(o.fields);if(dept&&!s.entries.some(e=>e.id===o.id)){s.entries.push({id:o.id,department:dept,note:'',rank:Date.now()*1000+s.events.length,status:'waiting'});event(o.id,dept,'inserimento');}}
 const rows=dept=>s.entries.filter(e=>e.department===dept).sort((a,b)=>a.rank-b.rank).map(e=>{const o=data.orders.find(o=>o.id===e.id);return{...e,number:o.fields.ORDINE,client:o.fields.CLIENTE,frame:o.fields.TELAIO,delivery:o.fields.DELIVERY,missing:o.fields.MANCA,assembly_status:o.fields.S,summary:o.fields['ATTENZIONE - NOTA SINTETICA'],assigned:o.fields[queueOperatorField(dept)],version:o.version};});
 if(action==='work_queue_orders_get'){const result={};for(const dept of ['officina','imballaggio'])for(const [i,e]of rows(dept).entries())if(visible(data.orders.find(o=>o.id===e.id),actor))result[e.id]={department:dept,position:i+1,note:e.note};return result;}
 if(!admin)throw Error('Scalette riservate a GOD');if(!['officina','imballaggio'].includes(department))throw Error('Scaletta non accessibile');
 const events=s.events.filter(e=>e.department===department),revision=events.at(-1)?.id||0;
 if(action==='work_queue_badge_get')return{unread:s.events.filter(e=>e.id>(s.seen[actor.email+e.department]||0)).length};
 if(action==='work_queue_list'||action==='work_queue_seen'){if(action==='work_queue_seen')s.seen[actor.email+department]=Math.min(p.revision||0,revision);return structuredClone({department,departments:['officina','imballaggio'],revision,entries:rows(department),events:events.slice(-40).reverse().map(e=>({...e,number:data.orders.find(o=>o.id===e.order_id)?.fields.ORDINE}))});}
 if(actor.read_only)throw Error('Accesso in sola lettura');if(action!=='work_queue_move')throw Error('Usa la gestione operatori nell’ordine');if(revision!==p.revision)throw Error('Scaletta cambiata: aggiorna prima di riprovare');
 const e=s.entries.find(e=>e.id===p.id),o=data.orders.find(o=>o.id===p.id);if(!e||e.department!==department)throw Error('Ordine non disponibile per questa scaletta');
 const others=rows(department).filter(e=>e.id!==p.id),index=p.position==='first'?0:p.position==='before'?others.findIndex(e=>e.id===p.before_id):others.length;if(index<0)throw Error('Posizione non più disponibile');
 const ordered=others.map(e=>s.entries.find(x=>x.id===e.id));ordered.splice(index,0,e);ordered.forEach((e,i)=>e.rank=(i+1)*1000);
 let changed=false;if(p.note!==undefined&&p.note!==e.note){if(p.note.length>2000)throw Error('Nota troppo lunga');e.note=p.note;if(p.note.trim()){const notes=JSON.parse(o.fields['ANNOTAZIONI ORDINE']||'[]');notes.push({id:crypto.randomUUID(),text:'Nota reparto '+(department==='officina'?'MONTAGGIO':'IMBALLAGGIO')+': '+p.note,highlight:true,created_at:new Date().toISOString(),created_email:actor.email});o.fields['ANNOTAZIONI ORDINE']=JSON.stringify(notes);o.version++;changed=true;}}
 event(e.id,department,'priorità');return{ok:true,id:p.id,...(changed?{order_state:{order:structuredClone(o),materials:data.materials?.filter(x=>x.order_id===o.id)||[],todos:data.todos?.filter(x=>x.order_id===o.id)||[],documents:data.documents?.filter(x=>x.order_id===o.id)||[],tasks:[],catalogs:data.catalogs}}:{})};
}
