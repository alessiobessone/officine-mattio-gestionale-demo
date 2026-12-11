/** Attività giornaliera: caricamento completo e conteggi delle registrazioni, senza stime di ore lavorate. */
export const activityDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export function validActivityDay(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>='2000-01-01'&&value<='2100-12-31'&&Number.isFinite(new Date(value+'T12:00:00Z').getTime())&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;}
export async function loadDailyActivity(date,{read,valid=()=>true,onProgress=()=>{}}){
 if(!validActivityDay(date))throw Error('Data del riepilogo non valida');
 const items=[],seen=new Set();let before=null,through=null,email='';
 do{const result=await read({date,before,through});if(!valid())throw Object.assign(Error('Preparazione annullata.'),{name:'AbortError'});
  if(result.date!==date||result.timezone!=='Europe/Rome'||!Array.isArray(result.items)||email&&email!==result.email||through!==null&&through!==result.through)throw Error('Risposta attività non valida.');
  email=result.email;through??=result.through;
  for(const row of result.items){if(seen.has(row.id))throw Error('Paginazione attività non valida.');seen.add(row.id);items.push(row);}
  if(result.next===before&&result.next!==null||result.next&&!result.items.length)throw Error('Paginazione attività non valida.');before=result.next;onProgress(items.length);
 }while(before);
 return{date,email,timezone:'Europe/Rome',items};
}
export function dailyActivityModel(report){
 const groups=new Map(),general=[],restricted=[],rows=[...report.items].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at)||String(a.id).localeCompare(String(b.id),'en',{numeric:true}));
 let changes=0,accesses=0,exports=0,completed=0;
 for(const row of rows){changes+=(row.changes?.length||0)+(row.scalar_change?1:0);if(row.kind==='access')accesses++;if(row.kind==='export')exports++;if(row.event==='Attività completata')completed++;
  if(row.restricted){restricted.push(row);continue;}if(!row.order_id){general.push(row);continue;}
  if(!groups.has(row.order_id))groups.set(row.order_id,{id:row.order_id,number:row.order_number,label:row.order_label,items:[]});groups.get(row.order_id).items.push(row);
 }
 return{...report,groups:[...groups.values()],general,restricted,counts:{events:rows.length,orders:groups.size,changes,accesses,exports,completed}};
}
// Presentation summaries preserve recorded counts; no ratings, durations or invented achievements.
const brief=(v,max=180)=>{const text=String(v??'').replace(/\s+/g,' ').trim();return text.length>max?text.slice(0,max-1).trimEnd()+'…':text;};
const noteSummary=change=>{if(change.field!=='ANNOTAZIONI ORDINE')return brief(change.after);try{const before=JSON.parse(change.before||'[]'),after=JSON.parse(change.after||'[]');if(!Array.isArray(before)||!Array.isArray(after))return '';const changed=after.filter(n=>n&&typeof n.text==='string'&&!before.some(p=>p.id===n.id&&p.text===n.text));return changed.length?brief(changed.map(n=>n.text).join(' · ')):'Note ordine aggiornate';}catch{return 'Note ordine aggiornate';}};
export function dailyBrochureModel(report){
 const model=dailyActivityModel(report),categories=new Map([['Configurazione',0],['Materiali',0],['Attività',0],['Comunicazioni',0],['Altre',0]]);
 for(const row of report.items){const event=row.event||'',key=row.restricted?'Altre':/email|messaggi|comunicaz/i.test(event)?'Comunicazioni':/material|component|sostitut|ricezion/i.test(event)?'Materiali':/attività|todo|verifica montaggio|verifica imballaggio/i.test(event)?'Attività':row.order_id?'Configurazione':'Altre';categories.set(key,categories.get(key)+1);}
 const orders=model.groups.map(group=>{const fields=new Map(),events=new Map(),details=[];let changes=0;
  for(const row of group.items){events.set(row.event,(events.get(row.event)||0)+1);for(const c of [...(row.changes||[]),...(row.scalar_change?[row.scalar_change]:[])]){fields.set(c.field,c);changes++;}
   for(const s of row.substitutions||[])details.push(brief('Sostituzione '+s.component+': '+String(s.before?.value||'—')+' → '+String(s.mounted?.value||'—'),150));
   if(row.context?.title)details.push(brief(row.context.title,150));if(row.material_description||row.context?.description)details.push(brief(row.material_description||row.context.description,150));
  }
  const states=['S','STATO','STATO TELAIO','STATO KRETA'].filter(k=>fields.has(k)).map(k=>({field:k,value:brief(fields.get(k).after,90)}));
  const notes=[...fields.values()].filter(c=>/NOTE|NOTA SINTETICA|ANNOTAZIONI/.test(c.field)).map(noteSummary).filter(Boolean);
  const fieldNames=[...fields.keys()].filter(k=>!['S','STATO','STATO TELAIO','STATO KRETA'].includes(k)&&!/NOTE|NOTA SINTETICA|ANNOTAZIONI/.test(k));
  return{...group,changes,states,fieldNames,notes:[...new Set(notes)].slice(-1),details:[...new Set(details)].slice(0,2),events:[...events].map(([event,count])=>({event:brief(event,85),count})),first:group.items[0]?.created_at,last:group.items.at(-1)?.created_at};
 });
 return{...model,orders,categories:[...categories].filter(([,count])=>count).map(([label,count])=>({label,count})),orderEvents:model.groups.reduce((n,g)=>n+g.items.length,0)};
}
