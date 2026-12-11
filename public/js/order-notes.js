/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-notes.
 * API principali: ORDER_NOTES_FIELD, orderNotes, orderNotesText, orderNotesProjection, orderNotesHtml, bindOrderNotes, orderNoteCount (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,setInterfaceText,uiMarkup,uiText} from './i18n.js';
import {openOrderSection} from './order-section-controller.js';
// Timestamped entries are the editable source; NOTE is only the physical export column.
export const ORDER_NOTES_FIELD='ANNOTAZIONI ORDINE';
export const NOTE_SUMMARY_FIELD='ATTENZIONE - NOTA SINTETICA';
export const noteSummaryManual=notes=>notes.find(n=>n.show_in_summary===true&&typeof n.summary_manual==='string')?.summary_manual||'';
export const noteSummaryText=notes=>[noteSummaryManual(notes),...notes.filter(n=>n.show_in_summary===true).slice().reverse().map(n=>n.text.trim())].filter(Boolean).join(' - ');
export function withSummaryManual(notes,manual=''){let first=true;return notes.map(note=>{const {summary_manual,...entry}=note;if(entry.show_in_summary===true&&first){first=false;return {...entry,summary_manual:manual};}return entry;});}

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function orderNotes(fields={}){try{const rows=JSON.parse(fields[ORDER_NOTES_FIELD]||'[]');return Array.isArray(rows)?rows.filter(n=>n&&typeof n.id==='string'&&typeof n.text==='string'):[];}catch{return [];}}
const date=value=>{const d=new Date(value);return Number.isNaN(d.valueOf())?'':d.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});};
const notePhase=note=>({montaggio:'Montaggio',imballaggio:'Imballaggio'}[note.work_phase]||'');
const ownNotesOnly=profile=>['officina','imballaggio'].includes(profile?.role);
const canEditNote=(note,profile)=>!ownNotesOnly(profile)||note.created_email===profile.email&&note.work_phase===(profile.role==='officina'?'montaggio':'imballaggio');
export function orderNotesText(fields={}){return orderNotes(fields).map(n=>[n.highlight?'★ EVIDENZA':'Nota',date(n.created_at),notePhase(n),n.created_name||n.created_email,n.text].filter(Boolean).join(' · ')).join(' - ');}
export function orderNotesProjection(fields={}){
 const parts=[orderNotesText(fields)];
 if(String(fields.DELIVERY||'').trim())parts.push('DELIVERY: '+fields.DELIVERY+(String(fields['GIORNI DELIVERY']??'').trim()!==''?' ('+fields['GIORNI DELIVERY']+' giorni dal '+fields['DELIVERY DAL']+')':''));
 if(['BICI TEST','BICI EXPO','BICI PERSONALE'].includes(fields['BICI GIA MONTATA']))parts.push('BICI GIÀ MONTATA: '+fields['BICI GIA MONTATA']);
 return {...fields,NOTE:parts.filter(Boolean).join(' - ')};
}
function entriesHtml(notes,editable,summaryEditable=editable,profile={}){return [...notes].reverse().map(n=>localizedHtml`<article class="order-note-entry ${notePhase(n)?'work-note-'+n.work_phase:''} ${n.highlight?'highlighted':''}" data-order-note="${escape(n.id)}"><div class="order-note-meta"><time datetime="${escape(n.created_at)}">${escape(date(n.created_at))}</time>${n.updated_at&&n.updated_at!==n.created_at?localizedHtml`<small>Modificata ${escape(date(n.updated_at))}</small>`:''}${notePhase(n)?localizedHtml`<strong>${labelHtml(notePhase(n))}</strong>`:''}${n.created_name||n.created_email?localizedHtml`<span>${escape(n.created_name||n.created_email)}</span>`:''}${n.source==='legacy_note'?uiMarkup('<small>Convertita da nota precedente</small>'):''}${n.highlight?uiMarkup('<strong>★ IN EVIDENZA</strong>'):''}${n.show_in_summary===true?uiMarkup('<strong>IN NOTA SINTETICA</strong>'):''}</div><p>${escape(n.text)}</p>${editable&&canEditNote(n,profile)?localizedHtml`<label class="check"><input type="checkbox" data-note-summary="${escape(n.id)}" ${n.show_in_summary===true?'checked':''} ${summaryEditable&&n.todo_active!==false?'':'disabled'}>Mostra in nota sintetica</label><div class="actions">${!n.todo_id?localizedHtml`<button type="button" data-note-edit="${escape(n.id)}">Modifica</button>`:''}<button type="button" data-note-highlight="${escape(n.id)}">${labelHtml(n.highlight?'Togli evidenza':'★ Evidenzia')}</button><button type="button" data-note-delete="${escape(n.id)}">Elimina</button></div>`:''}</article>`).join('')||uiMarkup('<p class="subtle">Nessuna nota aggiuntiva.</p>');}
export function orderNotesHtml(fields={},editable=false,summaryEditable=editable,profile={}){return localizedHtml`<section class="order-notes-manager" data-order-notes data-note-role="${escape(profile.role||'')}" data-note-owner="${escape(profile.email||'')}"><div class="split"><h4>Note con data e ora</h4>${editable?uiMarkup('<button type="button" data-note-new>＋ Aggiungi nota</button>'):''}</div>${editable?localizedHtml`<input type="hidden" name="${ORDER_NOTES_FIELD}" value="${escape(fields[ORDER_NOTES_FIELD]||'')}"><div data-note-editor hidden><label>Testo della nota<textarea data-note-text maxlength="4000" rows="3" placeholder="Scrivi la nota…"></textarea></label><label class="check"><input type="checkbox" data-note-important>★ Metti in evidenza</label><label class="check"><input type="checkbox" data-note-summary-editor ${summaryEditable?'':'disabled'}>Mostra in nota sintetica</label><p data-note-error role="alert" hidden></p><div class="actions"><button type="button" data-note-apply>Aggiungi all’ordine</button><button type="button" data-note-cancel>Annulla</button></div><small>Le modifiche saranno salvate con Salva ordine.</small></div>`:''}<div data-order-notes-list>${entriesHtml(orderNotes(fields),editable,summaryEditable,profile)}</div></section>`;}
export function bindOrderNotes(form,scope=form){
 const root=scope.querySelector('[data-order-notes]'),value=form.elements.namedItem(ORDER_NOTES_FIELD);if(!root||!value)return;
 const profile={email:root.dataset.noteOwner,role:root.dataset.noteRole};
 let editing=null,summaryPrompt=false;
 const editor=root.querySelector('[data-note-editor]'),text=root.querySelector('[data-note-text]'),important=root.querySelector('[data-note-important]'),summaryFlag=root.querySelector('[data-note-summary-editor]'),error=root.querySelector('[data-note-error]'),summary=form.elements.namedItem(NOTE_SUMMARY_FIELD),summaryEditable=!!summary&&!summary.disabled;
 for(const type of ['input','change','click'])root.addEventListener(type,()=>{if(!form.contains(root))form.dispatchEvent(new Event(type,{bubbles:true}));});
 const rows=()=>orderNotes({[ORDER_NOTES_FIELD]:value.value});
 const draw=()=>{root.querySelector('[data-order-notes-list]').innerHTML=entriesHtml(rows(),true,summaryEditable,profile);if(summaryEditable)summary.readOnly=rows().some(n=>n.show_in_summary===true);};
 const failure=message=>{setInterfaceText(error,message);error.hidden=false;};
 const changed=(notes,after)=>{
  const previous=rows(),wasLinked=previous.some(n=>n.show_in_summary===true),linked=notes.some(n=>n.show_in_summary===true);
  const signature=items=>JSON.stringify(items.filter(n=>n.show_in_summary===true).map(n=>[n.id,n.text,n.summary_manual||'']));
  if(!summaryEditable&&signature(previous)!==signature(notes)){failure(uiText(['Non puoi modificare le note collegate alla nota sintetica senza il permesso di modifica della nota sintetica.']));return;}
  const commit=manual=>{
   const updated=withSummaryManual(notes,manual);value.value=JSON.stringify(updated);draw();
   if(summaryEditable&&(wasLinked||linked)){summary.value=linked?noteSummaryText(updated):manual;summary.dispatchEvent(new Event('input',{bubbles:true}));}
   value.dispatchEvent(new Event('input',{bubbles:true}));after?.();
  };
  if(!wasLinked&&linked&&String(summary?.value||'').trim()){
   if(summaryPrompt)return;summaryPrompt=true;const current=summary.value;
   void import('./ui.js').then(({openDialog})=>{
    if(!form.isConnected){summaryPrompt=false;return;}
    openDialog(uiText(['Nota sintetica già compilata']),localizedHtml`<p>La nota sintetica contiene già questo testo:</p><p class="alert" style="white-space:pre-wrap">${escape(current)}</p><p>Come vuoi inserire le note selezionate?</p>`,uiMarkup('<button type="button" data-summary-cancel>Annulla</button><button type="button" data-summary-keep>Mantieni e aggiungi</button><button type="button" class="primary" data-summary-replace>Sostituisci</button>'));
    const dialog=form.ownerDocument.querySelector('#modal');dialog.addEventListener('close',()=>{summaryPrompt=false;},{once:true});
    const finish=manual=>{dialog.close();queueMicrotask(()=>{if(form.isConnected)commit(manual);});};
    dialog.querySelector('[data-summary-cancel]').onclick=()=>dialog.close();
    dialog.querySelector('[data-summary-keep]').onclick=()=>finish(current);
    dialog.querySelector('[data-summary-replace]').onclick=()=>finish('');
   }).catch(()=>{summaryPrompt=false;failure(uiText(['Impossibile aprire la scelta per la nota sintetica. Riprova.']));});
   return;
  }
  commit(wasLinked?noteSummaryManual(previous):'');
 };
 const close=()=>{editor.hidden=true;editing=null;text.value='';important.checked=false;summaryFlag.checked=false;error.hidden=true;};
 const show=note=>{if(!editor.hidden&&(text.value.trim()||important.checked||summaryFlag.checked)&&!window.confirm('Sostituire la nota in modifica non ancora aggiunta?'))return;editing=note?.id||null;text.value=note?.text||'';important.checked=!!note?.highlight;summaryFlag.checked=note?.show_in_summary===true;editor.hidden=false;error.hidden=true;setInterfaceText(root.querySelector('[data-note-apply]'),note?uiText(['Aggiorna nota']):uiText(['Aggiungi all’ordine']));text.focus();};
 root.addEventListener('change',event=>{
  const id=event.target.dataset.noteSummary;if(!id)return;
  const note=rows().find(n=>n.id===id);if(!note)return;const checked=event.target.checked;event.target.checked=note.show_in_summary===true;
  changed(rows().map(n=>n.id===id?{...n,show_in_summary:checked}:n));
 });
 root.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-note-new'))show();
  if(b.hasAttribute('data-note-cancel')){if((text.value.trim()||important.checked||summaryFlag.checked)&&!window.confirm('Annullare le modifiche a questa nota?'))return;close();}
  if(b.dataset.noteEdit)show(rows().find(n=>n.id===b.dataset.noteEdit));
  if(b.dataset.noteHighlight)changed(rows().map(n=>n.id===b.dataset.noteHighlight?{...n,highlight:!n.highlight,updated_at:new Date().toISOString()}:n));
  if(b.dataset.noteDelete&&window.confirm('Eliminare questa nota? La rimozione verrà salvata con l’ordine e resterà nello storico modifiche.'))changed(rows().filter(n=>n.id!==b.dataset.noteDelete),()=>{if(editing===b.dataset.noteDelete)close();});
  if(b.hasAttribute('data-note-apply')){
   const body=text.value.trim();if(!body){failure(uiText(['Scrivi il testo della nota.']));text.focus();return;}
   const notes=rows(),at=new Date().toISOString();if(!editing&&notes.length>=200){failure(uiText(['Massimo 200 note per ordine.']));return;}
   const patch={text:body,highlight:important.checked,show_in_summary:summaryFlag.checked,updated_at:at};
   changed(editing?notes.map(n=>n.id===editing?{...n,...patch}:n):[...notes,{id:crypto.randomUUID(),...patch,created_at:at,...(ownNotesOnly(profile)?{created_email:profile.email,work_phase:profile.role==='officina'?'montaggio':'imballaggio'}:{})}],close);
  }
 });
 draw();
 const addSummary=(body,source={})=>{
  body=String(body||'').trim();if(!body||!summaryEditable||body.length>4000)return false;
  const notes=rows();if(notes.some(n=>n.show_in_summary===true&&(source.todo_id?n.todo_id===source.todo_id:n.text===body)))return false;
  const linked=source.todo_id&&notes.find(n=>n.todo_id===source.todo_id);if(linked){changed(notes.map(n=>n.id===linked.id?{...n,text:body,show_in_summary:true}:n));return true;}
  if(notes.length>=200)throw Error('Massimo 200 note per ordine.');
  const at=new Date().toISOString(),entry={id:crypto.randomUUID(),...source,text:body,highlight:false,show_in_summary:true,created_at:at,updated_at:at,...(ownNotesOnly(profile)?{created_email:profile.email,work_phase:profile.role==='officina'?'montaggio':'imballaggio'}:{})};
  changed([...notes,entry],()=>{openOrderSection(root.closest('fieldset.order-section'));root.scrollIntoView?.({block:'center'});});return true;
 };
 return {addSummary,snapshot:()=>({editing,text:text.value,important:important.checked,summary:summaryFlag.checked,open:!editor.hidden}),restore:d=>{if(!d)return;editing=d.editing||null;text.value=d.text||'';important.checked=!!d.important;summaryFlag.checked=!!d.summary;editor.hidden=!d.open;},dirty:()=>!editor.hidden&&(!!text.value.trim()||important.checked||summaryFlag.checked),finish:()=>{if(editor.hidden||!text.value.trim())return true;failure(uiText(['Premi Aggiungi all’ordine / Aggiorna nota oppure Annulla prima di salvare.']));text.focus();return false;},refresh:draw};
}

export function orderNoteCount(fields={}){return orderNotes(fields).filter(n=>n.text.trim()).length;}
export function orderNotesIndicator(fields={}){const count=orderNoteCount(fields);return localizedHtml`<button type="button" class="order-notes-indicator" data-order-notes-jump ${count?'':'hidden'}>📝 ${count} ${labelHtml(count===1?'nota nella sezione Note':'note nella sezione Note')} · Apri</button>`;}
export function bindNotesIndicator(root,form,baseline={}){
 const locations=root.querySelector('[data-summary-note-fields]');locations?.addEventListener('click',event=>{const button=event.target.closest('[data-note-location]');if(!button)return;const key=button.dataset.noteLocation;let control=form?.elements.namedItem(key);let target=key===ORDER_NOTES_FIELD?root.querySelector('[data-order-notes]'):control?.closest('label')||[...root.querySelectorAll('[data-reader-note-key]')].find(el=>el.dataset.readerNoteKey===key);if(!target&&key.startsWith('NOTE '))target=[...root.querySelectorAll('[data-overview-key]')].find(el=>el.dataset.overviewKey===key.slice(5));if(!target)target=root.querySelector('.component-overview');if(!target)return;openOrderSection(target.closest('fieldset.order-section'));for(let el=target;el&&el!==root;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;target.scrollIntoView({block:'center',behavior:'smooth'});const focus=control&&control.type!=='hidden'&&!control.disabled?control:target;if(focus===target)target.setAttribute('tabindex','-1');focus.focus?.({preventScroll:true});});

 const update=()=>{const fields=form?{...baseline,...Object.fromEntries(new FormData(form))}:null;const attention=root.querySelector('[data-summary-attention]');if(attention&&fields)attention.hidden=!hasOrderNotes(fields);const locations=root.querySelector('[data-summary-note-fields]');if(locations&&fields){const html=orderNoteLocationsHtml(fields);if(locations.innerHTML!==html)locations.innerHTML=html;}const priority=root.querySelector('[data-summary-priority-text]');if(priority&&fields)setInterfaceText(priority,fields['ATTENZIONE - NOTA SINTETICA']||'');const button=root.querySelector('[data-order-notes-jump]');if(!button||!form)return;const count=orderNoteCount(fields);button.hidden=!count;setInterfaceText(button,uiText(["📝 "," "," · Apri"],count,count===1?'nota nella sezione Note':'note nella sezione Note'));};
 form?.addEventListener('input',update);form?.addEventListener('change',update);form?.addEventListener('om-order-notes-synced',update);
 root.querySelector('[data-order-notes-jump]')?.addEventListener('click',()=>{const section=root.querySelector('#order-section-notes,[aria-label="Note ordine"]');if(!section)return;openOrderSection(section);if(section.tagName==='DETAILS')section.open=true;section.scrollIntoView({block:'start',behavior:'smooth'});section.setAttribute('tabindex','-1');section.focus({preventScroll:true});});
}


export function orderListNotesIndicator(fields={}){const count=orderNoteCount(fields);return count?localizedHtml`<span class="order-list-notes" data-note-content="${escape(orderNotesText(fields))}" tabindex="0">📝 ${count} ${labelHtml(count===1?'nota presente':'note presenti')}</span>`:'';}

const activeNoteKey=key=>/^NOTE\s/.test(key)&&!['NOTE STATO','NOTE DISCHI','NOTE DISCHI ORIGINALE','NOTE SPESSORI','NOTE KIT FRENO E COMANDI','NOTE BATTERIE E CAVI'].includes(key);
export function hasOrderNotes(fields={}){return Object.entries(fields).some(([key,value])=>(activeNoteKey(key)||key==='ATTENZIONE - NOTA SINTETICA')&&String(value||'').trim())||orderNotes(fields).some(note=>note.text.trim());}

export function orderNoteLocations(fields={}){const labels={NOTE:'Note ordine','NOTE S':'Note stato montaggio','ATTENZIONE - NOTA SINTETICA':'Nota sintetica'};const rows=Object.entries(fields).filter(([key,value])=>(activeNoteKey(key)||key==='ATTENZIONE - NOTA SINTETICA')&&String(value||'').trim()).map(([key])=>({key,label:labels[key]||'Note '+key.slice(5).toLocaleLowerCase('it')}));const notes=orderNotes(fields).filter(n=>n.text.trim());if(notes.length)rows.push({key:ORDER_NOTES_FIELD,label:'Note con data e ora ('+notes.length+')'});return rows;}
export function orderNoteLocationsHtml(fields={}){return orderNoteLocations(fields).map(note=>localizedHtml`<button type="button" data-note-location="${escape(note.key)}">${escape(note.label)}</button>`).join('');}
