/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-filter-panel.
 * API principali: releaseOrderFilterPanel, resetOrderFilterPanel, filterPanelCollapsed, bindOrderFilterPanel.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiText} from './i18n.js';
import {state} from './data.js';
let releaseListeners=()=>{};
export const releaseOrderFilterPanel=()=>releaseListeners();
const cache=new Map(),pins=new Map(),key=account=>'om-order-filter-panel:'+String(account||'anonymous');
export const resetOrderFilterPanel=()=>{releaseListeners();cache.clear();pins.clear();};
export function filterPanelCollapsed(account,storage){const id=key(account);if(!cache.has(id)){let pinned=false;try{pinned=storage?.getItem(id+':pinned')==='yes';}catch{}pins.set(id,pinned);cache.set(id,!pinned);}return cache.get(id);}
export function bindOrderFilterPanel(root){
 releaseListeners();
 const otherButton=root?.querySelector('[data-toggle-other-filters]'),otherPanel=root?.querySelector('#order-other-filters');if(otherButton&&otherPanel)otherButton.onclick=()=>{state.otherFiltersOpen=!state.otherFiltersOpen;otherPanel.hidden=!state.otherFiltersOpen;otherButton.setAttribute('aria-expanded',String(state.otherFiltersOpen));};
 const button=root?.querySelector('[data-toggle-order-filters]');if(!button){root?.classList?.remove('order-filters-collapsed');return;}
 const account=state.data?.profile?.email,id=key(account);let storage;try{storage=globalThis.localStorage;}catch{}
 let pin=root.querySelector('[data-pin-order-filters]');if(!pin){pin=document.createElement('button');pin.type='button';pin.dataset.pinOrderFilters='';pin.dataset.hint='Fissa i filtri aperti. La preferenza viene ricordata per questo account su questo dispositivo.';button.after(pin);}
 const apply=value=>{root.classList.toggle('order-filters-collapsed',value);button.setAttribute('aria-expanded',String(!value));setUiText(button,value?'▾ MOSTRA FILTRI':'▴ NASCONDI FILTRI');button.disabled=pins.get(id)===true;pin.hidden=value;pin.setAttribute('aria-pressed',String(pins.get(id)===true));setUiText(pin,pins.get(id)?'📌 Filtri fissati':'📌 Fissa filtri');const hint=root.querySelector('[data-collapsed-filters-note]');if(hint)hint.hidden=!value;};
 const dismiss=()=>{if(!root.isConnected||cache.get(id)||pins.get(id))return;cache.set(id,true);apply(true);};
 const inside=target=>target?.closest?.('#order-other-filters,#order-views-tools,#order-filter-shortcuts,#order-filter-values,.order-filter-layout,.order-search-tools,[data-pin-order-filters],[data-toggle-order-filters],dialog[open]');
 const click=e=>{if(!inside(e.target))dismiss();};
 const scroll=e=>{if(root.contains(document.activeElement)&&document.activeElement.matches('[data-order-date-range]'))return;if(e.target?.closest?.('#order-filter-values,#order-other-filters,#order-views-tools,dialog[open]'))return;dismiss();};
 document.addEventListener('click',click);document.addEventListener('scroll',scroll,{capture:true,passive:true});
 releaseListeners=()=>{document.removeEventListener('click',click);document.removeEventListener('scroll',scroll,true);releaseListeners=()=>{};};
 apply(filterPanelCollapsed(account,storage));button.onclick=()=>{if(pins.get(id))return;const value=!cache.get(id);cache.set(id,value);apply(value);};pin.onclick=()=>{const value=!pins.get(id);pins.set(id,value);try{storage?.setItem(id+':pinned',value?'yes':'no');}catch{}cache.set(id,false);apply(false);};
}
