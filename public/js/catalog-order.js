/** Responsabilità del modulo: Cataloghi: identità, normalizzazione e opzioni; modulo catalog-order.
 * API principali: catalogOrderDialog.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {setInterfaceText,uiMarkup,uiText} from './i18n.js';
import {state,rpc,refreshCatalogs,isAdmin} from './data.js';
import {esc} from './domain.js';
import {$,openDialog,run,toast} from './ui.js';
import {catalogOrderConfig,sortCatalogValues,moveCatalogValue} from './catalog-order-model.js';
export function catalogOrderDialog(field,onSaved=()=>{}){
 if(!isAdmin())return;
 const catalog=state.data.catalogs,original=structuredClone(catalog.ordering?.[field]??null),active=catalog.values.filter(v=>v.field===field&&['approved','pending'].includes(v.status)),byId=new Map(active.map(v=>[v.id,v]));
 let mode=catalogOrderConfig(catalog,field).mode,ids=sortCatalogValues(catalog,field,active).map(v=>v.id),source='';
 const title=catalog.fields.find(f=>f.key===field)?.label||field;
 openDialog(uiText(["Ordinamento · ",""],title),uiMarkup('<p>Ordine condiviso nelle selezioni di questa tabella. Le descrizioni e gli ordini restano invariati.</p><div class="tabs"><button type="button" data-catalog-mode="asc">A → Z</button><button type="button" data-catalog-mode="desc">Z → A</button><button type="button" data-catalog-mode="manual">⠿ Manuale · drag&drop</button></div><p class="subtle" data-catalog-order-help></p><div class="catalog-order-list" role="list" aria-label="Ordine dei valori"></div><p class="sr-only" data-catalog-order-live role="status" aria-live="polite"></p>'),uiMarkup('<button type="button" id="catalog-order-cancel">Annulla</button><button type="button" class="primary" id="catalog-order-save">Salva ordinamento</button>'));
 const modal=$('#modal'),list=modal.querySelector('.catalog-order-list');
 const draw=focus=>{modal.querySelectorAll('[data-catalog-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.catalogMode===mode);b.setAttribute('aria-pressed',String(b.dataset.catalogMode===mode));});setInterfaceText(modal.querySelector('[data-catalog-order-help]'),(mode==='manual'?uiText(["Trascina ⠿ per spostare un valore. Puoi anche usare le frecce. I nuovi valori saranno aggiunti in fondo."]):uiText(["I valori vengono ordinati alfabeticamente, con numeri in ordine naturale. Anche i nuovi valori seguiranno questo criterio."])));
 list.innerHTML=ids.map((id,i)=>{const v=byId.get(id);return localizedHtml(["<div role=\"listitem\" class=\"catalog-order-row\" data-catalog-order-id=\"","\" draggable=\"","\"><span class=\"catalog-order-grip\" aria-hidden=\"true\">","</span><span><small>","</small> ","","</span>","</div>"],esc(id),mode==='manual',mode==='manual'?'⠿':'·',i+1,esc(v.label),v.status==='pending'?uiMarkup('<small class="catalog-order-pending">Da verificare</small>'):'',mode==='manual'?'<button type="button" data-catalog-order-step="-1" aria-label="Sposta '+esc(v.label)+' in su" '+(i===0?'disabled':'')+uiMarkup('>↑</button><button type="button" data-catalog-order-step="1" aria-label="Sposta ')+esc(v.label)+' in giù" '+(i===ids.length-1?'disabled':'')+uiMarkup('>↓</button>'):'');}).join('')||uiMarkup('<p class="empty">Nessun valore attivo in questa tabella.</p>');
 if(focus)[...list.children].find(row=>row.dataset.catalogOrderId===focus)?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});};
 const moved=(id,target,after)=>{ids=moveCatalogValue(ids,id,target,after);draw(id);setInterfaceText(modal.querySelector('[data-catalog-order-live]'),uiText([""," in posizione ",""],(byId.get(id).label),ids.indexOf(id)+1));};
 modal.querySelectorAll('[data-catalog-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.catalogMode;if(mode!=='manual')ids=sortCatalogValues({ordering:{[field]:{mode}},values:active},field).map(v=>v.id);draw();});
 list.onclick=e=>{const b=e.target.closest('[data-catalog-order-step]');if(!b)return;const id=b.closest('[data-catalog-order-id]').dataset.catalogOrderId,step=Number(b.dataset.catalogOrderStep),target=ids[ids.indexOf(id)+step];moved(id,target,step>0);};
 list.ondragstart=e=>{const row=e.target.closest('[data-catalog-order-id]');if(mode!=='manual'||!row){e.preventDefault();return;}source=row.dataset.catalogOrderId;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',source);row.classList.add('column-dragging');};
 const clear=()=>list.querySelectorAll('.column-drop-before,.column-drop-after,.column-dragging').forEach(row=>row.classList.remove('column-drop-before','column-drop-after','column-dragging'));
 list.ondragover=e=>{const row=e.target.closest('[data-catalog-order-id]');if(!source||!row)return;e.preventDefault();clear();row.classList.add(e.clientY>row.getBoundingClientRect().y+row.offsetHeight/2?'column-drop-after':'column-drop-before');};
 list.ondrop=e=>{const row=e.target.closest('[data-catalog-order-id]');if(!source||!row)return;e.preventDefault();const id=source;source='';moved(id,row.dataset.catalogOrderId,e.clientY>row.getBoundingClientRect().y+row.offsetHeight/2);};list.ondragend=()=>{source='';clear();};
 $('#catalog-order-cancel').onclick=()=>modal.close();$('#catalog-order-save').onclick=()=>run(async()=>{await rpc('catalog_order_save',{field,mode,ids:mode==='manual'?ids:[],expected:original});await refreshCatalogs();modal.close();onSaved();toast('Ordinamento della tabella salvato per tutti gli utenti.');},$('#catalog-order-save'));draw();
}
