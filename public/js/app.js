/** Responsabilità del modulo: Avvio, navigazione e collegamento degli eventi UI; conserva bozze e identità dei form durante gli aggiornamenti.
 * API principali: render.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {isPasswordRecovery} from './session-client.js';
import {syncOrderWindows} from './order-windows.js';
import {orderPageSize,setOrderPageSize,saveDefaultPageSize,configurePageSizeAccount} from './page-size-preference.js';
configurePageSizeAccount(()=>state.data?.profile?.email);
import {beginOperationProgress} from './operation-progress.js';
import {installListPagination} from './list-pagination.js';

import {createBackgroundRefresh} from './background-refresh.js';
import {archivedCommunicationHtml} from './order-communications.js';
import {orderRowPreferenceDialog} from './order-row-preference.js';

import {workQueueButton,refreshWorkQueueBadge} from './work-queue-badge.js';
import {directInboxButton,refreshDirectInbox} from './direct-inbox.js';
import {refreshTaskCommunications} from './todo-communications.js';
import {installLanguages,labelHtml,languageFlags,languageSelect,localizedHtml,setInterfaceText,setUiAttribute,translate,uiMarkup,uiText,useLanguageAccount} from './i18n.js';
import {bindWorkshop} from './workshop.js';
import {orderLoadPickerHtml,openOrderLoadPicker}from './order-load-picker.js';
import {backupNoticeHtml,openBackupLog,startBackupMonitor} from './backup-log.js';
import {openUserActivity,closeUserActivity} from './user-activity.js';
import {loadModule} from './network-request.js';
import {retireOfflineWorker} from './retire-offline.js';
import {bindRoleSectionRead} from './role-section-read.js';
import {bindVirtualLabSync} from './virtual-lab-sync.js';
import {startReleaseUpdates} from './release-updates.js';
import releaseConfig from '../config.js';
import {registerUpdateGuard} from './update-safety.js';
import {captureDockScroll} from './dock-scroll.js';
import {resetLabReadFilters} from './virtual-lab-read-filters.js';
import {componentStatsFilters,resetComponentStatsFilters} from './component-stats-filters.js';
import {bindMaterialNeeds,resetMaterialNeedsControls} from './material-needs-loader.js';
import {resetVirtualLabFilters} from './virtual-lab-filters.js';
import {bindVirtualLab} from './virtual-lab.js';
import {colorThemeControl} from './color-theme-control.js';
import {resetMaterialFilters} from './material-filters.js';
import {selectionFilters,resetGroupNeedsFilters,clearInitialGroupFrameFilter} from './group-needs-filters.js';
import {openDeliveryUrgency} from './order-delivery-urgency.js';
import {installResponsiveTables} from './responsive-tables.js';
import {demoActive,stopDemo} from './demo.js';
import {rolePermissionsDialog,roleLabel,canUseCommunications,permitted} from './role-permissions.js';
import {bindOrderColumns} from './order-columns.js';
import {configureMessageDock,updateMessageDock,toggleMessageDock} from './message-dock.js';
import {animatePageSurface,installMotion,motionAllowed,refreshMotion} from './interface-motion.js';
import {orderAreaTarget,jumpToOrderArea} from './order-area-navigation.js';
import {messageTopbarHtml} from './message-topbar.js';
import {bindOrderFilterPanel,resetOrderFilterPanel,releaseOrderFilterPanel} from './order-filter-panel.js';
import {databaseStatisticsDialog} from './database-statistics.js';
import {configureConversations,bindAgentInbox,openAgentDeepLink,orderInformationRequestCounts,refreshAgentThreads,unreadAgentThreads,refreshOrderCommunicationBadges} from './agent-threads.js';
import {refreshUnreadTodos,resetTodoUnread} from './todo-unread.js';
import {configureTodoDock,updateTodoDock,toggleTodoDock} from './todo-dock.js';
import {gmailSettingsDialog,consumeGmailResult} from './gmail-settings.js';
import {installHints,refreshHintMode} from './context-hints.js';
import {mergeOrderCommunications,refreshCommunications} from './communications-state.js';
import {bindAutomations}from './automations.js';
import {bindClients} from './clients.js';
import {statusColorsDialog} from './status-colors.js';
import {displayFieldValue} from './operational-status.js';
import {resetOrderViewSession} from './order-view-model.js';
import {orderCsvRecords} from './order-results.js';
import {saveOrderViewDialog,manageOrderViews,bindOrderViews} from './order-saved-views.js';
import {bindAnalytics} from './analytics-page.js';
import {applySidebarLayout,toggleSidebar,toggleSidebarPin} from './layout.js';
import {icon} from './icons.js';
import {refreshOrderTodoBadges,refreshTodoCommunications,bindTodos,todoDialog,refreshAssignedWorkTodos,todoNewCountHtml,refreshTodoUnreadMarkers,refreshLinkedTodoCards} from './order-todos.js';
import {decorateSearchInputs,searchMatches} from './text-search.js';
import {bindOrderRows,releaseOrderRows,toggleOrderRow,expandAllOrderRows,applySavedOrderRows} from './order-rows.js';
import {orderTypesDialog} from './order-type-settings.js';
import {configureSyncReview,bindSyncReview,startSyncReview} from './sync-review.js';
import {openOrderFilter} from './order-filters.js';
import {configureNormalization,bindNormalization,refreshCatalogHistory} from './normalization.js';
import {ensureAllOrders,loadOrder,resetOrderLoadFrom,client,authRequest,state,rpc,refresh,refreshOrderVisibility,refreshCatalogs,operationHealth,verifyPendingOperations,isAdmin,isReadOnly,isTestEnvironment,canMoney} from './data.js';
import {esc,csv,EDIT_FIELDS,orderFieldLabel} from './domain.js';
import {visibleNav,content,filteredOrders,filteredGroupNeeds,usersSettingsHtml,mobileOrderLayout} from './views.js';
import {configureForms,orderDialog,contactDialog,receiveDialog,accessDialog,mailSettings,conflictDialog,importDialog,pdfReport,mailCheck,connectionDialog,mailDialog,materialUpdateMailDialog,summaryDialog,prepareInternalMessageEmail} from './forms-loader.js';
import {installViewportMenus} from './viewport-menu.js';
import {$,run,toast,showError,download,openDialog} from './ui.js';
document.addEventListener('click',event=>{const button=event.target.closest?.('[data-copy-missing]');if(!button)return;event.preventDefault();event.stopPropagation();void run(async()=>{await navigator.clipboard.writeText(button.dataset.copyMissing);toast('Copiato.');},button);});
installViewportMenus();installHints();installMotion();installResponsiveTables();installListPagination();startBackupMonitor();
void Promise.resolve(retireOfflineWorker(releaseConfig.environment)).catch(()=>{});
function operationNoticeContent(){if(!state.data)return '';const h=operationHealth()||{};return h.pending?uiMarkup('<div class="alert">Operazione con esito da verificare. Non duplicarla. <button type="button" data-action="verify-operations">Verifica esito</button></div>'):h.refreshBlocked?uiMarkup('<div class="alert">La modifica è già salvata; l’aggiornamento dei dati non è riuscito. <button type="button" data-action="refresh">Aggiorna dati</button></div>'):h.catalogsStale?uiMarkup('<div class="alert">Ordine salvato; cataloghi da aggiornare. <button type="button" data-action="refresh-catalogs">Aggiorna cataloghi</button></div>'):'';}
const operationNoticeHtml=()=>localizedHtml(["<div id=\"operation-notice\" role=\"status\">","</div>"],operationNoticeContent());
document.addEventListener('om-operation-status',()=>{const notice=$('#operation-notice');if(notice){const content=operationNoticeContent();if(content&&notice.querySelector('[aria-busy="true"]'))return;notice.innerHTML=content;}});
let searchTimer,mode=isPasswordRecovery()?'password':'login';
let gmailNotice=consumeGmailResult();
const testBanner=()=>demoActive()?uiMarkup('<div class="test-environment-banner" role="status"><strong>MODALITÀ DEMO</strong> · Dati inventati · Modifiche temporanee · Email e servizi esterni simulati · <button type="button" data-action="demo-presentation">Presentazione DEMO</button></div>'):isTestEnvironment()?uiMarkup('<div class="test-environment-banner" role="status"><strong>AMBIENTE TEST</strong> · Dati separati dalla produzione · Email e Google disattivati</div>'):'';
configureForms(render,renderContent);
configureMessageDock({onOrder:id=>orderDialog(id),prepareEmail:(orderId,message,thread)=>prepareInternalMessageEmail(orderId,message,thread,()=>{void refreshAgentThreads().then(renderContent).catch(showError);})});
configureTodoDock({onChanged:()=>{if(state.page==='todos')refreshTodoCommunications($('#page'),renderContent);else if(['orders','work','virtual-lab'].includes(state.page))renderContent();},onOrder:id=>orderDialog(id)});
configureConversations({openOrder:id=>orderDialog(id),prepareEmail:(orderId,message,thread)=>prepareInternalMessageEmail(orderId,message,thread,()=>{void refreshAgentThreads().then(renderContent).catch(showError);})});
const refreshTodoSurfaces=()=>{refreshOrderTodoBadges();updateTodoDock();if(state.page==='todos')refreshTodoCommunications($('#page'),renderContent);};
let informationFilterIds='';
document.addEventListener('om-communications-changed',()=>{refreshTodoSurfaces();refreshOrderCommunicationBadges();updateMessageDock();const ids=state.onlyInformationRequests?[...orderInformationRequestCounts().keys()].sort().join():'';if(ids!==informationFilterIds){informationFilterIds=ids;if(state.onlyInformationRequests&&['orders','work'].includes(state.page))renderContent();}});
document.addEventListener('om-assigned-work-todos-updated',()=>{refreshTodoSurfaces();if(['orders','virtual-lab'].includes(state.page))renderContent();});
document.addEventListener('om-todo-unread-changed',event=>{
 const rows=event.detail.rows;
 if(rows.length){
  refreshTodoSurfaces();
  refreshLinkedTodoCards($('#modal'),rows,renderContent);
 }
 refreshTodoUnreadMarkers();
});
configureSyncReview(render);
configureNormalization(render);
async function login(){const{startPresentationDemo}=await import('./demo-scenarios.js');state.data=startPresentationDemo();state.allOrdersLoaded=true;state.page='orders';render();}
let renderedPage='',renderedAccount='';
installLanguages();
export function render(){syncOrderWindows(state.data?.profile);if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('om-access-context'));if(state.data&&state.page!=='orders'&&!state.allOrdersLoaded){const page=state.page;void run(async()=>{await ensureAllOrders();if(state.page===page)render();});return;}useLanguageAccount(state.data?.profile?.email);releaseOrderFilterPanel();const account=state.data?.profile?.email||'',restore=state.page===renderedPage&&account===renderedAccount?captureDockScroll($('#app')):()=>{};renderedPage=state.page;renderedAccount=account;releaseOrderRows();if(!state.data){login();return;}void refreshUnreadTodos(true).catch(()=>{});void Promise.resolve(refreshWorkQueueBadge()).catch(()=>{});if(!visibleNav().some(([p])=>p===state.page))state.page='orders';const navigation=visibleNav(),navGroup=p=>['orders','workshop','virtual-lab','virtual-lab-sync','todos','materials','groups','material-needs'].includes(p)?'Operatività':['reports','mail','agent-requests','clients','contacts'].includes(p)?'Ufficio':'Gestione';const name=state.data.profile.email.split('@')[0];$('#app').innerHTML=localizedHtml`${testBanner()}${operationNoticeHtml()}<div class="shell"><aside class="sidebar" id="workspace-sidebar">${languageFlags()}<button class="sidebar-close" data-action="menu" aria-label="Chiudi menu">×</button><button type="button" class="sidebar-pin" data-action="sidebar-pin" data-sidebar-pin aria-pressed="true" data-hint="Blocca il menu aperto. Quando è sbloccato, avvicina il mouse al bordo sinistro per aprirlo.">📌 Menu bloccato</button><div class="brand"><img class="brand-logo" src="/assets/officine-mattio-logo.svg" alt="Officine Mattio" width="283" height="52"><span>GESTIONALE OPERATIVO</span></div><nav class="nav" aria-label="Navigazione principale">${navigation.map(([p,i,t],index)=>localizedHtml`${index===0||navGroup(p)!==navGroup(navigation[index-1][0])?localizedHtml`<span class="nav-section-label">${labelHtml(navGroup(p))}</span>`:''}<button data-view="${p}" class="${state.page===p?'active':''}"><i aria-hidden="true">${icon(p,'nav-symbol')}</i>${labelHtml(t)}${p==='agent-requests'?localizedHtml`<span class="agent-unread-count" data-agent-unread ${unreadAgentThreads()?'':'hidden'}>${unreadAgentThreads()}</span>`:''}${p==='todos'?todoNewCountHtml():''}</button>`).join('')}</nav>${isAdmin()&&permitted('view:settings')?localizedHtml`<div data-backup-notice>${backupNoticeHtml(state.data.backup_status)}</div>`:''}<div class="sidebar-bottom"><small class="software-version">${esc(releaseConfig.release)}<br>${esc(releaseConfig.publishedAt?new Date(releaseConfig.publishedAt).toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'')}</small>${colorThemeControl()}${esc(state.data.profile.email)}<br>${labelHtml(roleLabel(state.data.profile.role))}${isReadOnly()?uiMarkup('<br><strong>SOLA LETTURA</strong>'):''}<button data-action="logout">Ripristina DEMO</button></div></aside><main class="main"><header class="topbar"><div class="top-actions"><button class="mobile-menu sidebar-toggle" data-action="menu" aria-controls="workspace-sidebar" aria-label="Nascondi barra laterale">☰</button><p>WORKSPACE / ${labelHtml(visibleNav().find(([p])=>p===state.page)?.[2].toUpperCase())}</p></div><div class="top-actions"><details class="user-menu"><summary><span class="dot"></span>${esc(name)}</summary><div class="user-menu-panel">${languageSelect()}<button type="button" data-action="daily-activity">Il mio riepilogo giornaliero</button><button type="button" data-action="logout">${labelHtml("Ripristina DEMO")}</button></div></details>${permitted('view:todos')?uiMarkup('<button type="button" class="todo-dock-toggle" data-action="todo-dock" aria-expanded="false" aria-controls="todo-dock" data-hint="Apri i ToDo in un pannello laterale che resta visibile mentre lavori, anche dentro un ordine.">ToDo</button>'):''}${workQueueButton()}${directInboxButton()}${canUseCommunications()&&permitted('view:agent-requests')?messageTopbarHtml(state.data.agent_threads||[]):''}${permitted('view:todos')?uiMarkup('<button data-action="todo-new">＋ Da fare</button>'):''}<button type="button" class="context-help-toggle" data-help-toggle aria-label="Aiuto sui comandi" aria-pressed="false">?</button><button data-action="refresh">↻ Aggiorna</button></div></header><div id="page">${content()}</div></main></div>`;applySidebarLayout();bindPage();restore();openAgentDeepLink(orderDialog);if(gmailNotice){const notice=gmailNotice;gmailNotice='';void gmailSettingsDialog(notice);}}
function renderContent({preserveScroll=true}={}){if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('om-access-context'));releaseOrderFilterPanel();const restore=preserveScroll?captureDockScroll($('#page')):null;releaseOrderRows();const el=$('#page'),active=document.activeElement,keep=el?.contains(active)&&active.matches('input[id*=search],input[id*=query],#order-age-days')?active:null;if(el){if(keep){const template=document.createElement('template');template.innerHTML=content();patchSearchResults(el,template.content,keep);}else el.innerHTML=content();}bindPage();restore?.();}
function patchSearchResults(current,next,keep){const desired=[...next.childNodes];for(let i=0;i<desired.length;i++){const old=current.childNodes[i],fresh=desired[i];if(old===keep)continue;if(old?.contains?.(keep)&&old.nodeType===1&&fresh.nodeType===1&&old.tagName===fresh.tagName){patchSearchResults(old,fresh,keep);}else if(old)old.replaceWith(fresh);else current.append(fresh);}while(current.childNodes.length>desired.length)current.lastChild.remove();}
function bindPage(){document.querySelectorAll('[data-save-page-size]').forEach(button=>button.onclick=()=>{if(saveDefaultPageSize(orderPageSize()))toast('Numero di voci predefinito salvato.');else toast('Impossibile salvare la preferenza su questo dispositivo.');});document.querySelectorAll('[data-order-page-size]').forEach(select=>select.onchange=()=>{const first=state.pageNumber*orderPageSize();setOrderPageSize(select.value);state.pageNumber=Math.floor(first/orderPageSize());renderContent();});bindWorkshop($('#page'),renderContent);document.querySelectorAll('[data-order-load-picker]').forEach(button=>button.onclick=()=>openOrderLoadPicker(render));bindRoleSectionRead($('#page'),renderContent);bindVirtualLabSync($('#page'),renderContent,async id=>{await orderDialog(id);jumpToOrderArea('bike');});bindMaterialNeeds($('#page'),renderContent,()=>filteredOrders(componentStatsFilters()));bindVirtualLab($('#page'),renderContent);document.querySelector?.('[data-delivery-urgency]')?.addEventListener('click',()=>openDeliveryUrgency(renderContent,selectionFilters()));refreshMotion({page:state.page,account:state.data?.profile?.email});const summarySearch=$('#summary-order-search');if(summarySearch){const select=$('#summary-order'),options=[...select.options].map(o=>({value:o.value,text:o.textContent}));summarySearch.oninput=e=>{const selected=select.value,visible=options.filter(o=>!o.value||searchMatches(e.target.value,[o.text,state.data.orders.find(order=>order.id===o.value)?.fields.TELAIO]));select.replaceChildren(...visible.map(o=>new Option(o.text,o.value,false,o.value===selected)));if(!visible.some(o=>o.value===selected))select.value='';};}bindOrderFilterPanel($('#page'));document.querySelector?.('[data-information-request-filter]')?.addEventListener('change',e=>{const filters=selectionFilters();filters.onlyInformationRequests=e.target.checked;filters.pageNumber=0;renderContent();});bindAgentInbox($('#page'),id=>run(()=>orderDialog(id)),{prepareEmail:(orderId,message,thread)=>prepareInternalMessageEmail(orderId,message,thread,()=>{void refreshAgentThreads().then(renderContent).catch(showError);})});updateTodoDock();updateMessageDock();refreshHintMode();bindAutomations($('#page'),renderContent);bindClients($('#page'),renderContent);bindOrderViews(renderContent,filteredOrders);bindOrderColumns(renderContent,{save:()=>saveOrderViewDialog(renderContent),manage:()=>manageOrderViews(renderContent)});if(state.page==='reports')bindAnalytics(id=>run(()=>orderDialog(id)));decorateSearchInputs();bindTodos($('#page')||document,render);if(isReadOnly())document.querySelectorAll('[data-prepare-summary],[data-contact],[data-access],[data-receive],[data-conflict],[data-mail-check],[data-task-mail],[data-action=\"new-order\"],[data-action=\"import-csv\"],[data-action=\"sync\"],[data-action=\"mail-settings\"],[data-action=\"order-types\"],[data-action=\"frame-status-colors\"],[data-action=\"operational-status-colors\"],[data-action=\"kreta-status-colors\"],[data-action=\"box-status-colors\"],[data-action=\"connection\"]').forEach(el=>{el.disabled=true;setUiAttribute(el,"title",uiText(["Accesso temporaneamente in sola lettura"]));});bindOrderRows();bindNormalization();bindSyncReview();document.querySelectorAll('[data-multi-filter]').forEach(b=>b.onclick=()=>openOrderFilter(b.dataset.multiFilter,renderContent,selectionFilters()));document.querySelectorAll('[data-order-date-range]').forEach(input=>input.onchange=()=>{if(!input.reportValidity())return;const selection=selectionFilters();const field=input.dataset.orderDateRange;selection[field]=input.value;selection.pageNumber=0;renderContent();document.querySelector('[data-order-date-range="'+field+'"]')?.focus({preventScroll:true});});const age=$('#order-age-days');if(age)age.oninput=()=>{if(!age.validity.valid)return;selectionFilters().olderThanDays=age.value===''?'':String(age.valueAsNumber);selectionFilters().pageNumber=0;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{const left=age.closest('.order-filter-values')?.scrollLeft||0;renderContent();const next=$('#order-age-days');if(next){next.closest('.order-filter-values').scrollLeft=left;next.focus({preventScroll:true});}},180);};$('[data-clear-material-search]')?.addEventListener('click',()=>{selectionFilters().query='';renderContent();});const search=$('#order-search,#material-search');if(search)search.oninput=e=>{const selection=selectionFilters();selection.query=e.target.value;if(state.page!=='materials'&&!selection.query.trim())state.searchAllOrders=false;selection.pageNumber=0;clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(search.isConnected&&['orders','work','groups','virtual-lab','material-needs','materials','virtual-lab-sync'].includes(state.page))renderContent();},180);};document.querySelectorAll('[data-filter-key]').forEach(s=>s.onchange=()=>{state[s.dataset.filterKey]=s.value;state.pageNumber=0;renderContent();});$('#report-agent')?.addEventListener('change',e=>{state.reportAgent=e.target.value;renderContent();});$('#report-month')?.addEventListener('change',e=>{if(e.target.value){state.month=e.target.value;renderContent();}});}

function toggleWorkFilter(key){
 const filters=selectionFilters();
 const active=!filters[key];
 filters.onlyWorkReview=key==='onlyWorkReview'&&active;
 filters.onlyWorkPending=key==='onlyWorkPending'&&active;
 filters.pageNumber=0;
 renderContent();
}
const actions={'work-queue':async()=>{const{openWorkQueue}=await loadModule(()=>import('./work-queue.js'));return openWorkQueue({openOrder:orderDialog});},'frame-swap':async()=>{const{frameSwapDialog}=await loadModule(()=>import('./frame-swap.js'));return frameSwapDialog(renderContent);},'daily-activity':async()=>{const {dailyActivityDialog}=await loadModule(()=>import('./daily-activity-dialog.js'));dailyActivityDialog();},
'load-more-orders':()=>{
 if(!mobileOrderLayout())return;
 state.pageNumber++;
 renderContent();
 (document.querySelector('[data-action="load-more-orders"]')||$('#order-results'))?.focus({preventScroll:true});
},
'verify-operations':async()=>{await verifyPendingOperations();renderContent();toast('Esito verificato: operazione salvata. Controlla i dati aggiornati prima di modificare ancora.');},
'refresh-catalogs':async()=>{await refreshCatalogs();},
'message-dock':()=>{if(!permitted('view:agent-requests'))throw Error('Sezione messaggi non abilitata per il tuo ruolo.');toggleMessageDock();},
'database-stats':databaseStatisticsDialog,
'backup-log':openBackupLog,
'settings-users':()=>{if(isAdmin()&&permitted('view:settings'))openDialog('Utenti e ruoli',usersSettingsHtml());},
'manage-roles':()=>{if(isAdmin()&&permitted('view:settings'))rolePermissionsDialog(renderContent);},
'menu':toggleSidebar,'sidebar-pin':toggleSidebarPin,
'new-order':()=>orderDialog(),
 'todo-dock':toggleTodoDock,
 'todo-new':()=>todoDialog('','',render),
'order-row-preference':()=>orderRowPreferenceDialog(renderContent),
'apply-saved-order-rows':()=>applySavedOrderRows(),
'expand-all-orders':()=>expandAllOrderRows(true),
'collapse-all-orders':()=>expandAllOrderRows(false),
'search-all-orders':async()=>{await ensureAllOrders();if(state.page!=='orders'||!state.query.trim())return;state.searchAllOrders=true;state.pageNumber=0;renderContent();},
'work-review-filter':()=>toggleWorkFilter('onlyWorkReview'),
'work-pending-filter':()=>toggleWorkFilter('onlyWorkPending'),
'demo-presentation':async()=>{if(demoActive())(await import('./demo-presentation.js')).demoPresentation();},
'blank-assembly':()=>run(async()=>{const {blankAssemblyDialog}=await import('./blank-assembly-dialog.js');await blankAssemblyDialog();}),
'clear-filters':()=>{if(state.page==='materials'){resetMaterialFilters(selectionFilters().status);renderContent();return;}state.searchAllOrders=false;if(state.page==='material-needs'){resetComponentStatsFilters();resetMaterialNeedsControls();renderContent();return;}if(state.page==='virtual-lab-sync'){resetLabReadFilters();renderContent();return;}if(state.page==='virtual-lab'){resetVirtualLabFilters();renderContent();return;}if(state.page==='groups'){resetGroupNeedsFilters();renderContent();return;}state.viewIncludedOrderIds=[];state.onlyInformationRequests=false;state.includeCancelled=false;state.nonconformityFilter='';state.hasDelivery=false;state.onlyUrgentOrders=false;state.onlyWorkReview=false;state.onlyWorkPending=false;state.orderExclusions={};state.selectedOrderIds=[];state.onlySelectedOrders=false;state.activeOrderViewIds={...state.activeOrderViewIds,[state.page]:''};state.query='';state.olderThanDays='';state.orderDateFrom='';state.orderDateTo='';for(const key of ['agent','kind','frame','model','group','orderStatus','boxCreated','operationalStatus','saleStatus','assembler','packer'])state[key]=[];state.filter='all';state.workFilter='all';state.pageNumber=0;renderContent();},
'refresh':async()=>{await refresh();render();toast('Dati aggiornati.');},
'logout':async()=>{if(demoActive()){stopDemo();state.data=null;login();return;}const result=await authRequest('signOut',{scope:isTestEnvironment()?'local':'global'});if(result.error)throw result.error;sessionStorage.removeItem('om-auto-sync');state.data=null;login();},
'sync':()=>startSyncReview(),
'selected-orders-virtual-lab':async()=>{const {verifySelectedLab}=await loadModule(()=>import('./virtual-lab-read.js'));return verifySelectedLab(renderContent);},
'selected-orders-list-pdf':async()=>{const {selectedOrdersPdfDialog}=await loadModule(()=>import('./order-summary-dialog.js'));await selectedOrdersPdfDialog({compact:true});},
'selected-order-documents':async()=>{const {batchOrderDocumentsDialog}=await loadModule(()=>import('./batch-order-documents-dialog.js'));await batchOrderDocumentsDialog();},
'selected-orders-pdf':async()=>{const {selectedOrdersPdfDialog}=await loadModule(()=>import('./order-summary-dialog.js'));await selectedOrdersPdfDialog();},
'export-orders':()=>{
 const rows=orderCsvRecords(),selected=Boolean(state.selectedOrderIds?.length),exportFields=EDIT_FIELDS.filter(k=>k!=='IMPORTO TOTALE ORDINE'||canMoney());
 download('Ordini-'+(selected?'selezionati':'filtrati')+'-'+rows.length+'-'+new Date().toISOString().slice(0,10)+'.csv',new Blob([csv([exportFields.map(orderFieldLabel),...rows.map(r=>exportFields.map(k=>displayFieldValue(k,r.fields[k]??'')))])],{type:'text/csv;charset=utf-8'}));
 toast(selected?uiText([""," ordini selezionati esportati in CSV."],rows.length):rows.length+' ordini filtrati esportati in CSV.');
},
'export-groups':()=>{const groups=filteredGroupNeeds();const rows=[['NECESSITÀ GRUPPI'],['Gruppo','Totale'],...groups.map(g=>[g.name,g.count]),[],['CARATTERISTICHE PER TIPO']];for(const g of groups)rows.push([g.name,g.count],['Pedivella','Corone','Cassetta','Disco anteriore','Disco posteriore','Quantità','Ordini'],...g.configurations.map(c=>[...c.values,c.count,c.orders.join(', ')]),[]);download('Necessità gruppi.csv',new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));},
'print':()=>window.print(),
'agent-pdf':pdfReport,
'import-csv':importDialog,
'mail-settings':mailSettings,
'gmail-settings':gmailSettingsDialog,
'box-status-colors':()=>statusColorsDialog('STATO',render),
'kreta-status-colors':()=>statusColorsDialog('STATO KRETA',render),
'frame-status-colors':()=>statusColorsDialog('STATO TELAIO',render),
'operational-status-colors':()=>statusColorsDialog('S',render),
'order-types':()=>orderTypesDialog(render),
'connection':connectionDialog
};
document.addEventListener('click',e=>{if(e.target.closest('[data-order-select],[data-order-select-page]'))return;const el=e.target.closest('button,[data-order]');if(!el||el.disabled)return;if(el.dataset.view){if(el.dataset.view==='groups')resetGroupNeedsFilters();state.page=el.dataset.view;state.pageNumber=0;if(el.dataset.filter)state.filter=el.dataset.filter;render();if(state.page==='mail')run(async()=>{await refreshCommunications();if(state.page==='mail')renderContent();});if(state.page==='normalization'&&isAdmin())run(refreshCatalogHistory);return;}if(el.hasAttribute('data-order-expand')){toggleOrderRow(el);return;}if(el.dataset.order){const area=orderAreaTarget(e.target);run(async()=>{await orderDialog(el.dataset.order);jumpToOrderArea(area);});return;}if(el.hasAttribute('data-prepare-summary')){const id=$('#summary-order').value,o=state.data.orders.find(o=>o.id===id);run(async()=>{if(!o)throw Error('Seleziona un ordine da riepilogare.');await summaryDialog(o);},el);return;}if(el.hasAttribute('data-contact')){contactDialog(el.dataset.contact);return;}if(el.hasAttribute('data-user-activity')){run(()=>openUserActivity(el.dataset.userActivity,orderDialog),el);return;}if(el.hasAttribute('data-access')){accessDialog(el.dataset.access);return;}if(el.dataset.receive){receiveDialog(el.dataset.receive);return;}if(el.dataset.conflict){conflictDialog(el.dataset.conflict);return;}if(el.dataset.mailOpen){if(!isAdmin())return;run(async()=>{
 const actor=state.data.profile.email;
 const {mails}=await rpc('order_communications',{id:el.dataset.mailOrder});
 if(state.data?.profile?.email!==actor||!el.isConnected)return;
 const mail=mails.find(row=>row.id===el.dataset.mailOpen);
 if(!mail)throw Error('Email non disponibile.');
 openDialog('Email',archivedCommunicationHtml(mail));
},el);return;}if(el.dataset.mailCheck){mailCheck(el.dataset.mailCheck);return;}if(el.dataset.dismissLegacyMaterial){if(!isAdmin())return;run(async()=>{const orderId=el.dataset.dismissLegacyMaterial,materials=state.data.materials.filter(m=>m.order_id===orderId&&!m.archived&&!m.cancelled&&m.material_status==='missing'&&m.notified_revision<m.revision&&Number(m.legacy_source?.mail_dismissed_revision||0)<m.revision).map(m=>({id:m.id,revision:m.revision}));const result=await rpc('dismiss_mail_task',{legacy:true,order_id:orderId,materials});mergeOrderCommunications(result,orderId);if(Array.isArray(result.materials))state.data.materials=[...state.data.materials.filter(m=>m.order_id!==orderId),...result.materials];renderContent();toast('Promemoria chiuso: email non inviata.');},el);return;}if(el.dataset.dismissMailTask){if(!isAdmin())return;run(async()=>{const result=await rpc('dismiss_mail_task',{id:el.dataset.dismissMailTask,order_id:el.dataset.dismissTaskOrder});mergeOrderCommunications(result,el.dataset.dismissTaskOrder);renderContent();toast('Promemoria chiuso: email non inviata.');},el);return;}if(el.dataset.materialUpdateMail){run(async()=>{const order=await loadOrder(el.dataset.updateOrder);await materialUpdateMailDialog(order,el.dataset.materialUpdateMail);},el);return;}if(el.dataset.taskMail){run(async()=>{const o=await loadOrder(el.dataset.taskOrder);mailDialog(o,el.dataset.taskMail);});return;}if(el.dataset.materialFilter){selectionFilters().status=el.dataset.materialFilter;renderContent();return;}if(el.dataset.ncFilter){const selection=selectionFilters(),value=el.dataset.ncFilter;selection.nonconformityFilter=value==='all'?(selection.nonconformityFilter?'':'all'):(selection.nonconformityFilter===value?'all':value);selection.pageNumber=0;renderContent();return;}if(el.dataset.filter){const selection=selectionFilters(),key=state.page==='work'?'workFilter':'filter';if(el.dataset.filter==='cancelled'){selection.includeCancelled=!selection.includeCancelled;if(selection[key]==='cancelled')selection[key]='all';}else{clearInitialGroupFrameFilter(selection);selection[key]=el.dataset.filter;}selection.pageNumber=0;renderContent();return;}if(el.dataset.orderSortKey){const key=el.dataset.orderSortKey,sortKey=state.page==='work'?'workSortKey':'sortKey',sortDirection=state.page==='work'?'workSortDirection':'sortDirection';state[sortDirection]=state[sortKey]===key?(state[sortDirection]==='desc'?'asc':'desc'):(key==='ORDINE'?'desc':'asc');state[sortKey]=key;state.pageNumber=0;renderContent();return;}if(el.dataset.orderPage){
 const next=Number(el.dataset.orderPage)-1;
 if(next===state.pageNumber)return;
 state.pageNumber=next;
 renderContent({preserveScroll:false});
 const results=$('#order-results');
 results?.focus({preventScroll:true});
 results?.scrollIntoView({block:'start',behavior:motionAllowed()?'smooth':'instant'});
 animatePageSurface(results);
 return;
}if(el.dataset.action&&actions[el.dataset.action])run(actions[el.dataset.action],el);});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-order][role=button]')){e.preventDefault();orderDialog(e.target.dataset.order);}});
const checkVisibility=async()=>{
 if(!await refreshOrderVisibility())return;
 const modal=$('#modal'),id=modal?.querySelector('.order-editor')?.dataset.orderId;
 if(modal?.open&&id&&!state.data.orders.some(order=>order.id===id)){
  modal.close();
  toast('L’ordine non è più visibile al tuo gruppo.');
 }
 renderContent();
};
const checkNewMessages=createBackgroundRefresh({account:()=>state.data?.profile?.email,active:()=>!document.hidden,tasks:[refreshAgentThreads,refreshTaskCommunications,refreshAssignedWorkTodos,refreshUnreadTodos,checkVisibility,refreshDirectInbox,refreshWorkQueueBadge]});setInterval(checkNewMessages,15000);document.addEventListener('visibilitychange',checkNewMessages);globalThis.addEventListener?.('focus',checkNewMessages);globalThis.addEventListener?.('online',checkNewMessages);
try{sessionStorage.removeItem('om-auto-sync');}catch{}
await login();

registerUpdateGuard('application',()=>state.busy||state.syncReviewBusy||state.syncReview?.applying||state.syncReview?.items?.some(i=>!i.applied));
startReleaseUpdates({release:releaseConfig.release,environment:releaseConfig.environment,pending:()=>{const h=operationHealth();return !!(h.pending||h.refreshBlocked);}});

document.addEventListener('om-workshop-navigation',()=>render());

globalThis.matchMedia?.('(max-width: 760px)')?.addEventListener('change',()=>{
 if(!state.data||!['orders','work'].includes(state.page))return;
 state.pageNumber=0;
 renderContent();
});

document.addEventListener('om-work-priorities',()=>{if(['orders','work'].includes(state.page)&&['officina','imballaggio'].includes(state.data?.profile?.role)&&!document.querySelector('#modal[open]'))renderContent();});
