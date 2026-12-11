/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-sections.
 * API principali: technicalOrderSections, optionalOrderSections, normalizeSectionChoices, visibleComponentKeys, defaultOrderSections, opensFrameStatus, visibleOrderSections (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,setInterfaceText,setUiAttribute,uiText} from './i18n.js';
import {BIKE_ORIGIN_FIELD,bikeOrigin} from './bike-origin.js';
import {semanticKey,semanticFieldKey}from './catalog-identity.js';
import {componentRemoved,extraComponentEnabled,extraComponentName,extraTypeDefinition,onExtraType,onExtraComponent,registerOrderExtras}from './extra-components.js';
import {refreshSectionMoves} from './order-section-order.js';
import {openOrderSection} from './order-section-controller.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
// Visibility changes the layout only: hidden controls keep their values and bindings.
export const technicalOrderSections={
 'Bici e telaio':['MODELLO','TG','TELAIO'],
 'GRUPPO':['GRUPPO','PEDIVELLA','CORONE','CASSETTA','CATENA','DERAGLIATORE ANTERIORE','DERAGLIATORE POSTERIORE','BATTERIE','CAVI','MOVIMENTO CENTRALE','COMANDO DX','PINZA POSTERIORE','COMANDO SX','PINZA ANTERIORE','DISCO ANTERIORE','DISCO POSTERIORE'],
 'Ruote e pneumatici':['RUOTE','CORPETTO','COPERTONI','CAMERE'],
 'Cockpit':['MANUBRIO','STEM','NASTRO','GARMIN MOUNT'],
 'Sella e reggisella':['SELLA','REGGISELLA'],
 'Accessori':['CAGE','PEDALI','ALTRO1','ALTRO2','ALTRO3']
};
onExtraComponent(k=>{const title=extraTypeDefinition(k)?.section;const keys=technicalOrderSections[title]||technicalOrderSections.Accessori;if(!keys.includes(k))keys.push(k);});
onExtraType((key,section)=>{for(const keys of Object.values(technicalOrderSections)){const i=keys.indexOf(key);if(i>=0)keys.splice(i,1);}const keys=technicalOrderSections[section]||technicalOrderSections.Accessori;keys.push(key);});
// Historical automatic defaults do not establish that an order contains a group.
// The bottom bracket remains selectable from its own catalog.
const standard=new Set([...STANDARD_COMPONENTS,'MOVIMENTO CENTRALE']);
const clean=semanticKey;
export const optionalOrderSections=Object.keys(technicalOrderSections);
// An old partial exclusion cannot hide the other half of the unified section.
export function normalizeSectionChoices(values=[],included=false){values=Array.isArray(values)?values:[];const old=['Trasmissione','Freni e comandi'];return [...new Set([...values.filter(t=>!old.includes(t)),...((included?old.some(t=>values.includes(t)):old.every(t=>values.includes(t)))?['GRUPPO']:[])])];}
export const visibleComponentKeys=(fields={},record={},materials=[])=>{registerOrderExtras(fields);return new Set([...visibleOrderSections(fields,record,materials)].flatMap(title=>technicalOrderSections[title]||[]).filter(k=>!componentRemoved(fields,k)&&extraComponentEnabled(fields,k,record,materials)));};
export function defaultOrderSections(type){
 const t=semanticFieldKey('TIPO',type).replace(/[.]+$/,'').replace(/\s+/g,' ');
 if(t==='BICI COMPLETA')return [...optionalOrderSections];
 if(t==='KIT TELAIO')return ['Bici e telaio','Cockpit','Sella e reggisella'];
 if(['TELAIO','SOLO TELAIO','GARANZIA'].includes(t))return ['Bici e telaio'];
 const result=[];
 if(/RUOT|CORPETT|COPERTON|PNEUMATIC|CAMER/.test(t))result.push('Ruote e pneumatici');
 if(/GRUPP|TRASMISSION|PEDIVELL|CORON|CASSETT|CATEN|DERAGLIATOR|BATTER|CAVI|MOVIMENTO CENTRALE|FREN|COMAND|PINZ|DISC/.test(t))result.push('GRUPPO');
 if(/MANUBR|STEM|NASTR|COCKPIT|GARMIN MOUNT/.test(t))result.push('Cockpit');
 if(/SELLA|REGGISELL/.test(t))result.push('Sella e reggisella');
 if(/ACCESSOR|CAGE|PORTABORR|PEDALI/.test(t))result.push('Accessori');
 return result;
}
export const opensFrameStatus=(previous,next)=>!defaultOrderSections(previous).includes('Bici e telaio')&&defaultOrderSections(next).includes('Bici e telaio');
export function visibleOrderSections(fields={},record={},materials=[],added=[]){
 const isCancelled=/\bANN\b/.test(clean(fields.S))||semanticFieldKey('STATO',fields.STATO)==='ANNULLATO';const excluded=new Set(normalizeSectionChoices(record.excluded_sections));added=normalizeSectionChoices([...(record.included_sections||[]),...added],true);const result=new Set([...(isCancelled?[]:defaultOrderSections(fields.TIPO)).filter(t=>!excluded.has(t)),...added]);
 for(const [title,keys] of Object.entries(technicalOrderSections))if(keys.some(k=>{
  if(componentRemoved(fields,k))return false;if(fields['NOME '+k])return true;if(clean(fields['DOMANDA AGENTE '+k]))return true;if(clean(fields['NON PRESENTE '+k])==='SI')return true;const value=clean(fields[k]);
  return (value&&!(standard.has(k)&&value==='STANDARD'))||clean(fields['GIA MONTATO '+k])==='SI'||clean(fields['DEL CLIENTE '+k])==='SI'||clean(fields['GIA REPERITO '+k])==='SI'||clean(fields['USATO '+k])==='SI'||clean(fields['MODELLO DA SCEGLIERE '+k])==='SI'||clean(fields['NOTE '+k])||clean(fields['GRUPPO '+k])||!isCancelled&&(record.component_substitutions?.[k]||record.group_present?.[k])||materials.some(m=>m.component_key===k&&!m.archived&&!m.cancelled&&m.material_status!=='available');
 }))result.add(title);
 if(bikeOrigin(fields)!=='NO')result.add('Bici e telaio');
 if(clean(fields['STATO TELAIO']))result.add('Bici e telaio');
 for(const title of excluded)if(!added.includes(title))result.delete(title);
 return result;
}
export function bindOrderSections({form,root,record,materials,sectionId,sectionState={excluded:new Set(normalizeSectionChoices(record?.excluded_sections)),removed:new Set()},onRemove}){
 const added=sectionState.included||new Set();
 const update=()=>{
  const fields={...record?.fields,...Object.fromEntries(new FormData(form))};
  const visible=visibleOrderSections(fields,{...record,excluded_sections:[...sectionState.excluded]},materials,[...added]);
  for(const title of optionalOrderSections){
   const id=sectionId(title),section=root.querySelector('#'+id);
   if(section)section.hidden=!visible.has(title);
   root.querySelectorAll('[data-order-section-target]').forEach(b=>{if(b.dataset.orderSectionTarget===id)b.hidden=!visible.has(title);});
  }
  root.querySelectorAll('[data-add-order-section]').forEach(b=>{b.hidden=visible.has(b.dataset.addOrderSection);});
  const picker=root.querySelector('[data-order-section-picker]');
  if(picker)picker.hidden=optionalOrderSections.every(title=>visible.has(title));
  refreshSectionMoves(root);
 };
 let previousType=record?.fields?.TIPO??form.elements?.namedItem?.('TIPO')?.value??'',typePosition=null;
 const typeAnchor=control=>control.hidden?control.previousElementSibling?.querySelector('[role="combobox"]')||control:control;
 form.addEventListener('input',event=>{if(event.target.name==='TIPO')typePosition=typeAnchor(event.target).getBoundingClientRect?.().top;});
 form.addEventListener('change',event=>{
  if(event.target.name!=='TIPO')return;
  const control=typeAnchor(event.target),body=root.querySelector('.sheet-body'),top=typePosition??control.getBoundingClientRect?.().top;typePosition=null;
  const nextType=event.target.value,open=opensFrameStatus(previousType,nextType);previousType=nextType;
  update();if(open)openOrderSection(root.querySelector('#order-section-status'));
  // Keep the type selector in place when sections above it expand or summaries appear.
  if(body&&Number.isFinite(top))body.scrollTop+=control.getBoundingClientRect().top-top;
 });
 root.querySelectorAll('[data-add-order-section]').forEach(button=>button.onclick=()=>{
  const title=button.dataset.addOrderSection;sectionState.excluded.delete(title);added.add(title);update();form.dispatchEvent?.(new Event('input',{bubbles:true}));
  const picker=button.closest('details');if(picker)picker.open=false;
  const section=root.querySelector('#'+sectionId(title));openOrderSection(section);section?.scrollIntoView({behavior:'smooth',block:'start'});
  const legend=section?.querySelector('legend');if(legend){legend.tabIndex=-1;legend.focus({preventScroll:true});}
 });
 if(onRemove)for(const title of optionalOrderSections){const section=root.querySelector('#'+sectionId(title));if(!section)continue;const button=section.ownerDocument.createElement('button');button.type='button';button.className='section-remove-button';setInterfaceText(button,uiText(["Elimina sezione"]));setUiAttribute(button,'aria-label',uiText(["Elimina sezione ",""],title));section.querySelector('legend').append(button);button.onclick=()=>{if(onRemove(title)===false)return;added.delete(title);sectionState.excluded.add(title);sectionState.removed.add(title);update();form.dispatchEvent(new Event('input',{bubbles:true}));form.dispatchEvent(new Event('change',{bubbles:true}));};}
 update();
 return update;
}

export function sectionFieldKeys(title,fields={}){registerOrderExtras(fields);const keys=[...(technicalOrderSections[title]||[])];if(title==='Bici e telaio')keys.push('STATO TELAIO',BIKE_ORIGIN_FIELD);const result=keys.flatMap(k=>[k,'NOTE '+k,'DEL CLIENTE '+k,'GIA REPERITO '+k,'USATO '+k,'GIA MONTATO '+k,'MODELLO DA SCEGLIERE '+k,'NON PRESENTE '+k,'GRUPPO '+k,'DOMANDA AGENTE '+k,...(/^ALTRO/.test(k)?['NOME '+k]:[])]);if(title==='GRUPPO')result.push('DISCHI','NOTE DISCHI','DISCHI ORIGINALE','NOTE DISCHI ORIGINALE','DISCHI DA VERIFICARE');return [...new Set(result)];}
