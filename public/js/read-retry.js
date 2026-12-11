/** Bounded retries for explicitly side-effect-free reads; never replay a write or lease acquisition. */
const safe=new Set(['bootstrap','profile','analytics_client_nationalities','catalog_data','order_visibility_get','order_snapshot','agent_thread_list','agent_thread_get','order_communications','direct_inbox_list','direct_recipient_list','task_comm_list','todo_unread_list','order_work_todo_list','history','operation_status','component_question_conversations']);
export const transientReadError=e=>!['42501','23505','23514','22023'].includes(e?.code)&&![401,403].includes(Number(e?.status))&&(e?.code==='57014'||[502,503,504].includes(Number(e?.status))||/timeout|timed out|network|failed to fetch|load failed|connessione/i.test(e?.message||''));
export async function retryRead(action,send,{valid=()=>true,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 try{return await send();}catch(error){if(!safe.has(action)||!transientReadError(error)||!valid())throw error;await sleep(500);if(!valid())throw error;return send();}
}
