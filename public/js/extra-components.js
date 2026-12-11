/** Responsabilità del modulo: Supporto applicativo: extra components.
 * API principali: EXTRA_COMPONENTS, onExtraComponent, registerExtraComponent, extraKeys, registerOrderExtras, extraNameField, isExtraComponent (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {semanticFieldKey} from './catalog-identity.js';
export const EXTRA_COMPONENTS=['ALTRO1','ALTRO2','ALTRO3'];
const listeners=[];export const onExtraComponent=listener=>{listeners.push(listener);for(const k of EXTRA_COMPONENTS.slice(3))listener(k);};
export function registerExtraComponent(key){if(!/^ALTRO[1-9][0-9]*$/.test(key)||key.length>12)throw Error('Componente aggiuntivo non valido.');if(!EXTRA_COMPONENTS.includes(key)){EXTRA_COMPONENTS.push(key);EXTRA_COMPONENTS.sort((a,b)=>Number(a.slice(5))-Number(b.slice(5)));listeners.forEach(fn=>fn(key));}return key;}
export function extraKeys(fields={}){return [...new Set(['ALTRO1','ALTRO2','ALTRO3',...Object.keys(fields).map(k=>k.replace(/^(?:NOTE |NOME |DEL CLIENTE |GIA REPERITO |USATO |GIA MONTATO |MODELLO DA SCEGLIERE |NON PRESENTE |RIMOSSO |DOMANDA AGENTE )/,'' )).filter(k=>/^ALTRO[1-9][0-9]*$/.test(k))])].sort((a,b)=>Number(a.slice(5))-Number(b.slice(5)));}
export function registerOrderExtras(fields={}){extraKeys(fields).forEach(registerExtraComponent);}
export const extraNameField=key=>'NOME '+key;
export const isExtraComponent=key=>/^ALTRO[1-9][0-9]*$/.test(key);
export const extraComponentName=(fields,key)=>String(fields?.[extraNameField(key)]||typeDefinitions.get(key)?.name||'').trim();
export function extraComponentEnabled(fields,key,record={},materials=[]){
 if(fields?.['RIMOSSO '+key]==='SI')return false;
 // Pedali is offered as an optional type; an explicit restore keeps even an empty card.
 if(!isExtraComponent(key)&&(key!=='PEDALI'||semanticFieldKey('TIPO',fields?.TIPO)!=='BICI COMPLETA'))return true;
 if(key==='PEDALI'&&Object.hasOwn(fields||{},'RIMOSSO '+key)&&fields['RIMOSSO '+key]==='')return true;
 return !![fields?.[key],fields?.['NOTE '+key],fields?.[extraNameField(key)],fields?.['DOMANDA AGENTE '+key],...['DEL CLIENTE ','GIA REPERITO ','USATO ','GIA MONTATO ','MODELLO DA SCEGLIERE ','NON PRESENTE '].map(prefix=>fields?.[prefix+key]==='SI'?'SI':''),record.component_substitutions?.[key]].some(v=>String(v??'').trim())||materials.some(m=>m.component_key===key&&!m.archived&&!m.cancelled&&m.material_status!=='available');
}
export function extraComponentLabel(fields,key){return extraComponentName(fields,key)||'Componente aggiuntivo '+Number(key.slice(5));}
export function projectExtraNames(fields,result,{legacy=false}={}){const projected={...result};for(const key of ['ALTRO1','ALTRO2','ALTRO3']){const name=extraComponentName(fields,key);if(name)projected[key]=name+(String(projected[key]||'').trim()?': '+String(projected[key]).trim():'');}const tail=extraKeys(fields).filter(k=>Number(k.slice(5))>3&&extraComponentEnabled(fields,k)).map(k=>extraComponentLabel(fields,k)+': '+(fields['NON PRESENTE '+k]==='SI'?'NON PRESENTE':[fields[k],fields['NOTE '+k]?(legacy?'':'Note: ')+fields['NOTE '+k]:''].filter(Boolean).join(legacy?' ':' | ')));if(tail.length)projected.ALTRO3=[projected.ALTRO3,...tail].filter(Boolean).join(' ; ');return projected;}

export const componentRemoved=(fields,key)=>fields?.['RIMOSSO '+key]==='SI';
export const removalProjection=fields=>{const result={...fields};for(const flag of Object.keys(fields).filter(k=>k.startsWith('RIMOSSO ')&&fields[k]==='SI')){const key=flag.slice(8);for(const prefix of ['','NOTE ','NOME ','GRUPPO ','NON PRESENTE ','DOMANDA AGENTE ','MODELLO DA SCEGLIERE ','GIA MONTATO ','DEL CLIENTE ','GIA REPERITO ','USATO '])delete result[prefix+key];}return result;};

const typeDefinitions=new Map(),typeListeners=[];
export const onExtraType=listener=>typeListeners.push(listener);
export const extraTypeDefinition=key=>typeDefinitions.get(key);
export const namedComponentType=field=>isExtraComponent(field.key)&&!!String(field.label||'').trim()&&!/^(?:ALTRO\s*\d+|Componenti aggiuntivi\s*\d+)$/i.test(String(field.label).trim());
export const componentTypeChoices=(fields,keys)=>fields.filter(field=>keys.includes(field.key)&&(!isExtraComponent(field.key)||namedComponentType(field))).map(field=>({key:field.key,label:field.label}));
export const restorableComponentType=key=>!isExtraComponent(key)||!!extraTypeDefinition(key);
export function configureExtraTypes(fields=[]){for(const field of fields)if(namedComponentType(field)){typeDefinitions.set(field.key,{name:field.label,section:field.section});registerExtraComponent(field.key);typeListeners.forEach(fn=>fn(field.key,field.section));}}
