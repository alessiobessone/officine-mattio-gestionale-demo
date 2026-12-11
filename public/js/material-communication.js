/** Responsabilità del modulo: Materiali: mancanze, arrivi e comunicazioni; modulo material-communication.
 * API principali: communicationMaterials, materialCommunicationDescriptions.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {conciseMaterialDescription,conciseStoredMaterial} from './material-management.js';
const component=row=>row.component_key||String(row.material_key||'').match(/^COMPONENTE:([^:]+)(?::|$)/)?.[1]||'';
// Descriptions in the registry retain their full context. Only this selected communication is shortened.
export function communicationMaterials(rows=[],fields={}){
 const selected=[...rows],wheel=selected.find(m=>component(m)==='RUOTE'),freehub=selected.find(m=>component(m)==='CORPETTO');
 if(wheel&&freehub&&selected.indexOf(wheel)>selected.indexOf(freehub)){selected.splice(selected.indexOf(wheel),1);selected.splice(selected.indexOf(freehub),0,wheel);}
 return selected.map(m=>{const key=component(m)||m.component_key;return {...m,communication_description:key?conciseMaterialDescription(key,fields,m.quantity||1,{relativeWheel:!!wheel&&key==='CORPETTO'}):conciseStoredMaterial(m.description||m.material_detail)};});
}
export const materialCommunicationDescriptions=(rows,fields)=>communicationMaterials(rows,fields).map(m=>m.communication_description);
