/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-question-conversations.
 * API principali: componentConversationLinks, bindComponentQuestionConversations.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml,uiMarkup} from './i18n.js';
import {state,rpc} from './data.js';
import {esc} from './domain.js';
import {materialLabel} from './material-management.js';
import {componentConversationDialog} from './agent-threads.js';
export function componentConversationLinks(links,key,threadRows){
 const ids=[...new Set(links.filter(l=>l.component_key===key).map(l=>l.thread_id))];
 return ids.map(id=>{const t=threadRows.find(t=>t.id===id);if(!t)return '';const unread=Number(t.unread_count||0),n=Number(t.message_count||1);return localizedHtml`<button type="button" class="component-conversation-link ${unread?'has-unread':''}" data-component-thread="${esc(id)}" data-component-key-link="${esc(key)}" title="${esc(t.title||'Conversazione sul componente')}">✉ Messaggi e risposte · ${n}${unread?localizedHtml` <b>${unread} da leggere</b>`:''}</button>`;}).join('');
}
export function bindComponentQuestionConversations(root,order,options={}){
 const boxes=[...root?.querySelectorAll('[data-component-conversations]')||[]];if(!order?.id||!boxes.length||!Object.keys(order.component_questions||{}).length&&!Object.keys(order.fields||{}).some(k=>k.startsWith('DOMANDA AGENTE ')&&order.fields[k]))return;
 const controller=new AbortController(),signal=controller.signal;let links=[],loading=false;
 const draw=()=>{if(!root.isConnected)return;for(const box of boxes){const html=componentConversationLinks(links,box.dataset.componentConversations,state.data.agent_threads||[]);if(box.innerHTML!==html)box.innerHTML=html;}};
 const load=async()=>{if(loading)return;loading=true;try{links=await rpc('component_question_conversations',{order_id:order.id});if(!Array.isArray(links))links=[];draw();}catch{if(root.isConnected)for(const box of boxes)if(order.component_questions?.[box.dataset.componentConversations])box.innerHTML=uiMarkup('<button type="button" data-component-conversation-retry>↻ Carica messaggi e risposte</button>');}finally{loading=false;}};
 root.addEventListener('click',event=>{const button=event.target.closest('[data-component-thread],[data-component-conversation-retry]');if(!button)return;event.preventDefault();if(button.hasAttribute('data-component-conversation-retry')){void load();return;}componentConversationDialog(button.dataset.componentThread,materialLabel(button.dataset.componentKeyLink,order.fields),options);},{signal});
 document.addEventListener('om-communications-changed',draw,{signal});
 const dispose=()=>controller.abort();root.closest('dialog')?.addEventListener('close',dispose,{once:true,signal});document.addEventListener('om-before-dialog-render',event=>{if(!event.detail?.dialog||event.detail.dialog===root.closest('dialog'))dispose();},{signal});void load();
}
