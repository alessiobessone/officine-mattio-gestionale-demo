/** Responsabilità: distinguere il cambio della richiesta mancante dalla sostituzione montata, senza scritture. */
import {semanticFieldKey} from './catalog-identity.js';
import {componentRemoved} from './extra-components.js';
export function changedMissingComponents(before,after,materials,substitutions={}){
 return materials.filter(m=>m.component_key&&m.material_status==='missing'&&!m.archived&&!m.cancelled).map(m=>m.component_key).filter(key=>!substitutions[key]&&!componentRemoved(after,key)&&String(after[key]||'').trim()&&semanticFieldKey(key,before[key])!==semanticFieldKey(key,after[key]));
}
