/** Responsabilità del modulo: Interfaccia: animazioni e accessibilità; modulo interface-motion.
 * API principali: motionAllowed, animateDisclosure, animateLayoutChange, animateToast, animateEditableField, refreshMotion, installMotion.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
// Presentation only: no data requests, timers that block actions, or replacement of controls.
const ease='cubic-bezier(.2,.8,.2,1)',running=new WeakMap(),activeAnimations=new Set();
export const motionAllowed=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden;
function play(element,frames,options={}){
 if(!element?.isConnected||typeof element.animate!=='function'||!motionAllowed())return null;
 try{const animation=element.animate(frames,{duration:280,easing:ease,...options});if(animation.finished?.then){activeAnimations.add(animation);animation.finished.then(()=>activeAnimations.delete(animation),()=>activeAnimations.delete(animation));}return animation;}catch{return null;}
}
export function animateDisclosure(element,change){
 const prior=running.get(element);if(prior){prior.cancel();prior.oncancel?.();}const before=element.getBoundingClientRect().height;
 change();if(!motionAllowed()||!element.animate)return;
 const after=element.getBoundingClientRect().height;if(Math.abs(before-after)<2)return;
 const overflow=element.style.overflow;element.style.overflow='hidden';
 const animation=play(element,[{height:before+'px'},{height:after+'px'}],{duration:260});
 if(!animation){element.style.overflow=overflow;return;}
 running.set(element,animation);
 const finish=()=>{if(running.get(element)!==animation)return;element.style.overflow=overflow;running.delete(element);};
 animation.onfinish=finish;animation.oncancel=finish;
 const body=element.querySelector('.order-section-content');if(body&&!body.hidden)play(body,[{opacity:.35,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:220});
}
export function animateLayoutChange(element,change){
 const before=element?.getBoundingClientRect();change();
 if(!before||!element?.isConnected)return;const after=element.getBoundingClientRect();
 if(!before.width||!after.width||!before.height||!after.height)return;
 play(element,[{transformOrigin:'top left',transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale('+before.width/after.width+','+before.height/after.height+')',opacity:.85},{transformOrigin:'top left',transform:'none',opacity:1}],{duration:320});
}
export function animateToast(element){play(element,[{opacity:0,translate:'0 10px',filter:'blur(2px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}],{duration:300});}
const fieldAnimations=new WeakMap();
export function animateEditableField(control){if(!control?.matches?.('input:not([type=hidden]),select,textarea,[contenteditable=true]')||control.disabled||control.readOnly||!motionAllowed())return;fieldAnimations.get(control)?.cancel();const base=getComputedStyle(control),valid=control.validity?.valid!==false,shadow=valid?'0 0 0 4px #668df230,0 4px 15px #527cfa1a':'0 0 0 4px #ef6b7a25',from={boxShadow:shadow},to={boxShadow:base.boxShadow};if(control.type!=='checkbox'&&control.type!=='radio'){const dark=document.documentElement?.dataset?.theme==='dark';from.backgroundColor=valid?(dark?'#203755':'#edf3ff'):(dark?'#442a38':'#fff0f2');to.backgroundColor=base.backgroundColor;}const animation=play(control,[from,to],{duration:550});if(animation)fieldAnimations.set(control,animation);}
let installed=false,lastPage='',lastAccount='',disposeOrder=()=>{},pointerFrame=0,pendingPointer;
function orderPosition(){
 disposeOrder();disposeOrder=()=>{};const dialog=document.querySelector('#modal[open]'),body=dialog?.querySelector('.sheet-body');
 if(!body||!dialog.querySelector('.order-editor'))return;
 const bar=document.createElement('span');bar.className='order-reading-progress';bar.setAttribute('aria-hidden','true');dialog.querySelector('.sheet-head')?.append(bar);
 let frame=0;const update=()=>{frame=0;const total=body.scrollHeight-body.clientHeight;bar.style.setProperty('--reading-progress',String(total>0?Math.max(0,Math.min(1,body.scrollTop/total)):0));};
 const scroll=()=>{if(!frame)frame=requestAnimationFrame(update);};body.addEventListener('scroll',scroll,{passive:true});update();
 disposeOrder=()=>{body.removeEventListener('scroll',scroll);if(frame)cancelAnimationFrame(frame);bar.remove();};
}
export function animatePageSurface(element,delay=0){
 play(element,[{opacity:.75,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:220,delay});
}
export function refreshMotion({page='',account=''}={}){
 if(typeof document==='undefined')return;
 if(account!==lastAccount){lastPage='';lastAccount=account;}
 const changed=!!page&&page!==lastPage;lastPage=page;
 if(!changed||!motionAllowed())return;
 const root=document.querySelector('#page');if(!root)return;
 // Only page navigation animates surfaces. Filtering/polling never animates order rows.
 const nodes=[...root.children].filter(el=>el.matches('.page-head,.cards,.panel,.saved-views-bar,.filters,.agent-inbox,.vls-metrics')).slice(0,7);
 nodes.forEach((element,index)=>animatePageSurface(element,Math.min(index*18,72)));
}
export function installMotion(){
 if(installed||typeof document==='undefined')return;installed=true;
 document.addEventListener('input',e=>animateEditableField(e.target));document.addEventListener('change',e=>animateEditableField(e.target));
 window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)for(const animation of activeAnimations){animation.cancel();animation.oncancel?.();}});
 document.addEventListener('om-before-dialog-render',()=>disposeOrder());
 document.addEventListener('om-dialog-rendered',orderPosition);
 document.querySelector('#modal')?.addEventListener('close',()=>disposeOrder());
 document.addEventListener('pointerdown',e=>{
  const button=e.target.closest?.('button');if(!button||button.disabled||!motionAllowed())return;
  // A bounded overlay gives tactile feedback without changing the button's label or width.
  const rect=button.getBoundingClientRect(),halo=document.createElement('span');halo.className='om-touch-feedback';halo.setAttribute('aria-hidden','true');
  Object.assign(halo.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',borderRadius:getComputedStyle(button).borderRadius});
  (button.closest('dialog[open]')||document.body).append(halo);
  const animation=play(halo,[{opacity:.6,scale:'.94'},{opacity:0,scale:'1.025'}],{duration:380});if(animation){animation.onfinish=()=>halo.remove();animation.oncancel=()=>halo.remove();}else halo.remove();
 },{passive:true});
 document.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||!motionAllowed())return;
  const target=e.target.closest?.('.component-overview-item,.card');if(!target)return;
  pendingPointer={target,x:e.clientX,y:e.clientY};if(pointerFrame)return;
  pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;const item=pendingPointer;if(!item?.target.isConnected)return;const r=item.target.getBoundingClientRect();item.target.style.setProperty('--pointer-x',(item.x-r.left)+'px');item.target.style.setProperty('--pointer-y',(item.y-r.top)+'px');});
 },{passive:true});
 document.addEventListener('change',e=>{const control=e.target;if(!control.matches?.('.component-flags input,[data-component-used],[data-material-quantity]'))return;const box=control.closest('.component-control');play(box,[{boxShadow:'0 0 0 3px #527cfa33'},{boxShadow:'0 1px 4px #17385608'}],{duration:420});});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pointerFrame){cancelAnimationFrame(pointerFrame);pointerFrame=0;pendingPointer=null;}});
}
