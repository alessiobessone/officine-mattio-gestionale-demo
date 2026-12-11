/** One background cycle per account, serial reads and bounded backoff after failure. */
export function createBackgroundRefresh({account,active,tasks,now=Date.now}){
 let running=false,next=0,failures=0,actor='';
 return async()=>{const current=account();if(current!==actor){actor=current;next=0;failures=0;}if(running||!current||!active()||now()<next)return;
 running=true;let failed=false;try{for(const task of tasks){if(account()!==current||!active())break;try{await task();}catch{failed=true;}}}finally{running=false;if(account()===current){failures=failed?Math.min(failures+1,3):0;next=now()+(failed?15000*2**failures:10000);}}};
}
