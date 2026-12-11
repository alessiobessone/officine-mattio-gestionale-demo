/** Responsabilità del modulo: Anagrafica clienti e collegamenti; modulo client-save.
 * API principali: clientMatchesSave, clientSaveNeedsVerification, saveClientVerified.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {semanticFieldKey} from './catalog-identity.js';
// A lost response does not prove that the write failed. Verify once, never replay it.
const text=value=>String(value??'').trim();
export function clientMatchesSave(row,payload,canonical=id=>id){
 if(!row||!row.id)return false;
 if(payload.id?row.id!==payload.id:text(row.name)!==text(payload.name))return false;
 if(text(canonical(row.agent_id||''))!==text(canonical(payload.agent_id||'')))return false;
 const instructions=rows=>JSON.stringify(rows.map(row=>({type:semanticFieldKey('TIPO',row.type),note:text(row.note)})).sort((a,b)=>a.type.localeCompare(b.type)));
 if(Object.hasOwn(payload,'instructions')&&instructions(row.instructions||[])!==instructions(payload.instructions))return false;
 return Object.entries(payload.details||{}).every(([key,value])=>text(row.details?.[key])===text(value));
}
export function clientSaveNeedsVerification(error){
 return error?.name==='AbortError'||/timeout|timed?\s*out|abort|fetch|network|connessione|connection|failed to|load failed|scheda cliente modificata|cliente già presente/i.test(error?.message||'');
}
export async function saveClientVerified(payload,{save,read,canonical}){
 try{return {...await save(payload),verified:false};}
 catch(error){
  if(!clientSaveNeedsVerification(error))throw error;
  let latest,readFailed=false;
  try{
   const rows=await read();if(!Array.isArray(rows))throw Error('Risposta clienti non valida');
   latest=rows.find(row=>payload.id?row.id===payload.id:text(row.name)===text(payload.name));
   if(clientMatchesSave(latest,payload,canonical))return {id:latest.id,name:latest.name,version:latest.version,client:latest,verified:true};
  }catch{readFailed=true;}
  const conflict=latest&&Number(latest.version)!==Number(payload.version||0);
  const failure=Error(readFailed?'Non è stato possibile verificare il salvataggio. Le modifiche sono conservate qui: verifica la scheda prima di riprovare.':conflict?'La scheda cliente è cambiata nel frattempo e non coincide con i dati da salvare. Le tue modifiche restano nella finestra: ricarica la scheda solo se vuoi scartarle.':'Il salvataggio non risulta confermato. Le modifiche restano nella finestra: controlla la scheda prima di riprovare.');
  failure.latestClient=latest;failure.cause=error;throw failure;
 }
}
