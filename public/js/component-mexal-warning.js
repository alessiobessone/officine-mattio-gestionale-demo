/** Responsabilità del modulo: Componenti: montaggio e specifiche; modulo component-mexal-warning.
 * API principali: componentMexalReminder.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {ORDER_COMPONENTS,cancelled} from './domain.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {extraKeys} from './extra-components.js';
const text=value=>String(value??'').replace(/\r\n?/g,'\n').trim();
// Compare document details, not operational flags (arrival, mounting, questions).
export function componentMexalReminder(before,after,substitutions={}){
 if(!before||!after||!text(after.OC)||cancelled(after))return '';
 const keys=new Set(['MODELLO','TG','TELAIO','GRUPPO',...ORDER_COMPONENTS,...extraKeys(before),...extraKeys(after)]);
 const changed=[...keys].some(key=>{
  const value=fields=>STANDARD_COMPONENTS.includes(key)?text(fields[key])||'STANDARD':text(fields[key]);
  return value(before)!==value(after)||['NOTE ','NOME ','GRUPPO ','NON PRESENTE ','DEL CLIENTE ','GIA REPERITO ','USATO '].some(prefix=>text(before[prefix+key])!==text(after[prefix+key]));
 })||Object.keys(substitutions).some(key=>keys.has(key));
 return changed?'Ordine salvato. Hai modificato i componenti: ricordati di aggiornare il documento '+text(after.OC)+' su MEXAL.':'';
}
