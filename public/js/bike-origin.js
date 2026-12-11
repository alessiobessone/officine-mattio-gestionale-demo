/** Responsabilità del modulo: Supporto applicativo: bike origin.
 * API principali: BIKE_ORIGIN_FIELD, BIKE_ORIGINS, bikeOrigin, bikeOriginMailFlags, bikeOriginProjection.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Classification of an existing assembled bike; individual component flags remain independent.
export const BIKE_ORIGIN_FIELD='BICI GIA MONTATA';
export const BIKE_ORIGINS=['NO','BICI TEST','BICI EXPO','BICI PERSONALE'];
export const bikeOrigin=fields=>String(fields?.[BIKE_ORIGIN_FIELD]||'NO');
export const bikeOriginMailFlags=fields=>({test:bikeOrigin(fields)==='BICI TEST',expo:bikeOrigin(fields)==='BICI EXPO'});
export function bikeOriginProjection(fields={}){const category=bikeOrigin(fields);if(category==='NO'||!BIKE_ORIGINS.includes(category))return fields;const marker='BICI GIÀ MONTATA: '+category,note=String(fields.NOTE||'').trim();return{...fields,NOTE:note.includes(marker)?note:[note,marker].filter(Boolean).join(' | ')};}
