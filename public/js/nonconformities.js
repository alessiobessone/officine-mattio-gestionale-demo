/** Responsabilità del modulo: segnalazioni operative, risposte agente e ciclo APERTA/CHIUSA senza ricreare l’ordine o le bozze. */
import {localizedHtml,labelHtml,setInterfaceText} from './i18n.js';
import {state,rpc} from './data.js';
import {esc} from './domain.js';
import {run} from './ui.js';
import {bindUnsavedMessageGuard,messageFormDirty} from './order-unsaved.js';
import {registerUpdateGuard} from './update-safety.js';
export const nonconformityMatches=(record,criterion)=>!criterion||(record.nonconformities||[]).some(n=>criterion==='all'||n.status===criterion);
const statusLabel=status=>status==='closed'?'CHIUSA':'APERTA';
const accessKey=()=>JSON.stringify(state.data?.profile);
export function nonconformitiesSection(record){return localizedHtml`<fieldset class="form-section order-section order-nonconformities" id="order-section-nonconformities" data-fixed-order-section data-section-number="01" data-nonconformities="${esc(record?.id||'')}"><legend>NON CONFORMITÀ <span class="badge" data-nc-count data-section-count data-section-total="${(record?.nonconformities||[]).length}" data-section-pending="${(record?.nonconformities||[]).filter(n=>n.status!=='closed').length}">${(record?.nonconformities||[]).length}/${(record?.nonconformities||[]).filter(n=>n.status!=='closed').length}</span></legend>${record?localizedHtml`<div class="actions"><button type="button" data-nc-refresh>Aggiorna non conformità</button></div><div data-nc-error role="alert"></div><div data-nc-list></div>`:localizedHtml`<p class="subtle">Salva l’ordine per gestire le non conformità.</p>`}</fieldset>`;}
export function bindNonconformities(root){
 const panel=root?.querySelector('[data-nonconformities]');if(!panel||!panel.dataset.nonconformities||panel.dataset.bound)return;panel.dataset.bound='true';
 const id=panel.dataset.nonconformities,account=accessKey(),valid=()=>panel.isConnected&&accessKey()===account;
 let reports=[],loaded=false,loading=null,updating=false;
 const dirty=()=>[...panel.querySelectorAll('[data-nc-reply]')].some(messageFormDirty);bindUnsavedMessageGuard(panel,dirty);const release=registerUpdateGuard(panel,dirty);panel.closest('dialog')?.addEventListener('close',release,{once:true});
 const date=value=>new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'});
 const load=()=>loading||(loading=(async()=>{const rows=await rpc('nonconformity_list',{id});if(!valid())return;reports=rows;loaded=true;const record=state.data.orders.find(o=>o.id===id);if(record)record.nonconformities=rows.map(({id,status,version,phase,created_at})=>({id,status,version,phase,created_at}));const count=panel.querySelector('[data-nc-count]'),pending=rows.filter(n=>n.status!=='closed').length;count.dataset.sectionTotal=String(rows.length);count.dataset.sectionPending=String(pending);setInterfaceText(count,rows.length+'/'+pending);render();})().finally(()=>{loading=null;}));
 const render=()=>{
  const list=panel.querySelector('[data-nc-list]');
  // Reuse cards and response fields: refresh never replaces a typed response.
  for(const card of list.querySelectorAll('[data-nc-report]'))if(!reports.some(n=>n.id===card.dataset.ncReport))card.remove();
  for(const report of reports){
   let card=[...list.querySelectorAll('[data-nc-report]')].find(c=>c.dataset.ncReport===report.id);
   if(!card){card=document.createElement('article');card.className='nonconformity-card';card.dataset.ncReport=report.id;card.innerHTML=localizedHtml`<h4 data-nc-title></h4><p class="nonconformity-text" data-nc-body></p><div data-nc-events></div><form data-nc-reply><label>Risposta alla non conformità<textarea name="body" required maxlength="3000" rows="4"></textarea></label><button type="submit">Invia risposta</button></form><button type="button" data-nc-status></button>`;list.append(card);}
   card.querySelector('[data-nc-title]').innerHTML=localizedHtml`${esc(report.phase)} · ${labelHtml(statusLabel(report.status))} · ${esc(date(report.created_at))}`;
   card.querySelector('[data-nc-body]').textContent=report.body;
   card.querySelector('[data-nc-events]').innerHTML=(report.events||[]).map(e=>localizedHtml`<div class="nonconformity-event"><strong>${esc(e.author_name)} · ${esc(date(e.created_at))}</strong><p class="nonconformity-text">${e.kind==='reply'?esc(e.body):labelHtml(statusLabel(e.kind))}</p></div>`).join('');
   const form=card.querySelector('form'),status=card.querySelector('[data-nc-status]');form.hidden=!report.can_reply||report.status==='closed';status.hidden=!report.can_manage;setInterfaceText(status,report.status==='closed'?'Riapri non conformità':'Chiudi non conformità');
   const update=async(kind,body='')=>{if(!valid()||updating)return;updating=true;panel.querySelectorAll('button').forEach(b=>b.disabled=true);try{await loading;if(!valid())return;await rpc('nonconformity_update',{id,report_id:report.id,version:report.version,kind,body});if(!valid())return;if(kind==='reply')form.elements.body.value='';await load();}finally{updating=false;panel.querySelectorAll('button').forEach(b=>b.disabled=false);}};
   form.onsubmit=e=>{e.preventDefault();const body=form.elements.body.value.trim();if(body)run(()=>update('reply',body),form.querySelector('button'));};
   status.onclick=()=>run(()=>update(report.status==='closed'?'open':'closed'));
  }
  if(updating)panel.querySelectorAll('button').forEach(b=>b.disabled=true);
  if(!reports.length)list.innerHTML=localizedHtml`<p>Nessuna non conformità.</p>`;
 };
 panel.querySelector('[data-nc-refresh]').onclick=()=>run(load,panel.querySelector('[data-nc-refresh]'));
 panel.addEventListener('om-section-visibility',event=>{if(event.detail.open&&!loaded)run(load);});
 const content=panel.querySelector('.order-section-content');if(content&&!content.hidden)run(load);
}
