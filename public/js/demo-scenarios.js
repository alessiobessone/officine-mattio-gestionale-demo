/** Scenari inventati per la presentazione DEMO; relazioni coerenti e nessun servizio esterno. */
import {startDemo} from './demo.js';
export const startPresentationDemo=()=>startDemo(populateDemoScenarios);
import {jobTotals} from './workshop-model.js';
import {DEFAULT_PROBLEM_TYPES} from './workshop-problems.js';
export function populateDemoScenarios(data,files){
 const id=()=>crypto.randomUUID(),stamp=new Date().toISOString(),year=new Date().getFullYear();
 const date=(month,day=10)=>`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
 const add=(field,label)=>{let row=data.catalogs.values.find(v=>v.field===field&&v.label===label);if(!row){row={id:id(),field,label,normalized:label.toUpperCase(),status:'approved',system_key:label,version:1};data.catalogs.values.push(row);}return row;};
 const clients=[['Cicli Aurora DEMO','Italia','Italiana','Cuneo'],['Sport delle Valli DEMO','Italia','Italiana','Torino'],['Velo Nord DEMO','Francia','Francese','Lione'],['Alpine Cycles DEMO','Svizzera','Svizzera','Lugano'],['Coastal Bikes DEMO','Regno Unito','Britannica','Brighton'],['Atelier Vélo DEMO','Belgio','Belga','Namur']];
 clients.forEach(([name,paese,nazionalita,citta],i)=>{const row=add('CLIENTE',name),agent=add('AGENTE',data.contacts[i%2].name);Object.assign(row,{agent_id:agent.id,details:{referente:`Referente ${i+1} DEMO`,paese,nazionalita,citta,email:`cliente${i+1}@example.invalid`,telefono:'0000000000',indirizzo:`Via Dimostrativa ${i+1}`,note:'Anagrafica inventata per presentazione'},instructions:[{id:id(),type:'BICI COMPLETA',note:i%2?'Inviare foto della bici prima della spedizione.':'Controllare assetto e pressione pneumatici prima del collaudo.'}]});data.client_agents.push({client_id:row.id,name,agent_id:agent.id,agent:agent.label});});
 const stages=['VL) TELAI IN SEDE','VL) MONTAGGIO','VL) IMBALLAGGIO','VL) CONCLUSO'];
 const states=['ATT','IN M','IN IM','MON','SPE','IMB','ANN'];
 const kinds=['BICI COMPLETA','BICI COMPLETA','KIT TELAIO','SOLO TELAIO','GARANZIA'];
 const components={GRUPPO:['Gruppo dimostrativo','Gruppo elettronico DEMO','Gruppo gravel DEMO'],RUOTE:['Ruote dimostrative','Ruote carbonio 45 DEMO','Ruote gravel DEMO'],SELLA:['Sella endurance DEMO','Sella racing DEMO'],MANUBRIO:['Cockpit integrato DEMO'],COPERTURE:['Pneumatici 28 DEMO','Pneumatici gravel 40 DEMO'],PEDALI:['Pedali dimostrativi'], 'MOVIMENTO CENTRALE':['STANDARD','CERAMIC DEMO']};
 for(const [key,values]of Object.entries(components))for(const value of values)add(key,value);
 const template=structuredClone(data.orders[0]);
 for(let i=18;i<48;i++)data.orders.push({...structuredClone(template),id:id(),fields:{...template.fields,ORDINE:String(9001+i)},version:1});
 data.orders.forEach((o,i)=>{
  Object.assign(o.fields,{TELAIO:'DEMO-'+(1200+i),MODELLO:['LEMMA','IDRO','BRENTA'][i%3],AGENTE:data.contacts[i%2].name,DATA:date(i%12+1,i%25+1),DELIVERY:date(i%12+1,Math.min(28,i%25+4)),CLIENTE:clients[i%clients.length][0],TIPO:kinds[i%kinds.length],S:states[i%states.length],'STATO TELAIO':stages[i%stages.length],'BICI VENDUTA':['SI','NO','BICI TEST','BICI EXPO','GARANZIA'][i%5],'IMPORTO TOTALE ORDINE':String(2400+(i%15)*350),COLORE:['Blu notte DEMO','Rosso corsa DEMO','Carbonio naturale DEMO'][i%3],'STATO KRETA':i%4===3?'SPEDITO-CONCLUSO':'IN LAVORAZIONE',STATO:i%4===3?'SCATOLA CREATA':'DA PREPARARE'});
  for(const [key,values]of Object.entries(components))o.fields[key]=values[i%values.length];
  o.fields['NOTE RUOTE']=i%3===0?'Canale interno 23 mm · tubeless':'';
  if(i%4===1&&['BICI COMPLETA','GARANZIA'].includes(o.fields.TIPO))o.fields['OPERATORE MONTAGGIO']=data.order_operators[0].id;
  if(i%4===2)o.fields['OPERATORE IMBALLAGGIO']=data.order_operators[1].id;
  if(i%7===0)o.fields['ATTENZIONE - NOTA SINTETICA']='Confermare delivery con il cliente';
  if(i%4===3)o.fields.X='X';
  if(i>=18&&i%8===0){const report={id:id(),status:i%16===8?'open':'closed',version:1,body:'Verificare la finitura prima della consegna. Esempio DEMO.',phase:'Montaggio',created_at:stamp,events:[]};o.nonconformities=[report];}
  o.virtual_lab={read_id:id(),frame:o.fields.TELAIO,order_version:1,status:'ok',stage:['Secondo Fondo','Montaggio','Spedizione'][i%3],remote_order:o.fields.ORDINE,remote_id:'demo-'+o.id,checked_at:stamp,attempted_at:stamp};
 });
 for(const field of ['TIPO','S','STATO TELAIO','STATO KRETA','STATO','COLORE'])for(const o of data.orders)add(field,o.fields[field]);
 for(const [i,index]of [1,2,4,5,8,9,12,13].entries()){
  const o=data.orders[index],key=i%2?'GRUPPO':'RUOTE',arrived=i>5;
  data.materials.push({id:id(),order_id:o.id,component_key:key,material_key:key,description:o.fields[key],material_detail:o.fields[key],quantity:1,revision:1,notified_revision:0,material_status:arrived?'arrived':'missing',complete:arrived,received_at:arrived?stamp:null,created_at:stamp});
 }
 data.todos.forEach((t,i)=>{t.due_date=date(new Date().getMonth()+1,Math.min(28,new Date().getDate()+i));t.actions=i===0?[{id:id(),text:'Disponibilità richiesta al fornitore DEMO',occurred_at:stamp,created_at:stamp,author_email:data.profile.email,author_name:'Utente Dimostrativo'}]:[];});
 data.todos.push({id:id(),order_id:data.orders[8].id,title:'Verifica imballaggio completata',details:'Esempio attività conclusa',owner_email:data.profile.email,created_by:data.profile.email,completed_at:stamp,version:1,created_at:stamp,updated_at:stamp});
 data.mails.push(...[0,1,2].map((n)=>({id:id(),order_id:data.orders[n].id,kind:n===1?'materiale':'agente',status:n===2?'sent':'draft',draft:{to:'cliente1@example.invalid',cc:'',bcc:data.profile.email,subject:`DEMO · Ordine #${data.orders[n].fields.ORDINE}`,body:'Confermare i dettagli prima di procedere. Comunicazione dimostrativa.'},created_at:stamp,...(n===2?{sent_at:stamp,provider_data:{provider:'demo'}}:{})})));
 data.direct_messages=[{id:id(),title:'Presentazione della nuova collezione DEMO',body:'Le schede dimostrative sono pronte per la revisione.',author_email:'luca@example.invalid',audience:[data.profile.email],created_at:stamp}];
 data.order_views=[{id:id(),owner_id:data.profile.email,name:'Presentazione · ordini da seguire',favorite:true,is_default:false,version:1,config:{orderIds:data.orders.slice(0,8).map(o=>o.id)},created_at:stamp,updated_at:stamp}];
 data.order_history=data.orders.map(o=>({id:id(),order_id:o.id,event:'Ordine DEMO creato',actor_email:data.profile.email,created_at:stamp,details:{before:{},after:{ORDINE:o.fields.ORDINE,S:o.fields.S}}}));
 const path='demo/specifiche-9001.txt',content='OFFICINE MATTIO · DEMO\nScheda illustrativa inventata, senza dati operativi.\nOrdine 9001 · verificare assetto e consegna.';
 files.set(path,new Blob([content],{type:'text/plain'}));
 data.documents.push({id:id(),order_id:data.orders[0].id,title:'Specifiche dimostrative',name:'specifiche-9001.txt',storage_path:path,mime_type:'text/plain',size:new Blob([content]).size,version:1,created_at:stamp});
 data.automation_rules=[{id:id(),name:'DEMO · Promemoria conferma delivery',enabled:false,version:1,event:'order_saved',conditions:[{field:'DELIVERY',op:'filled',phase:'after'}],actions:[{type:'todo',title:'Confermare delivery con il cliente'}],config:{},created_at:stamp}];
 const types=DEFAULT_PROBLEM_TYPES.map(label=>({id:id(),label,active:true,version:1,updated_at:stamp}));
 const bikes=clients.slice(0,3).map(([name],i)=>({id:id(),client_id:add('CLIENTE',name).id,version:1,updated_at:stamp,data:{brand:'Officine Mattio DEMO',model:['LEMMA','IDRO','BRENTA'][i],serial:'OFF-DEMO-'+(i+1),group:'Gruppo dimostrativo',notes:'Bici inventata per assistenza'}}));
 const jobs=bikes.map((b,i)=>{const problem={id:id(),type_id:types[i].id,type_label:types[i].label,title:['Tagliando stagionale DEMO','Regolazione cambio DEMO','Controllo freni DEMO'][i],notes:'Richiesta raccolta in accettazione',status:i===2?'Risolto':'In lavorazione',resolution:i===2?'Controllo e collaudo completati':'',lines:[{id:id(),kind:'Manodopera',description:'Diagnosi e regolazione DEMO',minutes:60,quantity:1,unit_cents:5000,vat:22,discount:0,coverage:'A pagamento'}]};const d={request:problem.title,status:['In lavorazione','Attesa ricambi','Pronta al ritiro'][i],authorization:'Autorizzazione dimostrativa del cliente',mechanic:'Marco DEMO',tested_by:i===2?'Anna DEMO':'',test_notes:i===2?'Collaudo dimostrativo superato':'',safety_checked:i===2,problems:[problem],lines:problem.lines.map(l=>({...l,problem_id:problem.id})),actions:[],payments:[],bike_at_intake:structuredClone(b.data)};d.totals=jobTotals(d);return{id:id(),number:i+1,bike_id:b.id,client_id:b.client_id,version:1,created_at:stamp,updated_at:stamp,data:d};});
 data.workshop={types,bikes,jobs,history:jobs.map(j=>({job_id:j.id,event:'Accettazione DEMO',snapshot:structuredClone(j),actor_email:data.profile.email,created_at:stamp})),documents:[],receipts:{}};
 data.client_instructions=Object.fromEntries(data.catalogs.values.filter(v=>v.field==='CLIENTE'&&v.instructions?.length).map(v=>[v.label.toUpperCase(),structuredClone(v.instructions)]));
 data.catalogs.fields=[...new Set(data.catalogs.values.map(v=>v.field))].map(key=>({key,label:key}));
}
