/** Responsabilità del modulo: Ordinamento numerico italiano condiviso; configurazione ICU riutilizzata nelle comparazioni.
 * API principali: compareNatural.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
/** Shared Italian numeric ordering. Reuse ICU configuration instead of constructing it inside each sort comparison. */
const italianNumeric=new Intl.Collator('it',{numeric:true});
export const compareNatural=(left,right)=>italianNumeric.compare(left,right);
