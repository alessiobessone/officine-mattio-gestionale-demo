/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-material-text.
 * API principali: compactMissingText, originalMissingMessage.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Preserve the component's notes, including semicolons, pipes, hyphens and line breaks.
export const compactMissingText=value=>String(value||'').trim();
export function originalMissingMessage(value){const text=compactMissingText(value).replace(/^MANCA\s*:?\s*/i,'');const items=/\|\s*Note\b/i.test(text)?[text]:text.split(/\s+[-–—]\s+|\r?\n/).map(value=>value.trim()).filter(Boolean);return 'Per questo ordine manca:'+(items.length?'\n'+items.map(value=>'- '+value).join('\n'):'\n');}
