/** Responsabilità del modulo: Nota leggibile dei dati svuotati nell’annullamento; adattatore DEMO e verifiche. */
import {ORDER_OPERATOR_FIELDS,WORK_COMPLETION_FIELDS} from './order-operators.js';
import {orderFieldLabel} from './domain.js';
import {operationalCode} from './operational-status.js';
import {extraComponentLabel} from './extra-components.js';
import {orderNotes,ORDER_NOTES_FIELD} from './order-notes.js';
const title='ORDINE ANNULLATO · DATI SVUOTATI';
const label=(key,fields)=>{const extra=key.match(/ALTRO[1-9][0-9]*$/)?.[0];return extra?key.slice(0,-extra.length)+extraComponentLabel(fields,extra):orderFieldLabel(key);};
export function cancellationNoteFields(source,cleared,presence={},author={},operators=[]){
 const prior=orderNotes(source),retained=prior.filter(n=>n.source==='cancellation');const lines=[];
 for(const key of Object.keys(source).sort()){
  if(String(cleared[key]??'').trim()||!String(source[key]??'').trim())continue;
  if(key===ORDER_NOTES_FIELD){for(const n of prior.filter(n=>n.source!=='cancellation'))lines.push('Nota ordine'+([n.created_at,n.created_name||n.created_email,n.highlight?'IN EVIDENZA':'',n.show_in_summary?'IN NOTA SINTETICA':''].filter(Boolean).length?' ('+[n.created_at,n.created_name||n.created_email,n.highlight?'IN EVIDENZA':'',n.show_in_summary?'IN NOTA SINTETICA':''].filter(Boolean).join(' · ')+')':'')+': '+n.text);continue;}
  const value=key.startsWith('OPERATORE ')?operators.find(o=>o.id===source[key])?.name||source[key]:source[key];
  lines.push(label(key,source)+': '+value);
 }
 for(const key of Object.keys(presence).sort())lines.push('Presente nel gruppo mancante · '+label(key,source)+': '+(presence[key]?'SÌ':'NO'));
 const chars=Array.from(lines.join('\n')||'Nessun dato compilato da svuotare.'),count=Math.ceil(chars.length/3800);
 if(retained.length+count>200)throw Error('Dati di annullamento troppo estesi per le note: annullamento non eseguito.');
 const at=new Date().toISOString(),entries=Array.from({length:count},(_,i)=>({id:crypto.randomUUID(),text:title+(count>1?' · parte '+(i+1)+'/'+count:'')+'\n'+chars.slice(i*3800,(i+1)*3800).join(''),highlight:false,show_in_summary:false,source:'cancellation',created_at:at,updated_at:at,created_by:author.id||author.email||'system',updated_by:author.id||author.email||'system',...(author.name?{created_name:author.name}:{}),...(author.email?{created_email:author.email}:{})})).reverse();
 return {...cleared,[ORDER_NOTES_FIELD]:JSON.stringify([...retained,...entries])};
}
export const CANCEL_KEEP_FIELDS=['ORDINE','DATA','CLIENTE','AGENTE','TIPO','IMPORTO TOTALE ORDINE','BICI VENDUTA','TEAM','BICI GIA MONTATA','OC','SCHEDA','ORDINE A','MAIL','VL','VIRTUAL LAB','X'];
export function cancelledFields(before,source,presence={},author={},operators=[],updates={S:'ANN',STATO:'ANNULLATO','STATO KRETA':'ANNULLATO','STATO TELAIO':'ANNULLATO','STATO SCATOLA':''}){
 const keep=new Set([...CANCEL_KEEP_FIELDS,'S','STATO','STATO KRETA','STATO TELAIO','STATO SCATOLA']);
 const fields={...Object.fromEntries(Object.entries(source).filter(([key])=>keep.has(key))),S:'ANN',MANCA:'','COMPONENTE 1':'','COMPONENTE 2':'','COMPONENTE 3':'','COMPONENTE 4':'','COMPONENTE 5':'',...updates};
 const work=Object.fromEntries(Object.entries(source).filter(([key])=>[...ORDER_OPERATOR_FIELDS,...WORK_COMPLETION_FIELDS,'OPERATORE ULTIMO CHECKUP','DATA ULTIMO CHECKUP'].includes(key)));
 return operationalCode(before.S)==='ANN'?{...fields,...work,...(source[ORDER_NOTES_FIELD]?{[ORDER_NOTES_FIELD]:source[ORDER_NOTES_FIELD]}:{})}:cancellationNoteFields(source,fields,presence,author,operators);
}
