/** Responsabilità del modulo: Supporto applicativo: demo.
 * API principali: demoActive, startDemo, stopDemo, demoRpc, demoApi, demoStorage.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {automationTransitionMatches} from './automation-conditions.js';
import {labOrderSearchNumber} from './virtual-lab-order-match.js';
import {DEFAULT_LAB_MAPPING,labComparison} from './virtual-lab-read-model.js';
import {importedEmailText} from './email-import-parser.js';
import {changedMissingComponents} from './component-shortage-change.js';
import {cancelledFields} from './cancellation-notes.js';
import {builtinAutomationAllowed} from './automation-conditions.js';
import {normalizeFrameNumber} from './frame-number.js';
import {removalProjection} from './extra-components.js';
import {componentAlreadyProcured,procuredField} from './component-procured.js';
import {withOperationalNotes} from './order-save-notes.js';
import {MATERIAL_ORDERS_EMAIL,materialChangeDraft,materialReplacementDraft} from './material-update.js';
import {withRequiredBcc} from './mail-recipients.js';
import {directMessagesDemo} from './direct-messages-demo.js';
import {taskCommunicationsDemo} from './todo-communications-demo.js';
import {workshopDemo} from './workshop-demo.js';
import {orderInLoadWindow,orderDateIso}from './order-load-model.js';
import {TODO_ACTION_LIMIT} from './todo-actions.js';
import {catalogModelPending,catalogModelChoiceEligible} from './catalog-model-choice.js';
import {orderNotes,noteSummaryText,noteSummaryManual,withSummaryManual} from './order-notes.js';
import {WORK_COMPLETION_FIELDS,operatorPhase,activeOperatorPhase,orderOperatorName,orderNeedsWorkReview,orderWorkStatusLocked} from './order-operators.js';
import {operationalCode} from './operational-status.js';
import {orderNumberKey} from './order-numbers.js';
import {ownsTodo} from './personal-todos.js';
import {ROLE_NAMES,roleAllows,rolePermissionDefaults} from './role-policy.js';
// This adapter owns only invented in-memory data. It never uses the database or external APIs.
let active=false,data;const todoReadReceipts=new Map();const editLeases=new Map(),demoFiles=new Map(),messages=new Map(),bulkPreviews=new Map(),labPreviews=new Map(),frameSwaps=new Map();
export const demoActive=()=>active;
export function startDemo(populate=()=>{}){active=true;todoReadReceipts.clear();editLeases.clear();demoFiles.clear();messages.clear();bulkPreviews.clear();labPreviews.clear();frameSwaps.clear();data=seed();populate(data,demoFiles);data.virtual_lab_mapping={version:1,values:{...DEFAULT_LAB_MAPPING}};data.access.push({email:data.profile.email,role:'god',enabled:true,first_name:'Amministrazione',last_name:'DEMO'},{email:'luca@example.invalid',role:'agenti',enabled:true,first_name:'Luca',last_name:'DEMO'});data.settings.role_permissions||={};data.settings.role_permissions.agenti={...data.settings.role_permissions.agenti,'view:agent-requests':true};data.catalogs.history=[];for(const v of data.catalogs.values)Object.assign(v,{variants:0,uses:data.orders.filter(o=>o.fields[v.field]===v.label).length,version:1,model_to_choose:false});for(const o of data.orders)o.fields=datedFields(o.fields);const order=data.orders[0],thread={id:crypto.randomUUID(),order_id:order.id,order_number:order.fields.ORDINE,client:order.fields.CLIENTE,agent_name:order.fields.AGENTE,title:'Conferma taglia prima del montaggio',status:'unread',urgent:true,author_email:'luca@example.invalid',author_role:'agenti',last_author_role:'agenti',last_author_email:'luca@example.invalid',last_audience:['@office'],version:1,message_count:1,unread_count:1,created_at:now(),updated_at:now(),last_message_preview:'Il cliente conferma la taglia M. Possiamo procedere?'};data.agent_threads.push(thread);messages.set(thread.id,[{id:crypto.randomUUID(),thread_id:thread.id,body:thread.last_message_preview,author_email:'luca@example.invalid',author_role:'agenti',created_at:now(),audience:['@office']}]);return structuredClone(data);}
export function stopDemo(){active=false;data=null;}
const now=()=>new Date().toISOString();
function datedFields(f){if(!String(f.NOTE||'').trim())return f;const entries=orderNotes(f),at=now();return {...f,NOTE:'','ANNOTAZIONI ORDINE':JSON.stringify([...entries,{id:crypto.randomUUID(),text:f.NOTE,highlight:false,created_at:at,updated_at:at,source:'legacy_note'}])};}
function seed(){
 const values=[],add=(field,label)=>{if(label&&!values.some(v=>v.field===field&&v.label===label))values.push({id:crypto.randomUUID(),field,label,normalized:label.toUpperCase(),status:'approved',system_key:label,canonical_id:null});};
 const orders=Array.from({length:18},(_,i)=>{const fields={ORDINE:String(9001+i),DATA:'2026-10-'+String(i+1).padStart(2,'0'),CLIENTE:['Cicli Aurora DEMO','Sport delle Valli DEMO','Velo Nord DEMO'][i%3],AGENTE:['Luca Rossi DEMO','Sara Bianchi DEMO'][i%2],TIPO:['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'][i%3],MODELLO:['LEMMA','IDRO','BRENTA'][i%3],TELAIO:'DEMO-'+(1200+i),TG:['S','M','L'][i%3],S:['ATT','IN M','IN IM','MON','SPE','IMB'][i%6],'STATO TELAIO':['VL) TELAI IN SEDE','VL) MONTAGGIO','VL) CONCLUSO'][i%3],'IMPORTO TOTALE ORDINE':String(3900+i*150),'BICI VENDUTA':i%4?'SI':'NO',GRUPPO:'Gruppo dimostrativo',RUOTE:'Ruote dimostrative',OC:'DEMO-'+(100+i),DELIVERY:i%3?'2026-11-'+String(i+1).padStart(2,'0'):'','ETICHETTA PRIORITA':i===0?'GIÀ PAGATO':i===3?'URGENTISSIMO':'',NOTE:'Dati inventati per dimostrazione.','STATO KRETA':'DA PREPARARE'};for(const [k,v]of Object.entries(fields))if(['CLIENTE','AGENTE','TIPO','MODELLO','TG','S','STATO TELAIO','GRUPPO','RUOTE','STATO KRETA'].includes(k))add(k,v);return{id:crypto.randomUUID(),fields,version:1,dirty:false,updated_at:now(),last_modified_at:now(),material_legacy:[],component_substitutions:{},component_questions:{},group_present:{},excluded_sections:[]};});
 for(const stage of new Set(Object.values(DEFAULT_LAB_MAPPING).filter(Boolean)))add('STATO TELAIO',stage);
 add('TIPO ACCESSORIO','PEDALI');add('CAGE','Portaborraccia dimostrativo');add('MOVIMENTO CENTRALE','STANDARD');add('MOVIMENTO CENTRALE','CERAMIC DEMO');add('GARMIN MOUNT','Supporto dimostrativo');add('PEDALI','Pedali dimostrativi');
 const todos=orders.slice(0,4).map((o,i)=>({id:crypto.randomUUID(),order_id:o.id,title:['Verifica disponibilità ruote','Conferma delivery','Prepara documenti','Contatta cliente'][i],details:'Attività dimostrativa',owner_email:'demo@officinemattio.example',urgent:i===0,created_by:i<2?'collega@example.invalid':'demo@officinemattio.example',completed_at:null,deleted_at:null,version:1,created_at:now(),updated_at:now()}));
 add('STATO','IN PREPARAZIONE');add('STATO KRETA','SPEDITO-CONCLUSO');add('STATO KRETA','IN LAVORAZIONE');
 add('TIPO','GARANZIA');
 return{order_operators:[{id:crypto.randomUUID(),name:'Marco Montaggio DEMO',enabled:true},{id:crypto.randomUUID(),name:'Anna Imballaggio DEMO',enabled:true}],profile:{email:'demo@officinemattio.example',role:'god',read_only:false,demo:true},orders,todos,catalogs:{fields:[...new Set(values.map(v=>v.field))].map(key=>({key,label:key})),values,ordering:{}},materials:[],documents:[],tasks:[],contacts:[{name:'Luca Rossi DEMO',email:'luca@example.invalid',phone:'0000000000'},{name:'Sara Bianchi DEMO',email:'sara@example.invalid',phone:'0000000000'}],access:[{email:'demo@officinemattio.example',role:'god',enabled:true,presenze_enabled:true,agent:'',first_name:'Utente',last_name:'Dimostrativo',birth_date:'1990-05-12',phone:'0000000000'}],settings:{role_permissions:Object.fromEntries(ROLE_NAMES.filter(r=>r!=='god').map(role=>[role,rolePermissionDefaults(role,['spedizione','magazzino'].includes(role)?{'field:STATO KRETA':true}:{})])),mail:{}},automation_settings:{},automation_rules:[],automation_runs:[],agent_threads:[],mails:[],sync:[],order_views:[],client_agents:[]};
}
const clone=value=>structuredClone(value);
function orderState(id){const order=data.orders.find(o=>o.id===id);return{order:clone(order),materials:data.materials.filter(x=>x.order_id===id),todos:data.todos.filter(x=>x.order_id===id),documents:data.documents.filter(x=>x.order_id===id),tasks:[],catalogs:data.catalogs};}
export async function demoRpc(action,p={},profile=null){
 if(!active)throw Error('DEMO non attiva');
 const actor=profile||data.profile;
 if(action.startsWith('work_queue_')){const{demoWorkQueue}=await import('./work-queue-demo.js');return demoWorkQueue(action,p,data,actor);}
 if(p._work_queue&&['save_order','create_order'].includes(action)){const{demoQueueSave}=await import('./work-queue-demo.js');return demoQueueSave(action,p,data,actor,demoRpc);}
 if(action==='nonconformity_list'){const o=data.orders.find(o=>o.id===p.id);return clone((o?.nonconformities||[]).map(n=>({...n,can_reply:actor.role==='agenti'||!actor.read_only&&actor.role==='god',can_manage:!actor.read_only&&['god','officina','imballaggio'].includes(actor.role)})));}
 if(action==='nonconformity_update'){
  const o=data.orders.find(o=>o.id===p.id),n=o?.nonconformities?.find(n=>n.id===p.report_id);
  if(!n||n.version!==p.version)throw Error('Segnalazione aggiornata: aggiorna prima di continuare');
  if(p.kind==='reply'){if(n.status==='closed'||!['god','agenti'].includes(actor.role)||!p.body?.trim())throw Error('Risposta non autorizzata');}
  else if(!['open','closed'].includes(p.kind)||actor.read_only||!['god','officina','imballaggio'].includes(actor.role))throw Error('Gestione non autorizzata');
  if(p.kind!=='reply'&&p.kind===n.status)throw Error('Stato già aggiornato');
  if(p.kind==='closed'&&orderNotes(o.fields).length>=200)throw Error('Massimo 200 note per ordine.');
  const previous_version=o.version,stamp=now();
  n.events.push({id:crypto.randomUUID(),kind:p.kind,body:p.body,author_name:'DEMO',created_at:stamp});if(p.kind!=='reply')n.status=p.kind;n.version++;
  const result={id:o.id,report_id:n.id,version:n.version};
  if(p.kind==='closed'){const note={id:crypto.randomUUID(),text:'NON CONFORMITÀ CHIUSA · '+n.phase.toUpperCase()+'\n'+n.body,highlight:false,show_in_summary:false,created_at:stamp,updated_at:stamp,created_by:actor.id||actor.email,created_name:'DEMO',created_email:actor.email,...(['officina','imballaggio'].includes(actor.role)?{work_phase:actor.role==='officina'?'montaggio':'imballaggio'}:{})};
   o.fields['ANNOTAZIONI ORDINE']=JSON.stringify([...orderNotes(o.fields),note]);o.version++;o.updated_at=stamp;
   result.summary_orders=[{id:o.id,previous_version,appended_note_id:note.id,order_state:orderState(o.id)}];
  }return result;
 }

 if(action.startsWith('todo_')||action==='order_work_todo_list'){
  if(!roleAllows(actor,'view:todos'))throw Error('Sezione attività non abilitata');
  if(p.id){const todo=data.todos.find(t=>t.id===p.id);if(todo&&!ownsTodo(todo,actor))throw Error('Attività non disponibile');}
 }

 if(action.startsWith('direct_'))return directMessagesDemo(action,p,data,profile,messages);
 if(action==='mail_recipient_context'){const o=data.orders.find(o=>o.id===p.id),c=data.contacts.find(c=>c.name===o?.fields.AGENTE);return {agent_email:c?.email||''};}
 if(action==='order_frame_duplicates_list'){const source=data.orders.find(o=>o.id===p.id),key=String(source?.fields.TELAIO||'').trim().toUpperCase();return key?data.orders.filter(o=>o.id!==p.id&&String(o.fields.TELAIO||'').trim().toUpperCase()===key).map(o=>({id:o.id,number:o.fields.ORDINE,client:o.fields.CLIENTE,agent:o.fields.AGENTE,date:o.fields.DATA,model:o.fields.MODELLO,size:o.fields.TG,kind:o.fields.TIPO,status:o.fields.S,frame:o.fields.TELAIO})):[];}
 if(action.startsWith('task_comm_')||action.startsWith('task_mail_'))return taskCommunicationsDemo(action,p,data,demoRpc);
 if(action==='daily_backup_log'){if(data.profile.role!=='god'||data.profile.read_only||data.profile.permissions?.['view:settings']===false)throw Error('Log backup riservato a GOD');return {configured:true,alert:true,last_completed:null,entries:[{id:1,created_at:new Date().toISOString(),status:'failed',message:'Esempio DEMO: backup interrotto per timeout.'}]};}
 if(!active)throw Error('DEMO non attiva');
 if(action.startsWith('workshop_'))return workshopDemo(action,p,data);
 if(action==='order_row_preference_get')return clone(data.order_row_preference||{types:[],version:0});
 if(action==='order_row_preference_save'){const old=data.order_row_preference||{types:[],version:0};if(p.version!==old.version)throw Error('Preferenza aggiornata altrove: riapri la gestione compressione');data.order_row_preference={types:[...new Set(p.types)].sort(),version:old.version+1};return clone(data.order_row_preference);}
 if(action==='order_load_preference_save'){const old=data.order_load_preference||{enabled:false,from:null,version:0};if(p.version!==old.version)throw Error('Preferenza aggiornata altrove: riapri il periodo');data.order_load_preference={enabled:p.enabled,from:p.from,version:old.version+1};return clone(data.order_load_preference);}
 if(action==='material_arrival_prepare'){
  if((profile||data.profile).role!=='god'||(profile||data.profile).read_only)throw Error('Preparazione email riservata a GOD');
  const order=data.orders.find(o=>o.id===p.id),materials=p.materials.map(id=>data.materials.find(m=>m.id===id&&m.order_id===p.id&&m.material_status==='arrived'));
  if(order?.version!==p.version||materials.some(m=>!m))throw Error('Materiali cambiati: aggiorna l’ordine prima di preparare la mail');
  const arrivals=materials.map(m=>({id:m.id,revision:m.revision,received_at:m.received_at})).sort((a,b)=>a.id.localeCompare(b.id));
  const existing=data.mails.find(m=>m.order_id===order.id&&m.status==='draft'&&JSON.stringify(m.draft.material_update?.arrivals)===JSON.stringify(arrivals));
  if(existing)return {id:existing.id};
  const lines=materials.map(m=>{
   const receipt=m.receipt_history?.at(-1);
   return '• '+(receipt?.created_at===m.received_at&&receipt?receipt.request_description+'\n  Materiale registrato: '+m.description:m.description);
  }).join('\n');
  const body='Aggiornamento materiale mancante per l’ordine #'+order.fields.ORDINE+'.\n\nPer questo ordine non serve più procurare il seguente materiale:\n\n'+lines;
  const id=crypto.randomUUID();
  for(const mail of data.mails){
   if(mail.order_id===order.id&&mail.status==='draft'&&p.materials.includes(mail.draft.material_update?.material_id))mail.status='failed';
  }
  const draft=withRequiredBcc({to:MATERIAL_ORDERS_EMAIL,senderName:'Officine Mattio',subject:'Aggiornamento materiale mancante - #'+order.fields.ORDINE,body,communication_message:body,material_update:{arrivals}});
  data.mails.unshift({id,order_id:order.id,kind:'materiale_aggiornamento',draft,status:'draft',created_at:now()});
  return {id};
 }
 if(action==='material_update_context'){const mail=data.mails.find(m=>m.id===p.id);if(!mail?.draft.material_update||mail.status!=='draft')throw Error('Bozza aggiornamento non disponibile');return clone(mail);}
 if(action==='bootstrap'){data.client_instructions=Object.fromEntries(data.catalogs.values.filter(v=>v.field==='CLIENTE'&&v.instructions?.length).map(v=>[v.label.trim().toUpperCase(),clone(v.instructions)]));const result=clone(data);result.profile=clone(actor);result.todos=result.todos.filter(t=>ownsTodo(t,actor));result.order_views=roleAllows(actor,'view:orders')?result.order_views.filter(v=>v.owner_id===actor.email):[];if(p.use_order_load_default)p={...p,orders_from:data.order_load_preference?.enabled?data.order_load_preference.from:null};result.order_load_preference||={enabled:false,from:null,version:0};if(Object.hasOwn(p,'orders_from')){result.orders=result.orders.filter(o=>Array.isArray(p.order_ids)?p.order_ids.includes(o.id):orderInLoadWindow(o,p.orders_from));result.order_loading={from:p.orders_from,total:data.orders.length,years:[...new Set(data.orders.map(o=>orderDateIso(o.fields.DATA)?.slice(0,4)).filter(Boolean).map(Number))],undated:data.orders.filter(o=>!orderDateIso(o.fields.DATA)).length};}const visible=new Set(result.orders.map(o=>o.id));for(const key of ['materials','documents'])result[key]=result[key].filter(row=>visible.has(row.order_id));if(result.profile.role!=='god')result.profile.permissions=rolePermissionDefaults(result.profile.role,{...result.settings.role_permissions?.[result.profile.role],...actor.permissions});return result;}
 if(action==='todo_unread_list'){
  const email=(profile||data.profile).email,seen=todoReadReceipts.get(email);
  return clone(data.todos.filter(todo=>!todo.deleted_at&&!todo.completed_at&&todo.created_by!==email&&ownsTodo(todo,actor)&&!seen?.has(todo.id)));
 }
 if(action==='todo_seen'){
  const email=(profile||data.profile).email,seen=todoReadReceipts.get(email)||new Set();
  seen.add(p.id);
  todoReadReceipts.set(email,seen);
  return {id:p.id,opened:true};
 }
 if(action==='order_work_todo_list')return clone(data.todos.filter(todo=>ownsTodo(todo,actor)));
 if(action==='order_operator_complete'){
  const actor=profile||data.profile,order=data.orders.find(row=>row.id===p.id);
  const work=order&&activeOperatorPhase(actor.role,order.fields);
  const admin=actor.role==='god',own=data.order_operators[actor.role==='officina'?0:1];
  if(actor.read_only||!work||(!admin&&(order.fields[work.field]!==own.id||actor.permissions?.['field:'+work.field]!==true)))throw Error('Salva il tuo nome prima di completare il lavoro.');
  if(!order.fields[work.marker]){
   if(p.version!==order.version)throw Error('Ordine modificato: ricarica prima di salvare');
   const at=now(),mounting=work.field==='OPERATORE MONTAGGIO',checkup=work.status==='CHECK-UP COMPLETO';
   let details=(checkup?'Checkup':mounting?'Montaggio':'Imballaggio')+(admin?': completamento registrato da ':' completato da ')+(admin?actor.email:orderOperatorName(data.order_operators,own.id))+'.';
   if(admin&&mounting){
    const operator=data.order_operators.find(person=>person.id===order.fields[work.field]);
    details+=operator?' Montaggio eseguito da '+operator.name+'.':' Operatore di montaggio non assegnato.';
   }
   order.fields[work.marker]=at;
   if(checkup){order.fields['OPERATORE ULTIMO CHECKUP']=order.fields[work.field];order.fields['DATA ULTIMO CHECKUP']=at;}
   order.fields['ANNOTAZIONI ORDINE']=JSON.stringify([...orderNotes(order.fields),{id:crypto.randomUUID(),text:details,created_at:at,updated_at:at,highlight:false}]);
   order.version++;
   order.updated_at=order.last_modified_at=at;
   data.todos.unshift({id:crypto.randomUUID(),order_id:order.id,title:checkup?'VERIFICA CHECKUP':mounting?'VERIFICA MONTAGGIO':'VERIFICA IMBALLAGGIO',details,owner_email:data.profile.email,assigned_to:data.profile.email,created_by:actor.email,version:1,created_at:at,updated_at:at});
  }
  return {ok:true,id:p.id,order_state:orderState(p.id)};
 }
 if(action==='order_snapshot')return{id:p.id,order_state:orderState(p.id)};
 if(action.startsWith('order_edit_')){const o=data.orders.find(o=>o.id===p.id);if(!o)throw Error('Ordine non disponibile');let lease=editLeases.get(p.id);if(lease&&lease.expiry<Date.now()){editLeases.delete(p.id);lease=null;}if(action==='order_edit_release'){if(lease?.token===p.token)editLeases.delete(p.id);return{state:'released'};}if(action==='order_edit_acquire'&&(!lease||lease.token===p.token)||action==='order_edit_renew'&&lease?.token===p.token){lease={token:p.token,expiry:Date.now()+120000};editLeases.set(p.id,lease);}return{state:lease?(lease.token===p.token?'owned':'locked'):'available',owner_name:'Utente DEMO',version:o.version,expires_at:new Date(lease?.expiry||Date.now()).toISOString(),...(action==='order_edit_acquire'?{id:p.id,order_state:orderState(p.id)}:{})};}
 if(action==='profile')return clone({...data.profile,permissions:rolePermissionDefaults(data.profile.role,data.settings.role_permissions?.[data.profile.role])});
 if(action==='daily_activity_list'){
  const currentDay=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'}),o=data.orders[0];
  if(p.email&&p.email!==data.profile.email)throw Error('Riepilogo disponibile solo per il proprio utente');
  const items=p.date!==currentDay||p.before?[]:[{id:'2',created_at:now(),event:'Ordine aggiornato (DEMO)',kind:'change',service:'gestionale',order_id:o.id,order_number:o.fields.ORDINE,order_label:[o.fields.CLIENTE,o.fields.MODELLO].filter(Boolean).join(' · '),changes:[{field:'NOTE',before:'Nota precedente DEMO',after:'Nota aggiornata DEMO'}],context:{}},{id:'1',created_at:now(),event:'Accesso al gestionale (DEMO)',kind:'access',service:'gestionale',changes:[],context:{}}];
  return{date:p.date,email:data.profile.email,timezone:'Europe/Rome',through:p.through||'2',next:null,items};
 }
 if(action==='user_activity_list'){if(data.profile.role!=='god'||data.profile.read_only)throw Error('Attività utenti riservata a GOD');const o=data.orders[0];const result={items:p.before?[]:[{id:'5',created_at:now(),event:'Presenze · Giornata modificata (DEMO)',service:'presenze',kind:'change',work_date:'2026-10-30',changes:[{field:'Ore lavorate',before:'8:00',after:'6:00'},{field:'Permessi',before:'0:00',after:'2:00'}]},{id:'4',created_at:now(),event:'Presenze · Richiesta esportazione Numbers (DEMO)',service:'presenze',kind:'export',month:'2026-10',changes:[]},{id:'3',created_at:now(),event:'Accesso a Presenze (DEMO)',service:'presenze',kind:'access',changes:[]},{id:'2',created_at:now(),event:'Ordine aggiornato (DEMO)',kind:'change',order_id:o.id,order_number:o.fields.ORDINE,changes:[{field:'NOTE',before:'Nota precedente DEMO',after:'Nota aggiornata DEMO'}]},{id:'1',created_at:now(),event:'Accesso al gestionale (DEMO)',kind:'access',changes:[]}],next:null};result.items=result.items.filter(r=>(!p.service||(r.service||'gestionale')===p.service)&&(!p.kind||r.kind===p.kind));return result;}
 if(action==='catalog_data')return clone(data.catalogs);
 if(action==='order_email_import'){
  if(actor.role!=='god'||actor.read_only)throw Error('Importazione email riservata a GOD');
  const fingerprint=JSON.stringify({metadata:p.metadata,body:p.body}),prior=(data.email_imports||[]).find(row=>row.order_id===p.order_id&&row.fingerprint===fingerprint);
  if(prior)return{...prior,duplicate:true,threads:clone(data.agent_threads)};
  const id=crypto.randomUUID(),result=await demoRpc('agent_thread_internal',{id,thread_id:p.id,order_id:p.order_id,title:('Email ricevuta · '+p.metadata.subject).slice(0,180),body:importedEmailText({...p.metadata,body:p.body}),audience:p.audience},actor);
  const thread=data.agent_threads.find(t=>t.id===p.id);thread.channel='email';thread.email_count=1;thread.imported_email=p.metadata;messages.get(p.id).find(m=>m.id===id).channel='email';
  const saved={fingerprint,order_id:p.order_id,thread_id:p.id,message_id:id};(data.email_imports||=[]).push(saved);return{...saved,duplicate:false,threads:clone(data.agent_threads)};
 }
 if(action==='agent_thread_list')return clone(data.agent_threads);
 if(action==='component_question_conversations')return [];
 if(action==='history')return clone((data.order_history||[]).filter(row=>row.order_id===p.id).reverse());
 if(action==='agent_thread_get'){const thread=data.agent_threads.find(t=>t.id===p.thread_id);if(!thread)throw Error('Conversazione non presente');return {thread:clone(thread),messages:clone(messages.get(thread.id)||[])};}
 if(action==='agent_thread_seen'){const thread=data.agent_threads.find(t=>t.id===p.thread_id);if(thread){thread.unread_count=0;thread.is_unread=false;}return {ok:true};}
 if(['agent_thread_create','agent_thread_internal','agent_thread_message','agent_thread_state'].includes(action)){let thread=data.agent_threads.find(t=>t.id===p.thread_id);if(!thread){const o=data.orders.find(o=>o.id===p.order_id);thread={id:p.thread_id||crypto.randomUUID(),order_id:p.order_id,order_number:o?.fields.ORDINE,client:o?.fields.CLIENTE,agent_name:o?.fields.AGENTE,title:p.title||'Conversazione DEMO',status:'managing',urgent:!!p.urgent,author_email:data.profile.email,author_role:'god',version:0,message_count:0,unread_count:0,created_at:now()};data.agent_threads.unshift(thread);}if(p.information_request===true)thread.information_request=true;thread.version++;thread.updated_at=now();if(p.status)thread.status=p.status;if(p.body){const list=messages.get(thread.id)||[],message={id:p.id||crypto.randomUUID(),thread_id:thread.id,body:p.body,author_email:actor.email,author_role:actor.role,created_at:now(),audience:p.audience||['@office']};list.push(message);messages.set(thread.id,list);thread.message_count=list.length;thread.last_message_preview=p.body;thread.last_author_email=message.author_email;thread.last_audience=message.audience;return {thread:clone(thread),messages:clone(list),thread_id:thread.id,message_id:message.id};}return {thread:clone(thread),messages:clone(messages.get(thread.id)||[])};}
 if(action==='order_number_check')return{latest:String(Math.max(...data.orders.map(o=>Number(o.fields.ORDINE)||0))),candidate:p.number||p.order,duplicate:data.orders.some(o=>orderNumberKey(o.fields.ORDINE)===orderNumberKey(p.number||p.order)),warning:false};
 if(action==='save_order'||action==='create_order'){
 let o=data.orders.find(o=>o.id===p.id);const lease=editLeases.get(p.id);if(action==='save_order'&&lease&&lease.expiry>Date.now()&&p._edit_token&&lease.token!==p._edit_token)throw Object.assign(Error('Ordine in modifica da Utente DEMO'),{code:'55P03'});if(action==='create_order'){if(!orderNumberKey(p.fields?.ORDINE))throw Error('Numero ordine obbligatorio.');if(data.orders.some(row=>orderNumberKey(row.fields.ORDINE)===orderNumberKey(p.fields.ORDINE)))throw Error('Numero ordine già presente.');o={id:crypto.randomUUID(),fields:{},version:0,group_present:{},excluded_sections:[],component_questions:{},component_substitutions:{},material_legacy:[]};data.orders.unshift(o);}if(!o)throw Error('Ordine non presente');if(p.version!==undefined&&p.version!==o.version)throw Error('Ordine modificato: ricarica');if(Object.hasOwn(p.fields||{},'TELAIO'))p={...p,fields:{...p.fields,TELAIO:normalizeFrameNumber(p.fields.TELAIO)}};const beforeMaterials=data.materials.filter(m=>m.order_id===o.id&&!m.archived&&!m.cancelled).map(m=>({...m}));const beforeFields={...o.fields};const savedPatch=action==='save_order'?withOperationalNotes(beforeFields,p.fields||{},data.materials.filter(m=>m.order_id===o.id),p.material_changes||{},p.component_change_notes!==false):p.fields;let fields=removalProjection({...o.fields,...savedPatch});
 if(fields['ANNOTAZIONI ORDINE']!==beforeFields['ANNOTAZIONI ORDINE']){
  const phase=({officina:'montaggio',imballaggio:'imballaggio'})[actor.role],prior=orderNotes(beforeFields),entries=orderNotes(fields);
  if(phase&&prior.some(n=>(n.created_email!==actor.email||n.work_phase!==phase)&&!entries.some(e=>Object.keys({...e,...n}).every(key=>e[key]===n[key]))))throw Error('Puoi modificare soltanto le tue note di lavorazione');
  fields['ANNOTAZIONI ORDINE']=JSON.stringify(entries.map(n=>{const previous=prior.find(e=>e.id===n.id);if(n.todo_id){const todo=data.todos.find(t=>t.id===n.todo_id&&t.order_id===o.id);if(!todo||!previous&&(!ownsTodo(todo,actor)||todo.completed_at||todo.deleted_at))throw Error('ToDo non disponibile per questo ordine');const desired=!previous||previous.show_in_summary!==n.show_in_summary?n.show_in_summary:previous.todo_summary;n={...n,text:'ToDo: '+todo.title,todo_summary:desired,todo_active:!todo.completed_at&&!todo.deleted_at,show_in_summary:!!desired&&!todo.completed_at&&!todo.deleted_at};}return {...n,created_email:previous?.created_email||actor.email,created_name:previous?.created_name||actor.email,...(previous?.work_phase||!previous&&phase?{work_phase:previous?.work_phase||phase}:{})};}));
 }
 if(action==='save_order'&&(profile||data.profile).role!=='god'&&orderWorkStatusLocked(o.fields)&&operationalCode(fields.S)!==operationalCode(o.fields.S))throw Error('Solo GOD può cambiare lo stato di una lavorazione in attesa di verifica.');
 if(operationalCode(fields.S)!==operationalCode(o.fields.S))for(const key of WORK_COMPLETION_FIELDS)delete fields[key];
 for(const role of ['officina','imballaggio']){
  const phase=activeOperatorPhase(role,fields);
  if(phase&&operationalCode(fields.S)!==operationalCode(o.fields.S)){
   delete fields[phase.marker];
   if(action==='save_order'&&((profile||data.profile).role!=='god'||fields[phase.field]===beforeFields[phase.field]))delete fields[phase.field];
  }
 }for(const key of data.catalogs.fields.map(f=>f.key).filter(catalogModelChoiceEligible)){const flag='MODELLO DA SCEGLIERE '+key;if(catalogModelPending(data.catalogs,key,fields[key])){if(fields[key]!==o.fields[key]||action==='create_order')fields[flag]='SI';else if(o.fields[flag]==='SI'&&fields[flag]!=='SI')throw Error('Scegli un componente senza MODELLO DA SCEGLIERE per '+key);}}if(operationalCode(fields.S)==='ANN'&&builtinAutomationAllowed(data.automation_settings,'cancel',beforeFields,fields)){const source={...fields},presence={...o.group_present};fields=cancelledFields(beforeFields,source,presence,{email:actor.email,name:actor.email},data.order_operators,data.automation_settings?.cancel?.config?.state_updates);if(operationalCode(beforeFields.S)!=='ANN')o.component_archive={...o.component_archive,annullamento:{at:now(),fields:beforeFields,group_present:presence}};o.group_present={};for(const material of data.materials.filter(m=>m.order_id===o.id&&!m.archived))material.cancelled=true;for(const task of data.tasks.filter(t=>t.order_id===o.id&&t.kind!=='annullato'))task.done=true;}o.fields=datedFields(fields);o.version++;o.updated_at=o.last_modified_at=now();o.dirty=true;(data.order_history||=[]).push({id:crypto.randomUUID(),order_id:o.id,event:action==='create_order'?'Ordine DEMO creato':'Ordine DEMO aggiornato',actor_email:actor.email,created_at:now(),details:{before:clone(beforeFields),after:clone(o.fields)}});
 if(p.reference_agent_update){const r=p.reference_agent_update,client=data.catalogs.values.find(v=>v.field==='CLIENTE'&&v.label===r.client),agent=data.catalogs.values.find(v=>v.field==='AGENTE'&&v.label===r.agent);if(client&&agent){client.agent_id=agent.id;data.client_agents=data.client_agents.filter(a=>a.client_id!==client.id);data.client_agents.push({client_id:client.id,name:client.label,agent_id:agent.id,agent:agent.label});}}

 for(const [key,value]of Object.entries(p.material_changes?.components||{})){const config=typeof value==='string'?{status:value}:value;let m=data.materials.find(m=>m.order_id===o.id&&m.component_key===key);if(!m){m={id:crypto.randomUUID(),order_id:o.id,component_key:key,material_key:key,quantity:1,revision:0,notified_revision:0,created_at:now()};data.materials.push(m);}Object.assign(m,{material_status:config.status,description:config.description||o.fields[key]||key,material_detail:config.description||o.fields[key]||key,quantity:config.quantity||1,complete:config.status==='arrived',received_at:config.status==='arrived'?now():null,revision:m.revision+1});}
 for(const extra of p.material_changes?.extras||[]){let m=data.materials.find(m=>m.id===extra.id);if(!m){m={id:extra.id||crypto.randomUUID(),order_id:o.id,revision:0,created_at:now()};data.materials.push(m);}Object.assign(m,extra,{material_status:extra.status||'missing',received_at:extra.status==='arrived'?now():null,revision:m.revision+1});}
 for(const flag of Object.keys(o.fields).filter(k=>k.startsWith('GIA REPERITO '))){const key=flag.slice(13);if((beforeFields[flag]||'')===(o.fields[flag]||''))continue;let m=data.materials.find(m=>m.order_id===o.id&&m.component_key===key&&!m.archived&&!m.cancelled);if(componentAlreadyProcured(o.fields,key)){if(!m){m={id:crypto.randomUUID(),order_id:o.id,component_key:key,material_key:key,quantity:1,revision:0,description:o.fields[key]||key};data.materials.push(m);}Object.assign(m,{material_status:'arrived',complete:true,received_at:now(),arrived:'GIÀ REPERITO',revision:m.revision+1});}else if(m?.material_status==='arrived')Object.assign(m,{material_status:'available',complete:false,received_at:null,revision:m.revision+1});}
 for(const m of data.materials.filter(m=>m.order_id===o.id&&m.component_key&&m.material_status==='missing'&&!m.archived&&!m.cancelled))if(o.fields[procuredField(m.component_key)]==='SI')o.fields[procuredField(m.component_key)]='';
 if(p.substitution_changes)o.component_substitutions={...o.component_substitutions,...p.substitution_changes};
 if(p.material_changes?.group_present)o.group_present={...o.group_present,...p.material_changes.group_present};
 if(p.section_changes)o.excluded_sections=p.section_changes.excluded;
 const materialUpdates=[];
 const revised=changedMissingComponents(beforeFields,o.fields,beforeMaterials.map(m=>data.mails.some(mail=>mail.order_id===o.id&&mail.status==='draft'&&mail.draft.material_update?.material_id===m.id)?{...m,material_status:'missing'}:m),p.substitution_changes);
 for(const key of revised){const previous=beforeMaterials.find(m=>m.component_key===key),m=data.materials.find(m=>m.id===previous.id),entry=p.material_changes?.components?.[key],status=typeof entry==='string'?entry:entry?.status;if(status==='arrived')continue;const missing=status==='missing',pendingSource=data.mails.find(mail=>mail.order_id===o.id&&mail.status==='draft'&&mail.draft.material_update?.material_id===m.id)?.draft.material_update?.source_mail_id;for(const mail of data.mails)if(mail.order_id===o.id&&mail.status==='draft'&&mail.draft.material_update?.material_id===m.id)mail.status='failed';const source=data.mails.find(mail=>mail.id===(previous.mail_id||pendingSource)),draft=materialChangeDraft(o,m,source,previous.description||beforeFields[key],o.fields[key],missing);m.material_status=missing?'missing':'available';m.description=o.fields[key];m.complete=false;m.received_at=null;m.revision++;m.notified_revision=0;m.mail_id=null;const mail={id:crypto.randomUUID(),order_id:o.id,kind:'materiale_aggiornamento',draft,status:'draft',created_at:now()};data.mails.unshift(mail);materialUpdates.push({id:mail.id,order_id:o.id,material_id:m.id});}
 for(const m of data.materials.filter(m=>m.order_id===o.id&&m.material_status==='missing'&&m.mail_id)){if(!o.fields[m.component_key]||String(o.fields[m.component_key]).trim().toUpperCase()===String(beforeFields[m.component_key]||'').trim().toUpperCase())continue;const source=data.mails.find(mail=>mail.id===m.mail_id);const draft=source&&materialReplacementDraft(o,m,source,o.fields[m.component_key]);if(draft){const mail={id:crypto.randomUUID(),order_id:o.id,kind:'materiale_aggiornamento',draft,status:'draft',created_at:now()};data.mails.unshift(mail);m.material_status='available';m.complete=false;materialUpdates.push({id:mail.id,order_id:o.id,material_id:m.id});}}
 return{ok:true,id:o.id,order_state:orderState(o.id),material_updates:materialUpdates};
 }
 if(action==='quick_filters_save'||action==='role_permissions_save'){data.settings[action==='quick_filters_save'?'quick_filters':'role_permissions']=clone(p.filters||p.permissions);return{ok:true};}
 if(action==='access_security_context'){if(data.profile.role!=='god'||data.profile.read_only)throw Error('Gestione accessi riservata a GOD');return{email:p.email,registered:true,confirmed:true,session_count:1,last_sign_in_at:now()};}
 if(action==='access'){const old=data.access.find(x=>x.email===p.email);old?Object.assign(old,p):data.access.push(clone(p));return{ok:true};}
 if(action==='todo_action_add'){
  const row=data.todos.find(t=>t.id===p.id);if(!row||row.deleted_at)throw Error('Attività non disponibile');
  if(row.version!==p.version)throw Error('Attività cambiata: aggiorna prima di riprovare');
  if(typeof p.text!=='string'||!p.text.trim()||p.text.trim().length>4000)throw Error('Azione non valida');
  const date=new Date(p.occurred_at);if(!Number.isFinite(date.valueOf())||date.getUTCFullYear()<2000||date.getUTCFullYear()>2099)throw Error('Data azione non valida');
  if((row.actions||[]).length>=TODO_ACTION_LIMIT)throw Error('Massimo 200 azioni per ToDo');
  row.actions=[...(row.actions||[]),{id:crypto.randomUUID(),text:p.text.trim(),occurred_at:date.toISOString(),created_at:now(),author_email:data.profile.email,author_name:'Utente Dimostrativo'}];row.version++;row.updated_at=now();return clone(row);
 }
 if(action.startsWith('todo_')){let row=data.todos.find(t=>t.id===p.id);const previousTodo=row?{...row}:null;if(action==='todo_save'){if(!row){row={id:p.id||crypto.randomUUID(),version:0,created_at:now(),created_by:actor.email,owner_email:actor.email};data.todos.push(row);}Object.assign(row,Object.fromEntries(Object.entries(p).filter(([k])=>['title','details','urgent','due_date','order_id'].includes(k))),{version:row.version+1,updated_at:now()});}else if(row){if(action==='todo_toggle'){row.completed_at=p.completed?now():null;if(p.completed){const seen=todoReadReceipts.get(actor.email)||new Set();seen.add(row.id);todoReadReceipts.set(actor.email,seen);}}if(action==='todo_delete')row.deleted_at=now();if(action==='todo_restore')row.deleted_at=null;row.version++;}const updates=[];if(row&&previousTodo){for(const order of data.orders.filter(o=>[previousTodo.order_id,row.order_id].includes(o.id))){const previous=orderNotes(order.fields),manual=noteSummaryManual(previous),selected=previous.some(n=>n.show_in_summary),canPublish=!actor.read_only&&(actor.role==='god'||actor.permissions?.['field:ANNOTAZIONI ORDINE']&&actor.permissions?.['field:ATTENZIONE - NOTA SINTETICA']);let changed=false;const next=previous.map(n=>{if(n.todo_id!==row.id||!n.todo_summary&&row.order_id===order.id)return n;let entry={...n};if(row.order_id!==order.id){delete entry.todo_id;delete entry.todo_summary;delete entry.todo_active;entry.show_in_summary=false;}else if((previousTodo.title!==row.title||!row.completed_at&&!row.deleted_at&&(previousTodo.completed_at||previousTodo.deleted_at))&&!canPublish){entry.todo_summary=false;entry.show_in_summary=false;}else{entry.text='ToDo: '+row.title;entry.todo_active=!row.completed_at&&!row.deleted_at;entry.show_in_summary=entry.todo_active;}if(!entry.show_in_summary)delete entry.summary_manual;changed||=JSON.stringify(n)!==JSON.stringify(entry);return entry;});if(changed){const version=order.version,notes=withSummaryManual(next,selected?manual:order.fields['ATTENZIONE - NOTA SINTETICA']||'');order.fields={...order.fields,'ANNOTAZIONI ORDINE':JSON.stringify(notes),'ATTENZIONE - NOTA SINTETICA':notes.some(n=>n.show_in_summary)?noteSummaryText(notes):manual};order.version++;order.updated_at=now();updates.push({id:order.id,previous_version:version,order_state:orderState(order.id)});}}}return{...clone(row),ok:true,...(updates.length?{summary_orders:updates}:{})};}
 if(action==='order_communications')return{mails:clone(data.mails.filter(m=>m.order_id===p.id)),tasks:[]};
 if(action==='communications_list')return{mails:clone(data.mails)};
 if(action==='analytics_client_nationalities'){const ids=new Set(p.order_ids||[]);return Object.fromEntries(data.orders.filter(o=>ids.has(o.id)).map(o=>{const client=data.catalogs.values.find(v=>v.field==='CLIENTE'&&v.label.trim().toUpperCase()===String(o.fields.CLIENTE||'').trim().toUpperCase());const canonical=client?.canonical_id?data.catalogs.values.find(v=>v.id===client.canonical_id):client;return [o.id,canonical?.details?.nazionalita||'Non indicata'];}));}
 if(action==='client_instructions_get')return Object.fromEntries(data.catalogs.values.filter(v=>v.field==='CLIENTE'&&v.instructions?.length).map(v=>[v.label.trim().toUpperCase(),clone(v.instructions)]));
 if(action==='clients_list')return data.catalogs.values.filter(v=>v.field==='CLIENTE').map(v=>({id:v.id,name:v.label,status:'approved',details:v.details||{},instructions:v.instructions||[],version:v.version||1,agent_id:v.agent_id||null,orders:data.orders.filter(o=>o.fields.CLIENTE===v.label).length}));
 if(action==='client_save'){let row=data.catalogs.values.find(v=>v.id===p.id);if(!row){row={id:crypto.randomUUID(),field:'CLIENTE',label:p.name,status:'approved'};data.catalogs.values.push(row);}Object.assign(row,{details:p.details,instructions:p.instructions??row.instructions??[],agent_id:p.agent_id,version:(row.version||0)+1});return{id:row.id,name:row.label,version:row.version};}
 if(action==='catalog_create'){const row={id:crypto.randomUUID(),field:p.field,label:p.label,status:'approved',model_to_choose:!!p.model_to_choose,variants:0,uses:0,version:1};data.catalogs.values.push(row);return clone(row);}
 if(action==='catalog_order_save'){data.catalogs.ordering[p.field]=p.ordering||p.config;return{ok:true};}
 if(['order_view_save','order_view_delete','order_view_restore'].includes(action)){
  if(!roleAllows(actor,'view:orders'))throw Error('Visualizzazioni disponibili agli utenti abilitati agli ordini');
  let row=p.id?data.order_views.find(v=>v.id===p.id&&v.owner_id===actor.email):null;
  if(p.id&&!row)throw Error('Visualizzazione non trovata');
  if(row&&p.version!==row.version)throw Error('Visualizzazione modificata: aggiorna prima di riprovare');
  if(action==='order_view_save'){
   if(p.is_default)for(const v of data.order_views)if(v.owner_id===actor.email&&v.id!==p.id&&v.is_default){v.is_default=false;v.version++;}
   if(!row){row={id:crypto.randomUUID(),owner_id:actor.email,version:0};data.order_views.push(row);}
   Object.assign(row,p,{id:row.id,owner_id:actor.email,version:row.version+1,updated_at:now()});
  }else {row.deleted_at=action==='order_view_delete'?now():null;row.is_default=false;row.version++;row.updated_at=now();}
  return clone(row);
 }
 if(action==='contact'){const row=data.contacts.find(c=>c.name===p.name);row?Object.assign(row,p):data.contacts.push(clone(p));return{ok:true};}
 if(action==='settings'){data.settings[p.key]=clone(p.value);return{ok:true};}
 if(action==='order_type_colors'){data.settings.order_type_colors=clone(p.colors);return{ok:true};}
 if(action==='status_colors'||action==='status_label_colors'){data.settings.status_label_colors={...data.settings.status_label_colors,[p.field]:clone(p.colors)};return{ok:true};}
 if(action==='automation_data'||action==='automation_list')return{rules:clone(data.automation_rules),runs:clone(data.automation_runs),scheduler:false,settings:clone(data.automation_settings),builtins:[]};
 if(action==='automation_preview'){const matches=data.orders.filter(o=>automationTransitionMatches(o.fields,o.fields,p.conditions||[]));return{count:matches.length,sample:matches.slice(0,20).map(o=>({number:o.fields.ORDINE,customer:o.fields.CLIENTE})),fingerprint:'demo'};}
 if(action==='automation_save'){let row=data.automation_rules.find(r=>r.id===p.id);if(!row){row={id:p.id||crypto.randomUUID()};data.automation_rules.push(row);}Object.assign(row,p,{version:(row.version||0)+1});return clone(row);}
 if(action==='automation_delete'){data.automation_rules=data.automation_rules.filter(r=>r.id!==p.id);return{ok:true};}
 if(action==='automation_scan')return{matched:0,executed:0,skipped:0};
 if(action==='document_add'){const row={...p,storage_path:p.path,mime_type:p.mime,id:p.id||crypto.randomUUID(),created_at:now(),version:1};data.documents.push(row);return clone(row);}
 if(action==='document_rename'){const row=data.documents.find(d=>d.id===p.id);if(row)Object.assign(row,{title:p.title||p.name,version:(row.version||1)+1});return{ok:true};}
 if(action==='document_remove'){const row=data.documents.find(d=>d.id===p.id);if(row)row.deleted_at=now();return{ok:true};}
 if(action==='catalog_deactivate'){const row=data.catalogs.values.find(v=>v.id===p.id);if(row)row.status='inactive';return{ok:true};}
 if(action==='catalog_approve_many'){for(const row of data.catalogs.values)if(p.ids?.includes(row.id))row.status='approved';return{ok:true};}
 if(action==='catalog_preview'){const source=data.catalogs.values.find(v=>v.id===p.source_id),target=data.catalogs.values.find(v=>v.id===p.target_id)||source;if(!source)throw Error('Valore non disponibile');const sample=data.orders.filter(o=>o.fields[source.field]===source.label).map(o=>({number:o.fields.ORDINE,customer:o.fields.CLIENTE,before:source.label,after:p.target_id?target.label:p.label||source.label}));return{field:source.field,source:source.label,target:p.target_id?target.label:p.label||source.label,count:sample.length,sample,fingerprint:'demo',merge:target!==source,model_to_choose:p.target_id?!!target.model_to_choose:!!(p.model_to_choose??source.model_to_choose)};}
 if(action==='catalog_apply'){const row=data.catalogs.values.find(v=>v.id===p.source_id),target=data.catalogs.values.find(v=>v.id===p.target_id)||row;if(!row)throw Error('Valore non disponibile');const old=row.label,next=p.target_id?target.label:p.label||row.label,pending=p.target_id?!!target.model_to_choose:!!(p.model_to_choose??row.model_to_choose);if(target!==row){row.status='merged';row.canonical_id=target.id;}else Object.assign(row,{label:next,status:'approved',model_to_choose:pending});const order_ids=[];let changed=0;for(const o of data.orders)if(o.fields[row.field]===old){o.fields[row.field]=next;if(catalogModelChoiceEligible(row.field))o.fields['MODELLO DA SCEGLIERE '+row.field]=pending?'SI':'';o.version++;changed++;order_ids.push(o.id);}return{changed,target:next,order_ids};}
 if(action==='material_receive'||action==='receive'){
  const row=data.materials.find(m=>m.id===p.id),order=row&&data.orders.find(o=>o.id===row.order_id);
  if(!row||!order)throw Error('Richiesta non disponibile');
  const change=p.receipt_change,at=now();
  if(change){
   const key=change.component_key;
   row.receipt_history=[...(row.receipt_history||[]),{
    id:crypto.randomUUID(),component:key,request_description:row.description,created_at:at,complete:!!p.complete,
    before:{value:order.fields[key]},received:change,
   }];
   order.fields[key]=change.value;
   order.fields['NOTE '+key]=change.note||'';
   if(change.group)order.fields['GRUPPO '+key]=change.group;
   row.component_key=key;
   row.description=change.group||change.value;
   row.revision++;
  }
  Object.assign(row,{arrived:p.arrived||'',complete:!!p.complete,material_status:p.complete?'arrived':'missing',received_at:p.complete?at:null});
  order.version++;
  return {ok:true,order_id:order.id,component_changed:!!change};
 }
 if(action==='database_stats'){const tables=Object.entries({om_orders:data.orders,om_order_todos:data.todos,om_catalog_values:data.catalogs.values,om_access:data.access,om_mail:data.mails}).map(([name,rows])=>({schema:'demo',name,rows:rows.length,data_bytes:JSON.stringify(rows).length,index_bytes:0,total_bytes:JSON.stringify(rows).length}));return{environment:'demo',generated_at:now(),orders:data.orders.length,open_todos:data.todos.filter(t=>!t.completed_at).length,open_requests:data.agent_threads.length,sent_emails:data.mails.length,uncertain_emails:0,enabled_users:data.access.filter(a=>a.enabled).length,tables,total_rows:tables.reduce((n,t)=>n+t.rows,0),application_bytes:tables.reduce((n,t)=>n+t.total_bytes,0),database_bytes:0,document_bytes:0,active_documents:data.documents.length};}
 if(action==='dismiss_mail_task'&&p.legacy){for(const item of p.materials||[]){const m=data.materials.find(m=>m.id===item.id&&m.order_id===p.order_id&&m.revision===item.revision);if(m)m.legacy_source={...m.legacy_source,mail_dismissed_revision:m.revision};}return{materials:data.materials.filter(m=>m.order_id===p.order_id)};}
 if(action==='dismiss_mail_task'){data.tasks=data.tasks.filter(t=>t.id!==p.id);return{ok:true};}
 if(action==='register_extra_component'){if(!String(p.name||'').trim()||/^ALTRO\s*\d+$/i.test(p.name))throw Error('Scegli o crea un tipo componente tabellato con un nome.');
 const existing=p.name&&data.catalogs.fields.find(f=>/^ALTRO/.test(f.key)&&f.label===p.name&&f.section===p.section);if(existing)return {key:existing.key};
 const key=p.name?'ALTRO'+(Math.max(3,...data.catalogs.fields.filter(f=>/^ALTRO[1-9][0-9]*$/.test(f.key)).map(f=>Number(f.key.slice(5))))+1):p.key||'ALTRO4';
 if(!data.catalogs.fields.some(f=>f.key===key))data.catalogs.fields.push({key,label:p.name||'Componenti aggiuntivi '+key.slice(5),section:p.section||'Accessori',position:110});
 if(!data.catalogs.values.some(v=>v.field===key))data.catalogs.values.push({id:crypto.randomUUID(),field:key,label:'QCC',status:'approved',version:1});return {key};}

 if(action==='kreta_approvals_get')return clone(data.kreta_approvals||[]);
 if(action==='kreta_approval_save'){
  const order=data.orders.find(o=>o.id===p.id);if(!order||order.version!==p.version)throw Error('Ordine modificato: rianalizza il CSV');
  data.kreta_approvals=(data.kreta_approvals||[]).filter(a=>a.order_id!==p.id);
  if(p.approved)data.kreta_approvals.push({order_id:p.id,order_version:p.version,csv_status:p.after});return{ok:true};
 }
 if(action==='kreta_import_preview'||action==='import_csv'){
  const updates=(p.updates||[]).map(item=>{
   const order=data.orders.find(o=>o.id===item.id);
   if(!order||order.version!==item.version)throw Error('Ordine modificato: rianalizza il CSV');
   const overrides=item.states||{}, before=operationalCode(order.fields.S), mount=operationalCode(overrides.S??before);
   const frame=overrides['STATO TELAIO']??(mount==='IN M'&&before!=='IN M'?'VL) MONTAGGIO':order.fields['STATO TELAIO']||'');
   const states=mount==='ANN'?{'S':'ANN','STATO TELAIO':'ANNULLATO','STATO KRETA':'ANNULLATO'}:{'S':mount,'STATO TELAIO':frame,'STATO KRETA':item.after};
   if(action==='import_csv'&&p.reviewed&&(!item.expected||Object.keys(states).some(key=>states[key]!==item.expected[key])))throw Error('Anteprima Kreta cambiata. Ricalcola gli stati prima di applicare.');
   if(action==='import_csv'&&p.reviewed&&Object.keys(overrides).some(key=>states[key]!==overrides[key]))throw Error('La modifica di stato è incompatibile con un’automazione');
   return {order,states};
  });
  if(action==='kreta_import_preview')return updates.map(({order,states})=>({id:order.id,states}));
  for(const {order,states} of updates){
   Object.assign(order.fields,p.reviewed?states:{'STATO KRETA':states['STATO KRETA']});
   if(['ANNULLATO','RITIRATO IN SEDE','SPEDITO-CONCLUSO'].includes(order.fields['STATO KRETA']))order.fields.X='X';
   order.version++;
  }
  return {updated:updates.length};
 }
 if(action==='sync_log')return{ok:true};
 if(action.startsWith('frame_swap_')){const{demoFrameSwap}=await import('./frame-swap-demo.js');return demoFrameSwap(action,p,data,frameSwaps,demoRpc);}
 if(action==='vl_mapping_get')return clone(data.virtual_lab_mapping);
 if(action==='vl_mapping_save'){if(actor.role!=='god'||actor.read_only)throw Error('Operazione riservata a GOD.');if(p.version!==data.virtual_lab_mapping.version)throw Error('Corrispondenze cambiate.');return clone(data.virtual_lab_mapping={version:p.version+1,values:clone(p.values)});}
 if(action==='vl_preview'){
  if(actor.role!=='god'||actor.read_only)throw Error('Operazione riservata a GOD.');
  const rows=p.orders.map(item=>{const order=data.orders.find(o=>o.id===item.id),r=order&&labComparison(order,data.virtual_lab_mapping.values);if(!r?.canApply||order.version!==item.version||r.reading.read_id!==item.read_id)throw Error('Ordine o lettura cambiati.');return{id:order.id,number:order.fields.ORDINE,frame:order.fields.TELAIO,version:order.version,read_id:item.read_id,before:order.fields['STATO TELAIO'],after:r.target,stage:r.reading.stage,checked_at:r.reading.checked_at};});
  const ticket={id:crypto.randomUUID(),rows};labPreviews.set(ticket.id,ticket);return clone(ticket);
 }
 if(action==='vl_apply'){
  if(actor.role!=='god'||actor.read_only||p.confirm!==true)throw Error('Conferma non consentita.');const ticket=labPreviews.get(p.id);if(!ticket)throw Error('Anteprima scaduta.');if(ticket.result)return clone(ticket.result);
  for(const r of ticket.rows){const o=data.orders.find(o=>o.id===r.id);if(o.version!==r.version||o.virtual_lab.read_id!==r.read_id)throw Error('Ordine cambiato dopo l’anteprima.');}
  for(const r of ticket.rows)await demoRpc('save_order',{id:r.id,version:r.version,fields:{'STATO TELAIO':r.after}},profile);
  return clone(ticket.result={id:p.id,updated:ticket.rows.length});
 }
 if(['bulk_order_preview','bulk_order_apply'].includes(action)){const{demoBulkOrders}=await import('./demo-bulk-orders.js');return demoBulkOrders(action,p,data,actor,bulkPreviews,(payload,source=data)=>{const live=data;try{data=source;return demoRpc('save_order',payload,actor);}finally{data=live;}});}
 if(action==='connection_get')return{url:'https://example.invalid/demo',demo:true};

 throw Error('DEMO: questa operazione richiede un servizio esterno o non è ancora simulata. Nessun dato reale è stato modificato.');
}
export async function demoApi(action,p={}){
 if(!active)throw Error('DEMO non attiva');
 if(action==='virtual_lab_read'){
  const o=data.orders.find(o=>o.id===p.id);if(!o)throw Error('Ordine non disponibile.');
  if(!String(o.fields.TELAIO||'').trim())throw Error('Numero telaio assente.');
  const stages=['Secondo Fondo','Montaggio','Spedizione'],stage=stages[(Number(o.fields.ORDINE)||0)%3];
  o.virtual_lab={read_id:crypto.randomUUID(),frame:o.fields.TELAIO,order_version:o.version,status:'ok',stage,remote_order:labOrderSearchNumber(o.fields.ORDINE),remote_id:'demo-'+o.id,stage_id:'demo-stage',checked_at:now(),attempted_at:now()};return{id:o.id,reading:clone(o.virtual_lab)};
 }

 if(action==='nonconformity_notify'){
  const o=data.orders.find(o=>o.id===p.id);if(!o)throw Error('Ordine non disponibile.');
  const old=data.mails.find(m=>m.id===p.report_id);
  if(!old){if(!p.body?.trim()||p.body.length>3000)throw Error('Descrivi la non conformità.');const phase=o.fields.S==='IN IM'?'Imballaggio':'Montaggio',text='⚠ NON CONFORMITÀ · '+phase+' · DEMO\n'+p.body;
  o.fields['ANNOTAZIONI ORDINE']=JSON.stringify([...orderNotes(o.fields),{id:crypto.randomUUID(),text,highlight:true,created_at:now(),created_name:'DEMO',work_phase:phase.toLowerCase()}]);o.version++;
  (o.nonconformities??=[]).push({id:p.report_id,status:'open',version:1,body:p.body,phase,created_at:now(),events:[]});
  data.todos.unshift({id:crypto.randomUUID(),order_id:o.id,title:'⚠ NON CONFORMITÀ '+phase,details:text,urgent:true,owner_email:data.profile.email,version:1,created_at:now()});data.mails.unshift({id:p.report_id,order_id:o.id,status:'draft',kind:'nonconformita',draft:{subject:text},created_at:now()});}
  return{id:o.id,report_id:p.report_id,order_state:orderState(o.id),notification_status:'blocked',message:'DEMO: segnalazione salvata, ToDo urgente creato. Nessuna email spedita.'};
 }

 if(action==='send_todo')return taskCommunicationsDemo(action,p,data,demoRpc);
 if(['access_password_set','access_password_recovery','access_sessions_revoke'].includes(action)){if(data.profile.role!=='god'||data.profile.read_only)throw Error('Gestione accessi riservata a GOD');return{ok:true,message:'DEMO: operazione simulata. Nessun account o email reale modificato.'};}
 if(['send','agent_reply_send','agent_reply_notify'].includes(action))return(await import('./demo-information-request.js')).sendDemoCommunication(action,p,data,demoRpc,messages,now);
 if(action==='gmail_status')return{configured:false,enabled:false,email:'',clientId:'',callback:location.origin+'/api/gmail-oauth',demo:true};
 if(['gmail_verify','gmail_disconnect','gmail_client_save'].includes(action))return{message:'DEMO: configurazione simulata, nessun account collegato.'};
 if(['connection','connection_save'].includes(action))return{ok:true,message:'DEMO: collegamento simulato, nessun servizio esterno contattato.'};
 if(['connection_download','daily_backup_download'].includes(action))return{code:'// DEMO: esempio dimostrativo senza credenziali o collegamenti reali.'};
 throw Error('DEMO: collegamento esterno disattivato.');
}

export const demoStorage={from:()=>({upload:async(path,file)=>{demoFiles.set(path,file);return{data:{path},error:null};},remove:async(paths)=>{paths.forEach(p=>demoFiles.delete(p));return{data:[],error:null};},createSignedUrl:async(path)=>{const file=demoFiles.get(path);return file?{data:{signedUrl:URL.createObjectURL(file)},error:null}:{data:null,error:{message:'Allegato DEMO non presente'}};},download:async(path)=>({data:demoFiles.get(path),error:null})})};
