/** Responsabilità del modulo: Comunicazioni dirette tra utenti autorizzati; modulo direct-message-model.
 * API principali: canDirectMessage, validateDirectMessage.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export const canDirectMessage=profile=>profile?.role==='god'||profile?.permissions?.['view:agent-requests']===true;
export function validateDirectMessage(p){if(typeof p.title!=='string'||!p.title.trim()||p.title.trim().length>180||typeof p.body!=='string'||!p.body.trim()||p.body.trim().length>8000)throw Error('Inserisci oggetto e messaggio validi.');const audience=[...new Set((p.audience||[]).map(s=>String(s).trim().toLowerCase()))].sort();if(!audience.length||audience.length>50||audience.some(s=>!s||s.startsWith('@')))throw Error('Scegli i destinatari del messaggio interno.');return{...p,title:p.title.trim(),body:p.body.trim(),audience};}

export const directMessageKey=message=>message.source+':'+message.id;

export function groupDirectMessages(rows){
 const messages=new Map(rows.map(message=>[directMessageKey(message),message]));
 const groups=new Map();
 const rootByKey=new Map();
 const ordered=[...messages.values()].sort((a,b)=>a.created_at.localeCompare(b.created_at)||directMessageKey(a).localeCompare(directMessageKey(b)));
 for(const message of ordered){
  const key=directMessageKey(message);
  const path=new Set();
  let root=key;
  while(!rootByKey.has(root)){
   path.add(root);
   const row=messages.get(root);
   const parent=row.parent_source+':'+row.parent_id;
   if(!messages.has(parent)||path.has(parent))break;
   root=parent;
  }
  root=rootByKey.get(root)??root;
  for(const item of path)rootByKey.set(item,root);
  if(!groups.has(root))groups.set(root,{original:messages.get(root),replies:[],activity:message.created_at});
  const group=groups.get(root);
  if(key!==root)group.replies.push(message);
  group.activity=message.created_at;
 }
 return [...groups.values()].sort((a,b)=>b.activity.localeCompare(a.activity));
}
