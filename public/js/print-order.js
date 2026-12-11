/** Responsabilità del modulo: Stampa: download e anteprima; modulo print-order.
 * API principali: printOrderPdf.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Open immediately in the user gesture; rendered PDF pages are decoded before printing.
export async function printOrderPdf(bytes,title,{render,open=()=>window.open('','_blank'),kind='scheda',orientation='portrait'}={}){
 const popup=open();if(!popup)throw Error('Consenti l’apertura della finestra di stampa per il gestionale e riprova.');
 popup.opener=null;popup.document.title=title;popup.document.body.textContent='Preparazione della stampa…';
 try{
  const source=await render(bytes),sources=Array.isArray(source)?source:[source];
  if(!sources.length)throw Error('Il PDF non contiene pagine da stampare.');
  if(popup.closed)return;
  const doc=popup.document;doc.head.innerHTML='';doc.title=title;
  const style=doc.createElement('style');
  style.textContent=kind==='etichetta'
   ?'@page{size:A4 portrait;margin:8mm}html,body{margin:0;padding:0;background:white}img{display:block;width:194mm;height:281mm;object-fit:contain;break-inside:avoid;page-break-inside:avoid}'
   :'@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:white}img{display:block;width:210mm;height:297mm;object-fit:contain}';
  // Screen preview fits each whole sheet; physical print dimensions below stay authoritative.
  style.textContent+='@media screen{html{background:#e9edf1}body{margin:0;padding:16px;display:grid;gap:16px;justify-items:center}img{display:block;width:auto;height:auto;max-width:100%;max-height:calc(100dvh - 32px);object-fit:contain;background:white;box-shadow:0 2px 12px #0002}}';
  style.textContent+='@media print{html,body{width:auto;height:auto;min-height:0;overflow:visible}img{position:fixed;inset:0;width:100%;height:100%;max-width:100%;max-height:100%;margin:0;object-fit:contain;break-before:avoid;break-after:avoid;break-inside:avoid}}';
  doc.head.append(style);
  const images=sources.map((src,i)=>{const img=doc.createElement('img');img.alt=title+(sources.length>1?' · pagina '+(i+1):'');img.src=src;return img;});
  doc.body.replaceChildren(...images);await Promise.all(images.map(img=>img.decode()));if(popup.closed)return;
  const landscape=orientation==='landscape'||orientation==='auto'&&images[0]?.naturalWidth>images[0]?.naturalHeight;
  if(landscape)style.textContent+='@page{size:A4 landscape}@media print{img{width:297mm;height:210mm;max-width:100%;max-height:100%}}';
  {
   const margin=kind==='etichetta'?16:0,width=(landscape?297:210)-margin,height=(landscape?210:297)-margin;
   // A one-pixel allowance prevents paper-height rounding from creating an empty
   // overflow fragment before the explicit page break, notably in Safari.
   // Use the printable area (not the full sheet) when label margins are present.
   style.textContent+='@media print{img{position:static;inset:auto;width:'+width+'mm;height:calc('+height+'mm - 1px);max-width:none;max-height:none;box-sizing:border-box;break-before:auto;page-break-before:auto;break-inside:avoid;page-break-inside:avoid;break-after:page;page-break-after:always}img:last-child{break-after:auto;page-break-after:auto}}';
  }
  // Decoding alone can precede WebKit's first painted frame. Keep the decoded
  // images alive throughout the native print dialog and wait for layout/paint.
  void doc.body.offsetHeight;
  // Chrome can suspend animation frames when either window is in the background.
  // Images are decoded already; cap the optional paint wait instead of hanging.
  if(popup.requestAnimationFrame)await new Promise(resolve=>{
   let frame,timer;const done=()=>{clearTimeout(timer);if(frame!==undefined)popup.cancelAnimationFrame?.(frame);resolve();};
   timer=setTimeout(done,250);frame=popup.requestAnimationFrame(()=>{frame=popup.requestAnimationFrame(done);});
  });
  await new Promise(resolve=>setTimeout(resolve,150));
  if(popup.closed)return;
  popup.focus();popup.print();
 }catch(error){popup.close();throw error;}
}
