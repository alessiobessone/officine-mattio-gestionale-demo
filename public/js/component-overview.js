/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-overview.
 * API principali: componentSituationData, componentOverviewHtml, bindComponentOverview.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {isExtraComponent} from './extra-components.js';
import {labelHtml,localizedHtml,uiMarkup} from './i18n.js';
import {componentSituationGroups,COMPONENT_OVERVIEW_LEGEND} from './component-overview-layout.js';
import {componentQuestionState} from './component-questions.js';
import {componentAlreadyProcured} from './component-procured.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {componentModelPending} from './component-model-choice.js';
import {incompleteComponents} from './order-completeness.js';
import {openOrderSection} from './order-section-controller.js';
import {componentNotPresent} from './component-presence.js';
import {componentCustomerSupplied} from './customer-components.js';
import {componentUsed} from './used-components.js';
import {ORDER_COMPONENTS,esc,cancelled} from './domain.js';
import {componentDisplayValue as componentValue} from './assembly-components.js';
import {componentIcon,icon,sectionIcon} from './icons.js';
import {GROUP_PART_COMPONENTS,materialLabel} from './material-management.js';
import {visibleComponentKeys} from './order-sections.js';
export function componentSituationData(fields={},materials=[],presence={},record={}){
 if(cancelled(fields))return [];
 const visible=visibleComponentKeys(fields,record,materials),incomplete=new Set(incompleteComponents(fields,record,materials));
 const groupMissing=!componentNotPresent(fields,'GRUPPO')&&materials.some(m=>m.component_key==='GRUPPO'&&m.material_status==='missing'&&!m.cancelled&&!m.archived);
 return ['GRUPPO',...ORDER_COMPONENTS].filter(k=>visible.has(k)).map(k=>{const replaced=!!record.component_substitutions?.[k]?.last,note=String(fields['NOTE '+k]||'').trim(),material=materials.find(m=>m.component_key===k&&!m.cancelled&&!m.archived),baseStatus=componentNotPresent(fields,k)?'not-planned':material?.material_status==='missing'?'missing':material?.material_status==='arrived'?'arrived':groupMissing&&presence[k]?'present':groupMissing&&GROUP_PART_COMPONENTS.includes(k)&&!componentAlreadyMounted(fields,k)&&!componentAlreadyProcured(fields,k)?'missing':incomplete.has(k)?'incomplete':'available',status=!['missing','not-planned'].includes(baseStatus)&&componentAlreadyMounted(fields,k)?'mounted':componentModelPending(fields,k)&&!['missing','not-planned'].includes(baseStatus)?'model-pending':!['missing','not-planned'].includes(baseStatus)&&componentAlreadyProcured(fields,k)?'procured':baseStatus,label={'not-planned':'NON PRESENTE',missing:'MANCANTE',arrived:'ARRIVATO',present:'PRESENTE NEL GRUPPO',mounted:'GIÀ MONTATO','model-pending':'MODELLO DA SCEGLIERE',incomplete:'DA INDICARE',procured:'GIÀ REPERITO',available:''}[status]; return {key:k,label:materialLabel(k,fields),value:componentValue(fields,k)||'—',note,status,stateLabel:label,replaced,procured:componentAlreadyProcured(fields,k),used:componentUsed(fields,k),customer:componentCustomerSupplied(fields,k)};});
}
export function componentOverviewHtml(fields={},materials=[],presence={},record={},options={}){
 if(cancelled(fields))return '';
 const visible=visibleComponentKeys(fields,record,materials),incomplete=new Set(incompleteComponents(fields,record,materials));
 const keys=['GRUPPO',...ORDER_COMPONENTS].filter(k=>visible.has(k));
 if(!keys.length&&!options.customerPdf)return '';
 const groupMissing=!componentNotPresent(fields,'GRUPPO')&&materials.some(m=>m.component_key==='GRUPPO'&&m.material_status==='missing'&&!m.cancelled&&!m.archived);
 const statuses=new Map(),situation=new Map(componentSituationData(fields,materials,presence,record).map(c=>[c.key,c]));
 const tiles=new Map(keys.map(k=>{const question=options.readOnly?null:componentQuestionState({...record,fields},k),questionStatus=question?.inFlight?'DA VERIFICARE':question?.internal?'MESSAGGIO INTERNO':question?.sent?'EMAIL INVIATA':'DA COMUNICARE';const {replaced,note,status,stateLabel:label}=situation.get(k);statuses.set(k,status);return [k,localizedHtml`<${options.readOnly?'article':'button type="button"'} class="component-overview-item ${status}" data-overview-key="${esc(k)}" ${options.readOnly?'':`data-component-target="${esc(k)}"`} aria-label="${esc((options.readOnly?'':'Vai a ')+materialLabel(k,fields)+(label?' · '+label:'')+(componentCustomerSupplied(fields,k)?' · DEL CLIENTE':'')+(replaced?' · SOSTITUITO':'')+(note?' · Nota presente':''))}" ${label||note?`title="${esc([label,note?'Nota: '+note:''].filter(Boolean).join(' · '))}"`:''}><span>${componentIcon(k)}<strong>${isExtraComponent(k)&&String(fields['NOME '+k]||'').trim()?esc(materialLabel(k,fields)):labelHtml(materialLabel(k,fields))}</strong>${note?localizedHtml`<small class="component-note-badge">${icon('note')} NOTA</small>`:''}${question?.text?localizedHtml`<small class="component-question-badge ${question.sent?'communicated':'pending'}" data-hint="${esc('DOMANDA SUL COMPONENTE · '+questionStatus+'\n'+question.text)}">✉ DOMANDA SUL COMPONENTE · ${questionStatus}</small>`:''}${componentCustomerSupplied(fields,k)&&!componentNotPresent(fields,k)?uiMarkup('<small class="component-customer-badge">DEL CLIENTE</small>'):''}${componentAlreadyProcured(fields,k)&&!componentNotPresent(fields,k)?uiMarkup('<small class="component-procured-badge">GIÀ REPERITO</small>'):''}${replaced?uiMarkup('<small class="component-substituted-badge">SOSTITUITO</small>'):''}${componentUsed(fields,k)?uiMarkup('<small class="component-used-badge">USATO</small>'):''}${componentAlreadyMounted(fields,k)&&status==='missing'?uiMarkup('<small class="component-mounted-badge">GIÀ MONTATO</small>'):''}${componentModelPending(fields,k)&&status==='missing'?uiMarkup('<small class="model-pending-badge">MODELLO DA SCEGLIERE</small>'):''}${label&&status!=='procured'?localizedHtml`<small>${esc(label)}</small>`:""}</span><span class="component-overview-value">${esc(componentValue(fields,k)||'—')}</span>${note?localizedHtml`<span class="component-overview-note">${esc(note)}</span>`:''}</${options.readOnly?'article':'button'}>`];}));
 const groups=componentSituationGroups([...situation.values()]).map(g=>({...g,keys:g.components.map(c=>c.key)}));
 const alerts=members=>[['missing','mancanti'],['incomplete','da indicare'],['model-pending','da scegliere']].map(([status,label])=>{const n=members.filter(k=>statuses.get(k)===status).length;return n?localizedHtml`<span class="component-overview-count ${status}">${n} ${labelHtml(status==='missing'&&n===1?'mancante':label)}</span>`:'';}).join('');
 return localizedHtml`<section class="component-overview" aria-label="Situazione componenti"><div class="component-overview-heading"><h3>Situazione componenti <small>${keys.length}</small></h3>${options.customerPdf?uiMarkup('<button type="button" data-customer-bike-pdf>PDF scheda cliente</button>'):''}${options.readOnly?'':uiMarkup('<span class="component-overview-help">Clicca un componente per modificarlo ↓</span>')}</div><div class="component-overview-legend" aria-label="Legenda stati componenti">${COMPONENT_OVERVIEW_LEGEND.map(([status,label])=>localizedHtml`<span class="${status}">${labelHtml(label)}</span>`).join('')}</div><div class="component-overview-groups">${groups.map(g=>localizedHtml`<section class="component-overview-group ${g.cssClass}" aria-label="${esc(g.title)}"><div class="component-overview-group-heading"><h4>${sectionIcon(g.title)}${labelHtml(g.title)}<small>${g.keys.length}</small></h4><div class="component-overview-group-alerts">${alerts(g.keys)}</div></div><div class="component-overview-grid">${g.keys.map(k=>tiles.get(k)).join('')}</div></section>`).join('')}</div></section>`;
}

export function bindComponentOverview(root){
 const overview=root?.querySelector('#order-component-overview');if(!overview)return;
 overview.addEventListener('click',event=>{
  const button=event.target.closest('[data-component-target]');if(!button)return;
  const target=[...root.querySelectorAll('[data-component-key]')].find(el=>el.dataset.componentKey===button.dataset.componentTarget);
  if(!target)return;const section=target.closest('fieldset.order-section');openOrderSection(section);
  const reduced=typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
  const controls=[...target.querySelectorAll('select,input,textarea')].filter(el=>!el.disabled&&!['hidden','checkbox'].includes(el.type)&&!el.closest('[hidden],details:not([open])'));const control=controls.find(el=>el.name===button.dataset.componentTarget)||controls.find(el=>el.tagName==='SELECT')||controls[0];
  if(control)control.focus({preventScroll:true});else{target.tabIndex=-1;target.focus({preventScroll:true});}
 });
}
