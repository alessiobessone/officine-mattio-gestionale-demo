/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-section-collapse.
 * API principali: openOrderSection, bindSectionCollapse.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiAttribute,setUiText,sourceText,uiText} from './i18n.js';
import {animateDisclosure} from './interface-motion.js';
import {bindSectionMoves,renumberOrderSections} from './order-section-order.js';
import {sectionIcon} from './icons.js';
import {applySectionContrast} from './section-contrast.js';
// Simplified orders start with work open; all other sections wait for an explicit action.
import {hasSectionController,registerOrderSection,openOrderSection,orderSectionDefaultOpen} from './order-section-controller.js';
export {openOrderSection};
function wrapOrderSummary(root,id,title,content){
 if(!content?.before||content.parentElement?.id===id)return;
 const section=content.ownerDocument.createElement('details'),heading=content.ownerDocument.createElement('summary');
 section.id=id;section.className='form-section order-section';section.dataset.fixedOrderSection='true';
 heading.textContent=title;content.before(section);section.append(heading,content);
}
const sectionTitles={'order-section-details':'DATI ORDINE KRETA/MEXAL','order-section-bike':'DATI TELAIO','order-section-status':'STATO MONTAGGIO / STATO SCATOLA'};
function sectionTitle(section,heading){
 const renamed=sectionTitles[section.id];
 if(renamed){const icon=heading.querySelector('.section-icon'),label=heading.ownerDocument.createElement('span');setUiText(label,uiText([renamed]));heading.replaceChildren();if(icon)heading.append(icon);heading.append(label);}

 const clone=heading.cloneNode(true);clone.querySelectorAll('.badge,[data-order-thread-summary],[data-order-todo-badge],[data-section-communication-count]').forEach(node=>node.remove());
 section.dataset.sectionLabel=renamed||sourceText(clone).trim().replace(/^✉\s*/,'');
 const title=heading.ownerDocument.createElement('span');title.className='order-section-title';
 const communication=heading.querySelector('[data-order-thread-summary]');communication?.remove();heading.querySelector('[data-order-todo-badge]')?.remove();
 while(heading.firstChild)title.append(heading.firstChild);
 if(!title.querySelector('.section-icon'))title.insertAdjacentHTML('afterbegin',sectionIcon(section.id.slice(14)));
 heading.append(title);
 if(communication){communication.classList.add('order-section-preview');heading.append(communication);}
 if(['order-section-agent-requests','order-section-todos','order-section-notes'].includes(section.id)&&!title.querySelector('[data-section-count]')){const count=heading.ownerDocument.createElement('span');count.className='badge';count.dataset.sectionCount='';title.append(count);}
 return communication;
}
export function bindSectionCollapse(root,account,type,{compact=false}={}){
 wrapOrderSummary(root,'order-section-order-component-overview','Situazione componenti',root.querySelector('#order-component-overview')||root.querySelector('.order-reader .component-overview'));
 const overview=root.querySelector('#order-section-order-component-overview'),assembly=root.querySelector('#order-assembly-summary');
 if(overview&&assembly)(overview.querySelector(':scope > .order-section-content')||overview).append(assembly);
 const compactComponents=root.querySelector('details.compact-order-components');if(compactComponents)compactComponents.id='order-section-compact-components';
 root.querySelectorAll('fieldset.order-section,.order-editor details[id^="order-section-"]').forEach(section=>{
  const native=section.tagName==='DETAILS',legend=section.querySelector(native?':scope > summary':'legend');
  if(!legend||!section.id||hasSectionController(section))return;
  const doc=section.ownerDocument,heading=native?legend:doc.createElement('button'),body=doc.createElement('div');
  section.classList.add('order-section');heading.classList.add('order-section-toggle');
  if(!native){heading.type='button';while(legend.firstChild)heading.append(legend.firstChild);legend.append(heading);}
  const communication=sectionTitle(section,heading);
  body.className='order-section-content';body.id=section.id+'-content';
  for(const node of [...section.childNodes])if(node!==legend)body.append(node);section.append(body);
  heading.setAttribute('aria-controls',body.id);
  const apply=open=>{
   if(native)section.open=open;else body.hidden=!open;
   section.classList.toggle('is-collapsed',!open);heading.setAttribute('aria-expanded',String(open));
   setUiAttribute(heading,'title',open?uiText(['Chiudi sezione']):uiText(['Apri sezione']));
   section.dispatchEvent(new CustomEvent('om-section-visibility',{detail:{open}}));
  };
  registerOrderSection(section,apply);apply(orderSectionDefaultOpen(section,compact));
  legend.addEventListener('click',event=>{
   // The coloured header includes padding outside the disclosure button.
   // Keep its other actions independent and let the button bubble here once.
   const action=event.target.closest?.('button,a,input,select,textarea,[role="button"]');
   if(event.defaultPrevented||action&&action!==heading)return;
   // Persist native disclosures synchronously, even if the order is immediately closed.
   if(native){event.preventDefault();apply(!section.open);}else animateDisclosure(section,()=>apply(body.hidden));
  });
  if(native)section.addEventListener('toggle',()=>{if(heading.getAttribute('aria-expanded')!==String(section.open))apply(section.open);});
  bindSectionSummary(section,heading,body,communication);
 });
 renumberOrderSections(root);applySectionContrast(root);
 if(!compact)bindSectionMoves(root,account);
 root.addEventListener('invalid',event=>openOrderSection(event.target.closest?.('fieldset.order-section,details.order-section')),true);
}

function bindSectionSummary(section,heading,body,communication){
 const summary=communication||section.ownerDocument.createElement('span');if(!communication){summary.className='order-section-preview';heading.append(summary);}
 const update=()=>{
  let parts=[];
  const badge=heading.querySelector('[data-section-count]'),notes=[...body.querySelectorAll('[data-order-note]')],todos=[...body.querySelectorAll('[data-todo-row]')];
  const total=section.id==='order-section-todos'?todos.length:section.id==='order-section-notes'?notes.length:Number(badge?.dataset.sectionTotal||0);
  const pending=section.id==='order-section-todos'?todos.filter(n=>!n.classList.contains('todo-done')).length:section.id==='order-section-notes'?notes.filter(n=>n.classList.contains('highlighted')).length:Number(badge?.dataset.sectionPending||0);
  if(badge){const pair=total+'/'+pending;if(badge.textContent!==pair)badge.textContent=pair;}
  if(communication){if(badge){setUiAttribute(badge,'title',communication.textContent);setUiAttribute(badge,'aria-label',communication.textContent);}return;}
  if(section.id==='order-section-notes')parts=[uiText(['',' note'],notes.length),uiText(['',' in evidenza'],notes.filter(n=>n.classList.contains('highlighted')).length)];
  else if(section.id==='order-section-attachments')parts=[uiText(['',' documenti'],body.querySelectorAll('.order-document-row').length)];
  else if(section.id==='order-section-todos')parts=[uiText(['',' attività'],body.querySelectorAll('[data-todo-row]').length),uiText(['',' da completare'],body.querySelectorAll('[data-todo-row]:not(.todo-done)').length)];
  else if(section.id==='order-section-nonconformities')parts=[uiText(['',' non conformità'],total),uiText(['',' da completare'],pending)];
  else if(body.querySelector('[data-overview-key]'))parts=[...body.querySelectorAll('.component-overview-item:is(.missing,.model-pending,.incomplete)')].map(el=>el.querySelector('strong').textContent+' · '+el.firstElementChild.lastElementChild.textContent);
  else {
   const controls=[...body.querySelectorAll('input,select,textarea')].filter(el=>(el.name||el.disabled)&&el.type!=='hidden'&&el.type!=='checkbox'&&el.type!=='radio'&&!el.closest('[data-component-key][hidden],.substitution-editor,.catalog-control details')&&!el.matches('.db-combobox input'));
   parts=controls.map(el=>{
    const value=el.tagName==='SELECT'?el.selectedOptions?.[0]?.textContent:el.value;
    if(!value||!el.value||value.trim()==='STANDARD'||el.name?.startsWith('NOTE ')||el.name?.startsWith('DOMANDA ')||el.name?.startsWith('GRUPPO '))return '';
    return value.trim();
   }).filter(Boolean);
   if(!parts.length)parts=[...body.querySelectorAll('.reader-field dd')].map(el=>el.textContent.trim()).filter(v=>v&&v!=='—');
  }
  const text=parts.join(' · ');if(summary.textContent!==text)summary.textContent=text;if(badge){setUiAttribute(badge,'title',text);setUiAttribute(badge,'aria-label',text);}
 };
 update();section.addEventListener('input',update);section.addEventListener('change',update);
 const observer=new MutationObserver(update);observer.observe(section,{childList:true,subtree:true,attributes:true,characterData:true,attributeFilter:['class','hidden','data-section-total','data-section-pending']});
 const dialog=section.closest('dialog');dialog?.addEventListener('close',()=>observer.disconnect(),{once:true});
}
