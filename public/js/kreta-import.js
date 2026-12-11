/** CSV Kreta: review of selected order updates, filters and proposed states. */
import {catalogOptions} from './catalog-options.js';
import {ensureAllOrders,rpc,state} from './data.js';
import {esc,kretaPreview,norm} from './domain.js';
import {labelHtml,localizedHtml,setUiText,uiMarkup,uiText} from './i18n.js';
import {operationalCode,displayFieldValue} from './operational-status.js';
import {openDialog,run,table,download} from './ui.js';
import {kretaBatches} from './kreta-batches.js';

const filters={type:'Tipo ordine',agent:'Agente',before:'Stato gestionale',after:'Stato Kreta',frame:'Stato telaio',assembly:'Stato montaggio'};
const states={'STATO TELAIO':'Stato telaio','S':'Stato montaggio'};
const value=(key,v)=>key==='S'?operationalCode(v):v;
const status=(key,v)=>v?(displayFieldValue(key,v)||v):'—';
const option=(value,content)=>localizedHtml`<option value="${esc(value)}">${content}</option>`;
const choices=(options,key)=>[option('v:',labelHtml('Senza valore')), ...options.map(v=>option('v:'+value(key,v),esc(status(key,v))))].join('');

export function openKretaImport(openOrder,done){
 openDialog('Importa aggiornamenti CSV Kreta',uiMarkup('<div data-kreta-import><p>Carica l’esportazione Kreta. Prima di applicare gli aggiornamenti potrai controllare ogni ordine.</p><input id="csv-file" type="file" accept=".csv,text/csv"><div id="csv-preview" style="margin-top:20px"></div></div>'));
 const root=document.querySelector('[data-kreta-import]'), file=root.querySelector('#csv-file'), preview=root.querySelector('#csv-preview');
 const modal=root.closest('dialog');
 let generation=0;
 file.onchange=()=>run(async()=>{
  const token=++generation, selectedFile=file.files[0];
  preview.replaceChildren();
  if(!selectedFile)return;
  if(selectedFile.size>8*1024*1024)throw Error('CSV troppo grande (massimo 8 MB).');
  await ensureAllOrders();
  if(!root.isConnected||token!==generation)return;
  const data=state.data;
  const catalog=catalogOptions(data.catalogs,true).options;
  const csv=await selectedFile.text(), allowed=(catalog['STATO KRETA']||[]).map(norm);
  const candidates=()=>{
   const orders=new Map(state.data.orders.map(o=>[o.id,o]));
   return kretaPreview(csv,state.data.orders,allowed).map(row=>{
    const f=orders.get(row.id).fields;
    return {...row,type:f.TIPO||'',agent:f.AGENTE||'',frame:f['STATO TELAIO']||'',assembly:operationalCode(f.S)||''};
   });
  };
  const approvals=await rpc('kreta_approvals_get');
  const approvalFor=row=>approvals.find(a=>a.order_id===row.id&&a.order_version===row.version&&a.csv_status===row.after);
  const rows=candidates().map((row,i)=>({...row,i,overrides:{},approved:!!approvalFor(row),selected:approvalFor(row)?false:row.selected}));
  const pending=()=>rows.filter(r=>!r.applied&&!r.resolved);
  const payload=r=>({id:r.id,version:r.version,after:r.after,states:r.overrides});
  const project=async subset=>{
   if(!subset.length)return;
   const response=[];
   for(const batch of kretaBatches(subset))response.push(...await rpc('kreta_import_preview',{updates:batch.map(payload)}));
   const byId=new Map(response.map(r=>[r.id,r.states]));
   for(const r of subset)r.projected=byId.get(r.id);
  };
  await project(rows.filter(r=>!r.error));
  if(!root.isConnected||token!==generation)return;
  preview.innerHTML=localizedHtml`
   <p data-kreta-differences></p>
   <p data-kreta-status role="status"></p>
   <div class="form-grid" data-kreta-filters>${Object.entries(filters).map(([key,label])=>{
    const values=[...new Set(rows.map(r=>norm(r[key])))].sort((a,b)=>a.localeCompare(b,'it'));
    return localizedHtml`<label>${labelHtml(label)}<select name="${key}">${option('',labelHtml('Tutti'))}${values.map(v=>option('v:'+v,v?esc(v):labelHtml('Senza valore'))).join('')}</select></label>`;
   }).join('')}</div>
   <div class="actions" style="margin:12px 0"><button type="button" data-kreta-reset>Azzera filtri</button><button type="button" data-kreta-select>Seleziona visibili</button><button type="button" data-kreta-deselect>Deseleziona visibili</button></div>
   <label class="check"><input type="checkbox" data-kreta-hide-approved checked>Nascondi differenze già approvate</label><button type="button" data-kreta-export>Esporta selezionati CSV</button><p class="subtle" data-kreta-count aria-live="polite"></p>
   <details class="panel" style="margin-bottom:12px"><summary>Modifica stati in blocco</summary>
    <p>Le modifiche in blocco si applicano agli ordini selezionati e visibili.</p>
    <div class="form-grid">${Object.entries(states).map(([key,label])=>localizedHtml`<label>${labelHtml(label)}<select data-kreta-bulk="${key}">${option('',labelHtml('Nessuna modifica'))}${option('auto',labelHtml('Automatico'))}${choices(catalog[key]||[],key)}</select></label>`).join('')}</div>
    <button type="button" data-kreta-apply-bulk>Modifica stati selezionati</button>
   </details>
   <div data-kreta-table></div>
   <button type="button" class="primary" id="apply-csv" style="margin-top:20px">Applica gli aggiornamenti selezionati</button>`;
  const controls=preview.querySelector('[data-kreta-filters]'), results=preview.querySelector('[data-kreta-table]'), apply=preview.querySelector('#apply-csv');
  const visible=()=>pending().filter(r=>(!preview.querySelector('[data-kreta-hide-approved]').checked||!r.approved)&&[...controls.querySelectorAll('select')].every(s=>!s.value||s.value==='v:'+norm(r[s.name])));
  const selectable=r=>!r.error&&!!r.projected;
  const selected=()=>pending().filter(r=>r.selected&&selectable(r));
  const statusLine=preview.querySelector('[data-kreta-status]');
  let working=false;
  const updateCount=()=>{
   const count=selected().length, shown=visible().filter(r=>r.selected&&selectable(r)).length;
   setUiText(preview.querySelector('[data-kreta-differences]'),uiText([""," differenze rilevate. Gli ordini suddivisi richiedono selezione manuale."],pending().length));
   setUiText(preview.querySelector('[data-kreta-count]'),uiText(["Visibili: "," / "," · Selezionati: "," (fuori filtro: ",")"],visible().length,pending().length,count,count-shown));
   apply.dataset.editBlocked=String(!count);
   apply.disabled=working||!count||apply.dataset.operationConfirmed==='true';
  };
  const renderRows=()=>{
   results.innerHTML=table(['Applica','Ordine','Tipo ordine','Agente','Stato gestionale','Stato Kreta','Stato telaio','Stato montaggio','Nota','Approvazione'],visible().map(r=>[
    localizedHtml`<input type="checkbox" data-kreta-pick="${r.i}" ${r.selected?'checked':''} ${selectable(r)?'':'disabled'} aria-label="Seleziona ordine ${esc(r.number)}">`,
    localizedHtml`<button type="button" data-kreta-order="${r.i}" aria-label="Apri ordine ${esc(r.number)}">#${esc(r.number)}</button>`,
    esc(r.type||'—'),esc(r.agent||'—'),esc(r.before||'—'),localizedHtml`${esc(r.after)}${r.projected&&r.projected['STATO KRETA']!==r.after?localizedHtml`<br><small>Esito previsto: ${esc(r.projected['STATO KRETA']||'—')}</small>`:''}`,
    ...Object.entries(states).map(([key,label])=>{
     if(!r.projected)return '—';
     const automatic=!Object.hasOwn(r.overrides,key), projected=r.projected[key];
     return localizedHtml`<select data-kreta-state="${key}" data-kreta-index="${r.i}" aria-label="${esc(label)}">
       ${option('auto',labelHtml('Automatico'))}${choices(catalog[key]||[],key)}
      </select><small class="subtle">${labelHtml('Esito previsto')}: ${esc(status(key,projected))}${!automatic&&projected!==r.overrides[key]?labelHtml(' · Da verificare'):''}</small>`;
    }),
    r.error?labelHtml(r.error):!r.projected?labelHtml('Ricarica il CSV per ricalcolare gli stati.'):r.split?labelHtml('Ordine suddiviso'):'',
    localizedHtml`<button type="button" data-kreta-approve="${r.i}">${labelHtml(r.approved?'Rimuovi approvazione':'Approva senza aggiornare')}</button>`
   ]));
   for(const el of results.querySelectorAll('[data-kreta-state]')){
    const r=rows[Number(el.dataset.kretaIndex)], key=el.dataset.kretaState;
    el.value=Object.hasOwn(r.overrides,key)?'v:'+r.overrides[key]:'auto';
   }
   updateCount();
  };
  controls.onchange=renderRows;
  preview.querySelector('[data-kreta-hide-approved]').onchange=renderRows;
  preview.querySelector('[data-kreta-export]').onclick=()=>{
   const columns=['Ordine','Tipo ordine','Agente','Stato gestionale','Stato Kreta','Stato telaio','Stato montaggio','Approvato'];
   const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
   const text=[columns,...selected().map(r=>[r.number,r.type,r.agent,r.before,r.after,r.frame,status('S',r.assembly),r.approved?'SI':'NO'])].map(row=>row.map(quote).join(';')).join('\r\n');
   download('Kreta-selezionati.csv',new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));
  };
  preview.querySelector('[data-kreta-reset]').onclick=()=>{for(const s of controls.querySelectorAll('select'))s.value='';renderRows();};
  for(const [name,checked] of [['select',true],['deselect',false]])preview.querySelector('[data-kreta-'+name+']').onclick=()=>{
   if(working)return;
   for(const r of visible())if(selectable(r))r.selected=checked;
   renderRows();
  };
  const edit=(subset,changes,focus)=>run(async()=>{
   if(working||!subset.length||!changes.length)return;
   working=true;file.disabled=true;updateCount();
   const previous=subset.map(r=>r.overrides);
   try{
    for(const r of subset){
     r.overrides={...r.overrides};
     for(const [key,v] of changes)if(v==='auto')delete r.overrides[key];else r.overrides[key]=v.slice(2);
    }
    await project(subset);
   }catch(e){
    subset.forEach((r,i)=>r.overrides=previous[i]);
    throw e;
   }finally{
    working=false;file.disabled=false;renderRows();
    if(focus)results.querySelector(focus)?.focus({preventScroll:true});
   }
  });
  preview.querySelector('[data-kreta-apply-bulk]').onclick=()=>edit(visible().filter(r=>r.selected&&selectable(r)),[...preview.querySelectorAll('[data-kreta-bulk]')].filter(el=>el.value).map(el=>[el.dataset.kretaBulk,el.value]));
  results.onchange=e=>{
   const el=e.target;
   if(working){renderRows();return;}
   if(el.hasAttribute('data-kreta-pick')){rows[Number(el.dataset.kretaPick)].selected=el.checked;updateCount();}
   if(el.hasAttribute('data-kreta-state'))void edit([rows[Number(el.dataset.kretaIndex)]],[[el.dataset.kretaState,el.value]],`[data-kreta-state="${el.dataset.kretaState}"][data-kreta-index="${el.dataset.kretaIndex}"]`);
  };
  results.onclick=e=>{
   const approve=e.target.closest('[data-kreta-approve]');
   if(approve&&!working){const row=rows[Number(approve.dataset.kretaApprove)];void run(async()=>{
    working=true;file.disabled=true;updateCount();try{await rpc('kreta_approval_save',{id:row.id,version:row.version,after:row.after,approved:!row.approved});row.approved=!row.approved;row.selected=false;}finally{working=false;file.disabled=false;renderRows();}
   },approve);return;}
   const el=e.target.closest('[data-kreta-order]');
   if(!el||working)return;
   openOrder(rows[Number(el.dataset.kretaOrder)].id);
  };
  const reconcile=async()=>{
   const current=new Map(candidates().map(row=>[row.id,row]));
   const changed=[];
   for(const row of pending()){
    const next=current.get(row.id);
    if(!next){row.resolved=true;continue;}
    if(row.version===next.version)continue;
    Object.assign(row,next,{selected:false,projected:null,approved:!!approvalFor(next)});
    if(!row.error)changed.push(row);
   }
   for(const select of controls.querySelectorAll('select')){
    const options=new Set([...select.options].map(option=>option.value));
    for(const row of pending()){
     const label=norm(row[select.name]), value='v:'+label;
     if(!options.has(value)){
      select.insertAdjacentHTML('beforeend',option(value,label?esc(label):labelHtml('Senza valore')));
      options.add(value);
     }
    }
   }
   if(changed.length){
    setUiText(statusLine,uiText(["Le righe degli ordini modificati sono state deselezionate. Controllale prima di applicarle."]));
    await project(changed);
   }
  };
  const listeners=new AbortController();
  const stopListening=()=>listeners.abort();
  file.addEventListener('change',stopListening,{once:true,signal:listeners.signal});
  modal.addEventListener('close',stopListening,{once:true,signal:listeners.signal});
  document.addEventListener('om-dialog-rendered',event=>{
   if(event.detail?.dialog!==modal||!event.detail.restored||!root.isConnected||working)return;
   void run(async()=>{
    working=true;file.disabled=true;updateCount();
    try{await reconcile();}
    finally{working=false;file.disabled=false;renderRows();}
   });
  },{signal:listeners.signal});
  apply.onclick=()=>run(async()=>{
   if(working)return;
   const updates=selected();
   if(!updates.length)return;
   working=true;file.disabled=true;updateCount();
   try{
    let updated=0;
    for(const batch of kretaBatches(updates)){
     const result=await rpc('import_csv',{reviewed:true,updates:batch.map(r=>({...payload(r),expected:r.projected}))});
     for(const row of batch)row.applied=true;
     updated+=result.updated;
     setUiText(statusLine,uiText(['',' / ',' ordini aggiornati.'],updated,updates.length));
     updateCount();
     try{await done(batch.map(r=>r.id));}
     catch{
      setUiText(statusLine,uiText(['',' ordini aggiornati. Ricarica il CSV per aggiornare l’anteprima.'],updated));
      for(const row of pending()){row.projected=null;row.selected=false;}
      return;
     }
    }
    if(root.isConnected)await reconcile();
   }finally{working=false;file.disabled=false;renderRows();}
  },apply);
  renderRows();
 });
}
