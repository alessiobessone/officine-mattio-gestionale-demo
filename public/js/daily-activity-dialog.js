/** Riepilogo personale nel menu lingua: data, caricamento completo, anteprima, stampa e download. */
import {localizedHtml,setInterfaceText,uiText} from './i18n.js';
import {state,rpc,client} from './data.js';
import {$,openDialog,run,download} from './ui.js';
import {loadModule} from './network-request.js';
import {activityDay,validActivityDay,loadDailyActivity,dailyActivityModel} from './daily-activity-model.js';
import {printPdf} from './print-pdf.js';
const identity=()=>JSON.stringify([state.data?.profile?.email,state.data?.profile?.role,state.data?.profile?.permissions]);
export function dailyActivityDialog(){
 if(!state.data?.profile?.email)throw Error('Accesso richiesto');
 openDialog('Il mio riepilogo giornaliero',localizedHtml`<p>La tua giornata in una brochure: risultati, numeri chiave e sintesi per ordine.</p><form id="daily-activity-form" class="actions"><label>Data del riepilogo<input type="date" id="daily-activity-date" required min="2000-01-01" max="2100-12-31" value="${activityDay()}"></label><button type="submit" id="daily-activity-prepare">Prepara PDF</button></form><p class="subtle">Giornata e orari seguono il fuso italiano. Il riepilogo riporta le registrazioni disponibili, senza stimare le ore lavorate.</p><p id="daily-activity-status" role="status"></p><div id="daily-activity-preview"></div>`,localizedHtml`<button type="button" id="daily-activity-print" disabled>Stampa</button><button type="button" id="daily-activity-download" disabled>Scarica PDF</button>`);
 const dialog=$('#modal'),owner=identity(),account=state.data.profile.email,input=$('#daily-activity-date'),prepare=$('#daily-activity-prepare'),print=$('#daily-activity-print'),save=$('#daily-activity-download'),preview=$('#daily-activity-preview'),status=$('#daily-activity-status');dialog.dataset.dailyActivity='true';let epoch=0,ready=null;
 const active=()=>dialog.open&&dialog.dataset.dailyActivity==='true'&&identity()===owner;
 const clear=()=>{ready=null;print.disabled=save.disabled=true;preview.replaceChildren();};
 const generate=async()=>{const version=++epoch,date=input.value;clear();if(!validActivityDay(date)){setInterfaceText(status,uiText(['Data del riepilogo non valida']));return;}prepare.disabled=true;setInterfaceText(status,uiText(['Caricamento delle attività…']));
  try{const report=await loadDailyActivity(date,{read:p=>rpc('daily_activity_list',p),valid:()=>active()&&version===epoch,onProgress:n=>setInterfaceText(status,uiText`Caricate ${n} registrazioni…`)});
   if(report.email!==account)throw Error('Risposta attività non valida.');const {createDailyActivityPdf}=await loadModule(()=>import('./daily-activity-pdf.js'));if(!active()||version!==epoch)return;
   const bytes=await createDailyActivityPdf(report);if(!active()||version!==epoch)return;ready={date,bytes};const counts=dailyActivityModel(report).counts;setInterfaceText(status,uiText`PDF pronto · Registrazioni: ${counts.events} · Ordini: ${counts.orders}.`);print.disabled=save.disabled=false;
   const canvas=document.createElement('canvas');canvas.setAttribute('role','img');canvas.style.cssText='width:100%;height:auto;display:block';preview.append(canvas);
   try{const {renderOrderPdf}=await loadModule(()=>import('./order-pdf.js'));if(active()&&version===epoch)await renderOrderPdf(bytes,canvas);}catch{if(active()&&version===epoch)setInterfaceText(status,uiText(['PDF pronto. Anteprima non disponibile su questo dispositivo: puoi stampare o scaricare il PDF.']));}
  }catch(error){if(active()&&version===epoch&&error.name!=='AbortError'){clear();setInterfaceText(status,uiText(['Riepilogo non preparato: ', ''],error.message));}}
  finally{if(active()&&version===epoch)prepare.disabled=false;}
 };
 $('#daily-activity-form').onsubmit=e=>{e.preventDefault();void generate();};input.onchange=()=>{epoch++;clear();prepare.disabled=false;setInterfaceText(status,uiText(['Data modificata. Premi Prepara PDF.']));};
 const output=()=>{if(!active()||!ready||ready.date!==input.value)throw Error('Prepara il riepilogo per la data selezionata.');return ready.bytes;};
 const filename=()=>'Attivita giornaliera - '+ready.date+'.pdf';print.onclick=()=>run(()=>printPdf(output().slice(),filename()),print);save.onclick=()=>run(()=>download(filename(),new Blob([output()],{type:'application/pdf'})),save);
 const auth=client.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'&&String(session?.user?.email||'').toLowerCase()!==account.toLowerCase())dialog.close();});
 dialog.addEventListener('close',()=>{epoch++;clear();delete dialog.dataset.dailyActivity;auth?.data?.subscription?.unsubscribe();},{once:true});void generate();return dialog;
}
