/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-list-pdf.
 * API principali: compactOrderData, createOrderListPdf.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {loadPdfLibraries} from './order-pdf.js';
import {DOCUMENT_TEMPLATES} from './document-templates.js';
import {operationalLabel} from './operational-status.js';
import {componentNotPresent} from './component-presence.js';
import {orderHasMissing,activeMaterials,conciseMaterialRow,currentMissingText,legacyMissingText,legacyAlertHidden} from './material-management.js';
import {cancelled,isoDate,normField} from './domain.js';
const text=v=>String(v??'').trim();
const date=v=>{const d=isoDate(v);return /^\d{4}-\d{2}-\d{2}$/.test(d)?d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4):text(v);};
export function compactOrderData(record,materials=[]){
 const f=record.fields||{},box=['BICI COMPLETA','KIT TELAIO','SOLO TELAIO'].includes(normField('TIPO',f.TIPO)),missing=!cancelled(f)&&(orderHasMissing(record)||activeMaterials(materials,record.id).some(m=>m.material_status==='missing'&&!componentNotPresent(f,m.component_key)));
 return {number:text(f.ORDINE)||'Senza numero',cancelled:cancelled(f),missing,cells:[
  ['#'+(text(f.ORDINE)||'Senza numero'),date(f.DATA),text(f.OC)?'MEXAL: '+text(f.OC):'',f.DELIVERY?'Delivery: '+date(f.DELIVERY):''].filter(Boolean).join('\n'),
  [text(f.CLIENTE)||'Cliente non indicato',f.AGENTE?'Agente: '+f.AGENTE:''].filter(Boolean).join('\n'),
  [text(f.TIPO),[text(f.MODELLO),f.TG?'Taglia '+f.TG:''].filter(Boolean).join(' · '),f.TELAIO?'Telaio: '+f.TELAIO:'',!componentNotPresent(f,'GRUPPO')?[f.GRUPPO?'Gruppo: '+f.GRUPPO:'',f['NOTE GRUPPO'],...['PEDIVELLA','CORONE','CASSETTA','DISCO ANTERIORE','DISCO POSTERIORE'].filter(k=>!componentNotPresent(f,k)).flatMap(k=>[f[k]?k+': '+f[k]:'',f['NOTE '+k]||''])].filter(Boolean).join('\n'):''].filter(Boolean).join('\n'),
  [['Operativo',operationalLabel(f.S)],['Telaio',f['STATO TELAIO']],['Scatola',box?f.STATO:'']].filter(([,v])=>text(v)).map(([k,v])=>k+': '+v).join('\n'),
  [text(f['ATTENZIONE - NOTA SINTETICA']),missing?'MATERIALE MANCANTE\n'+[activeMaterials(materials,record.id).filter(m=>m.material_status==='missing'&&!componentNotPresent(f,m.component_key)).map(m=>conciseMaterialRow(m,f)).join('\n')||currentMissingText(record),legacyAlertHidden(record)?'':legacyMissingText(record)].filter(Boolean).join('\n'):'',cancelled(f)?'ANNULLATO':''].filter(Boolean).join('\n')
 ]};
}
export async function createOrderListPdf(records,{materials=[],logoSvg='',now=new Date(),libraries,onProgress=()=>{},isCancelled=()=>false}={}){
 if(!Array.isArray(records)||!records.length)throw Error('Seleziona almeno un ordine.');
 const {pdf:P,fontkit}=libraries||await loadPdfLibraries(),doc=await P.PDFDocument.create();doc.registerFontkit(fontkit);
 const master=await P.PDFDocument.load(Uint8Array.from(atob(DOCUMENT_TEMPLATES.scheda),c=>c.charCodeAt(0))),fonts=master.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const regular=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Regular'))).decode(),{subset:false}),bold=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Bold'))).decode(),{subset:false});
 const chars=new Set(regular.getCharacterSet()),safe=v=>[...text(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\t/g,' ')].map(c=>c==='\n'||c==='\r'||chars.has(c.codePointAt(0))?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
 const W=841.89,H=595.28,M=30,CW=W-2*M,widths=[80,175,195,190,CW-640],lh=12,size=9;
 const C={ink:P.rgb(.1,.19,.22),muted:P.rgb(.34,.42,.45),green:P.rgb(0,.39,.3),pale:P.rgb(.94,.97,.96),line:P.rgb(.8,.86,.85),white:P.rgb(1,1,1),warn:P.rgb(.67,.22,.07),cancel:P.rgb(.22,.26,.3)};
 const paths=[...logoSvg.matchAll(/<path\s[^>]*d="([^"]+)"/g)].map(m=>m[1]);let page,y;const pages=[];
 const draw=(value,x,top,{b=false,color=C.ink,fontSize=size}={})=>page.drawText(safe(value),{x,y:H-top-fontSize,font:b?bold:regular,size:fontSize,color});
 const wrap=(value,width,b=false)=>{const f=b?bold:regular,lines=[];for(const paragraph of safe(value).split(/\r?\n/)){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(f.widthOfTextAtSize(word,size)>width){if(line)lines.push(line);line='';for(const c of word){if(line&&f.widthOfTextAtSize(line+c,size)>width){lines.push(line);line='';}line+=c;}}else if(line&&f.widthOfTextAtSize(line+' '+word,size)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}return lines;};
 const newPage=()=>{page=doc.addPage([W,H]);pages.push(page);page.drawRectangle({x:0,y:H-6,width:W,height:6,color:C.green});if(paths.length)for(const path of paths)page.drawSvgPath(path,{x:M,y:H-22,scale:.4,color:C.ink});else draw('OFFICINE MATTIO',M,22,{b:true,fontSize:15});draw('RIEPILOGO ORDINI',W-M-217,22,{b:true,fontSize:18,color:C.green});draw(records.length+' ordini selezionati · dati principali',W-M-217,47,{fontSize:9,color:C.muted});y=77;page.drawRectangle({x:M,y:H-y-25,width:CW,height:25,color:C.green});let x=M;for(const [i,label]of ['ORDINE / DATA','CLIENTE / AGENTE','BICI / TELAIO / GRUPPO','STATI','NOTE / MATERIALE MANCANTE'].entries()){draw(label,x+7,y+7,{b:true,fontSize:8,color:C.white});x+=widths[i];}y+=25;};
 newPage();for(const[index,record]of records.entries()){
  if(isCancelled())throw Error('Preparazione PDF annullata.');const row=compactOrderData(record,materials),lines=row.cells.map((value,i)=>wrap(value,widths[i]-14,i===0)),count=Math.max(...lines.map(c=>c.length)),maxLines=Math.floor((H-42-102-14)/lh);let offset=0;
  const wholeHeight=count*lh+14;if(count<=maxLines&&y+wholeHeight>H-42)newPage();
  while(offset<count){let room=Math.floor((H-42-y-14)/lh);if(room<1){newPage();room=Math.floor((H-42-y-14)/lh);}const n=Math.min(room,count-offset),height=n*lh+14,bg=row.cancelled?C.cancel:index%2===0?C.pale:C.white;page.drawRectangle({x:M,y:H-y-height,width:CW,height,color:bg});let x=M;
   for(let i=0;i<lines.length;i++){const segment=lines[i].slice(offset,offset+n);if(i===0&&offset>0&&segment.length===0)segment.push('#'+row.number+' (continua)');for(const[j,line]of segment.entries())draw(line,x+7,y+7+j*lh,{b:i===0,color:row.cancelled?C.white:i===0?C.green:i===4&&row.missing?C.warn:C.ink});page.drawLine({start:{x,y:H-y},end:{x,y:H-y-height},thickness:.4,color:C.line});x+=widths[i];}
   page.drawLine({start:{x:M,y:H-y-height},end:{x:W-M,y:H-y-height},thickness:.6,color:C.line});page.drawLine({start:{x:W-M,y:H-y},end:{x:W-M,y:H-y-height},thickness:.4,color:C.line});y+=height;offset+=n;if(offset<count)newPage();
  }
  onProgress(index+1,records.length);if(index%15===14)await new Promise(resolve=>setTimeout(resolve,0));
 }
 const stamp=now.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});for(const[i,p]of pages.entries()){page=p;draw('Officine Mattio · '+stamp,M,H-27,{fontSize:8,color:C.muted});draw('Pagina '+(i+1)+' / '+pages.length,W-M-90,H-27,{fontSize:8,color:C.muted});}
 doc.setTitle('Riepilogo ordini - elenco compatto');doc.setAuthor('Officine Mattio');doc.setCreationDate(now);return doc.save();
}
