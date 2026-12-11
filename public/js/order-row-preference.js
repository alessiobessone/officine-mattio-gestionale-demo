/** Responsabilità del modulo: editor dell’unico elenco personale dei tipi ordine da comprimere; nessuna modifica agli ordini.
 * API principali: orderRowPreferenceDialog.
 * Dipendenze e contratti: docs/MAPPA-TECNICA.md.
 */
import {state,rpc} from './data.js';
import {compareNatural} from './natural-sort.js';
import {catalogValueLabel} from './operational-status.js';
import {semanticFieldKey} from './catalog-identity.js';
import {normalizeCollapsedTypes,useSavedOrderRows} from './order-row-preference-model.js';
import {localizedHtml,uiMarkup} from './i18n.js';
import {esc} from './domain.js';
import {$,openDialog,run,toast} from './ui.js';
export async function orderRowPreferenceDialog(render){
 const saved=await rpc('order_row_preference_get');state.data.order_row_preference=saved;
 const selected=new Set(normalizeCollapsedTypes(saved.types)),types=new Map();
 for(const value of [...(state.data.catalogs?.values||[]).filter(v=>v.field==='TIPO'&&v.status!=='merged'&&v.status!=='inactive').map(v=>v.label),...(state.data.orders||[]).map(o=>o.fields.TIPO),...selected]){const key=semanticFieldKey('TIPO',value);if(key&&!types.has(key))types.set(key,catalogValueLabel('TIPO',value));}
 openDialog('Comprimi per tipo ordine',localizedHtml`<form id="order-row-preference-form"><p>Scegli i tipi di ordine da comprimere. Gli altri tipi rimarranno espansi.</p><p class="subtle">Hai un solo elenco personale: ogni salvataggio aggiorna quello esistente, anche per i prossimi accessi.</p><div class="actions"><button type="button" data-collapse-types-all>Seleziona tutti</button><button type="button" data-collapse-types-none>Deseleziona tutti</button></div><div class="saved-view-values-list">${[...types].sort((a,b)=>compareNatural(a[1],b[1])).map(([key,label])=>localizedHtml`<label class="check"><input type="checkbox" name="types" value="${esc(key)}" ${selected.has(key)?'checked':''}>${esc(label)}</label>`).join('')}</div><p class="subtle">Espandi tutto e Comprimi tutto sono comandi temporanei e non cambiano questo elenco.</p></form>`,uiMarkup('<button type="button" id="order-row-preference-cancel">Annulla</button><button type="submit" class="primary" form="order-row-preference-form">Salva e applica</button>'));
 const form=$('#order-row-preference-form');$('[data-collapse-types-all]').onclick=()=>form.querySelectorAll('[name="types"]').forEach(input=>{input.checked=true;});$('[data-collapse-types-none]').onclick=()=>form.querySelectorAll('[name="types"]').forEach(input=>{input.checked=false;});
 $('#order-row-preference-cancel').onclick=()=>$('#modal').close();form.onsubmit=e=>{e.preventDefault();run(async()=>{const types=normalizeCollapsedTypes(new FormData(form).getAll('types'));if(!saved.version||JSON.stringify(types)!==JSON.stringify(normalizeCollapsedTypes(saved.types)))state.data.order_row_preference=await rpc('order_row_preference_save',{types,version:saved.version});useSavedOrderRows(state);$('#modal').close();render();toast('Preferenza di compressione applicata.');},$('#modal [form="order-row-preference-form"]'));};
}
