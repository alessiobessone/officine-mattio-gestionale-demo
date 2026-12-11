/** Responsabilità del modulo: Backup: registri e conferma delle copie; modulo backup-log.
 * API principali: backupNoticeHtml, backupLogHtml, backupSettingsHtml, refreshBackupLog, bindBackupLog, startBackupMonitor.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,setUiAttribute,uiMarkup,uiText} from './i18n.js';
import {state,rpc,api,isAdmin} from './data.js';
import {permitted} from './role-permissions.js';
import {esc} from './domain.js';
import {table,download,openDialog} from './ui.js';
import config from '../config.js';
const labels={started:'Avviato',exported:'Esportato · conferma Drive attesa',progress:'Copia su Drive in corso',completed:'Completato su Drive',failed:'Fallito'};
const date=value=>value?new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'Mai confermato';
const allowed=()=>isAdmin()&&permitted('view:settings');
const fileLink=id=>/^[A-Za-z0-9_-]{10,160}$/.test(id||'')?localizedHtml`<a href="https://example.invalid/spreadsheets/d/${esc(id)}/edit" target="_blank" rel="noopener">Apri copia</a>`:'—';
export function backupNoticeHtml(status){return status?.alert?uiMarkup('<button type="button" data-action="backup-log" class="backup-warning" role="status">⚠ Backup da verificare<span>Apri il log dei backup</span></button>'):'';}
export function backupLogHtml(data){return localizedHtml`<p>${labelHtml(data.configured?'Backup quotidiano previsto intorno alle 06:00 (Europe/Rome).':'Backup non configurato.')}</p>${data.alert?uiMarkup('<p class="alert error" role="alert">Backup non riuscito o copia completa non confermata entro le 08:00. Controlla gli errori sotto.</p>'):''}<p><strong>Ultimo backup completo:</strong> ${esc(date(data.last_completed?.created_at))} ${data.last_completed?fileLink(data.last_completed.file_id):''}</p>${table(['Data e ora','Esito','Ordini','Dettagli','Copia'],(data.entries||[]).map(e=>[esc(date(e.created_at)),esc(labels[e.status]||e.status),e.total==null?'—':`${esc(e.copied??'—')} / ${esc(e.total)}`,esc(e.message||''),fileLink(e.file_id)]))}<p class="subtle">Il log conferma il completamento solo dopo la scrittura e la verifica su Drive. Le esportazioni senza ricevuta non sono copie confermate. Per ricevere anche gli errori Google, aggiorna BackupGiornaliero.gs dal collegamento Google e avvia continuaBackupOrdini.</p>`;}
export function backupSettingsHtml(){return allowed()?uiMarkup('<button type="button" data-action="backup-log" aria-haspopup="dialog">Log dei backup Google Drive</button>'):'';}
export function openBackupLog(){
 if(!allowed())return;
 openDialog('Log dei backup Google Drive',uiMarkup('<div class="actions"><button type="button" data-backup-refresh>Aggiorna log</button><button type="button" data-backup-download>Scarica aggiornamento backup</button></div><div data-backup-log-body role="status">Caricamento log…</div>'));
 bindBackupLog();
}
let flight=null;
export async function refreshBackupLog({details=false}={}){
 if(!allowed())return;const account=state.data;
 if(flight?.account===account){if(details&&!flight.details){await flight.promise;return refreshBackupLog({details:true});}return flight.promise;}
 const promise=(async()=>{try{const data=await rpc('daily_backup_log',{details});if(state.data!==account||!allowed())return;state.data.backup_status=data;const notice=document.querySelector('[data-backup-notice]');if(notice)notice.innerHTML=backupNoticeHtml(data);const body=document.querySelector('#modal[open] [data-backup-log-body]');if(body&&details)body.innerHTML=backupLogHtml(data);return data;}catch(error){if(state.data!==account)return;const body=document.querySelector('#modal[open] [data-backup-log-body]');if(body)body.innerHTML=localizedHtml`<p class="alert error" role="alert">Log non disponibile: ${esc(error.message)}</p>`;const notice=document.querySelector('[data-backup-notice]');if(notice)notice.innerHTML=uiMarkup('<button type="button" data-action="backup-log" class="backup-warning">⚠ Stato backup non disponibile</button>');}finally{if(flight?.account===account)flight=null;}})();flight={account,promise,details};return promise;
}
export function bindBackupLog(){if(!allowed())return;const button=document.querySelector('[data-backup-refresh]');const downloadButton=document.querySelector('[data-backup-download]');if(downloadButton){downloadButton.disabled=config.environment==='test'||state.data.profile.email.toLowerCase()!=='ufficio@example.invalid';setUiAttribute(downloadButton,"title",(config.environment==='test'?uiText(["Google disattivato in TEST"]):uiText(["Sostituisci solo BackupGiornaliero.gs nel progetto Apps Script esistente"])));downloadButton.onclick=async()=>{downloadButton.disabled=true;try{const result=await api('daily_backup_download');download('BackupGiornaliero.gs',new Blob([result.code],{type:'text/plain'}));}catch(error){const body=document.querySelector('#modal[open] [data-backup-log-body]');if(body)body.insertAdjacentHTML('afterbegin',localizedHtml`<p class="alert error">${esc(error.message)}</p>`);}finally{downloadButton.disabled=false;}};}if(button)button.onclick=()=>void refreshBackupLog({details:true});if(document.querySelector('#modal[open] [data-backup-log-body]'))void refreshBackupLog({details:true});}
export function startBackupMonitor(){setInterval(()=>{if(document.visibilityState==='visible'&&allowed())void refreshBackupLog({details:Boolean(document.querySelector('#modal[open] [data-backup-log-body]'))});},60000);globalThis.addEventListener('focus',()=>{if(allowed())void refreshBackupLog({details:Boolean(document.querySelector('#modal[open] [data-backup-log-body]'))});});}
