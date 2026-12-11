/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-preview.
 * API principali: mailFieldLabel, orderMailHtml, completeOrderSections, completeOrderHtml, applySaleFlags, mailPreviewHtml.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {labelHtml,localizedHtml,uiMarkup,uiText} from './i18n.js';
import {mailPeopleHtml} from './mail-addresses.js';
import {orderNotesProjection,ORDER_NOTES_FIELD} from './order-notes.js';
import {isExtraComponent,extraComponentLabel,EXTRA_COMPONENTS,extraNameField}from './extra-components.js';
import {applyRecipientChoices,withRequiredBcc,recipientGreeting}from './mail-recipients.js';
import {presenceSheetFields} from './component-presence.js';
import {operationalLabel} from './operational-status.js';
import {STANDARD_COMPONENTS,HIDDEN_COMPONENT_FIELDS,componentValue} from './assembly-components.js';
import {originalMailContent} from './mail-original.js';
import {ORDER_COMPONENTS,EDIT_FIELDS,esc,orderFieldLabel} from './domain.js';
const hasValue=value=>value!==null&&value!==undefined&&String(value).trim()!=='';
const lineBreaks=value=>esc(value).replace(/\r?\n/g,uiMarkup('<br>'));
export const mailFieldLabel=key=>({'S':'Stato montaggio (H)','TG':'Taglia','STEM':'Attacco','CAGE':'Portaborraccia','MANCA':'Materiale mancante','ATTENZIONE - NOTA SINTETICA':'Nota sintetica','IMPORTO TOTALE ORDINE':'Importo totale ordine'}[key]||orderFieldLabel(key));
// This same renderer is used by the API: the recipient preview shows the actual email body.
export function orderMailHtml(order,body='',kind='agente',record={}){return originalMailContent(order,kind,body,record).html;}
export function completeOrderSections(order){order=presenceSheetFields(orderNotesProjection(order));order={...order,S:operationalLabel(order.S),...Object.fromEntries(STANDARD_COMPONENTS.map(k=>[k,componentValue(order,k)]))};
 const main=['DELIVERY','GIORNI DELIVERY','DELIVERY DAL','ORDINE','DATA','CLIENTE','AGENTE','TIPO','S','STATO SCATOLA','DATA ULTIMA AZIONE','ATTENZIONE - NOTA SINTETICA','ASSEGNATO A','STATO','NOTE STATO','STATO TELAIO','TELAIO','MODELLO','TG','BICI GIA MONTATA','IMPORTO TOTALE ORDINE','OC'];
 const components=['GRUPPO',...ORDER_COMPONENTS].flatMap(k=>[k,'NOTE '+k]);
 const missing=['MANCA','COMPONENTE 1','COMPONENTE 2','COMPONENTE 3','COMPONENTE 4','COMPONENTE 5'];
 const used=new Set([ORDER_NOTES_FIELD,...main,...components,...missing,...EXTRA_COMPONENTS.map(extraNameField)]);
 const other=[...new Set([...EDIT_FIELDS,...Object.keys(order)])].filter(k=>!used.has(k)&&!HIDDEN_COMPONENT_FIELDS.includes(k));
 return [['Ordine, stati e telaio',main],['Componenti e note',components],['Materiale mancante',missing],['Documenti e altri dati',other]].map(([title,keys])=>({title,rows:keys.filter(k=>hasValue(order[k])).map(k=>({key:k,label:isExtraComponent(k)?extraComponentLabel(order,k):k.startsWith('NOTE ')&&isExtraComponent(k.slice(5))?'Note '+extraComponentLabel(order,k.slice(5)):mailFieldLabel(k),value:String(order[k])}))})).filter(s=>s.rows.length);
}
function previewLabel(row,order){const note=row.key.startsWith('NOTE '),key=note?row.key.slice(5):row.key;if(isExtraComponent(key)&&String(order[extraNameField(key)]||'').trim())return note?labelHtml(uiText(['Note ',''],extraComponentLabel(order,key))):esc(row.label);return labelHtml(row.label);}
export function completeOrderHtml(order){return completeOrderSections(order).map(section=>localizedHtml`<section class="mail-order-section"><h4>${labelHtml(section.title)}</h4><dl class="mail-order-grid">${section.rows.map(row=>localizedHtml`<div><dt>${previewLabel(row,order)}</dt><dd>${lineBreaks(row.value)}</dd></div>`).join('')}</dl></section>`).join('')||uiMarkup('<p>Nessun dato presente nell’ordine.</p>');}
export function applySaleFlags(draft,kind=draft.type){
 if(kind!=='evaso'||!draft.test&&!draft.expo)return {...draft};
 const suffix=draft.test?' - BICI TEST VENDUTA':' - BICI EXPO VENDUTA';
 return {...draft,subject:String(draft.subject||'').endsWith(suffix)?draft.subject:String(draft.subject||'')+suffix,cc:[...new Set(String(draft.cc||'').split(/[;,]/).map(s=>s.trim()).filter(Boolean).concat(['ufficio@example.invalid','ufficio@example.invalid']))].join(', ')};
}
export function mailPreviewHtml(order,draft,recipients,record={}){
 draft=withRequiredBcc(applySaleFlags(draft));if(recipients)draft=applyRecipientChoices(draft,recipients.agentEmail,recipients.choices);
 const headers=[['Rispondi a',draft.replyTo],['Oggetto',draft.subject]].filter(([,v])=>hasValue(v));
 return localizedHtml`${mailPeopleHtml({draft})}<dl class="mail-preview-headers">${headers.map(([key,value])=>localizedHtml`<div><dt>${labelHtml(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><iframe class="mail-preview-frame" title="Anteprima della mail originale" sandbox="allow-same-origin" srcdoc="${esc(orderMailHtml(order,draft.body,draft.type,recipients?{...record,recipientGreeting:recipientGreeting(draft,recipients.contacts||[])}:record))}"></iframe>`;
}
