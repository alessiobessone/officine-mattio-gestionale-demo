/** Responsabilità del modulo: Ruoli, permessi e campi autorizzati; modulo role-field-groups.
 * API principali: roleFieldGroups, permissionSearchText.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {technicalOrderSections} from './order-sections.js';
import {orderFieldLabel} from './domain.js';
const basics=[
 ['notes','Note ordine',['ANNOTAZIONI ORDINE']],
 ['details','Dati ordine',['DATA','CLIENTE','AGENTE','TIPO','IMPORTO TOTALE ORDINE','BICI VENDUTA','OC','TEAM','STATO KRETA','DELIVERY','GIORNI DELIVERY','DELIVERY DAL']],
 ['status','Stato e priorità',['S','OPERATORE MONTAGGIO','ETICHETTA PRIORITA','STATO SCATOLA','STATO','VL','MONT/IMBAL','OPERATORE IMBALLAGGIO','ASSEGNATO A','ATTENZIONE - NOTA SINTETICA','NOTE STATO']],
 ['bike','Bici e telaio',['MODELLO','TG','TELAIO','STATO TELAIO','BICI GIA MONTATA']]
];
const prefixes=[['RIMOSSO ','Rimuovere il componente'],['NOME ','Denominazione'],['NOTE ','Note'],['DEL CLIENTE ','Del cliente'],['GIA REPERITO ','Già reperito'],['USATO ','Usato'],['GIA MONTATO ','Già montato'],['MODELLO DA SCEGLIERE ','Modello da scegliere'],['DOMANDA AGENTE ','Domanda agente'],['NON PRESENTE ','Non presente'],['GRUPPO ','Incluso nel gruppo']];
export function roleFieldGroups(fields){
 const remaining=new Set(fields),result=[];
 const add=(id,label,sections)=>{const items=sections.filter(s=>s.fields.length);if(items.length)result.push({id,label,sections:items});};
 for(const [id,label,keys]of basics){const selected=keys.filter(k=>remaining.delete(k)).map(key=>({key,label:orderFieldLabel(key)}));add(id,label,[{label:'',fields:selected}]);}
 for(const [title,components]of Object.entries(technicalOrderSections)){
  const sections=[];
  for(const component of components){const items=[];if(remaining.delete(component))items.push({key:component,label:'Modello / valore'});
   for(const [prefix,label]of prefixes){const key=prefix+component;if(remaining.delete(key))items.push({key,label});}
   if(items.length)sections.push({label:orderFieldLabel(component),fields:items});
  }
  add('components-'+title,title,sections);
 }
 const references=['SCHEDA','ORDINE A','MAIL','VIRTUAL LAB','X'].filter(k=>remaining.delete(k)).map(key=>({key,label:orderFieldLabel(key)}));add('references','Documenti e riferimenti',[{label:'',fields:references}]);
 add('other','Altri campi',[{label:'',fields:[...remaining].map(key=>({key,label:orderFieldLabel(key)}))}]);
 return result;
}
export const permissionSearchText=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('it').trim();
