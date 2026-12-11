/** Responsabilità del modulo: Supporto applicativo: retire offline.
 * API principali: retireOfflineWorker.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Retire the TEST experiment without touching local draft data or reloading open editors.
export async function retireOfflineWorker(environment,{navigator=globalThis.navigator,caches=globalThis.caches,origin=globalThis.location?.origin}={}){
 if(environment!=='test'||!navigator?.serviceWorker||!origin)return;
 for(const registration of await navigator.serviceWorker.getRegistrations()){
  const workers=[registration.active,registration.waiting,registration.installing].filter(Boolean);
  if(workers.some(worker=>{const url=new URL(worker.scriptURL);return url.origin===origin&&url.pathname==='/offline-worker.js';}))await registration.unregister();
 }
 if(caches)for(const key of await caches.keys())if(key.startsWith('om-offline-shell-'))await caches.delete(key);
}
