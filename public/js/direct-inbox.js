/** Badge e accesso alle comunicazioni dirette; finestre caricate soltanto all’apertura. */
import {state,rpc} from './data.js';
import {canDirectMessage} from './direct-message-model.js';
import {localizedHtml,setUiText,uiText} from './i18n.js';
import {loadModule} from './network-request.js';
import {showError} from './ui.js';
let loading=false,account='',unread=0;
const actor=()=>state.data?.profile?.email||'';
export function directInboxButton(){return !canDirectMessage(state.data?.profile)?'':localizedHtml`<button type="button" data-direct-inbox>Comunicazioni dirette <span data-direct-unread></span></button>`;}
function badge(){for(const el of document.querySelectorAll('[data-direct-unread]'))setUiText(el,unread?uiText(['· ',' da leggere'],unread):'');}
export async function refreshDirectInbox(){const email=actor();if(!email||!canDirectMessage(state.data?.profile))return;if(account!==email){account=email;unread=0;}if(loading)return;loading=true;try{const r=await rpc('direct_inbox_list',{summary:true});if(actor()!==email)return;unread=r.unread||0;badge();}finally{loading=false;}}

export function updateDirectBadge(value){unread=value||0;badge();}
export async function openDirectInbox(){const m=await loadModule(()=>import('./direct-inbox-dialog.js'));return m.openDirectInbox();}
export async function composeDirectMessage(...args){const m=await loadModule(()=>import('./direct-inbox-dialog.js'));return m.composeDirectMessage(...args);}
if(typeof document!=='undefined'){document.addEventListener('click',e=>{if(e.target.closest?.('[data-direct-inbox]'))void openDirectInbox().catch(showError);});document.addEventListener('om-dialog-rendered',badge);}
