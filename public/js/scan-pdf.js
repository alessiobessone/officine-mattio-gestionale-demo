/** Responsabilità del modulo: Supporto applicativo: scan pdf.
 * API principali: loadScanPdfLibrary, scannedFilename, scannedDocumentPdf.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
let pending;
export function loadScanPdfLibrary(){if(globalThis.PDFLib)return Promise.resolve(globalThis.PDFLib);return pending||(pending=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/vendor/pdf-lib-1.17.1.min.js';script.onload=()=>resolve(globalThis.PDFLib);script.onerror=()=>{script.remove();pending=null;reject(Error('Impossibile caricare il generatore PDF. Controlla la connessione e riprova.'));};document.head.append(script);}));}
export function scannedFilename(title){const base=String(title||'Scansione').trim().replace(/\.pdf$/i,'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,160).trim()||'Scansione';return base+'.pdf';}
export async function scannedDocumentPdf(pages,title,{library,maxBytes=20*1024*1024}={}){
 if(!pages.length||pages.length>20)throw Error('Aggiungi da 1 a 20 pagine alla scansione.');
 const P=library||await loadScanPdfLibrary(),pdf=await P.PDFDocument.create();pdf.setTitle(String(title||'Scansione'));pdf.setCreator('Officine Mattio Gestionale');
 for(const scan of pages){const image=await pdf.embedJpg(new Uint8Array(await scan.blob.arrayBuffer())),landscape=image.width>image.height,[w,h]=landscape?[841.89,595.28]:[595.28,841.89],margin=18,scale=Math.min((w-2*margin)/image.width,(h-2*margin)/image.height),width=image.width*scale,height=image.height*scale;const page=pdf.addPage([w,h]);page.drawImage(image,{x:(w-width)/2,y:(h-height)/2,width,height});}
 const bytes=await pdf.save();if(bytes.byteLength>maxBytes)throw Error('Il PDF supera i 20 MB. Dividi la scansione in più documenti.');return new Blob([bytes],{type:'application/pdf'});
}
