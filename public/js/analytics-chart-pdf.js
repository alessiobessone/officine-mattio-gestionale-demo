/** Responsabilità: PDF A4 dei soli grafici aggregati, da snapshot; nessuna riga ordine o richiesta dati.
 * API principali: loadAnalyticsPdfLibrary, createAnalyticsChartPdf. Risorse PDF caricate soltanto su richiesta.
 */
let libraryFlight;
export function loadAnalyticsPdfLibrary(){
 if(globalThis.PDFLib)return Promise.resolve(globalThis.PDFLib);
 if(libraryFlight)return libraryFlight;
 libraryFlight=new Promise((resolve,reject)=>{
  const script=document.createElement('script'),timer=setTimeout(()=>finish(Error('Impossibile caricare il generatore PDF. Riprova.')),20000);
  const finish=error=>{clearTimeout(timer);script.onload=script.onerror=null;if(error){script.remove();libraryFlight=null;reject(error);}else resolve(globalThis.PDFLib);};
  script.src='/vendor/pdf-lib-1.17.1.min.js';script.onload=()=>finish(globalThis.PDFLib?null:Error('Generatore PDF non disponibile.'));script.onerror=()=>finish(Error('Impossibile caricare il generatore PDF. Riprova.'));document.head.append(script);
 });return libraryFlight;
}
function lines(context,value,width){
 const result=[];
 for(const paragraph of String(value??'').split(/\r?\n/)){
  let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){
   if(line&&context.measureText(line+' '+word).width>width){result.push(line);line='';}
   for(const char of (line?' ':'')+word){if(line&&context.measureText(line+char).width>width){result.push(line);line='';}line+=char;}
  }result.push(line);
 }return result;
}
/** Canvas preserves Unicode labels; each chart is re-rendered offscreen at a fixed print size. */
export async function createAnalyticsChartPdf(snapshot,{pdfLib,engine,isCancelled=()=>false}={}){
 if(!snapshot.charts.length)throw Error('Seleziona almeno un grafico.');
 const P=pdfLib||await loadAnalyticsPdfLibrary(),doc=await P.PDFDocument.create();
 const check=()=>{if(isCancelled())throw Object.assign(Error('Preparazione PDF annullata.'),{name:'AbortError'});};
 const W=841.89,H=595.28,font=await doc.embedFont(P.StandardFonts.Helvetica);
 const canvas=()=>{const c=document.createElement('canvas');c.width=1684;c.height=1190;return c;};
 const embedCanvas=async(c,page)=>{const image=await doc.embedPng(c.toDataURL('image/png'));page.drawImage(image,{x:0,y:0,width:W,height:H});};
 const cover=()=>{const c=canvas(),ctx=c.getContext('2d');ctx.fillStyle='#f5f4ef';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#007fa8';ctx.fillRect(0,0,c.width,12);ctx.fillStyle='#16181b';ctx.font='700 25px Inter, Arial, sans-serif';ctx.fillText('OFFICINE MATTIO',64,70);ctx.font='700 46px Inter, Arial, sans-serif';ctx.fillText(snapshot.title,64,145);ctx.font='22px Inter, Arial, sans-serif';ctx.fillText(snapshot.stamp,64,190);return {c,ctx,y:248};};
 let sheet=cover();
 const flush=async()=>{check();await embedCanvas(sheet.c,doc.addPage([W,H]));sheet=cover();};
 for(const paragraph of [snapshot.scope,snapshot.filterHeading,...snapshot.filters,snapshot.chartHeading,...snapshot.charts.map(c=>c.section+' · '+c.title)]){
  sheet.ctx.font='22px Inter, Arial, sans-serif';
  for(const line of lines(sheet.ctx,paragraph,1556)){
   if(sheet.y>1088)await flush();sheet.ctx.fillText(line,64,sheet.y);sheet.y+=32;
  }sheet.y+=12;
 }await flush();
 for(const item of snapshot.charts){
  check();await new Promise(resolve=>setTimeout(resolve,0));check();
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-100000px;top:0;width:1400px;height:650px;pointer-events:none';document.body.append(host);
  let chart;
  try{
   chart=engine.init(host,null,{renderer:'canvas',width:1400,height:650});
   const option={...item.option,animation:false,backgroundColor:'#fff',toolbox:{show:false},dataZoom:[],tooltip:{show:false}};
   const printAxis=axis=>Array.isArray(axis)?axis.map(printAxis):axis?{...axis,axisLabel:{...axis.axisLabel,fontSize:axis.type==='category'?14:16,...(axis.type==='category'?{width:260,overflow:'break',lineHeight:16}:{})}}:axis;
   option.xAxis=printAxis(option.xAxis);option.yAxis=printAxis(option.yAxis);
   // Scrollable legends have no controls on paper: show every label in the print layout.
   if(option.legend){const legends=Array.isArray(option.legend)?option.legend:[option.legend];option.legend=legends.map(l=>({...l,type:'plain',pageIconSize:0,textStyle:{...l.textStyle,fontSize:16}}));}
   chart.setOption(option,true);check();
   const image=await doc.embedPng(chart.getDataURL({type:'png',pixelRatio:2,backgroundColor:'#fff',excludeComponents:['toolbox','dataZoom']}));
   const page=doc.addPage([W,H]),header=canvas(),ctx=header.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1684,1190);ctx.fillStyle='#007fa8';ctx.fillRect(0,0,1684,10);ctx.fillStyle='#16181b';ctx.font='700 23px Inter, Arial, sans-serif';ctx.fillText('OFFICINE MATTIO · '+item.section,64,66);ctx.font='700 37px Inter, Arial, sans-serif';
   let y=120;for(const line of lines(ctx,item.title,1556)){ctx.fillText(line,64,y);y+=45;}
   ctx.font='20px Inter, Arial, sans-serif';ctx.fillText(snapshot.scope+' · '+snapshot.stamp,64,y+8);if(item.subtitle){for(const line of lines(ctx,item.subtitle,1556)){y+=29;ctx.fillText(line,64,y+10);}}
   await embedCanvas(header,page);const top=(y+42)/2,area={width:W-64,height:H-top-42},ratio=Math.min(area.width/image.width,area.height/image.height),width=image.width*ratio,height=image.height*ratio;
   page.drawImage(image,{x:(W-width)/2,y:42+(area.height-height)/2,width,height});
  }finally{chart?.dispose();host.remove();}
 }
 check();const pages=doc.getPages();pages.forEach((page,i)=>page.drawText((i+1)+' / '+pages.length,{x:W-63,y:18,size:9,font,color:P.rgb(.35,.38,.4)}));
 doc.setTitle(snapshot.title);doc.setAuthor('Officine Mattio');doc.setCreationDate(new Date(snapshot.generatedAt));return doc.save();
}
