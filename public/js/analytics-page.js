/** Responsabilità del modulo: Analisi: proiezioni e grafici dei dati autorizzati; modulo analytics-page.
 * API principali: analyticsHtml, bindAnalytics.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {getLanguage,localizedHtml} from './i18n.js';
import {state,canMoney,refresh,rpc} from './data.js';
import {esc} from './domain.js';
import {run} from './ui.js';
let listening=false;
const deliveries=new WeakMap();
function sendAnalytics(frame){
 const data=state.data,account=JSON.stringify(data?.profile);
 if(!frame||!data)return;
 const current=deliveries.get(frame);if(current?.data===data)return current.promise;
 const entry={data,promise:null};
 entry.promise=(async()=>{
  try{
   const {analyticsDataset}=await import('./analytics-dataset.js');
   // Only this authorized analytics view loads the metadata; no additional bootstrap work.
   const ids=data.orders.map(order=>order.id),nationalities={};
   for(let offset=0;offset<ids.length;offset+=5000)Object.assign(nationalities,await rpc('analytics_client_nationalities',{order_ids:ids.slice(offset,offset+5000)}));
   if(frame!==document.querySelector('#analytics-frame')||state.data!==data||JSON.stringify(state.data?.profile)!==account)return;
   frame.contentWindow?.postMessage({type:'om-analytics-data',language:getLanguage(),dataset:analyticsDataset(data.orders,data.materials,{canMoney:canMoney(),nationalities})},location.origin);
  }catch{
   if(frame===document.querySelector('#analytics-frame')&&state.data===data&&JSON.stringify(state.data?.profile)===account)frame.contentWindow?.postMessage({type:'om-analytics-error'},location.origin);
  }finally{if(deliveries.get(frame)===entry)deliveries.delete(frame);}
 })();deliveries.set(frame,entry);return entry.promise;
}
export function analyticsHtml(){return localizedHtml`<section class="analytics-workspace"><div class="analytics-toolbar"><span><span class="dot"></span>Cruscotto completo · dati Supabase</span><button type="button" id="analytics-refresh">↻ Aggiorna cruscotto</button></div><iframe id="analytics-frame" title="Cruscotto ordini e analisi economica" src="/analytics.html${esc(state.analyticsHash||'')}" loading="eager"></iframe><p class="subtle" id="analytics-load-status" role="status">Caricamento del cruscotto…</p></section>`;}
export function bindAnalytics(openOrder){
 const frame=document.querySelector('#analytics-frame');if(!frame)return;
 const send=()=>sendAnalytics(frame);
 if(!listening){listening=true;document.addEventListener('om-language-changed',()=>{const current=document.querySelector('#analytics-frame');current?.contentWindow?.postMessage({type:'om-analytics-language',language:getLanguage()},location.origin);});window.addEventListener('message',event=>{
  const current=document.querySelector('#analytics-frame');if(event.origin!==location.origin||event.source!==current?.contentWindow)return;
  if(event.data?.type==='om-analytics-ready')void sendAnalytics(current);
  if(event.data?.type==='om-analytics-loaded'){const status=document.querySelector('#analytics-load-status');if(status)status.hidden=true;}
  if(event.data?.type==='om-analytics-state'&&typeof event.data.hash==='string'&&event.data.hash.length<12000)state.analyticsHash=event.data.hash.startsWith('#f=')?event.data.hash:'';
  if(event.data?.type==='om-analytics-order'&&state.data.orders.some(o=>o.id===event.data.id))openOrder(event.data.id);
 });}
 frame.addEventListener('load',send);
 const button=document.querySelector('#analytics-refresh');button?.addEventListener('click',()=>run(async()=>{await refresh();frame.src='/analytics.html'+(state.analyticsHash||'');},button));
}
