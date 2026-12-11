/** Responsabilità del modulo: Pannelli: posizione, focus e bozze; modulo dock-pin.
 * API principali: syncDockPin, refreshDockPins, revealDockPin.
 * Dipendenze e contratti: README.md dell’edizione DEMO.
 */
import {setInterfaceText,setUiAttribute,uiText} from './i18n.js';
import {mobileDock} from './dock-layout.js';
const entries=new Map();
let initialized=false;
function apply(entry){
 const {panel,button,pinned,peek,floating}=entry;
 const collapsed=!mobileDock()&&!floating&&!pinned&&!peek;
 panel.classList.toggle('dock-auto-hidden',collapsed);
 panel.inert=collapsed||panel.classList.contains('dock-motion-closing');
 button.hidden=mobileDock()||floating;
 button.setAttribute('aria-pressed',String(pinned));
 setUiAttribute(button,'aria-label',(pinned?uiText(["Sblocca pannello: nascondi automaticamente"]):uiText(["Fissa pannello nella barra destra"])));
 setInterfaceText(button,pinned?'📌':'♧');
 button.dataset.hint=pinned?'Sblocca il pannello: si nasconde quando esci e riappare dal bordo destro.':'Fissa il pannello per tenerlo sempre aperto.';
 document.body.classList.toggle('right-dock-pinned',[...entries.values()].some(e=>e.panel.isConnected&&!e.panel.hidden&&!e.floating&&(mobileDock()||e.pinned)));
 const divider=document.querySelector('.dock-divider');
 if(divider)divider.classList.toggle('dock-auto-hidden',[...entries.values()].some(e=>e.panel.isConnected&&!e.panel.hidden&&e.panel.classList.contains('dock-auto-hidden')));
}
export function syncDockPin(panel,{kind,account,floating}){
 let entry=entries.get(kind);
 if(!entry||entry.panel!==panel||entry.account!==account){
  let pinned=true;try{pinned=localStorage.getItem('om-dock-pin:'+account+':'+kind)!=='no';}catch{}
  entry={panel,account,pinned:kind==='todo'?false:pinned,kind,peek:true};entries.set(kind,entry);
 }
 entry.floating=floating;
 let button=panel.querySelector('[data-dock-pin]');
 if(!button){button=document.createElement('button');button.type='button';button.dataset.dockPin=kind;panel.querySelector('.todo-window-controls,.message-window-controls').prepend(button);}
 entry.button=button;
 button.onclick=event=>{if(event.detail)button.blur();entry.pinned=!entry.pinned;entry.peek=true;try{localStorage.setItem('om-dock-pin:'+account+':'+kind,entry.pinned?'yes':'no');}catch{}apply(entry);};
 apply(entry);
 if(!initialized){initialized=true;
  document.addEventListener('pointermove',event=>{
   if(mobileDock()||event.pointerType==='touch')return;
   for(const e of entries.values()){
    if(!e.panel.isConnected||e.panel.hidden||e.floating||e.pinned)continue;
    const left=innerWidth-e.panel.offsetWidth;
    if(event.clientX>=innerWidth-8)e.peek=true;
    else if(event.clientX<left-18&&!e.panel.contains(document.activeElement))e.peek=false;
    apply(e);
   }
  });
  window.addEventListener('resize',()=>{for(const e of entries.values())apply(e);});
 }
}

export function refreshDockPins(){for(const entry of entries.values())apply(entry);}
export function revealDockPin(panel){for(const entry of entries.values())if(entry.panel===panel){entry.peek=true;apply(entry);}}
