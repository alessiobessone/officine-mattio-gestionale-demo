/** Responsabilità del modulo: Supporto applicativo: date format.
 * API principali: italianDate, dateField.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Display only: persisted dates, API payloads and native calendar values remain unchanged.
export function italianDate(value){
 const raw=String(value??'').trim();if(!raw)return '';
 const iso=raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
 if(iso)return iso[3]+'/'+iso[2]+'/'+iso[1];
 const local=raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
 return local?local[1].padStart(2,'0')+'/'+local[2].padStart(2,'0')+'/'+local[3]:raw;
}
export const dateField=field=>['DATA','DELIVERY','DELIVERY DAL'].includes(field);
