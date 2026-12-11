/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-priority.
 * API principali: priorityBanner.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {esc} from './domain.js';
export function priorityBanner(fields={}){const label=String(fields['ETICHETTA PRIORITA']||'').trim();return label?localizedHtml`<div class="order-priority-banner" role="note" aria-label="Ordine importante"><strong>⚠ ${esc(label)}</strong></div>`:'';}
