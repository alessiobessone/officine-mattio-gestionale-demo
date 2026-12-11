/** Istruzioni correnti della scheda cliente per tipo ordine; nessuna copia nelle note storiche. */
import {localizedHtml,labelHtml,uiText} from './i18n.js';
import {clientInstructionRows} from './client-instructions-model.js';
export {clientInstructionRows} from './client-instructions-model.js';
import {normField,esc} from './domain.js';
import {state,rpc} from './data.js';
export function clientInstructionsBadge(instructions=[]){
 return instructions.some(row=>String(row.note||'').trim())?localizedHtml`<span class="client-instructions-icon" data-client-instructions-badge data-no-context-hint role="img" aria-label="Istruzioni per cliente">📋</span>`:'';
}
export function clientInstructionsHtml(fields,map={},compact=false){
 const rows=clientInstructionRows(fields,map);if(!rows.length)return '';
 if(compact)return localizedHtml`<span class="client-instructions-icon" data-client-instructions data-note-content="${esc(rows.map(row=>row.note).join('\n\n'))}" role="img" tabindex="0" aria-label="Istruzioni per cliente">📋</span>`;
 return localizedHtml`<aside class="client-instructions ${compact?'client-instructions-list':''}" data-client-instructions><strong>ISTRUZIONI PER CLIENTE</strong>${rows.map(row=>localizedHtml`<p>${esc(row.note)}</p>`).join('')}</aside>`;
}
function instructionEntry(row,types,editable){
 const choices=[...new Map([...types,...(row.type?[row.type]:[])].map(type=>[normField('TIPO',type),type])).values()];
 return localizedHtml`<div data-client-instruction-entry><label>Tipo ordine<select data-client-instruction-type required ${editable?'':'disabled'}><option value="">— Non indicato —</option>${choices.map(type=>localizedHtml`<option value="${esc(type)}" ${normField('TIPO',row.type)===normField('TIPO',type)?'selected':''}>${esc(type)}</option>`).join('')}</select></label><label>Nota<textarea data-client-instruction-note maxlength="4000" required ${editable?'':'disabled'}>${esc(row.note||'')}</textarea></label>${editable?localizedHtml`<button type="button" data-client-instruction-remove>Rimuovi nota</button>`:''}</div>`;
}
export function clientInstructionsEditor(instructions=[],types=[],editable=false){
 return localizedHtml`<fieldset class="wide client-instructions-editor" data-instruction-types="${esc(JSON.stringify(types))}"><legend>ISTRUZIONI PER CLIENTE</legend><input type="hidden" name="client_instructions" value="${esc(JSON.stringify(instructions))}"><div data-client-instruction-list>${instructions.map(row=>instructionEntry(row,types,editable)).join('')}</div>${editable?localizedHtml`<button type="button" data-client-instruction-add>Aggiungi nota</button>`:''}</fieldset>`;
}
export function bindClientInstructionsEditor(form,editable){
 if(!editable)return;const editor=form.querySelector('.client-instructions-editor');if(!editor)return;
 const update=()=>{const rows=[...form.querySelectorAll('[data-client-instruction-entry]')].map(entry=>({type:entry.querySelector('[data-client-instruction-type]').value,note:entry.querySelector('textarea').value.trim()}));form.elements.namedItem('client_instructions').value=JSON.stringify(rows);};
 editor.addEventListener('input',update);editor.addEventListener('change',update);
 editor.addEventListener('click',event=>{const remove=event.target.closest('[data-client-instruction-remove]');if(remove){remove.closest('[data-client-instruction-entry]').remove();update();return;}
  if(event.target.closest('[data-client-instruction-add]')){const list=editor.querySelector('[data-client-instruction-list]');list.insertAdjacentHTML('beforeend',instructionEntry({type:'',note:''},JSON.parse(editor.dataset.instructionTypes),true));update();list.lastElementChild.querySelector('select').focus();}
 });
}
export function bindOrderClientInstructions(root,fields,{newOrder=false,notify=()=>{}}={}){
 const slot=root?.querySelector('[data-client-instructions-slot]');if(!slot)return;
 const account=state.data?.profile?.email,form=root.querySelector('#order-form');let previous='';
 const update=()=>{if(!root.isConnected||state.data?.profile?.email!==account)return;const current={...fields};for(const key of ['CLIENTE','TIPO']){const control=form?.elements.namedItem(key);if(control)current[key]=control.value;}
  const rows=clientInstructionRows(current,state.data?.client_instructions);slot.innerHTML=clientInstructionsHtml(current,state.data?.client_instructions);const key=JSON.stringify([current.CLIENTE,current.TIPO,rows]);if(newOrder&&rows.length&&key!==previous)notify(uiText(['Attenzione: istruzioni per questo cliente e tipo ordine.']));previous=key;
 };
 form?.elements.namedItem('CLIENTE')?.addEventListener('change',update);form?.elements.namedItem('TIPO')?.addEventListener('change',update);update();
 void Promise.resolve().then(()=>rpc('client_instructions_get')).then(map=>{if(root.isConnected&&state.data?.profile?.email===account){state.data.client_instructions=map;update();}}).catch(()=>{/* Keep the authorized bootstrap snapshot if the refresh is unavailable. */});
}
