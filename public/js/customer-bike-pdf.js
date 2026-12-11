/** Genera la scheda cliente, con tavola vettoriale e dettagli tecnici paginati. */
import {loadPdfLibraries} from './order-pdf.js';
import {DOCUMENT_TEMPLATES} from './document-templates.js';
import {componentSituationData} from './component-overview.js';
import {drawCustomerBike} from './customer-bike-vector.js';
import {componentSituationGroups} from './component-overview-layout.js';
import {normField,cancelled} from './domain.js';
import {catalogValueLabel} from './operational-status.js';
import {italianDate} from './date-format.js';

const W=841.89,H=595.28,M=32;
const regions=[
 {title:'Sella e reggisella',group:'Sella e reggisella',side:0,slot:0,anchor:[132,19]},
 {title:'Telaio',side:0,slot:1,anchor:[152,79]},
 {title:'Trasmissione e freni',group:'GRUPPO',side:0,slot:2,anchor:[177,177]},
 {title:'Cockpit',group:'Cockpit',side:1,slot:0,anchor:[317,45]},
 {title:'Ruote e pneumatici',group:'Ruote e pneumatici',side:1,slot:1,anchor:[364,122]},
 {title:'Accessori',group:'Accessori',side:1,slot:2,anchor:[202,114]},
];
const str=value=>String(value??'').trim();
function wrap(value,font,size,width){
 const lines=[];
 for(const paragraph of value.split(/\r?\n/)){
  let line='';
  for(const word of paragraph.split(/\s+/).filter(Boolean)){
   const join=line?line+' '+word:word;
   if(font.widthOfTextAtSize(join,size)<=width){line=join;continue;}
   if(line)lines.push(line);
   line='';
   for(const char of word){
    if(line&&font.widthOfTextAtSize(line+char,size)>width){lines.push(line);line='';}
    line+=char;
   }
  }
  lines.push(line);
 }
 return lines;
}

export async function createCustomerBikePdf(record,{materials=[],libraries}={}){
 const fields=record.fields||{},type=normField('TIPO',fields.TIPO);
 if(!['BICI COMPLETA','KIT TELAIO','GARANZIA'].includes(type)||cancelled(fields))throw Error('Scheda cliente disponibile per bici completa, kit telaio e garanzia.');
 const rows=materials.filter(m=>m.order_id===record.id&&!m.cancelled&&!m.archived);
 // Physical absence is different from a specification still to be supplied.
 const parts=componentSituationData(fields,rows,record.group_present,record).filter(part=>!['missing','not-planned'].includes(part.status)).filter(part=>
  type==='BICI COMPLETA'||str(fields[part.key])||part.note||part.used||part.customer||part.replaced||
  ['missing','arrived','present','mounted','model-pending','not-planned'].includes(part.status)||
  str(fields['GRUPPO '+part.key]));
 const groups=componentSituationGroups(parts).map(group=>({...group,
  title:group.title==='GRUPPO'?'Trasmissione e freni':group.title,
  components:group.components.map(part=>{
   const quantity=Number(rows.find(m=>m.component_key===part.key)?.quantity);
   return {...part,details:[part.value==='—'?'':part.value,quantity>1?'Qtà '+quantity:'',
    ['mounted','not-planned'].includes(part.status)?part.stateLabel:'',part.customer?'Del cliente':'',part.used?'Usato':'',part.replaced?'Sostituito':''].filter(Boolean).join(' · ')};
  })}));
 const additional=rows.filter(m=>!m.component_key&&str(m.description)).map(m=>({
  label:str(m.description),details:[Number(m.quantity)>1?'Qtà '+m.quantity:'',''].filter(Boolean).join(' · '),
 }));
 if(additional.length)groups.push({title:'Materiali aggiuntivi',components:additional});
 const {pdf:P,fontkit}=libraries||await loadPdfLibraries(),doc=await P.PDFDocument.create();
 doc.registerFontkit(fontkit);
 const master=await P.PDFDocument.load(Uint8Array.from(atob(DOCUMENT_TEMPLATES.scheda),char=>char.charCodeAt(0)));
 const fonts=master.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const embed=key=>doc.embedFont(P.decodePDFRawStream(fonts.lookup(P.PDFName.of(key))).decode(),{subset:false});
 const regular=await embed('Regular'),bold=await embed('Bold'),charset=new Set(regular.getCharacterSet());
 const safe=value=>[...str(value).normalize('NFC')].map(char=>{
  const code=char.codePointAt(0);
  return char==='\n'||char==='\r'||charset.has(code)?char:char==='\t'?' ':code<32?'':'[U+'+code.toString(16).toUpperCase()+']';
 }).join('');
 const rgb=hex=>P.rgb(...[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255));
 const navy=rgb('09182a'),panel=rgb('10273c'),white=rgb('f5fbff'),cloud=rgb('a8bfd2'),cyan=rgb('79ddff'),ink=rgb('132b40'),muted=rgb('435b71'),rule=rgb('d8e5f0');
 let page=doc.addPage([W,H]);
 const text=(value,x,top,size,{font=regular,color=ink}={})=>page.drawText(safe(value),{x,y:H-top-size,size,font,color});
 const rect=(x,top,width,height,color)=>page.drawRectangle({x,y:H-top-height,width,height,color});
 const line=(x1,y1,x2,y2,color=rule,width=1)=>page.drawLine({start:{x:x1,y:H-y1},end:{x:x2,y:H-y2},color,thickness:width});
 const fit=(value,font,size,width)=>{
  const valueText=safe(value);
  if(font.widthOfTextAtSize(valueText,size)<=width)return valueText;
  let clipped='';
  for(const char of valueText){
   if(font.widthOfTextAtSize(clipped+char+'…',size)>width)break;
   clipped+=char;
  }
  return clipped+'…';
 };
 const number=str(fields.ORDINE)||'—',model=str(fields.MODELLO)||'Scheda cliente';
 const frameInfo=[['Modello',fields.MODELLO],['Taglia',fields.TG],['Numero telaio',fields.TELAIO],['Stato telaio',catalogValueLabel('STATO TELAIO',fields['STATO TELAIO'])]];
 const orderInfo=[['Ordine','#'+number],['Tipo ordine',type],['Cliente',fields.CLIENTE],['Data ordine',italianDate(fields.DATA)],['Consegna prevista',italianDate(fields.DELIVERY)],...frameInfo].filter(([,value])=>str(value));
 const brand=(dark=false)=>{
  rect(0,0,W,5,cyan);
  text('OFFICINE MATTIO',M,25,13,{font:bold,color:dark?white:ink});
 };
 rect(0,0,W,H,navy);
 brand(true);
 text(fit(model,bold,35,W-2*M),M,52,35,{font:bold,color:white});
 text(fit(type+'   /   ORDINE #'+number,regular,11,W-2*M),M,103,11,{color:cyan});
 const summary=[[fields.CLIENTE,'CLIENTE'],[italianDate(fields.DATA),'DATA ORDINE'],[fields.TG,'TAGLIA'],[fields.TELAIO,'NUMERO TELAIO']]
  .filter(([value])=>str(value));
 const summaryWidth=(W-2*M)/Math.max(summary.length,1);
 for(const [i,[value,label]] of summary.entries()){
  const x=M+i*summaryWidth;
  text(label,x,129,8,{font:bold,color:cloud});
  text(fit(value,bold,12,summaryWidth-12),x,143,12,{font:bold,color:white});
 }
 line(M,169,W-M,169,panel,1.2);
 const bike={x:196,y:H-214,scale:1.08};
 for(let i=0;i<13;i++)line(204+i*36,206,204+i*36,472,panel,.45);
 for(let i=0;i<8;i++)line(203,208+i*38,640,208+i*38,panel,.45);
 drawCustomerBike(page,P,{...bike,frameKit:type==='KIT TELAIO'});
 const coverRegions=type==='KIT TELAIO'?regions.filter(region=>['Telaio','Cockpit','Sella e reggisella'].includes(region.title)).map(region=>({...region,title:region.title==='Cockpit'?'Manubrio':region.title==='Sella e reggisella'?'Reggisella':region.title})):regions;
 for(const [i,region] of coverRegions.entries()){
  const transmission=region.group==='GRUPPO';
  const x=region.side?W-M-166:M,top=198+region.slot*95,height=transmission?150:77;
  const group=groups.find(g=>g.title===(region.group==='GRUPPO'?'Trasmissione e freni':region.group));
  const members=group?.components.filter(part=>type!=='KIT TELAIO'||part.key===(region.group==='Cockpit'?'MANUBRIO':'REGGISELLA'))||[];
  const selected=members.filter(part=>part.value!=='—');
  const previewParts=transmission?['GRUPPO','PEDIVELLA','CORONE','CASSETTA','DISCO ANTERIORE','DISCO POSTERIORE'].map(key=>selected.find(part=>part.key===key)).filter(Boolean):selected.slice(0,3);
  const previews=region.group?previewParts.map(part=>part.label+' · '+part.value):frameInfo.filter(([,value])=>str(value)).slice(0,3).map(([label,value])=>label+' · '+value);
  const ax=bike.x+region.anchor[0]*bike.scale,ay=H-bike.y+region.anchor[1]*bike.scale;
  const sx=region.side?x:x+166,elbow=sx+(region.side?-12:12);
  line(sx,top+height/2,elbow,top+height/2,cyan,.65);
  line(elbow,top+height/2,ax,ay,cyan,.65);
  page.drawCircle({x:ax,y:H-ay,size:3,borderWidth:1,borderColor:cyan,color:navy});
  rect(x,top,166,height,panel);
  text(String(i+1).padStart(2,'0'),x+10,top+10,9,{font:bold,color:cyan});
  text(region.title,x+31,top+9,10,{font:bold,color:white});
  const descriptions=previews.length?previews:!region.group||members.length?['Nessuna specifica indicata']:[];
  let descriptionTop=top+23;
  for(const preview of descriptions){
   const width=146,maxLines=2;
   let size=8,lines=wrap(safe(preview),regular,size,width);
   while(lines.length>maxLines&&size>7){
    size-=.25;
    lines=wrap(safe(preview),regular,size,width);
   }
   if(lines.length>maxLines)lines=[lines[0],fit(lines.slice(1).join(' '),regular,size,width)];
   for(const description of lines){
    text(description,x+10,descriptionTop,size,{color:cloud});
    descriptionTop+=size+.5;
   }
   descriptionTop+=.5;
  }
 }

 // Three balanced columns keep the configuration on the second page.
 const columns=3,gap=14,cw=(W-2*M-gap*(columns-1))/columns;
 const blocks=[{title:'Dati dell’ordine',rows:orderInfo.map(([label,value])=>({label,value}))},
  ...groups.map(group=>({title:group.title,rows:group.components.map(part=>({label:part.label,value:[part.details,part.note].filter(Boolean).join(' · ')}))}))];
 const layout=size=>blocks.map(block=>({...block,lines:block.rows.flatMap(row=>wrap(safe(row.label+': '+(row.value||'—')),regular,size,cw-16)),height:22+block.rows.reduce((sum,row)=>sum+wrap(safe(row.label+': '+(row.value||'—')),regular,size,cw-16).length*(size+3)+3,0)+10}));
 let size=9,items=layout(size);
 const available=H-127;
 const fits=items=>{let column=0,used=0;for(const item of items){if(used&&used+item.height>available){column++;used=0;}used+=item.height;if(column>=columns||used>available)return false;}return true;};
 while(size>7&&!fits(items)){size-=.25;items=layout(size);}
 function detailPage(){page=doc.addPage([W,H]);brand();text('Configurazione della bici',M,49,22,{font:bold});text(fit('Ordine #'+number+'  /  '+type,regular,10,W-2*M),M,80,10,{color:muted});}
 detailPage();let column=0,y=105;
 const nextColumn=()=>{column++;y=105;if(column===columns){detailPage();column=0;}};
 for(const block of items){
  if(y>105&&y+block.height>H-43)nextColumn();
  let x=M+column*(cw+gap);
  rect(x,y,cw,20,navy);text(block.title,x+8,y+5,9,{font:bold,color:white});y+=25;
  for(const row of block.rows){
   const lines=wrap(safe(row.label+': '+(row.value||'—')),regular,size,cw-16);
   for(const lineText of lines){
    if(y+size+3>H-43){nextColumn();x=M+column*(cw+gap);}
    text(lineText,x+8,y,size);y+=size+3;
   }
   y+=3;
  }
  y+=8;
 }
 const pages=doc.getPages();
 for(const [i,p] of pages.entries()){
  page=p;const footer=i?muted:cloud;
  line(M,H-37,W-M,H-37,i?rule:panel);
  text('Officine Mattio  /  Scheda cliente',M,H-28,8,{color:footer});
  text(String(i+1)+' / '+pages.length,W-M-34,H-28,8,{color:footer});
 }
 doc.setTitle('Officine Mattio · Scheda cliente #'+number);
 doc.setAuthor('Officine Mattio');
 return doc.save();
}
