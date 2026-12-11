/** Responsabilità del modulo: Menu: navigazione e movimento; modulo sidebar-motion.
 * API principali: cancelDockMotion, animateDockOpen, animateDockClose.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {motionAllowed} from './interface-motion.js';
const running=new Map();let installed=false;
function finish(element,entry){if(running.get(element)!==entry)return;running.delete(element);entry.animation.onfinish=entry.animation.oncancel=null;entry.animation.cancel();entry.cleanup();entry.done?.();}
export function cancelDockMotion(element){const entry=running.get(element);if(!entry)return null;const style=getComputedStyle(element),current={translate:style.translate==='none'?'0px 0px':style.translate,opacity:style.opacity};running.delete(element);entry.animation.onfinish=entry.animation.oncancel=null;entry.animation.cancel();entry.cleanup();return current;}
function animate(element,opening,done){
 if(!element){done?.();return;}const current=cancelDockMotion(element);
 if(!element.isConnected||!motionAllowed()||!element.animate){done?.();return;}
 if(!installed){installed=true;window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)for(const [el,entry]of [...running])finish(el,entry);});}
 const inert=element.inert;
 if(!opening){element.classList.add('dock-motion-closing');element.inert=true;}
 const offset=element.matches('.todo-floating,.message-floating')?'24px 0px':'calc(100% + 24px) 0px';
 const from=current||{translate:opening?offset:'0px 0px',opacity:opening?0.25:1};
 let animation;try{animation=element.animate([from,{translate:opening?'0px 0px':offset,opacity:opening?1:0}],{duration:opening?340:260,easing:'cubic-bezier(.2,.8,.2,1)'});}catch{element.classList.remove('dock-motion-closing');element.inert=inert||element.classList.contains('dock-auto-hidden');done?.();return;}
 const entry={animation,done,cleanup:()=>{element.classList.remove('dock-motion-closing');element.inert=inert||element.classList.contains('dock-auto-hidden');}};running.set(element,entry);animation.onfinish=()=>finish(element,entry);animation.oncancel=()=>finish(element,entry);
}
export const animateDockOpen=element=>animate(element,true);
export const animateDockClose=(element,done)=>animate(element,false,done);
