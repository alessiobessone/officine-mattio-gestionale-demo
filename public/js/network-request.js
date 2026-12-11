/** Responsabilità del modulo: Scadenze su connessione e corpo risposta; nessun retry automatico delle mutazioni.
 * API principali: networkTimeoutFor, withNetworkDeadline, createNetworkFetch, networkFetch, loadModule.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Deadlines cover connection AND response bodies. They never retry a request.
export function networkTimeoutFor(input){const url=String(input?.url||input);
 if(/\/rest\/v1\/rpc\/[^/?]+_bulk(?:[/?]|$)/.test(url))return 70000;
 if(/\/rest\/v1\/rpc\/[^/?]+_read(?:[/?]|$)/.test(url))return 35000;
 if(url.includes('/storage/v1/'))return 90000;
 if(url.includes('/api/'))return 70000;
 return 25000;
}
export async function withNetworkDeadline(task,{ms=25000,signal}={}){
 const controller=new AbortController();let timer,onAbort;
 const timeout=Object.assign(Error('Connessione interrotta per timeout. Puoi riprovare la lettura; per una modifica verifica prima l’esito.'),{name:'TimeoutError',code:'NETWORK_TIMEOUT'});
 const interrupted=new Promise((_,reject)=>{
  onAbort=()=>{const reason=signal.reason||Object.assign(Error('Richiesta interrotta.'),{name:'AbortError'});controller.abort(reason);reject(reason);};
  if(signal?.aborted){onAbort();return;}
  signal?.addEventListener('abort',onAbort,{once:true});
  timer=setTimeout(()=>{controller.abort(timeout);reject(timeout);},ms);
 });
 try{return await Promise.race([interrupted,Promise.resolve().then(()=>{if(controller.signal.aborted)throw controller.signal.reason;return task(controller.signal);})]);}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',onAbort);}
}
export function createNetworkFetch({fetchImpl=(...args)=>globalThis.fetch(...args),timeoutFor=networkTimeoutFor}={}){
 return (input,init={})=>withNetworkDeadline(async signal=>{
  let bootstrap=false,release=false;try{bootstrap=typeof init.body==='string'&&JSON.parse(init.body).p_action==='bootstrap';release=typeof init.body==='string'&&JSON.parse(init.body).p_action==='order_edit_release';}catch{}
  const response=await fetchImpl(input,{...init,...(release?{keepalive:true}:{}),signal});
  // Buffer once so a response that stalls after its headers also reaches the deadline.
  const report=detail=>{if(bootstrap&&typeof document!=='undefined'&&!signal.aborted)document.dispatchEvent(new CustomEvent('om-load-progress',{detail}));};
  let bytes;
  if(bootstrap&&response.body?.getReader){const reader=response.body.getReader(),chunks=[];let received=0;const total=response.headers.get('content-encoding')?0:Number(response.headers.get('content-length'))||0;report({received,total});const cancel=()=>{void reader.cancel(signal.reason).catch(()=>{});};signal.addEventListener('abort',cancel,{once:true});try{while(true){const {done,value}=await reader.read();if(signal.aborted)throw signal.reason;if(done)break;chunks.push(value);received+=value.byteLength;report({received,total});}bytes=new Uint8Array(received);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}report({phase:'ready'});}finally{signal.removeEventListener('abort',cancel);reader.releaseLock();}}
  else bytes=await response.arrayBuffer();
  if(response.status===0)return response;
  const result=new Response([204,205,304].includes(response.status)||init.method==='HEAD'?null:bytes,{status:response.status,statusText:response.statusText,headers:response.headers});
  Object.defineProperties(result,{url:{value:response.url},redirected:{value:response.redirected},type:{value:response.type}});
  return result;
 },{ms:timeoutFor(input),signal:init.signal||input?.signal});
}
export const networkFetch=createNetworkFetch();

export const loadModule=loader=>withNetworkDeadline(loader);
