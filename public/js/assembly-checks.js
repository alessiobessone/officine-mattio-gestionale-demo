/** Responsabilità del modulo: Supporto applicativo: assembly checks.
 * API principali: ASSEMBLY_CHECK_ROWS, assemblyCheckState, checkCodes, assemblyComponentAnnotation.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {componentAlreadyMounted} from './component-mounted.js';
import {componentModelPending} from './component-model-choice.js';
import {componentNotPresent} from './component-presence.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {GROUP_PART_COMPONENTS} from './material-management.js';
import {visibleComponentKeys} from './order-sections.js';
import {componentAlreadyProcured,procuredField} from './component-procured.js';
import {componentCustomerSupplied} from './customer-components.js';
import {componentUsed} from './used-components.js';
export const ASSEMBLY_CHECK_ROWS={12:['GRUPPO'],13:['PEDIVELLA'],14:['CORONE'],15:['CASSETTA'],16:['DISCO ANTERIORE','DISCO POSTERIORE'],17:['COMANDO DX','PINZA POSTERIORE','COMANDO SX','PINZA ANTERIORE'],18:['CATENA'],19:['DERAGLIATORE ANTERIORE'],20:['DERAGLIATORE POSTERIORE'],21:['BATTERIE','CAVI'],22:['MOVIMENTO CENTRALE'],23:['RUOTE','CORPETTO'],24:['MANUBRIO'],25:['STEM'],26:['REGGISELLA'],27:['SELLA'],28:['COPERTONI'],29:['CAMERE'],30:['CAGE'],31:['NASTRO'],32:['ALTRO1'],33:['ALTRO2'],34:['ALTRO3']};
// Presence means specified/not reported missing, never a mechanic's verification.
export function assemblyCheckState(fields,record={},materials=[],rowKeys=ASSEMBLY_CHECK_ROWS){
 const active=materials.filter(m=>!m.cancelled&&!m.archived),visible=visibleComponentKeys(fields,record,active),group=active.find(m=>m.component_key==='GRUPPO'),groupMissing=!componentNotPresent(fields,'GRUPPO')&&group?.material_status==='missing',presence=record.group_present||{};
 const components={};
 for(const key of new Set(Object.values(rowKeys).flat())){if(componentNotPresent(fields,key)||!visible.has(key)){components[key]={notPresent:true,missing:false,present:false,used:false,substituted:false};continue;}
  const m=active.find(m=>m.component_key===key),inGroup=GROUP_PART_COMPONENTS.includes(key);
  const missing=!!(m?.material_status==='missing'||(groupMissing&&inGroup&&!presence[key]&&!componentAlreadyMounted(fields,key)&&!componentAlreadyProcured(fields,key)&&m?.material_status!=='arrived'));
  const specified=!!String(fields[key]||fields['NOTE '+key]||'').trim()||(STANDARD_COMPONENTS.includes(key)&&visible.has(key));
  components[key]={...(componentModelPending(fields,key)&&!componentAlreadyMounted(fields,key)?{modelPending:true}:{}),missing,present:!missing&&(componentAlreadyMounted(fields,key)||componentAlreadyProcured(fields,key)||!componentModelPending(fields,key)&&(specified||m?.material_status==='arrived'||groupMissing&&inGroup&&!!presence[key])),used:!missing&&componentUsed(fields,key),substituted:!missing&&!!record.component_substitutions?.[key]?.last};
 }
 const rows=Object.fromEntries(Object.entries(rowKeys).map(([row,keys])=>[row,Object.fromEntries(['present','missing','used','substituted'].map(flag=>[flag,keys.some(k=>components[k][flag])&&(flag!=='present'||!keys.some(k=>components[k].missing))]))]));
 for(const [row,keys]of Object.entries(rowKeys))rows[row].notPresent=keys.every(k=>components[k].notPresent);for(const [row,keys]of Object.entries(rowKeys))if(keys.some(k=>components[k].modelPending))rows[row].present=false;if(components.RUOTE.notPresent){rows[23].notPresent=true;rows[23].present=false;}return {components,rows};
}
export const checkCodes=s=>[s.present?'P':'',s.missing?'M':'',s.used?'U':'',s.substituted?'S':''].filter(Boolean).join('/');

export const assemblyComponentAnnotation=(fields,record,key)=>componentNotPresent(fields,key)?'':[componentCustomerSupplied(fields,key)?'DEL CLIENTE':'',componentAlreadyProcured(fields,key)?'GIÀ REPERITO':'',componentUsed(fields,key)?'(U)':'',componentAlreadyMounted(fields,key)?'(M)':'',componentModelPending(fields,key)?'MODELLO DA SCEGLIERE':'',record?.component_substitutions?.[key]?.last?'(S)':''].filter(Boolean).join(' ');
