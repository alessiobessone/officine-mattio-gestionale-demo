/** Responsabilità del modulo: Email: preparazione, destinatari e storico; modulo mail-recipients.
 * API principali: SENDER_EMAIL, ADMINISTRATION_EMAIL, addressList, agentContact, hasRecipient, applyRecipientChoices, withRequiredBcc (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
export const SENDER_EMAIL='ufficio@example.invalid';
export const ADMINISTRATION_EMAIL='ufficio@example.invalid';
export const addressList=value=>[...new Set(String(value||'').split(/[;,]/).map(s=>s.trim().toLowerCase()).filter(Boolean))];
export function agentContact(fields,contacts=[]){return contacts.find(c=>String(c.name||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('it-IT')===String(fields.AGENTE||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('it-IT'));}
export function hasRecipient(draft,email){return !!email&&['to','cc','bcc'].some(k=>addressList(draft[k]).includes(email.toLowerCase()));}
export function applyRecipientChoices(draft,agentEmail,choices={},cleanDefaults=false){
 if(draft.material_update)return withRequiredBcc(draft);
 const agent=String(agentEmail||'').trim().toLowerCase(),d={...draft};
 for(const k of ['to','cc','bcc'])d[k]=addressList(d[k]).filter(a=>!(cleanDefaults&&a==='ufficio@example.invalid')&&!(agent&&a===agent&&!choices.agent)&&!(a===ADMINISTRATION_EMAIL&&!choices.administration)).join(', ');
 const selected=[...new Set([choices.agent?agent:'',choices.administration?ADMINISTRATION_EMAIL:''].filter(Boolean))];
 // A picker placement takes precedence; checkbox-only callers still default to To.
 const locations=Object.fromEntries([['agent',agent],['administration',ADMINISTRATION_EMAIL]].filter(([key,email])=>choices[key]&&email).map(([key,email])=>[email,['to','cc','bcc'].includes(choices.locations?.[key])?choices.locations[key]:'to']));
 for(const k of ['to','cc','bcc'])d[k]=addressList(d[k]).filter(email=>!selected.includes(email)||locations[email]===k).join(', ');
 for(const [key,email] of [['agent',agent],['administration',ADMINISTRATION_EMAIL]])if(choices[key]&&email){
  const target=['to','cc','bcc'].includes(choices.locations?.[key])?choices.locations[key]:'to';
  d[target]=addressList([...addressList(d[target]),email].join(', ')).join(', ');
 }
 if(addressList(d.to).some(email=>email!==SENDER_EMAIL)){
  const senderVisible=['to','cc'].some(k=>addressList(d[k]).includes(SENDER_EMAIL));
  for(const k of ['to','cc'])d[k]=addressList(d[k]).filter(email=>email!==SENDER_EMAIL).join(', ');
  if(senderVisible)d.bcc=addressList(d.bcc+', '+SENDER_EMAIL).join(', ');
 }
 return withRequiredBcc(d);
}

// The account owner's blind copy is a delivery policy, independent of templates and recipient toggles.
export function withRequiredBcc(draft){const d={...draft},to=addressList(d.to),cc=addressList(d.cc);d.to=(to.some(a=>a!==SENDER_EMAIL)?to.filter(a=>a!==SENDER_EMAIL):to).join(', ');d.cc=cc.filter(a=>a!==SENDER_EMAIL&&!addressList(d.to).includes(a)).join(', ');d.bcc=addressList([...(addressList(d.bcc).filter(a=>a===SENDER_EMAIL||!addressList(d.to).includes(a)&&!addressList(d.cc).includes(a))),SENDER_EMAIL].join(', ')).join(', ');d.replyTo=addressList([SENDER_EMAIL,d.to,d.cc].join(', ')).join(', ');return d;}

// Names must come from the address book, never from the order's agent field alone.
export function recipientGreeting(draft,contacts=[]){const to=addressList(withRequiredBcc(draft).to);if(to.length!==1)return 'Buongiorno,';const names=[...new Set(contacts.filter(c=>addressList(c.email).includes(to[0])).map(c=>String(c.name||'').trim().replace(/\s+/g,' ')).filter(n=>n&&n.length<=120&&!/[<>\r\n]/.test(n)&&!/^X{3,}$/i.test(n)&&!n.includes('@')))];const unique=names.filter((name,i)=>names.findIndex(other=>other.toLocaleLowerCase('it-IT')===name.toLocaleLowerCase('it-IT'))===i);return unique.length===1?'Buongiorno '+unique[0]+',':'Buongiorno,';}

/** Resolve added mail recipients against the authorized account directory. */
export function componentMailAudience(draft,users=[],selected=[],agentEmail=''){
 const recipients=new Set(['to','cc','bcc'].flatMap(k=>addressList(draft[k])));
 const agent=String(agentEmail||'').trim().toLowerCase();
 return [...new Set([...selected,...users.filter(u=>u.enabled!==false).map(u=>String(u.email||'').trim().toLowerCase()).filter(email=>email&&email!==agent&&recipients.has(email))])];
}
