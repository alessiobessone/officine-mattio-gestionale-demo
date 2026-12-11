/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-summary-pdf.
 * API principali: summaryOrderData, createSelectedOrdersPdf.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {componentSituationGroups,COMPONENT_OVERVIEW_STYLES,COMPONENT_OVERVIEW_LEGEND} from './component-overview-layout.js';
import {componentIcon,sectionIcon} from './icons.js';
import {componentSituationData} from './component-overview.js';
import {loadPdfLibraries} from './order-pdf.js';
import {DOCUMENT_TEMPLATES} from './document-templates.js';
import {visibleComponentKeys} from './order-sections.js';
import {componentNotPresent} from './component-presence.js';
import {componentAlreadyMounted} from './component-mounted.js';
import {componentModelPending} from './component-model-choice.js';
import {orderNotesProjection} from './order-notes.js';
import {componentAlreadyProcured,procuredField} from './component-procured.js';
import {componentCustomerSupplied} from './customer-components.js';
import {componentUsed} from './used-components.js';
import {componentDisplayValue as componentValue} from './assembly-components.js';
import {assemblyCheckState} from './assembly-checks.js';
import {assemblySummary} from './assembly-summary.js';
import {materialLabel,conciseMaterialDescription,conciseStoredMaterial,activeMaterials,currentMissingText,legacyMissingText,legacyAlertHidden} from './material-management.js';
import {operationalLabel} from './operational-status.js';
import {cancelled,isoDate,ORDER_COMPONENTS,normField,amount} from './domain.js';
import {boxCreated} from './box-state.js';

const text=v=>String(v??'').trim();
const date=v=>{const d=isoDate(v);return /^\d{4}-\d{2}-\d{2}$/.test(d)?d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4):text(v);};
export function summaryOrderData(record,materials=[],{showMoney=false}={}){
 const f=record.fields||{},active=activeMaterials(materials,record.id),checks=assemblyCheckState(f,record,active);
 const components=[...visibleComponentKeys(f,record,active)].filter(k=>(k==='GRUPPO'||ORDER_COMPONENTS.includes(k))&&!componentNotPresent(f,k)).map(key=>{
  const value=componentValue(f,key),note=text(f['NOTE '+key]),m=active.find(m=>m.component_key===key);
  const flags=[componentCustomerSupplied(f,key)?'DEL CLIENTE':'',componentAlreadyProcured(f,key)?'GIÀ REPERITO':'',componentUsed(f,key)?'(U)':'',record.component_substitutions?.[key]?.last?'(S)':'',componentAlreadyMounted(f,key)?'GIÀ MONTATO':'',componentModelPending(f,key)&&!componentAlreadyMounted(f,key)?'MODELLO DA SCEGLIERE':''];
  const missing=checks.components[key]?.missing||m?.material_status==='missing';
  return {populated:!!(text(f[key])||note||flags.some(Boolean)||missing||m?.material_status==='arrived'),label:materialLabel(key,f),value:[text(value),note,...flags].filter(Boolean).join(' | '),status:missing?'MANCA':m?.material_status==='arrived'?'ARRIVATO':'',missing};
 }).filter(c=>c.populated&&(c.value||c.status));
 const missing=cancelled(f)?[]:active.filter(m=>m.material_status==='missing'&&!componentNotPresent(f,m.component_key)).map(m=>m.component_key?conciseMaterialDescription(m.component_key,{...f,__GROUP_PRESENT:record.group_present},m.quantity):conciseStoredMaterial(m.description)).filter(Boolean);
 if(!cancelled(f)&&!missing.length&&currentMissingText(record))missing.push(currentMissingText(record));
 const legacy=!legacyAlertHidden(record)?legacyMissingText(record):'';
 const facts=[['Data ordine',date(f.DATA)],['Agente',f.AGENTE],['Modello',f.MODELLO],['Telaio',f.TELAIO],['Taglia',f.TG],['MEXAL',f.OC],['Scatola creata',['BICI COMPLETA','KIT TELAIO'].includes(normField('TIPO',f.TIPO))?(boxCreated(f)?'Sì':'No'):''],['Montaggio / imballaggio',f['MONT/IMBAL']],['Bici già montata',f['BICI GIA MONTATA']&&f['BICI GIA MONTATA']!=='NO'?f['BICI GIA MONTATA']:'']].filter(([,v])=>text(v));
 if(showMoney&&text(f['IMPORTO TOTALE ORDINE']))facts.push(['Importo ordine',amount(f['IMPORTO TOTALE ORDINE'])===null?f['IMPORTO TOTALE ORDINE']:new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(amount(f['IMPORTO TOTALE ORDINE'])/100)]);
 return {number:text(f.ORDINE)||'Senza numero',client:text(f.CLIENTE)||'Cliente non indicato',type:text(f.TIPO),cancelled:cancelled(f),facts,states:[['Stato montaggio',operationalLabel(f.S)],['Stato telaio',f['STATO TELAIO']],['Stato scatola',f.STATO]].filter(([,v])=>text(v)),priority:text(f['ATTENZIONE - NOTA SINTETICA']),notes:[text(orderNotesProjection(f).NOTE),f['NOTE S']?'Stato montaggio: '+f['NOTE S']:'',f['NOTE STATO']?'Stato scatola: '+f['NOTE STATO']:''].filter(Boolean).join('\n'),assembly:assemblySummary(f,{},record),components,missing,legacy:legacy&&legacy!==currentMissingText(record)?legacy:''};
}

/** Documento per l’agente: solo situazione operativa, senza importi o attività personali. */
export function agentOrderSituationData(record,materials=[]){
 const result=summaryOrderData(record,materials,{showMoney:false}),f=record.fields||{};
 result.states=[['Stato montaggio',operationalLabel(f.S)||'Non indicato'],['Stato telaio',f['STATO TELAIO']||'Non indicato'],['Stato scatola',f.STATO||'Non indicato'],['Stato Kreta',f['STATO KRETA']||'Non indicato']];
 if(text(f.DELIVERY))result.facts.push(['Consegna prevista',date(f.DELIVERY)]);
 result.notes=[result.notes,...['STATO TELAIO','STATO KRETA'].filter(k=>text(f['NOTE '+k])).map(k=>k+': '+f['NOTE '+k])].filter(Boolean).join('\n');
 return result;
}

export async function createSelectedOrdersPdf(records,{materials=[],todos=[],showMoney=false,agentSituation=false,logoSvg='',now=new Date(),libraries,onProgress=()=>{},isCancelled=()=>false}={}){
 if(!Array.isArray(records)||!records.length)throw Error('Seleziona almeno un ordine.');
 const {pdf:P,fontkit}=libraries||await loadPdfLibraries(),doc=await P.PDFDocument.create();doc.registerFontkit(fontkit);
 const master=await P.PDFDocument.load(Uint8Array.from(atob(DOCUMENT_TEMPLATES.scheda),c=>c.charCodeAt(0)));
 const fonts=master.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const regular=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Regular'))).decode(),{subset:false});
 const bold=await doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of('Bold'))).decode(),{subset:false});
 const chars=new Set(regular.getCharacterSet()),safe=v=>[...text(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\t/g,' ')].map(c=>c==='\n'||c==='\r'||chars.has(c.codePointAt(0))?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('');
 const C={ink:P.rgb(.1,.2,.18),muted:P.rgb(.36,.43,.45),green:P.rgb(0,.39,.29),light:P.rgb(.94,.97,.96),line:P.rgb(.81,.87,.85),red:P.rgb(.65,.16,.1),redBg:P.rgb(1,.94,.91),amber:P.rgb(.46,.31,.08)};
 const W=595.28,H=841.89,M=38,CW=W-M*2,info=[],paths=[...logoSvg.matchAll(/<path\s[^>]*d="([^"]+)"/g)].map(m=>m[1]);let page,y,contentTop,order,index=0,continued=0;
 const draw=(value,x,top,{size=10,b=false,color=C.ink}={})=>page.drawText(safe(value),{x,y:H-top-size,font:b?bold:regular,size,color});
 const rule=(top)=>page.drawLine({start:{x:M,y:H-top},end:{x:W-M,y:H-top},thickness:.6,color:C.line});
 const wrap=(value,width,size=10,b=false)=>{const font=b?bold:regular,lines=[];for(const paragraph of safe(value).split(/\r?\n/)){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(font.widthOfTextAtSize(word,size)>width){if(line){lines.push(line);line='';}for(const char of word){if(line&&font.widthOfTextAtSize(line+char,size)>width){lines.push(line);line='';}line+=char;}}else if(line&&font.widthOfTextAtSize(line+' '+word,size)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}return lines;};
 const newPage=()=>{
  page=doc.addPage([W,H]);info.push({page,number:order.number,index});
  page.drawRectangle({x:0,y:H-7,width:W,height:7,color:C.green});
  if(paths.length)for(const path of paths)page.drawSvgPath(path,{x:M,y:H-27,scale:.48,color:C.ink});else draw('OFFICINE MATTIO',M,27,{size:16,b:true});
  draw(agentSituation?'SITUAZIONE ORDINE':records.length===1?'DETTAGLIO ORDINE':'RIEPILOGO ORDINI',W-M-153,29,{size:10,b:true,color:C.green});draw(agentSituation?'PER AGENTE':'Ordine '+(index+1)+' di '+records.length,W-M-153,44,{size:8,color:C.muted});
  draw('ORDINE #'+order.number+(continued?' · continua':''),M,77,{size:21,b:true});
  const title=wrap(order.client,CW,12,true);let top=106;for(const line of title.slice(0,2)){draw(line,M,top,{size:12,b:true});top+=16;}
  if(title.length>2){draw('Vedi cliente nei dati ordine',M,top,{size:8,color:C.muted});top+=14;}
  if(order.type){draw(order.type,M,top+2,{size:9,color:C.muted});top+=18;}y=top+14;contentTop=y;rule(y-4);continued++;
 };
 const ensure=h=>{if(y+h>H-57)newPage();};
 const section=(title,firstHeight=30)=>{ensure(32+firstHeight);draw(title.toUpperCase(),M,y,{size:9,b:true,color:C.green});y+=18;};
 const paragraph=(title,value,{alert=false}={})=>{if(!text(value))return;const lines=wrap(value,CW-20,9.5),lineH=13;section(title,Math.min(lines.length,2)*lineH+14);let at=0;while(at<lines.length){ensure(32);const n=Math.min(lines.length-at,Math.max(1,Math.floor((H-67-y)/lineH))),height=n*lineH+10;page.drawRectangle({x:M,y:H-y-height,width:CW,height,color:alert?C.redBg:C.light});for(let i=0;i<n;i++)draw(lines[at+i],M+10,y+5+i*lineH,{size:9.5,color:alert?C.red:C.ink});y+=height+7;at+=n;if(at<lines.length){newPage();section(title+' · continua',28);}}};
 const situation=record=>{
  const parts=componentSituationData(record.fields,activeMaterials(materials,record.id),record.group_present,record);
  if(!parts.length)return;
  const rgb=hex=>P.rgb(...hex.replace('#','').match(/../g).map(n=>parseInt(n,16)/255)),white=P.rgb(1,1,1),gridBg=rgb('#f4f7fb');
  const rounded=(x,top,w,h,color,border=color,r=5)=>page.drawSvgPath(`M ${r} 0 H ${w-r} Q ${w} 0 ${w} ${r} V ${h-r} Q ${w} ${h} ${w-r} ${h} H ${r} Q 0 ${h} 0 ${h-r} V ${r} Q 0 0 ${r} 0 Z`,{x,y:H-top,color,borderColor:border,borderWidth:.6});
  const pictogram=(svg,x,top,color,size=12)=>{const scale=size/24;for(const tag of svg.matchAll(/<(path|circle|ellipse|rect)\b([^>]*)\/?>/g)){const a=Object.fromEntries([...tag[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));if(tag[1]==='path')page.drawSvgPath(a.d,{x,y:H-top,scale,borderColor:color,borderWidth:1.65});else if(tag[1]==='rect')page.drawRectangle({x:x+Number(a.x)*scale,y:H-top-(Number(a.y)+Number(a.height))*scale,width:Number(a.width)*scale,height:Number(a.height)*scale,borderColor:color,borderWidth:.7});else page.drawEllipse({x:x+Number(a.cx)*scale,y:H-top-Number(a.cy)*scale,xScale:Number(a.rx||a.r)*scale,yScale:Number(a.ry||a.r)*scale,borderColor:color,borderWidth:.7});}};
  const heading=continued=>{
   ensure(102);draw('SITUAZIONE COMPONENTI'+(continued?' · continua':''),M,y,{size:11,b:true,color:rgb('#1c3450')});
   const count=String(parts.length);rounded(W-M-28,y-1,28,17,rgb('#1c3450'));draw(count,W-M-20,y+2,{size:9,b:true,color:rgb('#d5ff45')});y+=25;
   for(const [i,[status,label]]of COMPONENT_OVERVIEW_LEGEND.entries()){const x=M+(i%3)*(CW/3),top=y+Math.floor(i/3)*16;page.drawCircle({x:x+3,y:H-top-5,size:2.5,color:rgb(COMPONENT_OVERVIEW_STYLES[status].accent)});draw(label,x+11,top,{size:7.5,color:C.muted});}y+=Math.ceil(COMPONENT_OVERVIEW_LEGEND.length/3)*16+7;
  };
  const nextPage=()=>{newPage();heading(true);};
  heading(false);
  const rail=91,gap=6,pad=7,width=(CW-rail-pad*2-gap*2)/3,lh=10.5;
  for(const group of componentSituationGroups(parts)){
   const color=rgb(group.color),alerts=[['missing','mancanti'],['incomplete','da indicare'],['model-pending','da scegliere']].map(([status,label])=>({status,count:group.components.filter(c=>c.status===status).length,label})).filter(a=>a.count);
   const rows=[];
   for(let at=0;at<group.components.length;at+=3)rows.push(group.components.slice(at,at+3).map(c=>{
    const style=COMPONENT_OVERVIEW_STYLES[c.status]||COMPONENT_OVERVIEW_STYLES.available,ink=rgb(style.text),body=[];
    const add=(value,options={})=>{if(text(value))for(const t of wrap(value,width-18,8,!!options.b))body.push({t,color:ink,...options});};
    if(c.status!=='procured')add(c.stateLabel,{b:true,color:c.status==='missing'?rgb(style.accent):ink});
    if(c.procured&&c.status!=='not-planned')add('GIÀ REPERITO',{badge:true,b:true,color:white,background:rgb('#008544')});
    if(c.customer&&c.status!=='not-planned')add('DEL CLIENTE',{badge:true,b:true,color:white,background:rgb('#007eae')});
    if(c.replaced)add('SOSTITUITO',{b:true});if(c.used)add('USATO',{b:true});
    if(componentAlreadyMounted(record.fields,c.key)&&c.status==='missing')add('GIÀ MONTATO',{b:true});
    if(componentModelPending(record.fields,c.key)&&c.status==='missing')add('MODELLO DA SCEGLIERE',{b:true});
    add(c.value,{b:true});if(c.note)add('Nota: '+c.note,{color:c.status==='not-planned'?white:rgb('#536672')});
    return {c,style,ink,body,title:wrap(c.label,width-34,8,true)};
   }));
   const railMinimum=Math.max(86,32+wrap(group.title,rail-18,8.5,true).length*12+19+alerts.reduce((sum,a)=>sum+wrap(a.count+' '+(a.status==='missing'&&a.count===1?'mancante':a.label),rail-24,6.5,true).length*9+9,0)+5);
   let rowIndex=0,offset=0,fragment=0;
   while(rowIndex<rows.length){
    if(H-63-y<railMinimum+pad)nextPage();
    let budget=H-63-y;const blocks=[];let height=pad;
    while(rowIndex<rows.length){
     const row=rows[rowIndex],header=Math.max(...row.map(c=>c.title.length))*lh+6+(offset?9:0),remaining=Math.max(...row.map(c=>c.body.length))-offset;
     const fullHeight=header+Math.max(0,remaining)*lh+12;
     // Keep ordinary cards on one page; split only cards taller than a fresh page.
     const freshCapacity=H-63-contentTop-64-pad*2-gap;
     if(fullHeight<=freshCapacity&&height+fullHeight+gap+pad>budget&&(blocks.length||y>contentTop+65)){if(blocks.length)break;nextPage();budget=H-63-y;height=pad;continue;}
     const fit=Math.floor((H-63-y-height-header-12-gap-pad)/lh);
     if(fit<1){if(blocks.length)break;nextPage();budget=H-63-y;height=pad;continue;}
     const n=Math.min(Math.max(0,remaining),fit),cardHeight=header+n*lh+12;
     blocks.push({row,offset,n,header,top:height,height:cardHeight});height+=cardHeight+gap;
     if(n<remaining){offset+=n;break;}rowIndex++;offset=0;
    }
    height=Math.max(railMinimum,height-gap+pad);
    rounded(M,y,CW,height,gridBg,color);rounded(M,y,rail,height,color,color);
    pictogram(sectionIcon(group.title),M+9,y+10,white,14);
    let gy=y+32;for(const line of wrap(group.title,rail-18,8.5,true)){draw(line,M+9,gy,{size:8.5,b:true,color:white});gy+=12;}
    draw(String(group.components.length)+' componenti'+(fragment?' · continua':''),M+9,gy+2,{size:6.8,color:white});gy+=19;
    for(const alert of alerts){const label=alert.count+' '+(alert.status==='missing'&&alert.count===1?'mancante':alert.label);const lines=wrap(label,rail-24,6.5,true);if(gy+lines.length*9+6>y+height-5)break;rounded(M+7,gy,rail-14,lines.length*9+5,white);lines.forEach((line,i)=>draw(line,M+12,gy+2+i*9,{size:6.5,b:true,color:rgb(COMPONENT_OVERVIEW_STYLES[alert.status].accent)}));gy+=lines.length*9+9;}
    for(const block of blocks)for(const [col,item]of block.row.entries()){
     const x=M+rail+pad+col*(width+gap),top=y+block.top;
     rounded(x,top,width,block.height,rgb(item.style.background),rgb(item.style.accent));
     page.drawRectangle({x:x+1,y:H-top-block.height+4,width:2,height:block.height-8,color:rgb(item.style.accent)});
     pictogram(componentIcon(item.c.key),x+7,top+7,item.ink,12);
     item.title.forEach((line,i)=>draw(line,x+24,top+7+i*lh,{size:8,b:true,color:item.ink}));
     if(block.offset)draw('continua',x+8,top+block.header-7,{size:6,color:item.ink});
     item.body.slice(block.offset,block.offset+block.n).forEach((line,i)=>{const lineTop=top+block.header+4+i*lh;if(line.badge)rounded(x+7,lineTop-1,Math.min(width-14,bold.widthOfTextAtSize(safe(line.t),7)+9),10,line.background);draw(line.t,x+9,lineTop,{size:line.badge?7:8,b:line.b,color:line.color});});
     if(item.c.customer&&item.c.status!=='not-planned')page.drawRectangle({x:x+5,y:H-top-block.height+1,width:width-10,height:2,color:rgb('#00a8d6')});
    }
    y+=height+10;fragment++;
    if(rowIndex<rows.length)nextPage();
   }
  }
 };
 const table=(title,rows)=>{if(!rows.length)return;const lh=12;section(title,46);
  const header=()=>{page.drawRectangle({x:M,y:H-y-22,width:CW,height:22,color:C.green});draw('COMPONENTE',M+8,y+5,{size:8,b:true,color:P.rgb(1,1,1)});draw('SPECIFICA / NOTE',M+144,y+5,{size:8,b:true,color:P.rgb(1,1,1)});y+=22;};header();
  for(const row of rows){const label=wrap(row.label,125,9,true),value=wrap([row.status,row.value].filter(Boolean).join(' · '),CW-154,9);let at=0;const count=Math.max(label.length,value.length);let height=count*lh+9;if(height<=H-220&&y+height>H-57){newPage();section(title+' · continua',46);header();}
   while(at<count){const n=Math.min(count-at,Math.max(1,Math.floor((H-69-y)/lh)));height=n*lh+9;if(y+height>H-57){newPage();section(title+' · continua',46);header();continue;}page.drawRectangle({x:M,y:H-y-height,width:CW,height,color:row.missing?C.redBg:C.light});for(let i=0;i<n;i++){if(label[at+i])draw(label[at+i],M+8,y+5+i*lh,{size:9,b:true,color:row.missing?C.red:C.ink});if(value[at+i])draw(value[at+i],M+144,y+5+i*lh,{size:9,color:row.missing?C.red:C.ink});}y+=height;rule(y);at+=n;if(at<count){newPage();section(title+' · continua',46);header();}}
  }y+=15;
 };
 for(index=0;index<records.length;index++){
  if(isCancelled())throw Error('Preparazione PDF annullata.');
  const record=records[index];order=agentSituation?agentOrderSituationData(record,materials):summaryOrderData(record,materials,{showMoney});continued=0;newPage();
  if(order.cancelled)paragraph('Ordine annullato','ANNULLATO',{alert:true});
  for(let offset=0;offset<order.states.length;offset+=3){const width=(CW-16)/3,cells=order.states.slice(offset,offset+3).map(([label,value])=>({label,lines:wrap(value,width-16,9,true)})),height=25+Math.max(...cells.map(c=>c.lines.length))*12;ensure(height);for(const [n,c]of cells.entries()){const x=M+n*(width+8);page.drawRectangle({x,y:H-y-height,width,height,color:C.light});draw(c.label.toUpperCase(),x+8,y+7,{size:7,color:C.muted});c.lines.forEach((line,j)=>draw(line,x+8,y+21+j*12,{size:9,b:true}));}y+=height+15;}
  // Paired facts stay together, while long values retain all their lines.
  if(wrap(order.client,CW,12,true).length>2)paragraph('Cliente',order.client);
  section('Dati ordine',35);for(let i=0;i<order.facts.length;i+=3){const cells=order.facts.slice(i,i+3).map(([k,v])=>({label:k,lines:wrap(v,(CW-40)/3,10,true)})),height=22+Math.max(...cells.map(c=>c.lines.length))*13;if(height>H-250){for(const c of cells)paragraph(c.label,c.lines.join('\n'));continue;}ensure(height);for(const [n,c]of cells.entries()){const x=M+n*(CW+12)/3;draw(c.label.toUpperCase(),x,y,{size:7.5,color:C.muted});c.lines.forEach((line,j)=>draw(line,x,y+13+j*13,{size:10,b:true}));}y+=height;}y+=10;
  paragraph('Da tenere presente',order.priority,{alert:true});
  if(!agentSituation)paragraph('Riepilogo montaggio',order.assembly);
  if(records.length===1)situation(record);else table('Componenti',order.components);
  if(order.missing.length)paragraph('Materiale mancante',order.missing.map(v=>'• '+v).join('\n'),{alert:true});
  if(order.legacy)paragraph('Segnalazione materiale precedente',order.legacy,{alert:true});
  paragraph('Note ordine',order.notes);
  const tasks=(agentSituation?[]:todos).filter(t=>t.order_id===record.id&&!t.deleted_at&&!t.completed_at);if(tasks.length)paragraph('Da fare',tasks.map(t=>'• '+t.title+(t.due_date?' · entro '+date(t.due_date):'')).join('\n'));
  onProgress(index+1,records.length);if(index%5===4)await new Promise(resolve=>setTimeout(resolve,0));
 }
 const stamp=now.toLocaleString('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
 for(const [i,item]of info.entries()){page=item.page;rule(H-41);draw('Officine Mattio · #'+item.number,M,H-32,{size:8,color:C.muted});draw('Generato '+stamp,M+190,H-32,{size:7,color:C.muted});draw((i+1)+' / '+info.length,W-M-45,H-32,{size:8,color:C.muted});}
 doc.setTitle(agentSituation?'Situazione ordine per agente #'+records[0].fields.ORDINE:records.length===1?'Ordine #'+records[0].fields.ORDINE:'Riepilogo di '+records.length+' ordini');doc.setAuthor('Officine Mattio');doc.setCreationDate(now);return doc.save();
}
