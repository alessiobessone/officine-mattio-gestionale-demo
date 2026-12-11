/** Sezione Virtual Lab: lettore e confronto ZIP caricati solo quando richiesti. */
import {localizedHtml,uiMarkup} from './i18n.js';
import {loadModule} from './network-request.js';
import {state} from './data.js';
import {toast} from './ui.js';
let readModule,fileModule,readLoading,fileLoading,filesOpen=false;
export const virtualLabSyncView=()=>readModule?.labMappingOpen()?readModule.labReadView():(readModule?readModule.labReadView():localizedHtml`<section class="panel"><h1>LEGGI DA VIRTUAL LAB</h1><p>Caricamento…</p><button type="button" data-vlr-load>Riprova</button></section>`)+localizedHtml`<details class="panel" data-vlr-files ${filesOpen?'open':''}><summary>Confronto da file ZIP / CSV</summary>${fileModule?fileModule.virtualLabFileSyncView():uiMarkup('<p>Caricamento…</p>')}</details>`;
export function bindVirtualLabSync(root,render,openOrder){
 const actor=state.data?.profile?.email,again=()=>{if(state.page==='virtual-lab-sync'&&state.data?.profile?.email===actor)render();};
 if(readModule)readModule.bindLabRead(root,render);else{const load=()=>{readLoading||=loadModule(()=>import('./virtual-lab-read.js')).then(m=>{readModule=m;again();}).catch(()=>toast('Caricamento non riuscito. Riprova.')).finally(()=>{readLoading=null;});};root.querySelector('[data-vlr-load]')?.addEventListener('click',load);if(state.page==='virtual-lab-sync')load();}
 const details=root.querySelector('[data-vlr-files]');if(fileModule)fileModule.bindVirtualLabFileSync(root,render,openOrder);
 if(details)details.ontoggle=()=>{filesOpen=details.open;if(filesOpen&&!fileModule&&!fileLoading)fileLoading=loadModule(()=>import('./virtual-lab-file-sync.js')).then(m=>{fileModule=m;again();}).catch(()=>toast('Caricamento non riuscito. Riprova.')).finally(()=>{fileLoading=null;});};
}
