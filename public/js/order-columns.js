/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-columns.
 * API principali: columnEditorHtml, bindColumnEditor, applyColumnOrder, bindOrderColumns.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {localizedHtml} from './i18n.js';
import {setInterfaceText,setUiAttribute,uiMarkup,uiText} from './i18n.js';
import {state,isReadOnly} from './data.js';
import {esc} from './domain.js';
import {$,openDialog,toast} from './ui.js';
import {normalizeColumnOrder,moveColumn,DEFAULT_COLUMN_ORDER,columnLabel} from './order-columns-model.js';

export const columnEditorHtml=()=>uiMarkup('<div class="column-editor" data-column-editor role="list" aria-label="Ordine delle colonne"></div><p class="subtle">Trascina le righe o usa le frecce. Ogni colonna mantiene anche le sue informazioni secondarie.</p><button type="button" data-columns-reset>Ripristina ordine originale</button><p class="sr-only" data-columns-live role="status" aria-live="polite"></p>');
export function bindColumnEditor(root,initial){let order=normalizeColumnOrder(initial);const list=root.querySelector('[data-column-editor]');
 const draw=(focus='')=>{list.innerHTML=order.map((key,i)=>localizedHtml(["<div class=\"column-editor-row\" role=\"listitem\" draggable=\"true\" data-column-key=\"","\"><span aria-hidden=\"true\">⠿</span><span><small>","</small> ","</span><button type=\"button\" data-column-step=\"-1\" aria-label=\"Sposta "," in su\" ",">↑</button><button type=\"button\" data-column-step=\"1\" aria-label=\"Sposta "," in giù\" ",">↓</button></div>"],esc(key),i+1,esc(columnLabel(key)),esc(columnLabel(key)),i===0?'disabled':'',esc(columnLabel(key)),i===order.length-1?'disabled':'')).join('');if(focus)[...list.querySelectorAll('[data-column-key]')].find(el=>el.dataset.columnKey===focus)?.querySelector('button:not(:disabled)')?.focus({preventScroll:true});};
 const changed=key=>{draw(key);setInterfaceText(root.querySelector('[data-columns-live]'),uiText([""," in posizione ",""],uiText([columnLabel(key)]),order.indexOf(key)+1));};
 list.onclick=event=>{const button=event.target.closest('[data-column-step]');if(!button)return;const key=button.closest('[data-column-key]').dataset.columnKey,i=order.indexOf(key),step=Number(button.dataset.columnStep);order=moveColumn(order,key,order[i+step],step>0);changed(key);};
 bindColumnDrag(list,'[data-column-key]',()=>order,(from,to,after)=>{order=moveColumn(order,from,to,after);changed(from);},false);
 root.querySelector('[data-columns-reset]').onclick=()=>{order=[...DEFAULT_COLUMN_ORDER];draw();};draw();return ()=>[...order];
}
function bindColumnDrag(root,selector,getOrder,onMove,horizontal){let source='',after=false;
 const clear=()=>root.querySelectorAll('.column-drop-before,.column-drop-after,.column-dragging').forEach(el=>el.classList.remove('column-drop-before','column-drop-after','column-dragging'));
 root.addEventListener('dragstart',event=>{const item=event.target.closest(selector);if(!item||event.target.closest('input')){event.preventDefault();return;}source=item.dataset.columnKey||item.dataset.orderField;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',source);item.classList.add('column-dragging');});
 root.addEventListener('dragover',event=>{const item=event.target.closest(selector);if(!source||!item)return;event.preventDefault();event.dataTransfer.dropEffect='move';clear();const rect=item.getBoundingClientRect();after=horizontal?event.clientX>rect.x+rect.width/2:event.clientY>rect.y+rect.height/2;item.classList.add(after?'column-drop-after':'column-drop-before');});
 root.addEventListener('drop',event=>{const item=event.target.closest(selector),target=item?.dataset.columnKey||item?.dataset.orderField;if(!source||!target)return;event.preventDefault();event.stopPropagation();const from=source;source='';clear();if(getOrder().includes(from)&&from!==target)onMove(from,target,after);});
 root.addEventListener('dragend',()=>{source='';clear();});
}
export function applyColumnOrder(table,order){
 const first=table.tHead?.rows[0];if(!first)return;
 const original=[...first.cells].map(c=>c.dataset.orderField);
 for(const row of [...table.tHead.rows,...table.tBodies].flatMap(el=>el.tagName==='TBODY'?[...el.rows]:[el])){
  if(row.cells.length!==original.length)continue;
  [...row.cells].forEach((cell,i)=>{if(!cell.dataset.orderField)cell.dataset.orderField=original[i];});
  const cells=new Map([...row.cells].map(cell=>[cell.dataset.orderField,cell]));
  for(const key of normalizeColumnOrder(order))if(cells.has(key))row.append(cells.get(key));
 }
}
export function bindOrderColumns(rerender,{save,manage}={}){
 if(!['orders','work'].includes(state.page))return;
 const table=$('.orders-table table');if(table){applyColumnOrder(table,state.columnOrder);const head=table.tHead.rows[0];
  for(const th of head.cells){th.draggable=true;const key=th.dataset.orderField;if(!th.querySelector('[data-column-handle]')){const handle=document.createElement('button');handle.type='button';handle.dataset.columnHandle=key;handle.className='column-drag-handle';setInterfaceText(handle,'⠿');setUiAttribute(handle,'aria-label',uiText(["Sposta colonna ",". Usa Alt e le frecce oppure apri Colonne."],uiText([columnLabel(key)])));handle.dataset.hint='Trascina per spostare la colonna. Da tastiera usa Alt + freccia sinistra/destra.';handle.onclick=e=>e.stopPropagation();handle.onkeydown=e=>{if(!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const order=normalizeColumnOrder(state.columnOrder),i=order.indexOf(key),step=e.key==='ArrowRight'?1:-1;if(order[i+step]){state.columnOrder=moveColumn(order,key,order[i+step],step>0);redraw();[...document.querySelectorAll('[data-column-handle]')].find(b=>b.dataset.columnHandle===key)?.focus({preventScroll:true});}};th.prepend(handle);}}
  bindColumnDrag(head,'th[data-order-field]',()=>normalizeColumnOrder(state.columnOrder),(from,to,after)=>{state.columnOrder=moveColumn(state.columnOrder,from,to,after);redraw();},true);
 }
 function redraw(){const wrap=$('.orders-table'),top=wrap?.scrollTop||0,left=wrap?.scrollLeft||0;rerender();const next=$('.orders-table');if(next){next.scrollTop=top;next.scrollLeft=left;}}
 $('[data-order-columns]')?.addEventListener('click',()=>{openDialog('Colonne della tabella ordini',columnEditorHtml(),uiMarkup('<button type="button" data-columns-cancel>Annulla</button><button type="button" data-columns-manage>Configurazioni salvate</button><button type="button" data-columns-save>Applica e salva con nome</button><button type="button" class="primary" data-columns-apply>Applica</button>'));const get=bindColumnEditor($('#modal'),state.columnOrder);$('[data-columns-save]').hidden=isReadOnly();$('[data-columns-cancel]').onclick=()=>$('#modal').close();$('[data-columns-manage]').onclick=()=>manage?.();const apply=()=>{state.columnOrder=get();$('#modal').close();redraw();};$('[data-columns-apply]').onclick=()=>{apply();toast('Colonne riordinate. Usa Salva visualizzazione per conservarle nel tuo account.');};$('[data-columns-save]').onclick=()=>{apply();save?.();};});
}
