/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-summary-content.
 * API principali: communicationEssentials, compactSummaryContent.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
const escaped=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const compact=value=>String(value||'').replace(/\r\n?/g,'\n').replace(/[ \t]+/g,' ').trim();
const labels={materiale:'Materiale mancante',agente:'Richiesta informazioni',montaggio:'In montaggio',imballaggio:'In imballaggio',imballato:'Imballato',evaso:'Ordine evaso',annullato:'Ordine annullato'};
export function communicationEssentials(mail){
 const kind=mail.kind,draft=mail.draft||{};let message;
 if(typeof draft.communication_message==='string')message=draft.communication_message;
 else{message=compact(draft.body);const marker=message.search(/\n\nOrdine:[^\n]*\nTelaio:/);if(marker>=0)message=message.slice(0,marker);else if(['montaggio','imballaggio','imballato'].includes(kind))message=message.split(/(?:^|\n)Ordine:[^\n]*(?:\n|$)/)[0];message=message.replace(/^Buongiorno[^\n]*,?\s*\n+/i,'');}
 message=compact(message).replace(/^ORDINE (?:ANNULLATO|EVASO)\s*\n*/i,'').replace(/^Comunicazione materiale mancante\s*\n*/i,'').replace(/^Per questo ordine manca:\s*/i,'').replace(/DOMANDE SUI COMPONENTI\s*/gi,'');
 if(kind==='annullato'){message=message.replace(/Si comunica che l[’']ordine #[^\n]+ è stato annullato\.?\s*/i,'').replace(/Di conseguenza sono annullate anche tutte le eventuali richieste di materiale relative a questo ordine\.?\s*/i,'').replace(/Si prega di non procedere con ulteriori approvvigionamenti per questo ordine\.?\s*/i,'');message=['Annullate anche le richieste di materiale.',message].filter(Boolean).join(' ');}
 if(kind==='evaso')message=message.replace(/^Si comunica che questo ordine è evaso\.?\s*/i,'');
 // Preserve all substantive text and measurements; remove the repeated order tables and mail boilerplate.
 message=message.split('\n').map(s=>s.trim().replace(/^[•*]\s*/, '')).filter(Boolean).reduce((lines,line)=>{if(lines.length&&lines.at(-1).endsWith(':'))lines[lines.length-1]+=' '+line;else lines.push(line);return lines;},[]).join('; ').replace(/;\s*;/g,';');
 const label=labels[kind]||'Comunicazione';return message&&message.replace(/\.$/,'').toLocaleLowerCase('it-IT')!==label.toLocaleLowerCase('it-IT')?label+': '+message:label+'.';
}
export function compactSummaryContent(fields,message,greeting){
 const identity=['Ordine #'+String(fields.ORDINE||''),fields.CLIENTE||''].filter(Boolean).join(' · '),frame=String(fields.TELAIO||'').trim();
 const title=identity+(frame&&!/MANCA/i.test(frame)?' · Telaio '+frame:''),note=String(fields['ATTENZIONE - NOTA SINTETICA']||'').trim();
 const text=(greeting?greeting+'\n\n':'')+title+'\n\n'+String(message||'').trim()+(note?'\n\nNota sintetica:\n'+note:'')+'\n\nOfficine Mattio';
 return {text,html:'<div style="max-width:680px;margin:auto;font:14px Arial,sans-serif;color:#172d23;line-height:1.5"><h2 style="font-size:18px;border-bottom:2px solid #b82025;padding-bottom:10px">'+escaped(title)+'</h2>'+(greeting?'<p>'+escaped(greeting)+'</p>':'')+'<div style="white-space:pre-wrap">'+escaped(String(message||'').trim())+'</div>'+(note?'<h3 style="font-size:14px">Nota sintetica</h3><div style="white-space:pre-wrap">'+escaped(note)+'</div>':'')+'<p style="color:#657469;font-size:12px">Officine Mattio</p></div>'};
}
