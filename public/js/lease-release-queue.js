/** Idempotent token-scoped release outbox; persisted until acknowledgement or lease expiry. */
export function createLeaseReleaseQueue({send,account,storage,now=Date.now,key='om-lease-release-v1',active=()=>false}){
 let rows=[];try{rows=JSON.parse(storage?.getItem(key)||'[]');rows=Array.isArray(rows)?rows.filter(row=>row&&typeof row.account==='string'&&typeof row.id==='string'&&typeof row.token==='string'&&Number.isFinite(row.at)):[];}catch{}
 let flight;
 const persist=()=>{try{storage?.setItem(key,JSON.stringify(rows));}catch{}};
 const enqueue=(actor,id,token)=>{if(!rows.some(x=>x.account===actor&&x.id===id&&x.token===token))rows.push({account:actor,id,token,at:now()});persist();};
 const flush=()=>{if(flight)return flight;flight=(async()=>{for(const row of [...rows]){if(row.account!==account()||active(row.id,row.token))continue;if(now()-row.at<180000){try{await send(row.id,row.token);}catch{continue;}}rows=rows.filter(x=>x!==row);persist();}})().finally(()=>{flight=null;});return flight;};
 return {enqueue,flush,pending:()=>rows.length};
}
