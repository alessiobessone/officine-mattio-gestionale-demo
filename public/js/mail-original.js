/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-original.
 * API principali: originalMailData, originalMailContent.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {visibleComponentKeys} from './order-sections.js';
import {ORDER_COMPONENTS} from './domain.js';
import {compactMissingText} from './mail-material-text.js';
import {modelChoiceFields} from './component-model-choice.js';
import {isExtraComponent,extraComponentLabel,extraKeys,extraComponentEnabled}from './extra-components.js';
import {compactSummaryContent}from './mail-summary-content.js';
import {presenceSheetFields} from './component-presence.js';
import {ASSEMBLY_COMPONENTS,STANDARD_COMPONENTS,componentValue} from './assembly-components.js';
// Original email markup and text from Codice-v29-necessita-gruppi.gs.
// Preserve template styling; component rows follow the saved order sections.
import {COMPONENTS,toSheetComponents} from './domain.js';
const COMPONENT_LABELS=['Pedivella','Corone','Cassetta','Dischi','Ruote','Manubrio','Stem','Reggisella','Sella','Copertoni','Camere','Cage','Nastro','Altro 1','Altro 2','Altro 3'];
function mailSoloTelaio_(mail) {
  const tipo=mail.tipoOrdine || ((mail.info || []).find(x=>x[0]==='Tipo ordine') || [,''])[1];
  return ['KIT TELAIO','SOLO TELAIO'].includes(String(tipo).trim().toUpperCase());
}
function mailComponentiVisibili_(mail) {
  return (mail.componenti || []).filter(x=>!mailSoloTelaio_(mail) || String(x[1] == null ? '' : x[1]).trim()!=='');
}
function mailAgenteHtml_(mail, messaggio) {
  const E=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])).replace(/\r?\n/g,'<br>');
  const V=v=>String(v==null?'':v).trim()===''?'<span style="color:#c81e1e;font-weight:bold">MANCA</span>':E(v);
  const rows=mail.info.map((x,i)=>'<tr style="background:'+(i%2?'#fafaf8':'#ffffff')+'"><td style="padding:8px 10px;border-bottom:1px solid #dad8d0;color:#5b6167;font-size:12px;width:32%">'+E(x[0])+'</td><td style="padding:8px 10px;border-bottom:1px solid #dad8d0;font-size:14px;font-weight:bold">'+(x[0]==='Documento'?E(x[1]):V(x[1]))+'</td></tr>').join('');
  const componenti=mailComponentiVisibili_(mail).map(x=>'<span style="display:inline-block;background:#f1efe9;border-radius:6px;padding:5px 9px;margin:0 6px 6px 0;font-size:12px"><span style="color:#5b6167">'+E(x[0])+':</span> '+(/^Altro\s*[123]$/i.test(x[0])?E(x[1]):V(x[1]))+'</span>').join('');
  return '<div style="font:14px Arial,sans-serif;color:#16181b;line-height:1.5;max-width:680px;margin:auto;background:white;border:1px solid #dad8d0;border-top:4px solid #c81e1e;padding:24px;overflow-wrap:anywhere">'
    +'<div style="color:#c81e1e;font:12px Courier,monospace;letter-spacing:2px">OFFICINE MATTIO</div>'
    +'<h2 style="font-size:24px;margin:8px 0 16px">'+('Telaio '+V(mail.telaio)+' · ')+'#'+E(mail.ordine)+'</h2>'
    +'<p>'+ (mail.recipientGreeting?E(mail.recipientGreeting):mail.tipoMail!=='agente' ? 'Buongiorno,' : 'Buongiorno '+E(mail.agente)+',')+'</p>'
    +(mail.tipoMail==='annullato'?'<h3>ORDINE ANNULLATO</h3>':mail.tipoMail==='evaso'?'<h3>ORDINE EVASO</h3>':mail.tipoMail==='materiale'?'<h3>Comunicazione materiale mancante</h3>':'')
    +(messaggio?'<div style="background:#f4f5f7;border-left:3px solid #c81e1e;padding:14px;margin-bottom:20px">'+E(messaggio)+'</div>':'')
    +'<p><b>Agente dell’ordine:</b> '+E(mail.agente || 'Non indicato')+'</p>'
    +'<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif">'+rows+'</table>'
    +('<h3 style="font-size:13px;color:#5b6167;margin:20px 0 8px">Dettaglio montaggio'+' · '+(mailSoloTelaio_(mail)?E(mail.gruppo):V(mail.gruppo))+'</h3>'+componenti)
    +('<div style="background:#fef3c7;color:#92400e;padding:12px;border-radius:6px;margin-top:16px"><b>Manca:</b> '+E(mail.manca)+'</div>')
    +'<p style="margin-top:24px">Grazie.</p><div style="border-top:1px solid #dad8d0;padding-top:12px;color:#5b6167;font-size:11px">Officine Mattio · Riepilogo ordine</div></div>';
}

function manualText(mail,message){const messaggio=String(message||'').trim();
    const testoValore=v=>String(v==null?'':v).trim()===''?'MANCA':String(v);
    const testo=(mail.recipientGreeting?mail.recipientGreeting+(mail.tipoMail==='annullato'?'\n\nORDINE ANNULLATO':mail.tipoMail==='evaso'?'\n\nORDINE EVASO':mail.tipoMail==='materiale'?'\n\nComunicazione materiale mancante':''):mail.tipoMail==='annullato' ? 'Buongiorno,\n\nORDINE ANNULLATO' : mail.tipoMail==='evaso' ? 'Buongiorno,\n\nORDINE EVASO' : mail.tipoMail==='materiale' ? 'Buongiorno,\n\nComunicazione materiale mancante' : mail.tipoMail==='riepilogo'?'Buongiorno,':'Buongiorno '+mail.agente+',')+'\n\n'+messaggio.trim()+'\n\nOrdine: '+mail.ordine+'\nTelaio: '+testoValore(mail.telaio)+'\n'
      +mail.info.map(x=>x[0]+': '+(x[0]==='Documento'?x[1]:testoValore(x[1]))).join('\n')+(mail.groupVisible?'\nGruppo: '+(mailSoloTelaio_(mail)?String(mail.gruppo || ''):testoValore(mail.gruppo)):'')+'\n'
      +'Agente dell’ordine: '+(mail.agente || 'Non indicato')+'\n'
      +mailComponentiVisibili_(mail).map(x=>x[0]+': '+(/^Altro\s*[123]$/i.test(x[0])?String(x[1]==null?'':x[1]):testoValore(x[1]))).join('\n')+'\nManca: '+mail.manca+'\n\nGrazie.';
 return testo;
}
function statusContent(orderData,message){
 const {ordine,telaio,cliente,agente,stato,cellValue,tipo_ordine,modello,taglia,gruppo,documento,note,noteSintetica,manca,dettagli}=orderData;
 const E=v=>String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const inMontaggio=cellValue==='IN M';
 const statoLabel={'IN M':'IN MONTAGGIO','IN IM':'IN IMBALLAGGIO','IMB':'IMBALLATO'}[cellValue];
 const mail={testoIniziale:message};
    const accentColor = '#C81E1E';   // rosso Officine Mattio
    const steelColor  = '#2F4858';   // acciaio, colore secondario del cruscotto
    const paperColor  = '#EDECE6';
    const inkColor    = '#16181B';
    const softColor   = '#5B6167';
    const lineColor   = '#DAD8D0';

    // righe informative (solo quelle valorizzate)
    const infoRows = [
      ['Agente dell’ordine', agente || 'Non indicato'], ['Cliente', cliente], ['Modello', modello], ['Taglia', taglia],
      ['Tipo ordine', tipo_ordine], ['Documento', documento], ['Stato', stato], ['Nota sintetica', noteSintetica]
    ].filter(([, v]) => v);
    const infoHtml = infoRows.map(([label, v], i) => `
      <tr style="background:${i % 2 ? '#FAFAF8' : '#FFFFFF'};">
        <td style="padding:8px 10px;font:11px 'Courier New',Courier,monospace;letter-spacing:.04em;
          text-transform:uppercase;color:${softColor};border-bottom:1px solid ${lineColor};white-space:nowrap;">${E(label)}</td>
        <td style="padding:8px 10px;font:14px Arial,sans-serif;font-weight:bold;color:${inkColor};border-bottom:1px solid ${lineColor};">${label==='Nota sintetica'?E(v).replace(/\r?\n/g,'<br>'):E(v)}</td>
      </tr>`).join('');

    // componenti montati, come "pill" — solo quelli valorizzati
    const compPills = (orderData.componentRows||COMPONENT_LABELS.map((label, i) => [label, dettagli[i]]))
      .filter(([, v]) => v)
      .map(([label, v]) => `
        <span style="display:inline-block;background:#F1EFE9;border-radius:6px;padding:4px 9px;
          margin:0 6px 6px 0;font:12px Arial,sans-serif;color:${inkColor};">
          <b style="color:${softColor};font-weight:normal;">${E(label)}:</b> ${E(v)}
        </span>`).join('');

    const mancaHtml = manca ? `
      <tr><td style="padding:16px 24px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FEF3C7;border-radius:8px;">
          <tr><td style="padding:10px 14px;font:13px Arial,sans-serif;color:#B45309;">
            <b>⚠ Manca:</b> ${E(manca)}
          </td></tr>
        </table>
      </td></tr>` : '';

    const noteHtml = note ? `
      <tr><td style="padding:16px 24px 0;font:13px Arial,sans-serif;color:${inkColor};">
        <b style="color:${softColor};font-weight:normal;font-size:11px;letter-spacing:.04em;text-transform:uppercase;">Note</b><br>
        ${E(note)}
      </td></tr>` : '';

    let body = `
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:${paperColor};">  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paperColor};padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0"
        style="width:600px;max-width:100%;background:#FFFFFF;border:1px solid ${lineColor};border-radius:12px;overflow:hidden;">

        <!-- barra accento -->
        <tr><td style="height:4px;background:${accentColor};line-height:4px;font-size:0;">&nbsp;</td></tr>

        <!-- intestazione -->
        <tr><td style="padding:22px 24px 4px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="font:11px 'Courier New',Courier,monospace;letter-spacing:.18em;text-transform:uppercase;color:${accentColor};">
              &#9679; Officine Mattio
            </td>
            <td align="right">
              <span style="display:inline-block;background:${inMontaggio ? steelColor : accentColor};color:#fff;
                border-radius:999px;padding:5px 14px;font:12px Arial,sans-serif;font-weight:bold;letter-spacing:.03em;">
                ${statoLabel}
              </span>
            </td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:2px 24px 18px;">
          <div style="font:24px Arial,sans-serif;font-weight:bold;color:${inkColor};letter-spacing:-.01em;">
            ${E(telaio)} <span style="color:${softColor};font-weight:normal;">&middot; #${E(ordine)}</span>
          </div>
          <div style="font:13px Arial,sans-serif;color:${softColor};margin-top:4px;">
            ${orderData.recipientGreeting?E(orderData.recipientGreeting):'Buongiorno '+E(agente)+','} questo ordine risulta ora <b style="color:${inkColor};">${statoLabel.toLowerCase()}</b>.
          </div>
        </td></tr>

        <!-- dati ordine -->
        <tr><td style="padding:0 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${lineColor};border-radius:8px;overflow:hidden;">
            ${infoHtml}
          </table>
        </td></tr>

        <!-- dettaglio montaggio -->
        ${compPills ? `
        <tr><td style="padding:18px 24px 0;">
          <div style="font:11px 'Courier New',Courier,monospace;letter-spacing:.04em;text-transform:uppercase;color:${softColor};margin-bottom:8px;">
            Dettaglio montaggio &middot; ${E(gruppo || '—')}
          </div>
          <div>${compPills}</div>
        </td></tr>` : gruppo ? `
        <tr><td style="padding:18px 24px 0;font:13px Arial,sans-serif;color:${inkColor};">
          <b style="color:${softColor};font-weight:normal;font-size:11px;letter-spacing:.04em;text-transform:uppercase;">Gruppo</b><br>
          ${E(gruppo)}
        </td></tr>` : ''}

        ${noteHtml}
        ${mancaHtml}

        <!-- piè di pagina -->
        <tr><td style="padding:22px 24px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${lineColor};">
            <tr><td style="padding-top:14px;font:11px Arial,sans-serif;color:${softColor};">
              Notifica automatica dal foglio ordini &middot; Officine Mattio
            </td></tr>
          </table>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

    if(mail.testoIniziale)body=body.replace('<!-- dati ordine -->','<tr><td style="padding:12px 24px;font:14px Arial">'+E(mail.testoIniziale).replace(/\r?\n/g,'<br>')+'</td></tr><!-- dati ordine -->');
    const testo=[orderData.recipientGreeting,mail.testoIniziale,'Ordine: '+ordine,'Telaio: '+telaio,'Cliente: '+cliente,'Stato: '+statoLabel,noteSintetica?'Nota sintetica: '+noteSintetica:''].filter(Boolean).join('\n');

 return {html:body,text:testo};
}
export function originalMailData(fields,kind='agente',record={}){
 const visible=visibleComponentKeys(fields,record),allowed=key=>key==='DISCHI'?visible.has('DISCO ANTERIORE')||visible.has('DISCO POSTERIORE'):visible.has(key);
 fields={...fields};
 for(const key of new Set(['GRUPPO',...ORDER_COMPONENTS,...extraKeys(fields),'DISCHI']))if(!allowed(key)){
  delete fields[key];for(const prefix of ['NOTE ','GRUPPO ','MODELLO DA SCEGLIERE ','GIA MONTATO ','DEL CLIENTE ','GIA REPERITO ','NON PRESENTE ','USATO '])delete fields[prefix+key];
 }
 fields=presenceSheetFields(modelChoiceFields(fields));
 const projected=toSheetComponents(fields);projected.MANCA=compactMissingText(projected.MANCA);for(const key of ['GRUPPO','STEM'])projected[key]=String(fields[key]||'')+(fields['NOTE '+key]?' | Note: '+fields['NOTE '+key]:'');const get=key=>String(projected[key]??'').trim(),detail=k=>String(fields[k]||'')+(fields['NOTE '+k]?' | Note: '+fields['NOTE '+k]:'');
 return {groupVisible:visible.has('GRUPPO'),tipoMail:kind,tipoOrdine:get('TIPO'),ordine:get('ORDINE'),telaio:get('TELAIO'),agente:get('AGENTE'),gruppo:get('GRUPPO'),note:'',manca:kind==='materiale'?get('MANCA').replace(/^MANCA\s*:?\s*/i,'').trim():get('MANCA'),info:[['Cliente',get('CLIENTE')],['Modello',get('MODELLO')],['Taglia',get('TG')],['Tipo ordine',get('TIPO')],['Documento',get('OC')],['Stato',get('STATO')],...(get('ATTENZIONE - NOTA SINTETICA')?[['Nota sintetica',get('ATTENZIONE - NOTA SINTETICA')]]:[])],componenti:[...COMPONENTS.flatMap((key,i)=>!allowed(key)?[]:isExtraComponent(key)&&!extraComponentEnabled(fields,key)?[]:key==='DISCHI'?[['Disco anteriore',detail('DISCO ANTERIORE')],['Disco posteriore',detail('DISCO POSTERIORE')]]:[[isExtraComponent(key)&&fields['NOME '+key]?extraComponentLabel(fields,key):COMPONENT_LABELS[i],isExtraComponent(key)?String(fields[key]||'')+(fields['NOTE '+key]?' | Note: '+fields['NOTE '+key]:''):get(key)]]),...extraKeys(fields).filter(k=>allowed(k)&&Number(k.slice(5))>3&&extraComponentEnabled(fields,k)).map(k=>[extraComponentLabel(fields,k),String(fields[k]||'')+(fields['NOTE '+k]?' | Note: '+fields['NOTE '+k]:'')]),...['GARMIN MOUNT','PEDALI'].filter(k=>allowed(k)&&(fields[k]||fields['NOTE '+k])).map(k=>[k==='PEDALI'?'Pedali':k,detail(k)]),...ASSEMBLY_COMPONENTS.filter(c=>allowed(c.key)&&c.parent!=='DISCHI'&&(fields[c.key]||fields['NOTE '+c.key])).map(c=>[c.label,STANDARD_COMPONENTS.includes(c.key)?[componentValue(fields,c.key),fields['NOTE '+c.key]?'Note: '+fields['NOTE '+c.key]:''].filter(Boolean).join(' | '):detail(c.key)])]};
}
export function originalMailContent(fields,kind='agente',message='',record={}){
 if(record.recipientGreeting)message=String(message||'').replace(/^\s*Buongiorno\s+X{3,}\s*,[ \t]*(?:\r?\n)*/i,'');
 if(kind==='riepilogo')return compactSummaryContent(fields,message,record.recipientGreeting);
 const mail={...originalMailData(fields,kind,record),recipientGreeting:record.recipientGreeting},cellValue={montaggio:'IN M',imballaggio:'IN IM',imballato:'IMB'}[kind];
 if(cellValue){const f=toSheetComponents(fields);return statusContent({recipientGreeting:record.recipientGreeting,ordine:f.ORDINE||'',telaio:f.TELAIO||'',cliente:f.CLIENTE||'',agente:f.AGENTE||'',stato:f.STATO||'',cellValue,tipo_ordine:f.TIPO||'',modello:f.MODELLO||'',taglia:f.TG||'',gruppo:mail.gruppo||'',documento:f.OC||'',note:'',noteSintetica:String(f['ATTENZIONE - NOTA SINTETICA']||'').trim(),manca:compactMissingText(f.MANCA),componentRows:mail.componenti,dettagli:COMPONENTS.map(key=>f[key]||'')},message);}
 return {html:mailAgenteHtml_(mail,String(message||'').trim()),text:manualText(mail,message)};
}
export {originalMissingMessage} from './mail-material-text.js';
