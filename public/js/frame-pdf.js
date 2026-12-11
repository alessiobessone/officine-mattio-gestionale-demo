/** Responsabilità del modulo: Scheda telaio originale sinistra, vettoriale e in scala 1:1 su A4 verticale.
 * API principali: FRAME_LAYOUT, frameDocumentValues, createFramePdf.
 * Dipendenze e contratti: DOCUMENTI-PDF.md; nessuna scrittura o nuova proprietà ordine.
 */
import {DOCUMENT_TEMPLATES} from './document-templates.js';
import {networkFetch} from './network-request.js';
import {loadPdfLibraries} from './order-pdf.js';
export const FRAME_LAYOUT={pageWidth:595.275590551,pageHeight:841.88976378,sourceWidth:427,sourceHeight:596,grid:{left:7.5,right:426.5,top:62.5,bottom:476.5}};
const text=value=>String(value??'').trim();
export function frameDocumentValues(fields={}){
 return {number:text(fields.ORDINE),serial:/^MANCA$/i.test(text(fields.TELAIO))?'':text(fields.TELAIO),model:text(fields.MODELLO),size:text(fields.TG),agent:text(fields.AGENTE),catalogue:text(fields['COLORE CATALOGO']),base:text(fields.BASE),baseFinish:text(fields['FINITURA DELLA BASE']),accent:text(fields.ACCENT),accentFinish:text(fields['FINITURA ACCENT']),lettering:text(fields['LOGHI E LETTERING']),letteringFinish:text(fields['FINITURA LOGHI E LETTERING']),extra:text(fields['RICHIESTE EXTRA'])};
}
let template;
const loadTemplate=()=>template??=networkFetch('/assets/frame-template.pdf').then(r=>{if(!r.ok)throw Error('Modello telaio non disponibile. Riprova.');return r.arrayBuffer();}).catch(error=>{template=null;throw error;});
export async function createFramePdf(fields,{libraries,templateBytes}={}){
 const {pdf:P,fontkit}=libraries||await loadPdfLibraries(),values=frameDocumentValues(fields),doc=await P.PDFDocument.load(templateBytes||await loadTemplate());doc.registerFontkit(fontkit);
 // Use the same complete Arial fonts as the assembly sheet, not the reference's subset of example glyphs.
 const fontsDoc=await P.PDFDocument.load(Uint8Array.from(atob(DOCUMENT_TEMPLATES.scheda),c=>c.charCodeAt(0))),fontFiles=fontsDoc.catalog.lookup(P.PDFName.of('OMFonts'),P.PDFDict);
 const regular=await doc.embedFont(P.decodePDFRawStream(fontFiles.lookup(P.PDFName.of('Regular'))).decode(),{subset:false}),bold=await doc.embedFont(P.decodePDFRawStream(fontFiles.lookup(P.PDFName.of('Bold'))).decode(),{subset:false}),italic=await doc.embedFont(P.decodePDFRawStream(doc.catalog.lookup(P.PDFName.of('OMFrameItalic'))).decode(),{subset:false});
 const italicStream=doc.catalog.get(P.PDFName.of('OMFrameItalic'));doc.catalog.delete(P.PDFName.of('OMFrameItalic'));doc.context.delete(italicStream);
 const L=FRAME_LAYOUT,page=doc.getPages()[0],dx=(L.pageWidth-L.sourceWidth)/2,dy=(L.pageHeight-L.sourceHeight)/2;
 const labels={number:'Ordine',serial:'Matricola telaio',model:'Modello',size:'Taglia',agent:'Commerciale',catalogue:'Colore catalogo',base:'Base',baseFinish:'Finitura della base',accent:'Accent',accentFinish:'Finitura accent',lettering:'Loghi e lettering',letteringFinish:'Finitura loghi e lettering',extra:'Richieste extra'};
 const rows=[['number',[12.75,83,421.25,124],40,bold,true],['serial',[165,129,421.25,159],20,bold],['model',[94.437,162,421.25,190],17,bold],['size',[73.32,193,421.25,218],15,bold],['agent',[132.765,221,421.25,247],15,italic],['catalogue',[171,250,421.25,275],15,regular],['base',[62,278,421.25,304],15,regular],['baseFinish',[187,307,421.25,332],15,regular],['accent',[82,335,421.25,361],15,regular],['accentFinish',[156,364,421.25,389],15,regular],['lettering',[172,392,421.25,418],15,regular],['letteringFinish',[245,421,421.25,446],15,regular],['extra',[156,449,421.25,475],15,regular]];
 for(const [key,box,start,font,red]of rows){const value=values[key];if(!value)continue;const supported=new Set(font.getCharacterSet());if([...value].some(c=>!/[\r\n]/.test(c)&&!supported.has(c.codePointAt(0))))throw Error('Il campo '+labels[key]+' contiene un carattere non stampabile nel modello telaio.');const[x0,y0,x1,y1]=box,width=x1-x0-4,height=y1-y0-4;let size=start,lines=[];
  for(;;){lines=[];for(const paragraph of value.split(/\r?\n/)){let line='';for(const word of paragraph.split(/\s+/).filter(Boolean)){if(line&&font.widthOfTextAtSize(line+' '+word,size)>width){lines.push(line);line=word;}else line+=(line?' ':'')+word;}lines.push(line);}if(lines.every(line=>font.widthOfTextAtSize(line,size)<=width)&&lines.length*size*1.08<=height)break;size-=.5;if(size<8)throw Error('Il campo '+labels[key]+' è troppo lungo per la scheda telaio. Abbrevia il valore prima di stampare.');}
  const top=y0+(y1-y0-lines.length*size*1.08)/2;
  for(const [i,line]of lines.entries())page.drawText(line,{x:dx+(key==='number'?x0+(x1-x0-font.widthOfTextAtSize(line,size))/2:x0),y:L.pageHeight-dy-top-i*size*1.08-size*.87,size,font,color:red?P.rgb(1,0,0):P.rgb(0,0,0)});
 }
 doc.setTitle('Telaio - Ordine '+values.number);doc.setAuthor('Officine Mattio');return doc.save({useObjectStreams:true});
}
