/** Responsabilità: trascinamento EML, anteprima e conferma nell’ordine corrente; nessun invio o modifica automatica ai componenti. */
import {bindUnsavedMessageGuard} from './order-unsaved.js';
import {parseEmail} from './email-import-parser.js';
import {localizedHtml,uiMarkup,setInterfaceText} from './i18n.js';
import {esc} from './domain.js';
import {rpc,state} from './data.js';
import {run,toast} from './ui.js';
import {registerUpdateGuard} from './update-safety.js';
export const emailImportControls=()=>uiMarkup('<div class="order-email-drop"><strong>Trascina qui una mail da Apple Mail</strong><p>Oppure scegli il file .eml. Potrai controllare il testo prima di registrarlo.</p><button type="button" data-import-email>Importa email</button><input type="file" data-import-email-file accept=".eml,message/rfc822" hidden><div data-import-email-preview hidden></div><p data-import-email-error role="alert"></p></div>');
export function bindOrderEmailImport(root,orderId,onImported){
 const zone=root.querySelector('.order-email-drop');if(!zone)return;
 const input=zone.querySelector('[data-import-email-file]'),preview=zone.querySelector('[data-import-email-preview]'),error=zone.querySelector('[data-import-email-error]'),account=state.data.profile.email;
 let email=null,busy=false,token=crypto.randomUUID();
 const valid=()=>root.isConnected&&state.data?.profile?.email===account;
 bindUnsavedMessageGuard(zone,()=>!!email);const release=registerUpdateGuard(root,()=>!!email);root.closest('dialog')?.addEventListener('close',release,{once:true});
 const clear=()=>{email=null;preview.hidden=true;preview.replaceChildren();input.value='';zone.classList.remove('is-dragging');};
 zone.querySelector('[data-import-email]').onclick=()=>input.click();
 const prepare=async files=>{
  if(busy)return;if(files.length!==1)throw Error('Importa una mail alla volta.');const file=files[0];
  if(!/\.eml$/i.test(file.name)&&file.type!=='message/rfc822')throw Error('Usa una mail .eml trascinata da Apple Mail. Puoi anche salvarla sul Desktop e scegliere il file.');
  if(file.size>20*1024*1024)throw Error('La mail supera il limite di 20 MB.');
  if(email&&!window.confirm('Sostituire la mail attualmente in anteprima?'))return;
  const parsed=parseEmail(await file.arrayBuffer());if(!valid())return;email=parsed;token=crypto.randomUUID();
  preview.innerHTML=localizedHtml`<h4>Anteprima email ricevuta</h4><dl><dt>Da</dt><dd>${esc(email.from)}</dd><dt>A</dt><dd>${esc(email.to)}</dd>${email.cc?localizedHtml`<dt>CC</dt><dd>${esc(email.cc)}</dd>`:''}<dt>Data originale</dt><dd>${esc(email.date)}</dd><dt>Oggetto</dt><dd>${esc(email.subject)}</dd></dl><p>La mail verrà registrata nelle comunicazioni di questo ordine. Sarà visibile all’amministrazione e, se lo scegli, all’agente.</p><label class="check"><input type="checkbox" data-email-import-agent ${state.data.orders.find(o=>o.id===orderId)?.fields.AGENTE?'':'disabled'}>Condividi anche con l’agente dell’ordine</label><label>Testo riconosciuto<textarea data-email-import-body rows="12" readonly>${esc(email.body)}</textarea></label>${email.attachments.length?localizedHtml`<p>Allegati nella mail originale: ${esc(email.attachments.join(', '))}. I file allegati vanno caricati separatamente nella sezione Allegati.</p>`:''}<p class="subtle">Vengono importati testo e intestazioni. Il file .eml originale resta in Apple Mail.</p><div class="actions"><button type="button" class="primary" data-confirm-email-import>Registra nelle comunicazioni</button><button type="button" data-cancel-email-import>Annulla</button></div>`;
  preview.hidden=false;root.open=true;
  preview.querySelector('[data-cancel-email-import]').onclick=clear;
  preview.querySelector('[data-confirm-email-import]').onclick=()=>run(async()=>{
   if(busy||!email||!valid())return;busy=true;const original=email,{body,...metadata}=original;preview.querySelectorAll('button,input').forEach(b=>b.disabled=true);
   try{const result=await rpc('order_email_import',{id:token,order_id:orderId,metadata,body,audience:preview.querySelector('[data-email-import-agent]').checked?['@office','@agent']:['@office']});if(!valid())return;clear();await onImported?.(result);toast(result.duplicate?'Questa email è già presente nelle comunicazioni.':'Email ricevuta registrata nelle comunicazioni.');}finally{busy=false;if(valid())preview.querySelectorAll('button,input').forEach(b=>b.disabled=false);}
  });
  preview.scrollIntoView({block:'nearest'});
 };
 const receive=files=>{setInterfaceText(error,'');run(async()=>{try{await prepare([...files]);}catch(e){if(valid())setInterfaceText(error,e.message);}});};
 input.onchange=()=>receive(input.files);
 root.addEventListener('dragover',event=>{if([...event.dataTransfer.types].includes('Files')){event.preventDefault();event.dataTransfer.dropEffect='copy';root.open=true;zone.classList.add('is-dragging');}});
 root.addEventListener('dragleave',event=>{if(!root.contains(event.relatedTarget))zone.classList.remove('is-dragging');});
 root.addEventListener('drop',event=>{event.preventDefault();zone.classList.remove('is-dragging');if(event.dataTransfer.files.length)receive(event.dataTransfer.files);else setInterfaceText(error,'Apple Mail non ha fornito il file. Salva il messaggio come .eml e usa Importa email.');});
}
