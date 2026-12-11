/** Letture manuali condivise, confronto filtrabile e conferme server. Nessun polling del sito. */
import {localizedHtml,labelHtml,uiMarkup,setInterfaceText,uiText} from './i18n.js';
import {linkedLabOrders,linkedLabWarning} from './virtual-lab-linked-orders.js';
import {openOrderFilter} from './order-filters.js';
import {orderFilterBar} from './order-filter-bar.js';
import {labReadFilters} from './virtual-lab-read-filters.js';
import {filteredOrders} from './order-results.js';
import {state,rpc,api,refresh,isAdmin} from './data.js';
import {esc,cancelled} from './domain.js';
import {openDialog,run,toast} from './ui.js';
import {labComparison,LAB_READ_LABELS,DEFAULT_LAB_MAPPING,labSearchUrl} from './virtual-lab-read-model.js';
import {orderDialogDirty} from './order-unsaved.js';
import {orderMatchesDateRange} from './order-date-range.js';
import {selectedOrderIds} from './order-view-model.js';
import {loadModule} from './network-request.js';
import {registerUpdateGuard} from './update-safety.js';
let owner='',filters={},selected=new Set(),limit=100,reading=false,mappingPage=null;
const account=()=>state.data?.profile?.email||'';
const mapping=()=>state.data?.virtual_lab_mapping?.values||DEFAULT_LAB_MAPPING;
const stamp=value=>value?new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'—';
const key=v=>String(v||'').trim().toLocaleUpperCase('it');
const specs=[['stage','Stati Virtual Lab'],['target','Stato proposto'],['status','Esito confronto']];
function session(){if(owner!==account()){owner=account();filters={};selected.clear();limit=100;mappingPage?.dispose();mappingPage=null;}}
function comparisons(){session();return (state.data?.orders||[]).map(o=>labComparison(o,mapping()));}
const value=(row,field)=>field==='stage'?row.reading?.stage||'':field==='target'?row.targetLabel:field==='status'?LAB_READ_LABELS[row.status]:row.order.fields[field];
function filtered(){const allowed=new Set(filteredOrders(labReadFilters()).map(o=>o.id));return comparisons().filter(row=>{
 if(!allowed.has(row.order.id))return false;
 const f=row.order.fields,q=key(filters.query);if(q&&!key([f.ORDINE,f.TELAIO,f.CLIENTE,f.AGENTE,f.MODELLO,row.reading?.stage,row.targetLabel].join(' ')).includes(q))return false;

 if(filters.selected&&!selected.has(row.order.id))return false;
 if(filters.differences&&row.status!=='different')return false;
 if(filters.before&&(!row.reading?.checked_at||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(row.reading.checked_at))>filters.before))return false;
 if(!orderMatchesDateRange(f,{orderDateFrom:filters.from,orderDateTo:filters.to}))return false;
 return specs.every(([field])=>{const v=String(value(row,field)||'__not_indicated__');return (!filters[field]?.length||filters[field].includes(v))&&!filters.orderExclusions?.[field]?.includes(v);});
});}
function dirtyOrder(ids){return [...document.querySelectorAll('dialog')].some(root=>{const id=root.querySelector('.order-editor')?.dataset.orderId||root.querySelector('#order-form')?.dataset.orderId;return ids.includes(id)&&orderDialogDirty(root);});}
const rowHtml=(row,select=true)=>localizedHtml`<tr><td>${select?`<input type="checkbox" data-vlr-select="${esc(row.order.id)}" ${selected.has(row.order.id)?'checked':''}>`:''}</td><td>#${esc(row.order.fields.ORDINE)}<br><small>${esc(row.order.fields.CLIENTE||'')}</small></td><td>${esc(row.frame||'—')}</td><td>${esc(row.order.fields['STATO TELAIO']||'—')}</td><td>${esc(row.reading?.stage||'—')}<br><small>${esc(stamp(row.reading?.checked_at))}</small></td><td>${esc(row.targetLabel||'—')}</td><td>${labelHtml(LAB_READ_LABELS[row.status]||LAB_READ_LABELS.error)}</td></tr>`;
const tableHtml=rows=>localizedHtml`<div class="table-wrap"><table><thead><tr><th>Seleziona</th><th>Ordine</th><th>Telaio</th><th>Stato gestionale</th><th>Virtual Lab · ultima lettura</th><th>Stato proposto</th><th>Esito confronto</th></tr></thead><tbody>${rows.map(r=>rowHtml(r)).join('')}</tbody></table></div>`;
export function labReadView(){
 session();if(mappingPage&&isAdmin())return mappingPage.view();const rows=filtered(),all=comparisons();
 return localizedHtml`<section data-vlr-panel><div class="page-head"><div><h1>LEGGI DA VIRTUAL LAB</h1><p>Filtra le letture già salvate senza contattare Virtual Lab. La verifica legge solo i telai scelti; gli aggiornamenti richiedono una conferma separata.</p></div>${isAdmin()?uiMarkup('<div class="actions"><button type="button" class="primary" data-vlr-mapping>Accoppiamento stati Virtual Lab → Gestionale</button></div>'):''}</div>${orderFilterBar(labReadFilters())}<section class="panel"><h2>Filtri Virtual Lab</h2><form data-vlr-filters><div class="vl-read-value-filters">${specs.map(([field,label])=>{const included=filters[field]||[],excluded=filters.orderExclusions?.[field]||[],summary=[included.length?'Includi: '+included.map(v=>v==='__not_indicated__'?'Non indicato':v).join(', '):'',excluded.length?'Escludi: '+excluded.map(v=>v==='__not_indicated__'?'Non indicato':v).join(', '):''].filter(Boolean).join(' · ');return localizedHtml`<button type="button" class="multi-filter-button" data-vlr-filter="${field}" aria-haspopup="dialog" title="${esc(summary||label)}"><span>${labelHtml(label)} ▾</span><strong>${esc(summary||'Tutti')}</strong></button>`;}).join('')}<label>Letture fino al<input type="date" name="before" value="${esc(filters.before||'')}"></label></div><div class="actions"><label><input type="checkbox" name="differences" ${filters.differences?'checked':''}> Solo stati differenti</label><label><input type="checkbox" name="selected" ${filters.selected?'checked':''}> Solo selezionati</label><button type="submit">Applica filtri Virtual Lab</button><button type="button" data-vlr-clear>Azzera filtri Virtual Lab</button></div></form></section><div class="actions"><strong>${rows.length} risultati · ${selected.size} selezionati</strong><button type="button" data-vlr-select-all>Seleziona risultati</button><button type="button" data-vlr-select-none>Deseleziona</button><button type="button" data-vlr-read ${selected.size&&!reading?'':'disabled'}>Verifica Virtual Lab selezionati</button>${isAdmin()?localizedHtml`<button type="button" data-vlr-review ${selected.size?'':'disabled'}>Anteprima aggiornamento selezionati</button>`:''}</div>${tableHtml(rows.slice(0,limit))}${rows.length>limit?uiMarkup('<button type="button" data-vlr-more>Mostra altri</button>'):''}<p class="subtle">Le righe non selezionate non vengono aggiornate. Una lettura non modifica gli ordini.</p></section>`;
}
export function bindLabRead(root,render){
 if(mappingPage&&isAdmin()){mappingPage.bind(root);return;}
 const panel=root.querySelector('[data-vlr-panel]');if(!panel)return;
 panel.querySelector('[data-vlr-filters]').onsubmit=e=>{e.preventDefault();const form=new FormData(e.currentTarget);filters={...filters,...Object.fromEntries(['query','from','to','before'].map(k=>[k,form.get(k)||'']))};for(const k of ['differences','selected'])filters[k]=form.has(k);limit=100;render();};
 for(const button of panel.querySelectorAll('[data-vlr-filter]'))button.onclick=()=>{const field=button.dataset.vlrFilter,label=specs.find(([k])=>k===field)[1],options=[...new Set([...(field==='stage'?Object.keys(DEFAULT_LAB_MAPPING):field==='status'?Object.values(LAB_READ_LABELS):[]),...comparisons().map(r=>String(value(r,field)||'__not_indicated__')),...(filters[field]||[]),...(filters.orderExclusions?.[field]||[])])];openOrderFilter(field,()=>{limit=100;render();},filters,{config:{key:field,label},options,valueKey:v=>String(v||'__not_indicated__'),label:v=>v==='__not_indicated__'?'Non indicato':v});};
 panel.querySelector('[data-vlr-clear]').onclick=()=>{filters={};render();};
 for(const box of panel.querySelectorAll('[data-vlr-select]'))box.onchange=()=>{box.checked?selected.add(box.dataset.vlrSelect):selected.delete(box.dataset.vlrSelect);render();};
 panel.querySelector('[data-vlr-select-all]').onclick=()=>{for(const r of filtered())selected.add(r.order.id);render();};panel.querySelector('[data-vlr-select-none]').onclick=()=>{selected.clear();render();};
 panel.querySelector('[data-vlr-more]')?.addEventListener('click',()=>{limit+=100;render();});
 panel.querySelector('[data-vlr-read]').onclick=()=>void run(()=>openLabReview([...selected],{read:true,onApplied:render}));
 panel.querySelector('[data-vlr-review]')?.addEventListener('click',()=>void run(()=>openLabReview([...selected],{onApplied:render})));
 panel.querySelector('[data-vlr-mapping]')?.addEventListener('click',()=>void run(()=>mappingDialog(render)));
}
export async function mappingDialog(render){if(!isAdmin())return;const actor=account(),{createLabMappingPage}=await loadModule(()=>import('./virtual-lab-mapping.js'));const cfg=await rpc('vl_mapping_get');if(actor!==account()||!isAdmin())return;mappingPage=createLabMappingPage(cfg,{stages:comparisons().map(r=>r.reading?.stage).filter(Boolean),render,onBack:()=>{mappingPage?.dispose();mappingPage=null;render();}});render();}
export async function openLabReview(ids,{read=false,onApplied=()=>{},parentRoot=null}={}){
 const actor=account(),unique=[...new Set(ids)].filter(id=>state.data.orders.some(o=>o.id===id));if(!unique.length)throw Error('Seleziona gli ordini da verificare.');if(reading)throw Error('Una verifica Virtual Lab è già in corso.');let cancelledRead=false;
 if(read){reading=true;const release=registerUpdateGuard('vl-read',()=>reading);openDialog('Verifica Virtual Lab',localizedHtml`<p>Leggiamo soltanto i telai selezionati, uno alla volta. Nessun ordine viene modificato.</p><p data-vlr-progress role="status"></p>`,uiMarkup('<button type="button" data-vlr-stop>Interrompi dopo la lettura corrente</button>'));const modal=document.querySelector('#modal');modal.addEventListener('close',()=>{cancelledRead=true;},{once:true});modal.querySelector('[data-vlr-stop]').onclick=()=>{cancelledRead=true;};let count=0,failures=0;
 try{for(const id of unique){if(cancelledRead||actor!==account())break;setInterfaceText(modal.querySelector('[data-vlr-progress]'),uiText(['Lettura ',' di ',''],++count,unique.length));try{const result=await api('virtual_lab_read',{id});if(actor!==account())break;const order=state.data.orders.find(o=>o.id===id);if(order)order.virtual_lab=result.reading;}catch{failures++;}}}finally{reading=false;release();}
 if(actor!==account()||!modal.open)return;if(failures)toast(uiText(['Letture non completate: ',''],failures));
 }
 const linkedWarnings=unique.map(id=>state.data.orders.find(o=>o.id===id)).filter(Boolean).map(o=>({id:o.id,number:o.fields.ORDINE,frame:o.fields.TELAIO,linked_orders:linkedLabOrders(state.data.orders,o)}));
 const rows=unique.map(id=>state.data.orders.find(o=>o.id===id)).filter(Boolean).map(o=>labComparison(o,mapping())),chosen=new Set();
 const selectable=r=>isAdmin()&&r.canApply&&!cancelled(r.order.fields)&&Number(r.reading.order_version)===Number(r.order.version);
 openDialog('Confronto Virtual Lab',localizedHtml`<p>Seleziona i telai da aggiornare. Nessuna riga è preselezionata. Prima del salvataggio vedrai l’anteprima definitiva.</p>${linkedLabWarning(linkedWarnings)}<div class="table-wrap"><table><thead><tr><th>Applica</th><th>Ordine</th><th>Telaio</th><th>Stato gestionale</th><th>Fase Virtual Lab</th><th>Stato proposto</th><th>Esito confronto</th></tr></thead><tbody>${rows.map(r=>rowHtml(r,false).replace('<td></td>',`<td><input type="checkbox" data-vlr-apply-choice="${esc(r.order.id)}" ${selectable(r)?'':'disabled'}></td>`)).join('')}</tbody></table></div>`,isAdmin()?uiMarkup('<button type="button" data-vlr-prepare>Prepara aggiornamento selezionati</button>'):'');
 const modal=document.querySelector('#modal');for(const box of modal.querySelectorAll('[data-vlr-apply-choice]'))box.onchange=()=>box.checked?chosen.add(box.dataset.vlrApplyChoice):chosen.delete(box.dataset.vlrApplyChoice);
 modal.querySelector('[data-vlr-prepare]')?.addEventListener('click',()=>void run(async()=>{if(!chosen.size)throw Error('Seleziona almeno un telaio da aggiornare.');if(dirtyOrder([...chosen])||parentRoot&&orderDialogDirty(parentRoot))throw Error('Salva o annulla prima le modifiche nell’ordine aperto. La bozza resta conservata.');const ticket=await rpc('vl_preview',{orders:rows.filter(r=>chosen.has(r.order.id)).map(r=>({id:r.order.id,version:r.order.version,read_id:r.reading.read_id}))});
 openDialog('Conferma aggiornamento stato telaio',localizedHtml`<p>Confermando aggiorni soltanto gli ordini indicati. Gli altri ordini restano invariati.</p>${linkedLabWarning(ticket.rows)}<div class="table-wrap"><table><thead><tr><th>Ordine</th><th>Telaio</th><th>Stato precedente</th><th>Nuovo stato</th><th>Fase Virtual Lab</th><th>Lettura</th></tr></thead><tbody>${ticket.rows.map(r=>`<tr><td>${esc(r.number)}</td><td>${esc(r.frame)}</td><td>${esc(r.before||'—')}</td><td>${esc(r.after)}</td><td>${esc(r.stage)}</td><td>${esc(stamp(r.checked_at))}</td></tr>`).join('')}</tbody></table></div>`,uiMarkup('<button type="button" data-vlr-confirm class="primary">Conferma aggiornamento</button>'));
 const confirmModal=document.querySelector('#modal');confirmModal.querySelector('[data-vlr-confirm]').onclick=()=>void run(async()=>{if(actor!==account())throw Error('Account cambiato durante l’operazione.');if(dirtyOrder([...chosen]))throw Error('Salva prima le modifiche dell’ordine.');await rpc('vl_apply',{id:ticket.id,confirm:true});confirmModal.querySelector('[data-vlr-confirm]').disabled=true;try{await refresh();}finally{confirmModal.close();onApplied();}toast('Stati telaio aggiornati dopo la conferma.');},confirmModal.querySelector('[data-vlr-confirm]'));
 },modal.querySelector('[data-vlr-prepare]')));
}
export function verifySelectedLab(onApplied=()=>{}){return openLabReview(selectedOrderIds(state),{read:true,onApplied});}

export const labMappingOpen=()=>!!mappingPage&&isAdmin();
