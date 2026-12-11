/** Responsabilità del modulo: Anagrafica clienti e collegamenti; modulo clients.
 * API principali: CLIENT_CONTACT_FIELDS, filterClients, clientsView, bindClients, clientOrders, clientOrdersHtml.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {clientInstructionsEditor,bindClientInstructionsEditor,clientInstructionsBadge} from './client-instructions.js';
import {catalogNameKey} from './catalog-identity.js';
import {labelHtml,localizedHtml,setInterfaceText,uiMarkup,uiText} from './i18n.js';
import {openClientWorkshop} from './workshop.js';
import {workshopAccess} from './workshop-model.js';
import {saveClientVerified} from './client-save.js';
import {ensureAllOrders,state,rpc,isAdmin} from './data.js';
import {esc,norm,sortOrders} from './domain.js';
import {statusBadge} from './status-labels.js';
import {pageWindow,PAGE_SIZES} from './list-pagination.js';
import {defaultPageSize,saveDefaultPageSize} from './page-size-preference.js';
import {captureDockScroll} from './dock-scroll.js';
import {compareTableValues} from './table-sort.js';
import {searchMatches} from './text-search.js';
import {normalize} from './normalization.js';
import {$,openDialog,input,table,run,toast} from './ui.js';
export const CLIENT_CONTACT_FIELDS=[['referente','Referente'],['email','Email'],['telefono','Telefono'],['cellulare','Cellulare / WhatsApp'],['indirizzo','Indirizzo'],['cap','CAP'],['citta','Città'],['provincia','Provincia / regione'],['paese','Paese'],['nazionalita','Nazionalità'],['partita_iva','Partita IVA'],['codice_fiscale','Codice fiscale'],['sito','Sito web'],['note','Note']];
const view={owner:'',rows:[],loaded:false,loading:false,error:'',query:'',archived:false,filters:{},page:0,size:defaultPageSize(),sort:null,revision:0};
let redraw=()=>{};
const owner=()=>state.data?.profile.email||'';
export function filterClients(rows,query='',archived=false,filters={}){return rows.filter(row=>{
 const details=row.details||{},has=value=>String(value??'').trim()!=='';
 return (details.archiviato==='SI')===archived
  &&(!filters.agent||(filters.agent==='missing'?!row.agent_id:row.agent_id===filters.agent))
  &&(!filters.country||norm(details.paese)===filters.country)
  &&(!filters.nationality||norm(details.nazionalita)===filters.nationality)
  &&(!filters.orders||(filters.orders==='with'?Number(row.orders)>0:!Number(row.orders)))
  &&(!filters.contact||(filters.contact==='email'?!has(details.email):filters.contact==='phone'?!has(details.telefono)&&!has(details.cellulare):!has(details.email)&&!has(details.telefono)&&!has(details.cellulare)))
  &&searchMatches(query,[row.name,row.agent_label,...Object.values(details)]);
 });}
function clientFilter(key,label,options){return localizedHtml`<label>${labelHtml(label)}<select data-clients-filter="${key}"><option value="">${labelHtml('Tutti')}</option>${options.map(([value,text])=>localizedHtml`<option value="${esc(value)}" ${view.filters[key]===value?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;}
function clientFilterOptions(field){return [...new Map(view.rows.filter(row=>String(row.details?.[field]||'').trim()).map(row=>[norm(row.details[field]),row.details[field].trim()])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'it'));}
const clientSortValues=row=>[row.name+(row.status==='pending'?' Nome da normalizzare':''),row.agent_label||'—',row.details?.referente,row.details?.email,[row.details?.telefono,row.details?.cellulare].filter(Boolean).join(' '),[row.details?.citta,row.details?.paese].filter(Boolean).join(' · '),row.details?.nazionalita||'—',row.details?.partita_iva,row.orders||0,''];
function clientsResults(){
 const rows=filterClients(view.rows,view.query,view.archived,view.filters);
 if(view.sort){const values=new Map(rows.map(row=>[row,clientSortValues(row)[view.sort.column]]));rows.sort((a,b)=>compareTableValues(values.get(a),values.get(b),view.sort.direction));}
 const window=pageWindow(rows.length,view.page,view.size);view.page=window.page;
 return localizedHtml`<strong role="status">${rows.length} clienti</strong>${clientsTable(rows.slice(window.start,window.end))}${rows.length>20?localizedHtml`<nav class="record-pagination" aria-label="Pagine elenco"><label>Voci per pagina<select data-clients-size>${PAGE_SIZES.map(size=>localizedHtml`<option value="${size}" ${size===view.size?'selected':''}>${size}</option>`).join('')}</select></label><button type="button" data-clients-default>Usa come predefinito</button><button type="button" aria-label="Precedente" data-clients-page="${window.page-1}" ${!window.page?'disabled':''}>Precedente</button><span role="status">${uiText(['Pagina ',' di ',' · ','–',' di ',''],window.page+1,window.pages,window.start+1,window.end,rows.length)}</span><button type="button" aria-label="Successiva" data-clients-page="${window.page+1}" ${window.page===window.pages-1?'disabled':''}>Successiva</button></nav>`:''}`;
}
function clientsTable(rows){return view.error?localizedHtml`<p class="alert" role="alert">${esc(view.error)}</p>`:view.loading||!view.loaded?uiMarkup('<p role="status">Caricamento clienti…</p>'):table(['Cliente','Agente','Referente','Email','Telefono / cellulare','Località','Nazionalità','Partita IVA','Ordini','Azioni'],rows.map(row=>[esc(row.name)+' '+clientInstructionsBadge(row.instructions)+(row.status==='pending'?uiMarkup('<small>Nome da normalizzare</small>'):''),esc(row.agent_label||'—'),esc(row.details?.referente),esc(row.details?.email),[row.details?.telefono,row.details?.cellulare].filter(Boolean).map(esc).join(uiMarkup('<br>')),[row.details?.citta,row.details?.paese].filter(Boolean).map(esc).join(' · '),esc(row.details?.nazionalita||'—'),esc(row.details?.partita_iva),String(row.orders||0),localizedHtml`<button type="button" data-client-open="${esc(row.id)}">Apri scheda</button>${isAdmin()?localizedHtml`<button type="button" data-client-normalize="${esc(row.id)}">Normalizza nome</button>`:''}`]),{sort:view.sort});}

function resetAccount(){if(view.owner!==owner()){Object.assign(view,{owner:owner(),rows:[],loaded:false,loading:false,error:'',query:'',archived:false,filters:{},page:0,size:defaultPageSize(),sort:null});}}
async function loadClients(){
 if(view.loading)return;resetAccount();const account=owner(),revision=view.revision;view.loading=true;view.error='';
 try{const rows=await rpc('clients_list');if(owner()!==account||view.revision!==revision)return;view.rows=rows;view.loaded=true;}catch(error){if(owner()===account){view.error=error.message;view.loaded=true;}}
 finally{if(owner()===account){view.loading=false;if(state.page==='clients')redraw();}}
}
export function clientsView(){
 resetAccount();
 const agents=[...new Map(view.rows.filter(row=>row.agent_id).map(row=>[row.agent_id,row.agent_label||row.agent_id])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'it'));
 return localizedHtml`<div class="page-head"><div><div class="eyebrow">BACKOFFICE / ANAGRAFICHE</div><h1>Clienti</h1><p>Recapiti e dati principali, collegati ai clienti degli ordini.</p></div><div class="actions"><button type="button" data-clients-refresh>Aggiorna</button>${isAdmin()?uiMarkup('<button type="button" class="primary" data-client-new>＋ Nuovo cliente</button>'):''}</div></div><section class="panel"><div class="filters"><label>Cerca cliente o recapito<input type="search" id="clients-search" value="${esc(view.query)}" placeholder="Nome, referente, email, città…" aria-controls="clients-results"></label>${clientFilter('agent','Agente',[["missing",uiText(['Senza agente'])],...agents])}${clientFilter('country','Paese',clientFilterOptions('paese'))}${clientFilter('nationality','Nazionalità',clientFilterOptions('nazionalita'))}${clientFilter('orders','Ordini',[["with",uiText(['Con ordini'])],["without",uiText(['Senza ordini'])]])}${clientFilter('contact','Recapiti mancanti',[["email",uiText(['Senza email'])],["phone",uiText(['Senza telefono o cellulare'])],["all",uiText(['Senza recapiti'])]])}<label class="check"><input type="checkbox" id="clients-archived" ${view.archived?'checked':''}>Mostra clienti archiviati</label><button type="button" data-clients-clear>Azzera filtri</button></div><div id="clients-results" data-no-pagination>${clientsResults()}</div></section>`;
}

export function bindClients(root,render){
 if(state.page!=='clients'||!root)return;
 const account=owner();
 redraw=(preservePage=true)=>{
  const restoreScroll=captureDockScroll(root),left=root.querySelector('.table-wrap')?.scrollLeft||0;
  if(!preservePage)view.page=0;
  if(!preservePage&&root.querySelector('#clients-results')){root.querySelector('#clients-results').innerHTML=clientsResults();bindClientRows(root);}else render();
  if(state.page!=='clients'||owner()!==account)return;
  const wrap=root.querySelector('.table-wrap');if(wrap)wrap.scrollLeft=left;
  restoreScroll();
 };
 if(!view.loaded&&!view.loading)void loadClients();
 root.querySelector('[data-clients-refresh]')?.addEventListener('click',()=>loadClients());
 root.querySelector('[data-client-new]')?.addEventListener('click',()=>clientDialog());
 let searchTimer;
 const updateResults=()=>{clearTimeout(searchTimer);if(state.page==='clients'&&owner()===account&&root.querySelector('#clients-search')===search)redraw(false);};
 const search=root.querySelector('#clients-search');
 search?.addEventListener('input',event=>{view.query=event.target.value;clearTimeout(searchTimer);if(!event.isComposing)searchTimer=setTimeout(updateResults,180);});
 search?.addEventListener('compositionend',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(updateResults,180);});
 root.querySelector('#clients-archived')?.addEventListener('change',event=>{view.archived=event.target.checked;updateResults();});
 root.querySelectorAll('[data-clients-filter]').forEach(select=>select.addEventListener('change',()=>{view.filters[select.dataset.clientsFilter]=select.value;updateResults();}));
 root.querySelector('[data-clients-clear]')?.addEventListener('click',()=>{view.query='';view.archived=false;view.filters={};search.value='';root.querySelector('#clients-archived').checked=false;root.querySelectorAll('[data-clients-filter]').forEach(select=>select.value='');updateResults();});
 bindClientRows(root);
}
function bindClientRows(root){
 const results=root.querySelector('#clients-results');
 const refresh=()=>{const left=results.querySelector('.table-wrap')?.scrollLeft||0;results.innerHTML=clientsResults();bindClientRows(root);const wrap=results.querySelector('.table-wrap');if(wrap)wrap.scrollLeft=left;};
 results.querySelectorAll('[data-table-sort]').forEach(button=>button.onclick=event=>{event.stopPropagation();const column=Number(button.dataset.tableSort);view.sort={column,direction:view.sort?.column===column&&view.sort.direction==='asc'?'desc':'asc'};view.page=0;refresh();});
 results.querySelectorAll('[data-clients-page]').forEach(button=>button.onclick=()=>{view.page=Number(button.dataset.clientsPage);refresh();});
 results.querySelector('[data-clients-size]')?.addEventListener('change',event=>{const first=view.page*view.size;view.size=Number(event.target.value);view.page=Math.floor(first/view.size);refresh();});
 results.querySelector('[data-clients-default]')?.addEventListener('click',()=>toast(saveDefaultPageSize(view.size)?'Predefinito salvato':'Impossibile salvare la preferenza su questo dispositivo.'));

 root.querySelectorAll('[data-client-open]').forEach(button=>button.onclick=()=>clientDialog(view.rows.find(row=>row.id===button.dataset.clientOpen)));
 root.querySelectorAll('[data-client-normalize]').forEach(button=>button.onclick=()=>normalize(button.dataset.clientNormalize,{}, {onCancel:()=>$('#modal').close(),onApplied:async()=>{$('#modal').close();await loadClients();}}));
}

export function clientOrders(client,orders=[],catalogs=[]){
 if(!client)return [];
 const names=new Set([norm(client.name)]),byId=new Map(catalogs.filter(value=>value.field==='CLIENTE').map(value=>[value.id,value]));
 for(const value of byId.values()){
  let current=value;const visited=new Set();
  while(current?.canonical_id&&!visited.has(current.id)){visited.add(current.id);current=byId.get(current.canonical_id);}
  if(value.id===client.id||current?.id===client.id)names.add(norm(value.label));
 }
 names.delete('');return sortOrders(orders.filter(order=>names.has(norm(order.fields?.CLIENTE))),'ORDINE','desc');
}
export function clientOrdersHtml(client,orders,catalogs,colors={}){
 const rows=clientOrders(client,orders,catalogs);
 return localizedHtml`<section id="client-orders" class="client-orders"><h3>Ordini del cliente <span class="badge gray">${rows.length}</span></h3><p class="subtle">Elenco limitato agli ordini del periodo caricato.</p><p id="client-order-navigation-error" role="alert" hidden></p>${rows.length?table(['Ordine','Data','Tipo ordine','Stato montaggio','Stato telaio','Modello','Telaio'],rows.map(order=>{const fields=order.fields;return [localizedHtml`<button type="button" class="client-order-link" data-order="${esc(order.id)}" aria-label="Apri ordine ${esc(fields.ORDINE)}">#${esc(fields.ORDINE)}</button>`,esc(fields.DATA),esc(fields.TIPO),statusBadge('S',fields.S,colors),statusBadge('STATO TELAIO',fields['STATO TELAIO'],colors,true),esc(fields.MODELLO),esc(fields.TELAIO)];})):uiMarkup('<p class="subtle">Nessun ordine associato a questo cliente tra quelli caricati.</p>')}</section>`;
}

function clientDialog(row){if(!state.allOrdersLoaded)return run(async()=>{await ensureAllOrders();return clientDialog(row);});
 const editable=isAdmin(),details=row?.details||{};
 openDialog(row?'Cliente · '+row.name:'Nuovo cliente',localizedHtml`<p class="subtle">${labelHtml(row?'Per cambiare o accorpare la ragione sociale usa Normalizza nome nell’elenco: vengono aggiornati anche gli ordini.':'Il nuovo cliente sarà disponibile anche nella selezione Cliente degli ordini.')}</p><form id="client-details-form"><div class="form-grid"><label class="wide">Ragione sociale<input name="name" value="${esc(row?.name||'')}" maxlength="1000" required ${row?'readonly':''} ${editable?'':'disabled'}></label><label>Agente di riferimento<select name="agent_id" ${editable?'':'disabled'}><option value="">— Nessun agente predefinito —</option>${(state.data.catalogs?.values||[]).filter(v=>v.field==='AGENTE'&&v.status==='approved').sort((a,b)=>a.label.localeCompare(b.label,'it')).map(v=>localizedHtml`<option value="${v.id}" ${v.id===row?.agent_id?'selected':''}>${esc(v.label)}</option>`).join('')}</select><small>Viene proposto quando scegli questo cliente in un ordine.</small></label>${CLIENT_CONTACT_FIELDS.map(([key,label])=>key==='note'?localizedHtml`<label class="wide">Note<textarea name="${key}" maxlength="4000" ${editable?'':'disabled'}>${(esc(details[key]||''))}</textarea></label>`:input(label,key,details[key]||'',key==='email'?'email':'text').replace('<input',`<input ${key==='nazionalita'?'maxlength="100" ':''}${editable?'':'disabled'}`)).join('')}${clientInstructionsEditor(row?.instructions||[],(state.data.catalogs?.values||[]).filter(v=>v.field==='TIPO'&&v.status==='approved').map(v=>v.label),editable)}<label class="check wide"><input type="checkbox" name="archiviato" value="SI" ${details.archiviato==='SI'?'checked':''} ${editable?'':'disabled'}>Cliente archiviato (gli ordini restano disponibili)</label></div></form>${row&&workshopAccess(state.data?.profile).view?uiMarkup('<button type="button" data-client-workshop>OFFICINA · Bici e schede del cliente</button>'):''}${row?clientOrdersHtml(row,state.data.orders,state.data.catalogs?.values,state.data.settings?.status_label_colors):''}`,editable?uiMarkup('<button type="submit" form="client-details-form" class="primary">Salva cliente</button>'):'');
 const form=$('#client-details-form');bindClientInstructionsEditor(form,editable);const baseline=Object.fromEntries(new FormData(form));
 $('#modal [data-client-workshop]')?.addEventListener('click',()=>{const current=Object.fromEntries(new FormData(form));if(JSON.stringify(current)!==JSON.stringify(baseline)){toast('Salva le modifiche del cliente prima di aprire OFFICINA.');return;}openClientWorkshop(row);});
 $('#client-orders')?.addEventListener('click',event=>{if(!event.target.closest('[data-order]'))return;const current=Object.fromEntries(new FormData(form));if(Object.keys({...baseline,...current}).some(key=>String(current[key]??'')!==String(baseline[key]??''))){event.preventDefault();event.stopPropagation();const message=$('#client-order-navigation-error');message.hidden=false;message.className='alert';setInterfaceText(message,uiText(["Salva le modifiche della scheda cliente prima di aprire un ordine."]));message.scrollIntoView({block:'nearest'});}});
 if(!editable)return;
 $('#client-details-form').onsubmit=event=>{event.preventDefault();run(async()=>{
  const values=Object.fromEntries(new FormData(form)),name=values.name,agent_id=values.agent_id;const instructions=JSON.parse(values.client_instructions||'[]');delete values.client_instructions;delete values.name;delete values.agent_id;values.archiviato=values.archiviato||'';
  const account=owner(),canonical=id=>{const visited=new Set();let value=id;while(value&&!visited.has(value)){visited.add(value);const next=state.data.catalogs.values.find(v=>v.id===value)?.canonical_id;if(!next)break;value=next;}return value;};
  let result;form.inert=true;
  try{result=await saveClientVerified({id:row?.id||null,name,version:row?.version||0,agent_id:agent_id||null,details:values,instructions},{save:p=>rpc('client_save',p),read:()=>rpc('clients_list'),canonical});}
  catch(error){if(error.latestClient&&form.isConnected&&owner()===account){let reload=form.querySelector('[data-client-reload]');if(!reload){reload=document.createElement('button');reload.type='button';reload.dataset.clientReload='';setInterfaceText(reload,uiText(["Ricarica scheda e scarta queste modifiche"]));form.append(reload);}reload.onclick=()=>clientDialog(error.latestClient);}throw error;}
  finally{if(form.isConnected)form.inert=false;}
  if(owner()!==account)return;
  const agent=state.data.catalogs.values.find(v=>v.id===canonical(agent_id)),saved=result.client||{...row,id:result.id,name:result.name||name.trim(),version:result.version,status:row?.status||'pending',instructions,details:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,String(v).trim()])),agent_id:agent?.id||null,agent_label:agent?.label||null};
  // Update the acknowledged version and client-agent defaults without reloading every order.
  view.revision++;view.rows=view.rows.some(v=>v.id===saved.id)?view.rows.map(v=>v.id===saved.id?saved:v):[...view.rows,saved];view.loaded=true;view.error='';
  state.data.client_instructions={...(state.data.client_instructions||{}),[catalogNameKey(saved.name)]:saved.instructions||instructions};
  for(const alias of state.data.catalogs.values.filter(v=>v.field==='CLIENTE'&&canonical(v.id)===saved.id))state.data.client_instructions[catalogNameKey(alias.label)]=saved.instructions||instructions;
  state.data.client_agents=(state.data.client_agents||[]).filter(v=>v.client_id!==saved.id);
  if(saved.agent_id)state.data.client_agents.push({client_id:saved.id,name:saved.name,agent_id:saved.agent_id,agent:saved.agent_label});
  if(!state.data.catalogs.values.some(v=>v.id===saved.id))state.data.catalogs.values.push({id:saved.id,field:'CLIENTE',label:saved.name,status:saved.status,version:1,uses:0,variants:0});
  if(form.isConnected){$('#modal').close();}if(state.page==='clients')redraw();
  toast(result.verified?'Salvataggio verificato: i dati richiesti sono già presenti.':'Scheda cliente salvata.');
 },$('#modal button[form="client-details-form"]'));};
}
