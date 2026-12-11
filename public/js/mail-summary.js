/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-summary.
 * API principali: summaryDate, summaryCandidates, summaryEntry, summaryBlock, validateSummarySelection, summarySelectionHtml.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {mailPeopleHtml} from './mail-addresses.js';
import {communicationEssentials}from './mail-summary-content.js';
import {esc}from './domain.js';
export const summaryDate=value=>value?new Date(value).toLocaleString('it-IT',{timeZone:'Europe/Rome'}):'';
export function summaryCandidates(mails=[]){return mails.filter(m=>m.status==='sent'&&m.kind!=='riepilogo'&&!m.summary_mail_id&&!m.summary_reserved).sort((a,b)=>String(a.sent_at||a.created_at).localeCompare(String(b.sent_at||b.created_at))||String(a.id).localeCompare(String(b.id)));}
export function summaryEntry(m,essential=communicationEssentials(m)){const value=m.sent_at||m.created_at,date=value?new Date(value).toLocaleDateString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'2-digit'}):'';return '• '+(date?date+' — ':'')+essential;}
const factKey=value=>String(value).trim().replace(/\s+/g,' ').replace(/\.$/,'').toLocaleLowerCase('it-IT');
function summaryPlan(mails){
 const rows=[...mails].sort((a,b)=>String(a.sent_at||a.created_at||'').localeCompare(String(b.sent_at||b.created_at||''))).map(mail=>{const essential=communicationEssentials(mail),colon=essential.indexOf(': '),label=colon<0?essential:essential.slice(0,colon),facts=colon<0?['']:essential.slice(colon+2).split(/;\s*/).filter(Boolean);return {mail,label,facts:[...new Map(facts.map(f=>[factKey(f),f])).values()],hasDetails:colon>=0};}),owners=new Map(),lines=new Map();
 // Keep each exact fact at its latest communication; quantities, measures and component names stay distinct.
 for(const row of rows)for(const fact of row.facts)owners.set(factKey(row.label)+'\0'+factKey(fact),row.mail.id);
 for(const row of rows){const facts=row.facts.filter(f=>owners.get(factKey(row.label)+'\0'+factKey(f))===row.mail.id);if(facts.length)lines.set(row.mail.id,summaryEntry(row.mail,row.hasDetails?row.label+': '+facts.join('; '):row.label));}
 const anchors=new Map(rows.map(row=>[row.mail.id,[...new Set(row.facts.map(f=>lines.get(owners.get(factKey(row.label)+'\0'+factKey(f)))))] ]));
 return {lines:[...lines.values()],anchors};
}
export function summaryBlock(mails){return summaryPlan(mails).lines.join('\n\n');}
export function validateSummarySelection(mails,ids,body){if(!Array.isArray(ids)||!ids.length||ids.length>200||new Set(ids).size!==ids.length)throw Error('Seleziona da 1 a 200 comunicazioni diverse.');const candidates=summaryCandidates(mails),selected=ids.map(id=>{const m=candidates.find(m=>m.id===id);if(!m)throw Error('Comunicazioni cambiate, già riepilogate o in verifica: riapri il riepilogo.');return m;}),plan=summaryPlan(selected);return selected.map(m=>{const anchors=plan.anchors.get(m.id);if(!anchors?.length||anchors.some(line=>!String(body).includes(line)))throw Error('Nel messaggio manca una comunicazione selezionata: conserva il riepilogo originale o deselezionala.');return {id:m.id,body:m.draft.body,subject:m.draft.subject,excerpt:anchors[0]};});}
export function summarySelectionHtml(mails){return `<fieldset class="wide question-mail-selection"><legend>Comunicazioni da riepilogare · ${mails.length}</legend><p class="subtle">Include anche le email inviate ad altri destinatari. Sono escluse quelle già riepilogate, non inviate o con esito da verificare. Nella mail entrano solo le informazioni essenziali, senza destinatari né schede ordine ripetute. Puoi aggiungere altro testo prima o dopo il riepilogo.</p><label>Cerca comunicazioni<input type="search" data-summary-search placeholder="Oggetto, testo o destinatario…"></label><div class="actions"><button type="button" data-summary-all>Seleziona tutto</button><button type="button" data-summary-none>Annulla selezione</button></div>${mails.map(m=>`<label class="check"><input type="checkbox" data-mail-summary="${esc(m.id)}" checked><span><strong>${esc(m.draft?.subject)}</strong><small>${esc(summaryDate(m.sent_at||m.created_at))}</small>${mailPeopleHtml(m)}</span></label>`).join('')}</fieldset>`;}
