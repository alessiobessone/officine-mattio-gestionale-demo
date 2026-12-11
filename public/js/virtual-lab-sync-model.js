/** Responsabilità del modulo: Virtual Lab: componenti, avanzamenti e storico; modulo virtual-lab-sync-model.
 * API principali: frameKey, frameUsable, frameCsv, labOrderKey, labStateKey, labCsvRows, LAB_SYNC_ISSUES (elenco completo nell’indice).
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {semanticFieldKey} from './catalog-identity.js';

export const frameKey=value=>String(value??'').trim().toUpperCase();
export const frameUsable=value=>!!frameKey(value)&&!['MANCA','MANCA TELAIO','DA ASSEGNARE','N/A','-','—'].includes(frameKey(value));
const headerKey=value=>frameKey(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]/g,'');
export function frameCsv(text){
 text=String(text).replace(/^\uFEFF/,'');let separator;
 if(/^sep=[;,\t]\r?\n/i.test(text)){separator=text[4];text=text.slice(text.indexOf('\n')+1);}
 if(!separator){let counts={';':0,',':0,'\t':0},quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"')i++;else quoted=!quoted;}else if(!quoted){if(c==='\n'||c==='\r')break;if(c in counts)counts[c]++;}}separator=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];}
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===separator&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('Virgolette non chiuse nel CSV.');row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
 const headers=rows.shift()?.map(x=>x.trim())||[];if(!headers.length||!rows.length)throw Error('Il CSV non contiene righe dati.');
 const aliases=['TELAIO','NUMEROTELAIO','NUMERODITELAIO','NUMTELAIO','VIN','CHASSIS','CHASSISNUMBER','FRAMENUMBER','FRAMESERIALNUMBER','SERIALNUMBER','SERIALNO','SERIALE','NUMEROSERIALE','NUMERODISERIE','FRAME','NUMERO'];
 const orderAliases=['ORDINE','NUMEROORDINE','NUMERODIORDINE','NORDINE','NUMORDINE','ORDER','ORDERNUMBER','ORDERNO','ORDERID','CUSTOMERORDER','CUSTOMERORDERNUMBER','COMMESSA','NUMEROCOMMESSA'];
 return {headers,rows,column:headers.findIndex(h=>aliases.includes(headerKey(h))),orderColumn:headers.findIndex(h=>orderAliases.includes(headerKey(h)))};
}
export const labOrderKey=value=>frameKey(value).replace(/^#\s*/,'').replace(/\s*-\s*/g,'-');
export const labStateKey=value=>semanticFieldKey('STATO TELAIO',value);
export function labCsvRows(entry,frameColumn,orderColumn=null){
 const valid=col=>Number.isInteger(col)&&col>=0&&col<entry.headers.length;
 if(!valid(frameColumn)||orderColumn!==null&&!valid(orderColumn))throw Error('Scegli colonne valide per ordine e telaio.');
 if(frameColumn===orderColumn)throw Error('Le colonne ordine e telaio devono essere diverse.');
 return entry.rows.filter(row=>row.some(value=>String(value??'').trim())).map((row,index)=>{const number=orderColumn===null?'':labOrderKey(row[orderColumn]),rawVin=frameKey(row[frameColumn]),vin=frameUsable(rawVin)?rawVin:'';return {number,vin,file:entry.name,row:index+1};});
}
const addIndex=(map,key,item)=>{if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push(item);};
const unique=items=>[...new Set(items)];
export const LAB_SYNC_ISSUES={
 'order-suffix-match':'Suffisso gestionale: abbinato al numero base Virtual Lab con lo stesso telaio',
 'order-suffix-ambiguous':'Numero base e telaio corrispondono a più varianti: verificare il suffisso',
 'management-frame-missing':'Numero telaio assente nel gestionale',
 'lab-frame-missing':'Numero telaio assente nei file Virtual Lab',
 'lab-order-missing':'Numero ordine assente nei file: abbinamento non verificabile',
 'management-order-duplicate':'Numero ordine ripetuto nel gestionale',
 'management-frame-duplicate':'Stesso telaio collegato a più ordini nel gestionale',
 'lab-order-multiple-frames':'Stesso ordine Virtual Lab associato a telai diversi',
 'lab-frame-multiple-orders':'Stesso telaio Virtual Lab associato a ordini diversi',
 'lab-multiple-states':'Ordine o telaio presente in file di stati Virtual Lab diversi',
 'frame-mismatch':'Il numero ordine coincide, ma i numeri telaio sono diversi',
 'order-mismatch':'Il telaio compare nei due sistemi con numeri ordine diversi'
};
// Primary scope is exactly one uploaded state. Other states are consulted only to explain a matching identity.
// Only the caller's authorized orders participate; uploaded rows without a match are never discarded.
export function compareLabOrders(orders,archives,{state=archives[0]?.state}={}){
 const scope=labStateKey(state);if(!scope)return [];
 const eligible=orders.filter(o=>labOrderKey(o.fields?.ORDINE)),byNumber=new Map(),byVin=new Map();
 for(const order of eligible){addIndex(byNumber,labOrderKey(order.fields.ORDINE),order);if(frameUsable(order.fields.TELAIO))addIndex(byVin,frameKey(order.fields.TELAIO),order);}
 const groups=new Map(),stateNumbers=new Map(),stateVins=new Map();let loaded=false;
 for(const archive of archives){const stateKey=labStateKey(archive.state);if(stateKey===scope)loaded=true;
  for(const [rowIndex,item] of archive.frames.entries()){const number=labOrderKey(item.number),vin=frameUsable(item.vin)?frameKey(item.vin):'';
   addIndex(stateNumbers,number,stateKey);addIndex(stateVins,vin,stateKey);if(stateKey!==scope)continue;
   const key=JSON.stringify(number||vin?[number,vin]:['missing',archive.name,item.file,item.row||rowIndex+1]);let group=groups.get(key);if(!group){group={key,number,vin,sources:new Set(),repetitions:0};groups.set(key,group);}
   group.sources.add(archive.name+' / '+item.file+(item.row?' · riga dati '+item.row:''));group.repetitions++;
  }
 }
 const labNumbers=new Map(),labVins=new Map();for(const group of groups.values()){addIndex(labNumbers,group.number,group);addIndex(labVins,group.vin,group);}
 // A plain VL number can refer to ONE suffixed management order, only on the same usable VIN.
 const suffixBase=number=>number.match(/^(\d+)-[A-Z]$/)?.[1]||'';
 const aliases=new Map();for(const group of groups.values())if(/^\d+$/.test(group.number)&&group.vin){const candidates=(byVin.get(group.vin)||[]).filter(o=>suffixBase(labOrderKey(o.fields.ORDINE))===group.number&&!labNumbers.has(labOrderKey(o.fields.ORDINE)));const exact=(byNumber.get(group.number)||[]).filter(o=>frameKey(o.fields.TELAIO)===group.vin);if(candidates.length===1&&!exact.length){group.aliasOrder=candidates[0];addIndex(aliases,candidates[0].id,group);}else if(candidates.length&&(candidates.length>1||exact.length))group.suffixAmbiguous=true;}
 const used=new Set(),rows=[];
 const build=(order,matches,presence,related=[])=>{
  const number=labOrderKey(order?.fields.ORDINE)||matches[0]?.number||'',vin=frameUsable(order?.fields.TELAIO)?frameKey(order.fields.TELAIO):'',issues=new Set();
  if(loaded){
   if(order&&matches.some(m=>m.aliasOrder?.id===order.id))issues.add('order-suffix-match');
   if(matches.some(m=>m.suffixAmbiguous))issues.add('order-suffix-ambiguous');
   if(order&&!vin)issues.add('management-frame-missing');
   if(matches.some(m=>!m.vin))issues.add('lab-frame-missing');if(matches.some(m=>!m.number))issues.add('lab-order-missing');
   if((byNumber.get(number)?.length||0)>1)issues.add('management-order-duplicate');
   for(const v of unique([vin,...matches.map(m=>m.vin)].filter(Boolean))){
    if((byVin.get(v)?.length||0)>1)issues.add('management-frame-duplicate');
    if(unique((labVins.get(v)||[]).map(m=>m.number).filter(Boolean)).length>1)issues.add('lab-frame-multiple-orders');
    if(unique(stateVins.get(v)||[]).length>1)issues.add('lab-multiple-states');
   }
   for(const n of unique([number,...matches.map(m=>m.number)].filter(Boolean))){
    const numberGroups=labNumbers.get(n)||[],resolvedVariants=numberGroups.length>1&&numberGroups.every(m=>m.aliasOrder)&&new Set(numberGroups.map(m=>m.aliasOrder?.id)).size===numberGroups.length;
    if(unique(numberGroups.map(m=>m.vin).filter(Boolean)).length>1&&!resolvedVariants)issues.add('lab-order-multiple-frames');
    if(unique(stateNumbers.get(n)||[]).length>1)issues.add('lab-multiple-states');
   }
   if(order&&matches.some(m=>m.number===number&&m.vin&&vin&&m.vin!==vin))issues.add('frame-mismatch');
   if(order&&matches.some(m=>m.number&&m.number!==number&&m.vin===vin&&m.aliasOrder?.id!==order.id)||!order&&matches.some(m=>(byVin.get(m.vin)||[]).some(o=>labOrderKey(o.fields.ORDINE)!==m.number)))issues.add('order-mismatch');
  }
  const codes=[...issues],conflict=codes.some(k=>/duplicate|multiple|ambiguous/.test(k));
  const status=!loaded?'pending':conflict?'conflict':codes.some(k=>k==='frame-mismatch'||k==='order-mismatch')?'mismatch':codes.some(k=>k!=='order-suffix-match')?'incomplete':presence==='both'?'aligned':presence;
  const links=unique([order,...related,...matches.flatMap(m=>byVin.get(m.vin)||[])].filter(Boolean));
  return {order,number,vin,labNumbers:unique(matches.map(m=>m.number)),labVins:unique(matches.map(m=>m.vin)),state,states:matches.length?[state]:[],status,presence,issues:codes,relatedOrders:links.filter(o=>o!==order),sources:unique(matches.flatMap(m=>[...m.sources])),repetitions:matches.reduce((n,m)=>n+m.repetitions,0)};
 };
 for(const order of eligible.filter(o=>labStateKey(o.fields['STATO TELAIO'])===scope)){
  const matches=[...(labNumbers.get(labOrderKey(order.fields.ORDINE))||[]).filter(m=>!m.aliasOrder||m.aliasOrder.id===order.id),...(aliases.get(order.id)||[])];for(const match of matches)used.add(match.key);
  const candidates=matches.length?matches:frameUsable(order.fields.TELAIO)?labVins.get(frameKey(order.fields.TELAIO))||[]:[];
  const unverified=!matches.length&&candidates.some(m=>!m.number);if(unverified&&(byVin.get(frameKey(order.fields.TELAIO))?.length||0)===1)for(const match of candidates)if(!match.number)used.add(match.key);
  rows.push(build(order,candidates,matches.length?'both':unverified?'unverified':'management-only'));
 }
 const remaining=new Map();for(const group of groups.values())if(!used.has(group.key))addIndex(remaining,group.number||'missing:'+(group.vin||group.key),group);
 for(const matches of remaining.values()){
  const existing=matches[0].aliasOrder?[matches[0].aliasOrder]:(byNumber.get(matches[0].number)||[]),order=existing.length===1?existing[0]:null;
  rows.push(build(order,matches,!matches[0].number?'unverified':existing.length?'other-state':'lab-only',existing));
 }
 return rows;
}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let bit=0;bit<8;bit++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0;});
export function crc32(bytes){let crc=0xffffffff;for(const byte of bytes)crc=(crc>>>8)^crcTable[(crc^byte)&255];return (crc^0xffffffff)>>>0;}
const MAX=50*1024*1024;
export async function zipCsvEntries(file){
 if(file.size>25*1024*1024)throw Error('Ogni ZIP può pesare al massimo 25 MB.');const buffer=await file.arrayBuffer(),v=new DataView(buffer),check=(p,n)=>{if(p<0||p+n>v.byteLength)throw Error('ZIP incompleto o danneggiato.');};let end=-1;
 for(let p=v.byteLength-22;p>=Math.max(0,v.byteLength-65557);p--)if(v.getUint32(p,true)===0x06054b50&&p+22+v.getUint16(p+20,true)===v.byteLength){end=p;break;}
 if(end<0)throw Error('Archivio ZIP non valido.');if(v.getUint16(end+4,true)||v.getUint16(end+6,true))throw Error('ZIP divisi in più volumi non supportati.');const count=v.getUint16(end+10,true);let p=v.getUint32(end+16,true),total=0;const entries=[];if(count===65535||p===0xffffffff)throw Error('ZIP64 non supportato.');
 for(let i=0;i<count;i++){check(p,46);if(v.getUint32(p,true)!==0x02014b50)throw Error('Indice ZIP non valido.');const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),size=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),offset=v.getUint32(p+42,true);check(p+46,nl+xl+cl);const name=new TextDecoder().decode(buffer.slice(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(!/\.csv$/i.test(name)||name.startsWith('__MACOSX/')||name.split('/').some(x=>x.startsWith('.')))continue;
  if(flags&1)throw Error('Gli ZIP protetti da password non sono supportati.');total+=size;if(total>MAX||entries.length>=200)throw Error('Troppi CSV: massimo 200 file e 50 MB estratti per archivio.');check(offset,30);if(v.getUint32(offset,true)!==0x04034b50)throw Error('Intestazione ZIP non valida.');const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);check(start,compressed);let raw=new Uint8Array(buffer,start,compressed);
  if(method===8){let stream;try{stream=new DecompressionStream('deflate-raw');}catch{throw Error('Questo browser non supporta la lettura ZIP. Aggiornalo alla versione corrente.');}const reader=new Blob([raw]).stream().pipeThrough(stream).getReader(),chunks=[];let len=0;try{for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>size||len>MAX)throw Error('Dimensione CSV non valida.');chunks.push(value);}}catch(error){await reader.cancel().catch(()=>{});throw error;}raw=new Uint8Array(len);let at=0;for(const chunk of chunks){raw.set(chunk,at);at+=chunk.length;}}
  else if(method!==0)throw Error('Metodo di compressione ZIP non supportato.');if(raw.length!==size||crc32(raw)!==crc)throw Error('CSV danneggiato nello ZIP: '+name);
  let text;if(raw[0]===0xff&&raw[1]===0xfe)text=new TextDecoder('utf-16le').decode(raw);else if(raw[0]===0xfe&&raw[1]===0xff)text=new TextDecoder('utf-16be').decode(raw);else {try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{text=new TextDecoder('windows-1252').decode(raw);}}entries.push({name,...frameCsv(text)});
 }
 if(!entries.length)throw Error('Lo ZIP non contiene CSV con righe dati.');return entries;
}
