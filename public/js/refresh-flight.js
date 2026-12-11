/** Responsabilità del modulo: Unifica solo letture contemporanee con la stessa chiave account/ambito; rilascia le risposte al termine.
 * API principali: createRefreshFlight.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
/** Coalesce concurrent reads by account/scope key; retain neither completed responses nor failed requests. */
export function createRefreshFlight(){
 const active=new Map();
 return(key,load)=>{
  if(active.has(key))return active.get(key);
  // Install the promise before load runs so interleaved A/B/A scopes share their own request.
  const promise=Promise.resolve().then(load).finally(()=>{if(active.get(key)===promise)active.delete(key);});
  active.set(key,promise);return promise;
 };
}
