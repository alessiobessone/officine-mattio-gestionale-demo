/** Responsabilità: lettura locale EML/MIME di Apple Mail; estrae testo, senza eseguire HTML o caricare risorse remote. */
const MAX_BYTES=20*1024*1024;
const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
const decode=(s,charset='utf-8')=>{try{return new TextDecoder(charset).decode(bytes(s));}catch{return new TextDecoder().decode(bytes(s));}};
const b64=s=>{try{return atob(s.replace(/\s/g,''));}catch{throw Error('La mail contiene una codifica Base64 non valida.');}};
const qp=s=>s.replace(/=\r?\n/g,'').replace(/=([a-f\d]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
export function decodeMailHeader(value=''){
 return value.replace(/(\?=)\s+(=\?)/g,'$1$2').replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi,(_,charset,encoding,text)=>decode(encoding.toLowerCase()==='b'?b64(text):qp(text.replace(/_/g,' ')),charset));
}
function headersAndBody(raw){
 const index=raw.search(/\r?\n\r?\n/);if(index<0)throw Error('Il file non contiene una mail EML completa.');
 const header=raw.slice(0,index),body=raw.slice(index).replace(/^\r?\n\r?\n/,'');
 if(header.length>100000)throw Error('Intestazione email troppo grande.');
 const headers={};for(const row of header.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/)){const match=/^([^:\s]+):\s*(.*)$/.exec(row);if(match&&!Object.hasOwn(headers,match[1].toLowerCase()))headers[match[1].toLowerCase()]=match[2];}
 return{headers,body};
}
function parameter(value,key){
 const escaped=key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const extended=new RegExp('(?:^|;)\\s*'+escaped+'\\*=(?:"([^"]*)"|([^;]*))','i').exec(value||'');
 if(extended){const s=extended[1]??extended[2],m=/^([^']*)'[^']*'(.*)$/.exec(s);try{return m?decode(m[2].replace(/%([a-f\d]{2})/gi,(_,h)=>String.fromCharCode(parseInt(h,16))),m[1]||'utf-8'):decodeURIComponent(s);}catch{return s;}}
 const m=new RegExp('(?:^|;)\\s*'+escaped+'=(?:"((?:\\\\.|[^"])*)"|([^;]*))','i').exec(value||'');return m?decodeMailHeader((m[1]??m[2]).trim().replace(/\\"/g,'"')):'';
}
function htmlText(html){
 const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
 return html.replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<!--[^]*?-->/g,'').replace(/<(?:br|hr)\b[^>]*>|<\/(?:p|div|li|tr|h[1-6])\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(#x[a-f\d]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(all,key)=>{if(key[0]!=='#')return entities[key.toLowerCase()]||all;const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';});
}
export function parseEmail(input){
 const data=input instanceof Uint8Array?input:new Uint8Array(input);if(!data.length||data.length>MAX_BYTES)throw Error('Seleziona una mail EML di massimo 20 MB.');
 let raw='';for(let i=0;i<data.length;i+=32768)raw+=String.fromCharCode(...data.subarray(i,i+32768));
 const root=headersAndBody(raw),attachments=[];let count=0;
 function part(node,depth=0){
  if(depth>12||++count>200)throw Error('La struttura della mail è troppo complessa.');
  const h=node.headers,type=(h['content-type']||'text/plain').split(';')[0].trim().toLowerCase(),disposition=h['content-disposition']||'',filename=parameter(disposition,'filename')||parameter(h['content-type'],'name');
  if(/^attachment/i.test(disposition)||filename||type==='message/rfc822'){attachments.push(filename||'Allegato senza nome');return{plain:'',html:''};}
  if(type.startsWith('multipart/')){
   const boundary=parameter(h['content-type'],'boundary');if(!boundary||boundary.length>200)throw Error('Confine MIME della mail non valido.');
   const marker='--'+boundary,lines=node.body.split(/\r?\n/),parts=[];let current=null;
   for(const line of lines){if(line.trimEnd()===marker||line.trimEnd()===marker+'--'){if(current!==null)parts.push(current.join('\r\n'));current=line.trimEnd()===marker+'--'?null:[];if(line.trimEnd()===marker+'--')break;}else if(current!==null)current.push(line);}
   const children=parts.map(p=>part(headersAndBody(p),depth+1));
   if(type==='multipart/alternative')return{plain:children.find(p=>p.plain)?.plain||'',html:children.find(p=>p.html)?.html||''};
   return{plain:children.map(p=>p.plain||p.html).filter(Boolean).join('\n\n'),html:''};
  }
  if(!['text/plain','text/html'].includes(type))return{plain:'',html:''};
  const transfer=(h['content-transfer-encoding']||'').trim().toLowerCase(),decoded=decode(transfer==='base64'?b64(node.body):transfer==='quoted-printable'?qp(node.body):node.body,parameter(h['content-type'],'charset')||'utf-8');
  return type==='text/plain'?{plain:decoded,html:''}:{plain:'',html:htmlText(decoded)};
 }
 const content=part(root),h=root.headers,body=(content.plain||content.html).replace(/\r\n?/g,'\n').replace(/\x00/g,'').trim();
 if(!h.from&&!h.subject)throw Error('Il file non sembra un messaggio email.');
 if(!body)throw Error('Non è stato trovato un testo leggibile. Se la mail è cifrata, esportane prima una copia leggibile.');
 if(body.length>100000)throw Error('Il testo supera 100.000 caratteri: importa una mail più breve. Nessun testo è stato tagliato.');
 const clean=value=>decodeMailHeader(value||'').replace(/\x00/g,'').trim();
 return{from:clean(h.from),to:clean(h.to),cc:clean(h.cc),date:clean(h.date),subject:clean(h.subject)||'(Senza oggetto)',messageId:clean(h['message-id']),body,attachments:[...new Set(attachments)]};
}
export function importedEmailText(email){
 return ['EMAIL RICEVUTA · IMPORTATA DA APPLE MAIL','Da: '+email.from,'A: '+email.to,...(email.cc?['CC: '+email.cc]:[]),'Data originale: '+email.date,'Oggetto: '+email.subject,...(email.messageId?['Message-ID: '+email.messageId]:[]),...(email.attachments.length?['Allegati nella mail originale (da caricare separatamente): '+email.attachments.join(', ')]:[]),'',email.body].join('\n');
}
