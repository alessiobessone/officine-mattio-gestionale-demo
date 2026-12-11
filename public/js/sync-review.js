/** Responsabilità del modulo: Proiezioni e compatibilità della sincronizzazione storica; modulo sync-review.
 * API principali: configureSyncReview, syncOptionsView, syncReviewView, bindSyncReview, startSyncReview.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {uiMarkup} from './i18n.js';
// Google Sheets synchronization is retired. Backups use a separate endpoint and scheduler.
export const configureSyncReview=()=>{};
export const syncOptionsView=()=>uiMarkup('<p>Sincronizzazione Google Sheets disattivata. I servizi operativi non sono inclusi nella DEMO.</p>');
export const syncReviewView=syncOptionsView;
export const bindSyncReview=()=>{};
export async function startSyncReview(){throw Error('Sincronizzazione Google Sheets disattivata. I servizi operativi non sono inclusi nella DEMO.');}
