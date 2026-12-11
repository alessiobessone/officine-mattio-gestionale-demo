/** Responsabilità del modulo: apertura iniziale delle sezioni dai soli contenuti autorizzati, senza modificare ordini o bozze. */
import {technicalOrderSections} from './order-sections.js';
import {componentRemoved} from './extra-components.js';
import {STANDARD_COMPONENTS} from './assembly-components.js';
import {orderNotes} from './order-notes.js';
const filled=value=>String(value??'').trim()!=='';
const standard=new Set([...STANDARD_COMPONENTS,'MOVIMENTO CENTRALE']);
export const TECHNICAL_SECTION_IDS={'Bici e telaio':'order-section-bike',GRUPPO:'order-section-components','Ruote e pneumatici':'order-section-5',Cockpit:'order-section-6','Sella e reggisella':'order-section-7',Accessori:'order-section-8'};
export function orderSectionInitialStates(record={},data={}){
 const fields=record?.fields||{},id=record?.id,rows=key=>(data[key]||[]).filter(row=>id&&row.order_id===id&&!row.deleted_at&&!row.archived&&!row.cancelled);
 const materials=rows('materials');
 const any=keys=>keys.some(key=>filled(fields[key]));
 const states=new Map([
  ['order-section-nonconformities',!!record?.nonconformities?.length],
  ['order-section-notes',orderNotes(fields).length>0||filled(fields['ATTENZIONE - NOTA SINTETICA'])],
  ['order-section-todos',data.hasTodos??rows('todos').length>0],
  ['order-section-attachments',rows('documents').length>0],
  ['order-section-agent-requests',rows('agent_threads').length>0||rows('mails').length>0],
  ['order-section-details',any(['ORDINE','DATA','CLIENTE','AGENTE','TIPO','IMPORTO TOTALE ORDINE','OC','DELIVERY'])],
  ['order-section-status',any(['S','STATO','STATO TELAIO','STATO SCATOLA','STATO KRETA','OPERATORE MONTAGGIO','OPERATORE IMBALLAGGIO','ETICHETTA PRIORITA','MONT/IMBAL','ATTENZIONE - NOTA SINTETICA'])],
  ['order-section-references',any(['OC','TEAM'])],
  ['order-section-materials',materials.length>0]
 ]);
 for(const [title,keys]of Object.entries(technicalOrderSections)){
  const populated=keys.some(key=>!componentRemoved(fields,key)&&(
   filled(fields[key])&&!(standard.has(key)&&String(fields[key]).trim()==='STANDARD')||
   ['NOTE ','NOME ','DOMANDA AGENTE ','GRUPPO '].some(prefix=>filled(fields[prefix+key]))||
   ['GIA MONTATO ','DEL CLIENTE ','GIA REPERITO ','USATO ','MODELLO DA SCEGLIERE ','NON PRESENTE '].some(prefix=>String(fields[prefix+key]).trim()==='SI')||
   record?.component_substitutions?.[key]||record?.group_present?.[key]||materials.some(m=>m.component_key===key)
  ));
  states.set(TECHNICAL_SECTION_IDS[title],populated||(title==='Bici e telaio'&&(filled(fields['STATO TELAIO'])||filled(fields['BICI GIA MONTATA'])&&fields['BICI GIA MONTATA']!=='NO')));
 }
 return states;
}
