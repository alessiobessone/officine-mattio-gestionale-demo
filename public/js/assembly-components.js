/** Responsabilità del modulo: Supporto applicativo: assembly components.
 * API principali: ASSEMBLY_COMPONENTS, RETIRED_COMPONENTS, STANDARD_COMPONENTS, GROUP_MATERIAL_COMPONENTS, HIDDEN_COMPONENT_FIELDS, componentValue, ASSEMBLY_KEYS (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {componentAlreadyProcured} from './component-procured.js';
import {componentCustomerSupplied} from './customer-components.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {componentModelPending} from './component-model-choice.js';
import {componentRemoved,isExtraComponent}from './extra-components.js';
import {componentNotPresent} from './component-presence.js';
import {componentGroup,STANDARD_GROUP_COMPONENTS} from './component-groups.js';
export const ASSEMBLY_COMPONENTS=[
 {key:'COMANDO DX',label:'Comando DX',parent:'GRUPPO',family:1},
 {key:'PINZA POSTERIORE',label:'Pinza posteriore',parent:'GRUPPO',family:1},
 {key:'COMANDO SX',label:'Comando SX',parent:'GRUPPO',family:1},
 {key:'PINZA ANTERIORE',label:'Pinza anteriore',parent:'GRUPPO',family:1},
 {key:'CATENA',label:'Catena',parent:'GRUPPO',family:1,row:18},
 {key:'DERAGLIATORE ANTERIORE',label:'Deragliatore anteriore',parent:'GRUPPO',family:1,row:19},
 {key:'DERAGLIATORE POSTERIORE',label:'Deragliatore posteriore',parent:'GRUPPO',family:1,row:20},
 {key:'BATTERIE',label:'Batterie',parent:'GRUPPO',family:1},
 {key:'CAVI',label:'Cavi',parent:'GRUPPO',family:1},
 {key:'MOVIMENTO CENTRALE',label:'Movimento centrale',parent:'GRUPPO',family:1,row:22},
 {key:'DISCO ANTERIORE',label:'Disco anteriore',parent:'DISCHI',family:1},
 {key:'DISCO POSTERIORE',label:'Disco posteriore',parent:'DISCHI',family:1}
];
export const RETIRED_COMPONENTS=['SPESSORI','KIT FRENO E COMANDI','BATTERIE E CAVI'];
export const STANDARD_COMPONENTS=['CATENA','DERAGLIATORE ANTERIORE','DERAGLIATORE POSTERIORE','BATTERIE','CAVI','COMANDO DX','PINZA POSTERIORE','COMANDO SX','PINZA ANTERIORE'];
export const GROUP_MATERIAL_COMPONENTS=['PEDIVELLA','CORONE','CASSETTA',...STANDARD_GROUP_COMPONENTS.filter(k=>!['PEDIVELLA','CORONE','CASSETTA','DISCO ANTERIORE','DISCO POSTERIORE'].includes(k))];
export const HIDDEN_COMPONENT_FIELDS=[...RETIRED_COMPONENTS,...RETIRED_COMPONENTS.map(k=>'NOTE '+k),'DISCHI','NOTE DISCHI','DISCHI ORIGINALE','NOTE DISCHI ORIGINALE','DISCHI DA VERIFICARE'];
export const componentValue=(f,k)=>componentRemoved(f,k)?'':componentNotPresent(f,k)?'NON PRESENTE':STANDARD_COMPONENTS.includes(k)?'STANDARD'+(componentGroup(f,k)?' ('+componentGroup(f,k)+')':''):String(f[k]||'')+(componentGroup(f,k)?' ('+componentGroup(f,k)+')':'');
export const componentDisplayValue=(f,k)=>{const value=componentValue(f,k);return value&&k==='CORPETTO'&&!componentNotPresent(f,k)?value+' · Ruota associata: '+(String(f.RUOTE||'').trim()||'Ruota non indicata'):value;};
export const ASSEMBLY_KEYS=ASSEMBLY_COMPONENTS.map(c=>c.key);
export function physicalComponentColumn(field){if(field.startsWith('GIA REPERITO '))return physicalComponentColumn(field.slice(13));if(field.startsWith('DEL CLIENTE '))return physicalComponentColumn(field.slice(12));if(field.startsWith('GIA MONTATO '))return physicalComponentColumn(field.slice(12));if(field.startsWith('MODELLO DA SCEGLIERE '))return physicalComponentColumn(field.slice(21));if(field.startsWith('NOME ')&&isExtraComponent(field.slice(5)))return Number(field.slice(10))>3?'ALTRO3':field.slice(5);const k=field.startsWith('NOTE ')?field.slice(5):field;if(['GARMIN MOUNT','PEDALI'].includes(k))return 'ALTRO3';if(isExtraComponent(k)&&Number(k.slice(5))>3)return 'ALTRO3';if(field.startsWith('GRUPPO ')&&STANDARD_GROUP_COMPONENTS.includes(field.slice(7)))return 'GRUPPO';return ASSEMBLY_COMPONENTS.find(c=>c.key===k)?.parent||(k==='CORPETTO'?'RUOTE':k);}
export function splitLegacyDiscs(value,note=''){const raw=String(value||'').trim(),match=raw.match(/^(.*?)(\d{3})\s*\/\s*(\d{3})(.*)$/);const common=String(note||'');if(match)return {'DISCO ANTERIORE':[match[1].trim(),match[2],match[4].trim()].filter(Boolean).join(' '),'DISCO POSTERIORE':[match[1].trim(),match[3],match[4].trim()].filter(Boolean).join(' '),'NOTE DISCO ANTERIORE':common,'NOTE DISCO POSTERIORE':common};return {'DISCO ANTERIORE':raw,'DISCO POSTERIORE':raw,'NOTE DISCO ANTERIORE':common,'NOTE DISCO POSTERIORE':common};}
export const hasSplitDiscs=f=>Object.hasOwn(f,'DISCO ANTERIORE')||Object.hasOwn(f,'DISCO POSTERIORE');
export function discText(f,{legacy=false}={}){return [['Anteriore','DISCO ANTERIORE'],['Posteriore','DISCO POSTERIORE']].filter(([,k])=>f[k]||f['NOTE '+k]||componentNotPresent(f,k)).map(([label,k])=>label+': '+(componentNotPresent(f,k)?'NON PRESENTE':String(f[k]||'')+(f['NOTE '+k]?(legacy?' ':' | Note '+label.toLowerCase()+': ')+f['NOTE '+k]:''))).join(legacy?' - ':' | ');}
export function assemblyToSheet(f,result,{legacy=false}={}){for(const c of ASSEMBLY_COMPONENTS.filter(c=>c.parent!=='DISCHI'&&!componentRemoved(f,c.key))){if(STANDARD_COMPONENTS.includes(c.key)&&!componentCustomerSupplied(f,c.key)&&!componentAlreadyProcured(f,c.key)&&(legacy&&!componentGroup(f,c.key)&&!componentNotPresent(f,c.key)&&!componentModelPending(f,c.key)&&!componentAlreadyMounted(f,c.key)||!Object.hasOwn(f,c.key)&&!componentModelPending(f,c.key)&&!componentAlreadyMounted(f,c.key)))continue;const value=componentNotPresent(f,c.key)?'NON PRESENTE':STANDARD_COMPONENTS.includes(c.key)?'STANDARD':componentValue(f,c.key),note=String(f['NOTE '+c.key]||'');if(value||note)result[c.parent]=(result[c.parent]||'')+' | '+c.key+': '+value+(note?(legacy?' ':' | Note '+c.key+': ')+note:'');}for(const k of STANDARD_GROUP_COMPONENTS)if(!componentRemoved(f,k)&&!componentNotPresent(f,k)&&componentGroup(f,k))result.GRUPPO=(result.GRUPPO||'')+' | Gruppo '+k+': '+componentGroup(f,k);result.DISCHI=discText(f,{legacy});return result;}
