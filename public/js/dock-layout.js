/** Responsabilità del modulo: Pannelli: posizione, focus e bozze; modulo dock-layout.
 * API principali: mobileDock, syncDockLayout.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setUiAttribute,uiText} from './i18n.js';
import {refreshDockPins} from './dock-pin.js';
export const mobileDock=()=>window.matchMedia('(max-width:760px)').matches;
let divider,ratio=.5;
try{ratio=Math.max(.2,Math.min(.8,Number(localStorage.getItem('om-dock-split'))||.5));}catch{}
function setRatio(value){ratio=Math.max(.2,Math.min(.8,value));document.documentElement.style.setProperty('--dock-split',String(ratio));divider?.setAttribute('aria-valuenow',String(Math.round(ratio*100)));try{localStorage.setItem('om-dock-split',String(ratio));}catch{}}
export function syncDockLayout(){
 const both=document.body.classList.contains('todo-dock-open')&&document.body.classList.contains('message-dock-open');
 if(!divider){divider=document.createElement('div');divider.className='dock-divider';divider.tabIndex=0;divider.setAttribute('role','separator');divider.setAttribute('aria-orientation','horizontal');setUiAttribute(divider,'aria-label',uiText(["Ridimensiona Da fare e Messaggi"]));divider.setAttribute('aria-valuemin','20');divider.setAttribute('aria-valuemax','80');
 divider.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();setRatio(e.key==='Home'?.2:e.key==='End'?.8:ratio+(e.key==='ArrowUp'?-.03:.03));}};
 divider.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();divider.setPointerCapture(e.pointerId);const move=v=>{const top=mobileDock()?140:76;setRatio((v.clientY-top)/(innerHeight-top));};const end=()=>{divider.removeEventListener('pointermove',move);divider.removeEventListener('pointerup',end);divider.removeEventListener('pointercancel',end);};divider.addEventListener('pointermove',move);divider.addEventListener('pointerup',end);divider.addEventListener('pointercancel',end);};}
 const host=document.querySelector('#modal[open]')||document.body;if(divider.parentElement!==host)host.append(divider);divider.hidden=!both;setRatio(ratio);
 if(divider.showPopover){divider.setAttribute('popover','manual');if(both&&!divider.matches(':popover-open'))divider.showPopover();if(!both&&divider.matches(':popover-open'))divider.hidePopover();}
 refreshDockPins();
}
