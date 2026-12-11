/** Responsabilità del modulo: Materiali: mancanze, arrivi e comunicazioni; modulo material-save-followup.
 * API principali: newMissingMaterials.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const open=row=>!row.archived&&!row.cancelled&&row.material_status==='missing';
export function newMissingMaterials(before,after,beforePresence={},afterPresence={}){const previous=new Map(before.filter(row=>!row.archived&&!row.cancelled).map(row=>[row.id,row]));const moreGroupParts=Object.keys(beforePresence).some(key=>beforePresence[key]===true&&afterPresence[key]!==true);return after.filter(open).filter(row=>{const old=previous.get(row.id);return !old||old.material_status!=='missing'||Number(row.quantity||1)>Number(old.quantity||1)||row.component_key==='GRUPPO'&&moreGroupParts;});}
