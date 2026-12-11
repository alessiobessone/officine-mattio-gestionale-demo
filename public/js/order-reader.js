/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-reader.
 * API principali: isOrderReader, READER_SECTIONS, readerOrderHtml, readOnlyOrderDialog.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {incompleteBadge} from './order-completeness.js';
import {positionOrderActivity} from './order-activity-position.js';
import {clientInstructionsHtml,bindOrderClientInstructions} from './client-instructions.js';
import {bindLabOrder} from './virtual-lab-order-read.js';
import {labelHtml,localizedHtml,uiMarkup,uiText} from './i18n.js';
import {ORDER_OPERATOR_FIELDS,orderOperatorApplicable,orderOperatorName,orderWorkReviewBanner} from './order-operators.js';
import {orderSectionInitialStates} from './order-section-content.js';
import {nonconformitiesSection} from './nonconformities.js';
import {bindSectionCollapse} from './order-section-collapse.js';
import {bindOrderDesktopHeader} from './order-desktop-header.js';
import {bindOrderSectionNavigation} from './order-section-navigation.js';
import {orderStatusSummary} from './order-status-summary.js';
import {canUseCommunications} from './role-permissions.js';
import {priorityBanner} from './order-priority.js';
import {italianDate} from './date-format.js';
import {orderMissingHtml,legacyAlertHidden,setLegacyAlertHidden} from './material-management.js';
import {agentOrderSection,bindAgentOrder} from './agent-threads.js';
import {state} from './data.js';
import {bindCustomerBikePdf,customerBikePdfButton} from './customer-bike-preview.js';
import {orderTodosHtml,hasOrderTodos,bindTodos,todoOrderBadge} from './order-todos.js';
import {compactOrderAlerts,compactOrderField,compactOrderIdentity,compactOrderNotes,compactWorkFields,compactWorkTitle} from './order-compact-mode.js';
import {canSeeOrderAmounts,usesCompactOrders} from './role-policy.js';
import {esc,orderFieldLabel} from './domain.js';
import {openDialog,run} from './ui.js';
import {loadModule} from './network-request.js';
import {statusBadge} from './status-labels.js';
import {displayFieldValue,catalogValueLabel} from './operational-status.js';
import {boxCreated} from './box-state.js';
import {BIKE_ORIGIN_FIELD} from './bike-origin.js';
import {orderNotesHtml,bindNotesIndicator,hasOrderNotes,orderNoteLocationsHtml} from './order-notes.js';
import {componentOverviewHtml} from './component-overview.js';
import {orderAttachmentsHtml,bindOrderAttachments} from './order-attachments.js';
export const isOrderReader=role=>['agenti','telaista','consultazione','amministrazione','responsabile_agenti'].includes(role)&&!Object.entries(state.data?.profile?.permissions||{}).some(([k,v])=>k.startsWith('field:')&&v);
export const READER_SECTIONS=[
 ['Dati ordine',['ORDINE','DATA','TIPO','AGENTE','IMPORTO TOTALE ORDINE','BICI VENDUTA','OC','TEAM','STATO KRETA','DELIVERY','GIORNI DELIVERY','DELIVERY DAL']],
 ['Bici e telaio',['STATO TELAIO','TELAIO','TG','MODELLO',BIKE_ORIGIN_FIELD]],
 ['Stato e priorità',['DATA ULTIMO CHECKUP','OPERATORE ULTIMO CHECKUP','S','OPERATORE MONTAGGIO','STATO SCATOLA','STATO','VL','MONT/IMBAL','OPERATORE IMBALLAGGIO','ASSEGNATO A','ATTENZIONE - NOTA SINTETICA']],
 ['Note ordine',[]]
];
const labels={'S':'Stato montaggio','STATO SCATOLA':'Scatola creata','STATO':'Stato scatola','TG':'Taglia','ATTENZIONE - NOTA SINTETICA':'Nota sintetica'};
export function readerOrderHtml(record,profile=state.data.profile){
 const initial=orderSectionInitialStates(record,{...state.data,hasTodos:hasOrderTodos(record.id)});
 const f=record.fields||{},colors=state.data.settings?.status_label_colors||{};
 const collectionSection=(title,id,html)=>localizedHtml`<details class="form-section reader-section" id="${id}" ${initial.get(id)?'open':''}><summary>${labelHtml(title)}</summary>${html}</details>`;
 const field=key=>{const operator=ORDER_OPERATOR_FIELDS.includes(key)||key==='OPERATORE ULTIMO CHECKUP';if(key==='OPERATORE ULTIMO CHECKUP'&&!f[key])return '';if(key==='DATA ULTIMO CHECKUP'&&!f[key])return '';if(operator&&!orderOperatorApplicable(f,key==='OPERATORE ULTIMO CHECKUP'?'OPERATORE MONTAGGIO':key))return '';if(key==='IMPORTO TOTALE ORDINE'&&!canSeeOrderAmounts(profile))return '';const raw=key==='STATO SCATOLA'?(boxCreated(f)?'SÌ':'NO'):f[key];const value=['S','STATO TELAIO','STATO','STATO KRETA'].includes(key)?statusBadge(key,raw,colors):(operator&&raw?(esc(orderOperatorName(state.data.order_operators||[],raw))||labelHtml('Utente non disponibile')):esc(key==='TIPO'?catalogValueLabel(key,raw):displayFieldValue(key,raw)??''));return localizedHtml`<div class="reader-field ${['S','STATO','STATO TELAIO','STATO KRETA','TIPO','TELAIO'].includes(key)?'order-status-emphasis':''}" data-status-field="${esc(key)}" data-reader-note-key="${esc(key)}"><dt>${labelHtml(labels[key]||orderFieldLabel(key))}</dt><dd>${value||uiMarkup('<span class="subtle">—</span>')}</dd></div>`;};
 if(usesCompactOrders(profile))return localizedHtml`<div class="order-editor order-reader" data-order-compact-reader data-order-id="${esc(record.id)}" data-order-version="${record.version||0}">
  ${nonconformitiesSection(record)}<div data-client-instructions-slot>${clientInstructionsHtml(f,state.data.client_instructions)}</div>${orderWorkReviewBanner(f)}${compactOrderAlerts(record,(state.data.materials||[]).filter(m=>m.order_id===record.id))}${compactOrderIdentity(f,profile.role)}
  ${agentOrderSection(record)}
  <details class="form-section reader-section" id="order-section-status"><summary>${labelHtml(compactWorkTitle(profile.role))}</summary><div class="compact-work-fields">${compactWorkFields(profile.role,f).map(key=>compactOrderField(f,key,colors,state.data.order_operators||[])).join('')}</div></details>
  ${collectionSection('Note ordine','order-section-notes',compactOrderNotes(f)+orderNotesHtml(f))}
  <details class="form-section reader-section" id="order-section-todos" ${initial.get('order-section-todos')?'open':''} data-compact-linked-todos><summary><span>Da fare per questo ordine</span> ${todoOrderBadge(record.id)}</summary>${orderTodosHtml(record)}</details>
 </div>`;
 const materials=(state.data.materials||[]).filter(m=>m.order_id===record.id);
 return localizedHtml`<div class="order-editor order-reader" data-order-id="${esc(record.id)}" data-order-version="${record.version||0}">${nonconformitiesSection(record)}<div data-client-instructions-slot>${clientInstructionsHtml(f,state.data.client_instructions)}</div>${orderWorkReviewBanner(f)}${priorityBanner(f)}<p class="reader-mode">${labelHtml(profile.role==='agenti'?'I tuoi ordini':'Tutti gli ordini')} · Sola lettura${labelHtml(canUseCommunications()?' · Puoi inviare comunicazioni':'')}</p><section class="order-summary" aria-label="Cliente"><div><small>CLIENTE</small><h3>${(f.CLIENTE?esc(f.CLIENTE):labelHtml('Cliente non indicato'))}</h3><p>${[f.AGENTE,f.TIPO,italianDate(f.DATA)].filter(Boolean).map(esc).join(' · ')}</p></div><div class="order-summary-status">${orderStatusSummary(f,colors,record)}</div><div class="order-summary-priority" data-summary-attention ${hasOrderNotes(f)?'':'hidden'}><strong>Da tenere presente</strong><span>${(esc(f['ATTENZIONE - NOTA SINTETICA']||''))}</span><div class="order-summary-note-fields" data-summary-note-fields aria-label="Campi con note">${orderNoteLocationsHtml(f)}</div></div></section><section data-order-missing-slot>${orderMissingHtml(record,true,state.data.materials)}</section><section id="order-completeness">${incompleteBadge(f,record,materials,true)}</section>${agentOrderSection(record)}${collectionSection('Da fare per questo ordine','order-section-todos',orderTodosHtml(record))}${collectionSection('Note ordine','order-section-notes',orderNotesHtml(f))}${componentOverviewHtml(f,materials,record.group_present,record,{readOnly:true,customerPdf:true})||uiMarkup('<section class="component-overview"><h3>Situazione componenti</h3><p class="subtle">Nessun componente previsto.</p></section>')}${READER_SECTIONS.filter(([title])=>title!=='Note ordine').map(([title,keys])=>{const key=({'Dati ordine':'order-section-details','Stato e priorità':'order-section-status','Bici e telaio':'order-section-bike'})[title];const closed=true;return localizedHtml`<${closed?'details':'section'} class="form-section reader-section" id="${key}" aria-label="${uiText([title])}">${closed?localizedHtml`<summary>${labelHtml(title)}</summary>`:localizedHtml`<h3>${labelHtml(title)}</h3>`}<dl class="reader-fields">${keys.map(field).join('')}</dl>${title==='Note ordine'?orderNotesHtml(f):''}</${closed?'details':'section'}>`;}).join('')}${collectionSection('Documenti allegati','order-section-attachments',orderAttachmentsHtml(record))}</div>`;
}
export function readOnlyOrderDialog(record,onDisplayChange=()=>{}){openDialog(uiText(["Ordine #",""],record.fields.ORDINE),readerOrderHtml(record),'',customerBikePdfButton(record)+uiMarkup('<button type="button" id="order-document">Scheda / etichetta / telaio</button>')+(!usesCompactOrders(state.data.profile)&&canUseCommunications()?uiMarkup('<button type="button" data-agent-jump>✉ Comunicazioni</button>'):''));positionOrderActivity(document.querySelector('#modal'));bindOrderClientInstructions(document.querySelector('#modal .order-editor'),record.fields);bindOrderDesktopHeader(document.querySelector('#modal'),record.fields,state.data.settings?.status_label_colors,record);bindLabOrder(document.querySelector('#modal'),record,()=>readOnlyOrderDialog(state.data.orders.find(o=>o.id===record.id),onDisplayChange));bindSectionCollapse(document.querySelector('#modal'),state.data.profile.id||state.data.profile.email,record.fields.TIPO,{compact:usesCompactOrders(state.data.profile),initialOpen:orderSectionInitialStates(record,{...state.data,hasTodos:hasOrderTodos(record.id)})});bindOrderSectionNavigation(document.querySelector('#modal'));document.querySelector('#modal #order-document').onclick=()=>run(async()=>{const {documentDialog}=await loadModule(()=>import('./forms.js'));documentDialog(record);});bindCustomerBikePdf(document.querySelector('#modal'),record);bindNotesIndicator(document.querySelector('#modal'));bindTodos(document.querySelector('#modal'),onDisplayChange,record.id);if(usesCompactOrders(state.data.profile)){bindAgentOrder(document.querySelector('#modal'));return;}const bindVisibility=()=>{const button=document.querySelector('#modal #toggle-legacy-material');if(button)button.onclick=()=>{setLegacyAlertHidden(record,!legacyAlertHidden(record));document.querySelector('#modal #order-missing-summary').outerHTML=orderMissingHtml(record,true,state.data.materials);bindVisibility();onDisplayChange();};};bindVisibility();bindOrderAttachments(record);bindAgentOrder(document.querySelector('#modal'));const jump=document.querySelector('#modal [data-agent-jump]');if(jump)jump.onclick=()=>{const section=document.querySelector('#order-section-agent-requests');if(section){section.open=true;section.scrollIntoView({block:'start',behavior:'smooth'});}};}
