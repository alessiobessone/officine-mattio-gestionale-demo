/** Responsabilità del modulo: Supporto applicativo: communications state.
 * API principali: mergeOrderCommunications, refreshCommunications.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {state,rpc} from './data.js';
export function mergeOrderCommunications(data,orderId,target=state.data){
 if(!target)return;
 for(const key of ['mails','tasks'])if(Array.isArray(data?.[key]))target[key]=[...(target[key]||[]).filter(r=>r.order_id!==orderId),...data[key].map(r=>({...r,order_id:r.order_id||orderId}))];
 target.mails?.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
}
let owner='',pending;
export async function refreshCommunications(){
 const account=state.data?.profile.email;if(pending&&owner===account)return pending;
 owner=account;const task=(async()=>{const data=await rpc('communications_list');if(state.data?.profile.email===account){for(const key of ['mails','tasks'])if(Array.isArray(data?.[key]))state.data[key]=data[key];}return data;})();pending=task;
 try{return await task;}finally{if(pending===task)pending=null;}
}
