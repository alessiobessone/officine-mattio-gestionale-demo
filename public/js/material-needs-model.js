/** Responsabilità del modulo: Materiali: mancanze, arrivi e comunicazioni; modulo material-needs-model.
 * API principali: materialNeedsLines, aggregateMaterialNeeds.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {compareNatural} from './natural-sort.js';
import {GROUP_PART_COMPONENTS} from './material-management.js';
import {cancelled,completed,norm,normField} from './domain.js';
import {componentSituationData} from './component-overview.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {componentAlreadyProcured} from './component-procured.js';
import {componentCustomerSupplied} from './customer-components.js';
import {boxCreated} from './box-state.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {effectiveComponentGroup,componentGroup} from './component-groups.js';
import {isExtraComponent} from './extra-components.js';
import {visibleComponentKeys} from './order-sections.js';
export const MATERIAL_NEEDS_STATES=[['procure','DA REPERIRE'],['missing','MANCANTI'],['present','PRESENTI']];
const alreadyPresent=(fields,key)=>componentAlreadyMounted(fields,key)||componentCustomerSupplied(fields,key)||componentAlreadyProcured(fields,key);
const quantity=m=>Number.isFinite(Number(m?.quantity))&&Number(m.quantity)>0?Number(m.quantity):1;
export function materialNeedsLines(orders=[],materials=[],{includeCompleted=false}={}){
 const byOrder=new Map();for(const m of materials)if(!m.archived&&!m.cancelled){if(!byOrder.has(m.order_id))byOrder.set(m.order_id,[]);byOrder.get(m.order_id).push(m);}
 const lines=[];let unindicated=0,legacy=0;
 for(const order of orders){const f=order.fields||{};if(cancelled(f)||!includeCompleted&&(completed(f)||normField('STATO TELAIO',f['STATO TELAIO'])==='VL) CONCLUSO'||['SPEDITO-CONCLUSO','RITIRATO IN SEDE'].includes(normField('STATO',f.STATO))))continue;
 const active=byOrder.get(order.id)||[],situation=componentSituationData(f,active,order.group_present,order),wheel=situation.find(c=>c.key==='RUOTE'),wheelModel=wheel?.status==='not-planned'?'NON PRESENTE':String(f.RUOTE||'').trim()||'Ruota non indicata',wheelStatus=wheel?.stateLabel||(boxCreated(f)?'PRESENTE':'DA REPERIRE'),group=active.find(m=>m.component_key==='GRUPPO'&&m.material_status==='missing');
 if(order.material_legacy?.fields?.MANCA&&!order.material_legacy?.converted_at)legacy++;
 const add=(key,label,model,missing,qty=1,note='')=>{const type=isExtraComponent(key)?'extra:'+norm(label):key;lines.push({wheel:key==='CORPETTO'?wheelModel:'',wheelNote:key==='CORPETTO'?String(f['NOTE RUOTE']||''):'',wheelStatus:key==='CORPETTO'?wheelStatus:'',orderId:order.id,number:f.ORDINE,agent:f.AGENTE||'',frameStatus:f['STATO TELAIO']||'',orderType:f.TIPO||'Non indicato',component:type,label,model:model||'Modello non indicato',quantity:qty,note,group:key==='GRUPPO'||GROUP_PART_COMPONENTS.includes(key)?effectiveComponentGroup(f,key):'',bucket:missing?'missing':boxCreated(f)||alreadyPresent(f,key)?'present':'procure'});};
 for(const c of situation){
 if(c.status==='not-planned')continue;
 const own=active.find(m=>m.component_key===c.key),provided=alreadyPresent(f,c.key),missing=c.status==='missing'&&(!provided||own?.material_status==='missing'),standard=STANDARD_COMPONENTS.includes(c.key);let model=standard?(componentGroup(f,c.key)||String(f.GRUPPO||'').trim()):String(f[c.key]||'').trim();
 const unspecified=!model||/^(NON INDICAT[OA]|DA INDICARE|—|-|NON PRESENTE)$/i.test(model);
 if(!missing&&!provided&&(c.status==='model-pending'||unspecified)){unindicated++;continue;}
 if(provided&&(unspecified||c.status==='model-pending'))model='';
 if(standard)model='STANDARD';
 add(c.key,c.label,model,missing,own?quantity(own):missing&&group&&c.key!=='GRUPPO'?quantity(group):1,c.note);
 }
 const visible=visibleComponentKeys(f,order,active);if(visible.has('TELAIO')||visible.has('MODELLO')){const missing=/MANCA/i.test(f.TELAIO||'')||active.some(m=>m.component_key==='TELAIO'&&m.material_status==='missing'),model=[f.MODELLO,f.TG].filter(Boolean).join(' · ');if(model||missing||alreadyPresent(f,'TELAIO'))add('TELAIO','Telaio',model,missing,quantity(active.find(m=>m.component_key==='TELAIO')));else unindicated++;}
 for(const m of active.filter(m=>!m.component_key&&['missing','arrived'].includes(m.material_status))){const detail=String(m.material_detail||m.description||'Materiale da specificare'),split=detail.indexOf('|');add('MATERIALE LIBERO','Materiale aggiuntivo',split<0?detail:detail.slice(0,split).trim(),m.material_status==='missing',quantity(m),split<0?'':detail.slice(split+1).trim());}
 }
 return {lines,unindicated,legacy};
}
export function aggregateMaterialNeeds(lines=[],{kinds=[],components=[],componentGroups=[],wheels=[],procurementStates=[],query=''}={}){const selected=lines.filter(l=>(!wheels.length||l.component==='CORPETTO'&&wheels.some(w=>normField('RUOTE',w)===normField('RUOTE',l.wheel)))&&(!procurementStates.length||procurementStates.includes(l.bucket))&&(!kinds.length||kinds.some(k=>normField('TIPO',k)===normField('TIPO',l.orderType)))&&(!components.length||components.includes(l.component))&&(!componentGroups.length||componentGroups.some(g=>normField('GRUPPO',g)===normField('GRUPPO',l.group||'Non indicato')))&&(!query||norm([l.label,l.model,l.group,l.wheel,l.wheelNote].join(' ')).includes(norm(query))));const groups=new Map();for(const line of selected){const key=JSON.stringify([line.component,norm(line.model),normField('GRUPPO',line.group),normField('RUOTE',line.wheel)]);if(!groups.has(key))groups.set(key,{component:line.component,label:line.label,model:line.model,wheel:line.wheel||'',group:line.group,missing:0,present:0,procure:0,orders:[]});const row=groups.get(key);row[line.bucket]+=line.quantity;row.orders.push(line);}return [...groups.values()].sort((a,b)=>compareNatural(a.label,b.label)||compareNatural(a.model,b.model)||compareNatural(a.wheel,b.wheel)||String(a.group).localeCompare(String(b.group),'it'));}
