/** Responsabilità del modulo: Report A4 orizzontale delle statistiche filtrate, con dettagli e continuazioni.
 * API principali: createComponentStatsPdf. Font completi, testi integrali e nessun dato extra d’ordine.
 */
import {loadPdfLibraries} from './order-pdf.js';
import {DOCUMENT_TEMPLATES} from './document-templates.js';
const quantity=n=>Number(n).toLocaleString('it-IT',{maximumFractionDigits:10});
export async function createComponentStatsPdf(report,{libraries,isCancelled=()=>false}={}){
 const{pdf:P,fontkit}=libraries||await loadPdfLibraries(),doc=await P.PDFDocument.create();doc.registerFontkit(fontkit);
 const master=await P.PDFDocument.load(Uint8Array.from(atob(DOCUMENT_TEMPLATES.scheda),c=>c.charCodeAt(0))),fonts=master.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const regular=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Regular'))).decode(),{subset:false}),bold=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Bold'))).decode(),{subset:false});
 const chars=new Set(regular.getCharacterSet()),safe=v=>[...String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\t/g,' ')].map(c=>c==='\n'||c==='\r'||chars.has(c.codePointAt(0))?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
 const W=841.89,H=595.28,M=30,CW=W-2*M,BOTTOM=H-42,C={ink:P.rgb(.09,.18,.22),muted:P.rgb(.38,.44,.46),green:P.rgb(.02,.32,.26),pale:P.rgb(.94,.97,.96),line:P.rgb(.79,.85,.83),white:P.rgb(1,1,1),red:P.rgb(.68,.22,.14),amber:P.rgb(.64,.41,.08)},pages=[];let page,y,section='RISULTATI FILTRATI';
 const stamp=new Date(report.generatedAt).toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const draw=(v,x,top,{size=9,b=false,color=C.ink}={})=>page.drawText(safe(v),{x,y:H-top-size,size,font:b?bold:regular,color});
 const rect=(x,top,width,height,color)=>page.drawRectangle({x,y:H-top-height,width,height,color});
 const wrap=(v,width,{size=9,b=false}={})=>{const f=b?bold:regular,lines=[];for(const paragraph of safe(v).split(/\r?\n/)){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(f.widthOfTextAtSize(word,size)>width){if(line)lines.push(line);line='';for(const char of word){if(line&&f.widthOfTextAtSize(line+char,size)>width){lines.push(line);line='';}line+=char;}}else if(line&&f.widthOfTextAtSize(line+' '+word,size)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}return lines;};
 const check=()=>{if(isCancelled())throw Object.assign(Error('Preparazione PDF annullata.'),{name:'AbortError'});};
 const newPage=()=>{check();page=doc.addPage([W,H]);pages.push(page);rect(0,0,W,6,C.green);draw('OFFICINE MATTIO',M,20,{size:11,b:true,color:C.green});draw('STATISTICHE COMPONENTI',M,42,{size:21,b:true});draw(section,M,73,{size:8,b:true,color:C.muted});draw(stamp,W-M-100,23,{size:8,color:C.muted});y=97;};
 const paragraph=(value,{size=9,b=false,color=C.ink,width=CW,gap=8}={})=>{for(const line of wrap(value,width,{size,b})){if(y+size+5>BOTTOM)newPage();draw(line,M,y,{size,b,color});y+=size+4;}y+=gap;};
 const ensure=height=>{if(y+height>BOTTOM)newPage();};
 const table=async(headers,widths,rows,{numeric=[],warn=-1,context=''}={})=>{
  const header=()=>{if(context){ensure(70);paragraph(context,{size:8,b:true,color:C.muted,gap:3});}const lines=headers.map((v,i)=>wrap(v,widths[i]-12,{size:8,b:true})),height=Math.max(...lines.map(a=>a.length))*11+14;ensure(height+28);rect(M,y,CW,height,C.green);let x=M;for(const[i,cell]of lines.entries()){for(const[j,line]of cell.entries())draw(line,x+6,y+7+j*11,{size:8,b:true,color:C.white});x+=widths[i];}y+=height;};
  header();for(const[index,cells]of rows.entries()){check();const lines=cells.map((v,i)=>wrap(v,widths[i]-12,{b:i===0})),count=Math.max(...lines.map(a=>a.length)),whole=count*12+14;let offset=0;
   if(whole<=BOTTOM-145&&y+whole>BOTTOM){newPage();header();}
   while(offset<count){let room=Math.floor((BOTTOM-y-14)/12);if(room<1){newPage();header();room=Math.floor((BOTTOM-y-14)/12);}const n=Math.min(room,count-offset),height=n*12+14;rect(M,y,CW,height,index%2===0?C.pale:C.white);let x=M;
    for(const[i,cell]of lines.entries()){const segment=cell.slice(offset,offset+n);if(i===0&&offset>0&&!segment.length)segment.push(cell[0]);for(const[j,line]of segment.entries()){const f=i===0?bold:regular;const px=numeric.includes(i)?x+widths[i]-6-f.widthOfTextAtSize(safe(line),9):x+6;draw(line,px,y+7+j*12,{b:i===0,color:i===warn?C.red:C.ink});}page.drawLine({start:{x,y:H-y},end:{x,y:H-y-height},thickness:.4,color:C.line});x+=widths[i];}
    page.drawLine({start:{x:W-M,y:H-y},end:{x:W-M,y:H-y-height},thickness:.4,color:C.line});page.drawLine({start:{x:M,y:H-y-height},end:{x:W-M,y:H-y-height},thickness:.6,color:C.line});y+=height;offset+=n;if(offset<count){newPage();header();}
   }
   if(index%20===19){await new Promise(resolve=>setTimeout(resolve,0));check();}
  }
 };
 newPage();const gap=10,card=(CW-3*gap)/4,metrics=[['Totale da reperire + mancanti',report.totals.toSource,C.red],['Totale presenti',report.totals.present,C.green],['Mancante',report.totals.missing,C.red],['Da reperire · senza scatola',report.totals.procure,C.amber]];
 for(const[i,[label,value,color]]of metrics.entries()){const x=M+i*(card+gap);rect(x,y,card,64,C.pale);rect(x,y,3,64,color);draw(label,x+13,y+10,{size:9,b:true,color});draw(quantity(value),x+13,y+27,{size:24,b:true,color});}y+=79;
 const count=(n,one,many)=>n+' '+(n===1?one:many);
 paragraph(count(report.rows.length,'combinazione componente / modello / gruppo','combinazioni componente / modello / gruppo')+' · '+count(report.orderCount,'ordine con componenti','ordini con componenti')+' · '+count(report.scopeOrders,'ordine nel perimetro','ordini nel perimetro'),{b:true,color:C.muted});
 paragraph('FILTRI APPLICATI',{size:8,b:true,color:C.green,gap:3});for(const filter of report.filters.length?report.filters:['Tutti gli ordini e tutti i componenti'])paragraph(filter,{size:8,gap:2});y+=7;
 paragraph('Quantità per componente, modello e tipo di gruppo',{size:12,b:true,color:C.green});
 if(!report.rows.length)paragraph('Nessun componente corrisponde ai filtri.');else await table(['Componente','Tipo di gruppo','Modello / specifica','Mancante','Presente','Da reperire\nsenza scatola','Ordini'],[105,105,262,75,78,85,CW-710],report.rows.map(r=>[String(r.index).padStart(2,'0')+' · '+r.label,r.group||'—',r.model+(r.wheel?' · Ruota associata: '+r.wheel:''),quantity(r.missing),quantity(r.present),quantity(r.procure),String(new Set(r.orders.map(o=>o.orderId)).size)]),{numeric:[3,4,5,6],warn:3});
 y+=17;section='CRITERI DI CONTEGGIO';ensure(70);paragraph('Criteri di conteggio',{size:11,b:true,color:C.green});paragraph('Mancanza esplicita sul componente prioritaria; altrimenti scatola fatta, GIÀ MONTATO, DEL CLIENTE o GIÀ REPERITO = presente, anche senza scatola. Per montati e del cliente il modello è facoltativo; gli altri componenti indicati senza scatola sono da reperire. Annullati e NON PRESENTE esclusi. Ruote in coppie; quantità registrata o 1 per ordine. Gruppo e parti restano voci distinte.',{size:8,color:C.muted});
 if(report.rows.length){section='DETTAGLIO ORDINI';y+=10;ensure(130);paragraph('Dettaglio degli ordini corrispondenti',{size:16,b:true,color:C.green});
  for(const row of report.rows){check();ensure(100);paragraph(String(row.index).padStart(2,'0')+' · '+row.label+' · '+row.model+(row.wheel?' · Ruota associata: '+row.wheel:'')+(row.group?' · '+row.group:''),{size:10,b:true,gap:10});
   await table(['Ordine','Tipo ordine','Quantità','Stato telaio','Agente','Disponibilità','Note'],[60,85,50,120,100,110,CW-525],row.orders.map(o=>['#'+(o.number||'—'),o.orderType||'Non indicato',quantity(o.quantity),o.frameStatus||'—',o.agent||'—',({missing:'Mancante',present:'Presente',procure:'Da reperire · senza scatola'})[o.bucket]||o.bucket,[o.note,o.wheel?'Ruota associata: '+o.wheel+' · Stato ruota: '+o.wheelStatus+(o.wheelNote?' · '+o.wheelNote:''):''].filter(Boolean).join('\n')||'—']),{numeric:[2],context:'Componente '+String(row.index).padStart(2,'0')+' · '+row.label});y+=16;
  }
 }
 check();for(const[i,p]of pages.entries()){page=p;page.drawLine({start:{x:M,y:32},end:{x:W-M,y:32},thickness:.6,color:C.line});draw('Officine Mattio · Dati filtrati al '+stamp,M,H-25,{size:7,color:C.muted});draw('Pagina '+(i+1)+' / '+pages.length,W-M-75,H-25,{size:7,color:C.muted});}
 doc.setTitle('Statistiche componenti - risultati filtrati');doc.setAuthor('Officine Mattio');doc.setCreationDate(new Date(report.generatedAt));return doc.save();
}
