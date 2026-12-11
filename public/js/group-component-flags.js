/** Responsabilità del modulo: Gruppi: contesto, disponibilità e filtri; modulo group-component-flags.
 * API principali: GROUP_FLAG_PARTS, GROUP_FLAG_PREFIXES, groupFlagTargets, setGroupComponentFlag, groupFlagChoicePatch.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {onExtraType} from './extra-components.js';
import {STANDARD_GROUP_COMPONENTS} from './component-groups.js';
export const GROUP_FLAG_PARTS=[...new Set(['PEDIVELLA','CORONE','CASSETTA',...STANDARD_GROUP_COMPONENTS,'DISCO ANTERIORE','DISCO POSTERIORE'])];
export const GROUP_FLAG_PREFIXES=['NON PRESENTE ','MODELLO DA SCEGLIERE ','GIA MONTATO ','DEL CLIENTE ','GIA REPERITO ','USATO '];
export const groupFlagTargets=key=>key==='GRUPPO'?['GRUPPO',...GROUP_FLAG_PARTS]:[key];
// Only an explicit root toggle propagates; later individual choices remain independent.
export function setGroupComponentFlag(form,key,checked,prefix,dataset){
 const property='component'+dataset.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()).replace(/^./,c=>c.toUpperCase()),boxes=form.querySelectorAll('[data-component-'+dataset+']');
 for(const part of groupFlagTargets(key)){const value=form.elements.namedItem(prefix+part);if(!value||value.disabled)continue;value.value=checked?'SI':'';for(const box of boxes)if(box.dataset[property]===part&&!box.disabled)box.checked=checked;}
}
export function groupFlagChoicePatch(previous={},values={},patch={}){const result={...patch};for(const prefix of GROUP_FLAG_PREFIXES)if(Object.hasOwn(patch,prefix+'GRUPPO'))for(const key of GROUP_FLAG_PARTS)if(Object.hasOwn(values,prefix+key))result[prefix+key]=values[prefix+key];return result;}

onExtraType((key,section)=>{if(section==='GRUPPO'&&!GROUP_FLAG_PARTS.includes(key))GROUP_FLAG_PARTS.push(key);});
