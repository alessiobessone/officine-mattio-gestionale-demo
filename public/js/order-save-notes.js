/** Annotazioni operative aggiunte alla richiesta di salvataggio, mai durante l'editing. */
import {ORDER_NOTES_FIELD,orderNotes} from './order-notes.js';
import {ORDER_COMPONENTS} from './domain.js';
import {isExtraComponent,extraTypeDefinition} from './extra-components.js';
import {materialLabel} from './material-management.js';
const operationalLabel=(key,before,patch)=>{if(!isExtraComponent(key))return materialLabel(key,{...before,...patch});for(const value of[extraTypeDefinition(key)?.name,patch['NOME '+key],before['NOME '+key]]){const name=String(value||'').trim();if(name&&!/^(?:ALTRO\s*\d+|Component[ei] aggiuntiv[oi]\s*\d+)$/i.test(name))return name;}return 'Componente aggiuntivo '+Number(key.slice(5));};
export function withOperationalNotes(before,patch,materials=[],changes={},componentChanges=true){
 if(!before.ORDINE)return patch;
 const text=[];
 if(String(before.TELAIO||'').trim()&&Object.hasOwn(patch,'TELAIO')&&String(before.TELAIO||'').trim()!==String(patch.TELAIO||'').trim())text.push('Numero telaio: '+before.TELAIO+' → '+(patch.TELAIO||'Non indicato'));
 for(const key of ['GRUPPO',...ORDER_COMPONENTS]){
  if(componentChanges&&Object.hasOwn(patch,key)&&String(patch[key]??'')!==String(before[key]??''))text.push(operationalLabel(key,before,patch)+': '+(before[key]||'Non indicato')+' → '+(patch[key]||'Non indicato'));
  if(changes.components?.[key]?.status==='arrived'&&materials.some(m=>m.component_key===key&&m.material_status==='missing'&&!m.cancelled&&!m.archived))text.push('Materiale arrivato: '+operationalLabel(key,before,patch)+'.');
 }
 for(const extra of changes.extras||[])if(extra.status==='arrived'&&materials.some(m=>m.id===extra.id&&m.material_status==='missing'))text.push('Materiale arrivato: '+(extra.description||materials.find(m=>m.id===extra.id)?.description||'Materiale aggiuntivo')+'.');
 if(!text.length)return patch;
 return {...patch,[ORDER_NOTES_FIELD]:JSON.stringify([...orderNotes({...before,...patch}),{id:crypto.randomUUID(),text:text.join('\n'),highlight:false}])};
}
