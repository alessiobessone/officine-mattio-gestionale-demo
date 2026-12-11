/** Responsabilità del modulo: Ordini: schede, filtri e proiezioni; modulo order-pdf.
 * API principali: loadPdfLibraries, documentValues, assemblyPrintableKeys, assemblyExtraLayout, createOrderPdf, renderOrderPdf, renderOrderPdfForPrint.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {clientInstructionRows} from './client-instructions-model.js';
import {componentRemoved} from './extra-components.js';
import {loadPdfDocument} from './pdf-loading.js';
import {withNetworkDeadline} from './network-request.js';
import {loadModule} from './network-request.js';
import {visibleComponentKeys} from './order-sections.js';
import {modelChoiceFields} from './component-model-choice.js';
import {isExtraComponent,extraComponentLabel,extraComponentEnabled,extraKeys}from './extra-components.js';
import {componentUsed} from './used-components.js';
import {componentNotPresent} from './component-presence.js';
import {ASSEMBLY_CHECK_ROWS,assemblyCheckState,assemblyComponentAnnotation} from './assembly-checks.js';
import {ASSEMBLY_COMPONENTS,STANDARD_COMPONENTS,componentDisplayValue as componentValue,discText} from './assembly-components.js';
import {wheelText} from './wheel-spec.js';
// Fill the original Google Sheets vector masters; do not rebuild their grid in HTML.
import {DOCUMENT_TEMPLATES,TEMPLATE_LAYOUT} from './document-templates.js';
let libraries;
function script(src,global){if(globalThis[global])return Promise.resolve(globalThis[global]);return withNetworkDeadline(signal=>new Promise((resolve,reject)=>{const el=document.createElement('script');const clear=()=>{signal.removeEventListener('abort',abort);el.onload=el.onerror=null;};const abort=()=>{clear();el.remove();reject(signal.reason);};el.src=src;el.onload=()=>{clear();resolve(globalThis[global]);};el.onerror=()=>{clear();el.remove();reject(Error('Impossibile caricare il generatore PDF. Riprova.'));};signal.addEventListener('abort',abort,{once:true});document.head.append(el);}));}
export function loadPdfLibraries(){return libraries||(libraries=Promise.all([script('/vendor/pdf-lib-1.17.1.min.js','PDFLib'),script('/vendor/fontkit-1.1.1.min.js','fontkit')]).then(([pdf,fontkit])=>({pdf,fontkit})).catch(e=>{libraries=null;throw e;}));}
const text=value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\t/g,' ').trim();
const details=(o,key)=>componentRemoved(o,key)?'':componentNotPresent(o,key)?'NON PRESENTE':[componentValue(o,key),assemblyMountedText(text(o['NOTE '+key]))?`Note: ${assemblyMountedText(text(o['NOTE '+key]))}`:''].filter(Boolean).join(' | ');
const fixedDetails=(o,key)=>componentRemoved(o,key)?'':componentNotPresent(o,key)?'NON PRESENTE':[componentValue(o,key),assemblyMountedText(text(o['NOTE '+key]))?'Note: '+assemblyMountedText(text(o['NOTE '+key])):''].filter(Boolean).join(' | ');
const assemblyMountedText=value=>String(value).replace(/GI[ÀA]'? MONTATO/gi,'(M)');
const dateText=value=>{const v=text(value);const iso=/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(v);return iso?`${iso[3]}/${iso[2]}/${iso[1]}`:v;};
const romeDate=date=>new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
export function documentValues(o,now=new Date()){o=modelChoiceFields(o);o=Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k.startsWith('NOTE ')?assemblyMountedText(v):v]));
 const serial=/^MANCA$/i.test(text(o.TELAIO))?'':text(o.TELAIO);
 const components={11:'',12:details(o,'GRUPPO'),13:details(o,'PEDIVELLA'),14:details(o,'CORONE'),15:details(o,'CASSETTA'),16:discText(o),17:'STANDARD',18:'STANDARD',19:'STANDARD',20:'STANDARD',21:'STANDARD',22:'STANDARD',23:wheelText(o),24:details(o,'MANUBRIO'),25:details(o,'STEM'),26:details(o,'REGGISELLA'),27:details(o,'SELLA'),28:details(o,'COPERTONI'),29:details(o,'CAMERE'),30:details(o,'CAGE'),31:details(o,'NASTRO'),32:details(o,'ALTRO1'),33:details(o,'ALTRO2'),34:details(o,'ALTRO3')};
 for(const c of ASSEMBLY_COMPONENTS)if(c.row)components[c.row]=componentRemoved(o,c.key)?'':STANDARD_COMPONENTS.includes(c.key)?fixedDetails(o,c.key):details(o,c.key)||'STANDARD';
 components[17]=[['DX','COMANDO DX'],['Pinza post.','PINZA POSTERIORE'],['SX','COMANDO SX'],['Pinza ant.','PINZA ANTERIORE']].filter(([,k])=>!componentRemoved(o,k)).map(([label,k])=>label+': '+fixedDetails(o,k)).join(' / ');components[21]=[['Batterie','BATTERIE'],['Cavi','CAVI']].filter(([,k])=>!componentRemoved(o,k)).map(([label,k])=>label+': '+fixedDetails(o,k)).join(' / ');
 return {kit:text(o.TIPO).toUpperCase()==='KIT TELAIO',number:'#'+text(o.ORDINE),mexal:text(o.OC),serial,client:text(o.CLIENTE),model:[text(o.MODELLO),text(o.TG)?'TG '+text(o.TG):''].filter(Boolean).join(' / '),agent:text(o.AGENTE),attention:text(o['ATTENZIONE - NOTA SINTETICA']),components,footer:'ORDINE #'+text(o.ORDINE)+(serial?' / SERIALE '+serial:''),label:{model:text(o.MODELLO),size:text(o.TG),group:details(o,'GRUPPO'),wheels:wheelText(o),orderDate:dateText(o.DATA),workDate:romeDate(now),present:/IN SEDE/i.test(text(o['STATO TELAIO']))?'X':''}};
}
function linesFor(value,font,size,width,wrap){
 const result=[];
 for(const paragraph of value.split(/\r?\n/)){
  if(!wrap){result.push(paragraph);continue;}
  let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){
   if(line&&font.widthOfTextAtSize(line+' '+word,size)>width){result.push(line);line=word;}else line+=(line?' ':'')+word;
  }result.push(line);
 }return result;
}
export function assemblyPrintableKeys(fields,record={},materials=[]){const keys=visibleComponentKeys(fields,record,materials);for(const key of keys)if(componentNotPresent(fields,key)||key==='CORPETTO'&&componentNotPresent(fields,'RUOTE'))keys.delete(key);return keys;}
// Fill unused accessory rows before creating a continuation; never replace an existing component.
export function assemblyExtraLayout(fields,record={},materials=[]){
 const printable=assemblyPrintableKeys(fields,record,materials),additional=[...['GARMIN MOUNT','PEDALI'].filter(k=>printable.has(k)&&(fields[k]||fields['NOTE '+k])),...extraKeys(fields).filter(k=>Number(k.slice(5))>3&&printable.has(k)&&extraComponentEnabled(fields,k,record,materials))];
 const free=[32,33,34].filter(row=>!printable.has(ASSEMBLY_CHECK_ROWS[row][0]));
 const inline=additional.slice(0,free.length).map((key,i)=>({row:free[i],key}));
 return {inline,remaining:additional.slice(inline.length)};
}
/** Fill the original vector master and fonts; preserve one-page layout and explicit overflow handling. */
export async function createOrderPdf(fields,kind='scheda',options={}){
 if(options.blank){fields={};options={...options,record:{},materials:[],checkboxes:'empty'};}
 if(kind==='telaio')return (await loadModule(()=>import('./frame-pdf.js'))).createFramePdf(fields,options);
 if(!['scheda','etichetta'].includes(kind))throw Error('Documento non riconosciuto.');
 const {pdf:P,fontkit}=options.libraries||await loadPdfLibraries(),v=documentValues(fields,options.now||new Date());
 if(options.blank){for(const key of ['number','serial','client','model','agent','attention','footer'])v[key]='';v.components=Object.fromEntries(Object.keys(v.components).map(key=>[key,'']));}
 const bytes=Uint8Array.from(atob(DOCUMENT_TEMPLATES[kind==='scheda'&&v.kit?'kit':kind]),c=>c.charCodeAt(0));
 const doc=await P.PDFDocument.load(bytes);doc.registerFontkit(fontkit);
 const fontFiles=doc.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const regular=await doc.embedFont(P.decodePDFRawStream(fontFiles.lookup(P.PDFName.of('Regular'))).decode(),{subset:false});
 const bold=await doc.embedFont(P.decodePDFRawStream(fontFiles.lookup(P.PDFName.of('Bold'))).decode(),{subset:false});
 for(const key of ['Regular','Bold'])doc.context.delete(fontFiles.get(P.PDFName.of(key)));
 doc.catalog.delete(P.PDFName.of('OMFonts')); // Remove the editable font streams; keep the embedded font resources.
 const extraLayout=kind==='scheda'?assemblyExtraLayout(fields,options.record||{},options.materials||[]):{inline:[],remaining:[]},inlineRows=new Map(extraLayout.inline.map(item=>[item.row,item.key])),assemblyRows={...ASSEMBLY_CHECK_ROWS,...Object.fromEntries(extraLayout.inline.map(item=>[item.row,[item.key]]))};
 const checks=kind==='scheda'&&options.checkboxes==='filled'?assemblyCheckState(fields,options.record,options.materials,assemblyRows):null;
 const printable=assemblyPrintableKeys(fields,options.record||{},options.materials||[]);
 const customerNotes=kind==='scheda'&&!options.blank?clientInstructionRows(fields,options.clientInstructions).map(row=>row.note):[];
 const overflow=[];
 const page=doc.getPages()[0],L=TEMPLATE_LAYOUT[kind],scale=L.scale,H=page.getHeight();
 const pos=(x,y)=>({x:L.left+(x-L.nativeLeft)*scale,y:H-L.top-(y-L.nativeTop-(kind==='scheda'&&v.kit&&y>=392.5915?L.removed:0))*scale});
 function clear(x0,y0,x1,y1,color=[1,1,1]){const p=pos(x0,y1);page.drawRectangle({...p,width:(x1-x0)*scale,height:(y1-y0)*scale,color:P.rgb(...color)});}
 function fill(value,box,{size=12,b=false,align='left',white=false,wrap=true,field='dato'}={}){
  value=text(value);if(!value)return;const font=b?bold:regular,characters=new Set(font.getCharacterSet());
  for(const char of value.replace(/\r?\n/g,''))if(!characters.has(char.codePointAt(0)))throw Error(`Il campo ${field} contiene un carattere non stampabile (${char}). Correggilo prima di creare il PDF.`);
  const [x0,y0,x1,y1]=box,padding=2.1,width=(x1-x0)-padding*2,height=(y1-y0)-1.8;
  let fs=size*(kind==='scheda'?0.90663027:0.911604954),lines;
  for(;fs>=5.9;fs-=.25){lines=linesFor(value,font,fs,width,wrap);if(lines.every(line=>font.widthOfTextAtSize(line,fs)<=width+.01)&&lines.length*fs*1.08<=height)break;}
  if(fs<5.9){
   if(kind==='scheda'){const number=overflow.length+1;overflow.push({field,value});fill((field==='ISTRUZIONI CLIENTE'?'ISTRUZIONI CLIENTE - ':'')+'Vedi dettaglio '+number+' in allegato',box,{size:9,b,align,white,field:'RIFERIMENTO DETTAGLIO'});return;}
   throw Error(`Il testo del campo ${field} è troppo lungo per lo spazio del modello originale. Abbrevia il testo o le note prima di creare il PDF.`);
  }
  const lineHeight=fs*1.08,top=y0+((y1-y0)-lines.length*lineHeight)/2;
  lines.forEach((line,i)=>{const w=font.widthOfTextAtSize(line,fs),x=align==='center'?(x0+x1-w)/2:x0+padding;const p=pos(x,top+i*lineHeight+fs*.87);page.drawText(line,{...p,font,size:fs*scale,color:P.rgb(white?1:0,white?1:0,white?1:0)});});
 }
 if(kind==='scheda'){
  clear(137.8,200.2,481.9,215.8); // Spessori removed; preserve the original grid.
  if(!v.kit){clear(137.8,296.6,270.5,312.0);fill('Comandi e pinze (4)',[137.8,296.6,270.5,312.0],{field:'COMPONENTE FRENI'});
  clear(137.8,360.7,270.5,376.1);fill('Batterie / Cavi',[137.8,360.7,270.5,376.1],{field:'COMPONENTE ELETTRONICA'});}
  // The original script clears the date placeholder and replaces the template footer.
  clear(482.5,143.6,561.9,157.1);clear(482.5,157.95,561.9,166,[239/255,242/255,242/255]);clear(50.5,704.2,561.5,715.1);
  fill(v.number,[89.8,89.916,137.58,113.628],{b:true,wrap:false,field:'ORDINE'});
  fill(v.serial,[270.78,89.916,482.1,113.628],{size:14,b:true,wrap:false,field:'TELAIO'});
  fill(v.client,[270.78,113.628,561.95,128.274],{field:'CLIENTE'});
  fill(v.model,[270.78,128.274,561.95,142.919],{field:'MODELLO / TAGLIA'});
  fill(v.agent,[137.58,142.919,270.78,157.564],{field:'AGENTE'});
  fill(v.attention,[270.78,157.564,561.95,181.276],{b:true,field:'ATTENZIONI / NOTE'});
  for(const [row,value] of Object.entries(v.components)){
   const n=Number(row);if(v.kit&&n>=13&&n<=22)continue;
   const keys=assemblyRows[row]||[];if(!options.blank&&keys.length&&keys.every(key=>!printable.has(key))){const top=200.107+(n-11)*16.04038;clear(50.05,top+.6,561.95,top+15.4);continue;}let printed=inlineRows.has(n)?details(modelChoiceFields(fields),inlineRows.get(n)):value;
   if(!options.blank&&keys.length===1){let annotation=checks?assemblyComponentAnnotation(fields,options.record,keys[0]):!componentNotPresent(fields,keys[0])&&componentUsed(fields,keys[0])?'(U)':'';if(printed.includes('DEL CLIENTE'))annotation=annotation.replace('DEL CLIENTE','').trim();if(printed.includes('GIÀ MONTATO')||printed.includes('(M)'))annotation=annotation.replace('(M)','').trim();if(printed.includes('MODELLO DA SCEGLIERE'))annotation=annotation.replace('MODELLO DA SCEGLIERE','').trim();printed=[printed,annotation].filter(Boolean).join(' ');}
   if(!options.blank&&keys.length>1){const grouped=new Map();for(const key of keys){if(!printable.has(key))continue;const label={'COMANDO DX':'DX','COMANDO SX':'SX','PINZA POSTERIORE':'Pinza post.','PINZA ANTERIORE':'Pinza ant.','DISCO ANTERIORE':'Ant.','DISCO POSTERIORE':'Post.'}[key]||key;const value=checks?((componentValue(fields,key)||'—')+(!componentNotPresent(fields,key)&&fields['NOTE '+key]?' | '+fields['NOTE '+key]:'')+(assemblyComponentAnnotation(fields,options.record,key)?' '+assemblyComponentAnnotation(fields,options.record,key):'')):fixedDetails(modelChoiceFields(fields),key)+(!componentNotPresent(fields,key)&&componentUsed(fields,key)?' (U)':'');if(checks&&!['notPresent','modelPending','present','missing','used','substituted'].some(flag=>checks.components[key][flag]))continue;if(!grouped.has(value))grouped.set(value,[]);grouped.get(value).push(label);}printed=grouped.size===1&&[...grouped.values()][0].length===keys.length?[...grouped.keys()][0]:[...grouped].map(([value,labels])=>labels.join(', ')+': '+value).join(' / ');}
   const top=200.107+(n-11)*16.04038;if(keys.length===1&&(isExtraComponent(keys[0])||inlineRows.has(n))){const bg=(n%2===0)?[229/255,229/255,229/255]:[1,1,1];clear(137.8,top+.6,270.5,top+15.4,bg);if(extraComponentEnabled(fields,keys[0],options.record||{},options.materials||[]))fill(isExtraComponent(keys[0])?extraComponentLabel(fields,keys[0]):keys[0],[137.8,top,270.5,top+16.04038],{field:'COMPONENTE AGGIUNTIVO '+n});}fill(assemblyMountedText(printed),[270.78,top,482.1,top+16.04038],{b:n===12||n===23,field:inlineRows.get(n)||({12:'Gruppo',13:'Pedivella',14:'Corone',15:'Cassetta',16:'Dischi',17:'Comandi e pinze',18:'Catena',19:'Deragliatore anteriore',20:'Deragliatore posteriore',21:'Batterie e cavi',22:'Movimento centrale',23:'Ruote',24:'Manubrio',25:'Attacco',26:'Reggisella',27:'Sella',28:'Copertoni',29:'Camere',30:'Portaborraccia',31:'Nastro',32:'Accessorio 1',33:'Accessorio 2',34:'Accessorio 3'}[n]||'Specifica '+n)});
  }
  if(checks){
   for(const [row,flags] of Object.entries(checks.rows)){
    const n=Number(row);if(v.kit&&n>=13&&n<=22||flags.notPresent)continue;
    const top=200.107+(n-11)*16.04038,bg=(n%2===0)?[229/255,229/255,229/255]:[1,1,1];
    for(const [flag,x0,x1] of [['present',50.5,89.4]]){
     clear(x0,top+.7,x1,top+15.2,bg);const x=(x0+x1)/2,cy=top+8,side=5.4,p=pos(x-side/2,cy+side/2);page.drawRectangle({...p,width:side*scale,height:side*scale,borderWidth:.5*scale,borderColor:P.rgb(.2,.2,.2)});
     if(flags.notPresent){page.drawLine({start:pos(x-1.8,cy+2),end:pos(x+1.8,cy-2),thickness:1*scale,color:P.rgb(0,0,0)});}else if(flags[flag]){for(const dir of [-1,1]){page.drawLine({start:pos(x-1.8,cy-dir*1.8),end:pos(x+1.8,cy+dir*1.8),thickness:1*scale,color:P.rgb(0,0,0)});}}
    }
   }
   clear(50.05,585,561.95,611);fill('X = presente; (U) = componente usato; (S) = sostituito',[50.05,585,561.95,596],{size:8,b:true,field:'LEGENDA STATI'});fill('MANCANZE / ANOMALIE / NOTE',[50.05,598,561.95,609],{size:8,b:true,field:'INTESTAZIONE NOTE'});
  }
  if(checks&&v.mexal){clear(270.78,676,482.1,699.3);fill(v.mexal,[270.78,676,482.1,699.3],{b:true,field:'DOCUMENTO / MEXAL'});}
  if(customerNotes.length)fill('ISTRUZIONI CLIENTE: '+customerNotes.join('\n'),[50.05,612,561.95,635],{size:10,b:true,field:'ISTRUZIONI CLIENTE'});
  fill(v.footer,[50.052,704.48,561.95,714.24],{size:8,b:true,wrap:false,field:'ORDINE / SERIALE'});
 }else{
  // Both labels share the exact fields. The second copy continues from page 2 of the master export.
  const rows=[53.649,109.748,158.835,204.415,243.684,287.16,340.454,369.906];
  const labelFill=(copy,row,value,x0,x1,style={})=>{
   let y0=rows[row-1]+copy*428.454,y1=rows[row]+copy*428.454;
   if(copy&&row===6){y0=715.615;y1=715.615+(106.944-53.299);} // Printed page break removed.
   fill(value,[x0,y0,x1,y1],{b:true,align:'center',field:style.field||'ETICHETTA',...style});
  };
  for(let copy=0;copy<2;copy++){
   labelFill(copy,1,v.number,152.43,561.95,{size:44,white:true,wrap:false,field:'ORDINE'});
   labelFill(copy,2,v.serial,152.43,459.57,{size:38,wrap:false,field:'TELAIO'});
   labelFill(copy,2,v.label.present,510.76,561.95,{size:24});
   labelFill(copy,3,v.label.model,152.43,203.62,{size:12,field:'MODELLO'});
   labelFill(copy,3,v.label.size,203.62,254.81,{size:18,field:'TAGLIA'});
   labelFill(copy,3,v.label.group,254.81,306,{size:12,field:'GRUPPO'});
   labelFill(copy,3,v.label.wheels,408.38,561.95,{size:18,field:'RUOTE'});
   labelFill(copy,4,v.agent,152.43,561.95,{size:24,field:'COMMERCIALE'});
   labelFill(copy,5,v.label.orderDate,152.43,306,{size:20,field:'DATA ORDINE'});
   labelFill(copy,5,v.label.workDate,408.38,561.95,{size:20,field:'INIZIO LAVORI'});
   labelFill(copy,6,v.client,408.38,561.95,{size:14,field:'CLIENTE'});
  }
 }
 if(overflow.length){
  if(!customerNotes.length)fill('Specifiche estese: vedere i dettagli numerati nelle pagine allegate.',[50.05,612,561.95,624],{size:8,b:true,field:'AVVISO DETTAGLI'});
  let detailPage,y;const start=()=>{detailPage=doc.addPage([595.28,841.89]);detailPage.drawText('Dettagli scheda montaggio · '+v.number,{x:40,y:802,size:15,font:bold});detailPage.drawText('Testi completi richiamati nella scheda originale',{x:40,y:782,size:10,font:regular});y=750;};
  for(const [index,item]of overflow.entries()){
   if(!detailPage||y<135)start();detailPage.drawText((index+1)+'. '+item.field,{x:40,y,size:11,font:bold});y-=21;
   const lines=[];for(const paragraph of item.value.split(/\r?\n/)){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(regular.widthOfTextAtSize(word,10)>510){if(line){lines.push(line);line='';}for(const char of word){if(regular.widthOfTextAtSize(line+char,10)>510){lines.push(line);line='';}line+=char;}}else if(line&&regular.widthOfTextAtSize(line+' '+word,10)>510){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}
   for(const line of lines){if(y<55){start();detailPage.drawText((index+1)+'. '+item.field+' · continua',{x:40,y,size:11,font:bold});y-=21;}if(line)detailPage.drawText(line,{x:40,y,size:10,font:regular});y-=14;}y-=16;
  }
 }
 if(kind==='scheda'){
  const additional=extraLayout.remaining;let extraPage,y;
  const columns=[40,74,114,244,468,510,555],header=['SCAT.','MEXAL','COMPONENTE','SPECIFICA','MECC.','IMB.'];
  const wrapped=(value,width)=>{const lines=[];for(const paragraph of text(value).split('\n')){let line='';for(const word of paragraph.split(/\s+/)){if(regular.widthOfTextAtSize(word,9)>width){if(line){lines.push(line);line='';}for(const ch of word){if(regular.widthOfTextAtSize(line+ch,9)>width&&line){lines.push(line);line='';}line+=ch;}}else if(regular.widthOfTextAtSize((line?line+' ':'')+word,9)>width&&line){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}return lines;};
  const startPage=()=>{extraPage=doc.addPage([595.28,841.89]);extraPage.drawText('Scheda montaggio · '+v.number,{x:40,y:802,size:15,font:bold});extraPage.drawText('Componenti aggiuntivi · '+text(fields.CLIENTE),{x:40,y:780,size:10,font:regular});y=750;header.forEach((label,j)=>extraPage.drawText(label,{x:columns[j]+4,y:y-13,size:8,font:bold}));y-=23;};
  for(const key of additional){const description=(isExtraComponent(key)?extraComponentLabel(fields,key):key)+(checks&&assemblyComponentAnnotation(fields,options.record,key)?' '+assemblyComponentAnnotation(fields,options.record,key).replace('DEL CLIENTE','').trim():!componentNotPresent(fields,key)&&componentUsed(fields,key)?' (U)':''),spec=details(modelChoiceFields(fields),key),names=wrapped(description,columns[3]-columns[2]-10),values=wrapped(spec,columns[4]-columns[3]-10),lines=Math.max(names.length,values.length,1);let offset=0;
   while(offset<lines){if(!extraPage||y<90)startPage();const count=Math.min(lines-offset,Math.max(1,Math.floor((y-65)/12))),height=Math.max(28,count*12+10);extraPage.drawRectangle({x:columns[0],y:y-height,width:columns[6]-columns[0],height,borderWidth:.5,borderColor:P.rgb(.75,.8,.77)});columns.slice(1,-1).forEach(x=>extraPage.drawLine({start:{x,y},end:{x,y:y-height},thickness:.4,color:P.rgb(.8,.82,.8)}));
    for(let n=0;n<count;n++){if(names[offset+n])extraPage.drawText(names[offset+n],{x:columns[2]+4,y:y-14-n*12,size:9,font:regular});if(values[offset+n])extraPage.drawText(values[offset+n],{x:columns[3]+4,y:y-14-n*12,size:9,font:regular});}
    if(offset===0){const active=(options.materials||[]).find(m=>m.component_key===key&&!m.cancelled&&!m.archived),absent=componentNotPresent(fields,key),present=!absent&&active?.material_status!=='missing'&&!!(fields[key]||fields['NOTE '+key]||active?.material_status==='arrived');extraPage.drawRectangle({x:51,y:y-19,width:6,height:6,borderWidth:.5,color:P.rgb(1,1,1),borderColor:P.rgb(.2,.2,.2)});if(checks&&(absent||present))extraPage.drawText(absent?'/':'X',{x:51,y:y-18,size:8,font:bold});}y-=height;offset+=count;
   }
  }
 }
 if(options.blank){
  const extra=doc.addPage([595.28,841.89]),left=40,right=555,columns=[40,78,120,255,465,510,555];
  extra.drawText('SCHEDA MONTAGGIO - RIGHE AGGIUNTIVE',{x:left,y:800,size:15,font:bold});
  extra.drawText('Ordine: __________________  Telaio: __________________________',{x:left,y:772,size:11,font:regular});
  const headers=['SCAT.','MEXAL','COMPONENTE','SPECIFICA','MECC.','IMB.'];
  headers.forEach((label,i)=>extra.drawText(label,{x:columns[i]+4,y:741,size:8,font:bold}));
  for(let i=0;i<=13;i++)extra.drawLine({start:{x:left,y:730-i*30},end:{x:right,y:730-i*30},thickness:.5,color:P.rgb(.45,.45,.45)});
  columns.forEach(x=>extra.drawLine({start:{x,y:757},end:{x,y:340},thickness:.5,color:P.rgb(.45,.45,.45)}));
  extra.drawLine({start:{x:left,y:757},end:{x:right,y:757},thickness:.5,color:P.rgb(.45,.45,.45)});
  extra.drawText('NOTE / ANOMALIE / LAVORAZIONI',{x:left,y:315,size:11,font:bold});
  for(let y=288;y>=120;y-=24)extra.drawLine({start:{x:left,y},end:{x:right,y},thickness:.4,color:P.rgb(.6,.6,.6)});
  extra.drawText('Montatore: __________________  Imballatore: __________________',{x:left,y:78,size:11,font:regular});
  extra.drawText('Data: _______________________  Firma: ________________________',{x:left,y:54,size:11,font:regular});
  doc.setTitle('Scheda montaggio vuota');
 }
 doc.setTitle(options.blank?'Scheda montaggio vuota':(kind==='scheda'?'Scheda montaggio':'Etichette scatola e bici')+' '+v.number);doc.setAuthor('Officine Mattio');doc.setCreator('Officine Mattio — modelli Google originali');
 return doc.save({useObjectStreams:true});
}

export async function renderOrderPdf(bytes,canvas){
 const viewer=await loadModule(()=>import('../vendor/pdfjs-4.10.38.min.mjs'));
 viewer.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-worker-4.10.38.min.mjs';
 // Canvas preview also works on mobile browsers without an embedded PDF viewer.
 const task=viewer.getDocument({data:bytes.slice(),isEvalSupported:false,disableFontFace:true,useSystemFonts:false});
 try{const document=await loadPdfDocument(task),first=await document.getPage(1),viewport=first.getViewport({scale:1}),width=Math.max(280,Math.min(840,canvas.parentElement.clientWidth)),ratio=Math.min(2,globalThis.devicePixelRatio||1),scaled=first.getViewport({scale:width/viewport.width*ratio});canvas.width=Math.ceil(scaled.width);canvas.height=Math.ceil(scaled.height);canvas.style.width='100%';canvas.style.height='auto';await first.render({canvasContext:canvas.getContext('2d'),viewport:scaled}).promise;canvas.dataset.rendered='true';const parent=canvas.parentElement;parent.querySelectorAll('[data-pdf-extra-page]').forEach(el=>el.remove());for(let i=2;i<=document.numPages;i++){const extra=globalThis.document.createElement('canvas');extra.dataset.pdfExtraPage=String(i);extra.style.width='100%';extra.style.height='auto';extra.style.marginTop='16px';parent.append(extra);const page=await document.getPage(i),view=page.getViewport({scale:width/viewport.width*ratio});extra.width=Math.ceil(view.width);extra.height=Math.ceil(view.height);await page.render({canvasContext:extra.getContext('2d'),viewport:view}).promise;}}
 finally{await task.destroy();}
}

export async function renderOrderPdfForPrint(bytes,{dpi=300}={}){const viewer=await loadModule(()=>import('../vendor/pdfjs-4.10.38.min.mjs'));viewer.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-worker-4.10.38.min.mjs';const task=viewer.getDocument({data:bytes.slice(),isEvalSupported:false,disableFontFace:true,useSystemFonts:false});let canvas;try{const doc=await loadPdfDocument(task),images=[];for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i),viewport=page.getViewport({scale:dpi/72});canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport,intent:'print'}).promise;images.push(canvas.toDataURL('image/png'));canvas.width=canvas.height=0;}return images.length===1?images[0]:images;}finally{if(canvas){canvas.width=canvas.height=0;}await task.destroy();}}
