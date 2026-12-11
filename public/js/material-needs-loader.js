/** Carica l'interfaccia statistiche al suo ingresso, mantenendo leggero l'avvio ordini. */
import {state} from './data.js';
import {localizedHtml} from './i18n.js';
import {loadModule} from './network-request.js';
import {showError} from './ui.js';
let implementation=null,flight=null;
export const resetMaterialNeedsControls=()=>implementation?.resetMaterialNeedsControls();
export const materialNeedsView=orders=>implementation?implementation.materialNeedsView(orders):localizedHtml`<section class="panel"><h1>STATISTICHE COMPONENTI</h1><p role="status">Caricamento statistiche componenti…</p></section>`;
export function bindMaterialNeeds(root,render,getOrders){
 if(state.page!=='material-needs'||!root)return;
 if(implementation)return implementation.bindMaterialNeeds(root,render,getOrders);
 if(!flight)flight=loadModule(()=>import('./material-needs.js')).then(module=>{implementation=module;if(state.page==='material-needs')render();}).catch(showError).finally(()=>flight=null);
}
