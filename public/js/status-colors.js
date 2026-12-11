/** Responsabilità del modulo: Supporto applicativo: status colors.
 * API principali: statusColorsDialog.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {compareNatural} from './natural-sort.js';
import {localizedHtml,uiMarkup,uiText} from './i18n.js';
import {state,rpc,refreshMetadata,isAdmin} from './data.js';
import {esc} from './domain.js';
import {OPERATIONAL_LABELS,operationalLabel} from './operational-status.js';
import {statusKey,statusColor,statusBadge} from './status-labels.js';
import {validTypeColor} from './order-types.js';
import {$,openDialog,table,run,toast} from './ui.js';
export function statusColorsDialog(field='STATO TELAIO',rerender=()=>{}){
 if(!isAdmin()||!['S','STATO TELAIO','STATO KRETA','STATO'].includes(field))return;
 const config=structuredClone(state.data.settings?.status_label_colors||{}),original=structuredClone(config[field]||{}),colors={...original};config[field]=colors;
 const values=[...new Set([...(field==='S'?Object.keys(OPERATIONAL_LABELS):[]),...state.data.catalogs.values.filter(v=>v.field===field&&v.status!=='merged'&&v.status!=='inactive').map(v=>v.label),...state.data.orders.map(o=>o.fields[field]),...Object.keys(original)].map(v=>statusKey(field,v)).filter(v=>v&&v!=='SCA'))].sort((a,b)=>compareNatural(field==='S'?operationalLabel(a):a,field==='S'?operationalLabel(b):b));
 const title=field==='S'?'stati montaggio':field==='STATO KRETA'?'stati Kreta':field==='STATO'?'stati scatola':'stati telaio';
 openDialog(uiText(["Colori ",""],title),localizedHtml`<p>Scegli i colori delle etichette. L’anteprima mantiene un testo scuro e leggibile; le scelte salvate saranno condivise con tutti gli utenti.</p><form id="status-colors-form">${table(['Stato','Ordini','Colore','Anteprima'],values.map((v,i)=>[esc(field==='S'?operationalLabel(v):v),String(state.data.orders.filter(o=>statusKey(field,o.fields[field])===v).length),localizedHtml`<div class="type-color-control"><input type="color" value="${statusColor(field,v,config)}" data-status-picker="${i}" aria-label="Colore ${esc(field==='S'?operationalLabel(v):v)}"><input type="text" value="${statusColor(field,v,config)}" data-status-hex="${i}" pattern="#[0-9A-Fa-f]{6}" maxlength="7" required aria-label="Codice colore ${esc(field==='S'?operationalLabel(v):v)}"><button type="button" data-status-reset="${i}">Ripristina</button></div>`,localizedHtml`<div data-status-preview="${i}">${statusBadge(field,v,config)}</div>`]))}</form>`,uiMarkup('<button type="button" id="status-colors-cancel">Annulla</button><button type="submit" class="primary" form="status-colors-form">Salva colori</button>'));
 const update=(i,value)=>{const v=values[i];colors[v]=value.toLowerCase();$(`[data-status-picker="${i}"]`).value=value;$(`[data-status-hex="${i}"]`).value=value;$(`[data-status-preview="${i}"]`).innerHTML=statusBadge(field,v,config);};
 $('#modal').querySelectorAll('[data-status-picker]').forEach(el=>el.oninput=()=>update(Number(el.dataset.statusPicker),el.value));
 $('#modal').querySelectorAll('[data-status-hex]').forEach(el=>el.oninput=()=>{if(validTypeColor(el.value))update(Number(el.dataset.statusHex),el.value);});
 $('#modal').querySelectorAll('[data-status-reset]').forEach(el=>el.onclick=()=>{const i=Number(el.dataset.statusReset),v=values[i];delete colors[v];$(`[data-status-picker="${i}"]`).value=statusColor(field,v,config);$(`[data-status-hex="${i}"]`).value=statusColor(field,v,config);$(`[data-status-preview="${i}"]`).innerHTML=statusBadge(field,v,config);});
 $('#status-colors-cancel').onclick=()=>$('#modal').close();$('#status-colors-form').onsubmit=e=>{e.preventDefault();run(async()=>{await rpc('status_colors',{field,colors,expected:original});await refreshMetadata();$('#modal').close();rerender();toast(uiText(["Colori "," salvati."],title));},$('#modal .primary'));};
}
