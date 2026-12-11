/** Responsabilità del modulo: Supporto applicativo: copy order components.
 * API principali: componentCopyPlan, defaultComponentCopySelection, selectedComponentCopyPlan, findComponentSources, findComponentSource, componentCopyPreviewHtml, copyComponentsHtml (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,setInterfaceText,setUiText,uiMarkup,uiText} from './i18n.js';
import {componentAlreadyMounted,mountedField} from './component-mounted.js';
import {componentModelPending,modelChoiceField} from './component-model-choice.js';
import {isExtraComponent,extraNameField,extraComponentLabel,registerOrderExtras}from './extra-components.js';
import {componentNotPresent} from './component-presence.js';
import {componentAlreadyProcured,procuredField} from './component-procured.js';
import {componentCustomerSupplied,customerField} from './customer-components.js';
import {componentUsed} from './used-components.js';
import {materialLabel} from './material-management.js';
import {ORDER_COMPONENTS,esc} from './domain.js';
import {STANDARD_GROUP_COMPONENTS} from './component-groups.js';
import {componentRemoved} from './extra-components.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
const standard=new Set(STANDARD_COMPONENTS),filled=value=>String(value??'').trim()!=='';
export function componentCopyPlan(source={}){registerOrderExtras(source);
 const fields={...source},patch={},components=[];
 for(const key of ['GRUPPO',...ORDER_COMPONENTS]){
  if(componentRemoved(fields,key))continue;const value=fields[key],note=fields['NOTE '+key],group=fields['GRUPPO '+key];
  if(!componentAlreadyProcured(fields,key)&&!componentCustomerSupplied(fields,key)&&!componentAlreadyMounted(fields,key)&&!componentNotPresent(fields,key)&&!filled(value)&&!(standard.has(key)&&(filled(note)||filled(group))))continue;
  components.push(key);if(isExtraComponent(key))patch[extraNameField(key)]=String(fields[extraNameField(key)]||'');patch[key]=standard.has(key)?'STANDARD':String(value??'');
  patch['NON PRESENTE '+key]=componentNotPresent(fields,key)?'SI':'';patch['NOTE '+key]=String(note??'');patch[procuredField(key)]=componentAlreadyProcured(fields,key)?'SI':'';patch[customerField(key)]=componentCustomerSupplied(fields,key)?'SI':'';patch['USATO '+key]=componentUsed(fields,key)?'SI':'';patch[mountedField(key)]=componentAlreadyMounted(fields,key)?'SI':'';patch[modelChoiceField(key)]=componentModelPending(fields,key)?'SI':'';
  if(STANDARD_GROUP_COMPONENTS.includes(key))patch['GRUPPO '+key]=String(group??'');
 }
 return {components,fields:patch};
}
export function defaultComponentCopySelection(plan,target={}){return plan.components.filter(key=>componentAlreadyMounted(target,key)&&!componentNotPresent(target,key));}
export function selectedComponentCopyPlan(plan,selection=[],target={}){const selected=new Set(selection),components=plan.components.filter(key=>selected.has(key)),keys=new Set(components.flatMap(key=>['','NOTE ','NON PRESENTE ','DEL CLIENTE ','GIA REPERITO ','USATO ','GIA MONTATO ','MODELLO DA SCEGLIERE ','GRUPPO ','NOME '].map(prefix=>prefix+key)));const fields=Object.fromEntries(Object.entries(plan.fields).filter(([key])=>keys.has(key)));for(const key of components)if(componentAlreadyMounted(target,key))fields[mountedField(key)]='SI';return {components,fields};}
const identity=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
export function findComponentSources(orders,number){
 const key=identity(number);if(!key)throw Error('Inserisci il numero d’ordine o il numero telaio da cui copiare.');
 const matches=orders.filter(order=>identity(order.fields?.ORDINE)===key||(key!=='MANCA'&&identity(order.fields?.TELAIO)===key));
 if(!matches.length)throw Error('Ordine non trovato. Controlla il numero d’ordine o telaio completo.');return matches;
}
export function findComponentSource(orders,number,targetId){
 const matches=findComponentSources(orders,number);
 if(matches.length>1)throw Error('Esistono più ordini con questo numero o telaio: scegli l’ordine da cui copiare.');
 if(matches[0].id===targetId)throw Error('Scegli un ordine diverso da quello aperto.');return matches[0];
}
export function componentCopyPreviewHtml(plan,selection=null){return localizedHtml`<dl class="copy-component-specs">${plan.components.map(key=>{const f=plan.fields,value=String(f[key]||'').trim(),note=String(f['NOTE '+key]||'').trim(),group=String(f['GRUPPO '+key]||'').trim(),details=[value&&!['STANDARD','NON INDICATO','NON INDICATA'].includes(value.toUpperCase())?value:'',note,group?'Gruppo '+group:'',componentAlreadyProcured(f,key)?'GIÀ REPERITO':''].filter(Boolean).join(' · '),mounted=!details&&componentAlreadyMounted(f,key);return localizedHtml`<div><dt>${selection?localizedHtml`<label class="check"><input type="checkbox" data-copy-component="${esc(key)}" ${selection.has(key)?'checked':''}>${esc(materialLabel(key,f))}${labelHtml(componentUsed(f,key)?' (U)':'')}${labelHtml(componentCustomerSupplied(f,key)?' · DEL CLIENTE':'')}</label>`:esc(materialLabel(key,f))+(componentUsed(f,key)?' (U)':'')+(componentCustomerSupplied(f,key)?' · DEL CLIENTE':'')}</dt>${details||mounted?localizedHtml`<dd>${esc(details||"GIA’ MONTATA")}</dd>`:''}</div>`;}).join('')}</dl>`;}
export function copyComponentsHtml(){return localizedHtml`<section class="copy-order-components"><button type="button" id="copy-components-toggle" aria-expanded="false" aria-controls="copy-components-panel">COPIA COMPONENTI DA ORDINE</button><div id="copy-components-panel" hidden><label>Numero ordine o telaio sorgente<input id="copy-components-number" type="text" autocomplete="off" placeholder="Es. 7603 oppure OM260123"></label><p class="subtle">Copia i componenti valorizzati con i flag del componente (compreso DEL CLIENTE) e sostituisce le note. I componenti vuoti nell’origine restano invariati. Le mancanze e gli altri dati dell’ordine non vengono copiati.</p><button type="button" id="copy-components-preview">Verifica ordine</button><div id="copy-components-result" role="status" aria-live="polite"></div><button type="button" id="copy-components-apply" hidden>Copia componenti</button></div></section>`;}
export function bindComponentCopy({root,orders,targetId,getTargetFields=()=>orders.find(order=>order.id===targetId)?.fields||{},apply}){
 const toggle=root.querySelector('#copy-components-toggle');if(!toggle)return;
 const panel=root.querySelector('#copy-components-panel'),input=root.querySelector('#copy-components-number'),result=root.querySelector('#copy-components-result'),confirm=root.querySelector('#copy-components-apply');
 let source=null,selection=new Set();
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)input.focus();};
 const reset=()=>{source=null;selection=new Set();confirm.hidden=true;confirm.disabled=false;setInterfaceText(result,'');};input.addEventListener('input',reset);
 const updateSelection=()=>{const count=result.querySelector('[data-copy-selection-count]');if(count)setInterfaceText(count,uiText`${selection.size} / ${componentCopyPlan(source.fields).components.length} componenti selezionati`);confirm.disabled=!selection.size;setInterfaceText(confirm,uiText`Copia ${selection.size} componenti`);};
 const showSource=found=>{if(found.id===targetId)throw Error('Scegli un ordine diverso da quello aperto.');const plan=componentCopyPlan(found.fields);if(!plan.components.length)throw Error('Questo ordine non ha componenti valorizzati da copiare.');source=found;selection=new Set(defaultComponentCopySelection(plan,getTargetFields()));result.innerHTML=localizedHtml`<p><strong>Ordine #${esc(found.fields.ORDINE)}</strong> · ${(found.fields.CLIENTE?esc(found.fields.CLIENTE):labelHtml('Cliente non indicato'))}${found.fields.TELAIO?' · Telaio '+esc(found.fields.TELAIO):''}</p><p class="subtle">Preselezionati i componenti GIÀ MONTATO nell’ordine che stai compilando. Puoi cambiare la selezione prima di copiare.</p><div class="actions"><button type="button" data-copy-select-all>Seleziona tutti</button><button type="button" data-copy-select-none>Deseleziona tutti</button><button type="button" data-copy-select-mounted>Seleziona solo già montati</button><strong data-copy-selection-count aria-live="polite"></strong></div>${componentCopyPreviewHtml(plan,selection)}<p data-copy-error class="alert error" role="alert" hidden></p><p>Solo i componenti selezionati saranno copiati. Le modifiche rimangono in bozza fino a Salva ordine.</p>`;confirm.hidden=false;result.querySelectorAll('[data-copy-component]').forEach(checkbox=>checkbox.onchange=()=>{checkbox.checked?selection.add(checkbox.dataset.copyComponent):selection.delete(checkbox.dataset.copyComponent);updateSelection();});const selectKeys=keys=>{selection=new Set(keys);result.querySelectorAll('[data-copy-component]').forEach(checkbox=>checkbox.checked=selection.has(checkbox.dataset.copyComponent));updateSelection();};result.querySelector('[data-copy-select-all]').onclick=()=>selectKeys(plan.components);result.querySelector('[data-copy-select-none]').onclick=()=>selectKeys([]);result.querySelector('[data-copy-select-mounted]').onclick=()=>selectKeys(defaultComponentCopySelection(plan,getTargetFields()));updateSelection();};
 const preview=()=>{reset();try{const matches=findComponentSources(orders,input.value);if(matches.length===1){showSource(matches[0]);return;}result.innerHTML=localizedHtml(["<p>Più ordini trovati: scegli da quale copiare.</p><div class=\"copy-source-results\">","</div>"],matches.map((found,i)=>localizedHtml`<button type="button" data-copy-source="${i}" ${found.id===targetId?'disabled':''}>Ordine #${esc(found.fields.ORDINE)} · ${(found.fields.CLIENTE?esc(found.fields.CLIENTE):labelHtml('Cliente non indicato'))}${found.fields.TELAIO?' · Telaio '+esc(found.fields.TELAIO):''}${labelHtml(found.id===targetId?' · ordine aperto':'')}</button>`).join(''));result.querySelectorAll('[data-copy-source]').forEach(button=>button.onclick=()=>{try{showSource(matches[Number(button.dataset.copySource)]);}catch(error){setUiText(result,error.message);}});}catch(error){setUiText(result,error.message);}};
 root.querySelector('#copy-components-preview').onclick=preview;
 input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();preview();}});
 confirm.onclick=()=>{try{if(!source)return;const plan=selectedComponentCopyPlan(componentCopyPlan(source.fields),selection,getTargetFields());if(!plan.components.length)throw Error('Seleziona almeno un componente da copiare.');apply(plan);confirm.hidden=true;setInterfaceText(result,uiText([""," componenti copiati dall’ordine #",". Premi Salva ordine per confermare."],(plan.components.length),source.fields.ORDINE));}catch(error){const message=result.querySelector('[data-copy-error]');if(message){setUiText(message,error.message);message.hidden=false;}else setUiText(result,error.message);}};
}
